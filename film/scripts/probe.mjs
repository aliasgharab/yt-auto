#!/usr/bin/env node
// Layout probe + frame fingerprints for one composition, without taking a single screenshot.
//
//   node scripts/probe.mjs --comp FilmTanstack --out probe.json [--props props.json] [--every 12]
//                          [--all] [--frames 0-899] [--concurrency 6]
//
// Bundles src/index.ts, then evaluates frames in headless Chrome (CPU only: gl=swangle, imageFormat
// 'none') with the env variable LAYOUT_PROBE=1, which switches on <LayoutProbe> (src/components/
// LayoutProbe.tsx). Each evaluated frame logs one `__LP__{json}` line; this script collects them.
//   default   only every Nth frame (--every, default 12): text/face/media boxes for the layout check
//   --all     every frame: also the DOM fingerprint of every frame (segment re-render after a repair);
//             the layout boxes are still taken on every Nth frame
// Output JSON: {comp, width, height, fps, durationInFrames, range, every, hashes{frame: key|null},
// audio{frame: key}, layout{frame: L}, errors, seconds}. The audio key is what every <Audio> plays on that
// frame (scripts/probe-media.mjs, aliased in for this bundle only: no audio is decoded) plus the content of
// its file. LAYOUT_DUMP=1 adds each frame's serialised DOM (debugging fingerprints). The checks run in Python (src/yt_auto/layout.py, segments.py).

import {bundle} from '@remotion/bundler';
import {renderFrames, selectComposition} from '@remotion/renderer';
import {createHash} from 'node:crypto';
import {existsSync, readFileSync, writeFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const args = process.argv.slice(2);
const opt = (name, dflt = null) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 && i + 1 < args.length ? args[i + 1] : dflt;
};
const flag = (name) => args.includes(`--${name}`);

const comp = opt('comp');
const out = opt('out');
if (!comp || !out) {
  console.error('usage: node scripts/probe.mjs --comp <id> --out <file.json> [--props f] [--every N] [--all] [--frames a-b] [--concurrency N]');
  process.exit(2);
}
const every = Math.max(1, Number(opt('every', '12')));
const propsFile = opt('props');
const inputProps = propsFile ? JSON.parse(readFileSync(propsFile, 'utf8')) : {};
const concurrency = opt('concurrency');
const t0 = Date.now();

const sha = (buf) => createHash('sha1').update(buf).digest('hex').slice(0, 16);

// a served URL (http://localhost:3000/public/sfx/a.wav, /static-abc/voice/x.wav) -> film/public file
const publicFile = (src) => {
  try {
    const p = decodeURIComponent(new URL(src, 'http://x').pathname);
    const m = p.match(/\/(?:public|static-[^/]+)\/(.+)$/);
    const f = m ? path.join(ROOT, 'public', m[1]) : null;
    return f && existsSync(f) ? f : null;
  } catch {
    return null;
  }
};
const fileHashes = new Map();
const contentKey = (src) => {
  if (!fileHashes.has(src)) {
    const f = publicFile(src);
    fileHashes.set(src, f ? sha(readFileSync(f)) : `url:${src}`);
  }
  return fileHashes.get(src);
};

// '@remotion/media' -> probe-media.mjs (the real package + audio markers). Remotion keys its webpack cache by
// the whole config, so this bundle never shares a cache with the normal render bundles.
const mediaPkg = path.join(ROOT, 'node_modules/@remotion/media');
const mediaEntry = path.join(mediaPkg, JSON.parse(readFileSync(path.join(mediaPkg, 'package.json'), 'utf8')).exports['.'].import);
const serveUrl = await bundle({
  entryPoint: path.join(ROOT, 'src/index.ts'),
  enableCaching: true,
  onProgress: () => undefined,
  webpackOverride: (c) => ({
    ...c,
    resolve: {
      ...c.resolve,
      alias: {...(c.resolve?.alias || {}), '@remotion/media$': path.join(ROOT, 'scripts/probe-media.mjs'), 'remotion-media-real$': mediaEntry},
    },
  }),
});
const tBundle = Date.now();
const chromiumOptions = {gl: 'swangle'}; // software GL: never the GPU
const composition = await selectComposition({serveUrl, id: comp, inputProps, chromiumOptions, logLevel: 'error'});
const N = composition.durationInFrames;
let [a, b] = [0, N - 1];
if (opt('frames')) {
  const [x, y] = opt('frames').split('-').map(Number);
  [a, b] = [Math.max(0, x), Math.min(N - 1, Number.isFinite(y) ? y : x)];
}
const all = flag('all');
const frames = [];
for (let f = a; f <= b; f += all ? 1 : every) frames.push(f);

const recs = new Map();
const errors = [];
const onBrowserLog = (log) => {
  const t = log.text || '';
  if (t.startsWith('__LP__')) {
    try {
      const r = JSON.parse(t.slice(6));
      if (r.err) errors.push(`frame ${r.f}: probe error ${r.err}`);
      recs.set(r.f, r);
    } catch (e) {
      errors.push(`unreadable probe line: ${String(e).slice(0, 120)}`);
    }
  } else if (log.type === 'error') {
    errors.push(t.slice(0, 300));
  }
};

await renderFrames({
  composition,
  serveUrl,
  inputProps,
  frames,
  imageFormat: 'none',
  outputDir: null,
  envVariables: {LAYOUT_PROBE: '1', LAYOUT_EVERY: String(every), LAYOUT_FIRST: String(a), LAYOUT_DUMP: process.env.LAYOUT_DUMP || '0'},
  onBrowserLog,
  onStart: () => undefined,
  onFrameUpdate: () => undefined,
  muted: true,
  chromiumOptions,
  scale: 0.25, // the DOM and every box stay in composition px; Chrome only paints a quarter-size frame
  concurrency: concurrency ? Number(concurrency) : null,
  timeoutInMilliseconds: 120000,
  logLevel: 'error',
});

const tFrames = Date.now();
const missing = frames.filter((f) => !recs.has(f));
if (missing.length) errors.push(`${missing.length} frame(s) sent no probe line (is <LayoutProbe> mounted? LookFx and ShortCut mount it), first: ${missing.slice(0, 5).join(', ')}`);

// frame key: DOM hash + the content of every media file it shows; null = cannot be trusted (canvas)
const hashes = {};
const audio = {};
const layout = {};
for (const f of frames) {
  const r = recs.get(f);
  if (!r) continue;
  if (all) hashes[f] = r.cv || r.err ? null : [r.h, ...(r.m || []).map(contentKey).sort()].join(':');
  if (all) {
    // what is audible: each marker with its file replaced by the file's content hash
    const parts = (r.au || []).map((m) => {
      try {
        const o = JSON.parse(m);
        return JSON.stringify({...o, src: o.src ? contentKey(o.src) : null});
      } catch {
        return m;
      }
    });
    audio[f] = r.err ? null : sha(parts.sort().join('|'));
  }
  if (r.L) layout[f] = r.L;
}

const result = {
  comp,
  width: composition.width,
  height: composition.height,
  fps: composition.fps,
  durationInFrames: N,
  range: [a, b],
  every,
  all,
  hashes: all ? hashes : null,
  audio: all ? audio : null,
  layout,
  errors,
  seconds: Math.round((Date.now() - t0) / 100) / 10,
  timing: {bundle: Math.round((tBundle - t0) / 100) / 10, frames: Math.round((tFrames - tBundle) / 100) / 10},
};
if (process.env.LAYOUT_DUMP === '1') result.dumps = Object.fromEntries([...recs].map(([f, r]) => [f, r.dump]));
writeFileSync(out, JSON.stringify(result));
console.log(`probe ${comp}: ${frames.length} frames (${Object.keys(layout).length} with layout) in ${result.seconds}s (bundle ${result.timing.bundle}s)${errors.length ? `, ${errors.length} error(s)` : ''}`);
process.exit(0);
