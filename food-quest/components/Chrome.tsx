'use client';

import { motion } from 'motion/react';
import { cx } from './ui';

export const STUDY_NAME = 'Lunch, honestly.';

export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={cx('inline-flex items-center gap-2', className)}>
      <svg viewBox="0 0 24 24" className="size-6" aria-hidden>
        <circle cx="12" cy="12" r="11" fill="#e85d3f" />
        <path d="M6.5 13.5h11a5.5 5.5 0 0 1-11 0Z" fill="#fffbf3" />
        <path d="M9.5 10.5c-.8-1 .8-1.7 0-2.8M12.5 10.5c-.8-1 .8-1.7 0-2.8" stroke="#fffbf3" strokeWidth="1.4" strokeLinecap="round" fill="none" />
      </svg>
      <span className="font-display text-[1.05rem] font-semibold tracking-tight">{STUDY_NAME}</span>
    </span>
  );
}

/** Header with a thin progress bar. `step` is 1-based; omit both to hide progress. */
export function Header({ step, total }: { step?: number; total?: number }) {
  const show = step !== undefined && total !== undefined;
  return (
    <header>
      <div className="flex min-h-10 items-center justify-between gap-3">
        <Wordmark />
        {show && (
          <span className="text-sm font-semibold tabular-nums text-ink-mute">
            {step} <span className="text-line-strong">/</span> {total}
          </span>
        )}
      </div>
      {show && (
        <div
          className="mt-3 h-1.5 overflow-hidden rounded-full bg-line/70"
          role="progressbar"
          aria-label="Progress"
          aria-valuemin={0}
          aria-valuemax={total}
          aria-valuenow={step}
          aria-valuetext={`Question ${step} of ${total}`}
        >
          <motion.div
            className="h-full rounded-full bg-coral"
            initial={false}
            animate={{ width: `${(step / total) * 100}%` }}
            transition={{ type: 'spring', stiffness: 140, damping: 22 }}
          />
        </div>
      )}
    </header>
  );
}
