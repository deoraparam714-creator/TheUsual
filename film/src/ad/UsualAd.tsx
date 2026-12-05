import React from 'react';
import { AbsoluteFill, Img, Sequence, interpolate, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { Logo } from '../brand/Logo';
import { C, EASE, FONT } from '../brand/tokens';
import { prog, tween, windowed } from '../lib/anim';

/**
 * "What's the usual?" — a ~33 s branded tail that follows the founders' phone clips.
 * Menu and brand only (no loyalty/regulars). Prices from the v6 deck menu appendix.
 * Responsive: renders at 1080×1920 (UsualAd) or 1920×1080 (UsualAdWide).
 */
export const AD_FPS = 30;
const S = { open: 0, line: 105, cards: 195, menu: 510, promise: 660, end: 810 };
export const AD_FRAMES = 990;

const useLayout = () => {
  const { width, height } = useVideoConfig();
  const tall = height > width;
  const u = Math.min(width, height) / 1080; // 1 at 1080 short side
  return { width, height, tall, u };
};

/** Lime dot pops, floods the frame, then the wordmark wipes in on espresso. */
const Open: React.FC = () => {
  const f = useCurrentFrame();
  const { width, height, u } = useLayout();
  const diag = Math.hypot(width, height);
  const pop = prog(f, 0, 12, EASE.out);
  const flood = prog(f, 12, 18, EASE.inOut);
  const reveal = prog(f, 30, 22, EASE.inOut); // espresso circle opens from centre
  const r = interpolate(pop, [0, 1], [0, 26 * u]) + flood * diag;
  const logoW = 760 * u;
  return (
    <AbsoluteFill style={{ background: C.espresso }}>
      <svg width={width} height={height} style={{ position: 'absolute' }}>
        <circle cx={width / 2} cy={height / 2} r={r} fill={C.lime} />
        <circle cx={width / 2} cy={height / 2} r={reveal * diag} fill={C.espresso} />
      </svg>
      <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', opacity: prog(f, 40, 8) }}>
        <div style={{ transform: `scale(${tween(f, 40, 50, 1.06, 1)})` }}>
          <Logo width={logoW} color={C.milk} letters={prog(f, 44, 26, EASE.inOut)} dot={prog(f, 62, 14, EASE.out) * 1.0} />
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

const Line: React.FC = () => {
  const f = useCurrentFrame();
  const { u, tall } = useLayout();
  const a = windowed(f, 0, 78, 10, 12);
  const b = windowed(f, 22, 78, 12, 12);
  return (
    <AbsoluteFill style={{ background: C.espresso, alignItems: 'center', justifyContent: 'center', padding: 80 * u, textAlign: 'center' }}>
      <div style={{ fontFamily: FONT.serif, fontStyle: 'italic', fontSize: 110 * u, color: C.lime, opacity: a, transform: `translateY(${(1 - a) * 20 * u}px)` }}>What’s the usual?</div>
      <div style={{ fontFamily: FONT.display, fontWeight: 800, fontSize: (tall ? 92 : 100) * u, lineHeight: 1.02, letterSpacing: '-0.02em', color: C.milk, marginTop: 30 * u, opacity: b, transform: `translateY(${(1 - b) * 24 * u}px)`, maxWidth: (tall ? 900 : 1250) * u }}>
        Home-style paneer rolls and bowls.
      </div>
    </AbsoluteFill>
  );
};

const DISHES = [
  { img: 'images/ghee-roast-roll.jpg', name: 'Ghee Roast Roll', desc: 'Paneer in Mangalorean ghee roast masala', price: '₹219' },
  { img: 'images/makhani-dunk.jpg', name: 'Paneer Makhani Roll', desc: 'With a makhani dunk on the side', price: '₹219 · dunk ₹49' },
  { img: 'images/bowl-ghee-roast.jpg', name: 'Ghee Roast Bowl', desc: 'Ghee roast paneer, dal makhani, jeera rice', price: '₹249' },
];

const Dish: React.FC<{ i: number }> = ({ i }) => {
  const f = useCurrentFrame();
  const { u, tall, width, height } = useLayout();
  const d = DISHES[i];
  const enter = prog(f, 0, 14, EASE.out);
  const textIn = prog(f, 8, 16, EASE.out);
  const zoom = tween(f, 0, 105, 1.12, 1.0, (t: number) => t);
  const fromRight = i % 2 === 0;
  const imgStyle: React.CSSProperties = tall
    ? { position: 'absolute', left: 0, top: 0, width, height: height * 0.66, overflow: 'hidden' }
    : { position: 'absolute', top: 0, height, width: width * 0.5, overflow: 'hidden', [fromRight ? 'right' : 'left']: 0 };
  const textBox: React.CSSProperties = tall
    ? { position: 'absolute', left: 80 * u, right: 80 * u, top: height * 0.66 + 70 * u }
    : { position: 'absolute', top: 0, bottom: 0, width: width * 0.5 - 200 * u, [fromRight ? 'left' : 'right']: 100 * u, display: 'flex', flexDirection: 'column', justifyContent: 'center' };
  return (
    <AbsoluteFill style={{ background: C.milk }}>
      <div style={{ ...imgStyle, clipPath: `inset(0 0 0 0)`, opacity: enter }}>
        <Img src={staticFile(d.img)} style={{ width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${zoom})` }} />
      </div>
      <div style={{ ...textBox, opacity: textIn, transform: `translateY(${(1 - textIn) * 30 * u}px)` }}>
        <div style={{ fontFamily: FONT.sans, fontWeight: 600, fontSize: 30 * u, color: C.grind }}>{String(i + 1).padStart(2, '0')} / 03</div>
        <div style={{ fontFamily: FONT.display, fontWeight: 800, fontSize: 100 * u, lineHeight: 1, letterSpacing: '-0.02em', color: C.espresso, marginTop: 14 * u }}>{d.name}</div>
        <div style={{ fontFamily: FONT.serif, fontStyle: 'italic', fontSize: 52 * u, lineHeight: 1.15, color: C.grind, marginTop: 20 * u }}>{d.desc}</div>
        <div style={{ display: 'inline-block', alignSelf: 'flex-start', marginTop: 30 * u, background: C.lime, color: C.espresso, fontFamily: FONT.display, fontWeight: 800, fontSize: 48 * u, padding: `${10 * u}px ${22 * u}px`, borderRadius: 14 * u }}>{d.price}</div>
      </div>
    </AbsoluteFill>
  );
};

const MENU = [
  { head: 'Rolls', price: '₹219', items: ['Ghee Roast', 'Paneer Makhani', 'Chipotle Cheese'] },
  { head: 'Bowls', price: '₹249', items: ['Ghee Roast', 'Chipotle Salsa'] },
  { head: 'On the side', price: '', items: ['Dunks · ₹49', 'Cold coffee · ₹99'] },
];

const Menu: React.FC = () => {
  const f = useCurrentFrame();
  const { u, tall } = useLayout();
  return (
    <AbsoluteFill style={{ background: C.toast, padding: `${(tall ? 200 : 120) * u}px ${(tall ? 80 : 140) * u}px`, opacity: prog(f, 0, 8) }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', borderBottom: `${3 * u}px solid ${C.espresso}`, paddingBottom: 24 * u }}>
        <Logo width={(tall ? 300 : 260) * u} color={C.espresso} />
        <div style={{ fontFamily: FONT.serif, fontStyle: 'italic', fontSize: 54 * u, color: C.espresso }}>Everyone has a usual.</div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: tall ? '1fr' : '1fr 1fr 1fr', gap: (tall ? 90 : 70) * u, marginTop: (tall ? 140 : 110) * u }}>
        {MENU.map((g, gi) => {
          const p = prog(f, 6 + gi * 10, 16, EASE.out);
          return (
            <div key={g.head} style={{ opacity: p, transform: `translateY(${(1 - p) * 24 * u}px)` }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontFamily: FONT.sans, fontWeight: 700, fontSize: (tall ? 34 : 30) * u, letterSpacing: '0.08em', textTransform: 'uppercase', color: C.grind }}>
                <span>{g.head}</span>
                <span>{g.price}</span>
              </div>
              {g.items.map((it) => (
                <div key={it} style={{ fontFamily: FONT.display, fontWeight: 700, fontSize: (tall ? 88 : 62) * u, lineHeight: 1.18, color: C.espresso, letterSpacing: '-0.01em', whiteSpace: 'nowrap' }}>{it}</div>
              ))}
            </div>
          );
        })}
      </div>
      <div style={{ position: 'absolute', left: (tall ? 80 : 140) * u, bottom: (tall ? 140 : 70) * u, fontFamily: FONT.sans, fontSize: 30 * u, color: C.grind, opacity: prog(f, 40, 14) }}>100% vegetarian · every ingredient on the label</div>
    </AbsoluteFill>
  );
};

const PROMISES = [
  { big: 'Home-style', small: 'Cooked fresh every morning' },
  { big: '~30g protein', small: 'In every paneer main (our estimate)' },
  { big: 'Nothing hidden', small: 'Every ingredient on the label' },
];

const Promise_: React.FC = () => {
  const f = useCurrentFrame();
  const { u } = useLayout();
  const per = 50;
  return (
    <AbsoluteFill style={{ background: C.espresso, alignItems: 'center', justifyContent: 'center', textAlign: 'center', padding: 80 * u }}>
      {PROMISES.map((p, i) => {
        const o = i === 0 ? 1 - prog(f, per - 6, 8, EASE.in) : windowed(f, i * per - 4, i === 2 ? 999 : i * per + per - 6, 8, 8);
        const s = tween(f, i * per, 14, 0.94, 1);
        return (
          <AbsoluteFill key={p.big} style={{ alignItems: 'center', justifyContent: 'center', opacity: o, transform: `scale(${s})` }}>
            <div style={{ fontFamily: FONT.display, fontWeight: 800, fontSize: 150 * u, lineHeight: 1, letterSpacing: '-0.03em', color: i === 1 ? C.lime : C.milk }}>{p.big}</div>
            <div style={{ fontFamily: FONT.serif, fontStyle: 'italic', fontSize: 60 * u, color: C.toast, marginTop: 26 * u }}>{p.small}</div>
          </AbsoluteFill>
        );
      })}
    </AbsoluteFill>
  );
};

/** End: photos shrink into the lime dot, which becomes the full stop of the logo. */
const End: React.FC = () => {
  const f = useCurrentFrame();
  const { u, width, height, tall } = useLayout();
  const collapse = prog(f, 0, 22, EASE.inOut);
  const tile = 340 * u;
  const logoW = 820 * u;
  return (
    <AbsoluteFill style={{ background: C.milk }}>
      {DISHES.map((d, i) => {
        const angle = (i - 1) * 0.5;
        const spread = (tall ? 360 : 520) * u * (1 - collapse);
        const x = width / 2 + Math.sin(angle) * spread * 1.4 - tile / 2;
        const y = height / 2 - tile / 2 + (tall ? (i - 1) * 380 * u * (1 - collapse) : 0);
        const sc = 1 - collapse;
        return (
          <div key={d.img} style={{ position: 'absolute', left: tall ? width / 2 - tile / 2 : x, top: y, width: tile, height: tile, borderRadius: tile / 2 * collapse + 20 * u, overflow: 'hidden', transform: `scale(${sc})`, opacity: sc > 0.02 ? 1 : 0 }}>
            <Img src={staticFile(d.img)} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          </div>
        );
      })}
      <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ opacity: prog(f, 18, 6) }}>
          <Logo width={logoW} color={C.espresso} letters={prog(f, 24, 26, EASE.inOut)} dot={prog(f, 18, 16, EASE.out)} />
        </div>
        <div style={{ fontFamily: FONT.serif, fontStyle: 'italic', fontSize: 80 * u, color: C.espresso, marginTop: 60 * u, opacity: prog(f, 60, 16), transform: `translateY(${(1 - prog(f, 60, 16)) * 16 * u}px)` }}>
          What’s yours?
        </div>
      </AbsoluteFill>
      <AbsoluteFill style={{ background: C.espresso, opacity: prog(f, 168, 12, EASE.in) }} />
    </AbsoluteFill>
  );
};

export const UsualAd: React.FC = () => (
  <AbsoluteFill style={{ background: C.espresso }}>
    <Sequence from={S.open} durationInFrames={S.line - S.open}><Open /></Sequence>
    <Sequence from={S.line} durationInFrames={S.cards - S.line}><Line /></Sequence>
    {DISHES.map((_, i) => (
      <Sequence key={i} from={S.cards + i * 105} durationInFrames={105}><Dish i={i} /></Sequence>
    ))}
    <Sequence from={S.menu} durationInFrames={S.promise - S.menu}><Menu /></Sequence>
    <Sequence from={S.promise} durationInFrames={S.end - S.promise}><Promise_ /></Sequence>
    <Sequence from={S.end} durationInFrames={AD_FRAMES - S.end}><End /></Sequence>
  </AbsoluteFill>
);
