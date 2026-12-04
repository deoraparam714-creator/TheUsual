import 'server-only';

// Basic per-instance limiter. Keys live only in memory for the window and are never stored or logged.
// On serverless hosts each instance has its own memory, so this slows abuse rather than stopping it outright;
// duplicate submissions are prevented separately by the response id.
const WINDOW_MS = 10 * 60 * 1000;
const DEFAULT_MAX = 8;
const hits = new Map<string, number[]>();

export function rateLimited(key: string, max = DEFAULT_MAX, now = Date.now()): boolean {
  const recent = (hits.get(key) ?? []).filter((t) => now - t < WINDOW_MS);
  recent.push(now);
  hits.set(key, recent);
  if (hits.size > 5000) {
    for (const [k, v] of hits) if (v.every((t) => now - t >= WINDOW_MS)) hits.delete(k);
  }
  return recent.length > max;
}
