'use client';

import { motion } from 'motion/react';
import { forwardRef, useRef, type KeyboardEvent, type ReactNode } from 'react';

const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ');

function Check({ on }: { on: boolean }) {
  return (
    <span
      className={cx(
        'grid size-7 shrink-0 place-items-center rounded-full border-2 transition-colors duration-200',
        on ? 'border-coral bg-coral' : 'border-line-strong bg-paper',
      )}
      aria-hidden
    >
      <motion.svg
        viewBox="0 0 16 16"
        className="size-3.5"
        initial={false}
        animate={{ scale: on ? 1 : 0, rotate: on ? 0 : -30 }}
        transition={{ type: 'spring', stiffness: 520, damping: 22 }}
      >
        <path d="M3.5 8.5 6.5 11.5 12.5 4.5" fill="none" stroke="#fffbf3" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
      </motion.svg>
    </span>
  );
}

/** Arrow-key navigation between options, like a native radio group. */
function onGroupKeys(e: KeyboardEvent<HTMLDivElement>) {
  const keys = ['ArrowDown', 'ArrowRight', 'ArrowUp', 'ArrowLeft'];
  if (!keys.includes(e.key)) return;
  const items = [...e.currentTarget.querySelectorAll<HTMLButtonElement>('[data-option]:not([disabled])')];
  const i = items.indexOf(document.activeElement as HTMLButtonElement);
  if (i < 0) return;
  e.preventDefault();
  const next = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? (i + 1) % items.length : (i - 1 + items.length) % items.length;
  items[next].focus();
}

export function OptionGroup({ label, multi = false, children, className }: { label: string; multi?: boolean; children: ReactNode; className?: string }) {
  return (
    <div role={multi ? 'group' : 'radiogroup'} aria-label={label} onKeyDown={onGroupKeys} className={className}>
      {children}
    </div>
  );
}

type OptionProps = {
  label: ReactNode;
  hint?: ReactNode;
  selected: boolean;
  onSelect: () => void;
  multi?: boolean;
  dimmed?: boolean;
  index?: number;
  large?: boolean;
  /** Square-ish tile: label bottom-left, check top-right. */
  tile?: boolean;
  /** Optional illustration before the label. */
  art?: ReactNode;
};

export function OptionCard({ label, hint, selected, onSelect, multi = false, dimmed = false, index = 0, large = false, tile = false, art }: OptionProps) {
  return (
    <motion.button
      type="button"
      data-option
      role={multi ? 'checkbox' : 'radio'}
      aria-checked={selected}
      onClick={onSelect}
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: dimmed && !selected ? 0.45 : 1, y: 0 }}
      transition={{ delay: 0.06 + index * 0.035, duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
      whileTap={{ scale: 0.975 }}
      className={cx(
        'group relative flex w-full rounded-[var(--radius-card)] border-2 text-left transition-[background-color,border-color,color,box-shadow] duration-200',
        tile ? 'min-h-[6.25rem] flex-col items-start justify-end px-4 pb-4 pt-12' : large ? 'min-h-[4.25rem] items-center gap-4 px-5 py-4' : 'min-h-[3.6rem] items-center gap-4 px-4 py-3',
        selected ? 'border-ink bg-ink text-cream shadow-[var(--shadow-lift)]' : 'border-line bg-paper text-ink shadow-[var(--shadow-card)] hover:border-line-strong',
      )}
    >
      {art && <span className="shrink-0">{art}</span>}
      <span className={tile ? 'block' : 'min-w-0 flex-1'}>
        <span className={cx('block font-medium leading-snug', large ? 'text-[1.12rem]' : 'text-[1.02rem]')}>{label}</span>
        {hint && <span className={cx('mt-0.5 block text-sm', selected ? 'text-cream/70' : 'text-ink-mute')}>{hint}</span>}
      </span>
      {tile ? (
        <span className="absolute right-3 top-3">
          <Check on={selected} />
        </span>
      ) : (
        <Check on={selected} />
      )}
    </motion.button>
  );
}

export function Chip({ label, selected, onSelect, multi = false, dimmed = false, index = 0, icon }: Omit<OptionProps, 'hint' | 'large'> & { label: string; icon?: ReactNode }) {
  return (
    <motion.button
      type="button"
      data-option
      role={multi ? 'checkbox' : 'radio'}
      aria-checked={selected}
      onClick={onSelect}
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: dimmed && !selected ? 0.42 : 1, scale: 1 }}
      transition={{ delay: 0.04 + index * 0.025, type: 'spring', stiffness: 420, damping: 28 }}
      whileTap={{ scale: 0.95 }}
      className={cx(
        'inline-flex min-h-11 items-center gap-2 rounded-full border-2 px-4 py-2 text-[0.95rem] font-medium transition-colors duration-200',
        selected ? 'border-ink bg-ink text-cream' : 'border-line bg-paper text-ink hover:border-line-strong',
      )}
    >
      {icon}
      {selected && !icon && (
        <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} className="size-2 rounded-full bg-coral" aria-hidden transition={{ type: 'spring', stiffness: 600, damping: 20 }} />
      )}
      {label}
    </motion.button>
  );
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
