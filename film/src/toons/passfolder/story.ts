// "passfolder": the Sony Pictures hack (2014) and the folder named Password.
// Every beat is timed from the narration's word timings (public/voice/passfolder.words.json): actions land
// 0-3 frames before their word, so a re-voiced script re-flows the whole Short.
//
// ACTION TIMELINE (A story action, B face, C body, D reactor, E fx, F living set, G foreground parallax; SUBJECT = what the camera aims at)
//  L0  hook      "opens a folder named Password" f17-31: A hacker double-clicks the PASSWORD folder (cursor, click pulse), "studio falls open" f84-109: A the vault door
//                swings open, gold light. B calm half-smile. F fan turns, cursors blink, city window. G banner wires + pizza boxes. cam: wide (banner FOLDER: PASSWORD
//                readable on frame 0) -> macro folder -> vault door. SUBJECT: hacker, folder icon, vault door.
//  L1  context   "release a comedy" f190: A poster unrolls. D exec smiles. F revolving door, staff walking. G plush toys/plant. cam: pull_back_reveal. SUBJECT: exec, poster.
//  L2  context   "act of war" f306: A exec reads the letter, D clerk gulps (shock). cam: push_in. SUBJECT: exec + clerk faces.
//  L3  mockery   "Hack Hollywood?" f343: A rival laughs, "guards" f407 D guard crosses arms, "gift shop" f452 A rival points at shop. cam: orbit. SUBJECT: rival, guard, shop.
//  L4  mockery   "Nobody clicks" f486: A rival waves it away; D hacker keeps typing (arm mix). cam: push_in. SUBJECT: rival then hacker.
//  L5  mockery   "Relax" f553: B hacker; "one person" f624: A hacker lifts one finger, D rival rolls eyes (bored). cam: push_in. SUBJECT: hacker face, two-shot.
//  L6  escalation "sends fake emails" f691: A envelope flies to the clerk, "Employees click" f774: A clerk clicks the glowing link (spark). D staff turn. cam: follow_object.
//  L7  escalation "tiptoeing" f842: A tiny hacker avatar tiptoes between server racks to the cheese. F rack LEDs. G rack edge. cam: tilt_up_reveal. SUBJECT: avatar, cheese.
//  L8  escalation "finds a folder" f939: B hacker grins. "spreadsheets" f1010: A folder opens, sheets rise; D rival's jaw drops (shock). cam: push_through.
//  L9  wait      "keys in a folder" f1132: D rival points at the folder name, clerk shrugs. cam: push_in. SUBJECT: rival, clerk, folder label.
//  L10 escalation "copies everything" f1214: A files stream monitor -> bag; B hacker grins; night window. cam: follow_object.
//  L11 twist     "red skull" f1340: A skull on every screen, "screen" f1373: D exec drops his coffee, GUARDIANS OF PEACE f1427: macro. cam: speed_whip into the office.
//  L12 twist     "3,000 computers" f1466: A monitors go dark row by row; D staff stand up and panic. cam: pull_back_reveal.
//  L13 escalation "Private emails" f1633: A emails fly out of the laptop like paper birds; D exec covers his face. cam: orbit.
//  L14 escalation "pens and paper" f1764: A clerk scribbles; "pulls the comedy" f1801: D exec pulls the poster off the wall. cam: push_in.
//  L15 twist     "FBI" f1856: A agent circles an address on the map (blue marker), "addresses" f1977. cam: moving_dissolve (wipe).
//  L16 escalation "online" f2032: A coins pour into the bucket labelled ONLINE; D rival stares. cam: follow_object.
//  L17 you_see   "You see," f2123: THE ONE RED RING on the PASSWORD folder; then x-ray dive down the corridor: the glowing key opens door after door. cam: xray_dive.
//  L18 you_see   "wiper writes junk" f2297: analogy: a big black pen character scribbles over a page inside the drive. cam: xray_dive.
//  L19 ending    "folder ... sits open" f2468: A folder opens on a black screen, "skull grins" f2534: A skull rises out of it, held to the end. cam: push_in.
import * as THREE from 'three';
import {Actor, FrameState, Light} from '../../toon/engine';
import {Arm, ArmTarget, drawToon, makeArms, Outfit, Pose, poseKey} from '../../toon/cast';
import {aim, at, blinkAt, Cam, camFromKeys, CamKey, clamp, E, EaseName, idle, lensFor, lerp, lerp3, ramp, smoothCam, talk, V3, walk} from '../../toon/motion';
import {headKeys, makeFades} from '../../toon/fade';
import {captionAt} from '../../toon/captions';
import {LIGHTS} from '../../toon/lights';
import {ATT, BLK, buildWorld, COR, COUNTS, DRV, LOB, OFF, World} from './world';
import wordsJson from '../../../public/voice/passfolder.words.json';
import voiceJson from '../../../public/voice/passfolder.json';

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
  hacker: {shirt: '#ee8a3a', hood: '#d9742a', pants: '#3a3f5c', glasses: true, round: false},
  rival: {shirt: '#3fa05a', shirt2: '#e8f4e8', pants: '#5a5a68', moustache: true, bushy: true, hair: 'tuft', hairCol: '#15121a', size: 'teen'},
  exec: {shirt: '#7a54c8', tie: '#c0303c', pants: '#3a3550', hair: 'comb', hairCol: '#cfd2da'},
  clerk: {shirt: '#3f78c8', lanyard: '#ffd23a', pants: '#4a4a5c', hat: 'flat', hatCol: '#f6f1e0', hatLift: 0.2},
  guard: {shirt: '#8a8f9a', pants: '#4a4e5a', hat: 'cap', hatCol: '#5a5f6a', hairCol: '#22201f', size: 'big'},
  staffA: {shirt: '#e86aa0', pants: '#3a3a52', hair: 'curly', hairCol: '#2d2018'},
  staffB: {shirt: '#2fa39a', shirt2: '#ffffff', pattern: 'stripes', pants: '#6b4a7a', hair: 'side', hairCol: '#5a3a26', size: 'teen'},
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

const actor = (id: string, p: V3, pose: Pose, f: number, seed: number, extra: Partial<Actor> = {}, sc = 1): Actor => {
  const i = idle(f, seed);
  const nth = HEADS.filter((h) => h.id === id).length + 1, key = nth > 1 ? `${id}#${nth}` : id;
  WANTED.push({key, p, pose});
  const ps: Pose = {blink: blinkAt(f, seed), headTilt: i.headTilt, bob: i.bob, ...pose, ...(EASED ? easedArms(key, FRAME) : {}), lean: (pose.lean ?? 0) + i.tilt};
  const h = headOf(CAST[id].size);
  HEADS.push({id, p: [p[0] + i.sway, p[1] + (h.dy + (ps.bob ?? 0) * 2.25) * sc, p[2]], r: h.r * sc, moving: (ps.walk ?? -1) >= 0});
  return {key: poseKey(id, ps), draw: (g) => drawToon(g, CAST[id], ps), x: p[0] + i.sway, y: p[1], z: p[2], s: sc, ...extra};
};

// ---------- places ----------
const at3 = (O: V3) => (x: number, y: number, z: number): V3 => [O[0] + x, O[1] + y, O[2] + z];
const A = at3(ATT), L = at3(LOB), Of = at3(OFF), Bk = at3(BLK), Cr = at3(COR), Dr = at3(DRV);
const HAC = A(-1.0, 0, -1.2), RIV_A = A(-2.3, 0, 0.5), CLK_A = A(3.2, 0, 0.3);
const EXEC_L = L(0.9, 0, -1.0), CLK_L = L(1.9, 0, 0.2), RIV_L = L(2.4, 0, 0.4), GRD_L = L(0.5, 0, -1.1), RIV_L2 = L(-0.2, 0, 0.8);
const CLK_O = Of(2.0, 0, 0.4), EXEC_O = Of(-1.6, 0, 0.4), ST_A = Of(3.4, 0, 0.5), ST_B = Of(-3.4, 0, 0.3);
const EXEC_B = Bk(-1.0, 0, 0.3), CLK_B = Bk(0.8, 0, 0.6), EXEC_B2 = Bk(-1.3, 0, -1.8), AGENT = Bk(1.9, 0, -0.8);
const AV_SC = 0.22;
const AV_Z0 = 1.0, AV_DZ = 3.4;
const avZ = (f: number) => AV_Z0 - AV_DZ * E.smooth(ramp(f, cue(7, 'weeks'), LE(7)));
const AV = (f: number): V3 => Cr(0.1, 0, avZ(f));
const headAt = (p: V3, id: string, sc = 1): V3 => [p[0], p[1] + headOf(CAST[id].size).dy * sc, p[2]];
const mid = (a: V3, b: V3): V3 => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
const HAC_H = headAt(HAC, 'hacker'), RIV_AH = headAt(RIV_A, 'rival'), CLK_AH = headAt(CLK_A, 'clerk');
const EXEC_LH = headAt(EXEC_L, 'exec'), CLK_LH = headAt(CLK_L, 'clerk'), RIV_LH = headAt(RIV_L, 'rival'), GRD_LH = headAt(GRD_L, 'guard'), RIV_L2H = headAt(RIV_L2, 'rival');
const CLK_OH = headAt(CLK_O, 'clerk'), EXEC_OH = headAt(EXEC_O, 'exec'), ST_AH = headAt(ST_A, 'staffA');
const EXEC_BH = headAt(EXEC_B, 'exec'), CLK_BH = headAt(CLK_B, 'clerk'), AGENT_H = headAt(AGENT, 'guard');
const FOLDER = A(1.7, 1.55, -2.66), BUCKET = L(-1.6, 0, 0.4), LAPTOP = Bk(2.1, 0.95, -1.0), WINDOW = Bk(-4.0, 3.0, -3.2);

// ---------- the beats ----------
export const B = {
  folder: cue(0, 'folder'), password: cue(0, 'password'), studio: cue(0, 'studio'), falls: cue(0, 'falls'), open: cue(0, 'open'),
  release: cue(1, 'release'), comedy: cue(1, 'comedy'), killing: cue(1, 'killing'),
  pyong: cue(2, 'pyongyang'), act: cue(2, 'act'), war: cue(2, 'war'),
  hollywood: cue(3, 'hollywood'), rival3: cue(3, 'rival'), laughs: cue(3, 'laughs'), guards: cue(3, 'guards'), gift: cue(3, 'gift'),
  clicks: cue(4, 'clicks'), emails4: cue(4, 'emails'), adds: cue(4, 'adds'),
  hacker5: cue(5, 'hacker'), need: cue(5, 'need'), person: cue(5, 'person'), click5: cue(5, 'click'), email5: cue(5, 'email'),
  first: cue(6, 'first'), sends: cue(6, 'sends'), link: cue(6, 'link'), employees: cue(6, 'employees'), click6: cue(6, 'click'),
  weeks: cue(7, 'weeks'), inside: cue(7, 'inside'), tiptoe: cue(7, 'tiptoeing'), network: cue(7, 'network'), mouse: cue(7, 'mouse'), cheese: cue(7, 'cheese'),
  then8: cue(8, 'then'), finds: cue(8, 'finds'), pass8: cue(8, 'password'), sheets: cue(8, 'spreadsheets'), passwords: cue(8, 'passwords'),
  wait: cue(9, 'wait'), billions: cue(9, 'billions'), keys9: cue(9, 'keys'), folder9: cue(9, 'folder'), pass9: cue(9, 'password'),
  yes: cue(10, 'yes'), copies: cue(10, 'copies'), everything: cue(10, 'everything'), night: cue(10, 'night'),
  then11: cue(11, 'then'), morning: cue(11, 'morning'), skull: cue(11, 'skull'), screen: cue(11, 'screen'), hackers: cue(11, 'hackers'), guardians: cue(11, 'guardians'), peace: cue(11, 'peace'),
  k3000: cue(12, '3000'), computers: cue(12, 'computers'), k800: cue(12, '800'), black: cue(12, 'black'), wiped: cue(12, 'wiped'),
  leaks: cue(13, 'leaks'), emails13: cue(13, 'emails'), films: cue(13, 'films'), salaries: cue(13, 'salaries'), online13: cue(13, 'online'),
  staff: cue(14, 'staff'), pens: cue(14, 'pens'), paper: cue(14, 'paper'), pulls: cue(14, 'pulls'), theaters: cue(14, 'theaters'),
  fbi: cue(15, 'fbi'), code: cue(15, 'code'), korean: cue(15, 'korean'), few: cue(15, 'few'), addresses: cue(15, 'addresses'),
  releases: cue(16, 'releases'), online16: cue(16, 'online'), earns: cue(16, 'earns'), forty: cue(16, '$40'),
  yousee: cue(17, 'you'), stolen: cue(17, 'stolen'), open17: cue(17, 'open'), door: cue(17, 'door'), building: cue(17, 'building'), server: cue(17, 'server'),
  with18: cue(18, 'with'), keys18: cue(18, 'keys'), wiper: cue(18, 'wiper'), junk: cue(18, 'junk'), drive: cue(18, 'drive'), scribbling: cue(18, 'scribbling'), page: cue(18, 'page'), tearing: cue(18, 'tearing'),
  folder19: cue(19, 'folder'), open19: cue(19, 'open'), black19: cue(19, 'black'), skull19: cue(19, 'skull'), grins: cue(19, 'grins'),
};

// ---------- camera ----------
type Shot = {f: number; pos: V3; look: V3; fov: number; roll?: number; move?: number; ease?: EaseName; path?: V3[]; fly?: boolean; cut?: boolean;
  drift?: {pos?: V3; look?: V3; fov?: number; roll?: number; orbit?: number}};
const orbitAbout = (pos: V3, look: V3, deg: number): V3 => {
  const a = (deg * Math.PI) / 180, x = pos[0] - look[0], z = pos[2] - look[2];
  return [look[0] + x * Math.cos(a) + z * Math.sin(a), pos[1], look[2] - x * Math.sin(a) + z * Math.cos(a)];
};
const add3 = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const towards = (a: V3, b: V3, t: number): V3 => lerp3(a, b, t);
const MIX_HAC_RIV = mid(HAC_H, RIV_AH);
const SHOTS: Shot[] = [
  // L0 hook: frame 0 is the trick happening; banner FOLDER: PASSWORD over the desk, hacker, vault door
  {f: 0, ...aim(HAC_H, {X: 640, Y: 1060, R: 72, fov: 52, az: 8, el: 3, roll: -1}), move: 0, drift: {pos: [0.2, 0, -0.5], orbit: -4}},
  {f: 22, pos: A(1.2, 1.62, -1.1), look: A(1.7, 1.5, -2.66), fov: 34, roll: 1, move: 12, drift: {pos: [0.1, 0, -0.2], roll: -1}},
  {f: 58, pos: A(0.3, 1.5, 1.0), look: A(-2.0, 1.6, -3.4), fov: 42, roll: -1, move: 14, drift: {pos: [-0.2, 0.05, -0.3], orbit: 5}},
  // L1 lobby
  {f: LS(1) - 4, ...aim(EXEC_LH, {X: 600, Y: 900, R: 115, fov: 42, az: -15, el: 2, roll: 1}), move: 10, drift: {pos: [0.1, 0, -0.2]}},
  {f: B.release - 4, pos: L(-1.0, 2.1, -0.3), look: L(-1.0, 2.3, -3.4), fov: 38, roll: -1, move: 12, drift: {pos: [0.7, 0.1, 2.4], look: [0.3, -0.1, 0], orbit: 0}},
  // L2
  {f: LS(2) - 2, ...aim(mid(EXEC_LH, CLK_LH), {X: 540, Y: 900, R: 112, fov: 42, az: 8, el: 2, roll: 1}), move: 12, drift: {pos: [0.05, 0, -0.25]}},
  // L3
  {f: LS(3) - 2, ...aim(RIV_LH, {X: 540, Y: 880, R: 190, fov: 38, az: -20, el: 2, roll: 1}), move: 12, drift: {orbit: 11}},
  {f: B.guards - 12, ...aim(GRD_LH, {X: 560, Y: 900, R: 150, fov: 40, az: 10, el: -2, roll: -1}), move: 12, drift: {pos: [-0.1, 0, -0.15]}},
  {f: B.gift - 6, pos: L(1.6, 1.6, 3.4), look: L(3.6, 1.4, -1.5), fov: 44, roll: 1, move: 12, drift: {pos: [0.3, 0, -0.5], orbit: 0, fov: 0}},
  // L4-L5 attic
  {f: LS(4) - 4, ...aim(RIV_AH, {X: 520, Y: 900, R: 170, fov: 40, az: 15, el: 0, roll: 1}), move: 10, drift: {pos: [-0.1, 0, -0.2]}},
  {f: B.adds - 4, ...aim(HAC_H, {X: 560, Y: 880, R: 190, fov: 38, az: -10, el: 1, roll: -1}), move: 12, drift: {orbit: 7}},
  {f: LS(5) + 4, ...aim(HAC_H, {X: 500, Y: 800, R: 230, fov: 36, az: 18, el: 2, roll: 1}), move: 12, drift: {pos: [0.05, 0, -0.15]}},
  {f: B.person - 12, ...aim(MIX_HAC_RIV, {X: 540, Y: 900, R: 100, fov: 46, az: 6, el: 2, roll: -1}), move: 12, drift: {orbit: -8}},
  // L6 office
  {f: LS(6) - 2, ...aim(CLK_OH, {X: 500, Y: 900, R: 120, fov: 44, az: -12, el: 2, roll: 1}), move: 10, drift: {pos: [0.1, 0, -0.2]}},
  {f: B.link - 12, pos: Of(1.6, 1.6, 3.2), look: Of(0.9, 1.5, 0.9), fov: 34, roll: -1, move: 12, drift: {pos: [-0.3, 0, -0.5], orbit: 6}},
  // L7 corridor
  {f: LS(7) - 2, pos: Cr(0.9, 0.5, 1.0), look: Cr(-1.0, 0.4, -2.4), fov: 40, roll: 1, move: 10, drift: {pos: [0, 0, 0], look: [0, 0, 0], orbit: 0, fov: 0}},
  {f: B.tiptoe - 6, ...aim(headAt(AV(B.tiptoe + 10), 'hacker', AV_SC), {X: 540, Y: 860, R: 150, r: 0.252 * AV_SC, fov: 38, az: 12, el: 3, roll: -1}), move: 12, drift: {pos: [0, 0, -1.3], look: [0, 0, -1.3], orbit: 0}},
  {f: B.network - 6, pos: Cr(1.2, 0.5, -1.0), look: Cr(-2.2, 0.6, -3.5), fov: 44, roll: 1, move: 12, drift: {look: [0, 2.6, 0], pos: [0, 0.4, -0.5], orbit: 0}},
  // L8 attic
  {f: LS(8) - 2, ...aim(HAC_H, {X: 520, Y: 900, R: 200, fov: 38, az: -14, el: 1, roll: -1}), move: 10, drift: {pos: [0.1, 0, -0.2]}},
  {f: B.pass8 - 8, pos: A(1.2, 1.7, -0.9), look: A(1.7, 1.5, -2.66), fov: 32, roll: 1, move: 12, drift: {pos: [0.1, 0, -0.2], orbit: 5}},
  {f: B.sheets - 8, pos: A(1.7, 2.0, -0.5), look: A(1.7, 1.8, -2.66), fov: 38, roll: -1, move: 12, drift: {pos: [0, 0.1, -0.7], orbit: 0}},
  {f: B.passwords + 4, ...aim(RIV_AH, {X: 520, Y: 880, R: 200, fov: 38, az: -8, el: 2, roll: 1}), move: 12, drift: {orbit: 6}},
  // L9
  {f: B.keys9 - 28, ...aim(CLK_AH, {X: 560, Y: 880, R: 190, fov: 40, az: -18, el: 1, roll: -1}), move: 12, drift: {pos: [-0.1, 0, -0.15]}},
  {f: B.folder9 - 6, pos: A(0.2, 1.7, 0.6), look: A(1.7, 1.5, -2.66), fov: 36, roll: 1, move: 12, drift: {pos: [0.3, 0, -0.6]}},
  // L10
  {f: LS(10) - 2, ...aim(HAC_H, {X: 500, Y: 870, R: 210, fov: 38, az: 12, el: 1, roll: -1}), move: 10, drift: {pos: [0, 0, -0.2]}},
  {f: B.copies + 24, ...aim(HAC_H, {X: 540, Y: 900, R: 200, fov: 40, az: -38, el: 1, roll: 1}), move: 12, drift: {orbit: -6}},
  // L11 office (the morning)
  {f: LS(11) - 2, ...aim(CLK_OH, {X: 540, Y: 900, R: 76, fov: 54, az: 14, el: 4, roll: -1}), move: 10, drift: {pos: [-0.2, 0, -0.4], orbit: 8}},
  {f: B.skull + 4, ...aim(EXEC_OH, {X: 420, Y: 900, R: 150, fov: 42, az: -10, el: 1, roll: 1}), move: 12, drift: {orbit: 6}},
  {f: B.hackers - 4, pos: Of(0.28, 1.5, 0.7), look: Of(0.0, 1.45, -2.8), fov: 30, roll: -1, move: 12, drift: {pos: [0, 0, -0.3], orbit: 0}},
  // L12
  {f: LS(12) - 2, pos: Of(-1.5, 1.6, -0.2), look: Of(-1.8, 1.4, -2.8), fov: 34, roll: 1, move: 12, drift: {pos: [0.5, 0.5, 3.4], look: [0.1, 0, 0], orbit: 0}},
  {f: B.k800 + 2, ...aim(ST_AH, {X: 520, Y: 880, R: 170, fov: 42, az: -15, el: 1, roll: -1}), move: 12, drift: {orbit: 7}},
  // L13 blackout
  {f: LS(13) - 2, pos: Bk(2.7, 1.35, 0.1), look: Bk(2.1, 1.05, -1.0), fov: 32, roll: 1, move: 10, drift: {pos: [0.1, 0.1, 0.4], orbit: 0}},
  {f: B.emails13 + 2, pos: Bk(2.0, 2.0, 5.0), look: Bk(0, 2.0, -1.6), fov: 50, roll: -1, move: 12, drift: {orbit: -11}},
  {f: B.salaries - 8, ...aim(EXEC_BH, {X: 520, Y: 880, R: 200, fov: 38, az: 10, el: 1, roll: 1}), move: 12, drift: {pos: [0.05, 0, -0.15]}},
  // L14
  {f: LS(14) - 2, ...aim(CLK_BH, {X: 560, Y: 880, R: 190, fov: 38, az: -15, el: 1, roll: -1}), move: 12, drift: {pos: [0, 0, -0.15]}},
  {f: B.pulls - 10, pos: Bk(-4.2, 1.9, 2.4), look: Bk(-2.8, 2.5, -3.4), fov: 42, roll: 1, move: 12, drift: {pos: [0.3, 0, -0.3], orbit: 0}},
  // L15
  {f: LS(15) - 2, ...aim(AGENT_H, {X: 480, Y: 880, R: 190, fov: 38, az: 20, el: 1, roll: -1}), move: 12, drift: {pos: [0, 0, -0.15]}},
  {f: B.code + 8, pos: Bk(0.2, 2.0, 3.6), look: Bk(2.6, 2.0, -2.2), fov: 44, roll: 1, move: 12, drift: {orbit: -8}},
  {f: B.few + 4, pos: Bk(3.5, 2.7, -0.4), look: Bk(3.9, 2.75, -3.4), fov: 26, roll: -1, move: 12, drift: {pos: [0, 0, -0.2], orbit: 0}},
  // L16 lobby
  {f: LS(16) - 2, pos: L(0.6, 1.5, 3.8), look: L(-1.4, 0.9, 0.4), fov: 42, roll: 1, move: 10, drift: {pos: [0, 0, -0.3], orbit: 8}},
  {f: B.earns - 8, ...aim(RIV_L2H, {X: 540, Y: 880, R: 210, fov: 38, az: 14, el: 1, roll: -1}), move: 12, drift: {orbit: -7}},
  // L17: the red ring on the folder, then the x-ray dive down the corridor
  {f: LS(17) - 3, pos: A(1.8, 1.5, 0.3), look: A(1.7, 1.4, -2.66), fov: 34, roll: 1, move: 8, drift: {pos: [0, 0, -0.5], orbit: 0}},
  {f: B.stolen + 8, pos: Cr(1.2, 1.6, 5.0), look: Cr(1.5, 1.3, -3.0), fov: 50, roll: -1, move: 10, drift: {pos: [-0.1, 0, -4.2], look: [0, 0, -4], orbit: 0}},
  {f: B.door + 2, pos: Cr(-0.3, 1.5, 2.4), look: Cr(1.7, 1.4, -3.2), fov: 44, roll: 1, move: 12, drift: {pos: [0, 0, -6.2], look: [0, 0, -6], orbit: 0}},
  // L18 inside the drive
  {f: LS(18) - 2, pos: Dr(0, 3.2, 6.0), look: Dr(0, 1.3, -1.0), fov: 48, roll: -1, move: 10, drift: {pos: [0, 0, 0], orbit: 0, fov: 0}},
  {f: B.wiper - 4, pos: Dr(-1.5, 1.6, 5.0), look: Dr(0, 1.2, 1.2), fov: 34, roll: 1, move: 12, drift: {pos: [0.4, 0, -0.3], orbit: 0}},
  {f: B.drive + 2, pos: Dr(0.9, 1.9, 6.0), look: Dr(0, 1.2, 1.2), fov: 36, roll: -1, move: 12, drift: {pos: [-0.3, 0, -0.3], orbit: 0}},
  {f: B.page - 4, pos: Dr(3.0, 2.2, 5.4), look: Dr(0, 1.4, 1.2), fov: 40, roll: 1, move: 12, drift: {pos: [-0.8, 0.1, 0.3], orbit: 0}},
  // L19 ending
  {f: LS(19) - 2, pos: Bk(0, 1.7, 7.0), look: Bk(0, 1.6, 0.3), fov: 46, roll: -1, move: 10, drift: {pos: [0, 0, -0.4], orbit: 3}},
  {f: B.open19 - 8, pos: Bk(0.2, 1.6, 5.2), look: Bk(0, 1.6, 0.3), fov: 38, roll: 1, move: 12, drift: {pos: [0, 0.05, -0.3], orbit: 0}},
  {f: B.skull19 - 4, pos: Bk(0, 2.0, 6.2), look: Bk(0, 2.0, 0.3), fov: 40, roll: 0, move: 14, drift: {pos: [0, 0, -0.35], fov: -1, roll: 0, orbit: 0}},
];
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
      const orb = d.orbit ?? (i % 2 ? 1 : -1) * Math.min(12, 0.22 * (dEnd - from));
      K.push({f: dEnd, pos: add3(orbitAbout(s.pos, s.look, orb), d.pos ?? towards([0, 0, 0], [s.look[0] - s.pos[0], s.look[1] - s.pos[1], s.look[2] - s.pos[2]], 0.03)),
        look: add3(s.look, d.look ?? [0, 0, 0]), fov: s.fov + (d.fov ?? -1.5), roll: (s.roll ?? 0) + (d.roll ?? 0), ease: 'smooth'});
    }
  });
  return K;
}
type SetId = 'attic' | 'lobby' | 'office' | 'blackout' | 'corridor' | 'drive';
const setOf = (x: number): SetId => (x < 40 ? 'attic' : x < 120 ? 'lobby' : x < 200 ? 'office' : x < 280 ? 'blackout' : x < 360 ? 'corridor' : 'drive');
/** every camera key stays inside its room */
const inside = (k: CamKey): CamKey => {
  const c = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
  const s = setOf(k.look[0]), o = {attic: ATT, lobby: LOB, office: OFF, blackout: BLK, corridor: COR, drive: DRV}[s];
  const lim = s === 'corridor' ? [-1.5, 2.2, 0.3, 3.6, -19, 6] : s === 'drive' ? [-5, 5, 0.5, 5.5, -4, 7] : s === 'attic' ? [-5, 5, 0.5, 3.4, -3.1, 7] : [-5.4, 5.4, 0.5, 3.9, -3.1, 7];
  return {...k, pos: [o[0] + c(k.pos[0] - o[0], lim[0], lim[1]), c(k.pos[1], lim[2], lim[3]), o[2] + c(k.pos[2] - o[2], lim[4], lim[5])]};
};
const KEYS = keysFrom(SHOTS, DURATION).map(inside);
KEYS.forEach((k, i) => { if (i && k.f < KEYS[i - 1].f) throw new Error(`camera keys out of order at frame ${k.f} (a shot starts before the previous move lands)`); });
const KICKS = [{f: B.falls, a: 0.6}, {f: B.screen, a: 0.5}, {f: B.pulls + 12, a: 0.7}];
/** the shots, framed by intent (also read by the QA scripts) */
export const camAt = (f: number): Cam => camFromKeys(KEYS, f, {kicks: KICKS});
void smoothCam; void clamp;

// ---------- sections, light ----------
const sectionAt = (cam: Cam): SetId => setOf(cam.look[0]);
const LIGHT: Record<SetId, Light> = {
  attic: LIGHTS.night, lobby: LIGHTS.day, office: LIGHTS.interior, blackout: {...LIGHTS.stage, hemi: 1.0},
  corridor: {...LIGHTS.interior, sky: '#d8e6ff', fog: '#b8c8e8'}, drive: LIGHTS.stage,
};

// ---------- world animation ----------
let W: World | null = null;
const show = (m: THREE.Object3D, on: boolean) => { m.visible = on; };
const arc = (a: V3, b: V3, t: number, h: number): V3 => { const p = lerp3(a, b, t); return [p[0], p[1] + h * Math.sin(t * Math.PI), p[2]]; };
/** a hand-drawn loop (rx, ry) around `center`, facing the camera, drawn over p = 0..1 */
function ringGeo(center: THREE.Vector3, cam: Cam, rx: number, ry: number, p: number, tube = 0.011) {
  const fwd = new THREE.Vector3(cam.pos[0] - center.x, cam.pos[1] - center.y, cam.pos[2] - center.z).normalize();
  const right = new THREE.Vector3(0, 1, 0).cross(fwd).normalize(), up = fwd.clone().cross(right).normalize();
  const pts: THREE.Vector3[] = [], n = 48, a0 = 2.2, span = Math.PI * 2 * 1.08 * p;
  for (let i = 0; i <= n; i++) {
    const a = a0 + span * (i / n), w = 1 + 0.06 * Math.sin(a * 3 + 1) + 0.08 * (i / n);
    pts.push(center.clone().addScaledVector(right, Math.cos(a) * rx * w).addScaledVector(up, Math.sin(a) * ry * w).addScaledVector(fwd, 0.08));
  }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 64, tube, 6, false);
}
const V = (v: V3) => new THREE.Vector3(...v);
const RING0 = B.yousee + 6, RING1 = B.stolen + 12;     // the ONE red ring: drawn on "You see,", gone as the dive starts

function updateWorld(f: number) {
  const w = W as World, cam = camAt(f), camV = new THREE.Vector3(...cam.pos);
  // ---- attic ----
  w.fan.rotation.y = f * 0.12;
  w.cursors.forEach((c, i) => { c.visible = Math.floor((f + i * 7) / 14) % 2 === 0; });
  w.hookBanner.rotation.z = 0.025 * Math.sin(f * 0.07); w.hookBanner.rotation.y = 0.05 * Math.sin(f * 0.045);
  // the click: the cursor arrow glides onto the folder, double-clicks (two small pulses), the vault door swings open on "falls open"
  const cp = ramp(f, 4, B.folder + 8), c0: V3 = A(2.7, 1.1, -2.45), c1: V3 = A(1.78, 1.47, -2.5);
  w.cursor.position.set(...lerp3(c0, c1, E.smooth(cp))); show(w.cursor, f < B.studio + 20 || (f >= B.then8 && f < B.then8 + 60));
  const dc = Math.max(0, Math.sin(ramp(f, B.password - 4, B.password + 3) * Math.PI)) + Math.max(0, Math.sin(ramp(f, B.password + 5, B.password + 12) * Math.PI));
  w.cursor.scale.setScalar(1 - 0.25 * dc);
  const click = ramp(f, B.password - 3, B.password + 14); show(w.spark, click > 0 && click < 1 && f < 80);
  w.spark.position.set(...A(1.78, 1.47, -2.45)); w.spark.scale.setScalar(Math.sin(click * Math.PI) * 0.8); w.spark.lookAt(camV);
  const open = E.smooth(ramp(f, B.studio, B.open + 8));
  w.vault.rotation.y = -1.9 * open; show(w.vaultGlow, open > 0.02); (w.vaultGlow.material as THREE.MeshToonMaterial).emissiveIntensity = 0.7 + 0.3 * Math.sin(f * 0.2);
  // folder opens on "spreadsheets": the lid tips forward, sheets rise one by one
  w.folderLid.rotation.x = 1.15 * E.smooth(ramp(f, B.sheets - 6, B.sheets + 8));
  w.folderAtt.position.y = FOLDER[1] + 0.012 * Math.sin(f * 0.1);
  w.sheets.forEach((s, i) => {
    const t = ramp(f, B.sheets + i * 7, B.sheets + i * 7 + 30), on = t > 0 && f < B.yes;
    show(s, on); s.position.set(FOLDER[0] + (i - 1.5) * 0.34, FOLDER[1] + 0.2 + 1.0 * E.out(t) + 0.04 * Math.sin(f * 0.1 + i), FOLDER[2] + 0.3 + 0.04 * i);
    s.rotation.set(0, 0, (i - 1.5) * 0.18 + 0.06 * Math.sin(f * 0.08 + i));
  });
  // the red ring on "You see,"
  const rOn = f >= RING0 && f < RING1;
  show(w.ring, rOn);
  if (rOn) { w.ring.geometry.dispose(); w.ring.geometry = ringGeo(V([FOLDER[0], FOLDER[1] - 0.1, FOLDER[2]]), cam, 0.43, 0.37, clamp((f - RING0) / 12), 0.012); }
  // files stream from the monitor into the bag on "copies everything"
  w.files.forEach((s, i) => {
    const t0 = B.copies + i * 6, t = ramp(f, t0, t0 + 30);
    if (f < t0 || t >= 1) { show(s, false); return; }
    show(s, true); const p = arc(A(1.7, 1.5, -2.4), A(3.4, 0.9, -0.5), E.smooth(t), 0.9);
    s.position.set(...p); s.rotation.set(0, 0, t * 5 + i); s.scale.setScalar(1 - 0.5 * ramp(t, 0.7, 1));
  });
  w.bag.scale.set(1 + 0.05 * Math.sin(f * 0.5) * (f > B.copies && f < B.night + 40 ? 1 : 0), 1, 1);
  // ---- lobby ----
  w.revolve.rotation.y = f * 0.03;
  const ur = E.out(ramp(f, B.release, B.comedy + 10)); w.posterRoll.scale.y = f < LS(1) ? 0.02 : Math.max(0.02, ur);
  show(w.letter, f >= B.pyong - 30 && f < B.hollywood - 4); w.letter.position.set(...L(0.9, 1.15, -0.3)); w.letter.lookAt(camV); w.letter.rotateZ(0.2 * Math.sin(f * 0.2));
  w.coins.forEach((c, i) => {
    const t0 = B.online16 - 6 + i * 2.2, t = (f - t0) / 30;
    if (f < t0 || f > LE(16) + 4 || setOf(cam.look[0]) !== 'lobby') { show(c, false); return; }
    const hy = 0.1 + 0.03 * Math.floor(i / 4), y = 3.6 - 4.9 * t * t * 1.6; show(c, true);
    c.position.set(BUCKET[0] + 0.12 * Math.sin(i * 2.1), Math.max(hy, y), BUCKET[2] + 0.1 * Math.cos(i * 1.7)); c.rotation.set(t * 8 + i, 0, t * 5);
  });
  w.bucket.scale.setScalar(1 + 0.04 * Math.max(0, Math.sin(f * 0.6)) * (f > B.online16 && f < B.forty + 30 ? 1 : 0));
  // ---- office ----
  w.clockHand.rotation.z = -Math.floor(f / 10) * 0.21;
  const fl = f % 47 < 3 || f % 61 < 2 || (f > B.skull && f < B.skull + 9 && f % 2 === 0); w.flicker.material = fl ? w.lightOff : w.lightOn;
  w.offScreens.forEach((m, i) => {
    const row = w.offRowOf[i], dead = f >= B.k3000 + 24 + row * 34 + (i % 4) * 4, sk = f >= B.skull + (i % 5) * 2;
    m.material = dead ? w.scr.black : sk ? w.scr.skull : w.scr.code;
  });
  (w.scr.skull as THREE.MeshToonMaterial).emissiveIntensity = 0.9 + 0.4 * Math.sin(f * 0.25);
  // the email flies to the clerk and glows as a link; "Employees click" zaps it
  const em = ramp(f, B.sends - 6, B.sends + 30), hov = f >= B.sends + 30;
  show(w.letter, (f >= B.sends - 6 && f < B.click6 + 6 && setOf(cam.look[0]) === 'office') || (f >= B.pyong - 30 && f < B.hollywood - 4 && setOf(cam.look[0]) === 'lobby'));
  if (setOf(cam.look[0]) === 'office') {
    const p = hov ? Of(0.9, 1.5 + 0.04 * Math.sin(f * 0.15), 0.9) : arc(Of(-4.5, 3.4, 2.5), Of(0.9, 1.5, 0.9), E.smooth(em), 0.6);
    w.letter.position.set(...p); w.letter.scale.setScalar(1.7 + 0.2 * Math.sin(f * 0.2) * (hov ? 1 : 0)); w.letter.lookAt(camV);
    const zap = ramp(f, B.click6 - 2, B.click6 + 12); show(w.spark, zap > 0 && zap < 1); w.spark.position.set(...Of(0.9, 1.5, 1.0)); w.spark.scale.setScalar(Math.sin(zap * Math.PI) * 1.1); w.spark.lookAt(camV);
  } else if (setOf(cam.look[0]) === 'lobby') w.letter.scale.setScalar(1.5);
  // ---- corridor ----
  w.racks.forEach((r, i) => { r.scale.set(1, 1 + 0.5 * Math.max(0, Math.sin(f * 0.3 + i * 1.7)), 1); });
  w.cheese.rotation.y = 0.05 * Math.sin(f * 0.1);
  const kz = 4.2 - 12.6 * E.smooth(ramp(f, B.stolen + 10, B.server + 6)), kOn = f >= B.stolen + 8 && f < B.server + 30 && setOf(cam.look[0]) === 'corridor';
  show(w.key, kOn); w.key.position.set(...Cr(1.9, 1.35 + 0.06 * Math.sin(f * 0.2), kz)); w.key.lookAt(camV); w.key.rotateZ(0.3 * Math.sin(f * 0.15)); w.key.scale.setScalar(1 + 0.1 * Math.sin(f * 0.3));
  w.doors.forEach((d, i) => { const dz = 2.0 - i * 3.6; d.rotation.y = 1.45 * E.smooth(ramp(kz, dz + 1.8, dz + 0.2) * 1); void 0; });
  // ---- blackout ----
  (w.scr.skullBlack as THREE.MeshToonMaterial).emissiveIntensity = 0.7 + 0.5 * Math.sin(f * 0.12);
  w.papers.forEach((p, i) => { if (i < 7) { p.position.y = 0.5 + 0.8 * (0.5 + 0.5 * Math.sin(f * 0.02 + i * 1.3)); p.rotation.set(-Math.PI / 2 + 0.5 * Math.sin(f * 0.03 + i), 0, i + f * 0.01); } });
  (w.lampGlow.material as THREE.MeshBasicMaterial).opacity = 0.75 + 0.15 * Math.sin(f * 0.31);
  w.birds.forEach((b, i) => {
    const t0 = B.emails13 + i * 6, t = ramp(f, t0, t0 + 70);
    if (f < t0 || t >= 1 || setOf(cam.look[0]) !== 'blackout') { show(b, false); return; }
    show(b, true); const p = arc(LAPTOP, WINDOW, E.smooth(t), 1.4 + 0.3 * (i % 3)); b.position.set(p[0] + 0.15 * Math.sin(i * 2 + f * 0.1), p[1], p[2] + 0.2 * Math.cos(i));
    b.rotation.set(0, Math.PI / 2 + 0.3 * Math.sin(i), 0); b.scale.setScalar(1.5 + 0.8 * t);
    const fl2 = 0.9 * Math.sin(f * 0.8 + i); (b.getObjectByName('wl') as THREE.Object3D).rotation.z = fl2; (b.getObjectByName('wr') as THREE.Object3D).rotation.z = -fl2;
  });
  const pt = ramp(f, B.pulls, B.theaters), pe = E.smooth(pt);
  w.poster.position.set(Bk(-2.8, 0, 0)[0] + 0.5 * pe, 2.6 - 1.7 * pe * pe, -3.42 + 1.1 * pe); w.poster.rotation.set(-0.9 * pe, 0, 0.5 * pe);
  const mt = ramp(f, B.addresses - 4, B.addresses + 22), mOn = mt > 0 && f < LE(15) + 8 && setOf(cam.look[0]) === 'blackout';
  show(w.mapRing, mOn);
  if (mOn) { const c = new THREE.Vector3(Bk(3.6, 0, 0)[0] + 0.55, 2.7 + 0.04, -3.4 + 0.12); w.mapRing.geometry.dispose(); w.mapRing.geometry = ringGeo(c, {...cam, pos: [c.x, c.y + 0.0, c.z + 5]}, 0.62, 0.2, mt, 0.016); }
  // the ending: the folder opens, the skull rises out of it and grins
  w.heroFolderLid.rotation.x = 1.25 * E.smooth(ramp(f, B.open19 - 6, B.open19 + 14));
  const sr = E.smooth(ramp(f, B.skull19 - 12, B.skull19 + 16)); show(w.skull, f >= B.skull19 - 14); show(w.skullGlow, f >= B.skull19 - 12);
  w.skull.position.set(0, 1.5 + 0.9 * sr + 0.03 * Math.sin(f * 0.1), -0.05); w.skull.scale.setScalar(0.25 + 0.95 * sr); w.skull.rotation.z = 0.06 * Math.sin(f * 0.08);
  w.skullGlow.position.set(0, 1.5 + 0.9 * sr, 0.2); (w.skullGlow.material as THREE.MeshBasicMaterial).opacity = 0.8 * sr + 0.1 * Math.sin(f * 0.2);
  // ---- drive: the pen scribbles over the page ----
  w.platter.rotation.y = f * 0.03;
  const su = ramp(f, B.wiper + 4, B.page), sOn = f >= B.wiper - 8;
  w.scribble.scale.y = Math.max(0.001, su); w.scribble.position.y = 1.45 * (1 - su);
  const sm = w.scribble.material as THREE.MeshBasicMaterial; sm.opacity = f > B.page + 4 ? Math.max(0.45, 1 - 0.55 * ramp(f, B.page + 4, B.page + 30)) : 1;
  w.page.position.y = 1.3 + 0.03 * Math.sin(f * 0.07);
  const pen = new THREE.Vector3(Math.sin(f * 0.55) * 0.95, 1.3 - su * 2.7 + 0.15 * Math.sin(f * 0.9), 0.35); w.page.updateMatrixWorld(true); w.page.localToWorld(pen);
  w.pen.position.set(pen.x - DRV[0], pen.y - 0.1, pen.z); show(w.pen, sOn); w.pen.rotation.z = 0.2 * Math.sin(f * 0.4);
  if (f >= B.page + 20) { w.pen.position.x += 1.8 * E.smooth(ramp(f, B.page + 20, B.tearing)); w.pen.position.y += 0.4 * E.smooth(ramp(f, B.page + 20, B.tearing)); }
  void COUNTS;
}

// ---------- actors ----------
const bounce = (f: number, a: number, b: number) => (f >= a && f < b ? Math.sin(((f - a) / (b - a)) * Math.PI) : 0);
/** a repeating gesture: names one of two arm poses by time; the kit eases every switch over 8 frames */
const alt = (f: number, a: Arm, b: Arm, period: number): Arm => (Math.floor(f / period) % 2 ? b : a);
const tri = (x: number, span: number) => { const m = x % (2 * span); return m < span ? m : 2 * span - m; };
function actors(f: number, sec: SetId): Actor[] {
  const out: Actor[] = [];
  if (sec === 'attic') {
    // hacker: calm half-smile; double-clicks, types, lifts a finger, grins
    const ex = at<Pose['expr']>([[0, 'smile'], [B.falls, 'smug'], [LS(4), 'smile'], [B.hacker5 - 8, 'smug'], [B.need, 'sly'], [B.then8, 'smile'], [B.finds, 'grin'], [B.yes - 4, 'smug'], [B.copies, 'grin'], [B.yousee - 6, 'smile']], f);
    const typing = f >= LS(4) && f < B.hacker5 - 6;
    out.push(actor('hacker', HAC, {expr: ex, armR: f < B.studio + 20 ? 'point' : typing ? alt(f, 'hold', 'hip', 18) : f >= B.person - 6 && f < B.click5 + 24 ? 'up' : f >= B.then8 - 4 && f < B.sheets + 20 ? 'point' : 'hip',
      armL: typing ? alt(f + 9, 'hold', 'hip', 18) : 'hip', look: 0.5, talk: talk(f, B.hacker5, B.email5 + 10)}, f, 1));
    if (f >= LS(4) - 6 && f < B.yes - 10) {
      const rex = at<Pose['expr']>([[0, 'laugh'], [B.adds, 'smug'], [B.hacker5, 'bored'], [B.person, 'bored'], [B.then8 + 30, 'worried'], [B.sheets + 12, 'shock'], [B.wait, 'shock'], [B.keys9, 'think']], f);
      out.push(actor('rival', RIV_A, {expr: rex, armR: f >= B.clicks - 4 && f < B.hacker5 ? alt(f, 'wave', 'up', 16) : f >= B.wait && f < B.pass9 + 6 ? 'point' : 'hang',
        armL: f >= B.sheets + 12 && f < B.wait ? 'mouth' : 'hip', talk: talk(f, LS(4), B.adds), look: 0.7, lean: f < B.hacker5 ? -4 : 0}, f, 2));
    }
    if (f >= B.wait - 30 && f < B.yes - 10) out.push(actor('clerk', CLK_A, {expr: at<Pose['expr']>([[0, 'neutral'], [B.keys9 - 4, 'bored']], f), armL: f >= B.keys9 - 8 ? 'shrug' : 'hang', armR: f >= B.keys9 - 8 ? 'shrug' : 'hang', look: -0.5}, f, 3));
  } else if (sec === 'lobby') {
    const t16 = f >= B.releases;
    if (!t16) {
      const rd = f >= B.pyong - 6;
      out.push(actor('exec', EXEC_L, {expr: at<Pose['expr']>([[0, 'smile'], [B.release, 'grin'], [B.pyong, 'worried'], [B.war, 'shock']], f), armL: rd ? 'hold' : 'hip', armR: rd ? 'hold' : 'hang', props: rd ? ['page'] : [], look: -0.3, lean: rd ? 3 : 0}, f, 4));
      if (f >= B.pyong - 10 && f < B.hollywood - 6) out.push(actor('clerk', CLK_L, {expr: at<Pose['expr']>([[0, 'neutral'], [B.act, 'shock'], [B.war + 4, 'worried']], f), armL: 'hang', armR: f >= B.war - 8 ? 'mouth' : 'hang', look: -0.6}, f, 3));
      if (f >= B.hollywood - 8) {
        out.push(actor('rival', RIV_L, {expr: at<Pose['expr']>([[0, 'laugh'], [B.guards, 'smug'], [B.gift, 'laugh'], [B.clicks - 8, 'smug']], f), armR: f >= B.guards + 4 ? alt(f, 'point', 'wave', 24) : 'hip',
          armL: f >= B.gift - 6 ? 'point' : 'hip', talk: talk(f, B.hollywood, B.hollywood + 24) + talk(f, B.guards - 4, LE(3)), look: 0.6, lean: 5 * Math.sin(f * 0.3) * (f < B.guards ? 1 : 0)}, f, 2));
        out.push(actor('guard', GRD_L, {expr: at<Pose['expr']>([[0, 'deadpan'], [B.guards, 'angry']], f), armL: f >= B.guards - 4 ? 'cross' : 'hang', armR: f >= B.guards - 4 ? 'cross' : 'hang', look: 0.4}, f, 5));
      }
      const wa = walk(f, 0, 0.7, 0.5, tri((f / 30) * 0.7, 4.5)), wb = walk(f, 0, 0.6, 0.5);
      const fo = 1 - ramp(f, B.guards - 24, B.guards - 8);
      out.push(actor('staffA', L(-4.5 + tri((f / 30) * 0.7, 9), 0, -0.1 + 0.0), {expr: 'smile', walk: wa.phase, look: 0.5, armR: 'hold', armL: 'hang'}, f, 6, {alpha: fo}));
      out.push(actor('staffB', L(4.4 - tri((f / 30) * 0.6, 9) , 0, -2.0), {expr: 'neutral', walk: wb.phase, look: -0.5, armL: 'hold'}, f, 7, {alpha: fo}));
    } else {
      out.push(actor('rival', RIV_L2, {expr: at<Pose['expr']>([[0, 'smug'], [B.online16, 'think'], [B.earns, 'shock']], f), armL: f >= B.earns ? 'mouth' : 'hip', armR: 'hip', look: -0.6, lean: -3}, f, 2));
      out.push(actor('staffA', L(2.8, 0, -1.0), {expr: 'grin', armL: f >= B.earns ? 'up' : 'hang', armR: f >= B.earns ? 'up' : 'hang', look: -0.7}, f, 6));
    }
  } else if (sec === 'office') {
    const dark = f >= B.k3000;
    const exWho = f >= B.skull - 4;
    out.push(actor('clerk', CLK_O, {expr: at<Pose['expr']>([[0, 'neutral'], [B.link, 'think'], [B.employees, 'grin'], [B.click6 + 8, 'shock'], [B.skull, 'shock'], [B.k3000, 'worried']], f),
      armR: f >= B.link - 6 && f < B.click6 + 20 ? 'point' : f >= B.skull ? 'up' : 'hold', armL: f >= B.skull ? 'up' : 'hold', look: -0.6, talk: 0}, f, 3));
    if (f >= B.then11 - 6) out.push(actor('exec', EXEC_O, {expr: at<Pose['expr']>([[0, 'smile'], [B.skull + 6, 'worried'], [B.screen, 'shock'], [B.k3000, 'shock']], f), propHand: 'R', props: f < B.screen ? ['mug'] : [],
      armR: f < B.screen ? 'hold' : 'up', armL: f < B.screen ? 'hold' : 'up', look: 0.4, lean: f >= B.screen ? -5 : 0}, f, 4));
    void exWho;
    const typ = f < B.skull;
    out.push(actor('staffA', ST_A, {expr: dark ? 'shock' : at<Pose['expr']>([[0, 'neutral'], [B.skull + 4, 'shock']], f), armL: typ ? 'hold' : 'up', armR: typ ? alt(f, 'hold', 'hip', 18) : 'up',
      lean: dark ? 8 * Math.sin(f * 0.25) : 0, look: -0.4}, f, 6));
    out.push(actor('staffB', ST_B, {expr: dark ? 'shock' : 'neutral', armL: typ ? alt(f + 9, 'hold', 'hip', 18) : 'up', armR: typ ? 'hold' : 'up', look: 0.5, lean: dark ? -6 * Math.sin(f * 0.22) : 0}, f, 7));
  } else if (sec === 'blackout') {
    if (f < LS(16)) {
      const wrap = f < B.staff;
      out.push(actor('exec', f >= B.staff ? EXEC_B2 : EXEC_B, {expr: at<Pose['expr']>([[0, 'shock'], [B.salaries, 'worried'], [B.staff, 'worried'], [B.pulls, 'angry'], [B.fbi, 'think']], f),
        armL: wrap ? 'mouth' : f >= B.pulls - 12 && f < B.theaters ? 'up' : 'hang', armR: wrap ? 'mouth' : f >= B.pulls - 12 && f < B.theaters ? 'up' : 'hang', look: wrap ? 0 : -0.7, lean: wrap ? 6 * Math.sin(f * 0.3) : 0}, f, 4));
    }
    if (f >= B.staff - 8 && f < B.fbi - 4) out.push(actor('clerk', CLK_B, {expr: at<Pose['expr']>([[0, 'worried'], [B.pens, 'think']], f), armR: alt(f, 'hold', 'hip', 14), armL: 'hold', props: ['page'], look: -0.6}, f, 3));
    if (f >= B.fbi - 6 && f < B.few + 14) out.push(actor('guard', AGENT, {expr: at<Pose['expr']>([[0, 'deadpan'], [B.korean, 'angry'], [B.addresses, 'smug']], f), armR: f >= B.few ? alt(f, 'point', 'wave', 22) : f >= B.code ? 'point' : 'hold', armL: 'hold', look: 0.6}, f, 5, {alpha: 1 - ramp(f, B.few - 2, B.few + 10)}));
  } else if (sec === 'corridor') {
    if (f < B.stolen - 30) {
      const z0 = avZ(f), zd = AV_Z0 - z0, moving = f > B.weeks && f < LE(7) - 4;
      const av = walk(f, 0, 1, 0.55, zd / AV_SC * 0.55);
      out.push(actor('hacker', AV(f), {expr: at<Pose['expr']>([[0, 'sly'], [B.mouse, 'grin']], f), walk: moving ? av.phase : -1, armL: 'hold', armR: 'hold', look: 0.0}, f, 1, {}, AV_SC));
    }
  }
  return out;
}

// ---------- the Short ----------
const rawActors = (f: number): {acts: Actor[]; hs: Head[]} => {
  if (EASED) easedArms('', 0);
  HEADS = []; WANTED = []; FRAME = f;
  const acts = actors(f, sectionAt(camAt(f))); return {acts, hs: HEADS};
};
const easedArms = makeArms(DURATION, (f) => { EASED = false; rawActors(f); EASED = true; return WANTED; });
/** blur follows the lens through a short trailing average, so a fast zoom never pops the background blur */
const softLens = (f: number, cam: Cam) => { const l = lensFor(cam); let s = 0; for (let k = 0; k < 8; k++) s += lensFor(camAt(Math.max(0, f - k))).cinf; return {...l, cinf: s / 8}; };
const fade = makeFades(DURATION, camAt, (f) => rawActors(f).hs, captionAt(WORDS));
const cast = (f: number): {acts: Actor[]; hs: Head[]} => {
  const {acts, hs} = rawActors(f), al = headKeys(hs).map(([k]) => fade(k, f));
  return {acts: acts.map((a, i) => ({...a, alpha: (a.alpha ?? 1) * al[i]})), hs: hs.filter((_, i) => al[i] >= 0.3)};
};
/** heads on screen at f (world centre + radius): film/scripts/toon_faces.mjs checks captions and edges with it */
export function heads(f: number): Head[] {
  return cast(f).hs;
}
void bounce; void lerp;
export const PASSFOLDER = {
  build: (e: Parameters<typeof buildWorld>[0]) => { W = buildWorld(e); return updateWorld; },
  frame: (f: number): FrameState => {
    const cam = camAt(f), sec = sectionAt(cam);
    const o = {attic: ATT, lobby: LOB, office: OFF, blackout: BLK, corridor: COR, drive: DRV}[sec];
    return {cam, light: LIGHT[sec], dof: softLens(f, cam), actors: cast(f).acts, shadowAt: [o[0], 1, o[2] - 0.5]};
  },
};
