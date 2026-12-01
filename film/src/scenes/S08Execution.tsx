import React from 'react';
import { useCurrentFrame } from 'remotion';
import { C, EASE } from '../brand/tokens';
import { Count, Dot, Eyebrow, Foot, Reveal } from '../components/primitives';
import { Scene } from '../components/Scene';
import { abs, caps, display, sans } from '../components/type';
import { inr, lerp, prog } from '../lib/anim';
import { sceneClock } from '../lib/timing';

const t = sceneClock('s08');

// Deck, slide 12 and appendix B.
const PILOT = [
  { k: 'Lab protein tests, 5 mains', v: 10000, c: C.espresso },
  { k: 'Recipe trials', v: 7000, c: C.lime },
  { k: 'Packaging & stickers', v: 3000, c: C.grind },
  { k: 'Contingency', v: 1500, c: C.crema },
  { k: 'FSSAI registration', v: 500, c: C.toast },
];

const GATE = [
  { k: '25 paid orders a day, 3 weeks running', w: 'paid orders' },
  { k: '30% reorder within 14 days', w: 'reorders' },
  { k: '4+/5 average rating', w: 'ratings' },
  { k: '35g+ protein, lab-verified', w: 'verified protein' },
  { k: 'Food cost ≤ 35%', w: 'food cost' },
];

const PATH = [
  { k: 'Home kitchen', s: 'Now · ₹22k pilot' },
  { k: 'Cloud kitchen', s: 'Month 3+ · only if the gate passes' },
  { k: '2nd delivery area', s: 'Months 6–12' },
  { k: '2nd kitchen', s: 'Year 2' },
  { k: 'Café', s: 'After that' },
];
const PX0 = 220;
const PSTEP = 370;
const PY = 900;

const Tick: React.FC<{ p: number }> = ({ p }) => (
  <svg width={34} height={34} viewBox="0 0 34 34">
    <rect x={1} y={1} width={32} height={32} rx={8} fill="none" stroke={C.bean} strokeWidth={2} />
    <path d="M9 17.5 L14.5 23 L25 11" fill="none" stroke={C.lime} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - p} />
  </svg>
);

/** A ₹22,000 pilot, a five-part gate, then milestones that have to be earned. */
export const S08Execution: React.FC = () => {
  const frame = useCurrentFrame();
  const a = t.at('s08a');
  const b = t.at('s08b');
  const c = t.at('s08c');
  const pathAt = t.word('s08c', 'food cost', 0.6);
  const cloud = t.word('s08d', 'cloud');
  const cafe = t.word('s08d', 'café');
  const lift = prog(frame, pathAt - 10, 30, EASE.inOut);

  let dotX = PX0;
  dotX = lerp(prog(frame, cloud - 4, 20, EASE.inOut), dotX, PX0 + PSTEP);

  return (
    <Scene bg={C.milk} enter={{ type: 'circle', x: 1397, y: 452, dur: 28 }} clearAt={t.len}>
      <Eyebrow x={120} y={112} n="07" text="Capital-efficient execution" at={10} />
      <div style={abs(120, 164, 1680)}>
        <Reveal at={a} dur={26}>
          <div style={display(96, C.espresso)}>
            Prove demand. Then scale<span style={{ color: C.espresso }}>.</span>
          </div>
        </Reveal>
      </div>

      <div style={{ position: 'absolute', inset: 0, transform: `translateY(${-40 * lift}px)` }}>
        {/* Pilot budget */}
        <div style={{ ...abs(120, 320, 780), opacity: prog(frame, b, 18) }}>
          <div style={caps(20, C.grind)}>Pilot budget · one-time</div>
          <div style={{ ...display(136, C.espresso), marginTop: 6 }}>
            ₹<Count to={22000} at={b} dur={40} />
          </div>
          <div style={{ display: 'flex', height: 22, marginTop: 14, gap: 3 }}>
            {PILOT.map((p, i) => (
              <div
                key={p.k}
                style={{
                  width: `${(p.v / 22000) * 100}%`,
                  background: p.c,
                  borderRadius: 3,
                  transform: `scaleX(${prog(frame, b + 18 + i * 5, 20, EASE.data)})`,
                  transformOrigin: 'left',
                  border: p.c === C.toast ? `1px solid ${C.crema}` : 'none',
                }}
              />
            ))}
          </div>
          <div style={{ marginTop: 16, opacity: 1 - lift * 0.0 }}>
            {PILOT.map((p, i) => (
              <div key={p.k} style={{ display: 'flex', alignItems: 'center', gap: 12, height: 34, opacity: prog(frame, b + 26 + i * 5, 14) * lerp(lift, 1, 0) }}>
                <span style={{ width: 12, height: 12, borderRadius: 6, background: p.c, border: p.c === C.toast ? `1px solid ${C.crema}` : 'none' }} />
                <span style={{ ...sans(22, C.espresso), flex: 1 }}>{p.k}</span>
                <span style={sans(22, C.espresso, 600)}>₹{inr(p.v)}</span>
              </div>
            ))}
          </div>
        </div>

        {/* The gate */}
        <div
          style={{
            ...abs(1000, 320, 800),
            padding: '30px 36px',
            borderRadius: 16,
            background: C.espresso,
            opacity: prog(frame, c, 18),
            transform: `translateY(${(1 - prog(frame, c, 26)) * 20}px)`,
          }}
        >
          <div style={caps(20, C.lime)}>The gate · end of week 8</div>
          {GATE.map((g) => {
            const at = t.word('s08c', g.w);
            return (
              <div key={g.k} style={{ display: 'flex', alignItems: 'center', gap: 18, marginTop: 18, opacity: lerp(prog(frame, at - 6, 12), 0.35, 1) }}>
                <Tick p={prog(frame, at, 16, EASE.out)} />
                <span style={sans(30, C.milk, 500)}>{g.k}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Proposed milestones */}
      <div style={{ ...abs(120, PY - 104, 1680), opacity: prog(frame, pathAt, 16) }}>
        <span style={caps(20, C.grind)}>Proposed milestones · each one earned, not assumed</span>
      </div>
      <div style={{ ...abs(PX0, PY - 1, (PATH.length - 1) * PSTEP * prog(frame, pathAt, 40, EASE.inOut)), height: 2, background: C.canvas }} />
      <div style={{ ...abs(PX0, PY - 1.5, (dotX - PX0)), height: 3, background: C.espresso }} />
      {PATH.map((p, i) => {
        const x = PX0 + i * PSTEP;
        const appear = prog(frame, pathAt + i * 6, 18);
        const proposed = i >= 1;
        return (
          <React.Fragment key={p.k}>
            <div
              style={{
                ...abs(x - 13, PY - 13),
                width: 26,
                height: 26,
                borderRadius: 13,
                border: `3px ${proposed ? 'dashed' : 'solid'} ${C.espresso}`,
                background: i === 0 ? C.espresso : C.milk,
                transform: `scale(${appear})`,
              }}
            />
            <div style={{ ...abs(x - 150, PY + 28, 300), textAlign: 'center', opacity: appear * (i === 4 ? lerp(prog(frame, cafe - 4, 14), 0.55, 1) : 1) }}>
              <div style={sans(28, C.espresso, 600)}>{p.k}</div>
              <div style={sans(20, C.grind, 400)}>{p.s}</div>
            </div>
          </React.Fragment>
        );
      })}
      <Dot x={dotX} y={PY} r={10} scale={prog(frame, pathAt + 10, 14)} />
      <Foot x={1100} y={PY - 104} w={700} at={cloud} align="right" size={20}>
        Cloud kitchen: ~₹1 lakh set-up, ~₹30k a month to run (estimates)
      </Foot>
    </Scene>
  );
};
