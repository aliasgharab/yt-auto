import React from 'react';
import {AbsoluteFill, staticFile} from 'remotion';
import {Audio} from '@remotion/media';
import {ToonCanvas} from '../../toon/ToonCanvas';
import {ToonCaptions, Word} from '../../toon/ToonCaptions';
import words from '../../../public/voice/faxstudio.words.json';
import {DURATION, FAXSTUDIO} from './story';

export const ToonFaxstudio_DURATION = DURATION;

/** thumb: true renders a clean frame for thumbnails (no captions, no audio) */
export const ToonFaxstudio: React.FC<{thumb?: boolean}> = ({thumb = false}) => (
  <AbsoluteFill style={{backgroundColor: '#000'}}>
    <ToonCanvas short={FAXSTUDIO} />
    {thumb ? null : (
      <>
        <ToonCaptions words={words as Word[]} accent={['fax']} />
        <Audio src={staticFile('voice/faxstudio.wav')} />
        <Audio src={staticFile('sfx/faxstudio_bed.wav')} volume={0.28} />
      </>
    )}
  </AbsoluteFill>
);
