import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { Logo } from '../brand/Logo';
import { C, EASE, H, W } from '../brand/tokens';
import { Dot, Foot, Photo, Reveal } from '../components/primitives';
import { Scene } from '../components/Scene';
import { abs, display, sans } from '../components/type';
import { lerp, prog } from '../lib/anim';
import { sceneClock } from '../lib/timing';
import { GAP_DOT, REVEAL_DOT, REVEAL_LOGO } from './handoff';

const t = sceneClock('s04');

const Swap: React.FC<{ at: number; out?: number; children: React.ReactNode }> = ({ at, out, children }) => (
  <Reveal at={at} dur={26} out={out} outDur={14}>
    {children}
  </Reveal>
);

/** Match-cut from “India’s lunch is next.” into the logo, then the product on milk. */
export const S04Reveal: React.FC = () => {
  const frame = useCurrentFrame();
  const a = t.at('s04a');
  const b = t.at('s04b');
  const price = t.word('s04b', 'from ₹219');
  const c = t.at('s04c');

  // 1. The full stop travels into the logo’s dot; the letters wipe in around it.
  const travel = prog(frame, 0, a, EASE.inOut);
  const dx = lerp(travel, GAP_DOT.x, REVEAL_DOT.x);
  const dy = lerp(travel, GAP_DOT.y, REVEAL_DOT.y);
  const dr = lerp(travel, GAP_DOT.r, REVEAL_DOT.r);
  const letters = prog(frame, a - 2, 28, EASE.out);

  // 2. Milk opens from the dot.
  const open = b - 12;
  const radius = prog(frame, open, 30, EASE.inOut) * Math.hypot(W, H);
  const clear = prog(frame, t.len - 12, 12, EASE.in);
  const L = 120;

  return (
    <Scene bg={C.espresso} enter={{ type: 'cut' }}>
      <div style={abs(REVEAL_LOGO.x, REVEAL_LOGO.y)}>
        <Logo width={REVEAL_LOGO.width} color={C.milk} letters={letters} dot={0} />
      </div>
      <Dot x={dx} y={dy} r={dr} />

      <AbsoluteFill style={{ background: C.milk, clipPath: `circle(${radius}px at ${REVEAL_DOT.x}px ${REVEAL_DOT.y}px)` }}>
        <AbsoluteFill style={{ opacity: 1 - clear }}>
          <div style={{ ...abs(L, 104), opacity: prog(frame, open + 16, 20) }}>
            <Logo width={150} color={C.espresso} />
          </div>

          {/* Left column: the promise, then the protein estimate. */}
          <div style={abs(L, 230, 840)}>
            <Swap at={b} out={c - 8}>
              <div style={display(104, C.espresso)}>
                A clean lunch
                <br />
                you can trust,
                <br />
                every day.
              </div>
            </Swap>
          </div>
          <div style={abs(L, 590, 760)}>
            <Swap at={t.word('s04b', 'home-style')} out={c - 8}>
              <div style={sans(36, C.grind)}>Home-style vegetarian rolls and bowls.</div>
            </Swap>
          </div>
          <div style={abs(L, 668, 760)}>
            <Swap at={price} out={c - 8}>
              <div style={display(84, C.espresso)}>From ₹219.</div>
            </Swap>
          </div>

          <div style={abs(L, 230, 840)}>
            <Swap at={c}>
              <div style={display(104, C.espresso)}>
                ~30g protein
                <br />
                per roll
                <span style={{ fontSize: 64, verticalAlign: 'top', marginLeft: 6 }}>*</span>
              </div>
            </Swap>
          </div>
          <div style={abs(L, 480, 760)}>
            <Swap at={c + 12}>
              <div style={sans(36, C.grind)}>Paneer and protein-atta roti. Over half an adult’s daily need.</div>
            </Swap>
          </div>
          <Foot x={L} y={640} w={760} at={c + 30} color={C.espresso} size={26}>
            *Our estimate from ingredient labels. Grams go on the pack only after the lab test.
          </Foot>

          {/* Right: concept photography, masked, never altered. */}
          <Photo src="images/makhani-dunk.jpg" x={1000} y={170} w={400} h={640} at={b + 6} dir="up" focus="50% 40%" />
          <Photo src="images/ghee-roast-roll.jpg" x={1424} y={170} w={376} h={308} at={b + 40} dir="left" focus="50% 58%" />
          <Photo src="images/bowl-ghee-roast.jpg" x={1424} y={502} w={376} h={308} at={b + 70} dir="left" focus="50% 45%" />
          {[
            { x: 1000, y: 170 + 640, name: 'Paneer Makhani Roll', price: '₹219', at: price + 4 },
            { x: 1424, y: 170 + 308, name: 'Ghee Roast Roll', price: '₹219', at: price + 8 },
            { x: 1424, y: 502 + 308, name: 'Ghee Roast Bowl', price: '₹249', at: price + 12 },
          ].map((p) => (
            <div
              key={p.name}
              style={{
                ...abs(p.x + 16, p.y - 62),
                display: 'flex',
                gap: 12,
                alignItems: 'center',
                padding: '8px 16px',
                borderRadius: 999,
                background: C.espresso,
                opacity: prog(frame, p.at, 16),
                transform: `translateY(${(1 - prog(frame, p.at, 22)) * 12}px)`,
              }}
            >
              <span style={sans(22, C.milk, 600)}>{p.name}</span>
              <span style={sans(22, C.toast, 600)}>{p.price}</span>
            </div>
          ))}
          <Foot x={1000} y={836} w={800} at={b + 30} size={22}>
            Concept photography. Real shoot after launch.
          </Foot>
        </AbsoluteFill>
      </AbsoluteFill>
    </Scene>
  );
};
