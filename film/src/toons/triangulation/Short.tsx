import React from 'react';
import {AbsoluteFill, staticFile} from 'remotion';
import {Audio} from '@remotion/media';
import {ToonCanvas} from '../../toon/ToonCanvas';
import {ToonCaptions, Word} from '../../toon/ToonCaptions';
import words from '../../../public/voice/triangulation.words.json';
import {DURATION, TRIANGULATION} from './story';

export const ToonTriangulation_DURATION = DURATION;

/** thumb: true renders a clean frame for thumbnails (no captions, no audio) */
export const ToonTriangulation: React.FC<{thumb?: boolean}> = ({thumb = false}) => (
  <AbsoluteFill style={{backgroundColor: '#000'}}>
    <ToonCanvas short={TRIANGULATION} />
    {thumb ? null : (
      <>
        <ToonCaptions words={words as Word[]} />
        <Audio src={staticFile('voice/triangulation.wav')} />
        <Audio src={staticFile('sfx/triangulation_bed.wav')} volume={0.28} />
      </>
    )}
  </AbsoluteFill>
);
