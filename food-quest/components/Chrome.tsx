'use client';

import { motion } from 'motion/react';
import { cx } from './ui';

export const STUDY_NAME = 'Lunch, honestly.';

export function Wordmark({ className, compact = false }: { className?: string; compact?: boolean }) {
  return (
    <span className={cx('inline-flex items-center gap-2', className)}>
      <svg viewBox="0 0 24 24" className="size-6" aria-hidden>
        <circle cx="12" cy="12" r="11" fill="#e85d3f" />
        <path d="M6.5 13.5h11a5.5 5.5 0 0 1-11 0Z" fill="#fffbf3" />
        <path d="M9.5 10.5c-.8-1 .8-1.7 0-2.8M12.5 10.5c-.8-1 .8-1.7 0-2.8" stroke="#fffbf3" strokeWidth="1.4" strokeLinecap="round" fill="none" />
      </svg>
      <span className={cx('font-display font-semibold tracking-tight', compact ? 'hidden text-[1.02rem] min-[380px]:inline' : 'text-[1.05rem]')}>{STUDY_NAME}</span>
    </span>
  );
}

function ClockPill({ time, sun }: { time: string; sun: number | null }) {
  const icon =
    sun === null ? (
      <span className="font-mono text-[0.7rem] font-black text-coral">◀◀</span>
    ) : sun > 0.92 ? (
      <svg viewBox="0 0 20 20" className="size-4" aria-hidden>
        <path d="M13 3a7 7 0 1 0 4 10.5A5.5 5.5 0 1 1 13 3z" fill="#fbe9c2" stroke="#16332a" strokeWidth="1.6" />
      </svg>
    ) : (
      <svg viewBox="0 0 20 20" className="size-4" aria-hidden>
        <circle cx="10" cy="10" r="4.5" fill="#f2b544" stroke="#16332a" strokeWidth="1.6" />
        {Array.from({ length: 8 }, (_, i) => (
          <path key={i} d="M10 1.5v2" stroke="#f2b544" strokeWidth="1.8" strokeLinecap="round" transform={`rotate(${i * 45} 10 10)`} />
        ))}
      </svg>
    );
  return (
    <motion.span key={time} initial={{ y: -8, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="inline-flex h-9 items-center gap-1.5 rounded-full border-2 border-line bg-paper px-3 text-sm font-bold tabular-nums">
      {icon}
      {time}
    </motion.span>
  );
}

export function SoundToggle({ on, onToggle }: { on: boolean; onToggle: () => void }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={on}
      aria-label={on ? 'Sound on. Turn sound off' : 'Sound off. Turn sound on'}
      className="grid size-9 place-items-center rounded-full border-2 border-line bg-paper text-ink transition-colors hover:border-line-strong"
    >
      <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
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

/** Header: wordmark, in-game clock, sound toggle, and a day-track progress bar with the sun riding along it. */
export function Header({
  step,
  total,
  clock,
  sound,
  onToggleSound,
}: {
  step?: number;
  total?: number;
  clock?: { time: string; sun: number | null };
  sound: boolean;
  onToggleSound: () => void;
}) {
  const show = step !== undefined && total !== undefined;
  const pct = show ? (step / total) * 100 : 0;
  return (
    <header>
      <div className="flex min-h-10 items-center justify-between gap-2">
        <Wordmark compact={show} />
        <div className="flex items-center gap-2">
          {clock && <ClockPill time={clock.time} sun={clock.sun} />}
          <SoundToggle on={sound} onToggle={onToggleSound} />
        </div>
      </div>
      {show && (
        <div className="mt-3 flex items-center gap-3">
          <div
            className="relative h-2 flex-1 rounded-full bg-line/70"
            role="progressbar"
            aria-label="Progress"
            aria-valuemin={0}
            aria-valuemax={total}
            aria-valuenow={step}
            aria-valuetext={`Question ${step} of ${total}`}
          >
            <motion.div className="absolute inset-y-0 left-0 rounded-full bg-coral" initial={false} animate={{ width: `${pct}%` }} transition={{ type: 'spring', stiffness: 120, damping: 20 }} />
            <motion.span
              className="absolute top-1/2 grid size-5 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-2 border-ink bg-gold"
              initial={false}
              animate={{ left: `${pct}%` }}
              transition={{ type: 'spring', stiffness: 120, damping: 20 }}
              aria-hidden
            />
          </div>
          <span className="shrink-0 text-xs font-bold tabular-nums text-ink-mute">
            {step}/{total}
          </span>
        </div>
      )}
    </header>
  );
}
