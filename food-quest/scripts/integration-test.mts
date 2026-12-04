// End-to-end check of the submit API against a real Supabase-compatible database.
//
//   BASE_URL=http://localhost:3000 SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... npm run test:integration
//
// It inserts clearly-marked test rows (source = 'integration-test') and deletes them at the end.
// Run it against a staging project or locally, not against production data you care about.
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

let failures = 0;
const check = (name: string, ok: boolean, detail = '') => {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? `  (${detail})` : ''}`);
  if (!ok) failures++;
};

const valid = (id: string) => ({
  id,
  age_group: '22_25',
  occupation: 'working_professional',
  occupation_other: null,
  neighbourhood: 'Koramangala',
  living_situation: 'pg_hostel',
  living_situation_other: null,
  dietary_preference: 'veg_eggs',
  dietary_preference_other: null,
  meal_sources: ['pg_mess', 'delivery_apps'],
  purchase_frequency: '3_4',
  recall_skipped: false,
  latest_meal_description: 'Rajma chawal',
  latest_meal_source: 'delivery_apps',
  latest_meal_source_other: null,
  latest_meal_price: '150_199',
  meal_priorities: ['taste', 'portion', 'affordable'],
  biggest_frustration: 'inconsistent',
  frustration_other_text: null,
  recent_experience: 'Ordered at 1 pm, it came at 2:10 and was cold.',
  completion_duration_seconds: 184,
  source: 'integration-test',
  utm_medium: null,
  utm_campaign: null,
  device_type: 'mobile',
  website: '',
});

let ipCounter = 0;
const post = (body: unknown, headers: Record<string, string> = {}) =>
  fetch(`${BASE}/api/submit`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: BASE, 'X-Forwarded-For': `10.0.0.${++ipCounter}`, ...headers },
    body: JSON.stringify(body),
  });

const rowsFor = async (id: string) => {
  const { data, error } = await db.from('survey_responses').select('*').eq('id', id);
  if (error) throw new Error(error.message);
  return data;
};

async function main() {
  // 1. A valid submission is stored, with server-set fields.
  const id = randomUUID();
  const r1 = await post(valid(id));
  const b1 = await r1.json();
  const rows1 = await rowsFor(id);
  check('valid submission returns 200 ok', r1.status === 200 && b1.ok === true, `status ${r1.status}`);
  check('row is in the database', rows1.length === 1);
  const row = rows1[0] ?? {};
  check('arrays stored as arrays', Array.isArray(row.meal_sources) && row.meal_priorities?.length === 3);
  check('survey_version and flagged_fast set by server', typeof row.survey_version === 'string' && row.flagged_fast === false);
  check('honeypot field is not a column', !('website' in row));

  // 2. Retrying the same response never duplicates it.
  const r2 = await post(valid(id));
  check('retry with same id returns 200', r2.status === 200);
  check('retry did not create a duplicate', (await rowsFor(id)).length === 1);

  // 3. Validation.
  const bad = await post({ ...valid(randomUUID()), age_group: 'ancient' });
  check('unknown option rejected with 422', bad.status === 422);
  const four = await post({ ...valid(randomUUID()), meal_priorities: ['taste', 'portion', 'affordable', 'variety'] });
  check('four priorities rejected', four.status === 422);
  const forged = await post({ ...valid(randomUUID()), recall_skipped: true, latest_meal_description: null, latest_meal_source: null, latest_meal_price: null });
  check('recall skip with purchases rejected', forged.status === 422);
  const zeroId = randomUUID();
  const zero = await post({ ...valid(zeroId), purchase_frequency: '0', recall_skipped: true, latest_meal_description: null, latest_meal_source: null, latest_meal_price: null });
  const zeroRow = (await rowsFor(zeroId))[0];
  check('zero-purchase respondent can skip recall', zero.status === 200 && zeroRow?.recall_skipped === true && zeroRow?.latest_meal_price === null);
  const elseNoText = await post({ ...valid(randomUUID()), biggest_frustration: 'something_else' });
  check('"Something else" without text rejected', elseNoText.status === 422);
  const fastId = randomUUID();
  await post({ ...valid(fastId), completion_duration_seconds: 12 });
  check('very fast response stored but flagged', (await rowsFor(fastId))[0]?.flagged_fast === true);

  // 4. Spam protection.
  const botId = randomUUID();
  const bot = await post({ ...valid(botId), website: 'http://cheap-pills.example' });
  check('honeypot submission gets a quiet 200', bot.status === 200);
  check('honeypot submission is NOT stored', (await rowsFor(botId)).length === 0);
  const cross = await post(valid(randomUUID()), { Origin: 'https://evil.example' });
  check('cross-origin POST rejected', cross.status === 403);
  const notJson = await fetch(`${BASE}/api/submit`, { method: 'POST', headers: { 'Content-Type': 'text/plain', Origin: BASE }, body: 'hi' });
  check('non-JSON rejected', notJson.status === 415);
  const huge = await post({ ...valid(randomUUID()), recent_experience: 'x'.repeat(20000) });
  check('oversized body rejected', huge.status === 413);

  // 5. Rate limiting (same client, many attempts).
  const statuses: number[] = [];
  for (let i = 0; i < 10; i++) statuses.push((await post({ ...valid(randomUUID()), age_group: 'nope' }, { 'X-Forwarded-For': '10.9.9.9' })).status);
  check('rate limit kicks in', statuses.includes(429), statuses.join(','));

  // 6. The API never exposes responses.
  const get = await fetch(`${BASE}/api/submit`);
  check('GET on the API is not allowed', get.status === 405);

  // Clean up test rows.
  const { error } = await db.from('survey_responses').delete().eq('source', 'integration-test');
  check('test rows cleaned up', !error, error?.message);

  console.log(failures ? `\n${failures} check(s) failed` : '\nAll checks passed');
  process.exit(failures ? 1 : 0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
