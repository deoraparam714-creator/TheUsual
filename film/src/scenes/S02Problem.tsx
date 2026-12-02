import React from 'react';
import { useCurrentFrame } from 'remotion';
import { C, EASE } from '../brand/tokens';
import { Eyebrow, Reveal } from '../components/primitives';
import { Scene } from '../components/Scene';
import { abs, caps, display, sans } from '../components/type';
import { lerp, prog } from '../lib/anim';
import { sceneClock } from '../lib/timing';

const t = sceneClock('s02');

const ISSUES = [
  { word: 'Oily', what: 'Sluggish by 4 pm.', line: 's02a' },
  { word: 'Unreliable', what: 'Nothing nearby to count on.', line: 's02b' },
  { word: 'A black box', what: 'No idea what’s inside.', line: 's02c' },
];

/** Three reasons lunch out can’t be trusted, then the daily compromise. */
export const S02Problem: React.FC = () => {
  const frame = useCurrentFrame();
  const d = t.at('s02d');
  const dim = lerp(prog(frame, d - 6, 24, EASE.inOut), 1, 0.35);
  const leave = prog(frame, t.len - 14, 14, EASE.in);

  return (
    <Scene bg={C.espresso} enter={{ type: 'fade', dur: 14 }}>
      <div style={{ position: 'absolute', inset: 0, opacity: 1 - leave }}>
        <Eyebrow x={120} y={112} n="01" text="The problem" at={4} color={C.toast} />
        <div style={abs(120, 170, 1600)}>
          <Reveal at={8} dur={24}>
            <div style={display(72, C.milk, 700)}>There’s no lunch you can trust, every day.</div>
          </Reveal>
        </div>

        {ISSUES.map((o, i) => {
          const at = t.at(o.line, 0.05);
          return (
            <div key={o.word} style={{ ...abs(120 + i * 560, 360, 520), opacity: dim }}>
              <div style={{ height: 3, background: C.milk, width: `${prog(frame, at, 24) * 100}%` }} />
              <Reveal at={at + 4} dur={26}>
                <div style={{ ...display(92, C.milk, 800), marginTop: 30 }}>{o.word}</div>
              </Reveal>
              <Reveal at={at + 14} dur={22}>
                <div style={{ ...sans(34, C.crema), marginTop: 22 }}>{o.what}</div>
              </Reveal>
            </div>
          );
        })}

        {/* The compromise */}
        <div
          style={{
            ...abs(120, 700, 1680),
            height: 132,
            borderRadius: 18,
            background: C.roast,
            display: 'flex',
            alignItems: 'center',
            padding: '0 52px',
            clipPath: `inset(0 ${(1 - prog(frame, d - 4, 26, EASE.inOut)) * 100}% 0 0 round 18px)`,
          }}
        >
          <Reveal at={d + 4} dur={24}>
            <div style={display(56, C.milk, 700)}>
              So people compromise, <span style={{ color: C.lime }}>every single workday.</span>
            </div>
          </Reveal>
        </div>

        <div style={{ ...abs(120, 910, 1680), opacity: prog(frame, 30, 20) * dim, display: 'flex', gap: 36, alignItems: 'baseline' }}>
          <span style={caps(20, C.crema)}>Who feels it</span>
          <span style={sans(26, C.toast)}>Office-goers and students, eating lunch out five days a week</span>
        </div>
      </div>
    </Scene>
  );
};
