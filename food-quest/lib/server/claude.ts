import 'server-only';
import Anthropic from '@anthropic-ai/sdk';
import { betaZodOutputFormat } from '@anthropic-ai/sdk/helpers/beta/zod';
import { BOT_NAME, END_MARKER, LIMITS, MarkerFilter, OPENERS, userTurns, type ChatEvent, type ChatMessage, type Lang } from '../chat';
import { insightsSchema, type Insights } from '../insights';

/** Which Claude model runs the chat and the summary. Set in the environment so it can change without a code change. */
export const model = () => process.env.CHAT_MODEL ?? '';

// On a safety decline, the API retries the same request on a suitable fallback model inside the same call.
const FALLBACK: { betas: Anthropic.Beta.AnthropicBeta[]; fallbacks: 'default' } = { betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' };

let client: Anthropic | null = null;
export function getClaude(): Anthropic | null {
  if (!process.env.ANTHROPIC_API_KEY || !model()) return null;
  client ??= new Anthropic({ maxRetries: 2, timeout: 45_000 });
  return client;
}

const LANG_RULE: Record<Lang, string> = {
  en: 'They chose English. Reply in simple, warm Indian English.',
  hi: 'They chose Hindi. Reply in Hindi written in Devanagari, the everyday kind people speak in Bengaluru, keeping common English words (lunch, office, delivery app, canteen, PG) in English.',
  hinglish: 'They chose Hinglish. Reply in Hinglish written in Roman script, the way friends text in India.',
};

/** The interviewer's instructions. Kept stable per language so it is cached between turns. */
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

/** Turns the browser's transcript into API messages: the fixed openers live in the system prompt, so the list starts with the participant. */
export function toApiMessages(messages: ChatMessage[]): Anthropic.Beta.BetaMessageParam[] {
  const first = messages.findIndex((m) => m.role === 'user');
  const out: Anthropic.Beta.BetaMessageParam[] = messages.slice(first).map((m) => ({ role: m.role, content: m.content }));
  const turns = userTurns(messages);
  if (turns >= LIMITS.wrapUpAfter) {
    // Mid-conversation system note: keeps the cached prefix intact.
    out.push({ role: 'system', content: `Note: the participant has replied ${turns} times. Wrap up now: make this reply your warm closing message, ending with ${END_MARKER}.` });
  }
  return out;
}

const encoder = new TextEncoder();
const line = (e: ChatEvent) => encoder.encode(JSON.stringify(e) + '\n');

/** Streams Tara's next message as newline-delimited JSON: {"t": "..."} chunks, then {"done": true, "end": boolean}. */
export function streamReply(claude: Anthropic, lang: Lang, messages: ChatMessage[]): ReadableStream<Uint8Array> {
  return new ReadableStream({
    async start(controller) {
      const filter = new MarkerFilter();
      let sent = 0;
      try {
        const stream = claude.beta.messages.stream({
          model: model(),
          max_tokens: 4000,
          // A chat reply needs little deliberation; low effort keeps the wait short.
          output_config: { effort: 'low' },
          cache_control: { type: 'ephemeral' },
          system: systemPrompt(lang),
          messages: toApiMessages(messages),
          ...FALLBACK,
        });
        for await (const event of stream) {
          if (event.type === 'content_block_delta' && event.delta.type === 'text_delta') {
            const out = filter.push(event.delta.text);
            if (out) {
              sent += out.length;
              controller.enqueue(line({ t: out }));
            }
          }
        }
        const final = await stream.finalMessage();
        const rest = filter.flush();
        if (rest) controller.enqueue(line({ t: rest }));
        if (final.stop_reason === 'refusal' && sent === 0) controller.enqueue(line({ error: 'refused' }));
        else controller.enqueue(line({ done: true, end: filter.ended }));
      } catch (err) {
        if (err instanceof Anthropic.AuthenticationError) console.error('[chat] Anthropic API key rejected');
        else if (err instanceof Anthropic.RateLimitError) console.error('[chat] Anthropic rate limit');
        else if (err instanceof Anthropic.APIError) console.error('[chat] Anthropic API error', err.status);
        else console.error('[chat] stream failed', (err as Error)?.name);
        controller.enqueue(line({ error: 'unavailable' }));
      } finally {
        controller.close();
      }
    },
  });
}

/** Reads a finished chat and returns the structured summary, or null if the model couldn't produce one. */
export async function extractInsights(claude: Anthropic, messages: ChatMessage[]): Promise<Insights | null> {
  const transcript = messages.map((m) => `${m.role === 'user' ? 'Participant' : BOT_NAME}: ${m.content}`).join('\n');
  const res = await claude.beta.messages.parse({
    model: model(),
    max_tokens: 16000,
    output_config: { effort: 'medium', format: betaZodOutputFormat(insightsSchema) },
    system:
      'You analyse transcripts from a research chat about weekday lunch in Bengaluru. Fill in each field only from what the participant actually said; use "unknown", null or an empty list when they did not say it. Do not guess. Convert amounts to rupees as numbers. Paraphrases and the summary are in English; quotes stay word for word in the participant’s own language and must not contain names, numbers or other personal details.',
    messages: [{ role: 'user', content: `<transcript>\n${transcript}\n</transcript>` }],
    ...FALLBACK,
  });
  if (res.stop_reason === 'refusal') return null;
  const out = res.parsed_output;
  if (!out) return null;
  return { ...out, quotes: out.quotes.slice(0, 3) };
}
