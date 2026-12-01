import React from 'react';
import { useCurrentFrame } from 'remotion';
import { Logo, logoDotAt } from '../brand/Logo';
import { C, EASE } from '../brand/tokens';
import { Dot, Reveal, Tally, Words } from '../components/primitives';
import { Scene } from '../components/Scene';
import { abs, display, sans, serif } from '../components/type';
import { prog } from '../lib/anim';
import { sceneClock } from '../lib/timing';
import { CLOSE_LOGO } from './handoff';

const t = sceneClock('s10');

/** One occasion that comes back every day, then the brand. */
export const S10Close: React.FC = () => {
  const frame = useCurrentFrame();
  const a = t.at('s10a');
  const b = t.at('s10b');
  const c = t.at('s10c');
  const d = t.at('s10d');
  const e = t.at('s10e');
  const f = t.at('s10f');
  const out1 = c - 10;
  const out2 = e - 24;
  const dot = logoDotAt('stacked', CLOSE_LOGO.width, CLOSE_LOGO.x, CLOSE_LOGO.y);

  return (
    <Scene bg={C.espresso} enter={{ type: 'circle', x: 226, y: 432, dur: 30 }}>
      {/* Part 1 */}
      <div style={abs(120, 250, 1500)}>
        <Reveal at={a} dur={26} out={out1}>
          <div style={serif(76, C.toast)}>Not every food occasion.</div>
        </Reveal>
      </div>
      <div style={abs(120, 380, 1400)}>
        <Words text="The one that comes back every day." at={b} stagger={3} out={out1} dotColor={C.lime} style={display(124, C.milk)} />
      </div>
      <div style={{ ...abs(1600, 250), opacity: 1 - prog(frame, out1, 12, EASE.in) }}>
        <Tally size={190} p={prog(frame, t.word('s10b', 'every day'), 30, (x) => x)} color={C.toast} />
      </div>

      {/* Part 2 */}
      <div style={abs(120, 330, 1600)}>
        <Reveal at={c + 6} dur={24} out={out2}>
          <div style={sans(44, C.crema)}>Not a customer who orders once.</div>
        </Reveal>
      </div>
      <div style={abs(120, 440, 1680)}>
        <Words text="A customer who stops asking *what’s* *for* *lunch.*" at={d} stagger={3} out={out2} dotColor={C.lime} style={display(124, C.milk)} accent={{ fontSize: 136, color: C.toast }} />
      </div>
      <div style={abs(120, 470, 1680)}>
        <Reveal at={e} dur={24} out={f - 8}>
          <div style={{ ...serif(72, C.toast), textAlign: 'center', width: 1680 }}>That’s what we’re building.</div>
        </Reveal>
      </div>

      {/* Brand: the dot leads, the letters follow. */}
      <div style={abs(CLOSE_LOGO.x, CLOSE_LOGO.y)}>
        <Logo width={CLOSE_LOGO.width} color={C.milk} letters={prog(frame, f + 4, 30, EASE.out)} dot={0} />
      </div>
      <Dot x={dot.x} y={dot.y} r={dot.r} scale={prog(frame, f - 6, 18, EASE.out)} />
      <div style={{ ...abs(0, CLOSE_LOGO.y + 330, 1920), textAlign: 'center' }}>
        <Reveal at={f + 30} dur={30}>
          <div style={serif(72, C.toast)}>Everyone has a usual.</div>
        </Reveal>
      </div>
      <div style={{ ...abs(0, 960, 1920), textAlign: 'center', opacity: prog(frame, f + 50, 24) }}>
        <span style={sans(24, C.crema)}>Param Deora & Harsh Dubey · Mesa School of Business · Bengaluru</span>
      </div>
    </Scene>
  );
};
