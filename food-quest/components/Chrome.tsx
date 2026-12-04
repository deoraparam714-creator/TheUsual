'use client';

import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { LEVELS, TOTAL_QUESTIONS } from '@/lib/questions';
import { cx } from './ui';

export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={cx('inline-flex items-center gap-2', className)}>
      <svg viewBox="0 0 24 24" className="size-6" aria-hidden>
        <circle cx="12" cy="12" r="11" fill="#e85d3f" />
        <path d="M6.5 13.5h11a5.5 5.5 0 0 1-11 0Z" fill="#fffbf3" />
        <path d="M9.5 10.5c-.8-1 .8-1.7 0-2.8M12.5 10.5c-.8-1 .8-1.7 0-2.8" stroke="#fffbf3" strokeWidth="1.4" strokeLinecap="round" fill="none" />
      </svg>
      <span className="font-display text-[1.05rem] font-semibold tracking-tight">The Food Quest</span>
    </span>
  );
}

function XpChip({ xp }: { xp: number }) {
  const prev = useRef(xp);
  const [gain, setGain] = useState<{ n: number; key: number } | null>(null);
  useEffect(() => {
    if (xp > prev.current) setGain({ n: xp - prev.current, key: Date.now() });
    prev.current = xp;
  }, [xp]);
  return (
    <span className="relative inline-flex items-center gap-1.5 rounded-full border-2 border-line bg-paper px-3 py-1 text-sm font-bold tabular-nums" aria-label={`${xp} XP`}>
      <svg viewBox="0 0 16 16" className="size-4" aria-hidden>
        <path d="M8 1.5 9.9 5.8l4.6.4-3.5 3 1.1 4.5L8 11.3l-4.1 2.4 1.1-4.5-3.5-3 4.6-.4z" fill="#f2b544" stroke="#16332a" strokeWidth="1.1" strokeLinejoin="round" />
      </svg>
      <motion.span key={xp} initial={{ y: -6, opacity: 0.4 }} animate={{ y: 0, opacity: 1 }}>
        {xp}
      </motion.span>
      <span className="text-ink-mute">XP</span>
      <AnimatePresence>
        {gain && (
          <motion.span
            key={gain.key}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: -22 }}
            exit={{ opacity: 0, y: -34 }}
            transition={{ duration: 0.7, ease: 'easeOut' }}
            onAnimationComplete={() => setGain(null)}
            className="pointer-events-none absolute right-2 top-0 text-sm font-bold text-coral"
            aria-hidden
          >
            +{gain.n}
          </motion.span>
        )}
      </AnimatePresence>
    </span>
  );
}

function SoundToggle({ on, onToggle }: { on: boolean; onToggle: () => void }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={on}
      aria-label={on ? 'Sound on. Turn sound off' : 'Sound off. Turn sound on'}
      className="grid size-10 place-items-center rounded-full border-2 border-line bg-paper text-ink transition-colors hover:border-line-strong"
    >
      <svg viewBox="0 0 24 24" className="size-[18px]" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="currentColor" />
        {on ? (
          <>
            <path d="M15.5 9a4.2 4.2 0 0 1 0 6" />
            <path d="M18 6.5a8 8 0 0 1 0 11" />
          </>
        ) : (
          <path d="m16 9.5 5 5m0-5-5 5" />
        )}
      </svg>
    </button>
  );
}

export function Header({ xp, sound, onToggleSound, showXp }: { xp: number; sound: boolean; onToggleSound: () => void; showXp: boolean }) {
  return (
    <header className="flex items-center justify-between gap-3">
      <Wordmark />
      <div className="flex items-center gap-2">
        {showXp && <XpChip xp={xp} />}
        <SoundToggle on={sound} onToggle={onToggleSound} />
      </div>
    </header>
  );
}

/** Three level segments, each filling as its questions are answered. */
export function Progress({ answered, currentLevel }: { answered: number; currentLevel: number }) {
  let before = 0;
  return (
    <div className="mt-5">
      <div className="flex items-center justify-between text-xs font-semibold text-ink-mute">
        <span>
          Level {currentLevel} <span className="text-line-strong">/</span> 3
        </span>
        <span className="tabular-nums">
          {answered} of {TOTAL_QUESTIONS} done
        </span>
      </div>
      <div
        className="mt-2 flex gap-1.5"
        role="progressbar"
        aria-label="Quest progress"
        aria-valuemin={0}
        aria-valuemax={TOTAL_QUESTIONS}
        aria-valuenow={answered}
        aria-valuetext={`${answered} of ${TOTAL_QUESTIONS} questions answered`}
      >
        {LEVELS.map((l) => {
          const n = l.questions.length;
          const done = Math.min(n, Math.max(0, answered - before));
          before += n;
          return (
            <div key={l.n} className="relative h-2.5 overflow-hidden rounded-full bg-line/70" style={{ flex: n }}>
              <motion.div
                className={cx('absolute inset-y-0 left-0 rounded-full', done === n ? 'bg-ink' : 'bg-coral')}
                initial={false}
                animate={{ width: `${(done / n) * 100}%` }}
                transition={{ type: 'spring', stiffness: 140, damping: 22 }}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}
