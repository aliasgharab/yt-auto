// "phreak" test Short (first ~21 s): a cereal-box whistle gets free calls.
// Word frames come from public/voice/phreak.words.json; every action lands 0-3 frames before its word.
import * as THREE from 'three';
import {Actor, FrameState, ToonEngine} from '../../toon/engine';
import {drawToon, Outfit, Pose, poseKey} from '../../toon/cast';
import {at, blinkAt, Cam, camFromKeys, CamKey, clamp, E, idle, lerp, lerp3, ramp, talk, V3, walk} from '../../toon/motion';
import {LIGHTS} from '../../toon/lights';
import {buildWorld, GLOBE, World} from './world';

export const DURATION = 648;      // last word ends at ~639 + 9 frames (0.3 s)

// ---------- cast (a new cast for this Short) ----------
const CAST: Record<string, Outfit> = {
  hero: {shirt: '#f2b33d', shirt2: '#fff1c8', pattern: 'stripes', pants: '#30406b', hair: 'side', hairCol: '#5a3a26', glasses: true},
  bro: {shirt: '#2fa39a', pants: '#4d6fa8', hat: 'capBack', hatCol: '#f08a24', size: 'teen'},
  pal: {shirt: '#7a4fc2', shirt2: '#f4ecd8', pants: '#5c5a66', hat: 'beanie', hatCol: '#e8584a', size: 'teen'},
  kid: {shirt: '#e86aa0', pants: '#3a3a48', hair: 'curly', hairCol: '#2d2018', size: 'kid'},
  grocer: {shirt: '#8ec7e6', shirt2: '#fbf6ea', pattern: 'apron', pants: '#4a4152', hat: 'flat', hatCol: '#6b5b4a', moustache: true, hairCol: '#3a2a20', size: 'big'},
  walkerA: {shirt: '#d96a4a', pants: '#2f2c38', hat: 'flat', hatCol: '#2f5fb0'},
  walkerB: {shirt: '#4ab3d9', shirt2: '#ffffff', pattern: 'stripes', pants: '#6b4a7a', hair: 'curly', hairCol: '#8a4a2a'},
};

const actor = (id: string, x: number, y: number, z: number, p: Pose, f: number, seed: number, extra: Partial<Actor> = {}): Actor => {
  const i = idle(f, seed);
  const pose: Pose = {blink: blinkAt(f, seed), headTilt: i.headTilt, bob: i.bob, ...p, lean: (p.lean ?? 0) + i.tilt};
  return {key: poseKey(id, pose), draw: (g) => drawToon(g, CAST[id], pose), x: x + i.sway, y, z, ...extra};
};

// ---------- positions ----------
const HERO: V3 = [0, 0.25, 0.42];
const BRO_END: V3 = [0.78, 0.15, 1.28], PAL_END: V3 = [-0.95, 0.15, 1.35], KID_END: V3 = [1.6, 0.15, 1.7];
const MOUTH: V3 = [0.14, 1.34, 0.46];
const walkIn = (from: V3, to: V3, f0: number, f1: number, f: number): {p: V3; w: number} => {
  const t = E.smooth(ramp(f, f0, f1)); const moving = f > f0 && f < f1;
  return {p: lerp3(from, to, t), w: moving ? walk(f, f0, 2.2, 0.55).phase : -1};
};

// ---------- camera ----------
const KEYS: CamKey[] = [
  {f: 0, pos: [0.3, 1.38, 1.45], look: [0.06, 1.32, 0.42], fov: 30, roll: -4},
  {f: 16, pos: [0.55, 1.5, 2.4], look: [0, 1.36, 0.4], fov: 38, roll: 2, ease: 'outHard'},
  {f: 34, pos: [0.75, 1.56, 2.75], look: [0, 1.36, 0.4], fov: 39, roll: 1},
  {f: 48, pos: [0.15, 1.6, 2.8], look: [0, 1.38, 0.3], fov: 40, roll: -1, ease: 'outHard'},
  {f: 86, pos: [-1.6, 1.75, 2.45], look: [-0.1, 1.45, 0.3], fov: 42, roll: -3, path: [[-0.8, 1.68, 2.85]]},
  // 86-166: follow the note (see follow())
  {f: 166, pos: [0.3, 2.22, 1.95], look: [0, 2.25, 0.93], fov: 31, roll: 2, cut: true},
  {f: 204, pos: [0.6, 2.05, 2.9], look: [0, 2.1, 0.9], fov: 37, roll: -1},
  {f: 218, pos: [-5.7, 1.75, 5.5], look: [-6.1, 1.45, 0.6], fov: 44, roll: 2, ease: 'outHard'},
  {f: 252, pos: [-5.9, 1.6, 4.8], look: [-6.1, 1.7, 0.5], fov: 42, roll: -1},
  {f: 276, pos: [-5.6, 2.0, 5.1], look: [-5.9, 2.3, 0.4], fov: 43, roll: 1},
  {f: 292, pos: [2.3, 1.75, 6.9], look: [0.2, 1.15, 0.9], fov: 46, roll: -2, ease: 'outHard'},
  {f: 332, pos: [1.75, 1.6, 5.7], look: [0.3, 1.2, 1.0], fov: 44, roll: 1},
  {f: 345, pos: [1.8, 1.42, 3.0], look: [0.82, 1.3, 1.28], fov: 33, roll: -3, ease: 'outHard'},
  {f: 384, pos: [1.62, 1.38, 2.75], look: [0.74, 1.3, 1.28], fov: 32, roll: 2},
  {f: 404, pos: [1.95, 1.5, 3.3], look: [0.45, 1.3, 1.0], fov: 36, roll: -1},
  {f: 409, pos: [0.1, 1.4, 1.5], look: [0.06, 1.33, 0.45], fov: 30, roll: 3, cut: true},
  {f: 430, pos: [-0.95, 1.52, 2.45], look: [0, 1.38, 0.45], fov: 36, roll: -2, ease: 'outHard'},
  {f: 452, pos: [-1.15, 1.56, 2.75], look: [0, 1.38, 0.45], fov: 37, roll: 0},
  {f: 464, pos: [2.9, 2.35, 7.7], look: [0.4, 1.45, 0.8], fov: 46, roll: -2, ease: 'outHard'},
  {f: 505, pos: [2.65, 2.25, 7.3], look: [0.4, 1.5, 0.8], fov: 45, roll: 1},
  {f: 516, pos: [-0.55, 1.5, 1.55], look: [-0.18, 1.38, 0.42], fov: 32, roll: -3, ease: 'outHard'},
  {f: 543, pos: [-0.5, 1.46, 1.45], look: [-0.16, 1.37, 0.42], fov: 31, roll: 2},
  {f: 560, pos: [1.25, 1.6, 3.5], look: [0.1, 1.35, 0.6], fov: 40, roll: -2, ease: 'outHard'},
  {f: 612, pos: [1.55, 1.65, 4.3], look: [0.2, 1.35, 0.7], fov: 42, roll: 1},
  {f: 622, pos: [1.5, 1.8, 4.6], look: [0.1, 1.4, 0.7], fov: 44, roll: -3, ease: 'outHard'},
  {f: 648, pos: [1.65, 1.85, 4.9], look: [0.1, 1.45, 0.7], fov: 45, roll: 2},
];
const KICKS = [{f: 141, a: 0.9}, {f: 252, a: 0.7}, {f: 386, a: 0.6}, {f: 415, a: 0.7}, {f: 473, a: 0.5}, {f: 529, a: 0.9}, {f: 617, a: 1}];

let W: World | null = null;
let PATH: THREE.CatmullRomCurve3 | null = null;
/** where the whistle note is on its trip (0 = booth roof, 1 = the globe) */
const lead = (f: number) => clamp(0.07 * E.smooth(ramp(f, 86, 103)) + 0.93 * E.smooth(ramp(f, 101, 140)));

function follow(f: number): Cam {
  const path = PATH as THREE.CatmullRomCurve3, u = lead(f), p = path.getPointAt(Math.min(0.999, u));
  const g = new THREE.Vector3(...GLOBE);
  if (f >= 140) {                            // orbit the globe while the tag flips
    const t = ramp(f, 140, 166);
    return {pos: [g.x - 16 + t * 2.5, g.y + 0.5 - t, g.z + 27 - t * 2], look: [g.x - 6.5, g.y - 1.2, g.z + 3], fov: 44 - t * 3, roll: -2 + t * 4};
  }
  const off = new THREE.Vector3(lerp(-1.6, -9, E.smooth(ramp(u, 0.05, 0.6))), lerp(-1.2, 2.5, E.smooth(ramp(u, 0, 0.3))), lerp(2.0, 14, E.smooth(ramp(u, 0.05, 0.7))));
  const look = p.clone().lerp(g, E.smooth(ramp(u, 0.55, 0.95)) * 0.85);
  return {pos: [p.x + off.x, p.y + off.y, p.z + off.z], look: [look.x, look.y, look.z], fov: lerp(42, 50, ramp(u, 0.1, 0.5)) - 8 * ramp(u, 0.8, 1), roll: -3 + 8 * Math.sin(u * 3.1)};
}
function camAt(f: number): Cam {
  if (f >= 86 && f < 166) {
    const c = follow(f), base = camFromKeys([{f: 0, pos: [0, 0, 0], look: [0, 0, 0], fov: 1}], f, {kicks: KICKS, creep: 0});
    return {...c, roll: c.roll + base.roll, look: [c.look[0] + base.look[0], c.look[1] + base.look[1], c.look[2] + base.look[2]]};
  }
  return camFromKeys(KEYS, f, {kicks: KICKS});
}

// ---------- world animation ----------
const show = (m: THREE.Object3D, on: boolean) => { m.visible = on; };
function updateWorld(f: number) {
  const w = W as World;
  // rings: whistle bursts, then the trip down the wire
  w.rings.forEach((r) => show(r, false));
  let ri = 0;
  const ring = (pos: THREE.Vector3, s: number, face?: THREE.Vector3) => {
    const r = w.rings[ri++]; if (!r) return; r.visible = true; r.position.copy(pos); r.scale.setScalar(s);
    if (face) r.lookAt(face); else r.rotation.set(0, 0, 0);
  };
  const burst = (b0: number, b1: number, every: number, dir: V3, life: number, grow: number) => {
    for (let b = b0; b <= b1; b += every) {
      const a = f - b; if (a < 0 || a > life) continue;
      ring(new THREE.Vector3(MOUTH[0] + 0.08 + dir[0] * a * 0.03, MOUTH[1] + dir[1] * a * 0.03, MOUTH[2] + dir[2] * a * 0.03), 0.12 + a * grow);
    }
  };
  burst(4, 70, 7, [0.9, 0.35, 0.3], 22, 0.03);
  burst(413, 450, 5, [0.85, 0.4, 0.35], 26, 0.045);
  if (f >= 86 && f < 150 && PATH) for (let k = 0; k < 6; k++) {
    const u = lead(f) - k * 0.012; if (u <= 0 || u >= 0.995) continue;
    const p = PATH.getPointAt(u), t = PATH.getTangentAt(u);
    ring(p, 1.4 + (1 - k / 6) * 1.2 * ramp(u, 0, 0.3), p.clone().add(t));
  }
  // the price tag flips to FREE on "free" (141)
  const ft = ramp(f, 137, 147), flip = ft < 0.5 ? ft * Math.PI : (ft - 1) * Math.PI;
  w.tagGroup.rotation.y = flip; w.tagFront.material = ft >= 0.5 ? w.tagFree : w.tagPrice;
  w.tagGroup.scale.setScalar(1 + 0.25 * Math.max(0, Math.sin(ramp(f, 141, 152) * Math.PI)));
  w.tagGroup.position.y = -1.5 + 0.12 * Math.sin(f * 0.15);
  (w.globe.getObjectByName('planet') as THREE.Object3D).rotation.y = f * 0.004; w.tagGroup.rotation.z = 0.05 * Math.sin(f * 0.1);
  // birds: bob and peck, freeze on "dead quiet", jump on the click
  const bt = f >= 473 && f < 527 ? 473 : f;
  w.birds.forEach((b, i) => {
    const hd = b.getObjectByName('head') as THREE.Object3D;
    hd.rotation.z = 0.35 * Math.max(0, Math.sin(bt * 0.09 + i * 1.7)) - 0.1; hd.rotation.y = 0.6 * Math.sin(bt * 0.05 + i);
    b.userData.y0 = b.userData.y0 ?? b.position.y;
    b.position.y = (b.userData.y0 as number) + 0.03 * Math.abs(Math.sin(bt * 0.13 + i)) + (f >= 529 && f < 549 ? 0.5 * Math.sin(ramp(f, 529, 549) * Math.PI) : 0);
  });
  // steam from the manhole (3D puffs)
  w.steam.forEach((s, i) => {
    const ph = ((f * 0.8 + i * 30) % 180) / 180;
    s.position.set(6.5 + Math.sin(ph * 5 + i) * 0.25, 0.25 + ph * 3.2, 6.2); s.scale.setScalar(0.5 + ph * 1.6);
    (s.material as THREE.MeshToonMaterial).opacity = 0.85 * (1 - ph) * ramp(ph, 0, 0.1);
  });
  // flag wave
  const pa = w.flag.geometry.attributes.position, base = w.flag.userData.base as Float32Array;
  for (let i = 0; i < pa.count; i++) { const x = base[i * 3], y = base[i * 3 + 1]; pa.setZ(i, Math.sin(f * 0.2 + x * 3.5 + y) * 0.12 * (x + 0.7)); }
  pa.needsUpdate = true;
  // the grocery stack wobbles on "more than a week of groceries"
  const wob = f > 232 ? Math.sin((f - 232) * 0.45) * 0.07 * Math.exp(-Math.max(0, f - 252) * 0.03) * ramp(f, 232, 240) : 0;
  let gi = 0; w.stack.children.forEach((c) => { if (c.name === 'good') { c.rotation.z = wob * (1 + gi * 0.35); c.position.x = wob * gi * 0.12; gi++; } });
  // click spark + "!" marks
  const st = ramp(f, 527, 539); show(w.spark, st > 0 && st < 1);
  w.spark.position.set(-0.36, 1.5, 0.55); w.spark.scale.setScalar(Math.sin(st * Math.PI) * 1.6); w.spark.rotation.z = st * 2;
  const mk: V3[] = [BRO_END, PAL_END, KID_END];
  w.marks.forEach((m, i) => {
    const t = ramp(f, 529 + i * 2, 541 + i * 2); show(m, f >= 529 + i * 2 && f < 575);
    m.position.set(mk[i][0], mk[i][1] + (i === 2 ? 1.45 : 1.75), mk[i][2]); m.scale.setScalar(E.back(t) * 1.3); m.rotation.z = 0.15 * Math.sin(f * 0.3 + i);
  });
  // coins burst out of the coin return on "cent" (617)
  w.coins.forEach((c, i) => {
    const t = (f - 614 - (i % 8)) / 30; if (t < 0) { c.visible = false; return; }
    c.visible = true; const r = (k: number) => Math.sin(i * 12.9898 + k * 78.233) * 0.5 + 0.5;
    const vx = (r(1) - 0.5) * 3.2, vz = 1.8 + r(2) * 2.6, vy = 3.0 + r(3) * 2.4;
    const y = 1.14 + vy * t - 4.9 * t * t;
    c.position.set(vx * t, Math.max(0.17, y), 0.08 + vz * t); c.rotation.set(t * (8 + r(4) * 8), t * 5, t * (6 + r(5) * 6));
  });
}

// ---------- actors ----------
function actors(f: number): Actor[] {
  const out: Actor[] = [];
  // hero: whistling into the phone, calm under mockery, grinning at the end
  const heroExpr = at<Pose['expr']>([[0, 'whistle'], [100, 'smug'], [300, 'neutral'], [352, 'deadpan'], [409, 'whistle'], [452, 'think'], [528, 'shock'], [548, 'grin'], [615, 'smug']], f);
  const whistling = heroExpr === 'whistle';
  out.push(actor('hero', ...HERO, {expr: heroExpr, armL: 'ear', armR: whistling ? 'mouth' : 'hang', look: f > 300 && f < 409 ? 0.7 : f >= 452 && f < 528 ? -0.4 : 0,
    props: whistling ? ['phone', 'whistle'] : ['phone']}, f, 1, {blob: false}));
  // the three friends walk in on "crowd around the booth" (285-318)
  const bro = walkIn([6.4, 0.15, 1.9], BRO_END, 262, 318, f), pal = walkIn([-3.6, 0.15, 2.4], PAL_END, 280, 318, f), kid = walkIn([7.6, 0.15, 2.2], KID_END, 270, 322, f);
  const broExpr = at<Pose['expr']>([[0, 'smug'], [334, 'sly'], [386, 'laugh'], [460, 'neutral'], [528, 'shock']], f);
  out.push(actor('bro', ...bro.p, {expr: broExpr, walk: bro.w, talk: talk(f, 334, 398), armR: f >= 334 && f < 460 ? 'point' : 'hang', armL: f >= 334 && f < 460 ? 'hip' : 'hang',
    look: -0.8, lean: f >= 334 && f < 460 ? -6 : 0}, f, 2));
  const palExpr = at<Pose['expr']>([[0, 'smile'], [360, 'laugh'], [460, 'neutral'], [528, 'shock']], f);
  out.push(actor('pal', ...pal.p, {expr: palExpr, walk: pal.w, armL: palExpr === 'laugh' ? 'up' : 'hang', armR: palExpr === 'laugh' ? 'hip' : f >= 528 ? 'up' : 'hang', look: 0.6,
    lean: palExpr === 'laugh' ? 8 * Math.sin(f * 0.4) : 0}, f, 3));
  const kidExpr = at<Pose['expr']>([[0, 'smile'], [368, 'laugh'], [460, 'neutral'], [528, 'shock']], f);
  out.push(actor('kid', ...kid.p, {expr: kidExpr, walk: kid.w, armL: kidExpr === 'laugh' ? 'cross' : f >= 528 ? 'up' : 'hang', armR: kidExpr === 'laugh' ? 'cross' : f >= 528 ? 'up' : 'hang', look: -0.6,
    squash: kidExpr === 'laugh' ? 0.04 * Math.sin(f * 0.8) : 0}, f, 4));
  // the grocer and his towering cart (218-276)
  const grocExpr = at<Pose['expr']>([[0, 'smile'], [236, 'grin'], [252, 'worried']], f);
  out.push(actor('grocer', -6.75, 0.15, 0.95, {expr: grocExpr, armL: f > 230 && f < 252 ? 'point' : 'hip', armR: f >= 252 ? 'up' : 'hold', armR2: 'up', mixR: f >= 252 ? 0 : 0, look: f >= 252 ? 0.7 : 0.3}, f, 5));
  // passers-by (living street)
  const wa = walk(f, 0, 1.0, 0.5), wb = walk(f, 0, 0.9, 0.5);
  out.push(actor('walkerA', -13 + wa.dist, 0.15, -0.75, {expr: 'smile', walk: wa.phase, look: 0.6}, f, 6));
  out.push(actor('walkerB', 13 - wb.dist, 0.15, -0.95, {expr: 'neutral', walk: wb.phase, look: -0.6, armL: 'hold'}, f, 7));
  return out;
}

// ---------- the Short ----------
const lensFor = (c: Cam): {focus: number; cinf: number} => {
  const d = Math.hypot(c.pos[0] - c.look[0], c.pos[1] - c.look[1], c.pos[2] - c.look[2]);
  return {focus: d, cinf: c.fov <= 32 ? 14 : c.fov <= 41 ? 8 : 0};
};
export const PHREAK = {
  build: (e: ToonEngine) => {
    W = buildWorld(e);
    const pts = [...W.boothWire.getSpacedPoints(30), ...W.mainWire.getSpacedPoints(120).slice(1)];
    PATH = new THREE.CatmullRomCurve3(pts);
    return updateWorld;
  },
  frame: (f: number): FrameState => {
    const cam = camAt(f);
    return {cam, light: LIGHTS.golden, dof: lensFor(cam), actors: actors(f), shadowAt: f >= 100 && f < 166 ? [GLOBE[0] - 6, GLOBE[1], GLOBE[2]] : [0, 0.5, 1]};
  },
};
