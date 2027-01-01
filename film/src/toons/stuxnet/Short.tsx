import React from 'react';
import {AbsoluteFill, staticFile} from 'remotion';
import {Audio} from '@remotion/media';
import {ToonCanvas} from '../../toon/ToonCanvas';
import {ToonCaptions, Word} from '../../toon/ToonCaptions';
import words from '../../../public/voice/stuxnet.words.json';
import {DURATION, STUXNET} from './story';

export const ToonStuxnet_DURATION = DURATION;

/** thumb: true renders a clean frame for thumbnails (no captions, no audio) */
export const ToonStuxnet: React.FC<{thumb?: boolean}> = ({thumb = false}) => (
  <AbsoluteFill style={{backgroundColor: '#000'}}>
    <ToonCanvas short={STUXNET} />
    {thumb ? null : (
      <>
        <ToonCaptions words={words as Word[]} accent={['1410', '1,000']} />
        <Audio src={staticFile('voice/stuxnet.wav')} />
        <Audio src={staticFile('sfx/stuxnet_bed.wav')} volume={0.28} />
      </>
    )}
  </AbsoluteFill>
);
