// "enigmarule": the Enigma never turns a letter into itself, so a guessed word ("WETTERBERICHT") can only sit where
// no letter meets itself, and the bombe only has to test the few slots that survive.
// Every beat is timed from the narration's word timings (public/voice/enigmarule.words.json), so a re-voiced script re-flows the Short.
//
// ACTION TIMELINE  (frame = the word's frame; A = story action lands 0-3 frames before it, D = reactor, E = FX, F = living
// background, G = foreground parallax, C = camera; B face/body is on every actor via expression + idle)
//  0-120 hook   A: key A pressed, a DIFFERENT bulb lights (never A)   E: bulb glow, "NEVER ITSELF" tag on the lampboard (in the world)
//               F: lamp dust motes, pendant lamps, tea steam   G: hanging strip line, desk lamp   C: macro push-in, pull back + orbit, low key close, CB face, bulb close
//  "never"(68)  A: key pressed again, bulb Q lights   "itself"(100): bulb A stays dark (the A lamp tries and fails)
//  122-301 context  "stares"(177) A: codebreaker studies the strip   "158"(212) D: clerk drops her tray, 20 strips flutter down
//               E: strips on floor, the 158 QUINTILLION board   F: clock hand, steam, trees in the windows   G: hanging strips, coat stand   C: pull-back reveal, face, high strip, sign, wide, face
//  303-426 mockery  "Just"(303) D: colleague speaks (mouth flaps)   "jokes"(349) D: clerk giggles (hand to mouth)   "You'll"(372) colleague sips tea (mug up)
//               C: orbit around the colleague, two-shots   F: steam, clock   G: hanging strips
//  428-525 pencil  "argue"(454) D: colleague rolls his eyes   "picks"(476) A: pencil leaves his ear (arm to ear), flies to the table   "smiles"(505) smile
//  527-629 weather  "weather"(563) A: pencil writes WETTERBERICHT letter by letter   "Those"(592) D: clerk leans in   E: guess strip fills   C: follow the pencil
//  631-753 strip  "slides"(700) A: the strip glides along the scrambled letters   "peers"(674) D: colleague leans over   C: moving dissolve macro, high wide
//  755-884 slots  "1"(755) strip at slot 1; "Crossed"(790) A: pencil draws a red X   "2"(807) D: clerk counts on fingers   "Crossed"(829) X   "3"(850) tile glows
//  886-951 wait  "Wait"(886) D: colleague points at the pencil, mug tilts   "pencil"(936) CB keeps sliding
//  953-1021 four  "Then"(953) A: strip flicks through the slots, X's pop fast (6 of 10)   "only 4"(980) D: clerk gasps   "slots"(993) 4 tiles glow
//  1023-1123 bombe  "carries"(1028) A: CB walks through HUT SIX door with the strip   "bombe"(1060) D: operator tips his cap   "drums"(1107) E: drums clatter, bulbs flicker
//  1125-1233 drums  "spin"(1141) A: drums spin   D: colleague watches, mouth open   "hunting"(1189) CB scans
//  1235-1327 you see  "You see"(1235) C: x-ray dive from the bombe to the table, A: the ONE red ring draws round the strip   "never turns"(1278) A: key A, bulb A refuses
//  1329-1433 sit  "guessed"(1342) A: the word hovers over the strip   "match"(1408) E: clashing letters flash red
//  1435-1588 slide  "Slide"(1435) A: strip slides, X on each clash   "parking"(1523) cut to the lot, analogy character (attendant) and little cars slide into spaces, crossed out one by one
//  1591-1667 survivors  A: four glowing tiles fly into the bombe   D: operator sets the drums
//  1670-1727 wrong  A: indicator lamps go out in a row on each "Wrong"   D: colleague bites his nails   C: whips
//  1729-1792 halt  "halts"(1762) A: every drum stops, silence, everyone freezes   C: push-in
//  1794-1853 end  "decodes"(1806) A: printout letters flip into WETTERBERICHT   "German"(1836) E: confetti, cast cheers, ironic banner  (clean hold after)
// Camera: 2 hard cuts (the lot at "parking", back to the bombe at "survivors"); everything else is a fast move then an orbiting drift.
import * as THREE from 'three';
import {Actor, FrameState, Light} from '../../toon/engine';
import {arm, drawToon, Outfit, Pose, poseKey} from '../../toon/cast';
import {aim, at, blinkAt, Cam, camFromKeys, CamKey, clamp, E, EaseName, idle, lerp, lerp3, ramp, talk, V3, walk} from '../../toon/motion';
import {LIGHTS} from '../../toon/lights';
import {ACCENT, buildWorld, CELL, CIPHER, CIPHER_X0, CIPHER_Z, drawStrip, GUESS, GUESS_Z, ALIVE, NSLOT, PARK, SLOT_Z, TOP, World} from './world';
import wordsJson from '../../../public/voice/enigmarule.words.json';
import voiceJson from '../../../public/voice/enigmarule.json';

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
const LE = (i: number) => LINES[i].endFrame;
export const DURATION = LE(LINES.length - 1) + 24;       // the punchline holds ~0.8 s

// ---------- cast (new for this Short) ----------
const CB_OUT: Outfit = {shirt: '#d9a21b', shirt2: '#f4ecd8', pattern: 'cardigan', pants: '#4a4a58', glasses: true, hair: 'side', hairCol: '#5a3a26'};
const CAST: Record<string, Outfit> = {
  codebreaker: {...CB_OUT, pencilEar: '#f2c53a'},
  codebreakerB: CB_OUT,
  colleague: {shirt: '#2b3a67', pants: '#232a44', bow: '#d4423e', moustache: true, hair: 'comb', hairCol: '#2a2020', slim: true},
  clerk: {shirt: '#4f8a4a', shirt2: '#f4ecd8', pants: '#3f6a3c', hair: 'curly', hairCol: '#6a4a2e', size: 'teen'},
  operator: {shirt: '#8a8d96', pants: '#767980', hat: 'cap', hatCol: '#8a8d96', size: 'big', hairCol: '#3a3a40'},
  attendant: {shirt: '#f08a24', shirt2: '#f4e04a', pattern: 'vest', pants: '#35506b', hat: 'cap', hatCol: '#2f5fb0'},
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
const baseId = (id: string) => (id === 'codebreakerB' ? 'codebreaker' : id);
const actor = (id: string, p: V3, pose: Pose, f: number, seed: number, extra: Partial<Actor> = {}): Actor => {
  const i = idle(f, seed);
  const ps: Pose = {blink: blinkAt(f, seed), headTilt: i.headTilt, bob: i.bob, ...pose, lean: (pose.lean ?? 0) + i.tilt};
  const h = headOf(CAST[id].size);
  HEADS.push({id: baseId(id), p: [p[0] + i.sway, p[1] + h.dy + (ps.bob ?? 0) * 2.25, p[2]], r: h.r, moving: (ps.walk ?? -1) >= 0});
  return {key: poseKey(id, ps), draw: (g) => drawToon(g, CAST[id], ps), x: p[0] + i.sway, y: p[1], z: p[2], ...extra};
};
const headAt = (p: V3, id: string): V3 => [p[0], p[1] + headOf(CAST[id].size).dy, p[2]];

// ---------- places ----------
const CB0: V3 = [2.0, 0, -3.3], COL0: V3 = [0.6, 0, -3.3], CLK0: V3 = [3.4, 0, -1.2];
const DOOR: V3 = [5.0, 0, -2.75];
const CBB: V3 = [9.0, 0, -2.4], CBB2: V3 = [11.8, 0, -2.3], COLB: V3 = [13.3, 0, -1.7], CLKB: V3 = [14.6, 0, -1.0], OPR: V3 = [10.0, 0, -3.3];
const ATT: V3 = [PARK[0] - 1.6, 0, PARK[2] + 2.2];
const DEAD = Array.from({length: NSLOT}, (_, i) => i).filter((i) => !ALIVE.includes(i));
const slotX = (o: number) => CIPHER_X0 + o * CELL + CELL / 2;

// ---------- the beats ----------
export const B = {
  never: cue(0, 'never'), itself0: cue(0, 'itself'), anything: cue(0, 'anything'),
  stares: cue(1, 'stares'), message: cue(1, 'message'), q158: cue(1, '158'), possible: cue(1, 'possible'), settings1: cue(1, 'settings'),
  just: cue(2, 'just'), jokes: cue(2, 'jokes'), youll: cue(2, "you'll"), ice: cue(2, 'ice'),
  cb3: cue(3, 'codebreaker'), argue: cue(3, 'argue'), picks: cue(3, 'picks'), pencil3: cue(3, 'pencil'), smiles: cue(3, 'smiles'),
  bets: cue(4, 'bets'), holds: cue(4, 'holds'), weather4: cue(4, 'weather'), those: cue(4, 'those'), morning: cue(4, 'morning'),
  writes: cue(5, 'writes'), strip5: cue(5, 'strip'), slides: cue(5, 'slides'), scrambled: cue(5, 'scrambled'), text5: cue(5, 'text'),
  s1: cue(6, '1'), cross1: cue(6, 'crossed', 0), s2: cue(6, '2'), cross2: cue(6, 'crossed', 1), s3: cue(6, '3'), alive: cue(6, 'alive'),
  wait: cue(7, 'wait'), beating: cue(7, 'beating'), pencil7: cue(7, 'pencil'),
  then8: cue(8, 'then'), only: cue(8, 'only'), slots8: cue(8, 'slots'), survive: cue(8, 'survive'),
  carries: cue(9, 'carries'), bombe9: cue(9, 'bombe'), clatter: cue(9, 'clattering'), drums9: cue(9, 'drums'),
  its: cue(10, 'its'), spin: cue(10, 'spin'), hunting: cue(10, 'hunting'), fits: cue(10, 'fits'),
  you: cue(11, 'you'), see: cue(11, 'see'), enigma11: cue(11, 'enigma'), turns: cue(11, 'turns'), itself11: cue(11, 'itself'),
  so12: cue(12, 'so'), guessed: cue(12, 'guessed'), cant: cue(12, 'cant'), match: cue(12, 'match'),
  slide13: cue(13, 'slide'), cross13: cue(13, 'cross'), clash: cue(13, 'clash'), like: cue(13, 'like'), parking: cue(13, 'parking'), already: cue(13, 'already'), car: cue(13, 'car'),
  surv: cue(14, 'survivors'), settings14: cue(14, 'settings'), tests: cue(14, 'tests'),
  w0: cue(15, 'wrong', 0), w1: cue(15, 'wrong', 1), w2: cue(15, 'wrong', 2), w3: cue(15, 'wrong', 3),
  then16: cue(16, 'then'), halts: cue(16, 'halts'), once: cue(16, 'once'),
  strip17: cue(17, 'strip'), decodes: cue(17, 'decodes'), plain: cue(17, 'plain'), german: cue(17, 'german'),
};

// ---------- camera ----------
type Shot = {f: number; pos: V3; look: V3; fov: number; roll?: number; move?: number; ease?: EaseName; cut?: boolean; drift?: {pos?: V3; look?: V3; fov?: number; roll?: number; orbit?: number}};
const orbitAbout = (pos: V3, look: V3, deg: number): V3 => {
  const a = (deg * Math.PI) / 180, x = pos[0] - look[0], z = pos[2] - look[2];
  return [look[0] + x * Math.cos(a) + z * Math.sin(a), pos[1], look[2] - x * Math.sin(a) + z * Math.cos(a)];
};
const add3 = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const CBH = headAt(CB0, 'codebreaker'), COLH = headAt(COL0, 'colleague'), CLKH = headAt(CLK0, 'clerk');
const CBBH = headAt(CBB2, 'codebreaker'), COLBH = headAt(COLB, 'colleague'), CLKBH = headAt(CLKB, 'clerk'), OPRH = headAt(OPR, 'operator'), ATTH = headAt(ATT, 'attendant');
/** a macro shot: camera position + look point */
const M = (pos: V3, look: V3, fov: number, roll = 0) => ({pos, look, fov, roll});
type AimO = Parameters<typeof aim>[1];
const A = (F: V3, o: AimO) => aim(F, o);
const PK = (x: number, y: number, z: number): V3 => [PARK[0] + x, PARK[1] + y, PARK[2] + z];

const SHOTS: Shot[] = [
  // ---- HOOK: the lampboard and the NEVER ITSELF tag, already moving ----
  {f: 0, ...M([-2.7, 1.5, -0.7], [-2.9, 1.3, -2.6], 40, -3), move: 0, drift: {pos: [0.12, -0.02, -0.25], orbit: -6}},
  {f: B.anything - 3, ...M([-1.3, 1.8, -0.2], [-2.0, 1.0, -2.5], 42, 2), move: 12, drift: {pos: [0.2, 0, -0.2]}},
  {f: B.never - 10, ...M([-3.3, 1.22, -1.5], [-2.9, 1.13, -2.5], 30, -3), move: 10, drift: {pos: [0.1, 0.03, -0.1]}},
  {f: B.never + 14, ...A(CBH, {X: 700, Y: 820, R: 120, az: -14, el: 2, fov: 38, roll: 2}), move: 11, drift: {pos: [0.1, 0, -0.1]}},
  {f: B.itself0 - 4, ...M([-2.6, 1.75, -1.8], [-2.9, 1.05, -2.5], 34, 2), move: 10, drift: {pos: [0.12, 0, -0.1], orbit: 6}},
  // ---- context ----
  {f: 122, ...M([0.2, 1.2, -1.5], [0.2, 0.93, -2.6], 34, 3), move: 10, drift: {pos: [0.1, 0.0, -0.05], orbit: -5}},
  {f: 146, ...A(CBH, {X: 540, Y: 900, R: 78, az: 10, el: 7, fov: 46, roll: -2}), move: 14, drift: {pos: [0.1, 0, -0.2]}},
  {f: B.stares - 3, ...A(CBH, {X: 430, Y: 800, R: 210, az: 14, el: 0, fov: 38, roll: 2}), move: 11, drift: {pos: [-0.05, 0, -0.1]}},
  {f: B.message - 2, ...M([1.0, 1.65, -1.3], [0.6, 0.92, -2.5], 40, 3), move: 10, drift: {pos: [0.1, 0, -0.1]}},
  {f: B.q158 - 3, ...A(CLKH, {X: 540, Y: 820, R: 150, az: -12, el: 2, fov: 40, roll: -2}), move: 10, drift: {pos: [0.05, 0, -0.1]}},
  {f: B.q158 + 26, ...M([2.0, 2.3, -0.2], [4.1, 2.3, -3.5], 38, -2), move: 12, drift: {pos: [0.2, 0, -0.1]}},
  {f: B.possible - 3, ...A(CLKH, {X: 520, Y: 900, R: 78, az: -22, el: 8, fov: 46, roll: 2}), move: 12, drift: {pos: [-0.1, 0, -0.2]}},
  {f: B.settings1 + 1, ...A(CBH, {X: 600, Y: 800, R: 190, az: -16, el: 0, fov: 38, roll: -2}), move: 11, drift: {pos: [0, 0, -0.1]}},
  // ---- mockery ----
  {f: B.just - 3, ...A(COLH, {X: 540, Y: 800, R: 170, az: 12, el: 0, fov: 38, roll: 2}), move: 11, drift: {pos: [-0.05, 0, -0.1]}},
  {f: B.jokes - 22, ...A(COLH, {X: 560, Y: 880, R: 85, az: -26, el: 4, fov: 44, roll: -2}), move: 12, drift: {pos: [0.1, 0, -0.2]}},
  {f: B.jokes, ...A(CLKH, {X: 540, Y: 800, R: 145, az: 6, el: 0, fov: 40, roll: 2}), move: 10, drift: {pos: [0, 0, -0.1]}},
  {f: B.youll - 3, ...A(COLH, {X: 460, Y: 760, R: 200, az: -10, el: -2, fov: 36, roll: -3}), move: 11, drift: {pos: [0.06, 0, -0.1]}},
  {f: B.ice - 6, ...A(CLKH, {X: 700, Y: 900, R: 70, az: -30, el: 6, fov: 46, roll: 2}), move: 13, drift: {pos: [0.1, 0, -0.25]}},
  // ---- the pencil ----
  {f: B.cb3 - 3, ...A(CBH, {X: 540, Y: 800, R: 200, az: -6, el: 0, fov: 38, roll: -2}), move: 11, drift: {pos: [0.05, 0, -0.1]}},
  {f: B.argue - 3, ...A(COLH, {X: 560, Y: 820, R: 150, az: 8, el: 0, fov: 40, roll: 2}), move: 10, drift: {pos: [0, 0, -0.1]}},
  {f: B.picks - 7, ...A(CBH, {X: 600, Y: 780, R: 240, az: 12, el: -2, fov: 36, roll: -3}), move: 10, drift: {pos: [-0.06, 0, -0.08]}},
  {f: B.pencil3 - 3, ...M([2.0, 1.4, -1.5], [1.5, 0.95, -2.4], 32, 3), move: 10, drift: {pos: [-0.1, 0, -0.1], orbit: 6}},
  {f: B.smiles - 5, ...A(CBH, {X: 540, Y: 820, R: 230, az: -12, el: 0, fov: 36, roll: 2}), move: 10, drift: {pos: [0.05, 0, -0.1]}},
  // ---- the weather bet ----
  {f: B.bets - 3, ...A(CBH, {X: 480, Y: 780, R: 170, az: 8, el: 3, fov: 40, roll: -2}), move: 11, drift: {pos: [0.1, 0, -0.1]}},
  {f: B.holds - 4, ...M([1.8, 1.8, -0.6], [3.9, 1.75, -3.5], 40, -2), move: 11, drift: {pos: [0.2, 0, -0.1]}},
  {f: B.weather4 - 5, ...M([-0.1, 1.35, -1.45], [0.4, 0.95, -2.3], 36, 3), move: 10, drift: {pos: [0.3, 0, -0.05], orbit: 10}},
  {f: B.those - 3, ...A(CLKH, {X: 560, Y: 820, R: 150, az: -14, el: 2, fov: 40, roll: 2}), move: 10, drift: {pos: [0, 0, -0.1]}},
  {f: B.morning - 4, ...M([0.5, 1.7, -1.1], [0.9, 1.0, -2.5], 38, -3), move: 11, drift: {pos: [0.1, 0, -0.1]}},
  // ---- the strip ----
  {f: B.writes - 6, ...A(CBH, {X: 500, Y: 800, R: 200, az: 10, el: 0, fov: 38, roll: 2}), move: 11, drift: {pos: [0.05, 0, -0.1]}},
  {f: B.weather4 + 88, ...M([0.45, 1.25, -1.5], [0.4, 0.95, -2.35], 34, -3), move: 10, drift: {pos: [0.1, 0.02, -0.05], orbit: -8}},
  {f: B.strip5 - 6, ...A(COLH, {X: 540, Y: 800, R: 150, az: -8, el: 0, fov: 40, roll: 2}), move: 11, drift: {pos: [0.04, 0, -0.1]}},
  {f: B.slides - 4, ...M([-1.3, 1.4, -1.2], [0.2, 0.93, -2.4], 40, 3), move: 10, drift: {pos: [0.3, 0, -0.1]}},
  {f: B.scrambled - 4, ...M([0.5, 2.3, -0.6], [0.5, 0.9, -2.5], 44, -3), move: 11, drift: {pos: [0.1, 0, -0.1], orbit: 8}},
  {f: B.text5, ...A(CBH, {X: 540, Y: 800, R: 210, az: -8, el: 0, fov: 38, roll: 2}), move: 10, drift: {pos: [0.05, 0, -0.1]}},
  // ---- slots ----
  {f: B.s1 - 8, ...M([-0.5, 1.15, -1.5], [-0.65, 0.94, -2.2], 32, 3), move: 10, drift: {pos: [0.1, 0, -0.05], orbit: -7}},
  {f: B.cross1 - 5, ...M([-0.4, 1.0, -1.7], [-0.8, 0.95, -2.12], 28, -3), move: 9, drift: {pos: [0.05, 0, -0.05]}},
  {f: B.s2 - 4, ...A(CLKH, {X: 540, Y: 820, R: 140, az: 6, el: 0, fov: 40, roll: 2}), move: 10, drift: {pos: [0, 0, -0.1]}},
  {f: B.cross2 - 6, ...M([-0.2, 1.05, -1.7], [-0.64, 0.95, -2.12], 28, 3), move: 9, drift: {pos: [0.05, 0, -0.05], orbit: 6}},
  {f: B.s3 - 4, ...A(CBH, {X: 540, Y: 800, R: 220, az: -10, el: 0, fov: 36, roll: -2}), move: 10, drift: {pos: [0.04, 0, -0.1]}},
  {f: B.alive - 6, ...M([0.3, 1.15, -1.6], [-0.3, 0.95, -2.15], 30, 2), move: 9, drift: {pos: [0.05, 0, -0.05], orbit: -6}},
  // ---- the quip ----
  {f: B.wait - 3, ...A(COLH, {X: 540, Y: 790, R: 200, az: 8, el: 0, fov: 38, roll: 2}), move: 11, drift: {pos: [0, 0, -0.1]}},
  {f: B.beating - 3, ...A(COLH, {X: 540, Y: 880, R: 90, az: -20, el: 4, fov: 44, roll: -2}), move: 11, drift: {pos: [0.1, 0, -0.2]}},
  {f: B.pencil7 - 3, ...A(CBH, {X: 600, Y: 800, R: 230, az: -6, el: 0, fov: 36, roll: 2}), move: 10, drift: {pos: [0.04, 0, -0.1]}},
  // ---- four survive (a whip into the montage, not a cut) ----
  {f: B.then8 - 2, ...M([0.6, 1.35, -1.3], [0.6, 0.95, -2.15], 40, 4), move: 6, drift: {pos: [0.2, 0, -0.1], orbit: 8}},
  {f: B.only - 3, ...A(CLKH, {X: 540, Y: 800, R: 160, az: -10, el: 0, fov: 40, roll: -2}), move: 9, drift: {pos: [0, 0, -0.1]}},
  {f: B.slots8 - 3, ...M([1.0, 1.4, -1.2], [0.8, 0.95, -2.15], 38, 3), move: 9, drift: {pos: [0.15, 0, -0.1], orbit: -8}},
  // ---- the walk to the bombe ----
  {f: B.carries - 5, ...M([2.6, 1.6, -0.4], [5.0, 1.5, -2.75], 40, -2), move: 11, drift: {pos: [0.5, 0, -0.1]}},
  {f: B.bombe9 - 8, ...A(OPRH, {X: 540, Y: 850, R: 130, az: -10, el: 0, fov: 42, roll: 2}), move: 10, drift: {pos: [0.1, 0, -0.1]}},
  {f: B.clatter - 5, ...M([12.5, 1.8, -0.4], [15.4, 2.9, -4.4], 44, -2), move: 11, drift: {pos: [-0.3, 0, -0.1]}},
  {f: cue(9, 'wall') - 3,...A(CBBH, {X: 540, Y: 900, R: 70, az: 0, el: 8, fov: 48, roll: 2}), move: 12, drift: {pos: [0.1, 0, -0.2]}},
  // ---- the bombe ----
  {f: B.its - 3, ...M([9.6, 1.5, -1.9], [9.9, 1.6, -4.4], 30, -3), move: 10, drift: {pos: [0.2, 0, -0.05], orbit: 8}},
  {f: B.spin + 2, ...A(COLBH, {X: 540, Y: 800, R: 160, az: -12, el: 0, fov: 40, roll: 2}), move: 10, drift: {pos: [0.04, 0, -0.1]}},
  {f: cue(10, 'setting') - 3, ...M([13.5, 2.0, -1.8], [13.0, 1.8, -4.4], 30, 3), move: 10, drift: {pos: [-0.2, 0, -0.05], orbit: -8}},
  {f: B.hunting - 3, ...A(CBBH, {X: 540, Y: 800, R: 200, az: 14, el: 0, fov: 38, roll: -2}), move: 10, drift: {pos: [0.04, 0, -0.1]}},
  {f: B.fits - 3, ...M([8.5, 2.6, 0.2], [11, 1.4, -4.4], 44, 2), move: 11, drift: {pos: [0.2, 0, -0.1], orbit: 7}},
  // ---- YOU SEE: the x-ray dive from the machine down to the table, the ring ----
  {f: B.you - 7, ...M([0.1, 1.7, -1.0], [0.2, 0.93, -2.4], 42, 4), move: 14, drift: {pos: [0.2, 0, -0.1], orbit: -8}},
  {f: B.enigma11 - 3, ...M([-3.3, 1.45, -1.2], [-2.9, 1.1, -2.55], 34, -2), move: 10, drift: {pos: [0.1, 0, -0.1]}},
  {f: B.turns - 3, ...M([-2.4, 1.5, -1.5], [-2.9, 1.02, -2.55], 28, 2), move: 9, drift: {pos: [-0.1, 0, -0.05], orbit: 6}},
  {f: B.itself11 - 3, ...M([-3.0, 1.75, -1.5], [-2.9, 1.0, -2.5], 30, -2), move: 9, drift: {pos: [0.1, 0, -0.05], orbit: -6}},
  // ---- the word cannot sit where a letter meets itself ----
  {f: B.so12 - 3, ...M([-0.7, 1.7, -1.3], [0.1, 1.1, -2.4], 40, 3), move: 10, drift: {pos: [0.3, 0, -0.1], orbit: 8}},
  {f: B.cant - 3, ...M([1.1, 1.5, -1.3], [0.6, 1.05, -2.4], 34, -3), move: 10, drift: {pos: [-0.2, 0, -0.1], orbit: -8}},
  {f: B.so12 + 56, ...M([-0.2, 1.9, -1.6], [0.4, 0.95, -2.45], 36, 3), move: 10, drift: {pos: [0.2, 0, -0.1]}},
  {f: B.match - 4, ...M([0.5, 1.25, -1.7], [0.35, 1.0, -2.5], 28, -3), move: 9, drift: {pos: [0.05, 0, -0.05], orbit: 6}},
  // ---- slide, cross out every clash ----
  {f: B.slide13 - 3, ...M([-0.9, 1.35, -1.2], [0.5, 0.95, -2.4], 40, 3), move: 10, drift: {pos: [0.4, 0, -0.1]}},
  {f: B.cross13 - 3, ...M([0.8, 1.15, -1.5], [0.5, 0.94, -2.15], 32, -3), move: 10, drift: {pos: [0.2, 0, -0.05], orbit: 7}},
  {f: B.clash - 3, ...M([1.6, 1.6, -1.2], [1.0, 0.95, -2.4], 40, 2), move: 10, drift: {pos: [-0.3, 0, -0.1]}},
  // ---- the analogy: the parking lot (HARD CUT 1) ----
  {f: B.like - 1, cut: true, ...A(ATTH, {X: 540, Y: 900, R: 60, az: 8, el: 10, fov: 46, roll: -2}), move: 0, drift: {pos: [0.1, 0, -0.2], orbit: 8}},
  {f: B.already - 4, ...A(ATTH, {X: 480, Y: 800, R: 170, az: -14, el: 0, fov: 40, roll: 2}), move: 10, drift: {pos: [0.04, 0, -0.1]}},
  {f: B.already + 14, ...M(PK(2.0, 1.5, 3.2), PK(0.2, 0.5, -1.4), 36, 3), move: 10, drift: {pos: [-0.3, 0, -0.1], orbit: -8}},
  {f: B.car - 2, ...M(PK(0.6, 1.2, 2.2), PK(0.6, 0.9, -1.2), 30, -3), move: 9, drift: {pos: [0.1, 0, -0.05], orbit: 6}},
  // ---- survivors into the bombe (HARD CUT 2) ----
  {f: B.surv - 1, cut: true, ...A(OPRH, {X: 540, Y: 800, R: 170, az: 10, el: 0, fov: 40, roll: 2}), move: 0, drift: {pos: [-0.1, 0, -0.1]}},
  {f: B.settings14 - 3, ...M([11.0, 1.7, -2.0], [10.1, 1.6, -4.4], 34, -3), move: 10, drift: {pos: [0.2, 0, -0.1], orbit: 7}},
  {f: B.tests - 8, ...A(CBBH, {X: 540, Y: 880, R: 80, az: -8, el: 6, fov: 46, roll: 2}), move: 12, drift: {pos: [0.1, 0, -0.2]}},
  // ---- wrong, wrong, wrong, wrong ----
  {f: B.w0 - 4, ...M([11.5, 2.0, -1.5], [11.0, 2.3, -4.4], 32, -3), move: 8, drift: {pos: [0.1, 0, -0.05], orbit: 5}},
  {f: B.w1 - 4, ...A(COLBH, {X: 560, Y: 800, R: 170, az: -10, el: 0, fov: 38, roll: 3}), move: 8, drift: {pos: [0, 0, -0.1]}},
  {f: B.w2 - 4, ...M([8.5, 2.0, -0.5], [12, 2.3, -4.4], 44, -2), move: 8, drift: {pos: [0.2, 0, -0.1]}},
  {f: B.w3 - 3, ...A(CLKBH, {X: 540, Y: 800, R: 170, az: 12, el: 0, fov: 38, roll: -2}), move: 8, drift: {pos: [0, 0, -0.1]}},
  // ---- every drum halts ----
  {f: B.then16 - 3, ...M([9.0, 1.8, 1.0], [11, 1.5, -4.4], 50, 2), move: 11, drift: {pos: [0.1, 0, -0.2]}},
  {f: B.halts - 10, ...M([9.9, 1.5, -2.3], [10.0, 1.55, -4.4], 26, -2), move: 9, drift: {pos: [0, 0, -0.1], orbit: 5}},
  {f: B.once - 4, ...A(CBBH, {X: 540, Y: 880, R: 75, az: 0, el: 4, fov: 46, roll: 0}), move: 11, drift: {pos: [0.0, 0, -0.15]}},
  // ---- the strip decodes ----
  {f: B.strip17 - 5, ...M([12.4, 2.7, 4.9], [13.4, 2.2, -1.0], 46, -2), move: 11, drift: {pos: [0.3, 0, -0.5]}},
  {f: B.decodes + 6, ...M([13.4, 2.95, 1.9], [13.4, 2.95, -0.6], 32, 2), move: 10, drift: {pos: [0, 0, -0.2]}},
  {f: B.german - 4, ...M([13.2, 2.0, 6.4], [13.2, 2.1, -1.5], 52, 0), move: 12, drift: {pos: [0, 0, -0.15], roll: 0}},
];
function keysFrom(shots: Shot[], end: number): CamKey[] {
  const K: CamKey[] = [];
  shots.forEach((s, i) => {
    const next = shots[i + 1], nf = next ? next.f : end;
    const arrive = Math.min(s.f + Math.max(24, Math.round((s.move ?? 12) * 1.5) + 8), nf - 1);
    if (s.cut) K.push({f: s.f, pos: s.pos, look: s.look, fov: s.fov, roll: s.roll ?? 0, cut: true});
    else K.push({f: arrive, pos: s.pos, look: s.look, fov: s.fov, roll: (s.roll ?? 0) * 0.25, ease: s.ease ?? 'smooth'});
    const d = s.drift ?? {};
    const dEnd = next?.cut ? nf - 1 : nf;
    const from = s.cut ? s.f : arrive;
    if (dEnd > from) {
      const orb = d.orbit ?? (i % 2 ? 1 : -1) * Math.min(12, 0.22 * (dEnd - from));
      K.push({f: dEnd, pos: add3(orbitAbout(s.pos, s.look, orb), d.pos ?? lerp3([0, 0, 0], [s.look[0] - s.pos[0], s.look[1] - s.pos[1], s.look[2] - s.pos[2]], 0.03)),
        look: add3(s.look, d.look ?? [0, 0, 0]), fov: s.fov + (d.fov ?? -1.5), roll: (s.roll ?? 0) * 0.25 + (d.roll ?? 0), ease: 'smooth'});
    }
  });
  return K;
}
/** every camera key stays inside its set */
const inside = (k: CamKey): CamKey => {
  const c = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
  if (k.pos[0] > 40) return {...k, pos: [c(k.pos[0], PARK[0] - 9, PARK[0] + 9), c(k.pos[1], 0.4, 4.5), c(k.pos[2], PARK[2] - 5, PARK[2] + 10)]};
  if (k.pos[0] > 5.4) return {...k, pos: [c(k.pos[0], 5.5, 21.6), c(k.pos[1], 0.4, 4.1), c(k.pos[2], -4.7, 7.6)]};
  return {...k, pos: [c(k.pos[0], -4.6, 5.3), c(k.pos[1], 0.4, 3.2), c(k.pos[2], -3.3, 7.2)]};
};
const KEYS = keysFrom(SHOTS, DURATION).map(inside);
KEYS.forEach((k, i) => { if (i && k.f < KEYS[i - 1].f) throw new Error(`camera keys out of order at frame ${k.f}`); });
const KICKS = [{f: B.cross1, a: 0.6}, {f: B.cross2, a: 0.6}, {f: B.q158 + 2, a: 0.5}, {f: B.see, a: 0.8}, {f: B.halts, a: 0.7}, {f: B.german, a: 0.9}];
export function camAt(f: number): Cam { return camFromKeys(KEYS, f, {kicks: KICKS.map((k) => ({...k, a: 0})), creep: 0.0009, hand: 0.0005, rollDrift: 0.12}); }
export const SHOT_COUNT = SHOTS.length;

// ---------- light ----------
const LIGHT_HUT = LIGHTS.interior;
const LIGHT_MACRO: Light = {...LIGHTS.golden, sunI: 1.9, hemi: 1.1, fog: '#f0d8b0', sunDisc: undefined, sunSize: 0};
const LIGHT_BOMBE: Light = {...LIGHTS.night, hemi: 1.15, sky: '#8fa8f0', ground: '#4a4a96'};
const mixLight = (a: Light, b: Light, t: number): Light => {
  if (t <= 0) return a; if (t >= 1) return b;
  const col = (x: string | undefined, y: string | undefined, d: string) => '#' + new THREE.Color(x ?? d).lerp(new THREE.Color(y ?? d), t).getHexString();
  const n = (x: number | undefined, y: number | undefined, d = 0) => lerp(x ?? d, y ?? d, t);
  return {sky: col(a.sky, b.sky, '#fff'), ground: col(a.ground, b.ground, '#fff'), hemi: n(a.hemi, b.hemi), sun: col(a.sun, b.sun, '#fff'), sunI: n(a.sunI, b.sunI), az: n(a.az, b.az), el: n(a.el, b.el),
    fog: col(a.fog, b.fog, '#fff'), fogNear: n(a.fogNear, b.fogNear), fogFar: n(a.fogFar, b.fogFar), skyTop: col(a.skyTop, b.skyTop, '#fff'), skyHor: col(a.skyHor, b.skyHor, '#fff'),
    sunDisc: col(a.sunDisc, b.sunDisc, '#000'), sunSize: n(a.sunSize, b.sunSize), sat: n(a.sat, b.sat, 1), gain: col(a.gain, b.gain, '#fff'), lift: col(a.lift, b.lift, '#000'), vig: n(a.vig, b.vig, 0.2), shadowExt: 14};
};
const TABLE_C: V3 = [0.3, 0.95, -2.4];
function lightAt(cam: Cam): Light {
  if (cam.pos[0] > 40) return {...LIGHTS.day, shadowExt: 14};
  const d = Math.hypot(cam.pos[0] - TABLE_C[0], cam.pos[1] - TABLE_C[1], cam.pos[2] - TABLE_C[2]);
  const hut = mixLight(LIGHT_HUT, LIGHT_MACRO, 1 - ramp(d, 2.2, 4.0));
  return mixLight(hut, LIGHT_BOMBE, ramp(cam.pos[0], 4.0, 6.4));
}

// ---------- tracks: the cast's walks ----------
type Route = {pts: V3[]; f0: number; f1: number};
const routeAt = (r: Route, f: number): {p: V3; w: number; dir: number} => {
  const seg = r.pts.slice(1).map((p, i) => Math.hypot(p[0] - r.pts[i][0], p[2] - r.pts[i][2])), L = seg.reduce((a, b) => a + b, 0);
  const t = E.smooth(ramp(f, r.f0, r.f1)), d = t * L;
  let acc = 0, i = 0; while (i < seg.length - 1 && acc + seg[i] < d) { acc += seg[i]; i++; }
  const u = seg[i] > 0 ? clamp((d - acc) / seg[i]) : 1, a = r.pts[i], b = r.pts[i + 1];
  const moving = f > r.f0 && f < r.f1;
  return {p: lerp3(a, b, u), w: moving ? walk(f, r.f0, 1, 0.55, d).phase : -1, dir: b[0] - a[0]};
};
const R_CB1: Route = {pts: [CB0, DOOR, CBB], f0: B.only, f1: B.bombe9 + 28};
const R_CB2: Route = {pts: [CBB, CBB2], f0: B.hunting + 30, f1: B.fits + 14};
const R_COL: Route = {pts: [COL0, [4.6, 0, -3.0], DOOR, COLB], f0: B.only - 5, f1: B.spin + 8};
const R_CLK: Route = {pts: [CLK0, [4.5, 0, -1.8], DOOR, CLKB], f0: B.slots8 + 2, f1: B.hunting + 4};
const place = (f: number, a: Route, b: Route | null, start: V3) => {
  if (f < a.f0) return {p: start, w: -1, dir: 1};
  if (b && f >= b.f0) return routeAt(b, f);
  return routeAt(a, f);
};

// ---------- the table-top timeline ----------
type KF = [number, number][];
const kf = (keys: KF, f: number) => {
  if (f <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) if (f < keys[i][0]) return lerp(keys[i - 1][1], keys[i][1], E.smooth(ramp(f, keys[i - 1][0], keys[i][0])));
  return keys[keys.length - 1][1];
};
const X1 = [B.cross1 + 2, B.cross2 + 2, B.then8 + 4, B.then8 + 10, B.then8 + 16, B.then8 + 22];        // first X's: slots 1, 2 then the montage 4, 6, 7, 10
const X1T = [0, 1, 3, 5, 6, 9];
const X2 = [B.slide13 + 14, B.slide13 + 25, B.slide13 + 36, B.slide13 + 48, B.slide13 + 60, B.slide13 + 71];   // the re-run (explanation): same six
const RESET = B.slide13 - 2;
const OFF: KF = [[0, -3.5], [B.slides - 2, -3.5], [B.scrambled + 6, 0], [B.cross1 - 6, 0], [B.s2 - 2, 1], [B.cross2 - 6, 1], [B.s3 - 2, 2], [B.then8 - 1, 2],
  [X1[2] - 3, 3], [X1[3] - 3, 5], [X1[4] - 3, 6], [X1[5] - 3, 9], [B.survive, 2], [B.so12 + 4, 2], [B.guessed + 8, 3], [B.slide13 - 2, 3],
  [X2[0] - 6, 0], [X2[1] - 6, 1], [X2[2] - 6, 3], [X2[3] - 6, 5], [X2[4] - 6, 6], [X2[5] - 6, 9], [X2[5] + 22, 2]];
const guessX = (off: number) => CIPHER_X0 + (GUESS.length * CELL) / 2 + off * CELL;
const LIFT = (f: number) => 0.32 * (E.smooth(ramp(f, B.so12 + 2, B.guessed + 10)) - E.smooth(ramp(f, B.match + 14, B.slide13 + 4)));
/** which pencil-tip events are alive: slot X's */
const PEV: {t: number; tile: number}[] = [...X1.map((t, i) => ({t, tile: X1T[i]})), ...X2.map((t, i) => ({t, tile: X1T[i]}))];

// ---------- the drums ----------
const speedAt = (f: number) => {
  if (f < B.carries) return 0.1;
  if (f < B.halts - 14) return lerp(0.1, f > B.surv ? 0.8 : 0.55, E.smooth(ramp(f, B.carries, B.bombe9 + 20))) + (f >= B.surv ? 0.2 * E.smooth(ramp(f, B.surv, B.surv + 20)) : 0) * 0;
  if (f < B.halts) return lerp(0.55, 0, E.smooth(ramp(f, B.halts - 14, B.halts)));
  return 0;
};
const ANG: number[] = []; { let a = 0; for (let f = 0; f <= DURATION + 2; f++) { a += speedAt(f) * (1 + 0.25 * Math.sin(f * 0.37)); ANG.push(a); } }

// ---------- world animation ----------
let W: World | null = null;
const show = (m: THREE.Object3D, on: boolean) => { m.visible = on; };
let lastKey = '';
let lastRing = -1;
const lamp = (w: World, ch: string) => w.lamps.find((l) => l.userData.ch === ch) as THREE.Mesh;

function updateWorld(f: number) {
  const w = W as World, cam = camAt(f), camV = new THREE.Vector3(...cam.pos);
  // ---- hut: living background ----
  w.pendants.forEach((p, i) => { p.rotation.z = 0.05 * Math.sin(f * 0.04 + i * 1.7); p.rotation.x = 0.03 * Math.sin(f * 0.05 + i); });
  w.clockHand.rotation.z = -f * (Math.PI * 2 / 60);
  w.hangStrips.forEach((s, i) => { const b = s.userData.base as THREE.Vector3; s.rotation.z = 0.18 * Math.sin(f * 0.07 + i * 0.9); s.rotation.x = 0.12 * Math.sin(f * 0.06 + i * 1.3); s.position.y = b.y + 0.01 * Math.sin(f * 0.1 + i); });
  w.trees.forEach((t, i) => { const g = t.userData.tg as THREE.Group; g.rotation.z = 0.02 * Math.sin(f * 0.05 + i); t.position.x = 0.18 * Math.sin(f * 0.09 + i * 1.3); t.position.y = 3.2 + 0.05 * Math.sin(f * 0.11 + i); });
  w.steam.forEach((s, i) => { const ph = ((f * 0.9 + i * 30) % 150) / 150; s.position.set(3.15 + 0.14 + Math.sin(ph * 6 + i) * 0.04, 1.33 + ph * 0.7, -2.7); s.scale.setScalar(0.5 + ph * 1.3); (s.material as THREE.MeshBasicMaterial).opacity = 0.5 * (1 - ph) * ramp(ph, 0, 0.1); });
  w.motes.forEach((m, i) => { const ph = ((f * 0.35 + i * 17) % 120) / 120; m.position.set(-1.25 + 0.28 * Math.sin(ph * 5 + i * 2) + (i % 4) * 0.08, TOP + 0.05 + ph * 0.5, -2.85 + 0.2 * Math.cos(ph * 4 + i)); (m.material as THREE.MeshBasicMaterial).opacity = 1; });
  // ---- hook lampboard: keys and bulbs ----
  w.lamps.forEach((l) => { l.material = w.lampOff; });
  const presses: [number, string, number][] = [[4, 'S', 20], [30, 'L', 20], [B.never - 4, 'Q', 22], [B.itself0 - 6, 'T', 22], [B.turns - 2, 'K', 28]];
  let pressed = 0;
  for (const [t0, ch, len] of presses) {
    const p = ramp(f, t0, t0 + 4) * (1 - ramp(f, t0 + len - 4, t0 + len));
    if (p > 0) { pressed = Math.max(pressed, p); if (p > 0.3) lamp(w, ch).material = w.lampOn; }
  }
  // the A bulb tries to light and dies (never itself): a quick flicker with no steady light
  const aTry = [B.itself0 - 6, B.itself11 - 2];
  for (const t0 of aTry) if (f >= t0 + 4 && f < t0 + 22) lamp(w, 'A').material = Math.sin((f - t0) * 1.9) > 0.5 && f < t0 + 12 ? w.lampOn : w.lampOff;
  w.keyA.position.y = 0.19 - 0.02 * pressed;
  w.tag.rotation.z = 0.012 * Math.sin(f * 0.08);
  // ---- clerk's tray: 20 strips fall and flutter ----
  w.fall.forEach((m, i) => {
    const t0 = B.q158 - 2 + (i % 5), t = (f - t0) / 30, r = (k: number) => Math.sin(i * 12.9898 + k * 78.233) * 0.5 + 0.5;
    if (t < 0) { m.visible = false; return; }
    m.visible = true;
    const x0 = CLK0[0] - 0.3 + r(1) * 0.4, y0 = 1.15, z0 = CLK0[2] + 0.2, land = 0.025 + 0.004 * i, fall = 0.9 + r(2) * 0.6;
    const y = Math.max(land, y0 - (t / fall) * (t / fall) * y0 * 0.8 - 0.4 * t);
    const air = y > land + 0.002;
    m.position.set(x0 + (r(3) - 0.5) * 1.6 * Math.min(1, t / fall) + (air ? 0.1 * Math.sin(t * 9 + i) : 0), y, z0 + (r(4) - 0.2) * 0.9 * Math.min(1, t / fall));
    m.rotation.set(air ? -Math.PI / 2 + 0.9 * Math.sin(t * 8 + i) : -Math.PI / 2, 0, air ? t * 5 + i : r(5) * 3);
  });
  // ---- the table: strips, slots, pencil, ring ----
  const off = kf(OFF, f), lift = LIFT(f);
  w.guess.mesh.position.set(guessX(off), TOP + 0.02 + lift, GUESS_Z);
  w.guess.mesh.rotation.z = lift > 0 ? 0.06 * Math.sin(f * 0.12) : 0;
  const nLet = Math.floor(E.linear(ramp(f, B.weather4, B.morning + 6)) * GUESS.length + (f >= B.morning + 6 ? 1 : 0)), nL = Math.min(GUESS.length, nLet);
  const near = Math.round(off), still = Math.abs(off - near) < 0.05, deadHere = still && DEAD.includes(near) && f >= B.so12 - 4 && f < B.slide13 + 90 && !(f > B.slide13 + 1 && f < X2[0] - 8);
  const hoverClash = f >= B.cant - 4 && f < B.slide13;
  const clashK = new Set<number>(deadHere || hoverClash ? CIPHER.clash[near] ?? [] : []);
  const key = `${nL}|${[...clashK].join(',')}|${hoverClash ? near : 'x'}`;
  if (key !== lastKey) {
    lastKey = key;
    const gl = GUESS.split('').map((c, i) => (i < nL ? c : ''));
    drawStrip(w.guess.canvas, gl, '#fff6d6', new Set(), clashK); w.guess.tex.needsUpdate = true;
    const cs = new Set<number>([...clashK].map((k) => near + k));
    drawStrip(w.cipher.canvas, CIPHER.letters, '#f1e6c4', new Set(), cs); w.cipher.tex.needsUpdate = true;
  }
  w.flashes.forEach((m, i) => {
    const ks = [...clashK]; const k = ks[i % Math.max(1, ks.length)];
    const on = k !== undefined && f >= B.cant && ks.length > 0 && i < ks.length * 2 && f < B.slide13 + 100;
    m.visible = on;
    if (on) { m.position.set(CIPHER_X0 + (near + k) * CELL + CELL / 2, TOP + 0.08 + 0.05 * Math.sin(f * 0.3 + i), CIPHER_Z + (i % 2 ? 0.08 : -0.02)); m.scale.setScalar(0.7 + 0.6 * Math.abs(Math.sin(f * 0.25 + i))); m.rotation.y = f * 0.2; }
  });
  w.xs.forEach((x, o) => {
    const k = X1T.indexOf(o), t1 = k >= 0 ? X1[k] : 1e9, t2 = k >= 0 ? X2[k] : 1e9;
    const s = f < RESET ? E.smooth(ramp(f, t1, t1 + 6)) : E.smooth(ramp(f, t2, t2 + 6));
    x.visible = s > 0.02; x.scale.setScalar(Math.max(0.01, s * (1 + 0.15 * Math.sin(ramp(f, f < RESET ? t1 : t2, (f < RESET ? t1 : t2) + 8) * Math.PI))));
  });
  w.glowTiles.forEach((g, o) => {
    const k = ALIVE.indexOf(o);
    const on = k >= 0 && ((f >= B.slots8 + k * 3 && f < RESET) || (f >= X2[5] + 6 + k * 3 && f < B.surv + 40));
    g.visible = on; g.scale.setScalar(1 + 0.08 * Math.sin(f * 0.3 + o));
    if (on) (g.material as THREE.MeshToonMaterial).emissiveIntensity = 0.8 + 0.5 * Math.sin(f * 0.25 + o);
  });
  // pencil
  const pc = w.pencil;
  show(pc, f >= B.picks - 8 && f < B.surv + 40);
  if (pc.visible) {
    const ear: V3 = [CB0[0] + 0.28, 1.72, CB0[2] + 0.02], rest: V3 = [1.75, TOP + 0.1, -2.05];
    const fly = E.smooth(ramp(f, B.picks, B.picks + 14));
    const wl = E.smooth(ramp(f, B.weather4 - 6, B.weather4 + 2)) * (1 - E.smooth(ramp(f, B.morning + 8, B.morning + 20)));
    const writeTip: V3 = [guessX(-3.5) - (GUESS.length * CELL) / 2 + (Math.min(nL, GUESS.length - 1) + 0.5) * CELL, TOP + 0.04 + 0.01 * Math.sin(f * 1.2), GUESS_Z + 0.02];
    const slideW = E.smooth(ramp(f, B.slides - 6, B.slides + 2)) * (1 - E.smooth(ramp(f, B.scrambled + 6, B.scrambled + 16)));
    const slideTip: V3 = [guessX(off) + (GUESS.length * CELL) / 2 + 0.03, TOP + 0.05, GUESS_Z];
    let evW = 0, evTip: V3 = rest;
    for (const ev of PEV) { const wv = E.smooth(ramp(f, ev.t - 9, ev.t - 2)) * (1 - E.smooth(ramp(f, ev.t + 3, ev.t + 10))); if (wv > evW) { evW = wv; evTip = [slotX(ev.tile), TOP + 0.045 + 0.02 * Math.sin(f * 1.5), SLOT_Z]; } }
    let tip = lerp3(rest, writeTip, wl); tip = lerp3(tip, slideTip, slideW); tip = lerp3(tip, evTip, evW);
    const use = Math.max(wl, slideW, evW);
    const tilt = lerp(0.25, 0.75, use);
    const base: V3 = [tip[0] + 0.24 * Math.cos(tilt), tip[1] + 0.24 * Math.sin(tilt), tip[2]];
    const p = lerp3(ear, base, fly); p[1] += 0.3 * Math.sin(fly * Math.PI);
    pc.position.set(...p); pc.rotation.set(0, 0.1 * (1 - fly), lerp(1.2, tilt, fly)); pc.rotation.y = 0.15;
  }
  // the ONE red ring: a hand-drawn loop round the strip, drawn on "see", undrawn after the line
  const rp = E.smooth(ramp(f, B.see - 5, B.see + 16)) * (1 - E.smooth(ramp(f, B.match - 14, B.match - 2)));
  const ringOn = rp > 0.02;
  show(w.ring, ringOn);
  if (ringOn && Math.abs(rp - lastRing) > 0.004) {
    lastRing = rp;
    const gx = guessX(kf(OFF, B.see)), cx = gx, cz = GUESS_Z - 0.02, rx = 1.3, rz = 0.24, n = 56, a0 = 3.6, span = Math.PI * 2 * 1.08 * rp;
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= n; i++) { const a = a0 + span * (i / n), wob = 1 + 0.04 * Math.sin(a * 3 + 1) + 0.06 * (i / n); pts.push(new THREE.Vector3(cx + Math.cos(a) * rx * wob, TOP + 0.05, cz + Math.sin(a) * rz * wob)); }
    w.ring.geometry.dispose(); w.ring.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 90, 0.014, 6, false);
  }
  void ACCENT;
  // ---- the bombe ----
  const ang = ANG[Math.min(ANG.length - 1, f)];
  w.drums.forEach((d, i) => { d.rotation.z = ang * (d.userData.spin as number) * (1 + (i % 3) * 0.2) * 0.9 + i; });
  w.bulbs.forEach((b, i) => {
    const col = b.userData.col as number, wt = [B.w0, B.w1, B.w2, B.w3];
    let on = Math.sin(f * 0.23 * (1 + (i % 5) * 0.13) + i * 2.1) > -0.35;
    if (f >= B.w0 - 2 && f < B.german) on = f < wt[col] - 2 && Math.sin(f * 0.23 + i) > -0.6;
    if (f >= B.halts - 6 && f < B.strip17) on = false;
    if (f >= B.strip17) on = true;
    b.material = on ? w.bulbOn : w.bulbOff;
  });
  w.steamB.forEach((s, i) => { const ph = ((f * 0.8 + i * 28) % 160) / 160; s.position.set(21.4 - ph * 0.3, 3.4 - ph * 0.0 + ph * 0.8, -3 + i * 1.8); s.scale.setScalar(0.6 + ph * 1.6); (s.material as THREE.MeshBasicMaterial).opacity = 0.45 * (1 - ph) * ramp(ph, 0, 0.1); });
  // four glowing tiles fly into the machine on "survivors"
  w.tiles.forEach((g, k) => {
    const t0 = B.surv + k * 7, t = ramp(f, t0, t0 + 24);
    show(g, f >= t0 && f < B.then16 + 4);
    const from: V3 = [CBB2[0] - 0.1, 1.25, CBB2[2] + 0.2], to: V3 = [OPR[0] + (k - 1.5) * 0.4, 1.75, -3.96];
    const p = lerp3(from, to, E.smooth(t)); p[1] += 0.5 * Math.sin(E.smooth(t) * Math.PI);
    g.position.set(...p); g.rotation.set(0, 0, 0.5 * (1 - t) * Math.sin(f * 0.3 + k)); g.lookAt(camV); g.scale.setScalar(0.9 + 0.2 * Math.sin(f * 0.3 + k));
  });
  // the decoded printout and the ending
  const po = w.printout;
  show(po.mesh, f >= B.strip17 - 4);
  po.mesh.scale.setScalar(Math.max(0.01, E.back(ramp(f, B.strip17 - 4, B.strip17 + 8))));
  po.mesh.rotation.z = 0.01 * Math.sin(f * 0.08);
  const nFlip = Math.floor(ramp(f, B.decodes + 2, B.german + 2) * (GUESS.length + 0.5)), pkey = `po${nFlip}`;
  if (pkey !== lastPo) { lastPo = pkey; drawStrip(po.canvas, GUESS.split('').map((c, i) => (i < nFlip ? c : '?')), '#f6f0dc', new Set(nFlip > 0 && nFlip <= GUESS.length ? [nFlip - 1] : []), new Set()); po.tex.needsUpdate = true; }
  show(w.banner, f >= B.german - 2);
  w.banner.position.y = 3.62 + 0.02 * Math.sin(f * 0.07); w.banner.scale.setScalar(Math.max(0.01, E.smooth(ramp(f, B.german - 2, B.german + 12))));
  w.confetti.forEach((m, i) => {
    const r = (k: number) => Math.sin(i * 12.9898 + k * 78.233) * 0.5 + 0.5, t0 = B.plain + (i % 8) * 2, t = (f - t0) / 30;
    const fall = 0.7 + r(2) * 0.4;
    if (t < 0 || f > DURATION - 12) { m.visible = false; return; }
    m.visible = true;
    const x = 11.2 + r(1) * 4.6 + 0.2 * Math.sin(t * 7 + i), z = -3.2 + r(3) * 4.4, y = Math.max(0.03, 4.2 - 4.2 * (t / fall) * (t / fall));
    m.position.set(x, y, z); m.rotation.set(y > 0.04 ? t * 9 + i : -Math.PI / 2, y > 0.04 ? t * 6 : 0, y > 0.04 ? t * 4 : r(4) * 3);
  });
  // ---- the parking lot (analogy) ----
  w.cars.forEach((c, o) => {
    const k = DEAD.indexOf(o), t0 = B.parking - 1 + (k >= 0 ? k : 9) * 8, t = E.smooth(ramp(f, t0, t0 + 14));
    show(c, k >= 0 && f >= t0 - 1 && f < B.surv);
    c.position.set(-5.4 + o * 1.2 - 8 * (1 - t), 0.0, -1.4);
    c.rotation.y = Math.PI / 2 + 0.03 * Math.sin(f * 0.5 + o) * (1 - t);
    const x = w.carX[o], tx = t0 + 15;
    show(x, k >= 0 && f >= tx && f < B.surv); x.scale.setScalar(Math.max(0.01, E.smooth(ramp(f, tx, tx + 6)))); x.position.y = 1.15 + 0.04 * Math.sin(f * 0.2 + o);
  });
  const fp = w.flag.geometry.attributes.position, fb = w.flag.userData.base as Float32Array;
  for (let i = 0; i < fp.count; i++) { const x = fb[i * 3], y = fb[i * 3 + 1]; fp.setZ(i, Math.sin(f * 0.25 + x * 6 + y) * 0.07 * (x + 0.3)); }
  fp.needsUpdate = true;
  (w.parkLamp.material as THREE.MeshToonMaterial).emissiveIntensity = 0.8 + 0.25 * Math.sin(f * 0.4) * Math.sin(f * 0.13);
}
let lastPo = '';

// ---------- actors ----------
const dirFlip = (d: number) => d < -0.001;
function actors(f: number, cam: Cam): Actor[] {
  const out: Actor[] = [];
  if (cam.pos[0] > 40) {
    const ex = at<Pose['expr']>([[0, 'bored'], [B.parking + 4, 'shock'], [B.already - 4, 'smug'], [B.car - 2, 'smile']], f);
    out.push(actor('attendant', ATT, {expr: ex, ...arm('R', [[0, 'hang'], [B.already - 6, 'point'], [B.car + 6, 'shrug']], f), ...arm('L', [[0, 'hip'], [B.parking, 'wave'], [B.already + 12, 'hip']], f), look: 0.5, lean: ex === 'shock' ? -4 : 0}, f, 21));
    return out;
  }
  const cbPic = f >= B.picks + 6;
  // codebreaker
  {
    const r = place(f, R_CB1, R_CB2, CB0), id = cbPic ? 'codebreakerB' : 'codebreaker';
    const ex = at<Pose['expr']>([[0, 'smile'], [B.never + 14, 'neutral'], [B.stares, 'think'], [B.settings1, 'worried'], [B.cb3, 'neutral'], [B.smiles - 2, 'smile'], [B.bets, 'think'], [B.weather4 + 4, 'smile'],
      [B.slides, 'smug'], [B.alive - 14, 'grin'], [B.wait + 10, 'smug'], [B.then8, 'neutral'], [B.hunting - 8, 'think'], [B.w0, 'neutral'], [B.then16, 'shock'], [B.decodes, 'smile'], [B.german - 2, 'grin']], f);
    const carry = f >= B.slots8 + 2 && f < B.surv + 10;
    const armR = arm('R', [[0, 'hang'], [B.picks - 8, 'ear'], [B.picks + 12, 'hold'], [B.surv + 6, 'hold'], [B.then16, 'up'], [B.decodes, 'up']], f, 10);
    const armL = arm('L', [[0, 'hang'], [B.picks + 10, 'hold'], [B.then16, 'up'], [B.german - 4, 'wave']], f, 10);
    out.push(actor(id, r.p, {expr: ex, ...armL, ...armR, walk: r.w, look: f < B.slots8 ? 0.2 : -0.3, lean: f >= B.weather4 && f < B.slides ? 5 : 0, props: carry ? ['page'] : undefined, propHand: 'R'}, f, 1, {flip: dirFlip(r.dir) && r.w >= 0}));
  }
  // colleague
  {
    const r = place(f, R_COL, null, COL0);
    const spk = talk(f, B.just - 2, B.just + 26) + talk(f, B.youll - 2, B.ice + 22) + talk(f, B.wait, LE(7) - 4);
    const ex = at<Pose['expr']>([[0, 'smug'], [B.just - 3, 'laugh'], [B.youll - 3, 'smug'], [B.ice + 4, 'laugh'], [B.cb3 + 4, 'smug'], [B.argue - 2, 'bored'], [B.picks + 10, 'smug'], [B.strip5, 'think'], [B.alive + 4, 'smug'],
      [B.wait, 'shock'], [B.then8, 'worried'], [B.spin, 'shock'], [B.hunting + 10, 'think'], [B.w1 - 8, 'worried'], [B.then16, 'shock'], [B.decodes, 'shock'], [B.german, 'laugh']], f);
    const nails = f >= B.w1 - 6 && f < B.then16;
    out.push(actor('colleague', r.p, {expr: ex, talk: Math.min(1, spk), ...arm('R', [[0, 'hold'], [B.jokes - 28, 'up'], [B.jokes - 8, 'hold'], [B.youll - 6, 'up'], [B.youll + 18, 'hold'], [B.wait - 2, 'up'], [B.wait + 40, 'hold'], [B.then16, 'up']], f, 14),
      ...arm('L', [[0, 'hip'], [B.wait - 3, 'point'], [B.wait + 50, 'hip'], [B.w1 - 6, 'mouth'], [B.then16, 'up']], f, 10), props: ['mug'], propHand: 'R', walk: r.w, look: f >= B.picks ? -0.4 : 0.1,
      lean: ex === 'laugh' ? 6 * Math.sin(f * 0.45) : f >= B.wait && f < B.wait + 40 ? -6 : f >= B.strip5 && f < B.alive ? 8 : nails ? 3 * Math.sin(f * 0.8) : 0}, f, 2, {flip: dirFlip(r.dir) && r.w >= 0}));
  }
  // clerk
  {
    const r = place(f, R_CLK, null, CLK0), tray = f < B.q158 - 2;
    const ex = at<Pose['expr']>([[0, 'smile'], [B.q158 - 3, 'shock'], [B.possible, 'worried'], [B.jokes, 'laugh'], [B.cb3, 'smile'], [B.those, 'think'], [B.s2 - 6, 'smile'], [B.only - 2, 'shock'], [B.slots8 + 8, 'worried'], [B.w1, 'worried'], [B.then16, 'shock'], [B.german, 'laugh']], f);
    out.push(actor('clerk', r.p, {expr: ex, ...arm('R', [[0, 'hold'], [B.q158 - 2, 'up'], [B.q158 + 22, 'hang'], [B.s2 - 6, 'up'], [B.cross2 + 6, 'hang'], [B.german, 'up']], f, 10),
      ...arm('L', [[0, 'hold'], [B.q158 - 2, 'up'], [B.q158 + 22, 'hang'], [B.jokes - 2, 'mouth'], [B.jokes + 24, 'hang'], [B.s1 + 20, 'up'], [B.cross1 + 14, 'hang'], [B.only - 2, 'mouth'], [B.slots8 + 14, 'hang'], [B.german, 'up']], f, 10),
      props: tray ? ['page'] : undefined, propHand: 'R', walk: r.w, look: -0.3, lean: f >= B.those && f < B.morning + 16 ? 8 : 0}, f, 3, {flip: dirFlip(r.dir) && r.w >= 0}));
  }
  // operator
  {
    const ex = at<Pose['expr']>([[0, 'bored'], [B.bombe9 - 6, 'smile'], [B.surv, 'think'], [B.w0, 'bored'], [B.then16, 'shock'], [B.german, 'grin']], f);
    out.push(actor('operator', OPR, {expr: ex, ...arm('R', [[0, 'hold'], [B.bombe9 - 10, 'wave'], [B.bombe9 + 16, 'hold'], [B.surv, 'point'], [B.surv + 20, 'hold'], [B.surv + 34, 'point'], [B.then16 - 4, 'hang'], [B.german - 2, 'up']], f, 10),
      ...arm('L', [[0, 'hip'], [B.surv + 6, 'hold'], [B.surv + 30, 'hip'], [B.german - 2, 'up']], f, 10), look: f >= B.surv ? 0.5 : -0.2}, f, 4));
  }
  return out;
}

// ---------- the Short ----------
const lensFor = (c: Cam): {focus: number; cinf: number} => {
  const d = Math.hypot(c.pos[0] - c.look[0], c.pos[1] - c.look[1], c.pos[2] - c.look[2]);
  return {focus: d, cinf: c.fov <= 34 ? 12 : c.fov <= 41 ? 7 : 0};
};
// caption chunks (same grouping as ToonCaptions) so a face is never left under a caption or cut by an edge
const CHUNKS: {text: string; f0: number}[] = [];
for (let i = 0; i < WORDS.length; i++) {
  const a = WORDS[i].w.replace(/^"|"$/g, ''), b = WORDS[i + 1]?.w.replace(/^"|"$/g, '');
  if (b && !/[.,!?]$/.test(a) && (a.length <= 4 || b.length <= 3) && (a + b).length <= 12) { CHUNKS.push({text: `${a} ${b}`, f0: WORDS[i].f}); i++; } else CHUNKS.push({text: a, f0: WORDS[i].f});
}
const CUT1 = B.like - 1, CUT2 = B.surv - 1;
const camObj = new THREE.PerspectiveCamera(40, 1080 / 1920, 0.05, 2500);
const BAD_CACHE = new Map<number, Set<string>>();
/** ids whose head is bad at frame f: partly outside the frame, wider than ~58%, or under the caption chunk */
function badIds(f: number): Set<string> {
  const hit = BAD_CACHE.get(f);
  if (hit) return hit;
  const saved = HEADS; HEADS = []; const c = camAt(f); actors(f, c); const hs = HEADS; HEADS = saved;
  const bad = new Set<string>();
  camObj.position.set(...c.pos); camObj.up.set(0, 1, 0); camObj.lookAt(...c.look); camObj.rotateZ((c.roll * Math.PI) / 180); camObj.fov = c.fov; camObj.updateProjectionMatrix(); camObj.updateMatrixWorld();
  const up = new THREE.Vector3(0, 1, 0).applyQuaternion(camObj.quaternion), right = new THREE.Vector3(1, 0, 0).applyQuaternion(camObj.quaternion), fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(camObj.quaternion);
  const ci = CHUNKS.findIndex((k, j) => f >= k.f0 && (j === CHUNKS.length - 1 || f < CHUNKS[j + 1].f0)), cap = ci < 0 ? null : CHUNKS[ci].text.replace(/[.,!?]+$/g, '');
  const capW = cap ? Math.min(1080 - 144, cap.length * 54 + 40) : 0;
  for (const h of hs) {
    const p = new THREE.Vector3(...h.p);
    let isBad = false;
    if (p.clone().sub(camObj.position).dot(fwd) > 0.1) {
      const s = p.clone().project(camObj), x = ((s.x + 1) / 2) * 1080, y = ((1 - s.y) / 2) * 1920;
      const r = Math.abs(((p.clone().addScaledVector(right, h.r).project(camObj).x + 1) / 2) * 1080 - x), rv = Math.abs(((1 - p.clone().addScaledVector(up, h.r).project(camObj).y) / 2) * 1920 - y);
      const out = Math.max(0, r - x, x + r - 1080, rv - y, y + rv - 1920);
      if (r > 40 && !h.moving && x + r > 0 && x - r < 1080 && out > 0.1 * r) isBad = true;
      if (2 * r > 0.58 * 1080) isBad = true;
      if (cap && y + rv * 0.9 > 1240 && y - rv * 0.9 < 1362 && Math.abs(x - 540) < capW / 2 + r * 0.9 && x + r > 0 && x - r < 1080) isBad = true;
    }
    if (isBad) bad.add(h.id);
  }
  if (BAD_CACHE.size > 400) BAD_CACHE.clear();
  BAD_CACHE.set(f, bad);
  return bad;
}
/** actors for frame f, fading out any whose head is bad (edge / oversize / caption) instead of popping them */
function visibleActors(f: number): Actor[] {
  HEADS = []; const all = actors(f, camAt(f)), hs = HEADS;
  const keepA: Actor[] = [], keepH: Head[] = [], badNow = badIds(f);
  const lo = f < CUT1 ? 0 : f < CUT2 ? CUT1 : CUT2, hi = f < CUT1 ? CUT1 - 1 : f < CUT2 ? CUT2 - 1 : Number.MAX_SAFE_INTEGER;
  all.forEach((a, i) => {
    const id = hs[i].id;
    let n = 0;
    for (let s = -8; s <= 8; s++) if (badIds(Math.max(0, Math.max(lo, Math.min(hi, f + s)))).has(id)) n++;
    const alpha = Math.max(0, Math.min(1, 1 - n / 6));
    if (alpha >= 0.5 && !badNow.has(id)) keepH.push(hs[i]);
    if (alpha > 0.03) { if (alpha < 1) a.alpha = alpha; keepA.push(a); }
  });
  HEADS = keepH; return keepA;
}
/** heads on screen at f (world centre + radius): film/scripts/toon_faces.mjs checks captions and edges with it */
export function heads(f: number): Head[] { visibleActors(f); return HEADS; }
export const ENIGMARULE = {
  build: (e: Parameters<typeof buildWorld>[0]) => { W = buildWorld(e); lastKey = ''; lastRing = -1; lastPo = ''; return updateWorld; },
  frame: (f: number): FrameState => {
    const cam = camAt(f);
    const shadowAt: V3 = cam.pos[0] > 40 ? [PARK[0], 1, PARK[2]] : cam.pos[0] > 5.4 ? [12, 1, -2] : [0.5, 1, -2.5];
    return {cam, light: lightAt(cam), dof: lensFor(cam), actors: visibleActors(f), shadowAt};
  },
};
