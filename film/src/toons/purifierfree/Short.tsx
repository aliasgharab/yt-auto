import React from 'react';
import {AbsoluteFill, staticFile} from 'remotion';
import {Audio} from '@remotion/media';
import {ToonCanvas} from '../../toon/ToonCanvas';
import {ToonCaptions, Word} from '../../toon/ToonCaptions';
import words from '../../../public/voice/purifierfree.words.json';
import {DURATION, PURIFIERFREE} from './story';

export const ToonPurifierfree_DURATION = DURATION;

/** thumb: true renders a clean frame for thumbnails (no captions, no audio) */
export const ToonPurifierfree: React.FC<{thumb?: boolean}> = ({thumb = false}) => (
  <AbsoluteFill style={{backgroundColor: '#000'}}>
    <ToonCanvas short={PURIFIERFREE} />
    {thumb ? null : (
      <>
        <ToonCaptions words={words as Word[]} accent={['finland']} />
        <Audio src={staticFile('voice/purifierfree.wav')} />
        <Audio src={staticFile('sfx/purifierfree_bed.wav')} volume={0.28} />
      </>
    )}
  </AbsoluteFill>
);
