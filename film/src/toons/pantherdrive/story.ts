// "pantherdrive": the mechanic, the lantern and the one gear tooth that stopped a 45-ton Panther.
// Every beat is timed from the narration's word timings (public/voice/pantherdrive.words.json) through cue():
// actions land 0-3 frames before their word, so a re-voiced script re-flows the whole Short.
//
// ACTION TIMELINE (A story action, B face, C body, D reactors, E props/FX, F living background, G foreground parallax;
// SUBJECT = the one thing the line is about; CAM = fast move in (11-13 frames), then a drift that orbits the subject)
//  L0  "A 45-ton tank could beat anything on the battlefield, until one gear tooth snapped."
//      0-52  SUBJECT crewB's face under the tag "45 TONS, ONE TOOTH" hung on the Panther's turret. A crew gasps+freezes (D), crows circle (F),
//            smoke drifts from the fire drum (F), the lantern post sways past the lens (G). CAM push_in, orbit.
//      52-96 SUBJECT the huge stalled Panther (low, wide). "until" 96-150: x-ray dive to the gear; SUBJECT the tooth; "snapped" = the
//            tooth bends and shears (A), sparks (E), belts creep (F). CAM xray_dive.
//  L1  "Kursk, July 1943. About 200 Panthers roll in. Many are lost to mechanical trouble."
//      crewC waves from the lead tank's hatch (D) as two rows of Panthers roll (A, wheels turn, dust); CAM follow_object then
//      pull_back_reveal on the rows; "Many": crewB worries beside the steaming stalled Panther (steam E).
//  L2  "Picture a tired mechanic crawling under a stalled Panther with a lantern."  SUBJECT the mechanic (walks in, lantern swings C/E);
//      the driver watches from the deck above (D). CAM follow_object, then low angle.
//  L3  "A driver laughs. 'Tank weighs 45 tons, and you need a lantern?'"  SUBJECT the driver's laughing face (A/B, mouth flaps), crew laugh
//      behind (D), crows (F), lantern post (G). CAM push_in from two sides.
//  L4  "Another jeers, 'Maybe it just needs a nap!'"  HARD CUT #1 on "Another": SUBJECT crewB fakes sleep (A); "nap": the mechanic stays calm (D).
//  L5  "The mechanic says nothing. He unbolts the cover and reaches into the oil."  calm face, then push_through into the under-hull set:
//      SUBJECT the mechanic at the gearbox (A bolts pop off), oil drips (E), the lantern swings (F), oil spills on his sleeve.
//  L6  "Hours later, he pulls out a gear with one tooth sheared clean off."  SUBJECT the mechanic lifting the gear; then the driver's grin fades (D).
//  L7  "Then another tank limps in with the same broken gear. Then a third."  FIELD: tank A limps in, steam (E), crewA/B point (D); tank B. CAM follow_object.
//  L8  "In his field, 7 Panthers sit dead, each waiting for a new gear."  SUBJECT the chalk board counting 7 tally marks (A); the colonel frowns at his
//      clipboard (D); CAM pull_back_reveal over the dead line.
//  L9  "Wait, how does a tooth stop 45 tons?"  SUBJECT the driver scratches his head, points at the tank (A); crew shrug (D).
//  L10 "Back at the front, the driver who laughed spins his Panther on the spot."  FRONT: SUBJECT the driver on the turret, the tank pivots (A), dust
//      rings (E), crew hold on (D), grass blows (F), fence + signpost pass the lens (G). CAM orbit.
//  L11 "Crack. The tank freezes, and the mechanic walks over holding up the broken tooth."  kick on "Crack"; SUBJECT the driver's shock, then the
//      mechanic (walks, holds up the tooth).
//  L12 "You see, the final drive is the last gear before the track. Every ton of tank pushes through those teeth."  X-RAY DIVE: SUBJECT the tooth with
//      the ONE red ring; the gear turns, teeth mesh, sparks (E/F). CAM xray_dive, orbit.
//  L13 "The design is overstressed, and the gear steel is poor."  SUBJECT the tooth bends and heats; a crack draws at its root.
//  L14 "It's like hanging a backpack of bricks on a coat hook."  HARD CUT #2 on "It's": the analogy's own set: a porter watches a coat hook bend under a
//      brick-filled backpack (A/D), squeak arcs (E).
//  L15 "Every spin turn makes it worse, twisting one track against the other."  x-ray: the two belts run opposite ways, arrows, the tooth twists.
//  L16 "The mechanic shrugs. 'The tank is a giant. Its ankles are glass.'"  SUBJECT the mechanic's face; crew laugh nervously (D).
//  L17 "New gears arrive by train, 6 days late."  speed whip to the platform: crates unload (A), SUBJECT the NEW GEARS LATE crate, the colonel checks his watch (D).
//  L18 "Meanwhile Soviet T-34s, simpler and cheaper, keep rolling."  four T-34s roll past the yard (A/F), crew watch (D). CAM follow_object.
//  L19 "Now the drivers line up to borrow his lantern."  SUBJECT the mechanic holds the lantern high; drivers line up, hands out (D). CAM pull_back_reveal.
//  L20 "They start turning wide and slow, like steering a loaded shopping cart."  FRONT: a Panther makes a wide slow turn (A), crew lean over (D), dust (E). CAM orbit.
//  L21 "It helps. It doesn't fix the gear."  under-hull: SUBJECT the mechanic shakes his head over the gearbox (A), the driver sighs (D).
//  L22 "In the next tank, under full load, one tooth shears. 45 tons stop dead."  x-ray: the gear glows, the tooth shears off (A, sparks E, kick);
//      "45 tons stop dead": the tank freezes with a lurch, dust (E), the driver stares; the signpost reads BERLIN 1700 KM (ironic). Held clean.
import * as THREE from 'three';
import {Actor, FrameState, Light} from '../../toon/engine';
import {ArmTarget, drawToon, makeArms, Outfit, Pose, poseKey} from '../../toon/cast';
import {aim, at, blinkAt, Cam, camFromKeys, CamKey, clamp, E, EaseName, idle, lensFor, lerp, lerp3, ramp, talk, V3, walk} from '../../toon/motion';
import {headKeys, makeFades} from '../../toon/fade';
import {captionAt} from '../../toon/captions';
import {LIGHTS} from '../../toon/lights';
import {buildWorld, FIELD, FRONT, GEAR_C, GEAR_R, HK, TURRET_TOP, DECK, UNDER, World, XR} from './world';
import wordsJson from '../../../public/voice/pantherdrive.words.json';
import voiceJson from '../../../public/voice/pantherdrive.json';

// ---------- timing (from the voice) ----------
type Wd = {w: string; s: number; e: number; f: number};
type Ln = {text: string; start: number; end: number; startFrame: number; endFrame: number};
const WORDS = wordsJson as Wd[];
const LINES = (voiceJson as {lines: Ln[]}).lines;
const lineWords = LINES.map((ln) => WORDS.filter((w) => w.s >= ln.start - 0.02 && w.s < ln.end));
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9$]/g, '');
/** frame of the n-th word in line i starting with q ("a|b" = either); a missing word falls back to the middle of the line */
export const cue = (i: number, q: string, n = 0): number => {
  const alts = q.split('|').map(norm);
  const ws = lineWords[i].filter((w) => alts.some((a) => norm(w.w).startsWith(a)));
  const w = ws[Math.min(n, ws.length - 1)];
  return w ? w.f : Math.round((LINES[i].startFrame + LINES[i].endFrame) / 2);
};
const LS = (i: number) => LINES[i].startFrame, LE = (i: number) => LINES[i].endFrame;
export const DURATION = LE(LINES.length - 1) + 22;      // the punchline holds ~0.75 s

// ---------- cast (new for this Short) ----------
const CAST: Record<string, Outfit> = {
  mechanic: {shirt: '#d9722a', shirt2: '#3a3430', pattern: 'apron', pants: '#2e2a2a', hat: 'flat', hatCol: '#3a3a40', hairCol: '#3a2a20', size: 'teen'},
  driver: {shirt: '#7f8f72', pants: '#4a5346', hat: 'beanie', hatCol: '#1c1c22', tie: '#d0332c', hairCol: '#3a2a20', size: 'adult', hatLift: 0.1},
  colonel: {shirt: '#61778c', pants: '#3f4c60', hat: 'cap', hatCol: '#4a5c72', moustache: true, bushy: true, hairCol: '#f0f0ee', size: 'big'},
  crewA: {shirt: '#d9a82e', pants: '#6a4a2e', hat: 'beanie', hatCol: '#6a4a2e', size: 'teen'},
  crewB: {shirt: '#c79a2a', pants: '#5a3e28', hat: 'capBack', hatCol: '#8a5a2a', size: 'teen'},
  crewC: {shirt: '#e0b84a', pants: '#7a5636', hair: 'tuft', hairCol: '#3a2a20', size: 'teen'},
  porter: {shirt: '#5aa0c8', pants: '#3a3a48', hair: 'curly', hairCol: '#2d2018', size: 'kid'},
};
type Size = 'kid' | 'teen' | 'adult' | 'big';
const PX = 2.25 / 1000;
const headOf = (size: Size = 'adult') => {
  const sc = size === 'kid' ? 0.74 : size === 'teen' ? 0.88 : 1, R = size === 'kid' ? 128 : 112;
  const py = 975 - (975 - (535 - 0.82 * R)) * sc;
  return {dy: (1000 - py) * PX - 2.25 * 0.025, r: R * 1.06 * sc * PX, sc};
};
export type Head = {id: string; p: V3; r: number; moving?: boolean};
let HEADS: Head[] = [];
let FRAME = 0, WANTED: ArmTarget[] = [], EASED = true;

const actor = (id: string, p: V3, pose: Pose, f: number, seed: number, extra: Partial<Actor> = {}): Actor => {
  const i = idle(f, seed);
  const nth = HEADS.filter((h) => h.id === id).length + 1, key = nth > 1 ? `${id}#${nth}` : id;
  WANTED.push({key, p, pose});
  const ps: Pose = {blink: blinkAt(f, seed), headTilt: i.headTilt, bob: i.bob, ...pose, ...(EASED ? easedArms(key, FRAME) : {}), lean: (pose.lean ?? 0) + i.tilt};
  const h = headOf(CAST[id].size);
  HEADS.push({id, p: [p[0] + i.sway, p[1] + h.dy + (ps.bob ?? 0) * 2.25, p[2]], r: h.r, moving: (ps.walk ?? -1) >= 0});
  return {key: poseKey(id, ps), draw: (g) => drawToon(g, CAST[id], ps), x: p[0] + i.sway, y: p[1], z: p[2], ...extra};
};
const hd = (p: V3, id: string): V3 => [p[0], p[1] + headOf(CAST[id].size).dy, p[2]];
/** frame a character's face by intent (kit aim(), with this character's real head radius) */
const fa = (p: V3, id: string, o: Omit<Parameters<typeof aim>[1], 'r'>) => aim(hd(p, id), {...o, r: headOf(CAST[id].size).r});

// ---------- places ----------
const FR = (x: number, y: number, z: number): V3 => [FRONT[0] + x, y, FRONT[2] + z];
const UN = (x: number, y: number, z: number): V3 => [UNDER[0] + x, y, UNDER[2] + z];
const ME: V3 = [0, 0, -0.8], MS: V3 = [-4.6, 0, 0.5];
const DRV: V3 = [1.3, 0, 0.2], DRT: V3 = [0.9, 1.6, -3.2];
const CA: V3 = [3.6, 0, 0.5], CB: V3 = [4.7, 0, 0.6], CC: V3 = [5.8, 0, 0.4];
const LEFT_A: V3 = [-10.2, 0, 0.4], LEFT_B: V3 = [-9.0, 0, 0.7];
const COL_B: V3 = [-1.9, 0, 2.0], COL_P: V3 = [15.8, 0.85, -1.7];
const MU = UN(-0.3, 0, -1.3), DU = UN(3.0, 0, 0.4);
const PORTER: V3 = [HK[0] + 1.7, 0, HK[2] - 0.2];
const DC = FR(7.5, 0, -4.5);                                   // the spinning Panther's centre
const C2 = FR(1, 0, -11), R2 = 7;                              // the wide turn's circle
const TOOTH: V3 = [XR[0] + GEAR_R + 0.16, GEAR_C[1], XR[2] + 0.35];
const GEARPT: V3 = [XR[0], GEAR_C[1], XR[2]];

// ---------- the beats ----------
export const B = {
  until: cue(0, 'until'), snap: cue(0, 'snapped'),
  kursk: cue(1, 'kursk'), about: cue(1, 'about'), many: cue(1, 'many'),
  picture: cue(2, 'picture'), stalled: cue(2, 'stalled'),
  driver3: cue(3, 'driver'), weighs: cue(3, 'weighs'),
  another: cue(4, 'another'), maybe: cue(4, 'maybe'), nap: cue(4, 'nap'),
  nothing: cue(5, 'nothing'), unbolts: cue(5, 'unbolts'), cover: cue(5, 'cover'), reaches: cue(5, 'reaches'), oil: cue(5, 'oil'),
  hours: cue(6, 'hours'), pulls: cue(6, 'pulls'), gear6: cue(6, 'gear'),
  then7: cue(7, 'then'), then7b: cue(7, 'then', 1),
  field8: cue(8, 'field'), seven: cue(8, '7|seven'), dead8: cue(8, 'dead'),
  wait: cue(9, 'wait'), stop9: cue(9, 'stop'),
  back10: cue(10, 'back'), spins: cue(10, 'spins'),
  crack: cue(11, 'crack'), freezes: cue(11, 'freezes'), walks: cue(11, 'walks'), holding: cue(11, 'holding'),
  yousee: cue(12, 'you'), see: cue(12, 'see'), every12: cue(12, 'every'),
  design: cue(13, 'design'), steel: cue(13, 'steel'), gear13: cue(13, 'gear'),
  its14: cue(14, 'its'), backpack: cue(14, 'backpack'), bricks: cue(14, 'bricks'), hook: cue(14, 'hook'),
  spin15: cue(15, 'spin'), twisting: cue(15, 'twisting'),
  shrugs: cue(16, 'shrugs'), its16: cue(16, 'its'),
  train: cue(17, 'train'), days: cue(17, '6|six'),
  meanwhile: cue(18, 'meanwhile'), simpler: cue(18, 'simpler'),
  now19: cue(19, 'now'),
  they20: cue(20, 'they'), wide: cue(20, 'wide'),
  helps: cue(21, 'helps'),
  next22: cue(22, 'next'), one22: cue(22, 'one'), shears: cue(22, 'shears'), tons22: cue(22, '45'), stop22: cue(22, 'stop'),
};
const UNDER1 = B.unbolts - 3, UNDER1_END = LS(7) - 2, UNDER2 = LS(21), UNDER2_END = LS(22);
const D_SPIN0 = B.spins - 18;

// ---------- moving things (pure functions of the frame) ----------
const leaderX = (f: number) => -18 + 0.16 * (f - 152);                       // the lead Panther's x while the rows roll in
const limpAx = (f: number) => lerp(-26, -13, E.smooth(ramp(f, LS(7), 1040)));
const limpBx = (f: number) => lerp(-30, -3, E.smooth(ramp(f, B.then7b - 20, B.then7b + 100)));
const t34x = (f: number, i: number) => -34 + 0.3 * (f - LS(18) + 10) - 7 * i;
const dYaw = (f: number) => {                                                  // the driver's spin: two turns, then Crack, frozen
  const u = ramp(f, D_SPIN0, B.crack);
  return 4 * Math.PI * (0.5 * u + 0.5 * u * u);
};
const thetaOf = (f: number) => {
  const s = 0.6 * E.smooth(ramp(f, LS(20) - 8, LS(21) + 6)) + 0.4 * ramp(f, LS(22), B.stop22);
  return 150 - 50 * s;
};
const d2At = (f: number) => {
  const th = (thetaOf(f) * Math.PI) / 180;
  const p: V3 = [C2[0] + R2 * Math.cos(th), 0, C2[2] + R2 * Math.sin(th)];
  const u = clamp((f - B.stop22) / 14);
  return {p, yaw: Math.atan2(Math.cos(th), Math.sin(th)), dist: (R2 * (150 - thetaOf(f)) * Math.PI) / 180, pitch: f >= B.stop22 ? -0.06 * Math.sin(Math.PI * u) : 0};
};
const onTank = (c: V3, yaw: number, lx: number, y: number, lz: number): V3 => [c[0] + lx * Math.cos(yaw) + lz * Math.sin(yaw), y, c[2] - lx * Math.sin(yaw) + lz * Math.cos(yaw)];
const dTop = (f: number) => onTank(DC, dYaw(f), -0.2, TURRET_TOP + 0.05, 0);
const d2Top = (f: number) => { const d = d2At(f); return onTank(d.p, d.yaw, -0.2, TURRET_TOP + 0.05, 0); };
const CREW_DECK: [number, number][] = [[-2.2, 0.7], [-1.4, -0.9], [-2.6, -0.2]];
const M_FRONT_A: V3 = FR(1.8, 0, -1.2), M_FRONT_B: V3 = FR(5.6, 0, -1.4);

type SetId = 'field' | 'under' | 'front' | 'xr' | 'hk';
const CENTERS: [SetId, V3][] = [['field', FIELD], ['under', UNDER], ['front', FRONT], ['xr', XR], ['hk', HK]];
const setOf = (look: V3): SetId => CENTERS.reduce((best, c) => (Math.hypot(look[0] - c[1][0], look[2] - c[1][2]) < Math.hypot(look[0] - best[1][0], look[2] - best[1][2]) ? c : best))[0];
/** where the mechanic is, and in which set */
function mechAt(f: number): {set: SetId; p: V3} {
  if ((f >= UNDER1 && f < UNDER1_END) || (f >= UNDER2 && f < UNDER2_END)) return {set: 'under', p: MU};
  if (f >= B.crack + 10 && f < B.yousee - 1) return {set: 'front', p: lerp3(M_FRONT_A, M_FRONT_B, E.smooth(ramp(f, B.crack + 14, B.holding)))};
  return {set: 'field', p: lerp3(MS, ME, E.smooth(ramp(f, LS(2) - 2, LS(2) + 46)))};
}
/** tooth on the gear: it rocks a little, freezes at the shear */
const gearRot = (f: number) => 0.3 * Math.sin(Math.min(f, B.shears) * 0.045);
const bendOf = (f: number) => {
  if (f < B.snap - 8) return 0;
  if (f < B.snap + 2) return -0.9 * E.smooth(ramp(f, B.snap - 8, B.snap));
  if (f < B.design - 4) return 0;
  const a = -0.6 * E.smooth(ramp(f, B.design, B.steel + 16)) * (1 - E.smooth(ramp(f, LS(14), LS(14) + 6)));
  const tw = f >= B.spin15 ? -0.25 * Math.sin(ramp(f, B.spin15, LS(16)) * Math.PI * 3) - 0.2 * ramp(f, B.spin15, B.twisting) : 0;
  const last = f >= LS(22) ? -0.9 * E.smooth(ramp(f, LS(22), B.shears)) : 0;
  return a + tw + last;
};
/** the tooth is gone in the hook's opening (a flash of it snapping) and at the end */
const toothGone = (f: number) => f >= B.snap + 1 && f < LS(1) || f >= B.shears;
const beltV = (f: number, side: -1 | 1) => {
  if (f >= B.shears) return 0;
  if (f >= B.spin15 - 4 && f < LS(16)) return -0.09 * side;                    // opposite ways: left +, right -
  return 0.03;
};
const BELT = (() => {
  const L = new Float32Array(DURATION + 1), R = new Float32Array(DURATION + 1);
  for (let f = 1; f <= DURATION; f++) { L[f] = L[f - 1] + beltV(f, -1); R[f] = R[f - 1] + beltV(f, 1); }
  return {L, R};
})();

// ---------- camera ----------
type Shot = {f: number; pos: V3; look: V3; fov: number; roll?: number; move?: number; ease?: EaseName; path?: V3[]; cut?: boolean;
  drift?: {pos?: V3; look?: V3; fov?: number; roll?: number; orbit?: number}};
const orbitAbout = (pos: V3, look: V3, deg: number): V3 => {
  const a = (deg * Math.PI) / 180, x = pos[0] - look[0], z = pos[2] - look[2];
  return [look[0] + x * Math.cos(a) + z * Math.sin(a), pos[1], look[2] - x * Math.sin(a) + z * Math.cos(a)];
};
const add3 = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const rideHead = (f: number): V3 => [leaderX(f) + 0.6, 1.62, -7.2];
const limpHead = (f: number): V3 => [limpAx(f), 1.6, -3.6];
const limpBHead = (f: number): V3 => [limpBx(f), 1.6, -10.8];
const CRATE0: V3 = [17.4, 1.27, -1.45];
const pack: V3 = [HK[0] - 1.2, 1.5, HK[2] - 1.0];
const SHOTS: Shot[] = [
  // L0 hook: frame 0 = the crew gasping under the tag, the camera already pushing in
  {f: 0, ...fa(CB, 'crewB', {Y: 960, R: 120, fov: 38, az: 8, el: 3, roll: -2}), move: 0},
  {f: 1, ...fa(CB, 'crewB', {Y: 950, R: 140, fov: 37, az: -6, el: 2, roll: 1}), move: 13, drift: {pos: [0.1, 0, -0.2]}},
  {f: 52, ...aim([3.2, 1.5, -3.4], {Y: 820, R: 250, r: 1.9, fov: 42, az: 26, el: -5, roll: -1}), move: 12, drift: {pos: [-2, 0.4, 2]}},
  {f: B.until + 2, ...aim(TOOTH, {Y: 860, R: 200, r: 0.5, fov: 38, az: -6, el: 2}), move: 10, drift: {pos: [0.2, 0, -0.5]}},
  // L1
  {f: LS(1), ...fa(rideHead(164), 'crewC', {Y: 880, R: 170, fov: 38, az: 30, el: 2, roll: 1}), move: 11, drift: {pos: [7, 0, 0], look: [7, 0, 0]}},
  {f: B.about - 2, ...aim([-9, 1.4, -8], {Y: 860, R: 300, r: 6.5, fov: 42, az: 14, el: 5, roll: -1}), move: 12, drift: {pos: [2, 1, 6]}},
  {f: B.many - 3, ...fa(CB, 'crewB', {Y: 880, R: 180, fov: 38, az: -16, el: 2, roll: 1}), move: 12, drift: {pos: [0.15, 0, -0.2]}},
  // L2: the mechanic walks in (follow), then the low angle at the stalled Panther
  {f: LS(2), ...fa([-1.4, 0, 0], 'mechanic', {Y: 900, R: 230, fov: 38, az: -20, el: 2, roll: -1}), move: 11, drift: {pos: [1.4, 0, -0.8], look: [1.4, 0, -0.8]}},
  {f: B.stalled - 40, ...fa(ME, 'mechanic', {Y: 890, R: 230, fov: 38, az: -24, el: 2, roll: 0}), move: 14, drift: {pos: [0.05, 0, -0.1]}},
  {f: B.stalled - 3, ...fa(ME, 'mechanic', {Y: 880, R: 230, fov: 38, az: -28, el: 2, roll: 1}), move: 12, drift: {pos: [-0.2, 0, -0.3]}},
  // L3
  {f: LS(3), ...fa(DRT, 'driver', {Y: 900, R: 215, fov: 36, az: -12, el: 0, roll: 1}), move: 12, drift: {pos: [0.1, 0, -0.2]}},
  {f: B.weighs + 6, ...fa(DRT, 'driver', {Y: 880, R: 265, fov: 34, az: 22, el: 1, roll: -1}), move: 12, drift: {pos: [-0.1, 0, -0.15]}},
  // L4: HARD CUT #1 on "Another"
  {f: LS(4), cut: true, ...fa(CB, 'crewB', {Y: 900, R: 225, fov: 36, az: 0, el: 2, roll: 1}), move: 0, drift: {pos: [0.1, 0, -0.2]}},
  {f: B.maybe + 4, ...fa(ME, 'mechanic', {Y: 880, R: 235, fov: 36, az: 10, el: 1, roll: -1}), move: 12, drift: {pos: [-0.1, 0, -0.2]}},
  // L5: push through into the under-hull set, then macro on the oil
  {f: B.unbolts - 5, ...fa(MU, 'mechanic', {X: 470, Y: 820, R: 200, fov: 36, az: 6, el: 2, roll: -1}), move: 12, drift: {pos: [0.1, 0, -0.3]}},
  {f: B.reaches - 4, ...aim(UN(0.5, 1.15, -2.7), {Y: 860, R: 260, r: 0.55, fov: 34, az: 10, el: 2, roll: 1}), move: 12, drift: {pos: [-0.1, 0, -0.2]}},
  // L6
  {f: LS(6), ...fa(MU, 'mechanic', {X: 600, Y: 800, R: 250, fov: 38, az: -12, el: 2, roll: 1}), move: 12, drift: {pos: [0.05, 0, -0.1]}},
  // L7: FIELD, tanks limp in
  {f: LS(7), ...aim(limpHead(950), {Y: 850, R: 230, r: 1.8, fov: 42, az: 20, el: 3, roll: -1}), move: 12, drift: {pos: [5, 0, 0], look: [5, 0, 0]}},
  {f: B.then7b - 6, ...aim(limpBHead(1040), {Y: 850, R: 240, r: 1.8, fov: 42, az: -16, el: 3, roll: 1}), move: 12, drift: {pos: [5, 0, 0], look: [5, 0, 0]}},
  // L8: the chalk board, then the colonel and a pull back over the dead line
  {f: LS(8), ...aim([-3.6, 1.2, 0.95], {Y: 820, R: 260, r: 1.0, fov: 38, az: 10, el: 2, roll: -1}), move: 12, drift: {pos: [0.2, 0, -0.3]}},
  {f: B.seven + 22, ...fa(COL_B, 'colonel', {Y: 860, R: 225, fov: 36, az: 16, el: 1, roll: 1}), move: 12, drift: {pos: [-1.5, 1.4, 5]}},
  // L9
  {f: LS(9), ...fa(DRV, 'driver', {Y: 880, R: 215, fov: 36, az: 14, el: 1, roll: -1}), move: 12, drift: {pos: [-0.1, 0, -0.2]}},
  {f: B.stop9 - 8, ...fa(CB, 'crewB', {X: 600, Y: 880, R: 200, fov: 38, az: -12, el: 1, roll: 1}), move: 12, drift: {pos: [0.1, 0, -0.2]}},
  // L10: FRONT, the spin
  {f: LS(10), ...fa(dTop(1300), 'driver', {Y: 820, R: 105, fov: 44, az: -15, el: 5, roll: 1}), move: 12, drift: {pos: [0.2, 0, -0.4]}},
  {f: B.spins - 8, ...fa(dTop(1340), 'driver', {Y: 800, R: 175, fov: 38, az: -32, el: 3, roll: -1}), move: 12, drift: {orbit: 16}},
  // L11
  {f: B.crack - 2, ...fa(dTop(1400), 'driver', {Y: 800, R: 225, fov: 36, az: 10, el: 0, roll: 1}), move: 10, drift: {pos: [0.05, 0, -0.15]}},
  {f: B.freezes + 24, ...aim([FRONT[0] + 6.4, 2.1, FRONT[2] - 2.6], {Y: 1030, R: 100, r: 0.3, fov: 42, az: -10, el: 3, roll: -1}), move: 12, drift: {pos: [0.1, 0, -0.3]}},
  // L12: x-ray dive, the ONE red ring on the tooth
  {f: LS(12), ...aim(TOOTH, {Y: 860, R: 190, r: 0.5, fov: 38, az: -8, el: 2, roll: 1}), move: 12, drift: {pos: [0.15, 0, -0.4]}},
  {f: B.every12 - 4, ...aim([XR[0] + 1.6, GEAR_C[1], XR[2] + 0.3], {Y: 830, R: 260, r: 1.2, fov: 36, az: 22, el: 1, roll: -1}), move: 12, drift: {orbit: -12}},
  // L13
  {f: LS(13), ...aim(TOOTH, {Y: 850, R: 280, r: 0.5, fov: 34, az: -15, el: 2, roll: 1}), move: 12, drift: {pos: [0.1, 0, -0.3]}},
  {f: B.gear13 - 2, ...aim(GEARPT, {Y: 850, R: 300, r: 2.3, fov: 40, az: 10, el: 2, roll: -1}), move: 12, drift: {pos: [-0.3, 0, -0.5]}},
  // L14: HARD CUT #2 on "It's": the coat hook (the analogy's own set)
  {f: LS(14), cut: true, ...aim(pack, {Y: 880, R: 290, r: 0.95, fov: 40, az: 12, el: 0, roll: 1}), move: 0, drift: {pos: [-0.6, 0.5, 1.8], orbit: -10}},
  // L15
  {f: LS(15), ...aim([XR[0], GEAR_C[1] - 0.6, XR[2]], {Y: 850, R: 300, r: 3.5, fov: 44, az: -20, el: 3, roll: -1}), move: 12, drift: {orbit: 10}},
  {f: B.twisting - 5, ...aim([XR[0] + 1.5, GEAR_C[1] - 1.0, XR[2]], {Y: 850, R: 300, r: 2.3, fov: 40, az: 24, el: 2, roll: 1}), move: 12, drift: {orbit: -10}},
  // L16
  {f: LS(16), ...fa(ME, 'mechanic', {Y: 860, R: 225, fov: 36, az: -10, el: 1, roll: 1}), move: 12, drift: {pos: [0.1, 0, -0.2]}},
  {f: B.its16 - 4, ...fa(ME, 'mechanic', {Y: 870, R: 255, fov: 34, az: 20, el: 1, roll: -1}), move: 12, drift: {pos: [-0.1, 0, -0.2]}},
  // L17: speed whip to the platform
  {f: LS(17), ...aim(CRATE0, {Y: 850, R: 200, r: 0.5, fov: 36, az: -10, el: 2, roll: 1}), move: 8, ease: 'outHard', drift: {pos: [1.2, 0.2, 0.4], look: [-0.6, 0, 0]}},
  // L18: the T-34s roll by
  {f: LS(18), ...aim([t34x(2230, 0), 1.3, -7.3], {Y: 860, R: 230, r: 1.3, fov: 42, az: 14, el: 2, roll: -1}), move: 12, drift: {pos: [8, 0, 0], look: [8, 0, 0]}},
  {f: B.simpler - 4, ...fa(CA, 'crewA', {Y: 880, R: 195, fov: 38, az: -14, el: 1, roll: 1}), move: 12, drift: {pos: [0.1, 0, -0.2]}},
  // L19: the lantern held high, pulling back over the queue
  {f: LS(19), ...fa(ME, 'mechanic', {Y: 900, R: 235, fov: 38, az: -8, el: 0, roll: -1}), move: 12, drift: {pos: [2.2, 1, 5.5]}},
  // L20: FRONT, the wide turn
  {f: LS(20), ...fa(d2Top(2420), 'driver', {Y: 850, R: 105, fov: 44, az: -20, el: 4, roll: 1}), move: 12, drift: {pos: [0.9, 0, 0.5], look: [0.9, 0, 0]}},
  {f: B.wide + 4, ...fa(d2Top(2480), 'driver', {Y: 850, R: 150, fov: 40, az: 26, el: 3, roll: -1}), move: 12, drift: {orbit: -12}},
  // L21: under the hull, the head shake
  {f: LS(21), ...fa(MU, 'mechanic', {Y: 870, R: 230, fov: 36, az: -12, el: 1, roll: 1}), move: 12, drift: {pos: [0.1, 0, -0.3]}},
  // L22: the gear glows, the tooth shears, the tank stops
  {f: LS(22), ...aim(GEARPT, {Y: 850, R: 300, r: 2.3, fov: 40, az: -12, el: 2, roll: -1}), move: 12, drift: {pos: [0.1, 0, -0.4]}},
  {f: Math.round(lerp(LS(22), B.tons22 - 6, 0.5)), ...aim(TOOTH, {Y: 850, R: 240, r: 0.6, fov: 34, az: 18, el: 2, roll: 1}), move: 12, drift: {pos: [0.05, 0, -0.2]}},
  {f: B.tons22 - 6, ...fa(d2Top(B.stop22 + 20), 'driver', {Y: 830, R: 235, fov: 36, az: -8, el: 0, roll: -1}), move: 12, drift: {pos: [0.03, 0, -0.1]}},
];
const towards = (a: V3, b: V3, t: number): V3 => lerp3(a, b, t);
function keysFrom(shots: Shot[], end: number): CamKey[] {
  const K: CamKey[] = [];
  shots.forEach((s, i) => {
    const next = shots[i + 1], nf = next ? next.f : end;
    const arrive = s.f + (s.move ?? 12);
    if (s.cut) K.push({f: s.f, pos: s.pos, look: s.look, fov: s.fov, roll: s.roll ?? 0, cut: true});
    else K.push({f: arrive, pos: s.pos, look: s.look, fov: s.fov, roll: s.roll ?? 0, ease: s.ease ?? 'outHard', path: s.path});
    const d = s.drift ?? {};
    const dEnd = next?.cut ? nf - 1 : nf;
    const from = s.cut ? s.f : arrive;
    if (dEnd > from) {
      const orb = d.orbit ?? (i % 2 ? 1 : -1) * Math.min(12, 0.22 * (dEnd - from));     // ~0.22 deg per frame, at most 12 deg
      K.push({f: dEnd, pos: add3(orbitAbout(s.pos, s.look, orb), d.pos ?? towards([0, 0, 0], [s.look[0] - s.pos[0], s.look[1] - s.pos[1], s.look[2] - s.pos[2]], 0.03)),
        look: add3(s.look, d.look ?? [0, 0, 0]), fov: s.fov + (d.fov ?? -1.5), roll: (s.roll ?? 0) + (d.roll ?? 0), ease: 'smooth'});
    }
  });
  return K;
}
/** every camera key stays inside its set */
const inside = (k: CamKey): CamKey => {
  const c = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
  const s = setOf(k.look);
  if (s === 'under') return {...k, pos: [UNDER[0] + c(k.pos[0] - UNDER[0], -4.4, 4.4), c(k.pos[1], 0.5, 2.1), UNDER[2] + c(k.pos[2] - UNDER[2], -2.6, 3.4)]};
  if (s === 'xr') return {...k, pos: [XR[0] + c(k.pos[0] - XR[0], -12, 12), c(k.pos[1], 0.6, 7.0), XR[2] + c(k.pos[2] - XR[2], 1.6, 30)]};
  if (s === 'hk') return {...k, pos: [HK[0] + c(k.pos[0] - HK[0], -6, 6), c(k.pos[1], 0.5, 4), HK[2] + c(k.pos[2] - HK[2], -1.2, 7)]};
  return {...k, pos: [k.pos[0], Math.max(0.5, k.pos[1]), k.pos[2]]};
};
const KEYS = keysFrom(SHOTS, DURATION).map(inside);
KEYS.forEach((k, i) => { if (i && k.f < KEYS[i - 1].f) throw new Error(`camera keys out of order at frame ${k.f} (a shot starts before the previous move lands)`); });
const KICKS = [{f: B.crack, a: 0.8}, {f: B.shears, a: 0.9}, {f: B.stop22, a: 0.8}];
export const camAt = (f: number): Cam => camFromKeys(KEYS, f, {kicks: KICKS});

// ---------- light ----------
const LIGHT_FOR: Record<SetId, Light> = {field: LIGHTS.golden, under: LIGHTS.interior, front: LIGHTS.day, xr: LIGHTS.night, hk: LIGHTS.day};
const SHADOW_AT: Record<SetId, V3> = {field: [3, 0.5, -1], under: UN(0, 1, -1), front: FR(3, 0.5, -4), xr: [XR[0], 3, XR[2]], hk: [HK[0], 1, HK[2]]};

// ---------- the ONE red ring, drawn by hand around the sheared tooth ----------
function ringGeo(center: THREE.Vector3, cam: Cam, rx: number, ry: number, p: number) {
  const fwd = new THREE.Vector3(cam.pos[0] - center.x, cam.pos[1] - center.y, cam.pos[2] - center.z).normalize();
  const right = new THREE.Vector3(0, 1, 0).cross(fwd).normalize(), up = fwd.clone().cross(right).normalize();
  const pts: THREE.Vector3[] = [], n = 48, a0 = 2.2, span = Math.PI * 2 * 1.08 * p;
  for (let i = 0; i <= n; i++) {
    const a = a0 + span * (i / n), wv = 1 + 0.06 * Math.sin(a * 3 + 1) + 0.08 * (i / n);
    pts.push(center.clone().addScaledVector(right, Math.cos(a) * rx * wv).addScaledVector(up, Math.sin(a) * ry * wv).addScaledVector(fwd, 0.06));
  }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 64, 0.012, 6, false);
}

// ---------- world animation ----------
let W: World | null = null;
const show = (m: THREE.Object3D, on: boolean) => { m.visible = on; };
const handOf = (p: V3, cam: Cam, dx: number, dy: number): V3 => {
  const yaw = Math.atan2(cam.pos[0] - p[0], cam.pos[2] - p[2]);
  return [p[0] + Math.cos(yaw) * dx + Math.sin(yaw) * 0.12, p[1] + dy, p[2] - Math.sin(yaw) * dx + Math.cos(yaw) * 0.12];
};
const spin = (t: {wheels: THREE.Object3D[]}, dist: number, s = 1) => t.wheels.forEach((wh) => { wh.rotation.z = -dist / (0.44 * s); });
const steamPool = (pool: THREE.Mesh[], o: V3, f: number, on: boolean) => pool.forEach((m, i) => {
  const ph = ((f * 0.9 + i * 30) % 180) / 180;
  m.visible = on; if (!on) return;
  m.position.set(o[0] + ph * 0.9 + Math.sin(ph * 6 + i) * 0.15, o[1] + ph * 2.4, o[2]);
  m.scale.setScalar(0.35 + ph * 1.3); (m.material as THREE.MeshToonMaterial).opacity = 0.75 * (1 - ph) * ramp(ph, 0, 0.12);
});
const MECH_ARM_UP = (f: number) => f >= LS(19) && f < LS(20);

function updateWorld(f: number) {
  const w = W as World, cam = camAt(f), camV = new THREE.Vector3(...cam.pos), st = setOf(cam.look), v = new THREE.Vector3();
  // ---- field life ----
  w.crows.forEach((c, i) => {
    const a = f * 0.018 * (1 + 0.1 * i) + i * 1.3, r = 6 + i * 1.2;
    c.position.set(Math.cos(a) * r - 2, 9 + Math.sin(f * 0.05 + i) * 0.6 + i * 0.4, -6 + Math.sin(a) * r * 0.8);
    c.rotation.y = Math.atan2(-0.8 * Math.cos(a), -Math.sin(a));
    const fl = 0.7 * Math.sin(f * 0.5 + i); (c.getObjectByName('wl') as THREE.Object3D).rotation.x = fl; (c.getObjectByName('wr') as THREE.Object3D).rotation.x = -fl;
  });
  w.smoke.forEach((m, i) => {
    const ph = ((f * 0.55 + i * 25) % 200) / 200;
    m.position.set(-2.8 + ph * 1.6 + Math.sin(ph * 7 + i) * 0.25, 1.0 + ph * 3.2, -1.7); m.scale.setScalar(0.5 + ph * 1.4);
    (m.material as THREE.MeshToonMaterial).opacity = 0.7 * (1 - ph) * ramp(ph, 0, 0.1);
  });
  const fpa = w.flag.geometry.attributes.position, fb = w.flag.userData.base as Float32Array;
  for (let i = 0; i < fpa.count; i++) { const x = fb[i * 3], y = fb[i * 3 + 1]; fpa.setZ(i, Math.sin(f * 0.2 + x * 3.5 + y) * 0.12 * (x + 0.75)); }
  fpa.needsUpdate = true;
  w.fieldLantern.rotation.z = 0.07 * Math.sin(f * 0.07); w.fieldLantern.updateWorldMatrix(true, false);
  w.fieldGlow.position.copy(w.fieldLantern.localToWorld(v.set(0, -0.62, 0))); w.fieldGlow.lookAt(camV);
  w.fieldGlow.scale.setScalar(2.6 * (1 + 0.04 * Math.sin(f * 0.4)));
  w.boardGlow.lookAt(camV);
  w.hookTag.rotation.z = 0.025 * Math.sin(f * 0.09);
  // ---- tanks ----
  w.row.forEach((t, i) => {
    const on = f >= LS(1) - 2 && f <= 440; show(t.g, on); if (!on) return;
    const x = leaderX(f) - 6 * i - (i % 2) * 2.5; t.g.position.set(x, 0.03 * Math.sin(f * 0.3 + i), i % 2 ? -10.6 : -7.2); spin(t, x);
  });
  const limp = (t: World['limp'][number], x: number, z: number, moving: boolean, i: number, on: boolean) => {
    show(t.g, on); if (!on) return;
    t.g.position.set(x, moving ? 0.06 * Math.abs(Math.sin(f * 0.45 + i)) : 0, z); t.g.rotation.z = moving ? 0.02 * Math.sin(f * 0.45 + i) : 0; spin(t, x);
  };
  limp(w.limp[0], limpAx(f), -3.6, f < 1040 && f > LS(7), 0, f >= LS(7) - 3);
  limp(w.limp[1], limpBx(f), -10.8, f < B.then7b + 100 && f > B.then7b - 20, 1, f >= B.then7b - 24);
  steamPool(w.steam[0], [limpAx(f) - 1.6, 1.9, -3.6], f, f >= LS(7) + 4);
  steamPool(w.steam[1], (f < 700 ? [1.6, 1.9, -3.4] : [limpBx(f) - 1.6, 1.9, -10.8]) as V3, f, (f >= LS(1) + 120 && f < 640) || f >= B.then7b - 18);
  w.t34.forEach((t, i) => {
    const on = f >= LS(18) - 12 && f <= LS(19) + 60; show(t.g, on); if (!on) return;
    const x = t34x(f, i); t.g.position.set(x, 0.02 * Math.sin(f * 0.4 + i), -7.3); spin(t, x, 0.78);
  });
  // train platform: the crates unload
  w.crates.forEach((c, i) => {
    const t0 = LS(17) - 10 + i * 16, u = E.smooth(ramp(f, t0, t0 + 20)), dst: V3 = [[17.4, 0.85, -1.45], [18.6, 0.85, -1.6], [17.95, 1.65, -1.5]][i] as V3;
    show(c, f >= t0 - 2);
    const src: V3 = [16.6 + i * 0.7, 0.9, -5.8];
    c.position.set(lerp(src[0], dst[0], u), lerp(src[1], dst[1], u) + 0.9 * Math.sin(u * Math.PI), lerp(src[2], dst[2], u)); c.rotation.y = 0.3 * (1 - u);
  });
  w.tally.forEach((m, i) => { m.visible = f >= lerp(B.field8, B.seven + 6, i / 6); });
  // the lantern in the mechanic's hand (field only)
  const me = mechAt(f), lant = st === 'field' && me.set === 'field' && f >= LS(2) + 2;
  show(w.held, lant); show(w.heldGlow, lant);
  if (lant) {
    const up = MECH_ARM_UP(f), h = handOf(me.p, cam, up ? 0.26 : 0.17, up ? 1.18 : 0.62);
    w.held.position.set(h[0], h[1], h[2]); w.held.rotation.z = 0.08 * Math.sin(f * 0.11);
    { const dx = h[0] - camV.x, dz = h[2] - camV.z, dl = Math.hypot(dx, dz) || 1; w.heldGlow.position.set(h[0] + dx / dl * 0.9, h[1] + 0.2, h[2] + dz / dl * 0.9); } // behind the hand so the halo never veils the mechanic w.heldGlow.lookAt(camV); w.heldGlow.scale.setScalar(2.0 + 0.1 * Math.sin(f * 0.5) + (up ? 0.8 : 0));
  }
  // ---- under the hull ----
  const open = E.smooth(ramp(f, B.unbolts + 6, B.cover + 12));
  w.cover.rotation.x = 1.5 * open;
  w.bolts.forEach((m, i) => {
    const t0 = B.unbolts - 2 + i * 3, u = ramp(f, t0, t0 + 10);
    m.position.z = 0.1 + 0.35 * u; m.scale.setScalar(Math.max(0.001, 1 - E.in(ramp(f, t0 + 8, t0 + 16))));
  });
  w.underLantern.rotation.z = 0.08 * Math.sin(f * 0.06); w.underLantern.updateWorldMatrix(true, false);
  w.underGlow.position.copy(w.underLantern.localToWorld(v.set(0, -0.78, 0))); w.underGlow.lookAt(camV); w.underGlow.scale.setScalar(3.2 * (1 + 0.04 * Math.sin(f * 0.37)));
  w.drips.forEach((m, i) => {
    const ph = ((f * 0.07 + i * 0.33) % 1), on = st === 'under' && f >= B.unbolts + 4 && f < UNDER2_END;
    show(m, on); m.position.set(UNDER[0] + 0.5 + i * 0.35 - 0.3, 0.65 - 0.6 * ph * ph, UNDER[2] - 2.6 + 0.4); m.scale.set(1, 1 + ph * 1.2, 1);
  });
  const sl = mechAt(f).p, slv = f >= B.oil - 6 && f < UNDER1_END && st === 'under';
  show(w.oilSleeve, slv); if (slv) { const h = handOf(sl, cam, 0.2, 0.85); w.oilSleeve.position.set(h[0], h[1], h[2]); w.oilSleeve.scale.set(1.4 * ramp(f, B.oil - 6, B.oil + 10), 0.5, 0.5); w.oilSleeve.lookAt(camV); }
  const gearHeld = f >= B.pulls - 6 && f < UNDER1_END && st === 'under';
  show(w.brokenGear.g, gearHeld);
  if (gearHeld) {
    const h = handOf(MU, cam, 0.58, 0.55 + 0.5 * E.smooth(ramp(f, B.pulls - 6, B.pulls + 14)));     // lifted up beside his head, never in front of his face
    w.brokenGear.g.position.set(h[0], h[1], h[2]); w.brokenGear.g.scale.setScalar(0.6); w.brokenGear.g.rotation.set(0, 0.5 * Math.sin(f * 0.05), 0.4 + f * 0.01);
  }
  const wedgeOn = f >= B.holding - 8 && f < B.yousee && st === 'front';
  show(w.wedge, wedgeOn);
  if (wedgeOn) { const h = handOf(M_FRONT_B, cam, 0.27, 1.36); w.wedge.position.set(h[0], h[1], h[2]); w.wedge.lookAt(camV); w.wedge.rotateZ(0.3 * Math.sin(f * 0.1)); }
  // ---- front ----
  const dy = dYaw(f);
  w.dTank.g.position.set(DC[0], 0, DC[2]); w.dTank.g.rotation.y = dy; spin(w.dTank, dy * 0.2);
  w.dTank.g.rotation.z = f >= B.crack ? -0.05 * Math.exp(-(f - B.crack) / 4) * Math.cos((f - B.crack) * 0.9) : 0;
  const d2 = d2At(f); show(w.d2Tank.g, f >= LS(20) - 14);
  w.d2Tank.g.position.set(d2.p[0], 0, d2.p[2]); w.d2Tank.g.rotation.y = d2.yaw; w.d2Tank.g.rotation.z = d2.pitch; spin(w.d2Tank, d2.dist);
  w.frontBg.forEach((t, i) => { t.g.position.y = 0.02 * Math.sin(f * 0.2 + i); });
  w.tufts.forEach((m, i) => { const b = m.userData.b as THREE.Vector3; m.rotation.z = -0.3 - 0.25 * Math.sin(f * 0.13 + i * 0.7) - 0.15 * Math.sin(f * 0.31 + b.x); m.rotation.x = 0.1 * Math.sin(f * 0.11 + i); });
  w.dust.forEach((m, i) => {
    let on = false, p: V3 = [0, -50, 0], sc = 1, al = 0;
    if (f >= D_SPIN0 && f < B.crack + 36) {                       // dust rings thrown out by the pivoting tracks
      const age = ((f + i * 7) % 30) / 30, a = dy + i * 0.7, r = 2.4 + age * 1.6;
      on = true; p = [DC[0] + Math.cos(a) * r, 0.3 + age * 0.9, DC[2] + Math.sin(a) * r * 0.7]; sc = 0.5 + age * 1.3; al = 0.7 * (1 - age) * ramp(f, D_SPIN0, D_SPIN0 + 10);
    } else if (f >= LS(20) - 8 && f < B.stop22 + 40) {            // a trail behind the wide turn, a burst on the stop
      const age = ((f + i * 4) % 30) / 30, back = onTank(d2.p, d2.yaw, -3.2 - (i % 4) * 0.4, 0.3 + age * 0.8, (i % 3 - 1) * 1.6);
      if (f < B.stop22) { on = i < 8; p = back; sc = 0.4 + age * 1.0; al = 0.55 * (1 - age); }
      else { const u = clamp((f - B.stop22) / 30); on = true; const a = (i / 14) * Math.PI * 2; p = [d2.p[0] + Math.cos(a) * (1.6 + u * 2.8), 0.4 + u * 1.2, d2.p[2] + Math.sin(a) * (1.4 + u * 2.4)]; sc = 0.6 + u * 1.6; al = 0.75 * (1 - u); }
    }
    show(m, on && al > 0.02); m.position.set(...p); m.scale.setScalar(sc); (m.material as THREE.MeshToonMaterial).opacity = Math.max(0, al);
  });
  // ---- cutaway ----
  const rot = gearRot(f), gone = toothGone(f);
  w.gear.g.rotation.z = rot; w.sprL.g.rotation.z = -rot; w.sprR.g.rotation.z = -rot;
  const tp = w.gear.teeth[0]; tp.visible = !gone; tp.rotation.z = bendOf(f);
  const heat = f >= B.design ? 0.35 * ramp(f, B.design, B.steel + 20) + 0.2 * ramp(f, B.spin15, LS(16)) + (f >= LS(22) && f < B.shears + 6 ? 0.6 * ramp(f, LS(22), B.shears) : 0) : 0;
  w.gearMat.emissiveIntensity = f >= B.shears + 6 ? Math.max(0.1, 0.9 - 0.02 * (f - B.shears - 6)) : heat;
  const crackOn = f >= B.steel - 6 && f < LS(14) || f >= B.spin15;
  show(w.crackLine, crackOn && !gone);
  if (crackOn) { w.gear.g.add(w.crackLine); w.crackLine.position.set(GEAR_R - 0.02, 0.13, 0.37); w.crackLine.rotation.z = 0.5; }
  const bl = (m: THREE.Mesh, i: number, base: number, d: number) => { m.position.x = XR[0] + base + ((i * 0.62 + d) % 8.68 + 8.68) % 8.68; };
  w.beltL.forEach((m, i) => bl(m, i, -13.0, BELT.L[Math.min(f, DURATION)]));
  w.beltR.forEach((m, i) => bl(m, i, 4.3, BELT.R[Math.min(f, DURATION)]));
  const arrowsOn = f >= B.spin15 - 2 && f < LS(16) - 4;
  w.arrows.forEach((m, i) => { show(m, arrowsOn); m.position.set(XR[0] + (i ? 8.2 : -8.2), GEAR_C[1] - 2.6 + 0.08 * Math.sin(f * 0.3), XR[2] + 0.2); m.rotation.z = i ? Math.PI / 2 : -Math.PI / 2; m.scale.setScalar(1 + 0.15 * Math.sin(f * 0.5)); });
  const mesh: V3 = [XR[0] + GEAR_R + 0.12, GEAR_C[1], XR[2] + 0.4];
  w.sparks.forEach((m, i) => {
    let on = false, p: V3 = [0, -50, 0], s = 1;
    const sh = f - B.shears, sn = f - B.snap;
    if (sh >= 0 && sh < 30) { const a = 0.5 + (i / 18) * 5.2, sp = 0.12 + 0.05 * (i % 4); on = true; p = [mesh[0] + Math.cos(a) * sp * sh, mesh[1] + Math.sin(a) * sp * sh - 0.012 * sh * sh, mesh[2] + 0.1]; s = 1.3 * (1 - sh / 30); }
    else if (sn >= 0 && sn < 20 && i < 8) { const a = 0.3 + i * 0.7, sp = 0.1; on = true; p = [mesh[0] + Math.cos(a) * sp * sn, mesh[1] + Math.sin(a) * sp * sn - 0.01 * sn * sn, mesh[2] + 0.1]; s = 1 - sn / 20; }
    else if (f >= LS(12) && f < B.shears && i < 3) { const ph = ((f * 0.8 + i * 13) % 26) / 26; on = ph < 0.6; p = [mesh[0] + 0.2 + ph * 0.6, mesh[1] - 0.1 + ph * 0.4 - ph * ph * 0.5, mesh[2]]; s = 0.7 * (1 - ph); }
    show(m, on && s > 0.02); m.position.set(...p); m.scale.setScalar(Math.max(0.01, s)); m.rotation.z = i;
  });
  const fu = f - B.shears;
  show(w.flyTooth, fu >= 0 && fu < 50);
  if (fu >= 0) { const g = w.flyTooth; g.position.set(mesh[0] + 0.05 * fu, GEAR_C[1] + 0.09 * fu - 0.006 * fu * fu, XR[2] + 0.4 + 0.02 * fu); g.rotation.set(0.1 * fu, 0.05 * fu, 0.16 * fu); }
  const gl = f >= LS(22) && f < B.shears + 70;
  show(w.xrGlow, gl);
  if (gl) { w.xrGlow.position.set(XR[0], GEAR_C[1], XR[2] - 0.55); w.xrGlow.lookAt(camV); w.xrGlow.scale.setScalar(4.5 + 3.5 * ramp(f, LS(22), B.shears) * (1 - 0.6 * ramp(f, B.shears + 10, B.shears + 70))); }
  // the ONE red ring: drawn on "see", around the sheared tooth, gone as the design line begins
  const rOn = f >= B.see - 2 && f < B.design - 6;
  show(w.ring, rOn);
  if (rOn) {
    const c = new THREE.Vector3(XR[0] + (GEAR_R + 0.16) * Math.cos(rot), GEAR_C[1] + (GEAR_R + 0.16) * Math.sin(rot), XR[2] + 0.4);
    w.ring.geometry.dispose(); w.ring.geometry = ringGeo(c, cam, 0.55, 0.62, clamp((f - (B.see - 2)) / 10));
  }
  // ---- the coat hook ----
  const bend = 0.6 * E.smooth(ramp(f, B.backpack - 6, B.hook + 10));
  w.hookArm.rotation.x = bend; w.pack.rotation.x = -bend; w.pack.position.x = 0.03 * Math.sin(f * 0.13) * ramp(f, B.backpack, B.hook);
  w.bricks.forEach((m, i) => { m.visible = f >= B.backpack - 10 + i * 3; });
  w.squeak.forEach((m, i) => {
    const t0 = B.hook + i * 6, u = ramp(f, t0, t0 + 14), on = u > 0 && u < 1 && f >= LS(14);
    show(m, on); m.position.set(HK[0] - 1.2 + 0.2, 2.5 - 0.15 * i, HK[2] - 1.0); m.rotation.set(0, Math.PI / 2, 0.4 + i); m.scale.setScalar(0.6 + u); (m.material as THREE.MeshToonMaterial).opacity = 1 - u;
  });
}

// ---------- actors ----------
const walkIn = (from: V3, to: V3, f0: number, f1: number, f: number): {p: V3; w: number} => {
  const t = E.smooth(ramp(f, f0, f1)), moving = f > f0 && f < f1;
  const seg = Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]);
  return {p: lerp3(from, to, t), w: moving ? walk(f, f0, 2.2, 0.55, t * seg).phase : -1};
};
type Ex = Pose['expr'];
function actors(f: number, st: SetId): Actor[] {
  const out: Actor[] = [];
  const me = mechAt(f);
  if (st === 'field') {
    // the mechanic: walks in with the lantern, calm and tired, then waits by the stalled Panther
    if (f >= LS(2) - 2 && me.set === 'field' && !(f >= LS(8) - 8 && f < LS(10))) {
      const w2 = walkIn(MS, ME, LS(2) - 2, LS(2) + 46, f);
      const ex = at<Ex>([[0, 'deadpan'], [B.picture + 20, 'think'], [B.maybe, 'deadpan'], [B.shrugs, 'sly'], [B.its16, 'smile'], [LS(19), 'neutral']], f);
      out.push(actor('mechanic', w2.p, {expr: ex, armR: MECH_ARM_UP(f) ? 'up' : f >= B.shrugs && f < LS(17) ? 'shrug' : 'hold', armL: f >= B.shrugs && f < LS(17) ? 'shrug' : 'hang', walk: w2.w, look: 0.4, lean: 3}, f, 1));
    }
    // the driver: on the deck watching, then on the ground scratching his head, then lining up for the lantern
    const dEx = at<Ex>([[0, 'smug'], [LS(3), 'laugh'], [LS(4), 'smug'], [LS(9), 'think'], [B.stop9 - 6, 'shock'], [LS(19), 'worried']], f);
    if (f < LS(4)) out.push(actor('driver', DRT, {expr: dEx, armL: 'hip', armR: 'hang', look: -0.5, lean: dEx === 'laugh' ? 7 * Math.sin(f * 0.4) : 0, talk: talk(f, B.driver3 + 16, LE(3))}, f, 2));
    else if (f >= LS(7) - 2 && f < LS(19) - 12) out.push(actor('driver', DRV, {expr: dEx, armR: f >= LS(9) && f < LS(10) ? (f >= B.stop9 - 6 ? 'point' : 'ear') : f >= LS(19) && f < LS(20) ? 'point' : 'hang',
      armL: f >= LS(19) && f < LS(20) ? 'point' : 'hip', look: -0.6}, f, 2));
    // the crew: gasp at the hook, wave from the rolling Panther, laugh, point at steam, shrug, watch the T-34s
    const cx = (id: string, p: V3, seed: number, ex: Ex, pose: Partial<Pose> = {}) => out.push(actor(id, p, {expr: ex, look: -0.6, ...pose}, f, seed));
    const gasp = f < LS(1);
    const laugh = f >= LS(3) && f < LS(5), shrug = f >= LS(9) && f < LS(10);
    const la = laugh ? 6 * Math.sin(f * 0.4) : 0;
    const exA = at<Ex>([[0, 'shock'], [LS(1), 'smile'], [B.many, 'worried'], [LS(3), 'laugh'], [LS(5), 'deadpan'], [LS(7), 'shock'], [LS(9), 'deadpan'], [B.stop9, 'worried'], [LS(16), 'smile'], [B.its16, 'laugh'], [LS(18), 'deadpan'], [LS(19), 'grin']], f);
    const exB = at<Ex>([[0, 'shock'], [LS(1), 'smile'], [B.many, 'worried'], [LS(3), 'laugh'], [LS(4), 'bored'], [LS(5), 'deadpan'], [LS(7), 'shock'], [LS(9), 'deadpan'], [LS(16), 'smile'], [B.its16, 'laugh'], [LS(18), 'deadpan'], [LS(19), 'grin']], f);
    const back = f >= LS(8) + 30;                                   // they cross back to the yard while the camera is on the chalk board
    const A = f >= LS(7) - 1 && !back ? {p: LEFT_A, w: -1} : {p: CA, w: -1};
    const Bb = f >= LS(7) - 1 && !back ? {p: LEFT_B, w: -1} : {p: CB, w: -1};
    const pts = f >= LS(7) - 1 && f < B.field8 + 4;
    if (!(f >= LS(8) + 30 && f < LS(16))) cx('crewA', A.p, 3, exA, {walk: A.w, armL: gasp ? 'up' : laugh ? 'hip' : shrug || (f >= LS(16) && f < LS(17)) ? 'shrug' : f >= LS(19) && f < LS(20) ? 'point' : 'hang',
      armR: gasp ? 'up' : pts ? 'point' : laugh ? 'hip' : shrug ? 'shrug' : f >= LS(1) && f < LS(2) ? 'wave' : 'hang', lean: la, look: pts ? 0.8 : -0.6});
    cx('crewB', Bb.p, 4, exB, {walk: Bb.w, armL: f >= LS(4) && f < LS(5) ? 'cross' : laugh ? 'hip' : shrug || (f >= LS(16) && f < LS(17)) ? 'shrug' : f >= LS(19) && f < LS(20) ? 'point' : 'hang',
      armR: gasp ? 'mouth' : pts ? 'point' : laugh && f < LS(4) ? 'hip' : shrug ? 'shrug' : 'hang', lean: f >= LS(4) && f < LS(5) ? -9 : la, look: pts ? 0.8 : -0.6,
      ...(f >= LS(4) && f < LS(5) ? {headTilt: 14} : {})});
    // crewC rides the lead Panther's hatch, waving, then stands by the others
    if (f >= LS(1) && f < B.many - 6) out.push(actor('crewC', [leaderX(f) + 0.6, 1.62, -7.2], {expr: 'grin', armR: 'wave', armL: 'hip', look: 0.3, walk: -1}, f, 5));
    else out.push(actor('crewC', CC, {expr: f < LS(1) ? 'shock' : at<Ex>([[LS(2), 'smile'], [LS(3), 'laugh'], [LS(5), 'deadpan'], [LS(7), 'shock'], [LS(9), 'deadpan'], [LS(16), 'smile'], [B.its16, 'laugh'], [LS(19), 'grin']], f),
      armL: f < LS(1) ? 'hip' : f >= LS(19) && f < LS(20) ? 'point' : laugh ? 'cross' : 'hang', armR: f >= LS(16) && f < LS(17) ? 'shrug' : 'hang', look: -0.6, lean: la}, f, 5));
    // the colonel: frowns at his clipboard by the chalk board, then waits on the platform checking his watch
    if (f >= LS(8) - 6 && f < LS(9)) out.push(actor('colonel', COL_B, {expr: at<Ex>([[0, 'deadpan'], [B.seven, 'angry']], f), armL: 'hold', armR: 'hold', props: ['check'], look: 0.5}, f, 6));
    if (f >= LS(17) - 6 && f < LS(18) + 4) out.push(actor('colonel', COL_P, {expr: f >= B.days ? 'angry' : 'deadpan', armL: f >= B.train ? 'hold' : 'hang', armR: f >= B.days - 8 ? 'ear' : 'hang', look: 0.6}, f, 6));
  } else if (st === 'under') {
    const ex = at<Ex>([[0, 'deadpan'], [B.reaches, 'think'], [B.hours, 'worried'], [B.pulls + 10, 'smug'], [UNDER2, 'deadpan']], f);
    const shake = f >= UNDER2;
    out.push(actor('mechanic', MU, {expr: ex, armL: f < B.pulls - 10 ? 'up' : 'hip', armR: f >= B.pulls - 10 && f < UNDER1_END ? 'up' : shake ? 'cross' : 'hip', look: shake ? 0.9 * Math.sin((f - UNDER2) * 0.35) : 0.4, lean: f < B.pulls - 10 ? 6 : 2,
      ...(shake ? {headTilt: 8 * Math.sin((f - UNDER2) * 0.35)} : {})}, f, 1));
    const dEx = at<Ex>([[0, 'grin'], [B.gear6 + 22, 'deadpan'], [UNDER2, 'bored']], f);
    out.push(actor('driver', DU, {expr: dEx, armL: 'hip', armR: f >= UNDER2 ? 'hang' : 'hip', look: -0.7, lean: 7}, f, 2));
  } else if (st === 'front') {
    const yaw = dYaw(f), spinning = f >= D_SPIN0 && f < B.crack;
    if (f < LS(16)) {
      out.push(actor('driver', dTop(f), {expr: spinning ? 'laugh' : f >= B.crack ? 'shock' : 'smug', armL: spinning ? 'up' : 'hip', armR: spinning ? 'up' : 'hip', look: 0, lean: spinning ? 8 * Math.sin(f * 0.3) : 0}, f, 2));
      CREW_DECK.forEach(([lx, lz], i) => out.push(actor(['crewA', 'crewB', 'crewC'][i], onTank(DC, yaw, lx, DECK + 0.2, lz), {expr: spinning ? 'shock' : f >= B.crack ? 'worried' : 'smile', armL: 'hold', armR: 'hold', look: 0,
        lean: spinning ? 6 * Math.sin(f * 0.5 + i) : 0}, f, 3 + i)));
      if (f >= B.crack + 10) out.push(actor('mechanic', me.p, {expr: 'deadpan', armR: f >= B.holding - 8 ? 'up' : 'hold', armL: 'hang', walk: f < B.holding ? walk(f, B.crack + 14, 2.2, 0.55, E.smooth(ramp(f, B.crack + 14, B.holding)) * 3.8).phase : -1, look: 0.4}, f, 1));
    } else {
      out.push(actor('driver', d2Top(f), {expr: f >= B.stop22 ? 'shock' : 'worried', armL: 'hold', armR: 'hold', look: 0, lean: f >= B.stop22 ? -5 : 0}, f, 2));
      ([[-3.4, -0.9], [-2.2, -0.6], [-1.0, -0.9]] as [number, number][]).forEach(([x, z], i) => out.push(actor(['crewA', 'crewB', 'crewC'][i], FR(x, 0, z), {expr: f >= B.stop22 ? 'shock' : f >= B.wide ? 'worried' : 'think',
        armL: f >= B.stop22 ? 'up' : 'hold', armR: f >= B.stop22 ? 'up' : 'hip', look: 0.6, lean: f >= B.wide && f < B.stop22 ? 8 + 3 * Math.sin(f * 0.2 + i) : 0}, f, 3 + i)));
    }
  } else if (st === 'hk') {
    out.push(actor('porter', PORTER, {expr: f >= B.bricks ? 'worried' : 'think', armL: f >= B.hook ? 'up' : 'hip', armR: f >= B.hook ? 'up' : 'hold', look: -0.7, lean: f >= B.hook ? -6 : 0}, f, 7));
  }
  return out;
}

// ---------- the Short ----------
const rawActors = (f: number): {acts: Actor[]; hs: Head[]} => {
  if (EASED) easedArms('', 0);        // work the arms out first: doing it halfway through a frame would overwrite HEADS/WANTED/FRAME
  HEADS = []; WANTED = []; FRAME = f;
  const acts = actors(f, setOf(camAt(f).look)); return {acts, hs: HEADS};
};
/** the cast above just names the arm pose it wants; the kit's makeArms turns every switch into an 8-frame movement */
const easedArms = makeArms(DURATION, (f) => { EASED = false; rawActors(f); EASED = true; return WANTED; });
/** badly framed characters fade out with the kit's makeFades (never a copy: the copies flickered) */
const fade = makeFades(DURATION, camAt, (f) => rawActors(f).hs, captionAt(WORDS));
const cast = (f: number): {acts: Actor[]; hs: Head[]} => {
  const {acts, hs} = rawActors(f), al = headKeys(hs).map(([k]) => fade(k, f));
  return {acts: acts.map((a, i) => ({...a, alpha: (a.alpha ?? 1) * al[i]})), hs: hs.filter((_, i) => al[i] >= 0.3)};
};
/** heads on screen at f (world centre + radius): film/scripts/toon_faces.mjs checks captions and edges with it */
export function heads(f: number): Head[] {
  return cast(f).hs;
}
export const PANTHERDRIVE = {
  build: (e: Parameters<typeof buildWorld>[0]) => { W = buildWorld(e); return updateWorld; },
  frame: (f: number): FrameState => {
    const cam = camAt(f), sc = setOf(cam.look);
    return {cam, light: LIGHT_FOR[sc], dof: lensFor(cam), actors: cast(f).acts, shadowAt: SHADOW_AT[sc]};
  },
};
