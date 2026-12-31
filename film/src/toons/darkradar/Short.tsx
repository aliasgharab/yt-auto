import React from 'react';
import {AbsoluteFill, staticFile} from 'remotion';
import {Audio} from '@remotion/media';
import {ToonCanvas} from '../../toon/ToonCanvas';
import {ToonCaptions, Word} from '../../toon/ToonCaptions';
import words from '../../../public/voice/darkradar.words.json';
import {DARKRADAR, DURATION} from './story';

export const ToonDarkradar_DURATION = DURATION;

/** thumb: true renders a clean frame for thumbnails (no captions, no audio) */
export const ToonDarkradar: React.FC<{thumb?: boolean}> = ({thumb = false}) => (
  <AbsoluteFill style={{backgroundColor: '#000'}}>
    <ToonCanvas short={DARKRADAR} />
    {thumb ? null : (
      <>
        <ToonCaptions words={words as Word[]} accent={[]} />
        <Audio src={staticFile('voice/darkradar.wav')} />
        <Audio src={staticFile('sfx/darkradar_bed.wav')} volume={0.28} />
      </>
    )}
  </AbsoluteFill>
);
