import React from 'react';
import { Composition, Folder } from 'remotion';
import './brand/fonts';
import { H, W } from './brand/tokens';
import { DURATION, FPS } from './lib/timing';
import { PitchFilm } from './PitchFilm';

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
  </Folder>
);
