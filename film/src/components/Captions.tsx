import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { C, FONT } from '../brand/tokens';
import { prog } from '../lib/anim';
import { FPS, LINES } from '../lib/timing';

/** Optional burned-in subtitles (the same text as captions/*.srt). Off in the master. */
export const Captions: React.FC = () => {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  const line = LINES.find((l) => t >= l.start && t <= l.end + 0.25);
  if (!line) return null;
  const local = frame - Math.round(line.start * FPS);
  return (
    <AbsoluteFill style={{ justifyContent: 'flex-end', alignItems: 'center', paddingBottom: 54, pointerEvents: 'none' }}>
      <div
        style={{
          maxWidth: 1300,
          padding: '10px 22px',
          borderRadius: 8,
          background: 'rgba(28,26,23,0.82)',
          color: C.milk,
          fontFamily: FONT.sans,
          fontWeight: 500,
          fontSize: 32,
          lineHeight: 1.35,
          textAlign: 'center',
          opacity: prog(local, 0, 5),
        }}
      >
        {line.text}
      </div>
    </AbsoluteFill>
  );
};
