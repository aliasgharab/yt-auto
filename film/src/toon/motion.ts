// Motion helpers for toon Shorts: cameras and cards that never freeze (film/TOON.md MOTION + CAMERA).
// Ported from the ricksclips-style kit's engine/web/motion.js (MIT, (c) 2026 @caesarscales), extended.
export type V3 = [number, number, number];

export const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const lerp3 = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
export const ramp = (f: number, a: number, b: number) => clamp((f - a) / (b - a));

export const E = {
  smooth: (t: number) => { t = clamp(t); return t * t * t * (t * (t * 6 - 15) + 10); },   // smootherstep (glides)
  out: (t: number) => 1 - Math.pow(1 - clamp(t), 3),                                     // fast burst, soft land
  outHard: (t: number) => 1 - Math.pow(1 - clamp(t), 5),                                 // the 0.3-0.6 s "fast move in"
  in: (t: number) => Math.pow(clamp(t), 3),
  linear: (t: number) => clamp(t),
  back: (t: number, s = 1.7) => { t = clamp(t) - 1; return t * t * ((s + 1) * t + s) + 1; },
  spring: (t: number, freq = 3, damp = 5) => { t = Math.max(0, t); return 1 - Math.exp(-damp * t) * Math.cos(freq * 2 * Math.PI * t); },
};
export type EaseName = keyof typeof E;

/** Centripetal-ish Catmull-Rom through 3D points; u in [0,1] over the whole path. */
export const spline = (pts: V3[], u: number): V3 => {
  const n = pts.length - 1, x = clamp(u) * n, i = Math.min(n - 1, Math.floor(x)), t = x - i;
  const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(n, i + 2)];
  return p1.map((_, k) => 0.5 * ((2 * p1[k]) + (-p0[k] + p2[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t * t
    + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * t * t * t)) as V3;
};

export type CamKey = {f: number; pos: V3; look: V3; fov: number; roll?: number; ease?: EaseName; path?: V3[]; cut?: boolean; fly?: boolean};
export type Cam = {pos: V3; look: V3; fov: number; roll: number; flash?: number; wipe?: number; fly?: boolean};
export type Kick = {f: number; a: number};

/** Handheld sway (px at 1080 wide) and the soft bump of an impact kick at a = 1: both are sizes ON SCREEN. */
export const HAND_PX = 1.5, KICK_FRAMES = 18, KICK_ROLL = 0.9, KICK_PX = 14;

/** How a camera eases. It has weight: `out`, `outHard`, `back` and `spring` are for props, on a camera they start at full
 *  speed in one frame or overshoot, and both read as a jolt. The fast ones here still land early, but speed up over a few frames. */
const camEase = (name: EaseName, t: number) => name === 'out' ? E.smooth(clamp(t) ** 0.75) : name === 'outHard' || name === 'back' || name === 'spring' ? E.smooth(clamp(t) ** 0.62) : E[name](t);

const SOFT = [1, 4, 8, 11, 12, 11, 8, 4, 1];     // weights over +-4 frames
/** Gives any camera function weight: averages it over +-4 frames, never across a cut (`cuts` = first frames of new shots).
 *  camFromKeys does this already; wrap a hand-written camera (a follow, an orbit around a moving target) in it too. */
export const smoothCam = (raw: (f: number) => Cam, f: number, cuts: number[] = []): Cam => {
  const lo = Math.max(-Infinity, ...cuts.filter((x) => x <= f)), hi = Math.min(Infinity, ...cuts.filter((x) => x > f));
  const c: Cam = {...raw(f), pos: [0, 0, 0], look: [0, 0, 0], fov: 0, roll: 0};
  SOFT.forEach((w, j) => {
    const k = raw(clamp(f + j - 4, lo, hi - 1)), v = w / 60;
    for (let n = 0; n < 3; n++) { c.pos[n] += k.pos[n] * v; c.look[n] += k.look[n] * v; }
    c.fov += k.fov * v; c.roll += k.roll * v;
  });
  return c;
};

/** The most a key may tilt the horizon (deg). Shots that alternate +-3-5 deg every second read as a rocking boat. */
export const MAX_ROLL = 1.5;
const tilt = (k: CamKey) => clamp(k.roll ?? 0, -MAX_ROLL, MAX_ROLL);

/** Sets stand far apart in one world, so a camera that travels between two of them shows bare sky and ground on the way
 *  (0.2-1 s of it in the Dec 2026 Shorts). A move whose look point jumps more than SET_GAP metres is a set change: the
 *  camera starts to pan, a dark foreground panel sweeps past, and behind it the camera is already in the next set.
 *  `fly: true` (or a `path`) on the arriving key keeps the real flight, for a move over scenery that IS the shot
 *  (the camera check allows 1.5 s of flight per Short; a hand-written flight returns `fly: true` in its Cam). */
export const SET_GAP = 20, WIPE_HALF = 5;
const WIPE_PAN = 0.12;                           // of the look distance: about a third of a frame, on each side of the swap
const isSetChange = (a: CamKey, b: CamKey) => !b.cut && !b.fly && !b.path && Math.hypot(b.look[0] - a.look[0], b.look[1] - a.look[1], b.look[2] - a.look[2]) > SET_GAP;
const swapAt = (a: CamKey, b: CamKey) => Math.ceil((a.f + b.f) / 2);
/** The first frame in the new set, for every set change in K. */
export const setChanges = (K: CamKey[]): number[] => K.flatMap((b, i) => (i && isSetChange(K[i - 1], b) ? [swapAt(K[i - 1], b)] : []));
/** The wipe panel: 0 = off, 0.5 = covers the whole frame (the swap), 1 = gone again. */
const wipeAt = (swaps: number[], f: number): number => {
  const far = (x: number) => Math.abs(f - x + 0.5), s = swaps.reduce((best, x) => (far(x) < far(best) ? x : best), Infinity);   // the nearest one
  return far(s) >= WIPE_HALF ? 0 : (f - s + 0.5) / (2 * WIPE_HALF) + 0.5;
};
/** Look point moved sideways by u look distances (+ = screen right). */
const panned = (k: CamKey, u: number): V3 => [k.look[0] - (k.look[2] - k.pos[2]) * u, k.look[1], k.look[2] + (k.look[0] - k.pos[0]) * u];

const keyCam = (K: CamKey[], f: number, creep: number): Cam => {
  let c: Cam, zoom = 0;
  const i = K.reduce((n, k, j) => (k.f <= f ? j : n), -1), a = K[Math.max(0, i)], b = K[i + 1];
  if (i < 0 || !b || b.cut) c = {pos: a.pos, look: a.look, fov: a.fov, roll: tilt(a)};
  else if (isSetChange(a, b)) {
    const s = swapAt(a, b), k = f < s ? a : b, u = clamp(1 - Math.abs(f - s + 0.5) / WIPE_HALF);
    c = {pos: k.pos, look: panned(k, (f < s ? 1 : -1) * WIPE_PAN * u * u), fov: k.fov, roll: tilt(k)};
  } else {
    const t = camEase(b.ease ?? 'smooth', (f - a.f) / (b.f - a.f));
    c = {pos: b.path ? spline([a.pos, ...b.path, b.pos], t) : lerp3(a.pos, b.pos, t), look: lerp3(a.look, b.look, t),
      fov: lerp(a.fov, b.fov, t), roll: lerp(tilt(a), tilt(b), t)};
    if (b.fly) c.fly = true;
  }
  if (i >= 0) {   // creep: every hold slowly pushes in, and is fully released by the time the next key lands
    zoom = Math.min(0.06, creep * (f - a.f));
    if (b && !b.cut) zoom *= 1 - E.smooth(ramp(f, a.f + (b.f - a.f) * 0.4, b.f));
  }
  return {...c, fov: c.fov * (1 - zoom)};
};

/** Camera from keys. Between keys: the key's ease (default smooth). A key with cut: true jumps (hard cut).
 *  Every frame also gets: a slow creep (push-in), a gentle roll drift, ~1.5 px handheld sway and soft impact kicks.
 *  Rebuilt 2026-12-29 after viewers still saw shaking (scripts/toon_camera.mjs guards all of it):
 *   - creep used to restart at every key, so the zoom snapped back up to 12% in ONE frame at each new shot
 *     (32 snaps in lonelynums). It now eases back to zero before the next key arrives;
 *   - a kick was a 5.5 Hz ring, several swings each. It is now one bump: out and back, never past zero;
 *   - short moves reached full speed in one frame: the whole path now goes through smoothCam;
 *   - sway and kicks were metres at the look point, so a macro shot shook ~5x harder than a wide one. They are now
 *     pixels, the same at every distance and lens. `hand` is px at 1080 wide. */
export const camFromKeys = (K: CamKey[], f: number, opt: {creep?: number; rollDrift?: number; hand?: number; kicks?: Kick[]} = {}): Cam => {
  const {creep = 0.0007, rollDrift = 0.35, hand = HAND_PX, kicks = []} = opt;
  const swaps = setChanges(K);
  let c = smoothCam((g) => keyCam(K, g, creep), f, [...K.filter((k) => k.cut).map((k) => k.f), ...swaps]);
  const wipe = wipeAt(swaps, f);
  if (wipe) c.wipe = wipe;
  c.roll += rollDrift * Math.sin(f * 0.043 + 1.3) + rollDrift * 0.33 * Math.sin(f * 0.11);
  // px at 1080 wide -> metres at the look point, for this lens and distance
  const d = Math.hypot(c.pos[0] - c.look[0], c.pos[1] - c.look[1], c.pos[2] - c.look[2]);
  const m = (d * Math.tan((c.fov * Math.PI) / 360)) / 960;
  // handheld sway at 0.4 + 0.8 Hz: presence, not vibration
  const n = (s: number) => Math.sin(f * 0.084 + s) * 0.65 + Math.sin(f * 0.168 + s * 2) * 0.35;
  let env = 0;
  for (const k of kicks) {
    const u = (f - k.f) / KICK_FRAMES;
    if (u > 0 && u < 1) env = Math.max(env, Math.min(1, k.a) * Math.sin(Math.PI * Math.sqrt(u)) ** 2);   // peaks at frame 4-5; overlapping kicks never stack
  }
  const sx = (hand * n(1) + env * KICK_PX * 0.5) * m, sy = (hand * n(2) + env * KICK_PX) * m;
  const h = Math.hypot(c.look[0] - c.pos[0], c.look[2] - c.pos[2]) || 1;                                  // screen right, on the ground plane
  c.look = [c.look[0] - ((c.look[2] - c.pos[2]) / h) * sx, c.look[1] + sy, c.look[2] + ((c.look[0] - c.pos[0]) / h) * sx];
  c.roll += env * KICK_ROLL;
  return c;
};

/** The lens for a camera: focus on the look point (or on `at`, the subject's world position, when the camera looks past it).
 *  Blur grows smoothly with a longer lens. The old per-Short copies switched it 0 -> 7 -> 12 at fixed fovs, so the
 *  background popped in and out of focus in the middle of a zoom. */
export const lensFor = (c: Cam, at?: V3): {focus: number; cinf: number} => {
  const t = at ?? c.look, l = Math.hypot(c.look[0] - c.pos[0], c.look[1] - c.pos[1], c.look[2] - c.pos[2]) || 1;
  const depth = [0, 1, 2].reduce((n, k) => n + ((t[k] - c.pos[k]) * (c.look[k] - c.pos[k])) / l, 0);
  return {focus: Math.max(0.2, depth), cinf: 12 * (1 - E.smooth(ramp(c.fov, 30, 46)))};
};

/** Idle life for every on-screen character: breathing bob, sway, head tilt (deterministic per seed). */
export const idle = (f: number, seed = 1) => ({
  bob: 0.008 * Math.sin((f + seed * 11) * 0.11),
  tilt: 2.2 * Math.sin((f + seed * 7) * 0.05),
  headTilt: 3 * Math.sin((f + seed * 5) * 0.037 + 1),
  sway: 0.012 * Math.sin((f + seed * 3) * 0.031),
});
/** Blink: a smooth 6-frame lid (sin envelope) every ~1.3-2.3 s. 0 = open, 1 = closed; face() scales the eye by it. */
export const blinkAt = (f: number, seed: number) => { const per = 38 + (seed * 17) % 31, ph = (f + seed * 13) % per; return ph < 6 ? Math.sin((ph / 6) * Math.PI) : 0; };
/** Walk cycle: travelled distance (m) and step phase 0..1. Pass `dist` (metres actually travelled along
    the path) whenever the mover eases: phase follows distance, so feet stay planted through an ease-in/out
    instead of skating at a constant cadence (System PDF §4.11). Without it, dist assumes constant speed. */
export const walk = (f: number, f0: number, speed = 1.1, stride = 0.8, dist?: number) => {
  const d = dist ?? (Math.max(0, f - f0) / 30) * speed;
  return {dist: d, phase: (d / (2 * stride)) % 1};
};
/** Quantise values used in card keys (never coarser than 0.02 for motion). */
export const q = (x: number, n = 2) => Math.round(x * 10 ** n) / 10 ** n;
/** Expression timeline: [[frame, expr], ...] -> the expression at f. */
export const at = <T,>(tl: [number, T][], f: number): T => { let v = tl[0][1]; for (const [k, x] of tl) if (f >= k) v = x; return v; };
/** Mouth flap 0..1 while a quote is spoken (between frames a and b). */
export const talk = (f: number, a: number, b: number) => (f >= a && f <= b ? 0.5 + 0.5 * Math.sin(f * 1.9) * Math.sin(f * 0.7 + 1) : 0);

/** Face safe area in a 1080x1920 frame (px): the 9:16 margins (72 px sides, 180 px top — Shorts UI,
 *  `src/components/safe.ts` SAFE_TALL), the caption band's top (y=1240, `toon_faces.mjs` CAP_Y0) and the
 *  face check's too-big limit (diameter <= 600 px, under its 60%-of-frame flag). */
export const FACE_SAFE = {x0: 72, x1: 1008, y0: 180, y1: 1240, maxR: 300};

export type AimOpts = {X?: number; Y?: number; R: number; r?: number; fov?: number; az?: number; el?: number; roll?: number};
/** A camera that puts world point F (a face) at screen (X, Y) px, drawn with radius R px (r = its radius in m),
 *  seen from direction az (deg around y, 0 = from +z) and el (deg up). Framing by intent, not by guesswork.
 *  X, Y and R are clamped into FACE_SAFE at build time, so the aimed face cannot start outside the safe area,
 *  under the captions or oversized — the three things `toon_faces.mjs` used to flag after the fact. Import this
 *  `aim` from the kit; do not redefine it per Short. */
export const aim = (F: V3, o: AimOpts) => {
  const fov = o.fov ?? 40, r = o.r ?? 0.252, t = Math.tan((fov * Math.PI) / 360);
  const R = clamp(o.R, 20, FACE_SAFE.maxR);
  const X = clamp(o.X ?? 540, FACE_SAFE.x0 + R, FACE_SAFE.x1 - R);
  const Y = clamp(o.Y ?? 960, FACE_SAFE.y0 + R, FACE_SAFE.y1 - R);
  const d = (r * 960) / (R * t);
  const az = ((o.az ?? 0) * Math.PI) / 180, el = ((o.el ?? 0) * Math.PI) / 180;
  const sa = Math.sin(az), ca = Math.cos(az), se = Math.sin(el), ce = Math.cos(el);
  const dir: V3 = [sa * ce, se, ca * ce], right: V3 = [ca, 0, -sa], up: V3 = [-sa * se, ce, -ca * se];
  const dy = ((Y - 960) / 960) * d * t, dx = ((X - 540) / 540) * d * t * (1080 / 1920);
  const look: V3 = [F[0] + up[0] * dy - right[0] * dx, F[1] + up[1] * dy, F[2] + up[2] * dy - right[2] * dx];
  return {pos: [look[0] + dir[0] * d, look[1] + dir[1] * d, look[2] + dir[2] * d] as V3, look, fov, roll: o.roll ?? 0};
};
