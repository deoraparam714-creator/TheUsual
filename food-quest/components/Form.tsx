'use client';

import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { toSubmission, type Answers } from '@/lib/answers';
import { deviceType, loadCompleted, loadDraft, loadSound, newDraft, readUtm, saveCompleted, saveDraft, saveSound, type Draft } from '@/lib/client/session';
import { play } from '@/lib/client/sound';
import type { Stats } from '@/lib/schema';
import { SECTION, SECTION_BG, slideDone, slidesFor, type SlideId } from '@/lib/slides';
import { SoundToggle } from './Chrome';
import { Cover, Done, Saving, SaveError, type ErrorKind } from './Screens';
import { SLIDES, type Update } from './Slides';
import { Button, cx } from './ui';

type Phase = { kind: 'form' } | { kind: 'saving' } | { kind: 'error'; error: ErrorKind; slide?: SlideId } | { kind: 'done'; answers: Answers; stats: Stats | null };

/** Which slide to reopen if the server rejects a field. */
const FIELD_TO_SLIDE: Record<string, SlideId> = {
  role: 'role',
  age_group: 'about',
  living: 'about',
  area: 'area',
  area_other: 'area',
  diet: 'diet',
  week: 'week',
  last_dish: 'dish',
  last_price: 'receipt',
  last_channel: 'receipt',
  decide_when: 'timing',
  time_available: 'timing',
  felt: 'felt',
  annoyance: 'annoy',
  biggest_pain: 'pain',
  buy_triggers: 'trigger',
  priorities: 'wants',
  budget_max: 'budget',
};

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const COVER_BG = '#f6f0e4';

export default function Form() {
  const [draft, setDraft] = useState<Draft | null>(null);
  const [phase, setPhase] = useState<Phase>({ kind: 'form' });
  const [sound, setSound] = useState(false);
  const [dir, setDir] = useState(1);
  const draftRef = useRef<Draft | null>(null);
  const soundRef = useRef(false);
  const inFlight = useRef(false);
  const autoTimer = useRef<number | undefined>(undefined);
  /** Whether the current slide was already answered when we arrived (a revisit): then it never jumps ahead by itself. */
  const revisit = useRef(false);
  const headRef = useRef<HTMLHeadingElement>(null);
  const slideBox = useRef<HTMLDivElement>(null);

  const commit = useCallback((d: Draft) => {
    draftRef.current = d;
    setDraft(d);
    saveDraft(d);
  }, []);

  // Start: a finished response shows the thank-you; an unfinished one resumes where it was.
  useEffect(() => {
    const on = loadSound();
    setSound(on);
    soundRef.current = on;
    const completed = loadCompleted();
    if (completed) {
      setPhase({ kind: 'done', answers: completed.answers, stats: completed.stats ?? null });
      const d = newDraft(readUtm());
      draftRef.current = d;
      setDraft(d);
      return;
    }
    const d = loadDraft() ?? newDraft(readUtm());
    revisit.current = d.at !== 'cover' && slideDone(d.at, d.answers);
    commit(d);
  }, [commit]);

  const go = useCallback(
    (at: Draft['at'], direction: number) => {
      const d = draftRef.current;
      if (!d) return;
      window.clearTimeout(autoTimer.current);
      revisit.current = at !== 'cover' && slideDone(at, d.answers);
      setDir(direction);
      commit({ ...d, at, startedAt: d.startedAt ?? (at === 'cover' ? null : Date.now()) });
      window.scrollTo({ top: 0 });
    },
    [commit],
  );

  const submit = useCallback(async () => {
    const d = draftRef.current;
    if (!d || inFlight.current) return;
    inFlight.current = true;
    setPhase({ kind: 'saving' });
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
          // A short, deliberate pause so the receipt "prints" rather than flashing.
          attempt === 0 ? wait(1100) : Promise.resolve(),
        ]);
        const body = (await res.json().catch(() => ({}))) as { ok?: boolean; fields?: string[]; stats?: Stats | null };
        if (res.ok && body.ok) {
          result = { kind: 'done', answers: d.answers, stats: body.stats ?? null };
          break;
        }
        if (res.status === 422) {
          result = { kind: 'error', error: 'invalid', slide: body.fields?.map((f) => FIELD_TO_SLIDE[f.split('.')[0]]).find(Boolean) };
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

  const next = useCallback(() => {
    const d = draftRef.current;
    if (!d || d.at === 'cover') return;
    if (!slideDone(d.at, d.answers)) return;
    const slides = slidesFor(d.answers);
    const i = slides.indexOf(d.at);
    if (i === slides.length - 1) return void submit();
    go(slides[i + 1], 1);
  }, [go, submit]);

  const back = useCallback(() => {
    const d = draftRef.current;
    if (!d || d.at === 'cover') return;
    const slides = slidesFor(d.answers);
    const i = slides.indexOf(d.at);
    go(i <= 0 ? 'cover' : slides[i - 1], -1);
  }, [go]);

  const update: Update = useCallback(
    (patch, opts) => {
      const d = draftRef.current;
      if (!d || d.at === 'cover') return;
      const at = d.at;
      const answers = { ...d.answers, ...patch };
      commit({ ...d, answers });
      const typing = 'annoyance' in patch || 'last_dish' in patch || 'area_other' in patch || 'budget_max' in patch;
      if (!typing) play('week' in patch ? 'stamp' : 'select', soundRef.current);
      // Move on by itself on a fresh slide once it's complete. Coming back to change something never jumps ahead.
      if (opts?.advance && !revisit.current && slideDone(at, answers)) {
        window.clearTimeout(autoTimer.current);
        autoTimer.current = window.setTimeout(next, at === 'week' ? 1300 : at === 'pain' ? 600 : 420);
      }
    },
    [commit, next],
  );

  // Keyboard: number keys pick options, Enter continues, Backspace goes back (never while typing).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (phase.kind !== 'form' || e.metaKey || e.ctrlKey || e.altKey || e.isComposing) return;
      const d = draftRef.current;
      if (!d || d.at === 'cover') return;
      const t = e.target as HTMLElement;
      const typing = !!t.closest('input, textarea, [contenteditable]');
      if (e.key === 'Enter' && !e.shiftKey) {
        if (t.closest('textarea, button, a, input[type="range"]')) return;
        e.preventDefault();
        next();
      } else if (!typing && e.key === 'Backspace') {
        e.preventDefault();
        back();
      } else if (!typing && /^[1-9]$/.test(e.key)) {
        const box = slideBox.current;
        const group = box?.querySelector('[data-group]:not([data-complete])') ?? box?.querySelector('[data-group]');
        const option = group?.querySelectorAll<HTMLButtonElement>('[data-option]')[Number(e.key) - 1];
        if (option) {
          e.preventDefault();
          option.click();
          option.focus({ preventScroll: true });
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [back, next, phase.kind]);

  // Each new slide puts focus on its question once it has slid in (screen readers announce it; keyboards start there).
  const focusQuestion = (variant: unknown) => {
    if (variant === 'center' && draftRef.current?.at !== 'cover') headRef.current?.focus({ preventScroll: true });
  };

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
    commit(d);
    setPhase({ kind: 'form' });
    window.scrollTo({ top: 0 });
  };

  if (!draft) return <div className="min-h-dvh bg-cream" aria-busy="true" />;

  const a = draft.answers;
  const slides = slidesFor(a);
  const onSlide = phase.kind === 'form' && draft.at !== 'cover';
  const slideAt = onSlide ? (draft.at as SlideId) : null;
  const idx = slideAt ? slides.indexOf(slideAt) : -1;
  const bg = slideAt ? SECTION_BG[SECTION[slideAt]] : phase.kind === 'done' ? '#fbe9c2' : COVER_BG;
  const done = slideAt ? slideDone(slideAt, a) : false;
  const last = idx === slides.length - 1;

  let content: React.ReactNode;
  let key: string;
  if (phase.kind === 'done') {
    key = 'done';
    content = <Done answers={phase.answers} stats={phase.stats} onAnother={another} sound={sound} onToggleSound={toggleSound} />;
  } else if (phase.kind === 'saving') {
    key = 'saving';
    content = <Saving />;
  } else if (phase.kind === 'error') {
    key = 'error';
    content = (
      <SaveError
        kind={phase.error}
        busy={false}
        onRetry={() => void submit()}
        onReview={() => {
          setPhase({ kind: 'form' });
          go(phase.slide ?? slides[slides.length - 1], -1);
        }}
      />
    );
  } else if (!slideAt) {
    key = 'cover';
    content = (
      <Cover
        resume={!!draft.startedAt && Object.values(a).some((v) => (Array.isArray(v) ? v.some(Boolean) : v !== null && v !== ''))}
        count={slides.length}
        onStart={() => {
          play('tap', soundRef.current);
          const d = draftRef.current!;
          const firstOpen = slidesFor(d.answers).find((s) => !slideDone(s, d.answers)) ?? slidesFor(d.answers)[0];
          go(d.startedAt ? firstOpen : 'role', 1);
        }}
        honeypot={draft.honeypot}
        setHoneypot={(v) => commit({ ...draftRef.current!, honeypot: v })}
      />
    );
  } else {
    key = slideAt;
    const Slide = SLIDES[slideAt];
    content = (
      <div ref={slideBox}>
        <Slide a={a} update={update} order={draft.order} headRef={headRef} />
      </div>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
      <motion.div className="min-h-dvh" initial={false} animate={{ backgroundColor: bg }} transition={{ duration: 0.5 }}>
        <div className="mx-auto flex min-h-dvh w-full max-w-[34rem] flex-col px-4 sm:px-6">
          {onSlide && (
            <header className="sticky top-0 z-20 -mx-4 px-4 pb-2 pt-[max(0.75rem,env(safe-area-inset-top))] sm:-mx-6 sm:px-6" style={{ background: `linear-gradient(${bg} 75%, transparent)` }}>
              {/* Story bars: one per question. */}
              <div className="flex gap-1" aria-hidden>
                {slides.map((s, i) => (
                  <span key={s} className="h-1.5 flex-1 overflow-hidden rounded-full bg-ink/12">
                    <motion.span className="block h-full rounded-full bg-ink" initial={false} animate={{ width: i < idx ? '100%' : i === idx ? (done ? '100%' : '35%') : '0%' }} transition={{ duration: 0.35, ease: 'easeOut' }} />
                  </span>
                ))}
              </div>
              <div className="mt-2.5 flex items-center justify-between">
                <button type="button" onClick={back} className="-ml-2 inline-flex min-h-10 items-center gap-1 rounded-full px-2 text-[0.95rem] font-semibold text-ink-soft hover:text-ink" aria-label="Back to the previous question">
                  <svg viewBox="0 0 20 20" className="size-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                    <path d="M12.5 4.5 7 10l5.5 5.5" />
                  </svg>
                  Back
                </button>
                <p className="text-sm font-semibold text-ink-soft" aria-live="polite">
                  <span className="sr-only">Question </span>
                  {idx + 1} <span className="text-ink-mute">of {slides.length}</span>
                </p>
                <SoundToggle on={sound} onToggle={toggleSound} />
              </div>
            </header>
          )}

          <main className={cx('flex-1', onSlide ? 'pb-32 pt-3' : '')}>
            <AnimatePresence mode="wait" custom={dir} initial={false}>
              <motion.div
                key={key}
                custom={dir}
                variants={{
                  enter: (d: number) => ({ opacity: 0, x: d * 40 }),
                  center: { opacity: 1, x: 0 },
                  exit: (d: number) => ({ opacity: 0, x: d * -40 }),
                }}
                initial="enter"
                animate="center"
                exit="exit"
                onAnimationComplete={phase.kind === 'form' ? focusQuestion : undefined}
                transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              >
                {content}
              </motion.div>
            </AnimatePresence>
          </main>

          {onSlide && (
            <div className="pointer-events-none sticky bottom-0 z-20 -mx-4 px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-6 sm:-mx-6 sm:px-6" style={{ background: `linear-gradient(transparent, ${bg} 40%)` }}>
              <AnimatePresence>
                {(done || last) && (
                  <motion.div className="pointer-events-auto" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 16 }} transition={{ duration: 0.2 }}>
                    <Button variant={last ? 'coral' : 'primary'} onClick={next} disabled={!done} className="w-full">
                      {last ? 'Finish' : slideAt === 'annoy' && !a.annoyance.trim() ? 'Skip' : 'Next'}
                      {!last && (
                        <svg viewBox="0 0 20 20" className="size-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden>
                          <path d="M4 10h11M11 5.5 15.5 10 11 14.5" />
                        </svg>
                      )}
                    </Button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}
        </div>
      </motion.div>
    </MotionConfig>
  );
}
