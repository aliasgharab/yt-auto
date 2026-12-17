import React from 'react';
import {AbsoluteFill, staticFile} from 'remotion';
import {Audio} from '@remotion/media';
import {ToonCanvas} from '../../toon/ToonCanvas';
import {ToonCaptions, Word} from '../../toon/ToonCaptions';
import words from '../../../public/voice/resumedice.words.json';
import {DURATION, RESUMEDICE} from './story';

export const ToonResumedice_DURATION = DURATION;

/** thumb: true renders a clean frame for thumbnails (no captions, no audio) */
export const ToonResumedice: React.FC<{thumb?: boolean}> = ({thumb = false}) => (
  <AbsoluteFill style={{backgroundColor: '#000'}}>
    <ToonCanvas short={RESUMEDICE} />
    {thumb ? null : (
      <>
        <ToonCaptions words={words as Word[]} accent={['first']} />
        <Audio src={staticFile('voice/resumedice.wav')} />
        <Audio src={staticFile('sfx/resumedice_bed.wav')} volume={0.28} />
      </>
    )}
  </AbsoluteFill>
);
