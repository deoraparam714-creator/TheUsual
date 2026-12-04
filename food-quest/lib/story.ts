/**
 * The story layer: chapters of a weekday, the in-game clock, villain names and end-card archetypes.
 * Purely presentational. Stored answers use the codes in questions.ts and never change with the story.
 */
import { FULL_PATH, SHORT_PATH, type QuestionId } from './questions';

export type SceneId = 'morning' | 'rewind' | 'lunch' | 'after' | 'evening';
export type Step = QuestionId | `scene:${SceneId}`;

export type Scene = {
  chapter: string;
  title: string;
  line: string;
  clock: string;
  /** Sky gradient, top to bottom. */
  sky: [string, string];
  /** 0 = sunrise (left), 0.5 = noon (top), 1 = sunset (right). null = rewind (no sun). */
  sun: number | null;
};

export const SCENES: Record<SceneId, Scene> = {
  morning: { chapter: 'Chapter 1', title: 'Morning', line: 'A new weekday in Bengaluru. First, let’s meet you.', clock: '8:30 AM', sky: ['#ffd2b0', '#f6f0e4'], sun: 0.12 },
  rewind: { chapter: 'Chapter 2', title: 'The rewind', line: 'Let’s go back to last week, Monday to Friday.', clock: 'Last week', sky: ['#d9d3f2', '#f6f0e4'], sun: null },
  lunch: { chapter: 'Chapter 3', title: 'Lunch hour', line: 'It’s 1 PM and your stomach is calling. What usually happens next?', clock: '1:00 PM', sky: ['#ffe7a3', '#f6f0e4'], sun: 0.5 },
  after: { chapter: 'Chapter 4', title: 'After lunch', line: 'Back at your desk. How did lunch really go?', clock: '2:30 PM', sky: ['#ffd38a', '#f6f0e4'], sun: 0.68 },
  evening: { chapter: 'Final chapter', title: 'The wishlist', line: 'The day’s done. Now tell us what you look for in a weekday lunch.', clock: '7:00 PM', sky: ['#f6b48f', '#f6f0e4'], sun: 0.96 },
};

/** Which scene opens before a question (if any). */
const SCENE_BEFORE: Partial<Record<QuestionId, SceneId>> = { you: 'morning', week: 'rewind', last: 'lunch', felt: 'after', wants: 'evening' };

export function stepsFor(path: QuestionId[]): Step[] {
  return path.flatMap((q) => (SCENE_BEFORE[q] ? [`scene:${SCENE_BEFORE[q]}` as Step, q] : [q]));
}
export const FULL_STEPS = stepsFor(FULL_PATH);
export const SHORT_STEPS = stepsFor(SHORT_PATH);
export const isScene = (s: string): s is `scene:${SceneId}` => s.startsWith('scene:');

/** The in-game clock shown in the header on each question. */
export const CLOCK: Record<QuestionId, { time: string; sun: number | null }> = {
  you: { time: '8:30 AM', sun: 0.12 },
  where: { time: '8:45 AM', sun: 0.15 },
  week: { time: 'Last week', sun: null },
  last: { time: '1:00 PM', sun: 0.5 },
  timing: { time: '1:10 PM', sun: 0.52 },
  felt: { time: '2:30 PM', sun: 0.68 },
  annoy: { time: '2:45 PM', sun: 0.7 },
  pain: { time: '3:00 PM', sun: 0.72 },
  trigger: { time: '1:00 PM', sun: 0.5 },
  wants: { time: '7:00 PM', sun: 0.96 },
};

/** Equally dramatic names for every pain, so none sounds more "right" than another. */
export const VILLAINS: Record<string, { name: string; color: string }> = {
  too_expensive: { name: 'The Wallet Drainer', color: '#f2b544' },
  oily_heavy: { name: 'The Grease Monster', color: '#e8a33f' },
  small_portions: { name: 'The Tiny Portion', color: '#9cc58a' },
  slow: { name: 'The Endless Wait', color: '#8fb3e0' },
  same_options: { name: 'The Same-Old Loop', color: '#c6a6e8' },
  not_proper: { name: 'The Snack Imposter', color: '#e88f7a' },
  unhealthy: { name: 'The Junk Trap', color: '#e85d3f' },
  hygiene: { name: 'The Mystery Kitchen', color: '#7fc9b8' },
  inconsistent: { name: 'The Mood Swinger', color: '#f4a6c0' },
  nothing: { name: 'No villain here', color: '#dfe7d6' },
};

/** A playful, non-judgemental title for the end card, based only on last week's lunches. */
export function archetype(week: (string | null)[]): { title: string; line: string } {
  const count = (c: string) => week.filter((d) => d === c).length;
  const skipped = count('skipped');
  const outside = week.filter((d) => d && d !== 'home' && d !== 'skipped').length;
  if (skipped >= 3) return { title: 'The Lunch Skipper', line: 'Lunch? Never heard of it.' };
  if (outside === 0) return { title: 'The Home Loyalist', line: 'Home food, all week long.' };
  const top = (['app', 'canteen', 'out', 'mess'] as const).find((c) => count(c) >= 3);
  if (top === 'app') return { title: 'The Delivery Regular', line: 'Your delivery app knows your order by heart.' };
  if (top === 'canteen') return { title: 'The Canteen Regular', line: 'The canteen queue is your daily ritual.' };
  if (top === 'out') return { title: 'The Street Explorer', line: 'Always out, always hunting for the next spot.' };
  if (top === 'mess') return { title: 'The Mess Veteran', line: 'Same table, same time, every day.' };
  if (count('home') >= 3) return { title: 'The Home Loyalist', line: 'Mostly home food, with the odd detour.' };
  return { title: 'The Mix-and-Matcher', line: 'A little bit of everything, every week.' };
}

/** Buddy mood shown for each feeling on the "after lunch" screen. */
export const FELT_MOOD: Record<string, Mood> = {
  satisfied: 'content',
  heavy: 'sleepy',
  still_hungry: 'hungry',
  overpaid: 'shocked',
  unhealthy: 'queasy',
  meh: 'meh',
};

export type Mood = 'happy' | 'content' | 'sleepy' | 'hungry' | 'shocked' | 'queasy' | 'meh' | 'thinking' | 'excited';

export { FULL_PATH, SHORT_PATH };
