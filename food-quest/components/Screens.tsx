'use client';

import { AnimatePresence, motion } from 'motion/react';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { isShortPath, outsideCount, type Answers } from '@/lib/answers';
import { loadOptedIn, saveOptedIn } from '@/lib/client/session';
import { AREAS, PAINS, PRICES, labelOf, roleGroupLabel } from '@/lib/questions';
import type { Stats } from '@/lib/schema';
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

const PLATE_ROW = ['home', 'app', 'canteen', 'out', 'mess'];

export function Intro({ onStart, honeypot, setHoneypot }: { onStart: () => void; honeypot: string; setHoneypot: (v: string) => void }) {
  return (
    <div className="pb-10 pt-8 md:pt-14">
      <motion.p initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="t-eyebrow text-coral">
        A Bengaluru lunch study · 90 seconds
      </motion.p>
      <motion.h1 initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05, duration: 0.6, ease }} className="font-display mt-3 text-[clamp(3rem,15vw,5.2rem)] font-medium leading-[0.92]">
        Lunch, <span className="italic text-coral">honestly.</span>
      </motion.h1>
      <motion.p initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.12, duration: 0.6, ease }} className="mt-5 max-w-[34ch] text-[1.12rem] leading-relaxed text-ink-soft">
        How do students and office-goers in Bengaluru really do weekday lunch? Nine quick questions. No right answers.
      </motion.p>

      <div className="mt-8 flex gap-2.5" aria-hidden>
        {PLATE_ROW.map((code, i) => (
          <motion.span
            key={code}
            initial={{ opacity: 0, y: 14, scale: 0.8 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ delay: 0.2 + i * 0.07, type: 'spring', stiffness: 260, damping: 18 }}
            className={cx(
              'grid size-12 place-items-center rounded-full border-2 border-ink/80',
              ['bg-sage text-ink', 'bg-coral text-paper', 'bg-gold-soft text-ink', 'bg-ink text-cream', 'bg-gold text-ink'][i],
            )}
          >
            <SourceIcon code={code} className="size-6" />
          </motion.span>
        ))}
      </div>

      <motion.ul initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.45 }} className="mt-8 grid gap-2 text-[1rem] font-medium">
        {['About 90 seconds', 'Anonymous: no name, number or email', 'See how your lunch compares at the end'].map((t) => (
          <li key={t} className="flex items-center gap-2.5">
            <span className="grid size-5 place-items-center rounded-full bg-ink text-cream" aria-hidden>
              <svg viewBox="0 0 16 16" className="size-3">
                <path d="M3.5 8.5 6.5 11.5 12.5 4.5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
            {t}
          </li>
        ))}
      </motion.ul>

      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.55 }} className="mt-9">
        <Button onClick={onStart} className="w-full sm:w-auto sm:px-10">
          Start
          <svg viewBox="0 0 20 20" className="size-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden>
            <path d="M4 10h11M11 5.5 15.5 10 11 14.5" />
          </svg>
        </Button>
        <p className="mt-4 text-sm leading-relaxed text-ink-mute">
          By starting, you agree to share your anonymous answers for research. Nothing is saved until you press Finish.{' '}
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

export function Submitting() {
  return (
    <div className="flex min-h-[70dvh] flex-col items-center justify-center text-center" role="status" aria-live="polite">
      <div className="flex gap-2.5" aria-hidden>
        {PLATE_ROW.slice(0, 3).map((code, i) => (
          <motion.span
            key={code}
            animate={{ y: [0, -14, 0] }}
            transition={{ duration: 0.8, repeat: Infinity, delay: i * 0.14, ease: 'easeInOut' }}
            className={cx('grid size-12 place-items-center rounded-full border-2 border-ink/80', ['bg-sage text-ink', 'bg-coral text-paper', 'bg-gold-soft text-ink'][i])}
          >
            <SourceIcon code={code} className="size-6" />
          </motion.span>
        ))}
      </div>
      <p className="t-question mt-8">Saving your answers…</p>
      <p className="mt-3 text-ink-mute">This takes a second.</p>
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
          {stats ? `You’re one of the first ${Math.max(stats.n, 1)}.` : 'You’re early.'}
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

export function Done({ answers, stats, onAnother }: { answers: Answers; stats: Stats | null; onAnother: () => void }) {
  const [shared, setShared] = useState(false);
  const heading = useFocusOnMount<HTMLHeadingElement>();

  const share = async () => {
    const url = `${window.location.origin}/?utm_source=share`;
    const text = 'A 90-second study on how Bengaluru does weekday lunch. Took me a minute:';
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
    <div className="pb-12 pt-8 text-center">
      <motion.div initial={{ scale: 0.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 220, damping: 14 }} className="mx-auto grid size-16 place-items-center rounded-full bg-coral text-paper" aria-hidden>
        <svg viewBox="0 0 16 16" className="size-8">
          <path d="M3.5 8.5 6.5 11.5 12.5 4.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </motion.div>
      <motion.h1 ref={heading} tabIndex={-1} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15, ease }} className="t-question mt-6 outline-none">
        Thank you. That’s genuinely useful.
      </motion.h1>
      <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 }} className="mx-auto mt-3 max-w-[34ch] text-ink-soft">
        Your answers are in. Here’s how your lunch compares.
      </motion.p>

      <motion.div initial={{ opacity: 0, y: 30, rotate: -2 }} animate={{ opacity: 1, y: 0, rotate: -1 }} transition={{ delay: 0.4, type: 'spring', stiffness: 120, damping: 16 }}>
        <Compare answers={answers} stats={stats} />
      </motion.div>

      {answers.age_group !== 'under_18' && (
        <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6 }}>
          <OptIn />
        </motion.div>
      )}

      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.75 }} className="mx-auto mt-8 flex max-w-sm flex-col gap-3">
        <Button variant="coral" onClick={share}>
          {shared ? 'Link copied. Send it on!' : 'Send this to a friend'}
        </Button>
        <Button variant="quiet" onClick={onAnother}>
          Someone else want to answer on this phone?
        </Button>
      </motion.div>
    </div>
  );
}

