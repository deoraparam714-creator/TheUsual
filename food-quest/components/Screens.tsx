'use client';

import { motion } from 'motion/react';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import type { Answers } from '@/lib/answers';
import { personaFor } from '@/lib/persona';
import { LEVELS, MEAL_PRIORITIES, PURCHASE_FREQUENCIES, XP_PER_LEVEL, labelOf } from '@/lib/questions';
import { Token } from './Token';
import { Button, cx } from './ui';

const ease = [0.22, 1, 0.36, 1] as const;

function Burst() {
  // Little confetti burst from the token: coral, gold, ink, sage.
  const colours = ['#e85d3f', '#f2b544', '#16332a', '#9cc58a'];
  return (
    <div className="pointer-events-none absolute inset-0" aria-hidden>
      {Array.from({ length: 18 }, (_, i) => {
        const angle = (i / 18) * Math.PI * 2;
        const dist = 90 + (i % 3) * 28;
        return (
          <motion.span
            key={i}
            className={cx('absolute left-1/2 top-1/2 block', i % 2 ? 'h-2.5 w-1.5 rounded-sm' : 'size-2 rounded-full')}
            style={{ backgroundColor: colours[i % colours.length] }}
            initial={{ x: 0, y: 0, opacity: 0, rotate: 0 }}
            animate={{ x: Math.cos(angle) * dist, y: Math.sin(angle) * dist, opacity: [0, 1, 0], rotate: 180 + i * 20 }}
            transition={{ duration: 1.1, delay: 0.35, ease: 'easeOut' }}
          />
        );
      })}
    </div>
  );
}

export function Intro({ onStart, honeypot, setHoneypot }: { onStart: () => void; honeypot: string; setHoneypot: (v: string) => void }) {
  return (
    <div className="pb-10 pt-8 md:pt-14">
      <motion.p initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="t-eyebrow text-coral">
        A 3-minute food game
      </motion.p>
      <motion.h1 initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05, duration: 0.6, ease }} className="font-display mt-3 text-[clamp(3rem,15vw,5.2rem)] font-medium leading-[0.92]">
        The Food <span className="italic text-coral">Quest</span>
      </motion.h1>
      <motion.p initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.12, duration: 0.6, ease }} className="font-display mt-4 text-[clamp(1.35rem,5.4vw,1.8rem)] leading-tight">
        Decode Bengaluru’s food habits.
      </motion.p>
      <motion.p initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.18, duration: 0.6, ease }} className="mt-4 max-w-[34ch] text-[1.05rem] leading-relaxed text-ink-soft">
        A quick interactive experience exploring how Bengaluru eats, chooses and spends on everyday meals.
      </motion.p>

      <ol className="mt-8 grid gap-2.5" aria-label="Three levels">
        {LEVELS.map((l, i) => (
          <motion.li
            key={l.n}
            initial={{ opacity: 0, x: -14 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.25 + i * 0.08, duration: 0.5, ease }}
            className={cx('flex items-center gap-4 rounded-[var(--radius-card)] border-2 p-3 pr-4', i === 0 ? 'border-ink bg-paper shadow-[var(--shadow-lift)]' : 'border-line bg-paper/60')}
          >
            <Token kind={l.token} locked={i > 0} size={52} />
            <div className="min-w-0 flex-1">
              <p className="t-eyebrow text-ink-mute">Level {l.n}</p>
              <p className="font-display text-[1.2rem] font-medium leading-tight">{l.name}</p>
              <p className="text-sm text-ink-mute">{l.blurb}</p>
            </div>
            <span className="text-xs font-bold text-ink-mute">{l.questions.length} Qs</span>
          </motion.li>
        ))}
      </ol>

      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }} className="mt-8">
        <Button onClick={onStart} className="w-full sm:w-auto sm:px-10">
          Start the quest
          <svg viewBox="0 0 20 20" className="size-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden>
            <path d="M4 10h11M11 5.5 15.5 10 11 14.5" />
          </svg>
        </Button>
        <p className="mt-4 text-sm leading-relaxed text-ink-mute">
          11 questions · about 3 minutes · fully anonymous. We never ask for your name, number, email or location. By starting, you agree to share your anonymous answers for research.{' '}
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

export function LevelUp({ completed, onContinue }: { completed: 1 | 2; onContinue: () => void }) {
  const done = LEVELS[completed - 1];
  const next = LEVELS[completed];
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
  }, []);
  return (
    <div className="flex min-h-[70dvh] flex-col items-center justify-center py-10 text-center">
      <div className="relative grid place-items-center">
        <Burst />
        <motion.div initial={{ scale: 0.2, rotate: -200, opacity: 0 }} animate={{ scale: 1, rotate: 0, opacity: 1 }} transition={{ type: 'spring', stiffness: 160, damping: 14, delay: 0.1 }}>
          <Token kind={done.token} size={132} />
        </motion.div>
      </div>
      <motion.p initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }} className="t-eyebrow mt-8 text-coral">
        Level {done.n} complete · +{XP_PER_LEVEL} XP
      </motion.p>
      <motion.h1 ref={heading} tabIndex={-1} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6, ease }} className="t-question mt-3 outline-none">
        You collected the {done.tokenName}.
      </motion.h1>

      <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.85, ease }} className="mt-8 flex w-full max-w-sm items-center gap-4 rounded-[var(--radius-card)] border-2 border-ink bg-paper p-3 pr-4 text-left shadow-[var(--shadow-lift)]">
        <motion.div initial={{ rotateY: 0 }} animate={{ rotateY: 360 }} transition={{ delay: 1.1, duration: 0.8, ease }}>
          <Token kind={next.token} locked size={52} />
        </motion.div>
        <div className="min-w-0 flex-1">
          <p className="t-eyebrow text-coral">Unlocked · Level {next.n}</p>
          <p className="font-display text-[1.2rem] font-medium leading-tight">{next.name}</p>
          <p className="text-sm text-ink-mute">{next.blurb}</p>
        </div>
      </motion.div>

      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.1 }} className="mt-8 w-full max-w-sm">
        <Button onClick={onContinue} className="w-full" autoFocus>
          Play Level {next.n}
        </Button>
      </motion.div>
    </div>
  );
}

export function Submitting() {
  return (
    <div className="flex min-h-[70dvh] flex-col items-center justify-center text-center" role="status" aria-live="polite">
      <div className="flex gap-3" aria-hidden>
        {LEVELS.map((l, i) => (
          <motion.div key={l.n} animate={{ y: [0, -16, 0] }} transition={{ duration: 0.8, repeat: Infinity, delay: i * 0.14, ease: 'easeInOut' }}>
            <Token kind={l.token} size={56} />
          </motion.div>
        ))}
      </div>
      <p className="t-question mt-8">Decoding your food DNA…</p>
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
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
  }, []);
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

export function Done({ answers, xp, onAnother }: { answers: Answers; xp: number; onAnother: () => void }) {
  const persona = personaFor(answers);
  const plates = PURCHASE_FREQUENCIES.find((f) => f.code === answers.purchase_frequency)?.plates ?? 0;
  const [shared, setShared] = useState<'idle' | 'copied'>('idle');
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
  }, []);

  const share = async () => {
    const url = `${window.location.origin}/?utm_source=share`;
    const text = 'I just decoded my Bengaluru food habits. 11 questions, 3 minutes. Try The Food Quest:';
    try {
      if (navigator.share) await navigator.share({ title: 'The Food Quest', text, url });
      else {
        await navigator.clipboard.writeText(`${text} ${url}`);
        setShared('copied');
      }
    } catch {
      /* dismissed */
    }
  };

  return (
    <div className="pb-12 pt-6 text-center">
      <div className="relative mx-auto grid w-fit place-items-center">
        <Burst />
        <div className="flex -space-x-4">
          {LEVELS.map((l, i) => (
            <motion.div key={l.n} initial={{ y: 40, opacity: 0, rotate: -30 }} animate={{ y: 0, opacity: 1, rotate: (i - 1) * 10 }} transition={{ type: 'spring', stiffness: 200, damping: 15, delay: 0.1 + i * 0.12 }}>
              <Token kind={l.token} size={88} />
            </motion.div>
          ))}
        </div>
      </div>
      <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5 }} className="t-eyebrow mt-7 text-coral">
        Quest complete · {xp} XP
      </motion.p>
      <motion.h1 ref={heading} tabIndex={-1} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.55, ease }} className="t-question mt-3 outline-none">
        Thank you. Your answers are in.
      </motion.h1>
      <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.7 }} className="mx-auto mt-3 max-w-[36ch] text-ink-soft">
        You just helped map how Bengaluru really eats. Here’s your food card.
      </motion.p>

      <motion.article
        initial={{ opacity: 0, y: 30, rotate: -2 }}
        animate={{ opacity: 1, y: 0, rotate: -1 }}
        transition={{ delay: 0.85, type: 'spring', stiffness: 120, damping: 16 }}
        className="relative mx-auto mt-8 max-w-sm overflow-hidden rounded-[1.6rem] border-2 border-ink bg-ink p-6 text-left text-cream shadow-[var(--shadow-lift)]"
        aria-label="Your food card"
      >
        <div className="absolute -bottom-16 -right-14 size-44 rounded-full bg-coral/90" aria-hidden />
        <p className="relative t-eyebrow text-cream/60">Your food card</p>
        <p className="relative font-display mt-2 text-[2rem] font-medium leading-none">{persona.name}</p>
        <p className="relative mt-2 text-cream/75">{persona.line}</p>

        <dl className="relative mt-6 grid gap-4 border-t border-cream/15 pt-5 text-sm">
          <div>
            <dt className="text-cream/55">Weekday base</dt>
            <dd className="mt-0.5 text-[1.05rem] font-semibold">{answers.neighbourhood?.trim()}</dd>
          </div>
          <div>
            <dt className="text-cream/55">What matters most</dt>
            <dd className="mt-1.5 flex flex-wrap gap-1.5">
              {answers.meal_priorities.map((p) => (
                <span key={p} className="rounded-full bg-cream/12 px-2.5 py-1 font-medium">
                  {labelOf(MEAL_PRIORITIES, p)}
                </span>
              ))}
            </dd>
          </div>
          <div>
            <dt className="text-cream/55">Bought meals this week</dt>
            <dd className="mt-2 flex gap-1.5" aria-label={`${plates} of 7 days`}>
              {Array.from({ length: 7 }, (_, i) => (
                <span key={i} className={cx('size-5 rounded-full border-2', i < plates ? 'border-gold bg-gold' : 'border-cream/25')} />
              ))}
            </dd>
          </div>
        </dl>
      </motion.article>

      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.1 }} className="mx-auto mt-8 flex max-w-sm flex-col gap-3">
        <Button variant="coral" onClick={share}>
          {shared === 'copied' ? 'Link copied. Send it on!' : 'Send the quest to a friend'}
        </Button>
        <Button variant="quiet" onClick={onAnother}>
          Someone else want to play on this phone?
        </Button>
      </motion.div>
    </div>
  );
}
