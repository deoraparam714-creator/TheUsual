import React from 'react';
import { useCurrentFrame } from 'remotion';
import { C, EASE } from '../brand/tokens';
import { Count, Eyebrow, Reveal } from '../components/primitives';
import { Scene } from '../components/Scene';
import { abs, caps, display, sans } from '../components/type';
import { lerp, prog } from '../lib/anim';
import { sceneClock } from '../lib/timing';
import { TIMELINE } from './handoff';

const t = sceneClock('s07');

/** A taste signal, labelled as exactly that, then the proof that matters. */
export const S07Validation: React.FC = () => {
  const frame = useCurrentFrame();
  const a = t.at('s07a');
  const nine = t.word('s07a', 'nine');
  const b = t.at('s07b');
  const c = t.at('s07c');
  const dim = lerp(prog(frame, b - 4, 24, EASE.inOut), 1, 0.4);

  const stats = [
    { at: a + 6, big: <Count to={11} at={a + 6} dur={24} />, label: 'students at our tasting dinner' },
    { at: nine, big: <><Count to={9} at={nine} dur={28} decimals={1} /><span style={{ fontSize: 90 }}>/10</span></>, label: 'average food score (range 8.6–9.4)' },
    { at: nine + 18, big: <><Count to={10} at={nine + 18} dur={24} /><span style={{ fontSize: 90 }}>/10</span></>, label: 'cold coffee at ₹99, unanimous' },
  ];

  return (
    <Scene bg={C.espresso} enter={{ type: 'circle', x: TIMELINE.xs[4], y: TIMELINE.y, dur: 28 }}>
      <Eyebrow x={120} y={112} n="05" text="Do people want it?" at={10} color={C.toast} />
      <div style={{ ...abs(120, 160, 1600), opacity: prog(frame, 16, 18) }}>
        <span style={sans(28, C.crema)}>Free tasting dinner · 11 Mesa students · 22 November 2026</span>
      </div>

      {stats.map((s, i) => (
        <div key={i} style={{ ...abs(120 + i * 580, 250, 540), opacity: prog(frame, s.at, 18) * dim }}>
          <div style={{ height: 2, background: C.bean, width: `${prog(frame, s.at, 26) * 100}%`, marginBottom: 24 }} />
          <div style={display(180, i === 1 ? C.lime : C.milk)}>{s.big}</div>
          <div style={{ ...sans(30, C.crema), marginTop: 10 }}>{s.label}</div>
        </div>
      ))}

      <div style={{ ...abs(120, 610, 1680), whiteSpace: 'nowrap' }}>
        <Reveal at={b} dur={26}>
          <div style={display(84, C.milk)}>A free dinner proves taste, not payment.</div>
        </Reveal>
      </div>

      <div
        style={{
          ...abs(120, 790, 1680),
          height: 120,
          borderRadius: 16,
          background: C.roast,
          display: 'flex',
          alignItems: 'center',
          padding: '0 44px',
          gap: 34,
          clipPath: `inset(0 ${(1 - prog(frame, c - 4, 26, EASE.inOut)) * 100}% 0 0 round 16px)`,
        }}
      >
        <span style={caps(22, C.lime)}>Next proof</span>
        {[
          { w: '25 paid orders a day', s: '3 weeks running', at: t.word('s07c', 'twenty-five') },
          { w: '30% reorder', s: 'within 14 days', at: t.word('s07c', 'thirty') },
        ].map((x) => (
          <React.Fragment key={x.w}>
            <span style={{ ...display(36, C.lime, 700), opacity: prog(frame, x.at - 4, 14) }}>→</span>
            <span style={{ opacity: prog(frame, x.at, 16) }}>
              <span style={display(42, C.milk, 700)}>{x.w}</span>
              <span style={{ ...sans(26, C.crema), marginLeft: 14 }}>{x.s}</span>
            </span>
          </React.Fragment>
        ))}
      </div>
    </Scene>
  );
};
