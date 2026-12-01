import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { Logo } from '../brand/Logo';
import { C, EASE, H, W } from '../brand/tokens';
import { Dot, Foot, Photo, Reveal } from '../components/primitives';
import { Scene } from '../components/Scene';
import { abs, caps, display, sans } from '../components/type';
import { lerp, prog } from '../lib/anim';
import { sceneClock } from '../lib/timing';
import { GAP_DOT, REVEAL_DOT, REVEAL_LOGO } from './handoff';

const t = sceneClock('s03');

const PROTEIN = [
  { label: 'Paneer, ~130 g', g: 24, color: C.lime },
  { label: 'Protein-atta roti', g: 9, color: C.toast },
  { label: 'Dal makhani dip', g: 3, color: C.crema },
];

const Swap: React.FC<{ at: number; out?: number; children: React.ReactNode }> = ({ at, out, children }) => (
  <Reveal at={at} dur={26} out={out} outDur={14}>
    {children}
  </Reveal>
);

/** Match-cut from the problem's full stop into the logo, then the product on milk. */
export const S03Reveal: React.FC = () => {
  const frame = useCurrentFrame();
  const a = t.at('s03a');
  const b = t.at('s03b');
  const c = t.at('s03c');
  const d = t.at('s03d');
  const e = t.at('s03e');

  // 1. The dot travels from the end of "the everyday meal" to the logo's full stop.
  const travel = prog(frame, 0, a, EASE.inOut);
  const dx = lerp(travel, GAP_DOT.x, REVEAL_DOT.x);
  const dy = lerp(travel, GAP_DOT.y, REVEAL_DOT.y);
  const dr = lerp(travel, GAP_DOT.r, REVEAL_DOT.r);
  const letters = prog(frame, a - 2, 30, EASE.out);

  // 2. Milk opens from the dot.
  const open = b - 14;
  const radius = prog(frame, open, 30, EASE.inOut) * Math.hypot(W, H);

  const BB = 120; // left column x
  return (
    <Scene bg={C.espresso} enter={{ type: 'cut' }}>
      <div style={{ ...abs(REVEAL_LOGO.x, REVEAL_LOGO.y) }}>
        <Logo width={REVEAL_LOGO.width} color={C.milk} letters={letters} dot={0} />
      </div>
      <Dot x={dx} y={dy} r={dr} />

      <AbsoluteFill style={{ background: C.milk, clipPath: `circle(${radius}px at ${REVEAL_DOT.x}px ${REVEAL_DOT.y}px)` }}>
        <AbsoluteFill style={{ opacity: 1 - prog(frame, t.len - 12, 12, EASE.in) }}>
        <div style={{ ...abs(BB, 104), opacity: prog(frame, open + 16, 20) }}>
          <Logo width={150} color={C.espresso} />
        </div>

        {/* Left column: one idea at a time. Headlines are set as two-line blocks from y=230; detail from y=500. */}
        <div style={abs(BB, 230, 820)}>
          <Swap at={b} out={c - 8}>
            <div style={display(128, C.espresso)}>
              Feels like
              <br />
              home<span style={{ color: C.espresso }}>.</span>
            </div>
          </Swap>
        </div>
        <div style={abs(BB, 520, 740)}>
          <Swap at={b + 10} out={c - 8}>
            <div style={sans(36, C.grind)}>Home-style vegetarian food, designed to become your everyday lunch.</div>
          </Swap>
        </div>

        <div style={abs(BB, 230, 820)}>
          <Swap at={c} out={d - 8}>
            <div style={display(128, C.espresso)}>
              Made for
              <br />
              every day.
            </div>
          </Swap>
        </div>
        <div style={{ ...abs(BB, 520, 780), display: 'flex', gap: 14, flexWrap: 'wrap' }}>
          {['Paneer', 'Protein atta', 'Ghee', 'Dal', 'Rice'].map((w, i) => (
            <Swap key={w} at={c + 12 + i * 4} out={d - 8}>
              <div style={{ ...sans(28, C.espresso, 600), padding: '8px 20px', border: `2px solid ${C.espresso}`, borderRadius: 999 }}>{w}</div>
            </Swap>
          ))}
        </div>
        <div style={abs(BB, 610, 740)}>
          <Swap at={c + 34} out={d - 8}>
            <div style={sans(34, C.grind)}>A simple pantry. Every ingredient printed on the envelope.</div>
          </Swap>
        </div>

        {/* Protein: calculated, clearly qualified. */}
        <div style={abs(BB, 230, 820)}>
          <Swap at={d} out={e - 8}>
            <div style={display(128, C.espresso)}>
              ~35g protein
              <br />
              target<span style={{ fontSize: 84, verticalAlign: 'top', marginLeft: 4 }}>*</span>
            </div>
          </Swap>
        </div>
        <div style={{ ...abs(BB, 520, 760), opacity: 1 - prog(frame, e - 8, 14, EASE.in) }}>
          <div style={{ ...caps(20, C.grind), opacity: prog(frame, d + 10, 16) }}>How a roll reaches ~35g</div>
          <div style={{ display: 'flex', height: 40, marginTop: 16, gap: 4 }}>
            {PROTEIN.map((p, i) => (
              <div
                key={p.label}
                style={{
                  width: `${(p.g / 36) * 100}%`,
                  background: p.color,
                  borderRadius: 4,
                  border: p.color === C.toast ? `1px solid ${C.crema}` : 'none',
                  transform: `scaleX(${prog(frame, d + 16 + i * 8, 26, EASE.data)})`,
                  transformOrigin: 'left',
                }}
              />
            ))}
          </div>
          <div style={{ marginTop: 14 }}>
            {PROTEIN.map((p, i) => (
              <div key={p.label} style={{ ...sans(26, C.espresso, 500), height: 38, opacity: prog(frame, d + 26 + i * 8, 16), display: 'flex', alignItems: 'center', gap: 12 }}>
                <span style={{ width: 14, height: 14, borderRadius: 7, background: p.color, border: p.color === C.toast ? `1px solid ${C.crema}` : 'none' }} />
                <span style={{ flex: 1 }}>{p.label}</span>
                <span style={{ fontWeight: 600 }}>≈ {p.g}g</span>
              </div>
            ))}
          </div>
        </div>
        <Foot x={BB} y={770} w={760} at={d + 40} out={e - 8} color={C.espresso} size={24}>
          *Calculated from ingredient labels. Laboratory verification pending.
        </Foot>

        <div style={abs(BB, 230, 820)}>
          <Swap at={e}>
            <div style={display(128, C.espresso)}>
              From
              <br />
              ₹179.
            </div>
          </Swap>
        </div>
        <div style={abs(BB, 520, 740)}>
          <Swap at={e + 10}>
            <div style={sans(36, C.grind)}>Rolls and bowls, ₹179–219. 100% vegetarian.</div>
          </Swap>
        </div>

        {/* Right: concept photography from the deck, masked, never altered. */}
        <Photo src="images/makhani-dunk.jpg" x={1000} y={170} w={400} h={640} at={b + 6} dir="up" focus="50% 40%" />
        <Photo src="images/ghee-roast-roll.jpg" x={1424} y={170} w={376} h={308} at={c + 4} dir="left" focus="50% 58%" />
        <Photo src="images/bowl-ghee-roast.jpg" x={1424} y={502} w={376} h={308} at={d + 4} dir="left" focus="50% 45%" />

        {[
          { x: 1000, y: 170 + 640, name: 'Makhani Dunk', price: '₹189', at: e + 6 },
          { x: 1424, y: 170 + 308, name: 'Ghee Roast Roll', price: '₹179', at: e + 10 },
          { x: 1424, y: 502 + 308, name: 'Ghee Roast Bowl', price: '₹219', at: e + 14 },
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
