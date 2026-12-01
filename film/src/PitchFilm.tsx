import React from 'react';
import { AbsoluteFill, Html5Audio, Sequence, staticFile } from 'remotion';
import { C } from './brand/tokens';
import { Captions } from './components/Captions';
import { type SceneId, sceneFrom, sceneLen } from './lib/timing';
import { S01Hook } from './scenes/S01Hook';
import { S02Problem } from './scenes/S02Problem';
import { S03Reveal } from './scenes/S03Reveal';
import { S04Model } from './scenes/S04Model';
import { S05Market } from './scenes/S05Market';
import { S06Validation } from './scenes/S06Validation';
import { S07Economics } from './scenes/S07Economics';
import { S08Execution } from './scenes/S08Execution';
import { S09Team } from './scenes/S09Team';
import { S10Close } from './scenes/S10Close';

export type PitchFilmProps = {
  /** Burn in subtitles (the master ships clean, with captions as .srt/.vtt sidecars). */
  captions: boolean;
  /** Mixed soundtrack to preview in the Studio, e.g. "audio/mix/af_heart.wav". Renders are muted and muxed by ffmpeg. */
  audio: string | null;
};

const SCENES: [SceneId, React.FC][] = [
  ['s01', S01Hook],
  ['s02', S02Problem],
  ['s03', S03Reveal],
  ['s04', S04Model],
  ['s05', S05Market],
  ['s06', S06Validation],
  ['s07', S07Economics],
  ['s08', S08Execution],
  ['s09', S09Team],
  ['s10', S10Close],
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
