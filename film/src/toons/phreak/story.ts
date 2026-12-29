// "phreak": John Draper, the cereal-box whistle and the 2600 Hz trick (and who read about it next).
// Every beat is timed from the narration's word timings (public/voice/phreak.words.json): actions land
// 0-3 frames before their word, so a re-voiced script re-flows the whole Short.
import * as THREE from 'three';
import {Actor, FrameState, Light} from '../../toon/engine';
import {ArmTarget, drawToon, makeArms, Outfit, Pose, poseKey} from '../../toon/cast';
import {aim, at, blinkAt, Cam, camFromKeys, CamKey, clamp, E, EaseName, idle, lensFor, lerp, lerp3, ramp, smoothCam, talk, V3, walk} from '../../toon/motion';
import {headKeys, makeFades} from '../../toon/fade';
import {captionAt} from '../../toon/captions';
import {LIGHTS} from '../../toon/lights';
import {BOOTH, buildWorld, DORM, DUCT, GLOBE, POLE, VAULT_Y, WIRE_Y, World} from './world';
import wordsJson from '../../../public/voice/phreak.words.json';
import voiceJson from '../../../public/voice/phreak.json';

// ---------- timing (from the voice) ----------
type Wd = {w: string; s: number; e: number; f: number};
type Ln = {text: string; start: number; end: number; startFrame: number; endFrame: number};
const WORDS = wordsJson as Wd[];
const LINES = (voiceJson as {lines: Ln[]}).lines;
const lineWords = LINES.map((ln) => WORDS.filter((w) => w.s >= ln.start - 0.02 && w.s < ln.end));
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9$]/g, '');
/** frame of the n-th word in line i starting with q */
export const cue = (i: number, q: string, n = 0): number => {
  const ws = lineWords[i].filter((w) => norm(w.w).startsWith(norm(q)));
  const w = ws[Math.min(n, ws.length - 1)];
  if (!w) throw new Error(`cue: "${q}" not in line ${i}: ${LINES[i].text}`);
  return w.f;
};
const LS = (i: number) => LINES[i].startFrame, LE = (i: number) => LINES[i].endFrame;
export const DURATION = LE(LINES.length - 1) + 26;      // the punchline holds ~0.85 s

// ---------- cast (new for this Short; real people are OUR characters with a name label) ----------
const CAST: Record<string, Outfit> = {
  draper: {shirt: '#f2b33d', shirt2: '#fff1c8', pattern: 'stripes', pants: '#30406b', hair: 'side', hairCol: '#5a3a26', glasses: true},
  bro: {shirt: '#2fa39a', pants: '#4d6fa8', hat: 'capBack', hatCol: '#f08a24', size: 'teen'},
  pal: {shirt: '#7a4fc2', shirt2: '#f4ecd8', pants: '#5c5a66', hat: 'beanie', hatCol: '#e8584a', size: 'teen'},
  kid: {shirt: '#e86aa0', pants: '#3a3a48', hair: 'curly', hairCol: '#2d2018', size: 'kid'},
  grocer: {shirt: '#8ec7e6', shirt2: '#fbf6ea', pattern: 'apron', pants: '#4a4152', hat: 'flat', hatCol: '#6b5b4a', moustache: true, hairCol: '#3a2a20', size: 'big'},
  walkerA: {shirt: '#d96a4a', pants: '#2f2c38', hat: 'flat', hatCol: '#2f5fb0'},
  walkerB: {shirt: '#4ab3d9', shirt2: '#ffffff', pattern: 'stripes', pants: '#6b4a7a', hair: 'curly', hairCol: '#8a4a2a'},
  lineman: {shirt: '#e9b44c', shirt2: '#5a4a3a', pattern: 'vest', pants: '#3a3a48', hat: 'flat', hatCol: '#2f6e64', moustache: true, hairCol: '#4a3326', size: 'big'},
  cop: {shirt: '#2f4f9a', pants: '#24324f', hat: 'cap', hatCol: '#1f2a44', size: 'big', hairCol: '#2a2020'},
  stevew: {shirt: '#5aa86a', pants: '#4a5a8a', hair: 'tuft', hairCol: '#5a3a26'},
  stevej: {shirt: '#d96a4a', pants: '#3a3a48', hair: 'side', hairCol: '#2a2020', size: 'teen'},
};
type Size = 'kid' | 'teen' | 'adult' | 'big';
const PX = 2.25 / 1000;                                  // card metres per design pixel
/** head centre above the soles (m) and head radius (m) for a card size (cast.ts geometry) */
const headOf = (size: Size = 'adult') => {
  const sc = size === 'kid' ? 0.74 : size === 'teen' ? 0.88 : 1, R = size === 'kid' ? 128 : 112;
  const py = 975 - (975 - (535 - 0.82 * R)) * sc;
  return {dy: (1000 - py) * PX - 2.25 * 0.025, r: R * 1.06 * sc * PX, rv: R * sc * PX};
};
export type Head = {id: string; p: V3; r: number; moving?: boolean};
let HEADS: Head[] = [];
/** the frame being built, the arms its characters want, and (not while makeArms collects them) the eased arms to draw */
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

// ---------- places ----------
const HERO: V3 = [-0.18, 0.25, 0.42];
const MOUTH: V3 = [-0.09, 1.36, 0.5];                     // the whistle's tip, street
const V = (x: number, y: number, z: number): V3 => [x, VAULT_Y + y, z];
const VHERO: V3 = V(-1.55, 0, 0.35), VLINE: V3 = V(0.05, 0, -0.35);
const VMOUTH: V3 = [VHERO[0] + 0.09, VHERO[1] + 1.11, VHERO[2] + 0.08];
const HORN_L: V3 = V(-4.55, 3.25, -1.95), HORN_R: V3 = V(4.55, 3.25, -0.9), METER: V3 = V(-2.6, 2.3, -2.4), GATE: V3 = V(0.4, 1.45, -1.2);
const D = (x: number, y: number, z: number): V3 => [DORM[0] + x, DORM[1] + y, DORM[2] + z];
const SW: V3 = D(-0.2, 0, -1.45), SJ: V3 = D(1.25, 0, -1.45), DESK_TOP = 0.99;
const BRO_END: V3 = [1.45, 0.15, 1.45], PAL_END: V3 = [0.9, 0.15, 0.35], KID_END: V3 = [-1.05, 0.15, 1.55];
const COP: V3 = [2.7, 0.15, 2.05], COP_ARREST: V3 = [0.72, 0.15, 1.0];

// ---------- the beats ----------
export const B = {
  toy: cue(0, 'toy'), pay: cue(0, 'pay'), fly0: cue(0, 'and') - 4, fly1: cue(0, 'stops') - 1, charging: cue(0, 'charging'),
  back: cue(1, 'back'), three: cue(1, 'three'), overseas: cue(1, 'overseas'), could: cue(1, 'could'), twelve: cue(1, '$12'),
  his: cue(2, 'his'), john: cue(2, 'john'), whistle2: cue(2, 'whistle'), free: cue(2, 'free'), cereal: cue(2, 'cereal'),
  so: cue(3, 'so'), captain: cue(3, 'captain'),
  anyone: cue(4, 'anyone'), walking: cue(4, 'walking'), laugh: cue(4, 'laugh'),
  bro: cue(5, 'bro'), whistling: cue(5, 'whistling'), phone5: cue(5, 'phone'),
  but: cue(6, 'but'), long: cue(6, 'long'), line6: cue(6, 'line'), dead: cue(6, 'dead'),
  then7: cue(7, 'then'), click: cue(7, 'click'),
  now: cue(8, 'now'), dial: cue(8, 'calls'), nobody: cue(8, 'pay'), cent: cue(8, 'cent'),
  yousee: cue(9, 'you'), network: cue(9, 'network'), talked: cue(9, 'talked'), musical: cue(9, 'musical'),
  one: cue(10, 'one'), hz: cue(10, '2600'), meant: cue(10, 'meant'), isfree: cue(10, 'free'),
  that11: cue(11, 'that'), whistle11: cue(11, 'whistle'), hit: cue(11, 'hit'), exactly: cue(11, 'exactly'),
  so12: cue(12, 'so'), thought: cue(12, 'thought'), over: cue(12, 'over'), handed: cue(12, 'handed'), theline: cue(12, 'line'),
  then13: cue(13, 'then'), magazine: cue(13, 'magazine'), cops: cue(13, 'cops'), read: cue(13, 'read'),
  captain14: cue(14, 'captain'), arrested: cue(14, 'arrested'), toll: cue(14, 'toll'),
  but15: cue(15, 'but'), readers: cue(15, 'readers'), loved: cue(15, 'loved'),
  two16: cue(16, 'two'), both: cue(16, 'both'), steve: cue(16, 'steve'),
  build: cue(17, 'build'), boxes: cue(17, 'boxes'), sell: cue(17, 'sell'), price: cue(17, '$150'),
  years: cue(18, 'few'), start: cue(18, 'start'), company: cue(18, 'company'), apple: cue(18, 'apple'),
};
const DIVE0 = B.yousee - 6;                               // cutaway dive into the exchange vault (16 frames)
const RISE0 = LS(13) - 14, RISE1 = RISE0 + 25;            // and back up to the street
const DORM_CUT = B.but15;                                  // hard cut #2 (on a word onset)
const GLOBE_CUT = B.back;                                  // hard cut #1 (on a word onset)

// ---------- camera ----------
type Shot = {f: number; pos: V3; look: V3; fov: number; roll?: number; move?: number; ease?: EaseName; path?: V3[]; fly?: boolean; cut?: boolean;
  drift?: {pos?: V3; look?: V3; fov?: number; roll?: number; orbit?: number}};
/** rotate the camera about the look point's vertical axis (deg): the drift orbits, so near and far layers part (parallax) */
const orbitAbout = (pos: V3, look: V3, deg: number): V3 => {
  const a = (deg * Math.PI) / 180, x = pos[0] - look[0], z = pos[2] - look[2];
  return [look[0] + x * Math.cos(a) + z * Math.sin(a), pos[1], look[2] - x * Math.sin(a) + z * Math.cos(a)];
};
const add3 = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const towards = (a: V3, b: V3, t: number): V3 => lerp3(a, b, t);
const headAt = (p: V3, id: string): V3 => [p[0], p[1] + headOf(CAST[id].size).dy, p[2]];
const DR = headAt(HERO, 'draper'), BROH = headAt(BRO_END, 'bro'), VDR = headAt(VHERO, 'draper'), VLN = headAt(VLINE, 'lineman');
const COPH = headAt(COP, 'cop'), COPAH = headAt(COP_ARREST, 'cop'), SWH = headAt(SW, 'stevew'), SJH = headAt(SJ, 'stevej');
const GROUP: V3 = [0.2, 1.3, 1.15];
const SHOTS: Shot[] = [
  // HOOK: frame 0 is the trick happening, the stakes on the tag ("$12 → $0"), the camera already pushing in
  {f: 0, ...aim(DR, {Y: 880, R: 125, fov: 38, az: 24, el: 5, roll: -5}), move: 0},
  {f: 1, ...aim(DR, {Y: 830, R: 160, fov: 36, az: 8, el: 2, roll: 2}), move: 13, drift: {pos: [0.08, 0, -0.2]}},
  // "toy whistle": swing to the whistle side, notes streaming out
  {f: B.toy - 6, ...aim(DR, {X: 440, Y: 760, R: 245, fov: 36, az: 15, el: 0, roll: -3}), move: 12, drift: {pos: [0.1, 0.03, -0.15], roll: 2}},
  // "pay phone": pull back, the booth on its street (pole, wires, birds, depth)
  {f: B.pay - 4, ...aim(DR, {X: 400, Y: 1130, R: 40, fov: 46, az: 25, el: 6, roll: 2}), move: 14, drift: {pos: [0.3, 0.3, -0.3], look: [0.3, 0.6, 0], roll: -2}},
  // (B.fly0..B.fly1: follow the note up the wire and across the ocean: see follow())
  {f: B.fly1, fly: true, pos: [112.5, 24.6, 30.2], look: [121.4, 22.9, 7.2], fov: 43, roll: -2, move: 0, drift: {pos: [2.2, -0.9, -2.2], fov: -3, roll: 4, orbit: 0}},
  // CUT 1 on "Back": low angle up at the rate plate (Draper's head stays out of frame below)
  {f: GLOBE_CUT, cut: true, ...aim(DR, {X: 520, Y: 1010, R: 108, fov: 38, az: -8, el: -5, roll: -2}), move: 0, drift: {pos: [0.05, 0.03, -0.25], roll: 2}},
  // "could cost $12": quarters pour down past the plate
  {f: B.could - 4, ...aim(DR, {X: 470, Y: 880, R: 120, fov: 38, az: 20, el: 2, roll: 3}), move: 11, drift: {pos: [-0.1, 0.05, -0.15], roll: -2}},
  // "His name is John Draper": medium-wide, the label pops beside the booth
  {f: B.his - 4, ...aim(DR, {X: 330, Y: 840, R: 100, fov: 42, az: 8, el: 4, roll: -2}), move: 12, drift: {pos: [-0.2, 0, -0.3], roll: 2}},
  // "the whistle came free in a box of cereal": macro on the box through the side glass
  {f: B.whistle2 - 5, pos: [0.95, 1.36, 1.05], look: [0.36, 1.2, 0.1], fov: 30, roll: 3, move: 11, drift: {pos: [0.04, 0.03, -0.08], roll: -3}},
  // "So people call him Captain Crunch": back out, the label gains the nickname
  {f: B.so - 3, ...aim(DR, {X: 250, Y: 820, R: 96, fov: 40, az: 4, el: 3, roll: 2}), move: 12, drift: {pos: [0.25, 0.05, -0.25], roll: -2}},
  // "Anyone walking by would laugh": wide, three walk up laughing
  {f: B.anyone - 4, ...aim(GROUP, {Y: 900, R: 64, fov: 46, az: 0, el: 6, roll: -2}), move: 13, drift: {pos: [0.15, -0.1, -0.3], roll: 2}},
  // "Bro, you're whistling at a phone": bro close, face high, the others behind him or out of frame
  {f: B.bro - 4, ...aim(BROH, {X: 720, Y: 720, R: 200, r: 0.222, fov: 38, az: 0, el: -4, roll: 3}), move: 11, drift: {pos: [-0.08, 0.03, -0.12], roll: -2}},
  // "...at a phone": Draper's calm, unbothered face
  {f: B.phone5 - 4, ...aim(DR, {X: 540, Y: 760, R: 190, fov: 38, az: 15, el: 2, roll: -3}), move: 10, drift: {pos: [0.05, 0.02, -0.12], roll: 2}},
  // "But he blows one long note": Draper close, notes stream
  {f: B.long - 6, ...aim(DR, {X: 500, Y: 760, R: 225, fov: 36, az: 16, el: 0, roll: 2}), move: 12, drift: {pos: [0.05, 0.02, -0.15]}},
  // "the line goes dead quiet": pull back, the street freezes
  {f: B.line6 - 3, ...aim(GROUP, {Y: 980, R: 62, fov: 44, az: 8, el: 8, roll: -2}), move: 14, drift: {pos: [0.05, 0, -0.1], roll: 0}},
  // "Then, a click.": snap in, spark at the phone, everyone jumps
  {f: B.then7 - 3, ...aim(DR, {X: 560, Y: 860, R: 165, fov: 40, az: 12, el: -10, roll: 5}), move: 9, drift: {pos: [0.1, 0, -0.15], roll: -3}},
  // "Now he can dial long distance": the dial spins (seen past his shoulder)
  {f: B.now - 3, ...aim(DR, {X: 300, Y: 780, R: 240, fov: 36, az: 3, el: 6, roll: -2}), move: 11, drift: {pos: [-0.04, 0.02, -0.06], roll: 2, orbit: -9}},
  // "nobody bills him a cent": a low angle, the plate flips to $0.00 above him, friends in frame
  {f: B.nobody - 4, ...aim([0.25, 1.4, 1.1], {X: 540, Y: 930, R: 62, fov: 44, az: -12, el: -7, roll: 2}), move: 12, drift: {pos: [0.1, 0.08, -0.2], roll: -2}},
  // "You see,": dive down the phone line, through the sidewalk, into the exchange vault
  {f: DIVE0, pos: [DUCT[0] + 0.05, 1.05, DUCT[2] + 0.28], look: [DUCT[0], 0, DUCT[2] - 0.02], fov: 50, roll: 0, move: 7, ease: 'smooth'},
  {f: DIVE0 + 7, pos: [DUCT[0], -1.35, DUCT[2]], look: [DUCT[0], -7, DUCT[2] - 0.05], fov: 50, roll: 0, move: 9, ease: 'smooth'},
  {f: DIVE0 + 16, ...aim([(VDR[0] + VLN[0]) / 2, VDR[1], (VDR[2] + VLN[2]) / 2], {X: 540, Y: 940, R: 70, fov: 54, az: 4, el: 10, roll: -3}), move: 10, ease: 'out',
    drift: {pos: [0.25, 0.1, -0.3], look: [0.3, 0.1, 0], roll: 3}},
  // "musical tones": the horns sing to each other across the racks
  {f: B.musical - 6, ...aim(VLN, {X: 640, Y: 1040, R: 62, fov: 56, az: -20, el: -8, roll: 3}), move: 12, drift: {pos: [0.4, 0.05, -0.2], roll: -2}},
  // "one tone, 2600 hertz": the big sign
  {f: B.one - 4, pos: [-0.6, -4.55, 1.9], look: [-1.1, -3.6, -3.9], fov: 40, roll: -2, move: 12, drift: {pos: [0.15, 0.05, -0.25], roll: 2}},
  // "meant this line is free": the gate and the lineman, lamp goes green
  {f: B.meant - 4, ...aim(VLN, {X: 420, Y: 760, R: 120, fov: 46, az: 18, el: 2, roll: 2}), move: 12, drift: {pos: [-0.15, 0.03, -0.2], roll: -2}},
  // "That toy whistle hit 2600": Draper close, the ONE red ring on the whistle
  {f: B.that11 - 4, ...aim(VDR, {X: 540, Y: 760, R: 215, fov: 36, az: 8, el: 0, roll: -2}), move: 11, drift: {pos: [0.04, 0.02, -0.1], roll: 2}},
  // "exactly": whip to the meter, the needle lands on 2600
  {f: B.exactly - 6, pos: [-1.75, -4.72, 0.15], look: [-2.58, -4.7, -2.38], fov: 34, roll: 3, move: 8, drift: {pos: [0.04, 0, -0.08], roll: -2}},
  // "So the network thought the call was over": the lineman thinks, shrugs
  {f: B.so12 - 3, ...aim(VLN, {X: 600, Y: 780, R: 150, fov: 40, az: -10, el: 3, roll: -2}), move: 12, drift: {pos: [0.15, 0, -0.15], roll: 2}},
  // "handed him the line": both at the gate, the plug changes hands, the barrier lifts
  {f: B.handed - 5, ...aim([(VDR[0] + VLN[0]) / 2, VDR[1], (VDR[2] + VLN[2]) / 2], {X: 540, Y: 820, R: 95, fov: 50, az: 6, el: 4, roll: 2}), move: 11, drift: {pos: [0.1, 0.04, -0.2], roll: -2}},
  // rise back up through the ground to the street: the magazine, the police
  {f: RISE0, pos: [DUCT[0] + 0.1, -2.4, DUCT[2] + 0.35], look: [DUCT[0], -0.6, DUCT[2] - 0.02], fov: 50, roll: 0, move: 7, ease: 'smooth'},
  {f: RISE0 + 7, pos: [DUCT[0], 0.75, DUCT[2]], look: [DUCT[0] + 0.05, 6, DUCT[2] - 0.05], fov: 50, roll: 0, move: 8, ease: 'smooth'},
  {f: RISE0 + 15, ...aim(COPH, {X: 620, Y: 820, R: 95, fov: 40, az: -18, el: 3, roll: -3}), move: 10, ease: 'out', drift: {pos: [0.12, 0, -0.2], roll: 2}},
  // "the cops read it too": close on the cop reading
  {f: B.cops - 4, ...aim(COPH, {X: 560, Y: 700, R: 185, fov: 38, az: -35, el: -2, roll: 2}), move: 11, drift: {pos: [-0.08, 0.02, -0.12], roll: -2}},
  // "Captain Crunch gets arrested for toll fraud": the cop at the booth, lights flashing, the sign slams in
  {f: B.captain14 - 4, ...aim([(DR[0] + COPAH[0]) / 2, DR[1], (DR[2] + COPAH[2]) / 2], {X: 540, Y: 900, R: 100, fov: 44, az: 10, el: 2, roll: -2}), move: 12, drift: {pos: [-0.1, 0.05, -0.25], roll: 3}},
  // CUT 2 on "But": the dorm, two readers
  {f: DORM_CUT, cut: true, ...aim([(SWH[0] + SJH[0]) / 2, (SWH[1] + SJH[1]) / 2, SWH[2]], {X: 540, Y: 820, R: 108, fov: 44, az: 0, el: 3, roll: 2}), move: 0, drift: {pos: [0, -0.03, -0.3], roll: -2}},
  // "Two students, both named Steve": labels
  {f: B.two16 - 4, ...aim([(SWH[0] + SJH[0]) / 2, (SWH[1] + SJH[1]) / 2, SWH[2]], {X: 540, Y: 880, R: 100, fov: 46, az: -10, el: 2, roll: -2}), move: 11, drift: {pos: [0.25, 0, -0.15], roll: 2}},
  // "They build their own blue boxes": macro on the desk
  {f: B.build - 5, pos: [...D(0.22, 1.75, -1.6)] as V3, look: [...D(0.17, 1.06, -2.5)] as V3, fov: 44, path: [[...D(0.45, 2.7, -0.2)] as V3], roll: 2, move: 11, drift: {pos: [0.12, 0, -0.08], roll: -2}},
  // "and sell them for $150 each": pull back to the buyers at the door
  {f: B.sell - 4, ...aim(D(1.45, 1.15, -0.6), {X: 540, Y: 900, R: 60, fov: 56, az: -12, el: 6, roll: -2}), move: 12, drift: {pos: [0.15, 0, -0.2], roll: 2}},
  // "A few years later, those two start a little company called Apple."
  {f: B.years - 4, ...aim([(SWH[0] + SJH[0]) / 2, (SWH[1] + SJH[1]) / 2, SWH[2]], {X: 540, Y: 860, R: 80, fov: 46, az: 0, el: 12, roll: 3}), move: 14, drift: {pos: [0, -0.3, -0.25], roll: -3}},
  {f: B.apple - 8, ...aim([(SWH[0] + SJH[0]) / 2, (SWH[1] + SJH[1]) / 2, SWH[2]], {X: 540, Y: 820, R: 104, fov: 44, az: 0, el: 4, roll: -1}), move: 10, drift: {pos: [0, 0, -0.1], roll: 1}},
];
const FLY = [B.fly0, B.fly1];
function keysFrom(shots: Shot[], end: number): CamKey[] {
  const K: CamKey[] = [];
  shots.forEach((s, i) => {
    const next = shots[i + 1], nf = next ? next.f : end;
    const arrive = s.f + (s.move ?? 12);
    if (s.cut) K.push({f: s.f, pos: s.pos, look: s.look, fov: s.fov, roll: s.roll ?? 0, cut: true});
    else K.push({f: arrive, pos: s.pos, look: s.look, fov: s.fov, roll: s.roll ?? 0, ease: s.ease ?? 'outHard', path: s.path, fly: s.fly});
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
/** every camera key stays inside its set: the vault and the dorm are rooms */
const inside = (k: CamKey): CamKey => {
  const c = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
  if (k.look[1] < -1.2 && k.pos[1] < -0.9) return {...k, pos: [c(k.pos[0], -5.0, 5.0), c(k.pos[1], VAULT_Y + 0.4, -0.95), c(k.pos[2], -4.0, 7.2)]};
  if (k.look[0] < DORM[0] + 20) return {...k, pos: [DORM[0] + c(k.pos[0] - DORM[0], -3.7, 3.7), c(k.pos[1], 0.3, 3.2), DORM[2] + c(k.pos[2] - DORM[2], -3.3, 6.0)]};
  return k;
};
const KEYS = keysFrom(SHOTS, DURATION).map(inside);
KEYS.forEach((k, i) => { if (i && k.f < KEYS[i - 1].f) throw new Error(`camera keys out of order at frame ${k.f} (a shot starts before the previous move lands)`); });
const KICKS = [{f: B.charging, a: 0.6}, {f: B.twelve + 6, a: 0.5}, {f: B.free, a: 0.5}, {f: B.click, a: 0.9}, {f: B.cent, a: 0.6},
  {f: B.exactly, a: 0.7}, {f: B.toll, a: 0.9}, {f: B.apple, a: 1.1}];

// the note's road: up the booth wire, then the long trunk to the globe (same curves as world.ts)
const wirePts = (a: V3, b: V3, sag: number) => Array.from({length: 25}, (_, i) => { const t = i / 24; return new THREE.Vector3(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t); });
const PATH = new THREE.CatmullRomCurve3([...new THREE.CatmullRomCurve3(wirePts([BOOTH[0], 2.75, BOOTH[2]], [POLE[0], WIRE_Y + 0.4, POLE[2]], 0.5)).getSpacedPoints(30),
  ...new THREE.CatmullRomCurve3(wirePts([POLE[0], WIRE_Y + 0.6, POLE[2]], [GLOBE[0] - 9, GLOBE[1] - 2, GLOBE[2]], 2.5)).getSpacedPoints(120).slice(1)]);
const lead = (f: number) => clamp(0.08 * E.smooth(ramp(f, FLY[0], FLY[0] + 7)) + 0.92 * E.in(ramp(f, FLY[0] + 5, FLY[1])));
function follow(f: number): Cam {
  const u = lead(f), p = PATH.getPointAt(Math.min(0.999, u));
  const end = SHOTS.find((s) => s.f === FLY[1]) as Shot;
  const off = new THREE.Vector3(lerp(-1.4, -6, E.smooth(ramp(u, 0.05, 0.6))), lerp(-0.9, 2.0, E.smooth(ramp(u, 0, 0.3))), lerp(2.2, 12, E.smooth(ramp(u, 0.05, 0.7))));
  const look = p.clone().lerp(new THREE.Vector3(...end.look), E.smooth(ramp(u, 0.5, 0.95)));
  const pos = p.clone().add(off).lerp(new THREE.Vector3(...end.pos), E.smooth(ramp(u, 0.72, 1)));
  return {pos: [pos.x, pos.y, pos.z], look: [look.x, look.y, look.z], fov: lerp(46, end.fov, ramp(u, 0.6, 1)), roll: -3 + 6 * Math.sin(u * 3.1)};
}
function rawCam(f: number): Cam {
  const base = camFromKeys(KEYS, f, {kicks: KICKS, creep: 0});
  if (f >= FLY[0] && f < FLY[1]) {
    // blend from the pull-back into the flight over its first frames
    const c = follow(f), t = E.smooth(ramp(f, FLY[0], FLY[0] + 6));
    return {pos: lerp3(base.pos, c.pos, t), look: lerp3(base.look, c.look, t), fov: lerp(base.fov, c.fov, t), roll: lerp(base.roll, c.roll, t)};
  }
  return base;
}
/** the flight is hand-written, so it gets the kit's smoothing here (camFromKeys smooths itself) */
export const camAt = (f: number): Cam => (f > FLY[0] - 8 && f < FLY[1] + 8 ? {...smoothCam(rawCam, f), fly: true} : rawCam(f));

// ---------- sections, light ----------
const VAULT_LIGHT: Light = {sky: '#fff0d8', ground: '#8a7a9c', hemi: 1.45, sun: '#ffe2b0', sunI: 0.55, az: 60, el: 70,
  fog: '#e8d4b8', fogNear: 40, fogFar: 160, skyTop: '#8fb6ee', skyHor: '#f6dcc0', sat: 1.1, lift: '#08060e', vig: 0.22};
type Section = 'street' | 'vault' | 'dorm';
const sectionAt = (f: number, cam: Cam): Section => (f >= DORM_CUT ? 'dorm' : cam.pos[1] < -0.35 ? 'vault' : 'street');

// ---------- world animation ----------
let W: World | null = null;
const show = (m: THREE.Object3D, on: boolean) => { m.visible = on; };
type NoteFx = {pos: V3; s: number; c: number; spin: number};
const noteAt = (from: V3, to: V3, t: number, arc: number): V3 => {
  const p = lerp3(from, to, t); return [p[0], p[1] + arc * Math.sin(t * Math.PI), p[2]];
};
/** every music note on screen at frame f (colour index c: 0 cream, 1 teal, 2 orange, 3 violet, 4 green, 5 yellow) */
function notesAt(f: number, cam: Cam): NoteFx[] {
  const out: NoteFx[] = [];
  const puff = (src: V3, f0: number, f1: number, every: number, life: number, dir: V3, c: number[], frozen = -1) => {
    for (let b = f0, k = 0; b <= f1; b += every, k++) {
      let a = f - b; if (a < 0) continue;
      if (frozen >= 0 && f >= frozen) { a = Math.min(a, frozen - b); if (a < 0) continue; }
      if (a > life) continue;
      const wob = Math.sin((b + a) * 0.3 + k) * 0.05;
      out.push({pos: [src[0] + dir[0] * a * 0.03 + wob, src[1] + dir[1] * a * 0.03, src[2] + dir[2] * a * 0.03], s: 0.35 + 0.3 * E.back(ramp(a, 0, 8)) - 0.6 * ramp(a, life - 6, life), c: c[k % c.length], spin: Math.sin(a * 0.2 + k) * 0.4});
    }
  };
  // hook: the whistle's notes puff out and drift up toward the wire
  puff([MOUTH[0] + 0.16, MOUTH[1] + 0.02, MOUTH[2] + 0.05], 2, B.fly0 - 4, 8, 30, [1.0, 0.6, 0.15], [0, 5]);
  // the flight: one note rides the wire across the ocean
  if (f >= FLY[0] && f < FLY[1] + 8) {
    const p = PATH.getPointAt(Math.min(0.999, lead(f) + 0.004));
    out.push({pos: [p.x, p.y + 0.25, p.z], s: 1.6 + 6 * ramp(lead(f), 0.4, 1), c: 0, spin: 0.2 * Math.sin(f * 0.4)});
  }
  // the long note; on "dead quiet" the notes freeze in mid-air, the click pops them
  if (f < B.click + 2) puff([MOUTH[0] + 0.16, MOUTH[1] + 0.02, MOUTH[2] + 0.05], B.long - 3, B.dead - 2, 5, 40, [0.95, 0.5, 0.2], [0, 5, 0], B.dead);
  // the vault: the horns sing to each other ("talked to itself in musical tones")
  if (f >= DIVE0 && f < B.that11) {
    for (let k = 0; k < 12; k++) {
      const per = 34, b = DIVE0 + 4 + k * 6, a = ((f - b) % per + per) % per, t = a / per;
      if (f < b) continue;
      const lr = k % 2 === 0;
      out.push({pos: noteAt(lr ? HORN_L : HORN_R, lr ? HORN_R : HORN_L, t, 1.1 + (k % 3) * 0.3), s: 1.1 * Math.sin(Math.PI * t) ** 0.4, c: [1, 2, 3, 4][k % 4], spin: Math.sin(f * 0.2 + k) * 0.5});
    }
  }
  // the 2600 note: out of Draper's whistle, to the meter, then on to the gate
  if (f >= B.whistle11 && f < B.handed) {
    const t1 = E.out(ramp(f, B.hit - 2, B.exactly)), t2 = E.smooth(ramp(f, B.so12, B.thought + 6));
    const p = t2 > 0 ? noteAt([METER[0] + 0.4, METER[1], METER[2] + 0.6], [GATE[0] - 0.1, GATE[1] + 0.45, GATE[2] + 0.4], t2, 0.6) : noteAt([VMOUTH[0] + 0.2, VMOUTH[1] + 0.1, VMOUTH[2] + 0.1], [METER[0] + 0.4, METER[1], METER[2] + 0.6], t1, 0.5);
    out.push({pos: p, s: 0.7 * E.back(ramp(f, B.whistle11, B.whistle11 + 8)) * (1 - ramp(f, B.thought + 2, B.thought + 8)), c: 5, spin: 0.25 * Math.sin(f * 0.3)});
  }
  void cam;
  return out;
}

/** the ONE red ring: a hand-drawn loop around the whistle (Errata accent), drawn on "whistle", gone after "exactly" */
function ringGeo(center: THREE.Vector3, cam: Cam, rx: number, ry: number, p: number) {
  const fwd = new THREE.Vector3(cam.pos[0] - center.x, cam.pos[1] - center.y, cam.pos[2] - center.z).normalize();
  const right = new THREE.Vector3(0, 1, 0).cross(fwd).normalize(), up = fwd.clone().cross(right).normalize();
  const pts: THREE.Vector3[] = [], n = 48, a0 = 2.2, span = Math.PI * 2 * 1.08 * p;
  for (let i = 0; i <= n; i++) {
    const a = a0 + span * (i / n), w = 1 + 0.06 * Math.sin(a * 3 + 1) + 0.08 * (i / n);
    pts.push(center.clone().addScaledVector(right, Math.cos(a) * rx * w).addScaledVector(up, Math.sin(a) * ry * w).addScaledVector(fwd, 0.06));
  }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 64, 0.0085, 6, false);
}

function updateWorld(f: number) {
  const w = W as World, cam = camAt(f);
  const camV = new THREE.Vector3(...cam.pos);
  // notes
  const fx = notesAt(f, cam), used = new Set<number>();
  w.notes.forEach((n) => show(n, false));
  for (const nf of fx) {
    let idx = -1;
    for (let k = nf.c; k < w.notes.length; k += 6) if (!used.has(k)) { idx = k; break; }
    if (idx < 0) continue;
    used.add(idx); const n = w.notes[idx]; n.visible = nf.s > 0.02; n.position.set(...nf.pos); n.scale.setScalar(Math.max(0.001, nf.s)); n.lookAt(camV); n.rotateZ(nf.spin);
  }
  // hook tag sways; the globe tag flips $12.00 -> $0.00 on "charging"
  w.hookTag.rotation.z = 0.06 * Math.sin(f * 0.12); w.hookTag.rotation.y = 0.12 * Math.sin(f * 0.05);
  const ft = ramp(f, B.charging - 4, B.charging + 6), flip = ft < 0.5 ? ft * Math.PI : (ft - 1) * Math.PI;
  w.tagGroup.rotation.y = flip; w.tagFront.material = ft >= 0.5 ? w.tagFree : w.tagPrice;
  w.tagGroup.scale.setScalar(1 + 0.25 * Math.max(0, Math.sin(ramp(f, B.charging, B.charging + 10) * Math.PI)));
  w.tagGroup.position.y = -1.5 + 0.12 * Math.sin(f * 0.15); w.tagGroup.rotation.z = 0.05 * Math.sin(f * 0.1);
  (w.globe.getObjectByName('planet') as THREE.Object3D).rotation.y = f * 0.004;
  // the booth's rate plate flips to $0.00 on "nobody"
  const pt = ramp(f, B.nobody - 2, B.nobody + 8);
  w.plate.rotation.x = pt > 0 && pt < 1 ? Math.sin(pt * Math.PI) * 1.4 : 0; w.plate.material = pt >= 0.5 ? w.plateFree : w.platePrice;
  // the dial spins on "dial"
  w.dial.rotation.y = -2.4 * E.out(ramp(f, B.dial - 2, B.dial + 8)) + 2.4 * E.smooth(ramp(f, B.dial + 10, B.dial + 24));
  // cereal box: lid pops, whistle springs up on "free"
  const lt = ramp(f, B.free - 5, B.free + 2);
  w.cerealLid.rotation.x = -1.9 * E.back(lt);
  w.boxWhistle.position.y = 0.06 + 0.2 * E.spring(ramp(f, B.free - 3, B.free + 25) * 1.2, 2, 4) * (f >= B.free - 3 ? 1 : 0);
  w.boxWhistle.rotation.z = f >= B.free - 3 ? 0.5 * Math.sin((f - B.free) * 0.35) * Math.exp(-Math.max(0, f - B.free) * 0.08) : 0;
  // name label: pops on "John", gains the nickname on "Captain", gone by the friends' beat
  const nt = ramp(f, B.john - 3, B.john + 7), on = f >= B.john - 3 && f < B.anyone + 2;
  show(w.nameTag, on); w.nameTag.position.set(1.08, 1.74 + 0.03 * Math.sin(f * 0.1), 1.2); w.nameTag.lookAt(camV);
  w.nameTag.scale.setScalar(Math.max(0.001, E.back(nt) * (1 + 0.15 * Math.max(0, Math.sin(ramp(f, B.captain - 2, B.captain + 8) * Math.PI))) * (1 - ramp(f, B.anyone - 4, B.anyone + 2))));
  w.nameFront.material = f >= B.captain - 1 ? w.nameB : w.nameA;
  // birds: bob and peck, freeze on "dead quiet", jump on the click
  const frozen = f >= B.dead && f < B.click;
  const bt = frozen ? B.dead : f;
  w.birds.forEach((b, i) => {
    const hd = b.getObjectByName('head') as THREE.Object3D;
    hd.rotation.z = 0.35 * Math.max(0, Math.sin(bt * 0.09 + i * 1.7)) - 0.1; hd.rotation.y = 0.6 * Math.sin(bt * 0.05 + i);
    b.userData.y0 = b.userData.y0 ?? b.position.y;
    b.position.y = (b.userData.y0 as number) + 0.03 * Math.abs(Math.sin(bt * 0.13 + i)) + (f >= B.click && f < B.click + 20 ? 0.5 * Math.sin(ramp(f, B.click, B.click + 20) * Math.PI) : 0);
  });
  // steam from the manhole (holds still on "dead quiet")
  w.steam.forEach((s, i) => {
    const ph = ((bt * 0.8 + i * 30) % 180) / 180;
    s.position.set(6.5 + Math.sin(ph * 5 + i) * 0.25, 0.25 + ph * 3.2, 6.2); s.scale.setScalar(0.5 + ph * 1.6);
    (s.material as THREE.MeshToonMaterial).opacity = 0.85 * (1 - ph) * ramp(ph, 0, 0.1);
  });
  const pa = w.flag.geometry.attributes.position, base = w.flag.userData.base as Float32Array;
  for (let i = 0; i < pa.count; i++) { const x = base[i * 3], y = base[i * 3 + 1]; pa.setZ(i, Math.sin(bt * 0.2 + x * 3.5 + y) * 0.12 * (x + 0.7)); }
  pa.needsUpdate = true;
  // click spark + "!" marks over the friends
  const st = ramp(f, B.click - 2, B.click + 10); show(w.spark, st > 0 && st < 1);
  w.spark.position.set(-0.05, 1.62, 0.12); w.spark.scale.setScalar(Math.sin(st * Math.PI) * 1.6); w.spark.rotation.z = st * 2;
  const mk: V3[] = [BRO_END, PAL_END, KID_END];
  w.marks.forEach((m, i) => {
    if (i > 2) { show(m, false); return; }
    const t = ramp(f, B.click + i * 2, B.click + 12 + i * 2); show(m, f >= B.click + i * 2 && f < B.nobody + 8);
    m.position.set(mk[i][0], mk[i][1] + (i === 2 ? 1.6 : 1.95), mk[i][2]); m.scale.setScalar(E.back(t) * 1.2); m.rotation.z = 0.15 * Math.sin(f * 0.3 + i);
  });
  // quarters: "twelve dollars" pours down in front of the booth into a heap
  w.coins.forEach((c, i) => {
    const r = (k: number) => Math.sin(i * 12.9898 + k * 78.233) * 0.5 + 0.5;
    const t0 = B.twelve - 6 + i * 0.9, t = (f - t0) / 30;
    if (f < t0 || f >= B.his + 14) { c.visible = false; return; }
    c.visible = true;
    const hx = 0.55 + (r(1) - 0.5) * 0.34, hz = 1.25 + (r(2) - 0.5) * 0.3, hy = 0.16 + 0.016 * Math.floor(i / 5) + 0.01 * r(3);
    const y = 3.0 - 4.9 * t * t * 1.6;
    if (y > hy) { c.position.set(hx + (r(4) - 0.5) * 0.3 * (1 - t), y, hz); c.rotation.set(t * 9 + r(5) * 3, t * 4, t * 7); }
    else { const land = Math.sqrt((3.0 - hy) / (4.9 * 1.6)), bt2 = t - land; c.position.set(hx, hy + Math.max(0, 0.12 * Math.sin(Math.min(1, bt2 * 6) * Math.PI) * Math.exp(-bt2 * 6)), hz); c.rotation.set(Math.PI / 2 * 0 + 0.1 * r(6), r(7) * 3, 0.1 * r(8)); }
  });
  // ---- vault ----
  w.lamps.forEach((l, i) => { const on2 = Math.sin(f * 0.21 * (1 + (i % 5) * 0.13) + i * 2.1) > 0.25; l.material = on2 ? w.lampOn : w.lampOff; });
  w.horns.forEach((h, i) => { h.scale.setScalar(1 + 0.08 * Math.max(0, Math.sin(f * 0.37 + i * 1.6))); });
  const fs = ramp(f, B.hz - 4, B.hz + 6);
  w.freeSign.scale.setScalar(1 + 0.12 * Math.sin(fs * Math.PI)); w.freeSign.rotation.z = 0.03 * Math.sin(f * 0.07);
  w.gateLamp.material = f >= B.isfree - 1 ? w.gateGreen : w.gateAmber;
  w.gateLamp.scale.setScalar(1 + 0.3 * Math.max(0, Math.sin(ramp(f, B.isfree - 1, B.isfree + 9) * Math.PI)));
  w.barrier.rotation.z = 1.25 * E.back(ramp(f, B.handed - 2, B.handed + 12), 1.2);
  // the needle wanders, then lands on 2600 (straight up) on "exactly"
  const wander = 0.9 * Math.sin(f * 0.11) + 0.35 * Math.sin(f * 0.37);
  const land = E.spring(ramp(f, B.hit, B.exactly + 18) * 1.3, 1.6, 4.5);
  w.needle.rotation.z = f < B.hit ? wander : lerp(wander, 0, clamp(land));
  // the plug: in the lineman's hand, then handed to Draper on "handed"
  const ht = E.smooth(ramp(f, B.handed, B.theline + 4));
  const from: V3 = [VLINE[0] - 0.35, VAULT_Y + 1.05, VLINE[2] + 0.15], to: V3 = [VHERO[0] + 0.38, VAULT_Y + 1.02, VHERO[2] + 0.12];
  const pp = noteAt(from, to, ht, 0.25);
  w.plug.position.set(pp[0] - 0, pp[1] - VAULT_Y, pp[2]); w.plug.rotation.set(0, 0, Math.PI + 0.3 * Math.sin(f * 0.15) + ht * 0.4);
  show(w.plug, f >= DIVE0 && f < RISE1);
  // the ring (vault, Draper's whistle)
  const rOn = f >= B.whistle11 - 2 && f < B.exactly - 3;
  show(w.ring, rOn);
  if (rOn) {
    const p = clamp((f - (B.whistle11 - 2)) / 9);
    const c = new THREE.Vector3(VMOUTH[0] + 0.02, VMOUTH[1] + 0.0, VMOUTH[2]);
    w.ring.geometry.dispose(); w.ring.geometry = ringGeo(c, cam, 0.15, 0.105, p);
  }
  // ---- street twist: police lights, the magazine, the stamp ----
  const carT = E.out(ramp(f, RISE0 - 6, B.magazine));
  w.copCar.position.set(lerp(30, 6.3, carT), 0, 4.1); w.copCar.rotation.y = 0.04 * Math.sin(carT * Math.PI);
  const flash = f >= B.then13 && f < DORM_CUT;
  w.copLights.forEach((l, i) => { l.material = flash && Math.floor(f / 5 + i) % 2 === 0 ? w.copBlue : w.copDim; });
  const mg = w.magazine, mt = ramp(f, B.magazine - 10, B.magazine + 2);
  show(mg, f >= B.magazine - 10 && f < DORM_CUT);
  if (mg.visible) {
    const hand: V3 = [COP[0] + 0.24, 0.98, COP[2] + 0.25];
    const fly: V3 = [COP[0] + 1.6, 3.2, COP[2] + 0.4];
    const p = noteAt(fly, hand, E.out(mt), 0.3);
    const inHand = f >= B.captain14;
    mg.position.set(...(inHand ? [COP_ARREST[0] + 0.34, 0.98, COP_ARREST[2] + 0.2] as V3 : p));
    mg.lookAt(camV); mg.rotateZ((1 - E.out(mt)) * 6 + 0.12 * Math.sin(f * 0.2)); mg.rotateY(inHand ? 0.4 : 0);
  }
  const sp = ramp(f, B.toll - 4, B.toll + 2);
  show(w.stamp, f >= B.toll - 4 && f < DORM_CUT);
  w.stamp.position.set(0.25, 2.45, 1.35); w.stamp.lookAt(camV); w.stamp.rotateZ(-0.12);
  w.stamp.scale.setScalar(Math.max(0.001, lerp(2.2, 1, E.in(sp)) * (sp > 0 ? 1 : 0)));
  // ---- dorm ----
  const mg2 = w.magazine2; show(mg2, f >= DORM_CUT && f < B.build);
  mg2.position.set(...D(0.5, 1.28, -1.3)); mg2.lookAt(camV); mg2.rotateZ(0.08 * Math.sin(f * 0.13)); mg2.rotateX(-0.25);
  w.steveTags.forEach((t, i) => {
    const t0 = i === 0 ? B.both - 3 : B.steve - 3, s = E.back(ramp(f, t0, t0 + 9));
    show(t, f >= t0 && f < B.build + 2);
    const at2 = i === 0 ? SW : SJ, h = headOf(CAST[i === 0 ? 'stevew' : 'stevej'].size);
    t.position.set(at2[0], at2[1] + h.dy + 0.48, at2[2] + 0.1); t.lookAt(camV); t.scale.setScalar(Math.max(0.001, s));
  });
  // the campus outside the dorm window: trees sway, the curtains wave
  w.trees.forEach((t, i) => { const b0 = t.userData.base as THREE.Vector3; t.position.set(b0.x + 0.16 * Math.sin(f * 0.21 + i * 1.3), b0.y + 0.04 * Math.sin(f * 0.17 + i), b0.z); t.rotation.z = 0.12 * Math.sin(f * 0.19 + i); });
  w.curtains.forEach((c, k) => {
    const pa2 = c.geometry.attributes.position, b0 = c.userData.base as Float32Array;
    for (let i = 0; i < pa2.count; i++) { const x = b0[i * 3], y = b0[i * 3 + 1], hang = 0.5 - y / 2.2; pa2.setZ(i, Math.sin(f * 0.28 + x * 6 + y * 2.5 + k * 2) * 0.09 * Math.max(0, hang + 0.3)); pa2.setX(i, x + Math.sin(f * 0.2 + y * 2 + k) * 0.04 * Math.max(0, hang)); }
    pa2.needsUpdate = true;
  });
  // the blue box builds itself from parts on "build"
  const bb = ramp(f, B.build - 2, B.boxes + 4);
  const [cs, pad, lid] = w.boxParts;
  show(w.blueBox, f >= B.build - 2);
  cs.position.y = 0.06 + 0.6 * (1 - E.out(ramp(bb, 0, 0.4)));
  pad.position.y = 0.125 + 0.7 * (1 - E.out(ramp(bb, 0.25, 0.7))); pad.visible = bb > 0.25;
  lid.position.y = 0.13 + 0.5 * (1 - E.back(ramp(bb, 0.55, 1))); lid.visible = bb > 0.55;
  w.blueBox.rotation.y = 0.25 + 0.1 * Math.sin(f * 0.05);
  const pc = E.back(ramp(f, B.price - 4, B.price + 6));
  show(w.priceCard, f >= B.price - 4); w.priceCard.scale.setScalar(Math.max(0.001, pc)); w.priceCard.rotation.z = 0.06 * Math.sin(f * 0.1);
  // bills flutter from the buyers to the Steves on "sell ... $150"
  w.bills.forEach((b, i) => {
    const t0 = B.sell + i * 4, t = ramp(f, t0, t0 + 20);
    if (f < t0 || f > B.apple) { b.position.set(0, -50, 0); return; }
    const src = [BUY.bro, BUY.pal, BUY.kid][i % 3], dst = i % 2 ? SJ : SW;
    const p = noteAt([src[0] - 0.2, src[1] + 1.2, src[2]], [dst[0] + 0.25, dst[1] + 1.05 + (i % 4) * 0.02, dst[2] + 0.25], E.smooth(t), 0.5);
    b.position.set(...p); b.rotation.set(Math.sin(f * 0.4 + i) * 0.6, f * 0.1 + i, Math.sin(f * 0.3 + i) * 0.4);
  });
  // the apple falls on "Apple": drops in, lands on the desk, bounces, dust
  const ap = w.apple, a0 = B.apple - 9;
  show(ap, f >= a0);
  if (ap.visible) {
    const t = (f - a0) / 30, g = 9.8, y0 = 3.2 - DESK_TOP;
    const tl = Math.sqrt(2 * y0 / g);
    let y: number;
    if (t < tl) y = y0 - 0.5 * g * t * t; else { const b2 = t - tl; y = Math.max(0, 0.28 * Math.sin(Math.min(Math.PI, b2 * 9)) * Math.exp(-b2 * 3)); }
    ap.position.set(...D(0.68, DESK_TOP + y, -2.25));
    const sq = t >= tl ? 0.18 * Math.exp(-(t - tl) * 10) : 0;
    ap.scale.set(1.0 * (1 + sq), 1.0 * (1 - sq), 1.0 * (1 + sq)); ap.rotation.y = 0.4 + f * 0.01; ap.rotation.z = t < tl ? 0.4 * t : 0.05 * Math.sin(f * 0.2) * Math.exp(-(t - tl) * 2);
    w.dust.forEach((d2, i) => {
      const dt = (t - tl) * 30; if (dt < 0 || dt > 24) { d2.position.set(0, -50, 0); return; }
      const a = (i / 6) * Math.PI * 2;
      d2.position.set(...D(0.68 + Math.cos(a) * (0.3 + dt * 0.03), DESK_TOP + 0.05 + dt * 0.008, -2.25 + Math.sin(a) * 0.15 * (1 + dt * 0.05)));
      d2.scale.setScalar(0.6 + dt * 0.06); (d2.material as THREE.MeshToonMaterial).opacity = 0.85 * (1 - dt / 24);
    });
  } else w.dust.forEach((d2) => d2.position.set(0, -50, 0));
}

// ---------- actors ----------
const BUY = {bro: D(2.5, 0, -0.75), pal: D(2.95, 0, 0.0), kid: D(2.3, 0, 0.55)};
const walkIn = (from: V3, to: V3, f0: number, f1: number, f: number): {p: V3; w: number} => {
  const t = E.smooth(ramp(f, f0, f1)); const moving = f > f0 && f < f1;
  const seg = Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]);
  return {p: lerp3(from, to, t), w: moving ? walk(f, f0, 2.2, 0.55, t * seg).phase : -1};
};
function actors(f: number, sec: Section): Actor[] {
  const out: Actor[] = [];
  const dq = f >= B.dead && f < B.click;                // "dead quiet": the street holds its breath
  const ff = dq ? B.dead : f;
  if (sec === 'street') {
    // Draper in the booth: whistling, calm under mockery, dialling, grinning, then caught
    const ex = at<Pose['expr']>([[0, 'whistle'], [B.fly0, 'smug'], [B.his, 'smile'], [B.whistle2, 'think'], [B.so, 'smug'], [B.anyone, 'deadpan'],
      [B.long - 4, 'whistle'], [B.dead + 4, 'think'], [B.click, 'shock'], [B.now - 2, 'grin'], [B.nobody, 'smug'], [B.then13, 'neutral'], [B.cops, 'worried'], [B.toll, 'shock']], f);
    const whistling = ex === 'whistle';
    const caught = f >= B.captain14;
    out.push(actor('draper', HERO, {expr: ex, armL: caught ? 'up' : 'ear', armR: caught ? 'up' : whistling ? 'mouth' : f >= B.dial - 3 && f < B.dial + 14 ? 'point' : 'hang',
      look: f >= B.anyone && f < B.long - 4 ? 0.6 : f >= B.then13 ? 0.7 : 0, props: whistling ? ['phone', 'whistle'] : caught ? [] : ['phone']}, f, 1, {blob: false}));
    // friends walk past on "Anyone walking by would laugh" and stay to mock; they freeze on "dead quiet"
    if (f >= B.so && f < RISE0) {
      const bro = walkIn([6.2, 0.15, 2.0], BRO_END, B.so, B.laugh - 2, f), pal = walkIn([5.4, 0.15, 0.6], PAL_END, B.so + 6, B.laugh, f), kid = walkIn([-6.6, 0.15, 2.3], KID_END, B.so + 3, B.laugh + 2, f);
      const shocked = f >= B.click && f < B.now + 4;
      const happy = f >= B.nobody + 4;
      const broEx = at<Pose['expr']>([[0, 'smile'], [B.laugh - 2, 'laugh'], [B.bro - 2, 'smug'], [B.phone5, 'laugh'], [B.long, 'sly'], [B.click, 'shock'], [B.nobody + 4, 'grin']], ff);
      out.push(actor('bro', bro.p, {expr: broEx, walk: dq ? -1 : bro.w, talk: talk(f, B.bro, LE(5)), armR: f >= B.bro - 3 && f < B.long ? 'point' : shocked ? 'up' : happy ? 'wave' : 'hang',
        armL: f >= B.bro - 3 && f < B.long ? 'hip' : shocked ? 'up' : 'hang', look: -0.8, lean: f >= B.bro - 3 && f < B.long ? -6 : 0}, ff, 2));
      const palEx = at<Pose['expr']>([[0, 'smile'], [B.laugh, 'laugh'], [B.long, 'sly'], [B.click, 'shock'], [B.nobody + 4, 'grin']], ff);
      out.push(actor('pal', pal.p, {expr: palEx, walk: dq ? -1 : pal.w, armL: palEx === 'laugh' ? 'up' : shocked ? 'up' : 'hang', armR: palEx === 'laugh' ? 'hip' : shocked ? 'up' : happy ? 'wave' : 'hang', look: 0.6,
        lean: palEx === 'laugh' ? 8 * Math.sin(ff * 0.4) : 0}, ff, 3));
      const kidEx = at<Pose['expr']>([[0, 'smile'], [B.laugh + 1, 'laugh'], [B.long, 'neutral'], [B.click, 'shock'], [B.nobody + 4, 'grin']], ff);
      out.push(actor('kid', kid.p, {expr: kidEx, walk: dq ? -1 : kid.w, armL: kidEx === 'laugh' ? 'cross' : shocked || happy ? 'up' : 'hang', armR: kidEx === 'laugh' ? 'cross' : shocked || happy ? 'up' : 'hang', look: -0.6,
        squash: kidEx === 'laugh' ? 0.04 * Math.sin(ff * 0.8) : 0}, ff, 4));
    }
    // the cop: the magazine lands in his hands, he reads, then walks to the booth
    if (f >= RISE0 - 2) {
      const cw = walkIn(COP, COP_ARREST, B.captain14 - 8, B.arrested, f);
      const copEx = at<Pose['expr']>([[0, 'neutral'], [B.magazine + 2, 'think'], [B.read, 'shock'], [B.captain14 - 6, 'angry'], [B.toll + 4, 'smug']], f);
      out.push(actor('cop', cw.p, {expr: copEx, walk: cw.w, armL: f < B.captain14 - 8 ? 'hold' : 'point', armR: f < B.captain14 - 8 ? 'hold' : 'hold', look: f < B.read ? 0 : -0.7,
        lean: f >= B.toll && f < B.toll + 12 ? -4 : 0}, f, 8));
    }
    // background life: the grocer sweeps, two passers-by cross
    out.push(actor('grocer', [-6.4, 0.15, 0.6], {expr: at<Pose['expr']>([[0, 'smile'], [B.dead, 'shock'], [B.nobody, 'grin']], ff), armL: 'hold', armR: 'hold', lean: dq ? 0 : 6 * Math.sin(ff * 0.18), look: 0.4}, ff, 5));
    const wa = walk(ff, 0, 0.8, 0.5), wb = walk(ff, 0, 0.7, 0.5);
    out.push(actor('walkerA', [-22 + wa.dist, 0.15, -0.75], {expr: 'smile', walk: dq ? -1 : wa.phase, look: 0.6}, ff, 6));
    out.push(actor('walkerB', [18 - wb.dist, 0.15, -0.95], {expr: 'neutral', walk: dq ? -1 : wb.phase, look: -0.6, armL: 'hold'}, ff, 7));
  } else if (sec === 'vault') {
    // Draper demonstrates the trick at the gate; the lineman runs the line
    const ex = at<Pose['expr']>([[0, 'smile'], [B.network, 'think'], [B.isfree, 'smug'], [B.that11 - 2, 'whistle'], [B.exactly + 3, 'grin'], [B.thought, 'sly'], [B.handed + 6, 'grin']], f);
    const whistling = ex === 'whistle';
    out.push(actor('draper', VHERO, {expr: ex, armR: whistling ? 'mouth' : f >= B.handed + 6 ? 'hold' : 'hang', armL: f >= B.handed + 6 ? 'up' : 'hip', look: 0.5, props: whistling ? ['whistle'] : []}, f, 1));
    const lx = at<Pose['expr']>([[0, 'neutral'], [B.musical, 'smile'], [B.hz, 'think'], [B.isfree, 'grin'], [B.exactly, 'shock'], [B.thought - 2, 'think'], [B.over, 'smile'], [B.handed + 2, 'grin']], f);
    out.push(actor('lineman', VLINE, {expr: lx, armL: f < B.thought - 2 ? 'ear' : f < B.over ? 'shrug' : 'hip', armR: f < B.handed - 2 ? 'hold' : 'point', look: -0.6,
      talk: f >= B.hz && f < B.isfree + 4 ? 0.3 + 0.3 * Math.sin(f * 1.7) : 0}, f, 9));
  } else {
    // two readers; then builders and sellers; the buyers come in from the hall
    const loved = f >= B.loved - 1;
    const swEx = at<Pose['expr']>([[0, 'think'], [B.loved - 1, 'grin'], [B.build, 'think'], [B.boxes, 'smile'], [B.sell, 'grin'], [B.apple, 'shock'], [B.apple + 12, 'grin']], f);
    const sjEx = at<Pose['expr']>([[0, 'shock'], [B.loved - 1, 'grin'], [B.build, 'smug'], [B.sell, 'grin'], [B.apple, 'shock'], [B.apple + 14, 'grin']], f);
    const reading = f < B.build;
    out.push(actor('stevew', SW, {expr: swEx, armL: reading ? 'hold' : f >= B.sell && f < B.apple ? 'wave' : 'hip', armR: reading ? 'hold' : f >= B.build && f < B.sell ? 'point' : 'hang', look: 0.5,
      lean: loved && reading ? 5 : 0}, f, 10));
    out.push(actor('stevej', SJ, {expr: sjEx, armL: reading ? 'hold' : f >= B.sell && f < B.apple ? 'point' : 'hang', armR: f >= B.apple + 14 ? 'up' : 'hip', look: -0.5,
      lean: loved && reading ? -5 : 0}, f, 11));
    if (f >= B.sell - 22) {
      const door: V3 = D(3.95, 0, 1.6);
      const bro = walkIn(door, BUY.bro, B.sell - 22, B.sell - 4, f), pal = walkIn(door, BUY.pal, B.sell - 14, B.price - 2, f), kid = walkIn(door, BUY.kid, B.sell - 8, B.price + 4, f);
      const ex2 = at<Pose['expr']>([[0, 'smile'], [B.price, 'grin'], [B.apple, 'shock'], [B.apple + 10, 'laugh']], f);
      out.push(actor('bro', bro.p, {expr: ex2, walk: bro.w, armR: f < B.apple ? 'hold' : 'up', look: -0.7}, f, 2));
      out.push(actor('pal', pal.p, {expr: ex2, walk: pal.w, armL: f < B.apple ? 'hold' : 'up', look: -0.7}, f, 3));
      out.push(actor('kid', kid.p, {expr: ex2, walk: kid.w, armL: f >= B.apple ? 'up' : 'hold', armR: f >= B.apple ? 'up' : 'hang', look: -0.6}, f, 4));
    }
  }
  return out;
}

// ---------- the Short ----------
const rawActors = (f: number): {acts: Actor[]; hs: Head[]} => {
  if (EASED) easedArms('', 0);        // work the arms out first: doing it halfway through a frame would overwrite HEADS/WANTED/FRAME
  HEADS = []; WANTED = []; FRAME = f;
  const acts = actors(f, sectionAt(f, camAt(f))); return {acts, hs: HEADS}; };
/** the cast above just names the arm pose it wants; the kit's makeArms turns every switch into an 8-frame movement */
const easedArms = makeArms(DURATION, (f) => { EASED = false; rawActors(f); EASED = true; return WANTED; });
/** badly framed characters fade out with the kit's makeFades (never write your own: the copies flickered) */
const fade = makeFades(DURATION, camAt, (f) => rawActors(f).hs, captionAt(WORDS));
/** actors with their fades; actor() pushes exactly one head per actor, so the two lists line up */
const cast = (f: number): {acts: Actor[]; hs: Head[]} => {
  const {acts, hs} = rawActors(f), al = headKeys(hs).map(([k]) => fade(k, f));
  return {acts: acts.map((a, i) => ({...a, alpha: (a.alpha ?? 1) * al[i]})), hs: hs.filter((_, i) => al[i] >= 0.3)};
};
/** heads on screen at f (world centre + radius): film/scripts/toon_faces.mjs checks captions and edges with it */
export function heads(f: number): Head[] {
  return cast(f).hs;
}
export const PHREAK = {
  build: (e: Parameters<typeof buildWorld>[0]) => { W = buildWorld(e); return updateWorld; },
  frame: (f: number): FrameState => {
    const cam = camAt(f), sec = sectionAt(f, cam);
    const light = sec === 'vault' ? VAULT_LIGHT : sec === 'dorm' ? LIGHTS.interior : LIGHTS.golden;
    const shadowAt: V3 = sec === 'vault' ? V(0, 1, 0) : sec === 'dorm' ? D(0.5, 1, -1) : f >= FLY[0] + 10 && f < GLOBE_CUT ? [GLOBE[0] - 6, GLOBE[1], GLOBE[2]] : [0.5, 0.5, 1.2];
    return {cam, light, dof: lensFor(cam), actors: cast(f).acts, shadowAt};
  },
};
