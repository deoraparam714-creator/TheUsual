/**
 * The form is shown as quick "story" slides: one small question per screen, mostly one tap each.
 * Slides map onto the same answers, codes and database columns as before (see lib/questions.ts).
 */
import { isShortPath, outsideCount, weekComplete, type Answers } from './answers';

export type SlideId = 'role' | 'about' | 'area' | 'diet' | 'week' | 'dish' | 'receipt' | 'timing' | 'felt' | 'annoy' | 'pain' | 'trigger' | 'wants' | 'budget';

export const FULL_SLIDES: SlideId[] = ['role', 'about', 'area', 'diet', 'week', 'dish', 'receipt', 'timing', 'felt', 'annoy', 'pain', 'wants', 'budget'];
/** For people with no lunch from outside home last week: the questions about buying lunch are skipped. */
export const SHORT_SLIDES: SlideId[] = ['role', 'about', 'area', 'diet', 'week', 'trigger', 'wants', 'budget'];

export const slidesFor = (a: Answers) => (isShortPath(a) ? SHORT_SLIDES : FULL_SLIDES);

/** Each part of the form has its own background tint, so moving through it feels like moving through a day. */
export type Section = 'you' | 'week' | 'lunch' | 'wish';
export const SECTION: Record<SlideId, Section> = {
  role: 'you',
  about: 'you',
  area: 'you',
  diet: 'you',
  week: 'week',
  dish: 'lunch',
  receipt: 'lunch',
  timing: 'lunch',
  felt: 'lunch',
  annoy: 'lunch',
  pain: 'lunch',
  trigger: 'wish',
  wants: 'wish',
  budget: 'wish',
};
export const SECTION_LABEL: Record<Section, string> = { you: 'About you', week: 'Last week', lunch: 'Your last lunch out', wish: 'Your wishlist' };
export const SECTION_BG: Record<Section, string> = { you: '#fbe9c2', week: '#dfe7d6', lunch: '#fbe2d8', wish: '#e6e1f3' };

/** Whether the slide has everything it needs to move on. */
export function slideDone(id: SlideId, a: Answers): boolean {
  switch (id) {
    case 'role':
      return !!a.role;
    case 'about':
      return !!(a.age_group && a.living);
    case 'area':
      return !!a.area && (a.area !== 'other' || a.area_other.trim().length > 0);
    case 'diet':
      return !!a.diet;
    case 'week':
      return weekComplete(a);
    case 'dish':
      return a.last_dish.trim().length >= 2;
    case 'receipt':
      return !!(a.last_price && a.last_channel);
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
      return a.priorities.length > 0;
    case 'budget':
      return a.budget_max !== null;
  }
}

/** A friendly line after the week is filled in, which also explains what comes next. */
export function weekLine(a: Answers): string {
  const n = outsideCount(a.week);
  if (n === 0) return 'All home food or skipped. Just a few more taps.';
  if (n === 5) return 'All five lunches from outside home. Let’s talk about those.';
  return `${n} of 5 lunches from outside home. Let’s talk about those.`;
}
