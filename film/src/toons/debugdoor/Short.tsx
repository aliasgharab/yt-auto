import React from 'react';
import {AbsoluteFill, staticFile} from 'remotion';
import {Audio} from '@remotion/media';
import {ToonCanvas} from '../../toon/ToonCanvas';
import {ToonCaptions, Word} from '../../toon/ToonCaptions';
import words from '../../../public/voice/debugdoor.words.json';
import {DEBUGDOOR, DURATION} from './story';

export const ToonDebugdoor_DURATION = DURATION;

/** thumb: true renders a clean frame for thumbnails (no captions, no audio) */
export const ToonDebugdoor: React.FC<{thumb?: boolean}> = ({thumb = false}) => (
  <AbsoluteFill style={{backgroundColor: '#000'}}>
    <ToonCanvas short={DEBUGDOOR} />
    {thumb ? null : (
      <>
        <ToonCaptions words={words as Word[]} accent={['6,000']} />
        <Audio src={staticFile('voice/debugdoor.wav')} />
        <Audio src={staticFile('sfx/debugdoor_bed.wav')} volume={0.28} />
      </>
    )}
  </AbsoluteFill>
);
