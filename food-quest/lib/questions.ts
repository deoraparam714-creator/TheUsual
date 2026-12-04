// Single source of truth for the research instrument. The UI renders from it and the server validates against it.
// Codes (left) are what gets stored in the database; labels (right) are what respondents see.
// Changing a code changes the data: bump SURVEY_VERSION when you do.

export const SURVEY_VERSION = '2026-12-v1';

export type Option = { code: string; label: string; hint?: string };

const opts = <const T extends readonly (readonly [string, string])[]>(list: T) =>
  list.map(([code, label]) => ({ code, label })) as { code: T[number][0]; label: string }[];

export const AGE_GROUPS = opts([
  ['under_18', 'Under 18'],
  ['18_21', '18–21'],
  ['22_25', '22–25'],
  ['26_30', '26–30'],
  ['31_40', '31–40'],
  ['above_40', 'Above 40'],
] as const);

export const OCCUPATIONS = opts([
  ['college_student', 'College student'],
  ['working_professional', 'Working professional'],
  ['freelancer', 'Freelancer'],
  ['entrepreneur', 'Entrepreneur / Business owner'],
  ['other', 'Other'],
] as const);

export const NEIGHBOURHOOD_SUGGESTIONS = [
  'Koramangala',
  'HSR Layout',
  'BTM Layout',
  'Indiranagar',
  'Whitefield',
  'Marathahalli',
  'Electronic City',
  'Bellandur',
  'Jayanagar',
  'JP Nagar',
  'MG Road',
];

/** Wider list used only for type-ahead. Respondents can always type anything. */
export const NEIGHBOURHOOD_AUTOCOMPLETE = [
  ...NEIGHBOURHOOD_SUGGESTIONS,
  'Banashankari',
  'Basavanagudi',
  'Bannerghatta Road',
  'Brookefield',
  'Domlur',
  'Ejipura',
  'Frazer Town',
  'Hebbal',
  'Hennur',
  'Jakkur',
  'Kalyan Nagar',
  'Kammanahalli',
  'Kengeri',
  'KR Puram',
  'Mahadevapura',
  'Malleshwaram',
  'Manyata Tech Park',
  'Mathikere',
  'Nagawara',
  'Rajajinagar',
  'RR Nagar',
  'RT Nagar',
  'Sadashivanagar',
  'Sarjapur Road',
  'Shivajinagar',
  'Ulsoor',
  'Vasanth Nagar',
  'Vijayanagar',
  'Yelahanka',
  'Yeshwanthpur',
];

export const LIVING_SITUATIONS = opts([
  ['with_family', 'Living with family'],
  ['pg_hostel', 'PG / Hostel'],
  ['shared_apartment', 'Shared apartment with friends'],
  ['alone', 'Living alone'],
  ['other', 'Other'],
] as const);

export const DIETARY_PREFERENCES = opts([
  ['pure_veg', 'Pure vegetarian'],
  ['veg_eggs', 'Vegetarian + eggs'],
  ['non_veg', 'Non-vegetarian'],
  ['vegan', 'Vegan'],
  ['no_fixed', 'No fixed preference'],
  ['other', 'Other'],
] as const);

export const MEAL_SOURCES = opts([
  ['home_cooked', 'Home-cooked meals'],
  ['pg_mess', 'PG / Hostel mess'],
  ['canteen', 'Office / College canteen'],
  ['tiffin', 'Tiffin or meal subscription service'],
  ['restaurant_qsr', 'Local restaurants / QSRs'],
  ['delivery_apps', 'Swiggy / Zomato'],
  ['street_food', 'Street food / Local vendors'],
  ['skip_irregular', 'I often skip meals or eat irregularly'],
] as const);
/** Shown last, never shuffled. */
export const MEAL_SOURCES_PINNED = ['skip_irregular'];

export const PURCHASE_FREQUENCIES = [
  { code: '0', label: '0 times', plates: 0 },
  { code: '1_2', label: '1–2 times', plates: 2 },
  { code: '3_4', label: '3–4 times', plates: 4 },
  { code: '5_6', label: '5–6 times', plates: 6 },
  { code: 'daily', label: 'Every day or almost every day', plates: 7 },
] as const;

export const LATEST_MEAL_SOURCES = opts([
  ['restaurant_qsr', 'Restaurant / QSR'],
  ['delivery_apps', 'Swiggy / Zomato'],
  ['street_vendor', 'Street vendor'],
  ['canteen', 'Office / College canteen'],
  ['tiffin', 'Tiffin service'],
  ['pg_mess', 'PG / Hostel mess'],
  ['other', 'Other'],
] as const);

export const LATEST_MEAL_PRICES = opts([
  ['below_100', 'Below ₹100'],
  ['100_149', '₹100–149'],
  ['150_199', '₹150–199'],
  ['200_249', '₹200–249'],
  ['250_plus', '₹250 or more'],
  ['free_included', 'Free / Included in a meal plan'],
  ['cannot_remember', 'Cannot remember'],
] as const);

export const MEAL_PRIORITIES = opts([
  ['affordable', 'Affordable pricing'],
  ['taste', 'Taste and flavour'],
  ['portion', 'Portion size / How filling it is'],
  ['convenience', 'Convenience and speed'],
  ['hygiene', 'Hygiene and food quality'],
  ['nutrition', 'Nutrition and health'],
  ['protein', 'High protein content'],
  ['homely', 'Homely taste'],
  ['variety', 'Variety'],
  ['consistency', 'Consistent quality'],
  ['offers', 'Offers and discounts'],
] as const);
export const MAX_PRIORITIES = 3;

export const FRUSTRATIONS = opts([
  ['too_expensive', 'Too expensive for what I get'],
  ['small_portions', 'Small portions / Not filling enough'],
  ['oily_heavy', 'Food is too oily or heavy'],
  ['hard_nutritious', 'Difficult to find nutritious meals'],
  ['hard_protein', 'Difficult to find meals with enough protein'],
  ['not_homely', 'Lack of homely-tasting food'],
  ['inconsistent', 'Inconsistent taste or quality'],
  ['hygiene', 'Hygiene concerns'],
  ['little_variety', 'Too little variety'],
  ['slow_delivery', 'Food takes too long to arrive'],
  ['no_problem', 'I don’t face any major problem'],
  ['something_else', 'Something else'],
] as const);
export const FRUSTRATIONS_PINNED = ['no_problem', 'something_else'];

export const codes = <T extends { code: string }>(list: readonly T[]) => list.map((o) => o.code) as [T['code'], ...T['code'][]];
export const labelOf = (list: readonly { code: string; label: string }[], code?: string | null) => list.find((o) => o.code === code)?.label ?? '';

// ── Levels and screens

export type QuestionId = 'q1' | 'q2' | 'q3' | 'q4' | 'q5' | 'q6' | 'q7' | 'q8' | 'q9' | 'q10' | 'q11';

export const LEVELS = [
  { n: 1, name: 'Your Food DNA', blurb: 'Who you are, where you are', token: 'coffee', tokenName: 'Filter Kaapi', questions: ['q1', 'q2', 'q3', 'q4', 'q5'] as QuestionId[] },
  { n: 2, name: 'The Daily Grind', blurb: 'How your weekday meals happen', token: 'tiffin', tokenName: 'Steel Tiffin', questions: ['q6', 'q7', 'q8', 'q9'] as QuestionId[] },
  { n: 3, name: 'The Food Boss', blurb: 'What actually goes wrong', token: 'dosa', tokenName: 'Golden Dosa', questions: ['q10', 'q11'] as QuestionId[] },
] as const;

export const QUESTION_ORDER: QuestionId[] = LEVELS.flatMap((l) => l.questions);
export const TOTAL_QUESTIONS = QUESTION_ORDER.length;

export const levelOf = (q: QuestionId) => LEVELS.find((l) => l.questions.includes(q))!;

/** XP is the same for every answer: no choice is worth more than another. */
export const XP_PER_ANSWER = 10;
export const XP_PER_LEVEL = 25;
export const XP_STORY_BONUS = 40;
export const STORY_BONUS_MIN_CHARS = 60;
