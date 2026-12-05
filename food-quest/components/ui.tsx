'use client';

import { motion } from 'motion/react';
import { forwardRef, useRef, type KeyboardEvent, type ReactNode } from 'react';

const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ');

/** Arrow-key navigation between options, like a native radio group. */
export function onGroupKeys(e: KeyboardEvent<HTMLDivElement>) {
  const keys = ['ArrowDown', 'ArrowRight', 'ArrowUp', 'ArrowLeft'];
  if (!keys.includes(e.key)) return;
  const items = [...e.currentTarget.querySelectorAll<HTMLButtonElement>('[data-option]:not([disabled])')];
  const i = items.indexOf(document.activeElement as HTMLButtonElement);
  if (i < 0) return;
  e.preventDefault();
  const next = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? (i + 1) % items.length : (i - 1 + items.length) % items.length;
  items[next].focus();
}

export function Button({
  children,
  onClick,
  disabled,
  variant = 'primary',
  className,
  type = 'button',
  ...rest
}: {
  children: ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  variant?: 'primary' | 'coral' | 'ghost' | 'quiet';
  className?: string;
  type?: 'button' | 'submit';
} & Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'onClick' | 'disabled' | 'type' | 'className' | 'children'>) {
  return (
    <motion.button
      type={type}
      onClick={onClick}
      disabled={disabled}
      whileTap={disabled ? undefined : { scale: 0.97 }}
      className={cx(
        'inline-flex min-h-13 items-center justify-center gap-2 rounded-full px-6 text-[1.02rem] font-semibold transition-[background-color,color,opacity,box-shadow] duration-200 disabled:cursor-not-allowed',
        variant === 'primary' && 'bg-ink text-cream shadow-[var(--shadow-lift)] hover:bg-[#0f2620] disabled:bg-line disabled:text-ink-mute disabled:shadow-none',
        variant === 'coral' && 'bg-coral text-paper shadow-[var(--shadow-lift)] hover:bg-coral-deep disabled:bg-line disabled:text-ink-mute disabled:shadow-none',
        variant === 'ghost' && 'border-2 border-line bg-paper text-ink hover:border-line-strong',
        variant === 'quiet' && 'min-h-11 px-3 text-ink-soft underline decoration-line-strong underline-offset-4 hover:text-ink',
        className,
      )}
      {...(rest as object)}
    >
      {children}
    </motion.button>
  );
}

export const TextField = forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement> & { label: string; hideLabel?: boolean }>(
  function TextField({ label, hideLabel, className, id, ...props }, ref) {
    const fallback = useRef(`f-${Math.random().toString(36).slice(2, 8)}`);
    const fid = id ?? fallback.current;
    return (
      <div className={className}>
        <label htmlFor={fid} className={hideLabel ? 'sr-only' : 'mb-2 block text-sm font-semibold text-ink-soft'}>
          {label}
        </label>
        <input
          ref={ref}
          id={fid}
          {...props}
          className="block min-h-13 w-full rounded-2xl border-2 border-line bg-paper px-4 py-3 text-[1.05rem] text-ink shadow-[var(--shadow-card)] outline-none transition-colors placeholder:text-ink-mute/80 focus:border-ink focus-visible:outline-none"
        />
      </div>
    );
  },
);

export { cx };
