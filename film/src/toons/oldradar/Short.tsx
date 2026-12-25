import React from 'react';
import {AbsoluteFill, staticFile} from 'remotion';
import {Audio} from '@remotion/media';
import {ToonCanvas} from '../../toon/ToonCanvas';
import {ToonCaptions, Word} from '../../toon/ToonCaptions';
import words from '../../../public/voice/oldradar.words.json';
import {DURATION, OLDRADAR} from './story';

export const ToonOldradar_DURATION = DURATION;

/** thumb: true renders a clean frame for thumbnails (no captions, no audio) */
export const ToonOldradar: React.FC<{thumb?: boolean}> = ({thumb = false}) => (
  <AbsoluteFill style={{backgroundColor: '#000'}}>
    <ToonCanvas short={OLDRADAR} />
    {thumb ? null : (
      <>
        <ToonCaptions words={words as Word[]} accent={['road']} />
        <Audio src={staticFile('voice/oldradar.wav')} />
        <Audio src={staticFile('sfx/oldradar_bed.wav')} volume={0.28} />
      </>
    )}
  </AbsoluteFill>
);
