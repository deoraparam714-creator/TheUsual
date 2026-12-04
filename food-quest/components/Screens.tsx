'use client';

import { AnimatePresence, motion, useMotionValue, useSpring, useTransform } from 'motion/react';
import Link from 'next/link';
import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { isShortPath, outsideCount, type Answers } from '@/lib/answers';
import { loadOptedIn, saveOptedIn } from '@/lib/client/session';
import { AREAS, DAYS, LUNCH_SOURCES, PAINS, PRICES, PRIORITIES, budgetLabel, labelOf, roleGroupLabel } from '@/lib/questions';
import type { Stats } from '@/lib/schema';
import { VILLAINS, archetype } from '@/lib/story';
import { Buddy, Confetti, Skyline, Sun, Villain } from './art';
import { STUDY_NAME } from './Chrome';
import { SourceIcon } from './Questions';
import { Button, TextField, cx } from './ui';

const ease = [0.22, 1, 0.36, 1] as const;

function useFocusOnMount<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  useEffect(() => {
    ref.current?.focus({ preventScroll: true });
  }, []);
  return ref;
}

const CHAPTERS = [
  { title: 'Morning', time: '8:30' },
  { title: 'The rewind', time: '◀◀' },
  { title: 'Lunch hour', time: '1:00' },
  { title: 'After lunch', time: '2:30' },
  { title: 'The wishlist', time: '7:00' },
];

export function Intro({ onStart, honeypot, setHoneypot }: { onStart: () => void; honeypot: string; setHoneypot: (v: string) => void }) {
  return (
    <div className="pb-10 pt-5 md:pt-10">
      {/* Hero scene */}
      <motion.div
        initial={{ opacity: 0, y: 18, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.6, ease }}
        className="relative h-[clamp(15rem,62vw,19rem)] overflow-hidden rounded-[1.8rem] border-2 border-ink"
        style={{ background: 'linear-gradient(180deg, #ffd2b0 0%, #fbe9c2 55%, #f6f0e4 100%)' }}
        aria-hidden
      >
        <motion.div className="absolute left-[14%] top-[16%]" initial={{ y: 60, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.3, duration: 1.4, ease }}>
          <Sun size={58} />
        </motion.div>
        <motion.span
          className="absolute right-4 top-4 rounded-full border-2 border-ink bg-paper px-3 py-1 font-mono text-xs font-bold"
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
        >
          MON · 8:30 AM
        </motion.span>
        <Skyline className="absolute inset-x-0 bottom-0 h-[58%] w-full" />
        <motion.div className="absolute bottom-[14%] left-1/2 -translate-x-1/2" initial={{ x: '-70vw' }} animate={{ x: '-50%' }} transition={{ delay: 0.35, type: 'spring', stiffness: 55, damping: 13 }}>
          <Buddy mood="excited" size={112} />
        </motion.div>
        <motion.div
          className="absolute bottom-[52%] left-[58%] rounded-2xl rounded-bl-sm border-2 border-ink bg-paper px-3 py-1.5 text-sm font-bold"
          initial={{ opacity: 0, scale: 0.6, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ delay: 1.1, type: 'spring', stiffness: 300, damping: 16 }}
        >
          Lunch time soon?
        </motion.div>
      </motion.div>

      <motion.p initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }} className="t-eyebrow mt-7 text-coral">
        A 2-minute story game · Bengaluru
      </motion.p>
      <motion.h1 initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2, duration: 0.6, ease }} className="font-display mt-2 text-[clamp(2.8rem,14vw,5rem)] font-medium leading-[0.92]">
        Lunch, <span className="italic text-coral">honestly.</span>
      </motion.h1>
      <motion.p initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.28, duration: 0.6, ease }} className="mt-4 max-w-[36ch] text-[1.1rem] leading-relaxed text-ink-soft">
        Play through one weekday with your lunchbox buddy, from 8:30 AM to 7 PM. Answer as yourself. There are no right answers.
      </motion.p>

      {/* Chapter map */}
      <motion.ol initial="hidden" animate="show" variants={{ show: { transition: { staggerChildren: 0.07, delayChildren: 0.4 } } }} className="relative mt-7 flex justify-between" aria-label="Five chapters">
        <span className="absolute inset-x-4 top-[1.15rem] h-0.5 bg-line" aria-hidden />
        {CHAPTERS.map((c, i) => (
          <motion.li
            key={c.title}
            variants={{ hidden: { opacity: 0, y: 12, scale: 0.8 }, show: { opacity: 1, y: 0, scale: 1 } }}
            className="relative flex w-[19%] flex-col items-center text-center"
          >
            <span className={cx('grid size-9 place-items-center rounded-full border-2 border-ink font-mono text-[0.68rem] font-bold', i === 0 ? 'bg-coral text-paper' : 'bg-paper')}>{c.time}</span>
            <span className="mt-1.5 text-[0.72rem] font-semibold leading-tight text-ink-soft">{c.title}</span>
          </motion.li>
        ))}
      </motion.ol>

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.8 }}
        className="mt-7 flex items-center gap-3 rounded-2xl border-2 border-dashed border-line-strong bg-paper/70 p-3.5"
      >
        <span className="grid size-10 shrink-0 place-items-center rounded-xl border-2 border-ink bg-gold text-lg" aria-hidden>
          ★
        </span>
        <p className="text-[0.95rem] leading-snug">
          <span className="font-bold">Unlock your lunch card</span> at the end, and see how your lunch compares with people like you.
        </p>
      </motion.div>

      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.9 }} className="mt-7">
        <Button onClick={onStart} className="w-full sm:w-auto sm:px-10">
          Start the day
          <svg viewBox="0 0 20 20" className="size-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden>
            <path d="M4 10h11M11 5.5 15.5 10 11 14.5" />
          </svg>
        </Button>
        <p className="mt-4 text-sm leading-relaxed text-ink-mute">
          Anonymous: no name, number or email. By starting, you agree to share your anonymous answers for research. Nothing is saved until you finish.{' '}
          <Link href="/privacy" className="font-semibold text-ink underline decoration-line-strong underline-offset-4">
            Privacy
          </Link>
        </p>
      </motion.div>

      {/* Honeypot: hidden from people and screen readers; bots that fill every field reveal themselves. */}
      <div aria-hidden className="absolute -left-[9999px] top-auto h-px w-px overflow-hidden">
        <label htmlFor="website">Website</label>
        <input id="website" name="website" tabIndex={-1} autoComplete="off" value={honeypot} onChange={(e) => setHoneypot(e.target.value)} />
      </div>
    </div>
  );
}

export function Submitting({ answers }: { answers: Answers }) {
  return (
    <div className="flex min-h-[70dvh] flex-col items-center justify-center text-center" role="status" aria-live="polite">
      <div className="relative" aria-hidden>
        <motion.div animate={{ y: [0, -18, 0], rotate: [0, -4, 4, 0] }} transition={{ duration: 0.9, repeat: Infinity, ease: 'easeInOut' }}>
          <Buddy mood="excited" role={answers.role} diet={answers.diet} size={130} bob={false} />
        </motion.div>
        {[0, 1, 2].map((i) => (
          <motion.span
            key={i}
            className="absolute top-6 block size-2.5 rounded-full bg-gold"
            style={{ left: `${20 + i * 30}%` }}
            animate={{ y: [0, -40], opacity: [0, 1, 0] }}
            transition={{ duration: 1.2, repeat: Infinity, delay: i * 0.35 }}
          />
        ))}
      </div>
      <p className="t-question mt-6">Packing your lunch card…</p>
      <p className="mt-3 text-ink-mute">Saving your answers. This takes a second.</p>
    </div>
  );
}

export function SubmitError({ kind, onRetry, onReview, busy }: { kind: 'network' | 'server' | 'invalid' | 'rate'; onRetry: () => void; onReview: () => void; busy: boolean }) {
  const copy = {
    network: { title: 'Looks like you’re offline.', body: 'We couldn’t reach our server. Check your connection and try again.' },
    server: { title: 'We couldn’t save that yet.', body: 'Something went wrong on our side. Give it another go in a moment.' },
    rate: { title: 'Too many tries, too fast.', body: 'Wait a minute, then try again.' },
    invalid: { title: 'One answer needs another look.', body: 'Something didn’t come through properly. We’ll take you to it.' },
  }[kind];
  const heading = useFocusOnMount<HTMLHeadingElement>();
  return (
    <div className="flex min-h-[70dvh] flex-col items-center justify-center py-10 text-center" role="alert">
      <div className="grid size-20 place-items-center rounded-full border-2 border-ink bg-coral-soft" aria-hidden>
        <svg viewBox="0 0 24 24" className="size-9" fill="none" stroke="#16332a" strokeWidth="2" strokeLinecap="round">
          <path d="M12 7.5v6M12 17h.01" />
          <circle cx="12" cy="12" r="9.5" />
        </svg>
      </div>
      <h1 ref={heading} tabIndex={-1} className="t-question mt-6 outline-none">
        {copy.title}
      </h1>
      <p className="mt-3 max-w-[34ch] text-ink-soft">{copy.body}</p>
      <p className="mt-2 text-sm font-medium text-ink-mute">Your answers are safe on this device. Nothing is lost.</p>
      <div className="mt-8 flex w-full max-w-sm flex-col gap-3">
        {kind === 'invalid' ? (
          <Button onClick={onReview}>Take me there</Button>
        ) : (
          <Button onClick={onRetry} disabled={busy}>
            {busy ? 'Trying…' : 'Try again'}
          </Button>
        )}
        {kind !== 'invalid' && (
          <Button variant="quiet" onClick={onReview}>
            Review my answers
          </Button>
        )}
      </div>
    </div>
  );
}

const PRICED = new Set<string>(PRICES.map((p) => p.code).filter((c) => c !== 'cant_remember' && c !== 'included'));

function groupName(stats: Stats, a: Answers) {
  if (stats.scope === 'all') return 'Everyone so far';
  const group = roleGroupLabel(a.role);
  if (stats.scope === 'area_role' && a.area !== 'other') return `${group} in ${labelOf(AREAS, a.area)}`;
  return group;
}

function Compare({ answers, stats }: { answers: Answers; stats: Stats | null }) {
  const short = isShortPath(answers);
  const outside = outsideCount(answers.week);

  if (!stats || stats.scope === 'none') {
    return (
      <article className="relative mx-auto mt-8 max-w-sm overflow-hidden rounded-[1.6rem] border-2 border-ink bg-ink p-6 text-left text-cream shadow-[var(--shadow-lift)]" aria-label="How you compare">
        <div className="absolute -bottom-16 -right-14 size-44 rounded-full bg-coral/90" aria-hidden />
        <p className="relative t-eyebrow text-cream/60">You vs Bengaluru</p>
        <p className="relative font-display mt-2 text-[1.7rem] font-medium leading-tight">
          {stats && stats.n > 1 ? `You’re one of the first ${stats.n}.` : stats ? 'You’re the very first!' : 'You’re early.'}
        </p>
        <p className="relative mt-3 max-w-[26ch] text-cream/75">Once 30 people have answered, this card shows how your lunch compares with people like you.</p>
        <p className="relative mt-6 text-sm text-cream/60">Your week: {outside} of 5 lunches from outside home.</p>
      </article>
    );
  }

  const rows: { label: string; you?: string; them: string }[] = [
    { label: 'Lunches from outside home last week (average)', you: `${outside} of 5`, them: stats.avg_outside != null ? `${stats.avg_outside} of 5` : '—' },
  ];
  if (!short && stats.top_price) {
    rows.push({ label: 'Last lunch cost (most common)', you: PRICED.has(answers.last_price ?? '') ? labelOf(PRICES, answers.last_price) : undefined, them: labelOf(PRICES, stats.top_price) });
  }
  if (stats.pct_heavy != null) {
    rows.push({ label: 'Felt heavy or sleepy after lunch', you: short ? undefined : answers.felt.includes('heavy') ? 'Yes' : 'No', them: `${stats.pct_heavy}%` });
  }
  if (stats.top_pain) {
    rows.push({ label: 'Biggest annoyance', you: !short && answers.biggest_pain === stats.top_pain ? 'Same' : undefined, them: labelOf(PAINS, stats.top_pain) });
  }

  return (
    <article className="relative mx-auto mt-8 max-w-sm overflow-hidden rounded-[1.6rem] border-2 border-ink bg-ink p-6 text-left text-cream shadow-[var(--shadow-lift)]" aria-label="How you compare">
      <div className="absolute -right-14 -top-16 size-40 rounded-full bg-coral/90" aria-hidden />
      <p className="relative t-eyebrow text-cream/60">You vs Bengaluru</p>
      <p className="relative font-display mt-2 max-w-[14ch] text-[1.7rem] font-medium leading-tight">{groupName(stats, answers)}</p>
      <p className="relative mt-1 text-sm text-cream/60">Based on {stats.n} answers</p>
      <dl className="relative mt-5 grid gap-4 border-t border-cream/15 pt-5">
        {rows.map((r) => (
          <div key={r.label}>
            <dt className="text-sm text-cream/60">{r.label}</dt>
            <dd className="mt-1 flex items-baseline justify-between gap-3">
              <span className="text-[1.05rem] font-semibold">{r.them}</span>
              {r.you && (
                <span className="shrink-0 rounded-full bg-cream/12 px-2.5 py-0.5 text-sm font-semibold">
                  You: {r.you}
                </span>
              )}
            </dd>
          </div>
        ))}
      </dl>
    </article>
  );
}

function OptIn() {
  const [phone, setPhone] = useState('');
  const [state, setState] = useState<'idle' | 'sending' | 'done' | 'invalid' | 'error'>('idle');
  useEffect(() => {
    if (loadOptedIn()) setState('done');
  }, []);

  const send = async () => {
    if (state === 'sending') return;
    setState('sending');
    try {
      const res = await fetch('/api/optin', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ whatsapp: phone }) });
      if (res.ok) {
        saveOptedIn(true);
        setState('done');
      } else setState(res.status === 422 ? 'invalid' : 'error');
    } catch {
      setState('error');
    }
  };

  return (
    <section className="mx-auto mt-6 max-w-sm rounded-[1.6rem] border-2 border-line bg-paper p-5 text-left" aria-labelledby="optin-title">
      <AnimatePresence mode="wait" initial={false}>
        {state === 'done' ? (
          <motion.div key="done" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} role="status">
            <p id="optin-title" className="font-display text-[1.35rem] font-medium leading-snug">
              You’re on the list.
            </p>
            <p className="mt-2 text-ink-soft">We’ll message you on WhatsApp to set up a time. Lunch is on us.</p>
          </motion.div>
        ) : (
          <motion.form
            key="form"
            exit={{ opacity: 0 }}
            onSubmit={(e) => {
              e.preventDefault();
              void send();
            }}
          >
            <p id="optin-title" className="font-display text-[1.35rem] font-medium leading-snug">
              Up for a 10-minute chat? We’ll buy you lunch.
            </p>
            <p className="mt-2 text-[0.95rem] text-ink-soft">Totally optional. Leave your WhatsApp number and we’ll reach out.</p>
            <TextField
              label="WhatsApp number"
              hideLabel
              type="tel"
              inputMode="tel"
              autoComplete="tel-national"
              placeholder="10-digit mobile number"
              value={phone}
              onChange={(e) => {
                setPhone(e.target.value);
                if (state === 'invalid' || state === 'error') setState('idle');
              }}
              maxLength={20}
              className="mt-4"
              aria-invalid={state === 'invalid'}
              aria-describedby="optin-note"
            />
            {(state === 'invalid' || state === 'error') && (
              <p className="mt-2 text-sm font-semibold text-coral-deep" role="alert">
                {state === 'invalid' ? 'That doesn’t look like a 10-digit Indian mobile number.' : 'Couldn’t save that. Try again in a moment.'}
              </p>
            )}
            <Button type="submit" variant="primary" disabled={phone.replace(/\D/g, '').length < 10 || state === 'sending'} className="mt-3 w-full">
              {state === 'sending' ? 'Saving…' : 'Count me in'}
            </Button>
            <p id="optin-note" className="mt-3 text-xs leading-relaxed text-ink-mute">
              Stored separately from your answers, so it can’t be matched to them. Used only to invite you to this chat.
            </p>
          </motion.form>
        )}
      </AnimatePresence>
    </section>
  );
}

const SOURCE_BG: Record<string, string> = {
  home: 'bg-sage text-ink',
  app: 'bg-coral text-paper',
  canteen: 'bg-gold-soft text-ink',
  out: 'bg-ink text-cream',
  mess: 'bg-gold text-ink',
  skipped: 'bg-line text-ink-mute',
};

/** A stable card number from the answers, purely for fun. */
function cardNo(a: Answers) {
  const str = JSON.stringify([a.role, a.area, a.week, a.priorities, a.budget_max]);
  let h = 7;
  for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) % 9973;
  return String(h).padStart(4, '0');
}

/** The collectible end card: buddy, archetype, turf, week strip, villain and wishlist. Tilts under a finger or pointer. */
function LunchCard({ answers }: { answers: Answers }) {
  const { title, line } = archetype(answers.week);
  const short = isShortPath(answers);
  const villain = !short && answers.biggest_pain ? VILLAINS[answers.biggest_pain] : null;
  const area = answers.area === 'other' ? answers.area_other.trim() || 'Bengaluru' : labelOf(AREAS, answers.area) || 'Bengaluru';
  const picks = answers.priorities.map((c) => labelOf(PRIORITIES, c)).filter(Boolean);

  const px = useMotionValue(0.5);
  const py = useMotionValue(0.5);
  const rx = useSpring(useTransform(py, [0, 1], [8, -8]), { stiffness: 180, damping: 18 });
  const ry = useSpring(useTransform(px, [0, 1], [-10, 10]), { stiffness: 180, damping: 18 });
  const shine = useTransform([px, py] as const, ([x, y]: number[]) => `radial-gradient(circle at ${x * 100}% ${y * 100}%, rgba(255,255,255,0.55), rgba(255,255,255,0) 55%)`);
  const reduced = useRef(false);
  useEffect(() => {
    reduced.current = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }, []);
  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    if (reduced.current) return;
    const r = e.currentTarget.getBoundingClientRect();
    px.set((e.clientX - r.left) / r.width);
    py.set((e.clientY - r.top) / r.height);
  };
  const reset = () => {
    px.set(0.5);
    py.set(0.5);
  };

  return (
    <div className="mx-auto mt-7 max-w-sm [perspective:900px]">
      <motion.div
        onPointerMove={onMove}
        onPointerLeave={reset}
        style={{ rotateX: rx, rotateY: ry }}
        className="relative overflow-hidden rounded-[1.9rem] p-[3px] shadow-[var(--shadow-lift)]"
        role="group"
        aria-label={`Your lunch card: ${title}`}
      >
        {/* Holographic edge */}
        <motion.div
          className="absolute -inset-1/2"
          style={{ background: 'conic-gradient(from 0deg, #e85d3f, #f2b544, #9cc58a, #8fb3e0, #c6a6e8, #f4a6c0, #e85d3f)' }}
          animate={{ rotate: 360 }}
          transition={{ duration: 6, repeat: Infinity, ease: 'linear' }}
          aria-hidden
        />
        <div className="relative overflow-hidden rounded-[1.75rem] bg-paper text-left">
          {/* Art */}
          <div className="relative h-44 overflow-hidden border-b-2 border-ink" style={{ background: 'linear-gradient(180deg, #ffe7a3 0%, #fbe9c2 60%, #f6f0e4 100%)' }} aria-hidden>
            <div className="absolute right-5 top-4">
              <Sun size={40} />
            </div>
            <span className="absolute left-4 top-4 rounded-full border-2 border-ink bg-paper px-2.5 py-0.5 font-mono text-[0.68rem] font-bold">No. {cardNo(answers)}</span>
            <Skyline className="absolute inset-x-0 bottom-0 h-24 w-full" train={false} />
            <div className="absolute bottom-1 left-1/2 -translate-x-1/2">
              <Buddy mood="excited" role={answers.role} diet={answers.diet} size={118} />
            </div>
          </div>

          <div className="p-5">
            <p className="t-eyebrow text-coral">Lunch card · {roleGroupLabel(answers.role).replace(/^People /, '')}</p>
            <h2 className="font-display mt-1 text-[1.85rem] font-medium leading-tight">{title}</h2>
            <p className="mt-1 text-ink-soft">{line}</p>

            <p className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold">
              <svg viewBox="0 0 16 16" className="size-4 text-coral" aria-hidden>
                <path d="M8 15s5-4.6 5-8.5A5 5 0 0 0 3 6.5C3 10.4 8 15 8 15z" fill="currentColor" />
                <circle cx="8" cy="6.5" r="1.8" fill="#fffbf3" />
              </svg>
              {area}
            </p>

            {/* Week strip */}
            <div className="mt-4">
              <p className="text-xs font-bold uppercase tracking-wider text-ink-mute">Last week</p>
              <ol className="mt-2 grid grid-cols-5 gap-1.5">
                {answers.week.map((code, i) => (
                  <li key={i} className="flex flex-col items-center gap-1">
                    <span className={cx('grid size-10 place-items-center rounded-full border-2 border-ink', SOURCE_BG[code ?? ''] ?? 'bg-line')} aria-hidden>
                      {code && <SourceIcon code={code} className="size-5" />}
                    </span>
                    <span className="font-mono text-[0.68rem] font-bold">{DAYS[i].slice(0, 3).toUpperCase()}</span>
                    <span className="sr-only">{labelOf(LUNCH_SOURCES, code)}</span>
                  </li>
                ))}
              </ol>
            </div>

            {/* Villain + wishlist */}
            <div className="mt-4 grid grid-cols-[auto_1fr] items-center gap-3 rounded-2xl bg-cream p-3">
              {villain ? <Villain code={answers.biggest_pain!} color={villain.color} size={46} /> : <Villain code="nothing" color={VILLAINS.nothing.color} size={46} />}
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-ink-mute">Nemesis</p>
                <p className="font-semibold leading-snug">{villain ? villain.name : short ? 'None. Home food wins.' : 'No villain here'}</p>
              </div>
            </div>

            {picks.length > 0 && (
              <div className="mt-4">
                <p className="text-xs font-bold uppercase tracking-wider text-ink-mute">Packs for</p>
                <ul className="mt-2 flex flex-wrap gap-1.5">
                  {picks.map((p) => (
                    <li key={p} className="rounded-full border-2 border-ink bg-gold-soft px-2.5 py-0.5 text-sm font-semibold">
                      {p}
                    </li>
                  ))}
                  {answers.budget_max != null && <li className="rounded-full border-2 border-ink bg-ink px-2.5 py-0.5 text-sm font-semibold text-cream">Up to {budgetLabel(answers.budget_max)}</li>}
                </ul>
              </div>
            )}
          </div>
        </div>
        <motion.div className="pointer-events-none absolute inset-[3px] rounded-[1.75rem] mix-blend-soft-light" style={{ backgroundImage: shine }} aria-hidden />
      </motion.div>
    </div>
  );
}

export function Done({ answers, stats, onAnother }: { answers: Answers; stats: Stats | null; onAnother: () => void }) {
  const [shared, setShared] = useState(false);
  const heading = useFocusOnMount<HTMLHeadingElement>();

  const share = async () => {
    const url = `${window.location.origin}/?utm_source=share`;
    const text = `I got “${archetype(answers.week).title}” in this 2-minute game about Bengaluru weekday lunch. What are you?`;
    try {
      if (navigator.share) await navigator.share({ title: STUDY_NAME, text, url });
      else {
        await navigator.clipboard.writeText(`${text} ${url}`);
        setShared(true);
      }
    } catch {
      /* dismissed */
    }
  };

  return (
    <div className="relative pb-12 pt-6 text-center">
      <Confetti />
      <motion.p initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="t-eyebrow text-coral">
        Day complete · 7:00 PM
      </motion.p>
      <motion.h1 ref={heading} tabIndex={-1} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1, ease }} className="t-question mt-2 outline-none">
        Card unlocked. Thank you!
      </motion.h1>
      <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.25 }} className="mx-auto mt-2 max-w-[34ch] text-ink-soft">
        Your answers are in, and they’re genuinely useful. Here’s your lunch card.
      </motion.p>

      <motion.div initial={{ opacity: 0, y: 60, rotateY: 90, scale: 0.8 }} animate={{ opacity: 1, y: 0, rotateY: 0, scale: 1 }} transition={{ delay: 0.35, type: 'spring', stiffness: 90, damping: 14 }}>
        <LunchCard answers={answers} />
      </motion.div>

      <motion.div initial={{ opacity: 0, y: 30, rotate: -2 }} animate={{ opacity: 1, y: 0, rotate: -1 }} transition={{ delay: 0.8, type: 'spring', stiffness: 120, damping: 16 }}>
        <Compare answers={answers} stats={stats} />
      </motion.div>

      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.95 }} className="mx-auto mt-6 flex max-w-sm flex-col gap-3">
        <Button variant="coral" onClick={share}>
          {shared ? 'Link copied. Send it on!' : 'Challenge a friend'}
        </Button>
      </motion.div>

      {answers.age_group !== 'under_18' && (
        <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.05 }}>
          <OptIn />
        </motion.div>
      )}

      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.15 }} className="mx-auto mt-6 flex max-w-sm flex-col">
        <Button variant="quiet" onClick={onAnother}>
          Someone else want to play on this phone?
        </Button>
      </motion.div>
    </div>
  );
}
