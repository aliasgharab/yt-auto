import React from 'react';
import {AbsoluteFill, interpolate, staticFile, useCurrentFrame} from 'remotion';
import {Audio} from '@remotion/media';
import {ToonCanvas} from '../../toon/ToonCanvas';
import {ToonCaptions, Word} from '../../toon/ToonCaptions';
import words from '../../../public/voice/purifierfree.words.json';
import {B, DURATION, PURIFIERFREE} from './story';

export const ToonPurifierfree_DURATION = DURATION;

/** the look-through iris into the analogy house: closes on the lobby, opens on the house ("You see, a casino network is like a house") */
const Iris: React.FC = () => {
  const f = useCurrentFrame(), c = B.yousee20;
  if (f < c - 9 || f > c + 24) return null;
  const r = f < c ? interpolate(f, [c - 9, c], [1500, 0]) : interpolate(f, [c + 1, c + 22], [0, 1500], {extrapolateRight: 'clamp'});
  return <AbsoluteFill style={{background: `radial-gradient(circle at 50% 44%, transparent ${r}px, #1b1822 ${r + 3}px)`}} />;
};

/** thumb: true renders a clean frame for thumbnails (no captions, no audio) */
export const ToonPurifierfree: React.FC<{thumb?: boolean}> = ({thumb = false}) => (
  <AbsoluteFill style={{backgroundColor: '#000'}}>
    <ToonCanvas short={PURIFIERFREE} />
    {thumb ? null : (
      <>
        <Iris />
        <ToonCaptions words={words as Word[]} accent={['10 gb']} />
        <Audio src={staticFile('voice/purifierfree.wav')} />
        <Audio src={staticFile('sfx/purifierfree_bed.wav')} volume={0.28} />
      </>
    )}
  </AbsoluteFill>
);
