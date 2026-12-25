import React from 'react';
import {AbsoluteFill, staticFile} from 'remotion';
import {Audio} from '@remotion/media';
import {ToonCanvas} from '../../toon/ToonCanvas';
import {ToonCaptions, Word} from '../../toon/ToonCaptions';
import words from '../../../public/voice/venonapile.words.json';
import {DURATION, VENONAPILE} from './story';

export const ToonVenonapile_DURATION = DURATION;

/** thumb: true renders a clean frame for thumbnails (no captions, no audio) */
export const ToonVenonapile: React.FC<{thumb?: boolean}> = ({thumb = false}) => (
  <AbsoluteFill style={{backgroundColor: '#000'}}>
    <ToonCanvas short={VENONAPILE} />
    {thumb ? null : (
      <>
        <ToonCaptions words={words as Word[]} accent={['unbreakable', 'twice', 'red']} />
        <Audio src={staticFile('voice/venonapile.wav')} />
        <Audio src={staticFile('sfx/venonapile_bed.wav')} volume={0.28} />
      </>
    )}
  </AbsoluteFill>
);
