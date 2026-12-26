// "move37": AlphaGo's move 37 against Lee Sedol, told as a cartoon (hall, corridor, simulation, hillside road).
// Every beat is timed from the narration's word timings (public/voice/move37.words.json): actions land 0-3 frames
// before their word. Layers: A story, B face, C body, D reactors, E props/FX, F living set, G foreground/parallax.
//
// ACTION TIMELINE (word -> action | reactor | FX | living set | foreground | camera)
// L0  "A machine sets one stone on a board"  placer lowers the black stone, click on "stone" | commentators gasp, pens fall | MOVE 37 tag on
//     the stone, camera lamps flash | clock sweeps, curtains sway | tripod legs and the banner pass the lens | frame 0 aimed at the placer, push to the stone macro
//     "and every expert calls it a blunder"  commentators' jaws drop, pens bounce | wide pull-back, banner GAME TWO | "Then it wins" Lee, calm, then banner tilt-up
// L1  "Seoul, March 2016. Lee Sedol, a Go legend, faces AlphaGo"  Lee sits straight | crowd leans forward | macro GAME TWO sign pulls back to the hall | lamps flash |
//     Lee close, placer close, board from Lee's side (pull_back_reveal)
// L2  "Humans have owned this game 2500 years"  wall of portraits | crowd murmurs (dots) | portraits flip to laptop screens on "Then a program" | moving_dissolve
// L3  "He already lost game one"  Lee worried | "cameras fill the room" tripod cameras swivel to Lee, flashes | Lee adjusts sleeves | orbit round the hall
// L4  "Move 37. The machine drops a black stone on the fifth line"  stone rises from the bowl, drops far from the fight | Lee blinks | follow_object, top-down
// L5  "Commentators wince. A typo... sneezed on the keyboard"  point at screen, sneeze puffs, mug spills coffee | push_in on the desk, monitor, keyboard
// L6  "Others joke ... beginner's move"  commentator raises a toy hat over the monitor | crowd laughs | foreground wipe (tripod) | desk wide
// L7  "Lee stares... leaves the room"  Lee stands and walks to the door | placer watches him go | tilt-up reveal, whip to the corridor, vending machine, fan
// L8  "Fifteen minutes... chair sits empty... clock ticking"  clock hands race | crowd checks watches | push_through toward the chair, orbit past clock
// L9  "He returns, sits, studies... calm as a cat on a sofa"  Lee walks in and sits | placer fidgets | cat on a sofa breathes | push_in
// L10 "Wait, why would a machine play a move that looks so wrong?"  HARD CUT to Lee frowning | commentators shrug | stone macro
// L11 "Because it is not wrong... ties the fight together... wins game two"  threads of light from the stone to far stones | Lee bows | pull_back_reveal
// L12 "Later, the team explains... one in ten thousand"  speed whip to the desk, odds tag rises from the stone | commentators stare, jaws open
// L13 "You see, it learned from millions..."  x-ray dive down through the board into the simulation: shelves of boards flicker, the ONE red ring on the
//     black stone, screen "1 IN 10,000" | xray_dive, orbit
// L14 "a driver who skips the famous highway"  whip to the road: taxi swerves off the highway into a back street | stuck drivers honk | laundry, birds | follow_object
// L15 "Human habit says play it safe. The simulations say that stone wins."  jam, honks, back street tally flips | driver waves | orbit
// L16 "Lee still loses 4-1. But in game four..."  hall again: series tally stones | Lee slaps a white stone down | placer's jaw drops | moving_dissolve
// L17 "One black stone sits on the fifth line, and the whole board bends around it"  red glow, the board warps toward the stone | placer and Lee react | push_in, held
import * as THREE from 'three';
import {Actor, FrameState, Light} from '../../toon/engine';
import {drawToon, Outfit, Pose, poseKey, arm} from '../../toon/cast';
import {aim, AimOpts, at, blinkAt, Cam, camFromKeys, CamKey, clamp, E, EaseName, idle, lerp, lerp3, ramp, talk, V3, walk} from '../../toon/motion';
import {LIGHTS} from '../../toon/lights';
import {ACCENT, BLACK, BY, bpos, buildWorld, CORR, LANE_X, ROADC, SIMC, SP, World} from './world';
import wordsJson from '../../../public/voice/move37.words.json';
import voiceJson from '../../../public/voice/move37.json';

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
const LS = (i: number) => LINES[i].startFrame;
export const DURATION = WORDS[WORDS.length - 1].f + Math.round((WORDS[WORDS.length - 1].e - WORDS[WORDS.length - 1].s) * 30) + 24;

// ---------- cast ----------
const CAST: Record<string, Outfit> = {
  lee: {shirt: '#1f2f66', shirt2: '#ffffff', pants: '#1a2250', hair: 'comb', hairCol: '#1c1816', tie: '#c8d4ff'},
  commA: {shirt: '#d9a21b', pants: '#3a3a48', glasses: true, headphones: '#2a2a30', hair: 'tuft', hairCol: '#3a2a20'},
  commB: {shirt: '#2a9d8f', pants: '#3a3a48', hair: 'curly', hairCol: '#6a3a22', size: 'big'},
  placer: {shirt: '#8c8c94', hood: '#8c8c94', pants: '#3a3a48', lanyard: '#d33a3a', beard: '#6a5a4a', hair: 'tuft', hairCol: '#3a2a20', size: 'teen'},
  cr0: {shirt: '#7a4fc2', pants: '#3a3a48', hair: 'curly', hairCol: '#2a2018'},
  cr1: {shirt: '#f08a24', pants: '#4a4a5a', hat: 'beanie', hatCol: '#2f8a4a'},
  cr2: {shirt: '#3aa655', pants: '#3a3a48', hair: 'side', hairCol: '#c8c8c8', glasses: true},
  cr3: {shirt: '#7a4fc2', shirt2: '#f4ecd8', pattern: 'stripes', pants: '#3a3a48', hair: 'tuft', hairCol: '#5a3a26'},
  cr4: {shirt: '#f08a24', pants: '#3a3a48', hair: 'comb', hairCol: '#1c1816', size: 'teen'},
  cr5: {shirt: '#3aa655', pants: '#4a3a5a', hat: 'flat', hatCol: '#7a4fc2'},
  driver: {shirt: '#f08a24', shirt2: '#5a4a3a', pattern: 'vest', pants: '#4a5a6a', hat: 'flat', hatCol: '#2f8a4a', moustache: true, hairCol: '#f0f0f0', size: 'big'},
};
type Size = 'kid' | 'teen' | 'adult' | 'big';
const PX = 2.25 / 1000;
const headOf = (size: Size = 'adult') => {
  const sc = size === 'kid' ? 0.74 : size === 'teen' ? 0.88 : 1, R = size === 'kid' ? 128 : 112;
  const py = 975 - (975 - (535 - 0.82 * R)) * sc;
  return {dy: (1000 - py) * PX - 2.25 * 0.025, r: R * 1.06 * sc * PX};
};
export type Head = {id: string; p: V3; r: number; moving?: boolean};
let HEADS: Head[] = [];
const actor = (id: string, p: V3, pose: Pose, f: number, seed: number, extra: Partial<Actor> = {}): Actor => {
  const i = idle(f, seed);
  const ps: Pose = {blink: blinkAt(f, seed), headTilt: i.headTilt, bob: i.bob, ...pose, lean: (pose.lean ?? 0) + i.tilt};
  const o = CAST[id.replace(/\d+$/, (m) => (id.startsWith('cr') ? m : ''))] ?? CAST[id];
  const h = headOf(o.size);
  HEADS.push({id, p: [p[0] + i.sway, p[1] + h.dy + (ps.bob ?? 0) * 2.25, p[2]], r: h.r, moving: (ps.walk ?? -1) >= 0});
  return {key: poseKey(id, ps), draw: (g) => drawToon(g, o, ps), x: p[0] + i.sway, y: p[1], z: p[2], ...extra};
};
const headAt = (p: V3, id: string): V3 => [p[0], p[1] + headOf(CAST[id].size).dy, p[2]];

// ---------- places ----------
const SIT = -0.13;
const SEAT_L: V3 = [-1.55, SIT, -0.05], SEAT_R: V3 = [1.55, SIT, -0.05];
const CA: V3 = [5.5, 0, -2.2], CB: V3 = [6.9, 0, -2.2];
const DOOR: V3 = [-4.5, 0, -1.7];
const CR: V3[] = [[-4.3, 0, 2.0], [-3.3, 0, 2.0], [-2.3, 0, 2.0], [-4.3, 0.5, 3.7], [-3.3, 0.5, 3.7], [-2.3, 0.5, 3.7]];
const LCW: V3 = [CORR[0] - 2.8, 0, -1.2];
const BP = bpos(BLACK.i, BLACK.j);
const BSTONE: V3 = [BP[0], BY + 0.018, BP[1]];
const D = (x: number, y: number, z: number): V3 => [ROADC[0] + x, y, ROADC[2] + z];

// ---------- the beats ----------
export const B = {
  stone: cue(0, 'stone'), every: cue(0, 'every'), blunder: cue(0, 'blunder'), then0: cue(0, 'then'), wins0: cue(0, 'wins'),
  seoul: cue(1, 'seoul'), lee1: cue(1, 'lee'), go: cue(1, 'go'), faces: cue(1, 'faces'), alpha: cue(1, 'alphago'),
  humans: cue(2, 'humans'), years: cue(2, 'years'), then2: cue(2, 'then'), winning: cue(2, 'winning'),
  he3: cue(3, 'he'), one3: cue(3, 'one'), now3: cue(3, 'now'), cameras: cue(3, 'cameras'), room3: cue(3, 'room'),
  move4: cue(4, 'move'), drops: cue(4, 'drops'), black4: cue(4, 'black'), stone4: cue(4, 'stone'), fifth: cue(4, 'fifth'), far: cue(4, 'far'), fighting: cue(4, 'fighting'),
  comm: cue(5, 'commentators'), wince: cue(5, 'wince'), typo: cue(5, 'typo'), maybe: cue(5, 'maybe'), sneezed: cue(5, 'sneezed'), keyboard: cue(5, 'keyboard'),
  others: cue(6, 'others'), joke: cue(6, 'joke'), beg: cue(6, 'beginner'), very: cue(6, 'very'), beg2: cue(6, 'beginner', 1),
  lee7: cue(7, 'lee'), stares: cue(7, 'stares'), stone7: cue(7, 'stone'), then7: cue(7, 'then'), leaves: cue(7, 'leaves'), about: cue(7, 'about'),
  away: cue(8, 'away'), chair: cue(8, 'chair'), empty: cue(8, 'empty'), clock: cue(8, 'clock'), ticking: cue(8, 'ticking'),
  returns: cue(9, 'returns'), sits: cue(9, 'sits'), studies: cue(9, 'studies'), still: cue(9, 'still'), calm: cue(9, 'calm'), cat: cue(9, 'cat'),
  wait: cue(10, 'wait'), why: cue(10, 'why'), machine10: cue(10, 'machine'), wrong10: cue(10, 'wrong'),
  because: cue(11, 'because'), many: cue(11, 'many'), lonely: cue(11, 'lonely'), ties: cue(11, 'ties'), together: cue(11, 'together'), wins11: cue(11, 'wins'), two11: cue(11, 'two'),
  later: cue(12, 'later'), team: cue(12, 'team'), rated: cue(12, 'rated'), human12: cue(12, 'human'), at12: cue(12, 'at'), odds: cue(12, '1'),
  you: cue(13, 'you'), see: cue(13, 'see'), learned: cue(13, 'learned'), millions: cue(13, 'millions'), but13: cue(13, 'but'), picks: cue(13, 'picks'),
  simulating: cue(13, 'simulating'), favoring: cue(13, 'favoring'), most: cue(13, 'most'),
  it14: cue(14, 'it'), driver: cue(14, 'driver'), skips: cue(14, 'skips'), famous: cue(14, 'famous'), after: cue(14, 'after'), testing: cue(14, 'testing'), back14: cue(14, 'back'), street: cue(14, 'street'),
  habit: cue(15, 'habit'), safe: cue(15, 'safe'), sims: cue(15, 'simulations'), say: cue(15, 'say', 1), stone15: cue(15, 'stone'), wins15: cue(15, 'wins'),
  lee16: cue(16, 'lee'), loses: cue(16, 'loses'), series: cue(16, 'series'), four1: cue(16, '4'), but16: cue(16, 'but'), game4: cue(16, 'four'), surprises: cue(16, 'surprises'), too: cue(16, 'too'),
  one17: cue(17, 'one'), sits17: cue(17, 'sits'), fifth17: cue(17, 'fifth'), whole: cue(17, 'whole'), bends: cue(17, 'bends'), around: cue(17, 'around'),
};
// section boundaries (where the camera is mid-whip and the haze hides the swap)
const CORR0 = B.about + 1, CORR1 = LS(8);
const SIM0 = B.see, SIM1 = LS(14) - 2, ROAD1 = LS(16);
type Section = 'hall' | 'corridor' | 'sim' | 'road';
const sectionAt = (f: number): Section => (f >= CORR0 && f < CORR1 ? 'corridor' : f >= SIM0 && f < SIM1 ? 'sim' : f >= SIM1 && f < ROAD1 ? 'road' : 'hall');

// ---------- the taxi (analogy) ----------
const TAXI_PATH = new THREE.CatmullRomCurve3([[36, 0, 6.0], [41, 0, 6.0], [44, 0, 6.0], [47, 0, 5.2], [LANE_X, 0, 3.0], [LANE_X, 0, 0.0], [LANE_X, 0, -4.0], [LANE_X, 0, -8.0]].map((p) => new THREE.Vector3(p[0], p[1], p[2])));
const T_ARR = B.street + 40;
function taxiAt(f: number): {p: V3; ry: number} {
  const u = clamp(ramp(f, B.it14 - 20, T_ARR) * 0.999);
  const a = TAXI_PATH.getPointAt(u), t = TAXI_PATH.getTangentAt(u);
  return {p: [a.x, 0, a.z], ry: Math.atan2(-t.z, t.x)};
}
const TXH = (f: number): V3 => headAt(taxiAt(f).p, 'driver');
const carPos = (k: number, f: number): V3 => {
  const lane = k % 4, slot = Math.floor(k / 4), z = [2.6, 4.3, 7.7, 9.4][lane], crawl = 0.014 * Math.min(f, B.habit) * (lane % 2 ? 0.7 : 1);
  return [ROADC[0] - 9 + slot * 5 + lane * 1.7 + crawl, 0, z];
};

// ---------- camera ----------
type Shot = {f: number; pos: V3; look: V3; fov: number; roll?: number; move?: number; ease?: EaseName; path?: V3[]; cut?: boolean;
  drift?: {pos?: V3; look?: V3; fov?: number; roll?: number; orbit?: number}};
const orbitAbout = (pos: V3, look: V3, deg: number): V3 => {
  const a = (deg * Math.PI) / 180, x = pos[0] - look[0], z = pos[2] - look[2];
  return [look[0] + x * Math.cos(a) + z * Math.sin(a), pos[1], look[2] - x * Math.sin(a) + z * Math.cos(a)];
};
const add3 = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const H = (p: V3, id: string, o: AimOpts) => aim(headAt(p, id), o);
const LEE_H = SEAT_L, PLC_H = SEAT_R;
const mid = (a: V3, b: V3, ia: string, ib: string): V3 => { const x = headAt(a, ia), y = headAt(b, ib); return [(x[0] + y[0]) / 2, (x[1] + y[1]) / 2, (x[2] + y[2]) / 2]; };
const COMM_MID = mid(CA, CB, 'commA', 'commB');
const STONE_LOOK: V3 = [BP[0], BY + 0.12, BP[1]];
const nearStone = (dx: number, dy: number, dz: number, fov = 30): Pick<Shot, 'pos' | 'look' | 'fov'> => ({pos: [BP[0] + dx * 1.7, BY + dy * 1.7, BP[1] + dz * 1.7], look: STONE_LOOK, fov});
const SHOTS: Shot[] = [
  // ---- L0 hook: frame 0 is the placer lowering the stone, tag MOVE 37 readable beside it ----
  {f: 0, ...H(SEAT_R, 'placer', {X: 700, Y: 560, R: 175, fov: 38, az: -24, el: 12, roll: -4}), move: 0, drift: {pos: [-0.05, 0, -0.1]}},
  {f: 20, ...nearStone(0.55, 0.5, 0.75, 34), roll: 3, move: 12, drift: {pos: [-0.12, 0.02, -0.1], roll: -2}},
  {f: 50, ...H(COMM_MID, 'commA', {X: 540, Y: 760, R: 120, fov: 40, az: 6, el: 3, roll: 2}), move: 10, drift: {pos: [0.2, 0, -0.1]}},
  {f: 94, pos: [1.6, 2.2, 7.2], look: [1.6, 1.3, -0.5], fov: 48, roll: -2, move: 12, drift: {pos: [-0.3, 0.1, -0.3], roll: 2}},
  {f: 116, ...H(LEE_H, 'lee', {X: 480, Y: 760, R: 190, fov: 38, az: 18, el: 0, roll: 3}), move: 10, drift: {pos: [0.05, 0, -0.1]}},
  // ---- L1 ----
  {f: 150, pos: [0, 4.4, 0.8], look: [0, 5.0, -2.2], fov: 30, roll: -2, move: 0, drift: {pos: [0.3, 0.1, 1.2], look: [0, -0.4, 0], roll: 3}},
  {f: 176, pos: [-0.8, 2.4, 7.4], look: [0.5, 1.2, 0], fov: 50, roll: 2, move: 10, drift: {pos: [0.5, 0, -0.3], roll: -2}},
  {f: 212, ...H(LEE_H, 'lee', {X: 540, Y: 740, R: 205, fov: 38, az: 14, el: 2, roll: -2}), move: 11, drift: {pos: [-0.05, 0.02, -0.1], roll: 2}},
  {f: 258, ...H(PLC_H, 'placer', {X: 540, Y: 800, R: 175, fov: 40, az: -22, el: 3, roll: 2}), move: 11, drift: {pos: [0.06, 0, -0.1]}},
  {f: 288, pos: [-1.3, 1.5, 1.2], look: [0.3, 0.8, -0.4], fov: 38, roll: -3, move: 11, drift: {pos: [0.4, 0, -0.1], roll: 2}},
  // ---- L2: portraits ----
  {f: 319, pos: [-1.2, 2.6, -1.8], look: [-2.2, 3.0, -7.5], fov: 44, roll: 2, move: 10, drift: {pos: [0.2, 0, -0.5], roll: -2}},
  {f: 372, pos: [-0.2, 3.0, -4.4], look: [-1.4, 3.0, -7.5], fov: 36, roll: -2, move: 11, drift: {pos: [-0.4, 0, -0.2], roll: 2}},
  {f: 404, ...H(CR[1], 'cr1', {X: 540, Y: 800, R: 160, fov: 40, az: 22, el: 2, roll: 2}), move: 10, drift: {pos: [0.1, 0, -0.1]}},
  {f: 436, pos: [-2.4, 3.4, -3.0], look: [-1.9, 3.1, -7.5], fov: 42, roll: -3, move: 10, drift: {pos: [0.3, 0, -0.2], roll: 2}},
  // ---- L3 ----
  {f: 470, ...H(LEE_H, 'lee', {X: 560, Y: 740, R: 215, fov: 38, az: -10, el: 2, roll: 2}), move: 10, drift: {pos: [-0.04, 0.02, -0.1], roll: -2}},
  {f: 518, pos: [2.2, 1.6, 7.0], look: [0.8, 1.4, 4.6], fov: 40, roll: -2, move: 11, drift: {pos: [-0.2, 0, -0.2], roll: 2}},
  {f: 556, ...H(LEE_H, 'lee', {X: 560, Y: 780, R: 130, fov: 42, az: 30, el: 2, roll: 3}), move: 10, drift: {pos: [0.1, 0, -0.1]}},
  {f: 584, pos: [4.6, 4.6, 6.8], look: [0, 1.0, 0.2], fov: 50, roll: -2, move: 11, drift: {pos: [-0.5, 0, -0.1], roll: 2}},
  // ---- L4: Move 37 ----
  {f: 604, ...H(SEAT_R, 'placer', {X: 650, Y: 620, R: 175, fov: 38, az: -30, el: 6, roll: -3}), move: 10, drift: {pos: [0.05, 0, -0.1]}},
  {f: 640, ...nearStone(0.8, 0.45, 0.5, 32), roll: 3, move: 12, drift: {pos: [-0.08, 0.02, -0.06]}},
  {f: 676, ...H(LEE_H, 'lee', {X: 500, Y: 740, R: 195, fov: 38, az: 16, el: 0, roll: -2}), move: 10, drift: {pos: [0.04, 0, -0.1]}},
  {f: 698, pos: [0.3, 3.2, 0.7], look: [0.1, BY, -0.15], fov: 34, roll: 3, move: 11, drift: {pos: [-0.3, 0, 0.1], roll: -2, orbit: 8}},
  // ---- L5: commentators ----
  {f: 742, ...H(COMM_MID, 'commA', {X: 540, Y: 740, R: 130, fov: 40, az: -4, el: 2, roll: -2}), move: 11, drift: {pos: [0.15, 0, -0.1], roll: 2}},
  {f: 782, pos: [6.0, 1.9, 0.6], look: [6.2, 1.55, -1.7], fov: 34, roll: 2, move: 10, drift: {pos: [0.1, 0, -0.1], roll: -2}},
  {f: 820, ...H(CB, 'commB', {X: 540, Y: 740, R: 190, fov: 38, az: -10, el: 2, roll: -2}), move: 11, drift: {pos: [0.05, 0, -0.1]}},
  {f: 856, pos: [5.0, 1.45, 0.0], look: [5.5, 0.95, -1.7], fov: 32, roll: 3, move: 10, drift: {pos: [0.1, 0, -0.06], roll: -2}},
  // ---- L6: jokes ----
  {f: 888, ...H(CA, 'commA', {X: 500, Y: 740, R: 200, fov: 38, az: 16, el: 2, roll: 2}), move: 10, drift: {pos: [-0.04, 0, -0.1]}},
  {f: 926, pos: [4.6, 2.0, 0.5], look: [6.1, 1.8, -1.9], fov: 36, roll: -3, move: 10, drift: {pos: [0.4, 0, -0.1], roll: 2}},
  {f: 956, ...H(CR[4], 'cr4', {X: 540, Y: 800, R: 150, fov: 40, az: -14, el: 2, roll: -2}), move: 10, drift: {pos: [0.06, 0, -0.1], roll: 2}},
  {f: 976, ...H(COMM_MID, 'commA', {X: 540, Y: 800, R: 105, fov: 44, az: -20, el: 6, roll: 2}), move: 10, drift: {pos: [0.2, 0, -0.1]}},
  // ---- L7: Lee leaves ----
  {f: 1000, ...H(LEE_H, 'lee', {X: 540, Y: 760, R: 235, fov: 36, az: 8, el: 0, roll: -2}), move: 10, drift: {pos: [0.04, 0, -0.1], roll: 2}},
  {f: 1020, ...nearStone(0.7, 0.4, 0.45, 28), roll: 2, move: 10, drift: {pos: [0.04, 0, -0.04]}},
  {f: 1034, pos: [-2.6, 0.4, 2.6], look: [-1.6, 0.6, 0.0], fov: 44, roll: 3, move: 8, drift: {pos: [0.3, 0.5, 0.2], look: [0, 0.7, 0], roll: -3}},
  {f: 1058, ...H(SEAT_R, 'placer', {X: 560, Y: 740, R: 175, fov: 40, az: -20, el: 3, roll: -2}), move: 9, drift: {pos: [0.04, 0, -0.1]}},
  {f: CORR0 - 6, ...H(LCW, 'lee', {X: 560, Y: 760, R: 185, fov: 40, az: 12, el: 3, roll: 2}), move: 9, ease: 'smooth', drift: {pos: [0.05, 0, -0.1]}},
  {f: B.about + 22, pos: [CORR[0] + 3.2, 1.3, 0.5], look: [CORR[0] + 3.4, 1.4, -2.0], fov: 38, roll: -3, move: 9, drift: {pos: [-0.5, 0, 0], roll: 2}},
  // ---- L8: empty chair ----
  {f: CORR1 - 4, pos: [2.5, 3.6, -4.6], look: [2.5, 3.7, -7.6], fov: 34, roll: 2, move: 9, ease: 'smooth', drift: {pos: [0.1, 0, -0.3], roll: -2}},
  {f: B.away + 8, pos: [-0.9, 1.5, 2.6], look: [-1.1, 1.0, -0.1], fov: 42, roll: -2, move: 11, drift: {pos: [0.2, 0, -0.5], roll: 2}},
  {f: B.chair - 4, ...H(CR[2], 'cr2', {X: 540, Y: 780, R: 150, fov: 40, az: 18, el: 2, roll: 2}), move: 10, drift: {pos: [0.05, 0, -0.1], roll: -2}},
  {f: B.clock - 8, pos: [-2.6, 1.3, 2.2], look: [1.5, 3.0, -6.5], fov: 44, roll: -3, move: 11, drift: {pos: [0.5, 0.1, 0], roll: 3}},
  // ---- L9: he returns ----
  {f: LS(9) - 2, pos: [-1.2, 1.4, 3.0], look: [-3.6, 1.2, -1.2], fov: 42, roll: 2, move: 10, drift: {pos: [0.4, 0, -0.2], roll: -2}},
  {f: B.sits - 6, ...H(LEE_H, 'lee', {X: 540, Y: 760, R: 215, fov: 38, az: 12, el: 2, roll: -2}), move: 10, drift: {pos: [-0.04, 0, -0.1]}},
  {f: B.studies - 4, pos: [-2.4, 1.6, 1.3], look: [0.1, 0.9, -0.3], fov: 38, roll: 3, move: 10, drift: {pos: [0.2, 0, -0.1], roll: -2}},
  {f: B.still - 4, ...nearStone(0.6, 0.35, 0.5, 28), roll: -2, move: 10, drift: {pos: [-0.06, 0, -0.04], roll: 2}},
  {f: B.calm - 2, pos: [-1.5, 1.1, -1.2], look: [-3.5, 0.75, -5.35], fov: 36, roll: 2, move: 10, drift: {pos: [-0.2, 0, -0.3], roll: -2}},
  // ---- L10: hard cut ----
  {f: LS(10), cut: true, ...H(LEE_H, 'lee', {X: 540, Y: 740, R: 245, fov: 36, az: 0, el: 0, roll: 0}), move: 0, drift: {pos: [0.03, 0, -0.1], roll: 2}},
  {f: B.why + 14, ...H(COMM_MID, 'commA', {X: 540, Y: 760, R: 130, fov: 40, az: 4, el: 2, roll: -2}), move: 10, drift: {pos: [0.2, 0, -0.1], roll: 2}},
  {f: B.wrong10 - 10, ...nearStone(0.75, 0.4, 0.5, 28), roll: 3, move: 10, drift: {pos: [-0.06, 0, -0.04], roll: -2}},
  // ---- L11: threads ----
  {f: LS(11) - 2, ...nearStone(0.5, 0.25, 0.4, 26), roll: -3, move: 10, drift: {pos: [0.06, 0.04, 0.0], roll: 2}},
  {f: B.many - 4, pos: [0.2, 2.5, 2.2], look: [0.1, 0.8, -0.1], fov: 40, roll: 2, move: 11, drift: {pos: [0.4, 0, -0.1], roll: -2}},
  {f: B.lonely + 4, pos: [1.5, 3.2, 1.6], look: [0, 0.8, -0.1], fov: 38, roll: -2, move: 11, drift: {pos: [-0.2, 0, -0.1], roll: 2, orbit: 14}},
  {f: B.wins11 - 14, ...H(LEE_H, 'lee', {X: 540, Y: 760, R: 205, fov: 38, az: 20, el: 4, roll: 2}), move: 10, drift: {pos: [0.04, 0, -0.1]}},
  {f: B.two11 - 18, pos: [1.0, 2.6, 7.6], look: [0.5, 1.3, 0], fov: 52, roll: -2, move: 11, drift: {pos: [-0.3, 0.1, -0.5], roll: 2}},
  // ---- L12: odds ----
  {f: LS(12), ...H(COMM_MID, 'commA', {X: 540, Y: 740, R: 140, fov: 40, az: -10, el: 2, roll: 3}), move: 8, ease: 'outHard', drift: {pos: [0.12, 0, -0.1], roll: -2}},
  {f: B.rated - 4, ...nearStone(0.7, 0.55, 0.55, 30), roll: 3, move: 10, drift: {pos: [-0.06, 0, -0.04], roll: -2}},
  {f: B.human12 + 8, ...H(CA, 'commA', {X: 540, Y: 760, R: 215, fov: 38, az: 12, el: 0, roll: -2}), move: 10, drift: {pos: [-0.04, 0, -0.1], roll: 2}},
  {f: B.odds - 6, pos: [BP[0] + 0.5, BY + 0.75, BP[1] + 0.55], look: [BP[0], BY + 0.5, BP[1]], fov: 28, roll: 2, move: 10, drift: {pos: [-0.04, 0, -0.04], roll: -2}},
  // ---- L13: x-ray dive into the simulation ----
  {f: B.see - 12, pos: [BP[0] + 0.1, BY + 0.9, BP[1] + 0.25], look: [BP[0], BY, BP[1]], fov: 48, roll: 0, move: 6, ease: 'smooth'},
  {f: B.see - 4, pos: [BP[0], SIMC[1] + 20, BP[1] + 0.4], look: [BP[0], SIMC[1] + 3, -4], fov: 62, roll: 0, move: 8, ease: 'smooth'},
  {f: B.see + 8, pos: [0.8, SIMC[1] + 3.6, 3.4], look: [0, SIMC[1] + 3.1, -4.6], fov: 46, roll: -2, move: 9, ease: 'out', drift: {pos: [0.3, 0.1, -0.2], roll: 2, orbit: 8}},
  {f: B.learned + 6, pos: [-3.6, SIMC[1] + 2.6, 2.0], look: [-1, SIMC[1] + 2.6, -8.5], fov: 50, roll: 3, move: 11, drift: {pos: [0.8, 0, 0], roll: -2}},
  {f: B.but13 - 4, pos: [0.5, SIMC[1] + 3.4, 0.2], look: [0, SIMC[1] + 3.2, -4.6], fov: 32, roll: -3, move: 11, drift: {pos: [-0.08, 0, 0], roll: 2}},
  {f: B.simulating - 6, pos: [3.4, SIMC[1] + 3.0, -2.8], look: [0.4, SIMC[1] + 3.2, -9.5], fov: 44, roll: 2, move: 11, drift: {pos: [-0.4, 0, 0], roll: -2, orbit: 16}},
  {f: B.favoring - 6, pos: [-2.0, SIMC[1] + 3.5, 0.8], look: [-4.4, SIMC[1] + 3.4, -3.8], fov: 40, roll: -2, move: 11, drift: {pos: [-0.2, 0, 0], roll: 3}},
  // ---- L14: the driver ----
  {f: SIM1 - 4, ...aim(TXH(B.it14 + 14), {X: 540, Y: 760, R: 175, fov: 40, az: 16, el: 3, roll: 2}), move: 9, ease: 'smooth', drift: {pos: [0.5, 0, -0.1]}},
  {f: B.skips - 6, pos: D(-15, 3.2, 14.5), look: D(-8, 4.5, 6.5), fov: 44, roll: -2, move: 11, drift: {pos: [1.5, 0, -0.5], roll: 2}},
  {f: B.after + 2, pos: D(-3, 2.4, 11.2), look: D(0.2, 0.9, 4.2), fov: 42, roll: 3, move: 10, drift: {pos: [3.2, 0, -0.2], look: [2.0, 0, -2.0], roll: -3}},
  {f: B.back14 - 4, pos: D(-1.0, 1.7, 5.6), look: D(2, 1.8, -7), fov: 40, roll: -2, move: 10, drift: {pos: [0.2, 0, -1.0], roll: 2}},
  // ---- L15: jam and wins ----
  {f: LS(15), pos: D(-7, 4.8, 15.2), look: D(0.5, 1.0, 6.5), fov: 44, roll: 2, move: 10, drift: {pos: [0.5, 0, -0.2], roll: -2, orbit: -14}},
  {f: B.habit + 14, ...aim(headAt(add3(carPos(1, 2250), [0, 0, 0]), 'cr0'), {X: 540, Y: 780, R: 160, fov: 40, az: 14, el: 4, roll: -2}), move: 10, drift: {pos: [0.05, 0, -0.1]}},
  {f: B.sims - 4, pos: D(LANE_X - ROADC[0] - 0.5, 2.0, 5.5), look: D(LANE_X - ROADC[0], 1.1, -7.0), fov: 42, roll: 2, move: 10, drift: {pos: [0.3, 0.1, -0.5], roll: -2}},
  {f: B.stone15 - 6, pos: D(LANE_X - ROADC[0] - 0.2, 3.4, 6.5), look: D(LANE_X - ROADC[0] - 0.1, 1.0, -7.0), fov: 44, roll: -2, move: 10, drift: {pos: [-0.3, 0.1, -0.4], roll: 2}},
  // ---- L16: loses 4-1 ----
  {f: ROAD1 - 6, ...H(LEE_H, 'lee', {X: 540, Y: 780, R: 185, fov: 40, az: 16, el: 3, roll: 2}), move: 9, ease: 'smooth', drift: {pos: [0.04, 0, -0.1], roll: -2}},
  {f: B.series - 8, pos: [0.4, 1.35, 2.1], look: [0.1, 0.75, 0.65], fov: 34, roll: -2, move: 10, drift: {pos: [-0.3, 0, -0.1], roll: 2}},
  {f: B.but16 - 4, ...H(LEE_H, 'lee', {X: 560, Y: 760, R: 205, fov: 38, az: -16, el: 2, roll: 2}), move: 10, drift: {pos: [0.04, 0, -0.1]}},
  {f: B.surprises - 8, pos: [-0.6, 1.5, 1.0], look: [-0.15, 0.85, 0.15], fov: 34, roll: 3, move: 10, drift: {pos: [0.1, 0, -0.1], roll: -2}},
  {f: B.surprises + 12, ...H(SEAT_R, 'placer', {X: 540, Y: 760, R: 225, fov: 38, az: -18, el: 0, roll: -2}), move: 9, drift: {pos: [0.04, 0, -0.1]}},
  // ---- L17: ending ----
  {f: LS(17), ...nearStone(0.65, 0.3, 0.4, 28), roll: 2, move: 10, drift: {pos: [-0.04, 0, -0.04], roll: -2}},
  {f: B.fifth17 - 4, pos: [1.6, 1.8, 1.6], look: [0.2, 0.8, -0.2], fov: 38, roll: -2, move: 10, drift: {pos: [0.1, 0, -0.1], roll: 2, orbit: 8}},
  {f: B.bends - 10, pos: [1.2, 2.5, 3.0], look: [0.15, 0.7, -0.2], fov: 36, roll: 2, move: 12, drift: {pos: [-0.12, 0.02, -0.12], roll: -1, orbit: 5}},
];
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
      const orb = d.orbit ?? (i % 2 ? 1 : -1) * Math.min(12, 0.22 * (dEnd - from));
      const fwd = lerp3([0, 0, 0], [s.look[0] - s.pos[0], s.look[1] - s.pos[1], s.look[2] - s.pos[2]], 0.03);
      K.push({f: dEnd, pos: add3(orbitAbout(s.pos, s.look, orb), d.pos ?? fwd), look: add3(s.look, d.look ?? [0, 0, 0]), fov: s.fov + (d.fov ?? -1.5), roll: (s.roll ?? 0) + (d.roll ?? 0), ease: 'smooth'});
    }
  });
  return K;
}
/** every camera key stays inside its set (the hall, corridor, simulation room and road are rooms/fields) */
const inside = (k: CamKey): CamKey => {
  const c = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
  if (k.look[1] < -30) return {...k, pos: [c(k.pos[0], -8, 8), c(k.pos[1], SIMC[1] + 0.4, SIMC[1] + 8), c(k.pos[2], -6, 9)]};
  if (k.look[0] < -25) return {...k, pos: [c(k.pos[0], CORR[0] - 7.5, CORR[0] + 7.5), c(k.pos[1], 0.4, 3.0), c(k.pos[2], -2.0, 2.2)]};
  if (k.look[0] > 25) return {...k, pos: [c(k.pos[0], 24, 80), c(k.pos[1], 0.5, 14), c(k.pos[2], -12, 17)]};
  if (k.pos[1] > -20) return {...k, pos: [c(k.pos[0], -4.7, 9.4), c(k.pos[1], 0.3, 7.2), c(k.pos[2], -7.4, 8.2)]};
  return k;
};
const KEYS = keysFrom(SHOTS, DURATION).map(inside);
KEYS.forEach((k, i) => { if (i && k.f < KEYS[i - 1].f) throw new Error(`camera keys out of order at frame ${k.f} (a shot starts before the previous move lands)`); });
const KICKS = [{f: B.stone + 2, a: 0.8}, {f: B.stone4 - 2, a: 0.7}, {f: B.surprises + 2, a: 0.9}, {f: B.sims, a: 0.4}, {f: B.bends, a: 0.6}, {f: B.rated, a: 0.4}];
export function camAt(f: number): Cam { return camFromKeys(KEYS, f, {kicks: KICKS}); }

// ---------- light ----------
const LIGHT: Record<Section, Light> = {hall: LIGHTS.stage, corridor: LIGHTS.interior, sim: LIGHTS.night, road: LIGHTS.golden};

// ---------- world animation ----------
let W: World | null = null;
const hash = (n: number) => { const s = Math.sin(n * 12.9898 + 4.1414) * 43758.5453; return s - Math.floor(s); };
const dispAt = (x: number, z: number, w: number): [number, number, number] => {
  const dx = x - BSTONE[0], dz = z - BSTONE[2], r2 = dx * dx + dz * dz, g = Math.exp(-r2 / 0.16) * w;
  const pull = Math.exp(-r2 / 0.4) * w * 0.3;
  return [x - dx * pull, -0.26 * g, z - dz * pull];
};
function ringGeo(center: THREE.Vector3, cam: Cam, rx: number, ry: number, p: number) {
  const fwd = new THREE.Vector3(cam.pos[0] - center.x, cam.pos[1] - center.y, cam.pos[2] - center.z).normalize();
  const right = new THREE.Vector3(0, 1, 0).cross(fwd).normalize(), up = fwd.clone().cross(right).normalize();
  const pts: THREE.Vector3[] = [], n = 48, a0 = 2.2, span = Math.PI * 2 * 1.08 * p;
  for (let i = 0; i <= n; i++) {
    const a = a0 + span * (i / n), w = 1 + 0.06 * Math.sin(a * 3 + 1) + 0.08 * (i / n);
    pts.push(center.clone().addScaledVector(right, Math.cos(a) * rx * w).addScaledVector(up, Math.sin(a) * ry * w).addScaledVector(fwd, 0.1));
  }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 64, 0.016, 6, false);
}
const arc = (a: V3, b: V3, t: number, h: number): V3 => { const p = lerp3(a, b, t); return [p[0], p[1] + h * Math.sin(t * Math.PI), p[2]]; };
const HAND_START: V3 = [1.18, 0.98, -0.12];

function updateWorld(f: number) {
  const w = W as World, cam = camAt(f), camV = new THREE.Vector3(...cam.pos), sec = sectionAt(f);
  // ---------------- hall ----------------
  // the black stone: placed in the hook, lifted away at the end of line 0, then dropped again for "Move 37"
  const w0 = ramp(f, 0, B.stone - 2), w1 = E.smooth(ramp(f, B.drops, B.stone4 - 3));
  let bs: V3 = BSTONE, bsScale = 1;
  if (f < B.then0 + 8) { bs = arc(HAND_START, BSTONE, E.smooth(w0), 0.22); bsScale = 1 - E.smooth(ramp(f, B.wins0 + 4, B.wins0 + 14)); }
  else if (f < B.drops) { bs = [1.25, 0.95, -0.15]; bsScale = E.out(ramp(f, B.move4 + 6, B.move4 + 20)); }
  else { bs = arc([1.25, 0.95, -0.15], BSTONE, w1, 0.3); bsScale = 1; }
  if (f >= B.then0 + 8 && f < B.move4 + 4) bsScale = 0;
  w.black.visible = bsScale > 0.02 && sec === 'hall';
  const warp = E.smooth(ramp(f, B.bends - 8, B.around + 14));
  const bd = warp > 0 ? dispAt(BSTONE[0], BSTONE[2], warp) : [BSTONE[0], 0, BSTONE[2]];
  const landed = f >= B.stone4 - 2 || f < B.then0 + 8;
  w.black.position.set(landed && bs === BSTONE ? bd[0] : bs[0], (landed && bs === BSTONE ? BSTONE[1] + bd[1] : bs[1]), landed && bs === BSTONE ? bd[2] : bs[2]);
  w.black.scale.setScalar(Math.max(0.001, bsScale));
  w.tag.rotation.z = 0.05 * Math.sin(f * 0.12); w.tag.lookAt(camV); w.tag.rotateY(0);
  // board warp (the ending): vertices pulled toward and down at the stone, stones follow
  const pa = w.boardGeo.attributes.position, base = w.boardBase;
  if (warp > 0 || w.boardGeo.userData.warped) {
    for (let i = 0; i < pa.count; i++) { const [nx, dy, nz] = dispAt(base[i * 3], base[i * 3 + 2], warp); pa.setXYZ(i, nx, base[i * 3 + 1] + dy, nz); }
    pa.needsUpdate = true; w.boardGeo.computeVertexNormals(); w.boardGeo.userData.warped = warp > 0;
  }
  w.stones.forEach((s) => { const [x, z] = bpos(s.i, s.j), [nx, dy, nz] = dispAt(x, z, warp); s.mesh.position.set(nx, BY + 0.018 + dy, nz); s.mesh.visible = sec === 'hall'; });
  w.glow.visible = warp > 0.02 && sec === 'hall';
  w.glow.position.set(bd[0], BY + 0.03 + bd[1], bd[2]); w.glow.scale.setScalar(1 + 0.4 * Math.sin(f * 0.2) + warp * 1.4); (w.glow.material as THREE.MeshBasicMaterial).opacity = 0.32 * warp;
  // threads of light: black stone -> far-off stones ("ties the fight together")
  const far = w.stones.filter((s) => Math.hypot(s.i - BLACK.i, s.j - BLACK.j) > 5);
  w.threads.forEach((t, k) => {
    const s = far[(k * 2) % Math.max(1, far.length)], g = ramp(f, B.ties - 6 + k * 4, B.ties + 14 + k * 4) * (1 - ramp(f, B.two11 + 6, B.two11 + 24));
    t.visible = !!s && g > 0.02;
    if (!s || !t.visible) return;
    const a = new THREE.Vector3(BSTONE[0], BY + 0.06, BSTONE[2]), [sx, z] = bpos(s.i, s.j), b = new THREE.Vector3(sx, BY + 0.06, z), d = b.clone().sub(a), len = d.length() * E.smooth(g);
    t.position.copy(a).addScaledVector(d.normalize(), len / 2); t.scale.set(1 + 0.5 * Math.sin(f * 0.3 + k), Math.max(0.001, len), 1);
    t.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d);
  });
  // odds tag rises from the stone on "one in ten thousand"
  const ot = ramp(f, B.rated, B.human12 + 10);
  w.odds.visible = sec === 'hall' && f >= B.rated && f < B.see - 2;
  w.odds.position.set(BSTONE[0], BY + 0.28 + 0.2 * E.out(ot) + 0.01 * Math.sin(f * 0.15), BSTONE[2] + 0.1); w.odds.scale.setScalar(Math.max(0.001, E.out(ot) * (1 + 0.5 * ramp(f, B.odds - 2, B.odds + 12)))); w.odds.lookAt(camV);
  // Lee's white stone slaps down (game four)
  const ws = ramp(f, B.surprises - 8, B.surprises + 1), wp = bpos(8, 10);
  w.white.visible = sec === 'hall' && f >= B.surprises - 8;
  w.white.position.set(...arc([-1.05, 0.95, 0.05], [wp[0], BY + 0.018, wp[1]], E.in(ws) * 0.5 + ws * 0.5, 0.25));
  // series tally on the table edge
  w.score.forEach((m, k) => { const t = ramp(f, B.loses + k * 6 - 4, B.loses + k * 6 + 6); m.visible = sec === 'hall' && f >= B.loses - 4 && f < B.surprises + 20; m.position.set(-0.9 + k * 0.45, 0.68 + 0.4 * (1 - E.out(t)), 0.58); m.scale.set(2 * E.out(t) + 0.01, E.out(t) + 0.01, 2 * E.out(t) + 0.01); });
  // pens drop, coffee spills, sneeze puffs, the toy hat
  w.pens.forEach((p, k) => { const t0 = 46 + k * 4, t = (f - t0) / 30, x = CA[0] + 0.5 + k * 0.5, y = 1.1 - 4.9 * t * t;
    p.visible = f >= t0 && sec === 'hall'; p.position.set(x, Math.max(0.03 + 0.04 * Math.abs(Math.sin(Math.max(0, t - 0.45) * 8)) * Math.exp(-(t - 0.45) * 3) * (t > 0.45 ? 1 : 0), y), -1.0 + k * 0.1); p.rotation.set(t * 5, 0, t * 3 + k); });
  w.coffee.forEach((c, k) => { const t0 = B.keyboard - 4 + k * 1.5, t = (f - t0) / 30, y = 1.15 + 1.6 * t - 4.9 * t * t;
    c.visible = f >= t0 && f < t0 + 40 && sec === 'hall'; c.position.set(CB[0] - 0.3 - t * (1.2 + 0.2 * k), Math.max(0.9, y), -1.7 + 0.08 * (k - 4)); c.scale.setScalar(1 - 0.7 * ramp(f, t0 + 20, t0 + 40)); });
  w.puffs.forEach((p, k) => { const t0 = B.sneezed - 2 + k * 3, t = ramp(f, t0, t0 + 22);
    p.visible = f >= t0 && f < t0 + 24 && sec === 'hall'; p.position.set(CB[0] - 0.3 - t * 1.0, 1.55 - t * 0.5, -1.9 + 0.1 * k); p.scale.setScalar(Math.sin(t * Math.PI) * 1.5 + 0.01); });
  const ht = ramp(f, B.beg - 6, B.beg + 14);
  w.hat.visible = sec === 'hall' && f >= B.beg - 6 && f < B.lee7 + 2;
  w.hat.position.set(...lerp3([CA[0] - 0.15, 1.45, CA[2] + 0.05], [6.2, 2.08, -1.7], E.smooth(ht))); w.hat.rotation.z = 0.2 * Math.sin(f * 0.25) * (1 - ht * 0.6); w.hat.scale.setScalar(Math.max(0.001, 1 - E.smooth(ramp(f, B.lee7 - 6, B.lee7 + 2))));
  // cameras swivel toward Lee; their lamps flash
  const sw = E.smooth(ramp(f, B.cameras - 4, B.cameras + 24));
  w.cams.forEach((g, k) => { const toLee = Math.atan2(SEAT_L[0] - g.position.x, SEAT_L[2] - g.position.z); g.rotation.y = lerp(g.userData.base as number, toLee, sw) + 0.05 * Math.sin(f * 0.04 + k); });
  w.flash.forEach((m, k) => { const per = f > B.cameras ? 34 : 70, on = (f + k * 11) % per < 2 && (f > B.stone - 10); (m.material as THREE.MeshToonMaterial).emissiveIntensity = on ? 3 : 0.2; });
  // clock + curtains + panels
  const race = 18 * E.smooth(ramp(f, CORR1, B.ticking + 10)) * 360, base2 = f * 0.2 + race;
  w.clock.sec.rotation.z = -(base2 * Math.PI) / 180; w.clock.min.rotation.z = -(base2 / 60 * Math.PI) / 180; w.clock.hour.rotation.z = -(base2 / 720 * Math.PI) / 180;
  w.curtains.forEach((c, k) => { const p2 = c.geometry.attributes.position, b0 = c.userData.base as Float32Array;
    for (let i = 0; i < p2.count; i++) p2.setZ(i, Math.sin(f * 0.08 + b0[i * 3] * 4 + b0[i * 3 + 1] * 0.8 + k * 2) * 0.12 * (0.4 + (3.5 - b0[i * 3 + 1]) * 0.05)); p2.needsUpdate = true; });
  w.panels.forEach((g, i) => { g.rotation.y = Math.PI * E.smooth(ramp(f, B.then2 + (i % 4) * 3 + Math.floor(i / 4) * 5, B.then2 + 22 + (i % 4) * 3 + Math.floor(i / 4) * 5)); });
  w.swirl.forEach((m, k) => { const on = (f >= B.humans + 40 && f < B.winning + 20) || (f >= B.stone4 + 40 && f < B.stone4 + 90); m.visible = on && sec === 'hall'; const c = CR[k % 6];
    m.position.set(c[0] + 0.5 + (k % 2) * 0.12, c[1] + 1.9 + 0.05 * Math.sin(f * 0.2 + k) + 0.12 * ((f / 14 + k * 0.5) % 1), c[2]); m.scale.setScalar(0.8 + 0.3 * Math.sin(f * 0.3 + k)); });
  w.cat.scale.set(1 + 0.03 * Math.sin(f * 0.1), 1 + 0.05 * Math.sin(f * 0.1), 1);
  // ---------------- corridor ----------------
  w.fan.rotation.y = f * 0.25;
  const fl = Math.sin(f * 0.9) * Math.sin(f * 0.37) > 0.55 ? 0.25 : 0.7; w.vend.emissiveIntensity = fl; (w.vendGlow.material as THREE.MeshBasicMaterial).opacity = fl * 0.2;
  w.plant.rotation.z = 0.02 * Math.sin(f * 0.07);
  // ---------------- simulation ----------------
  w.sboards.forEach((b, i) => { const st = Math.floor((f + i * 5) / 5);
    b.stones.forEach((m, k) => { const hh = hash(st * 1.7 + i * 7.3 + k * 3.1); m.visible = hh > 0.35; m.position.set((hash(st + k * 5 + i) - 0.5) * 0.9, (hash(st * 2 + k * 9 + i) - 0.5) * 0.9, 0.06); });
    (b.panel.material as THREE.MeshToonMaterial).emissiveIntensity = 0.35 + 0.5 * hash(Math.floor((f + i * 3) / 7) + i); });
  w.simBlack.scale.setScalar(1 + 0.05 * Math.sin(f * 0.25)); w.simHero.rotation.y = 0.05 * Math.sin(f * 0.04);
  const ringOn = f >= B.see + 2 && f < B.most + 24 && sec === 'sim';
  w.ring.visible = ringOn;
  if (ringOn) {
    const sk = 3.3 / 1.62, c = new THREE.Vector3(SIMC[0] + BP[0] * sk * 1 + 0, SIMC[1] + 3.2 - BP[1] * sk, SIMC[2] - 4.6 + 0.1);
    w.ring.geometry.dispose(); w.ring.geometry = ringGeo(c, cam, 0.27, 0.22, clamp((f - (B.see + 2)) / 14)); (w.ring.material as THREE.MeshBasicMaterial).opacity = 1 - ramp(f, B.most + 8, B.most + 24);
  }
  // ---------------- road ----------------
  w.cars.forEach((g, k) => { const p = carPos(k, f); g.position.set(...p); });
  const tx = taxiAt(f); w.taxi.position.set(...tx.p); w.taxi.rotation.y = tx.ry;
  w.laundry.forEach((c, k) => { const p2 = c.geometry.attributes.position, b0 = c.userData.base as Float32Array;
    for (let i = 0; i < p2.count; i++) p2.setZ(i, b0[i * 3 + 2] + Math.sin(f * 0.25 + b0[i * 3 + 1] * 5 + k * 1.3) * 0.08 * (0.5 - b0[i * 3 + 1])); p2.needsUpdate = true; });
  w.birds.forEach((b, k) => { const a = f * 0.02 + k * 1.1, r = 9 + k * 1.5; b.position.set(ROADC[0] + 6 + Math.cos(a) * r, 9 + k * 0.6 + Math.sin(a * 2) * 0.5, -6 + Math.sin(a) * r * 0.5); b.rotation.y = -a - Math.PI / 2;
    (b.getObjectByName('wL') as THREE.Object3D).rotation.x = 0.7 * Math.sin(f * 0.5 + k); (b.getObjectByName('wR') as THREE.Object3D).rotation.x = -0.7 * Math.sin(f * 0.5 + k); });
  w.honks.forEach((h, k) => { const cyc = 26, t = ((f - B.habit - k * 5) % cyc + cyc) % cyc, on = f >= B.habit - 8 && f < B.sims + 10 && t < 14, cp = carPos([0, 3, 1, 2, 5, 6][k], f);
    h.visible = on && sec === 'road'; h.position.set(cp[0] + 0.5, 1.9 + 0.3 * E.out(t / 14), cp[2]); h.scale.setScalar(Math.sin(clamp(t / 14) * Math.PI) * 1.1 + 0.01); h.rotation.y = f * 0.2 + k; });
  w.tally.scale.setScalar(1 + 0.25 * Math.sin(ramp(f, B.wins15 - 4, B.wins15 + 10) * Math.PI)); w.tallyFace.material = f >= B.wins15 - 2 ? w.tallyB : w.tallyA;
}

// ---------- actors ----------
const walkTo = (from: V3, to: V3, f0: number, f1: number, f: number): {p: V3; w: number} => {
  const t = E.smooth(ramp(f, f0, f1)), moving = f > f0 && f < f1;
  const seg = Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]);
  return {p: lerp3(from, to, t), w: moving ? walk(f, f0, 2.2, 0.55, t * seg).phase : -1};
};
function actors(f: number, sec: Section): Actor[] {
  const out: Actor[] = [];
  if (sec === 'hall') {
    // Lee: sits straight, adjusts his sleeves, stands and walks out, returns, sits, frowns, bows, slaps a stone
    const away = f >= 1076 && f < 1240;
    if (!away) {
      const walkOut = walkTo(SEAT_L, DOOR, 1046, 1076, f), walkIn = walkTo(DOOR, SEAT_L, 1240, 1272, f);
      const standing = f >= 1030 && f < 1272 ? 1 : 0;
      const sitY = SIT * (1 - E.smooth(ramp(f, 1030, 1046)) * (f < 1100 ? 1 : 0) + (f >= 1262 ? 0 : 0));
      let p: V3 = SEAT_L, wk = -1;
      if (f >= 1046 && f < 1100) { p = walkOut.p; wk = walkOut.w; } else if (f >= 1240) { p = walkIn.p; wk = walkIn.w; }
      const y = f < 1046 ? sitY : f < 1100 ? 0 : f < 1262 ? 0 : SIT * E.smooth(ramp(f, 1262, 1280));
      p = [p[0], y, p[2]]; void standing;
      const ex = at<Pose['expr']>([[0, 'neutral'], [B.he3, 'worried'], [B.now3, 'deadpan'], [B.move4 + 20, 'neutral'], [B.fifth, 'shock'], [B.fighting, 'neutral'], [B.stares, 'think'], [1240, 'deadpan'], [B.studies, 'think'], [B.calm, 'neutral'],
        [LS(10), 'worried'], [B.because + 12, 'think'], [B.wins11 - 14, 'neutral'], [B.later, 'deadpan'], [B.lee16, 'worried'], [B.but16, 'sly'], [B.surprises, 'grin'], [B.too, 'sly'], [LS(17), 'think']], f);
      const blink = f >= B.black4 - 4 && f < B.black4 + 40 ? Math.max(blinkAt(f, 3), 0.9 * Math.max(0, Math.sin((f - B.black4 + 4) * 0.45) ** 8)) : blinkAt(f, 3);
      const L = f >= 1030 && f < 1100 ? arm('L', [[0, 'hold'], [1030, 'hip'], [1046, 'hang']], f) : arm('L', [[0, 'hold'], [B.surprises - 10, 'up'], [B.surprises + 12, 'hold']], f);
      const R = f >= 1030 && f < 1100 ? arm('R', [[0, 'hold'], [1030, 'hang']], f) : arm('R', [[0, 'hold'], [B.cameras + 6, 'cross'], [B.cameras + 40, 'hold'], [B.surprises - 12, 'up'], [B.surprises + 8, 'hold']], f);
      out.push(actor('lee', p, {expr: ex, ...L, ...R, walk: wk, blink, look: f >= B.fifth && f < B.fighting + 10 ? 0.7 : 0.35, lean: f >= B.wins11 - 14 && f < B.two11 + 8 ? 7 : f >= B.sits ? 3 : 0,
        headTilt: f >= B.wins11 - 14 && f < B.two11 + 8 ? 14 : undefined}, f, 3, {alpha: f >= 1066 && f < 1100 ? 1 - ramp(f, 1066, 1076) : f >= 1240 && f < 1250 ? ramp(f, 1240, 1250) : 1}));
    }
    // the placer: lowers the stone, nervous, watches Lee go, fidgets, jaw drops
    const pex = at<Pose['expr']>([[0, 'worried'], [B.stone + 4, 'neutral'], [B.every, 'worried'], [B.alpha, 'neutral'], [B.move4, 'worried'], [B.stone4 + 10, 'neutral'], [B.leaves, 'worried'], [B.returns, 'worried'], [B.bends - 20, 'deadpan'],
      [B.surprises + 2, 'shock'], [B.bends, 'shock']], f);
    const fid = f >= B.studies && f < B.because ? 'hip' : 'hold';
    out.push(actor('placer', SEAT_R, {expr: pex, ...arm('L', [[0, 'hold'], [4, 'point'], [B.stone + 6, 'hold'], [B.move4 + 8, 'point'], [B.stone4 + 4, 'hold']], f),
      ...(f >= B.studies && f < B.because ? {armR: 'hold' as const, armR2: 'hip' as const, mixR: 0.5 + 0.5 * Math.sin(f * 0.17)} : arm('R', [[0, 'hold'], [B.surprises + 2, 'up']], f)),
      look: f >= B.stares && f < LS(8) + 10 ? -0.9 : 0.1, lean: f >= B.studies && f < B.because ? 4 * Math.sin(f * 0.13) : 0, blink: blinkAt(f, 4), talk: 0}, f, 4));
    void fid;
    // commentators: gasp, wince, sneeze, spill, joke, shrug, stare
    const aex = at<Pose['expr']>([[0, 'smug'], [B.stone + 8, 'shock'], [B.every + 10, 'shock'], [B.wins0, 'worried'], [B.comm, 'smug'], [B.wince, 'worried'], [B.typo, 'smug'], [B.others, 'laugh'], [B.beg + 12, 'smug'], [B.lee7 + 10, 'deadpan'],
      [B.wait + 20, 'neutral'], [B.why, 'worried'], [B.later, 'neutral'], [B.rated, 'shock'], [B.you, 'neutral']], f);
    const bex = at<Pose['expr']>([[0, 'smug'], [B.stone + 8, 'shock'], [B.every + 10, 'shock'], [B.wins0, 'worried'], [B.comm, 'smug'], [B.wince, 'worried'], [B.typo, 'laugh'], [B.sneezed + 4, 'shock'], [B.keyboard + 10, 'worried'],
      [B.others, 'laugh'], [B.beg + 12, 'smug'], [B.lee7 + 10, 'deadpan'], [B.wait + 20, 'neutral'], [B.why, 'worried'], [B.later, 'neutral'], [B.rated, 'shock'], [B.you, 'neutral']], f);
    out.push(actor('commA', CA, {expr: aex, ...arm('L', [[0, 'hold'], [B.beg - 8, 'up'], [B.lee7 - 4, 'hold'], [B.rated - 2, 'hold']], f),
      ...arm('R', [[0, 'hold'], [B.typo - 2, 'point'], [B.maybe, 'hold'], [B.machine10, 'shrug'], [B.wrong10 + 14, 'hold']], f), talk: talk(f, B.comm, B.beg2), lean: f >= B.wince && f < B.wince + 30 ? -5 : 0, look: -0.3, blink: blinkAt(f, 5)}, f, 5));
    out.push(actor('commB', CB, {expr: bex, props: ['mug'], propHand: 'R', ...arm('R', [[0, 'hold']], f), ...arm('L', [[0, 'hold'], [B.sneezed - 4, 'mouth'], [B.sneezed + 18, 'hold'], [B.machine10, 'shrug'], [B.wrong10 + 14, 'hold']], f),
      lean: f >= B.sneezed && f < B.sneezed + 14 ? -6 : f >= B.keyboard - 2 && f < B.keyboard + 16 ? 5 : 0, talk: talk(f, B.maybe, B.keyboard), look: 0.3, blink: blinkAt(f, 6)}, f, 6));
    // the crowd leans in, murmurs, laughs, checks watches
    CR.forEach((p, k) => {
      const lean = f >= LS(1) && f < LS(2) ? 8 : f >= LS(4) ? 3 : 0, laugh = f >= B.very - 8 && f < B.lee7 - 4, watch = f >= B.chair - 6 && f < B.returns;
      const phone = k === 1 || k === 4;
      const ex = laugh ? 'laugh' : watch ? 'bored' : f >= B.humans + 40 && f < B.winning + 20 ? 'worried' : f >= B.stone + 8 && f < B.wins0 + 20 ? 'shock' : f >= B.lee16 && f < B.too ? 'worried' : f >= B.surprises + 4 ? 'shock' : 'smile';
      out.push(actor(`cr${k}`, p, {expr: ex as Pose['expr'], ...(phone ? {armL: 'ear' as const, props: ['phone'] as ('phone')[]} : arm('L', [[0, 'hang'], [B.chair - 6, 'hold'], [B.returns, 'hang']], f)),
        ...(phone ? {armR: 'hang' as const} : arm('R', [[0, 'hang'], [B.very - 8, 'cross'], [B.lee7 - 4, 'hang']], f)), lean: lean + (laugh ? 6 * Math.sin(f * 0.4 + k) : 0), look: -0.2 + (k % 3) * 0.2, talk: f >= B.humans + 40 && f < B.winning + 20 ? talk(f + k * 5, 0, 99999) * 0.6 : 0, blink: blinkAt(f, 10 + k)}, f, 10 + k));
    });
  } else if (sec === 'corridor') {
    out.push(actor('lee', LCW, {expr: at<Pose['expr']>([[0, 'think'], [B.about + 20, 'worried']], f), armL: 'hip', armR: 'hip', look: 0.7, lean: 2 * Math.sin(f * 0.07), walk: -1, blink: blinkAt(f, 3)}, f, 3));
  } else if (sec === 'road') {
    const tx = taxiAt(f);
    const swerve = f >= B.after && f < T_ARR;
    out.push(actor('driver', [tx.p[0], 0.0, tx.p[2]], {expr: at<Pose['expr']>([[0, 'grin'], [B.skips, 'smug'], [B.testing, 'sly'], [B.habit, 'smile'], [B.sims, 'grin']], f),
      ...arm('R', [[0, 'hold'], [B.sims + 2, 'wave']], f), ...arm('L', [[0, 'hold'], [B.after - 4, 'point'], [B.back14 + 6, 'hold']], f), look: swerve ? 0.7 : 0.2, lean: swerve ? -5 : 0, talk: talk(f, B.it14, B.street), blink: blinkAt(f, 7)}, f, 7, {order: 2}));
    // stuck drivers honk
    ([[1, 'cr0'], [2, 'cr3']] as [number, string][]).forEach(([ci, id], n) => { const cp = carPos(ci, f);
      out.push(actor(id, [cp[0], 0, cp[2]], {expr: f >= B.habit - 10 ? 'angry' : 'neutral', armL: 'up', armR: n ? 'hold' : 'up', armR2: 'up', mixR: 0, look: -0.3, lean: f >= B.habit - 10 ? 4 * Math.sin(f * 0.5 + n) : 0, blink: blinkAt(f, 20 + n)}, f, 20 + n)); });
    // back-street pedestrians
    const pa = walkTo([LANE_X - 0.7, 0, -11], [LANE_X - 0.7, 0, -4.5], B.after, B.sims + 20, f), pb = walkTo([LANE_X + 0.8, 0, -3.0], [LANE_X + 0.8, 0, -9.5], B.back14, B.stone15 + 20, f);
    out.push(actor('cr2', pa.p, {expr: 'smile', walk: pa.w, armL: 'hold', look: 0.5}, f, 22, {alpha: ramp(f, B.after, B.after + 12)}));
    out.push(actor('cr5', pb.p, {expr: 'neutral', walk: pb.w, look: -0.5}, f, 23, {alpha: ramp(f, B.back14, B.back14 + 12)}));
  }
  return out;
}

// ---------- the Short ----------
const lensFor = (c: Cam): {focus: number; cinf: number} => {
  const d = Math.hypot(c.pos[0] - c.look[0], c.pos[1] - c.look[1], c.pos[2] - c.look[2]);
  return {focus: d, cinf: c.fov <= 34 ? 12 : c.fov <= 41 ? 7 : 0};
};
/** heads on screen at f (world centre + radius): film/scripts/toon_faces.mjs checks captions and edges with it */
export function heads(f: number): Head[] { return withAlpha(f).hs; }
// ---------- automatic fades: a face that would be cropped, under a caption or oversized fades out (never pops) ----------
const capChunks: {text: string; f0: number}[] = [];
for (let i = 0; i < WORDS.length; i++) {
  const a = WORDS[i].w.replace(/^"|"$/g, ''), b = WORDS[i + 1]?.w.replace(/^"|"$/g, '');
  if (b && !/[.,!?]$/.test(a) && (a.length <= 4 || b.length <= 3) && (a + b).length <= 12) { capChunks.push({text: `${a} ${b}`, f0: WORDS[i].f}); i++; } else capChunks.push({text: a, f0: WORDS[i].f});
}
const captionAt = (f: number): string | null => { const i = capChunks.findIndex((c, k) => f >= c.f0 && (k === capChunks.length - 1 || f < capChunks[k + 1].f0)); return i < 0 ? null : capChunks[i].text.replace(/[.,!?]+$/g, ''); };
const PC = new THREE.PerspectiveCamera(40, 1080 / 1920, 0.05, 2500);
function badAt(f: number): Map<string, number> {
  const out = new Map<string, number>(), c = camAt(f);
  PC.position.set(...c.pos); PC.up.set(0, 1, 0); PC.lookAt(...c.look); PC.rotateZ((c.roll * Math.PI) / 180); PC.fov = c.fov; PC.updateProjectionMatrix(); PC.updateMatrixWorld();
  const up = new THREE.Vector3(0, 1, 0).applyQuaternion(PC.quaternion), right = new THREE.Vector3(1, 0, 0).applyQuaternion(PC.quaternion), fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(PC.quaternion);
  const cap = captionAt(f), capW = cap ? Math.min(1080 - 144, cap.length * 54 + 40) : 0;
  const saved = HEADS; HEADS = []; actors(f, sectionAt(f)); const hs = HEADS; HEADS = saved;
  for (const h of hs) {
    const p = new THREE.Vector3(...h.p);
    if (p.clone().sub(PC.position).dot(fwd) < 0.1) { out.set(h.id, 0); continue; }
    const s = p.clone().project(PC), x = (s.x + 1) / 2 * 1080, y = (1 - s.y) / 2 * 1920;
    const e1 = p.clone().addScaledVector(right, h.r).project(PC), r = Math.abs((e1.x + 1) / 2 * 1080 - x);
    const e2 = p.clone().addScaledVector(up, h.r).project(PC), rv = Math.abs((1 - e2.y) / 2 * 1920 - y);
    if (x + r < 0 || x - r > 1080 || y + rv < 0 || y - rv > 1920) { out.set(h.id, 0); continue; }
    let bad = 0;
    if (cap && y + rv * 0.85 > 1240 && y - rv * 0.85 < 1362 && Math.abs(x - 540) < capW / 2 + r * 0.8) bad = 1;
    const outside = Math.max(0, r - x, x + r - 1080, rv - y, y + rv - 1920);
    if (outside > 0.15 * r && r < 300 && r > 45 && !h.moving) bad = 1;
    if (2 * r > 0.6 * 1080) bad = 1;
    out.set(h.id, bad);
  }
  return out;
}
function withAlpha(f: number): {acts: Actor[]; hs: Head[]} {
  HEADS = []; const acts = actors(f, sectionAt(f)), hs = HEADS.slice();
  const offs = [-8, -6, -4, -2, 0, 2, 4, 6, 8], maps = offs.map((o) => badAt(Math.max(0, Math.min(DURATION - 1, f + o))));
  acts.forEach((a, i) => { const id = hs[i].id, avg = maps.reduce((t, m) => t + (m.get(id) ?? 0), 0) / maps.length; a.alpha = (a.alpha ?? 1) * (1 - E.smooth(clamp(avg * 6))); });
  return {acts, hs: hs.filter((_, i) => (acts[i].alpha ?? 1) > 0.5)};
}
export const MOVE37 = {
  build: (e: Parameters<typeof buildWorld>[0]) => { W = buildWorld(e); return updateWorld; },
  frame: (f: number): FrameState => {
    const cam = camAt(f), sec = sectionAt(f);
    const shadowAt: V3 = sec === 'sim' ? [SIMC[0], SIMC[1] + 1, SIMC[2]] : sec === 'corridor' ? [CORR[0], 1, 0] : sec === 'road' ? [ROADC[0] + 2, 0.5, 4] : [0.5, 0.8, 0.5];
    return {cam, light: LIGHT[sec], dof: lensFor(cam), actors: withAlpha(f).acts, shadowAt};
  },
};
void ACCENT; void SP; void lerp;
