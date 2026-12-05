import React from 'react';
import { AbsoluteFill, Sequence, useCurrentFrame } from 'remotion';
import { Logo } from '../brand/Logo';
import { C, EASE, FONT } from '../brand/tokens';
import { prog } from '../lib/anim';
import script from '../data/smash.json';
import timing from '../data/smash-timing.json';

/**
 * Rehearsal animatic for the 120-second Abhijit pitch: a vertical, teleprompter-style storyboard.
 * Each beat shows where and how to shoot it; each line lights up as the temp read speaks it.
 */
export const SMASH_FPS = timing.fps;
export const SMASH_FRAMES = timing.durationInFrames;
const f = (s: number) => Math.round(s * SMASH_FPS);
const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

const WHO: Record<string, { bg: string; fg: string; label: string }> = {
  PARAM: { bg: C.lime, fg: C.espresso, label: 'PARAM' },
  HARSH: { bg: C.toast, fg: C.espresso, label: 'HARSH' },
  BOTH: { bg: C.milk, fg: C.espresso, label: 'BOTH' },
  EXTRA: { bg: C.bean, fg: C.milk, label: 'COWORKER' },
};

const label: React.CSSProperties = { fontFamily: FONT.sans, fontWeight: 600, fontSize: 24, letterSpacing: '0.18em', textTransform: 'uppercase', color: C.crema };

const Beat: React.FC<{ index: number }> = ({ index }) => {
  const frame = useCurrentFrame();
  const b = script.beats[index];
  const bt = timing.beats[index];
  const base = f(bt.start);
  const lines = timing.lines.filter((l) => l.beat === b.id);
  const isEnd = b.id === 'b10';
  const endCard = isEnd ? 1 - prog(frame, f(3.0) - 8, 8) : 0;

  return (
    <AbsoluteFill style={{ background: C.espresso, padding: '84px 72px 0', color: C.milk, opacity: prog(frame, 0, 8) }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
        <span style={{ ...label, color: C.lime }}>Beat {String(index + 1).padStart(2, '0')} / {script.beats.length}</span>
        <span style={{ ...label, letterSpacing: '0.08em' }}>{mmss(bt.start)}–{mmss(bt.end)}</span>
      </div>
      <div style={{ fontFamily: FONT.display, fontWeight: 800, fontSize: 76, lineHeight: 1.02, letterSpacing: '-2px', marginTop: 14 }}>{b.name}</div>

      <div style={{ marginTop: 30, display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ fontFamily: FONT.sans, fontSize: 28, color: C.toast }}>
          <span style={{ ...label, fontSize: 20, marginRight: 14 }}>Where</span>
          {b.where}
        </div>
        <div style={{ fontFamily: FONT.sans, fontSize: 28, color: C.toast }}>
          <span style={{ ...label, fontSize: 20, marginRight: 14 }}>Shot</span>
          {b.shot}
        </div>
        <div style={{ fontFamily: FONT.sans, fontSize: 24, lineHeight: 1.35, color: C.crema }}>{b.camera}</div>
      </div>

      <div style={{ height: 2, background: C.roast, margin: '34px 0 30px' }} />

      {/* The lines: past dim, current bright, next faint */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 22, minHeight: 640 }}>
        {lines.map((l, i) => {
          const s = f(l.start) - base;
          const e = f(l.end) - base;
          const state = frame < s - 2 ? 'next' : frame <= e + 6 ? 'now' : 'past';
          const w = WHO[l.who];
          return (
            <div key={i} style={{ display: 'flex', gap: 20, alignItems: 'flex-start', opacity: state === 'now' ? 1 : state === 'past' ? 0.45 : 0.22 }}>
              <span style={{ flexShrink: 0, marginTop: 10, padding: '6px 12px', borderRadius: 8, background: w.bg, color: w.fg, fontFamily: FONT.sans, fontWeight: 700, fontSize: 18, letterSpacing: '0.1em' }}>{w.label}</span>
              <span style={{ fontFamily: FONT.display, fontWeight: state === 'now' ? 800 : 700, fontSize: 50, lineHeight: 1.12, letterSpacing: '-1px', color: C.milk }}>{l.text}</span>
            </div>
          );
        })}
      </div>

      <div style={{ position: 'absolute', left: 72, right: 72, top: 1390 }}>
        <div style={label}>Action</div>
        <div style={{ fontFamily: FONT.serif, fontStyle: 'italic', fontSize: 36, lineHeight: 1.22, color: C.toast, marginTop: 10 }}>{b.action}</div>
      </div>

      <div style={{ position: 'absolute', left: 72, right: 72, top: 1700 }}>
        <div style={label}>On-screen text</div>
        <div style={{ marginTop: 10, display: 'inline-block', padding: '12px 20px', borderRadius: 10, background: C.milk, color: C.espresso, fontFamily: FONT.display, fontWeight: 700, fontSize: 32 }}>{b.super}</div>
      </div>

      {isEnd && endCard > 0 ? (
        <AbsoluteFill style={{ background: C.espresso, alignItems: 'center', justifyContent: 'center', opacity: endCard }}>
          <Logo width={620} color={C.milk} dot={prog(frame, 4, 14, EASE.out)} letters={prog(frame, 8, 24, EASE.out)} />
          <div style={{ fontFamily: FONT.serif, fontStyle: 'italic', fontSize: 72, color: C.lime, marginTop: 50 }}>Same time tomorrow?</div>
          <div style={{ fontFamily: FONT.sans, fontSize: 30, color: C.crema, marginTop: 30 }}>End card · 3 seconds · WhatsApp [+91 _____]</div>
        </AbsoluteFill>
      ) : null}
    </AbsoluteFill>
  );
};

const Progress: React.FC = () => {
  const frame = useCurrentFrame();
  const total = timing.seconds;
  return (
    <div style={{ position: 'absolute', left: 72, right: 72, bottom: 66, display: 'flex', gap: 6 }}>
      {timing.beats.map((b) => {
        const w = ((b.end - b.start) / total) * 100;
        const p = Math.max(0, Math.min(1, (frame / SMASH_FPS - b.start) / (b.end - b.start)));
        return (
          <div key={b.id} style={{ width: `${w}%`, height: 8, borderRadius: 4, background: C.roast, overflow: 'hidden' }}>
            <div style={{ width: `${p * 100}%`, height: '100%', background: C.lime }} />
          </div>
        );
      })}
    </div>
  );
};

export const SmashAnimatic: React.FC = () => (
  <AbsoluteFill style={{ background: C.espresso }}>
    {timing.beats.map((b, i) => (
      <Sequence key={b.id} from={f(b.start)} durationInFrames={f(b.end) - f(b.start)}>
        <Beat index={i} />
      </Sequence>
    ))}
    <Sequence from={0} durationInFrames={f(timing.beats[0].start)}>
      <AbsoluteFill style={{ background: C.espresso }} />
    </Sequence>
    <Progress />
    <div style={{ position: 'absolute', left: 72, right: 72, bottom: 18, fontFamily: FONT.sans, fontSize: 18, letterSpacing: '0.12em', textTransform: 'uppercase', color: C.crema, opacity: 0.7 }}>
      Rehearsal animatic · synthetic temp voices
    </div>
  </AbsoluteFill>
);
