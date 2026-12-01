import React from 'react';
import { C } from './tokens';
import { type LogoArt, MARK, ONELINE, STACKED } from './logo-paths';

export type LogoVariant = 'stacked' | 'oneline' | 'mark';
export const LOGO_ART: Record<LogoVariant, LogoArt> = { stacked: STACKED, oneline: ONELINE, mark: MARK };

type Props = {
  variant?: LogoVariant;
  width: number;
  color?: string;
  /** 0..1 left-to-right wipe of the letters (the dot is controlled separately). */
  letters?: number;
  /** Scale of the lime dot, 0..1+. */
  dot?: number;
  style?: React.CSSProperties;
};

/**
 * the usual. wordmark from the official vector artwork. The letters are never retyped;
 * the lime full stop is drawn as its own circle so it can lead the animation.
 */
export const Logo: React.FC<Props> = ({ variant = 'stacked', width, color = C.espresso, letters = 1, dot = 1, style }) => {
  const art = LOGO_ART[variant];
  const h = (width * art.h) / art.w;
  const id = `wipe-${variant}-${Math.round(width)}`;
  return (
    <svg width={width} height={h} viewBox={`0 0 ${art.w} ${art.h}`} style={{ overflow: 'visible', ...style }}>
      <defs>
        <clipPath id={id}>
          <rect x={0} y={-20} width={art.w * letters} height={art.h + 40} />
        </clipPath>
      </defs>
      <g fill={color} clipPath={`url(#${id})`}>
        {art.paths.map((d, i) => (
          <path key={i} d={d} />
        ))}
      </g>
      <circle cx={art.dot.cx} cy={art.dot.cy} r={art.dot.r * dot} fill={C.lime} />
    </svg>
  );
};

/** Where the lime dot's centre lands, for a logo of `width` placed at (x, y). */
export const logoDotAt = (variant: LogoVariant, width: number, x: number, y: number) => {
  const art = LOGO_ART[variant];
  const k = width / art.w;
  return { x: x + art.dot.cx * k, y: y + art.dot.cy * k, r: art.dot.r * k };
};
