// Hosts a ToonEngine inside Remotion: one engine per browser tab, one render per frame.
// Frames are pure functions of the frame number, so Remotion may render them in any order.
import React, {useLayoutEffect, useRef} from 'react';
import {cancelRender, continueRender, delayRender, useCurrentFrame} from 'remotion';
import {loadFont} from '@remotion/google-fonts/LilitaOne';
import {FrameState, ToonEngine} from './engine';

const lilita = loadFont('normal', {weights: ['400'], subsets: ['latin']});
export const CAPTION_FONT = lilita.fontFamily;

export type ToonShort = {
  /** build the world once (meshes, textures); return a per-frame updater for animated world parts */
  build: (e: ToonEngine) => (f: number) => void;
  /** everything the engine needs for frame f */
  frame: (f: number) => FrameState;
};

export const ToonCanvas: React.FC<{short: ToonShort}> = ({short}) => {
  const frame = useCurrentFrame();
  const canvas = useRef<HTMLCanvasElement>(null);
  const engine = useRef<Promise<{e: ToonEngine; update: (f: number) => void}> | null>(null);
  useLayoutEffect(() => {
    const h = delayRender(`toon frame ${frame}`);
    if (!engine.current) {
      engine.current = (async () => {
        await lilita.waitUntilDone();
        await document.fonts.load(`80px "${lilita.fontFamily}"`);
        const e = new ToonEngine(canvas.current as HTMLCanvasElement);
        return {e, update: short.build(e)};
      })();
    }
    engine.current
      .then(({e, update}) => { update(frame); e.render(short.frame(frame), frame); continueRender(h); })
      .catch((err) => cancelRender(err));
  }, [frame, short]);
  return <canvas ref={canvas} width={1080} height={1920} style={{position: 'absolute', inset: 0, width: '100%', height: '100%'}} />;
};
