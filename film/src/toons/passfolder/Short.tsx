import React from 'react';
import {AbsoluteFill, staticFile} from 'remotion';
import {Audio} from '@remotion/media';
import {ToonCanvas} from '../../toon/ToonCanvas';
import {ToonCaptions, Word} from '../../toon/ToonCaptions';
import words from '../../../public/voice/passfolder.words.json';
import {DURATION, PASSFOLDER} from './story';

export const ToonPassfolder_DURATION = DURATION;

/** thumb: true renders a clean frame for thumbnails (no captions, no audio) */
export const ToonPassfolder: React.FC<{thumb?: boolean}> = ({thumb = false}) => (
  <AbsoluteFill style={{backgroundColor: '#000'}}>
    <ToonCanvas short={PASSFOLDER} />
    {thumb ? null : (
      <>
        <ToonCaptions words={words as Word[]} accent={[]} />
        <Audio src={staticFile('voice/passfolder.wav')} />
        <Audio src={staticFile('sfx/passfolder_bed.wav')} volume={0.28} />
      </>
    )}
  </AbsoluteFill>
);
