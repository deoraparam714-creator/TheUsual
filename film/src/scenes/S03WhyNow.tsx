import React from 'react';
import { useCurrentFrame } from 'remotion';
import { C, EASE } from '../brand/tokens';
import { Count, Dot, Eyebrow, Reveal } from '../components/primitives';
import { Scene } from '../components/Scene';
import { abs, display, sans, serif } from '../components/type';
import { lerp, prog } from '../lib/anim';
import { sceneClock } from '../lib/timing';
import { GAP_DOT, GAP_LINE } from './handoff';

const t = sceneClock('s03');

/** The habit exists, protein is mainstream, safety is a worry: nobody owns trust yet. */
export const S03WhyNow: React.FC = () => {
  const frame = useCurrentFrame();
  const a = t.at('s03a');
  const b = t.at('s03b');
  const c = t.at('s03c');
  const d = t.at('s03d');
  const india = t.word('s03d', 'We think');
  const dim = lerp(prog(frame, d - 6, 24, EASE.inOut), 1, 0.3);
  // Everything except the lime dot clears before the match-cut into the brand reveal.
  const clear = prog(frame, t.len - 14, 12, EASE.in);

  const stats = [
    { at: a, w: 640, big: <><Count to={10} at={a} dur={26} /> lakh+</>, label: 'tech workers in Bengaluru', src: 'CBRE, 2025' },
    { at: b, w: 460, big: <><Count to={23} at={b} dur={30} />M</>, label: 'high-protein orders on Swiggy in 2025, led by Bengaluru', src: 'Swiggy, How India Swiggy’d 2025' },
    { at: c, w: 460, big: <><Count to={84} at={c} dur={30} />%</>, label: 'of Indian consumers are concerned about food safety', src: 'PwC Voice of the Consumer, 2025' },
  ];
  let x = 120;

  return (
    <Scene bg={C.espresso} enter={{ type: 'fade', dur: 14 }}>
      <div style={{ position: 'absolute', inset: 0, opacity: 1 - clear }}>
        <Eyebrow x={120} y={112} n="02" text="Why now" at={4} color={C.toast} />
        {stats.map((s, i) => {
          const left = x;
          x += s.w + 60;
          return (
            <div key={i} style={{ ...abs(left, 190, s.w), opacity: prog(frame, s.at, 16) * dim }}>
              <div style={{ height: 2, background: C.bean, width: `${prog(frame, s.at, 24) * 100}%`, marginBottom: 26 }} />
              <div style={display(136, C.lime)}>{s.big}</div>
              <Reveal at={s.at + 10} dur={22}>
                <div style={{ ...sans(28, C.milk), marginTop: 14 }}>{s.label}</div>
              </Reveal>
              <div style={{ ...sans(22, C.crema), marginTop: 10, opacity: prog(frame, s.at + 20, 16) }}>{s.src}</div>
            </div>
          );
        })}

        <div style={abs(120, 560, 1600)}>
          <Reveal at={d} dur={24}>
            <div style={serif(52, C.toast)}>China’s cities trust eating out every day.</div>
          </Reveal>
        </div>
        <div style={{ ...abs(GAP_LINE.x, GAP_LINE.y, 1700), whiteSpace: 'nowrap' }}>
          <Reveal at={india} dur={26}>
            <div style={display(GAP_LINE.size, C.milk)}>India’s lunch is next</div>
          </Reveal>
        </div>
      </div>
      <Dot x={GAP_DOT.x} y={GAP_DOT.y} r={GAP_DOT.r} scale={prog(frame, india + 22, 16, EASE.out)} />
    </Scene>
  );
};
