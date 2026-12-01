import React from 'react';
import { useCurrentFrame } from 'remotion';
import { C, EASE } from '../brand/tokens';
import { Count, Eyebrow, Foot, Reveal } from '../components/primitives';
import { Scene } from '../components/Scene';
import { abs, display, sans } from '../components/type';
import { prog } from '../lib/anim';
import { sceneClock } from '../lib/timing';

const t = sceneClock('s07');

type Seg = { k: string; v: number; bg: string; fg: string; show?: string };

// Deck, slide 08: of every ₹100 of sales in each channel.
const DIRECT: Seg[] = [
  { k: 'Food', v: 35, bg: C.toast, fg: C.espresso, show: 'Food 35' },
  { k: 'Packaging', v: 4, bg: '#CDBBA0', fg: C.espresso, show: '4' },
  { k: 'GST', v: 5, bg: C.crema, fg: C.espresso, show: '5' },
  { k: 'Wastage, offers, payment fees', v: 8, bg: C.bean, fg: C.milk, show: '8' },
  { k: 'Kept', v: 48, bg: C.lime, fg: C.espresso },
];
const APP: Seg[] = [
  { k: 'Commission (18–25% + 18% GST on it)', v: 26, bg: C.bean, fg: C.milk, show: 'Commission 26' },
  { k: 'Offers', v: 15, bg: C.crema, fg: C.espresso, show: 'Offers 15' },
  { k: 'GST & payment fees', v: 7, bg: '#A89A8C', fg: C.espresso, show: '7' },
  { k: 'Food', v: 29, bg: C.toast, fg: C.espresso, show: 'Food 29' },
  { k: 'Packaging', v: 5, bg: '#CDBBA0', fg: C.espresso, show: '5' },
  { k: 'Kept', v: 18, bg: C.lime, fg: C.espresso },
];

const BAR_X = 120;
const BAR_W = 1680;
const PX = BAR_W / 100;

const Bar: React.FC<{ segs: Seg[]; y: number; at: number; kept: number; keptAt: number }> = ({ segs, y, at, kept, keptAt }) => {
  const frame = useCurrentFrame();
  let x = 0;
  return (
    <div style={{ ...abs(BAR_X, y, BAR_W), height: 112 }}>
      {segs.map((s, i) => {
        const left = x;
        x += s.v;
        const isKept = s.k === 'Kept';
        const p = prog(frame, isKept ? keptAt : at + i * 7, isKept ? 30 : 20, EASE.data);
        return (
          <div
            key={s.k}
            style={{
              position: 'absolute',
              left: left * PX + 2,
              top: 0,
              width: s.v * PX - 4,
              height: 112,
              background: s.bg,
              borderRadius: 6,
              transform: `scaleX(${p})`,
              transformOrigin: 'left',
              display: 'flex',
              alignItems: 'center',
              justifyContent: isKept ? 'flex-end' : 'center',
              padding: isKept ? '0 28px' : 0,
              overflow: 'hidden',
            }}
          >
            {isKept ? (
              <span style={{ ...display(76, C.espresso), opacity: prog(frame, keptAt + 8, 16) }}>
                ₹<Count to={kept} at={keptAt} dur={30} />
              </span>
            ) : (
              <span style={{ ...sans(s.v >= 10 ? 26 : 24, s.fg, 600), opacity: prog(frame, at + i * 7 + 10, 14), whiteSpace: 'nowrap' }}>{s.show}</span>
            )}
          </div>
        );
      })}
    </div>
  );
};

/** ₹48 vs ₹18 of every ₹100: modeled, order-level, proportionate. */
export const S07Economics: React.FC = () => {
  const frame = useCurrentFrame();
  const a = t.at('s07a');
  const b = t.at('s07b');
  const c = t.at('s07c');
  const d = t.at('s07d');

  return (
    <Scene bg={C.espresso} enter={{ type: 'wipe', dur: 24 }}>
      <Eyebrow x={120} y={112} n="06" text="The economics · modeled" at={12} color={C.toast} />
      <div style={abs(120, 168, 1680)}>
        <Reveal at={a} dur={26} out={d - 10}>
          <div style={display(88, C.milk)}>Distribution decides the economics.</div>
        </Reveal>
      </div>
      <div style={abs(120, 168, 1680)}>
        <Reveal at={d}>
          <div style={display(88, C.milk)}>
            Own the customer relationship<span style={{ color: C.lime }}>.</span>
          </div>
        </Reveal>
      </div>
      <Foot x={120} y={276} w={1680} at={a + 18} color={C.toast} size={30}>
        Modeled order-level contribution, per ₹100 of sales
      </Foot>

      {/* Direct */}
      <div style={{ ...abs(BAR_X, 352, BAR_W), display: 'flex', justifyContent: 'space-between', opacity: prog(frame, b, 18) }}>
        <span style={sans(28, C.milk, 600)}>Direct pre-order · WhatsApp + UPI</span>
        <span style={sans(24, C.crema)}>avg order ₹251</span>
      </div>
      <Bar segs={DIRECT} y={396} at={b + 6} kept={48} keptAt={t.word('s07b', '₹48')} />
      <Foot x={BAR_X} y={518} w={BAR_W} at={b + 40} color={C.crema}>
        Food 35 · Packaging 4 · GST 5 · Wastage, offers & payment fees 8
      </Foot>

      {/* Aggregator */}
      <div style={{ ...abs(BAR_X, 584, BAR_W), display: 'flex', justifyContent: 'space-between', opacity: prog(frame, c, 18) }}>
        <span style={sans(28, C.milk, 600)}>Swiggy / Zomato · menu priced ~20% higher</span>
        <span style={sans(24, C.crema)}>from month 3</span>
      </div>
      <Bar segs={APP} y={628} at={c + 6} kept={18} keptAt={t.word('s07c', '₹18')} />
      <Foot x={BAR_X} y={750} w={BAR_W} at={c + 40} color={C.crema}>
        Commission 18–25% + 18% GST on it ≈ 26 · Offers 15 · GST & payment fees 7 · Food 29 · Packaging 5
      </Foot>

      <Foot x={BAR_X} y={800} w={BAR_W} at={c + 50} color={C.toast} size={24}>
        Modeled from the deck’s assumptions. Contribution per order, not net profit: before kitchen rent, staff and founder pay.
      </Foot>

      {/* What the direct relationship opens up */}
      <div style={{ ...abs(120, 880, 1680), display: 'flex', gap: 18, alignItems: 'center' }}>
        {[
          { k: 'Usual Pass', v: '5 mains a week, paid up front', w: 'Usual Pass' },
          { k: 'Office group orders', v: 'one drop-off, many lunches', w: 'office' },
          { k: 'Add-ons', v: 'drinks and fries', w: 'add-ons' },
        ].map((x) => {
          const at = t.word('s07d', x.w);
          return (
            <div
              key={x.k}
              style={{
                padding: '16px 26px',
                borderRadius: 14,
                border: `2px solid ${C.bean}`,
                opacity: prog(frame, at, 16),
                transform: `translateY(${(1 - prog(frame, at, 24)) * 16}px)`,
                display: 'flex',
                gap: 14,
                alignItems: 'baseline',
              }}
            >
              <span style={{ width: 12, height: 12, borderRadius: 6, background: C.lime, alignSelf: 'center' }} />
              <span style={sans(28, C.milk, 600)}>{x.k}</span>
              <span style={sans(24, C.crema)}>{x.v}</span>
            </div>
          );
        })}
      </div>
    </Scene>
  );
};
