import React from 'react';
import { useCurrentFrame } from 'remotion';
import { C } from '../brand/tokens';
import { Eyebrow, Foot, Reveal } from '../components/primitives';
import { Scene } from '../components/Scene';
import { abs, display, sans } from '../components/type';
import { prog } from '../lib/anim';
import { sceneClock } from '../lib/timing';

const t = sceneClock('s09');

// Deck, slide 11. No portraits were supplied, so the founders appear as monograms (as in the deck).
const FOUNDERS = [
  {
    mono: 'PD',
    monoBg: C.lime,
    name: 'Param Deora',
    role: 'Product, kitchen, recipes & SOPs',
    facts: [
      'Grew up in Guruji Snacks, the family food business (₹2 cr+ reported revenue), and built its ordering system.',
      'Café operations and franchise exposure.',
    ],
    line: 's09a',
  },
  {
    mono: 'HD',
    monoBg: C.toast,
    name: 'Harsh Dubey',
    role: 'Operations, marketing & technology',
    facts: [
      'Ran brand and marketing at a café for 2 months: a new dish, 150+ influencer reels, a coupon system with 19% redemption.',
      'Worked on Zomato accounts for legacy Mumbai restaurants.',
    ],
    line: 's09b',
  },
];

export const S09Team: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <Scene bg={C.milk} enter={{ type: 'fade', dur: 16 }} corner="dark">
      <Eyebrow x={120} y={112} n="08" text="The team" at={6} />
      <div style={abs(120, 164, 1680)}>
        <Reveal at={8} dur={28}>
          <div style={display(80, C.espresso)}>Two operators who’ve seen food businesses from the inside.</div>
        </Reveal>
      </div>

      {FOUNDERS.map((f, i) => {
        const at = t.at(f.line, -0.2);
        const p = prog(frame, at, 24);
        return (
          <div
            key={f.name}
            style={{
              ...abs(120 + i * 860, 372, 820),
              height: 450,
              borderRadius: 18,
              background: C.foam,
              border: `2px solid ${C.canvas}`,
              padding: '40px 48px',
              boxSizing: 'border-box',
              opacity: p,
              transform: `translateY(${(1 - p) * 24}px)`,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 28 }}>
              <div
                style={{
                  width: 116,
                  height: 116,
                  borderRadius: 58,
                  background: f.monoBg,
                  display: 'grid',
                  placeItems: 'center',
                  transform: `scale(${prog(frame, at + 6, 20)})`,
                }}
              >
                <span style={display(46, C.espresso)}>{f.mono}</span>
              </div>
              <div>
                <div style={display(56, C.espresso)}>{f.name}</div>
                <div style={{ ...sans(28, C.grind, 600), marginTop: 6 }}>{f.role}</div>
              </div>
            </div>
            <div style={{ marginTop: 34 }}>
              {f.facts.map((x, j) => (
                <div key={j} style={{ display: 'flex', gap: 16, marginTop: j ? 18 : 0, opacity: prog(frame, at + 18 + j * 10, 16) }}>
                  <span style={{ width: 10, height: 10, borderRadius: 5, background: C.espresso, marginTop: 14, flexShrink: 0 }} />
                  <span style={sans(28, C.espresso, 400)}>{x}</span>
                </div>
              ))}
            </div>
          </div>
        );
      })}
      <Foot x={120} y={862} w={1200} at={t.at('s09b', 2.4)} size={22}>
        First hire: a full-time cook once we pass 23 orders a day.
      </Foot>
    </Scene>
  );
};
