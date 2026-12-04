/**
 * Shared definitions for the lunch chat: languages, the opening messages, limits, request shapes
 * and the privacy scrubber. Used by both the browser and the server.
 */
import { z } from 'zod';

export const CHAT_VERSION = '2026-12-chat-v1';
export const BOT_NAME = 'Tara';

export const LANGS = ['en', 'hi', 'hinglish'] as const;
export type Lang = (typeof LANGS)[number];

export const LANG_LABEL: Record<Lang, string> = { en: 'English', hi: 'हिंदी', hinglish: 'Hinglish' };

/** Browser voice typing language for each chat language (Hinglish is mostly spoken with English words). */
export const SPEECH_LANG: Record<Lang, string> = { en: 'en-IN', hi: 'hi-IN', hinglish: 'en-IN' };

/** The first messages are fixed, so the chat opens instantly and the first question is always the same. */
export const OPENERS: Record<Lang, string[]> = {
  en: [
    'Hi! I’m Tara 👋 I’m an AI, helping a small team understand how people in Bengaluru do weekday lunch.',
    'There are no right or wrong answers. Just chat like you would with a friend. It takes about 3 minutes, and you can type or speak in English, Hindi or Hinglish.',
    'So, to start: what does a normal weekday look like for you? Are you studying, working from an office, or working from home?',
  ],
  hi: [
    'नमस्ते! मैं तारा हूँ 👋 मैं एक AI हूँ, और एक छोटी टीम को यह समझने में मदद कर रही हूँ कि बेंगलुरु में लोग weekday पर lunch कैसे करते हैं।',
    'कोई सही या गलत जवाब नहीं है। बस वैसे ही बात कीजिए जैसे किसी दोस्त से करते हैं। लगभग 3 मिनट लगेंगे, और आप लिखकर या बोलकर जवाब दे सकते हैं।',
    'तो शुरू करते हैं: आपका एक आम weekday कैसा होता है? आप पढ़ाई करते हैं, office जाते हैं, या घर से काम करते हैं?',
  ],
  hinglish: [
    'Hi! Main Tara hoon 👋 Main ek AI hoon, aur ek chhoti team ki help kar rahi hoon yeh samajhne mein ki Bengaluru mein log weekday lunch kaise karte hain.',
    'Koi sahi ya galat jawab nahi hai. Bas waise hi baat kijiye jaise kisi dost se karte hain. Sirf 3 minute lagenge, aur aap type karke ya bolkar jawab de sakte hain.',
    'Toh shuru karte hain: aapka normal weekday kaisa hota hai? Aap padhai karte hain, office jaate hain, ya ghar se kaam karte hain?',
  ],
};

/** Tap-to-send suggestions for the first question only. After that, people reply in their own words. */
export const QUICK_REPLIES: Record<Lang, string[]> = {
  en: ['I’m a student', 'I work from an office', 'I work from home', 'A bit of both'],
  hi: ['मैं student हूँ', 'मैं office जाता/जाती हूँ', 'मैं घर से काम करता/करती हूँ', 'दोनों, थोड़ा-थोड़ा'],
  hinglish: ['Main student hoon', 'Office jaata/jaati hoon', 'Ghar se kaam karta/karti hoon', 'Thoda dono'],
};

export const PLACEHOLDER: Record<Lang, string> = { en: 'Type your reply…', hi: 'जवाब लिखें…', hinglish: 'Jawab likhiye…' };

export const LIMITS = {
  /** Characters per message from the participant. */
  userChars: 600,
  /** Characters per message from Tara (the server never sends more than this back into the model). */
  botChars: 1500,
  /** Total messages in one chat, both sides, including the openers. */
  messages: 44,
  /** Replies from the participant after which Tara is told to wrap up. */
  wrapUpAfter: 10,
  /** Replies from the participant before "I'm done" is offered. */
  finishAfter: 3,
  /** Hard stop on replies from the participant. */
  maxUserTurns: 18,
  utm: 100,
} as const;

/** Tara ends her closing message with this. The server strips it and tells the browser the chat is complete. */
export const END_MARKER = '[[END]]';

export const messageSchema = z.object({
  role: z.enum(['user', 'assistant']),
  content: z.string().trim().min(1).max(LIMITS.botChars),
});
export type ChatMessage = z.infer<typeof messageSchema>;

const conversation = z
  .array(messageSchema)
  .min(1)
  .max(LIMITS.messages)
  .superRefine((msgs, ctx) => {
    msgs.forEach((m, i) => {
      if (m.role === 'user' && m.content.length > LIMITS.userChars) ctx.addIssue({ code: 'custom', path: [i, 'content'], message: 'too_long' });
    });
  });

export const chatRequestSchema = z.object({
  id: z.uuid(),
  lang: z.enum(LANGS),
  messages: conversation.refine((m) => m[m.length - 1].role === 'user', 'last_must_be_user'),
});

const utmField = z
  .string()
  .trim()
  .max(LIMITS.utm)
  .optional()
  .transform((v) => (v ? v : null));

export const finishSchema = z.object({
  id: z.uuid(),
  lang: z.enum(LANGS),
  messages: conversation,
  completed: z.boolean(),
  durationSeconds: z.number().min(0).max(24 * 3600),
  utm: z.object({ source: utmField, medium: utmField, campaign: utmField }).default({ source: null, medium: null, campaign: null }),
  deviceType: z.enum(['mobile', 'tablet', 'desktop']).optional(),
  website: z.string().max(500).optional(),
});
export type FinishPayload = z.input<typeof finishSchema>;

export const userTurns = (messages: ChatMessage[]) => messages.filter((m) => m.role === 'user').length;

/**
 * Removes contact details people sometimes type anyway: email addresses, phone numbers and long digit runs
 * (Aadhaar, card numbers). Applied before anything is stored or analysed.
 */
export function redact(text: string): string {
  return text
    .replace(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g, '[email removed]')
    .replace(/\+?\d(?:[\s-]?\d){9,}/g, '[number removed]');
}

/**
 * Streams text through while holding back anything that might be the start of the end marker,
 * so "[[EN" never flashes on screen. Call push() per chunk and flush() at the end.
 */
export class MarkerFilter {
  private held = '';
  ended = false;

  push(chunk: string): string {
    const text = this.held + chunk;
    const at = text.indexOf(END_MARKER);
    if (at >= 0) {
      this.ended = true;
      this.held = '';
      return text.slice(0, at) + text.slice(at + END_MARKER.length);
    }
    // Hold back the longest tail that is a prefix of the marker.
    for (let k = Math.min(END_MARKER.length - 1, text.length); k > 0; k--) {
      if (END_MARKER.startsWith(text.slice(-k))) {
        this.held = text.slice(-k);
        return text.slice(0, -k);
      }
    }
    this.held = '';
    return text;
  }

  flush(): string {
    const rest = this.held;
    this.held = '';
    return rest;
  }
}

/** One line of the newline-delimited JSON stream from /api/chat. */
export type ChatEvent = { t: string } | { done: true; end: boolean } | { error: 'not_configured' | 'unavailable' | 'refused' };
