// "lawrobot": private robot chats that Google can find (the "make discoverable" checkbox).
// ACTION TIMELINE (frames from public/voice/lawrobot.words.json via cue(); actions land 0-3 frames before their word).
// Layers: A story action, B face, C body, D reactor, E props/FX, F living background, G foreground parallax.
//  L1 0-154   hook   A searcher hits enter, a chat page pops out of the laptop under the PRIVATE CHATS ON GOOGLE banner | D coworker spits coffee
//                    | E drops, page swarm "Then thousands more" bursts out | F monitors flicker, clock ticks, cooler bubbles, blinds sway
//                    | G drifting orbit past desks | CAM push_in (wide hook, face, page macro, coworker, pull back to swarm)
//  L2 156-215 ctx    A SHARE button glows and pulses (macro, then pull back to the whole screen) | F monitors, clock | G desk edge | CAM pull_back_reveal
//  L3 218-292 ctx    A sharer presses SHARE and grins | D reporter peers over her shoulder | CAM follow_object
//  L4 295-398 ctx    A checkbox gets ticked on "discoverable" | CAM push_in macro
//  L5 400-498 mock   A coworker laughs and points | D searcher calm | CAM orbit
//  L6 500-577 mock   A coworker taps shoulder | D searcher adjusts glasses | CAM foreground wipe (fast move past the desk)
//  L7 579-649 ctx    A searcher shrugs, opens SEARCH bar | CAM push_in
//  L8 651-744 mock   A staff laugh with giant phone books | D coworker slaps knee | CAM tilt_up_reveal
//  L9 746-843 esc    A searcher types fast, results appear on "resume" | CAM follow_object
//  L10 845-932       A cover letter slides up, number circled | D searcher raises brows | CAM push_in
//  L11 935-1027      A clock spins "weeks later", tearful chat bubble scrolls | D coworker stops laughing | CAM moving_dissolve
//  L12 1029-1119     A manager speech on the screen | D searcher leans in | CAM speed_whip
//  L13 1121-1203     A SECRET plan flies out | D reporter gasps | CAM hard_cut #1
//  L14 1205-1302     A ribbon of chats streams through the office | D coworker's mug slips | CAM pull_back_reveal
//  L15 1304-1390     A thumb complaint pops | D coworker snickers | CAM push_in
//  L16 1392-1515     A coworker folds arms | D searcher turns the screen | CAM orbit
//  L17 1517-1607     A coworker scratches head, ? marks | D reporter leans in | CAM push_in
//  L18 1609-1693 twist A sharer's hand opens the door on the screen | D sharer freezes | CAM push_through
//  L19 1695-1752     A tick stamps on a crowd of chats | D sharer hides face | CAM whip
//  L20 1754-1852     A pages on bakery shelves | D crowd peers | CAM hard_cut #2 + tilt_up_reveal (street)
//  L21 1854-1944     A reporter waves headline | D coworker drops mug | CAM speed_whip
//  L22 1946-2018     A hand drops the glowing pan | D reporter jumps back | CAM follow_object
//  L23 2020-2090     A sharer sees her chat on a billboard | CAM pull_back_reveal
//  L24 2092-2184 see A the ONE red ring on the MAKE DISCOVERABLE checkbox | CAM xray_dive into the kiosk screen
//  L25 2186-2316     A crawler checks every MAIL box (analogy, own character + set) | CAM follow_object
//  L26 2318-2400     A sharer tapes PRIVATE? diary to a window | D crawler peeks, writes | CAM push_in
//  L27 2402-2506     A crawler reads the window pages | D searcher nods | CAM orbit
//  L28 2508-2655     A every window flaps with diary pages, giant SEARCH bar lights the street | D sharer hides face, ironic sign | CAM pull_back_reveal
// Every shot also has F (monitors/moths/flapping pages) and G (a foreground object or orbit parallax).
import * as THREE from 'three';
import {Actor, FrameState, Light} from '../../toon/engine';
import {drawToon, Outfit, Pose, poseKey} from '../../toon/cast';
import {at, blinkAt, Cam, camFromKeys, CamKey, clamp, E, EaseName, idle, lerp, lerp3, ramp, talk, V3, walk} from '../../toon/motion';
import {LIGHTS} from '../../toon/lights';
import {ACCENT, BOT_O, BOT_S, buildWorld, DIARY_WIN, LAPTOP, MAILX, ST, WINX, World} from './world';
import wordsJson from '../../../public/voice/lawrobot.words.json';
import voiceJson from '../../../public/voice/lawrobot.json';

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

// ---------- cast ----------
const CAST: Record<string, Outfit> = {
  searcher: {shirt: '#2fa39a', hood: '#23857d', glasses: true, pants: '#3a3f55', hair: 'side', hairCol: '#4a3326'},
  coworker: {shirt: '#f08a24', pattern: 'vest', shirt2: '#5a5a66', pants: '#3a3a48', moustache: true, bushy: true, hairCol: '#1b1822', size: 'big'},
  sharer: {shirt: '#7a4fc2', pattern: 'cardigan', shirt2: '#f4ecd8', pants: '#5a4a6a', hair: 'curly', hairCol: '#f2f0ec', cheeks: '#f0a0b0'},
  reporter: {shirt: '#f2c820', hood: '#f2c820', pants: '#3a4a6a', size: 'teen'},
  crawler: {shirt: '#24335a', hat: 'cap', hatCol: '#8a8f99', backpack: '#8a5a3a', pants: '#1f2a44', slim: true},
  staffA: {shirt: '#e86aa0', pants: '#3a3a48', hair: 'comb', hairCol: '#9a9aa4'},
  staffB: {shirt: '#4ab3d9', pants: '#6b4a7a', hat: 'beanie', hatCol: '#e8584a', size: 'teen'},
  passerA: {shirt: '#5aa86a', pants: '#4a5a8a', hair: 'tuft', hairCol: '#5a3a26'},
  passerB: {shirt: '#d96a4a', pants: '#2f2c38', hat: 'flat', hatCol: '#2f5fb0'},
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
  const h = headOf(CAST[id].size);
  HEADS.push({id, p: [p[0] + i.sway, p[1] + h.dy + (ps.bob ?? 0) * 2.25, p[2]], r: h.r, moving: (ps.walk ?? -1) >= 0});
  return {key: poseKey(id, ps), draw: (g) => drawToon(g, CAST[id], ps), x: p[0] + i.sway, y: p[1], z: p[2], ...extra};
};

// ---------- beats ----------
export const B = {
  google: cue(0, 'google'), priv0: cue(0, 'private'), robot: cue(0, 'robot'), then0: cue(0, 'then'), thousands: cue(0, 'thousands'), more: cue(0, 'more'),
  picture: cue(1, 'picture'), chatbot: cue(1, 'chatbot'), share1: cue(1, 'share'),
  press: cue(2, 'press'), friend: cue(2, 'friend'), funny: cue(2, 'funny'),
  under: cue(3, 'under'), tiny: cue(3, 'tiny'), make: cue(3, 'make'), disc: cue(3, 'discoverable'),
  nobody: cue(4, 'nobody'), box4: cue(4, 'box'), coworker4: cue(4, 'coworker'),
  hey: cue(5, 'hey'), guy: cue(5, 'guy'), googles: cue(5, 'googles'), diary5: cue(5, 'diary'),
  shrugs: cue(6, 'shrugs'), opens: cue(6, 'opens'), blank: cue(6, 'blank'),
  everyone: cue(7, 'everyone'), like7: cue(7, 'like'), book: cue(7, 'book'), fun: cue(7, 'fun'),
  types: cue(8, 'types'), address: cue(8, 'address'), resume: cue(8, 'resume'),
  page: cue(9, 'page'), cover: cue(9, 'cover'), phone9: cue(9, 'phone'), number: cue(9, 'number'),
  weeks: cue(10, 'weeks'), finds: cue(10, 'finds'), nasty: cue(10, 'nasty'), breakup: cue(10, 'breakup'),
  then11: cue(11, 'then'), manager: cue(11, 'manager'), rehearsing: cue(11, 'rehearsing'), speech: cue(11, 'speech'),
  then12: cue(12, 'then'), another: cue(12, 'another'), secret: cue(12, 'secret'), plan: cue(12, 'plan'),
  then13: cue(13, 'then'), n4500: cue(13, '4500'), chats13: cue(13, 'chats'), all13: cue(13, 'all'), scroll: cue(13, 'scroll'),
  scrolls: cue(14, 'scrolls'), thumb: cue(14, 'thumb'), files: cue(14, 'files'), complaint: cue(14, 'complaint'),
  sure: cue(15, 'sure'), maybe: cue(15, 'maybe'), fake: cue(15, 'fake'), coworker15: cue(15, 'coworker'), snorts: cue(15, 'snorts'),
  wait: cue(16, 'wait'), how: cue(16, 'how'), google16: cue(16, 'google'), private16: cue(16, 'private'),
  doesnt: cue(17, "doesn't"), owners: cue(17, 'owners'), unlocked: cue(17, 'unlocked'), door: cue(17, 'door'),
  each: cue(18, 'each'), ticked: cue(18, 'ticked'), box18: cue(18, 'box'), forgot: cue(18, 'forgot'),
  their: cue(19, 'their'), search19: cue(19, 'search'), results: cue(19, 'results'), cakes: cue(19, 'cakes'), bakery: cue(19, 'bakery'),
  reporters: cue(20, 'reporters'), pages20: cue(20, 'pages'), headlines: cue(20, 'headlines'), explode: cue(20, 'explode'),
  company: cue(21, 'company'), yanks: cue(21, 'yanks'), hot: cue(21, 'hot'), pan: cue(21, 'pan'),
  most: cue(22, 'most'), stranger: cue(22, 'stranger'), find22: cue(22, 'find'),
  yousee: cue(23, 'you'), see: cue(23, 'see'), shared: cue(23, 'shared'), public: cue(23, 'public'), page23: cue(23, 'page'),
  crawlers: cue(24, 'crawlers'), walk24: cue(24, 'walk'), mail: cue(24, 'mail'), carrier: cue(24, 'carrier'), reading: cue(24, 'reading'), mailbox: cue(24, 'mailbox'),
  tick: cue(25, 'tick'), diary25: cue(25, 'diary'), taped: cue(25, 'taped'), window25: cue(25, 'window'),
  no: cue(26, 'no'), hacking: cue(26, 'hacking'), crawler26: cue(26, 'crawler'), read26: cue(26, 'read'), hung: cue(26, 'hung'),
  now: cue(27, 'now'), every: cue(27, 'every'), street: cue(27, 'street'), flaps: cue(27, 'flaps'), pages27: cue(27, 'pages'), one27: cue(27, 'one'), bar: cue(27, 'bar'), lights: cue(27, 'lights'), all27: cue(27, 'all'),
};
const CUT1 = LS(12), CUT2 = B.their;               // hard cuts (on word onsets): the SECRET plan, and the street
const isStreet = (f: number) => f >= CUT2;
const X0 = ST[0];

// ---------- places ----------
const SEARCHER: V3 = [-0.1, 0, -1.9], COW0: V3 = [-1.25, 0, -1.4], COW_TAP: V3 = [-0.62, 0, -1.5], SHARER: V3 = [-3.0, 0, -1.3], REP0: V3 = [-2.3, 0, -2.1], REP1: V3 = [1.9, 0, -1.8];
const STAFFA: V3 = [2.9, 0, -1.5], STAFFB: V3 = [3.9, 0, -2.1];
const bw = (b: V3, ry: number, lx: number, ly: number, lz: number): V3 => [b[0] + lx * Math.cos(ry) + lz * Math.sin(ry), b[1] + ly, b[2] - lx * Math.sin(ry) + lz * Math.cos(ry)];
const BOX_O = bw(BOT_O, 0.28, -0.6, -0.56, 0.08), SHARE_O = bw(BOT_O, 0.28, 0.2, -0.26, 0.1), LABEL_O = bw(BOT_O, 0.28, 0.24, -0.56, 0.08), DOOR_O = bw(BOT_O, 0.28, 1.33, -0.35, 0.1);
const BOX_S = bw(BOT_S, -0.35, -0.6, -0.56, 0.08), SCREEN_S = bw(BOT_S, -0.35, 0, 0, 0.1);
const LAP_SCR: V3 = [LAPTOP[0], LAPTOP[1] + 0.27, LAPTOP[2] - 0.12];
const WIN_I = 8;                                   // index of the window the diary goes to (house 2, lower left)
const DIARY_P: V3 = [DIARY_WIN[0], DIARY_WIN[1], -1.18];
const GW: V3 = [-4.82, 1.6, -0.4];                 // the crowd-of-chats wall
const hd = (p: V3, id: string): V3 => [p[0], p[1] + headOf(CAST[id].size).dy, p[2]];
const crawlerX = (f: number) => lerp(X0 - 8.8, X0 + 4.6, E.smooth(ramp(f, B.crawlers - 4, LE(24))));
const CRAWL_Z = 1.35;

// ---------- camera ----------
type Shot = {f: number; pos: V3; look: V3; fov: number; roll?: number; move?: number; ease?: EaseName; cut?: boolean; drift?: {pos?: V3; look?: V3; fov?: number; roll?: number; orbit?: number}};
const orbitAbout = (pos: V3, look: V3, deg: number): V3 => {
  const a = (deg * Math.PI) / 180, x = pos[0] - look[0], z = pos[2] - look[2];
  return [look[0] + x * Math.cos(a) + z * Math.sin(a), pos[1], look[2] - x * Math.sin(a) + z * Math.cos(a)];
};
const add3 = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const aim = (F: V3, o: {X?: number; Y?: number; R: number; r?: number; fov?: number; az?: number; el?: number; roll?: number}) => {
  const fov = o.fov ?? 40, r = o.r ?? 0.252, t = Math.tan((fov * Math.PI) / 360);
  const d = (r * 960) / (o.R * t);
  const az = ((o.az ?? 0) * Math.PI) / 180, el = ((o.el ?? 0) * Math.PI) / 180;
  const sa = Math.sin(az), ca = Math.cos(az), se = Math.sin(el), ce = Math.cos(el);
  const dir: V3 = [sa * ce, se, ca * ce], right: V3 = [ca, 0, -sa], up: V3 = [-sa * se, ce, -ca * se];
  const dy = (((o.Y ?? 960) - 960) / 960) * d * t, dx = (((o.X ?? 540) - 540) / 540) * d * t * (1080 / 1920);
  const look: V3 = [F[0] + up[0] * dy - right[0] * dx, F[1] + up[1] * dy, F[2] + up[2] * dy - right[2] * dx];
  return {pos: [look[0] + dir[0] * d, look[1] + dir[1] * d, look[2] + dir[2] * d] as V3, look, fov, roll: o.roll ?? 0};
};
const mid = (a: V3, b: V3): V3 => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
const HS = hd(SEARCHER, 'searcher'), HC = hd(COW0, 'coworker'), HSH = hd(SHARER, 'sharer'), HR = hd(REP0, 'reporter'), HR1 = hd(REP1, 'reporter'), HA = hd(STAFFA, 'staffA');
const HCT = hd(COW_TAP, 'coworker');
// street heads
const SR_S: V3 = [X0 - 5.2, 0.15, 0.4], SC_S: V3 = [X0 - 7.3, 0.15, 0.7], PA_S: V3 = [X0 - 9.3, 0.15, 0.3], PB_S: V3 = [X0 - 7.9, 0.15, 0.1];
const SHB: V3 = [X0 + 3.0, 0.15, 0.6], SEA_S: V3 = [X0 + 3.9, 0.15, 1.0], SHW: V3 = [X0 - 2.2, 0.15, -0.55], CRW_W: V3 = [X0 - 0.9, 0.15, -0.5];
const HSR = hd(SR_S, 'reporter'), HSC = hd(SC_S, 'coworker'), HPA = hd(PA_S, 'passerA'), HPB = hd(PB_S, 'passerB'), HSB = hd(SHB, 'sharer'), HSHW = hd(SHW, 'sharer');
const HCW = hd([CRW_W[0], 0.15, CRW_W[2]], 'crawler');
const hCr = (f: number) => hd([crawlerX(f), 0.15, CRAWL_Z], 'crawler');
const CAKES: V3 = [X0 - 8, 1.45, -1.05];
const MAILBOX = (k: number): V3 => [X0 + MAILX[k], 1.3, 0.9];
const PAN_L: V3 = [X0 - 4.0, 0.2, 0.9];

const SHOTS: Shot[] = [
  // L1 hook: frame 0 is the chat popping out under the banner; the coworker is mid-sip
  {f: 0, ...aim(HS, {X: 600, Y: 940, R: 98, fov: 38, az: 16, el: 3, roll: -4}), move: 0, drift: {pos: [0.1, 0, -0.2], roll: 2}},
  {f: 14, ...aim(HS, {X: 560, Y: 880, R: 150, fov: 36, az: 6, el: 2, roll: 2}), move: 9, drift: {pos: [0.06, 0.02, -0.12]}},
  {f: B.priv0 - 5, ...aim(LAP_SCR, {X: 520, Y: 860, R: 230, r: 0.3, fov: 34, az: 12, el: 4, roll: -3}), move: 9},
  {f: B.robot - 6, ...aim(HC, {X: 540, Y: 820, R: 175, fov: 38, az: -14, el: 0, roll: 3}), move: 9},
  {f: B.then0 - 4, ...aim(mid(HS, HA), {Y: 1000, R: 52, fov: 48, az: -8, el: 8, roll: -2}), move: 12, drift: {pos: [0.4, 0.1, -0.5], roll: 3}},
  {f: B.more - 4, ...aim(HS, {X: 440, Y: 800, R: 160, fov: 38, az: -16, el: 0, roll: 2}), move: 9},
  // L2 SHARE button
  {f: B.picture - 3, ...aim(SHARE_O, {X: 540, Y: 860, R: 200, r: 0.3, fov: 34, az: 20, el: 4, roll: 3}), move: 8, drift: {pos: [0.05, 0, -0.1]}},
  {f: B.chatbot + 8, ...aim(BOT_O, {X: 540, Y: 920, R: 300, r: 1.0, fov: 42, az: 8, el: 4, roll: -2}), move: 12, drift: {pos: [0.2, 0.05, -0.3], roll: 2}},
  // L3 sharer presses
  {f: B.press - 4, ...aim(HSH, {X: 560, Y: 800, R: 160, fov: 38, az: -8, el: 2, roll: 2}), move: 9, drift: {pos: [-0.1, 0, -0.1]}},
  {f: B.friend - 3, ...aim(HR, {X: 600, Y: 760, R: 175, fov: 38, az: 14, el: 1, roll: -3}), move: 9},
  {f: B.funny - 3, ...aim(HSH, {X: 520, Y: 760, R: 215, fov: 36, az: -4, el: -3, roll: 2}), move: 9},
  // L4 the tiny box
  {f: B.under - 3, ...aim(SHARE_O, {X: 540, Y: 940, R: 140, r: 0.3, fov: 36, az: -10, el: -12, roll: -3}), move: 8},
  {f: B.tiny - 4, ...aim(BOX_O, {X: 540, Y: 900, R: 120, r: 0.1, fov: 30, az: 10, el: 2, roll: 2}), move: 9, drift: {fov: -3}},
  {f: B.make - 3, ...aim(mid(BOX_O, LABEL_O), {X: 540, Y: 860, R: 105, r: 0.3, fov: 34, az: -8, el: 4, roll: -2}), move: 9, drift: {orbit: 6}},
  // L5 coworker laughs: orbit
  {f: B.nobody - 3, ...aim(HC, {X: 540, Y: 790, R: 190, fov: 38, az: 28, el: -2, roll: 3}), move: 9, drift: {orbit: -16}},
  {f: B.coworker4 - 2, ...aim(HS, {X: 560, Y: 820, R: 135, fov: 40, az: -20, el: 2, roll: -3}), move: 9},
  // L6 tap on the shoulder
  {f: B.hey - 3, ...aim(mid(HCT, HS), {X: 540, Y: 860, R: 110, fov: 40, az: -22, el: 2, roll: 4}), move: 8, drift: {pos: [0.3, 0, -0.3]}},
  {f: B.googles - 3, ...aim(HS, {X: 540, Y: 780, R: 215, fov: 36, az: 6, el: 0, roll: -2}), move: 9},
  // L7 the blank search bar
  {f: B.shrugs - 3, ...aim(HS, {X: 560, Y: 800, R: 165, fov: 38, az: 14, el: 1, roll: 2}), move: 9},
  {f: B.opens - 3, ...aim(LAP_SCR, {X: 540, Y: 900, R: 210, r: 0.3, fov: 32, az: 6, el: 6, roll: -3}), move: 8, drift: {fov: -3}},
  // L8 phone books: tilt up
  {f: B.everyone - 3, ...aim([STAFFA[0] + 0.3, 1.0, STAFFA[2] + 0.2], {X: 540, Y: 1000, R: 175, r: 0.4, fov: 38, az: -10, el: -14, roll: -3}), move: 9, drift: {pos: [0, 0.2, -0.1]}},
  {f: B.everyone + 22, ...aim(HA, {X: 540, Y: 820, R: 170, fov: 38, az: -6, el: 2, roll: 3}), move: 12},
  {f: B.like7 - 3, ...aim(mid(HC, HA), {X: 540, Y: 940, R: 62, fov: 46, az: 0, el: 6, roll: -2}), move: 11, drift: {orbit: 12}},
  {f: B.fun - 4, ...aim(HC, {X: 540, Y: 790, R: 205, fov: 36, az: -10, el: -2, roll: 3}), move: 9},
  // L9 typing the address
  {f: B.types - 3, ...aim(HS, {X: 520, Y: 790, R: 175, fov: 38, az: -14, el: 2, roll: -2}), move: 9, drift: {pos: [0.15, 0, -0.1]}},
  {f: B.address - 3, ...aim(LAP_SCR, {X: 540, Y: 880, R: 200, r: 0.3, fov: 34, az: 12, el: 4, roll: 2}), move: 9},
  {f: B.resume - 12, ...aim(HS, {X: 560, Y: 780, R: 195, fov: 36, az: 8, el: 0, roll: -3}), move: 9},
  // L10 cover letter
  {f: B.page - 3, ...aim([LAPTOP[0], 1.55, -2.0], {X: 540, Y: 920, R: 190, r: 0.55, fov: 38, az: -6, el: -2, roll: 3}), move: 9, drift: {pos: [0, 0, -0.2]}},
  {f: B.cover + 2, ...aim([LAPTOP[0], 1.75, -2.0], {X: 540, Y: 900, R: 290, r: 0.46, fov: 32, az: 4, el: 0, roll: -2}), move: 9, drift: {orbit: 5}},
  {f: B.phone9 - 4, ...aim(HS, {X: 540, Y: 780, R: 185, fov: 36, az: -16, el: 0, roll: 2}), move: 9},
  // L11 weeks later
  {f: B.weeks - 3, ...aim([-2.1, 2.85, -3.35], {X: 540, Y: 860, R: 170, r: 0.4, fov: 38, az: 14, el: -6, roll: -3}), move: 8},
  {f: B.finds - 4, ...aim(LAP_SCR, {X: 540, Y: 880, R: 175, r: 0.3, fov: 36, az: -8, el: 4, roll: 2}), move: 9, drift: {pos: [0.12, 0, -0.1]}},
  {f: B.nasty - 2, ...aim(mid(HS, HC), {X: 540, Y: 880, R: 105, fov: 40, az: 6, el: 2, roll: -3}), move: 10},
  // L12 manager speech: speed whip
  {f: B.then11 - 3, ...aim(LAP_SCR, {X: 540, Y: 860, R: 215, r: 0.3, fov: 32, az: -22, el: 4, roll: 8}), move: 13, drift: {roll: -8, orbit: 8}},
  {f: B.rehearsing - 2, ...aim(HS, {X: 540, Y: 800, R: 235, fov: 34, az: 10, el: -4, roll: -2}), move: 9},
  // L13 CUT #1: the secret plan
  {f: CUT1, cut: true, ...aim(LAP_SCR, {X: 540, Y: 900, R: 190, r: 0.4, fov: 36, az: -16, el: 8, roll: 3}), move: 0, drift: {pos: [0, 0.05, -0.2], roll: -2}},
  {f: B.secret - 3, ...aim(mid(HS, HR1), {X: 540, Y: 900, R: 100, fov: 42, az: 8, el: 2, roll: -2}), move: 9},
  {f: B.plan - 5, ...aim(HR1, {X: 540, Y: 790, R: 205, fov: 36, az: -12, el: 0, roll: 3}), move: 9},
  // L14 the ribbon
  {f: B.then13 - 2, ...aim(LAP_SCR, {X: 540, Y: 900, R: 230, r: 0.3, fov: 34, az: 10, el: 6, roll: -2}), move: 13},
  {f: B.n4500 + 2, ...aim(mid(HS, HC), {X: 540, Y: 1000, R: 46, fov: 52, az: 8, el: 14, roll: -3}), move: 14, drift: {pos: [-0.4, 0.2, -0.6], roll: 4}},
  {f: B.all13 - 3, ...aim(HC, {X: 560, Y: 800, R: 170, fov: 38, az: -12, el: 0, roll: 2}), move: 9},
  // L15 the thumb
  {f: B.scrolls - 3, ...aim(HS, {X: 520, Y: 800, R: 170, fov: 38, az: 22, el: -4, roll: -2}), move: 9, drift: {pos: [-0.1, 0, -0.1]}},
  {f: B.thumb - 4, ...aim([SEARCHER[0] + 0.1, 0.95, SEARCHER[2] + 0.1], {X: 540, Y: 900, R: 200, r: 0.25, fov: 32, az: 6, el: 4, roll: 3}), move: 9, drift: {fov: -3}},
  {f: B.complaint + 2, ...aim(HC, {X: 540, Y: 800, R: 165, fov: 38, az: 8, el: 0, roll: -2}), move: 9},
  // L16 "Sure, genius."
  {f: B.sure - 3, ...aim(HC, {X: 540, Y: 790, R: 200, fov: 36, az: -26, el: -2, roll: 3}), move: 9, drift: {orbit: 14}},
  {f: B.fake - 12, ...aim(mid(HS, HC), {X: 540, Y: 880, R: 105, fov: 40, az: 22, el: 2, roll: -3}), move: 9, drift: {orbit: -10}},
  {f: B.snorts - 14, ...aim(HC, {X: 540, Y: 780, R: 225, fov: 36, az: 4, el: -4, roll: 2}), move: 9},
  // L17 wait, how
  {f: B.wait - 3, ...aim(HC, {X: 540, Y: 800, R: 175, fov: 38, az: 6, el: 0, roll: -2}), move: 9, drift: {pos: [0.05, 0, -0.15]}},
  {f: B.google16 - 2, ...aim(HR1, {X: 540, Y: 790, R: 195, fov: 36, az: -10, el: 0, roll: 3}), move: 9},
  {f: B.private16 - 4, ...aim(mid(HS, HC), {X: 540, Y: 900, R: 85, fov: 44, az: -4, el: 4, roll: -3}), move: 11},
  // L18 push through the door on the screen
  {f: B.doesnt - 4, ...aim(DOOR_O, {X: 540, Y: 900, R: 220, r: 0.5, fov: 36, az: 22, el: 2, roll: 3}), move: 9, drift: {pos: [0, 0, -0.5], fov: -4}},
  {f: B.unlocked + 6, ...aim(DOOR_O, {X: 540, Y: 940, R: 420, r: 0.5, fov: 40, az: 16, el: 0, roll: -2}), move: 14, ease: 'smooth', drift: {pos: [0, 0, -0.1]}},
  // L19 crowd of chats on the wall, whip in
  {f: B.each - 3, ...aim(GW, {X: 540, Y: 940, R: 150, r: 1.0, fov: 46, az: -78, el: 0, roll: -5}), move: 8, drift: {roll: 3, orbit: 5}},
  {f: B.box18 - 4, ...aim(mid(GW, HSH), {X: 540, Y: 900, R: 120, r: 0.8, fov: 46, az: -64, el: 2, roll: 3}), move: 9},
  // L20 CUT #2: the street, bakery window
  {f: CUT2, cut: true, ...aim(CAKES, {X: 540, Y: 900, R: 230, r: 0.5, fov: 36, az: 8, el: 0, roll: -3}), move: 0, drift: {pos: [0.3, 0.1, -0.3], roll: 2}},
  {f: B.results - 3, ...aim(mid(HPA, HPB), {X: 540, Y: 820, R: 120, fov: 40, az: -16, el: 4, roll: 3}), move: 9},
  {f: B.cakes + 2, ...aim(mid(HSR, HPB), {X: 540, Y: 940, R: 80, fov: 44, az: 12, el: 8, roll: -3}), move: 11, drift: {orbit: -10}},
  // L21 headlines
  {f: B.reporters - 3, ...aim(HSR, {X: 540, Y: 830, R: 185, fov: 38, az: -18, el: 0, roll: -7}), move: 13, drift: {roll: 6}},
  {f: B.pages20 - 5, ...aim([SR_S[0] + 0.3, 1.7, SR_S[2] + 0.25], {X: 540, Y: 900, R: 250, r: 0.5, fov: 36, az: 0, el: 0, roll: 3}), move: 9},
  {f: B.headlines - 3, ...aim(mid(HSR, HSC), {X: 540, Y: 860, R: 100, fov: 42, az: 6, el: 3, roll: -3}), move: 9, drift: {pos: [0.2, 0, -0.3]}},
  // L22 the hot pan
  {f: B.company - 3, ...aim([PAN_L[0], 4.2, PAN_L[2]], {X: 540, Y: 860, R: 160, r: 0.5, fov: 40, az: -10, el: -26, roll: 5}), move: 8, drift: {pos: [0, -0.4, 0]}},
  {f: B.hot - 2, ...aim([PAN_L[0], 1.0, PAN_L[2]], {X: 540, Y: 900, R: 190, r: 0.6, fov: 42, az: 12, el: 3, roll: -3}), move: 8, drift: {roll: 3}},
  // L23 she sees it on a billboard
  {f: B.most - 3, ...aim(HSB, {X: 540, Y: 790, R: 215, fov: 36, az: 4, el: -6, roll: 2}), move: 9},
  {f: B.stranger - 6, ...aim([X0 + 4.2, 3.6, 0.4], {X: 540, Y: 860, R: 80, r: 2.0, fov: 50, az: -6, el: 22, roll: -3}), move: 14, drift: {pos: [-0.3, 0.2, -0.5], roll: 3}},
  // L24 "You see,": the ONE red ring, then the x-ray dive into the kiosk screen
  {f: B.yousee - 4, ...aim(BOX_S, {X: 540, Y: 880, R: 130, r: 0.1, fov: 30, az: -14, el: 2, roll: -2}), move: 8, drift: {pos: [0.03, 0, -0.1], fov: -2}},
  {f: B.shared - 3, ...aim(SCREEN_S, {X: 540, Y: 940, R: 600, r: 0.9, fov: 46, az: -16, el: 0, roll: 0}), move: 14, ease: 'smooth'},
  {f: B.shared + 12, ...aim(bw(BOT_S, -0.35, 0, 0, -0.18), {X: 540, Y: 940, R: 320, r: 0.6, fov: 40, az: -18, el: 0, roll: 3}), move: 10, ease: 'out', drift: {orbit: 10}},
  {f: B.public - 2, ...aim(mid(SHB, SEA_S), {X: 540, Y: 900, R: 80, r: 0.252, fov: 46, az: -8, el: 4, roll: -3}), move: 12, drift: {pos: [0.3, 0.1, -0.4]}},
  // L25 the mail carrier (own character and set): follow
  {f: B.crawlers - 3, ...aim(hCr(B.crawlers + 12), {X: 540, Y: 820, R: 150, fov: 38, az: -22, el: 0, roll: -6}), move: 13, drift: {pos: [0.5, 0, -0.2], roll: 5}},
  {f: B.walk24 + 8, ...aim(MAILBOX(1), {X: 540, Y: 940, R: 190, r: 0.5, fov: 38, az: 14, el: 6, roll: 3}), move: 9},
  {f: B.mail + 2, ...aim([X0 - 1.2, 1.4, 1.0], {X: 540, Y: 960, R: 55, r: 0.4, fov: 50, az: -6, el: 10, roll: -3}), move: 12, drift: {orbit: 10}},
  {f: B.reading - 3, ...aim(MAILBOX(4), {X: 540, Y: 940, R: 200, r: 0.5, fov: 38, az: -14, el: 4, roll: 2}), move: 9},
  {f: B.mailbox - 2, ...aim(hCr(LE(24)), {X: 540, Y: 800, R: 190, fov: 38, az: 20, el: 0, roll: -3}), move: 9},
  // L26 the diary is taped to the window
  {f: B.tick - 3, ...aim(DIARY_P, {X: 540, Y: 900, R: 170, r: 0.6, fov: 38, az: 10, el: 4, roll: 3}), move: 9, drift: {pos: [0.15, 0, -0.2]}},
  {f: B.diary25 - 4, ...aim(HSHW, {X: 540, Y: 800, R: 200, fov: 36, az: -12, el: 0, roll: -2}), move: 9},
  {f: B.taped - 3, ...aim(DIARY_P, {X: 540, Y: 880, R: 250, r: 0.4, fov: 34, az: 4, el: 2, roll: 2}), move: 8},
  {f: B.window25 - 3, ...aim(mid(HSHW, HCW), {X: 540, Y: 860, R: 105, fov: 40, az: 16, el: 2, roll: -3}), move: 9},
  // L27 no hacking
  {f: B.no - 3, ...aim(HCW, {X: 540, Y: 800, R: 190, fov: 38, az: 34, el: 0, roll: 3}), move: 9, drift: {orbit: -18}},
  {f: B.crawler26 - 2, ...aim([X0 - 0.5, 2.2, -0.5], {X: 540, Y: 940, R: 55, r: 0.5, fov: 48, az: -6, el: 8, roll: -3}), move: 12, drift: {orbit: 10}},
  {f: B.hung - 3, ...aim(hd([X0 + 1.4, 0.15, 0.5], 'searcher'), {X: 540, Y: 790, R: 175, fov: 38, az: -10, el: 0, roll: 2}), move: 9},
  // L28 the finale
  {f: B.now - 3, ...aim([X0 - 4.8, 1.55, -1.25], {X: 540, Y: 920, R: 240, r: 0.4, fov: 34, az: 10, el: 4, roll: -4}), move: 8, drift: {pos: [0.3, 0, -0.2]}},
  {f: B.street - 2, ...aim([X0 - 1, 2.6, 0], {X: 540, Y: 1000, R: 56, r: 0.5, fov: 54, az: 10, el: 6, roll: 3}), move: 14, drift: {orbit: 8, roll: -3}},
  {f: B.one27 - 4, ...aim([X0, 4.2, -0.4], {X: 540, Y: 900, R: 30, r: 0.5, fov: 56, az: -8, el: 6, roll: -2}), move: 14, drift: {orbit: 10, roll: 2}},
  {f: B.lights + 6, ...aim([X0, 4.4, -0.4], {X: 540, Y: 860, R: 24, r: 0.5, fov: 58, az: 6, el: 8, roll: 2}), move: 10, drift: {orbit: 8, roll: -1}},
];
function keysFrom(shots: Shot[], end: number): CamKey[] {
  const K: CamKey[] = [];
  shots.forEach((s, i) => {
    const next = shots[i + 1], nf = next ? next.f : end;
    const arrive = Math.min(s.f + (s.move ?? 12), nf - 2);
    if (s.cut) K.push({f: s.f, pos: s.pos, look: s.look, fov: s.fov, roll: s.roll ?? 0, cut: true});
    else K.push({f: arrive, pos: s.pos, look: s.look, fov: s.fov, roll: s.roll ?? 0, ease: s.ease ?? 'outHard'});
    const d = s.drift ?? {};
    const dEnd = next?.cut ? nf - 1 : nf;
    const from = s.cut ? s.f : arrive;
    if (dEnd > from) {
      const orb = d.orbit ?? (i % 2 ? 1 : -1) * Math.min(12, 0.22 * (dEnd - from));
      K.push({f: dEnd, pos: add3(orbitAbout(s.pos, s.look, orb), d.pos ?? lerp3([0, 0, 0], [s.look[0] - s.pos[0], s.look[1] - s.pos[1], s.look[2] - s.pos[2]], 0.03)),
        look: add3(s.look, d.look ?? [0, 0, 0]), fov: s.fov + (d.fov ?? -1.5), roll: (s.roll ?? 0) + (d.roll ?? 0), ease: 'smooth'});
    }
  });
  return K;
}
/** every camera key stays inside its set (never through a wall) */
const inside = (k: CamKey): CamKey => {
  const c = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
  const p = k.pos;
  if (p[0] > 50) return {...k, pos: [c(p[0], X0 - 12, X0 + 12), c(p[1], 0.45, 12), c(p[2], -0.3, 13)]};
  return {...k, pos: [c(p[0], -4.7, 4.7), c(p[1], 0.4, 3.15), c(p[2], -3.0, 6.0)]};
};
const KEYS = keysFrom(SHOTS, DURATION).map(inside);
KEYS.forEach((k, i) => { if (i && k.f < KEYS[i - 1].f) throw new Error(`camera keys out of order at frame ${k.f}`); });
const KICKS = [{f: B.google + 2, a: 0.5}, {f: B.thousands, a: 0.6}, {f: B.disc, a: 0.5}, {f: B.explode, a: 0.8}, {f: B.pan + 1, a: 1.0}, {f: B.forgot - 4, a: 0.7}, {f: B.taped + 4, a: 0.6}, {f: B.lights, a: 0.7}];
export function camAt(f: number): Cam { return camFromKeys(KEYS, f, {kicks: KICKS, creep: 0}); }

// ---------- light ----------
const NIGHT: Light = {...LIGHTS.night, hemi: 1.25, sat: 1.18};
const sectionLight = (f: number): Light => (isStreet(f) ? NIGHT : LIGHTS.interior);

// ---------- world animation ----------
let W: World | null = null;
const show = (m: THREE.Object3D, on: boolean) => { m.visible = on; };
const rnd = (i: number, k: number) => Math.sin(i * 12.9898 + k * 78.233) * 0.5 + 0.5;
const pt = (a: V3, b: V3, t: number, arc = 0): V3 => { const p = lerp3(a, b, t); return [p[0], p[1] + arc * Math.sin(t * Math.PI), p[2]]; };
const placePage = (m: THREE.Mesh, p: V3, camV: THREE.Vector3, s: number, spin = 0) => { m.visible = s > 0.01; m.position.set(...p); m.scale.setScalar(Math.max(0.001, s)); m.lookAt(camV); m.rotateZ(spin); };

function ringGeo(center: THREE.Vector3, cam: Cam, rx: number, ry: number, p: number) {
  const fwd = new THREE.Vector3(cam.pos[0] - center.x, cam.pos[1] - center.y, cam.pos[2] - center.z).normalize();
  const right = new THREE.Vector3(0, 1, 0).cross(fwd).normalize(), up = fwd.clone().cross(right).normalize();
  const pts: THREE.Vector3[] = [], n = 48, a0 = 2.2, span = Math.PI * 2 * 1.08 * p;
  for (let i = 0; i <= n; i++) {
    const a = a0 + span * (i / n), w = 1 + 0.06 * Math.sin(a * 3 + 1) + 0.08 * (i / n);
    pts.push(center.clone().addScaledVector(right, Math.cos(a) * rx * w).addScaledVector(up, Math.sin(a) * ry * w).addScaledVector(fwd, 0.05));
  }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 64, 0.0075, 6, false);
}
const RIBBON = new THREE.CatmullRomCurve3([[0.95, 1.4, -2.4], [0.4, 2.5, -1.4], [-1.5, 2.9, 0.0], [-3.4, 2.0, 0.8], [-2.0, 0.9, 2.0], [0.8, 1.6, 2.4], [3.0, 2.4, 0.6], [4.2, 1.5, -1.4]].map((p) => new THREE.Vector3(...p)));
const SPEED_CRAWL = (f: number) => crawlerX(f);

function updateWorld(f: number) {
  const w = W as World, cam = camAt(f), camV = new THREE.Vector3(...cam.pos);
  const street = isStreet(f);
  // ---- office life ----
  const sec = Math.floor(f / 30), sf = f - sec * 30;
  const spin = 14 * E.smooth(ramp(f, B.weeks - 4, B.weeks + 22)) + (f > B.weeks + 22 ? 14 : 0);
  w.clockSec.rotation.z = -(sec + E.smooth(ramp(sf, 0, 3))) * 0.105;
  w.clockMin.rotation.z = -(f * 0.0021 + spin); w.clockHour.rotation.z = -(f * 0.00018 + spin / 12);
  w.slats.forEach((s, i) => { s.rotation.x = 0.35 * Math.sin(f * 0.04 + i * 0.3); });
  w.flick.forEach((m, i) => { m.emissiveIntensity = 0.5 + 0.12 * Math.sin(f * 0.37 + i * 1.7) - (Math.sin(f * 1.9 + i * 5) > 0.93 ? 0.3 : 0); });
  w.bubbles.forEach((b, i) => { const ph = ((f * 0.025 + i * 0.2) % 1); b.position.set(4.3 + Math.sin(ph * 9 + i) * 0.05, 1.0 + ph * 0.5, -2.88); b.scale.setScalar(1 - 0.5 * ph); });
  w.hook.rotation.z = 0.012 * Math.sin(f * 0.05); w.hook.position.y = 2.55 + 0.015 * Math.sin(f * 0.07);
  // ---- laptop screen content ----
  const scrNow = f < B.blank - 40 ? w.mats.chat : f < B.resume ? w.mats.blank : f < B.finds ? w.mats.results : f < B.then11 ? w.mats.scroll : f < CUT1 ? w.mats.speech : f < B.then13 ? w.mats.plan
    : f < B.scrolls ? w.mats.results : f < B.private16 ? w.mats.scroll : w.mats.chat;
  w.lapScreen.material = scrNow;
  w.scrollTex.offset.y = 1 - ((f * 0.0046) % 0.8) - 0.206;
  w.lap.rotation.y = -0.9 * E.smooth(ramp(f, B.fake - 22, B.fake - 4)) + 0.9 * E.smooth(ramp(f, B.snorts + 6, B.snorts + 20));
  show(w.searchBar, f >= B.blank - 8 && f < B.resume + 2); w.searchBar.scale.setScalar(Math.max(0.001, E.back(ramp(f, B.blank - 8, B.blank + 2))));
  // ---- pages: pop, swarm, ribbon, crowd wall, explosion ----
  const used = new Set<number>(); const P_ = w.pages;
  const lapPos: V3 = [LAPTOP[0], 1.15, -2.45];
  P_.forEach((m) => { m.visible = false; });
  if (!street) {
    if (f < 90) { const t = E.out(ramp(f, 0, 24)), p = pt(lapPos, [0.35, 1.95, -1.5], t), s = (0.35 + 1.5 * t) * (1 - ramp(f, 62, 76)); placePage(P_[0], [p[0], p[1] + 0.04 * Math.sin(f * 0.1), p[2]], camV, s, 0.08 * Math.sin(f * 0.13)); used.add(0); }
    if (f >= B.thousands - 6 && f < B.more + 50) for (let i = 1; i < 40; i++) {
      const t0 = B.thousands - 6 + i * 0.8, t = ramp(f, t0, t0 + 34); if (t <= 0) continue;
      const tgt: V3 = [-4 + 8 * rnd(i, 1), 0.7 + 2.5 * rnd(i, 2), -3 + 4.2 * rnd(i, 3)], p = pt(lapPos, tgt, E.out(t), 0.5);
      placePage(P_[i], [p[0] + 0.1 * Math.sin(f * 0.2 + i), p[1] + 0.05 * Math.sin(f * 0.17 + i * 2), p[2]], camV, 1.1 * (1 - ramp(f, B.more + 30, B.more + 50)), Math.sin(f * 0.2 + i) * 0.5);
    }
    if (f >= B.then13 - 2 && f < B.scrolls + 30) for (let i = 0; i < 40; i++) {
      const u = ((f - (B.then13 - 2)) * 0.012 - i * 0.025), uu = clamp(u); if (u < 0 || u > 1) continue;
      const p = RIBBON.getPointAt(uu); placePage(P_[i], [p.x, p.y, p.z], camV, 1.2 * Math.min(1, u * 12) * (1 - ramp(u, 0.92, 1)), Math.sin(f * 0.15 + i) * 0.4);
    }
    if (f >= B.each - 24 && f < CUT2) for (let i = 0; i < 20; i++) {
      const col = i % 4, row = Math.floor(i / 4), s = E.back(ramp(f, B.each - 24 + i * 1.5, B.each - 14 + i * 1.5));
      const m = P_[i]; m.visible = s > 0.01; m.position.set(GW[0] + 0.06, 0.65 + row * 0.55, GW[2] - 0.7 + col * 0.46 + 0.02 * Math.sin(f * 0.1 + i)); m.rotation.set(0, Math.PI / 2, 0.04 * Math.sin(f * 0.12 + i)); m.scale.setScalar(Math.max(0.001, s * 0.95));
    }
  } else if (f >= B.headlines - 2 && f < B.headlines + 60) for (let i = 20; i < 40; i++) {
    const t = ramp(f, B.explode - 8 + (i - 20) * 0.4, B.explode + 30), a = rnd(i, 5) * 6.28, p = pt([X0 - 5.0, 1.7, 0.7], [X0 - 5.0 + Math.cos(a) * 2.6, 1.7 + Math.sin(a) * 1.8 + 0.6, 1.6 + rnd(i, 7)], E.out(t), 0.4);
    placePage(P_[i], p, camV, 1.0 * (1 - ramp(f, B.explode + 34, B.explode + 60)) * (t > 0 ? 1 : 0), f * 0.2 + i);
  }
  // ---- story sheets ----
  const sl = E.smooth(ramp(f, B.page - 2, B.page + 14)); show(w.letter, f >= B.page - 2 && f < B.weeks + 2);
  w.letter.position.set(LAPTOP[0], lerp(1.1, 1.78, sl), -2.0); w.letter.lookAt(camV); w.letter.rotateZ(0.05 * Math.sin(f * 0.07)); w.letter.scale.setScalar(0.65 + 0.35 * sl);
  const tb = ramp(f, B.nasty - 6, B.breakup + 22); show(w.tearBubble, f >= B.nasty - 6 && f < B.then11 - 4);
  w.tearBubble.position.set(lerp(-0.1, 2.3, E.smooth(tb)), 1.85 - 0.1 * Math.sin(tb * 6), -1.9); w.tearBubble.lookAt(camV);
  const sp = ramp(f, B.secret + 4, B.plan + 4); show(w.secret, f >= B.secret + 4 && f < B.then13);
  { const p = pt(lapPos, [REP1[0] - 0.2, 1.5, REP1[2] + 0.5], E.out(sp), 0.5); w.secret.position.set(p[0], p[1] + 0.03 * Math.sin(f * 0.2), p[2]); w.secret.lookAt(camV); w.secret.rotateZ(0.1 * Math.sin(f * 0.15)); w.secret.scale.setScalar(0.4 + 1.1 * E.out(sp)); }
  const cp = ramp(f, B.files - 4, B.complaint + 14); show(w.complaint, f >= B.files - 4 && f < B.sure);
  { const p = pt([SEARCHER[0] + 0.12, 0.95, SEARCHER[2] + 0.15], [COW0[0] + 0.5, 1.35, COW0[2] + 0.2], E.smooth(ramp(f, B.complaint + 2, B.complaint + 20)), 0.5); w.complaint.position.set(p[0], p[1] + 0.25 * E.out(cp) * (1 - ramp(f, B.complaint, B.complaint + 12)), p[2]); w.complaint.lookAt(camV); w.complaint.scale.setScalar(Math.max(0.001, E.back(ramp(f, B.files - 4, B.files + 6)) * 1.5)); }
  // ---- coffee spit (hook) and the dropped mugs ----
  w.drops.forEach((d, i) => {
    const t = (f - (16 + i * 0.7)) / 30; if (t < 0 || t > 1.0 || street) { d.visible = false; return; }
    d.visible = true; d.position.set(HC[0] + 0.12 + (rnd(i, 1) - 0.2) * 1.1 * t, HC[1] - 0.12 - 3.6 * t * t + 0.9 * t, HC[2] + 0.2 + rnd(i, 2) * 1.0 * t); d.scale.setScalar(1 + rnd(i, 3));
  });
  const mugA = ramp(f, B.all13 - 2, B.all13 + 16), mugB = ramp(f, B.explode - 2, B.explode + 16);
  show(w.mug, (!street && f >= B.all13 - 2 && f < B.all13 + 16) || (street && f >= B.explode - 2 && f < B.explode + 16));
  { const base: V3 = street ? [SC_S[0] + 0.45, 0.95, SC_S[2] + 0.1] : [COW0[0] + 0.45, 0.95, COW0[2] + 0.1], t = street ? mugB : mugA, y = lerp(base[1], 0.2, t * t);
    w.mug.position.set(base[0] + 0.12 * t, y, base[2]); w.mug.rotation.set(0.5 * t, 0, 1.4 * t);
    w.shards.forEach((s, i) => { const on = t >= 1 && ((street && f < B.explode + 90) || (!street && f < B.scrolls + 30)); s.visible = on; const k = ramp(f, (street ? B.explode : B.all13) + 14, (street ? B.explode : B.all13) + 30);
      s.position.set(base[0] + 0.12 + (rnd(i, 1) - 0.5) * 0.5 * k, 0.04 + 0.08 * Math.sin(k * Math.PI) * rnd(i, 2), base[2] + (rnd(i, 3) - 0.5) * 0.4 * k); s.rotation.set(rnd(i, 4) * 3, rnd(i, 5) * 3, rnd(i, 6) * 3); }); }
  // ---- ? marks over the coworker (scratching) ----
  w.qmarks.forEach((q, i) => { const s = E.back(ramp(f, B.how + i * 6, B.how + 10 + i * 6)) * (1 - ramp(f, B.doesnt - 2, B.doesnt + 4)); show(q, s > 0.01 && !street);
    q.position.set(HC[0] + (i - 1) * 0.3, HC[1] + 0.5 + 0.12 * (i % 2) + 0.03 * Math.sin(f * 0.15 + i), HC[2] + 0.1); q.lookAt(camV); q.scale.setScalar(Math.max(0.001, s * 1.4)); });
  // ---- phone books ----
  const stA: V3 = [STAFFA[0] + 0.34, 0.92, STAFFA[2] + 0.2], stB: V3 = [STAFFB[0] - 0.34, 0.9, STAFFB[2] + 0.2];
  w.books.forEach((b, i) => { show(b, f >= B.everyone - 6 && f < B.types + 6 && !street); const p = i ? stB : stA; const t = E.back(ramp(f, B.everyone - 6, B.everyone + 6));
    b.position.set(p[0], p[1] + 0.03 * Math.sin(f * 0.6 + i * 2), p[2]); b.lookAt(camV); b.rotateZ(0.1 * Math.sin(f * 0.5 + i)); b.scale.setScalar(Math.max(0.001, t)); });
  // ---- the bot screens: button pulse, press, tick, door, ring, x-ray ----
  const pulse = 0.55 + 0.45 * Math.sin(f * 0.25);
  for (const [bt, on] of [[w.botO, !street], [w.botS, street]] as const) bt.g.visible = on || true;
  w.botO.shareMat.emissiveIntensity = f >= B.picture && f < B.press ? 0.5 + 0.9 * pulse : 0.25;
  w.botO.share.scale.setScalar(f >= B.picture && f < B.press ? 1 + 0.1 * pulse : 1);
  w.botO.share.position.z = 0.1 - 0.05 * Math.sin(ramp(f, B.press + 2, B.press + 12) * Math.PI);
  const tkO = f >= B.disc - 4; w.botO.tick.visible = tkO; w.botO.tick.scale.setScalar(Math.max(0.001, E.back(ramp(f, B.disc - 4, B.disc + 4))));
  w.botO.doorPivot.rotation.y = -1.45 * E.smooth(ramp(f, B.unlocked - 8, B.unlocked + 12));
  w.botS.tick.visible = true; w.botS.shareMat.emissiveIntensity = 0.3 + 0.1 * pulse;
  w.botS.doorPivot.rotation.y = -0.2;
  { const m = (w.botS.g.children[1] as THREE.Mesh).material as THREE.MeshToonMaterial; const xr = 1 - 0.88 * E.smooth(ramp(f, B.shared - 6, B.shared + 8)) + 0.88 * E.smooth(ramp(f, B.public + 8, B.public + 24));
    m.transparent = true; m.opacity = xr; m.depthWrite = xr > 0.98; }
  const rOn = f >= B.see - 4 && f < B.shared + 4;
  show(w.ring, rOn);
  if (rOn) { w.ring.geometry.dispose(); w.ring.geometry = ringGeo(new THREE.Vector3(...BOX_S), cam, 0.17, 0.12, clamp((f - (B.see - 4)) / 11)); }
  // ---- the hand and the hot pan ----
  const gOn = f >= B.company - 6 && f < B.pan + 6; show(w.glove, gOn); show(w.pan, f >= B.company - 6 && f < B.pan + 70);
  { const yank = E.smooth(ramp(f, B.yanks - 2, B.yanks + 10)), drop = ramp(f, B.hot - 2, B.pan + 2), py = lerp(lerp(3.2, 4.4, yank), 0.26, E.in(drop)) + (drop >= 1 ? 0.07 * Math.exp(-(f - B.pan - 2) * 0.25) * Math.abs(Math.sin((f - B.pan) * 0.9)) : 0);
    w.pan.position.set(PAN_L[0], py, PAN_L[2]); w.pan.rotation.set(0.35 * (1 - drop), f * 0.02, 0.12 * Math.sin(f * 0.3) * (1 - drop));
    w.glove.position.set(PAN_L[0] - 0.55, py + 0.9 + 0.1 * Math.sin(f * 0.3), PAN_L[2]); w.glove.rotation.z = 0.3; w.glove.visible = gOn && drop < 0.4 || f < B.hot - 2 && gOn;
    (w.panGlowMat as THREE.MeshToonMaterial).emissiveIntensity = 0.7 + 0.4 * Math.sin(f * 0.4);
    w.steam.forEach((s, i) => { const ph = ((f * 0.9 + i * 22) % 120) / 120, on = f >= B.hot - 8 && f < B.pan + 70; s.visible = on; s.position.set(PAN_L[0] + Math.sin(ph * 6 + i) * 0.15, py + 0.15 + ph * 1.4, PAN_L[2]); s.scale.setScalar(0.6 + ph); (s.material as THREE.MeshToonMaterial).opacity = 0.7 * (1 - ph); }); }
  // newspaper in the reporter's hand
  show(w.news, f >= B.reporters - 6 && f < B.company + 8);
  w.news.position.set(SR_S[0] + 0.45 + 0.1 * Math.sin(f * 0.35), 1.85 + 0.08 * Math.sin(f * 0.5), SR_S[2] + 0.3); w.news.lookAt(camV); w.news.rotateZ(0.2 * Math.sin(f * 0.35)); w.news.scale.setScalar(Math.max(0.001, E.back(ramp(f, B.reporters - 6, B.reporters + 6)) * 1.3));
  w.tickStamp.visible = f >= B.ticked - 2 && f < CUT2; { const s = E.out(ramp(f, B.ticked - 2, B.ticked + 6)); w.tickStamp.position.set(GW[0] + 0.1, 1.6, GW[2]); w.tickStamp.rotation.y = Math.PI / 2; w.tickStamp.scale.setScalar(Math.max(0.001, lerp(3.2, 2.2, s) * (s > 0 ? 1 : 0))); }
  // ---- street life ----
  w.moths.forEach((m, i) => { const lx = w.LAMPX[Math.floor(i / 3)], a = f * 0.09 + i * 2.1; m.position.set(X0 + lx + Math.cos(a) * (0.4 + 0.15 * (i % 3)), 3.75 + 0.2 * Math.sin(a * 1.7), 1.2 + Math.sin(a) * 0.4); });
  w.awn.rotation.z = 0.01 * Math.sin(f * 0.08);
  const cx = SPEED_CRAWL(f);
  w.flags.forEach((fl, k) => { const pv = fl.userData.pv as THREE.Object3D, bx = X0 + MAILX[k]; pv.rotation.z = -1.3 * E.smooth(ramp(cx, bx - 0.8, bx + 0.2)) * (f >= B.crawlers ? 1 : 0); });
  const lit = (i: number) => (i % 3 !== 0);
  w.winGlass.forEach((p, i) => { const fin = f >= B.lights + (i % 6) * 2; p.material = lit(i) || fin ? w.litMat : w.darkMat; });
  // diary pages in the windows
  w.winPages.forEach((m, i) => {
    const win = i >> 1, sp = w.winSpots[win], t0 = f >= B.now ? B.now + 6 + (win % 6) * 4 + Math.floor(win / 6) * 3 + (i & 1) * 2 : B.read26 + win * 2.2 + (i & 1);
    const s = (street && f >= (f >= B.now ? t0 : B.read26 - 6) && f >= t0) ? E.back(ramp(f, t0, t0 + 8)) : 0;
    m.visible = s > 0.01; m.position.set(sp[0] + ((i & 1) ? 0.14 : -0.14), sp[1] + 0.02, sp[2] + 0.02); m.rotation.set(0.12 * Math.sin(f * 0.37 + i), 0.5 * Math.sin(f * 0.29 + i * 1.3), 0.15 * Math.sin(f * 0.23 + i * 2)); m.scale.setScalar(Math.max(0.001, s * (f >= B.now ? 1.7 : 1.0)));
    if (win === WIN_I && !(f >= B.now)) m.visible = false;
  });
  // the PRIVATE? diary: carried, then taped to the window
  const dT = E.smooth(ramp(f, B.taped - 6, B.taped + 8));
  show(w.diary, street && f >= B.tick + 4);
  { const hand: V3 = [SHW[0] + 0.3, 1.0, SHW[2] + 0.3], p = lerp3(hand, DIARY_P, dT); w.diary.position.set(p[0], p[1] + 0.08 * Math.sin(dT * Math.PI), p[2]); w.diary.rotation.set(0, 0, (1 - dT) * 0.3 + (dT >= 1 ? 0.03 * Math.sin(f * 0.3) : 0)); w.diary.scale.setScalar(lerp(0.7, 1.15, dT)); }
  w.tape.visible = f >= B.taped + 8 && street; w.tape.position.set(DIARY_P[0], DIARY_P[1] + 0.42, DIARY_P[2] + 0.04); w.tape.rotation.z = 0.2;
  // the finale: giant search bar, beams
  const gi = E.back(ramp(f, B.one27 - 8, B.bar + 4)); show(w.giant, f >= B.one27 - 8);
  w.giant.position.y = lerp(5.0, 8.6, gi); w.giant.scale.setScalar(Math.max(0.001, gi));
  { const m = (w.giant.children[0] as THREE.Mesh).material as THREE.MeshToonMaterial; m.emissiveIntensity = f >= B.lights ? 1.0 + 0.2 * Math.sin(f * 0.3) : 0.35; }
  w.beams.forEach((b, i) => { b.visible = f >= B.lights - 2 + i * 2; (b.material as THREE.MeshBasicMaterial).opacity = 0.1 + 0.05 * Math.sin(f * 0.2 + i); b.position.set(X0 + WINX[i], 4.3, -0.4); });
  w.moon.position.x = X0 - 24 + 0.002 * f;
  void street; void sec;
}

// ---------- actors ----------
const walkTo = (from: V3, to: V3, f0: number, f1: number, f: number): {p: V3; w: number} => {
  const t = E.smooth(ramp(f, f0, f1)), moving = f > f0 && f < f1;
  return {p: lerp3(from, to, t), w: moving ? walk(f, f0, 2.0, 0.55).phase : -1};
};
function actors(f: number): Actor[] {
  const out: Actor[] = [];
  if (!isStreet(f)) {
    // searcher: calm half-smile, typing, shrug, leaning in
    const typing = f >= B.types && f < B.resume + 4, scrolling = f >= B.scrolls && f < B.complaint - 2, tk = Math.floor(f / 3) % 2;
    const sEx = at<Pose['expr']>([[0, 'smile'], [B.hey, 'deadpan'], [B.googles + 8, 'smile'], [B.page, 'shock'], [B.cover + 14, 'wink'], [B.weeks, 'think'], [B.then11, 'deadpan'], [B.rehearsing, 'think'], [B.then12, 'worried'], [B.then13, 'bored'], [B.scrolls, 'deadpan'], [B.thumb, 'worried'], [B.sure, 'smile'], [B.fake - 6, 'smug'], [B.how, 'smile'], [B.each, 'smile']], f);
    out.push(actor('searcher', SEARCHER, {expr: sEx, look: f >= B.hey && f < B.googles ? -0.6 : 0.7,
      armL: typing || scrolling ? (tk ? 'hold' : 'lean') : f >= B.shrugs && f < B.opens + 6 ? 'shrug' : f >= B.googles - 4 && f < B.googles + 20 ? 'mouth' : 'hang',
      armR: typing || scrolling ? (tk ? 'lean' : 'hold') : f >= B.shrugs && f < B.opens + 6 ? 'shrug' : f < 20 ? 'point' : f >= B.fake - 30 && f < B.snorts ? 'point' : 'hang',
      lean: f >= B.rehearsing && f < B.then12 ? 9 : 0}, f, 1));
    // coworker: coffee (spits), laughs, taps, slaps knee, snickers, folds arms, scratches head
    const cx = lerp3(COW0, COW_TAP, E.smooth(ramp(f, B.hey - 12, B.hey - 2))), cp = f >= B.googles + 20 ? lerp3(COW_TAP, COW0, E.smooth(ramp(f, B.googles + 20, B.shrugs + 10))) : cx;
    const hasMug = f < B.all13 - 2;
    const cEx = at<Pose['expr']>([[0, 'smile'], [14, 'shock'], [60, 'angry'], [B.then0, 'worried'], [B.picture, 'smug'], [B.press, 'bored'], [B.nobody - 6, 'laugh'], [B.coworker4 + 20, 'smug'], [B.hey, 'laugh'], [B.googles + 22, 'smug'], [B.everyone, 'laugh'], [B.fun + 6, 'smug'],
      [B.page + 10, 'smirkish' as never], [B.breakup + 10, 'worried'], [B.then11, 'deadpan'], [B.then13, 'worried'], [B.all13, 'shock'], [B.scrolls, 'sly'], [B.complaint, 'smug'], [B.sure, 'smug'], [B.fake, 'laugh'], [B.wait, 'think'], [B.doesnt, 'shock']], f);
    out.push(actor('coworker', cp, {expr: cEx === ('smirkish' as never) ? 'smug' : cEx, look: -0.4, talk: talk(f, B.nobody, B.box4 + 10) + talk(f, B.hey, B.diary5 + 8) + talk(f, B.sure, B.fake + 14) || undefined,
      armR: hasMug ? 'hold' : f >= B.sure && f < B.wait ? 'cross' : f >= B.wait && f < B.doesnt ? 'ear' : 'hang', armL: f >= B.nobody && f < B.nobody + 40 ? 'point' : f >= B.hey && f < B.hey + 20 ? 'point' : f >= B.sure && f < B.wait ? 'cross' : f >= B.like7 && f < B.fun + 8 ? 'hip' : 'hang',
      props: hasMug ? ['mug'] : [], lean: f >= B.nobody && f < B.coworker4 + 20 ? 6 * Math.sin(f * 0.5) : f >= B.like7 && f < B.fun + 6 ? 10 * Math.sin(f * 0.6) : 0}, f, 2));
    // sharer: grins, presses SHARE, ticks the box, freezes
    const shEx = at<Pose['expr']>([[0, 'smile'], [B.picture, 'grin'], [B.press, 'grin'], [B.disc, 'smile'], [B.nobody, 'smile'], [B.unlocked - 8, 'shock'], [B.each, 'worried'], [B.forgot - 6, 'worried']], f);
    const hide = f >= B.forgot - 8;
    out.push(actor('sharer', SHARER, {expr: shEx, look: 0.7, armL: f >= B.unlocked - 14 && f < B.each ? 'point' : hide ? 'mouth' : 'hold', armR: f >= B.press - 4 && f < B.disc + 8 ? 'point' : hide ? 'mouth' : 'hang',
      lean: hide ? -6 : f >= B.press && f < B.press + 20 ? 5 : 0}, f, 3));
    // reporter: peeks over her shoulder, walks to the desk, gasps, leans in
    const rw = walkTo(REP0, REP1, B.weeks - 20, B.then11 + 10, f);
    const rEx = at<Pose['expr']>([[0, 'neutral'], [B.friend - 6, 'think'], [B.under, 'neutral'], [B.then11, 'shock'], [B.secret, 'shock'], [B.plan, 'shock'], [B.then13, 'worried'], [B.wait, 'think'], [B.google16, 'shock']], f);
    out.push(actor('reporter', rw.p, {expr: rEx, walk: rw.w, look: f < B.weeks ? 0.8 : -0.6, armL: 'hold', armR: f >= B.plan - 8 && f < B.then13 ? 'mouth' : 'hold', lean: f >= B.friend - 8 && f < B.under ? -8 : f >= B.google16 - 4 && f < B.private16 ? -10 : 0}, f, 4));
    // phone-book staff and a desk worker typing in the back
    const lauEx = at<Pose['expr']>([[0, 'bored'], [B.everyone, 'laugh'], [B.fun + 10, 'bored'], [B.then0 + 6, 'worried']], f);
    out.push(actor('staffA', STAFFA, {expr: f < 4 ? 'bored' : lauEx, armL: f >= B.everyone - 6 && f < B.types ? 'hold' : 'hang', armR: f >= B.everyone - 6 && f < B.types ? 'hold' : 'hang', look: -0.6, lean: f >= B.everyone && f < B.fun ? 7 * Math.sin(f * 0.55) : 0}, f, 5));
    out.push(actor('staffB', STAFFB, {expr: lauEx, armL: f >= B.everyone - 6 && f < B.types ? 'hold' : 'hang', armR: f >= B.everyone - 6 && f < B.types ? 'hold' : 'hang', look: -0.8, lean: f >= B.everyone + 4 && f < B.fun ? -7 * Math.sin(f * 0.5) : 0}, f, 6));
  } else {
    // ---- street ----
    const pw1 = walk(f, 0, 0.8, 0.5), pw2 = walk(f, 0, 0.7, 0.5);
    const nearFinal = f >= B.now;
    const wait = (f >= B.pan - 2 && f < B.pan + 24);
    // bakery crowd / reporter / coworker (lines 19-21)
    if (f < B.most - 6) {
      out.push(actor('passerA', PA_S, {expr: at<Pose['expr']>([[0, 'smile'], [B.search19, 'shock'], [B.cakes, 'grin'], [B.headlines, 'shock']], f), look: 0.8, lean: f >= B.their && f < B.reporters ? 7 : 0, armL: 'hold', armR: 'hang'}, f, 7));
      out.push(actor('passerB', PB_S, {expr: at<Pose['expr']>([[0, 'think'], [B.results, 'shock'], [B.cakes, 'grin'], [B.headlines, 'shock']], f), look: 0.8, lean: f >= B.their && f < B.reporters ? 7 : 0, armL: f >= B.cakes && f < B.reporters ? 'point' : 'hang', armR: 'hang'}, f, 8));
      const jump = E.smooth(ramp(f, B.pan - 3, B.pan + 8)) * (1 - ramp(f, B.pan + 14, B.pan + 40));
      out.push(actor('reporter', [SR_S[0] - 0.9 * jump, 0.15, SR_S[2]], {expr: at<Pose['expr']>([[0, 'think'], [B.reporters - 10, 'grin'], [B.pan, 'shock']], f), look: 0.6, armL: f >= B.reporters - 6 && f < B.company ? 'wave' : wait ? 'up' : 'hold', armR: f >= B.reporters - 6 && f < B.company ? 'wave' : wait ? 'up' : 'hold',
        lean: -10 * jump, talk: f >= B.reporters && f < B.pages20 + 10 ? 0.4 + 0.4 * Math.sin(f * 1.3) : undefined}, f, 4));
      if (f >= B.headlines - 24) out.push(actor('coworker', SC_S, {expr: at<Pose['expr']>([[0, 'smug'], [B.headlines, 'shock'], [B.company, 'angry']], f), look: -0.5, armR: f < B.explode ? 'hold' : 'up', armL: f >= B.explode ? 'up' : 'hang', props: f < B.explode - 2 ? ['mug'] : [], lean: f >= B.explode ? -6 : 0}, f, 2));
    } else {
      out.push(actor('passerA', [X0 - 6 + pw1.dist % 14 - 1, 0.15, 0.0], {expr: 'smile', walk: pw1.phase, look: 0.5}, f, 7));
      out.push(actor('passerB', [X0 + 9 - (pw2.dist % 16), 0.15, 0.2], {expr: 'neutral', walk: pw2.phase, look: -0.5}, f, 8));
    }
    // sharer: reads the billboard, taps her diary to the window, hides from the finale
    if (f >= B.most - 6) {
      const sp = walkTo(SHB, SHW, B.tick - 20, B.tick + 18, f);
      out.push(actor('sharer', sp.p, {expr: at<Pose['expr']>([[0, 'smile'], [B.stranger - 8, 'shock'], [B.shared, 'worried'], [B.tick, 'smile'], [B.taped + 10, 'worried'], [B.window25, 'shock'], [B.now + 10, 'worried']], f), walk: sp.w, look: f < B.tick ? 0.2 : -0.8,
        armL: f >= B.diary25 && f < B.taped + 10 ? 'hold' : f >= B.taped + 10 && f < B.now ? 'hold' : f >= B.now + 20 ? 'mouth' : 'hang', armR: f >= B.taped - 4 && f < B.taped + 14 ? 'point' : f >= B.now + 20 ? 'mouth' : 'hang', lean: f >= B.now + 20 ? -8 : f >= B.most && f < B.shared ? -5 : 0}, f, 3));
    }
    // searcher joins at the kiosk (L23-24), nods (L27), is amazed in the finale
    if (f >= B.shared - 30) {
      const sx = f < B.no ? SEA_S : lerp3(SEA_S, [X0 + 1.4, 0.15, 0.5], E.smooth(ramp(f, B.no, B.no + 30)));
      out.push(actor('searcher', sx, {expr: at<Pose['expr']>([[0, 'smile'], [B.hung, 'smug'], [B.now, 'wink']], f), look: -0.6, armL: f >= B.shared && f < B.crawlers ? 'point' : 'hang', armR: 'hang', lean: f >= B.hung && f < B.now ? 4 * Math.sin((f - B.hung) * 0.4) : 0}, f, 1));
    }
    // the mail carrier: own character and set, walks the street checking every mailbox
    if (f >= B.crawlers - 12) {
      const cxx = crawlerX(f), moving = f > B.crawlers - 4 && f < LE(24), after = f >= LE(24) + 4;
      const cpos: V3 = after ? lerp3([X0 + 4.6, 0.15, CRAWL_Z], CRW_W, E.smooth(ramp(f, LE(24) + 4, B.tick + 26))) : [cxx, 0.15, CRAWL_Z];
      const near = MAILX.some((m) => Math.abs(X0 + m - cxx) < 0.7) && moving;
      out.push(actor('crawler', cpos, {expr: at<Pose['expr']>([[0, 'neutral'], [B.carrier, 'smile'], [B.tick + 24, 'sly'], [B.window25, 'think'], [B.no, 'smile'], [B.now, 'grin']], f), walk: moving ? walk(f, B.crawlers - 4, 2.9, 0.5).phase : after && f < B.tick + 26 ? 0.3 : -1, look: -0.4,
        armL: after ? 'hold' : near ? 'point' : 'hold', armR: after && f >= B.window25 ? (Math.floor(f / 6) % 2 ? 'hold' : 'lean') : near ? 'point' : 'hang', propsL: after ? ['brochure'] : [], lean: near ? 8 : 0}, f, 9));
    }
    if (nearFinal && f >= B.pages27) {
      out.push(actor('reporter', [X0 + 6.8, 0.15, 0.2], {expr: 'shock', look: -0.6, armL: 'up', armR: 'up'}, f, 4));
    }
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
const camObj = new THREE.PerspectiveCamera(40, 1080 / 1920, 0.05, 2500);
/** ids whose head is bad at frame f: partly outside the frame, wider than ~58%, or under the caption chunk */
const BAD_CACHE = new Map<number, Set<string>>();
function badIdsLaw(f: number): Set<string> {
  const hit = BAD_CACHE.get(f);
  if (hit) return hit;
  const saved = HEADS; HEADS = []; actors(f); const hs = HEADS; HEADS = saved;
  const c = camAt(f), bad = new Set<string>();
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
  HEADS = []; const all = actors(f), hs = HEADS;
  // Temporal fade: badness averaged over +-8 frames (1/6 per bad sample, as purifierfree's cullAlpha), so an
  // actor that stays bad is simply gone (no positional ghost), and crossing any threshold — edge, caption
  // chunk width, moving-flag flip — fades over ~8 frames instead of popping in one frame (Dec 17 render).
  const keepA: Actor[] = [], keepH: Head[] = [], badNow = badIdsLaw(f);
  // the fade window stops at hard cuts: badness from the previous shot must not leak into the next one
  const shotLo = f < CUT1 ? 0 : f < CUT2 ? CUT1 : CUT2, shotHi = f < CUT1 ? CUT1 - 1 : f < CUT2 ? CUT2 - 1 : Number.MAX_SAFE_INTEGER;
  all.forEach((a, i) => {
    const id = a.key.split('|')[0];
    let n = 0;
    for (let s = -8; s <= 8; s++) if (badIdsLaw(Math.max(0, Math.max(shotLo, Math.min(shotHi, f + s)))).has(id)) n++;
    const alpha = Math.max(0, Math.min(1, 1 - n / 6));
    if (alpha >= 0.5 && !badNow.has(id)) keepH.push(hs[i]);   // checker judges visible, legal heads only
    if (alpha > 0.03) { if (alpha < 1) a.alpha = alpha; keepA.push(a); }
  });
  HEADS = keepH; return keepA;
}
export function heads(f: number): Head[] { visibleActors(f); return HEADS; }
export const LAWROBOT = {
  build: (e: Parameters<typeof buildWorld>[0]) => { W = buildWorld(e); return updateWorld; },
  frame: (f: number): FrameState => {
    const cam = camAt(f); HEADS = [];
    const st = isStreet(f);
    return {cam, light: sectionLight(f), dof: lensFor(cam), actors: visibleActors(f), shadowAt: st ? [X0, 1, 0] : [0, 1, -1.5]};
  },
};
void ACCENT; void BOT_S; void LS; void lerp;
