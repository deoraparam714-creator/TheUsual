import React from 'react';
import { useCurrentFrame } from 'remotion';
import { Logo, logoDotAt } from '../brand/Logo';
import { C, EASE } from '../brand/tokens';
import { Dot, Reveal, Words } from '../components/primitives';
import { Scene } from '../components/Scene';
import { abs, display, sans, serif } from '../components/type';
import { prog } from '../lib/anim';
import { sceneClock } from '../lib/timing';
import { CLOSE_LOGO, MONO_AT } from './handoff';

const t = sceneClock('s11');

/** Why we’re building this, then the brand and the sign-off. */
export const S11Close: React.FC = () => {
  const frame = useCurrentFrame();
  const a = t.at('s11a');
  const b = t.at('s11b');
  const c = t.at('s11c');
  const d = t.at('s11d');
  const out = c - 26;
  const dot = logoDotAt('stacked', CLOSE_LOGO.width, CLOSE_LOGO.x, CLOSE_LOGO.y);

  return (
    <Scene bg={C.espresso} enter={{ type: 'circle', x: MONO_AT.x, y: MONO_AT.y, dur: 30 }}>
      <div style={abs(120, 300, 1600)}>
        <Words text="Lunch is the meal everyone eats outside, and nobody trusts." at={a} stagger={3} out={out} dotColor={C.lime} style={display(100, C.milk)} />
      </div>
      <div style={abs(120, 560, 1600)}>
        <Reveal at={b} dur={26} out={out + 6}>
          <div style={serif(72, C.toast)}>We want to be the lunch you never think twice about.</div>
        </Reveal>
      </div>

      {/* The brand: the dot leads, the letters follow. */}
      <div style={abs(CLOSE_LOGO.x, CLOSE_LOGO.y)}>
        <Logo width={CLOSE_LOGO.width} color={C.milk} letters={prog(frame, c + 2, 28, EASE.out)} dot={0} />
      </div>
      <Dot x={dot.x} y={dot.y} r={dot.r} scale={prog(frame, c - 8, 18, EASE.out)} />
      <div style={{ ...abs(0, CLOSE_LOGO.y + 330, 1920), textAlign: 'center' }}>
        <Reveal at={d - 2} dur={28}>
          <div style={serif(80, C.lime)}>Same time tomorrow?</div>
        </Reveal>
      </div>
      <div style={{ ...abs(0, 960, 1920), textAlign: 'center', opacity: prog(frame, d + 30, 24) }}>
        <span style={sans(24, C.crema)}>Param Deora &amp; Harsh Dubey · Mesa School of Business · Bengaluru</span>
      </div>
    </Scene>
  );
};
