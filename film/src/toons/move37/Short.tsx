import React from 'react';
import {AbsoluteFill, staticFile} from 'remotion';
import {Audio} from '@remotion/media';
import {ToonCanvas} from '../../toon/ToonCanvas';
import {ToonCaptions, Word} from '../../toon/ToonCaptions';
import words from '../../../public/voice/move37.words.json';
import {DURATION, MOVE37} from './story';

export const ToonMove37_DURATION = DURATION;

/** thumb: true renders a clean frame for thumbnails (no captions, no audio) */
export const ToonMove37: React.FC<{thumb?: boolean}> = ({thumb = false}) => (
  <AbsoluteFill style={{backgroundColor: '#000'}}>
    <ToonCanvas short={MOVE37} />
    {thumb ? null : (
      <>
        <ToonCaptions words={words as Word[]} accent={['37']} />
        <Audio src={staticFile('voice/move37.wav')} />
        <Audio src={staticFile('sfx/move37_bed.wav')} volume={0.28} />
      </>
    )}
  </AbsoluteFill>
);
