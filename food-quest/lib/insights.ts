/**
 * The structured summary pulled out of each chat after it ends. Every field allows "unknown" or null,
 * because people only say what they say: nothing is guessed.
 */
import { z } from 'zod';

const n = z.number().nullable();

export const PAIN_THEMES = [
  'price',
  'oily_heavy',
  'unhealthy',
  'small_portion',
  'slow',
  'repetitive',
  'not_a_proper_meal',
  'hygiene',
  'inconsistent',
  'no_good_options_nearby',
  'no_time',
  'other',
] as const;

export const WANTS = [
  'price',
  'taste',
  'filling',
  'speed',
  'light',
  'healthy',
  'protein',
  'home_style',
  'variety',
  'hygiene',
  'consistency',
  'convenience',
  'other',
] as const;

export const SOURCES = ['home', 'canteen', 'delivery_app', 'eat_out', 'mess_tiffin', 'skip', 'other'] as const;

export const insightsSchema = z.object({
  role: z.enum(['student', 'office', 'hybrid', 'wfh', 'other', 'unknown']),
  age_group: z.enum(['under_18', '18_24', '25_34', '35_plus', 'unknown']),
  area: z.string().nullable().describe('Bengaluru area at lunchtime, as said (e.g. "Koramangala"). Area only, never a street or building.'),
  living: z.enum(['family', 'pg_hostel', 'flatmates', 'alone', 'other', 'unknown']),
  diet: z.enum(['veg', 'egg', 'non_veg', 'vegan', 'jain', 'unknown']),
  usual_sources: z.array(z.enum(SOURCES)).describe('Where weekday lunches usually come from, most common first.'),
  home_food_days_per_week: n.describe('Weekdays (0-5) with lunch from home, if said or clearly implied.'),
  last_lunch_what: z.string().nullable(),
  last_lunch_source: z.enum([...SOURCES, 'unknown']),
  last_lunch_price_inr: n,
  last_lunch_feeling: z.string().nullable().describe('How they felt after, in a few English words.'),
  typical_spend_inr: n.describe('Typical spend on a weekday lunch, a single number (midpoint if a range).'),
  budget_max_inr: n.describe('Most they would happily pay for a normal weekday lunch.'),
  decides_when: z.enum(['night_before', 'morning', 'an_hour_before', 'when_hungry', 'varies', 'unknown']),
  lunch_break_minutes: n,
  pains: z
    .array(z.object({ theme: z.enum(PAIN_THEMES), detail: z.string().describe('Short English paraphrase of what they said.') }))
    .describe('Problems they mentioned, biggest first. Empty if none.'),
  biggest_pain: z.enum([...PAIN_THEMES, 'none']),
  wants: z.array(z.enum(WANTS)).describe('What they want from a weekday lunch, in their order of importance.'),
  ideal_lunch: z.string().nullable().describe('Their ideal weekday lunch in one English sentence.'),
  homely_gap: z.enum(['yes', 'no', 'unclear']).describe('Do they say they miss simple, home-style food on weekdays, or that outside food feels heavy/oily/not a proper meal?'),
  homely_gap_evidence: z.string().nullable(),
  quotes: z.array(z.string()).describe('Up to 3 short verbatim lines from the participant that capture their view. Original language. No names or personal details.'),
  summary: z.string().describe('Two plain English sentences about this person and their weekday lunch.'),
  language: z.enum(['en', 'hi', 'hinglish', 'mixed']),
  topics_covered: z.number().describe('How many of the 6 topics were answered (0-6).'),
  engagement: z.enum(['high', 'medium', 'low']),
});

export type Insights = z.infer<typeof insightsSchema>;
