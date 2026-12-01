import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { Logo } from '../brand/Logo';
import { C, EASE, H, W } from '../brand/tokens';
import { prog } from '../lib/anim';

export type Enter =
  | { type: 'cut' }
  | { type: 'fade'; dur?: number }
  /** Circle mask growing from a point, usually where the previous scene's lime dot was. */
  | { type: 'circle'; x: number; y: number; dur?: number }
  /** Hard-edged wipe rising from the bottom. */
  | { type: 'wipe'; dur?: number };

/** Radius that covers the whole frame from (x, y). */
const coverR = (x: number, y: number) =>
  Math.max(Math.hypot(x, y), Math.hypot(W - x, y), Math.hypot(x, H - y), Math.hypot(W - x, H - y));

export const enterStyle = (enter: Enter, frame: number): React.CSSProperties => {
  switch (enter.type) {
    case 'cut':
      return {};
    case 'fade':
      return { opacity: prog(frame, 0, enter.dur ?? 14, EASE.inOut) };
    case 'circle': {
      const p = prog(frame, 0, enter.dur ?? 26, EASE.inOut);
      if (p >= 1) return {};
      return { clipPath: `circle(${p * coverR(enter.x, enter.y)}px at ${enter.x}px ${enter.y}px)` };
    }
    case 'wipe': {
      const p = prog(frame, 0, enter.dur ?? 22, EASE.inOut);
      if (p >= 1) return {};
      return { clipPath: `inset(${(1 - p) * 100}% 0 0 0)` };
    }
  }
};

export const Scene: React.FC<{
  bg: string;
  enter: Enter;
  children: React.ReactNode;
  corner?: 'dark' | 'light' | false;
  /** Scene length in frames: if set, content clears over the last 12 frames so the next scene can fade in cleanly. */
  clearAt?: number;
}> = ({ bg, enter, children, corner = false, clearAt }) => {
  const frame = useCurrentFrame();
  const clear = clearAt === undefined ? 0 : prog(frame, clearAt - 12, 12, EASE.in);
  return (
    <AbsoluteFill style={{ background: bg, overflow: 'hidden', ...enterStyle(enter, frame) }}>
      <AbsoluteFill style={{ opacity: 1 - clear }}>{children}</AbsoluteFill>
      {corner ? (
        <div style={{ position: 'absolute', right: 120, bottom: 58, opacity: prog(frame, 10, 20) }}>
          <Logo width={92} color={corner === 'dark' ? C.espresso : C.milk} />
        </div>
      ) : null}
    </AbsoluteFill>
  );
};
