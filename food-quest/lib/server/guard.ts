import 'server-only';
import type { NextRequest } from 'next/server';
import { rateLimited } from './rate-limit';

const MAX_BODY_BYTES = 96 * 1024;

export const json = (status: number, body: Record<string, unknown>) =>
  Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });

/**
 * Shared checks for public POST endpoints: same-origin, JSON only, rate limit, size limit, parse.
 * Returns the parsed body, or a Response to send back as-is.
 */
export async function readGuardedJson(req: NextRequest, bucket: string, maxPerWindow?: number): Promise<{ body: unknown } | { response: Response }> {
  // Same-origin only: browsers always send Origin on POST.
  const origin = req.headers.get('origin');
  if (origin && origin !== req.nextUrl.origin) {
    const host = req.headers.get('x-forwarded-host') ?? req.headers.get('host');
    let originHost = '';
    try {
      originHost = new URL(origin).host;
    } catch {
      /* malformed Origin */
    }
    if (!host || originHost !== host) return { response: json(403, { ok: false, error: 'forbidden' }) };
  }
  if (!req.headers.get('content-type')?.includes('application/json')) return { response: json(415, { ok: false, error: 'unsupported' }) };

  // The IP is used only as an in-memory rate-limit key for a few minutes. It is never stored or logged.
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || req.headers.get('x-real-ip') || 'unknown';
  if (rateLimited(`${bucket}:${ip}`, maxPerWindow)) return { response: json(429, { ok: false, error: 'rate_limited' }) };

  const raw = await req.text();
  if (raw.length > MAX_BODY_BYTES) return { response: json(413, { ok: false, error: 'too_large' }) };
  try {
    return { body: JSON.parse(raw) };
  } catch {
    return { response: json(400, { ok: false, error: 'invalid_json' }) };
  }
}
