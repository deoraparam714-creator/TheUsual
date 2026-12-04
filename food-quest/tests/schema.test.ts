import { describe, expect, it } from 'vitest';
import { emptyAnswers, isAnswered, toSubmission, type Answers } from '@/lib/answers';
import { FAST_COMPLETION_SECONDS, submissionSchema, toRow } from '@/lib/schema';
import { SURVEY_VERSION } from '@/lib/questions';

const meta = { id: '7b1c2f7e-9a3d-4c55-8e21-3f6a1d2b9c10', durationSeconds: 190, utm: { source: 'whatsapp' }, deviceType: 'mobile' as const, honeypot: '' };

const full = (over: Partial<Answers> = {}): Answers => ({
  ...emptyAnswers(),
  age_group: '22_25',
  occupation: 'working_professional',
  neighbourhood: '  Koramangala ',
  living_situation: 'pg_hostel',
  dietary_preference: 'pure_veg',
  meal_sources: ['pg_mess', 'delivery_apps'],
  purchase_frequency: '3_4',
  latest_meal_description: 'Paneer roll',
  latest_meal_source: 'delivery_apps',
  latest_meal_price: '150_199',
  meal_priorities: ['taste', 'affordable', 'portion'],
  biggest_frustration: 'inconsistent',
  recent_experience: 'Last Tuesday the food was cold.',
  ...over,
});

const parse = (a: Answers, m = meta) => submissionSchema.safeParse(toSubmission(a, m));

describe('submission schema', () => {
  it('accepts a complete response and cleans text', () => {
    const r = parse(full());
    expect(r.success).toBe(true);
    if (!r.success) return;
    expect(r.data.neighbourhood).toBe('Koramangala');
    const row = toRow(r.data);
    expect(row.survey_version).toBe(SURVEY_VERSION);
    expect(row.flagged_fast).toBe(false);
    expect('website' in row).toBe(false);
    expect(row.source).toBe('whatsapp');
  });

  it('rejects unknown option codes', () => {
    expect(parse(full({ age_group: '99' })).success).toBe(false);
    expect(parse(full({ meal_sources: ['moon_base'] })).success).toBe(false);
  });

  it('caps priorities at three and rejects duplicates', () => {
    expect(parse(full({ meal_priorities: ['taste', 'affordable', 'portion', 'variety'] })).success).toBe(false);
    expect(parse(full({ meal_priorities: ['taste', 'taste'] })).success).toBe(false);
    expect(parse(full({ meal_priorities: [] })).success).toBe(false);
  });

  it('requires the full recall unless purchases were zero and it was skipped', () => {
    expect(parse(full({ latest_meal_price: undefined })).success).toBe(false);
    // Skip with 3–4 purchases: toSubmission ignores the skip, so the recall is still required and present.
    expect(parse(full({ recall_skipped: true, purchase_frequency: '3_4' })).success).toBe(true);
    const zero = full({ purchase_frequency: '0', recall_skipped: true, latest_meal_description: undefined, latest_meal_source: undefined, latest_meal_price: undefined });
    const r = parse(zero);
    expect(r.success).toBe(true);
    if (r.success) {
      expect(r.data.recall_skipped).toBe(true);
      expect(r.data.latest_meal_price).toBeNull();
    }
  });

  it('server rejects a forged skip with purchases', () => {
    const forged = { ...toSubmission(full(), meta), recall_skipped: true, latest_meal_description: null, latest_meal_source: null, latest_meal_price: null };
    expect(submissionSchema.safeParse(forged).success).toBe(false);
  });

  it('needs text for "Something else" and drops stale other-text', () => {
    expect(parse(full({ biggest_frustration: 'something_else' })).success).toBe(false);
    expect(parse(full({ biggest_frustration: 'something_else', frustration_other_text: 'Lines are long' })).success).toBe(true);
    const stale = parse(full({ biggest_frustration: 'hygiene', frustration_other_text: 'old text' }));
    expect(stale.success && stale.data.frustration_other_text).toBeNull();
    const forged = { ...toSubmission(full(), meta), frustration_other_text: 'x y z' };
    expect(submissionSchema.safeParse(forged).success).toBe(false);
  });

  it('keeps the story optional and limits its length', () => {
    expect(parse(full({ recent_experience: '   ' })).success).toBe(true);
    expect(parse(full({ recent_experience: 'a'.repeat(2001) })).success).toBe(false);
  });

  it('flags very fast completions without rejecting them', () => {
    const r = parse(full(), { ...meta, durationSeconds: FAST_COMPLETION_SECONDS - 5 });
    expect(r.success && toRow(r.data).flagged_fast).toBe(true);
  });

  it('carries the honeypot so the route can drop bots', () => {
    const r = parse(full(), { ...meta, honeypot: 'http://spam' });
    expect(r.success && r.data.website).toBe('http://spam');
  });

  it('rejects a non-uuid id', () => {
    expect(parse(full(), { ...meta, id: 'abc' }).success).toBe(false);
  });
});

describe('isAnswered (Continue gating)', () => {
  it('gates each question on its required parts', () => {
    const a = emptyAnswers();
    expect(isAnswered('q1', a)).toBe(false);
    expect(isAnswered('q3', { ...a, neighbourhood: 'K' })).toBe(false);
    expect(isAnswered('q3', { ...a, neighbourhood: 'HSR' })).toBe(true);
    expect(isAnswered('q8', { ...a, purchase_frequency: '0', recall_skipped: true })).toBe(true);
    expect(isAnswered('q8', { ...a, purchase_frequency: '1_2', recall_skipped: true })).toBe(false);
    expect(isAnswered('q10', { ...a, biggest_frustration: 'something_else' })).toBe(false);
    expect(isAnswered('q10', { ...a, biggest_frustration: 'something_else', frustration_other_text: 'Queues' })).toBe(true);
    expect(isAnswered('q11', a)).toBe(true);
  });
});
