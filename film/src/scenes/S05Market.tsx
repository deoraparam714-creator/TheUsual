import React, { useMemo } from 'react';
import { useCurrentFrame } from 'remotion';
import { C, EASE } from '../brand/tokens';
import { Count, Eyebrow, Foot, Reveal } from '../components/primitives';
import { Scene } from '../components/Scene';
import { abs, caps, display, sans } from '../components/type';
import { lerp, prog, rand } from '../lib/anim';
import { sceneClock } from '../lib/timing';
import { TIMELINE } from './handoff';

const t = sceneClock('s05');

// 4,000 people as 80 x 50 dots.
const COLS = 80;
const ROWS = 50;
const FIELD = { x: 980, y: 300, w: 820, h: 520 };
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

/** Top-down context, then a bottom-up funnel drawn as people. */
export const S05Market: React.FC = () => {
  const frame = useCurrentFrame();
  const a = t.at('s05a');
  const b = t.at('s05b');
  const trial = t.word('s05c', 'One in ten');
  const regular = t.word('s05c', 'Three in ten');
  const orders = t.word('s05c', "That's about");
  const d = t.at('s05d');

  // Deterministic order: the first 400 by rank try us, the first 120 of those stay.
  const rank = useMemo(() => {
    const idx = Array.from({ length: COLS * ROWS }, (_, i) => i);
    const r = idx.map((i) => rand(i * 7 + 3));
    idx.sort((p, q) => r[p] - r[q]);
    const out = new Array<number>(COLS * ROWS);
    idx.forEach((cell, k) => (out[cell] = k));
    return out;
  }, []);

  const ctxOut = prog(frame, b - 18, 18, EASE.in);
  const fieldIn = (i: number, j: number) => prog(frame, b + 4 + (i + j) * 0.35, 14);
  const trialP = (k: number) => prog(frame, trial + (k / 400) * 22, 10);
  const regP = (k: number) => prog(frame, regular + (k / 120) * 18, 12);
  const merge = prog(frame, orders, 34, EASE.inOut);
  const dimRest = prog(frame, orders - 4, 20);

  // ~30 orders a day: every four regulars collapse into one order (1.5 orders a week, 6 days).
  const target = (k: number) => {
    const n = Math.floor(k / 4);
    const col = n % 10;
    const row = Math.floor(n / 10);
    return { x: FIELD.x + 230 + col * 44, y: FIELD.y + 190 + row * 50 };
  };

  const rows = [
    { at: b + 6, n: 4000, label: 'reachable people · building, Mesa, WeWork', tag: 'Estimate · to verify' },
    { at: trial, n: 400, label: 'try us (10%)', tag: 'Target' },
    { at: regular, n: 120, label: 'become regulars (30%)', tag: 'Target' },
    { at: orders, n: 30, label: 'orders a day (1.5 a week each)', tag: 'Modeled', lime: true },
  ];

  return (
    <Scene bg={C.espresso} enter={{ type: 'circle', x: TIMELINE.xs[4], y: TIMELINE.y, dur: 28 }}>
      <Eyebrow x={120} y={112} n="04" text="Market opportunity" at={10} color={C.toast} />

      {/* Context, not addressable market. */}
      <div style={{ ...abs(120, 250, 1600), opacity: 1 - ctxOut, transform: `translateY(${-30 * ctxOut}px)` }}>
        <Reveal at={a} dur={26}>
          <div style={display(220, C.milk)}>
            ₹<Count to={24500} at={a} dur={48} /> cr
          </div>
        </Reveal>
        <Reveal at={a + 14} dur={24}>
          <div style={{ ...sans(44, C.toast), marginTop: 14 }}>Projected Indian cloud-kitchen market by 2030, ~17% a year</div>
        </Reveal>
        <Foot x={0} y={330} w={1500} at={a + 40} color={C.crema} size={24}>
          Industry context, not our addressable market. Source: Research & Markets via IBEF (2024–30).
        </Foot>
      </div>
      <Foot x={120} y={168} w={1600} at={b + 2} color={C.crema} size={22}>
        Context: ₹24,500 cr projected cloud-kitchen market by 2030. Our focus is one walkable cluster in Bengaluru.
      </Foot>

      {/* Bottom-up funnel */}
      {rows.map((r, i) => {
        const p = prog(frame, r.at, 22);
        return (
          <div key={r.n} style={{ ...abs(120, 270 + i * 142, 800), opacity: p, transform: `translateY(${(1 - p) * 16}px)`, whiteSpace: 'nowrap' }}>
            <div style={{ display: 'flex', alignItems: 'baseline' }}>
              <span style={{ ...display(84, r.lime ? C.lime : C.milk), width: 300 }}>
                {r.n === 30 ? '~' : ''}
                <Count to={r.n} at={r.at} dur={30} />
              </span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', marginTop: 2 }}>
              <span style={sans(26, C.toast)}>{r.label}</span>
              <Tag strong={r.lime}>{r.tag}</Tag>
            </div>
          </div>
        );
      })}

      {/* 4,000 people */}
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
            o *= lerp(dimRest, 1, 0.28);
          }
          return <circle key={cell} cx={x} cy={y} r={r} fill={fill} opacity={o} />;
        })}
      </svg>
      <div style={{ ...abs(FIELD.x + 230, FIELD.y + 360, 460), opacity: prog(frame, orders + 30, 18), textAlign: 'left' }}>
        <div style={sans(26, C.milk, 600)}>≈ 30 lunches a day</div>
        <div style={sans(22, C.toast, 400)}>120 regulars × 1.5 orders a week ÷ 6 days</div>
      </div>

      <div style={abs(120, 880, 1700)}>
        <Reveal at={d} dur={26}>
          <div style={display(76, C.milk)}>
            Prove one cluster. Then replicate it<span style={{ color: C.lime }}>.</span>
          </div>
        </Reveal>
      </div>
    </Scene>
  );
};
