import type { NextRequest } from 'next/server';
import { rateLimited } from '@/lib/server/rate-limit';
import { getSupabase } from '@/lib/server/supabase';
import { submissionSchema, toRow } from '@/lib/schema';

const MAX_BODY_BYTES = 16 * 1024;

const json = (status: number, body: Record<string, unknown>) =>
  Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });

export async function POST(req: NextRequest) {
  // Same-origin only: browsers always send Origin on POST.
  const origin = req.headers.get('origin');
  if (origin && origin !== req.nextUrl.origin) {
    const host = req.headers.get('x-forwarded-host') ?? req.headers.get('host');
    if (!host || new URL(origin).host !== host) return json(403, { ok: false, error: 'forbidden' });
  }
  if (!req.headers.get('content-type')?.includes('application/json')) return json(415, { ok: false, error: 'unsupported' });

  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || req.headers.get('x-real-ip') || 'unknown';
  if (rateLimited(ip)) return json(429, { ok: false, error: 'rate_limited' });

  const raw = await req.text();
  if (raw.length > MAX_BODY_BYTES) return json(413, { ok: false, error: 'too_large' });

  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return json(400, { ok: false, error: 'invalid_json' });
  }

  const parsed = submissionSchema.safeParse(body);
  if (!parsed.success) {
    return json(422, {
      ok: false,
      error: 'invalid',
      fields: parsed.error.issues.map((i) => i.path.join('.')).filter(Boolean),
    });
  }

  // Honeypot filled: almost certainly a bot. Answer like a success so it moves on, but store nothing.
  if (parsed.data.website) return json(200, { ok: true, id: parsed.data.id });

  const supabase = getSupabase();
  if (!supabase) {
    console.error('[submit] SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY is not set');
    return json(503, { ok: false, error: 'not_configured' });
  }

  // Idempotent: a retry with the same id is ignored by the database, never duplicated.
  const { error } = await supabase.from('survey_responses').upsert(toRow(parsed.data), { onConflict: 'id', ignoreDuplicates: true });
  if (error) {
    console.error('[submit] insert failed:', error.code, error.message);
    return json(502, { ok: false, error: 'save_failed' });
  }

  return json(200, { ok: true, id: parsed.data.id });
}
