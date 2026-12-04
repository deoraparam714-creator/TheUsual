import 'server-only';
import { claudeInterviewer } from './claude';
import { geminiInterviewer } from './gemini';
import type { Interviewer } from './interview';

let cached: Interviewer | null | undefined;

/**
 * Picks the AI that runs the chat from the environment:
 * Gemini when GEMINI_API_KEY and GEMINI_MODEL are set, otherwise Claude when ANTHROPIC_API_KEY and CHAT_MODEL are set.
 * Returns null (the chat shows "not switched on yet") when neither is configured.
 */
export function getInterviewer(): Interviewer | null {
  const { GEMINI_API_KEY: gKey, GEMINI_MODEL: gModel, ANTHROPIC_API_KEY: aKey, CHAT_MODEL: aModel } = process.env;
  if (cached === undefined) cached = gKey && gModel ? geminiInterviewer(gKey, gModel) : aKey && aModel ? claudeInterviewer(aKey, aModel) : null;
  return cached;
}
