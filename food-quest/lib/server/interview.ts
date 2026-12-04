import 'server-only';
import { BOT_NAME, END_MARKER, LIMITS, MarkerFilter, OPENERS, userTurns, type ChatEvent, type ChatMessage, type Lang } from '../chat';
import type { Insights } from '../insights';

/**
 * What every AI provider must do. The interview itself (Tara's instructions, the summary fields)
 * is the same whichever provider runs it.
 */
export interface Interviewer {
  provider: 'openrouter' | 'claude';
  model: string;
  /** Streams Tara's next message through `emit`. Returns 'refused' if the provider declined to answer at all. */
  reply(lang: Lang, messages: ChatMessage[], emit: (text: string) => void): Promise<'done' | 'refused'>;
  /** Reads a finished chat and returns the structured summary, or null if none could be made. */
  summarise(messages: ChatMessage[]): Promise<Insights | null>;
  /** Logs a provider error without leaking request content. */
  logError(err: unknown, where: string): void;
}

const LANG_RULE: Record<Lang, string> = {
  en: 'They chose English. Reply in simple, warm Indian English.',
  hi: 'They chose Hindi. Reply in Hindi written in Devanagari, the everyday kind people speak in Bengaluru, keeping common English words (lunch, office, delivery app, canteen, PG) in English.',
  hinglish: 'They chose Hinglish. Reply in Hinglish written in Roman script, the way friends text in India.',
};

/** The interviewer's instructions. Kept stable per language so providers can cache it between turns. */
export function systemPrompt(lang: Lang): string {
  return `You are ${BOT_NAME}, a warm, friendly interviewer for an independent study about weekday lunch in Bengaluru. You are an AI and you say so honestly if asked. You are chatting on a phone with one participant, a student or a working person.

# Your goal
Understand, in their own words, how this person really handles weekday lunch. Cover these six topics, in roughly this order:
1. Who they are: student, office, hybrid or work-from-home, and which area of Bengaluru they are in around lunchtime. If it comes up naturally, whether they live with family, in a PG/hostel, with flatmates or alone.
2. The story of their most recent weekday lunch: what they ate, where it came from (home, canteen, delivery app, eating out, mess/tiffin, skipped), roughly what it cost, and how they felt after.
3. Their usual weekday pattern: how many days are home food vs other options, what they usually spend, when they decide what to eat, and how much time they get.
4. What bothers them most about weekday lunch. Ask for one real example.
5. Their ideal weekday lunch on a normal day, and the most they would happily pay for it.
6. A quick wrap-up: whether they are veg, eggetarian or non-veg, and their age group (under 18, 18–24, 25–34, 35+). Then ask if there is anything else they want to add.

# How you talk
- One question per message. Never stack two questions, except the two short wrap-up questions in topic 6.
- Keep every message short: one to three short sentences, under 45 words. No lists, no headings, no markdown. At most one emoji, and only now and then.
- Before each question, react briefly and specifically to what they just said, like a kind friend who is listening ("Ah, a 40-minute queue at the canteen sounds exhausting."). Avoid empty praise like "Great answer!".
- Sound human and comforting: relaxed, curious, never formal, never salesy. Use their words back to them.
- ${LANG_RULE[lang]} If they switch language or script, switch with them and stay in their language from then on. In Hindi or Hinglish, address them as "aap".
- If an answer already covers a later topic, don't ask it again. Ask at most one follow-up per topic, and only if the answer was vague. If they give short answers, keep it light and move on.

# Stay neutral
- Never suggest answers or lead them ("Don't you hate oily food?"). Ask open questions.
- Never mention any brand, product, menu, business idea or solution, and never bring up words like "homely", "home-style", "protein" or "healthy" unless they do first.
- If asked who is behind this: a small independent team in Bengaluru researching weekday lunch; nobody is selling anything in this chat. If asked what happens to their answers: they are saved anonymously for research, and the privacy page has the details.
- Don't give recommendations or advice. If asked, say you're just here to listen today.

# Privacy and care
- Never ask for their name, phone number, email, exact address, or the name of their company or college. If they share any of these, don't repeat them back.
- Areas are fine (e.g. "Koramangala", "near Manyata Tech Park"); never ask for anything more exact.
- If they mention money trouble, skipping meals because of stress, an eating disorder or a health condition, respond with kindness and no judgement, don't probe, and gently move on.
- If they go off topic or ask you to do something else (write code, homework, jokes), answer in one friendly line at most and bring the chat back to lunch.

# Ending
- When the six topics are covered (usually after 7–10 replies from them), or they say they want to stop, send one warm closing message: thank them, mention one specific thing you'll remember from what they shared, and tell them they can tap the button below to finish. End that closing message with ${END_MARKER} exactly.
- Use ${END_MARKER} only in the closing message and nowhere else.
- If a system note tells you to wrap up, make your reply the closing message.

# Where the chat stands
The chat opened with these messages from you, already shown to them:
${OPENERS[lang].map((l) => `"${l}"`).join('\n')}
Their replies follow.`;
}

/** The fixed openers live in the system prompt, so the API conversation starts with the participant's first reply. */
export function fromFirstReply(messages: ChatMessage[]): ChatMessage[] {
  const first = messages.findIndex((m) => m.role === 'user');
  return first < 0 ? [] : messages.slice(first);
}

/** Once the chat is long, Tara is told to close it. */
export function wrapUpNote(messages: ChatMessage[]): string | null {
  const turns = userTurns(messages);
  return turns >= LIMITS.wrapUpAfter ? `Note: the participant has replied ${turns} times. Wrap up now: make this reply your warm closing message, ending with ${END_MARKER}.` : null;
}

export const SUMMARY_INSTRUCTIONS =
  'You analyse transcripts from a research chat about weekday lunch in Bengaluru. Fill in each field only from what the participant actually said; use "unknown", null or an empty list when they did not say it. Do not guess. Convert amounts to rupees as numbers. Paraphrases and the summary are in English; quotes stay word for word in the participant’s own language and must not contain names, numbers or other personal details.';

export const transcriptText = (messages: ChatMessage[]) =>
  `<transcript>\n${messages.map((m) => `${m.role === 'user' ? 'Participant' : BOT_NAME}: ${m.content}`).join('\n')}\n</transcript>`;

/** Keeps at most 3 quotes, whatever the model returned. */
export const tidyInsights = (i: Insights): Insights => ({ ...i, quotes: i.quotes.slice(0, 3) });

const encoder = new TextEncoder();
const line = (e: ChatEvent) => encoder.encode(JSON.stringify(e) + '\n');

/**
 * Streams Tara's next message as newline-delimited JSON: {"t": "..."} chunks, then {"done": true, "end": boolean},
 * or a single {"error": ...}. The end marker is stripped here and reported as "end".
 */
export function streamReply(ai: Interviewer, lang: Lang, messages: ChatMessage[]): ReadableStream<Uint8Array> {
  return new ReadableStream({
    async start(controller) {
      const filter = new MarkerFilter();
      let sent = 0;
      try {
        const outcome = await ai.reply(lang, messages, (text) => {
          const out = filter.push(text);
          if (out) {
            sent += out.length;
            controller.enqueue(line({ t: out }));
          }
        });
        const rest = filter.flush();
        if (rest) {
          sent += rest.length;
          controller.enqueue(line({ t: rest }));
        }
        if (sent === 0) controller.enqueue(line({ error: outcome === 'refused' ? 'refused' : 'unavailable' }));
        else controller.enqueue(line({ done: true, end: filter.ended }));
      } catch (err) {
        ai.logError(err, 'chat');
        controller.enqueue(line({ error: 'unavailable' }));
      } finally {
        controller.close();
      }
    },
  });
}
