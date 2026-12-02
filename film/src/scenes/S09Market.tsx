import React, { useMemo } from 'react';
import { useCurrentFrame } from 'remotion';
import { C, EASE } from '../brand/tokens';
import { Count, Eyebrow, Reveal } from '../components/primitives';
import { Scene } from '../components/Scene';
import { abs, caps, display, sans } from '../components/type';
import { lerp, prog, rand } from '../lib/anim';
import { sceneClock } from '../lib/timing';

const t = sceneClock('s09');

// 4,000 people as 80 x 50 dots.
const COLS = 80;
const ROWS = 50;
const FIELD = { x: 980, y: 290, w: 820, h: 500 };
const SX = FIELD.w / (COLS - 1);
const SY = FIELD.h / (ROWS - 1);

const Tag: React.FC<{ children: string; strong?: boolean }> = ({ children, strong }) => (
  <span
    style={{
      ...caps(19, strong ? C.espresso : C.toast),
      letterSpacing: '0.14em',
      padding: '5px 10px',
      borderRadius: 6,
      border: strong ? 'none' : `1.5px solid ${C.bean}`,
      background: strong ? C.lime : 'transparent',
      marginLeft: 14,
      whiteSpace: 'nowrap',
    }}
  >
    {children}
  </span>
);

/** A walkable catchment drawn as people: 4,000 → 400 → 120 → ~30 lunches a day. */
export const S09Market: React.FC = () => {
  const frame = useCurrentFrame();
  const a = t.at('s09a');
  const trial = t.word('s09b', 'one in ten');
  const regular = t.word('s09b', 'three in ten');
  const orders = t.word('s09b', 'thirty orders');
  const twice = t.word('s09b', 'twice');
  const c = t.at('s09c');

  const rank = useMemo(() => {
    const idx = Array.from({ length: COLS * ROWS }, (_, i) => i);
    const r = idx.map((i) => rand(i * 7 + 3));
    idx.sort((p, q) => r[p] - r[q]);
    const out = new Array<number>(COLS * ROWS);
    idx.forEach((cell, k) => (out[cell] = k));
    return out;
  }, []);

  const fieldIn = (i: number, j: number) => prog(frame, a + 6 + (i + j) * 0.35, 14);
  const trialP = (k: number) => prog(frame, trial + (k / 400) * 20, 10);
  const regP = (k: number) => prog(frame, regular + (k / 120) * 16, 12);
  const merge = prog(frame, orders, 32, EASE.inOut);
  const dimRest = prog(frame, orders - 4, 20);
  const target = (k: number) => {
    const n = Math.floor(k / 4);
    return { x: FIELD.x + 240 + (n % 10) * 44, y: FIELD.y + 200 + Math.floor(n / 10) * 50 };
  };

  const rows = [
    { at: a + 8, n: 4000, label: 'reachable people · building, Mesa, WeWork', tag: 'Estimate · to verify' },
    { at: trial, n: 400, label: 'try us (10%)', tag: 'Target' },
    { at: regular, n: 120, label: 'become regulars (30%)', tag: 'Target' },
    { at: orders, n: 30, label: 'orders a day (1.5 a week each)', tag: 'Modeled', lime: true },
  ];

  return (
    <Scene bg={C.espresso} enter={{ type: 'wipe', dur: 24 }}>
      <Eyebrow x={120} y={112} n="07" text="How big? How we grow" at={8} color={C.toast} />
      <div style={abs(120, 160, 1680)}>
        <Reveal at={a} dur={26}>
          <div style={display(72, C.milk)}>One walkable catchment can fill a kitchen.</div>
        </Reveal>
      </div>

      {rows.map((r, i) => {
        const p = prog(frame, r.at, 22);
        return (
          <div key={r.n} style={{ ...abs(120, 290 + i * 132, 820), opacity: p, transform: `translateY(${(1 - p) * 16}px)`, whiteSpace: 'nowrap' }}>
            <span style={display(80, r.lime ? C.lime : C.milk)}>
              {r.n === 30 ? '~' : ''}
              <Count to={r.n} at={r.at} dur={28} />
            </span>
            <div style={{ display: 'flex', alignItems: 'center', marginTop: 2 }}>
              <span style={sans(26, C.toast)}>{r.label}</span>
              <Tag strong={r.lime}>{r.tag}</Tag>
            </div>
          </div>
        );
      })}

      <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0 }}>
        {Array.from({ length: COLS * ROWS }, (_, cell) => {
          const i = cell % COLS;
          const j = Math.floor(cell / COLS);
          const k = rank[cell];
          const appear = fieldIn(i, j);
          if (appear <= 0) return null;
          let x = FIELD.x + i * SX;
          let y = FIELD.y + j * SY;
          let r = 2.6;
          let fill: string = C.crema;
          let o = 0.55 * appear;
          if (k < 400) {
            const p = trialP(k);
            fill = p > 0.5 ? C.milk : C.crema;
            o = lerp(p, o, 1);
            r = lerp(p, 2.6, 3.2);
          }
          if (k < 120) {
            const p = regP(k);
            if (p > 0) {
              fill = C.lime;
              r = lerp(p, r, 4);
            }
            if (merge > 0) {
              const tg = target(k);
              const m = EASE.inOut(Math.max(0, Math.min(1, merge * 1.25 - (k % 30) / 120)));
              x = lerp(m, x, tg.x);
              y = lerp(m, y, tg.y);
              r = lerp(m, r, 11);
            }
          } else {
            o *= lerp(dimRest, 1, 0.25);
          }
          return <circle key={cell} cx={x} cy={y} r={r} fill={fill} opacity={o} />;
        })}
      </svg>
      <div style={{ ...abs(FIELD.x + 240, FIELD.y + 360, 520), opacity: prog(frame, twice, 18) }}>
        <div style={display(34, C.lime, 700)}>≈ 30 a day = 2× break-even</div>
        <div style={sans(22, C.toast)}>120 regulars × 1.5 orders a week ÷ 6 days; kitchen breaks even at 15</div>
      </div>

      <div style={abs(120, 860, 1680)}>
        <Reveal at={c} dur={26}>
          <div style={display(60, C.milk)}>
            Then we repeat it, with office kiosks in year two<span style={{ color: C.lime }}>.</span>
          </div>
        </Reveal>
      </div>
    </Scene>
  );
};
