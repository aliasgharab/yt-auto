// Joint QA for toon Shorts (film/TOON.md CHARACTERS): reads every actor's pose on every frame in Node (no rendering) and
// flags arms that jump between poses in one frame instead of turning into them.
//     node scripts/toon_joints.mjs phreak           # from film/; exit 1 if anything is flagged
//     node scripts/toon_joints.mjs --rig            # sweep the kit's own arm-pose blends (src/toon/cast.ts)
import {build} from 'esbuild';
import {join, dirname} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

const FILM = join(dirname(fileURLToPath(import.meta.url)), '..');
const arg = process.argv[2] ?? 'phreak';
const MAX_STEP = 120;              // card units (of 1000) a hand or elbow may move in one frame; the 8-frame ease of arm() stays under it
const load = async (entry, name) => {
  const out = join(FILM, 'node_modules/.cache/toon_joints', `${name}.mjs`);
  await build({entryPoints: [entry], bundle: true, format: 'esm', platform: 'node', outfile: out, external: ['three'], logLevel: 'error', loader: {'.json': 'json'}});
  return import(pathToFileURL(out).href);
};
const {armJoints, arm} = await load(join(FILM, 'src/toon/cast.ts'), 'cast');
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

if (arg === '--rig') {
  const P = ['hang', 'hip', 'up', 'wave', 'point', 'mouth', 'ear', 'shrug', 'cross', 'hold', 'lean'], N = 200;
  let bad = 0, worst = 0, peak = 0;
  for (const a of P) for (const b of P) {
    let pv = null;
    const l0 = [a, b].map((x) => { const j = armJoints(x); return [Math.hypot(...j.el), dist(j.el, j.hand)]; });
    for (let i = 0; i <= N; i++) {
      const j = armJoints(a, b, i / N), up = Math.hypot(...j.el), fo = dist(j.el, j.hand);
      const inside = (v, k) => v >= Math.min(l0[0][k], l0[1][k]) - 0.01 && v <= Math.max(l0[0][k], l0[1][k]) + 0.01;
      const step = pv ? Math.max(dist(j.el, pv.el), dist(j.hand, pv.hand)) * N / 100 : 0;      // per 1% of the blend
      worst = Math.max(worst, step);
      if (step > 6.5 || !inside(up, 0) || !inside(fo, 1)) { bad++; console.log(`rig ${a}>${b} at ${i / N}: step ${step.toFixed(1)}, bones ${up.toFixed(0)}/${fo.toFixed(0)}`); break; }
      pv = j;
    }
    let ease = 0;                                              // the eased helper itself must stay under the per-frame limit
    for (let f = 1; f <= 10; f++) {
      const [q, r] = [f - 1, f].map((x) => { const v = arm('R', [[0, a], [3, b]], x); return armJoints(v.armR, v.armR2, v.mixR); });
      ease = Math.max(ease, dist(q.el, r.el), dist(q.hand, r.hand));
    }
    peak = Math.max(peak, ease);
    if (ease > MAX_STEP) { bad++; console.log(`rig ${a}>${b}: arm() moves ${ease.toFixed(0)} units in one frame`); }
    if (dist(armJoints(a, b, 1).hand, armJoints(b).hand) > 0.01) { bad++; console.log(`rig ${a}>${b}: does not end on ${b}`); }
  }
  console.log(bad ? `\n${bad} problem ranges in the rig` : `OK: ${P.length ** 2} pose pairs turn smoothly (worst ${worst.toFixed(1)} units per 1% of a blend, arm() peaks at ${peak.toFixed(0)} per frame)`);
  process.exit(bad ? 1 : 0);
}

const S = await load(join(FILM, 'src/toons', arg, 'story.ts'), arg);
const short = Object.values(S).find((v) => v && typeof v.frame === 'function');
if (!short) { console.error(`${arg}: no exported Short with frame(f)`); process.exit(2); }
// a render tab may start at any frame: the first frame ever drawn must equal the same frame drawn later
const drawn = (f) => JSON.stringify(short.frame(f).actors.map((a) => [a.key, a.x, a.y, a.z, a.alpha ?? 1]));
const START = Math.floor(S.DURATION * 0.36), first = drawn(START);
if (first !== drawn(START)) {
  console.log(`arm-jump  frame ${START} differs the second time it is drawn: work makeArms/makeFades out before touching shared state (see rawActors in the reference)\n\n1 arm jumps over ${S.DURATION} frames`);
  process.exit(1);
}
const jumps = [];
let prev = new Map();
for (let f = 0; f < S.DURATION; f++) {
  const now = new Map(), seen = {};
  for (const a of short.frame(f).actors) {
    const bar = a.key.indexOf('|{');
    if (bar < 0 || (a.alpha ?? 1) < 0.3) continue;             // not a kit character, or faded out
    const name = a.key.slice(0, bar), id = `${name}#${(seen[name] = (seen[name] ?? 0) + 1)}`, p = JSON.parse(a.key.slice(bar + 1));
    const L = armJoints(p.armL ?? 'hang', p.armL2, p.armL2 ? p.mixL : 0), R = armJoints(p.armR ?? 'hang', p.armR2, p.armR2 ? p.mixR : 0);
    const cur = {x: a.x, y: a.y, z: a.z, L, R}, q = prev.get(id);
    now.set(id, cur);
    if (!q || Math.hypot(cur.x - q.x, cur.y - q.y, cur.z - q.z) > 0.4) continue;                 // new in shot, or moved to another set
    for (const s of ['L', 'R']) {
      const d = Math.max(dist(cur[s].el, q[s].el), dist(cur[s].hand, q[s].hand));
      if (d > MAX_STEP) jumps.push(`arm-jump  ${name} arm${s} frame ${f} (${(f / 30).toFixed(2)} s)  ${d.toFixed(0)} units in one frame`);
    }
  }
  prev = now;
}
jumps.slice(0, 40).forEach((j) => console.log(j));
console.log(jumps.length ? `\n${jumps.length} arm jumps over ${S.DURATION} frames: ease them with arm() from src/toon/cast.ts` : `\nOK: no arm jumps (${S.DURATION} frames)`);
process.exit(jumps.length ? 1 : 0);
