import React from 'react';
import {AbsoluteFill, staticFile} from 'remotion';
import {Audio} from '@remotion/media';
import {ToonCanvas} from '../../toon/ToonCanvas';
import {ToonCaptions, Word} from '../../toon/ToonCaptions';
import words from '../../../public/voice/cillies.words.json';
import {CILLIES, DURATION} from './story';

export const ToonCillies_DURATION = DURATION;

/** thumb: true renders a clean frame for thumbnails (no captions, no audio) */
export const ToonCillies: React.FC<{thumb?: boolean}> = ({thumb = false}) => (
  <AbsoluteFill style={{backgroundColor: '#000'}}>
    <ToonCanvas short={CILLIES} />
    {thumb ? null : (
      <>
        <ToonCaptions words={words as Word[]} accent={['cil']} />
        <Audio src={staticFile('voice/cillies.wav')} />
        <Audio src={staticFile('sfx/cillies_bed.wav')} volume={0.28} />
      </>
    )}
  </AbsoluteFill>
);
