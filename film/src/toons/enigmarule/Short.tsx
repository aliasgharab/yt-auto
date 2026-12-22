import React from 'react';
import {AbsoluteFill, staticFile} from 'remotion';
import {Audio} from '@remotion/media';
import {ToonCanvas} from '../../toon/ToonCanvas';
import {ToonCaptions, Word} from '../../toon/ToonCaptions';
import words from '../../../public/voice/enigmarule.words.json';
import {DURATION, ENIGMARULE} from './story';

export const ToonEnigmarule_DURATION = DURATION;

/** thumb: true renders a clean frame for thumbnails (no captions, no audio) */
export const ToonEnigmarule: React.FC<{thumb?: boolean}> = ({thumb = false}) => (
  <AbsoluteFill style={{backgroundColor: '#000'}}>
    <ToonCanvas short={ENIGMARULE} />
    {thumb ? null : (
      <>
        <ToonCaptions words={words as Word[]} />
        <Audio src={staticFile('voice/enigmarule.wav')} />
        <Audio src={staticFile('sfx/enigmarule_bed.wav')} volume={0.28} />
      </>
    )}
  </AbsoluteFill>
);
