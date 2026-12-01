import { interpolate, type EasingFunction } from 'remotion';
import { EASE } from '../brand/tokens';

const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

/** 0..1 progress of an animation that starts at `start` and lasts `dur` frames. */
export const prog = (frame: number, start: number, dur: number, easing: EasingFunction = EASE.out) =>
  dur <= 0 ? (frame >= start ? 1 : 0) : interpolate(frame, [start, start + dur], [0, 1], { ...clamp, easing });

/** Map progress onto a range. */
export const lerp = (p: number, a: number, b: number) => a + (b - a) * p;

/** Value that eases from a to b between start and start+dur. */
export const tween = (frame: number, start: number, dur: number, a: number, b: number, easing: EasingFunction = EASE.out) =>
  lerp(prog(frame, start, dur, easing), a, b);

/** Visible window: fades in at `inAt`, out at `outAt` (both optional). Returns opacity. */
export const windowed = (frame: number, inAt: number, outAt = Infinity, inDur = 14, outDur = 12) =>
  Math.min(prog(frame, inAt, inDur), 1 - prog(frame, outAt, outDur, EASE.in));

/** Indian digit grouping: 24500 -> 24,500; 100000 -> 1,00,000. */
export const inr = (n: number) => {
  const s = Math.round(n).toString();
  if (s.length <= 3) return s;
  const last3 = s.slice(-3);
  const rest = s.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',');
  return `${rest},${last3}`;
};

/** Deterministic pseudo-random in [0,1) for a given integer seed. */
export const rand = (seed: number) => {
  let t = (seed + 0x6d2b79f5) | 0;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
