import React from 'react';
import { Composition, Folder } from 'remotion';
import './brand/fonts';
import { H, W } from './brand/tokens';
import { DURATION, FPS } from './lib/timing';
import { PitchFilm } from './PitchFilm';
import { SMASH_FPS, SMASH_FRAMES, SmashAnimatic } from './smash/SmashAnimatic';

export const RemotionRoot: React.FC = () => (
  <Folder name="the-usual">
    <Composition
      id="PitchFilm"
      component={PitchFilm}
      durationInFrames={DURATION}
      fps={FPS}
      width={W}
      height={H}
      defaultProps={{ captions: false, audio: null }}
    />
    <Composition id="SmashAnimatic" component={SmashAnimatic} durationInFrames={SMASH_FRAMES} fps={SMASH_FPS} width={1080} height={1920} />
  </Folder>
);
