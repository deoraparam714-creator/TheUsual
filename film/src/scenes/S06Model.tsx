import React from 'react';
import { useCurrentFrame } from 'remotion';
import { C, EASE } from '../brand/tokens';
import { Dot, Eyebrow, Foot, Photo, Reveal } from '../components/primitives';
import { Scene } from '../components/Scene';
import { abs, caps, display, sans } from '../components/type';
import { lerp, prog } from '../lib/anim';
import { sceneClock } from '../lib/timing';
import { TIMELINE } from './handoff';

const t = sceneClock('s06');

const STEPS = [
  { top: '9:00 AM', title: 'Pre-orders close', note: 'On WhatsApp, prepaid' },
  { top: 'Cook', title: 'Fresh, every morning', note: 'Gram-exact recipes' },
  { top: 'Label', title: 'Every pack', note: 'Every ingredient listed' },
  { top: '12:30 PM', title: 'Lunch delivered', note: 'Door to door · one Mesa drop' },
  { top: 'Reorder', title: 'Log and reorder', note: 'One message' },
];
const BASES = ['Paneer', 'Protein roti', 'Ghee roast', 'Makhani', 'Dal makhani', 'Chipotle', 'Jeera rice', 'Rajma'];

/** Order by 9, lunch by 12:30; five mains and three dunks from eight shared bases. */
export const S06Model: React.FC = () => {
  const frame = useCurrentFrame();
  const at = [t.at('s06a', 0.2), t.word('s06b', 'cook'), t.word('s06b', 'label'), t.word('s06b', 'deliver'), t.end('s06b', -0.2)];
  let x = TIMELINE.xs[0];
  for (let i = 1; i < 5; i++) x = lerp(prog(frame, at[i] - 6, 18, EASE.inOut), x, TIMELINE.xs[i]);
  const lineP = prog(frame, 10, 40, EASE.inOut);
  const loop = prog(frame, at[4] + 6, 26, EASE.inOut);
  const c = t.at('s06c');
  const y = TIMELINE.y;

  return (
    <Scene bg={C.milk} enter={{ type: 'fade', dur: 14 }} corner="dark">
      <Eyebrow x={120} y={112} n="04" text="How it works" at={4} />
      <div style={abs(120, 170, 1250)}>
        <Reveal at={6} dur={26}>
          <div style={display(80, C.espresso)}>Order by 9. Lunch by 12:30.</div>
        </Reveal>
      </div>
      <Photo src="images/packaging-flat-lay.jpg" x={1400} y={104} w={400} h={225} at={20} dir="left" />

      <div style={{ ...abs(120, y - 1, 1680), height: 2, background: C.canvas }} />
      <div style={{ ...abs(TIMELINE.xs[0], y - 1.5, (TIMELINE.xs[4] - TIMELINE.xs[0]) * lineP), height: 3, background: C.espresso }} />
      <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0 }}>
        <path
          d={`M ${TIMELINE.xs[4]} ${y - 120} C ${TIMELINE.xs[4]} ${y - 190}, ${TIMELINE.xs[0]} ${y - 190}, ${TIMELINE.xs[0]} ${y - 120}`}
          fill="none"
          stroke={C.grind}
          strokeWidth={2}
          strokeDasharray="6 8"
          style={{ opacity: loop * 0.8, clipPath: `inset(0 0 0 ${(1 - loop) * 100}%)` }}
        />
        <path
          d={`M ${TIMELINE.xs[0] - 9} ${y - 132} L ${TIMELINE.xs[0]} ${y - 118} L ${TIMELINE.xs[0] + 9} ${y - 132}`}
          fill="none"
          stroke={C.grind}
          strokeWidth={2.5}
          strokeLinecap="round"
          style={{ opacity: prog(frame, at[4] + 30, 8) * 0.8 }}
        />
      </svg>

      {STEPS.map((s, i) => {
        const nx = TIMELINE.xs[i];
        const on = prog(frame, at[i], 18);
        const appear = prog(frame, 14 + i * 5, 18);
        return (
          <React.Fragment key={s.top}>
            <div
              style={{
                ...abs(nx - 15, y - 15),
                width: 30,
                height: 30,
                borderRadius: 15,
                border: `3px solid ${C.espresso}`,
                boxSizing: 'border-box',
                background: on > 0.5 ? C.espresso : C.milk,
                transform: `scale(${appear})`,
              }}
            />
            <div style={{ ...abs(nx - 155, y - 104, 310), textAlign: 'center', opacity: lerp(on, 0.28, 1) * appear }}>
              <div style={display(i === 0 || i === 3 ? 50 : 44, C.espresso, 700)}>{s.top}</div>
            </div>
            <div style={{ ...abs(nx - 155, y + 40, 310), textAlign: 'center', opacity: on, transform: `translateY(${(1 - on) * 14}px)` }}>
              <div style={sans(28, C.espresso, 600)}>{s.title}</div>
              <div style={{ ...sans(24, C.grind, 400), marginTop: 4 }}>{s.note}</div>
            </div>
          </React.Fragment>
        );
      })}
      <Dot x={x} y={y} r={11} scale={prog(frame, at[0] - 4, 16)} />

      {/* Shared bases */}
      <div style={{ ...abs(120, 770, 1680), display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'nowrap' }}>
        <div style={{ ...caps(20, C.grind), marginRight: 10, opacity: prog(frame, c, 16), whiteSpace: 'nowrap' }}>8 shared bases</div>
        {BASES.map((b, i) => (
          <div
            key={b}
            style={{
              ...sans(24, C.espresso, 600),
              padding: '8px 16px',
              borderRadius: 999,
              border: `2px solid ${C.espresso}`,
              whiteSpace: 'nowrap',
              opacity: prog(frame, c + 4 + i * 3, 14),
              transform: `translateY(${(1 - prog(frame, c + 4 + i * 3, 20)) * 12}px)`,
            }}
          >
            {b}
          </div>
        ))}
      </div>
      <div style={{ ...abs(120, 852, 1600), display: 'flex', gap: 28, alignItems: 'baseline', opacity: prog(frame, t.word('s06c', 'share'), 16) }}>
        <span style={display(40, C.espresso, 700)}>→ 5 mains + 3 dunks</span>
        {['fast', 'consistent', 'kiosks'].map((w, i) => (
          <span key={w} style={{ ...sans(30, C.grind, 500), opacity: prog(frame, t.word('s06c', w), 14) }}>
            {['Fast', 'Consistent', 'Kiosk-ready'][i]}
          </span>
        ))}
      </div>
      <Foot x={1400} y={338} w={400} at={36} size={20}>
        Concept: packaging and name stickers
      </Foot>
    </Scene>
  );
};
