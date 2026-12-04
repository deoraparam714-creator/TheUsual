import { z } from 'zod';
import {
  AGE_GROUPS,
  AREAS,
  BUDGET,
  CHANNELS,
  codes,
  DECIDE_WHEN,
  DIETS,
  FAST_SECONDS,
  FELT,
  isOutsideLunch,
  LIMITS,
  LIVING,
  LUNCH_SOURCES,
  MAX_FELT,
  MAX_PRIORITIES,
  MAX_TRIGGERS,
  PAINS,
  PRICES,
  PRIORITIES,
  ROLES,
  SURVEY_VERSION,
  TIME_AVAILABLE,
  TRIGGERS,
} from './questions';

// Strip control characters, collapse whitespace, trim. Applied to every free-text field.
const clean = (s: string) => s.replace(/[\u0000-\u001F\u007F]/g, ' ').replace(/\s+/g, ' ').trim();

/** Optional free text: missing, null or blank all become null. */
const optionalText = (max: number) =>
  z
    .string()
    .max(max * 2)
    .nullish()
    .transform((s) => (s == null ? null : clean(s) || null))
    .pipe(z.string().max(max).nullable());

const optionalEnum = (list: Parameters<typeof codes>[0]) =>
  z
    .enum(codes(list))
    .nullish()
    .transform((v) => v ?? null);

const multi = (list: Parameters<typeof codes>[0], max: number) => z.array(z.enum(codes(list))).max(max);

export const submissionSchema = z
  .object({
    id: z.uuid(),
    role: z.enum(codes(ROLES)),
    age_group: z.enum(codes(AGE_GROUPS)),
    living: z.enum(codes(LIVING)),
    area: z.enum(codes(AREAS)),
    area_other: optionalText(LIMITS.areaOther),
    diet: z.enum(codes(DIETS)),

    week: z.array(z.enum(codes(LUNCH_SOURCES))).length(5),

    last_dish: optionalText(LIMITS.dish),
    last_price: optionalEnum(PRICES),
    last_channel: optionalEnum(CHANNELS),
    decide_when: optionalEnum(DECIDE_WHEN),
    time_available: optionalEnum(TIME_AVAILABLE),
    felt: multi(FELT, MAX_FELT),
    annoyance: optionalText(LIMITS.annoyance),
    biggest_pain: optionalEnum(PAINS),

    buy_triggers: multi(TRIGGERS, MAX_TRIGGERS),

    priorities: multi(PRIORITIES, MAX_PRIORITIES).min(1),
    budget_max: z.number().int().min(BUDGET.min).max(BUDGET.max),

    completion_seconds: z.number().int().min(0).max(60 * 60 * 24),
    source: optionalText(LIMITS.utm),
    utm_medium: optionalText(LIMITS.utm),
    utm_campaign: optionalText(LIMITS.utm),
    device_type: z.enum(['mobile', 'tablet', 'desktop']).nullish().transform((v) => v ?? null),

    /** Honeypot. Humans never see it; it must arrive empty. */
    website: z.string().max(500).optional(),
  })
  .superRefine((v, ctx) => {
    const issue = (path: string, message: string) => ctx.addIssue({ code: 'custom', path: [path], message });
    const unique = (path: string, list: string[]) => new Set(list).size !== list.length && issue(path, 'Duplicates');

    unique('felt', v.felt);
    unique('buy_triggers', v.buy_triggers);
    unique('priorities', v.priorities);

    if (v.area !== 'other' && v.area_other) issue('area_other', 'Only with Somewhere else');

    const short = v.week.every((s) => !isOutsideLunch(s));
    if (short) {
      // No lunch from outside home: only the "what would make you buy" question applies.
      if (v.buy_triggers.length === 0) issue('buy_triggers', 'Pick at least one');
      if (v.buy_triggers.includes('none') && v.buy_triggers.length > 1) issue('buy_triggers', '"Nothing" stands alone');
      const extra = v.last_dish || v.last_price || v.last_channel || v.decide_when || v.time_available || v.felt.length || v.annoyance || v.biggest_pain;
      if (extra) issue('week', 'Answers from the other path');
    } else {
      if (!v.last_dish || v.last_dish.length < 2) issue('last_dish', 'What was it?');
      if (!v.last_price) issue('last_price', 'What did it cost?');
      if (!v.last_channel) issue('last_channel', 'How did you get it?');
      if (!v.decide_when) issue('decide_when', 'When do you decide?');
      if (!v.time_available) issue('time_available', 'How long do you get?');
      if (v.felt.length === 0) issue('felt', 'How did it feel?');
      if (!v.biggest_pain) issue('biggest_pain', 'Pick one');
      if (v.buy_triggers.length) issue('buy_triggers', 'Only on the short path');
    }
  });

export type SubmissionInput = z.input<typeof submissionSchema>;
export type Submission = z.output<typeof submissionSchema>;

/** The exact row written to public.lunch_responses. */
export function toRow(s: Submission) {
  const { website: _honeypot, ...rest } = s;
  const outside = s.week.filter(isOutsideLunch).length;
  const short = outside === 0;
  return {
    ...rest,
    survey_version: SURVEY_VERSION,
    outside_lunches: outside,
    short_path: short,
    flagged_fast: s.completion_seconds < (short ? FAST_SECONDS.short : FAST_SECONDS.full),
  };
}
export type LunchRow = ReturnType<typeof toRow>;

// ── Optional interview opt-in (stored separately, never linked to answers)
/** Accepts Indian mobile numbers with or without +91 / 0, spaces or dashes. Returns +91XXXXXXXXXX. */
export function normaliseIndianMobile(input: string): string | null {
  const digits = input.replace(/[\s\-().]/g, '');
  const m = digits.match(/^(?:\+?91|0)?([6-9]\d{9})$/);
  return m ? `+91${m[1]}` : null;
}

export const optinSchema = z.object({
  whatsapp: z
    .string()
    .max(30)
    .transform((s, ctx) => {
      const n = normaliseIndianMobile(s);
      if (!n) {
        ctx.addIssue({ code: 'custom', message: 'Enter a 10-digit Indian mobile number' });
        return z.NEVER;
      }
      return n;
    }),
  website: z.string().max(500).optional(),
});

// ── "You vs Bengaluru" comparison returned after a successful submit
export type Stats = {
  scope: 'area_role' | 'role' | 'all' | 'none';
  n: number;
  avg_outside?: number | null;
  top_price?: string | null;
  pct_heavy?: number | null;
  pct_overpaid?: number | null;
  top_pain?: string | null;
  pct_plan_ahead?: number | null;
};
