import React from 'react';
import {AbsoluteFill, staticFile} from 'remotion';
import {Audio} from '@remotion/media';
import {ToonCanvas} from '../../toon/ToonCanvas';
import {ToonCaptions, Word} from '../../toon/ToonCaptions';
import words from '../../../public/voice/lawrobot.words.json';
import {DURATION, LAWROBOT} from './story';

export const ToonLawrobot_DURATION = DURATION;

/** thumb: true renders a clean frame for thumbnails (no captions, no audio) */
export const ToonLawrobot: React.FC<{thumb?: boolean}> = ({thumb = false}) => (
  <AbsoluteFill style={{backgroundColor: '#000'}}>
    <ToonCanvas short={LAWROBOT} />
    {thumb ? null : (
      <>
        <ToonCaptions words={words as Word[]} />
        <Audio src={staticFile('voice/lawrobot.wav')} />
        <Audio src={staticFile('sfx/lawrobot_bed.wav')} volume={0.28} />
      </>
    )}
  </AbsoluteFill>
);
