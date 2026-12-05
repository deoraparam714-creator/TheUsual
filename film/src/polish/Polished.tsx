import React from 'react';
import { AbsoluteFill, OffthreadVideo, Sequence, interpolate, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { UsualAd } from '../ad/UsualAd';
import { Logo } from '../brand/Logo';
import { C, EASE, FONT } from '../brand/tokens';
import { prog } from '../lib/anim';
import edl from '../data/polish.json';

/**
 * The founders' own film, polished: dead air removed, camera moves, transitions, name tags and a
 * logo bug, then a lime-dot flood into the 32 s brand tail (UsualAd from its frame 30).
 * Audio is mixed separately (audio/scripts/polish_audio.py) and muxed after render.
 */
type Seg = (typeof edl.segments)[number] & { bright?: number; tag?: boolean };
const FPS = edl.fps;
const SEGS = edl.segments as Seg[];
const LEN = SEGS.map((s) => Math.round((s.out - s.in) * FPS));
const START = LEN.map((_, i) => LEN.slice(0, i).reduce((a, b) => a + b, 0));
export const POLISH_CUT = LEN.reduce((a, b) => a + b, 0); // where the tail takes over
const TAIL = 990 - edl.tailSkip;
export const POLISH_FRAMES = POLISH_CUT + TAIL;
export const POLISH_FPS = FPS;
export const polishTimeline = SEGS.map((s, i) => ({ ...s, start: START[i], frames: LEN[i] }));

const T = 5; // transition half-length in frames
const NAMES: Record<string, string> = { HARSH: 'Harsh Dubey', PARAM: 'Param Deora' };

const NameTag: React.FC<{ who: string; dur: number }> = ({ who, dur }) => {
  const f = useCurrentFrame();
  const inP = prog(f, 6, 14, EASE.out);
  const outP = prog(f, Math.min(dur - 12, 66), 10, EASE.in);
  const p = inP * (1 - outP);
  return (
    <div style={{ position: 'absolute', left: 64, top: 60, display: 'flex', alignItems: 'center', gap: 18, padding: '16px 26px 16px 20px', borderRadius: 18, background: 'rgba(28,26,23,0.78)', opacity: p, transform: `translateX(${(1 - p) * -40}px)` }}>
      <div style={{ width: 18, height: 18, borderRadius: 9, background: C.lime, transform: `scale(${prog(f, 10, 12, EASE.out)})` }} />
      <div>
        <div style={{ fontFamily: FONT.display, fontWeight: 800, fontSize: 40, lineHeight: 1, color: C.milk, letterSpacing: '-0.01em' }}>{NAMES[who]}</div>
        <div style={{ fontFamily: FONT.sans, fontWeight: 500, fontSize: 24, color: C.toast, marginTop: 6 }}>Co-founder, the usual.</div>
      </div>
    </div>
  );
};

const Segment: React.FC<{ i: number }> = ({ i }) => {
  const f = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const s = SEGS[i];
  const dur = LEN[i];
  const enter = i > 0 ? SEGS[i - 1].exit : 'fade';
  const exit = s.exit;

  // Camera move inside the shot
  let k = 1;
  if (s.move === 'push') k = interpolate(f, [0, dur], [1.0, 1.07]);
  if (s.move === 'pull') k = interpolate(f, [0, dur], [1.08, 1.0]);
  if (s.move === 'snap') k = f < 10 ? interpolate(prog(f, 0, 10, EASE.out), [0, 1], [1.18, 1.04]) : interpolate(f, [10, dur], [1.04, 1.07]);

  // Transitions: handled inside each shot (no overlap), so no frame from the neighbouring take leaks in
  let tx = 0;
  let blur = 0;
  let flash = 0;
  const a = 1 - prog(f, 0, T, EASE.out); // 1 → 0 over the first T frames
  const b = prog(f, dur - T, T, EASE.in); // 0 → 1 over the last T frames
  if (enter === 'zoom') { k *= 1 + 0.28 * a; blur = Math.max(blur, 14 * a); flash = Math.max(flash, 0.22 * a); }
  if (enter === 'whipL') { tx += 34 * a; blur = Math.max(blur, 34 * a); }
  if (enter === 'whipR') { tx -= 34 * a; blur = Math.max(blur, 34 * a); }
  if (exit === 'zoom') { k *= 1 + 0.28 * b; blur = Math.max(blur, 14 * b); flash = Math.max(flash, 0.22 * b); }
  if (exit === 'whipL') { tx -= 34 * b; blur = Math.max(blur, 34 * b); }
  if (exit === 'whipR') { tx += 34 * b; blur = Math.max(blur, 34 * b); }
  const fadeIn = enter === 'fade' ? prog(f, 0, 8) : 1;

  // Lime dot pops on "comes in!" and floods the frame, matching the tail's own opening
  const diag = Math.hypot(width, height);
  const dotStart = dur - 11; // pops on "in!"
  const dotR = exit === 'dot' ? interpolate(prog(f, dotStart, 4, EASE.out), [0, 1], [0, 26]) + prog(f, dotStart + 4, 7, EASE.inOut) * diag : 0;

  return (
    <AbsoluteFill style={{ background: C.espresso, opacity: fadeIn }}>
      <AbsoluteFill style={{ transform: `translateX(${tx}%) scale(${k})`, transformOrigin: '50% 86%', filter: `${blur > 0.3 ? `blur(${blur.toFixed(1)}px) ` : ''}brightness(${s.bright ?? 1}) contrast(1.03)` }}>
        <OffthreadVideo src={staticFile('polish/founders.mp4')} trimBefore={Math.round(s.in * FPS)} muted style={{ width: '100%', height: '100%' }} />
      </AbsoluteFill>
      <AbsoluteFill style={{ background: 'radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.32) 100%)' }} />
      {flash > 0.01 ? <AbsoluteFill style={{ background: C.milk, opacity: flash }} /> : null}
      {s.tag ? <NameTag who={s.who} dur={dur} /> : null}
      {dotR > 0 ? (
        <svg width={width} height={height} style={{ position: 'absolute', inset: 0 }}>
          <circle cx={width / 2} cy={height / 2} r={dotR} fill={C.lime} />
        </svg>
      ) : null}
    </AbsoluteFill>
  );
};

const LogoBug: React.FC = () => {
  const f = useCurrentFrame();
  const o = prog(f, 10, 14) * (1 - prog(f, POLISH_CUT - 26, 8, EASE.in));
  return (
    <div style={{ position: 'absolute', right: 64, top: 64, opacity: o * 0.92, filter: 'drop-shadow(0 2px 10px rgba(0,0,0,0.35))' }}>
      <Logo variant="oneline" width={210} color={C.milk} letters={prog(f, 12, 18, EASE.inOut)} dot={prog(f, 22, 10, EASE.out)} />
    </div>
  );
};

export const Polished: React.FC = () => (
  <AbsoluteFill style={{ background: C.espresso }}>
    {/* Tail sits underneath; it is fully covered by the founders' film until the cut. */}
    <Sequence from={POLISH_CUT - edl.tailSkip}>
      <UsualAd />
    </Sequence>
    {SEGS.map((_, i) => (
      <Sequence key={i} from={START[i]} durationInFrames={LEN[i]}>
        <Segment i={i} />
      </Sequence>
    ))}
    <Sequence from={0} durationInFrames={POLISH_CUT}>
      <LogoBug />
    </Sequence>
  </AbsoluteFill>
);
