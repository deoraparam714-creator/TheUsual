'use client';

import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { isAnswered, pathFor, toSubmission, type Answers } from '@/lib/answers';
import { deviceType, loadCompleted, loadDraft, loadSound, newDraft, readUtm, saveCompleted, saveDraft, saveSound, type Draft } from '@/lib/client/session';
import { play } from '@/lib/client/sound';
import type { QuestionId } from '@/lib/questions';
import type { Stats } from '@/lib/schema';
import { CLOCK, isScene, stepsFor, type SceneId, type Step } from '@/lib/story';
import { Header } from './Chrome';
import { QUESTION_BODY, QUESTION_COPY } from './Questions';
import { SceneCard } from './Scene';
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
  wants: 'Pack at least one, then set the slider',
};

type ErrorKind = 'network' | 'server' | 'invalid' | 'rate';
type Phase = { kind: 'quest' } | { kind: 'submitting' } | { kind: 'error'; error: ErrorKind; field?: QuestionId } | { kind: 'done'; answers: Answers; stats: Stats | null };

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const stepsOf = (d: Draft) => stepsFor(pathFor(d.answers));
const posOf = (d: Draft) => (d.at === 'intro' ? -1 : stepsOf(d).indexOf(d.at));

export function Quest() {
  const [draft, setDraft] = useState<Draft | null>(null);
  const [phase, setPhase] = useState<Phase>({ kind: 'quest' });
  const [dir, setDir] = useState(1);
  const [sound, setSound] = useState(false);
  const soundRef = useRef(false);
  const draftRef = useRef<Draft | null>(null);
  const autoTimer = useRef<number | undefined>(undefined);
  const inFlight = useRef(false);

  // ── Restore (after mount: storage only exists in the browser)
  useEffect(() => {
    const on = loadSound();
    setSound(on);
    soundRef.current = on;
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
    // Never resume onto a chapter card; land on the question after it.
    if (d.at !== 'intro' && isScene(d.at)) {
      const steps = stepsOf(d);
      d.at = steps[steps.indexOf(d.at) + 1] ?? 'intro';
    }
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
      const target = to === 'intro' ? -1 : stepsOf(cur).indexOf(to);
      setDir(target >= posOf(cur) ? 1 : -1);
      play(to !== 'intro' && isScene(to) ? 'level' : 'tap', soundRef.current);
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
          attempt === 0 ? wait(1400) : Promise.resolve(),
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
      play('done', soundRef.current);
    } else play('error', soundRef.current);
    setPhase(result);
  }, []);

  /** Forward from the current step: next chapter card or question, or submit after the last question. */
  const next = useCallback(() => {
    const d = draftRef.current;
    if (!d || d.at === 'intro') return;
    if (!isScene(d.at) && !isAnswered(d.at, d.answers)) return;
    const steps = stepsOf(d);
    const i = steps.indexOf(d.at);
    if (i === steps.length - 1) return void submit();
    go(steps[i + 1]);
  }, [go, submit]);

  /** Back skips chapter cards and goes to the previous question (or the intro). */
  const back = useCallback(() => {
    const d = draftRef.current;
    if (!d) return;
    const steps = stepsOf(d);
    let i = posOf(d) - 1;
    while (i >= 0 && isScene(steps[i])) i--;
    go(i < 0 ? 'intro' : steps[i]);
  }, [go]);

  const pick = useCallback(
    (patch: Partial<Answers>, autoAdvance: boolean) => {
      const d = draftRef.current;
      if (!d || d.at === 'intro' || isScene(d.at)) return;
      const q = d.at;
      const before = isAnswered(q, d.answers);
      set(patch);
      play('select', soundRef.current);
      const after = isAnswered(q, { ...d.answers, ...patch });
      // Move on automatically only when a screen first becomes complete; when revisiting, let people change their mind in peace.
      if (autoAdvance && !before && after) {
        window.clearTimeout(autoTimer.current);
        autoTimer.current = window.setTimeout(next, q === 'pain' ? 750 : 500);
      }
    },
    [next, set],
  );

  // Answers that don't auto-advance still get a tap sound.
  const setWithSound = useCallback(
    (patch: Partial<Answers>) => {
      set(patch);
      if ('week' in patch) play('stamp', soundRef.current);
      else if (!('annoyance' in patch) && !('last_dish' in patch) && !('area_other' in patch) && !('budget_max' in patch)) play('select', soundRef.current);
    },
    [set],
  );

  // Enter continues (except inside text areas or on focused buttons and options, which handle Enter themselves).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Enter' || e.shiftKey || e.isComposing || phase.kind !== 'quest') return;
      const t = e.target as HTMLElement;
      if (t.closest('textarea, button, a, input[type="range"], [role="radio"], [role="checkbox"]')) return;
      const at = draftRef.current?.at;
      if (!at || at === 'intro' || isScene(at)) return;
      e.preventDefault();
      next();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [next, phase.kind]);

  useEffect(() => () => window.clearTimeout(autoTimer.current), []);

  const toggleSound = () => {
    const on = !sound;
    setSound(on);
    soundRef.current = on;
    saveSound(on);
    play('select', on);
  };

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

  const answers = draft.answers;
  const path = pathFor(answers);
  const steps = stepsFor(path);
  const at: Draft['at'] = draft.at === 'intro' || steps.includes(draft.at) ? draft.at : 'week';
  const q: QuestionId | null = at === 'intro' || isScene(at) ? null : at;
  const scene: SceneId | null = at !== 'intro' && isScene(at) ? (at.slice(6) as SceneId) : null;
  const step = q ? path.indexOf(q) + 1 : 0;
  const showChrome = phase.kind === 'quest' && q !== null;

  let content: React.ReactNode;
  let key: string;
  if (phase.kind === 'done') {
    key = 'done';
    content = <Done answers={phase.answers} stats={phase.stats} onAnother={another} />;
  } else if (phase.kind === 'submitting') {
    key = 'submitting';
    content = <Submitting answers={answers} />;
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
    content = <Intro onStart={() => go(steps[0])} honeypot={draft.honeypot} setHoneypot={(v) => update((d) => ({ ...d, honeypot: v }))} />;
  } else if (scene) {
    key = `scene-${scene}`;
    content = <div className="min-h-[70dvh]" />;
  } else {
    const qq = q as QuestionId;
    const copy = QUESTION_COPY[qq](answers);
    const Body = QUESTION_BODY[qq];
    key = qq;
    content = (
      <section aria-labelledby="question-title" className="pb-6 pt-6">
        <motion.p initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="t-eyebrow text-coral">
          {copy.eyebrow}
        </motion.p>
        <QuestionTitle>{copy.title}</QuestionTitle>
        {copy.helper && <p className="mt-3 text-[1.02rem] text-ink-soft">{copy.helper}</p>}
        <div className="mt-6">
          <Body a={answers} set={setWithSound} pick={pick} order={draft.order} />
        </div>
      </section>
    );
  }

  const canContinue = q !== null && isAnswered(q, answers);
  const isLast = q !== null && path.indexOf(q) === path.length - 1;
  const skipLabel = q === 'annoy' && !answers.annoyance.trim();

  return (
    <Shell>
      <div className="sticky top-0 z-20 -mx-4 bg-cream/90 px-4 pb-3 pt-[max(1rem,env(safe-area-inset-top))] backdrop-blur-md sm:-mx-6 sm:px-6">
        <Header step={showChrome ? step : undefined} total={showChrome ? path.length : undefined} clock={showChrome && q ? CLOCK[q] : undefined} sound={sound} onToggleSound={toggleSound} />
      </div>

      <AnimatePresence>{phase.kind === 'quest' && scene && <SceneCard key={scene} id={scene} role={answers.role} onDone={next} />}</AnimatePresence>

      <AnimatePresence mode="wait" custom={dir} initial={false}>
        <motion.div
          key={key}
          custom={dir}
          variants={{
            enter: (d: number) => ({ opacity: 0, x: d * 48, scale: 0.98 }),
            center: { opacity: 1, x: 0, scale: 1 },
            exit: (d: number) => ({ opacity: 0, x: d * -48, scale: 0.98 }),
          }}
          initial="enter"
          animate="center"
          exit="exit"
          transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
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
    <motion.h1 id="question-title" ref={ref} tabIndex={-1} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05, duration: 0.4 }} className="t-question mt-2 outline-none">
      {children}
    </motion.h1>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      <main className="relative z-10 mx-auto flex min-h-dvh w-full max-w-xl flex-col px-4 sm:px-6">{children}</main>
    </MotionConfig>
  );
}
