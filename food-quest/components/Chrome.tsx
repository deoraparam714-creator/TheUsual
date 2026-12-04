'use client';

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
