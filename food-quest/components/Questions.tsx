'use client';

import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { outsideCount, type Answers } from '@/lib/answers';
import type { Order } from '@/lib/client/session';
import {
  AGE_GROUPS,
  AREAS,
  BUDGET,
  CHANNELS,
  DAYS,
  DECIDE_WHEN,
  DIETS,
  FELT,
  LIMITS,
  LIVING,
  LUNCH_SOURCES,
  MAX_FELT,
  MAX_PRIORITIES,
  MAX_TRIGGERS,
  PAINS,
  PRICES,
  PRIORITIES,
  ROLES,
  TIME_AVAILABLE,
  TRIGGERS,
  budgetLabel,
  labelOf,
  type Option,
  type QuestionId,
} from '@/lib/questions';
import { Chip, OptionCard, OptionGroup, TextField, cx } from './ui';

export type QProps = {
  a: Answers;
  /** Update answers without moving on. */
  set: (patch: Partial<Answers>) => void;
  /** Update a choice; may move on automatically the first time the screen becomes complete. */
  pick: (patch: Partial<Answers>, autoAdvance: boolean) => void;
  order: Order;
};

type Copy = { title: React.ReactNode; helper?: React.ReactNode };

export const QUESTION_COPY: Record<QuestionId, (a: Answers) => Copy> = {
  you: () => ({ title: 'First, a bit about you.' }),
  where: () => ({ title: 'Where are you at lunchtime on most weekdays?', helper: 'Just the area. No exact addresses.' }),
  week: () => ({ title: 'Think about last week. Where did each lunch come from?', helper: 'If last week was unusual, use your last normal week.' }),
  last: () => ({ title: 'Your last lunch that wasn’t from home.', helper: 'That one specific lunch, not a typical one.' }),
  timing: () => ({ title: 'When do you usually decide what to have for lunch?' }),
  felt: () => ({ title: 'After that lunch, you felt…', helper: `Pick up to ${MAX_FELT}.` }),
  annoy: () => ({ title: 'In one line: what’s the most annoying thing about weekday lunch?', helper: 'Optional. Say it the way you’d tell a friend.' }),
  pain: () => ({ title: 'Which of these bothers you most?', helper: 'Pick one.' }),
  trigger: () => ({ title: 'What would make you buy lunch on a weekday?', helper: `Pick up to ${MAX_TRIGGERS}.` }),
  wants: () => ({ title: 'What matters most in a weekday lunch?', helper: `Pick up to ${MAX_PRIORITIES}.` }),
};

// ── Building blocks

function Field({ label, children, className }: { label: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={className}>
      <p className="mb-2.5 text-sm font-semibold text-ink-soft" aria-hidden>
        {label}
      </p>
      {children}
    </div>
  );
}

/** One row of single-choice chips. */
function ChipRow({ label, options, value, onPick, start = 0 }: { label: string; options: readonly Option[]; value: string | null; onPick: (code: string) => void; start?: number }) {
  return (
    <Field label={label}>
      <OptionGroup label={label} className="flex flex-wrap gap-2">
        {options.map((o, i) => (
          <Chip key={o.code} index={start + i} label={o.label} selected={value === o.code} onSelect={() => onPick(o.code)} />
        ))}
      </OptionGroup>
    </Field>
  );
}

/** Multi-select chips with a visible "n of max" counter; a tap past the limit shakes the counter instead of selecting. */
function MultiPick({
  label,
  options,
  order,
  value,
  max,
  onChange,
  exclusive,
  cards = false,
}: {
  label: string;
  options: readonly Option[];
  order: string[];
  value: string[];
  max: number;
  onChange: (next: string[]) => void;
  /** A code that can't be combined with others (e.g. "Nothing"). */
  exclusive?: string;
  cards?: boolean;
}) {
  const [bump, setBump] = useState(0);
  const n = value.length;
  const full = n >= max;
  const toggle = (code: string) => {
    if (value.includes(code)) return onChange(value.filter((c) => c !== code));
    if (code === exclusive) return onChange([code]);
    const base = value.filter((c) => c !== exclusive);
    if (base.length >= max) return setBump((b) => b + 1);
    onChange([...base, code]);
  };
  return (
    <>
      <div className="mb-4 flex items-center gap-2" aria-live="polite">
        <div className="flex gap-1.5" aria-hidden>
          {Array.from({ length: max }, (_, i) => (
            <motion.span key={i} className="size-2.5 rounded-full border-2 border-ink" animate={{ backgroundColor: i < n ? '#e85d3f' : '#fffbf3', scale: i < n ? [1, 1.35, 1] : 1 }} transition={{ duration: 0.3 }} />
          ))}
        </div>
        <p key={bump} className={cx('text-sm font-semibold tabular-nums text-ink-mute', bump > 0 && full && 'animate-shake text-coral-deep')}>
          {n} of {max} picked{bump > 0 && full ? '. Tap one to swap it out.' : ''}
        </p>
      </div>
      <OptionGroup label={label} multi className={cards ? 'grid gap-2.5' : 'flex flex-wrap gap-2'}>
        {order.map((code, i) => {
          const selected = value.includes(code);
          const dimmed = full && !selected && code !== exclusive;
          return cards ? (
            <OptionCard key={code} index={i} multi label={labelOf(options, code)} selected={selected} dimmed={dimmed} onSelect={() => toggle(code)} />
          ) : (
            <Chip key={code} index={i} multi label={labelOf(options, code)} selected={selected} dimmed={dimmed} onSelect={() => toggle(code)} />
          );
        })}
      </OptionGroup>
    </>
  );
}

// ── 1. You

function You({ a, pick }: QProps) {
  return (
    <div className="grid gap-7">
      <ChipRow label="I’m a…" options={ROLES} value={a.role} onPick={(role) => pick({ role }, true)} />
      <ChipRow label="Age" options={AGE_GROUPS} value={a.age_group} onPick={(age_group) => pick({ age_group }, true)} start={5} />
      <ChipRow label="I live…" options={LIVING} value={a.living} onPick={(living) => pick({ living }, true)} start={11} />
    </div>
  );
}

// ── 2. Where + diet

function Where({ a, set, pick }: QProps) {
  return (
    <div className="grid gap-7">
      <div>
        <ChipRow label="Area" options={AREAS} value={a.area} onPick={(area) => set({ area })} />
        <AnimatePresence>
          {a.area === 'other' && (
            <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
              <TextField label="Which area? (optional)" value={a.area_other} onChange={(e) => set({ area_other: e.target.value })} placeholder="e.g. Yelahanka" maxLength={LIMITS.areaOther} autoComplete="off" className="pt-3" />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      <ChipRow label="And you eat…" options={DIETS} value={a.diet} onPick={(diet) => pick({ diet }, a.area !== 'other')} start={11} />
    </div>
  );
}

// ── 3. Last week, Monday to Friday

const SOURCE_STYLE: Record<string, { bg: string; fg: string }> = {
  home: { bg: '#dfe7d6', fg: '#16332a' },
  canteen: { bg: '#fbe9c2', fg: '#16332a' },
  app: { bg: '#e85d3f', fg: '#fffbf3' },
  out: { bg: '#16332a', fg: '#fffbf3' },
  mess: { bg: '#f2b544', fg: '#16332a' },
  skipped: { bg: '#fffbf3', fg: '#7d8a83' },
};

export function SourceIcon({ code, className = 'size-6' }: { code: string; className?: string }) {
  const p = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.9, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      {code === 'home' && <path {...p} d="M4 11.5 12 5l8 6.5V19a1 1 0 0 1-1 1h-4.5v-5h-5v5H5a1 1 0 0 1-1-1z" />}
      {code === 'canteen' && <path {...p} d="M3.5 16.5h17M5.5 16.5a6.5 6.5 0 0 1 13 0M12 7.5V6M10.5 6h3M5 19.5h14" />}
      {code === 'app' && <path {...p} d="M8.5 3.5h7a1 1 0 0 1 1 1v15a1 1 0 0 1-1 1h-7a1 1 0 0 1-1-1v-15a1 1 0 0 1 1-1zM11 17.5h2" />}
      {code === 'out' && <path {...p} d="M4 9.5 5.5 4.5h13L20 9.5M4 9.5h16M5 9.5V20h14V9.5M9.5 20v-5h5v5" />}
      {code === 'mess' && <path {...p} d="M6.5 7.5h11v4h-11zM6.5 11.5h11v4h-11zM6.5 15.5h11v3a1 1 0 0 1-1 1h-9a1 1 0 0 1-1-1zM9.5 7.5v-2a1 1 0 0 1 1-1h3a1 1 0 0 1 1 1v2" />}
      {code === 'skipped' && (
        <>
          <circle {...p} cx="12" cy="12" r="8" />
          <path {...p} d="M12 8v4l2.5 2" />
        </>
      )}
    </svg>
  );
}

function Week({ a, set }: QProps) {
  const firstEmpty = a.week.findIndex((d) => !d);
  const [active, setActive] = useState<number | null>(firstEmpty === -1 ? null : firstEmpty);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const choose = (code: string) => {
    if (active === null) return;
    const week = [...a.week];
    week[active] = code;
    set({ week });
    // Move to the next empty day after a beat, so the plate filling in is visible.
    const nextEmpty = week.findIndex((d) => !d);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setActive(nextEmpty === -1 ? null : nextEmpty), 220);
  };

  const sameAllWeek = () => {
    const first = a.week[0];
    if (!first) return;
    set({ week: a.week.map((d) => d ?? first) });
    setActive(null);
  };

  const filled = a.week.filter(Boolean).length;
  const outside = outsideCount(a.week);
  const onlyMonday = a.week[0] && filled === 1;

  return (
    <div>
      <ol className="grid grid-cols-5 gap-2" aria-label="Last week’s lunches">
        {DAYS.map((day, i) => {
          const code = a.week[i];
          const style = code ? SOURCE_STYLE[code] : null;
          const isActive = active === i;
          return (
            <li key={day}>
              <button
                type="button"
                onClick={() => setActive(i)}
                aria-pressed={isActive}
                aria-label={`${day}: ${code ? labelOf(LUNCH_SOURCES, code) : 'not set'}. ${code ? 'Change' : 'Set'}`}
                className="group flex w-full flex-col items-center gap-1.5"
              >
                <motion.span
                  className={cx(
                    'grid aspect-square w-full max-w-16 place-items-center rounded-full border-2 transition-shadow',
                    isActive ? 'border-ink shadow-[0_0_0_4px_rgb(232_93_63/0.25)]' : code ? 'border-ink/80' : 'border-dashed border-line-strong',
                  )}
                  animate={{ backgroundColor: style?.bg ?? '#fffbf3', color: style?.fg ?? '#7d8a83', scale: isActive ? 1.06 : 1 }}
                  transition={{ type: 'spring', stiffness: 380, damping: 24 }}
                >
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.span key={code ?? 'empty'} initial={{ scale: 0.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.4, opacity: 0 }} transition={{ duration: 0.16 }}>
                      {code ? <SourceIcon code={code} className="size-[clamp(1.1rem,6vw,1.6rem)]" /> : <span className="text-xs font-bold">?</span>}
                    </motion.span>
                  </AnimatePresence>
                </motion.span>
                <span className={cx('text-xs font-bold uppercase tracking-wider', isActive ? 'text-ink' : 'text-ink-mute')}>{day.slice(0, 3)}</span>
              </button>
            </li>
          );
        })}
      </ol>

      <AnimatePresence mode="wait" initial={false}>
        {active !== null ? (
          <motion.div key={`pick-${active}`} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.2 }} className="mt-4 min-[360px]:mt-6">
            <p className="mb-3 font-display text-lg font-medium min-[360px]:text-xl" id="week-day-label">
              {DAYS[active]}’s lunch was…
            </p>
            <OptionGroup label={`${DAYS[active]}’s lunch`} className="grid grid-cols-2 gap-2.5">
              {LUNCH_SOURCES.map((o) => {
                const selected = a.week[active] === o.code;
                return (
                  <button
                    key={o.code}
                    type="button"
                    data-option
                    role="radio"
                    aria-checked={selected}
                    onClick={() => choose(o.code)}
                    className={cx(
                      'flex min-h-14 items-center gap-2.5 rounded-[var(--radius-card)] border-2 px-2.5 py-2 text-left transition-colors active:scale-[0.98] min-[360px]:min-h-[4.5rem] min-[360px]:gap-3 min-[360px]:px-3 min-[360px]:py-2.5',
                      selected ? 'border-ink bg-ink text-cream' : 'border-line bg-paper hover:border-line-strong',
                    )}
                  >
                    <span className="grid size-8 shrink-0 place-items-center rounded-full border-2 border-ink/80 min-[360px]:size-9" style={{ backgroundColor: SOURCE_STYLE[o.code].bg, color: SOURCE_STYLE[o.code].fg }}>
                      <SourceIcon code={o.code} className="size-5" />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-[0.95rem] font-semibold leading-tight min-[360px]:text-base">{o.label}</span>
                      <span className={cx('hidden text-xs leading-snug min-[360px]:block', selected ? 'text-cream/70' : 'text-ink-mute')}>{o.hint}</span>
                    </span>
                  </button>
                );
              })}
            </OptionGroup>
            {onlyMonday && active === 1 && (
              <button type="button" onClick={sameAllWeek} className="mt-4 min-h-11 text-sm font-semibold text-ink-soft underline decoration-line-strong underline-offset-4 hover:text-ink">
                Same every day
              </button>
            )}
          </motion.div>
        ) : (
          <motion.div key="summary" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-6 rounded-[var(--radius-card)] border-2 border-line bg-paper p-4" role="status">
            <p className="font-display text-xl font-medium">
              {outside === 0 ? 'No lunches from outside home.' : `${outside} of 5 lunches weren’t from home.`}
            </p>
            <p className="mt-1 text-sm text-ink-mute">Tap a day to change it.</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ── 4. Last lunch from outside home

function Step({ n, title, children }: { n: string; title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-[var(--radius-card)] border-2 border-line bg-paper/70 p-4">
      <h2 className="flex items-center gap-2.5 text-[1.02rem] font-semibold">
        <span className="grid size-6 place-items-center rounded-full bg-ink text-xs font-bold text-cream">{n}</span>
        {title}
      </h2>
      <div className="mt-3">{children}</div>
    </section>
  );
}

function Last({ a, set }: QProps) {
  return (
    <div className="grid gap-3">
      <Step n="A" title="What was it?">
        <TextField label="What was it?" hideLabel value={a.last_dish} onChange={(e) => set({ last_dish: e.target.value })} placeholder="e.g. thali, biryani, dosa" maxLength={LIMITS.dish} autoComplete="off" />
      </Step>
      <Step n="B" title="What did it cost you?">
        <OptionGroup label="What did it cost you?" className="flex flex-wrap gap-2">
          {PRICES.map((o, i) => (
            <Chip key={o.code} index={i} label={o.label} selected={a.last_price === o.code} onSelect={() => set({ last_price: o.code })} />
          ))}
        </OptionGroup>
      </Step>
      <Step n="C" title="How did you get it?">
        <OptionGroup label="How did you get it?" className="flex flex-wrap gap-2">
          {CHANNELS.map((o, i) => (
            <Chip key={o.code} index={i} label={o.label} selected={a.last_channel === o.code} onSelect={() => set({ last_channel: o.code })} />
          ))}
        </OptionGroup>
      </Step>
    </div>
  );
}

// ── 5. Timing

function Timing({ a, pick }: QProps) {
  return (
    <div className="grid gap-7">
      <OptionGroup label="When do you decide" className="grid gap-2.5">
        {DECIDE_WHEN.map((o, i) => (
          <OptionCard key={o.code} index={i} label={o.label} selected={a.decide_when === o.code} onSelect={() => pick({ decide_when: o.code }, true)} />
        ))}
      </OptionGroup>
      <ChipRow label="And how long do you usually get to eat?" options={TIME_AVAILABLE} value={a.time_available} onPick={(time_available) => pick({ time_available }, true)} start={4} />
    </div>
  );
}

// ── 6. Felt

function Felt({ a, set, order }: QProps) {
  return <MultiPick label="How you felt" options={FELT} order={order.felt} value={a.felt} max={MAX_FELT} onChange={(felt) => set({ felt })} cards />;
}

// ── 7. Annoyance (open, optional; asked before any list so it isn't led)

function Annoy({ a, set }: QProps) {
  const ref = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.max(el.scrollHeight, 120)}px`;
  }, [a.annoyance]);
  const left = LIMITS.annoyance - a.annoyance.length;
  return (
    <div>
      <label htmlFor="annoyance" className="sr-only">
        The most annoying thing about weekday lunch
      </label>
      <textarea
        ref={ref}
        id="annoyance"
        value={a.annoyance}
        onChange={(e) => set({ annoyance: e.target.value })}
        maxLength={LIMITS.annoyance}
        rows={3}
        placeholder="Type it out…"
        className="block w-full resize-none rounded-[var(--radius-card)] border-2 border-line bg-paper px-4 py-4 text-[1.1rem] leading-relaxed text-ink shadow-[var(--shadow-card)] outline-none transition-colors placeholder:text-ink-mute/80 focus:border-ink"
      />
      <p className={cx('mt-2 text-right text-xs font-semibold tabular-nums', left < 30 ? 'text-coral-deep' : 'text-ink-mute')} aria-live="polite">
        {left < 60 ? `${left} characters left` : ''}
      </p>
    </div>
  );
}

// ── 8. Biggest pain

function Pain({ a, pick, order }: QProps) {
  return (
    <OptionGroup label="What bothers you most" className="grid gap-2.5">
      {order.pain.map((code, i) => (
        <OptionCard key={code} index={i} label={labelOf(PAINS, code)} selected={a.biggest_pain === code} onSelect={() => pick({ biggest_pain: code }, true)} />
      ))}
    </OptionGroup>
  );
}

// ── Short path: what would make you buy lunch

function Trigger({ a, set, order }: QProps) {
  return <MultiPick label="What would make you buy lunch" options={TRIGGERS} order={order.trigger} value={a.buy_triggers} max={MAX_TRIGGERS} onChange={(buy_triggers) => set({ buy_triggers })} exclusive="none" cards />;
}

// ── 9. Priorities + budget

function Wants({ a, set, order }: QProps) {
  const touched = a.budget_max !== null;
  const value = a.budget_max ?? BUDGET.start;
  const pct = ((value - BUDGET.min) / (BUDGET.max - BUDGET.min)) * 100;
  return (
    <div>
      <MultiPick label="What matters most" options={PRIORITIES} order={order.wants} value={a.priorities} max={MAX_PRIORITIES} onChange={(priorities) => set({ priorities })} />

      <section className="mt-9 rounded-[var(--radius-card)] border-2 border-line bg-paper p-5" aria-labelledby="budget-label">
        <h2 id="budget-label" className="font-display text-[1.35rem] font-medium leading-snug">
          The most you’d pay for a normal weekday lunch without thinking twice?
        </h2>
        <p className={cx('mt-4 font-display text-[2.6rem] font-medium leading-none tabular-nums transition-colors', touched ? 'text-ink' : 'text-line-strong')} aria-hidden>
          {touched ? budgetLabel(value) : '₹ ?'}
        </p>
        <input
          type="range"
          min={BUDGET.min}
          max={BUDGET.max}
          step={BUDGET.step}
          value={value}
          onChange={(e) => set({ budget_max: Number(e.target.value) })}
          onPointerDown={() => !touched && set({ budget_max: value })}
          aria-labelledby="budget-label"
          aria-valuetext={touched ? budgetLabel(value) : 'Not set yet'}
          className="budget mt-5 w-full"
          style={{ ['--pct' as string]: `${touched ? pct : 0}%` }}
        />
        <div className="mt-2 flex justify-between text-xs font-semibold text-ink-mute" aria-hidden>
          <span>₹{BUDGET.min}</span>
          <span>{budgetLabel(BUDGET.max)}</span>
        </div>
        {!touched && <p className="mt-3 text-sm font-medium text-ink-mute">Slide to set it.</p>}
      </section>
    </div>
  );
}

export const QUESTION_BODY: Record<QuestionId, (p: QProps) => React.ReactNode> = {
  you: You,
  where: Where,
  week: Week,
  last: Last,
  timing: Timing,
  felt: Felt,
  annoy: Annoy,
  pain: Pain,
  trigger: Trigger,
  wants: Wants,
};
