'use client';

import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { BOT_NAME, LIMITS, OPENERS, PLACEHOLDER, QUICK_REPLIES, SPEECH_LANG, userTurns, type ChatEvent, type ChatMessage, type Lang } from '@/lib/chat';
import { deviceType, loadCompleted, loadDraft, loadSound, newDraft, readUtm, saveCompleted, saveDraft, saveSound, type Draft } from '@/lib/client/session';
import { play } from '@/lib/client/sound';
import { Buddy } from './art';
import { SoundToggle, Wordmark } from './Chrome';
import { DonePanel, Intro } from './Screens';
import { Button, cx } from './ui';

type ReplyError = 'network' | 'server' | 'rate' | 'not_configured' | 'refused';
type SaveState = 'idle' | 'saving' | 'error' | 'done';

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Short pauses that make Tara feel like she's typing, not dumping text. */
const MIN_TYPING_MS = 650;

const ERROR_COPY: Record<ReplyError, string> = {
  network: 'My connection dropped for a second.',
  server: 'Something went wrong on my side.',
  rate: 'That was a lot of messages in a short time. Give it a minute.',
  not_configured: 'The chat isn’t switched on yet. Please try again later.',
  refused: 'Sorry, I can’t reply to that one. Shall we get back to lunch?',
};

export function Chat() {
  const [draft, setDraft] = useState<Draft | null>(null);
  const [doneBefore, setDoneBefore] = useState(false);
  const [sound, setSound] = useState(false);
  const [typing, setTyping] = useState(false);
  const [streamText, setStreamText] = useState('');
  const [replyError, setReplyError] = useState<ReplyError | null>(null);
  const [save, setSave] = useState<SaveState>('idle');
  const [input, setInput] = useState('');
  const [revealing, setRevealing] = useState(false);
  const draftRef = useRef<Draft | null>(null);
  const soundRef = useRef(false);
  const busy = useRef(false);

  useEffect(() => {
    const on = loadSound();
    setSound(on);
    soundRef.current = on;
    const fresh = newDraft(readUtm());
    if (loadCompleted()) {
      setDoneBefore(true);
      draftRef.current = fresh;
      setDraft(fresh);
      return;
    }
    const d = loadDraft() ?? fresh;
    draftRef.current = d;
    setDraft(d);
    // A refresh during the openers: finish showing them.
    if (d.lang && d.messages.length < OPENERS[d.lang].length) void revealOpeners(d.lang, d.messages.length);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const update = useCallback((fn: (d: Draft) => Draft) => {
    const cur = draftRef.current;
    if (!cur) return;
    const next = fn(cur);
    draftRef.current = next;
    setDraft(next);
    saveDraft(next);
  }, []);

  const addMessage = useCallback((m: ChatMessage) => update((d) => ({ ...d, messages: [...d.messages, m] })), [update]);

  async function revealOpeners(lang: Lang, from = 0) {
    busy.current = true;
    setRevealing(true);
    for (const text of OPENERS[lang].slice(from)) {
      setTyping(true);
      await wait(from === 0 && text === OPENERS[lang][0] ? 700 : 1100);
      setTyping(false);
      addMessage({ role: 'assistant', content: text });
      play('receive', soundRef.current);
      await wait(250);
    }
    busy.current = false;
    setRevealing(false);
  }

  const start = (lang: Lang) => {
    update((d) => ({ ...d, lang, startedAt: Date.now(), messages: [] }));
    play('select', soundRef.current);
    void revealOpeners(lang);
  };

  /** Asks Tara for her next message, given everything so far (which must end with the participant's message). */
  const askTara = useCallback(async () => {
    const d = draftRef.current;
    if (!d?.lang) return;
    busy.current = true;
    setReplyError(null);
    setTyping(true);
    setStreamText('');
    const sentAt = Date.now();
    let text = '';
    let error: ReplyError | null = null;
    let ended = false;
    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: d.id, lang: d.lang, messages: d.messages }),
      });
      if (!res.ok || !res.body) {
        const body = (await res.json().catch(() => ({}))) as { error?: string };
        if (res.status === 422 && body.error === 'too_long') ended = true;
        else error = res.status === 429 ? 'rate' : res.status === 503 ? 'not_configured' : 'server';
      } else {
        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buf = '';
        let shown = false;
        for (;;) {
          const { value, done } = await reader.read();
          if (done) break;
          buf += decoder.decode(value, { stream: true });
          let nl: number;
          while ((nl = buf.indexOf('\n')) >= 0) {
            const raw = buf.slice(0, nl).trim();
            buf = buf.slice(nl + 1);
            if (!raw) continue;
            const ev = JSON.parse(raw) as ChatEvent;
            if ('t' in ev) {
              text += ev.t;
              if (!shown) {
                const left = MIN_TYPING_MS - (Date.now() - sentAt);
                if (left > 0) await wait(left);
                shown = true;
                setTyping(false);
              }
              setStreamText(text);
            } else if ('done' in ev) ended = ev.end;
            else if ('error' in ev) error = ev.error === 'refused' ? 'refused' : 'server';
          }
        }
        if (!error && !text.trim()) error = 'server';
      }
    } catch {
      error = 'network';
    }
    setTyping(false);
    setStreamText('');
    if (error) {
      setReplyError(error);
      play('error', soundRef.current);
    } else {
      update((cur) => ({ ...cur, ended: cur.ended || ended, messages: text.trim() ? [...cur.messages, { role: 'assistant', content: text.trim().slice(0, LIMITS.botChars) }] : cur.messages }));
      play('receive', soundRef.current);
    }
    busy.current = false;
  }, [update]);

  const send = (raw: string) => {
    const text = raw.trim().slice(0, LIMITS.userChars);
    const d = draftRef.current;
    if (!text || !d || busy.current || d.ended) return;
    if (userTurns(d.messages) >= LIMITS.maxUserTurns) return;
    addMessage({ role: 'user', content: text });
    setInput('');
    play('send', soundRef.current);
    void askTara();
  };

  const finish = async () => {
    const d = draftRef.current;
    if (!d?.lang || save === 'saving') return;
    setSave('saving');
    const payload = {
      id: d.id,
      lang: d.lang,
      messages: d.messages,
      completed: d.ended,
      durationSeconds: d.startedAt ? (Date.now() - d.startedAt) / 1000 : 0,
      utm: d.utm,
      deviceType: deviceType(),
      website: d.honeypot || undefined,
    };
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const res = await fetch('/api/finish', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
        if (res.ok) {
          saveCompleted({ id: d.id, lang: d.lang, at: Date.now() });
          saveDraft(null);
          setSave('done');
          play('done', soundRef.current);
          return;
        }
        if (res.status === 422 || res.status === 429) break;
      } catch {
        /* retry once */
      }
      await wait(1200);
    }
    setSave('error');
    play('error', soundRef.current);
  };

  const another = () => {
    saveCompleted(null);
    saveDraft(null);
    const d = newDraft(readUtm());
    draftRef.current = d;
    setDraft(d);
    setDoneBefore(false);
    setSave('idle');
    setInput('');
    window.scrollTo({ top: 0 });
  };

  const toggleSound = () => {
    const on = !sound;
    setSound(on);
    soundRef.current = on;
    saveSound(on);
    play('select', on);
  };

  // Keep the newest message in view.
  const endRef = useRef<HTMLDivElement>(null);
  const count = draft?.messages.length ?? 0;
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [count, typing, streamText, replyError, save, draft?.ended, revealing]);

  if (!draft) {
    return (
      <Shell>
        <div className="h-[70dvh]" aria-busy="true" />
      </Shell>
    );
  }

  const header = (
    <div className="sticky top-0 z-20 -mx-4 bg-cream/90 px-4 pb-3 pt-[max(0.9rem,env(safe-area-inset-top))] backdrop-blur-md sm:-mx-6 sm:px-6">
      <div className="flex min-h-10 items-center justify-between gap-2">
        <Wordmark />
        <SoundToggle on={sound} onToggle={toggleSound} />
      </div>
    </div>
  );

  if (doneBefore) {
    return (
      <Shell>
        {header}
        <DonePanel onAnother={another} standalone />
      </Shell>
    );
  }

  if (!draft.lang) {
    return (
      <Shell>
        {header}
        <Intro onStart={start} honeypot={draft.honeypot} setHoneypot={(v) => update((d) => ({ ...d, honeypot: v }))} />
      </Shell>
    );
  }

  const lang = draft.lang;
  const turns = userTurns(draft.messages);
  const openersShown = draft.messages.length >= OPENERS[lang].length;
  const waiting = typing || !!streamText || revealing;
  const atLimit = turns >= LIMITS.maxUserTurns;
  const showFinish = draft.ended || atLimit;
  const canStopEarly = !showFinish && turns >= LIMITS.finishAfter && save === 'idle';

  return (
    <Shell>
      {header}
      <section aria-label={`Chat with ${BOT_NAME}`} className="flex-1 pb-4 pt-2">
        <div className="mb-4 flex items-center gap-3 rounded-2xl bg-paper/70 p-3">
          <span className="grid size-11 shrink-0 place-items-center rounded-full border-2 border-ink bg-coral-soft" aria-hidden>
            <Buddy mood="happy" size={40} bob={false} />
          </span>
          <div className="min-w-0">
            <p className="font-semibold leading-tight">
              {BOT_NAME} <span className="ml-1 rounded-full bg-ink px-1.5 py-0.5 align-middle text-[0.62rem] font-bold uppercase tracking-wider text-cream">AI</span>
            </p>
            <p className="text-sm text-ink-mute">Anonymous lunch chat · about 3 minutes</p>
          </div>
        </div>

        <ol className="flex flex-col gap-2" aria-live="polite" aria-relevant="additions">
          {draft.messages.map((m, i) => (
            <Bubble key={i} message={m} first={i === 0 || draft.messages[i - 1].role !== m.role} lang={lang} />
          ))}
          {streamText && <Bubble message={{ role: 'assistant', content: streamText }} first={draft.messages[draft.messages.length - 1]?.role !== 'assistant'} lang={lang} live />}
        </ol>

        <AnimatePresence>{typing && <TypingDots key="typing" />}</AnimatePresence>

        {replyError && (
          <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="mt-3 flex flex-wrap items-center gap-2 rounded-2xl border-2 border-dashed border-line-strong p-3 text-sm" role="alert">
            <span className="text-ink-soft">{ERROR_COPY[replyError]}</span>
            {replyError !== 'not_configured' && replyError !== 'refused' && (
              <button type="button" onClick={() => void askTara()} className="rounded-full bg-ink px-3.5 py-1.5 font-semibold text-cream">
                Try again
              </button>
            )}
          </motion.div>
        )}

        {/* Quick replies for the first question only */}
        {openersShown && turns === 0 && !waiting && (
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="mt-3 flex flex-wrap justify-end gap-2" aria-label="Quick replies">
            {QUICK_REPLIES[lang].map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => send(q)}
                className="rounded-full border-2 border-ink bg-paper px-3.5 py-2 text-[0.95rem] font-semibold transition-colors hover:bg-gold-soft"
              >
                {q}
              </button>
            ))}
          </motion.div>
        )}

        {save === 'done' && <DonePanel onAnother={another} />}
        <div ref={endRef} />
      </section>

      {save !== 'done' && (
        <div className="sticky bottom-0 z-20 -mx-4 mt-auto bg-gradient-to-t from-cream via-cream to-cream/0 px-4 pb-[max(0.9rem,env(safe-area-inset-bottom))] pt-4 sm:-mx-6 sm:px-6">
          {showFinish ? (
            <div className="rounded-[1.6rem] border-2 border-ink bg-paper p-4 shadow-[var(--shadow-lift)]">
              <p className="text-center font-semibold">{save === 'error' ? 'Couldn’t save just now. Your chat is still here.' : 'That’s everything. Thank you!'}</p>
              <Button variant="coral" onClick={() => void finish()} disabled={save === 'saving'} className="mt-3 w-full">
                {save === 'saving' ? 'Saving…' : save === 'error' ? 'Try again' : 'Finish and save my chat'}
              </Button>
            </div>
          ) : (
            <>
              <Composer lang={lang} value={input} onChange={setInput} onSend={() => send(input)} disabled={!openersShown || waiting} />
              {canStopEarly && (
                <div className="mt-2 flex justify-center">
                  <button type="button" onClick={() => void finish()} className="min-h-9 text-sm font-semibold text-ink-mute underline decoration-line-strong underline-offset-4 hover:text-ink">
                    I’m done, save my chat
                  </button>
                </div>
              )}
              {save === 'error' && (
                <p className="mt-1 text-center text-sm font-semibold text-coral-deep" role="alert">
                  Couldn’t save just now. Check your connection and tap “I’m done” again.
                </p>
              )}
            </>
          )}
        </div>
      )}
    </Shell>
  );
}

function Bubble({ message, first, lang, live = false }: { message: ChatMessage; first: boolean; lang: Lang; live?: boolean }) {
  const bot = message.role === 'assistant';
  return (
    <motion.li
      initial={live ? false : { opacity: 0, y: 10, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ type: 'spring', stiffness: 380, damping: 30 }}
      className={cx('flex items-end gap-2', bot ? 'justify-start' : 'justify-end', first && 'mt-2')}
      lang={lang === 'hi' ? 'hi' : undefined}
    >
      {bot && (
        <span className={cx('grid size-8 shrink-0 place-items-center rounded-full border-2 border-ink bg-coral-soft', !first && 'invisible')} aria-hidden>
          <Buddy mood="happy" size={28} bob={false} />
        </span>
      )}
      <p
        className={cx(
          'max-w-[82%] whitespace-pre-wrap break-words px-4 py-2.5 text-[1.02rem] leading-relaxed',
          bot ? 'rounded-[1.3rem] rounded-bl-md border-2 border-line bg-paper text-ink' : 'rounded-[1.3rem] rounded-br-md bg-ink text-cream',
        )}
      >
        <span className="sr-only">{bot ? `${BOT_NAME}: ` : 'You: '}</span>
        {message.content}
      </p>
    </motion.li>
  );
}

function TypingDots() {
  return (
    <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-2 flex items-end gap-2" role="status" aria-label={`${BOT_NAME} is typing`}>
      <span className="grid size-8 shrink-0 place-items-center rounded-full border-2 border-ink bg-coral-soft" aria-hidden>
        <Buddy mood="thinking" size={28} bob={false} />
      </span>
      <span className="flex gap-1.5 rounded-[1.3rem] rounded-bl-md border-2 border-line bg-paper px-4 py-3.5" aria-hidden>
        {[0, 1, 2].map((i) => (
          <motion.span key={i} className="block size-2 rounded-full bg-ink-mute" animate={{ y: [0, -5, 0], opacity: [0.5, 1, 0.5] }} transition={{ duration: 0.9, repeat: Infinity, delay: i * 0.15 }} />
        ))}
      </span>
    </motion.div>
  );
}

// ── Composer with voice typing

type Recognition = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  start: () => void;
  stop: () => void;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null;
  onend: (() => void) | null;
  onerror: ((e: { error: string }) => void) | null;
};

function getRecognition(): (new () => Recognition) | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

function Composer({ lang, value, onChange, onSend, disabled }: { lang: Lang; value: string; onChange: (v: string) => void; onSend: () => void; disabled: boolean }) {
  const area = useRef<HTMLTextAreaElement>(null);
  const rec = useRef<Recognition | null>(null);
  const base = useRef('');
  const [canSpeak, setCanSpeak] = useState(false);
  const [listening, setListening] = useState(false);
  const [micError, setMicError] = useState<string | null>(null);

  useEffect(() => setCanSpeak(!!getRecognition()), []);
  useEffect(() => () => rec.current?.stop(), []);

  // Grow with the text, up to about five lines.
  useEffect(() => {
    const el = area.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 150)}px`;
  }, [value]);

  // Focus the box once Tara has asked something (not on touch screens, where it would pop the keyboard up uninvited).
  useEffect(() => {
    if (!disabled && window.matchMedia('(pointer: fine)').matches) area.current?.focus({ preventScroll: true });
  }, [disabled]);

  const toggleMic = () => {
    if (listening) {
      rec.current?.stop();
      return;
    }
    const R = getRecognition();
    if (!R) return;
    const r = new R();
    r.lang = SPEECH_LANG[lang];
    r.interimResults = true;
    r.continuous = false;
    base.current = value ? `${value.trimEnd()} ` : '';
    r.onresult = (e) => {
      let said = '';
      for (let i = 0; i < e.results.length; i++) said += e.results[i][0].transcript;
      onChange((base.current + said).slice(0, LIMITS.userChars));
    };
    r.onerror = (e) => setMicError(e.error === 'not-allowed' || e.error === 'service-not-allowed' ? 'Microphone access is blocked. You can type instead.' : null);
    r.onend = () => {
      setListening(false);
      area.current?.focus({ preventScroll: true });
    };
    rec.current = r;
    setMicError(null);
    try {
      r.start();
      setListening(true);
    } catch {
      setListening(false);
    }
  };

  const sendNow = () => {
    if (listening) rec.current?.stop();
    onSend();
  };

  const tooLong = value.length > LIMITS.userChars - 80;
  return (
    <div>
      <form
        className={cx('flex items-end gap-2 rounded-[1.6rem] border-2 bg-paper p-1.5 shadow-[var(--shadow-card)] transition-colors', listening ? 'border-coral' : 'border-ink')}
        onSubmit={(e) => {
          e.preventDefault();
          sendNow();
        }}
      >
        <label htmlFor="reply" className="sr-only">
          Your reply
        </label>
        <textarea
          id="reply"
          ref={area}
          rows={1}
          value={value}
          maxLength={LIMITS.userChars}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => {
            // Enter sends on computers; on phones Enter adds a new line and the send button sends.
            if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing && window.matchMedia('(pointer: fine)').matches) {
              e.preventDefault();
              sendNow();
            }
          }}
          placeholder={listening ? 'Listening…' : PLACEHOLDER[lang]}
          lang={lang === 'hi' ? 'hi' : undefined}
          className="max-h-[150px] min-h-11 flex-1 resize-none bg-transparent px-3 py-2.5 text-[1.05rem] leading-snug outline-none placeholder:text-ink-mute/80"
        />
        {canSpeak && (
          <button
            type="button"
            onClick={toggleMic}
            aria-pressed={listening}
            aria-label={listening ? 'Stop voice typing' : 'Speak your reply'}
            className={cx('relative grid size-11 shrink-0 place-items-center rounded-full transition-colors', listening ? 'bg-coral text-paper' : 'bg-cream text-ink hover:bg-gold-soft')}
          >
            {listening && <motion.span className="absolute inset-0 rounded-full bg-coral" animate={{ scale: [1, 1.45], opacity: [0.5, 0] }} transition={{ duration: 1.1, repeat: Infinity }} aria-hidden />}
            <svg viewBox="0 0 24 24" className="relative size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
              <rect x="9" y="3" width="6" height="11" rx="3" fill={listening ? 'currentColor' : 'none'} />
              <path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21" />
            </svg>
          </button>
        )}
        <button
          type="submit"
          disabled={disabled || !value.trim()}
          aria-label="Send"
          className="grid size-11 shrink-0 place-items-center rounded-full bg-coral text-paper transition-[background-color,opacity] hover:bg-coral-deep disabled:bg-line disabled:text-ink-mute"
        >
          <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M12 19V5M5.5 11.5 12 5l6.5 6.5" />
          </svg>
        </button>
      </form>
      {(micError || tooLong) && (
        <p className="mt-1.5 px-3 text-xs font-medium text-ink-mute" role="status">
          {micError ?? `${LIMITS.userChars - value.length} characters left`}
        </p>
      )}
    </div>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      <main className="relative z-10 mx-auto flex min-h-dvh w-full max-w-xl flex-col px-4 sm:px-6">{children}</main>
    </MotionConfig>
  );
}
