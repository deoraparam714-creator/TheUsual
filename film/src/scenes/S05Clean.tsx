import React from 'react';
import { useCurrentFrame } from 'remotion';
import { C } from '../brand/tokens';
import { Eyebrow, Foot, Reveal } from '../components/primitives';
import { Scene } from '../components/Scene';
import { abs, display, sans } from '../components/type';
import { lerp, prog } from '../lib/anim';
import { sceneClock } from '../lib/timing';

const t = sceneClock('s05');

const RULES: { text: string; line: string; word: string }[] = [
  { text: 'Every ingredient printed on the pack', line: 's05b', word: 'Every ingredient' },
  { text: 'Cooked fresh the same morning', line: 's05b', word: 'Cooked fresh' },
  { text: 'Ghee and oil weighed (target ≤ 9g)', line: 's05b', word: 'Ghee and oil' },
  { text: 'No preservatives, no artificial colours', line: 's05c', word: 'No preservatives' },
  { text: 'FSSAI kitchen, daily hygiene checklist', line: 's05c', word: 'FSSAI' },
  { text: 'Nutrition lab-tested before we print it', line: 's05c', word: 'Nutrition' },
];

/** “Clean” defined as six rules, each lighting up as it is said. */
export const S05Clean: React.FC = () => {
  const frame = useCurrentFrame();
  const a = t.at('s05a');

  return (
    <Scene bg={C.milk} enter={{ type: 'fade', dur: 14 }} corner="dark" clearAt={t.len}>
      <Eyebrow x={120} y={112} n="03" text="Our solution" at={4} />
      <div style={abs(120, 170, 1680)}>
        <Reveal at={a} dur={26}>
          <div style={display(72, C.espresso)}>Clean, defined: six rules we can measure.</div>
        </Reveal>
      </div>

      <div style={{ ...abs(120, 320, 1680), display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 28 }}>
        {RULES.map((r, i) => {
          const at = t.word(r.line, r.word);
          const on = prog(frame, at - 4, 14);
          const appear = prog(frame, a + 10 + i * 4, 18);
          return (
            <div
              key={r.text}
              style={{
                height: 252,
                borderRadius: 20,
                padding: '34px 38px',
                boxSizing: 'border-box',
                background: lerp(on, 0, 1) > 0.5 ? C.espresso : C.foam,
                border: `2px solid ${on > 0.5 ? C.espresso : '#E4DACB'}`,
                opacity: appear,
                transform: `translateY(${(1 - appear) * 16}px)`,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
              }}
            >
              <div
                style={{
                  width: 52,
                  height: 52,
                  borderRadius: 26,
                  background: on > 0.5 ? C.lime : C.canvas,
                  display: 'grid',
                  placeItems: 'center',
                  transform: `scale(${1 + 0.12 * Math.sin(Math.PI * on)})`,
                }}
              >
                <span style={display(26, C.espresso, 800)}>{i + 1}</span>
              </div>
              <div style={sans(36, on > 0.5 ? C.milk : C.espresso, 600)}>{r.text}</div>
            </div>
          );
        })}
      </div>

      <Foot x={120} y={890} w={1500} at={t.at('s05c', 2.5)} color={C.espresso} size={28}>
        Measured against ICMR-NIN’s lunch plate: ~30g protein (est.) against the 15–20g a lunch needs.
      </Foot>
    </Scene>
  );
};
