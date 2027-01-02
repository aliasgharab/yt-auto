import React from 'react';
import {AbsoluteFill, staticFile} from 'remotion';
import {Audio} from '@remotion/media';
import {ToonCanvas} from '../../toon/ToonCanvas';
import {ToonCaptions, Word} from '../../toon/ToonCaptions';
import words from '../../../public/voice/cuckooegg.words.json';
import {CUCKOOEGG, DURATION} from './story';

export const ToonCuckooegg_DURATION = DURATION;

/** thumb: true renders a clean frame for thumbnails (no captions, no audio) */
export const ToonCuckooegg: React.FC<{thumb?: boolean}> = ({thumb = false}) => (
  <AbsoluteFill style={{backgroundColor: '#000'}}>
    <ToonCanvas short={CUCKOOEGG} />
    {thumb ? null : (
      <>
        <ToonCaptions words={words as Word[]} />
        <Audio src={staticFile('voice/cuckooegg.wav')} />
        <Audio src={staticFile('sfx/cuckooegg_bed.wav')} volume={0.28} />
      </>
    )}
  </AbsoluteFill>
);
