import React from 'react';
import { Composition, Folder } from 'remotion';
import './brand/fonts';
import { H, W } from './brand/tokens';
import { DURATION, FPS } from './lib/timing';
import { PitchFilm } from './PitchFilm';
import { AD_FPS, AD_FRAMES, UsualAd } from './ad/UsualAd';
import { POLISH_FPS, POLISH_FRAMES, Polished } from './polish/Polished';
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
    <Composition id="UsualAd" component={UsualAd} durationInFrames={AD_FRAMES} fps={AD_FPS} width={1080} height={1920} />
    <Composition id="UsualAdWide" component={UsualAd} durationInFrames={AD_FRAMES} fps={AD_FPS} width={1920} height={1080} />
    <Composition id="Polished" component={Polished} durationInFrames={POLISH_FRAMES} fps={POLISH_FPS} width={1920} height={1080} />
  </Folder>
);
