import 'server-only';
import Anthropic from '@anthropic-ai/sdk';
import { betaZodOutputFormat } from '@anthropic-ai/sdk/helpers/beta/zod';
import type { ChatMessage, Lang } from '../chat';
import { insightsSchema } from '../insights';
import { SUMMARY_INSTRUCTIONS, fromFirstReply, systemPrompt, tidyInsights, transcriptText, wrapUpNote, type Interviewer } from './interview';

// On a safety decline, the API retries the same request on a suitable fallback model inside the same call.
const FALLBACK: { betas: Anthropic.Beta.AnthropicBeta[]; fallbacks: 'default' } = { betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' };

/** Claude's message list: starts with the participant, and a mid-conversation system note asks for the wrap-up. */
export function toApiMessages(messages: ChatMessage[]): Anthropic.Beta.BetaMessageParam[] {
  const out: Anthropic.Beta.BetaMessageParam[] = fromFirstReply(messages).map((m) => ({ role: m.role, content: m.content }));
  const note = wrapUpNote(messages);
  // Appending the note (instead of changing the system prompt) keeps the cached prefix intact.
  if (note) out.push({ role: 'system', content: note });
  return out;
}

/** Runs the interview on Claude. Needs ANTHROPIC_API_KEY and CHAT_MODEL (a Claude model ID). */
export function claudeInterviewer(apiKey: string, model: string): Interviewer {
  const client = new Anthropic({ apiKey, maxRetries: 2, timeout: 45_000 });
  return {
    provider: 'claude',
    model,
    async reply(lang: Lang, messages, emit) {
      const stream = client.beta.messages.stream({
        model,
        max_tokens: 4000,
        // A chat reply needs little deliberation; low effort keeps the wait short.
        output_config: { effort: 'low' },
        cache_control: { type: 'ephemeral' },
        system: systemPrompt(lang),
        messages: toApiMessages(messages),
        ...FALLBACK,
      });
      for await (const event of stream) {
        if (event.type === 'content_block_delta' && event.delta.type === 'text_delta') emit(event.delta.text);
      }
      const final = await stream.finalMessage();
      return final.stop_reason === 'refusal' ? 'refused' : 'done';
    },
    async summarise(messages) {
      const res = await client.beta.messages.parse({
        model,
        max_tokens: 16000,
        output_config: { effort: 'medium', format: betaZodOutputFormat(insightsSchema) },
        system: SUMMARY_INSTRUCTIONS,
        messages: [{ role: 'user', content: transcriptText(messages) }],
        ...FALLBACK,
      });
      if (res.stop_reason === 'refusal' || !res.parsed_output) return null;
      return tidyInsights(res.parsed_output);
    },
    logError(err, where) {
      if (err instanceof Anthropic.AuthenticationError) console.error(`[${where}] Claude API key rejected`);
      else if (err instanceof Anthropic.RateLimitError) console.error(`[${where}] Claude rate limit`);
      else if (err instanceof Anthropic.APIError) console.error(`[${where}] Claude API error`, err.status);
      else console.error(`[${where}] Claude call failed`, (err as Error)?.name);
    },
  };
}
