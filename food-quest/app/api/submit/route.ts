import type { NextRequest } from 'next/server';
import { json, readGuardedJson } from '@/lib/server/guard';
import { getSupabase } from '@/lib/server/supabase';
import { submissionSchema, toRow, type Stats } from '@/lib/schema';

export async function POST(req: NextRequest) {
  const read = await readGuardedJson(req, 'submit');
  if ('response' in read) return read.response;

  const parsed = submissionSchema.safeParse(read.body);
  if (!parsed.success) {
    return json(422, { ok: false, error: 'invalid', fields: parsed.error.issues.map((i) => i.path.join('.')).filter(Boolean) });
  }

  // Honeypot filled: almost certainly a bot. Answer like a success so it moves on, but store nothing.
  if (parsed.data.website) return json(200, { ok: true, id: parsed.data.id, stats: null });

  const supabase = getSupabase();
  if (!supabase) {
    console.error('[submit] SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY is not set');
    return json(503, { ok: false, error: 'not_configured' });
  }

  // Idempotent: a retry with the same id is ignored by the database, never duplicated.
  const { error } = await supabase.from('lunch_responses').upsert(toRow(parsed.data), { onConflict: 'id', ignoreDuplicates: true });
  if (error) {
    console.error('[submit] insert failed:', error.code, error.message);
    return json(502, { ok: false, error: 'save_failed' });
  }

  // The comparison is a bonus: if it fails, the answers are still saved and the person still sees success.
  let stats: Stats | null = null;
  const res = await supabase.rpc('lunch_stats', { p_role: parsed.data.role, p_area: parsed.data.area });
  if (res.error) console.error('[submit] stats failed:', res.error.code, res.error.message);
  else stats = res.data as Stats;

  return json(200, { ok: true, id: parsed.data.id, stats });
}
