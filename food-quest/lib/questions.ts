/**
 * Single source of truth for the lunch study: every option code, label and limit.
 * Codes are what gets stored; labels are what people see. Change a code → bump SURVEY_VERSION.
 */
export const SURVEY_VERSION = '2026-12-v2';

export type Option = { code: string; label: string; hint?: string };

export const codes = <T extends readonly Option[]>(list: T) => list.map((o) => o.code) as [string, ...string[]];
export const labelOf = (list: readonly Option[], code: string | null | undefined) => list.find((o) => o.code === code)?.label ?? '';

// ── 1. You
export const ROLES = [
  { code: 'student', label: 'College student' },
  { code: 'office', label: 'Office, full-time' },
  { code: 'hybrid', label: 'Hybrid' },
  { code: 'wfh', label: 'Work from home' },
  { code: 'other', label: 'Something else' },
] as const satisfies readonly Option[];

export const AGE_GROUPS = [
  { code: 'under_18', label: 'Under 18' },
  { code: '18_21', label: '18–21' },
  { code: '22_25', label: '22–25' },
  { code: '26_30', label: '26–30' },
  { code: '31_40', label: '31–40' },
  { code: '40_plus', label: '40+' },
] as const satisfies readonly Option[];

export const LIVING = [
  { code: 'family', label: 'With family' },
  { code: 'pg', label: 'PG / hostel' },
  { code: 'flatmates', label: 'With flatmates' },
  { code: 'alone', label: 'On my own' },
] as const satisfies readonly Option[];

// ── 2. Where + diet
export const AREAS = [
  { code: 'koramangala', label: 'Koramangala' },
  { code: 'hsr', label: 'HSR Layout' },
  { code: 'btm', label: 'BTM' },
  { code: 'bellandur_orr', label: 'Bellandur / ORR' },
  { code: 'whitefield', label: 'Whitefield' },
  { code: 'electronic_city', label: 'Electronic City' },
  { code: 'indiranagar', label: 'Indiranagar' },
  { code: 'cbd', label: 'MG Road / CBD' },
  { code: 'manyata_hebbal', label: 'Manyata / Hebbal' },
  { code: 'jp_jayanagar', label: 'JP Nagar / Jayanagar' },
  { code: 'other', label: 'Somewhere else' },
] as const satisfies readonly Option[];

export const DIETS = [
  { code: 'veg', label: 'Veg' },
  { code: 'egg', label: 'Veg + egg' },
  { code: 'nonveg', label: 'Non-veg' },
  { code: 'jain', label: 'Jain' },
  { code: 'vegan', label: 'Vegan' },
] as const satisfies readonly Option[];

// ── 3. Last week's lunches (Mon–Fri)
export const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'] as const;

export const LUNCH_SOURCES = [
  { code: 'home', label: 'Home food', hint: 'Cooked or packed at home' },
  { code: 'canteen', label: 'Canteen', hint: 'Office or college cafeteria' },
  { code: 'app', label: 'Ordered online', hint: 'Delivery app' },
  { code: 'out', label: 'Ate out', hint: 'A place nearby' },
  { code: 'mess', label: 'Mess / tiffin', hint: 'PG mess or tiffin service' },
  { code: 'skipped', label: 'Skipped', hint: 'Or just a snack' },
] as const satisfies readonly Option[];

/** Lunches that did not come from home (and weren't skipped). Zero of five → the short path. */
export const isOutsideLunch = (code: string | null) => code !== null && code !== 'home' && code !== 'skipped';

// ── 4. Last lunch that wasn't from home
export const PRICES = [
  { code: 'under_100', label: 'Under ₹100' },
  { code: '100_150', label: '₹100–150' },
  { code: '150_200', label: '₹150–200' },
  { code: '200_250', label: '₹200–250' },
  { code: '250_300', label: '₹250–300' },
  { code: '300_plus', label: '₹300+' },
  { code: 'included', label: 'Included in mess / rent' },
  { code: 'cant_remember', label: 'Can’t remember' },
] as const satisfies readonly Option[];

export const CHANNELS = [
  { code: 'app', label: 'Delivery app' },
  { code: 'walk', label: 'Walked to a place' },
  { code: 'canteen', label: 'Canteen' },
  { code: 'mess', label: 'Mess / tiffin service' },
  { code: 'group', label: 'Group order' },
  { code: 'other', label: 'Somewhere else' },
] as const satisfies readonly Option[];

// ── 5. Timing
export const DECIDE_WHEN = [
  { code: 'night_before', label: 'The night before' },
  { code: 'morning', label: 'In the morning' },
  { code: 'hour_before', label: 'An hour or so before' },
  { code: 'when_hungry', label: 'When I get hungry' },
] as const satisfies readonly Option[];

export const TIME_AVAILABLE = [
  { code: 'under_20', label: 'Under 20 min' },
  { code: '20_40', label: '20–40 min' },
  { code: '40_60', label: '40–60 min' },
  { code: 'flexible', label: 'Flexible' },
] as const satisfies readonly Option[];

// ── 6. How it felt (up to 2, shuffled)
export const FELT = [
  { code: 'satisfied', label: 'Satisfied' },
  { code: 'heavy', label: 'Heavy or sleepy' },
  { code: 'still_hungry', label: 'Still hungry' },
  { code: 'overpaid', label: 'Like I overpaid' },
  { code: 'unhealthy', label: 'A bit unhealthy' },
  { code: 'meh', label: 'Nothing special' },
] as const satisfies readonly Option[];
export const MAX_FELT = 2;

// ── 8. Biggest annoyance (pick 1, shuffled, "nothing" pinned last)
export const PAINS = [
  { code: 'too_expensive', label: 'Too expensive for every day' },
  { code: 'oily_heavy', label: 'Too oily or heavy' },
  { code: 'small_portions', label: 'Portions are too small' },
  { code: 'slow', label: 'Takes too long' },
  { code: 'same_options', label: 'Same few options every day' },
  { code: 'not_proper', label: 'Nothing feels like a proper meal' },
  { code: 'unhealthy', label: 'Hard to eat healthy' },
  { code: 'hygiene', label: 'Not sure how clean it is' },
  { code: 'inconsistent', label: 'Quality changes every time' },
  { code: 'nothing', label: 'Nothing really, lunch is fine' },
] as const satisfies readonly Option[];
export const PAINS_PINNED = ['nothing'];

// ── Short path: what would make you buy lunch (up to 2, shuffled, "none" pinned last)
export const TRIGGERS = [
  { code: 'cheap', label: 'If it cost about the same as home food' },
  { code: 'taste', label: 'If it tasted like home food' },
  { code: 'fast', label: 'If it came quickly' },
  { code: 'healthy', label: 'If it was healthier than what’s around' },
  { code: 'busy', label: 'On days I’m busy or out' },
  { code: 'variety', label: 'For a change from home food' },
  { code: 'none', label: 'Nothing, home food works for me' },
] as const satisfies readonly Option[];
export const TRIGGERS_PINNED = ['none'];
export const MAX_TRIGGERS = 2;

// ── 9. What matters (up to 3, shuffled) + budget
export const PRIORITIES = [
  { code: 'price', label: 'Price' },
  { code: 'taste', label: 'Taste' },
  { code: 'filling', label: 'Filling portion' },
  { code: 'speed', label: 'Quick to get' },
  { code: 'light', label: 'Light, not oily' },
  { code: 'healthy', label: 'Healthy' },
  { code: 'protein', label: 'High protein' },
  { code: 'home_style', label: 'Home-style' },
  { code: 'variety', label: 'Variety' },
  { code: 'hygiene', label: 'Hygiene' },
  { code: 'consistency', label: 'Same quality every time' },
] as const satisfies readonly Option[];
export const MAX_PRIORITIES = 3;

export const BUDGET = { min: 60, max: 400, step: 10, start: 230 } as const;
export const budgetLabel = (n: number) => (n >= BUDGET.max ? `₹${BUDGET.max}+` : `₹${n}`);

export const LIMITS = { areaOther: 40, dish: 80, annoyance: 280, utm: 100 } as const;

/** Under this many seconds a response is kept but flagged, so analysis can drop speed-runners. */
export const FAST_SECONDS = { full: 25, short: 15 } as const;

// ── Flow
export type QuestionId = 'you' | 'where' | 'week' | 'last' | 'timing' | 'felt' | 'annoy' | 'pain' | 'trigger' | 'wants';
export const FULL_PATH: QuestionId[] = ['you', 'where', 'week', 'last', 'timing', 'felt', 'annoy', 'pain', 'wants'];
/** For people with no lunch from outside home last week. */
export const SHORT_PATH: QuestionId[] = ['you', 'where', 'week', 'trigger', 'wants'];

/** Groups used for "people like you" comparisons. Hybrid counts as office. */
export const roleGroupLabel = (role: string | null) =>
  ({ student: 'Students', office: 'Office-goers', hybrid: 'Office-goers', wfh: 'People working from home', other: 'People like you' })[role ?? ''] ?? 'People like you';
