// "cuckooegg": Cliff Stoll, a 75-cent bill and the hacker who paid it. Every beat is timed from the narration's word
// timings (public/voice/cuckooegg.words.json): actions land 0-3 frames before their word.
//
// ACTION TIMELINE (word: story action | reactor | FX | living background | foreground parallax | camera). SUBJECT = what the
// shot is aimed at. Layers: A story, B face, C body, D reactors, E FX, F living environment, G parallax.
//  L0  LAB (hook, f0 already happening): "sleeps under his desk" Cliff slides into the sleeping bag, coin taped on his forehead,
//      the wall sign reads 75 CENTS, ONE SPY | two techs peer over the desk edge (shock) | coin glint | dust in sunbeams, reels turn,
//      clock of monitors | desk edge + bag tag in front | S0 push-in on Cliff's face (SUBJECT Cliff's face + sign above),
//      S1 "catch a spy" swing to the techs staring (SUBJECT tech face), S2 "$0.75" close on the coin (SUBJECT Cliff's face/coin).
//  L1  "Cliff Stoll runs computers" he climbs out of the bag and walks to the monitors (SUBJECT Cliff); WIPE to accounting at
//      "lab"; "The bill is off by" macro on the ledger (SUBJECT the ledger page + coin), "off by $0.75" pull-back: Cliff points at
//      the ledger, accountant shrugs (SUBJECT accountant) | clock ticks, fan spins, papers | cabinet edge.
//  L2  "Everyone shrugs" accountant + Cliff two-shot (SUBJECT accountant); "Pay it and go home" accountant flicks the coin
//      (coin flies across the desk and lands at Cliff's feet), techs laugh | fan, clock | desk edge.
//  L3  WIPE to lab: "Cliff digs anyway" Cliff at the green screens (SUBJECT Cliff); "Someone is sneaking in" macro on the big
//      monitor, logins scroll, the hacker's shadow appears on it (SUBJECT the monitor) | dust, reels | foreground paper stack.
//  L4  HARD CUT "He calls the FBI": agent waves Cliff away with his folder (SUBJECT agent); "too small to chase" Cliff deflates
//      (SUBJECT Cliff) | techs watch.
//  L5  WIPE to night lab: "wires printers" Cliff walks along the table plugging cables (SUBJECT Cliff), strips print on "keystroke",
//      techs hold up the paper strips (SUBJECT techs) | modem lights blink, lamp glow | hanging cables.
//  L6  "Then one night" Cliff sleeps on the cot, "his beeper screams" beeper flashes, he tumbles out (SUBJECT Cliff); "hacker is
//      back" whip to the printers chattering.
//  L7  "races in" Cliff runs along the table (SUBJECT Cliff); "hacker is gone" he stares at the empty chair, paper spills.
//  L8  "Wait, why can't he trace" Cliff scratches his head under a tangle of phone cables, techs shrug (SUBJECT Cliff),
//      push into the tangle (SUBJECT the cables).
//  L9  "You see," x-ray dive down the phone cable: WIPE to the classroom room, the ONE red ring on the phone line (SUBJECT
//      the phone); "hops" a glowing bead hops desk to desk, lamps light up (SUBJECT the bead); "Each hop needs its own trace"
//      the ten desks, orbit.
//  L10 "like chasing a note passed through ten classroom desks": a note slides desk to desk, students reach for it, Cliff runs
//      behind it, too late (SUBJECT the note, then Cliff).
//  L11 WIPE to lab: "needs him to stay" Cliff (SUBJECT Cliff); "invents a fake military project" the SDINET FILES stack grows
//      on the terminal, techs type furiously (SUBJECT the stack), pull-back.
//  L12 WIPE to the classroom room: hacker reads (SUBJECT hacker); the trace crawls desk by desk on the chalk map (SUBJECT the
//      board); techs cheer quietly (SUBJECT techs).
//  L13 the line lands on Germany (SUBJECT the board), the hacker hands the folder to a KGB hat (SUBJECT the KGB), Cliff gasps.
//  L14 WIPE to lab: Cliff opens an envelope, holds up the letter (SUBJECT Cliff), techs laugh (SUBJECT techs).
//  L15 WIPE to night lab: Cliff sits in the dark (SUBJECT Cliff); the printer spits a long strip beside him (SUBJECT printer),
//      pull-back to the calm wide, held on the last word.
import * as THREE from 'three';
import {Actor, FrameState, Light} from '../../toon/engine';
import {ArmTarget, drawToon, makeArms, Outfit, Pose, poseKey} from '../../toon/cast';
import {aim, at, blinkAt, Cam, camFromKeys, CamKey, clamp, E, EaseName, idle, lensFor, lerp, lerp3, ramp, setChanges, talk, V3, walk} from '../../toon/motion';
import {headKeys, makeFades} from '../../toon/fade';
import {captionAt} from '../../toon/captions';
import {LIGHTS} from '../../toon/lights';
import {ACC_O, buildWorld, deskX, LAB_O, NDESKS, NIGHT_O, SW_O, World} from './world';
import wordsJson from '../../../public/voice/cuckooegg.words.json';
import voiceJson from '../../../public/voice/cuckooegg.json';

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
  cliff: {shirt: '#f08a24', shirt2: '#7a4fc2', pattern: 'stripes', pants: '#5a6a8a', hair: 'curly', hairCol: '#6a4a2a', beard: '#6a4a2a', glasses: true, round: true},
  accountant: {shirt: '#2fa39a', shirt2: '#e9dcc0', pattern: 'cardigan', pants: '#4a4152', hat: 'cap', hatCol: '#3f9a55', size: 'teen', hairCol: '#3a2a20'},
  agent: {shirt: '#24324f', pants: '#1f2a44', hat: 'flat', hatCol: '#15151a', size: 'big', tie: '#a8322a', hairCol: '#2a2020'},
  hacker: {shirt: '#2a2a35', shirt2: '#c8402e', pattern: 'stripes', pants: '#1f1f28', hood: '#2a2a35', slim: true, hairCol: '#1a1a20'},
  techA: {shirt: '#f4f4f0', pants: '#4a5a7a', lanyard: '#f2c23a', hair: 'comb', hairCol: '#3a2a20'},
  techB: {shirt: '#f4f4f0', pants: '#5c5a66', lanyard: '#f2c23a', hair: 'tuft', hairCol: '#8a4a2a', glasses: true},
  kgb: {shirt: '#4a4f4a', pants: '#2f2c38', hat: 'cap', hatCol: '#3a4a3a', hatBand: '#a8322a', size: 'big', moustache: true, hairCol: '#2a2020'},
  stuA: {shirt: '#e86aa0', pants: '#3a3a48', hair: 'curly', hairCol: '#2d2018', size: 'kid'},
  stuB: {shirt: '#4ab3d9', pants: '#6b4a7a', hair: 'side', hairCol: '#5a3a26', size: 'kid'},
  stuC: {shirt: '#8ec75a', pants: '#4a5a8a', hat: 'beanie', hatCol: '#e8584a', size: 'kid'},
  stuD: {shirt: '#f2c23a', pants: '#3a3a48', hair: 'tuft', hairCol: '#2a2020', size: 'kid'},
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

// ---------- the beats ----------
export const B = {
  astronomer: cue(0, 'astronomer'), sleeps: cue(0, 'sleeps'), catch0: cue(0, 'catch'), spy: cue(0, 'spy'), over: cue(0, 'over'), cents0: cue(0, '$'),
  cliff1: cue(1, 'cliff'), runs: cue(1, 'runs'), lab: cue(1, 'lab'), bill: cue(1, 'bill'), off1: cue(1, 'off'), cents1: cue(1, '$'),
  shrugs: cue(2, 'shrugs'), cents2: cue(2, '$'), pay: cue(2, 'pay'), go: cue(2, 'go'), home: cue(2, 'home'),
  digs: cue(3, 'digs'), anyway: cue(3, 'anyway'), someone: cue(3, 'someone'), sneaking: cue(3, 'sneaking'), night3: cue(3, 'night'), fake3: cue(3, 'fake'), account: cue(3, 'account'),
  calls: cue(4, 'calls'), fbi: cue(4, 'fbi'), they: cue(4, 'they'), losses: cue(4, 'losses'), small: cue(4, 'small'), chase: cue(4, 'chase'),
  wires: cue(5, 'wires'), printers: cue(5, 'printers'), every5: cue(5, 'every'), line5: cue(5, 'line'), each5: cue(5, 'each'), keystroke: cue(5, 'keystroke'), prints: cue(5, 'prints'), paper: cue(5, 'paper'),
  then6: cue(6, 'then'), night6: cue(6, 'night'), beeper: cue(6, 'beeper'), screams: cue(6, 'screams'), hacker6: cue(6, 'hacker'), back6: cue(6, 'back'),
  races: cue(7, 'races'), but7: cue(7, 'but'), hacker7: cue(7, 'hacker'), gone: cue(7, 'gone'),
  wait: cue(8, 'wait'), why: cue(8, 'why'), trace8: cue(8, 'trace'), call8: cue(8, 'call'),
  you: cue(9, 'you'), see: cue(9, 'see'), hops: cue(9, 'hops'), chain: cue(9, 'chain'), switches: cue(9, 'switches'), each9: cue(9, 'each'), hop9: cue(9, 'hop'), trace9: cue(9, 'trace'),
  like: cue(10, 'like'), chasing: cue(10, 'chasing'), note: cue(10, 'note'), passed: cue(10, 'passed'), ten: cue(10, '10'), classroom: cue(10, 'classroom'), desks: cue(10, 'desks'),
  so11: cue(11, 'so'), cliff11: cue(11, 'cliff'), stay: cue(11, 'stay'), invents: cue(11, 'invents'), military: cue(11, 'military'), project: cue(11, 'project'), hundreds: cue(11, 'hundreds'), files11: cue(11, 'files'),
  hacker12: cue(12, 'hacker'), reads: cue(12, 'reads'), hours: cue(12, 'hours'), every12: cue(12, 'every'), trace12: cue(12, 'trace'), crawls: cue(12, 'crawls'), closer: cue(12, 'closer'),
  trail: cue(13, 'trail'), ends: cue(13, 'ends'), germany: cue(13, 'germany'), hacker13: cue(13, 'hacker'), selling: cue(13, 'selling'), secrets: cue(13, 'secrets'), kgb: cue(13, 'kgb'),
  then14: cue(14, 'then'), letter: cue(14, 'letter'), arrives: cue(14, 'arrives'), mail: cue(14, 'mail'), asking: cue(14, 'asking'), copies: cue(14, 'copies'), files14: cue(14, 'files'),
  sits: cue(15, 'sits'), dark: cue(15, 'dark'), printer15: cue(15, 'printer'), chatters: cue(15, 'chatters'), spy15: cue(15, 'spy'), keystroke15: cue(15, 'keystroke'),
};
const CUT = LS(4);                                        // hard cut #1 (on a word onset): the agent

// ---------- places ----------
const L = (x: number, y: number, z: number): V3 => [LAB_O[0] + x, y, z];
const A = (x: number, y: number, z: number): V3 => [ACC_O[0] + x, y, z];
const N = (x: number, y: number, z: number): V3 => [NIGHT_O[0] + x, y, z];
const W = (x: number, y: number, z: number): V3 => [SW_O[0] + x, y, z];
const BAG_N_X = -2.6;
const headAt = (p: V3, id: string): V3 => [p[0], p[1] + headOf(CAST[id].size).dy, p[2]];
const mid = (a: V3, b: V3): V3 => lerp3(a, b, 0.5);

// ---------- sections of the story: by the camera's set swaps ----------
type Section = 'lab' | 'acc' | 'night' | 'sw';
const SECS: Section[] = ['lab', 'acc', 'lab', 'night', 'sw', 'lab', 'sw', 'lab', 'night'];

// ---------- camera ----------
type Shot = {f: number; pos: V3; look: V3; fov: number; roll?: number; move?: number; ease?: EaseName; cut?: boolean;
  drift?: {pos?: V3; look?: V3; fov?: number; roll?: number; orbit?: number}};
const orbitAbout = (pos: V3, look: V3, deg: number): V3 => {
  const a = (deg * Math.PI) / 180, x = pos[0] - look[0], z = pos[2] - look[2];
  return [look[0] + x * Math.cos(a) + z * Math.sin(a), pos[1], look[2] - x * Math.sin(a) + z * Math.cos(a)];
};
const add3 = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
// where people stand when the shot is framed
const CLIFF_BAGH = headAt(L(1.0, -0.7, -1.0), 'cliff');
const TECH_B_L = mid(headAt(L(0.35, 0, -2.35), 'techA'), headAt(L(1.2, 0, -2.35), 'techB'));
const ACCT = headAt(A(1.0, 0, -2.2), 'accountant');
const CLIFF_MON = headAt(L(-2.0, 0, -1.5), 'cliff');
const AGENT = headAt(L(0.3, 0, 0), 'agent'), CLIFF_AG = headAt(L(-0.6, 0, 0), 'cliff');
const CLIFF_N1 = headAt(N(-1.7, 0, -0.5), 'cliff');
const TECHS_N = mid(headAt(N(0.6, 0, -0.9), 'techA'), headAt(N(1.7, 0, -1.0), 'techB'));
const CLIFF_BED = headAt(N(BAG_N_X, -0.35, 0.05), 'cliff');
const CLIFF_CHAIR = headAt(N(1.1, 0, 0.3), 'cliff'), CLIFF_N2 = headAt(N(0.6, 0, 0.3), 'cliff');
const CLIFF_STAY = headAt(L(0.3, 0, -0.5), 'cliff');
const HACKER = headAt(W(3.7, 0, -2.0), 'hacker'), KGB = headAt(W(2.9, 0, -0.2), 'kgb'), CLIFF_SW = headAt(W(-0.5, 0, 0.5), 'cliff');
const CLIFF_END = headAt(W(3.0, 0, 0.2), 'cliff');
const TECHS_SW = headAt(W(-2.2, 0, 0.3), 'techA');
const CLIFF_L4 = headAt(L(-0.4, 0, -0.2), 'cliff'), TECHS_L4 = mid(headAt(L(0.7, 0, -0.3), 'techA'), headAt(L(1.7, 0, -0.7), 'techB'));
const CLIFF_SIT = headAt(N(BAG_N_X, -0.35, 0.05), 'cliff');

const SHOTS: Shot[] = [
  // L0 hook: frame 0 is the trick happening, the camera already moving, the sign in the world
  {f: 0, ...aim(CLIFF_BAGH, {X: 540, Y: 940, R: 105, fov: 40, az: 16, el: 4, roll: -1}), move: 0, drift: {pos: [-0.1, 0.05, -0.5]}},
  {f: cue(0, 'catch') + 2 - 12, ...aim(TECH_B_L, {X: 540, Y: 760, R: 125, fov: 40, az: -14, el: -4, roll: 1}), move: 12, drift: {pos: [0.1, 0, -0.3], roll: -1}},
  {f: cue(0, 'over') - 4, ...aim(headAt(L(1.0, -0.95, -1.0), 'cliff'), {X: 640, Y: 860, R: 230, fov: 36, az: 8, el: 3, roll: -1}), move: 12, drift: {pos: [0.05, 0, -0.15]}},
  // L1 the lab, the bill
  {f: LS(1) - 2, ...aim(headAt(L(0.8, -0.5, -0.8), 'cliff'), {X: 540, Y: 880, R: 100, fov: 44, az: -6, el: 4, roll: 1}), move: 12, drift: {pos: [-0.4, 0.5, -0.3], look: [-0.4, 0.5, 0]}},
  {f: B.lab, pos: A(0.2, 1.5, 0.3), look: A(0.2, 0.95, -1.3), fov: 36, roll: 1, move: 16, drift: {pos: [0.08, -0.05, -0.2], roll: -1}},
  {f: B.off1 - 6, ...aim(ACCT, {X: 790, Y: 860, R: 100, fov: 42, az: 14, el: 3, roll: -1}), move: 14, drift: {pos: [0.15, 0, -0.2], roll: 1}},
  // L2 mockery
  {f: LS(2) - 2, ...aim(mid(ACCT, headAt(A(-0.4, 0, -0.5), 'cliff')), {X: 540, Y: 880, R: 100, fov: 44, az: -8, el: 2, roll: 1}), move: 12, drift: {pos: [-0.1, 0.02, -0.15]}},
  {f: B.pay - 10, ...aim(ACCT, {X: 660, Y: 840, R: 150, fov: 38, az: 22, el: 2, roll: -1}), move: 12, drift: {pos: [0.05, 0, -0.2], roll: 1}},
  // L3 Cliff digs: the green screens
  {f: LS(3) - 2, ...aim(CLIFF_MON, {X: 560, Y: 860, R: 150, fov: 40, az: 22, el: 3, roll: 1}), move: 14, drift: {pos: [-0.15, 0, -0.2], roll: -1}},
  {f: B.someone - 6, pos: L(-2.7, 1.85, -0.5), look: L(-3.34, 1.8, -2.26), fov: 36, roll: -1, move: 12, drift: {pos: [-0.25, 0.05, -0.3], roll: 1}},
  // L4 the FBI: hard cut on "He"
  {f: CUT, cut: true, ...aim(AGENT, {X: 650, Y: 860, R: 125, fov: 40, az: -12, el: 2, roll: 1}), move: 0, drift: {pos: [0.1, 0, -0.3], roll: -1}},
  {f: B.they + 4, ...aim(CLIFF_AG, {X: 450, Y: 870, R: 190, fov: 38, az: 14, el: 2, roll: -1}), move: 12, drift: {pos: [-0.08, 0, -0.15], roll: 1}},
  // L5 printers on every phone line
  {f: LS(5) - 2, ...aim(CLIFF_N1, {X: 540, Y: 870, R: 150, fov: 40, az: 16, el: 3, roll: 1}), move: 14, drift: {pos: [0.4, 0, -0.2], look: [0.9, 0, 0], roll: -1}},
  {f: B.each5 - 6, ...aim(TECHS_N, {X: 540, Y: 820, R: 100, fov: 42, az: -8, el: 2, roll: -1}), move: 12, drift: {pos: [0.1, 0, -0.3], roll: 1}},
  // L6 the night: cot, beeper, the tumble, the printers
  {f: LS(6) - 2, ...aim(CLIFF_BED, {X: 520, Y: 880, R: 125, fov: 40, az: 14, el: 4, roll: -1}), move: 14, drift: {pos: [0, 0.05, -0.4]}},
  {f: B.screams - 6, ...aim(headAt(N(-2.3, 0, 0.5), 'cliff'), {X: 540, Y: 880, R: 175, fov: 38, az: -14, el: 2, roll: 1}), move: 8, ease: 'smooth', drift: {pos: [0.08, 0, -0.2], roll: -1}},
  {f: B.hacker6 - 6, pos: N(-1.0, 1.5, 4.8), look: N(-1.0, 1.15, -1.8), fov: 46, roll: -1, move: 8, ease: 'smooth', drift: {pos: [0.3, 0.05, -0.4], roll: 1}},
  // L7 race, empty chair
  {f: LS(7) - 2, ...aim(headAt(N(0.2, 0, 0.5), 'cliff'), {X: 520, Y: 880, R: 150, fov: 40, az: -18, el: 3, roll: 1}), move: 12, drift: {pos: [0.4, 0, -0.2], look: [0.4, 0, 0], roll: -1}},
  {f: B.but7 - 3, ...aim(CLIFF_CHAIR, {X: 420, Y: 850, R: 190, fov: 38, az: 22, el: 2, roll: -1}), move: 12, drift: {pos: [0.05, 0, -0.2], roll: 1}},
  // L8 the tangle
  {f: LS(8) - 2, ...aim(CLIFF_N2, {X: 380, Y: 880, R: 150, fov: 40, az: -10, el: 4, roll: 1}), move: 12, drift: {pos: [0.1, 0, -0.3], roll: -1}},
  {f: B.trace8 - 4, pos: N(0.4, 2.3, 3.4), look: N(0.1, 2.3, 1.0), fov: 36, roll: 1, move: 12, drift: {pos: [0.1, 0, -0.8], roll: -1}},
  // L9 "You see," dive into the classroom switches: the ONE red ring on the phone line
  {f: LS(9), pos: W(-3.2, 1.55, 0.9), look: W(-3.7, 0.85, -1.0), fov: 38, roll: 0, move: 10, ease: 'smooth', drift: {pos: [0.2, 0, -0.2], roll: 1}},
  {f: B.hops + 6, pos: W(-2.6, 1.3, 2.0), look: W(-2.3, 0.85, -1.0), fov: 42, roll: 1, move: 12, drift: {pos: [2.2, 0, 0], look: [2.2, 0, 0], roll: -1}},
  {f: B.each9 - 6, pos: W(0.2, 1.5, 3.2), look: W(0.8, 0.9, -1.0), fov: 44, roll: -1, move: 14, drift: {pos: [0.9, 0.1, -0.3], look: [0.6, 0, 0], roll: 1}},
  // L10 the note through ten desks
  {f: LS(10) - 2, pos: W(-3.6, 1.2, 1.2), look: W(-3.4, 0.85, -1.0), fov: 36, roll: 1, move: 12, drift: {pos: [3.8, 0, 0.3], look: [3.6, 0, 0], roll: -1}},
  {f: B.classroom - 8, ...aim(CLIFF_END, {X: 440, Y: 860, R: 165, fov: 40, az: -16, el: 3, roll: -1}), move: 12, drift: {pos: [0.1, 0, -0.2], roll: 1}},
  // L11 the fake project
  {f: LS(11) - 2, ...aim(CLIFF_STAY, {X: 480, Y: 860, R: 165, fov: 40, az: 14, el: 3, roll: 1}), move: 14, drift: {pos: [0.1, 0, -0.3], roll: -1}},
  {f: B.invents - 4, pos: L(1.5, 1.45, 0.4), look: L(1.05, 1.0, -1.75), fov: 38, roll: -1, move: 12, drift: {pos: [0.5, 0.25, 2.2], look: [0, 0.05, 0], roll: 1}},
  {f: B.hundreds - 8, ...aim(CLIFF_STAY, {X: 400, Y: 860, R: 105, fov: 44, az: 6, el: 5, roll: 1}), move: 12, drift: {pos: [0.2, 0, -0.3], roll: -1}},
  // L12 the hacker reads, the trace crawls
  {f: LS(12) - 2, ...aim(HACKER, {X: 560, Y: 840, R: 160, fov: 40, az: -22, el: 2, roll: -1}), move: 14, drift: {pos: [0.15, 0, -0.2], roll: 1}},
  {f: B.every12 - 5, pos: W(-1.6, 2.1, 3.6), look: W(-1.4, 2.0, -2.4), fov: 42, roll: 1, move: 12, drift: {pos: [2.4, 0, 0], look: [2.4, 0, 0], roll: -1}},
  {f: B.crawls + 8, ...aim(TECHS_SW, {X: 540, Y: 850, R: 120, fov: 42, az: 8, el: 3, roll: -1}), move: 12, drift: {pos: [0.2, 0, -0.3], roll: 1}},
  // L13 Germany, the KGB
  {f: LS(13) - 2, pos: W(1.2, 2.0, 4.0), look: W(1.3, 2.0, -2.4), fov: 42, roll: 1, move: 12, drift: {pos: [-0.3, 0, -0.5], roll: -1}},
  {f: B.selling - 6, ...aim(KGB, {X: 400, Y: 850, R: 120, fov: 42, az: -12, el: 2, roll: -1}), move: 12, drift: {pos: [0.15, 0, -0.2], roll: 1}},
  {f: B.kgb - 6, ...aim(CLIFF_SW, {X: 540, Y: 850, R: 200, fov: 38, az: 10, el: 2, roll: 1}), move: 10, drift: {pos: [-0.05, 0, -0.2], roll: -1}},
  // L14 the letter
  {f: LS(14) - 12, ...aim(CLIFF_L4, {X: 540, Y: 860, R: 150, fov: 40, az: 16, el: 3, roll: -1}), move: 14, drift: {pos: [0.1, 0, -0.3], roll: 1}},
  {f: B.asking - 8, ...aim(CLIFF_L4, {X: 500, Y: 850, R: 225, fov: 36, az: -10, el: 2, roll: 1}), move: 12, drift: {pos: [0.05, 0, -0.15], roll: -1}},
  {f: B.copies - 4, ...aim(TECHS_L4, {X: 460, Y: 840, R: 130, fov: 40, az: 6, el: 2, roll: -1}), move: 12, drift: {pos: [0.1, 0, -0.3], roll: 1}},
  // L15 the dark, the printer
  {f: LS(15) - 2, ...aim(CLIFF_SIT, {X: 540, Y: 870, R: 150, fov: 40, az: -14, el: 3, roll: 1}), move: 14, drift: {pos: [0.05, 0, -0.3], roll: -1}},
  {f: B.printer15 - 6, pos: N(-3.4, 1.35, -0.3), look: N(-2.9, 0.95, -1.6), fov: 36, roll: -1, move: 12, drift: {pos: [0.15, 0.05, -0.3], roll: 1}},
  {f: B.spy15 - 4, ...aim(CLIFF_SIT, {X: 470, Y: 820, R: 92, fov: 46, az: 10, el: 6, roll: 0}), move: 14, ease: 'smooth', drift: {pos: [0.1, 0, -0.2], fov: -1, roll: 0}},
];
function keysFrom(shots: Shot[], end: number): CamKey[] {
  const K: CamKey[] = [];
  shots.forEach((s, i) => {
    const next = shots[i + 1], nf = next ? next.f : end;
    const arrive = s.f + (s.move ?? 12);
    if (s.cut) K.push({f: s.f, pos: s.pos, look: s.look, fov: s.fov, roll: s.roll ?? 0, cut: true});
    else K.push({f: arrive, pos: s.pos, look: s.look, fov: s.fov, roll: s.roll ?? 0, ease: s.ease ?? 'outHard'});
    const d = s.drift ?? {};
    const dEnd = next?.cut ? nf - 1 : nf;
    const from = s.cut ? s.f : arrive;
    if (dEnd > from) {
      const orb = d.orbit ?? (i % 2 ? 1 : -1) * Math.min(10, 0.18 * (dEnd - from));
      const toward = lerp3([0, 0, 0], [s.look[0] - s.pos[0], s.look[1] - s.pos[1], s.look[2] - s.pos[2]], 0.03);
      K.push({f: dEnd, pos: add3(orbitAbout(s.pos, s.look, orb), d.pos ?? toward), look: add3(s.look, d.look ?? [0, 0, 0]), fov: s.fov + (d.fov ?? -1.5),
        roll: (s.roll ?? 0) + (d.roll ?? 0), ease: 'smooth'});
    }
  });
  return K;
}
/** every camera key stays inside its room */
const inside = (k: CamKey): CamKey => {
  const c = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
  const o = [LAB_O, ACC_O, NIGHT_O, SW_O].reduce((best, s) => (Math.abs(k.look[0] - s[0]) < Math.abs(k.look[0] - best[0]) ? s : best));
  return {...k, pos: [o[0] + c(k.pos[0] - o[0], -4.1, 4.1), c(k.pos[1], 0.35, 2.95), c(k.pos[2], -2.2, 7.0)]};
};
const KEYS = keysFrom(SHOTS, DURATION).map(inside);
KEYS.forEach((k, i) => { if (i && k.f < KEYS[i - 1].f) throw new Error(`camera keys out of order at frame ${k.f} (a shot starts before the previous move lands)`); });
const SWAPS = setChanges(KEYS);
if (SWAPS.length !== SECS.length - 1) throw new Error(`expected ${SECS.length - 1} set changes, got ${SWAPS.length} at ${SWAPS.join(',')}`);
const KICKS = [{f: B.but7, a: 0.7}, {f: B.hundreds + 6, a: 0.6}];
export const camAt = (f: number): Cam => camFromKeys(KEYS, f, {kicks: KICKS});
const secAt = (f: number): Section => SECS[SWAPS.filter((s) => s <= f).length];

// ---------- light ----------
const LIGHT_BY: Record<Section, Light> = {lab: LIGHTS.day, acc: LIGHTS.interior, night: LIGHTS.night, sw: LIGHTS.stage};

// ---------- Cliff's path (shared by the actors and the world's props) ----------
const [ACC0, LAB1, NIGHT1, SW1, LAB2, SW2, LAB3, NIGHT2] = SWAPS;
const lerpP = (a: V3, b: V3, t: number): V3 => lerp3(a, b, t);
const walkIn = (from: V3, to: V3, f0: number, f1: number, f: number): {p: V3; w: number} => {
  const t = E.smooth(ramp(f, f0, f1)), moving = f > f0 && f < f1;
  const seg = Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]);
  return {p: lerpP(from, to, t), w: moving ? walk(f, f0, 2.2, 0.55, t * seg).phase : -1};
};
type CliffState = {p: V3; w: number; sec: Section};
const BAG_N: V3 = N(BAG_N_X, -0.35, 0.05);
function cliffAt(f: number): CliffState {
  if (f < ACC0) {                                             // lab: into the bag, out of the bag, to the monitors
    const sink = f < 141 ? -0.35 - 0.6 * E.smooth(ramp(f, 0, 45)) : lerp(-0.95, 0, E.smooth(ramp(f, 141, 168)));
    const w = walkIn(L(1.0, sink, -1.0), L(0.4, 0, 0.3), 168, 205, f);
    return {p: f < 168 ? L(1.0, sink, -1.0) : [w.p[0], Math.min(0, sink), w.p[2]], w: w.w, sec: 'lab'};
  }
  if (f < LAB1) return {p: A(-0.4, 0, -0.5), w: -1, sec: 'acc'};
  if (f < CUT) return {p: L(-2.0, 0, -1.5), w: -1, sec: 'lab'};
  if (f < NIGHT1) return {p: L(-0.6, 0, 0), w: -1, sec: 'lab'};
  if (f < B.then6 - 2) { const w = walkIn(N(-2.2, 0, -0.4), N(-0.1, 0, -0.4), B.wires - 8, B.paper + 6, f); return {p: w.p, w: w.w, sec: 'night'}; }
  if (f < B.screams - 2) return {p: BAG_N, w: -1, sec: 'night'};
  if (f < B.races - 20) { const t = E.smooth(ramp(f, B.screams - 2, B.screams + 26)); return {p: N(-2.6 + 0.7 * t, -0.35 * (1 - t), 0.05 + 0.85 * t), w: -1, sec: 'night'}; }
  if (f < B.but7 + 4) { const w = walkIn(N(-1.9, 0, 0.9), N(1.1, 0, 0.3), B.races - 20, B.but7 + 2, f); return {p: w.p, w: w.w, sec: 'night'}; }
  if (f < SW1) {
    if (f >= B.trace8 - 26) { const w = walkIn(N(0.6, 0, 0.3), N(1.4, 0, -0.3), B.trace8 - 26, B.trace8 + 40, f); return {p: w.p, w: w.w, sec: 'night'}; }
    const w = walkIn(N(1.1, 0, 0.3), N(0.6, 0, 0.3), B.wait - 2, B.wait + 16, f); return {p: w.p, w: w.w, sec: 'night'};
  }
  if (f < LAB2) {
    if (f < B.like + 6) return {p: W(-4.3, 0, 0.2), w: -1, sec: 'sw'};
    const w = walkIn(W(-4.3, 0, 0.2), W(3.0, 0, 0.2), B.note - 2, B.desks + 14, f);
    return {p: w.p, w: w.w, sec: 'sw'};
  }
  if (f < SW2) return {p: L(0.3, 0, -0.5), w: -1, sec: 'lab'};
  if (f < LAB3) { const w = walkIn(W(-4.6, 0, 0.5), W(-0.5, 0, 0.5), B.selling, B.secrets + 10, f); return {p: w.p, w: w.w, sec: 'sw'}; }
  if (f < NIGHT2) return {p: L(-0.4, 0, -0.2), w: -1, sec: 'lab'};
  return {p: BAG_N, w: -1, sec: 'night'};
}

// ---------- world animation ----------
let WLD: World | null = null;
const show = (m: THREE.Object3D, on: boolean) => { m.visible = on; };
let boardKey = '';
/** the ONE red ring: a hand-drawn loop around the phone line, drawn on "You see," */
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
const PHONE1: V3 = W(-3.68, 0.86, -1.0);
function updateWorld(f: number) {
  const w = WLD as World, cam = camAt(f), camV = new THREE.Vector3(...cam.pos), cl = cliffAt(f);
  w.glows.forEach((g) => g.lookAt(camV));
  // ---- lab
  w.labDust.forEach((d, i) => {
    const t = f * 0.012 + i * 1.7;
    d.position.set(1.4 + 1.6 * Math.sin(t * 0.7 + i) + 0.4 * Math.sin(t * 2), 1.1 + 0.9 * Math.sin(t * 0.9 + i * 2), -0.6 + 1.6 * Math.cos(t * 0.6 + i));
  });
  w.reels.forEach((r, i) => { r.rotation.z = (i ? -1 : 1) * f * 0.09; });
  w.loginTex.offset.y = -((f * 0.012) % 1);
  (w.hackShadow.material as THREE.MeshBasicMaterial).opacity = 0.95 * ramp(f, B.sneaking - 2, B.sneaking + 8) * (1 - ramp(f, CUT - 12, CUT - 2)) * (0.85 + 0.15 * Math.sin(f * 0.5));
  // the coin taped on Cliff's forehead (the hook)
  const hc = w.hookCoin, hp = headAt(cl.p, 'cliff');
  show(hc, f < B.cliff1 + 8 && cl.sec === 'lab');
  hc.position.set(hp[0] - LAB_O[0] + 0.02, hp[1] - 0.0 + 0.17, hp[2] + 0.07); hc.rotation.set(Math.PI / 2, 0, 0); hc.scale.setScalar(1 + 0.05 * Math.sin(f * 0.3));
  // the stack of fake files on the terminal: grows from "invents" to "files"
  const n = Math.floor(14 * ramp(f, B.invents - 14, B.files11 - 2) + 0.001);
  w.folderStack.forEach((s, i) => { s.visible = f >= LAB2 - 2 && f < SW2 + 2 ? i < n : (f >= LAB3 && f < NIGHT2 ? i < 14 : false); });
  const nn = f >= LAB3 ? 14 : n;
  w.folderLabel.visible = nn > 0 && f >= LAB2 - 2;
  w.folderLabel.position.y = 0.048 * Math.max(1, nn) - 0.075; w.folderLabel.position.z = 0.27;
  // ---- accounting
  const tick = Math.floor(f / 30), tf = (f % 30) / 30;
  w.clockHand.rotation.z = -((tick + E.smooth(ramp(tf, 0, 0.15))) * Math.PI) / 30;
  (w.fan.getObjectByName('rotor') as THREE.Object3D).rotation.y = f * 0.33;
  {
    w.ledger.updateWorldMatrix(true, false);
    const rest = w.ledger.localToWorld(new THREE.Vector3(0.0, -0.05, 0.04));
    const land = new THREE.Vector3(ACC_O[0] - 0.55, 0.05, -0.2);
    const t = E.smooth(ramp(f, B.pay - 2, B.pay + 24));
    const pos = rest.clone().lerp(land, t); pos.y += 0.9 * Math.sin(Math.PI * t) ** 0.8;
    const local = w.ledger.worldToLocal(pos.clone());
    w.ledgerCoin.position.copy(local); w.ledgerCoin.rotation.set(Math.PI / 2 + t * 14 * (1 - t), t * 3, 0); w.ledgerCoin.scale.setScalar(1);
    show(w.ledgerCoin, f < SW1 + 4 || f > 0);
    if (t > 0.98) { w.ledgerCoin.rotation.set(Math.PI / 2 - 1.4, 0, 0); }
  }
  // ---- night lab
  const busy = (i: number) => 0.04 + 0.5 * ramp(f, B.each5 + i * 5, B.paper + 22 + i * 5) + 0.38 * ramp(f, B.hacker6 + i * 4, B.hacker6 + 90 + i * 4) + (i === 0 ? 0 : 0) ;
  w.printers.forEach((p, i) => {
    const act = f >= B.each5 + i * 5 && f < B.paper + 60 + i * 5 || (f >= B.hacker6 && f < B.gone + 60) || (f >= B.printer15 - 4);
    const len = busy(i) + (act ? 0.012 * Math.sin(f * 1.3 + i) : 0);
    p.strip.scale.y = Math.min(0.9, len); p.strip.rotation.z = act ? 0.02 * Math.sin(f * 0.9 + i) : 0;
    p.sheet.rotation.x = -0.2 + (act ? 0.04 * Math.sin(f * 1.7 + i) : 0);
  });
  w.modemLamps.forEach((l, i) => { l.visible = true; l.material = Math.sin(f * (0.22 + 0.05 * (i % 5)) + i * 2.3) > 0.2 ? (w.lampOn as THREE.Material) : (w.lampOff as THREE.Material); });
  (w.lampGlow.material as THREE.MeshBasicMaterial).opacity = 0.85 + 0.15 * Math.sin(f * 0.13);
  // the beeper clipped to Cliff: flashes from "beeper"
  const night = cl.sec === 'night' && f >= B.then6 - 2 && f < SW1;
  show(w.beeper, night);
  w.beeper.position.set(cl.p[0] - NIGHT_O[0] + 0.14, Math.max(cl.p[1] + 0.62, 0.74), cl.p[2] + 0.34);
  w.beeper.material = f >= B.beeper - 2 && f < B.hacker6 + 30 && Math.floor(f / 4) % 2 === 0 ? w.beeperOn : w.beeperOff;
  w.beeper.scale.setScalar(1.6 + (f >= B.beeper - 2 && f < B.hacker6 + 30 ? 0.15 * Math.sin(f * 1.5) : 0));
  // spilled paper off the printer 5 ("the hacker is gone"), and the long strip from printer 1 in the last line
  const sp = ramp(f, B.but7 + 6, B.gone + 24);
  show(w.spill, f >= B.but7 + 6 && f < SW1); w.spill.position.set(2.9, 0.88, -1.62); w.spill.rotation.x = -0.5; w.spill.scale.y = 0.05 + 0.7 * E.out(sp);
  const bs = ramp(f, B.printer15 + 4, B.keystroke15 + 20);
  show(w.bigStrip, f >= B.printer15 + 4); w.bigStrip.position.set(-2.9, 0.95, -1.6); w.bigStrip.rotation.x = -0.9; w.bigStrip.scale.y = 0.05 + 1.5 * E.smooth(bs) + (bs < 1 ? 0.01 * Math.sin(f * 1.4) : 0);
  show(w.tangle, f >= B.races - 10 && f < SW1 + 4);
  w.tangle.position.set(0, 0, 0.6 + 0.02 * Math.sin(f * 0.05)); w.tangle.rotation.z = 0.02 * Math.sin(f * 0.07);
  // ---- classroom switches
  const hopU = 9 * ramp(f, B.hops, B.trace9 + 4), crawlU = 12 * ramp(f, B.every12 - 2, B.germany - 2);
  const lampsU = f >= B.hops - 2 && f < B.like ? hopU : f >= B.every12 - 2 && f < B.kgb + 30 ? crawlU : -1;
  w.deskLamps.forEach((l, i) => { l.material = lampsU >= i ? w.lampOn : w.lampOff; });
  const bx = SW_O[0] - 3.6 + 0.8 * hopU;
  show(w.bead, f >= B.hops - 2 && f < B.trace9 + 10);
  w.bead.position.set(bx - 0.08, 0.8 + 0.12 * Math.abs(Math.sin(hopU * Math.PI)), -0.95); w.bead.scale.setScalar(1 + 0.3 * Math.sin(f * 0.6));
  w.phones.forEach((p, i) => { p.rotation.z = 0.04 * Math.sin(f * 0.17 + i) * (Math.abs(hopU - i) < 0.8 ? 3 : 1); });
  // notes: the story note (0) slides from desk to desk; three more hop around in the background
  w.notes.forEach((nt, i) => {
    let u: number, vis = true;
    if (i === 0) { u = 9 * ramp(f, B.note - 6, B.desks + 2); vis = f >= B.like - 2 && f < B.desks + 6; }
    else { u = ((f * 0.03 + i * 3.1) % 9.5); vis = true; }
    const k = Math.floor(clamp(u, 0, 8.999)), t = E.smooth(u - k > 0.55 ? (u - k - 0.55) / 0.45 : 0), x = SW_O[0] - 3.6 + 0.8 * (k + t);
    nt.visible = vis; nt.position.set(x, 0.78 + 0.16 * Math.sin(Math.PI * t) * (i === 0 ? 1 : 0.5), -1.02 + 0.05 * (i % 2)); nt.rotation.set(0, f * 0.05 * t + i, 0.2 * Math.sin(f * 0.2));
    if (i === 0 && f >= B.desks - 2) nt.scale.setScalar(Math.max(0.001, 1 - ramp(f, B.desks - 1, B.desks + 5))); else nt.scale.setScalar(1);
  });
  // the chalk map: the trace crawls desk by desk, then lands on Germany
  const bp = f >= B.every12 - 2 ? crawlU / 12 : 0, gm = ramp(f, B.germany - 4, B.germany + 8);
  const bk = `${Math.round(bp * 240)}|${Math.round(gm * 20)}`;
  if (bk !== boardKey) { boardKey = bk; w.board.draw(bp, gm); }
  // the folder changes hands: hacker -> KGB
  const ft = E.smooth(ramp(f, B.selling, B.secrets + 6));
  show(w.handFolder, f >= B.hacker13 && f < LAB3 - 2);
  const hf = lerp3(W(3.2, 0.95, -0.95), W(2.95 + 0.34, 1.0, -0.15), ft);
  w.handFolder.position.set(hf[0] - SW_O[0], hf[1] + 0.1 * Math.sin(Math.PI * ft), hf[2]); w.handFolder.rotation.y = 0.3 * ft;
  // the ONE red ring on the phone line
  const rp = ramp(f, B.see - 1, B.see + 11), rOn = rp > 0.02 && f < B.hops + 6;
  show(w.ring, rOn);
  if (rOn) { w.ring.geometry.dispose(); w.ring.geometry = ringGeo(new THREE.Vector3(PHONE1[0], PHONE1[1] + 0.02, PHONE1[2]), cam, 0.2, 0.14, rp); }
  w.letter.visible = false;
}

// ---------- actors ----------
function actors(f: number, sec: Section): Actor[] {
  const out: Actor[] = [];
  const cl = cliffAt(f);
  const sw = (x: number) => Math.sin(f * x);
  const typing = (seed: number) => ({armL: 'hold' as const, armR: 'hold' as const, armR2: 'hip' as const, mixR: 0.5 + 0.5 * Math.sin(f * 0.37 + seed), armL2: 'hip' as const, mixL: 0.5 + 0.5 * Math.sin(f * 0.31 + seed * 2)});
  if (sec === 'lab') {
    if (f < ACC0) {
      // hook + intro: Cliff in the bag, two techs stare over the desk, then he climbs out
      const asleep = f < B.cliff1 + 6;
      const ex = at<Pose['expr']>([[0, 'deadpan'], [B.sleeps, 'bored'], [B.catch0, 'sly'], [B.over, 'smug'], [B.cliff1 + 10, 'neutral'], [B.runs, 'smile']], f);
      out.push(actor('cliff', cl.p, {expr: ex, walk: cl.w, armL: asleep ? 'hold' : 'hang', armR: asleep ? 'hold' : f >= B.lab - 6 ? 'point' : 'hang', look: 0.4, blink: f >= B.sleeps + 4 && f < B.catch0 - 4 ? 1 : undefined,
        lean: asleep ? -4 : 0}, f, 1));
      const st = f < B.cliff1 + 20;
      const tex = at<Pose['expr']>([[0, 'worried'], [B.sleeps, 'shock'], [B.spy, 'deadpan'], [B.cents0, 'worried']], f);
      out.push(actor('techA', L(0.35, 0, -2.35), {expr: tex, armL: 'hold', armR: 'mouth', look: 0.7, lean: st ? -8 + 3 * sw(0.08) : 0}, f, 2));
      out.push(actor('techB', L(1.2, 0, -2.35), {expr: tex === 'shock' ? 'worried' : 'shock', armL: 'hold', armR: 'hold', look: -0.7, lean: st ? 8 + 3 * sw(0.09) : 0}, f, 3));
    } else if (f < LAB2) {
      if (f < CUT) {
        out.push(actor('cliff', cl.p, {expr: at<Pose['expr']>([[0, 'think'], [B.someone, 'worried'], [B.sneaking, 'shock']], f), armL: 'hang', armR: 'point', look: -0.9, lean: 3 * sw(0.04)}, f, 1));
        out.push(actor('techA', L(-0.9, 0, -0.9), {expr: 'think', armL: 'hold', armR: 'hold', look: -0.5}, f, 2));
      } else {
        const wave = f >= B.they, small = f >= B.small - 8;
        out.push(actor('agent', L(0.3, 0, 0), {expr: at<Pose['expr']>([[0, 'bored'], [B.they, 'deadpan'], [B.small, 'smug']], f), armR: wave ? 'wave' : 'hold', armL: 'hip', props: ['page'], propHand: 'R',
          look: -0.8, talk: talk(f, B.they, B.chase + 14), lean: wave ? -4 : 0}, f, 4));
        const defl = ramp(f, B.small - 16, B.chase + 20);
        out.push(actor('cliff', cl.p, {expr: at<Pose['expr']>([[0, 'neutral'], [B.fbi, 'worried'], [B.small, 'deadpan']], f), armL: small ? 'hang' : 'hold', armR: small ? 'hang' : 'ear', look: 0.8,
          lean: -9 * E.smooth(defl), squash: -0.025 * E.smooth(defl), talk: talk(f, B.calls, B.fbi + 6)}, f, 1));
        out.push(actor('techA', L(-2.2, 0, -0.5), {expr: 'worried', armL: 'cross', armR: 'cross', look: 0.7}, f, 2));
      }
    } else if (f < SW2) {
      // the fake project: Cliff stacks the folder, the techs type furiously
      out.push(actor('cliff', cl.p, {expr: at<Pose['expr']>([[0, 'sly'], [B.invents, 'grin'], [B.hundreds, 'smug']], f), armL: f >= B.invents - 4 ? 'hold' : 'hip', armR: f >= B.invents - 4 ? 'up' : 'hip', props: f >= B.invents - 4 && f < B.files11 ? ['page'] : [],
        propHand: 'R', look: 0.7, talk: talk(f, B.so11, B.stay + 8), lean: 2 * sw(0.08)}, f, 1));
      out.push(actor('techA', L(2.7, 0, -0.9), {expr: 'smile', look: -0.7, lean: 6, ...typing(1)}, f, 2));
      out.push(actor('techB', L(-0.9, 0, -0.9), {expr: 'grin', look: 0.6, lean: 5, ...typing(2)}, f, 3));
    } else {
      // the letter arrives
      const open = f >= B.letter - 4, up = f >= B.asking - 10;
      out.push(actor('cliff', cl.p, {expr: at<Pose['expr']>([[0, 'neutral'], [B.letter, 'think'], [B.asking, 'shock'], [B.copies, 'grin'], [B.files14, 'laugh']], f), armL: open ? 'hold' : 'hang', armR: up ? 'up' : 'hold',
        props: up ? ['page'] : ['envelope'], propHand: 'R', look: 0.3, lean: 2 * sw(0.07)}, f, 1));
      const lx = at<Pose['expr']>([[0, 'smile'], [B.copies, 'laugh']], f);
      out.push(actor('techA', L(0.7, 0, -0.3), {expr: lx, armL: lx === 'laugh' ? 'cross' : 'hang', armR: lx === 'laugh' ? 'hip' : 'hang', look: -0.6, lean: lx === 'laugh' ? 7 * sw(0.35) : 0}, f, 2));
      out.push(actor('techB', L(1.7, 0, -0.7), {expr: lx, armL: lx === 'laugh' ? 'up' : 'hang', armR: lx === 'laugh' ? 'cross' : 'hang', look: -0.7, lean: lx === 'laugh' ? -6 * sw(0.3) : 0}, f, 3));
    }
  } else if (sec === 'acc') {
    const shrugA = f >= B.bill + 8 && f < B.shrugs + 24, flick = f >= B.pay - 3;
    out.push(actor('accountant', A(1.0, 0, -2.2), {expr: at<Pose['expr']>([[0, 'smug'], [B.shrugs, 'deadpan'], [B.cents2, 'sly'], [B.go + 8, 'smug']], f), armL: shrugA ? 'shrug' : flick ? 'point' : 'hip', armR: 'hold',
      props: ['calc'], propHand: 'R', look: -0.7, talk: talk(f, B.cents2, B.home + 6), lean: shrugA ? 4 : -2}, f, 5));
    out.push(actor('cliff', cl.p, {expr: at<Pose['expr']>([[0, 'think'], [B.off1, 'worried'], [B.shrugs, 'deadpan'], [B.pay, 'neutral']], f), armR: f < B.bill + 6 ? 'hang' : 'point', armL: 'hang', look: 0.8, lean: f >= B.bill ? 3 : 0}, f, 1));
    const lau = f >= B.go - 6;
    out.push(actor('techA', A(-1.0, 0, -0.5), {expr: lau ? 'laugh' : 'smug', armL: lau ? 'cross' : 'hang', armR: lau ? 'hip' : 'hang', look: 0.7, lean: lau ? 7 * sw(0.35) : 0}, f, 2));
    out.push(actor('techB', A(-1.7, 0, -0.7), {expr: lau ? 'laugh' : 'smile', armL: lau ? 'up' : 'hang', armR: lau ? 'cross' : 'hang', look: 0.6, lean: lau ? -6 * sw(0.3) : 0}, f, 3));
  } else if (sec === 'night') {
    if (f < B.then6 - 2) {
      // plugging printers: Cliff walks the table, the techs hold up the strips
      out.push(actor('cliff', cl.p, {expr: at<Pose['expr']>([[0, 'think'], [B.wires, 'sly'], [B.each5, 'smile']], f), walk: cl.w, armL: 'hold', armR: 'point', armR2: 'hold', mixR: 0.5 + 0.5 * sw(0.3), look: -0.3}, f, 1));
      const up = f >= B.prints - 6;
      out.push(actor('techA', N(0.6, 0, -0.9), {expr: 'smile', armL: up ? 'up' : 'hold', armR: 'hold', props: up ? ['page'] : [], propHand: 'L', look: 0.5}, f, 2));
      out.push(actor('techB', N(1.7, 0, -1.0), {expr: up ? 'grin' : 'smile', armL: 'hold', armR: up ? 'up' : 'hold', props: up ? ['page'] : [], propHand: 'R', look: -0.5}, f, 3));
    } else if (f < SW1) {
      const asleep = f < B.beeper - 2, up = f >= B.screams - 2;
      const ex = at<Pose['expr']>([[0, 'bored'], [B.beeper - 2, 'shock'], [B.screams + 14, 'worried'], [B.races, 'angry'], [B.but7, 'shock'], [B.gone, 'deadpan'], [B.wait, 'think'], [B.why, 'worried']], f);
      const scratch = f >= B.wait;
      out.push(actor('cliff', cl.p, {expr: ex, walk: cl.w, armL: asleep ? 'hold' : scratch ? 'hang' : f < B.races ? 'up' : 'hold', armR: asleep ? 'hold' : f < B.races ? 'up' : 'hold', armR2: scratch ? 'up' : undefined, mixR: scratch ? E.smooth(ramp(f, B.wait - 2, B.wait + 12)) * (0.85 + 0.15 * sw(0.4)) : undefined,
        blink: asleep ? 1 : undefined, lean: up && f < B.races - 20 ? -8 * sw(0.2) : 0, look: f >= B.but7 ? 0.7 : 0.3}, f, 1));
      const sh = f >= B.wait + 10;
      const ta = walkIn(N(4.2, 0, -0.9), N(2.2, 0, -0.9), B.gone, B.wait + 14, f), tb = walkIn(N(5.4, 0, -1.0), N(3.3, 0, -1.0), B.gone + 4, B.wait + 16, f);
      out.push(actor('techA', ta.p, {walk: ta.w, expr: sh ? 'deadpan' : 'worried', armL: sh ? 'shrug' : 'hold', armR: sh ? 'shrug' : 'hold', look: -0.7}, f, 2));
      out.push(actor('techB', tb.p, {walk: tb.w, expr: sh ? 'bored' : 'worried', armL: sh ? 'shrug' : 'hold', armR: sh ? 'shrug' : 'hold', look: 0.6}, f, 3));
    } else {
      // the last line: Cliff sits in the dark
      out.push(actor('cliff', cl.p, {expr: at<Pose['expr']>([[0, 'deadpan'], [B.chatters, 'think'], [B.keystroke15 - 6, 'smug']], f), armL: 'hold', armR: 'hold', look: -0.6, lean: 2 * sw(0.05)}, f, 1));
    }
  } else {
    // the classroom room
    if (f < LAB2) {
      const stu: [string, number][] = [['stuA', 1], ['stuB', 4], ['stuD', 9]];
      stu.forEach(([id, d], k) => {
        const u = 9 * ramp(f, B.note - 6, B.desks + 2), near = f >= B.like && Math.abs(u - d) < 0.9;
        out.push(actor(id, [deskX(d), 0, -1.6], {expr: near ? 'sly' : 'smile', armL: 'hang', armR: near ? 'up' : 'hang', look: 0, lean: near ? 4 : 0}, f, 6 + k));
      });
      const run = f >= B.note - 2;
      out.push(actor('cliff', cl.p, {expr: at<Pose['expr']>([[0, 'think'], [B.note, 'worried'], [B.desks + 12, 'shock']], f), walk: cl.w, armL: run ? 'up' : 'hang', armR: run ? 'up' : 'hang', look: 0.6}, f, 1));
    } else {
      out.push(actor('hacker', W(3.7, 0, -2.0), {expr: at<Pose['expr']>([[0, 'sly'], [B.hours, 'grin'], [B.selling, 'wink']], f), ...typing(3), look: -0.5, lean: 9}, f, 7));
      const kw = walkIn(W(5.0, 0, 0.0), W(2.9, 0, -0.2), B.ends + 20, B.hacker13 + 10, f);
      out.push(actor('kgb', kw.p, {expr: at<Pose['expr']>([[0, 'deadpan'], [B.selling, 'smug']], f), walk: kw.w, armR: f >= B.selling ? 'hold' : 'hang', armL: f >= B.selling ? 'hold' : 'hang', look: 0.6}, f, 8));
      const ch = f >= B.kgb - 2;
      const techEx = at<Pose['expr']>([[0, 'smile'], [B.every12 + 40, 'grin'], [B.germany, 'shock']], f);
      const cheer = f >= B.closer - 10 && f < B.ends + 12;
      out.push(actor('cliff', cl.p, {expr: at<Pose['expr']>([[0, 'think'], [B.trail, 'worried'], [B.kgb - 2, 'shock']], f), armL: ch ? 'mouth' : 'cross', armR: ch ? 'mouth' : 'cross', look: 0.5}, f, 1));
      out.push(actor('techA', W(-2.2, 0, 0.3), {expr: techEx, armL: cheer ? 'up' : 'hold', armR: 'hold', look: 0.6, lean: cheer ? 3 : 0}, f, 2));
      out.push(actor('techB', W(-1.3, 0, 0.0), {expr: techEx, armL: 'hold', armR: cheer ? 'up' : 'hold', look: 0.6, lean: cheer ? -3 : 0}, f, 3));
    }
  }
  return out;
}

// ---------- the Short ----------
const rawActors = (f: number): {acts: Actor[]; hs: Head[]} => {
  if (EASED) easedArms('', 0);
  HEADS = []; WANTED = []; FRAME = f;
  const acts = actors(f, secAt(f)); return {acts, hs: HEADS};
};
const easedArms = makeArms(DURATION, (f) => { EASED = false; rawActors(f); EASED = true; return WANTED; });
const fade = makeFades(DURATION, camAt, (f) => rawActors(f).hs, captionAt(WORDS));
const cast = (f: number): {acts: Actor[]; hs: Head[]} => {
  const {acts, hs} = rawActors(f), al = headKeys(hs).map(([k]) => fade(k, f));
  return {acts: acts.map((a, i) => ({...a, alpha: (a.alpha ?? 1) * al[i]})), hs: hs.filter((_, i) => al[i] >= 0.3)};
};
/** heads on screen at f (world centre + radius): film/scripts/toon_faces.mjs checks captions and edges with it */
export function heads(f: number): Head[] {
  return cast(f).hs;
}
void NDESKS;
export const CUCKOOEGG = {
  build: (e: Parameters<typeof buildWorld>[0]) => { WLD = buildWorld(e); return updateWorld; },
  frame: (f: number): FrameState => {
    const cam = camAt(f), sec = secAt(f), o = {lab: LAB_O, acc: ACC_O, night: NIGHT_O, sw: SW_O}[sec];
    return {cam, light: LIGHT_BY[sec], dof: lensFor(cam), actors: cast(f).acts, shadowAt: [o[0], 1, 0]};
  },
};
