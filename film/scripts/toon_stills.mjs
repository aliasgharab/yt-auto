// Review stills for a toon Short in ONE browser session (CPU, swangle), then a labelled contact sheet.
//   node scripts/toon_stills.mjs ToonPhreak out/review/sheet.jpg --every=30          # one frame per second
//   node scripts/toon_stills.mjs ToonPhreak out/review/beats.jpg --frames=0,40,212   # chosen frames
// Options: --scale=0.33 (frame size), --cols=10, --gl=swangle (never a GPU mode on the laptop), --concurrency=6.
import {bundle} from '@remotion/bundler';
import {renderFrames, selectComposition} from '@remotion/renderer';
import {mkdirSync, readdirSync, rmSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {dirname, join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const FILM = join(dirname(fileURLToPath(import.meta.url)), '..');
const [comp, outArg, ...rest] = process.argv.slice(2);
const opt = Object.fromEntries(rest.map((a) => a.replace(/^--/, '').split('=')));
const out = resolve(outArg ?? 'sheet.jpg'), tmp = `${out}.frames`;
rmSync(tmp, {recursive: true, force: true}); mkdirSync(tmp, {recursive: true});
const serveUrl = await bundle({entryPoint: join(FILM, 'src/index.ts')});
const chromiumOptions = {gl: opt.gl ?? 'swangle'};
const composition = await selectComposition({serveUrl, id: comp, chromiumOptions, timeoutInMilliseconds: 240000});
const frames = opt.frames ? opt.frames.split(',').map(Number).filter((f) => f < composition.durationInFrames).sort((a, b) => a - b)   // files come back in frame order: keep labels matched
  : Array.from({length: Math.ceil(composition.durationInFrames / Number(opt.every ?? 30))}, (_, i) => i * Number(opt.every ?? 30));
const t0 = Date.now();
await renderFrames({composition, serveUrl, outputDir: tmp, imageFormat: 'jpeg', jpegQuality: 85, frames, chromiumOptions,
  scale: Number(opt.scale ?? 0.33), concurrency: Number(opt.concurrency ?? 4), timeoutInMilliseconds: 240000, onStart: () => {}, onFrameUpdate: () => {}});
console.log(`${frames.length} frames in ${((Date.now() - t0) / 1000).toFixed(0)} s`);
// label each frame with its number and time, then tile
const files = readdirSync(tmp).filter((f) => f.endsWith('.jpeg')).sort();
const cols = Number(opt.cols ?? 10);
for (const [i, f] of files.entries()) {
  const fr = frames[i], p = join(tmp, f);
  execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-i', p, '-vf', `drawtext=text='${fr}  ${(fr / 30).toFixed(1)}s':x=8:y=8:fontsize=26:fontcolor=white:box=1:boxcolor=black@0.65`, `${p}.l.jpg`]);
}
execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-pattern_type', 'glob', '-i', join(tmp, '*.l.jpg'), '-vf', `tile=${cols}x${Math.ceil(files.length / cols)}:padding=4`, '-frames:v', '1', '-q:v', '3', out]);
console.log('wrote', out);
