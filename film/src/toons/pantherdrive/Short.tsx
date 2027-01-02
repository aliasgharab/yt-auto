import React from 'react';
import {AbsoluteFill, staticFile} from 'remotion';
import {Audio} from '@remotion/media';
import {ToonCanvas} from '../../toon/ToonCanvas';
import {ToonCaptions, Word} from '../../toon/ToonCaptions';
import words from '../../../public/voice/pantherdrive.words.json';
import {DURATION, PANTHERDRIVE} from './story';

export const ToonPantherdrive_DURATION = DURATION;

/** thumb: true renders a clean frame for thumbnails (no captions, no audio) */
export const ToonPantherdrive: React.FC<{thumb?: boolean}> = ({thumb = false}) => (
  <AbsoluteFill style={{backgroundColor: '#000'}}>
    <ToonCanvas short={PANTHERDRIVE} />
    {thumb ? null : (
      <>
        <ToonCaptions words={words as Word[]} />
        <Audio src={staticFile('voice/pantherdrive.wav')} />
        <Audio src={staticFile('sfx/pantherdrive_bed.wav')} volume={0.28} />
      </>
    )}
  </AbsoluteFill>
);
