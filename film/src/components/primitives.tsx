import React from 'react';
import { AbsoluteFill, Img, staticFile, useCurrentFrame } from 'remotion';
import { C, EASE, FONT, TYPE } from '../brand/tokens';
import { inr, lerp, prog, tween } from '../lib/anim';

type Pos = { x?: number; y?: number; w?: number };

const abs = ({ x, y, w }: Pos): React.CSSProperties => ({
  position: 'absolute',
  left: x,
  top: y,
  width: w,
});

/**
 * Masked line reveal: the content rises into a clipping box and settles.
 * `out` (frame) sends it up and out of the same mask.
 */
export const Reveal: React.FC<{
  at: number;
  dur?: number;
  out?: number;
  outDur?: number;
  children: React.ReactNode;
  style?: React.CSSProperties;
  inline?: boolean;
  from?: 'below' | 'above';
}> = ({ at, dur = 24, out, outDur = 16, children, style, inline, from = 'below' }) => {
  const frame = useCurrentFrame();
  const p = prog(frame, at, dur);
  const q = out === undefined ? 0 : prog(frame, out, outDur, EASE.in);
  const dir = from === 'below' ? 1 : -1;
  const y = (1 - p) * 105 * dir - q * 105;
  return (
    <span
      style={{
        display: inline ? 'inline-block' : 'block',
        overflow: 'hidden',
        paddingBottom: '0.12em',
        marginBottom: '-0.12em',
        verticalAlign: 'top',
        ...style,
      }}
    >
      <span style={{ display: 'block', transform: `translateY(${y}%)`, opacity: Math.min(1, p * 1.6) * (1 - q) }}>
        {children}
      </span>
    </span>
  );
};

/** Word-by-word masked reveal. Wrap a word in `*stars*` to set it in the serif italic. */
export const Words: React.FC<{
  text: string;
  at: number;
  stagger?: number;
  dur?: number;
  out?: number;
  style?: React.CSSProperties;
  accent?: React.CSSProperties;
  dotColor?: string;
}> = ({ text, at, stagger = 3, dur = 22, out, style, accent, dotColor }) => {
  const words = text.split(' ');
  const hasDot = dotColor && text.endsWith('.');
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', columnGap: '0.24em', ...style }}>
      {words.map((w, i) => {
        const isAccent = w.startsWith('*');
        let word = w.replace(/\*/g, '');
        const last = i === words.length - 1;
        if (last && hasDot) word = word.slice(0, -1);
        return (
          <Reveal key={i} at={at + i * stagger} dur={dur} out={out === undefined ? undefined : out + i} inline>
            <span style={isAccent ? { fontFamily: FONT.serif, fontStyle: 'italic', fontWeight: 400, letterSpacing: 0, ...accent } : undefined}>
              {word}
              {last && hasDot ? <span style={{ color: dotColor }}>.</span> : null}
            </span>
          </Reveal>
        );
      })}
    </div>
  );
};

/** Small tracked label with a lime lead dot: "04 · How it works". */
export const Eyebrow: React.FC<Pos & { n: string; text: string; at: number; color?: string; out?: number }> = ({
  n,
  text,
  at,
  color = C.grind,
  out,
  ...pos
}) => {
  const frame = useCurrentFrame();
  const o = prog(frame, at, 18) * (out === undefined ? 1 : 1 - prog(frame, out, 12, EASE.in));
  return (
    <div
      style={{
        ...abs(pos),
        display: 'flex',
        alignItems: 'center',
        gap: 14,
        fontFamily: FONT.sans,
        fontWeight: 600,
        fontSize: TYPE.label,
        letterSpacing: '0.2em',
        textTransform: 'uppercase',
        color,
        opacity: o,
      }}
    >
      <span
        style={{
          width: 12,
          height: 12,
          borderRadius: 6,
          background: C.lime,
          transform: `scale(${prog(frame, at + 4, 16)})`,
        }}
      />
      <span style={{ transform: `translateX(${tween(frame, at, 22, -12, 0)}px)` }}>
        {n} · {text}
      </span>
    </div>
  );
};

/** Qualifier text. Small, but always legible (22 px+, high contrast). */
export const Foot: React.FC<Pos & { at: number; out?: number; color?: string; children: React.ReactNode; size?: number; align?: 'left' | 'right' | 'center' }> = ({
  at,
  out,
  color = C.grind,
  children,
  size = TYPE.foot,
  align = 'left',
  ...pos
}) => {
  const frame = useCurrentFrame();
  const o = prog(frame, at, 16) * (out === undefined ? 1 : 1 - prog(frame, out, 12, EASE.in));
  return (
    <div
      style={{
        ...abs(pos),
        fontFamily: FONT.sans,
        fontWeight: 500,
        fontSize: size,
        lineHeight: 1.4,
        color,
        opacity: o,
        textAlign: align,
      }}
    >
      {children}
    </div>
  );
};

/** Frame-accurate count-up. */
export const Count: React.FC<{
  to: number;
  at: number;
  dur?: number;
  from?: number;
  decimals?: number;
  format?: (n: number) => string;
}> = ({ to, at, dur = 36, from = 0, decimals = 0, format }) => {
  const frame = useCurrentFrame();
  const v = lerp(prog(frame, at, dur, EASE.data), from, to);
  const s = format ? format(v) : decimals ? v.toFixed(decimals) : inr(v);
  return <span style={{ fontVariantNumeric: 'tabular-nums' }}>{s}</span>;
};

/**
 * Editorial photograph in a mask. The mask opens from one side while the image
 * settles from a slight push-in; it never distorts the photograph (cover crop only).
 */
export const Photo: React.FC<{
  src: string;
  x: number;
  y: number;
  w: number;
  h: number;
  at: number;
  out?: number;
  dir?: 'up' | 'left' | 'right' | 'down';
  focus?: string;
  radius?: number;
  drift?: number;
  caption?: string;
  captionColor?: string;
}> = ({ src, x, y, w, h, at, out, dir = 'up', focus = '50% 50%', radius = 6, drift = 0.06, caption, captionColor = C.grind }) => {
  const frame = useCurrentFrame();
  const p = prog(frame, at, 34, EASE.out);
  const q = out === undefined ? 0 : prog(frame, out, 18, EASE.in);
  const open = (1 - p) * 100;
  const inset =
    dir === 'up'
      ? `${open}% 0 0 0`
      : dir === 'down'
        ? `0 0 ${open}% 0`
        : dir === 'left'
          ? `0 ${open}% 0 0`
          : `0 0 0 ${open}%`;
  const scale = 1 + drift * (1 - prog(frame, at, 240, EASE.out)) + 0.04 * (1 - p);
  return (
    <div style={{ position: 'absolute', left: x, top: y, width: w, height: h, opacity: 1 - q }}>
      <div
        style={{
          position: 'absolute',
          inset: 0,
          overflow: 'hidden',
          borderRadius: radius,
          clipPath: `inset(${inset} round ${radius}px)`,
          background: C.canvas,
        }}
      >
        <Img
          src={staticFile(src)}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            objectPosition: focus,
            transform: `scale(${scale})`,
            transformOrigin: focus,
          }}
        />
      </div>
      {caption ? (
        <div
          style={{
            position: 'absolute',
            top: h + 12,
            left: 0,
            width: w,
            fontFamily: FONT.sans,
            fontSize: 20,
            fontWeight: 500,
            color: captionColor,
            opacity: prog(frame, at + 16, 16),
          }}
        >
          {caption}
        </div>
      ) : null}
    </div>
  );
};

/** The lime full stop, used as a pointer, a marker and a transition origin. */
export const Dot: React.FC<{ x: number; y: number; r: number; scale?: number; color?: string; opacity?: number }> = ({
  x,
  y,
  r,
  scale = 1,
  color = C.lime,
  opacity = 1,
}) => (
  <div
    style={{
      position: 'absolute',
      left: x - r,
      top: y - r,
      width: r * 2,
      height: r * 2,
      borderRadius: r,
      background: color,
      transform: `scale(${scale})`,
      opacity,
    }}
  />
);

/** Brand tally (four strokes and a lime slash). `p` draws it 0..1. */
export const Tally: React.FC<{ size: number; p: number; color?: string; style?: React.CSSProperties }> = ({ size, p, color = C.milk, style }) => {
  const strokes = [20, 46, 72, 98];
  const seg = (i: number) => Math.max(0, Math.min(1, p * 5 - i));
  return (
    <svg width={size} height={size} viewBox="0 0 120 120" fill="none" strokeLinecap="round" style={style}>
      {strokes.map((x, i) => (
        <line key={x} x1={x} y1={14} x2={x} y2={106} stroke={color} strokeWidth={11} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - EASE.out(seg(i))} />
      ))}
      <line x1={6} y1={84} x2={114} y2={36} stroke={C.lime} strokeWidth={11} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - EASE.out(seg(4))} />
    </svg>
  );
};

/** Background colour fill. */
export const Bg: React.FC<{ color: string }> = ({ color }) => <AbsoluteFill style={{ background: color }} />;
