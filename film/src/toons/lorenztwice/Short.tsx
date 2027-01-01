import React from 'react';
import {AbsoluteFill, staticFile} from 'remotion';
import {Audio} from '@remotion/media';
import {ToonCanvas} from '../../toon/ToonCanvas';
import {ToonCaptions, Word} from '../../toon/ToonCaptions';
import words from '../../../public/voice/lorenztwice.words.json';
import {DURATION, LORENZ} from './story';

export const ToonLorenztwice_DURATION = DURATION;

/** thumb: true renders a clean frame for thumbnails (no captions, no audio) */
export const ToonLorenztwice: React.FC<{thumb?: boolean}> = ({thumb = false}) => (
  <AbsoluteFill style={{backgroundColor: '#000'}}>
    <ToonCanvas short={LORENZ} />
    {thumb ? null : (
      <>
        <ToonCaptions words={words as Word[]} accent={['4000']} />
        <Audio src={staticFile('voice/lorenztwice.wav')} />
        <Audio src={staticFile('sfx/lorenztwice_bed.wav')} volume={0.28} />
      </>
    )}
  </AbsoluteFill>
);
