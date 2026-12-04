import { z } from 'zod';
import {
  AGE_GROUPS,
  codes,
  DIETARY_PREFERENCES,
  FRUSTRATIONS,
  LATEST_MEAL_PRICES,
  LATEST_MEAL_SOURCES,
  LIVING_SITUATIONS,
  MAX_PRIORITIES,
  MEAL_PRIORITIES,
  MEAL_SOURCES,
  OCCUPATIONS,
  PURCHASE_FREQUENCIES,
  SURVEY_VERSION,
} from './questions';

export const LIMITS = {
  neighbourhood: 60,
  other: 80,
  mealDescription: 120,
  frustrationOther: 200,
  story: 2000,
  utm: 100,
} as const;

// Strip control characters, collapse whitespace, trim. Applied to every free-text field.
const clean = (s: string) => s.replace(/[\u0000-\u0008\u000B-\u001F\u007F]/g, '').replace(/[ \t]+/g, ' ').trim();
const cleanMultiline = (s: string) => clean(s).replace(/\n{3,}/g, '\n\n');

const text = (max: number) => z.string().max(max * 2).transform(clean).pipe(z.string().max(max));
/** Optional free text: missing, null or blank all become null. */
const optionalText = (max: number) =>
  z
    .string()
    .max(max * 2)
    .nullish()
    .transform((s) => (s == null ? null : clean(s) || null))
    .pipe(z.string().max(max).nullable());

export const submissionSchema = z
  .object({
    id: z.uuid(),
    age_group: z.enum(codes(AGE_GROUPS)),
    occupation: z.enum(codes(OCCUPATIONS)),
    occupation_other: optionalText(LIMITS.other),
    neighbourhood: text(LIMITS.neighbourhood).pipe(z.string().min(2, 'Tell us your area')),
    living_situation: z.enum(codes(LIVING_SITUATIONS)),
    living_situation_other: optionalText(LIMITS.other),
    dietary_preference: z.enum(codes(DIETARY_PREFERENCES)),
    dietary_preference_other: optionalText(LIMITS.other),

    meal_sources: z.array(z.enum(codes(MEAL_SOURCES))).min(1).max(MEAL_SOURCES.length),
    purchase_frequency: z.enum(codes(PURCHASE_FREQUENCIES)),
    recall_skipped: z.boolean(),
    latest_meal_description: optionalText(LIMITS.mealDescription),
    latest_meal_source: z.enum(codes(LATEST_MEAL_SOURCES)).nullish().transform((v) => v ?? null),
    latest_meal_source_other: optionalText(LIMITS.other),
    latest_meal_price: z.enum(codes(LATEST_MEAL_PRICES)).nullish().transform((v) => v ?? null),
    meal_priorities: z.array(z.enum(codes(MEAL_PRIORITIES))).min(1).max(MAX_PRIORITIES),

    biggest_frustration: z.enum(codes(FRUSTRATIONS)),
    frustration_other_text: optionalText(LIMITS.frustrationOther),
    recent_experience: z
      .string()
      .max(LIMITS.story * 2)
      .nullish()
      .transform((s) => (s == null ? null : cleanMultiline(s) || null))
      .pipe(z.string().max(LIMITS.story).nullable()),

    completion_duration_seconds: z.number().int().min(0).max(60 * 60 * 24),
    source: optionalText(LIMITS.utm),
    utm_medium: optionalText(LIMITS.utm),
    utm_campaign: optionalText(LIMITS.utm),
    device_type: z.enum(['mobile', 'tablet', 'desktop']).nullish().transform((v) => v ?? null),

    /** Honeypot. Humans never see it; it must arrive empty. */
    website: z.string().max(500).optional(),
  })
  .superRefine((v, ctx) => {
    const issue = (path: string, message: string) => ctx.addIssue({ code: 'custom', path: [path], message });

    if (new Set(v.meal_sources).size !== v.meal_sources.length) issue('meal_sources', 'Duplicate meal sources');
    if (new Set(v.meal_priorities).size !== v.meal_priorities.length) issue('meal_priorities', 'Duplicate priorities');

    // "Other" details only belong with "Other".
    if (v.occupation !== 'other' && v.occupation_other) issue('occupation_other', 'Only with Other');
    if (v.living_situation !== 'other' && v.living_situation_other) issue('living_situation_other', 'Only with Other');
    if (v.dietary_preference !== 'other' && v.dietary_preference_other) issue('dietary_preference_other', 'Only with Other');

    // Q8: only respondents with zero purchases this week may skip the recall.
    if (v.recall_skipped) {
      if (v.purchase_frequency !== '0') issue('recall_skipped', 'Recall can only be skipped with zero purchases');
      if (v.latest_meal_description || v.latest_meal_source || v.latest_meal_price) issue('recall_skipped', 'Skipped recall must be empty');
    } else {
      if (!v.latest_meal_description || v.latest_meal_description.length < 2) issue('latest_meal_description', 'What did you eat?');
      if (!v.latest_meal_source) issue('latest_meal_source', 'Where did you get it?');
      if (!v.latest_meal_price) issue('latest_meal_price', 'How much did you pay?');
    }
    if (v.latest_meal_source !== 'other' && v.latest_meal_source_other) issue('latest_meal_source_other', 'Only with Other');

    // Q10: "Something else" needs a few words; nothing else may carry that text.
    if (v.biggest_frustration === 'something_else') {
      if (!v.frustration_other_text || v.frustration_other_text.length < 3) issue('frustration_other_text', 'Tell us what it is');
    } else if (v.frustration_other_text) {
      issue('frustration_other_text', 'Only with Something else');
    }
  });

export type SubmissionInput = z.input<typeof submissionSchema>;
export type Submission = z.output<typeof submissionSchema>;

/** Responses faster than this are kept but flagged, so analysis can exclude speed-runners. */
export const FAST_COMPLETION_SECONDS = 40;

/** The exact row written to public.survey_responses. */
export function toRow(s: Submission) {
  const { website: _honeypot, ...rest } = s;
  return {
    ...rest,
    survey_version: SURVEY_VERSION,
    flagged_fast: s.completion_duration_seconds < FAST_COMPLETION_SECONDS,
  };
}
export type SurveyRow = ReturnType<typeof toRow>;
