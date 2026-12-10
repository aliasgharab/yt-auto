// Hosts a ToonEngine inside Remotion: one engine per browser tab, one render per frame.
// Frames are pure functions of the frame number, so Remotion may render them in any order.
import React, {useLayoutEffect, useRef} from 'react';
import {cancelRender, continueRender, delayRender, useCurrentFrame} from 'remotion';
import {loadFont} from '@remotion/google-fonts/LilitaOne';
import {EngineOpts, FrameState, ToonEngine} from './engine';

const lilita = loadFont('normal', {weights: ['400'], subsets: ['latin']});
export const CAPTION_FONT = lilita.fontFamily;

export type ToonShort = {
  /** build the world once (meshes, textures); return a per-frame updater for animated world parts */
  build: (e: ToonEngine) => (f: number) => void;
  /** everything the engine needs for frame f */
  frame: (f: number) => FrameState;
};

/** width/height default to the 1080x1920 Short; brand art passes its own size (and ink / card scale) */
export const ToonCanvas: React.FC<{short: ToonShort; width?: number; height?: number; opts?: EngineOpts}> = ({short, width = 1080, height = 1920, opts}) => {
  const frame = useCurrentFrame();
  const canvas = useRef<HTMLCanvasElement>(null);
  const engine = useRef<Promise<{e: ToonEngine; update: (f: number) => void}> | null>(null);
  useLayoutEffect(() => {
    const h = delayRender(`toon frame ${frame}`);
    if (!engine.current) {
      engine.current = (async () => {
        await lilita.waitUntilDone();
        await document.fonts.load(`80px "${lilita.fontFamily}"`);
        const e = new ToonEngine(canvas.current as HTMLCanvasElement, {w: width, h: height, ...opts});
        // which renderer drew this tab (GPU or a CPU fallback): visible with --log=verbose, used by the render benchmarks
        const gl = e.renderer.getContext(), dbg = gl.getExtension('WEBGL_debug_renderer_info');
        console.log(`GL_RENDERER=${dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)}`);
        return {e, update: short.build(e)};
      })();
    }
    engine.current
      .then(({e, update}) => { update(frame); e.render(short.frame(frame), frame); continueRender(h); })
      .catch((err) => cancelRender(err));
  }, [frame, short, width, height, opts]);
  return <canvas ref={canvas} width={width} height={height} style={{position: 'absolute', inset: 0, width: '100%', height: '100%'}} />;
};
