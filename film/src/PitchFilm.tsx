import React from 'react';
import { AbsoluteFill, Html5Audio, Sequence, staticFile } from 'remotion';
import { C } from './brand/tokens';
import { Captions } from './components/Captions';
import { type SceneId, sceneFrom, sceneLen } from './lib/timing';
import { S01Hook } from './scenes/S01Hook';
import { S02Problem } from './scenes/S02Problem';
import { S03WhyNow } from './scenes/S03WhyNow';
import { S04Reveal } from './scenes/S04Reveal';
import { S05Clean } from './scenes/S05Clean';
import { S06Model } from './scenes/S06Model';
import { S07Validation } from './scenes/S07Validation';
import { S08Economics } from './scenes/S08Economics';
import { S09Market } from './scenes/S09Market';
import { S10Team } from './scenes/S10Team';
import { S11Close } from './scenes/S11Close';

export type PitchFilmProps = {
  /** Burn in subtitles (the master ships clean, with captions as .srt/.vtt sidecars). */
  captions: boolean;
  /** Mixed soundtrack to preview in the Studio, e.g. "audio/mix/af_heart.wav". Renders are muted and muxed by ffmpeg. */
  audio: string | null;
};

const SCENES: [SceneId, React.FC][] = [
  ['s01', S01Hook],
  ['s02', S02Problem],
  ['s03', S03WhyNow],
  ['s04', S04Reveal],
  ['s05', S05Clean],
  ['s06', S06Model],
  ['s07', S07Validation],
  ['s08', S08Economics],
  ['s09', S09Market],
  ['s10', S10Team],
  ['s11', S11Close],
];

/** Frames a scene stays mounted after the next one starts, so the next can transition over it. */
const TAIL = 32;

export const PitchFilm: React.FC<PitchFilmProps> = ({ captions, audio }) => (
  <AbsoluteFill style={{ background: C.espresso }}>
    {SCENES.map(([id, Comp], i) => (
      <Sequence key={id} name={id} from={sceneFrom(id)} durationInFrames={sceneLen(id) + (i < SCENES.length - 1 ? TAIL : 0)}>
        <Comp />
      </Sequence>
    ))}
    {captions ? <Captions /> : null}
    {audio ? <Html5Audio src={staticFile(audio)} /> : null}
  </AbsoluteFill>
);
