import React from 'react';
import {AbsoluteFill, staticFile} from 'remotion';
import {Audio} from '@remotion/media';
import {ToonCanvas} from '../../toon/ToonCanvas';
import {ToonCaptions, Word} from '../../toon/ToonCaptions';
import words from '../../../public/voice/whammyloop.words.json';
import {DURATION, WHAMMYLOOP} from './story';

export const ToonWhammyloop_DURATION = DURATION;

/** thumb: true renders a clean frame for thumbnails (no captions, no audio) */
export const ToonWhammyloop: React.FC<{thumb?: boolean}> = ({thumb = false}) => (
  <AbsoluteFill style={{backgroundColor: '#000'}}>
    <ToonCanvas short={WHAMMYLOOP} />
    {thumb ? null : (
      <>
        <ToonCaptions words={words as Word[]} accent={['$110k']} />
        <Audio src={staticFile('voice/whammyloop.wav')} />
        <Audio src={staticFile('sfx/whammyloop_bed.wav')} volume={0.28} />
      </>
    )}
  </AbsoluteFill>
);
