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
import { FELT_MOOD, VILLAINS } from '@/lib/story';
import { Buddy, CityMap, CoinStack, FoodMark, LunchClock, Villain, ZigZag } from './art';
import { Chip, OptionCard, OptionGroup, TextField, cx } from './ui';

export type QProps = {
  a: Answers;
  /** Update answers without moving on. */
  set: (patch: Partial<Answers>) => void;
  /** Update a choice; may move on automatically the first time the screen becomes complete. */
  pick: (patch: Partial<Answers>, autoAdvance: boolean) => void;
  order: Order;
};

type Copy = { eyebrow: string; title: React.ReactNode; helper?: React.ReactNode };

export const QUESTION_COPY: Record<QuestionId, (a: Answers) => Copy> = {
  you: () => ({ eyebrow: 'Meet your buddy', title: 'This is you. Well, you as a lunchbox.', helper: 'Tell it a little about yourself.' }),
  where: () => ({ eyebrow: 'Your turf', title: 'Where are you at lunchtime on most weekdays?', helper: 'Tap the map or pick below. Just the area.' }),
  week: () => ({ eyebrow: 'The rewind', title: 'Where did each lunch come from last week?', helper: 'If last week was unusual, use your last normal week.' }),
  last: () => ({ eyebrow: 'The receipt', title: 'Your last lunch that wasn’t from home.', helper: 'That one specific lunch. Let’s print the receipt.' }),
  timing: () => ({ eyebrow: 'Clock check', title: 'When do you usually decide what to have for lunch?' }),
  felt: () => ({ eyebrow: 'The slump', title: 'After that lunch, you felt…', helper: `Pick up to ${MAX_FELT}.` }),
  annoy: () => ({ eyebrow: 'Rant corner', title: 'In one line: what’s the most annoying thing about weekday lunch?', helper: 'Optional. Say it the way you’d tell a friend.' }),
  pain: () => ({ eyebrow: 'Boss fight', title: 'Which lunch villain do you face most?', helper: 'Pick one.' }),
  trigger: () => ({ eyebrow: 'Plot twist', title: 'What would make you buy lunch on a weekday?', helper: `Pick up to ${MAX_TRIGGERS}.` }),
  wants: () => ({ eyebrow: 'Your ideal lunch box', title: 'What matters most in a weekday lunch?', helper: `Pack up to ${MAX_PRIORITIES}.` }),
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

function ChipRow({ label, options, value, onPick, start = 0, icon }: { label: string; options: readonly Option[]; value: string | null; onPick: (code: string) => void; start?: number; icon?: (code: string) => React.ReactNode }) {
  return (
    <Field label={label}>
      <OptionGroup label={label} className="flex flex-wrap gap-2">
        {options.map((o, i) => (
          <Chip key={o.code} index={start + i} label={o.label} icon={icon?.(o.code)} selected={value === o.code} onSelect={() => onPick(o.code)} />
        ))}
      </OptionGroup>
    </Field>
  );
}

/** Multi-select with a visible "n of max" counter; a tap past the limit shakes the counter instead of selecting. */
function MultiPick({
  label,
  options,
  order,
  value,
  max,
  onChange,
  exclusive,
  cards = false,
  art,
}: {
  label: string;
  options: readonly Option[];
  order: string[];
  value: string[];
  max: number;
  onChange: (next: string[]) => void;
  exclusive?: string;
  cards?: boolean;
  art?: (code: string) => React.ReactNode;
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
            <OptionCard key={code} index={i} multi label={labelOf(options, code)} art={art?.(code)} selected={selected} dimmed={dimmed} onSelect={() => toggle(code)} />
          ) : (
            <Chip key={code} index={i} multi label={labelOf(options, code)} selected={selected} dimmed={dimmed} onSelect={() => toggle(code)} />
          );
        })}
      </OptionGroup>
    </>
  );
}

/** The buddy with a speech bubble, used to react to answers. */
function BuddyLine({ children, mood, role, diet, size = 92 }: { children?: React.ReactNode; mood?: Parameters<typeof Buddy>[0]['mood']; role?: string | null; diet?: string | null; size?: number }) {
  return (
    <div className="flex items-end gap-3">
      <Buddy mood={mood} role={role} diet={diet} size={size} />
      <AnimatePresence mode="wait">
        {children && (
          <motion.p
            key={String(children)}
            initial={{ opacity: 0, scale: 0.8, x: -8 }}
            animate={{ opacity: 1, scale: 1, x: 0 }}
            exit={{ opacity: 0, scale: 0.9 }}
            transition={{ type: 'spring', stiffness: 420, damping: 24 }}
            className="relative mb-8 max-w-[15rem] rounded-2xl rounded-bl-sm border-2 border-ink bg-paper px-3.5 py-2 text-[0.95rem] font-semibold leading-snug shadow-[var(--shadow-card)]"
            aria-hidden
          >
            {children}
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
}

// ── 1. You: dress up the buddy

const ROLE_LINE: Record<string, string> = {
  student: 'Cap on. Classes later.',
  office: 'ID badge: check.',
  hybrid: 'Laptop packed, both ways.',
  wfh: 'Headphones on, kettle on.',
  other: 'Doing your own thing. Nice.',
};

function You({ a, pick }: QProps) {
  return (
    <div>
      <div className="-mt-2 mb-6 flex justify-center">
        <BuddyLine role={a.role} mood={a.role ? 'excited' : 'happy'} size={112}>
          {a.role ? ROLE_LINE[a.role] : 'Hi! I’m you.'}
        </BuddyLine>
      </div>
      <div className="grid gap-7">
        <ChipRow label="I’m a…" options={ROLES} value={a.role} onPick={(role) => pick({ role }, true)} />
        <ChipRow label="Age" options={AGE_GROUPS} value={a.age_group} onPick={(age_group) => pick({ age_group }, true)} start={5} />
        <ChipRow label="I live…" options={LIVING} value={a.living} onPick={(living) => pick({ living }, true)} start={11} />
      </div>
    </div>
  );
}

// ── 2. Where: map + diet

function Where({ a, set, pick }: QProps) {
  return (
    <div className="grid gap-7">
      <div>
        <div className="overflow-hidden rounded-[1.6rem] border-2 border-ink bg-paper p-2 shadow-[var(--shadow-card)]">
          <CityMap selected={a.area} onPick={(area) => set({ area })} labelFor={(c) => labelOf(AREAS, c)} />
        </div>
        <div className="mt-4">
          <ChipRow label="Or pick from the list" options={AREAS} value={a.area} onPick={(area) => set({ area })} />
        </div>
        <AnimatePresence>
          {a.area === 'other' && (
            <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
              <TextField label="Which area? (optional)" value={a.area_other} onChange={(e) => set({ area_other: e.target.value })} placeholder="e.g. Yelahanka" maxLength={LIMITS.areaOther} autoComplete="off" className="pt-3" />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      <ChipRow
        label="And you eat…"
        options={DIETS}
        value={a.diet}
        onPick={(diet) => pick({ diet }, a.area !== null && a.area !== 'other')}
        start={11}
        icon={(code) => (
          <svg viewBox="0 0 16 16" className="size-4" aria-hidden>
            <FoodMark diet={code} size={16} />
          </svg>
        )}
      />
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
    const nextEmpty = week.findIndex((d) => !d);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setActive(nextEmpty === -1 ? null : nextEmpty), 260);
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
      <div className="rounded-[1.6rem] border-2 border-ink bg-paper px-3 pb-3 pt-4 shadow-[var(--shadow-card)]">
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
                    animate={{ backgroundColor: style?.bg ?? '#f6f0e4', color: style?.fg ?? '#7d8a83', scale: isActive ? 1.08 : 1, y: isActive ? -3 : 0 }}
                    transition={{ type: 'spring', stiffness: 380, damping: 22 }}
                  >
                    <AnimatePresence mode="wait" initial={false}>
                      <motion.span
                        key={code ?? 'empty'}
                        initial={code ? { scale: 2.2, rotate: -25, opacity: 0 } : { opacity: 0 }}
                        animate={{ scale: 1, rotate: 0, opacity: 1 }}
                        exit={{ scale: 0.4, opacity: 0 }}
                        transition={{ type: 'spring', stiffness: 520, damping: 20 }}
                      >
                        {code ? <SourceIcon code={code} className="size-[clamp(1.1rem,6vw,1.6rem)]" /> : <span className="text-xs font-bold">?</span>}
                      </motion.span>
                    </AnimatePresence>
                  </motion.span>
                  <span className={cx('font-mono text-[0.7rem] font-bold uppercase', isActive ? 'text-coral' : 'text-ink-mute')}>{day.slice(0, 3)}</span>
                </button>
              </li>
            );
          })}
        </ol>
        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-line/70" aria-hidden>
          <motion.div className="h-full rounded-full bg-ink" animate={{ width: `${(filled / 5) * 100}%` }} transition={{ type: 'spring', stiffness: 140, damping: 20 }} />
        </div>
      </div>

      <AnimatePresence mode="wait" initial={false}>
        {active !== null ? (
          <motion.div key={`pick-${active}`} initial={{ opacity: 0, rotateX: -50, y: 16 }} animate={{ opacity: 1, rotateX: 0, y: 0 }} exit={{ opacity: 0, rotateX: 40, y: -10 }} transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }} className="mt-4 min-[360px]:mt-5" style={{ transformPerspective: 600 }}>
            <p className="mb-3 font-display text-lg font-medium min-[360px]:text-xl" id="week-day-label">
              <span className="text-coral">{DAYS[active]}</span>’s lunch was…
            </p>
            <OptionGroup label={`${DAYS[active]}’s lunch`} className="grid grid-cols-2 gap-2.5">
              {LUNCH_SOURCES.map((o, i) => {
                const selected = a.week[active] === o.code;
                return (
                  <motion.button
                    key={o.code}
                    type="button"
                    data-option
                    role="radio"
                    aria-checked={selected}
                    onClick={() => choose(o.code)}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.03 }}
                    whileTap={{ scale: 0.95 }}
                    className={cx(
                      'flex min-h-14 items-center gap-2.5 rounded-[var(--radius-card)] border-2 px-2.5 py-2 text-left transition-colors min-[360px]:min-h-[4.5rem] min-[360px]:gap-3 min-[360px]:px-3 min-[360px]:py-2.5',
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
                  </motion.button>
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
          <motion.div key="summary" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ type: 'spring', stiffness: 300, damping: 20 }} className="mt-5 flex items-center gap-3 rounded-[var(--radius-card)] border-2 border-ink bg-sage p-4" role="status">
            <Buddy mood="excited" size={64} bob={false} />
            <div>
              <p className="font-display text-xl font-medium leading-tight">{outside === 0 ? 'No lunches from outside home.' : `${outside} of 5 lunches weren’t from home.`}</p>
              <p className="mt-1 text-sm text-ink-soft">Week logged. Tap a day to change it.</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ── 4. The receipt

function ReceiptLine({ label, value }: { label: string; value: string | null }) {
  return (
    <div className="flex items-baseline justify-between gap-3 py-1">
      <span className="text-ink-mute">{label}</span>
      <AnimatePresence mode="wait" initial={false}>
        <motion.span key={value ?? 'blank'} initial={{ opacity: 0, x: 8, filter: 'blur(3px)' }} animate={{ opacity: 1, x: 0, filter: 'blur(0px)' }} exit={{ opacity: 0 }} className={cx('truncate text-right font-bold', !value && 'tracking-[0.2em] text-line-strong')}>
          {value || '______'}
        </motion.span>
      </AnimatePresence>
    </div>
  );
}

function Receipt({ a }: { a: Answers }) {
  const complete = a.last_dish.trim().length >= 2 && a.last_price && a.last_channel;
  return (
    <div className="relative mx-auto w-full max-w-[19rem] -rotate-1 drop-shadow-[0_14px_18px_rgb(22_51_42/0.18)]">
      <div className="rounded-t-xl border-x-2 border-t-2 border-ink bg-paper px-5 pb-3 pt-4 font-mono text-[0.8rem]">
        <p className="text-center text-[0.85rem] font-bold tracking-[0.25em]">LUNCH RECEIPT</p>
        <p className="text-center text-[0.68rem] text-ink-mute">BENGALURU · WEEKDAY · 1:00 PM</p>
        <div className="my-2.5 border-t-2 border-dashed border-line-strong" />
        <ReceiptLine label="ITEM" value={a.last_dish.trim() || null} />
        <ReceiptLine label="PAID" value={a.last_price ? labelOf(PRICES, a.last_price) : null} />
        <ReceiptLine label="VIA" value={a.last_channel ? labelOf(CHANNELS, a.last_channel) : null} />
        <div className="my-2.5 border-t-2 border-dashed border-line-strong" />
        <p className="text-center text-[0.68rem] tracking-[0.2em] text-ink-mute">THANK YOU · COME AGAIN</p>
      </div>
      <div className="relative -mt-px h-3">
        <ZigZag className="absolute inset-0 h-full w-full" />
        <svg viewBox="0 0 200 10" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <path d={`M0 0 ${Array.from({ length: 20 }, (_, i) => `L${i * 10 + 5} 9 L${i * 10 + 10} 0`).join(' ')}`} fill="none" stroke="#16332a" strokeWidth={1.6} vectorEffect="non-scaling-stroke" />
        </svg>
      </div>
      <AnimatePresence>
        {complete && (
          <motion.span
            initial={{ scale: 2.6, opacity: 0, rotate: -30 }}
            animate={{ scale: 1, opacity: 1, rotate: -14 }}
            exit={{ opacity: 0 }}
            transition={{ type: 'spring', stiffness: 520, damping: 18 }}
            className="absolute bottom-6 right-2 rounded-lg border-[3px] border-coral px-2.5 py-0.5 font-mono text-lg font-bold tracking-widest text-coral"
            aria-hidden
          >
            LOGGED
          </motion.span>
        )}
      </AnimatePresence>
    </div>
  );
}

function Last({ a, set }: QProps) {
  return (
    <div>
      <Receipt a={a} />
      <div className="mt-7 grid gap-6">
        <TextField label="What was it?" value={a.last_dish} onChange={(e) => set({ last_dish: e.target.value })} placeholder="e.g. thali, biryani, dosa" maxLength={LIMITS.dish} autoComplete="off" />
        <Field label="What did it cost you?">
          <OptionGroup label="What did it cost you?" className="flex flex-wrap gap-2">
            {PRICES.map((o, i) => (
              <Chip key={o.code} index={i} label={o.label} selected={a.last_price === o.code} onSelect={() => set({ last_price: o.code })} />
            ))}
          </OptionGroup>
        </Field>
        <Field label="How did you get it?">
          <OptionGroup label="How did you get it?" className="flex flex-wrap gap-2">
            {CHANNELS.map((o, i) => (
              <Chip key={o.code} index={i} label={o.label} selected={a.last_channel === o.code} onSelect={() => set({ last_channel: o.code })} />
            ))}
          </OptionGroup>
        </Field>
      </div>
    </div>
  );
}

// ── 5. Timing: the clock

function Timing({ a, pick }: QProps) {
  return (
    <div>
      <div className="-mt-1 mb-5 flex justify-center">
        <LunchClock value={a.decide_when} />
      </div>
      <OptionGroup label="When do you decide" className="grid grid-cols-2 gap-2.5">
        {DECIDE_WHEN.map((o, i) => (
          <OptionCard key={o.code} index={i} label={o.label} selected={a.decide_when === o.code} onSelect={() => pick({ decide_when: o.code }, true)} />
        ))}
      </OptionGroup>
      <div className="mt-7">
        <ChipRow label="And how long do you usually get to eat?" options={TIME_AVAILABLE} value={a.time_available} onPick={(time_available) => pick({ time_available }, true)} start={4} />
      </div>
    </div>
  );
}

// ── 6. Felt: the buddy mirrors the feeling

function MiniFace({ code }: { code: string }) {
  return <Buddy mood={FELT_MOOD[code]} size={40} bob={false} />;
}

function Felt({ a, set, order }: QProps) {
  const last = a.felt[a.felt.length - 1];
  return (
    <div>
      <div className="-mt-2 mb-5 flex justify-center">
        <Buddy mood={last ? FELT_MOOD[last] : 'thinking'} size={116} />
      </div>
      <MultiPick label="How you felt" options={FELT} order={order.felt} value={a.felt} max={MAX_FELT} onChange={(felt) => set({ felt })} cards art={(c) => <MiniFace code={c} />} />
    </div>
  );
}

// ── 7. Rant corner

function Annoy({ a, set }: QProps) {
  const ref = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.max(el.scrollHeight, 120)}px`;
  }, [a.annoyance]);
  const left = LIMITS.annoyance - a.annoyance.length;
  const typing = a.annoyance.trim().length > 0;
  return (
    <div>
      <div className="relative">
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
          className="block w-full resize-none rounded-[1.6rem] rounded-bl-md border-2 border-ink bg-paper px-5 py-4 text-[1.1rem] leading-relaxed text-ink shadow-[var(--shadow-lift)] outline-none placeholder:text-ink-mute/80 focus:shadow-[0_0_0_4px_rgb(232_93_63/0.2)]"
        />
        <svg viewBox="0 0 30 20" className="absolute -bottom-[17px] left-7 h-5 w-7" aria-hidden>
          <path d="M2 0 L4 18 L22 0" fill="#fffbf3" stroke="#16332a" strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M3 0 H22" stroke="#fffbf3" strokeWidth="4" />
        </svg>
      </div>
      <div className="mt-3 flex items-start justify-between">
        <Buddy mood={typing ? 'meh' : 'thinking'} size={76} />
        <p className={cx('mt-2 text-xs font-semibold tabular-nums', left < 30 ? 'text-coral-deep' : 'text-ink-mute')} aria-live="polite">
          {left < 60 ? `${left} characters left` : ''}
        </p>
      </div>
    </div>
  );
}

// ── 8. Boss fight: pick your villain

function Pain({ a, pick, order }: QProps) {
  return (
    <OptionGroup label="Your lunch villain" className="grid grid-cols-2 gap-2.5">
      {order.pain.map((code, i) => {
        const v = VILLAINS[code];
        const selected = a.biggest_pain === code;
        const last = code === 'nothing';
        return (
          <motion.button
            key={code}
            type="button"
            data-option
            role="radio"
            aria-checked={selected}
            aria-label={`${v.name}: ${labelOf(PAINS, code)}`}
            onClick={() => pick({ biggest_pain: code }, true)}
            initial={{ opacity: 0, y: 16, rotate: i % 2 ? 2 : -2 }}
            animate={{ opacity: 1, y: 0, rotate: 0 }}
            transition={{ delay: 0.04 + i * 0.035, type: 'spring', stiffness: 300, damping: 22 }}
            whileTap={{ scale: 0.95 }}
            className={cx(
              'relative flex flex-col items-center rounded-[1.4rem] border-2 p-3 text-center transition-colors',
              last ? 'col-span-2 flex-row gap-3 text-left' : 'min-h-[10.5rem]',
              selected ? 'border-ink bg-ink text-cream shadow-[var(--shadow-lift)]' : 'border-line bg-paper hover:border-line-strong',
            )}
          >
            <Villain code={code} color={v.color} size={last ? 52 : 64} active={selected} />
            <span className={cx('min-w-0', !last && 'mt-1.5')}>
              <span className="block font-display text-[1.02rem] font-semibold leading-tight">{v.name}</span>
              <span className={cx('mt-1 block text-[0.85rem] leading-snug', selected ? 'text-cream/75' : 'text-ink-soft')}>{labelOf(PAINS, code)}</span>
            </span>
            {selected && (
              <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} className="absolute right-2.5 top-2.5 grid size-6 place-items-center rounded-full bg-coral" aria-hidden>
                <svg viewBox="0 0 16 16" className="size-3.5">
                  <path d="M3.5 8.5 6.5 11.5 12.5 4.5" fill="none" stroke="#fffbf3" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </motion.span>
            )}
          </motion.button>
        );
      })}
    </OptionGroup>
  );
}

// ── Short path: plot twist

function Trigger({ a, set, order }: QProps) {
  return (
    <div>
      <div className="-mt-2 mb-5">
        <BuddyLine mood="thinking" role={a.role} diet={a.diet} size={84}>
          Home food all week? Respect.
        </BuddyLine>
      </div>
      <MultiPick label="What would make you buy lunch" options={TRIGGERS} order={order.trigger} value={a.buy_triggers} max={MAX_TRIGGERS} onChange={(buy_triggers) => set({ buy_triggers })} exclusive="none" cards />
    </div>
  );
}

// ── 9. Pack your ideal lunch box + budget

const SLOT_COLORS = ['#f2b544', '#9cc58a', '#f4a6c0'];

function LunchBox({ picks }: { picks: string[] }) {
  return (
    <div className="relative mx-auto w-full max-w-[20rem]">
      <div className="mx-auto h-4 w-24 rounded-t-full border-2 border-b-0 border-ink" aria-hidden />
      <div className="grid h-40 grid-cols-2 grid-rows-2 gap-2 rounded-[1.6rem] border-2 border-ink bg-[#e9e3d4] p-2.5 shadow-[var(--shadow-lift)]" aria-label="Your lunch box">
        {[0, 1, 2].map((i) => {
          const code = picks[i];
          return (
            <div key={i} className={cx('relative grid place-items-center overflow-hidden rounded-2xl border-2', i === 0 && 'row-span-2', code ? 'border-ink' : 'border-dashed border-line-strong bg-paper/60')}>
              <AnimatePresence mode="popLayout">
                {code ? (
                  <motion.span
                    key={code}
                    className="absolute inset-0 grid place-items-center px-2 text-center font-display text-[1rem] font-semibold leading-tight"
                    style={{ backgroundColor: SLOT_COLORS[i] }}
                    initial={{ y: -60, opacity: 0, scale: 0.6 }}
                    animate={{ y: 0, opacity: 1, scale: 1 }}
                    exit={{ y: 40, opacity: 0 }}
                    transition={{ type: 'spring', stiffness: 420, damping: 20 }}
                  >
                    {labelOf(PRIORITIES, code)}
                  </motion.span>
                ) : (
                  <span className="text-xs font-bold uppercase tracking-wider text-ink-mute">{['1st', '2nd', '3rd'][i]}</span>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function Wants({ a, set, order }: QProps) {
  const touched = a.budget_max !== null;
  const value = a.budget_max ?? BUDGET.start;
  const pct = ((value - BUDGET.min) / (BUDGET.max - BUDGET.min)) * 100;
  return (
    <div>
      <LunchBox picks={a.priorities} />
      <div className="mt-6">
        <MultiPick label="What matters most" options={PRIORITIES} order={order.wants} value={a.priorities} max={MAX_PRIORITIES} onChange={(priorities) => set({ priorities })} />
      </div>

      <section className="mt-9 rounded-[1.6rem] border-2 border-ink bg-paper p-5 shadow-[var(--shadow-card)]" aria-labelledby="budget-label">
        <h2 id="budget-label" className="font-display text-[1.3rem] font-medium leading-snug">
          The most you’d pay for a normal weekday lunch without thinking twice?
        </h2>
        <div className="mt-3 flex items-end justify-between gap-3">
          <p className={cx('font-display text-[2.8rem] font-medium leading-none tabular-nums transition-colors', touched ? 'text-ink' : 'text-line-strong')} aria-hidden>
            {touched ? budgetLabel(value) : '₹ ?'}
          </p>
          <CoinStack value={touched ? value : null} min={BUDGET.min} max={BUDGET.max} />
        </div>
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
          className="budget mt-3 w-full"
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
