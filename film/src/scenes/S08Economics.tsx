import React from 'react';
import { useCurrentFrame } from 'remotion';
import { C, EASE } from '../brand/tokens';
import { Count, Eyebrow, Foot, Reveal } from '../components/primitives';
import { Scene } from '../components/Scene';
import { abs, caps, display, sans } from '../components/type';
import { prog } from '../lib/anim';
import { sceneClock } from '../lib/timing';
import { SCORE_AT } from './handoff';

const t = sceneClock('s08');

// One roll, ₹219 → what we keep. 420 px of bar = ₹219.
const K = 420 / 219;
const BASE_Y = 820; // the chart’s floor
const COL_W = 140;
const GAP = 22;
const X0 = 120;

type Bar = { label: string; value: string; top: number; amount: number; color: string; at: number; keep?: number };

/** A waterfall built as it is spoken, then the channel mix and break-even. */
export const S08Economics: React.FC = () => {
  const frame = useCurrentFrame();
  const a = t.at('s08a');
  const make = t.word('s08a', '₹69.50');
  const gst = t.word('s08b', 'GST');
  const waste = t.word('s08b', 'wastage');
  const pilot = t.word('s08b', '₹122');
  const kitchen = t.word('s08c', '₹97');
  const apps = t.word('s08c', '₹67');
  const blended = t.word('s08d', '₹85');
  const fifteen = t.word('s08d', 'fifteen');

  // value at top of each bar (₹ from the floor) and its height (₹)
  const bars: Bar[] = [
    { label: 'Price', value: '₹219', top: 219, amount: 219, color: C.espresso, at: a + 4 },
    { label: 'GST', value: '−10', top: 219, amount: 10.4, color: '#A89A8C', at: gst },
    { label: 'To make', value: '−69.5', top: 208.6, amount: 69.5, color: '#C9B48F', at: make },
    { label: 'Wastage, offers, fees', value: '−17.5', top: 139.1, amount: 17.5, color: C.crema, at: waste },
    { label: 'Pilot order', value: '₹122', top: 121.6, amount: 121.6, color: C.lime, at: pilot, keep: 122 },
    { label: 'Delivery', value: '−25', top: 121.6, amount: 25, color: C.grind, at: kitchen - 8 },
    { label: 'Kitchen order', value: '₹97', top: 96.6, amount: 96.6, color: C.lime, at: kitchen, keep: 97 },
  ];

  return (
    <Scene bg={C.milk} enter={{ type: 'circle', x: SCORE_AT.x, y: SCORE_AT.y, dur: 28 }} corner="dark">
      <Eyebrow x={120} y={112} n="06" text="Will they pay? What does it cost?" at={10} />
      <div style={abs(120, 170, 1680)}>
        <Reveal at={a} dur={26}>
          <div style={display(80, C.espresso)}>₹219 a roll. ₹69.5 to make. ₹122 kept.</div>
        </Reveal>
      </div>

      {/* floor */}
      <div style={{ ...abs(X0, BASE_Y, COL_W * 7 + GAP * 6), height: 2, background: C.espresso, opacity: prog(frame, a, 16) }} />
      {bars.map((bar, i) => {
        const x = X0 + i * (COL_W + GAP);
        const h = bar.amount * K;
        const y = BASE_Y - bar.top * K;
        const p = prog(frame, bar.at, 22, EASE.data);
        return (
          <React.Fragment key={bar.label}>
            <div
              style={{
                ...abs(x, y, COL_W),
                height: h,
                background: bar.color,
                borderRadius: 4,
                transform: `scaleY(${p})`,
                transformOrigin: bar.keep !== undefined || i === 0 ? 'bottom' : 'top',
              }}
            />
            <div style={{ ...abs(x, y - 46, COL_W + 40), opacity: prog(frame, bar.at + 8, 12) }}>
              <span style={display(34, C.espresso, 700)}>
                {bar.keep !== undefined ? (
                  <>
                    ₹<Count to={bar.keep} at={bar.at} dur={24} />
                  </>
                ) : (
                  bar.value
                )}
              </span>
            </div>
            <div style={{ ...abs(x, BASE_Y + 14, COL_W), ...sans(22, C.grind, 500), lineHeight: 1.25, opacity: prog(frame, bar.at, 14) }}>{bar.label}</div>
          </React.Fragment>
        );
      })}

      {/* Channels and break-even */}
      <div style={{ ...abs(1300, 330, 500), display: 'flex', flexDirection: 'column', gap: 18 }}>
        {[
          { v: <>₹<Count to={67} at={apps} dur={20} /></>, d: 'Swiggy or Zomato order, priced ~20% higher at ₹263', at: apps, lime: false },
          { v: <>₹<Count to={85} at={blended} dur={20} /></>, d: 'Blended per order, 60% direct', at: blended, lime: false },
        ].map((r, i) => (
          <div key={i} style={{ background: C.espresso, borderRadius: 18, padding: '22px 30px', display: 'flex', gap: 22, alignItems: 'center', opacity: prog(frame, r.at, 16), transform: `translateY(${(1 - prog(frame, r.at, 22)) * 14}px)` }}>
            <span style={{ ...display(60, C.milk, 800), width: 150, flexShrink: 0 }}>{r.v}</span>
            <span style={sans(24, C.crema)}>{r.d}</span>
          </div>
        ))}
        <div style={{ background: C.lime, borderRadius: 18, padding: '22px 30px', display: 'flex', gap: 22, alignItems: 'center', opacity: prog(frame, fifteen, 16), transform: `translateY(${(1 - prog(frame, fifteen, 22)) * 14}px)` }}>
          <span style={{ ...display(60, C.espresso, 800), width: 150, flexShrink: 0 }}>15</span>
          <span style={sans(24, C.espresso, 600)}>orders a day to break even, on a ₹30k-a-month kitchen</span>
        </div>
        <div style={{ ...caps(18, C.grind), opacity: prog(frame, apps, 16) }}>Per order · our model</div>
      </div>

      <Foot x={120} y={920} w={1160} at={make + 20} size={22}>
        To make ₹69.5: paneer 32 · roti 15 · packaging 10 · ghee 7.5 · masala 5. Founders’ costing, to confirm with suppliers.
      </Foot>
    </Scene>
  );
};
