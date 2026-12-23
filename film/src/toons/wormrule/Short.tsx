import React from 'react';
import {AbsoluteFill, staticFile} from 'remotion';
import {Audio} from '@remotion/media';
import {ToonCanvas} from '../../toon/ToonCanvas';
import {ToonCaptions, Word} from '../../toon/ToonCaptions';
import words from '../../../public/voice/wormrule.words.json';
import {DURATION, WORMRULE} from './story';

export const ToonWormrule_DURATION = DURATION;

/** thumb: true renders a clean frame for thumbnails (no captions, no audio) */
export const ToonWormrule: React.FC<{thumb?: boolean}> = ({thumb = false}) => (
  <AbsoluteFill style={{backgroundColor: '#000'}}>
    <ToonCanvas short={WORMRULE} />
    {thumb ? null : (
      <>
        <ToonCaptions words={words as Word[]} accent={['TRUST', '1 in 7,']} />
        <Audio src={staticFile('voice/wormrule.wav')} />
        <Audio src={staticFile('sfx/wormrule_bed.wav')} volume={0.28} />
      </>
    )}
  </AbsoluteFill>
);
