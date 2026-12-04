import type { QuestionId } from './questions';
import type { SubmissionInput } from './schema';

/** What the respondent has answered so far. Mirrors the submission, with everything optional. */
export type Answers = {
  age_group?: string;
  occupation?: string;
  occupation_other?: string;
  neighbourhood?: string;
  living_situation?: string;
  living_situation_other?: string;
  dietary_preference?: string;
  dietary_preference_other?: string;
  meal_sources: string[];
  purchase_frequency?: string;
  recall_skipped: boolean;
  latest_meal_description?: string;
  latest_meal_source?: string;
  latest_meal_source_other?: string;
  latest_meal_price?: string;
  meal_priorities: string[];
  biggest_frustration?: string;
  frustration_other_text?: string;
  recent_experience?: string;
};

export const emptyAnswers = (): Answers => ({ meal_sources: [], recall_skipped: false, meal_priorities: [] });

const filled = (s?: string, min = 1) => (s ?? '').trim().length >= min;

/** Whether Continue is allowed on a question. Mirrors the server rules in schema.ts. */
export function isAnswered(q: QuestionId, a: Answers): boolean {
  switch (q) {
    case 'q1':
      return !!a.age_group;
    case 'q2':
      return !!a.occupation;
    case 'q3':
      return filled(a.neighbourhood, 2);
    case 'q4':
      return !!a.living_situation;
    case 'q5':
      return !!a.dietary_preference;
    case 'q6':
      return a.meal_sources.length > 0;
    case 'q7':
      return !!a.purchase_frequency;
    case 'q8':
      if (a.recall_skipped) return a.purchase_frequency === '0';
      return filled(a.latest_meal_description, 2) && !!a.latest_meal_source && !!a.latest_meal_price;
    case 'q9':
      return a.meal_priorities.length > 0;
    case 'q10':
      return !!a.biggest_frustration && (a.biggest_frustration !== 'something_else' || filled(a.frustration_other_text, 3));
    case 'q11':
      return true; // optional, strongly encouraged
  }
}

type Meta = {
  id: string;
  durationSeconds: number;
  utm: { source?: string; medium?: string; campaign?: string };
  deviceType: 'mobile' | 'tablet' | 'desktop';
  honeypot: string;
};

/** Builds the API payload, dropping answers that no longer apply (e.g. "Other" text after switching away). */
export function toSubmission(a: Answers, m: Meta): SubmissionInput {
  const only = (cond: boolean, v?: string) => (cond && v?.trim() ? v : null);
  const skipped = a.recall_skipped && a.purchase_frequency === '0';
  return {
    id: m.id,
    age_group: a.age_group as SubmissionInput['age_group'],
    occupation: a.occupation as SubmissionInput['occupation'],
    occupation_other: only(a.occupation === 'other', a.occupation_other),
    neighbourhood: a.neighbourhood ?? '',
    living_situation: a.living_situation as SubmissionInput['living_situation'],
    living_situation_other: only(a.living_situation === 'other', a.living_situation_other),
    dietary_preference: a.dietary_preference as SubmissionInput['dietary_preference'],
    dietary_preference_other: only(a.dietary_preference === 'other', a.dietary_preference_other),
    meal_sources: a.meal_sources as SubmissionInput['meal_sources'],
    purchase_frequency: a.purchase_frequency as SubmissionInput['purchase_frequency'],
    recall_skipped: skipped,
    latest_meal_description: skipped ? null : (a.latest_meal_description ?? null),
    latest_meal_source: skipped ? null : ((a.latest_meal_source ?? null) as SubmissionInput['latest_meal_source']),
    latest_meal_source_other: only(!skipped && a.latest_meal_source === 'other', a.latest_meal_source_other),
    latest_meal_price: skipped ? null : ((a.latest_meal_price ?? null) as SubmissionInput['latest_meal_price']),
    meal_priorities: a.meal_priorities as SubmissionInput['meal_priorities'],
    biggest_frustration: a.biggest_frustration as SubmissionInput['biggest_frustration'],
    frustration_other_text: only(a.biggest_frustration === 'something_else', a.frustration_other_text),
    recent_experience: a.recent_experience?.trim() ? a.recent_experience : null,
    completion_duration_seconds: Math.max(0, Math.round(m.durationSeconds)),
    source: m.utm.source ?? null,
    utm_medium: m.utm.medium ?? null,
    utm_campaign: m.utm.campaign ?? null,
    device_type: m.deviceType,
    website: m.honeypot,
  };
}
