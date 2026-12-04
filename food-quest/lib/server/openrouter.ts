import 'server-only';
import { z } from 'zod';
import type { ChatMessage, Lang } from '../chat';
import { insightsSchema } from '../insights';
import { SUMMARY_INSTRUCTIONS, fromFirstReply, systemPrompt, tidyInsights, transcriptText, wrapUpNote, type Interviewer } from './interview';

/**
 * OpenRouter: one key for models from many companies (Google, Anthropic, OpenAI and others), through an
 * OpenAI-style chat completions API. Called with plain fetch, so there is no extra dependency.
 */
const BASE = (process.env.OPENROUTER_BASE_URL || 'https://openrouter.ai/api/v1').replace(/\/$/, ''); // override is test-only
const TIMEOUT_MS = 45_000;

/** Only route to providers that don't store or train on these messages. */
const PRIVACY = { provider: { data_collection: 'deny' } } as const;

type OrMessage = { role: 'system' | 'user' | 'assistant'; content: string };

export class OpenRouterError extends Error {
  constructor(
    readonly status: number,
    readonly detail: string,
  ) {
    super(`OpenRouter ${status}`);
  }
}

/** System prompt first, then the conversation from the participant's first reply. */
export function toOpenRouterMessages(lang: Lang, messages: ChatMessage[]): OrMessage[] {
  const note = wrapUpNote(messages);
  const system = note ? `${systemPrompt(lang)}\n\n# System note\n${note}` : systemPrompt(lang);
  return [{ role: 'system', content: system }, ...fromFirstReply(messages).map((m) => ({ role: m.role, content: m.content }))];
}

const SUMMARY_JSON_SCHEMA = (() => {
  const { $schema: _drop, ...schema } = z.toJSONSchema(insightsSchema) as Record<string, unknown>;
  return schema;
})();

/** Errors come back as {"error": {"code", "message"}}; only the code and a short message are kept for the logs. */
async function failure(res: Response): Promise<OpenRouterError> {
  let detail = '';
  try {
    const j = (await res.json()) as { error?: { message?: unknown } };
    detail = String(j?.error?.message ?? '').slice(0, 160);
  } catch {
    /* not JSON */
  }
  return new OpenRouterError(res.status, detail);
}

/** Retries once on errors that are usually temporary. */
async function post(apiKey: string, body: Record<string, unknown>): Promise<Response> {
  for (let attempt = 0; ; attempt++) {
    const res = await fetch(`${BASE}/chat/completions`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (res.ok) return res;
    if (attempt === 0 && [408, 429, 500, 502, 503].includes(res.status)) {
      await res.body?.cancel();
      await new Promise((r) => setTimeout(r, 800));
      continue;
    }
    throw await failure(res);
  }
}

type StreamEvent = {
  error?: { code?: unknown; message?: unknown };
  choices?: { delta?: { content?: unknown }; finish_reason?: unknown }[];
};

/** Reads an SSE stream of chat completion chunks. Comment lines (": ...") are keep-alives and are skipped. */
async function* events(res: Response): AsyncGenerator<StreamEvent> {
  if (!res.body) return;
  const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
  let buf = '';
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buf += value;
    let nl: number;
    while ((nl = buf.indexOf('\n')) >= 0) {
      const raw = buf.slice(0, nl).replace(/\r$/, '');
      buf = buf.slice(nl + 1);
      if (!raw.startsWith('data:')) continue;
      const data = raw.slice(5).trim();
      if (data === '[DONE]') return;
      try {
        yield JSON.parse(data) as StreamEvent;
      } catch {
        /* ignore a malformed line */
      }
    }
  }
}

/** Runs the interview through OpenRouter. Needs OPENROUTER_API_KEY and OPENROUTER_MODEL (e.g. "google/<model>"). */
export function openRouterInterviewer(apiKey: string, model: string): Interviewer {
  const summarise = async (messages: ChatMessage[], withSchema: boolean) => {
    const res = await post(apiKey, {
      model,
      max_tokens: 16_000,
      reasoning: { effort: 'medium', exclude: true },
      messages: [
        {
          role: 'system',
          content: withSchema ? SUMMARY_INSTRUCTIONS : `${SUMMARY_INSTRUCTIONS}\nReply with one JSON object matching this JSON Schema, and nothing else:\n${JSON.stringify(SUMMARY_JSON_SCHEMA)}`,
        },
        { role: 'user', content: transcriptText(messages) },
      ],
      ...(withSchema ? { response_format: { type: 'json_schema', json_schema: { name: 'lunch_chat_summary', strict: true, schema: SUMMARY_JSON_SCHEMA } } } : {}),
      ...PRIVACY,
    });
    const j = (await res.json()) as { choices?: { message?: { content?: unknown } }[] };
    return typeof j.choices?.[0]?.message?.content === 'string' ? j.choices[0].message.content : '';
  };

  return {
    provider: 'openrouter',
    model,
    async reply(lang: Lang, messages, emit) {
      const res = await post(apiKey, {
        model,
        stream: true,
        max_tokens: 4000,
        // A chat reply needs little deliberation; keep any thinking short and out of the reply.
        reasoning: { effort: 'low', exclude: true },
        messages: toOpenRouterMessages(lang, messages),
        ...PRIVACY,
      });
      let refused = false;
      for await (const ev of events(res)) {
        // An error after the stream has started arrives as an event, not an HTTP status.
        if (ev.error) throw new OpenRouterError(Number(ev.error.code) || 502, String(ev.error.message ?? '').slice(0, 160));
        const choice = ev.choices?.[0];
        if (typeof choice?.delta?.content === 'string' && choice.delta.content) emit(choice.delta.content);
        if (choice?.finish_reason === 'content_filter') refused = true;
      }
      return refused ? 'refused' : 'done';
    },
    async summarise(messages) {
      let text: string;
      try {
        text = await summarise(messages, true);
      } catch (err) {
        // Some models can't follow a JSON schema; ask for the same JSON in the instructions instead.
        if (!(err instanceof OpenRouterError) || ![400, 404, 422].includes(err.status)) throw err;
        text = await summarise(messages, false);
      }
      let raw: unknown;
      try {
        raw = JSON.parse(text.trim().replace(/^```(?:json)?\s*|\s*```$/g, ''));
      } catch {
        return null;
      }
      // Checked here rather than trusting that the schema was followed.
      const parsed = insightsSchema.safeParse(raw);
      return parsed.success ? tidyInsights(parsed.data) : null;
    },
    logError(err, where) {
      if (err instanceof OpenRouterError) {
        const hint: Record<number, string> = {
          400: 'check OPENROUTER_MODEL',
          401: 'key rejected',
          402: 'out of credits',
          403: 'blocked by moderation',
          404: 'model not found, or no provider meets the privacy setting',
          429: 'rate limit',
        };
        console.error(`[${where}] OpenRouter error ${err.status}${hint[err.status] ? ` (${hint[err.status]})` : ''}${err.detail ? `: ${err.detail}` : ''}`);
      } else console.error(`[${where}] OpenRouter call failed`, (err as Error)?.name);
    },
  };
}
