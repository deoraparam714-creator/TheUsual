'use client';

import { AnimatePresence, motion } from 'motion/react';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { LANGS, LANG_LABEL, type Lang } from '@/lib/chat';
import { loadOptedIn, saveOptedIn } from '@/lib/client/session';
import { Buddy, Confetti, Skyline, Sun } from './art';
import { STUDY_NAME } from './Chrome';
import { Button, TextField } from './ui';

const ease = [0.22, 1, 0.36, 1] as const;

const LANG_HINT: Record<Lang, string> = { en: 'Chat in English', hi: 'हिंदी में बात करें', hinglish: 'Hinglish mein baat karein' };

export function Intro({ onStart, honeypot, setHoneypot }: { onStart: (lang: Lang) => void; honeypot: string; setHoneypot: (v: string) => void }) {
  return (
    <div className="pb-10 pt-4 md:pt-8">
      <motion.div
        initial={{ opacity: 0, y: 18, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.6, ease }}
        className="relative h-[clamp(14rem,58vw,18rem)] overflow-hidden rounded-[1.8rem] border-2 border-ink"
        style={{ background: 'linear-gradient(180deg, #ffd2b0 0%, #fbe9c2 55%, #f6f0e4 100%)' }}
        aria-hidden
      >
        <motion.div className="absolute left-[12%] top-[14%]" initial={{ y: 50, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.3, duration: 1.3, ease }}>
          <Sun size={54} />
        </motion.div>
        <Skyline className="absolute inset-x-0 bottom-0 h-[55%] w-full" />
        <motion.div className="absolute bottom-[6%] left-[30%] -translate-x-1/2" initial={{ x: '-60vw' }} animate={{ x: '-50%' }} transition={{ delay: 0.3, type: 'spring', stiffness: 55, damping: 13 }}>
          <Buddy mood="happy" size={112} />
        </motion.div>
        {/* Two chat bubbles pop in, like a conversation starting */}
        <motion.div
          className="absolute right-4 top-[16%] max-w-[58%] rounded-2xl rounded-bl-sm border-2 border-ink bg-paper px-3 py-2 text-sm font-semibold leading-snug"
          initial={{ opacity: 0, scale: 0.6, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ delay: 1, type: 'spring', stiffness: 300, damping: 18 }}
        >
          Hi! Got 3 minutes to talk lunch? 🍱
        </motion.div>
        <motion.div
          className="absolute right-4 top-[44%] rounded-2xl rounded-br-sm bg-ink px-3 py-2 text-sm font-semibold text-cream"
          initial={{ opacity: 0, scale: 0.6, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ delay: 1.8, type: 'spring', stiffness: 300, damping: 18 }}
        >
          Haan, bilkul!
        </motion.div>
      </motion.div>

      <motion.h1 initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15, duration: 0.6, ease }} className="font-display mt-7 text-[clamp(2.8rem,14vw,5rem)] font-medium leading-[0.92]">
        Lunch, <span className="italic text-coral">honestly.</span>
      </motion.h1>
      <motion.p initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25, duration: 0.6, ease }} className="mt-4 max-w-[36ch] text-[1.1rem] leading-relaxed text-ink-soft">
        No forms. Just a 3-minute chat about your weekday lunch, the way you’d tell a friend. Type or speak, in English, हिंदी or Hinglish.
      </motion.p>

      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }} className="mt-7">
        <p className="text-sm font-bold text-ink-soft" id="lang-label">
          Pick a language to start
        </p>
        <div className="mt-3 grid gap-2.5" role="group" aria-labelledby="lang-label">
          {LANGS.map((l, i) => (
            <motion.button
              key={l}
              type="button"
              onClick={() => onStart(l)}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.45 + i * 0.07 }}
              whileTap={{ scale: 0.98 }}
              className={
                i === 0
                  ? 'flex min-h-14 items-center justify-between rounded-2xl bg-ink px-5 text-left text-cream shadow-[var(--shadow-lift)]'
                  : 'flex min-h-14 items-center justify-between rounded-2xl border-2 border-line bg-paper px-5 text-left text-ink transition-colors hover:border-line-strong'
              }
              lang={l === 'hi' ? 'hi' : undefined}
            >
              <span>
                <span className="block text-[1.08rem] font-semibold">{LANG_LABEL[l]}</span>
                <span className={i === 0 ? 'block text-sm text-cream/70' : 'block text-sm text-ink-mute'}>{LANG_HINT[l]}</span>
              </span>
              <svg viewBox="0 0 20 20" className="size-5 shrink-0" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden>
                <path d="M4 10h11M11 5.5 15.5 10 11 14.5" />
              </svg>
            </motion.button>
          ))}
        </div>
        <p className="mt-5 text-sm leading-relaxed text-ink-mute">
          You’ll be chatting with Tara, an AI. It’s anonymous: please don’t share your name or number. Nothing is saved until you finish, and then only for research.{' '}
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
    <section className="mt-5 rounded-[1.6rem] border-2 border-line bg-paper p-5 text-left" aria-labelledby="optin-title">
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
              Up for a 10-minute call with a real person? We’ll buy you lunch.
            </p>
            <p className="mt-2 text-[0.95rem] text-ink-soft">Totally optional, and only if you’re 18 or over. Leave your WhatsApp number and we’ll reach out.</p>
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
              Stored separately from your chat, so it can’t be matched to it. Used only to invite you to this call.
            </p>
          </motion.form>
        )}
      </AnimatePresence>
    </section>
  );
}

/** Shown after a chat is saved: under the conversation, or on its own after a refresh. */
export function DonePanel({ onAnother, standalone = false }: { onAnother: () => void; standalone?: boolean }) {
  const [shared, setShared] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    heading.current?.focus({ preventScroll: !standalone });
  }, [standalone]);

  const share = async () => {
    const url = `${window.location.origin}/?utm_source=share`;
    const text = 'I just had a 3-minute chat about how I do weekday lunch in Bengaluru. Weirdly fun. Try it:';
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
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease }} className="relative pb-10 pt-4 text-center" data-done>
      <Confetti count={22} />
      <div className="mx-auto w-fit" aria-hidden>
        <Buddy mood="excited" size={standalone ? 120 : 96} />
      </div>
      <h2 ref={heading} tabIndex={-1} className="t-question mt-2 outline-none">
        Thank you! Your chat is saved.
      </h2>
      <p className="mx-auto mt-2 max-w-[34ch] text-ink-soft">{standalone ? 'You’ve already chatted with Tara on this phone. It really helps.' : 'Every word helps us understand weekday lunch in Bengaluru a little better.'}</p>

      <div className="mx-auto mt-6 flex max-w-sm flex-col gap-3">
        <Button variant="coral" onClick={share}>
          {shared ? 'Link copied. Send it on!' : 'Send this to a friend'}
        </Button>
      </div>
      <div className="mx-auto max-w-sm">
        <OptIn />
      </div>
      <div className="mx-auto mt-5 flex max-w-sm flex-col">
        <Button variant="quiet" onClick={onAnother}>
          Someone else want to chat on this phone?
        </Button>
      </div>
    </motion.div>
  );
}
