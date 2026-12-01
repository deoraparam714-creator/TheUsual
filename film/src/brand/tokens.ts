import { Easing } from 'remotion';

/** Brand Guidelines 1.0 palette. Lime is an accent: a dot, a bar, a tick. Never text on milk. */
export const C = {
  milk: '#F5F1EA',
  espresso: '#1C1A17',
  toast: '#E8D7BD',
  lime: '#C5DC00',
  foam: '#FBF8F3',
  grind: '#6E655E',
  canvas: '#EDE4D3',
  // Derived neutrals for data graphics on espresso.
  roast: '#3A342E',
  bean: '#564D45',
  crema: '#8F8378',
} as const;

export const FONT = {
  display: "'Bricolage Grotesque', 'Inter', sans-serif",
  serif: "'Instrument Serif', Georgia, serif", // words only: this face has no ₹ glyph
  sans: "'Inter', sans-serif",
  hand: "'Caveat', cursive",
} as const;

export const W = 1920;
export const H = 1080;

/** 12-column grid, 120 px outer margins, 24 px gutters. */
export const GRID = {
  margin: 120,
  gutter: 24,
  cols: 12,
  get col() {
    return (W - this.margin * 2 - this.gutter * (this.cols - 1)) / this.cols;
  },
  /** x position of the left edge of column n (0-based). */
  x(n: number) {
    return this.margin + n * (this.col + this.gutter);
  },
  /** width spanning k columns. */
  span(k: number) {
    return k * this.col + (k - 1) * this.gutter;
  },
  top: 120,
};

/** Type scale at 1080p. Footnotes never go below 22 px so qualifiers stay readable. */
export const TYPE = {
  hero: 300,
  xl: 168,
  l: 112,
  m: 84,
  h: 64,
  sub: 40,
  body: 30,
  label: 22,
  foot: 22,
} as const;

export const EASE = {
  /** Entrances: fast start, long settle. */
  out: Easing.bezier(0.16, 1, 0.3, 1),
  /** Moves between two positions. */
  inOut: Easing.bezier(0.65, 0, 0.35, 1),
  /** Exits. */
  in: Easing.bezier(0.55, 0, 0.9, 0.4),
  /** Data growth: steady, then a soft landing. */
  data: Easing.bezier(0.33, 0, 0.15, 1),
} as const;
