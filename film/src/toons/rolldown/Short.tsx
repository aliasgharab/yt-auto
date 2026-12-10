import React from 'react';
import {AbsoluteFill, staticFile} from 'remotion';
import {Audio} from '@remotion/media';
import {ToonCanvas} from '../../toon/ToonCanvas';
import {ToonCaptions, Word} from '../../toon/ToonCaptions';
import words from '../../../public/voice/rolldown.words.json';
import {DURATION, ROLLDOWN} from './story';

export const ToonRolldown_DURATION = DURATION;

/** thumb: true renders a clean frame for thumbnails (no captions, no audio) */
export const ToonRolldown: React.FC<{thumb?: boolean}> = ({thumb = false}) => (
  <AbsoluteFill style={{backgroundColor: '#000'}}>
    <ToonCanvas short={ROLLDOWN} />
    {thumb ? null : (
      <>
        <ToonCaptions words={words as Word[]} />
        <Audio src={staticFile('voice/rolldown.wav')} />
        <Audio src={staticFile('sfx/rolldown_bed.wav')} volume={0.28} />
      </>
    )}
  </AbsoluteFill>
);
