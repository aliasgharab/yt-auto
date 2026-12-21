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

export type CamKey = {f: number; pos: V3; look: V3; fov: number; roll?: number; ease?: EaseName; path?: V3[]; cut?: boolean};
export type Cam = {pos: V3; look: V3; fov: number; roll: number; flash?: number};
export type Kick = {f: number; a: number};

/** Camera from keys. Between keys: the key's ease (default smooth). A key with cut: true jumps (hard cut).
 *  Every frame also gets: a slow creep (push-in), a gentle roll drift, ~1 px handheld sway and damped impact kicks.
 *  Calm by default (measured 2026-12-20 on the Dec 17/18/20 renders): the old defaults put 18-21% of camera
 *  energy in the 3-6 Hz band and flipped roll up to 12 deg/frame inside kicks; the qa_motion shake gate
 *  (film/scripts/qa_motion.py) now fails a render that drifts back there. Stories may pass larger hand /
 *  rollDrift for a specific handheld beat, but keep the defaults calm. */
export const camFromKeys = (K: CamKey[], f: number, opt: {creep?: number; rollDrift?: number; hand?: number; kicks?: Kick[]} = {}): Cam => {
  const {creep = 0.0011, rollDrift = 0.45, hand = 0.0022, kicks = []} = opt;
  let c: Cam;
  if (f <= K[0].f) c = {pos: K[0].pos, look: K[0].look, fov: K[0].fov, roll: K[0].roll ?? 0};
  else if (f >= K[K.length - 1].f) { const k = K[K.length - 1]; c = {pos: k.pos, look: k.look, fov: k.fov, roll: k.roll ?? 0}; }
  else {
    const i = K.findIndex((k, j) => f >= k.f && f < K[j + 1].f), a = K[i], b = K[i + 1];
    if (b.cut) c = {pos: a.pos, look: a.look, fov: a.fov, roll: a.roll ?? 0};
    else {
      const t = E[b.ease ?? 'smooth']((f - a.f) / (b.f - a.f));
      c = {pos: b.path ? spline([a.pos, ...b.path, b.pos], t) : lerp3(a.pos, b.pos, t), look: lerp3(a.look, b.look, t),
        fov: lerp(a.fov, b.fov, t), roll: lerp(a.roll ?? 0, b.roll ?? 0, t)};
    }
  }
  // creep: time since the last key, so every hold slowly pushes in
  const last = [...K].reverse().find((k) => k.f <= f);
  const since = last ? f - last.f : 0;
  c = {...c, fov: c.fov * (1 - Math.min(0.12, creep * since))};
  c.roll += rollDrift * Math.sin(f * 0.043 + 1.3) + rollDrift * 0.33 * Math.sin(f * 0.11);
  // handheld sway at 1.1 + 2.0 Hz (the old 3.4 + 6.5 Hz pair read as vibration, not presence)
  const n = (s: number) => Math.sin(f * 0.23 + s) * 0.65 + Math.sin(f * 0.41 + s * 2) * 0.35;
  c.look = [c.look[0] + hand * n(1), c.look[1] + hand * n(2), c.look[2] + hand * n(3)];
  // impact kicks: one damped wobble (peak ~2.8 deg per unit a, decaying over ~14 frames), never a per-frame flip
  for (const k of kicks) {
    const d = f - k.f;
    if (d >= 0 && d < 14) {
      const env = Math.sin(d * 1.15) * Math.exp(-d * 0.32);
      c.look = [c.look[0] + env * k.a * 0.03, c.look[1] + env * k.a * 0.045, c.look[2]];
      c.roll += env * k.a * 4.2;
    }
  }
  return c;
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
