import React from 'react';
import { useCurrentFrame } from 'remotion';
import { C, EASE } from '../brand/tokens';
import { Dot, Eyebrow, Reveal } from '../components/primitives';
import { Scene } from '../components/Scene';
import { abs, caps, display, sans } from '../components/type';
import { lerp, prog } from '../lib/anim';
import { sceneClock } from '../lib/timing';
import { GAP_DOT, GAP_LINE } from './handoff';

const t = sceneClock('s02');

const OPTIONS = [
  { label: 'Fast food', good: 'Convenient', bad: 'Hungry again by 4 pm.', line: 's02a' },
  { label: 'Health food', good: 'Nutritious', bad: '₹300+ a meal.', line: 's02b' },
  { label: 'Tiffins & messes', good: 'Familiar', bad: 'A kitchen you can’t see.', line: 's02c' },
];

/** Three options, each with one virtue and one compromise. The gap between them is the meal. */
export const S02Problem: React.FC = () => {
  const frame = useCurrentFrame();
  const gapAt = t.at('s02d');
  const dim = lerp(prog(frame, gapAt - 6, 24, EASE.inOut), 1, 0.3);
  // Everything except the lime dot clears before the match-cut into the brand reveal.
  const clear = prog(frame, t.len - 16, 14, EASE.in);

  return (
    <Scene bg={C.espresso} enter={{ type: 'fade', dur: 16 }}>
      <div style={{ position: 'absolute', inset: 0, opacity: 1 - clear }}>
        <Eyebrow x={120} y={112} n="01" text="The problem" at={4} color={C.toast} />

        {OPTIONS.map((o, i) => {
          const at = t.at(o.line, 0.1);
          const x = 120 + i * 560;
          return (
            <div key={o.label} style={{ ...abs(x, 220, 520), opacity: dim }}>
              <div style={{ height: 2, background: C.bean, width: `${prog(frame, at, 24) * 100}%` }} />
              <Reveal at={at + 2} dur={20}>
                <div style={{ ...caps(22, C.toast), marginTop: 26 }}>{o.label}</div>
              </Reveal>
              <Reveal at={at + 6} dur={26}>
                <div style={{ ...display(96, C.milk, 700), marginTop: 18 }}>{o.good}</div>
              </Reveal>
              <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginTop: 26 }}>
                <div style={{ width: 28, height: 2, background: C.crema, transform: `scaleX(${prog(frame, at + 24, 18)})`, transformOrigin: 'left' }} />
                <Reveal at={at + 26} dur={22} inline>
                  <span style={sans(32, C.crema)}>{o.bad}</span>
                </Reveal>
              </div>
            </div>
          );
        })}

        {/* The unresolved need. */}
        <div style={{ ...abs(GAP_LINE.x, GAP_LINE.y, 1700), whiteSpace: 'nowrap' }}>
          <Reveal at={gapAt} dur={28}>
            <div style={display(GAP_LINE.size, C.milk)}>The gap is the everyday meal</div>
          </Reveal>
        </div>

        <div style={{ ...abs(120, 900, 1680), opacity: prog(frame, 40, 20) * dim, display: 'flex', gap: 40, alignItems: 'baseline' }}>
          <span style={caps(20, C.crema)}>Who feels it</span>
          <span style={sans(26, C.toast)}>18–30 · students & young professionals</span>
          <span style={sans(26, C.toast)}>₹150–250 a meal</span>
          <span style={sans(26, C.toast)}>eating lunch out, 5 days a week</span>
        </div>
      </div>
      <Dot x={GAP_DOT.x} y={GAP_DOT.y} r={GAP_DOT.r} scale={prog(frame, gapAt + 20, 16, EASE.out)} />
    </Scene>
  );
};
