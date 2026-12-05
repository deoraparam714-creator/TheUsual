import { describe, expect, it } from 'vitest';
import { emptyAnswers, type Answers } from '@/lib/answers';
import { FULL_SLIDES, SHORT_SLIDES, SECTION, slideDone, slidesFor, weekLine } from '@/lib/slides';

const a = (over: Partial<Answers> = {}): Answers => ({ ...emptyAnswers(), ...over });

describe('slides', () => {
  it('uses the full path until the week shows no lunch from outside', () => {
    expect(slidesFor(a())).toEqual(FULL_SLIDES);
    expect(slidesFor(a({ week: ['home', 'home', 'skipped', 'home', 'home'] }))).toEqual(SHORT_SLIDES);
    expect(slidesFor(a({ week: ['home', 'app', 'home', 'home', 'home'] }))).toEqual(FULL_SLIDES);
  });
  it('every slide has a section', () => {
    for (const s of [...FULL_SLIDES, ...SHORT_SLIDES]) expect(SECTION[s]).toBeTruthy();
  });
  it('knows when each slide is complete', () => {
    expect(slideDone('about', a({ age_group: '22_25' }))).toBe(false);
    expect(slideDone('about', a({ age_group: '22_25', living: 'pg' }))).toBe(true);
    expect(slideDone('area', a({ area: 'other' }))).toBe(false);
    expect(slideDone('area', a({ area: 'other', area_other: 'Yelahanka' }))).toBe(true);
    expect(slideDone('week', a({ week: ['home', 'app', null, 'home', 'home'] }))).toBe(false);
    expect(slideDone('dish', a({ last_dish: ' x ' }))).toBe(false);
    expect(slideDone('dish', a({ last_dish: 'Thali' }))).toBe(true);
    expect(slideDone('receipt', a({ last_price: '150_200' }))).toBe(false);
    expect(slideDone('annoy', a())).toBe(true);
    expect(slideDone('budget', a())).toBe(false);
    expect(slideDone('budget', a({ budget_max: 180 }))).toBe(true);
  });
  it('sums up the week in a friendly line', () => {
    expect(weekLine(a({ week: ['home', 'app', 'out', 'home', 'canteen'] }))).toMatch(/^3 of 5/);
    expect(weekLine(a({ week: ['app', 'app', 'app', 'app', 'app'] }))).toMatch(/All five/);
    expect(weekLine(a({ week: ['home', 'home', 'home', 'home', 'skipped'] }))).toMatch(/home food/);
  });
});
