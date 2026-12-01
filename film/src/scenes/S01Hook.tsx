import React from 'react';
import { useCurrentFrame } from 'remotion';
import { C, EASE } from '../brand/tokens';
import { Dot, Reveal, Tally } from '../components/primitives';
import { Scene } from '../components/Scene';
import { abs, caps, display, serif } from '../components/type';
import { lerp, prog, tween } from '../lib/anim';
import { sceneClock } from '../lib/timing';

const t = sceneClock('s01');
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];

/** "Lunch." -> the same question every weekday -> "Every day. The same compromise." */
export const S01Hook: React.FC = () => {
  const frame = useCurrentFrame();
  const exit = t.len - 18;
  const leave = prog(frame, exit, 18, EASE.in);

  // "Lunch." starts large, then settles into the top-left as the subject of the film.
  const settle = prog(frame, 112, 34, EASE.inOut);
  const scale = lerp(settle, 1, 0.42);
  const y = lerp(settle, 330, 132);
  const letters = 'Lunch'.split('');

  const dayStart = 140;
  return (
    <Scene bg={C.espresso} enter={{ type: 'cut' }}>
      <div style={{ opacity: 1 - leave, transform: `translateY(${-30 * leave}px)`, position: 'absolute', inset: 0 }}>
        <div style={{ ...abs(120, y), transform: `scale(${scale})`, transformOrigin: '0 0', display: 'flex', alignItems: 'baseline' }}>
          {letters.map((ch, i) => (
            <Reveal key={i} at={8 + i * 3} dur={30} inline>
              <span style={display(300, C.milk)}>{ch}</span>
            </Reveal>
          ))}
          <div style={{ position: 'relative', width: 70, height: 10 }}>
            <Dot x={34} y={-28} r={28} scale={prog(frame, 26, 22, EASE.out)} />
          </div>
        </div>

        {/* One question, every working day. */}
        {DAYS.map((d, i) => {
          const at = dayStart + i * 9;
          const dim = lerp(prog(frame, t.at('s01b', 1.6), 30, EASE.inOut), 1, 0.32);
          return (
            <div key={d} style={{ ...abs(120 + i * 340, 430, 300), opacity: prog(frame, at, 16) * dim }}>
              <div style={{ height: 2, background: C.bean, width: `${tween(frame, at, 26, 0, 100)}%`, marginBottom: 22 }} />
              <div style={caps(22, C.toast)}>{d}</div>
              <Reveal at={at + 4} dur={24}>
                <div style={{ ...serif(46, C.milk), marginTop: 14 }}>What’s for lunch?</div>
              </Reveal>
            </div>
          );
        })}
        <div style={{ ...abs(1640, 116), opacity: prog(frame, dayStart, 10) }}>
          <Tally size={140} p={prog(frame, dayStart + 2, 52, (x) => x)} color={C.toast} />
        </div>

        <div style={abs(120, 690, 1500)}>
          <Reveal at={t.at('s01b', 1.4)} dur={28}>
            <div style={display(128, C.milk)}>Every day.</div>
          </Reveal>
          <Reveal at={t.at('s01b', 2.6)} dur={28}>
            <div style={{ ...serif(84, C.toast), marginTop: 8 }}>The same compromise.</div>
          </Reveal>
        </div>
      </div>
    </Scene>
  );
};
