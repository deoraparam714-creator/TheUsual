// End-to-end check of the APIs against a real Supabase-compatible database.
//
//   BASE_URL=http://localhost:3000 SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... npm run test:integration
//
// The app server at BASE_URL needs an AI configured (OPENROUTER_API_KEY + OPENROUTER_MODEL, or ANTHROPIC_API_KEY +
// CHAT_MODEL) for the chat and summary checks; each run makes two or three small AI calls. It inserts clearly-marked test rows (utm_source = 'integration-test',
// and one test WhatsApp number) and deletes them at the end. Don't point it at production data you care about.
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
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

const post = (path: string, body: unknown, headers: Record<string, string> = {}) =>
  fetch(`${BASE}${path}`, { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: BASE, ...headers }, body: JSON.stringify(body) });

const OPENERS = ['Hi! I’m Tara 👋', 'There are no right or wrong answers.', 'So, to start: what does a normal weekday look like for you?'].map((content) => ({ role: 'assistant', content }));
const transcript = [
  ...OPENERS,
  { role: 'user', content: 'Office job in Koramangala, I stay in a PG' },
  { role: 'assistant', content: 'Got it. What did you have for lunch yesterday?' },
  { role: 'user', content: 'Ordered a paneer rice bowl on Swiggy for 240, felt super heavy after. Mail me at test.user@example.com or 98450 12345' },
  { role: 'assistant', content: 'That sounds heavy. What bothers you most?' },
  { role: 'user', content: 'Sab kuch oily hai aur mehenga. Ghar ka khana miss karta hoon.' },
];
const finishBody = (id: string, extra: Record<string, unknown> = {}) => ({
  id,
  lang: 'hinglish',
  messages: transcript,
  completed: true,
  durationSeconds: 184,
  utm: { source: TAG, campaign: 'ci' },
  deviceType: 'mobile',
  ...extra,
});
const rowsFor = async (id: string) => (await db.from('lunch_chats').select('*').eq('id', id)).data ?? [];

async function readChat(res: Response) {
  const text = await res.text();
  const events = text.split('\n').filter(Boolean).map((l) => JSON.parse(l));
  return { reply: events.filter((e) => 't' in e).map((e) => e.t).join(''), done: events.find((e) => 'done' in e), error: events.find((e) => 'error' in e) };
}

async function main() {
  // ── Chat: streaming reply
  const chat = await post('/api/chat', { id: randomUUID(), lang: 'en', messages: [...OPENERS, { role: 'user', content: 'I’m a college student near Jayanagar.' }] });
  check('chat responds with a stream', chat.status === 200 && (chat.headers.get('content-type') ?? '').includes('ndjson'), `${chat.status}`);
  if (chat.status === 200) {
    const { reply, done, error } = await readChat(chat);
    check('chat reply has text and a done event', reply.trim().length > 0 && !!done && !error, reply.slice(0, 80));
    check('chat reply never shows the end marker', !reply.includes('[['));
  }
  const hi = await post('/api/chat', { id: randomUUID(), lang: 'hi', messages: [...OPENERS, { role: 'user', content: 'मैं office जाता हूँ, Whitefield में।' }] });
  if (hi.status === 200) {
    const { reply } = await readChat(hi);
    check('Hindi chat replies in Devanagari', /[ऀ-ॿ]/.test(reply), reply.slice(0, 60));
  } else check('Hindi chat responds', false, `${hi.status}`);
  check('chat rejects a turn that does not end with the participant', (await post('/api/chat', { id: randomUUID(), lang: 'en', messages: OPENERS })).status === 422);
  check('chat rejects over-long messages', (await post('/api/chat', { id: randomUUID(), lang: 'en', messages: [{ role: 'user', content: 'x'.repeat(700) }] })).status === 422);

  // ── Finish: stored once, scrubbed
  const id = randomUUID();
  const r1 = await post('/api/finish', finishBody(id));
  check('finish returns 200', r1.status === 200, `${r1.status}`);
  const r2 = await post('/api/finish', finishBody(id));
  check('retry with the same id returns 200', r2.status === 200);
  const rows = await rowsFor(id);
  check('exactly one row stored', rows.length === 1, `${rows.length}`);
  const row = rows[0] ?? {};
  check('row fields stored', row.lang === 'hinglish' && row.completed === true && row.user_turns === 3 && row.duration_seconds === 184 && row.utm_source === TAG && row.utm_campaign === 'ci' && row.device_type === 'mobile', JSON.stringify({ lang: row.lang, turns: row.user_turns }));
  const stored = JSON.stringify(row.transcript ?? []);
  check('email removed before storing', !stored.includes('example.com') && stored.includes('[email removed]'));
  check('phone number removed before storing', !stored.includes('98450') && stored.includes('[number removed]'));
  check('Hinglish text kept as written', stored.includes('Ghar ka khana miss karta hoon'));
  check('only the date is stored, no time', typeof row.created_on === 'string' && row.created_on.length === 10 && !('created_at' in row));
  check('honeypot field is not a column', !('website' in row));

  // ── AI summary arrives shortly after
  let summarised: Record<string, unknown> | undefined;
  for (let i = 0; i < 30 && !summarised; i++) {
    await sleep(1000);
    const [r] = await rowsFor(id);
    if (r?.insights) summarised = r;
  }
  check('AI summary added to the row', !!summarised);
  if (summarised) {
    const ins = summarised.insights as { quotes?: unknown[] };
    check('summary columns filled', typeof summarised.summary === 'string' && Array.isArray(summarised.pains) && typeof summarised.role === 'string', `${summarised.role}`);
    check('budget stored as whole rupees', summarised.budget_max_inr === null || Number.isInteger(summarised.budget_max_inr));
    check('at most 3 quotes', Array.isArray(ins.quotes) && ins.quotes.length <= 3);
  }

  // ── Abuse and validation
  const botId = randomUUID();
  const bot = await post('/api/finish', finishBody(botId, { website: 'http://spam.example' }));
  check('honeypot submission gets a quiet 200', bot.status === 200);
  check('honeypot submission is NOT stored', (await rowsFor(botId)).length === 0);
  check('finish with no participant message rejected', (await post('/api/finish', finishBody(randomUUID(), { messages: OPENERS }))).status === 422);
  check('cross-origin POST rejected', (await post('/api/finish', finishBody(randomUUID()), { Origin: 'https://evil.example' })).status === 403);
  const notJson = await fetch(`${BASE}/api/finish`, { method: 'POST', headers: { 'Content-Type': 'text/plain', Origin: BASE }, body: 'hello' });
  check('non-JSON rejected', notJson.status === 415);

  // ── Opt-in: separate table, normalised, duplicates ignored
  await db.from('chat_optins').delete().eq('whatsapp', TEST_NUMBER);
  const o1 = await post('/api/optin', { whatsapp: '99999 00001' });
  const o2 = await post('/api/optin', { whatsapp: '+91-99999-00001' });
  const { data: optRows } = await db.from('chat_optins').select('*').eq('whatsapp', TEST_NUMBER);
  check('opt-in stored once, normalised', o1.status === 200 && o2.status === 200 && optRows?.length === 1);
  check('opt-in row has no link to chats', optRows?.[0] && Object.keys(optRows[0]).sort().join(',') === 'created_on,id,whatsapp');
  check('invalid number rejected', (await post('/api/optin', { whatsapp: '12345' })).status === 422);

  // ── Rate limit on finish (8 per 10 minutes per IP, this run already used several)
  const statuses: number[] = [];
  for (let i = 0; i < 9; i++) statuses.push((await post('/api/finish', finishBody(randomUUID(), { website: 'x' }))).status);
  check('rate limit kicks in', statuses.includes(429), statuses.join(','));

  // ── Clean up
  const del = await db.from('lunch_chats').delete().eq('utm_source', TAG);
  const del2 = await db.from('chat_optins').delete().eq('whatsapp', TEST_NUMBER);
  check('test rows cleaned up', !del.error && !del2.error);

  console.log(failures ? `\n${failures} check(s) failed` : '\nAll checks passed');
  process.exit(failures ? 1 : 0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
