// Probe bundles only: scripts/probe.mjs aliases '@remotion/media' to this file (normal renders and the
// Studio never see it). Everything is the real @remotion/media, except that <Audio> also renders a hidden
// marker saying what it plays on this frame: its props (src, from, trims, rate, loop...), the frame and the
// volume at that frame. LayoutProbe collects the markers, so the soundtrack can be fingerprinted per frame
// without decoding any audio (decoded samples differ slightly between render tabs; these props don't).
import React from 'react';
import {useCurrentFrame} from 'remotion';
import * as real from 'remotion-media-real';

export * from 'remotion-media-real';

const SKIP = new Set(['name', 'style', 'logLevel', 'onError', 'showInTimeline', 'delayRenderRetries', 'delayRenderTimeoutInMilliseconds', 'children']);

const describe = (props, frame) => {
  const out = {frame};
  for (const k of Object.keys(props).sort()) {
    const v = props[k];
    if (SKIP.has(k) || v === undefined) continue;
    if (typeof v === 'function') {
      if (k === 'volume') out.volume = Math.round(v(Math.max(0, frame - (props.from ?? 0))) * 1e5) / 1e5;
      continue;
    }
    out[k] = v;
  }
  return JSON.stringify(out);
};

export const Audio = (props) => {
  const frame = useCurrentFrame();
  return React.createElement(
    React.Fragment,
    null,
    React.createElement(real.Audio, props),
    React.createElement('div', {'data-audio': describe(props, frame), style: {display: 'none'}}),
  );
};
