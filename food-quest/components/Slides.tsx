'use client';

import { AnimatePresence, motion } from 'motion/react';
import { forwardRef, useEffect, useRef, useState, type ReactNode } from 'react';
import type { Answers } from '@/lib/answers';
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
} from '@/lib/questions';
import { weekLine, type SlideId } from '@/lib/slides';
import { cx, onGroupKeys } from './ui';

/** `advance` asks the form to move on if this change completes the slide. */
export type Update = (patch: Partial<Answers>, opts?: { advance?: boolean }) => void;
export type SlideProps = { a: Answers; update: Update; order: Order };

// Emoji for each option. Every option in a list gets one, so none stands out.
const EMOJI: Record<string, string> = {
  // roles
  student: '🎓', office: '🏢', hybrid: '🔁', wfh: '🏠',
  // living
  family: '👨‍👩‍👧', pg: '🛏️', flatmates: '🛋️', alone: '🧍',
  // diet
  veg: '🥦', egg: '🥚', nonveg: '🍗', jain: '🪷', vegan: '🌱',
  // lunch sources
  home: '🏠', canteen: '🍛', app: '📱', out: '🍽️', mess: '🥡', skipped: '🍪',
  // channels
  walk: '🚶', group: '👥',
  // deciding
  night_before: '🌙', morning: '☀️', hour_before: '⏰', when_hungry: '😋',
  // felt
  satisfied: '😌', heavy: '😴', still_hungry: '🫙', overpaid: '💸', unhealthy: '🍟', meh: '😐',
  // priorities
  price: '💰', taste: '😋', filling: '🍚', speed: '⚡', light: '🪶', healthy: '🥗', protein: '💪', home_style: '🏡', variety: '🎲', hygiene: '🧼', consistency: '🎯',
  other: '✨',
};
const emojiFor = (code: string, list?: 'source') => (list === 'source' && code === 'home' ? '🏠' : EMOJI[code] ?? '•');

const byCode = (list: readonly Option[], codes: string[]) => codes.map((c) => list.find((o) => o.code === c)).filter((o): o is Option => !!o);

// ─────────────────────────────── Building blocks ───────────────────────────────

/** The heading block of every slide. The question gets focus when the slide appears, for screen readers and keyboards. */
export const SlideHead = forwardRef<HTMLHeadingElement, { eyebrow: string; title: ReactNode; sub?: ReactNode }>(function SlideHead({ eyebrow, title, sub }, ref) {
  return (
    <div>
      <p className="t-eyebrow text-ink-soft">{eyebrow}</p>
      <h2 ref={ref} tabIndex={-1} className="t-question mt-2 outline-none">
        {title}
      </h2>
      {sub && <p className="mt-2 text-[1.02rem] text-ink-soft">{sub}</p>}
    </div>
  );
});

function Group({ label, multi = false, done = false, className, children }: { label: string; multi?: boolean; done?: boolean; className?: string; children: ReactNode }) {
  return (
    <div role={multi ? 'group' : 'radiogroup'} aria-label={label} onKeyDown={onGroupKeys} data-group data-complete={done || undefined} className={className}>
      {children}
    </div>
  );
}

function KeyHint({ n }: { n: number }) {
  if (n > 9) return null;
  return (
    <kbd className="pointer-events-none absolute right-2.5 top-2.5 hidden size-5 place-items-center rounded-md border border-current/25 font-sans text-[0.66rem] font-bold opacity-60 pointer-fine:grid" aria-hidden>
      {n}
    </kbd>
  );
}

function Badge({ n }: { n: number }) {
  return (
    <motion.span
      initial={{ scale: 0 }}
      animate={{ scale: 1 }}
      exit={{ scale: 0 }}
      transition={{ type: 'spring', stiffness: 600, damping: 22 }}
      className="absolute -right-1.5 -top-1.5 grid size-6 place-items-center rounded-full bg-coral text-[0.78rem] font-bold text-paper shadow"
      aria-hidden
    >
      {n}
    </motion.span>
  );
}

/** A big tappable "sticker": emoji on top, label below. */
function Sticker({ emoji, label, hint, selected, onSelect, n, multi = false, rank, wide = false }: { emoji: string; label: string; hint?: string; selected: boolean; onSelect: () => void; n: number; multi?: boolean; rank?: number; wide?: boolean }) {
  return (
    <motion.button
      type="button"
      data-option
      role={multi ? undefined : 'radio'}
      aria-checked={multi ? undefined : selected}
      aria-pressed={multi ? selected : undefined}
      onClick={onSelect}
      whileTap={{ scale: 0.95 }}
      animate={selected ? { scale: [1, 1.04, 1] } : { scale: 1 }}
      transition={{ duration: 0.28 }}
      className={cx(
        'relative flex min-h-[6.2rem] flex-col items-start justify-between gap-2 rounded-[1.4rem] border-2 p-3.5 text-left transition-colors duration-150',
        wide && 'col-span-2 min-h-16 flex-row items-center justify-start gap-3',
        selected ? 'border-ink bg-ink text-cream shadow-[var(--shadow-lift)]' : 'border-ink/12 bg-paper text-ink shadow-[var(--shadow-card)] hover:border-ink/35',
      )}
    >
      <motion.span className="text-[1.9rem] leading-none" animate={selected ? { rotate: [0, -12, 10, 0], scale: [1, 1.25, 1] } : {}} transition={{ duration: 0.45 }} aria-hidden>
        {emoji}
      </motion.span>
      <span>
        <span className="block text-[1.02rem] font-semibold leading-tight">{label}</span>
        {hint && <span className={cx('mt-0.5 block text-[0.82rem] leading-snug', selected ? 'text-cream/70' : 'text-ink-mute')}>{hint}</span>}
      </span>
      <AnimatePresence>{rank ? <Badge n={rank} /> : null}</AnimatePresence>
      {!rank && <KeyHint n={n} />}
    </motion.button>
  );
}

function Stickers({ list, value, onPick, label, done }: { list: readonly Option[]; value: string | null; onPick: (code: string) => void; label: string; done?: boolean }) {
  const odd = list.length % 2 === 1;
  return (
    <Group label={label} done={done} className="grid grid-cols-2 gap-2.5">
      {list.map((o, i) => (
        <Sticker key={o.code} emoji={emojiFor(o.code)} label={o.label} hint={o.hint} selected={value === o.code} onSelect={() => onPick(o.code)} n={i + 1} wide={odd && i === list.length - 1} />
      ))}
    </Group>
  );
}

/** A compact pill, for lists with short labels (ages, areas, prices, minutes). */
function Pill({ label, selected, onSelect, n, multi = false, emoji, plain = false }: { label: string; selected: boolean; onSelect: () => void; n: number; multi?: boolean; emoji?: string; plain?: boolean }) {
  return (
    <motion.button
      type="button"
      data-option={plain ? undefined : true}
      role={multi || plain ? undefined : 'radio'}
      aria-checked={multi || plain ? undefined : selected}
      aria-pressed={multi && !plain ? selected : undefined}
      onClick={onSelect}
      whileTap={{ scale: 0.94 }}
      className={cx(
        'inline-flex min-h-12 items-center gap-1.5 rounded-full border-2 px-4 text-[1rem] font-semibold transition-colors duration-150',
        selected ? 'border-ink bg-ink text-cream' : 'border-ink/12 bg-paper text-ink hover:border-ink/35',
      )}
      title={n <= 9 ? `Press ${n}` : undefined}
    >
      {emoji && <span aria-hidden>{emoji}</span>}
      {label}
    </motion.button>
  );
}

function Pills({ list, value, onPick, label, done }: { list: readonly Option[]; value: string | null; onPick: (code: string) => void; label: string; done?: boolean }) {
  return (
    <Group label={label} done={done} className="flex flex-wrap gap-2">
      {list.map((o, i) => (
        <Pill key={o.code} label={o.label} selected={value === o.code} onSelect={() => onPick(o.code)} n={i + 1} />
      ))}
    </Group>
  );
}

/** A full-width row, for longer sentences (annoyances, reasons). */
function Row({ label, selected, onSelect, n, multi = false }: { label: string; selected: boolean; onSelect: () => void; n: number; multi?: boolean }) {
  return (
    <motion.button
      type="button"
      data-option
      role={multi ? undefined : 'radio'}
      aria-checked={multi ? undefined : selected}
      aria-pressed={multi ? selected : undefined}
      onClick={onSelect}
      whileTap={{ scale: 0.98 }}
      className={cx(
        'relative flex min-h-14 w-full items-center gap-3 rounded-2xl border-2 px-4 py-3 text-left text-[1.02rem] font-semibold leading-snug transition-colors duration-150',
        selected ? 'border-ink bg-ink text-cream' : 'border-ink/12 bg-paper text-ink hover:border-ink/35',
      )}
    >
      <span className={cx('grid size-6 shrink-0 place-items-center border-2 transition-colors', multi ? 'rounded-md' : 'rounded-full', selected ? 'border-cream bg-cream text-ink' : 'border-ink/25')} aria-hidden>
        {selected && (
          <svg viewBox="0 0 16 16" className="size-3.5">
            <path d="M3.5 8.5 6.5 11.5 12.5 4.5" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        )}
      </span>
      <span className="flex-1">{label}</span>
      <KeyHint n={n} />
    </motion.button>
  );
}

const SubLabel = ({ children }: { children: ReactNode }) => <p className="mb-2.5 mt-6 text-sm font-bold text-ink-soft">{children}</p>;

/** Toggle a code in a multi-select list, respecting the maximum. Returns the new list (unchanged if full). */
function toggle(list: string[], code: string, max: number, exclusive?: string): string[] {
  if (list.includes(code)) return list.filter((c) => c !== code);
  if (exclusive && code === exclusive) return [code];
  const base = exclusive ? list.filter((c) => c !== exclusive) : list;
  return base.length >= max ? base : [...base, code];
}

// ─────────────────────────────── Slides ───────────────────────────────

type HeadRef = { headRef: React.Ref<HTMLHeadingElement> };

function RoleSlide({ a, update, headRef }: SlideProps & HeadRef) {
  return (
    <>
      <SlideHead ref={headRef} eyebrow="About you" title="What does a weekday look like for you?" />
      <div className="mt-6">
        <Stickers list={ROLES} value={a.role} label="Your weekday" onPick={(role) => update({ role }, { advance: true })} />
      </div>
    </>
  );
}

function AboutSlide({ a, update, headRef }: SlideProps & HeadRef) {
  return (
    <>
      <SlideHead ref={headRef} eyebrow="About you" title="A little more about you" />
      <SubLabel>Your age</SubLabel>
      <Pills list={AGE_GROUPS} value={a.age_group} label="Your age" done={!!a.age_group} onPick={(age_group) => update({ age_group }, { advance: true })} />
      <SubLabel>You live…</SubLabel>
      <Stickers list={LIVING} value={a.living} label="Who you live with" done={!!a.living} onPick={(living) => update({ living }, { advance: true })} />
    </>
  );
}

function AreaSlide({ a, update, headRef }: SlideProps & HeadRef) {
  const other = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (a.area === 'other') other.current?.focus({ preventScroll: false });
  }, [a.area]);
  return (
    <>
      <SlideHead ref={headRef} eyebrow="About you" title="Where are you at lunchtime, most weekdays?" sub="Roughly is fine." />
      <div className="mt-6">
        <Pills list={AREAS} value={a.area} label="Area at lunchtime" onPick={(area) => update({ area }, { advance: area !== 'other' })} />
      </div>
      <AnimatePresence>
        {a.area === 'other' && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
            <label htmlFor="area-other" className="mb-2 mt-5 block text-sm font-bold text-ink-soft">
              Which area?
            </label>
            <input
              id="area-other"
              ref={other}
              value={a.area_other}
              maxLength={LIMITS.areaOther}
              onChange={(e) => update({ area_other: e.target.value })}
              placeholder="e.g. Yelahanka"
              autoComplete="off"
              enterKeyHint="next"
              className="block min-h-13 w-full rounded-2xl border-2 border-ink/15 bg-paper px-4 py-3 text-[1.05rem] outline-none focus:border-ink"
            />
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

function DietSlide({ a, update, headRef }: SlideProps & HeadRef) {
  return (
    <>
      <SlideHead ref={headRef} eyebrow="About you" title="And you eat…" />
      <div className="mt-6">
        <Stickers list={DIETS} value={a.diet} label="Diet" onPick={(diet) => update({ diet }, { advance: true })} />
      </div>
    </>
  );
}

/** Last week, one day at a time: tap Monday's lunch, then Tuesday's… A rhythm more than a question. */
function WeekSlide({ a, update, headRef }: SlideProps & HeadRef) {
  const firstEmpty = a.week.findIndex((d) => !d);
  const [day, setDay] = useState(firstEmpty < 0 ? 0 : firstEmpty);
  const complete = firstEmpty < 0;

  const pick = (code: string) => {
    const week = [...a.week];
    week[day] = code;
    const next = week.findIndex((d, i) => !d && i > day);
    const anyEmpty = week.findIndex((d) => !d);
    update({ week }, { advance: anyEmpty < 0 });
    setDay(next >= 0 ? next : anyEmpty >= 0 ? anyEmpty : day);
  };
  const sameAll = () => {
    const first = a.week[0];
    if (!first) return;
    update({ week: a.week.map(() => first) }, { advance: true });
    setDay(4);
  };

  return (
    <>
      <SlideHead ref={headRef} eyebrow="Last week" title="Rewind to last week. Where did lunch come from?" sub="Tap one for each day." />

      {/* The week strip: each day fills with an emoji as you go. Tap a day to change it. */}
      <div className="mt-5 grid grid-cols-5 gap-2" role="group" aria-label="Your week">
        {DAYS.map((d, i) => {
          const code = a.week[i];
          const active = i === day && !complete;
          return (
            <button
              key={d}
              type="button"
              onClick={() => setDay(i)}
              aria-label={`${d}: ${code ? labelOf(LUNCH_SOURCES, code) : 'not set'}`}
              aria-current={active ? 'step' : undefined}
              className={cx(
                'flex aspect-[4/5] flex-col items-center justify-center gap-1 rounded-2xl border-2 transition-colors',
                active ? 'border-ink bg-paper shadow-[var(--shadow-lift)]' : code ? 'border-transparent bg-paper/80' : 'border-dashed border-ink/25 bg-transparent',
              )}
            >
              <span className="text-[0.72rem] font-bold uppercase tracking-wider text-ink-soft">{d.slice(0, 3)}</span>
              <span className="grid h-8 place-items-center text-[1.6rem] leading-none">
                <AnimatePresence mode="popLayout" initial={false}>
                  {code ? (
                    <motion.span key={code} initial={{ y: 26, scale: 0.4, opacity: 0 }} animate={{ y: 0, scale: 1, opacity: 1 }} exit={{ scale: 0.4, opacity: 0 }} transition={{ type: 'spring', stiffness: 520, damping: 20 }} aria-hidden>
                      {emojiFor(code, 'source')}
                    </motion.span>
                  ) : (
                    <motion.span key="empty" className="size-2 rounded-full bg-ink/20" aria-hidden />
                  )}
                </AnimatePresence>
              </span>
            </button>
          );
        })}
      </div>

      <AnimatePresence mode="wait">
        {complete ? (
          <motion.p key="done" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="mt-6 rounded-2xl bg-paper/80 p-4 text-[1.05rem] font-semibold" role="status">
            {weekLine(a)}
          </motion.p>
        ) : (
          <motion.div key={day} initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }} transition={{ duration: 0.18 }}>
            <p className="mb-2.5 mt-6 flex items-baseline justify-between text-sm font-bold text-ink-soft">
              <span>
                <span className="font-display text-[1.35rem] font-medium text-ink">{DAYS[day]}</span>&nbsp; lunch was…
              </span>
              {day === 1 && a.week[0] && !a.week[1] && (
                <button type="button" onClick={sameAll} className="rounded-full bg-ink px-3 py-1.5 text-[0.85rem] font-semibold text-cream">
                  Same every day
                </button>
              )}
            </p>
            <Group label={`${DAYS[day]} lunch`} className="grid grid-cols-2 gap-2.5">
              {LUNCH_SOURCES.map((o, i) => (
                <Sticker key={o.code} emoji={emojiFor(o.code, 'source')} label={o.label} hint={o.hint} selected={a.week[day] === o.code} onSelect={() => pick(o.code)} n={i + 1} />
              ))}
            </Group>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

const DISH_IDEAS = ['Thali / meals', 'Biryani', 'Rice bowl', 'Dosa / idli', 'Roti & sabzi', 'Sandwich / wrap', 'Noodles / fried rice', 'Salad'];

function DishSlide({ a, update, headRef }: SlideProps & HeadRef) {
  return (
    <>
      <SlideHead ref={headRef} eyebrow="Your last lunch out" title="Think of your last weekday lunch that wasn’t from home. What was it?" />
      <label htmlFor="dish" className="sr-only">
        What you had
      </label>
      <input
        id="dish"
        value={a.last_dish}
        maxLength={LIMITS.dish}
        onChange={(e) => update({ last_dish: e.target.value })}
        placeholder="Type it, e.g. veg thali"
        autoComplete="off"
        enterKeyHint="next"
        className="mt-6 block min-h-14 w-full rounded-2xl border-2 border-ink/15 bg-paper px-4 py-3 text-[1.1rem] shadow-[var(--shadow-card)] outline-none focus:border-ink"
      />
      <p className="mb-2.5 mt-5 text-sm font-bold text-ink-soft" id="dish-ideas">
        Or tap one
      </p>
      <div className="flex flex-wrap gap-2" role="group" aria-labelledby="dish-ideas">
        {DISH_IDEAS.map((d) => (
          <Pill key={d} plain label={d} selected={a.last_dish === d} onSelect={() => update({ last_dish: d }, { advance: true })} n={99} />
        ))}
      </div>
    </>
  );
}

/** Price and how they got it, styled like a little bill. */
function ReceiptSlide({ a, update, headRef }: SlideProps & HeadRef) {
  return (
    <>
      <SlideHead ref={headRef} eyebrow="Your last lunch out" title={<>The bill for {a.last_dish.trim() ? <span className="italic">“{a.last_dish.trim()}”</span> : 'that lunch'}</>} />
      <div className="relative mt-6 rounded-t-2xl bg-paper px-4 pb-6 pt-4 shadow-[var(--shadow-card)] paper-edge">
        <p className="font-mono text-[0.78rem] uppercase tracking-widest text-ink-mute">Roughly what it cost</p>
        <div className="mt-3">
          <Pills list={PRICES} value={a.last_price} label="What it cost" done={!!a.last_price} onPick={(last_price) => update({ last_price }, { advance: true })} />
        </div>
        <p className="mt-6 font-mono text-[0.78rem] uppercase tracking-widest text-ink-mute">How you got it</p>
        <Group label="How you got it" done={!!a.last_channel} className="mt-3 flex flex-wrap gap-2">
          {CHANNELS.map((o, i) => (
            <Pill key={o.code} label={o.label} emoji={emojiFor(o.code)} selected={a.last_channel === o.code} onSelect={() => update({ last_channel: o.code }, { advance: true })} n={i + 1} />
          ))}
        </Group>
      </div>
    </>
  );
}

function TimingSlide({ a, update, headRef }: SlideProps & HeadRef) {
  return (
    <>
      <SlideHead ref={headRef} eyebrow="Your last lunch out" title="On a usual weekday, when do you decide what to eat?" />
      <div className="mt-6">
        <Stickers list={DECIDE_WHEN} value={a.decide_when} label="When you decide" done={!!a.decide_when} onPick={(decide_when) => update({ decide_when }, { advance: true })} />
      </div>
      <SubLabel>And how long do you get for lunch?</SubLabel>
      <Pills list={TIME_AVAILABLE} value={a.time_available} label="Time for lunch" done={!!a.time_available} onPick={(time_available) => update({ time_available }, { advance: true })} />
    </>
  );
}

function FeltSlide({ a, update, order, headRef }: SlideProps & HeadRef) {
  return (
    <>
      <SlideHead ref={headRef} eyebrow="Your last lunch out" title="How did that lunch leave you feeling?" sub={`Pick up to ${MAX_FELT}.`} />
      <Group label="How it left you" multi className="mt-6 grid grid-cols-2 gap-2.5">
        {byCode(FELT, order.felt).map((o, i) => (
          <Sticker
            key={o.code}
            multi
            emoji={emojiFor(o.code)}
            label={o.label}
            selected={a.felt.includes(o.code)}
            onSelect={() => {
              const felt = toggle(a.felt, o.code, MAX_FELT);
              update({ felt }, { advance: felt.length === MAX_FELT && !a.felt.includes(o.code) });
            }}
            n={i + 1}
          />
        ))}
      </Group>
    </>
  );
}

type SpeechRec = { lang: string; interimResults: boolean; continuous: boolean; start(): void; stop(): void; onresult: ((e: { results: ArrayLike<{ 0: { transcript: string }; isFinal: boolean }>; resultIndex: number }) => void) | null; onend: (() => void) | null; onerror: (() => void) | null };

/** Voice typing through the browser, where it exists. Nothing is recorded by this site. */
function useVoice(onText: (t: string) => void) {
  const [supported, setSupported] = useState(false);
  const [on, setOn] = useState(false);
  const rec = useRef<SpeechRec | null>(null);
  useEffect(() => {
    const w = window as unknown as { SpeechRecognition?: new () => SpeechRec; webkitSpeechRecognition?: new () => SpeechRec };
    setSupported(!!(w.SpeechRecognition || w.webkitSpeechRecognition));
    return () => rec.current?.stop();
  }, []);
  const toggleVoice = () => {
    if (on) {
      rec.current?.stop();
      return;
    }
    const w = window as unknown as { SpeechRecognition?: new () => SpeechRec; webkitSpeechRecognition?: new () => SpeechRec };
    const Ctor = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!Ctor) return;
    const r = new Ctor();
    r.lang = 'en-IN';
    r.interimResults = false;
    r.continuous = false;
    r.onresult = (e) => {
      let t = '';
      for (let i = e.resultIndex; i < e.results.length; i++) if (e.results[i].isFinal) t += e.results[i][0].transcript;
      if (t) onText(t.trim());
    };
    r.onend = () => setOn(false);
    r.onerror = () => setOn(false);
    rec.current = r;
    r.start();
    setOn(true);
  };
  return { supported, on, toggleVoice };
}

function AnnoySlide({ a, update, headRef }: SlideProps & HeadRef) {
  const { supported, on, toggleVoice } = useVoice((t) => update({ annoyance: (a.annoyance ? `${a.annoyance.trim()} ${t}` : t).slice(0, LIMITS.annoyance) }));
  const left = LIMITS.annoyance - a.annoyance.length;
  return (
    <>
      <SlideHead ref={headRef} eyebrow="In your own words" title="What’s the most annoying thing about weekday lunch?" sub="One line is perfect. Optional." />
      <div className="relative mt-6">
        <label htmlFor="annoy" className="sr-only">
          The most annoying thing about weekday lunch
        </label>
        <textarea
          id="annoy"
          value={a.annoyance}
          maxLength={LIMITS.annoyance}
          rows={3}
          onChange={(e) => update({ annoyance: e.target.value })}
          placeholder={on ? 'Listening…' : supported ? 'Type, or tap the mic and say it' : 'Type it here'}
          className="block w-full resize-none rounded-2xl border-2 border-ink/15 bg-paper px-4 py-3 pr-16 text-[1.08rem] leading-snug shadow-[var(--shadow-card)] outline-none focus:border-ink"
        />
        {supported && (
          <button
            type="button"
            onClick={toggleVoice}
            aria-pressed={on}
            aria-label={on ? 'Stop voice typing' : 'Say it instead (voice typing)'}
            className={cx('absolute bottom-3 right-3 grid size-11 place-items-center rounded-full transition-colors', on ? 'bg-coral text-paper' : 'bg-cream text-ink hover:bg-gold-soft')}
          >
            {on && <motion.span className="absolute inset-0 rounded-full bg-coral" animate={{ scale: [1, 1.5], opacity: [0.5, 0] }} transition={{ duration: 1.1, repeat: Infinity }} aria-hidden />}
            <svg viewBox="0 0 24 24" className="relative size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
              <rect x="9" y="3" width="6" height="11" rx="3" fill={on ? 'currentColor' : 'none'} />
              <path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21" />
            </svg>
          </button>
        )}
      </div>
      {left < 60 && <p className="mt-2 text-right text-sm text-ink-mute">{left} characters left</p>}
    </>
  );
}

function PainSlide({ a, update, order, headRef }: SlideProps & HeadRef) {
  return (
    <>
      <SlideHead ref={headRef} eyebrow="Your last lunch out" title="Which of these bothers you most?" sub="Just one." />
      <Group label="What bothers you most" className="mt-6 grid gap-2">
        {byCode(PAINS, order.pain).map((o, i) => (
          <Row key={o.code} label={o.label} selected={a.biggest_pain === o.code} onSelect={() => update({ biggest_pain: o.code }, { advance: true })} n={i + 1} />
        ))}
      </Group>
    </>
  );
}

function TriggerSlide({ a, update, order, headRef }: SlideProps & HeadRef) {
  return (
    <>
      <SlideHead ref={headRef} eyebrow="Your wishlist" title="What would make you buy lunch on a weekday?" sub={`Pick up to ${MAX_TRIGGERS}.`} />
      <Group label="What would make you buy lunch" multi className="mt-6 grid gap-2">
        {byCode(TRIGGERS, order.trigger).map((o, i) => (
          <Row
            key={o.code}
            multi
            label={o.label}
            selected={a.buy_triggers.includes(o.code)}
            onSelect={() => {
              const buy_triggers = toggle(a.buy_triggers, o.code, MAX_TRIGGERS, 'none');
              update({ buy_triggers }, { advance: (buy_triggers.length === MAX_TRIGGERS || buy_triggers[0] === 'none') && !a.buy_triggers.includes(o.code) });
            }}
            n={i + 1}
          />
        ))}
      </Group>
    </>
  );
}

function WantsSlide({ a, update, order, headRef }: SlideProps & HeadRef) {
  return (
    <>
      <SlideHead ref={headRef} eyebrow="Your wishlist" title="What matters most in a weekday lunch?" sub={`Pick up to ${MAX_PRIORITIES}, most important first.`} />
      <Group label="What matters most" multi className="mt-6 flex flex-wrap gap-2">
        {byCode(PRIORITIES, order.wants).map((o, i) => {
          const rank = a.priorities.indexOf(o.code) + 1;
          const full = a.priorities.length >= MAX_PRIORITIES && !rank;
          return (
            <motion.button
              key={o.code}
              type="button"
              data-option
              aria-pressed={!!rank}
              aria-label={rank ? `${o.label}, choice ${rank}` : o.label}
              onClick={() => {
                const priorities = toggle(a.priorities, o.code, MAX_PRIORITIES);
                update({ priorities }, { advance: priorities.length === MAX_PRIORITIES && !rank });
              }}
              whileTap={{ scale: 0.94 }}
              className={cx(
                'relative inline-flex min-h-12 items-center gap-1.5 rounded-full border-2 px-4 text-[1rem] font-semibold transition-[background-color,color,opacity] duration-150',
                rank ? 'border-ink bg-ink text-cream' : 'border-ink/12 bg-paper text-ink hover:border-ink/35',
                full && 'opacity-45',
              )}
              title={i < 9 ? `Press ${i + 1}` : undefined}
            >
              <span aria-hidden>{emojiFor(o.code)}</span>
              {o.label}
              <AnimatePresence>{rank ? <Badge n={rank} /> : null}</AnimatePresence>
            </motion.button>
          );
        })}
      </Group>
      <p className="mt-4 text-sm text-ink-mute" aria-live="polite">
        {a.priorities.length === MAX_PRIORITIES ? 'That’s 3. Tap one to swap it out.' : `${a.priorities.length} of ${MAX_PRIORITIES} picked`}
      </p>
    </>
  );
}

function BudgetSlide({ a, update, headRef }: SlideProps & HeadRef) {
  const value = a.budget_max ?? BUDGET.start;
  const pct = ((value - BUDGET.min) / (BUDGET.max - BUDGET.min)) * 100;
  return (
    <>
      <SlideHead ref={headRef} eyebrow="Your wishlist" title="For a good weekday lunch, what’s the most you’d happily pay?" sub="Slide to set it." />
      <div className="mt-8 rounded-[1.6rem] bg-paper p-5 text-center shadow-[var(--shadow-card)]">
        <motion.p key={a.budget_max === null ? 'q' : 'v'} initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="font-display text-[clamp(3.4rem,18vw,5rem)] font-medium leading-none tabular-nums" aria-hidden>
          {a.budget_max === null ? '₹ ?' : budgetLabel(value)}
        </motion.p>
        <p className="mt-1 text-sm text-ink-mute">per lunch</p>
        <label htmlFor="budget" className="sr-only">
          Most you’d happily pay for a weekday lunch, in rupees
        </label>
        <input
          id="budget"
          type="range"
          min={BUDGET.min}
          max={BUDGET.max}
          step={BUDGET.step}
          value={value}
          aria-valuetext={a.budget_max === null ? 'Not set' : budgetLabel(value)}
          onChange={(e) => update({ budget_max: Number(e.target.value) })}
          onPointerDown={() => a.budget_max === null && update({ budget_max: value })}
          className="budget mt-5 w-full"
          style={{ ['--pct' as string]: `${a.budget_max === null ? 0 : pct}%` }}
        />
        <div className="mt-1 flex justify-between text-sm font-semibold text-ink-mute">
          <span>₹{BUDGET.min}</span>
          <span>₹{BUDGET.max}+</span>
        </div>
      </div>
    </>
  );
}

export const SLIDES: Record<SlideId, (p: SlideProps & HeadRef) => ReactNode> = {
  role: RoleSlide,
  about: AboutSlide,
  area: AreaSlide,
  diet: DietSlide,
  week: WeekSlide,
  dish: DishSlide,
  receipt: ReceiptSlide,
  timing: TimingSlide,
  felt: FeltSlide,
  annoy: AnnoySlide,
  pain: PainSlide,
  trigger: TriggerSlide,
  wants: WantsSlide,
  budget: BudgetSlide,
};

export { emojiFor };
