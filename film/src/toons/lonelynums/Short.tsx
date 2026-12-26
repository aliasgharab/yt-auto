import React from 'react';
import {AbsoluteFill, staticFile} from 'remotion';
import {Audio} from '@remotion/media';
import {ToonCanvas} from '../../toon/ToonCanvas';
import {ToonCaptions, Word} from '../../toon/ToonCaptions';
import words from '../../../public/voice/lonelynums.words.json';
import {DURATION, LONELYNUMS} from './story';

export const ToonLonelynums_DURATION = DURATION;

/** thumb: true renders a clean frame for thumbnails (no captions, no audio) */
export const ToonLonelynums: React.FC<{thumb?: boolean}> = ({thumb = false}) => (
  <AbsoluteFill style={{backgroundColor: '#000'}}>
    <ToonCanvas short={LONELYNUMS} />
    {thumb ? null : (
      <>
        <ToonCaptions words={words as Word[]} />
        <Audio src={staticFile('voice/lonelynums.wav')} />
        <Audio src={staticFile('sfx/lonelynums_bed.wav')} volume={0.28} />
      </>
    )}
  </AbsoluteFill>
);
