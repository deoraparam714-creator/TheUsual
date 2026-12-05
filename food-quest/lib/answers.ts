import { FULL_PATH, SHORT_PATH, isOutsideLunch, type QuestionId } from './questions';

export type Answers = {
  role: string | null;
  age_group: string | null;
  living: string | null;
  area: string | null;
  area_other: string;
  diet: string | null;
  /** Monday to Friday, one lunch source code each. */
  week: (string | null)[];
  last_dish: string;
  last_price: string | null;
  last_channel: string | null;
  decide_when: string | null;
  time_available: string | null;
  felt: string[];
  annoyance: string;
  biggest_pain: string | null;
  buy_triggers: string[];
  priorities: string[];
  budget_max: number | null;
};

export const emptyAnswers = (): Answers => ({
  role: null,
  age_group: null,
  living: null,
  area: null,
  area_other: '',
  diet: null,
  week: [null, null, null, null, null],
  last_dish: '',
  last_price: null,
  last_channel: null,
  decide_when: null,
  time_available: null,
  felt: [],
  annoyance: '',
  biggest_pain: null,
  buy_triggers: [],
  priorities: [],
  budget_max: null,
});

export const weekComplete = (a: Answers) => a.week.length === 5 && a.week.every(Boolean);
export const outsideCount = (week: (string | null)[]) => week.filter(isOutsideLunch).length;
/** No lunch from outside home last week → skip the questions about buying lunch. */
export const isShortPath = (a: Answers) => weekComplete(a) && outsideCount(a.week) === 0;
export const pathFor = (a: Answers) => (isShortPath(a) ? SHORT_PATH : FULL_PATH);

/** Whether Continue is allowed on a question. */
export function isAnswered(q: QuestionId, a: Answers): boolean {
  switch (q) {
    case 'you':
      return !!(a.role && a.age_group && a.living);
    case 'where':
      return !!(a.area && a.diet);
    case 'week':
      return weekComplete(a);
    case 'last':
      return a.last_dish.trim().length >= 2 && !!a.last_price && !!a.last_channel;
    case 'timing':
      return !!(a.decide_when && a.time_available);
    case 'felt':
      return a.felt.length > 0;
    case 'annoy':
      return true; // optional
    case 'pain':
      return !!a.biggest_pain;
    case 'trigger':
      return a.buy_triggers.length > 0;
    case 'wants':
      return a.priorities.length > 0 && a.budget_max !== null;
  }
}

type Meta = {
  id: string;
  durationSeconds: number;
  utm: { source?: string; medium?: string; campaign?: string };
  deviceType: 'mobile' | 'tablet' | 'desktop';
  honeypot: string;
};

/** Builds the API payload, dropping answers that belong to the path not taken (e.g. after going Back and changing the week). */
export function toSubmission(a: Answers, meta: Meta) {
  const short = isShortPath(a);
  return {
    id: meta.id,
    role: a.role,
    age_group: a.age_group,
    living: a.living,
    area: a.area,
    area_other: a.area === 'other' ? a.area_other : null,
    diet: a.diet,
    week: a.week,
    last_dish: short ? null : a.last_dish,
    last_price: short ? null : a.last_price,
    last_channel: short ? null : a.last_channel,
    decide_when: short ? null : a.decide_when,
    time_available: short ? null : a.time_available,
    felt: short ? [] : a.felt,
    annoyance: short ? null : a.annoyance,
    biggest_pain: short ? null : a.biggest_pain,
    buy_triggers: short ? a.buy_triggers : [],
    priorities: a.priorities,
    budget_max: a.budget_max,
    completion_seconds: Math.max(0, Math.round(meta.durationSeconds)),
    source: meta.utm.source ?? null,
    utm_medium: meta.utm.medium ?? null,
    utm_campaign: meta.utm.campaign ?? null,
    device_type: meta.deviceType,
    website: meta.honeypot,
  };
}
