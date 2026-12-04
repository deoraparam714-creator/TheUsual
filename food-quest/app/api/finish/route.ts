import { after, type NextRequest } from 'next/server';
import { CHAT_VERSION, finishSchema, redact, userTurns } from '@/lib/chat';
import { extractInsights, model, getClaude } from '@/lib/server/claude';
import { json, readGuardedJson } from '@/lib/server/guard';
import { getSupabase } from '@/lib/server/supabase';

export const maxDuration = 60;

const int = (n: number | null) => (n == null || !Number.isFinite(n) ? null : Math.round(n));

/**
 * Saves a finished chat. The transcript is scrubbed of contact details and stored first, so success
 * never depends on the AI. The structured summary is added afterwards, once the reply has been sent.
 */
export async function POST(req: NextRequest) {
  const read = await readGuardedJson(req, 'finish');
  if ('response' in read) return read.response;

  const parsed = finishSchema.safeParse(read.body);
  if (!parsed.success) return json(422, { ok: false, error: 'invalid' });
  const d = parsed.data;
  // Honeypot: pretend it worked, store nothing.
  if (d.website) return json(200, { ok: true });
  const turns = userTurns(d.messages);
  if (turns < 1) return json(422, { ok: false, error: 'empty' });

  const supabase = getSupabase();
  if (!supabase) {
    console.error('[finish] SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY is not set');
    return json(503, { ok: false, error: 'not_configured' });
  }

  const transcript = d.messages.map((m) => ({ role: m.role, content: redact(m.content) }));
  const row = {
    id: d.id,
    version: CHAT_VERSION,
    lang: d.lang,
    completed: d.completed,
    user_turns: turns,
    duration_seconds: Math.round(d.durationSeconds),
    transcript,
    utm_source: d.utm.source,
    utm_medium: d.utm.medium,
    utm_campaign: d.utm.campaign,
    device_type: d.deviceType ?? null,
  };

  // Same id twice (a retry after a lost reply) is ignored, so a chat is never stored twice.
  const { error } = await supabase.from('lunch_chats').upsert(row, { onConflict: 'id', ignoreDuplicates: true });
  if (error) {
    console.error('[finish] insert failed:', error.code);
    return json(502, { ok: false, error: 'save_failed' });
  }

  const claude = getClaude();
  if (claude) {
    after(async () => {
      try {
        const insights = await extractInsights(claude, transcript);
        if (!insights) return;
        const { error: upErr } = await supabase
          .from('lunch_chats')
          .update({
            insights,
            insights_model: model(),
            role: insights.role,
            age_group: insights.age_group,
            area: insights.area?.slice(0, 60) ?? null,
            diet: insights.diet,
            typical_spend_inr: int(insights.typical_spend_inr),
            budget_max_inr: int(insights.budget_max_inr),
            biggest_pain: insights.biggest_pain,
            pains: insights.pains.map((p) => p.theme),
            wants: insights.wants,
            homely_gap: insights.homely_gap,
            summary: insights.summary,
          })
          .eq('id', d.id)
          .is('insights', null);
        if (upErr) console.error('[finish] insights update failed:', upErr.code);
      } catch (err) {
        console.error('[finish] insights failed:', (err as Error)?.name);
      }
    });
  }

  return json(200, { ok: true, id: d.id });
}
