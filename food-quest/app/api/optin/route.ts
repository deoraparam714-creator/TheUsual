import type { NextRequest } from 'next/server';
import { optinSchema } from '@/lib/schema';
import { json, readGuardedJson } from '@/lib/server/guard';
import { getSupabase } from '@/lib/server/supabase';

/** Optional interview opt-in. Stored in its own table with no link to anyone's answers. */
export async function POST(req: NextRequest) {
  const read = await readGuardedJson(req, 'optin');
  if ('response' in read) return read.response;

  const parsed = optinSchema.safeParse(read.body);
  if (!parsed.success) return json(422, { ok: false, error: 'invalid_number' });
  if (parsed.data.website) return json(200, { ok: true });

  const supabase = getSupabase();
  if (!supabase) {
    console.error('[optin] SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY is not set');
    return json(503, { ok: false, error: 'not_configured' });
  }

  // Same number twice is fine: the second is ignored.
  const { error } = await supabase.from('chat_optins').upsert({ whatsapp: parsed.data.whatsapp }, { onConflict: 'whatsapp', ignoreDuplicates: true });
  if (error) {
    console.error('[optin] insert failed:', error.code);
    return json(502, { ok: false, error: 'save_failed' });
  }
  return json(200, { ok: true });
}
