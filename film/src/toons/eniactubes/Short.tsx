import React from 'react';
import {AbsoluteFill, staticFile} from 'remotion';
import {Audio} from '@remotion/media';
import {ToonCanvas} from '../../toon/ToonCanvas';
import {ToonCaptions, Word} from '../../toon/ToonCaptions';
import words from '../../../public/voice/eniactubes.words.json';
import {DURATION, ENIACTUBES} from './story';

export const ToonEniactubes_DURATION = DURATION;

/** thumb: true renders a clean frame for thumbnails (no captions, no audio) */
export const ToonEniactubes: React.FC<{thumb?: boolean}> = ({thumb = false}) => (
  <AbsoluteFill style={{backgroundColor: '#000'}}>
    <ToonCanvas short={ENIACTUBES} />
    {thumb ? null : (
      <>
        <ToonCaptions words={words as Word[]} accent={['17,000']} />
        <Audio src={staticFile('voice/eniactubes.wav')} />
        <Audio src={staticFile('sfx/eniactubes_bed.wav')} volume={0.28} />
      </>
    )}
  </AbsoluteFill>
);
