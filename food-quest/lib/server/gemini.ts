import 'server-only';
import { ApiError, FinishReason, GoogleGenAI, ThinkingLevel, type Content, type GenerateContentConfig, type ThinkingConfig } from '@google/genai';
import { z } from 'zod';
import type { ChatMessage, Lang } from '../chat';
import { insightsSchema } from '../insights';
import { SUMMARY_INSTRUCTIONS, fromFirstReply, systemPrompt, tidyInsights, transcriptText, wrapUpNote, type Interviewer } from './interview';

/** Gemini's message list: starts with the participant; Tara's messages use the "model" role. */
export function toGeminiContents(messages: ChatMessage[]): Content[] {
  return fromFirstReply(messages).map((m) => ({ role: m.role === 'user' ? 'user' : 'model', parts: [{ text: m.content }] }));
}

/** JSON Schema for the summary, built from the same Zod schema the server validates against. */
const SUMMARY_JSON_SCHEMA = (() => {
  const { $schema: _drop, ...schema } = z.toJSONSchema(insightsSchema) as Record<string, unknown>;
  return schema;
})();

const BLOCKED: ReadonlySet<string> = new Set([FinishReason.SAFETY, FinishReason.PROHIBITED_CONTENT, FinishReason.BLOCKLIST, FinishReason.SPII, FinishReason.RECITATION]);

/**
 * Older Gemini generations take a thinking budget instead of a thinking level, and some can't turn thinking
 * down, so for them the model's own default is used.
 */
function thinking(model: string, level: ThinkingLevel): ThinkingConfig | undefined {
  return /^gemini-[12]\./.test(model) ? undefined : { thinkingLevel: level };
}

/** Runs the interview on Gemini. Needs GEMINI_API_KEY and GEMINI_MODEL (a Gemini model ID). */
export function geminiInterviewer(apiKey: string, model: string): Interviewer {
  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: {
      timeout: 45_000,
      retryOptions: { attempts: 3 },
      // Test-only: points the SDK at a local stand-in. Never set in production.
      ...(process.env.GEMINI_BASE_URL ? { baseUrl: process.env.GEMINI_BASE_URL } : {}),
    },
  });

  const summaryConfig = (withSchema: boolean): GenerateContentConfig => ({
    systemInstruction: withSchema ? SUMMARY_INSTRUCTIONS : `${SUMMARY_INSTRUCTIONS}\nReply with one JSON object matching this JSON Schema, and nothing else:\n${JSON.stringify(SUMMARY_JSON_SCHEMA)}`,
    maxOutputTokens: 16_000,
    responseMimeType: 'application/json',
    ...(withSchema ? { responseJsonSchema: SUMMARY_JSON_SCHEMA } : {}),
    thinkingConfig: thinking(model, ThinkingLevel.MEDIUM),
  });

  return {
    provider: 'gemini',
    model,
    async reply(lang: Lang, messages, emit) {
      const note = wrapUpNote(messages);
      const stream = await ai.models.generateContentStream({
        model,
        contents: toGeminiContents(messages),
        config: {
          systemInstruction: note ? `${systemPrompt(lang)}\n\n# System note\n${note}` : systemPrompt(lang),
          maxOutputTokens: 4000,
          // A chat reply needs little deliberation; a low thinking level keeps the wait short.
          thinkingConfig: thinking(model, ThinkingLevel.LOW),
        },
      });
      let blocked = false;
      for await (const chunk of stream) {
        const text = chunk.text;
        if (text) emit(text);
        const reason = chunk.candidates?.[0]?.finishReason;
        if (chunk.promptFeedback?.blockReason || (reason && BLOCKED.has(reason))) blocked = true;
      }
      return blocked ? 'refused' : 'done';
    },
    async summarise(messages) {
      const contents = [{ role: 'user', parts: [{ text: transcriptText(messages) }] }];
      let res;
      try {
        res = await ai.models.generateContent({ model, contents, config: summaryConfig(true) });
      } catch (err) {
        // If this model rejects the schema itself, ask for the same JSON in the instructions instead.
        if (!(err instanceof ApiError) || err.status !== 400) throw err;
        res = await ai.models.generateContent({ model, contents, config: summaryConfig(false) });
      }
      const text = res.text?.trim();
      if (!text) return null;
      let raw: unknown;
      try {
        raw = JSON.parse(text.replace(/^```(?:json)?\s*|\s*```$/g, ''));
      } catch {
        return null;
      }
      // The server checks the result itself rather than trusting the schema was followed.
      const parsed = insightsSchema.safeParse(raw);
      return parsed.success ? tidyInsights(parsed.data) : null;
    },
    logError(err, where) {
      if (err instanceof ApiError) {
        const hint = err.status === 400 ? ' (check GEMINI_MODEL)' : err.status === 401 || err.status === 403 ? ' (key rejected)' : err.status === 429 ? ' (rate limit or quota)' : '';
        console.error(`[${where}] Gemini API error ${err.status}${hint}`);
      } else console.error(`[${where}] Gemini call failed`, (err as Error)?.name);
    },
  };
}
