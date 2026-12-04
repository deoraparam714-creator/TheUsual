'use client';

import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { emptyAnswers, isAnswered, toSubmission, type Answers } from '@/lib/answers';
import {
  deviceType,
  loadCompleted,
  loadDraft,
  loadSound,
  newDraft,
  readUtm,
  saveCompleted,
  saveDraft,
  saveSound,
  type Draft,
} from '@/lib/client/session';
import { play } from '@/lib/client/sound';
import { LEVELS, STORY_BONUS_MIN_CHARS, XP_PER_ANSWER, XP_PER_LEVEL, XP_STORY_BONUS, levelOf, type QuestionId } from '@/lib/questions';
import { Header, Progress } from './Chrome';
import { QUESTION_BODY, QUESTION_COPY } from './Questions';
import { Done, Intro, LevelUp, SubmitError, Submitting } from './Screens';
import { Button } from './ui';

type Screen = { kind: 'intro' } | { kind: 'q'; q: QuestionId } | { kind: 'level'; completed: 1 | 2 };

const SCREENS: Screen[] = [
  { kind: 'intro' },
  ...LEVELS[0].questions.map((q) => ({ kind: 'q', q }) as Screen),
  { kind: 'level', completed: 1 },
  ...LEVELS[1].questions.map((q) => ({ kind: 'q', q }) as Screen),
  { kind: 'level', completed: 2 },
  ...LEVELS[2].questions.map((q) => ({ kind: 'q', q }) as Screen),
];
const screenOf = (q: QuestionId) => SCREENS.findIndex((s) => s.kind === 'q' && s.q === q);

/** Which question a server validation error points to. */
const FIELD_TO_QUESTION: Record<string, QuestionId> = {
  age_group: 'q1',
  occupation: 'q2',
  occupation_other: 'q2',
  neighbourhood: 'q3',
  living_situation: 'q4',
  living_situation_other: 'q4',
  dietary_preference: 'q5',
  dietary_preference_other: 'q5',
  meal_sources: 'q6',
  purchase_frequency: 'q7',
  recall_skipped: 'q8',
  latest_meal_description: 'q8',
  latest_meal_source: 'q8',
  latest_meal_source_other: 'q8',
  latest_meal_price: 'q8',
  meal_priorities: 'q9',
  biggest_frustration: 'q10',
  frustration_other_text: 'q10',
  recent_experience: 'q11',
};

type Phase = { kind: 'quest' } | { kind: 'submitting' } | { kind: 'error'; error: 'network' | 'server' | 'invalid' | 'rate'; field?: QuestionId } | { kind: 'done'; answers: Answers };

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** XP depends only on progress, never on which answers were chosen. */
function computeXp(screen: number, a: Answers, done: boolean) {
  const bonus = (a.recent_experience ?? '').trim().length >= STORY_BONUS_MIN_CHARS ? XP_STORY_BONUS : 0;
  if (done) return SCREENS.filter((s) => s.kind === 'q').length * XP_PER_ANSWER + LEVELS.length * XP_PER_LEVEL + bonus;
  const answered = SCREENS.slice(0, screen).filter((s) => s.kind === 'q').length;
  // Level bonuses land as soon as the level-up screen shows.
  const levels = SCREENS.slice(0, screen + 1).filter((s) => s.kind === 'level').length;
  return answered * XP_PER_ANSWER + levels * XP_PER_LEVEL + bonus;
}

export function Quest() {
  const [draft, setDraft] = useState<Draft | null>(null);
  const [phase, setPhase] = useState<Phase>({ kind: 'quest' });
  const [sound, setSound] = useState(false);
  const [dir, setDir] = useState(1);
  const [storyNudged, setStoryNudged] = useState(false);
  const draftRef = useRef<Draft | null>(null);
  const autoTimer = useRef<number | undefined>(undefined);
  const inFlight = useRef(false);
  const soundRef = useRef(false);

  // ── Restore (after mount: storage only exists in the browser)
  useEffect(() => {
    setSound(loadSound());
    const completed = loadCompleted();
    if (completed) {
      setPhase({ kind: 'done', answers: completed.answers });
      const d = newDraft(readUtm());
      draftRef.current = d;
      setDraft(d);
      return;
    }
    const utm = readUtm();
    const d = loadDraft() ?? newDraft(utm);
    if (!d.utm.source && utm.source) d.utm = utm;
    draftRef.current = d;
    setDraft(d);
  }, []);

  useEffect(() => {
    soundRef.current = sound;
  }, [sound]);

  const update = useCallback((fn: (d: Draft) => Draft) => {
    const cur = draftRef.current;
    if (!cur) return;
    const next = fn(cur);
    draftRef.current = next;
    setDraft(next);
    saveDraft(next);
  }, []);

  const go = useCallback(
    (to: number) => {
      window.clearTimeout(autoTimer.current);
      const cur = draftRef.current;
      if (!cur) return;
      const target = Math.max(0, Math.min(SCREENS.length - 1, to));
      setDir(target >= cur.screen ? 1 : -1);
      if (SCREENS[target].kind === 'level' && target > cur.screen) play('level', soundRef.current);
      else play('tap', soundRef.current);
      update((d) => ({ ...d, screen: target, startedAt: d.startedAt ?? Date.now() }));
    },
    [update],
  );

  const screenIdx = draft?.screen ?? 0;
  const screen = SCREENS[screenIdx];
  const answers = draft?.answers ?? emptyAnswers();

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
          attempt === 0 ? wait(900) : Promise.resolve(),
        ]);
        const body = (await res.json().catch(() => ({}))) as { ok?: boolean; fields?: string[] };
        if (res.ok && body.ok) {
          result = { kind: 'done', answers: d.answers };
          break;
        }
        if (res.status === 422) {
          const q = body.fields?.map((f) => FIELD_TO_QUESTION[f.split('.')[0]]).find(Boolean);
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
      saveCompleted({ id: d.id, answers: d.answers, at: Date.now() });
      saveDraft(null);
      play('done', soundRef.current);
    } else {
      play('error', soundRef.current);
    }
    setPhase(result);
  }, []);

  const next = useCallback(() => {
    const d = draftRef.current;
    if (!d) return;
    const s = SCREENS[d.screen];
    if (s.kind === 'q' && !isAnswered(s.q, d.answers)) return;
    if (s.kind === 'q' && s.q === 'q11') {
      if (!(d.answers.recent_experience ?? '').trim() && !storyNudged) {
        setStoryNudged(true);
        return;
      }
      void submit();
      return;
    }
    go(d.screen + 1);
  }, [go, storyNudged, submit]);

  const pick = useCallback(
    (patch: Partial<Answers>, autoAdvance: boolean) => {
      const d = draftRef.current;
      if (!d) return;
      const s = SCREENS[d.screen];
      const wasAnswered = s.kind === 'q' && isAnswered(s.q, d.answers);
      set(patch);
      play('select', soundRef.current);
      // Move on automatically only the first time; when revisiting, let people change their mind in peace.
      if (autoAdvance && !wasAnswered && s.kind === 'q') {
        window.clearTimeout(autoTimer.current);
        autoTimer.current = window.setTimeout(next, s.q === 'q7' ? 950 : 450);
      }
    },
    [next, set],
  );

  // Enter continues (except inside the story box or on a focused button, which handle Enter themselves).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Enter' || e.shiftKey || e.isComposing || phase.kind !== 'quest') return;
      const t = e.target as HTMLElement;
      if (t.closest('textarea, button, a, [role="radio"], [role="checkbox"]')) return;
      if (screen?.kind !== 'q') return;
      e.preventDefault();
      next();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [next, phase.kind, screen]);

  useEffect(() => () => window.clearTimeout(autoTimer.current), []);

  const toggleSound = () => {
    const on = !sound;
    setSound(on);
    saveSound(on);
    soundRef.current = on;
    play('select', on);
  };

  const another = () => {
    saveCompleted(null);
    const d = newDraft(readUtm());
    draftRef.current = d;
    saveDraft(d);
    setDraft(d);
    setStoryNudged(false);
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

  const done = phase.kind === 'done';
  const xp = computeXp(screenIdx, done ? phase.answers : answers, done);
  const answeredCount = done ? 11 : SCREENS.slice(0, screenIdx).filter((s) => s.kind === 'q').length;
  const currentLevel = screen.kind === 'q' ? levelOf(screen.q).n : screen.kind === 'level' ? screen.completed + 1 : 1;
  const showChrome = phase.kind === 'quest' && screen.kind === 'q';

  let content: React.ReactNode;
  let key: string;
  if (phase.kind === 'done') {
    key = 'done';
    content = <Done answers={phase.answers} xp={xp} onAnother={another} />;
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
          go(screenOf(phase.field ?? 'q11'));
        }}
      />
    );
  } else if (screen.kind === 'intro') {
    key = 'intro';
    content = <Intro onStart={() => go(1)} honeypot={draft.honeypot} setHoneypot={(v) => update((d) => ({ ...d, honeypot: v }))} />;
  } else if (screen.kind === 'level') {
    key = `level-${screen.completed}`;
    content = <LevelUp completed={screen.completed} onContinue={() => go(screenIdx + 1)} />;
  } else {
    const q = screen.q;
    const n = SCREENS.slice(0, screenIdx + 1).filter((s) => s.kind === 'q').length;
    const copy = QUESTION_COPY[q](answers);
    const Body = QUESTION_BODY[q];
    key = q;
    content = (
      <section aria-labelledby="question-title" className="pb-6 pt-7">
        <p className="t-eyebrow text-coral">
          {levelOf(q).name} · Question {n} of 11
        </p>
        <QuestionTitle>{copy.title}</QuestionTitle>
        {copy.helper && <p className="mt-3 text-[1.02rem] text-ink-soft">{copy.helper}</p>}
        <div className="mt-7">
          <Body
            a={answers}
            set={set}
            pick={pick}
            order={draft.order}
            storyNudged={storyNudged}
            onSkipRecall={() => {
              set({ recall_skipped: true });
              go(screenIdx + 1);
            }}
          />
        </div>
      </section>
    );
  }

  const canContinue = screen.kind === 'q' && isAnswered(screen.q, answers);
  const isLast = screen.kind === 'q' && screen.q === 'q11';
  const storyEmpty = !(answers.recent_experience ?? '').trim();

  return (
    <Shell>
      <div className="sticky top-0 z-20 -mx-4 bg-cream/90 px-4 pb-3 pt-[max(1rem,env(safe-area-inset-top))] backdrop-blur-md sm:-mx-6 sm:px-6">
        <Header xp={xp} sound={sound} onToggleSound={toggleSound} showXp={screenIdx > 0 || done} />
        {showChrome && <Progress answered={answeredCount} currentLevel={currentLevel} />}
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
              onClick={() => go(screenIdx - 1)}
              className="grid size-13 shrink-0 place-items-center rounded-full border-2 border-line bg-paper text-ink transition-colors hover:border-line-strong"
              aria-label="Back"
            >
              <svg viewBox="0 0 20 20" className="size-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden>
                <path d="M16 10H5M9 5.5 4.5 10 9 14.5" />
              </svg>
            </button>
            <Button onClick={next} disabled={!canContinue} className="flex-1" aria-describedby={!canContinue ? 'continue-hint' : undefined} variant={isLast ? 'coral' : 'primary'}>
              {isLast ? (storyEmpty && storyNudged ? 'Finish anyway' : 'Finish quest') : 'Continue'}
            </Button>
          </div>
          {!canContinue && (
            <p id="continue-hint" className="mt-2 text-center text-xs font-medium text-ink-mute">
              {screen.kind === 'q' && screen.q === 'q8' ? 'Fill in all three parts to continue' : 'Answer to continue'}
            </p>
          )}
          {isLast && <p className="mt-2 text-center text-xs text-ink-mute">Finishing sends your anonymous answers to our research database.</p>}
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
    <h1 id="question-title" ref={ref} tabIndex={-1} className="t-question mt-3 outline-none">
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
