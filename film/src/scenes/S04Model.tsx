import React from 'react';
import { useCurrentFrame } from 'remotion';
import { C, EASE } from '../brand/tokens';
import { Dot, Eyebrow, Foot, Photo, Reveal } from '../components/primitives';
import { Scene } from '../components/Scene';
import { abs, caps, display, sans } from '../components/type';
import { lerp, prog } from '../lib/anim';
import { sceneClock } from '../lib/timing';
import { TIMELINE } from './handoff';

const t = sceneClock('s04');

const STEPS = [
  { top: '9:00 AM', title: 'Pre-orders close', note: 'Direct, on WhatsApp' },
  { top: 'Cook', title: 'Fresh, every morning', note: 'Gram-exact recipes' },
  { top: 'Pack', title: 'A name on every lunch', note: 'Ingredients on the envelope' },
  { top: '12:30 PM', title: 'Lunch delivered', note: 'Door to door · one campus drop-off' },
  { top: 'Repeat', title: 'Tally card: 5th main free', note: 'Usual Pass, prepaid weekly' },
];

/** Order by 9, lunch by 12:30: a five-step loop with the lime dot moving through it. */
export const S04Model: React.FC = () => {
  const frame = useCurrentFrame();
  const at = [
    t.at('s04a', 0.2),
    t.word('s04b', 'cook'),
    t.word('s04b', 'pack'),
    t.word('s04b', 'deliver'),
    t.at('s04c', 0.1),
  ];
  // Dot position: hops node to node as each step is spoken.
  let x = TIMELINE.xs[0];
  for (let i = 1; i < 5; i++) x = lerp(prog(frame, at[i] - 6, 18, EASE.inOut), x, TIMELINE.xs[i]);
  const lineP = prog(frame, 10, 40, EASE.inOut);
  const loop = prog(frame, at[4] + 8, 30, EASE.inOut);
  const leave = prog(frame, t.len - 4, 4, EASE.in);
  const y = TIMELINE.y;

  return (
    <Scene bg={C.milk} enter={{ type: 'fade', dur: 16 }} corner="dark">
      <div style={{ position: 'absolute', inset: 0, opacity: 1 - leave }}>
        <Eyebrow x={120} y={112} n="03" text="How it works" at={4} />
        <div style={abs(120, 172, 1150)}>
          <Reveal at={8} dur={28}>
            <div style={display(100, C.espresso)}>
              Order by 9.
              <br />
              Lunch by 12:30.
            </div>
          </Reveal>
        </div>
        <Photo src="images/packaging-flat-lay.jpg" x={1360} y={110} w={440} h={248} at={22} dir="left" focus="50% 50%" />
        <Foot x={1360} y={366} w={440} at={40} size={20}>
          Concept: branded packaging and name stickers
        </Foot>

        {/* Track */}
        <div style={{ ...abs(120, y - 1, 1680), height: 2, background: C.canvas }} />
        <div style={{ ...abs(TIMELINE.xs[0], y - 1.5, (TIMELINE.xs[4] - TIMELINE.xs[0]) * lineP), height: 3, background: C.espresso }} />
        {/* Loop back: repeat is the point. */}
        <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0 }}>
          <path
            d={`M ${TIMELINE.xs[4]} ${y - 128} C ${TIMELINE.xs[4]} ${y - 200}, ${TIMELINE.xs[0]} ${y - 200}, ${TIMELINE.xs[0]} ${y - 128}`}
            fill="none"
            stroke={C.grind}
            strokeWidth={2}
            strokeDasharray="6 8"
            pathLength={1}
            strokeDashoffset={0}
            style={{ opacity: loop * 0.8, clipPath: `inset(0 0 0 ${(1 - loop) * 100}%)` }}
          />
          <path
            d={`M ${TIMELINE.xs[0] - 9} ${y - 140} L ${TIMELINE.xs[0]} ${y - 126} L ${TIMELINE.xs[0] + 9} ${y - 140}`}
            fill="none"
            stroke={C.grind}
            strokeWidth={2.5}
            strokeLinecap="round"
            style={{ opacity: prog(frame, at[4] + 34, 8) * 0.8 }}
          />
        </svg>

        {STEPS.map((s, i) => {
          const nx = TIMELINE.xs[i];
          const on = prog(frame, at[i], 18);
          const appear = prog(frame, 16 + i * 6, 20);
          return (
            <React.Fragment key={s.top}>
              <div
                style={{
                  ...abs(nx - 15, y - 15),
                  width: 30,
                  height: 30,
                  borderRadius: 15,
                  border: `3px solid ${C.espresso}`,
                  background: on > 0.5 ? C.espresso : C.milk,
                  transform: `scale(${appear})`,
                }}
              />
              <div style={{ ...abs(nx - 155, y - 112, 310), textAlign: 'center', opacity: lerp(on, 0.28, 1) * appear }}>
                <div style={display(i === 0 || i === 3 ? 52 : 46, C.espresso, 700)}>{s.top}</div>
              </div>
              <div style={{ ...abs(nx - 155, y + 44, 310), textAlign: 'center', opacity: on, transform: `translateY(${(1 - on) * 14}px)` }}>
                <div style={sans(28, C.espresso, 600)}>{s.title}</div>
                <div style={{ ...sans(24, C.grind, 400), marginTop: 6 }}>{s.note}</div>
              </div>
            </React.Fragment>
          );
        })}
        <Dot x={x} y={y} r={11} scale={prog(frame, at[0] - 4, 16)} />

        {/* What pre-ordering should enable: framed as intent, not results. */}
        <div style={{ ...abs(120, 830, 1560), display: 'flex', gap: 18, alignItems: 'center', whiteSpace: 'nowrap' }}>
          <div style={{ ...caps(20, C.grind), opacity: prog(frame, t.at('s04c', 0.6), 16), marginRight: 10 }}>What pre-orders should enable</div>
          {['Production planned to demand', 'Less waste', 'A direct customer relationship'].map((w, i) => (
            <div
              key={w}
              style={{
                ...sans(26, C.espresso, 600),
                padding: '10px 20px',
                borderRadius: 999,
                background: C.canvas,
                opacity: prog(frame, t.word('s04c', ['plan', 'limit', 'own'][i]), 16),
                transform: `translateY(${(1 - prog(frame, t.word('s04c', ['plan', 'limit', 'own'][i]), 22)) * 14}px)`,
              }}
            >
              {w}
            </div>
          ))}
        </div>
      </div>
    </Scene>
  );
};
