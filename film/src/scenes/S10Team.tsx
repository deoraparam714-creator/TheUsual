import React from 'react';
import { useCurrentFrame } from 'remotion';
import { C, EASE } from '../brand/tokens';
import { Count, Eyebrow, Foot, Reveal } from '../components/primitives';
import { Scene } from '../components/Scene';
import { abs, caps, display, sans } from '../components/type';
import { inr, prog } from '../lib/anim';
import { sceneClock } from '../lib/timing';
import { CLUSTER_AT } from './handoff';

const t = sceneClock('s10');

// Pitch v6, appendix A: the ₹22,000 pilot plus ₹5,000 to win the first 100.
const SPEND = [
  { k: 'Lab tests', v: 10000, c: C.espresso },
  { k: 'Recipe trials', v: 7000, c: C.grind },
  { k: 'Packaging', v: 3000, c: C.crema },
  { k: 'Contingency + FSSAI', v: 2000, c: '#C9B48F' },
  { k: 'First 100 customers', v: 5000, c: C.lime },
];

const FOUNDERS = [
  {
    mono: 'PD',
    bg: C.lime,
    name: 'Param Deora',
    role: 'Product, kitchen, recipes & SOPs',
    fact: 'Grew up in Guruji Snacks, the family food business (₹2 cr+ reported revenue), and built its ordering system.',
    line: 's10b',
  },
  {
    mono: 'HD',
    bg: C.toast,
    name: 'Harsh Dubey',
    role: 'Operations, marketing, tech',
    fact: 'Ran brand and marketing for a café: 150+ influencer reels, a 19%-redemption coupon system. Worked on Zomato accounts.',
    line: 's10c',
  },
];

/** ₹27,000 to prove demand, then the two people doing it. */
export const S10Team: React.FC = () => {
  const frame = useCurrentFrame();
  const a = t.at('s10a');
  const pilotAt = t.word('s10a', '₹22,000');
  const firstAt = t.word('s10a', '₹5,000');
  let left = 0;

  return (
    <Scene bg={C.milk} enter={{ type: 'circle', x: CLUSTER_AT.x, y: CLUSTER_AT.y, dur: 28 }} corner="dark">
      <Eyebrow x={120} y={112} n="08" text="Capital-efficient · the team" at={10} />

      {/* Capital */}
      <div style={abs(120, 250, 780)}>
        <div style={{ ...caps(22, C.grind), opacity: prog(frame, a, 16) }}>To prove demand</div>
        <Reveal at={a + 4} dur={24}>
          <div style={{ ...display(150, C.espresso), marginTop: 8 }}>
            ₹<Count to={27000} at={a + 4} dur={40} />
          </div>
        </Reveal>
        <div style={{ position: 'relative', height: 30, marginTop: 22 }}>
          {SPEND.map((s) => {
            const x = left;
            left += s.v;
            const at = s.k === 'First 100 customers' ? firstAt : pilotAt + 4;
            return (
              <div
                key={s.k}
                style={{
                  position: 'absolute',
                  left: (x / 27000) * 780 + 1.5,
                  width: (s.v / 27000) * 780 - 3,
                  height: 30,
                  borderRadius: 4,
                  background: s.c,
                  transform: `scaleX(${prog(frame, at, 22, EASE.data)})`,
                  transformOrigin: 'left',
                }}
              />
            );
          })}
        </div>
        <div style={{ marginTop: 18 }}>
          {SPEND.map((s) => (
            <div key={s.k} style={{ display: 'flex', alignItems: 'center', gap: 12, height: 44, opacity: prog(frame, s.k === 'First 100 customers' ? firstAt : pilotAt + 10, 14) }}>
              <span style={{ width: 14, height: 14, borderRadius: 7, background: s.c, border: s.c === C.lime ? `1px solid ${C.espresso}` : 'none' }} />
              <span style={{ ...sans(24, C.espresso), flex: 1 }}>{s.k}</span>
              <span style={sans(24, C.espresso, 600)}>₹{inr(s.v)}</span>
            </div>
          ))}
        </div>
        <Foot x={0} y={510} w={780} at={firstAt + 20} color={C.espresso} size={24}>
          Earned back in ~220 pilot orders: about 9 days at 25 a day.
        </Foot>
      </div>

      {/* Team */}
      <div style={{ ...abs(1000, 250, 800), display: 'flex', flexDirection: 'column', gap: 28 }}>
        {FOUNDERS.map((f) => {
          const at = t.at(f.line, -0.3);
          const p = prog(frame, at, 24);
          return (
            <div
              key={f.name}
              style={{
                background: C.foam,
                border: '2px solid #E4DACB',
                borderRadius: 20,
                padding: '36px 40px',
                display: 'flex',
                gap: 28,
                opacity: p,
                transform: `translateY(${(1 - p) * 22}px)`,
              }}
            >
              <div style={{ width: 104, height: 104, borderRadius: 52, background: f.bg, display: 'grid', placeItems: 'center', flexShrink: 0, transform: `scale(${prog(frame, at + 6, 20)})` }}>
                <span style={display(42, C.espresso)}>{f.mono}</span>
              </div>
              <div>
                <div style={display(50, C.espresso)}>{f.name}</div>
                <div style={{ ...sans(24, C.grind, 600), marginTop: 4 }}>{f.role}</div>
                <div style={{ ...sans(27, C.espresso, 400), marginTop: 12 }}>{f.fact}</div>
              </div>
            </div>
          );
        })}
      </div>
      <Foot x={1000} y={900} w={800} at={t.at('s10c', 2)} size={22}>
        First hire: a full-time cook at 24 orders a day.
      </Foot>
    </Scene>
  );
};
