'use client';

import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { emptyAnswers, isAnswered, pathFor, toSubmission, type Answers } from '@/lib/answers';
import { deviceType, loadCompleted, loadDraft, newDraft, readUtm, saveCompleted, saveDraft, type Draft } from '@/lib/client/session';
import type { QuestionId } from '@/lib/questions';
import type { Stats } from '@/lib/schema';
import { Header } from './Chrome';
import { QUESTION_BODY, QUESTION_COPY } from './Questions';
import { Done, Intro, SubmitError, Submitting } from './Screens';
import { Button } from './ui';

/** Which screen a server validation error points to. */
const FIELD_TO_SCREEN: Record<string, QuestionId> = {
  role: 'you',
  age_group: 'you',
  living: 'you',
  area: 'where',
  area_other: 'where',
  diet: 'where',
  week: 'week',
  last_dish: 'last',
  last_price: 'last',
  last_channel: 'last',
  decide_when: 'timing',
  time_available: 'timing',
  felt: 'felt',
  annoyance: 'annoy',
  biggest_pain: 'pain',
  buy_triggers: 'trigger',
  priorities: 'wants',
  budget_max: 'wants',
};

const HINTS: Partial<Record<QuestionId, string>> = {
  you: 'Answer all three to continue',
  where: 'Pick your area and what you eat',
  week: 'Fill in all five days',
  last: 'Fill in all three parts to continue',
  timing: 'Answer both to continue',
  wants: 'Pick at least one, then set the slider',
};

type ErrorKind = 'network' | 'server' | 'invalid' | 'rate';
type Phase = { kind: 'quest' } | { kind: 'submitting' } | { kind: 'error'; error: ErrorKind; field?: QuestionId } | { kind: 'done'; answers: Answers; stats: Stats | null };

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const indexOf = (d: Draft) => (d.at === 'intro' ? -1 : pathFor(d.answers).indexOf(d.at));

export function Quest() {
  const [draft, setDraft] = useState<Draft | null>(null);
  const [phase, setPhase] = useState<Phase>({ kind: 'quest' });
  const [dir, setDir] = useState(1);
  const draftRef = useRef<Draft | null>(null);
  const autoTimer = useRef<number | undefined>(undefined);
  const inFlight = useRef(false);

  // ── Restore (after mount: storage only exists in the browser)
  useEffect(() => {
    const completed = loadCompleted();
    const utm = readUtm();
    if (completed) {
      setPhase({ kind: 'done', answers: completed.answers, stats: completed.stats ?? null });
      const d = newDraft(utm);
      draftRef.current = d;
      setDraft(d);
      return;
    }
    const d = loadDraft() ?? newDraft(utm);
    if (!d.utm.source && utm.source) d.utm = utm;
    draftRef.current = d;
    setDraft(d);
  }, []);

  const update = useCallback((fn: (d: Draft) => Draft) => {
    const cur = draftRef.current;
    if (!cur) return;
    const next = fn(cur);
    draftRef.current = next;
    setDraft(next);
    saveDraft(next);
  }, []);

  const go = useCallback(
    (to: Draft['at']) => {
      window.clearTimeout(autoTimer.current);
      const cur = draftRef.current;
      if (!cur) return;
      const path = pathFor(cur.answers);
      const from = indexOf(cur);
      const target = to === 'intro' ? -1 : path.indexOf(to);
      setDir(target >= from ? 1 : -1);
      update((d) => ({ ...d, at: to, startedAt: d.startedAt ?? Date.now() }));
    },
    [update],
  );

  const set = useCallback((patch: Partial<Answers>) => update((d) => ({ ...d, answers: { ...d.answers, ...patch } })), [update]);

  const submit = useCallback(async () => {
    const d = draftRef.current;
    if (!d || inFlight.current) return;
    inFlight.current = true;
    setPhase({ kind: 'submitting' });
    const payload = toSubmission(d.answers, {
      id: d.id,
      durationSeconds: d.startedAt ? (Date.now() - d.startedAt) / 1000 : 0,
      utm: d.utm,
      deviceType: deviceType(),
      honeypot: d.honeypot,
    });

    let result: Phase = { kind: 'error', error: 'network' };
    for (let attempt = 0; attempt < 2; attempt++) {
      const ctrl = new AbortController();
      const timeout = window.setTimeout(() => ctrl.abort(), 15000);
      try {
        const [res] = await Promise.all([
          fetch('/api/submit', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload), signal: ctrl.signal }),
          attempt === 0 ? wait(800) : Promise.resolve(),
        ]);
        const body = (await res.json().catch(() => ({}))) as { ok?: boolean; fields?: string[]; stats?: Stats | null };
        if (res.ok && body.ok) {
          result = { kind: 'done', answers: d.answers, stats: body.stats ?? null };
          break;
        }
        if (res.status === 422) {
          const q = body.fields?.map((f) => FIELD_TO_SCREEN[f.split('.')[0]]).find(Boolean);
          result = { kind: 'error', error: 'invalid', field: q };
          break;
        }
        if (res.status === 429) {
          result = { kind: 'error', error: 'rate' };
          break;
        }
        result = { kind: 'error', error: 'server' };
      } catch {
        result = { kind: 'error', error: 'network' };
      } finally {
        window.clearTimeout(timeout);
      }
      await wait(1200);
    }

    inFlight.current = false;
    if (result.kind === 'done') {
      saveCompleted({ id: d.id, answers: d.answers, stats: result.stats, at: Date.now() });
      saveDraft(null);
    }
    setPhase(result);
  }, []);

  const next = useCallback(() => {
    const d = draftRef.current;
    if (!d || d.at === 'intro') return;
    if (!isAnswered(d.at, d.answers)) return;
    const path = pathFor(d.answers);
    const i = path.indexOf(d.at);
    if (i === path.length - 1) return void submit();
    go(path[i + 1]);
  }, [go, submit]);

  const back = useCallback(() => {
    const d = draftRef.current;
    if (!d) return;
    const i = indexOf(d);
    go(i <= 0 ? 'intro' : pathFor(d.answers)[i - 1]);
  }, [go]);

  const pick = useCallback(
    (patch: Partial<Answers>, autoAdvance: boolean) => {
      const d = draftRef.current;
      if (!d || d.at === 'intro') return;
      const q = d.at;
      const before = isAnswered(q, d.answers);
      set(patch);
      const after = isAnswered(q, { ...d.answers, ...patch });
      // Move on automatically only when the screen first becomes complete; when revisiting, let people change their mind in peace.
      if (autoAdvance && !before && after) {
        window.clearTimeout(autoTimer.current);
        autoTimer.current = window.setTimeout(next, 450);
      }
    },
    [next, set],
  );

  // Enter continues (except inside text areas or on focused buttons and options, which handle Enter themselves).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Enter' || e.shiftKey || e.isComposing || phase.kind !== 'quest') return;
      const t = e.target as HTMLElement;
      if (t.closest('textarea, button, a, input[type="range"], [role="radio"], [role="checkbox"]')) return;
      if (!draftRef.current || draftRef.current.at === 'intro') return;
      e.preventDefault();
      next();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [next, phase.kind]);

  useEffect(() => () => window.clearTimeout(autoTimer.current), []);

  const another = () => {
    saveCompleted(null);
    const d = newDraft(readUtm());
    draftRef.current = d;
    saveDraft(d);
    setDraft(d);
    setPhase({ kind: 'quest' });
    window.scrollTo({ top: 0 });
  };

  // Server-rendered shell until the browser restores any saved progress (avoids a flash of the wrong screen).
  if (!draft) {
    return (
      <Shell>
        <div className="h-[70dvh]" aria-busy="true" />
      </Shell>
    );
  }

  const answers = draft.answers ?? emptyAnswers();
  const path = pathFor(answers);
  // A screen that no longer belongs to the path (only possible with stale saved state) falls back to the week.
  const at: Draft['at'] = draft.at === 'intro' || path.includes(draft.at) ? draft.at : 'week';
  const step = at === 'intro' ? 0 : path.indexOf(at) + 1;
  const showChrome = phase.kind === 'quest' && at !== 'intro';

  let content: React.ReactNode;
  let key: string;
  if (phase.kind === 'done') {
    key = 'done';
    content = <Done answers={phase.answers} stats={phase.stats} onAnother={another} />;
  } else if (phase.kind === 'submitting') {
    key = 'submitting';
    content = <Submitting />;
  } else if (phase.kind === 'error') {
    key = `error-${phase.error}`;
    content = (
      <SubmitError
        kind={phase.error}
        busy={inFlight.current}
        onRetry={() => void submit()}
        onReview={() => {
          setPhase({ kind: 'quest' });
          go(phase.field && path.includes(phase.field) ? phase.field : path[path.length - 1]);
        }}
      />
    );
  } else if (at === 'intro') {
    key = 'intro';
    content = <Intro onStart={() => go(path[0])} honeypot={draft.honeypot} setHoneypot={(v) => update((d) => ({ ...d, honeypot: v }))} />;
  } else {
    const copy = QUESTION_COPY[at](answers);
    const Body = QUESTION_BODY[at];
    key = at;
    content = (
      <section aria-labelledby="question-title" className="pb-6 pt-7">
        <QuestionTitle>{copy.title}</QuestionTitle>
        {copy.helper && <p className="mt-3 text-[1.02rem] text-ink-soft">{copy.helper}</p>}
        <div className="mt-7">
          <Body a={answers} set={set} pick={pick} order={draft.order} />
        </div>
      </section>
    );
  }

  const q = at === 'intro' ? null : at;
  const canContinue = q !== null && isAnswered(q, answers);
  const isLast = q !== null && path.indexOf(q) === path.length - 1;
  const skipLabel = q === 'annoy' && !answers.annoyance.trim();

  return (
    <Shell>
      <div className="sticky top-0 z-20 -mx-4 bg-cream/90 px-4 pb-3 pt-[max(1rem,env(safe-area-inset-top))] backdrop-blur-md sm:-mx-6 sm:px-6">
        <Header step={showChrome ? step : undefined} total={showChrome ? path.length : undefined} />
      </div>

      <AnimatePresence mode="wait" custom={dir} initial={false}>
        <motion.div
          key={key}
          custom={dir}
          variants={{
            enter: (d: number) => ({ opacity: 0, x: d * 36 }),
            center: { opacity: 1, x: 0 },
            exit: (d: number) => ({ opacity: 0, x: d * -36 }),
          }}
          initial="enter"
          animate="center"
          exit="exit"
          transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
        >
          <ScrollTopOnMount />
          {content}
        </motion.div>
      </AnimatePresence>

      {showChrome && (
        <div className="pointer-events-none sticky bottom-0 z-20 -mx-4 mt-auto bg-gradient-to-t from-cream via-cream/95 to-cream/0 px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-6 sm:-mx-6 sm:px-6">
          <div className="pointer-events-auto flex items-center gap-3">
            <button
              type="button"
              onClick={back}
              className="grid size-13 shrink-0 place-items-center rounded-full border-2 border-line bg-paper text-ink transition-colors hover:border-line-strong"
              aria-label="Back"
            >
              <svg viewBox="0 0 20 20" className="size-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden>
                <path d="M16 10H5M9 5.5 4.5 10 9 14.5" />
              </svg>
            </button>
            <Button onClick={next} disabled={!canContinue} className="flex-1" aria-describedby={!canContinue ? 'continue-hint' : undefined} variant={isLast ? 'coral' : skipLabel ? 'ghost' : 'primary'}>
              {isLast ? 'Finish' : skipLabel ? 'Skip' : 'Continue'}
            </Button>
          </div>
          {!canContinue && q && (
            <p id="continue-hint" className="mt-2 text-center text-xs font-medium text-ink-mute">
              {HINTS[q] ?? 'Answer to continue'}
            </p>
          )}
          {isLast && canContinue && <p className="mt-2 text-center text-xs text-ink-mute">Finishing sends your anonymous answers.</p>}
        </div>
      )}
    </Shell>
  );
}

/** Runs when a screen actually mounts (after the previous one has animated out). */
function ScrollTopOnMount() {
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, []);
  return null;
}

/** Focus moves to each new question so keyboard and screen-reader users start in the right place. */
function QuestionTitle({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    ref.current?.focus({ preventScroll: true });
  }, []);
  return (
    <h1 id="question-title" ref={ref} tabIndex={-1} className="t-question outline-none">
      {children}
    </h1>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      <main className="relative z-10 mx-auto flex min-h-dvh w-full max-w-xl flex-col px-4 sm:px-6">{children}</main>
    </MotionConfig>
  );
}
