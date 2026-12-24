// "faxstudio": the Sony Pictures hack, and the old fax machine that kept the studio talking.
// Every beat is timed from the narration's word timings (public/voice/faxstudio.words.json): actions land
// 0-3 frames before their word, so a re-voiced script re-flows the whole Short.
//
// ACTION TIMELINE (A story action | B face | C body | D reactor | E fx/props | F living background | G foreground parallax | CAM)
//  L0  "dug a fax machine out of a closet"   A clerk tugs the sheet off the fax ("dug" -> "out"), slides it out | D staff peeks in the doorway |
//        E dust cloud puffs on "out", far CRT flashes the red skeleton on "survive" | F dust motes in the light beam, swinging bulb | G hanging
//        cable loops + crates near the lens | CAM face push, drift orbit, then pull-back to the far monitor.  Frame 0 shows the board
//        "FAX BEATS HACKERS / 3,000 PCS WIPED" on the closet wall.
//  L1  "comedy about killing ... leader"      A poster THE INTERVIEW | D staff laugh (laugh faces, lean) | F walkers cross, cursors blink | G plant,
//        chairs | CAM macro poster -> pull_back_reveal wide -> close on laughing staff
//  L2  "typical employee ... opening an email" A clicker opens the laptop email | D mocker sips coffee | E email on screen | CAM push_in, laptop macro
//  L3  "It's fake. One click"                 A the cursor clicks, turns red, clicker freezes (shock) | E laptop flashes | CAM push_through into the laptop
//  L4  "copy movies, contracts, salary lists" A shadowy hands copy folders into a bag (one folder per list word) | F monitors glow, papers drift | CAM follow_object
//  L5  "a red skeleton glows on every screen" A all 12 monitors flip to the skeleton on "skeleton" | D staff gasp | E screen flicker | CAM speed_whip
//  L6  "thousands ... wiped. Gone."           A monitors go black row by row | D staff drop coffee mugs on "wiped" | CAM pull_back_reveal
//  L7  "Email dies. Calendars die. ... campfires" A staff circle the black laptop (fire glow) | D someone warms hands | CAM orbit
//  L8  "Down the hall, a clerk drags the fax"  A clerk walks the hallway carrying the fax | D staff watch | CAM follow_object (head tracked)
//  L9  "A coworker howls. Hey, grandma..."     A mocker points + laughs, mouth flaps | D crowd snickers | CAM push_in
//  L10 "plugs it into a phone jack. Calm."    A clerk plugs the cord into the wall plate | D mocker smirks | CAM macro jack -> calm face
//  L11 "Send a pigeon next... smoke signal"    A mocker flaps arms like wings | D clerk keeps feeding paper | CAM foreground_wipe (plant sweeps past)
//  L12 "Wait, a fax machine? Against a cyberattack?" A clicker scratches head | D staff tilt heads | CAM push_in
//  L13 "fall back on pens, paper, fax"         A staff scribble on whiteboards, clerk hands out pens (3D pens fly) | CAM tilt_up_reveal
//  L14 "Reporters get stolen emails..."        A newspaper headlines stack up | D executive covers face, winces twice | CAM moving_dissolve
//  L15 "the mocker joins the line ... zero pride" A mocker walks to the queue with a crumpled page | D clerk raises an eyebrow | CAM push_in
//  L16 "December seventeenth, Sony cancels"    A calendar page flips, the marquee goes dark | D staff slump | CAM hard_cut
//  L17 "Days later, the film appears online"   A marquee relights, bulbs chase | D crowd cheers | CAM pull_back_reveal
//  L18 "You see, the wiper copies itself..."   A the ONE red ring circles the fax on "You see,"; x-ray dive through the wall; worm runs the network and kills disks | CAM xray_dive
//  L19 "Paper is like a lantern in a blackout" analogy as its own set: a paper lantern glows on a table in the dark office | D staff smile | CAM push_in
//  L20 "A fax needs only a phone line"         A yellow phone cord pulses jack -> fax, away from the network cables | CAM follow_object
//  L21 "The attackers wiped ... couldn't wipe a sheet of paper" A clerk holds up a page | D mocker slumps | CAM orbit
//  L22 "In the dark office, the fax hums..."  A one page slides out and curls, held | CAM push_in, lock off for the punchline
import * as THREE from 'three';
import {Actor, FrameState, Light} from '../../toon/engine';
import {drawToon, Outfit, Pose, poseKey} from '../../toon/cast';
import {aim, at, blinkAt, Cam, camFromKeys, CamKey, clamp, E, EaseName, idle, lerp, lerp3, ramp, talk, V3, walk} from '../../toon/motion';
import {LIGHTS} from '../../toon/lights';
import {buildWorld, CL, HL, MQ, O, World} from './world';
import wordsJson from '../../../public/voice/faxstudio.words.json';
import voiceJson from '../../../public/voice/faxstudio.json';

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
export const DURATION = LE(LINES.length - 1) + 24;      // the punchline holds ~0.8 s

// ---------- cast (new for this Short) ----------
const CAST: Record<string, Outfit> = {
  clerk: {shirt: '#2f9a94', shirt2: '#f4f0e6', pattern: 'cardigan', pants: '#4a4152', hair: 'curly', hairCol: '#b4b4bc', glasses: true},
  mocker: {shirt: '#f4f1ea', pants: '#2f3a52', tie: '#f2791f', hair: 'side', hairCol: '#1f1a1a', size: 'big'},
  clicker: {shirt: '#7a4fc2', hood: '#5a3a9a', pants: '#3a3a48', hair: 'tuft', hairCol: '#3a2a20', size: 'teen'},
  s1: {shirt: '#8a8a94', pants: '#3a3a48', hair: 'side', hairCol: '#5a3a26'},
  s2: {shirt: '#e8c23a', pants: '#4a4152', hair: 'curly', hairCol: '#2d2018', glasses: true},
  s3: {shirt: '#9a9aa4', shirt2: '#e8c23a', pattern: 'stripes', pants: '#2f3a52', hair: 'tuft', hairCol: '#7a4a2a'},
  s4: {shirt: '#e8c23a', pants: '#3a3a48', hair: 'side', hairCol: '#9a9aa4', moustache: true, size: 'big'},
  s5: {shirt: '#7a7a86', pants: '#4a4152', hair: 'curly', hairCol: '#4a2a1a'},
  s6: {shirt: '#d8b030', shirt2: '#8a8a94', pattern: 'vest', pants: '#2f3a52', hair: 'tuft', hairCol: '#2a2020', glasses: true},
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
const headAt = (p: V3, id: string): V3 => [p[0], p[1] + headOf(CAST[id].size).dy, p[2]];

// ---------- places ----------
const OF = (x: number, z: number): V3 => [O[0] + x, 0, O[2] + z];
const HF = (x: number, z: number): V3 => [HL[0] + x, 0, HL[2] + z];
const MF = (x: number, z: number): V3 => [MQ[0] + x, 0, MQ[2] + z];
const CF = (x: number, z: number): V3 => [CL[0] + x, 0, CL[2] + z];
const P_CLK_C = CF(1.1, 0.8), P_WATCH_C = CF(-1.6, 2.0);
const P_CLICKER = OF(0.0, 1.0), P_MOCKER = OF(-1.8, 0.2);
const P_S: Record<string, V3> = {s1: OF(-3.2, -0.1), s2: OF(-2.4, 0.7), s3: OF(2.5, 0.5), s4: OF(3.5, -0.2), s5: OF(-4.3, 1.9), s6: OF(1.8, 2.2)};
const RING_C: V3 = [0.8, 0, 1.3];                         // the campfire circle (office)
const P_CIRCLE: Record<string, V3> = {s1: OF(-0.3, 1.2), s2: OF(1.9, 1.2), s3: OF(-0.8, 2.4), s4: OF(2.5, 2.4), s5: OF(-1.5, 1.2), s6: OF(1.0, 2.8)};
const P_CLERK_H = HF(2.4, -0.8), P_CLERK_H0 = HF(-5.4, -1.0);
const P_Q: Record<string, V3> = {s1: HF(0.8, -0.3), s2: HF(-0.1, -0.2), s3: HF(-1.0, -0.3)};
const P_MOCK_H = HF(-3.4, 0.5), P_MOCK_Q = HF(-2.0, -0.2), P_CLICK_H = HF(-4.3, 0.9), P_EXEC = HF(-5.6, 0.9);
const P_BOARD: Record<string, V3> = {s5: HF(-4.9, -2.2), s6: HF(-2.4, -2.2)};
const P_STREET: Record<string, V3> = {s1: MF(-1.6, 1.5), s2: MF(-0.3, 2.0), s3: MF(1.2, 1.4), s4: MF(2.4, 2.2), s5: MF(-2.9, 2.1), s6: MF(0.5, 3.0), clicker: MF(3.7, 1.6)};
const P_FINAL_CLERK = OF(-1.0, 0.8), P_FINAL_MOCK = OF(-4.6, 1.1);
const FAXC_P: V3 = [CL[0] + 0.3, 0.12, CL[2] + 0.2], FAXH_P: V3 = [HL[0] + 1.6, 0.99, -2.35];
const FAXO_P: V3 = [-2.4, 0.99, 1.65];
const JACK: V3 = [HL[0] + 3.2, 1.2, -2.9], RING_P: V3 = [HL[0] + 1.6, 1.34, -2.3];
const LAPTOP: V3 = [0.8, 1.35, 1.8], LANTERN: V3 = [-3.5, 1.3, 1.65];
const MARQ: V3 = [MQ[0], 4.9, MQ[2] - 1.9];

// ---------- the beats ----------
export const B = {
  dug: cue(0, 'dug'), fax0: cue(0, 'fax'), out0: cue(0, 'out'), closet0: cue(0, 'closet'), survive: cue(0, 'survive'),
  comedy: cue(1, 'comedy'), killing: cue(1, 'killing'), leader: cue(1, 'leader'),
  typical: cue(2, 'typical'), opening: cue(2, 'opening'), email: cue(2, 'email'), harmless: cue(2, 'harmless'),
  fake: cue(3, 'fake'), click: cue(3, 'click'), strangers: cue(3, 'strangers'), network: cue(3, 'network'),
  copy: cue(4, 'copy'), movies: cue(4, 'movies'), contracts: cue(4, 'contracts'), salary: cue(4, 'salary'),
  morning: cue(5, 'morning'), skeleton: cue(5, 'skeleton'), every: cue(5, 'every'), screen: cue(5, 'screen'),
  thousands: cue(6, 'thousands'), servers: cue(6, 'servers'), wiped: cue(6, 'wiped'), gone: cue(6, 'gone'),
  email7: cue(7, 'email'), calendars: cue(7, 'calendars'), staff7: cue(7, 'staff'), black: cue(7, 'black'), campfires: cue(7, 'campfires'),
  hall: cue(8, 'hall'), clerk8: cue(8, 'clerk'), drags: cue(8, 'drags'), fax8: cue(8, 'fax'), closet8: cue(8, 'closet'),
  howls: cue(9, 'howls'), grandma: cue(9, 'grandma'), eighties: cue(9, 'eighties'), office9: cue(9, 'office'), back9: cue(9, 'back'),
  plugs: cue(10, 'plugs'), phone10: cue(10, 'phone'), jack: cue(10, 'jack'), calm: cue(10, 'calm'),
  smirks: cue(11, 'smirks'), send: cue(11, 'send'), pigeon: cue(11, 'pigeon'), smoke: cue(11, 'smoke'),
  wait: cue(12, 'wait'), fax12: cue(12, 'fax'), against: cue(12, 'against'),
  sony13: cue(13, 'sony'), fall: cue(13, 'fall'), pens: cue(13, 'pens'), paper13: cue(13, 'paper'), fax13: cue(13, 'fax'),
  reporters: cue(14, 'reporters'), stolen: cue(14, 'stolen'), execs: cue(14, 'executives'), wince1: cue(14, 'wince'), wince2: cue(14, 'wince', 1),
  mocker15: cue(15, 'mocker'), joins: cue(15, 'joins'), holding: cue(15, 'holding'), crumpled: cue(15, 'crumpled'), zero: cue(15, 'zero'), pride: cue(15, 'pride'),
  dec: cue(16, 'dec'), cancels: cue(16, 'cancels'), release: cue(16, 'release'),
  days: cue(17, 'days'), film: cue(17, 'film'), appears: cue(17, 'appears'), few: cue(17, 'few'), theaters: cue(17, 'theaters'),
  you: cue(18, 'you'), see: cue(18, 'see'), wiper: cue(18, 'wiper'), copies: cue(18, 'copies'), across: cue(18, 'across'), erasing: cue(18, 'erasing'), disk: cue(18, 'disk'), finds: cue(18, 'finds'),
  paper19: cue(19, 'paper'), lantern: cue(19, 'lantern'), blackout: cue(19, 'blackout'), boring: cue(19, 'boring'), works: cue(19, 'works'),
  fax20: cue(20, 'fax'), phone20: cue(20, 'phone'), nothing: cue(20, 'nothing'), erase: cue(20, 'erase'), page20: cue(20, 'page'),
  attackers: cue(21, 'attackers'), wiped21: cue(21, 'wiped'), couldnt: cue(21, 'couldn'), sheet: cue(21, 'sheet'), paper21: cue(21, 'paper'),
  dark: cue(22, 'dark'), hums: cue(22, 'hums'), one22: cue(22, 'one'), page22: cue(22, 'page'), slides: cue(22, 'slides'),
};
const DIVE0 = B.see + 16, CUT_MARQ = LS(16), XRAY0 = DIVE0 + 9;     // the dive starts after the ring has drawn; the room is lit from XRAY0
const LANT0 = LS(19);                                                // the analogy set (night office with the lantern)
const SKULL0 = B.skeleton - 2, WIPE0 = B.thousands + 6;

// ---------- sections ----------
type Section = 'closet' | 'office' | 'black' | 'hall' | 'marq' | 'xray' | 'night';
const sectionAt = (f: number): Section => {
  if (f < LS(1)) return 'closet';
  if (f < LS(5)) return 'office';
  if (f < LS(8)) return 'black';
  if (f < CUT_MARQ) return 'hall';
  if (f < LS(18)) return 'marq';
  if (f < XRAY0) return 'hall';
  if (f < LS(19)) return 'xray';
  if (f < LS(20)) return 'night';
  if (f < LS(21)) return 'xray';
  if (f < LS(22)) return 'hall';
  return 'night';
};

// ---------- camera ----------
type Shot = {f: number; pos: V3; look: V3; fov: number; roll?: number; move?: number; ease?: EaseName; path?: V3[]; cut?: boolean; free?: boolean;
  drift?: {pos?: V3; look?: V3; fov?: number; roll?: number; orbit?: number}};
const orbitAbout = (pos: V3, look: V3, deg: number): V3 => {
  const a = (deg * Math.PI) / 180, x = pos[0] - look[0], z = pos[2] - look[2];
  return [look[0] + x * Math.cos(a) + z * Math.sin(a), pos[1], look[2] - x * Math.sin(a) + z * Math.cos(a)];
};
const add3 = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
/** a camera that looks at a point (a prop, a screen) from distance d, seen from az/el (deg): the "macro / insert" framing */
const obj = (look: V3, d: number, o: {az?: number; el?: number; fov?: number; roll?: number} = {}) => {
  const az = ((o.az ?? 0) * Math.PI) / 180, el = ((o.el ?? 0) * Math.PI) / 180;
  return {pos: [look[0] + d * Math.sin(az) * Math.cos(el), look[1] + d * Math.sin(el), look[2] + d * Math.cos(az) * Math.cos(el)] as V3, look, fov: o.fov ?? 40, roll: o.roll ?? 0};
};
const hd = (p: V3, id: string) => headAt(p, id);
const H_CLK_C = hd(P_CLK_C, 'clerk'), H_CLICKER = hd(P_CLICKER, 'clicker'), H_MOCKER = hd(P_MOCKER, 'mocker');
const H_S1 = hd(P_S.s1, 's1');
const H_CLK_H = hd(P_CLERK_H, 'clerk'), H_MOCK_H = hd(P_MOCK_H, 'mocker'), H_CLICK_H = hd(P_CLICK_H, 'clicker');
const H_Q1 = hd(P_Q.s1, 's1'), H_Q2 = hd(P_Q.s2, 's2'), H_EXEC = hd(P_EXEC, 's4');
const H_ST1 = hd(P_STREET.s2, 's2'), H_ST2 = hd(P_STREET.s4, 's4');
const WA0: V3 = (() => { const a = walk(SKULL0 + 40, 0, 0.8, 0.5); return [-7 + (a.dist % 14), 0, -0.5]; })();
const WB0: V3 = (() => { const a = walk(SKULL0 + 80, 0, 0.7, 0.5); return [7 - (a.dist % 14), 0, -0.9]; })();
const H_CIR = hd(P_CIRCLE.s2, 's2'), H_BL2 = hd(WA0, 's5'), H_BL3 = hd(WB0, 's6'), H_BL1 = hd(P_S.s3, 's3');
const MID = (a: V3, b: V3): V3 => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
const WALL_OF: V3 = [-3.1, 1.15, -1.5], BAG_P: V3 = [-2.5, 0.99, -1.25];
const NOW = (f: number) => f;
const SHOTS: Shot[] = [
  // ---- closet: HOOK. frame 0 = the board "FAX BEATS HACKERS / 3,000 PCS WIPED" over the clerk tugging the sheet
  {f: 0, ...aim(H_CLK_C, {X: 660, Y: 900, R: 130, fov: 50, az: -16, el: 4, roll: -4}), move: 0},
  {f: 1, ...aim(H_CLK_C, {X: 640, Y: 860, R: 165, fov: 48, az: -8, el: 3, roll: 2}), move: 12, drift: {pos: [0.1, 0, -0.1]}},
  {f: B.out0 - 8, ...obj([CL[0] + 0.3, 0.75, CL[2] + 0.4], 1.9, {az: 24, el: 10, fov: 44, roll: 3}), move: 10, drift: {roll: -2}},
  {f: B.closet0 - 1, ...obj([CL[0] - 1.0, 1.35, CL[2] + 0.2], 3.4, {az: 38, el: 6, fov: 46, roll: -3}), move: 11, drift: {roll: 2}},
  // ---- office
  {f: LS(1), ...obj([-2.3, 1.95, -3.95], 2.5, {az: 8, el: 0, fov: 40, roll: 3}), move: 8, drift: {roll: -2}, cut: false},
  {f: B.comedy - 4, ...obj([-1.8, 1.3, -0.8], 5.2, {az: -10, el: 7, fov: 48, roll: -2}), move: 13, drift: {roll: 2}},
  {f: B.killing - 2, ...aim(H_S1, {X: 400, Y: 860, R: 180, fov: 42, az: 18, el: 3, roll: 3}), move: 10, drift: {roll: -2}},
  {f: LS(2), ...aim(H_CLICKER, {X: 400, Y: 880, R: 165, fov: 42, az: 14, el: 4, roll: -2}), move: 12, drift: {roll: 2}},
  {f: B.opening - 4, ...obj(LAPTOP, 2.0, {az: -8, el: 5, fov: 40, roll: 2}), move: 11, drift: {roll: -2}},
  {f: B.harmless - 6, ...aim(H_MOCKER, {X: 640, Y: 840, R: 160, fov: 42, az: -14, el: 3, roll: -3}), move: 10, drift: {roll: 2}},
  {f: LS(3), ...aim(H_CLICKER, {X: 540, Y: 820, R: 215, fov: 40, az: 4, el: 3, roll: 2}), move: 10, drift: {roll: -2}},
  {f: B.click - 8, ...obj([0.8, 1.35, 1.8], 1.5, {az: -6, el: 4, fov: 36, roll: -3}), move: 9, drift: {roll: 2}},
  {f: B.strangers - 4, ...obj([0.8, 1.38, 1.85], 0.95, {az: 0, el: 0, fov: 30, roll: 0}), move: 10, drift: {roll: 0}},
  {f: LS(4), ...obj(WALL_OF, 2.3, {az: 12, el: 14, fov: 40, roll: 3}), move: 8, drift: {roll: -2}},
  {f: B.movies - 4, ...obj([-2.8, 1.25, -1.4], 1.7, {az: 44, el: 10, fov: 38, roll: -3}), move: 11, drift: {roll: 2}},
  {f: B.salary - 4, ...obj([-2.2, 1.2, -0.9], 3.8, {az: -22, el: 10, fov: 44, roll: 2}), move: 12, drift: {roll: -2}},
  // ---- blackout
  {f: LS(5), ...obj([0, 1.7, -2.4], 6.3, {az: 4, el: 4, fov: 54, roll: -4}), move: 6, drift: {roll: 3}},
  {f: B.skeleton - 4, ...aim(H_BL3, {X: 540, Y: 860, R: 180, fov: 42, az: -10, el: 3, roll: 2}), move: 10, drift: {roll: -2}},
  {f: B.every - 4, ...aim(H_BL2, {X: 500, Y: 880, R: 190, fov: 42, az: 8, el: 3, roll: -3}), move: 11, drift: {roll: 2}},
  {f: LS(6), ...obj([0.3, 1.5, -1.2], 7.0, {az: -12, el: 13, fov: 52, roll: 3}), move: 12, drift: {roll: -2}},
  {f: B.servers - 4, ...aim(H_BL3, {X: 560, Y: 780, R: 150, fov: 44, az: 14, el: -4, roll: -2}), move: 11, drift: {roll: 2}},
  {f: B.gone - 5, ...aim(H_BL1, {X: 540, Y: 860, R: 230, fov: 40, az: -8, el: 2, roll: 3}), move: 9, drift: {roll: -2}},
  {f: LS(7), ...obj([RING_C[0], 1.2, RING_C[2]], 5.2, {az: 20, el: 12, fov: 48, roll: -3}), move: 12, drift: {orbit: -14, roll: 3}},
  {f: B.staff7 - 3, ...aim(H_CIR, {X: 540, Y: 840, R: 170, fov: 42, az: -20, el: 3, roll: 2}), move: 10, drift: {orbit: 10, roll: -2}},
  {f: B.campfires - 8, ...obj([0.8, 1.38, 1.85], 2.0, {az: -4, el: 8, fov: 38, roll: -2}), move: 10, drift: {roll: 2}},
  // ---- hall: the clerk walks in (camera tracks her head, see camAt), then the mockery
  {f: LS(8), ...aim(hd(HF(-1.5, -0.9), 'clerk'), {X: 560, Y: 860, R: 150, fov: 44, az: 6, el: 3, roll: -2}), move: 8, drift: {roll: 2}},
  {f: LS(9) - 3, ...aim(H_MOCK_H, {X: 520, Y: 850, R: 200, fov: 42, az: 10, el: 3, roll: 3}), move: 10, drift: {roll: -2}},
  {f: B.grandma - 3, ...aim(H_MOCK_H, {X: 330, Y: 900, R: 110, fov: 52, az: 14, el: 4, roll: -2}), move: 16, ease: 'smooth', drift: {roll: 2}},
  {f: B.eighties - 3, ...aim(H_MOCK_H, {X: 620, Y: 830, R: 235, fov: 40, az: -14, el: 2, roll: 2}), move: 10, drift: {roll: -2}},
  {f: LS(10), ...obj(JACK, 1.9, {az: 14, el: 4, fov: 40, roll: 3}), move: 9, drift: {roll: -2}},
  {f: B.jack - 6, ...aim(H_CLK_H, {X: 470, Y: 840, R: 195, fov: 40, az: 12, el: 2, roll: -2}), move: 10, drift: {roll: 2}},
  {f: LS(11), ...aim(H_MOCK_H, {X: 600, Y: 840, R: 175, fov: 42, az: -12, el: 2, roll: 3}), move: 10, drift: {roll: -2}},
  {f: B.send - 4, ...aim(H_MOCK_H, {X: 540, Y: 880, R: 105, fov: 50, az: 6, el: 4, roll: -2}), move: 11, drift: {roll: 2}},
  {f: LS(12), ...aim(H_CLICK_H, {X: 520, Y: 850, R: 190, fov: 40, az: 16, el: 3, roll: 3}), move: 11, drift: {roll: -2}},
  {f: B.against - 4, ...aim(MID(H_Q1, H_Q2), {X: 540, Y: 860, R: 90, r: 0.25, fov: 48, az: -6, el: 4, roll: -2}), move: 11, drift: {roll: 2}},
  {f: LS(13), ...obj([HL[0] - 2.4, 1.0, -2.9], 2.2, {az: 8, el: -10, fov: 40, roll: 2}), move: 8, drift: {roll: -2}},
  {f: B.sony13 - 4, ...aim(H_Q2, {X: 560, Y: 840, R: 175, fov: 42, az: -8, el: 2, roll: -2}), move: 12, drift: {roll: 2}},
  {f: B.pens - 6, ...aim(H_CLK_H, {X: 600, Y: 850, R: 170, fov: 44, az: -18, el: 3, roll: 3}), move: 10, drift: {roll: -2}},
  {f: B.fax13 - 8, ...aim(H_CLK_H, {X: 540, Y: 850, R: 150, fov: 46, az: 22, el: 3, roll: -2}), move: 10, drift: {roll: 2}},
  {f: LS(14), ...obj([HL[0] - 2.2, 1.7, -2.4], 4.0, {az: -14, el: 5, fov: 46, roll: 3}), move: 12, drift: {roll: -2}},
  {f: B.execs - 4, ...aim(H_EXEC, {X: 560, Y: 840, R: 205, fov: 40, az: -12, el: 2, roll: -2}), move: 10, drift: {roll: 2}},
  {f: B.wince2 - 12, ...aim(H_EXEC, {X: 480, Y: 840, R: 255, fov: 38, az: 10, el: 1, roll: 3}), move: 10, drift: {roll: -2}},
  {f: LS(15), ...aim(hd(HF(-3.0, -0.2), 'mocker'), {X: 540, Y: 850, R: 160, fov: 44, az: 8, el: 3, roll: 2}), move: 9, drift: {roll: -2}},
  {f: B.crumpled - 4, ...aim(hd(P_MOCK_Q, 'mocker'), {X: 600, Y: 860, R: 215, fov: 40, az: 14, el: 4, roll: -3}), move: 10, drift: {roll: 2}},
  {f: B.zero - 4, ...aim(H_CLK_H, {X: 470, Y: 830, R: 210, fov: 40, az: 14, el: 2, roll: 2}), move: 10, drift: {roll: -2}},
  // ---- the marquee (hard cut #1 on "Then,")
  {f: CUT_MARQ, ...obj([calAPos()[0], calAPos()[1], calAPos()[2]], 4.4, {az: 6, el: 2, fov: 44, roll: -2}), move: 8, ease: 'smooth', drift: {roll: 3}},
  {f: B.cancels - 6, ...obj(MARQ, 11.5, {az: -6, el: -14, fov: 46, roll: 2}), move: 12, drift: {roll: -2}},
  {f: B.release - 6, ...aim(H_ST1, {X: 520, Y: 850, R: 160, fov: 44, az: 12, el: 3, roll: -3}), move: 10, drift: {roll: 2}},
  {f: LS(17), ...obj(MARQ, 5.4, {az: 10, el: -10, fov: 44, roll: 3}), move: 8, drift: {roll: -2}},
  {f: B.appears - 3, ...obj([MQ[0], 3.0, MQ[2] + 0.5], 13.5, {az: -8, el: -4, fov: 50, roll: -2}), move: 14, drift: {roll: 2}},
  {f: B.few - 4, ...aim(MID(H_ST1, H_ST2), {X: 540, Y: 860, R: 100, r: 0.25, fov: 50, az: 0, el: 4, roll: 2}), move: 11, drift: {roll: -2}},
  // ---- "You see,": the ring on the fax, then the x-ray dive through the wall
  {f: LS(18), ...obj([RING_P[0], RING_P[1] - 0.1, RING_P[2]], 4.2, {az: 8, el: 8, fov: 46, roll: -3}), move: 8, cut: true, drift: {pos: [0.05, 0, -0.1], roll: 2}},
  {f: DIVE0 - 3, free: true, ...obj([HL[0] + 3.2, 1.2, -2.9], 1.3, {az: 0, el: 0, fov: 44, roll: 0}), move: 7, ease: 'smooth'},
  {f: DIVE0 + 4, free: true, pos: [HL[0] + 3.2, 1.2, -2.6], look: [HL[0] + 3.0, 1.3, -7], fov: 50, roll: 0, move: 6, ease: 'smooth'},
  {f: DIVE0 + 10, free: true, ...obj([HL[0] + 0.5, 1.6, -9.2], 5.0, {az: -26, el: 8, fov: 54, roll: -4}), move: 14, ease: 'out', drift: {roll: 3}},
  {f: B.across - 4, ...obj([HL[0] + 3.2, 1.2, -8.5], 3.7, {az: 30, el: 8, fov: 42, roll: -3}), move: 11, drift: {roll: 2}},
  {f: B.erasing - 4, ...obj([HL[0] + 2.5, 0.8, -9.8], 1.9, {az: 12, el: 8, fov: 38, roll: 3}), move: 10, drift: {roll: -2}},
  {f: B.finds - 6, ...obj([HL[0] + 2.8, 1.1, -8.4], 5.0, {az: 14, el: 10, fov: 50, roll: -2}), move: 11, drift: {roll: 2}},
  // ---- the analogy: a paper lantern in the dark office (its own set)
  {f: LANT0, ...obj([LANTERN[0], 1.45, LANTERN[2]], 1.1, {az: -12, el: 4, fov: 36, roll: -3}), move: 9, cut: true, drift: {roll: 2}},
  {f: B.lantern - 6, ...aim(hd(OF(-3.9, 0.6), 's1'), {X: 540, Y: 860, R: 170, fov: 42, az: -38, el: 3, roll: 2}), move: 10, drift: {roll: -2}},
  {f: B.boring - 6, ...obj([-3.0, 1.2, 1.65], 4.8, {az: 22, el: 6, fov: 46, roll: -3}), move: 12, drift: {roll: 2}},
  {f: B.works - 8, ...obj([FAXO_P[0], 1.25, FAXO_P[2]], 2.6, {az: 6, el: 6, fov: 40, roll: 2}), move: 10, drift: {roll: -2}},
  // ---- the phone lane
  {f: LS(20), ...obj([HL[0] + 3.2, 1.2, -3.2], 2.3, {az: 180, el: 4, fov: 42, roll: 3}), move: 9, drift: {roll: -2}},
  {f: B.phone20 - 4, ...obj([HL[0] + 0.4, 0.55, -4.0], 3.4, {az: 168, el: 8, fov: 46, roll: -3}), move: 11, drift: {roll: 2}},
  {f: B.nothing - 4, ...obj([HL[0] - 3.2, 1.1, -4.9], 3.6, {az: 150, el: 5, fov: 46, roll: 2}), move: 11, drift: {roll: -2}},
  {f: B.page20 - 8, ...obj([HL[0] - 3.5, 1.25, -4.5], 2.2, {az: 175, el: 4, fov: 38, roll: -2}), move: 10, drift: {roll: 2}},
  // ---- ending
  {f: LS(21), ...aim(hd(HF(2.4, -0.8), 'clerk'), {X: 500, Y: 850, R: 195, fov: 40, az: -22, el: 3, roll: 3}), move: 10, drift: {orbit: 12, roll: -3}},
  {f: B.couldnt - 4, ...aim(hd(HF(-1.0, 0.0), 'mocker'), {X: 560, Y: 850, R: 210, fov: 40, az: 8, el: 2, roll: -2}), move: 10, drift: {roll: 2}},
  {f: B.sheet - 4, ...aim(H_CLK_H, {X: 470, Y: 830, R: 225, fov: 40, az: 8, el: 4, roll: 2}), move: 10, drift: {roll: -2}},
  {f: LS(22), ...obj([FAXO_P[0], 1.2, FAXO_P[2]], 3.4, {az: 14, el: 6, fov: 46, roll: -3}), move: 8, drift: {roll: 2}},
  {f: B.hums - 6, ...obj([FAXO_P[0], 1.2, FAXO_P[2] + 0.4], 2.9, {az: 8, el: 8, fov: 40, roll: 2}), move: 11, drift: {roll: -2}},
  {f: B.slides - 8, ...obj([FAXO_P[0], 1.15, FAXO_P[2] + 0.4], 2.2, {az: 4, el: 12, fov: 38, roll: 0}), move: 10, drift: {pos: [0, 0, 0], roll: 0}},
];
function calAPos(): V3 { return [MQ[0] - 5.6, 2.4, MQ[2] - 2.0]; }
const FREE = new Set<CamKey>();
function keysFrom(shots: Shot[], end: number): CamKey[] {
  const K: CamKey[] = [];
  shots.forEach((s, i) => {
    const next = shots[i + 1], nf = next ? next.f : end;
    const arrive = s.f + (s.move ?? 12);
    if (s.cut) K.push({f: s.f, pos: s.pos, look: s.look, fov: s.fov, roll: s.roll ?? 0, cut: true});
    else { const k: CamKey = {f: arrive, pos: s.pos, look: s.look, fov: s.fov, roll: s.roll ?? 0, ease: s.ease ?? 'outHard', path: s.path}; if (s.free) FREE.add(k); K.push(k); }
    const d = s.drift ?? {};
    const dEnd = next?.cut ? nf - 1 : nf;
    const from = s.cut ? s.f : arrive;
    const last = i === shots.length - 1;
    if (dEnd > from) {
      const orb = last ? 0 : d.orbit ?? (i % 2 ? 1 : -1) * Math.min(12, 0.22 * (dEnd - from));
      K.push({f: dEnd, pos: add3(orbitAbout(s.pos, s.look, orb), d.pos ?? lerp3([0, 0, 0], [s.look[0] - s.pos[0], s.look[1] - s.pos[1], s.look[2] - s.pos[2]], last ? 0.06 : 0.03)),
        look: add3(s.look, d.look ?? [0, 0, 0]), fov: s.fov + (d.fov ?? (last ? -3 : -1.5)), roll: (s.roll ?? 0) + (d.roll ?? 0), ease: 'smooth'});
    }
  });
  return K;
}
const cl = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
/** every camera key stays inside its set (walls and ceilings are real) */
const insideKey = (k: CamKey, free: boolean): CamKey => {
  if (free) return k;
  const [lx, , lz] = k.look;
  if (lx > 30) return {...k, pos: [cl(k.pos[0], CL[0] - 2.7, CL[0] + 2.7), cl(k.pos[1], 0.35, 2.8), cl(k.pos[2], -2.3, 3.8)]};
  if (lx < -30 && lz < -3.3) return {...k, pos: [cl(k.pos[0], HL[0] - 5.0, HL[0] + 5.0), cl(k.pos[1], 0.35, 3.9), cl(k.pos[2], -11.4, -3.75)]};
  if (lx < -30) return {...k, pos: [cl(k.pos[0], HL[0] - 8.7, HL[0] + 5.7), cl(k.pos[1], 0.35, 3.1), cl(k.pos[2], -2.5, 6.3)]};
  if (lz > 30) return {...k, pos: [k.pos[0], cl(k.pos[1], 0.35, 8), k.pos[2]]};
  return {...k, pos: [cl(k.pos[0], -6.7, 6.7), cl(k.pos[1], 0.35, 3.4), cl(k.pos[2], -3.5, 7.3)]};
};
const KEYS = keysFrom(SHOTS, DURATION).map((k) => insideKey(k, FREE.has(k)));
KEYS.forEach((k, i) => { if (i && k.f < KEYS[i - 1].f) throw new Error(`camera keys out of order at frame ${k.f} (a shot starts before the previous move lands)`); });
const KICKS = [{f: B.click, a: 0.9}, {f: B.skeleton, a: 0.8}, {f: B.wiped, a: 0.7}, {f: B.pens, a: 0.4}, {f: B.cancels, a: 0.8}, {f: B.film, a: 0.5}, {f: B.slides, a: 0.3}];

// the camera follows the walking clerk through the hallway (a tracked head, framed like aim())
const FOLLOW0 = LS(8) + 12, FOLLOW1 = LS(9) - 4;
const clerkWalk = (f: number): {p: V3; w: number} => {
  const t = E.smooth(ramp(f, LS(8) + 2, LS(9) - 8)); const seg = Math.hypot(P_CLERK_H[0] - P_CLERK_H0[0], P_CLERK_H[2] - P_CLERK_H0[2]);
  return {p: lerp3(P_CLERK_H0, P_CLERK_H, t), w: f > LS(8) + 2 && f < LS(9) - 8 ? walk(f, LS(8), 2.2, 0.55, t * seg).phase : -1};
};
// every jump between two sets is hidden in a short dip to white (ramps over ~14 frames, so it reads as a dissolve, not a hard cut)
const SWAPS = [LS(1), LS(5), LS(8), CUT_MARQ, LS(18), XRAY0, LS(19), LS(20), LS(21), LS(22)];
const dip = (f: number): number => SWAPS.reduce((m, s) => Math.max(m, f < s ? E.smooth(ramp(f, s - 7, s)) : 1 - E.smooth(ramp(f, s, s + 7))), 0) * 0.8;
export function camAt(f: number): Cam {
  const c = camAt0(f), fl = dip(f);
  return fl > 0.004 ? {...c, flash: fl} : c;
}
function camAt0(f: number): Cam {
  const base = camFromKeys(KEYS, f, {kicks: KICKS, creep: 0});
  if (f >= FOLLOW0 - 8 && f < FOLLOW1 + 8) {
    const p = clerkWalk(f).p, h = headAt(p, 'clerk'), a = aim(h, {X: 560, Y: 860, R: 150, fov: 44, az: 8 + 0.1 * (f - FOLLOW0), el: 3, roll: -2 + 3 * Math.sin((f - FOLLOW0) * 0.05)});
    const t = E.smooth(ramp(f, FOLLOW0 - 8, FOLLOW0)) * (1 - E.smooth(ramp(f, FOLLOW1, FOLLOW1 + 8)));
    const k = insideKey({f, pos: a.pos, look: a.look, fov: a.fov, roll: a.roll}, false);
    return {pos: lerp3(base.pos, k.pos, t), look: lerp3(base.look, k.look, t), fov: lerp(base.fov, k.fov, t), roll: lerp(base.roll, k.roll ?? 0, t)};
  }
  return base;
}

// ---------- light ----------
const XRAY_LIGHT: Light = {...LIGHTS.stage, hemi: 1.45, sky: '#f4eeff', ground: '#8070c0', fog: '#5a5ab0', fogNear: 30, fogFar: 160, skyHor: '#5a5ab0'};
const NIGHT: Light = {...LIGHTS.night, hemi: 1.25, sky: '#7a94e8', ground: '#4a4a96', lift: '#0a0c24'};
const lightFor = (sec: Section): Light => (sec === 'xray' ? XRAY_LIGHT : sec === 'hall' ? LIGHTS.golden : sec === 'black' || sec === 'night' || sec === 'marq' ? NIGHT : LIGHTS.interior);

// ---------- world animation ----------
let W: World | null = null;
const show = (m: THREE.Object3D, on: boolean) => { m.visible = on; };
const arc = (a: V3, b: V3, t: number, h: number): V3 => { const p = lerp3(a, b, t); return [p[0], p[1] + h * Math.sin(t * Math.PI), p[2]]; };

function ringGeo(center: THREE.Vector3, cam: Cam, rx: number, ry: number, p: number) {
  const fwd = new THREE.Vector3(cam.pos[0] - center.x, cam.pos[1] - center.y, cam.pos[2] - center.z).normalize();
  const right = new THREE.Vector3(0, 1, 0).cross(fwd).normalize(), up = fwd.clone().cross(right).normalize();
  const pts: THREE.Vector3[] = [], n = 48, a0 = 2.2, span = Math.PI * 2 * 1.08 * p;
  for (let i = 0; i <= n; i++) {
    const a = a0 + span * (i / n), w = 1 + 0.06 * Math.sin(a * 3 + 1) + 0.08 * (i / n);
    pts.push(center.clone().addScaledVector(right, Math.cos(a) * rx * w).addScaledVector(up, Math.sin(a) * ry * w).addScaledVector(fwd, 0.1));
  }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 64, 0.012, 6, false);
}
/** one fax page sliding out of the front slot (t 0..1) and curling over its leading edge */
function pageOut(fx: World['faxC'], t: number, curl: number) {
  const pg = fx.page; pg.visible = t > 0.001;
  if (!pg.visible) return;
  const L = 0.2 + 0.46 * clamp(t); pg.position.set(0, 0.17, L - 0.23); pg.rotation.set(-Math.PI / 2, 0, 0);
  const pa = pg.geometry.attributes.position;
  for (let i = 0; i < pa.count; i++) { const y = fx.base[i * 3 + 1], u = (0.23 - y) / 0.46; pa.setZ(i, -curl * u * u * 0.5 - 0.06 * Math.sin(u * 3) * curl); }
  pa.needsUpdate = true;
}
const drawLaptop = (w: World, state: string) => {
  const g = w.laptopCtx; g.setTransform(1, 0, 0, 1, 0, 0);
  if (state === 'black') { g.fillStyle = '#0c0a0c'; g.fillRect(0, 0, 256, 192); }
  else if (state === 'fire') {
    g.fillStyle = '#0c0a0c'; g.fillRect(0, 0, 256, 192); const gr = g.createRadialGradient(128, 190, 4, 128, 190, 150); gr.addColorStop(0, 'rgba(255,170,60,.95)'); gr.addColorStop(1, 'rgba(255,120,30,0)'); g.fillStyle = gr; g.fillRect(0, 0, 256, 192);
  } else {
    g.fillStyle = '#eef3fb'; g.fillRect(0, 0, 256, 192); g.fillStyle = '#2f6fd0'; g.fillRect(0, 0, 256, 26);
    g.fillStyle = '#fff'; g.font = '18px "Lilita One"'; g.fillText('INBOX', 10, 20);
    g.fillStyle = '#2a2030'; g.font = '20px "Lilita One"'; g.fillText('FREE BONUS!', 14, 58); g.font = '14px "Lilita One"'; g.fillStyle = '#6a6a7a'; g.fillText('click below to open your prize', 14, 80);
    g.fillStyle = state === 'red' ? '#e0343a' : '#2f9a5a'; g.fillRect(40, 108, 176, 40); g.fillStyle = '#fff'; g.font = '22px "Lilita One"'; g.fillText(state === 'red' ? 'OPENING...' : 'OPEN FILE', 62, 136);
    const cx = state === 'blue' ? 190 : 150, cy = state === 'blue' ? 60 : 124;           // the mouse cursor slides onto the button
    g.fillStyle = state === 'red' ? '#e0343a' : '#2a2030'; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx, cy + 34); g.lineTo(cx + 9, cy + 26); g.lineTo(cx + 20, cy + 26); g.closePath(); g.fill();
    g.lineWidth = 3; g.strokeStyle = '#fff'; g.stroke();
  }
  w.laptopTex.needsUpdate = true;
};
let laptopState = '';

function updateWorld(f: number) {
  const w = W as World, cam = camAt(f), sec = sectionAt(f);
  const camV = new THREE.Vector3(...cam.pos);
  // ---- screens (12 monitors + the far CRT + the laptop)
  const blueOn = f < SKULL0;
  (w.mats.skull as THREE.MeshToonMaterial).emissiveIntensity = 0.75 + 0.35 * Math.sin(f * 0.9) * Math.sin(f * 0.23);
  w.screens.forEach((s, i) => {
    const wipeAt = WIPE0 + i * 5;
    s.material = f < SKULL0 ? w.mats.blue : f < wipeAt ? w.mats.skull : w.mats.black;
    if (f >= SKULL0 && f < SKULL0 + 6) s.material = Math.floor(f / 2) % 2 ? w.mats.skull : w.mats.black;      // the flash-in
  });
  w.cursors.forEach((c, i) => { c.visible = blueOn && Math.floor((f + i * 5) / 9) % 2 === 0; });
  const flash = (f >= B.out0 - 2 && f < B.out0 + 5) || (f >= B.survive - 8 && f < B.survive + 30 && Math.floor(f / 4) % 2 === 0);
  w.farScreen.material = flash ? w.mats.skull : w.mats.black;
  const ls = f < B.click - 2 ? (f < B.opening ? 'blue' : 'blue') : f < B.click + 3 ? 'red' : f < B.skeleton ? 'red' : f < B.calendars ? 'black' : f < B.black - 2 ? 'black' : 'fire';
  const lk = ls + (ls === 'fire' ? Math.floor(f / 3) % 3 : '');
  if (lk !== laptopState) { laptopState = lk; drawLaptop(w, ls); }
  // office oos sign & life
  w.cooler.position.y = 1.1 + 0.05 * Math.abs(Math.sin(f * 0.1)); w.cooler.scale.setScalar(1 + 0.25 * Math.max(0, Math.sin(f * 0.1)));
  w.plants.forEach((p, i) => { p.rotation.z = 0.025 * Math.sin(f * 0.07 + i * 2); p.rotation.x = 0.02 * Math.sin(f * 0.05 + i); });
  w.hallLamps.forEach((l, i) => { l.scale.y = 1 + 0.5 * (Math.sin(f * 0.37 + i * 3) > 0.97 ? 1 : 0); });
  (w.clock.getObjectByName('hand') as THREE.Object3D).rotation.z = -f * 0.03;
  // ---- drifting papers (always something in the air near the camera's set)
  const C0: V3 = sec === 'closet' ? [CL[0], 0, CL[2] + 1] : sec === 'hall' ? [HL[0] - 1, 0, 1] : sec === 'marq' ? [MQ[0], 0, MQ[2] + 1.5] : sec === 'xray' ? [HL[0], 0, -7] : [O[0], 0, 1.5];
  w.papers.forEach((p, i) => {
    const u = (f * 0.0085 + i * 0.19) % 1, on = !(sec === 'xray') && i < (sec === 'black' || sec === 'hall' || sec === 'office' ? 12 : 8) && f >= 6;
    p.visible = on; if (!on) return;
    const sp = sec === 'marq' ? 7 : 5.2;
    p.position.set(C0[0] + sp * Math.sin(i * 2.31 + 0.4) + 0.6 * Math.sin(f * 0.05 + i), 3.0 - u * 2.85, C0[2] + 2.6 * Math.cos(i * 1.7) + 0.5 * Math.cos(f * 0.04 + i));
    p.rotation.set(f * 0.03 + i, f * 0.05 + i * 2, Math.sin(f * 0.07 + i));
    if (sec === 'marq') p.position.y += 1.0;
  });
  // ---- closet: sheet pulled off the fax, dust puff, the fax slides out
  const sh = ramp(f, B.dug, B.out0 + 2);
  show(w.sheet, f < B.out0 + 26);
  w.sheet.position.set(FAXC_P[0] - 1.6 * E.in(sh), FAXC_P[1] + 1.1 * E.in(sh) + 0.04 * Math.sin(f * 0.4) * sh, FAXC_P[2] + 0.9 * E.in(sh));
  w.sheet.rotation.set(0.5 * sh, 0.2 * sh, -1.1 * sh); w.sheet.scale.setScalar(1 - 0.2 * sh);
  const slide = E.smooth(ramp(f, B.out0 - 6, B.out0 + 22));
  w.faxC.g.position.set(FAXC_P[0], FAXC_P[1], FAXC_P[2] + 0.7 * slide); w.faxC.g.rotation.y = -0.25 * slide;
  w.dust.forEach((d, i) => {
    if (i < 10) {
      const t = (f - (B.out0 - 4)) / 30, on = t > 0 && t < 1 && sec === 'closet'; d.visible = on; if (!on) return;
      const a = (i / 10) * Math.PI * 2, r = 0.2 + t * 1.1;
      d.position.set(FAXC_P[0] + Math.cos(a) * r, 0.3 + t * 0.9 + 0.2 * Math.sin(i), FAXC_P[2] + 0.2 + Math.sin(a) * r * 0.7);
      d.scale.setScalar(0.5 + t * 1.5); (d.material as THREE.MeshToonMaterial).opacity = 0.85 * (1 - t);
    } else {                                                       // motes drifting in the light beam
      const on = sec === 'closet'; d.visible = on; if (!on) return;
      const u = (f * 0.006 + i * 0.17) % 1;
      d.position.set(CL[0] + 0.4 + 0.5 * Math.sin(f * 0.02 + i * 3), 2.7 - u * 2.4, CL[2] + 0.4 + 0.4 * Math.cos(f * 0.03 + i)); d.scale.setScalar(0.18); (d.material as THREE.MeshToonMaterial).opacity = 0.55;
    }
  });
  // ---- the laptop's mocker coffee etc. live in actors; the shadowy hands copy folders into a bag
  const copying = f >= LS(4) - 2 && f < LS(5);
  show(w.bag, copying); w.bag.position.set(...BAG_P); w.bag.scale.setScalar(0.6);
  w.hands.forEach((h, i) => {
    h.visible = copying; if (!copying) return;
    const ph = f * 0.2 + i * 1.7, from: V3 = [WALL_OF[0] + (i ? 0.25 : -0.25), 1.18, WALL_OF[2]], to: V3 = [BAG_P[0], 1.2, BAG_P[2]];
    const t = 0.5 + 0.5 * Math.sin(ph); const p = arc(from, to, t, 0.25);
    h.position.set(p[0], p[1] + 0.65, p[2]); h.rotation.set(0.15 * Math.sin(ph), 0, (i ? 1 : -1) * 0.3 + 0.2 * Math.sin(ph * 0.5));
  });
  w.folders.forEach((fo, i) => {
    const t0 = B.copy - 12 + i * 16, t = ramp(f, t0, t0 + 14), on = copying && f >= t0 && t < 1;
    fo.visible = on || (copying && f >= t0 && false); if (!on) return;
    const p = arc([WALL_OF[0] + 0.1 * (i % 2), 1.03 + 0.03 * i, WALL_OF[2]], [BAG_P[0], 1.2, BAG_P[2]], E.smooth(t), 0.5);
    fo.position.set(...p); fo.rotation.set(0.5 * t, i, 0.4 * Math.sin(t * 6));
  });
  // ---- mugs drop in the blackout
  w.mugs.forEach((m, i) => {
    const t0 = B.wiped - 2 + i * 3, t = (f - t0) / 30, on = f >= t0 && f < LS(8) && sec !== 'hall';
    m.visible = on; if (!on) return;
    const src = [P_S.s1, P_S.s2, P_S.s3, P_S.s4, WA0, WB0][i % 6], gy = 0.08, y0 = 1.0, fall = 0.5 * 9.8 * t * t; const dx = 0.12 * (i % 2 ? 1 : -1);
    const sx = src[0] + dx * Math.min(1, t * 3), sz = src[2] + 0.35;
    const y = Math.max(gy, y0 - fall), bounce = y <= gy ? 0.05 * Math.abs(Math.sin((t - Math.sqrt(2 * (y0 - gy) / 9.8)) * 14)) * Math.exp(-(t - 0.45) * 3) : 0;
    m.position.set(sx, y + bounce, sz); m.rotation.set(t * 4 * (y > gy ? 1 : 0), 0, t * 3 * (y > gy ? 1 : 0.2));
  });
  // ---- fax machines (visible in their own set only), the ring
  show(w.faxC.g, sec === 'closet'); show(w.faxH.g, sec === 'hall' || sec === 'xray' || sec === 'marq' && false);
  show(w.faxO.g, f >= LANT0 && sec !== 'xray'); show(w.faxX.g, sec === 'xray');
  show(w.lantern, f >= LANT0 && sec === 'night' && f < LS(22));
  w.faxSign.visible = sec !== 'night';
  {
    const carry = f < LS(9) - 6, p = clerkWalk(f).p;
    const hand: V3 = [p[0] + 0.35, 0.85 + 0.03 * Math.sin(f * 0.5), p[2] + 0.4];
    const t = E.smooth(ramp(f, LS(9) - 8, LS(9) + 4));
    w.faxH.g.position.set(...(carry ? hand : lerp3(hand, FAXH_P, t))); w.faxH.g.rotation.y = carry ? 0.2 : lerp(0.2, 0, t);
    if (f < LS(8)) w.faxH.g.visible = false;
  }
  // fax pages: the hallway fax prints while the clerk feeds it; the last page slides out of the office fax on "slides"
  const printing = (f >= B.jack && f < LS(13) + 30) || (f >= B.fax13 - 6 && f < LS(16)) || (f >= B.fax20 && f < LS(21));
  pageOut(w.faxH, printing ? (f * 0.025) % 1 : 0, 0.5 * Math.sin(f * 0.09));
  pageOut(w.faxX, f >= B.page20 - 6 ? clamp(ramp(f, B.page20 - 6, B.page20 + 30)) : 0, 0.4);
  pageOut(w.faxO, ramp(f, B.slides - 6, B.slides + 38), 0.25 + 0.9 * E.smooth(ramp(f, B.slides + 6, B.slides + 38)));
  pageOut(w.faxC, 0, 0);
  for (const fx of [w.faxH, w.faxO, w.faxC, w.faxX]) {
    (fx.led.material as THREE.MeshToonMaterial).emissiveIntensity = 0.7 + 0.6 * (Math.sin(f * 0.3) > 0 ? 1 : 0.2);
    fx.paper.visible = false;
  }
  const ringOn = f >= B.you - 2 && f < DIVE0 + 2;
  show(w.ring, ringOn);
  if (ringOn) {
    const p = clamp((f - (B.you - 2)) / 12), c = new THREE.Vector3(...RING_P);
    w.ring.geometry.dispose(); w.ring.geometry = ringGeo(c, cam, 0.66, 0.46, p);
  }
  show(w.plate, f < DIVE0 + 3);
  // ---- pens fly from the clerk to the queue, headlines stack up
  w.pens.forEach((pn, i) => {
    const t0 = B.pens + i * 4 - 2, t = ramp(f, t0, t0 + 16);
    const home: V3 = [HL[0] + 0.85 + i * 0.03, 1.1, -2.1];
    const dst: V3 = [HL[0] + [0.9, 0.0, -1.0, -3.4][i] + 0.2, 1.05, -0.1];
    if (f < t0) pn.position.set(...home); else { pn.position.set(...arc([P_CLERK_H[0] - 0.2, 1.0, P_CLERK_H[2]], dst, E.smooth(t), 0.35)); pn.rotation.z = t * 6; }
  });
  w.news.forEach((n, i) => {
    const t0 = B.reporters + 6 + i * 13, t = E.back(ramp(f, t0, t0 + 11)), on = f >= t0 && sec === 'hall' && f < LS(16);
    n.visible = on; if (!on) return;
    const dst: V3 = [HL[0] - 4.1 + i * 0.72, 1.4 + 0.45 * ((i % 2) - 0.5) + (i === 2 ? 0.5 : 0), -1.4];
    n.position.set(dst[0] + (1 - t) * 1.5, dst[1] + (1 - t) * 2.5, dst[2] + (1 - t) * 3.2); n.scale.setScalar(Math.max(0.01, t) * 1.45);
    n.rotation.set(0, 0, 0.12 * (i % 2 ? 1 : -1) + (1 - t) * 4); n.lookAt(camV); n.rotateZ(0.1 * (i % 2 ? 1 : -1) + (1 - t) * 4);
  });
  // ---- marquee and calendar
  const dark = f >= B.cancels - 2 && f < B.film;
  const chase = !dark && f >= B.film ? Math.floor(f / 3) : -1;
  w.bulbs.forEach((b, i) => { b.material = dark ? w.bulbOff : f < B.dec - 4 || f >= B.film ? (chase < 0 || (i + chase) % 3 !== 0 ? w.bulbOn : w.bulbOff) : (Math.floor(f / 5) + i) % 2 ? w.bulbOn : w.bulbOff; });
  w.marqueeFace.material = dark ? w.marqDark : w.marqLit;
  const flip = ramp(f, B.dec - 6, B.dec + 8);
  w.calA.rotation.x = -flip * Math.PI * 0.5; show(w.calA, flip < 0.99); w.calB.rotation.x = (1 - E.smooth(ramp(f, B.dec + 2, B.dec + 12))) * Math.PI * 0.5; show(w.calB, flip > 0.5);
  w.calB.position.y = 2.4 + 0.05 * Math.sin(f * 0.1); w.calA.position.y = 2.4 + 0.05 * Math.sin(f * 0.1);
  // ---- the cutaway: worm, disks, phone pulses
  const net = w.netCurves;
  const seg = (arr: number[], c: THREE.CatmullRomCurve3, u: number, k0: number, n: number, on: boolean) => {
    for (let k = 0; k < n; k++) { const m = w.worm[k0 + k]; m.visible = on && u - k * 0.035 > 0 && u - k * 0.035 < 1; if (m.visible) { const p = c.getPointAt(clamp(u - k * 0.035)); m.position.set(p.x, p.y, p.z); m.scale.setScalar(1 + 0.15 * Math.sin(f * 0.4 + k)); } }
    void arr;
  };
  const xr = sec === 'xray' && f < LS(19), xr2 = sec === 'xray' && f >= LS(20);
  const wf = f - B.wiper + 4, loop = (a: number) => ((a % 60) + 60) % 60 / 60;
  seg([], net[0], xr ? clamp(ramp(f, XRAY0, B.copies + 20)) : xr2 ? loop(f) : 0, 0, 4, xr || xr2);
  seg([], net[1], xr ? ramp(f, B.copies + 14, B.across + 6) : xr2 ? loop(f + 20) * 0.9 : 0, 4, 2, (xr && f > B.copies + 14) || xr2);
  seg([], net[2], xr ? ramp(f, B.copies + 18, B.across + 22) : xr2 ? loop(f + 35) * 0.8 : 0, 6, 2, (xr && f > B.copies + 18) || xr2);
  seg([], net[3], xr ? ramp(f, B.copies + 22, B.across + 30) : 0, 8, 2, xr && f > B.copies + 22);
  void wf;
  w.disks.forEach((d, i) => { d.material = f >= B.erasing + 6 + i * 8 && f < LS(21) ? w.diskOff : w.diskOn; });
  w.phonePulse.forEach((p, i) => { const on = sec === 'xray'; p.visible = on; if (!on) return; const q = w.phoneCurve.getPointAt(((f * 0.012 + i * 0.25) % 1)); p.position.set(q.x, q.y, q.z); p.scale.setScalar(0.8 + 0.3 * Math.sin(f * 0.3 + i)); });
  // ---- lantern glow flickers
  w.halo.scale.setScalar(1 + 0.05 * Math.sin(f * 0.37) + 0.03 * Math.sin(f * 0.9)); (w.halo.material as THREE.MeshBasicMaterial).opacity = 0.17 + 0.04 * Math.sin(f * 0.5);
  w.fl.forEach((m) => { m.visible = false; });
}

// ---------- actors ----------
const walkLoop = (f: number, seed: number, z: number, dir: number, speed = 0.8): {p: V3; w: number; flip: boolean} => {
  const a = walk(f + seed * 40, 0, speed, 0.5), x = dir > 0 ? -7 + (a.dist % 14) : 7 - (a.dist % 14);
  return {p: [x, 0, z], w: a.phase, flip: dir < 0};
};
const walkTo = (from: V3, to: V3, f0: number, f1: number, f: number): {p: V3; w: number} => {
  const t = E.smooth(ramp(f, f0, f1)), seg = Math.hypot(to[0] - from[0], to[2] - from[2]);
  return {p: lerp3(from, to, t), w: f > f0 && f < f1 ? walk(f, f0, 2, 0.55, t * seg).phase : -1};
};
type X = Pose['expr'];
function actors(f: number, sec: Section): Actor[] {
  const out: Actor[] = [];
  const A = actor;
  if (sec === 'closet') {
    const pulling = f < B.out0 + 14;
    const ex = at<X>([[0, 'worried'], [B.dug, 'grin'], [B.out0 + 10, 'smile'], [B.survive, 'smug']], f);
    out.push(A('clerk', P_CLK_C, {expr: ex, armL: pulling ? 'point' : 'hip', armR: pulling ? 'hold' : 'hang', mixL: pulling ? 0.5 + 0.5 * Math.sin(f * 0.35) : 0, armL2: pulling ? 'hold' : undefined, look: -0.6, lean: pulling ? -6 + 4 * Math.sin(f * 0.35) : 0}, f, 1));
    out.push(A('s1', P_WATCH_C, {expr: at<X>([[0, 'neutral'], [B.out0, 'shock'], [B.survive, 'think']], f), armL: 'hang', armR: f > B.out0 ? 'mouth' : 'hang', look: 0.7, walk: -1}, f, 2));
  } else if (sec === 'office' || sec === 'black') {
    const blk = sec === 'black';
    const gasp = f >= SKULL0 && f < WIPE0, drop = f >= WIPE0 - 6;
    const ring = f >= LS(7);
    const pos = (id: string): V3 => (ring ? P_CIRCLE[id] ?? P_S[id] : P_S[id]);
    // clicker: opens the email, clicks, freezes
    const cEx = at<X>([[0, 'smile'], [B.typical, 'neutral'], [B.opening, 'think'], [B.click - 3, 'shock'], [B.skeleton, 'worried'], [B.wiped, 'shock'], [B.calendars, 'deadpan'], [B.campfires - 10, 'worried']], f);
    const frozen = f >= B.click - 3 && f < B.skeleton;
    out.push(A('clicker', ring ? lerp3(P_CLICKER, OF(0.7, 0.55), E.smooth(ramp(f, LS(7) - 6, LS(7) + 18))) : P_CLICKER, {expr: cEx, armR: f >= B.opening - 4 && f < B.click - 3 ? 'point' : frozen || gasp ? 'up' : 'hang', armL: frozen ? 'up' : 'hang', look: 0.8,
      lean: frozen ? 0 : 3 * Math.sin(f * 0.07)}, frozen ? B.click : f, 3));
    // mocker: sips coffee behind, then stares
    const mEx = at<X>([[0, 'smug'], [B.harmless, 'smug'], [B.skeleton, 'shock'], [B.wiped, 'shock'], [B.calendars, 'worried']], f);
    out.push(A('mocker', ring ? OF(-2.1, 0.5) : P_MOCKER, {expr: mEx, armR: f < B.skeleton ? 'mouth' : 'up', armL: f < B.skeleton ? 'hip' : 'up', props: f < B.skeleton ? ['mug'] : [], look: 0.5, lean: f < B.skeleton ? 2 * Math.sin(f * 0.1) : 0}, f, 4));
    for (const id of ['s1', 's2', 's3', 's4'] as const) {
      const i = Number(id[1]);
      const laugh = f >= B.killing - 6 && f < B.leader + 10, shockd = f >= SKULL0 && f < B.calendars + 14, camp = f >= LS(7);
      const ex = at<X>([[0, 'smile'], [B.comedy, 'grin'], [B.killing - 6, 'laugh'], [B.leader + 10, 'smile'], [B.typical, 'neutral'], [SKULL0, 'shock'], [B.wiped + 2, 'shock'], [B.gone + 6, 'worried'], [B.calendars, 'deadpan'], [B.campfires - 6, 'think']], f);
      void drop;
      out.push(A(id, pos(id), {expr: ex, armL: laugh ? 'cross' : shockd ? 'up' : camp ? 'hold' : 'hold', armR: laugh ? 'cross' : shockd ? 'up' : camp ? (i % 2 ? 'up' : 'hold') : 'hang',
        props: !shockd && !laugh && !camp ? ['page'] : [], propHand: i % 2 ? 'L' : 'R',
        lean: laugh ? 7 * Math.sin(f * 0.45 + i) : shockd ? 4 * Math.sin(f * 0.8 + i) : camp ? 5 * Math.sin(f * 0.3 + i) : 0, look: i % 2 ? -0.6 : 0.6, squash: laugh ? 0.025 * Math.sin(f * 0.8 + i) : 0}, f, 10 + i));
    }
    // walkers cross in front of the camera (parallax); they stop and gape when the screens die
    const still = f >= SKULL0, fw = still ? SKULL0 : f, wa = walkLoop(fw, 1, -0.5, 1), wb = walkLoop(fw, 2, -0.9, -1, 0.7);
    if (!ring) {
      out.push(A('s5', wa.p, {expr: still ? 'shock' : 'smile', walk: still ? -1 : wa.w, armR: still ? 'up' : 'hold', props: still ? [] : ['page'], look: 0.5}, still ? SKULL0 : f, 6, {flip: wa.flip}));
      out.push(A('s6', wb.p, {expr: still ? 'shock' : 'neutral', walk: still ? -1 : wb.w, armR: still ? 'up' : 'hold', props: still ? [] : ['mug'], look: -0.5}, still ? SKULL0 : f, 7, {flip: wb.flip}));
    } else {
      out.push(A('s5', P_CIRCLE.s5, {expr: 'think', armL: 'up', armR: 'up', look: 0.6, lean: 3 * Math.sin(f * 0.3)}, f, 6));
      out.push(A('s6', P_CIRCLE.s6, {expr: 'worried', armL: 'hold', armR: 'hold', look: -0.6}, f, 7));
    }
    void blk;
  } else if (sec === 'hall') {
    out.push(...hallActors(f));
  } else if (sec === 'marq') {
    const sad = f < B.film, cheer = f >= B.film + 8;
    for (const id of ['s1', 's2', 's3', 's4', 's5', 's6', 'clicker'] as const) {
      const i = id === 'clicker' ? 7 : Number(id[1]);
      const ex = sad ? (f < B.cancels ? 'worried' : 'bored') : cheer ? (i % 2 ? 'laugh' : 'grin') : 'shock';
      out.push(A(id, P_STREET[id], {expr: ex as X, armL: sad ? (f >= B.cancels ? 'hang' : 'hip') : cheer ? 'up' : 'hold', armR: sad ? 'hang' : cheer ? (i % 2 ? 'wave' : 'up') : 'hold',
        lean: sad ? (f >= B.cancels ? 9 : 0) : cheer ? 7 * Math.sin(f * 0.5 + i) : 0, look: i % 2 ? -0.6 : 0.6, squash: cheer ? 0.025 * Math.sin(f * 0.8 + i) : 0}, f, 20 + i));
    }
  } else if (sec === 'night') {
    const lan = f < LS(22);
    const clerkP = lan ? OF(-0.6, 0.8) : P_FINAL_CLERK;
    out.push(A('clerk', clerkP, {expr: lan ? 'smile' : 'smug', armL: 'hold', armR: lan ? 'point' : 'hold', look: -0.6}, f, 1));
    out.push(A('s1', OF(-3.9, 0.6), {expr: f < B.boring ? 'smile' : 'smug', armL: 'hold', armR: 'hold', look: 0.6, lean: 3 * Math.sin(f * 0.1)}, f, 2));
    out.push(A('s2', OF(-1.6, 0.4), {expr: 'smile', armL: 'hold', armR: lan ? 'up' : 'hang', look: 0.4, lean: 2 * Math.sin(f * 0.13)}, f, 3));
    out.push(A('mocker', lan ? OF(-4.6, 1.4) : P_FINAL_MOCK, {expr: lan ? 'bored' : 'deadpan', armL: 'hang', armR: 'hang', lean: 8 + 2 * Math.sin(f * 0.1), look: 0.5, headTilt: 8}, f, 4));
    out.push(A('clicker', OF(-0.1, 1.3), {expr: 'smile', armL: 'hang', armR: 'hold', look: -0.6}, f, 5));
  }
  return out;
}

function hallActors(f: number): Actor[] {
  const out: Actor[] = [], A = actor;
  const walking = f < LS(9) - 8;
  const cw = clerkWalk(f);
  const plugs = f >= B.plugs - 2 && f < B.jack + 4;
  const holdUp = f >= B.sheet - 4;
  const cEx = at<X>([[0, 'neutral'], [B.jack, 'smile'], [B.calm, 'deadpan'], [B.send, 'deadpan'], [B.pens - 6, 'smile'], [B.zero - 4, 'sly'], [B.pride + 10, 'neutral'], [B.you - 2, 'smile'], [B.sheet - 4, 'smug']], f);
  const cp = f >= LS(21) ? P_CLERK_H : cw.p;
  out.push(A('clerk', cp, {expr: cEx, walk: walking ? cw.w : -1, armL: walking ? 'hold' : plugs ? 'point' : holdUp ? 'up' : f >= B.pens - 6 && f < B.pens + 18 ? 'point' : 'hip',
    armR: walking ? 'hold' : holdUp ? 'up' : (f >= B.calm && f < B.pens - 8) || (f >= B.fax13 - 4 && f < LS(16)) ? 'hold' : 'hang',
    mixR: !walking && !holdUp ? 0.5 + 0.5 * Math.sin(f * 0.25) : 0, armR2: !walking && !holdUp ? 'hip' : undefined, props: holdUp ? ['page'] : [], propHand: 'R', look: -0.5, lean: walking ? -3 : 0}, f, 1));
  // the queue and the mocker
  const mDraw = f >= LS(15), mWalk = walkTo(P_MOCK_H, P_MOCK_Q, LS(15) + 4, B.crumpled + 6, f);
  const mockP = f >= LS(21) ? HF(-1.0, 0.0) : mDraw ? mWalk.p : P_MOCK_H;
  const flap = f >= B.send - 2 && f < B.smoke + 40;
  const mEx = at<X>([[0, 'smug'],[LS(9), 'laugh'], [B.eighties + 20, 'laugh'], [B.smirks, 'smug'], [B.send, 'laugh'], [B.wait, 'smug'], [B.against + 10, 'bored'], [B.reporters, 'shock'], [LS(15), 'bored'], [B.holding, 'worried'], [B.zero, 'bored'], [B.attackers, 'smug'], [B.wiped21 + 10, 'worried'], [B.couldnt, 'shock'], [B.sheet, 'bored']], f);
  out.push(A('mocker', mockP, {expr: mEx, talk: talk(f, LS(9), B.back9 + 6) || talk(f, B.send, B.smoke + 30),
    armL: f >= LS(15) && f < B.pride + 20 ? 'hold' : f >= LS(21) ? 'hang' : flap ? 'wave' : f >= B.grandma - 4 && f < B.office9 + 20 ? 'point' : f >= B.eighties && f < LS(10) ? 'hip' : 'hip',
    armR: f >= LS(15) && f < B.pride + 20 ? 'hold' : f >= LS(21) ? 'hang' : flap ? 'wave' : f >= B.howls && f < B.grandma + 20 ? 'point' : 'hip',
    mixL: flap ? 0.5 + 0.5 * Math.sin(f * 0.6) : 0, armL2: flap ? 'hip' : undefined, mixR: flap ? 0.5 + 0.5 * Math.sin(f * 0.6 + 3.1) : 0, armR2: flap ? 'hip' : undefined,
    props: f >= LS(15) && f < LS(16) ? ['page'] : [], propHand: 'R',
    lean: f >= LS(9) && f < B.office9 ? 8 * Math.sin(f * 0.45) : f >= LS(21) ? 10 : flap ? 6 * Math.sin(f * 0.6) : 0, look: 0.6, walk: mDraw && f < B.crumpled + 8 ? mWalk.w : -1,
    squash: f >= LS(9) && f < B.office9 ? 0.025 * Math.sin(f * 0.8) : 0}, f, 4));
  // queue, board writers, exec, clicker
  const snick = f >= B.howls && f < B.back9 + 20, tilt = f >= B.wait && f < B.against + 40;
  for (const id of ['s1', 's2', 's3'] as const) {
    const i = Number(id[1]);
    if (f < LS(9) - 20 && id !== 's1') continue;
    out.push(A(id, P_Q[id], {expr: snick ? 'laugh' : tilt ? 'think' : f >= B.reporters ? 'worried' : f >= B.pens ? 'smile' : 'neutral', armL: snick ? 'cross' : 'hold', armR: f >= B.pens + 4 ? 'wave' : snick ? 'cross' : 'hold',
      props: f >= B.pens + 10 ? [] : ['page'], propHand: 'L', headTilt: tilt ? (i % 2 ? 14 : -14) : 0, lean: snick ? 7 * Math.sin(f * 0.5 + i) : 0, look: -0.5, squash: snick ? 0.02 * Math.sin(f * 0.9 + i) : 0}, f, 30 + i));
  }
  const writing = f >= B.fall - 4 && f < LS(16);
  for (const id of ['s5', 's6'] as const) {
    if (f < LS(11)) continue;
    const i = Number(id[1]);
    out.push(A(id, P_BOARD[id], {expr: writing ? 'think' : 'smile', armL: writing ? 'up' : 'hold', armR: writing ? 'wave' : 'hold', mixR: writing ? 0.5 + 0.5 * Math.sin(f * 0.5 + i) : 0, armR2: 'hold', look: 0.4,
      lean: writing ? 4 * Math.sin(f * 0.4 + i) : 0, props: []}, f, 40 + i));
  }
  const exEx = at<X>([[0, 'neutral'], [B.execs, 'worried'], [B.wince1 - 2, 'shock'], [B.wince1 + 12, 'worried'], [B.wince2 - 2, 'shock'], [B.wince2 + 16, 'worried'], [LS(15), 'bored']], f);
  const covers = (f >= B.wince1 - 2 && f < B.wince1 + 14) || (f >= B.wince2 - 2 && f < B.wince2 + 18) || (f >= B.execs && f < B.execs + 22);
  if (f >= LS(13) + 30) out.push(A('s4', P_EXEC, {expr: exEx, armL: covers ? 'mouth' : 'hang', armR: covers ? 'up' : 'hang', mixL: 0, look: 0.5, lean: covers ? -6 : 0, headTilt: covers ? -10 : 0}, f, 50));
  if (f >= LS(11) - 20) {
    const scratch = f >= B.wait && f < B.against + 24;
    out.push(A('clicker', P_CLICK_H, {expr: at<X>([[0, 'think'], [B.wait, 'shock'], [B.fax12, 'think'], [B.reporters, 'worried'], [LS(15), 'bored']], f), armR: scratch ? 'ear' : 'hang', mixR: scratch ? 0.5 + 0.5 * Math.sin(f * 0.5) : 0, armR2: scratch ? 'up' : undefined, armL: 'hold',
      look: 0.7, headTilt: scratch ? -8 : 0}, f, 60));
  }
  return out;
}

// ---------- the Short ----------
const lensFor = (c: Cam): {focus: number; cinf: number} => {
  const d = Math.hypot(c.pos[0] - c.look[0], c.pos[1] - c.look[1], c.pos[2] - c.look[2]);
  return {focus: d, cinf: c.fov <= 34 ? 12 : c.fov <= 41 ? 7 : 0};
};
// ---------- framing safety net: an extra whose face would be cut by an edge, sit under the caption or fill the frame fades out ----------
const CHUNKS = (() => {
  const out: {text: string; f0: number}[] = [];
  for (let i = 0; i < WORDS.length; i++) {
    const a = WORDS[i].w.replace(/^"|"$/g, ''), b = WORDS[i + 1]?.w.replace(/^"|"$/g, '');
    if (b && !/[.,!?]$/.test(a) && (a.length <= 4 || b.length <= 3) && (a + b).length <= 12) { out.push({text: `${a} ${b}`, f0: WORDS[i].f}); i++; } else out.push({text: a, f0: WORDS[i].f});
  }
  return out;
})();
const captionAt = (f: number): string | null => { const i = CHUNKS.findIndex((c, k) => f >= c.f0 && (k === CHUNKS.length - 1 || f < CHUNKS[k + 1].f0)); return i < 0 ? null : CHUNKS[i].text.replace(/[.,!?]+$/g, ''); };
const _pc = new THREE.PerspectiveCamera(40, 1080 / 1920, 0.05, 2500);
/** 1 = fine, 0 = this face would be flagged (edge crop, caption overlap, too big) */
function faceAlpha(hs: Head[], cam: Cam, f: number): number[] {
  _pc.position.set(...cam.pos); _pc.up.set(0, 1, 0); _pc.lookAt(...cam.look); _pc.rotateZ((cam.roll * Math.PI) / 180);
  _pc.fov = cam.fov; _pc.updateProjectionMatrix(); _pc.updateMatrixWorld();
  const up = new THREE.Vector3(0, 1, 0).applyQuaternion(_pc.quaternion), right = new THREE.Vector3(1, 0, 0).applyQuaternion(_pc.quaternion), fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(_pc.quaternion);
  const cap = captionAt(f), capW = cap ? Math.min(1080 - 144, cap.length * 54 + 40) : 0;
  return hs.map((h) => {
    const p = new THREE.Vector3(...h.p);
    if (p.clone().sub(_pc.position).dot(fwd) < 0.1) return 1;
    const s = p.clone().project(_pc), x = (s.x + 1) / 2 * 1080, y = (1 - s.y) / 2 * 1920;
    const e = p.clone().addScaledVector(right, h.r).project(_pc), r = Math.abs((e.x + 1) / 2 * 1080 - x);
    const e2 = p.clone().addScaledVector(up, h.r).project(_pc), rv = Math.abs((1 - e2.y) / 2 * 1920 - y);
    if (x + r < 0 || x - r > 1080 || y + rv < 0 || y - rv > 1920) return 1;
    let a = 1;
    if (cap && y + rv * 0.85 > 1240 - 30 && y - rv * 0.85 < 1362 + 30 && Math.abs(x - 540) < capW / 2 + r * 0.8 + 30) a = 0;
    const outside = Math.max(0, r - x, x + r - 1080, rv - y, y + rv - 1920);
    if (!h.moving && r > 40 && r < 340) a = Math.min(a, 1 - clamp((outside / r - 0.03) / 0.09));
    a = Math.min(a, 1 - clamp((2 * r / 1080 - 0.5) / 0.08));
    return a;
  });
}
/** heads on screen at f (world centre + radius): film/scripts/toon_faces.mjs checks captions and edges with it */
export function heads(f: number): Head[] {
  HEADS = []; actors(f, sectionAt(f));
  const al = faceAlpha(HEADS, camAt(f), f);
  return HEADS.filter((_, i) => al[i] > 0.12);
}
export const FAXSTUDIO = {
  build: (e: Parameters<typeof buildWorld>[0]) => { W = buildWorld(e); laptopState = ''; return updateWorld; },
  frame: (f: number): FrameState => {
    const cam = camAt(f), sec = sectionAt(f);
    HEADS = [];
    const shadowAt: V3 = sec === 'closet' ? [CL[0], 1, CL[2] + 0.5] : sec === 'hall' ? [HL[0], 1, 0] : sec === 'xray' ? [HL[0], 1, -8] : sec === 'marq' ? [MQ[0], 1, MQ[2] + 1.5] : [0, 1, 1];
    const acts = actors(f, sec), al = faceAlpha(HEADS, cam, f);
    return {cam, light: lightFor(sec), dof: lensFor(cam), actors: acts.map((a, i) => ({...a, alpha: al[i] > 0.12 ? al[i] : 0, blob: al[i] > 0.5 ? a.blob : false})), shadowAt};
  },
};
void NOW; void CAST;
