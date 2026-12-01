import React from 'react';
import { useCurrentFrame } from 'remotion';
import { C, EASE } from '../brand/tokens';
import { Count, Eyebrow, Reveal } from '../components/primitives';
import { Scene } from '../components/Scene';
import { abs, caps, display, sans } from '../components/type';
import { lerp, prog } from '../lib/anim';
import { sceneClock } from '../lib/timing';

const t = sceneClock('s06');

/** A taste signal, labelled as exactly that. */
export const S06Validation: React.FC = () => {
  const frame = useCurrentFrame();
  const a = t.at('s06a');
  const b = t.at('s06b');
  const c = t.at('s06c');
  const d = t.at('s06d');
  const dim = lerp(prog(frame, c - 4, 24, EASE.inOut), 1, 0.38);
  const lift = prog(frame, c - 4, 30, EASE.inOut);

  const stats = [
    { at: a + 4, big: <Count to={11} at={a + 4} dur={24} />, label: 'guests at our tasting dinner' },
    {
      at: t.word('s06a', 'nine'),
      big: (
        <>
          <Count to={9} at={t.word('s06a', 'nine')} dur={30} decimals={1} />
          <span style={{ fontSize: 96 }}>/10</span>
        </>
      ),
      label: 'average food score (range 8.6–9.4)',
    },
    {
      at: b + 4,
      big: (
        <>
          <Count to={10} at={b + 4} dur={24} />
          <span style={{ fontSize: 96 }}>/10</span>
        </>
      ),
      label: 'cold coffee at ₹99, unanimous',
    },
  ];

  return (
    <Scene bg={C.milk} enter={{ type: 'circle', x: 1408, y: 540, dur: 28 }} corner="dark">
      <Eyebrow x={120} y={112} n="05" text="Early validation" at={10} />
      <div style={{ ...abs(120, 160, 1600), opacity: prog(frame, 16, 18) }}>
        <span style={sans(28, C.grind)}>Free tasting dinner · 11 Mesa students · 22 November 2026</span>
      </div>

      {stats.map((s, i) => (
        <div key={i} style={{ ...abs(120 + i * 580, lerp(lift, 270, 240), 540), opacity: prog(frame, s.at, 18) * dim }}>
          <div style={{ height: 2, background: C.espresso, width: `${prog(frame, s.at, 26) * 100}%`, marginBottom: 24 }} />
          <div style={display(196, C.espresso)}>{s.big}</div>
          <div style={{ ...sans(30, C.grind), marginTop: 10 }}>{s.label}</div>
        </div>
      ))}

      <div style={{ ...abs(120, 620, 1680), whiteSpace: 'nowrap' }}>
        <Reveal at={t.word('s06c', 'But')} dur={28}>
          <div style={display(84, C.espresso)}>A free dinner proves taste, not payment.</div>
        </Reveal>
      </div>

      {/* Next proof */}
      <div
        style={{
          ...abs(120, 820, 1680),
          height: 110,
          borderRadius: 14,
          background: C.espresso,
          display: 'flex',
          alignItems: 'center',
          padding: '0 40px',
          gap: 36,
          clipPath: `inset(0 ${(1 - prog(frame, d - 4, 26, EASE.inOut)) * 100}% 0 0 round 14px)`,
        }}
      >
        <span style={caps(22, C.lime)}>Next proof</span>
        {[
          { w: 'Paid demand', s: 'will they pay?', at: t.word('s06d', 'paid') },
          { w: 'Repeat behaviour', s: 'will they come back?', at: t.word('s06d', 'repeat') },
        ].map((x, i) => (
          <React.Fragment key={x.w}>
            <span style={{ ...display(34, C.lime, 700), opacity: prog(frame, x.at - 4, 14) }}>→</span>
            <span style={{ opacity: prog(frame, x.at, 16) }}>
              <span style={display(40, C.milk, 700)}>{x.w}</span>
              <span style={{ ...sans(26, C.crema), marginLeft: 14 }}>{x.s}</span>
            </span>
          </React.Fragment>
        ))}
      </div>
    </Scene>
  );
};
