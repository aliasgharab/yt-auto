// Camera QA for toon Shorts (film/TOON.md CAMERA): runs the Short's own camera, cast and set in Node (no rendering,
// a few seconds) and lists, with frame numbers, what a viewer sees as shaking or as "zoomed in on the wrong thing":
//   snap       the picture jumps for one frame (zoom or pan) and carries on, or a move starts or stops at full speed
//   vibration  the camera swings back and forth, 2+ reversals inside 14 frames
//   rushed     a move of more than a frame width in under 8 frames, without `cut: true`-style coverage
//   flicker    a character turns see-through and back again and again
//   ghost      a character stays half transparent for over 14 frames
//   blur-pop   the background blur changes in one frame
//   blocked    the main face is behind part of the set or a prop for over 0.6 s
//   covered    the thing the camera aims at is behind something else (a wall, the back of a sign) for over 0.4 s
//   empty      nothing but floor, ground or sky in the picture: the camera flies between two sets, or looks past one
//   no-face    advisory: no face readable for over 3 s
//     node scripts/toon_camera.mjs phreak [--json]       # from film/; exit 1 = problems
// A few snaps, rushed moves and reversals are allowed (whips, dives, an impact): up to MOVES a minute. The rest never is.
// qa_motion.py cannot see these: it takes medians over 2 s of the finished video, so short bursts vanish.
import {build} from 'esbuild';
import {readFile} from 'node:fs/promises';
import {dirname, join} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import * as THREE from 'three';

const FILM = join(dirname(fileURLToPath(import.meta.url)), '..');
const slug = process.argv[2] ?? 'phreak';
const CACHE = join(FILM, 'node_modules/.cache/toon_camera');
// --no-wipe: fly between the sets as the kit did before 2026-12-29 (tests use it to prove that `empty` is caught)
const noWipe = {name: 'no-wipe', setup: (b) => b.onLoad({filter: /toon[\\/]motion\.ts$/}, async ({path}) => ({loader: 'ts', contents: (await readFile(path, 'utf8')).replace(/SET_GAP = \d+/, 'SET_GAP = 1e9')}))};
const load = async (entry, name) => {
  const out = join(CACHE, `${name}${process.argv.includes('--no-wipe') ? '.no-wipe' : ''}.mjs`);
  await build({entryPoints: [join(FILM, entry)], bundle: true, format: 'esm', platform: 'node', outfile: out, external: ['three'], logLevel: 'error', loader: {'.json': 'json'}, plugins: process.argv.includes('--no-wipe') ? [noWipe] : []});
  return import(pathToFileURL(out).href);
};

// A canvas that draws nothing: sets paint their textures on load, and only their geometry matters here.
const ctx = () => new Proxy({}, {
  get: (o, k) => k in o ? o[k] : k === 'measureText' ? (s) => ({width: String(s).length * 40, actualBoundingBoxAscent: 40, actualBoundingBoxDescent: 10})
    : /^create(Linear|Radial|Conic)/.test(String(k)) ? () => ({addColorStop() {}}) : k === 'getImageData' || k === 'createImageData' ? (...a) => ({data: new Uint8ClampedArray(4 * (a.at(-2) || 1) * (a.at(-1) || 1))}) : () => undefined,
  set: (o, k, v) => { o[k] = v; return true; }});
globalThis.document ??= {createElement: () => { const g = ctx(), c = {width: 1, height: 1, style: {}, getContext: () => g}; g.canvas = c; return c; }, fonts: {load: async () => []}};

const W = 1080, H = 1920;
const S = await load(`src/toons/${slug}/story.ts`, slug);
const {ToonEngine} = await load('src/toon/engine.ts', `${slug}.engine`);
const short = Object.values(S).find((v) => v && typeof v.frame === 'function');
if (!short || !S.camAt || !S.heads || !S.DURATION) { console.error(`${slug}: story.ts must export camAt, heads, DURATION and the Short`); process.exit(2); }
const N = S.DURATION;

// the real engine's building helpers on a bare scene (no renderer)
let scene = null, update = null, setError = '';
try {
  const e = Object.create(ToonEngine.prototype);
  scene = new THREE.Scene();
  Object.assign(e, {scene, w: W, h: H, cards: [], clouds: [], cardScale: 1, camera: new THREE.PerspectiveCamera(40, W / H, 0.05, 2500),
    grad: new THREE.DataTexture(new Uint8Array(8), 2, 1), hemi: new THREE.HemisphereLight(), sun: new THREE.DirectionalLight(), sky: new THREE.Mesh()});
  update = short.build(e);
} catch (err) { scene = null; setError = String(err?.message ?? err).slice(0, 160); }

const view = (c) => {
  const m = new THREE.PerspectiveCamera(c.fov, W / H, 0.05, 2500);
  m.position.set(...c.pos); m.up.set(0, 1, 0); m.lookAt(...c.look); m.rotateZ((c.roll * Math.PI) / 180); m.updateMatrixWorld(); m.updateProjectionMatrix();
  return m;
};
const toPx = (cam, p) => {                                    // [x, y, px per metre] or null behind the lens
  const v = new THREE.Vector3(...p).applyMatrix4(cam.matrixWorldInverse);
  if (v.z > -0.05) return null;
  const k = H / 2 / Math.tan((cam.fov * Math.PI) / 360) / -v.z;
  return [W / 2 + v.x * k, H / 2 - v.y * k, k];
};

const found = [], add = (kind, f0, f1, note) => found.push({kind, f0, f1, note});
const cams = [], st = [];
for (let f = 0; f < N; f++) { const c = S.camAt(f); cams.push({...c, v: view(c)}); st.push(short.frame(f)); }

// ---- camera motion per frame: what the point it looks at does on screen ----
const dx = [0], dy = [0], dz = [0], dr = [0], cut = [true];
for (let f = 1; f < N; f++) {
  const a = cams[f - 1], b = cams[f], q0 = toPx(a.v, a.look), q1 = toPx(b.v, a.look);
  const lost = !q0 || !q1 || Math.hypot(q1[0] - q0[0], q1[1] - q0[1]) > 0.9 * W || Math.abs(Math.log(q1[2] / q0[2])) > 0.6;
  cut.push(lost);
  dx.push(lost ? 0 : q1[0] - q0[0]); dy.push(lost ? 0 : q1[1] - q0[1]); dz.push(lost ? 0 : Math.log(q1[2] / q0[2]) * W / 2); dr.push(lost ? 0 : ((b.roll - a.roll) * Math.PI / 180) * W / 2);
}
const quiet = (f, r) => { for (let g = Math.max(0, f - r); g <= Math.min(N - 1, f + r); g++) if (cut[g]) return false; return true; };
for (let f = 3; f < N - 3; f++) {
  if (!quiet(f, 2)) continue;
  for (const [v, name] of [[dx, 'pan'], [dy, 'tilt'], [dz, 'zoom']]) {
    const near = [v[f - 2], v[f - 1], v[f + 1], v[f + 2]], jump = Math.min(...near.map((x) => Math.abs(v[f] - x)));
    const alone = jump > 14 && near.every((x) => Math.abs(x) < Math.abs(v[f]) * 0.5);          // one frame out of line
    const jolt = Math.abs(v[f] - v[f - 1]);                                                    // a 12-frame move across the whole frame peaks at ~45
    if (alone || jolt > 75) add('snap', f, f, `${name} jumps ${(alone ? jump : jolt).toFixed(0)} px in one frame`);
  }
}
for (const [v, name, floor] of [[dx, 'pan', 2.5], [dy, 'tilt', 2.5], [dz, 'zoom', 2.5], [dr, 'roll', 2.5]]) {
  let sign = 0, at = [];
  for (let f = 1; f < N; f++) {
    if (cut[f]) { sign = 0; at = []; continue; }
    if (Math.abs(v[f]) < floor) continue;
    const s = Math.sign(v[f]);
    if (sign && s !== sign) { at = [...at.filter((g) => f - g <= 14), f]; if (at.length >= 2) add('vibration', at[0], f, `${name} swings back and forth`); }
    sign = s;
  }
}
for (let f = 1; f < N; f++) {
  const sp = (g) => Math.hypot(dx[g], dy[g]);
  if (sp(f) < 25 || (f > 1 && sp(f - 1) >= 25)) continue;
  let g = f, sum = 0; while (g < N && sp(g) >= 25) sum += sp(g++);
  if (sum > W && g - f < 8) add('rushed', f, g, `${(sum / W).toFixed(1)} frame widths in ${g - f} frames`);
}

// ---- characters: transparency ----
const alphas = new Map();
st.forEach((s, f) => {
  const seen = {};
  for (const a of s.actors) {
    const bar = a.key.indexOf('|{'); if (bar < 0) continue;
    const n = a.key.slice(0, bar), id = (seen[n] = (seen[n] ?? 0) + 1) > 1 ? `${n}#${seen[n]}` : n;
    if (!alphas.has(id)) alphas.set(id, new Map());
    alphas.get(id).set(f, a.alpha ?? 1);
  }
});
for (const [id, m] of alphas) {
  let prev = null, dir = 0, turns = [], half = 0;
  for (let f = 0; f < N; f++) {
    const v = m.get(f) ?? 0;
    if (prev !== null && Math.abs(v - prev) > 0.12 && !cut[f]) {
      const d = Math.sign(v - prev);
      if (dir && d !== dir) { turns = [...turns.filter((g) => f - g <= 20), f]; if (turns.length >= 2) add('flicker', turns[0], f, id); }
      dir = d;
    }
    prev = v;
    half = v > 0.08 && v < 0.92 ? half + 1 : 0;
    if (half > 14) add('ghost', f - half + 1, f, id);
  }
}
for (let f = 1; f < N; f++) if (!cut[f] && Math.abs(st[f].dof.cinf - st[f - 1].dof.cinf) > 2.5) add('blur-pop', f, f, `blur ${st[f - 1].dof.cinf.toFixed(0)} -> ${st[f].dof.cinf.toFixed(0)}`);

// ---- the main face: on screen, and nothing in front of it ----
const STEP = 3, ray = new THREE.Raycaster();
const grid = [-0.3, 0, 0.3].flatMap((x) => [-0.25, 0, 0.25].map((y) => new THREE.Vector2(x, y)));   // the middle of the frame
let blockedFor = 0, coveredFor = 0, noneFor = 0, by = '', worstNone = [0, 0];
const solid = (o) => {
  for (let p = o; p; p = p.parent) if (!p.visible) return false;
  const mt = Array.isArray(o.material) ? o.material[0] : o.material;
  return !(o.userData.ndSkip || o.userData.sky) && !(mt.transparent && mt.opacity < 0.5) && mt.visible !== false;
};
for (let f = 0; f < N; f += STEP) {
  const cam = cams[f].v, on = [];
  for (const h of S.heads(f)) { const q = toPx(cam, h.p); if (q) { const r = h.r * q[2]; if (r > 26 && q[0] > 0 && q[0] < W && q[1] > 0 && q[1] < H) on.push({h, r}); } }
  on.sort((a, b) => b.r - a.r);
  let hidden = on.length > 0, covered = '';
  if (scene) {
    try { update(f); } catch (err) { setError = String(err?.message ?? err).slice(0, 160); scene = null; }
  }
  if (scene) {
    scene.updateMatrixWorld(true);
    const reach = 0.6 * Math.hypot(...cams[f].pos.map((v, k) => v - cams[f].look[k]));
    let n = 0;
    for (const p of grid) {
      ray.setFromCamera(p, cam); ray.near = 0.05; ray.far = reach;
      const hit = ray.intersectObject(scene, true).find((x) => solid(x.object));
      if (hit) { n++; covered = hit.object.name || hit.object.geometry.type.replace('Geometry', ''); }
    }
    if (n < 6) covered = '';
  }
  coveredFor = covered ? coveredFor + STEP : 0;
  if (coveredFor > 12) add('covered', f - coveredFor + STEP, f, `a ${covered} stands in front of what the camera aims at`);
  if (scene && on.length) {
    const right = new THREE.Vector3(1, 0, 0).applyQuaternion(cam.quaternion), up = new THREE.Vector3(0, 1, 0).applyQuaternion(cam.quaternion);
    for (const [i, {h}] of on.slice(0, 3).entries()) {
      let shut = 0, what = '';
      for (const [u, v] of [[0, 0], [-0.5, 0.1], [0.5, 0.1], [0, 0.45], [0, -0.4]]) {
        const p = new THREE.Vector3(...h.p).addScaledVector(right, u * h.r).addScaledVector(up, v * h.r), d = p.clone().sub(cam.position), l = d.length();
        ray.set(cam.position, d.normalize()); ray.near = 0.05; ray.far = l - 0.06; ray.camera = cam;
        const hit = ray.intersectObject(scene, true).find((x) => solid(x.object));
        if (hit) { shut++; what = hit.object.name || hit.object.geometry.type.replace('Geometry', ''); }
      }
      if (shut < 3) { if (i === 0 || on[i].r > 0.6 * on[0].r) hidden = false; } else if (i === 0) by = `${h.id} behind a ${what}`;
    }
  } else hidden = false;
  blockedFor = hidden ? blockedFor + STEP : 0;
  if (blockedFor > 18) add('blocked', f - blockedFor + STEP, f, by);
  noneFor = on.length && !hidden ? 0 : noneFor + STEP;
  if (noneFor > worstNone[1] - worstNone[0]) worstNone = [f - noneFor + STEP, f];
  if (noneFor > 90) add('no-face', f - noneFor + STEP, f, 'no readable face');
}

// ---- empty shots: every frame, because a whip through the gap between two sets lasts only 4-6 of them ----
const wide = [-0.85, -0.45, 0, 0.45, 0.85].flatMap((x) => [-0.8, -0.5, -0.2, 0.1, 0.4, 0.7].map((y) => new THREE.Vector2(x, y)));
const upward = new THREE.Vector3();
const thing = (h) => {                                         // not sky, not a floor
  if (!solid(h.object)) return false;
  if (!h.face) return true;
  upward.copy(h.face.normal).transformDirection(h.object.matrixWorld);
  return !(Math.abs(upward.y) > 0.95 && h.point.y < 0.3);
};
const FLIGHT = 45;                                             // frames of deliberate flight (`fly: true`) a Short may have
let flown = 0;
const showsSomething = (f) => {
  const cam = cams[f].v;
  if ((cams[f].wipe ?? 0) > 0) return true;                    // the foreground panel is crossing
  if (cams[f].fly && ++flown <= FLIGHT) return true;
  if (S.heads(f).some((h) => { const q = toPx(cam, h.p); return q && h.r * q[2] > 14 && q[0] > 0 && q[0] < W && q[1] > 0 && q[1] < H; })) return true;
  ray.near = 0.05; ray.far = 200;
  let n = 0;
  for (const p of wide) { ray.setFromCamera(p, cam); if (ray.intersectObject(scene, true).some(thing) && ++n > 1) return true; }
  return false;
};
for (let f = 0, from = -1; scene && f <= N; f++) {
  let shows = true;
  if (f < N) { try { update(f); scene.updateMatrixWorld(true); shows = showsSomething(f); } catch (err) { setError = String(err?.message ?? err).slice(0, 160); break; } }
  if (!shows && from < 0) from = f;
  if (shows && from >= 0) { if (f - from > 1) add('empty', from, f - 1, 'only floor or sky in the picture (between two sets, or aimed past one)'); from = -1; }
}

const out = [];
for (const g of found.sort((a, b) => a.f0 - b.f0)) {
  const last = out.findLast((x) => x.kind === g.kind && (g.kind !== 'flicker' && g.kind !== 'ghost' || x.note === g.note) && g.f0 <= x.f1 + 10);
  if (last) last.f1 = Math.max(last.f1, g.f1); else out.push({...g});
}
const MOVES = 8;
const moves = out.filter((g) => ['snap', 'rushed', 'vibration'].includes(g.kind)), cap = Math.ceil(MOVES * N / 1800);
const hard = out.filter((g) => g.kind !== 'no-face' && (moves.length > cap || !moves.includes(g)));
for (const g of out) console.log(`${g.kind.padEnd(9)} frames ${g.f0}-${g.f1} (${(g.f0 / 30).toFixed(2)}-${(g.f1 / 30).toFixed(2)} s)  ${g.note}${g.kind === 'no-face' ? '  (advisory)' : ''}`);
if (setError) console.log(`(the set could not be checked for blocked faces: ${setError})`);
if (process.argv.includes('--json')) console.log(JSON.stringify(out));
if (moves.length) console.log(`(${moves.length} jolts, rushed moves and reversals; up to ${cap} are fine in this Short)`);
console.log(hard.length ? `\n${hard.length} camera problems over ${N} frames` : `\nOK: steady camera, no flicker, ${setError ? 'blocked faces NOT checked' : 'no blocked faces'} (${N} frames)`);
process.exit(hard.length ? 1 : 0);
