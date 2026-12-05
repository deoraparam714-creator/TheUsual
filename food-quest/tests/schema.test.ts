import { describe, expect, it } from 'vitest';
import { emptyAnswers, isAnswered, isShortPath, pathFor, toSubmission, type Answers } from '@/lib/answers';
import { normaliseIndianMobile, optinSchema } from '@/lib/optin';
import { submissionSchema, toRow } from '@/lib/schema';
import { FAST_SECONDS, FULL_PATH, SHORT_PATH, SURVEY_VERSION } from '@/lib/questions';

const meta = { id: '7b1c2f7e-9a3d-4c55-8e21-3f6a1d2b9c10', durationSeconds: 95, utm: { source: 'whatsapp' }, deviceType: 'mobile' as const, honeypot: '' };

const full = (over: Partial<Answers> = {}): Answers => ({
  ...emptyAnswers(),
  role: 'office',
  age_group: '22_25',
  living: 'pg',
  area: 'koramangala',
  diet: 'veg',
  week: ['app', 'home', 'canteen', 'app', 'skipped'],
  last_dish: '  Veg   thali ',
  last_price: '150_200',
  last_channel: 'app',
  decide_when: 'when_hungry',
  time_available: '20_40',
  felt: ['heavy', 'overpaid'],
  annoyance: 'Everything near office is oily.',
  biggest_pain: 'oily_heavy',
  priorities: ['price', 'light', 'filling'],
  budget_max: 180,
  ...over,
});

const short = (over: Partial<Answers> = {}): Answers => ({
  ...emptyAnswers(),
  role: 'wfh',
  age_group: '26_30',
  living: 'family',
  area: 'jp_jayanagar',
  diet: 'nonveg',
  week: ['home', 'home', 'skipped', 'home', 'home'],
  buy_triggers: ['busy'],
  priorities: ['taste'],
  budget_max: 150,
  ...over,
});

const parse = (a: Answers, m = meta) => submissionSchema.safeParse(toSubmission(a, m));

describe('paths', () => {
  it('uses the full path when any lunch came from outside home', () => {
    expect(isShortPath(full())).toBe(false);
    expect(pathFor(full())).toEqual(FULL_PATH);
  });
  it('uses the short path when every lunch was home food or skipped', () => {
    expect(isShortPath(short())).toBe(true);
    expect(pathFor(short())).toEqual(SHORT_PATH);
  });
  it('stays on the full path until the week is complete', () => {
    expect(pathFor({ ...emptyAnswers(), week: ['home', 'home', null, null, null] })).toEqual(FULL_PATH);
  });
});

describe('submission schema', () => {
  it('accepts a full-path response, cleans text and builds the row', () => {
    const r = parse(full());
    expect(r.success).toBe(true);
    if (!r.success) return;
    expect(r.data.last_dish).toBe('Veg thali');
    const row = toRow(r.data);
    expect(row.survey_version).toBe(SURVEY_VERSION);
    expect(row.outside_lunches).toBe(3);
    expect(row.short_path).toBe(false);
    expect(row.flagged_fast).toBe(false);
    expect('website' in row).toBe(false);
    expect(row.source).toBe('whatsapp');
    expect(row.buy_triggers).toEqual([]);
  });

  it('accepts a short-path response and drops full-path answers left over from going Back', () => {
    const r = parse(short({ last_dish: 'Biryani', felt: ['heavy'], biggest_pain: 'slow' }));
    expect(r.success).toBe(true);
    if (!r.success) return;
    const row = toRow(r.data);
    expect(row.short_path).toBe(true);
    expect(row.outside_lunches).toBe(0);
    expect(row.last_dish).toBeNull();
    expect(row.felt).toEqual([]);
    expect(row.biggest_pain).toBeNull();
  });

  it('drops a stale short-path answer on the full path', () => {
    const r = parse(full({ buy_triggers: ['busy'] }));
    expect(r.success).toBe(true);
    if (r.success) expect(r.data.buy_triggers).toEqual([]);
  });

  it('requires the full-path questions when lunch came from outside', () => {
    for (const patch of [{ last_dish: ' ' }, { last_price: null }, { last_channel: null }, { decide_when: null }, { felt: [] }, { biggest_pain: null }] as Partial<Answers>[]) {
      expect(parse(full(patch)).success, JSON.stringify(patch)).toBe(false);
    }
  });

  it('treats the open annoyance answer as optional', () => {
    const r = parse(full({ annoyance: '   ' }));
    expect(r.success).toBe(true);
    if (r.success) expect(r.data.annoyance).toBeNull();
  });

  it('requires a trigger on the short path, and "Nothing" stands alone', () => {
    expect(parse(short({ buy_triggers: [] })).success).toBe(false);
    expect(parse(short({ buy_triggers: ['none', 'busy'] })).success).toBe(false);
    expect(parse(short({ buy_triggers: ['none'] })).success).toBe(true);
  });

  it('enforces pick limits and rejects duplicates and unknown codes', () => {
    expect(parse(full({ priorities: ['price', 'taste', 'light', 'speed'] })).success).toBe(false);
    expect(parse(full({ priorities: [] })).success).toBe(false);
    expect(parse(full({ priorities: ['price', 'price'] })).success).toBe(false);
    expect(parse(full({ felt: ['heavy', 'meh', 'satisfied'] })).success).toBe(false);
    expect(parse(full({ role: 'astronaut' })).success).toBe(false);
    expect(parse(full({ week: ['app', 'home', 'canteen', 'app'] })).success).toBe(false);
  });

  it('keeps the budget in range', () => {
    expect(parse(full({ budget_max: 20 })).success).toBe(false);
    expect(parse(full({ budget_max: 900 })).success).toBe(false);
    expect(parse(full({ budget_max: null })).success).toBe(false);
  });

  it('only keeps "other area" text with Somewhere else', () => {
    const r = parse(full({ area: 'other', area_other: ' Yelahanka ' }));
    expect(r.success && r.data.area_other).toBe('Yelahanka');
    const r2 = parse(full({ area: 'hsr', area_other: 'Yelahanka' }));
    expect(r2.success && r2.data.area_other).toBeNull();
  });

  it('flags speed-runners with a path-specific threshold', () => {
    const fast = parse(full(), { ...meta, durationSeconds: FAST_SECONDS.full - 1 });
    expect(fast.success && toRow(fast.data).flagged_fast).toBe(true);
    const shortOk = parse(short(), { ...meta, durationSeconds: FAST_SECONDS.short + 1 });
    expect(shortOk.success && toRow(shortOk.data).flagged_fast).toBe(false);
  });

  it('strips control characters and caps lengths', () => {
    expect(parse(full({ annoyance: 'x'.repeat(281) })).success).toBe(false);
    const r = parse(full({ last_dish: 'Dosa\u0000\u0007 ' }));
    expect(r.success && r.data.last_dish).toBe('Dosa');
  });
});

describe('Continue rules', () => {
  it('needs every row on multi-part screens', () => {
    expect(isAnswered('you', { ...emptyAnswers(), role: 'student', age_group: '18_21' })).toBe(false);
    expect(isAnswered('you', { ...emptyAnswers(), role: 'student', age_group: '18_21', living: 'pg' })).toBe(true);
    expect(isAnswered('week', { ...emptyAnswers(), week: ['home', 'home', 'home', 'home', null] })).toBe(false);
    expect(isAnswered('wants', { ...emptyAnswers(), priorities: ['price'] })).toBe(false);
    expect(isAnswered('annoy', emptyAnswers())).toBe(true);
  });
});

describe('WhatsApp opt-in', () => {
  it('normalises Indian mobile numbers', () => {
    expect(normaliseIndianMobile('98765 43210')).toBe('+919876543210');
    expect(normaliseIndianMobile('+91-98765-43210')).toBe('+919876543210');
    expect(normaliseIndianMobile('09876543210')).toBe('+919876543210');
    expect(normaliseIndianMobile('919876543210')).toBe('+919876543210');
    expect(normaliseIndianMobile('12345 67890')).toBeNull();
    expect(normaliseIndianMobile('98765')).toBeNull();
  });
  it('rejects junk', () => {
    expect(optinSchema.safeParse({ whatsapp: 'call me' }).success).toBe(false);
    expect(optinSchema.safeParse({ whatsapp: '9876543210' }).success).toBe(true);
  });
});
