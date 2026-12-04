import 'server-only';
import { claudeInterviewer } from './claude';
import type { Interviewer } from './interview';
import { openRouterInterviewer } from './openrouter';

let cached: Interviewer | null | undefined;

/**
 * Picks the AI that runs the chat from the environment:
 * OpenRouter when OPENROUTER_API_KEY and OPENROUTER_MODEL are set, otherwise Claude when ANTHROPIC_API_KEY and
 * CHAT_MODEL are set. Returns null (the chat shows "not switched on yet") when neither is configured.
 */
export function getInterviewer(): Interviewer | null {
  const { OPENROUTER_API_KEY: orKey, OPENROUTER_MODEL: orModel, ANTHROPIC_API_KEY: aKey, CHAT_MODEL: aModel } = process.env;
  if (cached === undefined) cached = orKey && orModel ? openRouterInterviewer(orKey, orModel) : aKey && aModel ? claudeInterviewer(aKey, aModel) : null;
  return cached;
}
