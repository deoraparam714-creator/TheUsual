import type { NextRequest } from 'next/server';
import { LIMITS, chatRequestSchema, userTurns } from '@/lib/chat';
import { getClaude, streamReply } from '@/lib/server/claude';
import { json, readGuardedJson } from '@/lib/server/guard';

export const maxDuration = 60;

/** Sends the conversation so far to Tara and streams her next message back. Nothing is stored here. */
export async function POST(req: NextRequest) {
  // A full chat is about 10-15 requests, so this allows a few chats per person per 10 minutes.
  const read = await readGuardedJson(req, 'chat', 60);
  if ('response' in read) return read.response;

  const parsed = chatRequestSchema.safeParse(read.body);
  if (!parsed.success) return json(422, { ok: false, error: 'invalid' });
  const { lang, messages } = parsed.data;
  if (userTurns(messages) > LIMITS.maxUserTurns) return json(422, { ok: false, error: 'too_long' });

  const claude = getClaude();
  if (!claude) {
    console.error('[chat] ANTHROPIC_API_KEY or CHAT_MODEL is not set');
    return json(503, { ok: false, error: 'not_configured' });
  }

  return new Response(streamReply(claude, lang, messages), {
    headers: { 'Content-Type': 'application/x-ndjson; charset=utf-8', 'Cache-Control': 'no-store', 'X-Accel-Buffering': 'no' },
  });
}
