import React from 'react';
import {AbsoluteFill, staticFile} from 'remotion';
import {Audio} from '@remotion/media';
import {ToonCanvas} from '../../toon/ToonCanvas';
import {ToonCaptions, Word} from '../../toon/ToonCaptions';
import words from '../../../public/voice/phreak.words.json';
import {DURATION, PHREAK} from './story';

export const PHREAK_DURATION = DURATION;

/** thumb: true renders a clean frame for thumbnails (no captions, no audio) */
export const ToonPhreak: React.FC<{thumb?: boolean}> = ({thumb = false}) => (
  <AbsoluteFill style={{backgroundColor: '#000'}}>
    <ToonCanvas short={PHREAK} />
    {thumb ? null : (
      <>
        <ToonCaptions words={words as Word[]} accent={['free', 'whistle']} />
        <Audio src={staticFile('voice/phreak.wav')} />
        <Audio src={staticFile('sfx/phreak_bed.wav')} volume={0.35} />
      </>
    )}
  </AbsoluteFill>
);
