import React from 'react';
import {AbsoluteFill, staticFile} from 'remotion';
import {Audio} from '@remotion/media';
import {ToonCanvas} from '../../toon/ToonCanvas';
import {ToonCaptions, Word} from '../../toon/ToonCaptions';
import words from '../../../public/voice/fakepage.words.json';
import {DURATION, FAKEPAGE} from './story';

export const ToonFakepage_DURATION = DURATION;

/** thumb: true renders a clean frame for thumbnails (no captions, no audio) */
export const ToonFakepage: React.FC<{thumb?: boolean}> = ({thumb = false}) => (
  <AbsoluteFill style={{backgroundColor: '#000'}}>
    <ToonCanvas short={FAKEPAGE} />
    {thumb ? null : (
      <>
        <ToonCaptions words={words as Word[]} />
        <Audio src={staticFile('voice/fakepage.wav')} />
        <Audio src={staticFile('sfx/fakepage_bed.wav')} volume={0.28} />
      </>
    )}
  </AbsoluteFill>
);
