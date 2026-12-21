// "whammyloop": Michael Larson beats Press Your Luck (the board only looped five patterns).
// Every beat is timed from the narration's word timings (public/voice/whammyloop.words.json): actions land
// 0-3 frames before their word, so a re-voiced script re-flows the whole Short.
//
// ACTION TIMELINE (clause -> story action | reactor | FX | living background | foreground parallax | camera)
//  L0  "Try to predict this flashing board."  Larson points up at the board; the light zips | crowd gasps (wide eyes) | bulbs chase, banner PREDICT THE BOARD sways | spotlight beams sweep | podium + curtain edge | f0 close on Larson (az 24) fast, drift orbit
//      "Nobody can."                          wide: the whole board flashing behind the contestants | rival smirks | marquee bulbs | crowd heads | orbit
//      "Except one ice cream truck driver."   push to Larson's deadpan face, paper hat | rivals glance at him | beams | drape | push-in + orbit
//  L1  "It's 1984, and the game show is Press Your Luck."  macro on the PRESS YOUR LUCK sign, pull back to the host | host sweeps an arm at the board, crowd claps | bulbs | curtains | podium edge | pull-back reveal
//  L2  "A light zips across eighteen squares."  follow the light around the squares | crowd, host watch | chasing light, marquee | footlights | camera glides
//      "Hit a Whammy and you lose everything."  the light lands on a WHAMMY, a purple Whammy pops out and eats the BANK pile | rival covers her eyes | pile flies in an arc | bulbs | follow object, then rival close
//  L3  "Michael Larson drives an ice cream truck, and he has taped the show for months."  whip to his living room: he rewinds the tape on the VCR | TV flicker shows the board | reels spin, counter blinks, fan, clock, moths round the truck lamp | window with the ICE CREAM truck | push-through macros (TAPE 1984 cassette, shelf of tapes, calendar)
//  L4  "Hey, ice cream man, did you bring sprinkles for your nerves?"  whip to stage: rival2 jabs a finger, loud laugh | crowd laughs, rival smirks | beams, bulbs | podium/curtain foreground | push in, reverse on Larson's deadpan, crowd wide
//  L5  "Another laughs: Buzz fast, pal, or the Whammy eats your lunch!"  rival slaps her podium twice | Larson stays calm, rival2 roars | bulbs | orbit round her
//  L6  "He stays calm. He slaps the buzzer."  calm close; macro on the buzzer, hand slaps it | host leans in | buzzer press, shake | speed whip
//  L7  "Square four. Cash and a free spin."  light lands on square four (4) | crowd cheers, host leans in | bulbs, marquee | follow object
//  L8  "Again. Again. Then again, and again."  four slaps, the stack of cash grows | rivals' jaws drop | light lands 4 / 8 | moving dissolve montage
//  L9  "The audience stops laughing. The host starts sweating."  crowd freezes mid-clap | host wipes his forehead, sweat drops | beams still sweep | push in
//  L10 "Wait, how does a blur of lights never land on a Whammy?"  rival2 squints, rival shrugs | board blur never landing on a Whammy | push in
//  L11 "Forty-five spins. Zero Whammies. One hundred ten thousand dollars."  stack grows beside Larson | host mops brow | tilt up from the cash to the smug face, wide payoff
//  L12 "The network studied the tape, found no broken rule, and paid him."  HARD CUT to the control room: execs scrub the tape (jog wheel, reels), one drops a clipboard | monitors blink, reels spin | rulebook on the desk
//  L13 "You see, the board was never random. It looped just five patterns."  the ONE red ring draws round the board; x-ray dive through it into the machine chamber; five coloured loops trace with beads | gears turn | orbit inside
//  L14 "Like a song you've heard ten times, he could hum the next beat."  the analogy: a jukebox lounge, a girl with headphones hums, notes fly with the bulbs, Larson taps his foot | vinyl spins | orbit
//  L15 "Squares four and eight always held cash and a free spin. Never a Whammy."  squares four and eight glow green | Larson smug | push in
//  L16 "The light races toward square four. He slaps the buzzer. The Whammy never comes."  light races, his hand slams the buzzer, the light freezes on square four | the Whammy sulks under a rain cloud beside it | final push-in and hold
import * as THREE from 'three';
import {Actor, FrameState, Light} from '../../toon/engine';
import {drawToon, Outfit, Pose, poseKey} from '../../toon/cast';
import {aim, at, blinkAt, Cam, camFromKeys, CamKey, clamp, E, EaseName, idle, lerp, lerp3, ramp, talk, V3, walk} from '../../toon/motion';
import {LIGHTS} from '../../toon/lights';
import {ACCENT, BOARD, buildWorld, CHAMBER_Z, CTRL, HOME, JUKE, LEDGE, ringCell, sqPos, World} from './world';
import wordsJson from '../../../public/voice/whammyloop.words.json';
import voiceJson from '../../../public/voice/whammyloop.json';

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

// ---------- cast (new for this Short) ----------
const CAST: Record<string, Outfit> = {
  larson: {shirt: '#e3a21c', shirt2: '#fff1c8', pattern: 'cardigan', pants: '#4a4a5a', hat: 'cap', hatCol: '#fbfaf2', hatLift: 0.25,moustache: true, hairCol: '#3a2a20'},
  host: {shirt: '#1f9a96', shirt2: '#f4f0e6', pattern: 'cardigan', tie: '#ffd23a', pants: '#1a6f6c', hair: 'curly', hairCol: '#7a4a2a', hatLift: 0.18},
  rival: {shirt: '#c93a52', pants: '#c93a52', hair: 'curly', hairCol: '#3a2218', earrings: '#ffd23a', cheeks: '#ffb0c0', slim: true},
  rival2: {shirt: '#7a4fc2', pants: '#3a3a48', glasses: true, size: 'big'},
  hummer: {shirt: '#e0529c', pants: '#3a3a48', headphones: '#7a2fa8', hair: 'curly', hairCol: '#2d2018', size: 'teen'},
  exec0: {shirt: '#3a4a6a', shirt2: '#f4f0e6', pattern: 'cardigan', tie: '#d98a2a', pants: '#2a3350', glasses: true, hair: 'comb', hairCol: '#9a9aa4', size: 'big'},
  exec1: {shirt: '#4a4a56', shirt2: '#f4f0e6', pattern: 'cardigan', tie: '#4aa3e0', pants: '#2f2f3a', hair: 'side', hairCol: '#2a2020'},
  exec2: {shirt: '#5a3a5a', shirt2: '#f4f0e6', pattern: 'cardigan', tie: '#ffd23a', pants: '#3a2a3a', moustache: true, hairCol: '#4a3326', hat: 'flat', hatCol: '#6b5b4a', size: 'big'},
  cw0: {shirt: '#f08a24', pants: '#4a4a5a', hair: 'curly', hairCol: '#4a2a18'},
  cw1: {shirt: '#4fb86a', pants: '#3a3a48', hat: 'beanie', hatCol: '#f08a24', size: 'teen'},
  cw2: {shirt: '#f08a24', shirt2: '#fff1c8', pattern: 'stripes', pants: '#3a4a6a', hair: 'tuft', hairCol: '#5a3a26', size: 'kid'},
  cw3: {shirt: '#4fb86a', pants: '#4a4a5a', hat: 'capBack', hatCol: '#f08a24'},
  cw4: {shirt: '#f08a24', pants: '#3a3a48', hair: 'side', hairCol: '#2a2020', glasses: true},
  cw5: {shirt: '#3fa85a', shirt2: '#f4ecd8', pattern: 'stripes', pants: '#4a4a5a', hair: 'curly', hairCol: '#8a4a2a', size: 'teen'},
  cw6: {shirt: '#f08a24', pants: '#2f2c38', hat: 'flat', hatCol: '#3fa85a', moustache: true, hairCol: '#3a2a20', size: 'big'},
  cw7: {shirt: '#4fb86a', pants: '#3a3a48', hair: 'comb', hairCol: '#c0b8a0'},
};
type Size = 'kid' | 'teen' | 'adult' | 'big';
const PX = 2.25 / 1000;
const headOf = (size: Size = 'adult') => {
  const sc = size === 'kid' ? 0.74 : size === 'teen' ? 0.88 : 1, R = size === 'kid' ? 128 : 112;
  const py = 975 - (975 - (535 - 0.82 * R)) * sc;
  return {dy: (1000 - py) * PX - 2.25 * 0.025, r: R * 1.06 * sc * PX, rv: R * sc * PX};
};
export type Head = {id: string; p: V3; r: number; moving?: boolean};
let HEADS: Head[] = [];
const actor = (id: string, p: V3, pose: Pose, f: number, seed: number, extra: Partial<Actor> = {}): Actor => {
  const i = idle(f, seed);
  const ps: Pose = {blink: blinkAt(f, seed), headTilt: i.headTilt, bob: i.bob, ...pose, lean: (pose.lean ?? 0) + i.tilt};
  const h = headOf(CAST[id].size);
  HEADS.push({id, p: [p[0] + i.sway, p[1] + h.dy + (ps.bob ?? 0) * 2.25, p[2]], r: h.r, moving: (ps.walk ?? -1) >= 0});
  return {key: poseKey(id, ps), draw: (g) => drawToon(g, CAST[id], ps), x: p[0] + i.sway, y: p[1], z: p[2], ...extra};
};
/** crowd extras: evaluated every frame (the old every-3rd-frame pose step read as 10 fps popping on the
 *  Dec 20 render); idle tilt is quantised to 0.25 deg steps, which the poseKey cache absorbs cheaply */
const extra = (id: string, p: V3, pose: Pose, f: number, seed: number): Actor => {
  const i = idle(f, seed);
  const ps: Pose = {blink: blinkAt(f, seed), headTilt: Math.round(i.headTilt * 4) / 4, ...pose};
  const h = headOf(CAST[id].size);
  HEADS.push({id, p: [p[0], p[1] + h.dy, p[2]], r: h.r});
  return {key: poseKey(id, ps), draw: (g) => drawToon(g, CAST[id], ps), x: p[0], y: p[1], z: p[2]};
};

// ---------- places ----------
const LARSON: V3 = [0, 0, 0.5], RIVAL: V3 = [-1.7, 0, 0.5], RIVAL2: V3 = [1.7, 0, 0.5], HOST: V3 = [-2.9, 0, -2.0];
const Hm = (x: number, y: number, z: number): V3 => [HOME[0] + x, y, HOME[2] + z];
const Cm = (x: number, y: number, z: number): V3 => [CTRL[0] + x, y, CTRL[2] + z];
const Jm = (x: number, y: number, z: number): V3 => [JUKE[0] + x, y, JUKE[2] + z];
const LARSON_H = Hm(-0.38, 0, -1.3);
const EXEC: V3[] = [Cm(-1.5, 0, -1.55), Cm(0.1, 0, -1.55), Cm(1.5, 0, -1.55)];
const HUM = Jm(-0.7, 0, -0.9), LARSON_J = Jm(2.0, 0, -1.2);
const headAt = (p: V3, id: string): V3 => [p[0], p[1] + headOf(CAST[id].size).dy, p[2]];
const LH = headAt(LARSON, 'larson'), RH = headAt(RIVAL, 'rival'), R2H = headAt(RIVAL2, 'rival2'), HH = headAt(HOST, 'host');
const LHH = headAt(LARSON_H, 'larson'), HUMH = headAt(HUM, 'hummer'), LJH = headAt(LARSON_J, 'larson');
const E0H = headAt(EXEC[0], 'exec0'), E1H = headAt(EXEC[1], 'exec1'), E2H = headAt(EXEC[2], 'exec2');

// ---------- the beats ----------
export const B = {
  nobody: cue(0, 'nobody'), except: cue(0, 'except'), truck0: cue(0, 'truck'),
  y1984: cue(1, '1984'), game: cue(1, 'game'), press: cue(1, 'press'),
  light2: cue(2, 'light'), hit: cue(2, 'hit'), whammy2: cue(2, 'whammy'), lose: cue(2, 'lose'),
  michael: cue(3, 'michael'), drives: cue(3, 'drives'), taped: cue(3, 'taped'), months: cue(3, 'months'),
  hey: cue(4, 'hey'), sprinkles: cue(4, 'sprinkles'), nerves: cue(4, 'nerves'),
  another: cue(5, 'another'), buzz: cue(5, 'buzz'), whammy5: cue(5, 'whammy'), eats: cue(5, 'eats'), lunch: cue(5, 'lunch'),
  calm: cue(6, 'calm'), slaps6: cue(6, 'slaps'), buzzer6: cue(6, 'buzzer'),
  four: cue(7, '4'), cash7: cue(7, 'cash'), free7: cue(7, 'free'),
  again0: cue(8, 'again', 0), again1: cue(8, 'again', 1), again2: cue(8, 'again', 2), again3: cue(8, 'again', 3), then8: cue(8, 'then'),
  audience: cue(9, 'audience'), host9: cue(9, 'host'), sweating: cue(9, 'sweating'),
  wait: cue(10, 'wait'), blur: cue(10, 'blur'), never10: cue(10, 'never'), whammy10: cue(10, 'whammy'),
  s45: cue(11, '45'), zero: cue(11, 'zero'), whammies: cue(11, 'whammies'), k110: cue(11, '$110k'),
  network: cue(12, 'network'), studied: cue(12, 'studied'), tape12: cue(12, 'tape'), broken: cue(12, 'broken'), paid: cue(12, 'paid'),
  you: cue(13, 'you'), board13: cue(13, 'board'), never13: cue(13, 'never'), random: cue(13, 'random'), looped: cue(13, 'looped'), five: cue(13, '5'),
  like: cue(14, 'like'), heard: cue(14, 'heard'), ten: cue(14, '10x'), hum: cue(14, 'hum'), beat: cue(14, 'beat'),
  four15: cue(15, '4'), always: cue(15, 'always'), cash15: cue(15, 'cash'), never15: cue(15, 'never'), whammy15: cue(15, 'whammy'),
  light16: cue(16, 'light'), races: cue(16, 'races'), four16: cue(16, '4'), slaps16: cue(16, 'slaps'), buzzer16: cue(16, 'buzzer'), whammy16: cue(16, 'whammy'), comes: cue(16, 'comes'),
};
const FLIP_HOME = LS(3) - 8, FLIP_STAGE = LS(4) - 8;           // whips between the sets (the section swaps mid-flight)
const CUT_CTRL = LS(12) - 4;                                       // the one hard cut (on a word onset)
const DIVE0 = B.never13 - 9, DIVE_END = DIVE0 + 20;             // x-ray dive through the board into the chamber
const WHIP_JUKE = LS(14) - 8, WHIP_BACK = LS(15) - 8;
const SLAPS = [B.buzzer6 - 1, B.again0 - 1, B.again1 - 1, B.again2 - 1, B.again3 - 1, B.s45 + 3, B.zero + 3, B.whammies + 2, B.k110 + 6, B.buzzer16 - 1];
const SLAPS_R = [B.buzz - 1, B.eats - 1];                       // the rival slaps her podium
const CLIP_DROP = B.broken;

// ---------- the light on the board (a float position around the ring) ----------
type Hold = {f0: number; f1: number; idx: number};
const HOLDS: Hold[] = [
  {f0: B.whammy2 + 2, f1: B.whammy2 + 40, idx: 5},
  {f0: B.four + 1, f1: B.four + 36, idx: 3},
  {f0: B.again0 + 2, f1: B.again0 + 12, idx: 7}, {f0: B.again1 + 2, f1: B.again1 + 12, idx: 3}, {f0: B.again2 + 2, f1: B.again2 + 12, idx: 7}, {f0: B.again3 + 2, f1: B.again3 + 14, idx: 3},
  {f0: B.s45 + 8, f1: B.s45 + 22, idx: 3}, {f0: B.zero + 8, f1: B.zero + 22, idx: 7}, {f0: B.whammies + 8, f1: B.whammies + 22, idx: 3}, {f0: B.k110 + 10, f1: B.k110 + 26, idx: 7},
  {f0: B.slaps16 + 12, f1: 99999, idx: 3},
];
const lightPos = (f: number): number => {
  const h = HOLDS.find((x) => f >= x.f0 && f < x.f1);
  if (h) return h.idx;
  const next = HOLDS.find((x) => f < x.f0), prev = [...HOLDS].reverse().find((x) => f >= x.f1);
  if (next && f >= next.f0 - 9) return next.idx - 9 * (1 - E.smooth(ramp(f, next.f0 - 9, next.f0)));
  if (prev && f < prev.f1 + 8) return prev.idx + 9 * E.smooth(ramp(f, prev.f1, prev.f1 + 8));
  return f * 0.43;
};
const litIdx = (f: number) => ((Math.round(lightPos(f)) % 18) + 18) % 18;

// ---------- camera ----------
type Shot = {f: number; pos: V3; look: V3; fov: number; roll?: number; move?: number; ease?: EaseName; path?: V3[]; cut?: boolean;
  drift?: {pos?: V3; look?: V3; fov?: number; roll?: number; orbit?: number}};
const orbitAbout = (pos: V3, look: V3, deg: number): V3 => {
  const a = (deg * Math.PI) / 180, x = pos[0] - look[0], z = pos[2] - look[2];
  return [look[0] + x * Math.cos(a) + z * Math.sin(a), pos[1], look[2] - x * Math.sin(a) + z * Math.cos(a)];
};
const add3 = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
/** a camera from explicit eye + target (macros and wides) */
const cam = (pos: V3, look: V3, fov = 38, roll = 0) => ({pos, look, fov, roll});
const SHOTS: Shot[] = [
  // ---- L0 hook: frame 0 is the trick happening (the flashing board, PREDICT THE BOARD banner above Larson, the stakes on it)
  {f: 0, ...aim(LH, {Y: 900, R: 120, fov: 38, az: 22, el: 4, roll: -5}), move: 0},
  {f: 1, ...aim(LH, {Y: 880, R: 135, fov: 36, az: 8, el: 3, roll: 2}), move: 14, drift: {pos: [0.1, 0, -0.2]}},
  {f: B.nobody - 8, ...aim(LH, {X: 540, Y: 1040, R: 54, fov: 44, az: -12, el: 7, roll: -2}), move: 12, drift: {pos: [0.2, 0.05, -0.3], roll: 2}},
  {f: B.except - 4, ...aim(LH, {X: 600, Y: 800, R: 200, fov: 36, az: -20, el: -2, roll: 2}), move: 11, drift: {pos: [0.05, 0.02, -0.12], roll: -2}},
  // ---- L1 "It's 1984...Press Your Luck": macro on the sign, pull back to the host
  {f: LS(1) - 2, ...cam([0.8, 5.3, -1.8], [0, 4.95, -5.5], 30, 3), move: 0, drift: {pos: [-0.3, 0.1, 0.6]}},
  {f: B.game - 3, ...aim(HH, {X: 300, Y: 900, R: 84, fov: 44, az: 0, el: 4, roll: -2}), move: 12, drift: {pos: [0.2, 0.05, -0.3], roll: 2}},
  // ---- L2 the light zips; a Whammy eats the cash; the rival covers her eyes
  {f: LS(2) - 3, ...cam([0.2, 2.9, -0.8], [0.3, 2.9, -5.5], 40, -2), move: 12, drift: {pos: [0.2, 0.1, -0.5], roll: 2}},
  {f: B.hit - 6, ...cam([2.4, 2.7, 1.0], [1.8, 2.6, -4.3], 42, 3), move: 10, drift: {pos: [-0.3, 0.1, -0.4], roll: -2}},
  {f: B.lose - 3, ...aim(RH, {X: 540, Y: 850, R: 150, fov: 36, az: -18, el: 2, roll: -2}), move: 10, drift: {pos: [0.05, 0, -0.1], roll: 2}},
  // ---- L3 home: whip to the living room, push-through macros
  {f: FLIP_HOME, ...aim(LHH, {X: 520, Y: 860, R: 150, fov: 38, az: -14, el: 2, roll: 2}), move: 14, ease: 'smooth', drift: {pos: [0.2, 0.05, -0.3], roll: -2}},
  {f: B.drives - 3, ...cam(Hm(2.5, 1.65, 1.9), Hm(1.9, 1.7, -8.6), 36, -2), move: 11, drift: {pos: [-0.3, 0, 0.3], roll: 2}},
  {f: B.taped - 4, ...cam(Hm(-1.0, 1.42, -0.75), Hm(-1.0, 1.38, -1.93), 32, 3), move: 4, drift: {pos: [0.1, 0.0, 0.1], roll: -2}},
  {f: B.months - 6, ...cam(Hm(1.4, 1.8, 2.4), Hm(-2.5, 1.8, -0.9), 50, -3), move: 12, drift: {pos: [0.3, 0.05, 0.1], roll: 2}},
  // ---- L4 mockery
  {f: FLIP_STAGE, ...aim(R2H, {X: 620, Y: 820, R: 175, fov: 36, az: -26, el: 0, roll: 2}), move: 14, ease: 'smooth', drift: {pos: [0.1, 0.02, -0.15], roll: -2}},
  {f: B.sprinkles - 4, ...aim(LH, {X: 430, Y: 850, R: 195, fov: 36, az: 20, el: 1, roll: -2}), move: 10, drift: {pos: [-0.05, 0.02, -0.1], roll: 2}},
  {f: B.nerves - 5, ...cam([0.6, 2.2, 3.6], [-5.0, 1.9, 1.2], 46, 3), move: 10, drift: {pos: [0.4, 0.05, 0.1], roll: -2}},
  // ---- L5
  {f: LS(5) - 3, ...aim(RH, {X: 540, Y: 850, R: 170, fov: 36, az: -30, el: 2, roll: 2}), move: 11, drift: {orbit: 12, roll: -2}},
  {f: B.buzz - 4, ...aim(RH, {X: 500, Y: 840, R: 110, fov: 40, az: 26, el: -8, roll: -3}), move: 9, drift: {orbit: -8, roll: 2}},
  {f: B.whammy5 - 4, ...aim(LH, {X: 540, Y: 800, R: 205, fov: 36, az: 0, el: 1, roll: 1}), move: 10, drift: {pos: [0.05, 0, -0.1], roll: -1}},
  {f: B.lunch - 7, ...aim(R2H, {X: 480, Y: 840, R: 150, fov: 38, az: -14, el: 2, roll: 3}), move: 9, drift: {pos: [0.1, 0, -0.1], roll: -2}},
  // ---- L6
  {f: LS(6) - 2, ...aim(LH, {X: 540, Y: 820, R: 235, fov: 34, az: 10, el: 0, roll: -2}), move: 10, drift: {pos: [0.04, 0.02, -0.1], roll: 2}},
  {f: B.slaps6 - 6, ...aim(LH, {X: 540, Y: 760, R: 215, fov: 36, az: 15, el: -14, roll: -4}), move: 7, drift: {pos: [-0.15, 0.05, 0.1], roll: 3}},
  // ---- L7
  {f: LS(7) - 3, ...cam([0.6, 3.5, -1.2], [0.7, 3.95, -5.5], 36, 3), move: 11, drift: {pos: [-0.3, 0.05, 0.1], roll: -2}},
  {f: B.cash7 - 4, ...cam([-0.4, 2.2, 3.8], [4.9, 1.8, 0.8], 46, -3), move: 10, drift: {pos: [0.2, 0, 0.1], roll: 2}},
  {f: B.free7 - 3, ...aim(HH, {X: 420, Y: 880, R: 155, fov: 36, az: -25, el: 2, roll: 2}), move: 9, drift: {pos: [0.05, 0, -0.1], roll: -2}},
  // ---- L8 montage: stack, jaws, wide board, slap
  {f: LS(8) - 2, ...cam([0.45, 0.9, 2.5], [0.6, 0.85, 0.5], 46, -3), move: 9, drift: {pos: [0.1, 0.05, 0.0], roll: 2}},
  {f: B.again1 - 3, ...aim(R2H, {X: 560, Y: 860, R: 140, fov: 38, az: -22, el: 2, roll: 3}), move: 7, drift: {pos: [0.1, 0, -0.1], roll: -2}},
  {f: B.then8 - 3, ...cam([0, 2.0, 7.4], [0, 1.0, -3.0], 68, 2), move: 4, drift: {pos: [0.3, 0, -0.3], roll: -2}},
  {f: B.again3 - 5, ...aim(LH, {X: 540, Y: 830, R: 195, fov: 36, az: -12, el: 0, roll: -2}), move: 7, drift: {pos: [0.04, 0, -0.1], roll: 2}},
  // ---- L9
  {f: LS(9) - 3, ...cam([0.4, 2.4, 4.2], [5.2, 1.9, 1.2], 44, -3), move: 11, drift: {pos: [-0.2, 0, 0.1], roll: 2}},
  {f: B.host9 - 3, ...aim(HH, {X: 540, Y: 850, R: 205, fov: 36, az: -12, el: 0, roll: 2}), move: 10, drift: {pos: [0.05, 0, -0.1], roll: -2}},
  {f: B.sweating - 4, ...aim(HH, {X: 560, Y: 820, R: 275, fov: 32, az: -8, el: -2, roll: -2}), move: 9, drift: {pos: [0.03, 0, -0.06], roll: 2}},
  // ---- L10
  {f: LS(10) - 3, ...aim(R2H, {X: 560, Y: 830, R: 195, fov: 36, az: -18, el: 0, roll: 2}), move: 10, drift: {pos: [0.05, 0, -0.1], roll: -2}},
  {f: B.blur - 5, ...cam([0, 2.6, 3.2], [0, 2.5, -5.5], 38, -2), move: 10, drift: {pos: [0.3, 0, 0.1], roll: 2}},
  {f: B.never10 - 4, ...aim(RH, {X: 480, Y: 850, R: 175, fov: 36, az: 25, el: 1, roll: -2}), move: 10, drift: {pos: [0.05, 0, -0.1], roll: 2}},
  // ---- L11
  {f: LS(11) - 3, ...aim(LH, {X: 250, Y: 800, R: 150, fov: 36, az: 22, el: -14, roll: 3}), move: 9, drift: {pos: [0.05, 0.4, 0.0], roll: -2}},
  {f: B.zero - 4, ...aim(LH, {X: 540, Y: 780, R: 170, fov: 36, az: 12, el: -4, roll: 2}), move: 10, drift: {pos: [0.04, 0.05, -0.1], roll: -2}},
  {f: B.whammies - 3, ...aim(HH, {X: 600, Y: 850, R: 160, fov: 38, az: -22, el: 0, roll: -2}), move: 9, drift: {pos: [0.05, 0, -0.1], roll: 2}},
  {f: B.k110 - 4, ...aim(LH, {X: 400, Y: 1040, R: 85, fov: 44, az: -14, el: 6, roll: 2}), move: 8, drift: {pos: [-0.2, 0.05, -0.3], roll: -2}},
  // ---- L12 control room (hard cut)
  {f: CUT_CTRL - 4, ...aim([(E0H[0] + E1H[0]) / 2, E0H[1], E0H[2]], {X: 540, Y: 880, R: 85, fov: 44, az: 0, el: 3, roll: -2}), move: 14, ease: 'smooth', drift: {pos: [0.2, 0.0, -0.2], roll: 2}},
  {f: B.tape12 - 4, ...cam(Cm(-3.4, 1.45, -0.55), Cm(-3.4, 1.25, -2.08), 34, 3), move: 10, drift: {pos: [0.15, 0, 0.05], roll: -2}},
  {f: B.broken - 4, ...aim(E0H, {X: 600, Y: 850, R: 170, fov: 38, az: 14, el: 2, roll: -2}), move: 10, drift: {pos: [0.05, 0, -0.1], roll: 2}},
  {f: B.paid - 5, ...aim(E2H, {X: 480, Y: 850, R: 165, fov: 38, az: -16, el: 1, roll: 2}), move: 9, drift: {pos: [0.05, 0, -0.1], roll: -2}},
  // ---- L13 you see: the red ring, then the x-ray dive into the chamber
  {f: LS(13) - 8, ...cam([0, 1.7, 10], [0, 1.4, -5.5], 60, 0), move: 14, ease: 'smooth', drift: {pos: [0, 0, -0.4]}},
  {f: DIVE0, pos: [0.0, 2.55, -2.6], look: [0, 2.6, -9.0], fov: 50, roll: 0, move: 7, ease: 'smooth'},
  {f: DIVE0 + 7, pos: [0.0, 3.0, -9.0], look: [0, 3.3, -18.4], fov: 56, roll: 0, move: 8, ease: 'smooth'},
  {f: DIVE_END, ...cam([0.2, 3.7, CHAMBER_Z + 5.6], [0, 3.6, CHAMBER_Z - 5.4], 58, 1), move: 10, ease: 'out', drift: {pos: [0.3, 0, 0.2], roll: -2}},
  {f: B.looped - 4, ...cam([-3.3, 1.8, CHAMBER_Z + 3.0], [0.2, 3.6, CHAMBER_Z - 5.4], 50, -3), move: 10, drift: {orbit: 10, roll: 3}},
  {f: B.five - 5, ...cam([0.6, 4.4, CHAMBER_Z - 0.5], [0, 4.2, CHAMBER_Z - 5.1], 46, 2), move: 9, drift: {pos: [-0.3, 0, -0.2], roll: -2}},
  // ---- L14 the analogy: the jukebox lounge
  {f: WHIP_JUKE, ...cam(Jm(0.9, 2.0, -0.9), Jm(0.9, 1.7, -2.7), 34, 3), move: 14, ease: 'smooth', drift: {pos: [-0.3, 0.05, 0.1], roll: -2}},
  {f: B.heard - 3, ...aim(HUMH, {X: 430, Y: 820, R: 190, fov: 38, az: -22, el: 2, roll: -2}), move: 10, drift: {orbit: -10, roll: 2}},
  {f: B.ten - 3, ...cam(Jm(-1.8, 1.5, -0.7), Jm(-1.8, 0.98, -2.4), 32, -3), move: 9, drift: {pos: [0.1, 0.05, 0.1], roll: 2}},
  {f: B.hum - 3, ...aim(LJH, {X: 600, Y: 870, R: 135, fov: 40, az: -30, el: 2, roll: 2}), move: 10, drift: {orbit: -10, roll: -2}},
  {f: B.beat - 5, ...cam(Jm(0.1, 1.6, 3.8), Jm(0.1, 1.4, -1.5), 52, -2), move: 10, drift: {pos: [0.2, 0.05, -0.2], roll: 2}},
  // ---- L15 back to the stage: squares four and eight glow green
  {f: WHIP_BACK, ...cam([0, 2.6, -0.5], [0, 2.7, -5.5], 46, 0), move: 14, ease: 'smooth', drift: {pos: [0.2, 0, -0.5]}},
  {f: B.always - 4, ...cam([0.7, 3.8, -1.6], [0.7, 3.95, -5.5], 32, 3), move: 10, drift: {pos: [-0.2, 0.0, 0.0], roll: -2}},
  {f: B.cash15 - 3, ...cam([1.6, 2.3, -1.6], [1.4, 2.09, -5.5], 32, -3), move: 9, drift: {pos: [-0.2, 0, 0.0], roll: 2}},
  {f: B.never15 - 4, ...aim(LH, {X: 540, Y: 810, R: 200, fov: 36, az: -16, el: 1, roll: 2}), move: 9, drift: {pos: [0.05, 0, -0.1], roll: -2}},
  // ---- L16 the finale
  {f: LS(16) - 4, ...cam([0, 3.0, 2.2], [0, 2.6, -5.5], 38, -2), move: 10, drift: {pos: [0.2, 0, -0.3], roll: 2}},
  {f: B.four16 - 5, ...aim(LH, {X: 540, Y: 760, R: 225, fov: 36, az: -15, el: -14, roll: 3}), move: 7, drift: {pos: [-0.1, 0.0, 0.1], roll: -3}},
  {f: B.whammy16 - 14, ...cam([0.9, 4.4, -1.6], [1.05, 4.25, -5.4], 40, 0), move: 14, ease: 'out', drift: {pos: [-0.1, 0.02, -0.5], roll: 0, orbit: 3}},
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
      K.push({f: dEnd, pos: add3(orbitAbout(s.pos, s.look, orb), d.pos ?? [0, 0, 0]), look: add3(s.look, d.look ?? [0, 0, 0]), fov: s.fov + (d.fov ?? -1.5), roll: (s.roll ?? 0) + (d.roll ?? 0), ease: 'smooth'});
    }
  });
  return K;
}
/** every camera key stays inside its set (rooms have walls) */
const inside = (k: CamKey): CamKey => {
  const c = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
  const [lx, , lz] = k.look;
  if (lx < -50) return {...k, pos: [HOME[0] + c(k.pos[0] - HOME[0], -3.0, 3.0), c(k.pos[1], 0.3, 2.9), HOME[2] + c(k.pos[2] - HOME[2], -2.6, 3.8)]};
  if (lx > 50) return {...k, pos: [CTRL[0] + c(k.pos[0] - CTRL[0], -4.0, 4.0), c(k.pos[1], 0.3, 3.9), CTRL[2] + c(k.pos[2] - CTRL[2], -3.2, 6.8)]};
  if (lz < -80) return {...k, pos: [JUKE[0] + c(k.pos[0] - JUKE[0], -3.9, 3.9), c(k.pos[1], 0.3, 3.3), JUKE[2] + c(k.pos[2] - JUKE[2], -3.0, 3.8)]};
  if (lz < -14) return {...k, pos: [c(k.pos[0], -5.0, 5.0), c(k.pos[1], 0.5, 7.0), c(k.pos[2], CHAMBER_Z - 6.4, CHAMBER_Z + 5.8)]};
  return {...k, pos: [c(k.pos[0], -6.8, 6.8), c(k.pos[1], 0.4, 7.0), c(k.pos[2], -5.0, 10.0)]};
};
const KEYS = keysFrom(SHOTS, DURATION).map(inside);
KEYS.forEach((k, i) => { if (i && k.f < KEYS[i - 1].f) throw new Error(`camera keys out of order at frame ${k.f} (a shot starts before the previous move lands)`); });
const KICKS = [...SLAPS.map((f) => ({f, a: 0.5})), {f: B.hit, a: 0.7}, {f: B.whammy5, a: 0.4}, {f: B.broken, a: 0.5}, {f: B.buzzer16, a: 1.0}, {f: B.four + 1, a: 0.5}];
export function camAt(f: number): Cam { return camFromKeys(KEYS, f, {kicks: KICKS, creep: 0}); }
export const SHOT_FRAMES = SHOTS.map((s) => s.f);

// ---------- sections and light ----------
type Section = 'stage' | 'home' | 'control' | 'juke';
const sectionAt = (f: number): Section =>
  f >= WHIP_BACK + 7 ? 'stage' : f >= WHIP_JUKE + 7 ? 'juke' : f >= CUT_CTRL + 3 ? 'control'
  : f >= FLIP_STAGE + 7 ? 'stage' : f >= FLIP_HOME + 7 ? 'home' : 'stage';
// the control room runs from the cut until the whip-free return: it ends at the ring shot (a second hard-edged return is a fast whip)
const sectionFinal = (f: number): Section => (f >= LS(13) - 1 && f < WHIP_JUKE + 7 ? 'stage' : sectionAt(f));
const LIGHT_JUKE: Light = {...LIGHTS.interior, hemi: 1.3};

// ---------- world animation ----------
let W: World | null = null;
const ACTIVE = (f: number, a: number, b: number) => f >= a && f < b;
const poseWorld = (o: THREE.Object3D, p: V3) => o.position.set(p[0], p[1], p[2]);
function crowdSeats(): {p: V3; id: string; seed: number}[] {
  const out: {p: V3; id: string; seed: number}[] = [];
  let n = 0;
  for (const s of [-1, 1]) for (let k = 0; k < 2; k++) for (const z of [-0.3, 1.2, 2.7, 4.2]) { out.push({p: [s * (5.15 + k * 0.95), 0.45 * (k + 1), z], id: `cw${n % 8}`, seed: 20 + n}); n++; }
  return out;
}
const SEATS = crowdSeats();
const visibleIn = (p: V3, c: Cam, margin = 1.25): boolean => {
  const fw = [c.look[0] - c.pos[0], c.look[1] - c.pos[1], c.look[2] - c.pos[2]], fl = Math.hypot(fw[0], fw[1], fw[2]);
  const F = fw.map((x) => x / fl), Rr = [F[2], 0, -F[0]], rl = Math.hypot(Rr[0], Rr[2]) || 1, R = Rr.map((x) => x / rl);
  const U = [R[1] * F[2] - R[2] * F[1], R[2] * F[0] - R[0] * F[2], R[0] * F[1] - R[1] * F[0]];
  const v = [p[0] - c.pos[0], p[1] + 1.1 - c.pos[1], p[2] - c.pos[2]], z = v[0] * F[0] + v[1] * F[1] + v[2] * F[2];
  if (z < 0.3) return false;
  const x = (v[0] * R[0] + v[1] * R[1] + v[2] * R[2]) / z, y = (v[0] * U[0] + v[1] * U[1] + v[2] * U[2]) / z, tv = Math.tan((c.fov * Math.PI) / 360);
  return Math.abs(x) < tv * 0.5625 * margin && Math.abs(y) < tv * margin * 1.1;
};

function updateWorld(f: number) {
  const w = W as World, c = camAt(f), sec = sectionFinal(f), camV = new THREE.Vector3(...c.pos);
  w.groups.stage.visible = sec === 'stage';
  w.groups.chamber.visible = sec === 'stage';
  w.groups.home.visible = sec === 'home'; w.groups.ctrl.visible = sec === 'control'; w.groups.juke.visible = sec === 'juke';
  // ---------------- stage ----------------
  const lit = litIdx(f), green = f >= B.four15 + 2;
  w.faces.forEach((m, i) => {
    const isLit = i === lit, g = green && (i === 3 || i === 7);
    m.material = g ? w.sqGreen : isLit ? w.sqOn[i] : w.sqOff[i];
    const grp = w.sqGroups[i]; grp.scale.setScalar(isLit ? 1.07 : 1); grp.position.z = 0.06 + (isLit ? 0.07 : 0) + (g ? 0.05 : 0);
  });
  w.bulbs.forEach((b, k) => { b.material = (k + Math.floor(f / 2)) % 4 < 2 ? w.bulbOn : w.bulbOff; });
  w.boardMarquee.forEach((b, k) => { b.material = Math.floor(f / 3 + k) % 3 === 0 ? w.bulbOn : w.bulbOff; });
  w.stageLamps.forEach((l, i) => l.scale.setScalar(1 + 0.12 * Math.sin(f * 0.3 + i)));
  w.beams.forEach((b, i) => { b.rotation.z = 0.2 * Math.sin(f * 0.035 + i * 1.7); b.rotation.x = 0.12 * Math.sin(f * 0.027 + i * 2.3); });
  w.curtains.forEach((m, k) => {
    const pa = m.geometry.attributes.position, b0 = m.userData.base as Float32Array;
    for (let i = 0; i < pa.count; i++) { const x = b0[i * 3], y = b0[i * 3 + 1]; pa.setZ(i, Math.sin(f * 0.1 + x * 7 + y * 1.2 + k * 2) * 0.1); }
    pa.needsUpdate = true;
  });
  w.banner.visible = f < LS(2);
  w.banner.rotation.z = 0.05 * Math.sin(f * 0.09); w.banner.rotation.y = 0.12 * Math.sin(f * 0.05);
  // buzzers: Larson's (index 1) and the rival's (index 0) get pressed on their slaps
  const press = (list: number[]) => Math.max(0, ...list.map((s) => { const t = f - s; return t >= 0 && t < 7 ? Math.sin((t / 7) * Math.PI) : 0; }));
  w.buzzers[1].position.y = 0.73 - 0.045 * press(SLAPS); w.buzzers[0].position.y = 0.73 - 0.045 * press(SLAPS_R);
  // the BANK pile: flies up into the Whammy square on "Whammy" (and stays eaten)
  const pt = ramp(f, B.whammy2 - 4, B.whammy2 + 10), sqW = sqPos(5);
  w.pile.visible = f < B.whammy2 + 10;
  w.pile.position.set(lerp(2.6, sqW[0], E.smooth(pt)), lerp(0.5, sqW[1] - 0.3, E.smooth(pt)) + 1.4 * Math.sin(pt * Math.PI), lerp(-3.6, sqW[2] + 0.3, E.smooth(pt)));
  w.pile.rotation.set(0, pt * 6, pt * 2); w.pile.scale.setScalar(1 - 0.85 * E.in(pt));
  // the Whammy: pops out of the square, chomps, goes; at the end it sits under a rain cloud on the board's ledge
  const eatOn = ACTIVE(f, B.whammy2 + 6, B.whammy2 + 48), sulk = f >= B.whammy16 - 12;
  w.whammy.visible = eatOn || sulk;
  if (eatOn) {
    const t = ramp(f, B.whammy2 + 6, B.whammy2 + 16) * (1 - ramp(f, B.whammy2 + 40, B.whammy2 + 48));
    poseWorld(w.whammy, [sqW[0] - 0.05, sqW[1] - 0.1, sqW[2] + 0.35]); w.whammy.scale.setScalar(0.55 * E.back(t)); w.whammy.rotation.set(0, -0.3, 0.2 * Math.sin(f * 0.8));
    w.whammyMouth.scale.set(1.3, 0.35 + 0.6 * Math.abs(Math.sin(f * 0.7)), 0.5); w.whammyCloud.visible = false;
  } else if (sulk) {
    const t = E.back(ramp(f, B.whammy16 - 12, B.whammy16 - 2));
    poseWorld(w.whammy, [LEDGE[0] + 0.1, LEDGE[1] - 0.02, LEDGE[2] + 0.12]); w.whammy.scale.setScalar(0.85 * t); w.whammy.rotation.set(0.25, -0.25, 0.04 * Math.sin(f * 0.12));
    w.whammyMouth.scale.set(0.9, 0.18, 0.5); w.whammyCloud.visible = true; w.whammyCloud.position.y = 1.0 + 0.04 * Math.sin(f * 0.1);
    w.whammyCloud.children.forEach((ch, i) => { if (i >= 3) { const a = ((f * 0.07 + i * 0.3) % 1); ch.position.y = -0.1 - a * 0.5; (ch as THREE.Mesh).visible = a < 0.95; } });
  }
  // the stack of cash beside Larson grows with every slap (and fast during "$110K")
  let n = 0; SLAPS.slice(1, 5).forEach((s) => { n += 3 * E.out(ramp(f, s, s + 8)); });
  n += 14 * ramp(f, LS(11), B.k110);
  w.stack.forEach((m, i) => { const t = clamp(n - i); m.visible = t > 0.02; m.scale.setScalar(Math.max(0.001, E.back(t))); });
  // sweat drops from the host from "host" on (they fall past his face)
  const hh = HH;
  w.sweat.forEach((s, i) => {
    const on = f >= B.host9 - 2 && sec === 'stage', a = ((f * 0.045 + i * 0.37) % 1);
    s.visible = on; s.position.set(hh[0] + (i % 2 ? 0.2 : -0.22) + 0.04 * Math.sin(i * 3), hh[1] + 0.22 - a * 0.5 + (i % 3) * 0.02, hh[2] + 0.12); s.scale.set(1, 1.5, 1);
  });
  // the red ring (the ONE): draws round the board on "You see,", gone when the dive starts
  const rOn = f >= B.you - 2 && f < DIVE0 + 2;
  w.ring.visible = rOn;
  if (rOn) { w.ring.geometry.dispose(); w.ring.geometry = ringGeo(new THREE.Vector3(BOARD[0], BOARD[1] + 0.05, BOARD[2] + 0.3), c, 2.45, 2.6, clamp((f - (B.you - 2)) / 14)); }
  // notes: hook gasp notes none; the jukebox lounge streams them; Larson hums them at the end of L14
  const used = new Set<number>(); w.notes.forEach((n2) => { n2.visible = false; });
  const emit = (src: V3, dir: V3, f0: number, f1: number, every: number, life: number, cs: number[]) => {
    for (let b = f0, k = 0; b <= f1; b += every, k++) {
      const a = f - b; if (a < 0 || a > life) continue;
      let idx = -1; for (let q = cs[k % cs.length]; q < w.notes.length; q += 6) if (!used.has(q)) { idx = q; break; }
      if (idx < 0) continue; used.add(idx);
      const nn = w.notes[idx]; nn.visible = true; nn.position.set(src[0] + dir[0] * a * 0.03 + Math.sin((b + a) * 0.3 + k) * 0.06, src[1] + dir[1] * a * 0.03, src[2] + dir[2] * a * 0.03);
      nn.scale.setScalar(Math.max(0.001, (0.5 + 0.5 * E.back(ramp(a, 0, 6))) * (1 - ramp(a, life - 6, life)) * 1.3)); nn.lookAt(camV); nn.rotateZ(Math.sin(a * 0.2 + k) * 0.4);
    }
  };
  if (sec === 'juke') {
    emit(Jm(0.9, 3.0, -2.4), [-1.2, 1.0, 0.4], LS(14), LE(14), 7, 34, [0, 1, 2, 3, 4, 5]);
    emit(Jm(-0.7, 1.6, -0.6), [0.6, 1.0, 0.6], B.heard, LE(14), 11, 36, [3, 4, 2]);
  }
  // ---------------- home ----------------
  w.tvScreen.material = w.tvMats[Math.floor(f / 3 + (Math.floor(f / 11) % 2)) % 4];
  const [tc, tr] = ringCell(litIdx(f)); w.tvDot.position.set(-0.9 + (tc - 2) * 0.14, 0.92 + (2.5 - tr) * 0.1, -1.79);
  const rew = ramp(f, FLIP_HOME, B.months), spin = f * (0.9 + 0.5 * Math.sin(f * 0.05));
  w.reels.forEach((r, i) => { r.rotation.z = (i % 2 ? -1 : 1) * spin * 0.5; r.rotation.y = 0; });
  w.reels.forEach((r, i) => { if (i >= 2) { r.rotation.z = 0; r.rotation.y = (i % 2 ? -1 : 1) * spin * 0.5; } });
  w.counter.material = w.counterMats[Math.floor(f / 4) % 2]; w.cassette.position.x = HOME[0] - 1.0 + 0.02 * Math.sin(f * 0.6) * (1 - 0.5 * rew);
  w.fan.rotation.y = f * 0.25; w.clockHand.rotation.z = -f * 0.05; w.cone.rotation.z = 0.12 * Math.sin(f * 0.07); w.cone.position.y = 2.45 + 0.05 * Math.sin(f * 0.1);
  w.moths.forEach((m, i) => { const a = f * (0.11 + i * 0.02) + i * 1.7; m.position.set(w.truckLamp.position.x + Math.cos(a) * 0.35, w.truckLamp.position.y + Math.sin(a * 1.3) * 0.25, w.truckLamp.position.z + Math.sin(a) * 0.3); });
  w.truckLamp.scale.setScalar(1 + 0.1 * Math.sin(f * 0.4));
  // ---------------- control room ----------------
  w.monitors.forEach((m, i) => { m.material = w.monMats[(Math.floor(f / 5) + i * 7 + (i % 3)) % 4]; });
  w.ctrlReels.forEach((r, i) => { r.rotation.z = (i ? 1 : -1) * f * 0.35 * (1 - 0.7 * ramp(f, B.broken, B.broken + 10)); });
  w.jog.rotation.y = f * 0.3 * (1 - 0.8 * ramp(f, B.broken, B.broken + 12)); w.ctrlLamp.scale.setScalar(1 + 0.25 * Math.sin(f * 0.3));
  const dt = (f - CLIP_DROP) / 30, held: V3 = Cm(-1.6, 0.95, -1.45);
  w.clip.visible = sec === 'control';
  if (dt < 0) { poseWorld(w.clip, held); w.clip.rotation.set(0.3, 0.2, 0.5); }
  else { const y = Math.max(0.03, 0.95 - 4.9 * dt * dt * 2.2); poseWorld(w.clip, [held[0] - 0.1 * Math.min(dt, 0.4) * 3, y, held[2] + 0.5 * Math.min(1, dt * 2)]); w.clip.rotation.set(0.3 + dt * 5 * (y > 0.04 ? 1 : 0), 0.2 + dt * 3, 0.5); }
  // ---------------- jukebox ----------------
  w.jukeBulbs.forEach((b, k) => { b.material = (k + Math.floor(f / 3)) % 4 < 2 ? w.bulbOn : w.bulbOff; });
  w.vinyl.children.forEach((ch, i) => { if (i > 0) ch.rotation.y = f * 0.25; });
  // ---------------- chamber: five loops trace (one every 9 frames), beads ride them ----------------
  w.loops.forEach((l, k) => { const t0 = B.looped - 2 + k * 9; l.visible = f >= t0; l.scale.setScalar(1); });
  w.beads.forEach((b, k) => {
    const t0 = B.looped - 2 + k * 9; b.visible = f >= t0 - 2 && sec === 'stage';
    const u = ((((f - t0) * (0.012 + k * 0.0015) + k * 0.2) % 1) + 1) % 1, p = w.loopCurves[k].getPointAt(Math.min(0.999, u)); b.position.set(p.x, p.y, p.z + CHAMBER_Z);
  });
  w.loops.forEach((l) => l.position.set(0, 0, 0));
  w.gears.forEach((g, i) => { g.rotation.z = f * 0.05 * (i % 2 ? -1 : 1) * (1 + i * 0.2); });
  w.pegs.forEach((p, i) => p.scale.setScalar(1 + 0.25 * Math.max(0, Math.sin(f * 0.25 - i * 0.7))));
}

/** the ONE red ring: a hand-drawn loop around the board (Errata accent) */
function ringGeo(center: THREE.Vector3, cam: Cam, rx: number, ry: number, p: number) {
  const fwd = new THREE.Vector3(cam.pos[0] - center.x, cam.pos[1] - center.y, cam.pos[2] - center.z).normalize();
  const right = new THREE.Vector3(0, 1, 0).cross(fwd).normalize(), up = fwd.clone().cross(right).normalize();
  const pts: THREE.Vector3[] = [], n = 56, a0 = 2.2, span = Math.PI * 2 * 1.06 * Math.max(0.03, p);
  for (let i = 0; i <= n; i++) {
    const a = a0 + span * (i / n), wob = 1 + 0.03 * Math.sin(a * 3 + 1) + 0.05 * (i / n);
    pts.push(center.clone().addScaledVector(right, Math.cos(a) * rx * wob).addScaledVector(up, Math.sin(a) * ry * wob).addScaledVector(fwd, 0.06));
  }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 72, 0.022, 6, false);
}
void ACCENT;

// ---------- actors ----------
const slapUp = (f: number, list: number[]): number => Math.max(0, ...list.map((s) => { const t = f - s; return t >= -14 && t < 0 ? E.smooth((t + 14) / 14) : t >= 0 && t < 5 ? 1 - E.out(t / 4) : 0; }));
type Mix = {armR: Pose['armR']; armR2?: Pose['armR']; mixR: number};
const slapArm = (f: number, list: number[], rest: Pose['armR'] = 'hang'): Mix => ({armR: rest, armR2: 'up', mixR: Math.round(slapUp(f, list) * 25) / 25});

function stageActors(f: number, c: Cam): Actor[] {
  const out: Actor[] = [];
  // Larson: deadpan calm, points at the board, slaps the buzzer, then smug
  const lex = at<Pose['expr']>([[0, 'deadpan'], [B.except, 'deadpan'], [B.calm, 'deadpan'], [B.four + 4, 'smug'], [B.again2, 'sly'], [B.s45, 'smug'], [B.never15, 'sly'], [B.comes - 4, 'smug']], f);
  const pointing = f < B.nobody + 8;
  const lA: Mix = pointing ? {armR: 'up', mixR: 0} : slapArm(f, SLAPS);
  out.push(actor('larson', LARSON, {expr: lex, armR: lA.armR, armR2: lA.armR2, mixR: lA.mixR, armL: f >= B.k110 ? 'hip' : 'hang', look: pointing ? 0.5 : -0.2, props: []}, f, 1));
  // the rival (red dress): smirks, covers her eyes on "lose everything", slaps her podium, shrugs
  const cover = f >= B.lose - 3 && f < B.lose + 34;
  const rex = at<Pose['expr']>([[0, 'smug'], [B.lose - 4, 'shock'], [B.lose + 34, 'smug'], [B.another, 'laugh'], [B.again1 - 4, 'shock'], [B.zero, 'worried'], [B.never10 - 2, 'think']], f);
  const rA = slapArm(f, SLAPS_R, 'hip');
  out.push(actor('rival', RIVAL, {expr: rex, armL: cover ? 'mouth' : 'hip', armR: cover ? 'mouth' : f >= B.never10 - 2 && f < B.whammy10 + 20 ? 'shrug' : rA.armR, armR2: cover ? undefined : rA.armR2, mixR: cover ? 0 : rA.mixR,
    talk: talk(f, B.another, B.lunch + 12), look: -0.5}, f, 2));
  // rival 2 (purple sweater, glasses): the loud laugh, the jab, the jaw drop, the squint
  const r2ex = at<Pose['expr']>([[0, 'smile'], [B.hey - 6, 'laugh'], [B.again0, 'shock'], [B.wait - 2, 'sly'], [B.whammy10 + 10, 'worried']], f);
  const jab = f >= B.hey - 4 && f < B.sprinkles + 20;
  out.push(actor('rival2', RIVAL2, {expr: r2ex, armL: jab ? 'point' : f >= B.wait - 2 && f < B.k110 ? 'mouth' : 'hip', armR: f >= B.hey - 6 && f < B.lunch + 20 ? 'hip' : 'hang',
    talk: talk(f, B.hey, B.nerves + 10) || talk(f, B.lunch - 6, B.lunch + 18), lean: jab ? -5 + 3 * Math.sin(f * 0.6) : 0, look: -0.6}, f, 3));
  // the host: sweeps an arm at the board, leans in, then sweats and mops his brow; a mic in the left hand
  const hex = at<Pose['expr']>([[0, 'smile'], [B.free7 - 4, 'grin'], [B.again0, 'shock'], [B.audience + 20, 'worried'], [B.k110 - 6, 'worried']], f);
  const sweep = f >= LS(1) && f < LE(1) + 8, mop = f >= B.host9 + 6;
  const swp = sweep ? 0.5 + 0.5 * Math.sin(ramp(f, LS(1), LS(1) + 40) * Math.PI) : 0;
  out.push(actor('host', HOST, {expr: hex, armR: sweep ? 'point' : mop ? 'ear' : 'hip', armR2: sweep ? 'up' : mop ? 'mouth' : undefined, mixR: sweep ? Math.round(swp * 25) / 25 : mop ? Math.round((0.5 + 0.5 * Math.sin(f * 0.35)) * 25) / 25 : 0,
    armL: 'hold', propsL: ['mic'], lean: f >= B.free7 - 4 && f < B.again0 ? 9 : 0, look: 0.5, talk: talk(f, LS(1), LE(1)) * 0.8}, f, 4));
  // the crowd on the risers (seen only when the camera can see them): gasp, clap, laugh, cheer, freeze
  let shown = 0;
  SEATS.forEach((s, i) => {
    if (shown >= 7 || !visibleIn(s.p, c, 0.8)) return; shown++;
    const ph = Math.sin(f * 0.9 + i), freeze = f >= B.audience + 6 && f < B.wait - 2;
    let expr: Pose['expr'] = 'shock', armL: Pose['armL'] = 'hang', armR: Pose['armR'] = 'hang', mx = 0;
    if (f < LS(1)) { expr = 'shock'; }
    else if (f < LS(2)) { expr = 'grin'; armL = 'cross'; armR = 'hold'; mx = ph > 0 ? 1 : 0; }
    else if (f < LS(4)) { expr = 'shock'; }
    else if (f < LS(7)) { expr = 'laugh'; armL = i % 2 ? 'cross' : 'hang'; }
    else if (f < LS(9)) { expr = 'grin'; armL = 'up'; armR = 'up'; }
    else if (freeze) { expr = 'shock'; armL = 'hang'; armR = 'hang'; }
    else if (f < LS(12)) { expr = 'shock'; }
    else { expr = f < B.four15 ? 'shock' : 'smile'; }
    const st = freeze ? B.audience + 6 : f;
    out.push(extra(s.id, s.p, {expr, armL, armR, armR2: armR === 'hold' ? 'cross' : undefined, mixR: mx, look: s.p[0] > 0 ? -0.7 : 0.7, lean: freeze ? 0 : Math.round(3 * Math.sin(st * 0.2 + i) * (expr === 'laugh' ? 2 : 1) * 2) / 2}, freeze ? B.audience + 6 : f, s.seed));
  });
  return out;
}

function homeActors(f: number): Actor[] {
  const t = f - LS(3);
  const ex = at<Pose['expr']>([[0, 'deadpan'], [B.taped - 2, 'think'], [B.months, 'smug']], f);
  const press = f >= B.taped - 8 && f < B.months + 12;
  return [actor('larson', LARSON_H, {expr: ex, armL: press ? 'up' : 'hip', armL2: 'point', mixL: press ? Math.round((0.5 + 0.5 * Math.sin(t * 0.3)) * 25) / 25 : 0, armR: 'hold', look: -0.5, talk: 0}, f, 1)];
}
function controlActors(f: number): Actor[] {
  const scrub = f < B.broken + 4, dropped = f >= B.broken;
  const e0 = at<Pose['expr']>([[0, 'think'], [B.broken - 2, 'shock'], [B.paid, 'worried']], f), e1 = at<Pose['expr']>([[0, 'think'], [B.studied, 'sly'], [B.broken, 'think'], [B.paid, 'neutral']], f);
  const e2 = at<Pose['expr']>([[0, 'neutral'], [B.tape12, 'think'], [B.broken, 'worried'], [B.paid, 'smile']], f);
  const sc = Math.round((0.5 + 0.5 * Math.sin(f * 0.45)) * 25) / 25;
  return [
    actor('exec0', EXEC[0], {expr: e0, armR: dropped ? 'up' : 'hold', armL: dropped ? 'up' : 'hold', look: 0.6, lean: dropped && f < B.broken + 14 ? -8 : 0, talk: 0}, f, 5),
    actor('exec1', EXEC[1], {expr: e1, armR: scrub ? 'hip' : 'point', armR2: scrub ? 'hold' : undefined, mixR: scrub ? sc : 0, armL: 'hip', look: 0.5, lean: scrub ? 3 * (sc - 0.5) : 0}, f, 6),
    actor('exec2', EXEC[2], {expr: e2, armL: 'hold',armR: f >= B.paid ? 'wave' : 'hold', look: -0.6}, f, 7),
  ];
}
function jukeActors(f: number): Actor[] {
  const tap = 0.1 + 0.16 * (0.5 + 0.5 * Math.sin(f * 0.42));
  return [
    actor('hummer', HUM, {expr: f >= B.heard - 4 ? 'whistle' : 'smile', armL: 'hang', armR: 'hip', look: 0.5, lean: 4 * Math.sin(f * 0.14), talk: 0}, f, 8),
    actor('larson', LARSON_J, {expr: f >= B.hum - 4 ? 'smug' : 'deadpan', armL: 'hip', armR: 'hang', look: -0.4, walk: tap, lean: 3 * Math.sin(f * 0.21)}, f, 1),
  ];
}

// ---------- soft set swaps: the light preset glides across a whip so the swap is not a one-frame jump ----------
const SWAPS = [CUT_CTRL + 3, FLIP_HOME + 7, FLIP_STAGE + 7, LS(13) - 1, WHIP_JUKE + 7, WHIP_BACK + 7];
const mixLight = (a: Light, b: Light, t: number): Light => {
  const out: Record<string, unknown> = {};
  for (const k of Object.keys(a) as (keyof Light)[]) {
    const x = a[k], y = b[k];
    if (typeof x === 'number' && typeof y === 'number') out[k] = lerp(x, y, t);
    else if (typeof x === 'string' && typeof y === 'string' && x.startsWith('#')) out[k] = '#' + new THREE.Color(x).lerp(new THREE.Color(y), t).getHexString();
    else out[k] = t < 0.5 ? x : y;
  }
  return out as Light;
};

// ---------- the Short ----------
const lensFor = (c: Cam): {focus: number; cinf: number} => {
  const d = Math.hypot(c.pos[0] - c.look[0], c.pos[1] - c.look[1], c.pos[2] - c.look[2]);
  return {focus: d, cinf: c.fov <= 34 ? 12 : c.fov <= 41 ? 7 : 0};
};
const actorsAt = (f: number, c: Cam): Actor[] => {
  const sec = sectionFinal(f);
  return sec === 'home' ? homeActors(f) : sec === 'control' ? controlActors(f) : sec === 'juke' ? jukeActors(f) : stageActors(f, c);
};
/** heads on screen at f (world centre + radius): film/scripts/toon_faces.mjs checks captions and edges with it */
export function heads(f: number): Head[] { HEADS = []; actorsAt(f, camAt(f)); return HEADS; }
export const WHAMMYLOOP = {
  build: (e: Parameters<typeof buildWorld>[0]) => { W = buildWorld(e); return updateWorld; },
  frame: (f: number): FrameState => {
    const c = camAt(f), sec = sectionFinal(f);
    HEADS = [];
    const lightFor = (s: Section): Light => (s === 'home' ? LIGHTS.night : s === 'control' ? LIGHTS.interior : s === 'juke' ? LIGHT_JUKE : LIGHTS.stage);
    let light = lightFor(sec);
    const sw = SWAPS.find((x) => Math.abs(f - x) < 6);
    if (sw !== undefined) light = mixLight(lightFor(sectionFinal(sw - 1)), lightFor(sectionFinal(sw)), (f - sw + 6) / 12);
    const shadowAt: V3 = sec === 'home' ? Hm(0, 1, -1) : sec === 'control' ? Cm(0, 1, -1) : sec === 'juke' ? Jm(0, 1, -1) : c.look[2] < -14 ? [0, 3, CHAMBER_Z] : [0, 1, 0];
    return {cam: c, light, dof: lensFor(c), actors: actorsAt(f, c), shadowAt};
  },
};
void lerp; void lerp3; void walk;
