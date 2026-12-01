import type React from 'react';
import { FONT } from '../brand/tokens';

export const display = (size: number, color: string, weight: 700 | 800 = 800): React.CSSProperties => ({
  fontFamily: FONT.display,
  fontWeight: weight,
  fontSize: size,
  lineHeight: 1.02,
  letterSpacing: '-0.028em',
  color,
});

export const serif = (size: number, color: string): React.CSSProperties => ({
  fontFamily: FONT.serif,
  fontStyle: 'italic',
  fontWeight: 400,
  fontSize: size,
  lineHeight: 1.1,
  letterSpacing: '-0.005em',
  color,
});

export const sans = (size: number, color: string, weight: 400 | 500 | 600 | 700 = 500): React.CSSProperties => ({
  fontFamily: FONT.sans,
  fontWeight: weight,
  fontSize: size,
  lineHeight: 1.35,
  letterSpacing: '-0.005em',
  color,
});

export const caps = (size: number, color: string): React.CSSProperties => ({
  fontFamily: FONT.sans,
  fontWeight: 600,
  fontSize: size,
  letterSpacing: '0.18em',
  textTransform: 'uppercase',
  color,
});

export const abs = (x: number, y: number, w?: number): React.CSSProperties => ({ position: 'absolute', left: x, top: y, width: w });
