// End-to-end check of the APIs against a real Supabase-compatible database.
//
//   BASE_URL=http://localhost:3000 SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... npm run test:integration
//
// It inserts clearly-marked test rows (source = 'integration-test', and one test WhatsApp number) and deletes them at the end.
// Run it locally or against a project before launch, not against production data you care about.
import { randomUUID } from 'node:crypto';
import { createClient } from '@supabase/supabase-js';

const BASE = process.env.BASE_URL ?? 'http://localhost:3000';
const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error('Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY to verify rows in the database.');
  process.exit(2);
}
const db = createClient(url, key, { auth: { persistSession: false } });
const TAG = 'integration-test';
const TEST_NUMBER = '+919999900001';

let failures = 0;
const check = (name: string, ok: boolean, detail = '') => {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? `  (${detail})` : ''}`);
  if (!ok) failures++;
};

const fullBody = (id: string) => ({
  id,
  role: 'office',
  age_group: '22_25',
  living: 'pg',
  area: 'hsr',
  area_other: null,
  diet: 'egg',
  week: ['app', 'home', 'canteen', 'app', 'skipped'],
  last_dish: 'Rajma chawal',
  last_price: '150_200',
  last_channel: 'app',
  decide_when: 'when_hungry',
  time_available: '20_40',
  felt: ['heavy', 'overpaid'],
  annoyance: 'Ordered at 1, came at 2:10, cold.',
  biggest_pain: 'slow',
  buy_triggers: [],
  priorities: ['taste', 'speed', 'price'],
  budget_max: 180,
  completion_seconds: 92,
  source: TAG,
  utm_medium: null,
  utm_campaign: null,
  device_type: 'mobile',
  website: '',
});

const shortBody = (id: string) => ({
  ...fullBody(id),
  role: 'wfh',
  living: 'family',
  week: ['home', 'home', 'skipped', 'home', 'home'],
  last_dish: null,
  last_price: null,
  last_channel: null,
  decide_when: null,
  time_available: null,
  felt: [],
  annoyance: null,
  biggest_pain: null,
  buy_triggers: ['busy', 'fast'],
  completion_seconds: 41,
});

let ipCounter = 0;
const post = (path: string, body: unknown, headers: Record<string, string> = {}) =>
  fetch(`${BASE}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: BASE, 'X-Forwarded-For': `10.0.${Math.floor(++ipCounter / 250)}.${ipCounter % 250}`, ...headers },
    body: JSON.stringify(body),
  });
const submit = (body: unknown, headers?: Record<string, string>) => post('/api/submit', body, headers);

const rowsFor = async (id: string) => {
  const { data, error } = await db.from('lunch_responses').select('*').eq('id', id);
  if (error) throw new Error(error.message);
  return data;
};

async function main() {
  // 1. A full-path submission is stored, with server-set fields.
  const id = randomUUID();
  const r1 = await submit(fullBody(id));
  const b1 = await r1.json();
  const row = (await rowsFor(id))[0] ?? {};
  check('full-path submission returns 200 ok', r1.status === 200 && b1.ok === true, `status ${r1.status}`);
  check('row is in the database', row.id === id);
  check('week stored as 5-item array', Array.isArray(row.week) && row.week.length === 5);
  check('server computed outside_lunches, short_path, role_group', row.outside_lunches === 3 && row.short_path === false && row.role_group === 'office');
  check('survey_version and flagged_fast set by server', typeof row.survey_version === 'string' && row.flagged_fast === false);
  check('honeypot field is not a column', !('website' in row));
  check('submit returns a stats object', !!b1.stats && typeof b1.stats.scope === 'string', JSON.stringify(b1.stats));

  // 2. Retrying the same response never duplicates it.
  const r2 = await submit(fullBody(id));
  check('retry with same id returns 200', r2.status === 200);
  check('retry did not create a duplicate', (await rowsFor(id)).length === 1);

  // 3. Short path.
  const sid = randomUUID();
  const rs = await submit(shortBody(sid));
  const srow = (await rowsFor(sid))[0] ?? {};
  check('short-path submission stored', rs.status === 200 && srow.short_path === true && srow.outside_lunches === 0 && srow.last_price === null && srow.buy_triggers?.length === 2);
  const forged = await submit({ ...shortBody(randomUUID()), week: ['app', 'home', 'home', 'home', 'home'] });
  check('short-path answers with an outside lunch rejected', forged.status === 422);
  const mixed = await submit({ ...shortBody(randomUUID()), biggest_pain: 'slow' });
  check('full-path answers on the short path rejected', mixed.status === 422);

  // 4. Validation.
  check('unknown option rejected', (await submit({ ...fullBody(randomUUID()), role: 'astronaut' })).status === 422);
  check('four priorities rejected', (await submit({ ...fullBody(randomUUID()), priorities: ['taste', 'speed', 'price', 'light'] })).status === 422);
  check('budget out of range rejected', (await submit({ ...fullBody(randomUUID()), budget_max: 5000 })).status === 422);
  const missing = await submit({ ...fullBody(randomUUID()), last_price: null });
  const mb = await missing.json();
  check('missing required answer rejected and named', missing.status === 422 && mb.fields?.includes('last_price'), JSON.stringify(mb.fields));
  const fastId = randomUUID();
  await submit({ ...fullBody(fastId), completion_seconds: 9 });
  check('very fast response stored but flagged', (await rowsFor(fastId))[0]?.flagged_fast === true);

  // 5. "You vs Bengaluru" comparison: appears once a group has 30+ answers.
  const seed = Array.from({ length: 31 }, (_, i) => ({
    ...fullBody(randomUUID()),
    website: undefined,
    survey_version: 'test',
    outside_lunches: 3,
    short_path: false,
    flagged_fast: false,
    last_price: i % 3 === 0 ? '100_150' : '200_250',
    felt: i % 2 === 0 ? ['heavy'] : ['satisfied'],
    biggest_pain: i % 4 === 0 ? 'slow' : 'too_expensive',
  }));
  for (const s of seed) delete (s as { website?: string }).website;
  const { error: seedErr } = await db.from('lunch_responses').insert(seed);
  check('seeded 31 comparison rows', !seedErr, seedErr?.message);
  const cmp = await submit(fullBody(randomUUID()));
  const cb = await cmp.json();
  check('comparison uses the same role + area once 30+ answers', cb.stats?.scope === 'area_role' && cb.stats.n >= 30, JSON.stringify(cb.stats));
  check('comparison has the expected aggregates', cb.stats?.top_price === '200_250' && cb.stats?.top_pain === 'too_expensive' && typeof cb.stats?.pct_heavy === 'number');
  const other = await submit({ ...fullBody(randomUUID()), area: 'whitefield' });
  const ob = await other.json();
  check('falls back to role group when the area is too small', ob.stats?.scope === 'role', JSON.stringify(ob.stats?.scope));

  // 6. Spam protection.
  const botId = randomUUID();
  const bot = await submit({ ...fullBody(botId), website: 'http://cheap-pills.example' });
  check('honeypot submission gets a quiet 200', bot.status === 200);
  check('honeypot submission is NOT stored', (await rowsFor(botId)).length === 0);
  check('cross-origin POST rejected', (await submit(fullBody(randomUUID()), { Origin: 'https://evil.example' })).status === 403);
  const notJson = await fetch(`${BASE}/api/submit`, { method: 'POST', headers: { 'Content-Type': 'text/plain', Origin: BASE }, body: 'hi' });
  check('non-JSON rejected', notJson.status === 415);
  check('oversized body rejected', (await submit({ ...fullBody(randomUUID()), annoyance: 'x'.repeat(20000) })).status === 413);
  const statuses: number[] = [];
  for (let i = 0; i < 10; i++) statuses.push((await submit({ ...fullBody(randomUUID()), role: 'nope' }, { 'X-Forwarded-For': '10.9.9.9' })).status);
  check('rate limit kicks in', statuses.includes(429), statuses.join(','));
  check('GET on the API is not allowed', (await fetch(`${BASE}/api/submit`)).status === 405);

  // 7. WhatsApp opt-in: separate table, normalised, no duplicates, not linked.
  await db.from('chat_optins').delete().eq('whatsapp', TEST_NUMBER);
  const o1 = await post('/api/optin', { whatsapp: '99999 00001' });
  const o2 = await post('/api/optin', { whatsapp: '+91-99999-00001' });
  const { data: optRows } = await db.from('chat_optins').select('*').eq('whatsapp', TEST_NUMBER);
  check('opt-in stored once, normalised to +91', o1.status === 200 && o2.status === 200 && optRows?.length === 1, `${o1.status}/${o2.status}/${optRows?.length}`);
  check('opt-in row has only id, date and number', !!optRows?.[0] && Object.keys(optRows[0]).sort().join(',') === 'created_on,id,whatsapp', Object.keys(optRows?.[0] ?? {}).join(','));
  check('invalid number rejected', (await post('/api/optin', { whatsapp: '12345' })).status === 422);
  check('opt-in honeypot not stored', (await post('/api/optin', { whatsapp: '9999900002', website: 'x' })).status === 200 && ((await db.from('chat_optins').select('id').eq('whatsapp', '+919999900002')).data?.length ?? 0) === 0);

  // Clean up test rows.
  const del1 = await db.from('lunch_responses').delete().eq('source', TAG);
  const del2 = await db.from('chat_optins').delete().eq('whatsapp', TEST_NUMBER);
  check('test rows cleaned up', !del1.error && !del2.error, del1.error?.message ?? del2.error?.message);

  console.log(failures ? `\n${failures} check(s) failed` : '\nAll checks passed');
  process.exit(failures ? 1 : 0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
