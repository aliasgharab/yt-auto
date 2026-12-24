import React from 'react';
import {AbsoluteFill, staticFile} from 'remotion';
import {Audio} from '@remotion/media';
import {ToonCanvas} from '../../toon/ToonCanvas';
import {ToonCaptions, Word} from '../../toon/ToonCaptions';
import words from '../../../public/voice/ringingclone.words.json';
import {DURATION, RINGINGCLONE} from './story';

export const ToonRingingclone_DURATION = DURATION;

/** thumb: true renders a clean frame for thumbnails (no captions, no audio) */
export const ToonRingingclone: React.FC<{thumb?: boolean}> = ({thumb = false}) => (
  <AbsoluteFill style={{backgroundColor: '#000'}}>
    <ToonCanvas short={RINGINGCLONE} />
    {thumb ? null : (
      <>
        <ToonCaptions words={words as Word[]} />
        <Audio src={staticFile('voice/ringingclone.wav')} />
        <Audio src={staticFile('sfx/ringingclone_bed.wav')} volume={0.28} />
      </>
    )}
  </AbsoluteFill>
);
