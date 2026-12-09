// Face QA for toon Shorts (film/TOON.md CAPTIONS + CAMERA): runs the Short's own camera and cast maths in
// Node (no rendering) and checks EVERY frame for
//   - a caption covering a face (captions sit at y ~1250-1350 of 1920, 1-2 words wide),
//   - a face accidentally cut by a frame edge (a head partly outside the frame that is not a big close-up),
//   - a face wider than 60% of the frame.
//     node scripts/toon_faces.mjs phreak            # from film/; exit 1 if anything is flagged
// The story module must export camAt(f), heads(f) -> [{id, p: [x,y,z], r}] and DURATION.
import {build} from 'esbuild';
import {readFileSync} from 'node:fs';
import {join, dirname} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import * as THREE from 'three';

const FILM = join(dirname(fileURLToPath(import.meta.url)), '..');
const slug = process.argv[2] ?? 'phreak';
const out = join(FILM, 'node_modules/.cache/toon_faces', `${slug}.mjs`);       // inside film/ so 'three' resolves
await build({entryPoints: [join(FILM, 'src/toons', slug, 'story.ts')], bundle: true, format: 'esm', platform: 'node', outfile: out,
  external: ['three'], logLevel: 'error', loader: {'.json': 'json'}});
const S = await import(pathToFileURL(out).href);
const words = JSON.parse(readFileSync(join(FILM, 'public/voice', `${slug}.words.json`), 'utf8'));

// caption chunks: the same grouping as src/toon/ToonCaptions.tsx
const chunks = [];
for (let i = 0; i < words.length; i++) {
  const a = words[i].w.replace(/^"|"$/g, ''), b = words[i + 1]?.w.replace(/^"|"$/g, '');
  if (b && !/[.,!?]$/.test(a) && (a.length <= 4 || b.length <= 3) && (a + b).length <= 12) { chunks.push({text: `${a} ${b}`, f0: words[i].f}); i++; }
  else chunks.push({text: a, f0: words[i].f});
}
const captionAt = (f) => { const i = chunks.findIndex((c, k) => f >= c.f0 && (k === chunks.length - 1 || f < chunks[k + 1].f0)); return i < 0 ? null : chunks[i].text.replace(/[.,!?]+$/g, ''); };

const W = 1080, H = 1920, CAP_Y0 = 1240, CAP_Y1 = 1362;
const cam = new THREE.PerspectiveCamera(40, W / H, 0.05, 2500);
const problems = [];
const prevXY = new Map();          // a head sweeping across the frame in a fast camera move is motion, not a framing crop
for (let f = 0; f < S.DURATION; f++) {
  const c = S.camAt(f);
  cam.position.set(...c.pos); cam.up.set(0, 1, 0); cam.lookAt(...c.look); cam.rotateZ((c.roll * Math.PI) / 180);
  cam.fov = c.fov; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  const up = new THREE.Vector3(0, 1, 0).applyQuaternion(cam.quaternion), right = new THREE.Vector3(1, 0, 0).applyQuaternion(cam.quaternion);
  const cap = captionAt(f), capW = cap ? Math.min(W - 144, cap.length * 54 + 40) : 0;
  for (const h of S.heads(f)) {
    const p = new THREE.Vector3(...h.p);
    if (p.clone().sub(cam.position).dot(new THREE.Vector3(0, 0, -1).applyQuaternion(cam.quaternion)) < 0.1) continue;   // behind the camera
    const s = p.clone().project(cam), x = (s.x + 1) / 2 * W, y = (1 - s.y) / 2 * H;
    const e = p.clone().addScaledVector(right, h.r).project(cam), r = Math.abs((e.x + 1) / 2 * W - x);
    const e2 = p.clone().addScaledVector(up, h.r).project(cam), rv = Math.abs((1 - e2.y) / 2 * H - y);
    if (x + r < 0 || x - r > W || y + rv < 0 || y - rv > H) continue;                                                // off screen
    const tag = `${h.id} @(${x.toFixed(0)},${y.toFixed(0)}) r${r.toFixed(0)}`;
    const pv = prevXY.get(h.id); prevXY.set(h.id, [x, y, f]);
    const sweeping = pv && pv[2] === f - 1 && Math.hypot(x - pv[0], y - pv[1]) > 22;
    if (cap && y + rv * 0.85 > CAP_Y0 && y - rv * 0.85 < CAP_Y1 && Math.abs(x - W / 2) < capW / 2 + r * 0.8) problems.push([f, 'caption', tag, cap]);
    const outside = Math.max(0, r - x, x + r - W, rv - y, y + rv - H);
    if (outside > 0.15 * r && r < 300 && r > 45 && !h.moving && !sweeping) problems.push([f, 'edge-crop', tag]);      // walkers entering and tiny far heads are fine
    if (2 * r > 0.6 * W) problems.push([f, 'too-big', tag]);
  }
}
// collapse into ranges
const ranges = [];
for (const [f, kind, tag, cap] of problems) {
  const id = tag.split(' ')[0], last = ranges.find((g) => g.kind === kind && g.id === id && f - g.f1 <= 2);
  if (last) { last.f1 = f; last.n++; } else ranges.push({kind, id, f0: f, f1: f, n: 1, tag, cap});
}
ranges.sort((a, b) => a.f0 - b.f0);
const blips = ranges.filter((g) => g.n <= 2).length;           // 1-2 frame blips inside fast moves are not framing
ranges.splice(0, ranges.length, ...ranges.filter((g) => g.n > 2));
for (const g of ranges) console.log(`${g.kind.padEnd(9)} ${g.id.padEnd(8)} frames ${g.f0}-${g.f1} (${(g.f0 / 30).toFixed(2)}-${(g.f1 / 30).toFixed(2)} s)  e.g. ${g.tag}${g.cap ? `  caption "${g.cap}"` : ''}`);
console.log(blips ? `(${blips} one- or two-frame blips during fast moves ignored)` : '');
console.log(ranges.length ? `\n${ranges.length} problem ranges over ${S.DURATION} frames` : `\nOK: no caption over a face, no accidental edge crops (${S.DURATION} frames)`);
process.exit(ranges.length ? 1 : 0);
