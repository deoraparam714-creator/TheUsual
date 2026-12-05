'use client';

import { AnimatePresence, motion } from 'motion/react';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { isShortPath, outsideCount, type Answers } from '@/lib/answers';
import { loadOptedIn, saveOptedIn } from '@/lib/client/session';
import { AGE_GROUPS, AREAS, DAYS, FELT, LUNCH_SOURCES, PAINS, PRICES, PRIORITIES, ROLES, budgetLabel, labelOf, roleGroupLabel } from '@/lib/questions';
import type { Stats } from '@/lib/schema';
import { Buddy, Confetti } from './art';
import { STUDY_NAME, SoundToggle, Wordmark } from './Chrome';
import { emojiFor } from './Slides';
import { Button, TextField } from './ui';

const ease = [0.22, 1, 0.36, 1] as const;

function useFocusOnMount<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  useEffect(() => {
    ref.current?.focus({ preventScroll: true });
  }, []);
  return ref;
}

// ─────────────────────────────── Cover ───────────────────────────────

/** A live preview of what's coming: three answer stickers, one being tapped, under story bars. */
function CoverPreview() {
  const cards = [
    { emoji: '🏢', label: 'Office day', rot: -7, x: '-34%', y: 18, delay: 0.25 },
    { emoji: '📱', label: 'Ordered online', rot: 5, x: '30%', y: 0, delay: 0.4 },
    { emoji: '💰', label: '₹ ?', rot: -2, x: '-2%', y: 92, delay: 0.55 },
  ];
  return (
    <div className="relative h-[15.5rem] overflow-hidden rounded-[1.8rem] border-2 border-ink" style={{ background: 'linear-gradient(160deg, #fbe9c2 0%, #fbe2d8 55%, #e6e1f3 100%)' }} aria-hidden>
      <div className="absolute inset-x-5 top-4 flex gap-1">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <span key={i} className="h-1.5 flex-1 overflow-hidden rounded-full bg-ink/15">
            <motion.span className="block h-full bg-ink" initial={{ width: '0%' }} animate={{ width: i < 2 ? '100%' : i === 2 ? ['0%', '100%'] : '0%' }} transition={{ delay: 0.6 + i * 0.25, duration: i === 2 ? 2.4 : 0.4, repeat: i === 2 ? Infinity : 0, repeatDelay: 0.6 }} />
          </span>
        ))}
      </div>
      {cards.map((c, i) => (
        <motion.div
          key={c.label}
          className="absolute left-1/2 top-12 w-[11.5rem]"
          initial={{ opacity: 0, y: 60, rotate: 0, x: '-50%' }}
          animate={{ opacity: 1, y: c.y, rotate: c.rot, x: `calc(-50% + ${c.x})` }}
          transition={{ delay: c.delay, type: 'spring', stiffness: 170, damping: 16 }}
        >
          <motion.div
            className="flex items-center gap-3 rounded-[1.3rem] border-2 border-ink/15 bg-paper p-3 shadow-[var(--shadow-lift)]"
            animate={i === 1 ? { backgroundColor: ['#fffbf3', '#fffbf3', '#16332a', '#16332a', '#fffbf3'], color: ['#16332a', '#16332a', '#fffbf3', '#fffbf3', '#16332a'], scale: [1, 1, 0.94, 1.03, 1] } : { y: [0, -4, 0] }}
            transition={i === 1 ? { duration: 3, repeat: Infinity, times: [0, 0.45, 0.5, 0.85, 1], delay: 1.4 } : { duration: 3.2 + i, repeat: Infinity, ease: 'easeInOut' }}
          >
            <span className="text-[1.7rem] leading-none">{c.emoji}</span>
            <span className="text-[0.98rem] font-semibold leading-tight">{c.label}</span>
          </motion.div>
        </motion.div>
      ))}
      {/* A fingertip that taps the middle card */}
      <motion.span
        className="absolute left-[64%] top-[52%] size-9 rounded-full border-2 border-ink bg-paper/70"
        animate={{ scale: [1, 1, 0.75, 1, 1], opacity: [0, 1, 1, 0.6, 0] }}
        transition={{ duration: 3, repeat: Infinity, times: [0, 0.38, 0.5, 0.62, 0.8], delay: 1.4 }}
      />
    </div>
  );
}

export function Cover({ onStart, resume, count, honeypot, setHoneypot }: { onStart: () => void; resume: boolean; count: number; honeypot: string; setHoneypot: (v: string) => void }) {
  return (
    <div className="flex min-h-dvh flex-col pb-8 pt-[max(1rem,env(safe-area-inset-top))]">
      <Wordmark />
      <motion.div className="mt-5" initial={{ opacity: 0, y: 16, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.6, ease }}>
        <CoverPreview />
      </motion.div>

      <motion.h1 initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15, duration: 0.6, ease }} className="font-display mt-7 text-[clamp(2.9rem,14vw,4.6rem)] font-medium leading-[0.92]">
        Lunch, <span className="italic text-coral">honestly.</span>
      </motion.h1>
      <motion.p initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25, duration: 0.6, ease }} className="mt-4 max-w-[34ch] text-[1.12rem] leading-relaxed text-ink-soft">
        How do you really do weekday lunch in Bengaluru? {count} quick questions, mostly one tap each. No right answers.
      </motion.p>

      <motion.ul initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.4 }} className="mt-5 flex flex-wrap gap-2 text-[0.92rem] font-semibold">
        {[
          ['⚡', 'About 90 seconds'],
          ['👆', 'Mostly taps'],
          ['🙈', 'Anonymous'],
        ].map(([e, t]) => (
          <li key={t} className="inline-flex items-center gap-1.5 rounded-full bg-paper px-3 py-1.5 shadow-[var(--shadow-card)]">
            <span aria-hidden>{e}</span>
            {t}
          </li>
        ))}
      </motion.ul>

      <div className="mt-auto pt-8">
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }}>
          <Button onClick={onStart} variant="coral" className="w-full text-[1.08rem]">
            {resume ? 'Pick up where you left off' : 'Let’s go'}
            <svg viewBox="0 0 20 20" className="size-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden>
              <path d="M4 10h11M11 5.5 15.5 10 11 14.5" />
            </svg>
          </Button>
        </motion.div>
        <p className="mt-4 text-center text-sm leading-relaxed text-ink-mute">
          By a small independent team researching lunch. No names, numbers or emails.{' '}
          <Link href="/privacy" className="font-semibold text-ink underline decoration-line-strong underline-offset-4">
            Privacy
          </Link>
        </p>
      </div>

      {/* Honeypot: hidden from people and screen readers; bots that fill every field reveal themselves. */}
      <div aria-hidden className="absolute -left-[9999px] top-auto h-px w-px overflow-hidden">
        <label htmlFor="website">Website</label>
        <input id="website" name="website" tabIndex={-1} autoComplete="off" value={honeypot} onChange={(e) => setHoneypot(e.target.value)} />
      </div>
    </div>
  );
}

// ─────────────────────────────── Saving / error ───────────────────────────────

export function Saving() {
  const heading = useFocusOnMount<HTMLHeadingElement>();
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center py-10 text-center" role="status">
      <div className="relative w-56" aria-hidden>
        <div className="relative z-10 h-5 rounded-full bg-ink" />
        <div className="mx-auto h-28 w-44 overflow-hidden">
          <motion.div className="h-full rounded-b-md bg-paper shadow-[var(--shadow-card)]" initial={{ y: '-100%' }} animate={{ y: '0%' }} transition={{ duration: 1.1, ease: 'easeOut' }}>
            <div className="space-y-2 p-4">
              {[80, 60, 70, 45].map((w, i) => (
                <div key={i} className="h-2 rounded-full bg-ink/15" style={{ width: `${w}%` }} />
              ))}
            </div>
          </motion.div>
        </div>
      </div>
      <h1 ref={heading} tabIndex={-1} className="t-question mt-6 outline-none">
        Printing your lunch receipt…
      </h1>
      <p className="mt-3 text-ink-mute">Saving your answers. One second.</p>
    </div>
  );
}

export type ErrorKind = 'network' | 'server' | 'invalid' | 'rate';

export function SaveError({ kind, onRetry, onReview, busy }: { kind: ErrorKind; onRetry: () => void; onReview: () => void; busy: boolean }) {
  const copy = {
    network: { title: 'Looks like you’re offline.', body: 'We couldn’t reach our server. Check your connection and try again.' },
    server: { title: 'We couldn’t save that yet.', body: 'Something went wrong on our side. Give it another go in a moment.' },
    rate: { title: 'Too many tries, too fast.', body: 'Wait a minute, then try again.' },
    invalid: { title: 'One answer needs another look.', body: 'Something didn’t come through properly. We’ll take you to it.' },
  }[kind];
  const heading = useFocusOnMount<HTMLHeadingElement>();
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center py-10 text-center" role="alert">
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

// ─────────────────────────────── The receipt ───────────────────────────────

const short = (label: string) => label.replace(', full-time', '').replace('College student', 'Student');

function Line({ k, v }: { k: string; v: React.ReactNode }) {
  return (
    <div className="flex items-baseline gap-2 py-1">
      <dt className="shrink-0 uppercase">{k}</dt>
      <span className="min-w-4 flex-1 translate-y-[-0.2em] border-b-2 border-dotted border-ink/25" aria-hidden />
      <dd className="text-right font-bold">{v}</dd>
    </div>
  );
}

function Barcode() {
  const bars = [3, 1, 2, 1, 1, 3, 1, 2, 2, 1, 3, 1, 1, 2, 1, 3, 2, 1, 1, 2, 3, 1, 2, 1, 1, 3, 1, 2];
  let x = 0;
  return (
    <svg viewBox="0 0 100 18" className="mx-auto mt-4 h-9 w-48" aria-hidden>
      {bars.map((w, i) => {
        const r = i % 2 === 0 ? <rect key={i} x={x} y={0} width={w * 1.2} height={18} fill="#16332a" /> : null;
        x += w * 1.2 + 0.9;
        return r;
      })}
    </svg>
  );
}

/** A personal summary, printed like a café bill. It shows people what they told us, in a form worth screenshotting. */
function Receipt({ a }: { a: Answers }) {
  const isShort = isShortPath(a);
  const today = new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  const wants = a.priorities.map((c) => labelOf(PRIORITIES, c)).join(', ');
  return (
    <div className="mx-auto max-w-sm">
      {/* The printer slot */}
      <div className="relative z-10 mx-2 h-4 rounded-full bg-ink" aria-hidden />
      <div className="overflow-hidden px-4">
        <motion.article
          initial={{ y: '-100%' }}
          animate={{ y: '0%' }}
          transition={{ duration: 1.4, ease: [0.3, 0.9, 0.4, 1], delay: 0.2 }}
          aria-label="Your lunch receipt"
          className="relative bg-paper px-5 pb-7 pt-5 font-mono text-[0.8rem] leading-relaxed text-ink shadow-[var(--shadow-lift)] paper-edge"
        >
          <p className="text-center font-display text-[1.35rem] font-semibold not-italic tracking-tight">{STUDY_NAME}</p>
          <p className="text-center uppercase tracking-widest text-ink-mute">Weekday lunch receipt · {today}</p>
          <div className="my-3 border-t-2 border-dashed border-ink/25" />
          <dl>
            <Line k="You" v={[short(labelOf(ROLES, a.role)), labelOf(AGE_GROUPS, a.age_group)].filter(Boolean).join(' · ')} />
            <div className="py-1">
              <dt className="uppercase">Last week</dt>
              <dd className="mt-1.5 grid grid-cols-5 gap-1 text-center">
                {DAYS.map((d, i) => (
                  <span key={d} className="rounded-lg bg-cream py-1">
                    <span className="block text-[1.25rem] leading-tight" aria-hidden>
                      {a.week[i] ? emojiFor(a.week[i]!, 'source') : '·'}
                    </span>
                    <span className="block text-[0.66rem] text-ink-mute">{d.slice(0, 3)}</span>
                    <span className="sr-only">{a.week[i] ? labelOf(LUNCH_SOURCES, a.week[i]) : ''}</span>
                  </span>
                ))}
              </dd>
            </div>
            <Line k="From outside" v={`${outsideCount(a.week)} of 5`} />
            {!isShort && a.last_dish.trim() && <Line k="Last lunch out" v={a.last_dish.trim()} />}
            {!isShort && a.last_price && <Line k="It cost" v={labelOf(PRICES, a.last_price)} />}
            {!isShort && a.felt.length > 0 && <Line k="After" v={a.felt.map((c) => labelOf(FELT, c)).join(', ')} />}
            {wants && <Line k="Wishlist" v={wants} />}
          </dl>
          <div className="my-3 border-t-2 border-dashed border-ink/25" />
          <div className="flex items-baseline justify-between text-[1rem] font-bold uppercase">
            <span>Happy to pay</span>
            <span className="font-display text-[1.6rem] normal-case">{a.budget_max !== null ? `up to ${budgetLabel(a.budget_max)}` : '—'}</span>
          </div>
          <Barcode />
          <p className="mt-2 text-center uppercase tracking-widest text-ink-mute">Thanks for keeping it honest</p>
        </motion.article>
      </div>
    </div>
  );
}

// ─────────────────────────────── Comparison ───────────────────────────────

const PRICED = new Set<string>(PRICES.map((p) => p.code).filter((c) => c !== 'cant_remember' && c !== 'included'));

function groupName(stats: Stats, a: Answers) {
  if (stats.scope === 'all') return 'Everyone so far';
  const group = roleGroupLabel(a.role);
  if (stats.scope === 'area_role' && a.area !== 'other') return `${group} in ${labelOf(AREAS, a.area)}`;
  return group;
}

function Compare({ answers, stats }: { answers: Answers; stats: Stats | null }) {
  const isShort = isShortPath(answers);
  const outside = outsideCount(answers.week);

  if (!stats || stats.scope === 'none') {
    return (
      <article className="relative mx-auto mt-6 max-w-sm overflow-hidden rounded-[1.6rem] border-2 border-ink bg-ink p-6 text-left text-cream shadow-[var(--shadow-lift)]" aria-label="How you compare">
        <div className="absolute -bottom-16 -right-14 size-44 rounded-full bg-coral/90" aria-hidden />
        <p className="relative t-eyebrow text-cream/60">You vs Bengaluru</p>
        <p className="relative font-display mt-2 text-[1.7rem] font-medium leading-tight">
          {stats && stats.n > 1 ? `You’re one of the first ${stats.n}.` : stats ? 'You’re the very first!' : 'You’re early.'}
        </p>
        <p className="relative mt-3 max-w-[26ch] text-cream/75">Once 30 people have answered, this card shows how your lunch compares with people like you.</p>
      </article>
    );
  }

  const rows: { label: string; you?: string; them: string }[] = [
    { label: 'Lunches from outside home last week (average)', you: `${outside} of 5`, them: stats.avg_outside != null ? `${stats.avg_outside} of 5` : '—' },
  ];
  if (!isShort && stats.top_price) {
    rows.push({ label: 'Last lunch cost (most common)', you: PRICED.has(answers.last_price ?? '') ? labelOf(PRICES, answers.last_price) : undefined, them: labelOf(PRICES, stats.top_price) });
  }
  if (stats.pct_heavy != null) {
    rows.push({ label: 'Felt heavy or sleepy after lunch', you: isShort ? undefined : answers.felt.includes('heavy') ? 'Yes' : 'No', them: `${stats.pct_heavy}%` });
  }
  if (stats.top_pain) {
    rows.push({ label: 'Biggest annoyance', you: !isShort && answers.biggest_pain === stats.top_pain ? 'Same' : undefined, them: labelOf(PAINS, stats.top_pain) });
  }

  return (
    <article className="relative mx-auto mt-6 max-w-sm overflow-hidden rounded-[1.6rem] border-2 border-ink bg-ink p-6 text-left text-cream shadow-[var(--shadow-lift)]" aria-label="How you compare">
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
              {r.you && <span className="shrink-0 rounded-full bg-cream/12 px-2.5 py-0.5 text-sm font-semibold">You: {r.you}</span>}
            </dd>
          </div>
        ))}
      </dl>
    </article>
  );
}

// ─────────────────────────────── Opt-in ───────────────────────────────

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
            <p id="optin-title" className="font-display text-[1.3rem] font-medium leading-snug">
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
            <p id="optin-title" className="font-display text-[1.3rem] font-medium leading-snug">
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

// ─────────────────────────────── Done ───────────────────────────────

export function Done({ answers, stats, onAnother, sound, onToggleSound }: { answers: Answers; stats: Stats | null; onAnother: () => void; sound: boolean; onToggleSound: () => void }) {
  const [shared, setShared] = useState(false);
  const heading = useFocusOnMount<HTMLHeadingElement>();

  const share = async () => {
    const url = `${window.location.origin}/?utm_source=share`;
    const text = 'I just did a 90-second thing about how I really do weekday lunch in Bengaluru. Mostly taps, weirdly fun:';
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
    <div className="relative pb-12 pt-[max(1rem,env(safe-area-inset-top))]" data-done>
      <div className="flex items-center justify-between">
        <Wordmark />
        <SoundToggle on={sound} onToggle={onToggleSound} />
      </div>
      <Confetti count={26} />
      <div className="mt-6 text-center">
        <div className="mx-auto w-fit" aria-hidden>
          <Buddy mood="excited" role={answers.role} diet={answers.diet} size={104} />
        </div>
        <h1 ref={heading} tabIndex={-1} className="t-question mt-2 outline-none">
          Done! Thank you.
        </h1>
        <p className="mx-auto mt-2 max-w-[32ch] text-ink-soft">Your answers are saved. Here’s your lunch, honestly.</p>
      </div>

      <div className="mt-7">
        <Receipt a={answers} />
      </div>

      <Compare answers={answers} stats={stats} />

      <div className="mx-auto mt-6 flex max-w-sm flex-col gap-3">
        <Button variant="coral" onClick={share}>
          {shared ? 'Link copied. Send it on!' : 'Send this to a friend'}
        </Button>
      </div>

      {answers.age_group !== 'under_18' && <OptIn />}

      <div className="mx-auto mt-5 flex max-w-sm flex-col">
        <Button variant="quiet" onClick={onAnother}>
          Someone else want to answer on this phone?
        </Button>
      </div>
    </div>
  );
}
