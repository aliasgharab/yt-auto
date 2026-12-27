// "cillies": German radio operators picked their sweethearts' names as message keys, and Hut Six at Bletchley Park noticed.
// Every beat is timed from the narration's word timings (public/voice/cillies.words.json): actions land 0-3 frames
// before their word, so a re-voiced script re-flows the whole Short.
//
// ACTION TIMELINE (word -> story action | reactor | FX | living background | foreground parallax | camera)
//  0  "operators had one rule: pick three random letters" -> operator taps keys, heart note pops up | photo on the pole glows | hearts float | lantern flicker, moths | sign post + crates near lens | push_in (hook sign RANDOM KEYS? NOPE in frame 0)
//  1  "You see, each message began with a key. sent it twice" -> six keys C I L C I L go down, doubled lamps light | - | sparks | lantern, moths | lantern pole | follow_object
//  2  "In Hut Six ... pile of nonsense" -> clerk lifts the stack | extras groan | slips flutter | bulbs sway, flies, tea steam | hanging door frame | push_through (paper wipe from the tent)
//  3  "Hey, genius ... unbreakable machine" -> mocker leans, puffs the pipe | extras snicker | pipe smoke | typewriters clack | desk edge | push_in
//  4  "Badly. But look, C, I, L. Again." -> clerk points to the CIL slip | mocker rolls his eyes | - | steam, clock | desk lamp | push_in
//  5  "Weeks later ... desk after desk" -> slips fly in and pile up on four desks | extras hold up matching slips | slips fall | sun creeps in the window | pendant lamps | orbit
//  6  "another operator types Q, W, E ... top row" -> finger slides along the top key row (tent) | - | sparks | moths | lantern | follow_object
//  7  "one night, a whole row begins A, A, A" -> AAA slips slap the table | mocker drops his pipe | sparks, smoke | typewriters | desk | speed_whip
//  8  "soldiers guard Europe's secret with girlfriends' names" -> clerk shakes his head at a heart doodle | mocker laughs | hearts | clock | desk | pull_back_reveal
//  9  "Wait, how does a girlfriend's name break a machine?" -> mocker scratches his head | extras lean in | - | steam | lamp | push_in
// 10  "guess the key. test it against the doubled letters" -> clerk writes the guess under the six letters | extras crowd | pencil sparks | bulbs | desk | push_in
// 11  "It fits. The pattern clicks like a lock." -> padlock springs open | mocker's jaw drops | sparks | flies | slips | hard_cut
// 12  "Another guess fits. Then a third. By breakfast ... setting" -> clerk pins a card of rotor positions | sun rises in the window | sparks | trees sway | board | tilt_up_reveal
// 13  "Somebody hands over tea. Tell Cillie thank you." -> supervisor pours tea, trolley TEA 3D | everyone raises a cup | steam | bulbs | trolley | orbit
// 14  "You see, a doubled key is a fingerprint. Letters one and four" -> red ring on the CC slip, cells one and four glow | - | sparks | x-ray light | table | xray_dive
// 15  "A truly random key gives you nothing to grab. A lazy key tells you what to try." -> ball slides off, mug is grabbed | thief grins | - | birds, smoke, ripples | flowers | push_in
// 16  "It's a bike lock set to one, two, three, four. Thieves ... just try it." -> dials spin to 1234, shackle opens | bike wobbles free | sparks | bikes ride by | rack | moving_dissolve
// 17  "Each right guess reveals how the machine is wired ... opens every message" -> rotors turn, matching cards drop | observers | sparks | clock | cutaway wires | xray_dive
// 18  "Germany spent a fortune ... operator's love life" -> operator sighs over the photo | lantern flickers | hearts | moths | pole | pull_back_reveal
// 19  "the lonely ones never change. Same name, every night." -> operator types C I L again | moth circles the lantern | sparks | lantern | pole | push_in
// 20  "Hand me the next one. Is it Cillie again?" -> mocker holds out a hand | clerk nods | - | bulbs | desk | follow_object
// 21  "Always. Fine, test it." -> clerk slides the slip across | mocker grins | sparks | typewriters | desk | push_in
// 22  "In Hut Six, a clerk pins up another slip. C, I, L." -> clerk pins the slip with a thud | extras watch | sparks, kick | clock | board | push_in
// 23  "The whole wall is covered in sweethearts." -> wall board fills with CIL slips and hearts | extras laugh | hearts | slips flutter | board edge | pull_back_reveal
import * as THREE from 'three';
import {Actor, FrameState, Light} from '../../toon/engine';
import {arm, drawToon, Outfit, Pose, poseKey} from '../../toon/cast';
import {aim, at, blinkAt, Cam, camFromKeys, CamKey, clamp, E, EaseName, idle, lerp, lerp3, ramp, talk, V3, walk} from '../../toon/motion';
import {LIGHTS} from '../../toon/lights';
import {buildWorld, HUT, PARK, SlipKind, TENT, TOP, WALL, World, XRAY} from './world';
import wordsJson from '../../../public/voice/cillies.words.json';
import voiceJson from '../../../public/voice/cillies.json';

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

// ---------- cast ----------
const CAST: Record<string, Outfit> = {
  clerk: {shirt: '#4f9a5a', shirt2: '#efe3c4', pattern: 'cardigan', pants: '#4a4a5c', glasses: true, round: true, hair: 'side', hairCol: '#6b4a32'},
  mocker: {shirt: '#8a5e36', shirt2: '#c8a070', tie: '#c4382c', pants: '#3a3238', moustache: true, hair: 'comb', hairCol: '#3a2a20', size: 'big'},
  operator: {shirt: '#6f8499', pants: '#4b5a6c', headphones: '#2a2a32', hair: 'tuft', hairCol: '#c8a060', slim: true, hat: 'none'},
  supervisor: {shirt: '#e8b830', shirt2: '#f6e8b8', pattern: 'apron', pants: '#d9a62a', hair: 'curly', hairCol: '#b6b2bc', earrings: '#f4f0e6', round: true},
  exA: {shirt: '#7a4fc2', shirt2: '#d8c8f0', pattern: 'stripes', pants: '#46465a', hair: 'tuft', hairCol: '#2a2020', glasses: true},
  exB: {shirt: '#2a3a6a', shirt2: '#9aa8d8', pattern: 'stripes', pants: '#46465a', hair: 'side', hairCol: '#8a5a32', slim: true},
  thief: {shirt: '#2a2a38', shirt2: '#f4f0e6', pattern: 'stripes', pants: '#3a3640', hat: 'flat', hatCol: '#5a4030', hairCol: '#2a2020'},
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
const aimAt = (id: string, p: V3, o: Parameters<typeof aim>[1]) => aim(headAt(p, id), {r: headOf(CAST[id].size).r, ...o});

// ---------- places ----------
const off = (o: V3) => (x: number, y: number, z: number): V3 => [o[0] + x, o[1] + y, o[2] + z];
const h = off(HUT), t = off(TENT), pk = off(PARK), wl = off(WALL), xr = off(XRAY);
const OPP = t(-0.6, 0, -2.75);
const EXP: V3[] = [h(-3.6, 0, -2.95), h(-1.2, 0, -2.95), h(1.2, 0, -2.95), h(3.6, 0, -2.95)];
const EXID = ['exA', 'exB', 'exA', 'exB'];
const C0 = h(0.3, 0, -1.05), C1 = h(0.0, 0, -2.55), MO = h(1.95, 0, -1.2), SUP0 = h(-2.25, 0, 0.45), TROL = h(-1.3, 0, 0.55);
const SLIPP = h(1.0, TOP + 0.45, -1.95);                     // the big CIL CIL slip, lifted above desk three
const TH0 = pk(-0.4, 0, -0.35), TH1 = pk(-1.95, 0, -0.2);
const PT = pk(-0.4, 0, 0.6);                                  // the stone table
const LOCKP = pk(-2.72, 0.4, -1.12);
const CW = wl(2.1, 0, -3.3), MW = wl(-1.9, 0, -2.5), EW: V3[] = [wl(-3.2, 0, -3.3), wl(-0.9, 0, -3.3), wl(0.7, 0, -3.3)];
const XC = xr(-1.9, 0, 0.9), XM = xr(2.0, 0, 0.6), XE = xr(3.0, 0, -0.3);
const WALLPIN = wl(2.3, 2.1, -4.17);

// ---------- the beats ----------
export const B = {
  pick: cue(0, 'pick'), picked: cue(0, 'picked'), they: cue(0, 'they'), sweet: cue(0, 'sweethearts'), message0: cue(0, 'message'),
  you1: cue(1, 'you'), operator1: cue(1, 'operator'), twice: cue(1, 'twice'), just1: cue(1, 'just'),
  bletch: cue(2, 'bletchley'), codeb: cue(2, 'codebreakers'), stare: cue(2, 'stare'), pile: cue(2, 'pile'),
  hey: cue(3, 'hey'), genius: cue(3, 'genius'), unbr: cue(3, 'unbreakable'), mach3: cue(3, 'machine'),
  badly: cue(4, 'badly'), look: cue(4, 'look'), c4: cue(4, 'c'), i4: cue(4, 'i'), l4: cue(4, 'l', 1), again4: cue(4, 'again'),
  weeks: cue(5, 'weeks'), same5: cue(5, 'same'), desk1: cue(5, 'desk'), desk2: cue(5, 'desk', 1),
  then6: cue(6, 'then'), types: cue(6, 'types'), q6: cue(6, 'q'), w6: cue(6, 'w'), e6: cue(6, 'e'), straight: cue(6, 'straight'), row6: cue(6, 'row'),
  night7: cue(7, 'night'), begins: cue(7, 'begins'), a1: cue(7, 'a', 1), a2: cue(7, 'a', 2), a3: cue(7, 'a', 3),
  soldiers: cue(8, 'soldiers'), europe: cue(8, 'europe'), girl8: cue(8, 'girlfriends'),
  wait: cue(9, 'wait'), girl9: cue(9, 'girlfriend'), break9: cue(9, 'break'),
  cb10: cue(10, 'codebreakers'), guess10: cue(10, 'guess'), test10: cue(10, 'test'), doubled10: cue(10, 'doubled'),
  fits: cue(11, 'fits'), pattern: cue(11, 'pattern'), clicks: cue(11, 'clicks'), lock11: cue(11, 'lock'),
  another: cue(12, 'another'), third: cue(12, 'third'), breakfast: cue(12, 'breakfast'), hold: cue(12, 'hold'), setting: cue(12, 'setting'),
  somebody: cue(13, 'somebody'), tea: cue(13, 'tea'), tell: cue(13, 'tell'), cillie13: cue(13, 'cillie'), thank: cue(13, 'thank'),
  you14: cue(14, 'you'), doubled14: cue(14, 'doubled'), finger: cue(14, 'fingerprint'), letters14: cue(14, 'letters'), four14: cue(14, 'four'), secret14: cue(14, 'secret'),
  truly: cue(15, 'truly'), nothing: cue(15, 'nothing'), grab: cue(15, 'grab'), lazy: cue(15, 'lazy'), tells: cue(15, 'tells'), try15: cue(15, 'try'),
  bike: cue(16, 'bike'), one16: cue(16, 'one'), two16: cue(16, 'two'), three16: cue(16, 'three'), four16: cue(16, 'four'), thieves: cue(16, 'thieves'), pick16: cue(16, 'pick'), they16: cue(16, 'they'), try16: cue(16, 'try'),
  each: cue(17, 'each'), guess17: cue(17, 'guess'), reveals: cue(17, 'reveals'), wired: cue(17, 'wired'), opens: cue(17, 'opens'), message17: cue(17, 'message'),
  germany: cue(18, 'germany'), fortune: cue(18, 'fortune'), weak: cue(18, 'weak'), love: cue(18, 'love'),
  lonely: cue(19, 'lonely'), change: cue(19, 'change'), same19: cue(19, 'same'), name19: cue(19, 'name'), night19: cue(19, 'night'),
  hand: cue(20, 'hand'), next: cue(20, 'next'), cillie20: cue(20, 'cillie'), again20: cue(20, 'again'),
  always: cue(21, 'always'), fine: cue(21, 'fine'), test21: cue(21, 'test'),
  in22: cue(22, 'in'), clerk22: cue(22, 'clerk'), pins: cue(22, 'pins'), slip22: cue(22, 'slip'), three22: cue(22, 'three'), c22: cue(22, 'c', 1), i22: cue(22, 'i', 1), l22: cue(22, 'l', 1),
  whole: cue(23, 'whole'), wall: cue(23, 'wall'), covered: cue(23, 'covered'), sweet23: cue(23, 'sweethearts'),
};
type Sec = 'tent' | 'hut' | 'park' | 'xray' | 'wall';
const SEG: [number, Sec][] = [[0, 'tent'], [LS(2), 'hut'], [LS(6), 'tent'], [LS(7), 'hut'], [LS(15), 'park'], [LS(17), 'xray'], [LS(18), 'tent'], [LS(20), 'hut'], [LS(22), 'wall']];
const sectionAt = (f: number): Sec => { let s: Sec = 'tent'; for (const [k, v] of SEG) if (f >= k) s = v; return s; };
const WIPES = SEG.slice(1).map(([k]) => k);                   // paper-sheet wipes cover every set change
const HARDCUT = B.fits;                                      // the only hard cut (on a word onset)
const DIVE0 = B.you14 - 2;

// ---------- camera ----------
type Shot = {f: number; pos: V3; look: V3; fov: number; roll?: number; move?: number; ease?: EaseName; path?: V3[]; cut?: boolean;
  drift?: {pos?: V3; look?: V3; fov?: number; roll?: number; orbit?: number}};
const orbitAbout = (pos: V3, look: V3, deg: number): V3 => {
  const a = (deg * Math.PI) / 180, x = pos[0] - look[0], z = pos[2] - look[2];
  return [look[0] + x * Math.cos(a) + z * Math.sin(a), pos[1], look[2] - x * Math.sin(a) + z * Math.cos(a)];
};
const add3 = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const towards = (a: V3, b: V3, k: number): V3 => lerp3(a, b, k);
const mac = (pos: V3, look: V3, fov: number, roll = 0) => ({pos, look, fov, roll});     // an object macro: explicit camera
const SH: Shot[] = [
  // ---- tent: the hook ----
  {f: 0, ...aimAt('operator', OPP, {X: 770, Y: 820, R: 100, fov: 42, az: 20, el: 4, roll: -3}), move: 0},
  {f: 2, ...aimAt('operator', OPP, {X: 400, Y: 760, R: 150, fov: 40, az: 14, el: 3, roll: 2}), move: 18, drift: {pos: [0.1, 0, -0.2]}},
  {f: B.pick - 4, ...mac(t(-0.1, 1.5, -0.1), t(-0.5, 0.85, -1.75), 36, 3), move: 12, drift: {roll: -2}},
  {f: B.they - 4, ...aimAt('operator', OPP, {X: 540, Y: 740, R: 200, fov: 38, az: -12, el: 0, roll: -2}), move: 11, drift: {pos: [-0.08, 0, -0.12]}},
  {f: B.sweet - 6, ...mac(t(1.1, 1.75, 0.3), t(2.5, 1.55, -1.38), 34, -3), move: 11, drift: {pos: [0.04, 0.02, -0.1], roll: 2}},
  // ---- tent: the key, sent twice ----
  {f: LS(1) - 2, ...aimAt('operator', OPP, {X: 600, Y: 880, R: 110, fov: 44, az: -26, el: 6, roll: 2}), move: 12, drift: {pos: [0.2, 0, -0.2]}},
  {f: B.operator1 - 4, ...mac(t(-1.0, 1.3, 0.1), t(-0.6, 0.82, -1.65), 34, -2), move: 12, drift: {pos: [0.12, 0.02, -0.06], roll: 2}},
  {f: B.twice - 5, ...mac(t(-0.1, 1.45, -0.1), t(-0.6, 0.9, -1.8), 32, 3), move: 10, drift: {pos: [-0.1, 0.02, -0.05], roll: -2}},
  // ---- hut: Hut Six ----
  {f: LS(2), cut: true, ...mac(h(1.6, 2.6, 0.9), h(4.9, 2.7, 1.0), 40, -2), move: 0, drift: {pos: [0.5, 0, 0.1]}},
  {f: B.bletch - 3, ...aimAt('exB', EXP[1], {X: 540, Y: 800, R: 120, fov: 44, az: 6, el: 3, roll: 2}), move: 12, drift: {pos: [0.1, 0, -0.3], roll: -2}},
  {f: B.codeb - 4, ...aimAt('clerk', C0, {X: 520, Y: 800, R: 150, fov: 40, az: -10, el: 2, roll: -2}), move: 12, drift: {pos: [0.1, 0, -0.2], roll: 2}},
  {f: B.pile - 5, ...mac(h(-0.6, 1.5, 0.9), h(0.3, 1.0, -1.0), 38, 3), move: 11, drift: {pos: [0.1, 0, -0.1]}},
  // ---- mockery ----
  {f: B.hey - 4, ...aimAt('mocker', MO, {X: 500, Y: 800, R: 190, fov: 38, az: -18, el: 1, roll: 3}), move: 12, drift: {pos: [0.1, 0, -0.15]}},
  {f: B.unbr - 3, ...aimAt('exA', EXP[2], {X: 560, Y: 840, R: 150, fov: 40, az: -10, el: 2, roll: -2}), move: 11, drift: {pos: [-0.1, 0, -0.2], roll: 2}},
  {f: B.mach3 - 3, ...aimAt('clerk', C0, {X: 540, Y: 780, R: 200, fov: 38, az: 14, el: 0, roll: -2}), move: 10, drift: {pos: [0.05, 0, -0.12]}},
  {f: B.badly - 3, ...aimAt('clerk', C0, {X: 420, Y: 800, R: 170, fov: 40, az: -14, el: 3, roll: 2}), move: 10, drift: {pos: [0.06, 0, -0.12], roll: -2}},
  {f: B.look - 3, ...aimAt('clerk', C0, {X: 360, Y: 760, R: 150, fov: 42, az: 8, el: 0, roll: -3}), move: 10, drift: {pos: [0.1, 0, -0.15], roll: 2}},
  {f: B.c4 - 5, ...mac(h(1.4, 1.8, 0.9), h(0.75, 1.3, -0.9), 32, 2), move: 10, drift: {pos: [-0.1, 0, -0.1], roll: -2}},
  {f: B.again4 - 2, ...aimAt('mocker', MO, {X: 540, Y: 820, R: 200, fov: 38, az: 10, el: 2, roll: 3}), move: 10, drift: {pos: [0.05, 0, -0.15]}},
  // ---- escalation: desks fill ----
  {f: B.weeks - 3, ...aimAt('exA', EXP[2], {X: 540, Y: 900, R: 64, fov: 48, az: 0, el: 8, roll: -2}), move: 13, drift: {pos: [0.3, 0.1, -0.3], roll: 2}},
  {f: B.same5 - 5, ...mac(h(-1.5, 1.6, 1.4), h(-0.8, 1.05, -2.1), 40, 3), move: 11, drift: {pos: [0.3, 0, -0.1], roll: -2}},
  {f: B.desk1 - 4, ...aimAt('exB', EXP[1], {X: 540, Y: 800, R: 170, fov: 40, az: -16, el: 2, roll: -2}), move: 11, drift: {pos: [0.1, 0, -0.2], roll: 2}},
  // ---- tent: QWE ----
  {f: LS(6), cut: true, ...aimAt('operator', OPP, {X: 500, Y: 800, R: 150, fov: 40, az: 18, el: 3, roll: 2}), move: 0, drift: {pos: [-0.1, 0, -0.2], roll: -2}},
  {f: B.types - 4, ...mac(t(-1.3, 1.2, 0.1), t(-0.9, 0.82, -1.65), 34, -3), move: 10, drift: {pos: [0.15, 0.02, -0.05], roll: 3}},
  {f: B.straight - 5, ...mac(t(-1.2, 1.35, 0.0), t(-0.55, 0.82, -1.65), 30, 2), move: 10, drift: {pos: [0.45, 0, -0.05], roll: -2}},
  // ---- hut: AAA ----
  {f: LS(7), cut: true, ...aimAt('mocker', MO, {X: 600, Y: 820, R: 120, fov: 44, az: -20, el: 3, roll: -2}), move: 0, drift: {pos: [0.1, 0, -0.2], roll: 2}},
  {f: B.begins - 5, ...mac(h(1.2, 2.0, 0.2), h(1.2, 0.95, -2.1), 44, 3), move: 11, drift: {pos: [0.2, 0, -0.05], roll: -2}},
  {f: B.a3 - 4, ...aimAt('mocker', MO, {X: 500, Y: 780, R: 200, fov: 38, az: -8, el: 0, roll: 2}), move: 10, drift: {pos: [0.05, 0, -0.1]}},
  // ---- girlfriends ----
  {f: B.soldiers - 6, ...mac(h(0.9, 1.5, 0.7), h(0.45, 1.25, -1.0), 30, -3), move: 12, drift: {pos: [0.1, 0.1, 0.6], roll: 2}},
  {f: B.europe - 3, ...aimAt('clerk', C0, {X: 540, Y: 880, R: 90, fov: 46, az: 10, el: 4, roll: 2}), move: 12, drift: {pos: [-0.2, 0, -0.3], roll: -2}},
  {f: B.girl8 - 4, ...aimAt('mocker', MO, {X: 560, Y: 790, R: 205, fov: 38, az: 18, el: 0, roll: -3}), move: 10, drift: {pos: [-0.05, 0, -0.12], roll: 2}},
  {f: B.wait - 2, ...aimAt('mocker', MO, {X: 470, Y: 760, R: 215, fov: 38, az: -22, el: -2, roll: 3}), move: 10, drift: {pos: [0.08, 0, -0.1], roll: -2}},
  {f: B.girl9 - 4, ...aimAt('exB', EXP[1], {X: 600, Y: 800, R: 130, fov: 42, az: 12, el: 3, roll: -2}), move: 11, drift: {pos: [0.1, 0, -0.25], roll: 2}},
  // ---- twist: the guess ----
  {f: B.cb10 - 3, ...aimAt('clerk', C0, {X: 540, Y: 820, R: 150, fov: 40, az: 22, el: 2, roll: 2}), move: 11, drift: {pos: [-0.15, 0, -0.2], roll: -2}},
  {f: B.guess10 - 5, ...mac(h(0.2, 1.8, 0.7), h(0.6, 1.0, -1.55), 36, -2), move: 11, drift: {pos: [0.2, 0.02, 0], roll: 2}},
  {f: B.doubled10 - 4, ...aimAt('exA', EXP[2], {X: 540, Y: 860, R: 100, fov: 44, az: -14, el: 4, roll: 2}), move: 11, drift: {pos: [0.2, 0, -0.25], roll: -2}},
  {f: HARDCUT, cut: true, ...mac(h(0.3, 1.6, 0.8), h(0.2, 1.3, -1.0), 34, 4), move: 0, drift: {pos: [0.05, 0, -0.05], roll: -3}},
  {f: B.pattern - 3, ...aimAt('mocker', MO, {X: 540, Y: 780, R: 210, fov: 38, az: 8, el: 0, roll: -3}), move: 10, drift: {pos: [0.05, 0, -0.12]}},
  // ---- breakfast ----
  {f: B.another - 3, ...aimAt('clerk', C0, {X: 540, Y: 900, R: 120, fov: 42, az: -16, el: 4, roll: 2}), move: 12, drift: {pos: [0.1, 0, -0.2], roll: -2}},
  {f: B.third - 4, ...mac(h(-0.2, 1.7, 1.0), h(0.0, 2.15, -3.4), 40, 2), move: 10, drift: {pos: [0.1, 0, -0.2], roll: -2}},
  {f: B.breakfast - 6, ...mac(h(1.4, 0.9, -0.2), h(3.5, 1.2, -3.6), 44, -3), move: 12, drift: {look: [0, 1.0, 0], pos: [0, 0.2, 0], roll: 3}},
  {f: B.hold - 4, ...aimAt('clerk', C1, {X: 540, Y: 800, R: 170, fov: 40, az: 6, el: 0, roll: 2}), move: 12, drift: {pos: [0.1, 0, -0.15], roll: -2}},
  // ---- tea ----
  {f: LS(13), ...aimAt('supervisor', SUP0, {X: 480, Y: 830, R: 175, fov: 40, az: -32, el: 2, roll: -2}), move: 13, drift: {pos: [0.2, 0, -0.2], roll: 2}},
  {f: B.tea - 4, ...mac(h(-1.7, 1.5, 1.8), h(-1.3, 1.0, 0.55), 34, 3), move: 10, drift: {pos: [0.2, 0, -0.1], roll: -2}},
  {f: B.tell - 4, ...aimAt('clerk', C1, {X: 540, Y: 900, R: 80, fov: 48, az: 6, el: 6, roll: 2}), move: 12, drift: {pos: [-0.3, 0, -0.3], roll: -2}},
  // ---- you see: x-ray dive into the slip ----
  {f: DIVE0, pos: h(1.0, 3.2, 0.6), look: SLIPP, fov: 46, roll: 2, move: 14, ease: 'out', drift: {pos: [0.2, -0.1, -0.1], orbit: 10, roll: -2}},
  {f: B.finger - 6, ...mac(h(1.7, 2.7, 0.9), SLIPP, 44, -3), move: 12, drift: {pos: [-0.2, 0, 0.1], roll: 3}},
  {f: B.letters14 - 5, ...mac(h(0.9, 2.5, 0.8), add3(SLIPP, [-0.1, 0, 0]), 42, 3), move: 11, drift: {pos: [0.25, 0.05, 0], roll: -2}},
  // ---- park: the analogy ----
  {f: LS(15), cut: true, ...aimAt('thief', TH0, {X: 540, Y: 780, R: 170, fov: 40, az: 12, el: 0, roll: -2}), move: 0, drift: {pos: [0.1, 0, -0.2], roll: 2}},
  {f: B.nothing - 5, ...mac(add3(PT, [-0.4, 1.3, 2.8]), add3(PT, [-0.6, 0.8, 0]), 40, -3), move: 11, drift: {pos: [0.15, 0, -0.1], roll: 3}},
  {f: B.lazy - 5, ...aimAt('thief', TH0, {X: 540, Y: 740, R: 200, fov: 38, az: -14, el: 0, roll: 2}), move: 11, drift: {pos: [0.1, 0, -0.15]}},
  {f: B.bike - 4, ...mac(pk(-2.3, 1.1, 1.3), LOCKP, 34, 3), move: 12, drift: {pos: [-0.1, 0, -0.1], roll: -2}},
  {f: B.thieves - 4, ...aimAt('thief', TH1, {X: 560, Y: 800, R: 190, fov: 38, az: -20, el: 1, roll: -2}), move: 11, drift: {pos: [0.1, 0, -0.15], roll: 2}},
  {f: B.try16 - 3, ...aimAt('thief', TH1, {X: 540, Y: 880, R: 90, fov: 48, az: 14, el: 5, roll: 2}), move: 11, drift: {pos: [0.25, 0, -0.3], roll: -2}},
  // ---- x-ray: the machine ----
  {f: LS(17), cut: true, ...mac(xr(0.4, 3.2, 3.2), xr(0, 2.2, -1.6), 44, -2), move: 0, drift: {pos: [-0.1, -0.5, -1.4], roll: 3}},
  {f: B.wired - 5, ...mac(xr(-1.2, 1.9, 1.4), xr(0, 1.5, -1.3), 40, 3), move: 11, drift: {pos: [0.5, 0, -0.1], roll: -2}},
  {f: B.opens - 6, ...mac(xr(0.6, 2.9, 2.4), xr(-0.2, 1.2, -0.3), 46, -2), move: 12, drift: {pos: [0, 0.1, 0.4], orbit: 8, roll: 2}},
  // ---- tent: the weak spot ----
  {f: LS(18), cut: true, ...mac(t(1.5, 1.7, 0.1), t(2.5, 1.55, -1.38), 30, -3), move: 0, drift: {pos: [0.1, 0, 0], roll: 2}},
  {f: B.fortune - 4, ...aimAt('operator', OPP, {X: 520, Y: 880, R: 105, fov: 46, az: 16, el: 5, roll: 2}), move: 14, drift: {pos: [0.2, 0.1, -0.35], roll: -2}},
  {f: B.weak - 3, ...aimAt('operator', OPP, {X: 540, Y: 740, R: 215, fov: 38, az: 14, el: -1, roll: -2}), move: 11, drift: {pos: [0.05, 0, -0.12], roll: 2}},
  {f: B.love - 3, ...aimAt('operator', OPP, {X: 380, Y: 790, R: 135, fov: 42, az: 40, el: 1, roll: 3}), move: 11, drift: {pos: [-0.1, 0, -0.2], roll: -2}},
  {f: LS(19), ...aimAt('operator', OPP, {X: 600, Y: 800, R: 160, fov: 40, az: -30, el: 3, roll: -2}), move: 12, drift: {pos: [0.15, 0, -0.2], roll: 2}},
  {f: B.same19 - 5, ...mac(t(-1.0, 1.3, 0.1), t(-0.6, 0.82, -1.65), 34, 2), move: 10, drift: {pos: [0.15, 0.02, -0.05], roll: -2}},
  {f: B.night19 - 5, ...mac(t(0.4, 2.55, 0.9), t(1.55, 2.6, -1.15), 34, -3), move: 10, drift: {pos: [0.1, 0, -0.1], roll: 2}},
  // ---- hut: Cillie again? ----
  {f: LS(20), cut: true, ...aimAt('mocker', MO, {X: 480, Y: 800, R: 200, fov: 38, az: -14, el: 1, roll: 3}), move: 0, drift: {pos: [0.1, 0, -0.15], roll: -2}},
  {f: B.cillie20 - 3, ...aimAt('clerk', C0, {X: 540, Y: 800, R: 180, fov: 38, az: 12, el: 1, roll: -2}), move: 10, drift: {pos: [0.05, 0, -0.12], roll: 2}},
  {f: B.always - 3, ...mac(h(0.9, 1.7, 0.9), h(0.9, 0.95, -0.7), 36, -3), move: 10, drift: {pos: [0.1, 0, -0.1], roll: 2}},
  {f: B.fine - 2, ...aimAt('mocker', MO, {X: 540, Y: 780, R: 210, fov: 38, az: 6, el: 0, roll: 3}), move: 10, drift: {pos: [0.05, 0, -0.12]}},
  // ---- the wall ----
  {f: LS(22), cut: true, ...aimAt('clerk', CW, {X: 400, Y: 860, R: 130, fov: 42, az: -10, el: 3, roll: 2}), move: 0, drift: {pos: [0.15, 0, -0.2], roll: -2}},
  {f: B.pins - 5, ...mac(wl(1.0, 2.4, 0.9), WALLPIN, 40, -3), move: 10, drift: {pos: [0.1, 0, -0.1], roll: 2}},
  {f: B.three22 - 3, ...aimAt('exB', EW[1], {X: 560, Y: 800, R: 140, fov: 42, az: -12, el: 2, roll: -2}), move: 11, drift: {pos: [0.1, 0, -0.25], roll: 2}},
  {f: B.c22 - 5, ...mac(wl(1.3, 2.4, 0.6), add3(WALLPIN, [-0.3, 0, 0]), 38, 3), move: 10, drift: {pos: [-0.1, 0, -0.05], roll: -2}},
  {f: LS(23) - 4, ...mac(wl(-1.5, 2.2, -1.6), wl(-1.5, 2.2, -4.2), 36, -2), move: 10, drift: {pos: [0.5, 0, 0.1], roll: 2}},
  {f: B.whole - 2, ...mac(wl(0.0, 2.5, 7.2), wl(0.0, 2.45, -4.0), 52, 0), move: 40, ease: 'smooth', drift: {pos: [0, 0.1, -0.5], roll: 0, fov: -2}},
];
const keysFrom = (shots: Shot[], end: number): CamKey[] => {
  const K: CamKey[] = [];
  shots.forEach((s, i) => {
    const next = shots[i + 1], nf = next ? next.f : end;
    const arrive = s.f + (s.move ?? 12);
    if (s.cut) K.push({f: s.f, pos: s.pos, look: s.look, fov: s.fov, roll: s.roll ?? 0, cut: true});
    else K.push({f: arrive, pos: s.pos, look: s.look, fov: s.fov, roll: s.roll ?? 0, ease: s.ease ?? 'outHard', path: s.path});
    const d = s.drift ?? {}, dEnd = next?.cut ? nf - 1 : nf, from = s.cut ? s.f : arrive;
    if (dEnd > from) {
      const orb = d.orbit ?? (i % 2 ? 1 : -1) * Math.min(12, 0.22 * (dEnd - from));
      K.push({f: dEnd, pos: add3(orbitAbout(s.pos, s.look, orb), d.pos ?? towards([0, 0, 0], [s.look[0] - s.pos[0], s.look[1] - s.pos[1], s.look[2] - s.pos[2]], 0.03)),
        look: add3(s.look, d.look ?? [0, 0, 0]), fov: s.fov + (d.fov ?? -1.5), roll: (s.roll ?? 0) + (d.roll ?? 0), ease: 'smooth'});
    }
  });
  return K;
};
/** every camera key stays inside its set (walls, ceiling, floor) */
const inside = (k: CamKey): CamKey => {
  const c = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v)), lx = k.look[0];
  if (lx < 20) return {...k, pos: [c(k.pos[0], -4.7, 4.7), c(k.pos[1], 0.35, 3.1), c(k.pos[2], -3.3, 7.0)]};
  if (lx < 60) return {...k, pos: [TENT[0] + c(k.pos[0] - TENT[0], -3.6, 3.6), c(k.pos[1], 0.35, 3.3), c(k.pos[2], -2.95, 7.0)]};
  if (lx < 100) return {...k, pos: [c(k.pos[0], PARK[0] - 12, PARK[0] + 12), c(k.pos[1], 0.35, 6), c(k.pos[2], -6, 9)]};
  return {...k, pos: [c(k.pos[0], WALL[0] - 7, XRAY[0] + 7), c(k.pos[1], 0.35, 4.6), c(k.pos[2], -4.2, 7.5)]};
};
const KEYS = keysFrom(SH, DURATION).map(inside);
KEYS.forEach((k, i) => { if (i && k.f < KEYS[i - 1].f) throw new Error(`camera keys out of order at frame ${k.f} (a shot starts before the previous move lands)`); });
const KICKS = [{f: B.sweet, a: 0.5}, {f: B.a1, a: 0.6}, {f: B.a2, a: 0.6}, {f: B.a3, a: 0.9}, {f: B.clicks, a: 0.7}, {f: B.pins, a: 1.0}, {f: B.opens, a: 0.6}, {f: B.sweet23, a: 0.5}];
export function camAt(f: number): Cam {
  return camFromKeys(KEYS, f, {kicks: KICKS, creep: 0});
}

// ---------- light ----------
const mixLight = (a: Light, b: Light, k: number): Light => {
  const out = {...a} as Record<string, unknown>;
  for (const key of Object.keys(a) as (keyof Light)[]) {
    const x = a[key], y = b[key];
    if (typeof x === 'number' && typeof y === 'number') out[key] = x + (y - x) * k;
    else if (typeof x === 'string' && typeof y === 'string' && x[0] === '#' && y[0] === '#') out[key] = '#' + new THREE.Color(x).lerp(new THREE.Color(y), k).getHexString();
  }
  return out as unknown as Light;
};
const XRAYL: Light = {...LIGHTS.stage, hemi: 1.4, fog: '#4a3a98', skyHor: '#6a58c0'};
function lightAt(f: number, sec: Sec): Light {
  if (sec === 'tent') return LIGHTS.night;
  if (sec === 'park') return LIGHTS.golden;
  if (sec === 'xray' || sec === 'wall') return LIGHTS.stage;
  const dawn = ramp(f, B.breakfast - 8, B.setting + 24);
  const base = mixLight(LIGHTS.interior, LIGHTS.golden, 0.7 * dawn);
  return mixLight(base, XRAYL, E.smooth(ramp(f, DIVE0, DIVE0 + 10)) * (1 - E.smooth(ramp(f, LS(15) - 14, LS(15) - 2))));
}

// ---------- world animation ----------
let W: World | null = null;
let WIPE: THREE.Mesh | null = null;
const show = (m: THREE.Object3D, on: boolean) => { m.visible = on; };
const V = (v: V3) => new THREE.Vector3(...v);
const lamp = (ch: string) => ch;
type KeyEv = {f: number; ch: string};
const KEYEV: KeyEv[] = [];
{
  const L1 = 'LOVEHEART';
  for (let k = 0, fr = B.pick + 2; fr < B.sweet - 6; k++, fr += 7) KEYEV.push({f: fr, ch: L1[k % L1.length]});
  'CILCIL'.split('').forEach((ch, k) => KEYEV.push({f: B.operator1 + 6 + k * 9, ch}));
  [[B.q6, 'Q'], [B.w6, 'W'], [B.e6, 'E']].forEach(([fr, ch]) => KEYEV.push({f: fr as number - 2, ch: ch as string}));
  'QWERTZUIO'.split('').forEach((ch, k) => KEYEV.push({f: B.straight + 2 + k * 4, ch}));
  'CIL'.split('').forEach((ch, k) => KEYEV.push({f: B.same19 + 4 + k * 9, ch}));
}
function ringGeo(center: THREE.Vector3, cam: Cam, rx: number, ry: number, p: number) {
  const fwd = new THREE.Vector3(cam.pos[0] - center.x, cam.pos[1] - center.y, cam.pos[2] - center.z).normalize();
  const right = new THREE.Vector3(0, 1, 0).cross(fwd).normalize(), up = fwd.clone().cross(right).normalize();
  const pts: THREE.Vector3[] = [], n = 48, a0 = 2.2, span = Math.PI * 2 * 1.08 * p;
  for (let i = 0; i <= n; i++) {
    const a = a0 + span * (i / n), w = 1 + 0.05 * Math.sin(a * 3 + 1) + 0.07 * (i / n);
    pts.push(center.clone().addScaledVector(right, Math.cos(a) * rx * w).addScaledVector(up, Math.sin(a) * ry * w).addScaledVector(fwd, 0.08));
  }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 64, 0.014, 6, false);
}
/** the world-space point at (dx right, dy up) of a card character's shoulder line, as the camera sees it */
const handOf = (p: V3, cam: Cam, dx: number, dy: number, fwd = 0.08): V3 => {
  const yaw = Math.atan2(cam.pos[0] - p[0], cam.pos[2] - p[2]), rx = Math.cos(yaw), rz = -Math.sin(yaw), fx = Math.sin(yaw), fz = Math.cos(yaw);
  return [p[0] + rx * dx + fx * fwd, p[1] + dy, p[2] + rz * dx + fz * fwd];
};
const wipeCover = new THREE.PerspectiveCamera();             // a camera, so lookAt looks down -z like the real one
const hash = (i: number) => { const s = Math.sin(i * 12.9898 + 4.1) * 43758.5453; return s - Math.floor(s); };
const ORDER = Array.from({length: 45}, (_, i) => i).sort((a, b) => hash(a) - hash(b));

function updateWorld(f: number) {
  const w = W as World, cam = camAt(f), sec = sectionAt(f), camV = V(cam.pos);
  // ---- pools reset ----
  let si = 0, hi = 0, pi = 0, ki = 0;
  w.slips.forEach((m) => show(m, false)); w.hearts.forEach((m) => show(m, false)); w.puffs.forEach((m) => show(m, false)); w.sparks.forEach((m) => show(m, false));
  const slip = (kind: SlipKind, p: V3, o: {sw?: number; sd?: number; flat?: boolean; ry?: number; rz?: number} = {}) => {
    const m = w.slips[si++]; if (!m) return; m.visible = true; m.material = w.slipMats[kind]; m.position.set(...p);
    const sw = o.sw ?? 0.6, sd = o.sd ?? 0.32; m.scale.set(sw, 1, sd);
    if (o.flat) m.rotation.set(0, o.ry ?? 0, o.rz ?? 0);
    else { m.lookAt(camV); m.rotateX(Math.PI / 2); m.rotateY(o.rz ?? 0); }
  };
  const heart = (p: V3, s: number, rz = 0) => { const m = w.hearts[hi++]; if (!m || s < 0.01) return; m.visible = true; m.position.set(...p); m.scale.setScalar(s); m.lookAt(camV); m.rotateZ(rz); };
  const puff = (p: V3, s: number, op: number, col = '#ffffff') => { const m = w.puffs[pi++]; if (!m || op < 0.01) return; m.visible = true; m.position.set(...p); m.scale.setScalar(s); const mt = m.material as THREE.MeshBasicMaterial; mt.opacity = op; mt.color.set(col); };
  const spark = (p: V3, s: number, rot = 0) => { const m = w.sparks[ki++]; if (!m || s < 0.01) return; m.visible = true; m.position.set(...p); m.scale.setScalar(s); m.rotation.set(rot, rot * 1.3, rot * 0.7); };
  const burst = (p: V3, f0: number, n = 6, rad = 0.35, life = 14) => {
    const a = f - f0; if (a < 0 || a > life) return;
    for (let i = 0; i < n; i++) { const an = (i / n) * Math.PI * 2 + f0, r = rad * E.out(a / life); spark([p[0] + Math.cos(an) * r * 0.9, p[1] + Math.sin(an) * r, p[2] + 0.05], 1.2 * (1 - a / life), a * 0.4); }
  };
  const rise = (src: V3, f0: number, f1: number, every: number, life: number, speed: number, size: number, col = '#ffffff') => {
    for (let b = f0; b <= f1; b += every) { const a = f - b; if (a < 0 || a > life) continue; puff([src[0] + Math.sin((b + a) * 0.2) * 0.04 * (1 + a * 0.05), src[1] + a * speed, src[2]], size * (0.6 + a / life), 0.5 * (1 - a / life) * ramp(a, 0, 4), col); }
  };

  w.pipe.visible = false;
  if (sec === 'tent') {
    // lantern flicker, photo glow, moths
    const lm = w.lantern.material as THREE.MeshToonMaterial; lm.emissiveIntensity = 1.1 + 0.35 * Math.sin(f * 0.37) * Math.sin(f * 0.11 + 1) + 0.15 * Math.sin(f * 0.9);
    (w.lanternGlow.material as THREE.MeshBasicMaterial).opacity = 0.15 + 0.05 * Math.sin(f * 0.31);
    w.lanternGlow.scale.setScalar(1 + 0.08 * Math.sin(f * 0.23));
    const pg = f < LS(2) ? 0.55 * E.smooth(ramp(f, B.picked - 6, B.picked + 10)) * (0.8 + 0.2 * Math.sin(f * 0.25)) * (1 - ramp(f, LS(1) + 20, LS(1) + 50) * 0.7) : f >= LS(18) ? 0.5 * E.smooth(ramp(f, B.weak, B.love + 6)) * (0.8 + 0.2 * Math.sin(f * 0.22)) : 0.12;
    (w.photoGlow.material as THREE.MeshBasicMaterial).opacity = pg; w.photoGlow.scale.setScalar(1 + 0.08 * Math.sin(f * 0.2));
    w.moths.forEach((m, i) => {
      const an = f * (0.07 + i * 0.012) + i * 1.9, r = 0.35 + 0.25 * Math.sin(f * 0.04 + i), lp = w.lantern.position;
      m.position.set(lp.x + Math.cos(an) * r, lp.y + 0.15 * Math.sin(an * 1.7 + i) + 0.08 * i, lp.z + Math.sin(an) * r * 0.7);
      m.lookAt(camV); m.children.forEach((wg) => { wg.scale.x = 0.5 + 0.5 * Math.abs(Math.sin(f * 1.3 + i)); });
    });
    w.tentFlies.forEach((m, i) => { const an = f * 0.05 + i * 1.3; m.position.set(TENT[0] + 0.6 + Math.cos(an) * 1.6, 1.9 + Math.sin(an * 1.3) * 0.5, -1.2 + Math.sin(an) * 0.8); });
    // keys go down, lamps light
    const lit = new Set<string>();
    w.keys.forEach((k) => { k.position.y = k.userData.y0 as number; });
    for (const ev of KEYEV) {
      const d = f - ev.f; if (d < 0 || d > 14) continue;
      const kk = w.keys.find((q) => q.userData.ch === ev.ch); if (kk && d < 8) kk.position.y = (kk.userData.y0 as number) - 0.014 * Math.sin((d / 8) * Math.PI);
      if (d < 12) lit.add(ev.ch);
      if (d === 1 || d === 2) { const ll = w.lamps.find((q) => q.userData.ch === ev.ch); if (ll) spark([ll.getWorldPosition(new THREE.Vector3()).x, ll.getWorldPosition(new THREE.Vector3()).y + 0.1, ll.getWorldPosition(new THREE.Vector3()).z + 0.05], 1.0, f * 0.2); }
    }
    if (f >= B.twice - 2 && f < B.twice + 26) 'CIL'.split('').forEach((c) => lit.add(c));
    w.lamps.forEach((l) => { l.material = lit.has(l.userData.ch as string) ? w.lampOn : w.lampOff; });
    w.rotorsT.forEach((r, i) => { r.rotation.x = Math.PI / 2 + (lit.size ? 0.5 : 0) * i; });
    const lever = w.morse.getObjectByName('lever'); if (lever) lever.rotation.z = 0.12 * Math.max(0, Math.sin(f * 0.6)) * (f % 90 < 40 ? 1 : 0);
    // the heart note pops; hearts float out of it
    const nt = ramp(f, B.picked - 4, B.picked + 10);
    show(w.note, f < LS(1) + 40 && nt > 0);
    w.note.scale.setScalar(Math.max(0.001, E.back(nt))); w.note.rotation.y = 0.2 * Math.sin(f * 0.08);
    if (f < LS(2)) for (let k = 0; k < 6; k++) { const b0 = B.sweet - 2 + k * 5, a = f - b0; if (a < 0 || a > 46) continue; heart(t(0.15 + Math.sin(a * 0.2 + k) * 0.18 + (k - 3) * 0.06, 0.75 + a * 0.028, -1.1), 0.35 * Math.sin(Math.min(1, a / 30) * Math.PI) ** 0.5 + 0.03, 0.2 * Math.sin(a * 0.3 + k)); }
    if (f >= LS(18) && f < LS(20)) for (let k = 0; k < 4; k++) { const b0 = B.love - 4 + k * 9, a = f - b0; if (a < 0 || a > 50) continue; heart(t(2.5 + Math.sin(a * 0.2 + k) * 0.15, 1.9 + a * 0.02, -1.2), 0.28 * Math.sin(Math.min(1, a / 30) * Math.PI) ** 0.5 + 0.03, 0.2 * Math.sin(a * 0.3 + k)); }
    // the doubled letters: two floating slips light up as a pair
    if (f >= B.twice - 4 && f < LS(2)) { const kp = E.smooth(ramp(f, B.twice - 4, B.twice + 10)); slip('CC', t(-0.6, 1.75 + 0.04 * Math.sin(f * 0.1), -1.0), {sw: 0.9 * kp + 0.01, sd: 0.24 * kp + 0.01}); }
  } else if (sec === 'hut') {
    w.pendants.forEach((g, i) => { g.rotation.z = 0.05 * Math.sin(f * 0.04 + i * 1.3); g.rotation.x = 0.03 * Math.sin(f * 0.05 + i); });
    w.clockHand.rotation.z = -(f / 30) * 0.6;
    w.trees.forEach((m, i) => { const b0 = m.userData.base as THREE.Vector3; m.position.set(b0.x + 0.12 * Math.sin(f * 0.1 + i), b0.y, b0.z); });
    w.hutFlies.forEach((m, i) => { const an = f * 0.07 + i * 1.1, p0 = w.pendants[i % 3].position; m.position.set(p0.x + Math.cos(an) * 0.5, 2.3 + Math.sin(an * 1.7) * 0.15, p0.z + Math.sin(an) * 0.4); });
    w.typewriters.forEach((tw, i) => { tw.position.y = TOP + 0.006 * Math.max(0, Math.sin(f * 0.9 + i * 1.7)); });
    const sun = ramp(f, B.breakfast - 10, B.setting + 20), sy = lerp(-0.6, 2.35, E.smooth(sun));
    w.sun.position.y = sy; w.sunGlow.position.y = sy; (w.sunGlow.material as THREE.MeshBasicMaterial).opacity = 0.2 + 0.4 * sun; w.sunGlow.scale.setScalar(0.8 + 0.5 * sun);
    for (let i = 0; i < 2; i++) rise(h(-2.2, 0.97, 0.45), 0, DURATION, 14, 40, 0.012, 0.07);
    // piles grow ("desk after desk")
    const grow = E.smooth(ramp(f, B.weeks, B.desk2 + 10));
    w.piles.forEach((p, i) => { const s = 1 + 0.7 * ramp(grow, i * 0.15, 0.55 + i * 0.15); p.scale.y = s; p.position.y = (TOP + 0.1 * s); });
    // the clerk's stack: lifts on "codebreakers", rides in his hands until "Badly"
    if (f >= B.codeb - 10 && f < B.badly) {
      const up = E.smooth(ramp(f, B.codeb - 6, B.codeb + 14)), hp = handOf(C0, cam, 0.0, 0.72, 0.13), rest = h(-0.6, TOP + 0.1, -2.1);
      const base = lerp3(rest, hp, up);
      for (let k = 0; k < 6; k++) slip(k % 2 ? 'MIX' : 'CIL', [base[0], base[1] + k * 0.035, base[2]], {sw: 0.55, sd: 0.3, rz: (k - 3) * 0.05});
    }
    // "look, C I L": the slip in the clerk's pointing hand
    if (f >= B.badly + 6 && f < B.weeks) {
      const hp = handOf(C0, cam, 0.5, 1.4, 0.1), s = E.back(ramp(f, B.badly + 6, B.look + 6));
      slip('CIL', hp, {sw: 0.75 * s + 0.01, sd: 0.4 * s + 0.01, rz: 0.1 * Math.sin(f * 0.08)});
    }
    // line 5: matching slips raised by the extras, and loose slips fall onto the desks
    if (f >= B.weeks && f < LS(6) + 10) {
      EXP.forEach((p, i) => { const s = E.back(ramp(f, B.same5 + i * 5, B.same5 + i * 5 + 12)); if (s > 0.02) slip('CIL', handOf(p, cam, 0.42, 1.65, 0.08), {sw: 0.62 * s, sd: 0.33 * s, rz: 0.12 * Math.sin(f * 0.1 + i)}); });
      for (let k = 0; k < 8; k++) { const t0 = B.weeks + 6 + k * 11, a = (f - t0) / 22; if (a < 0 || a > 1) continue; const dx = EXP[k % 4]; slip('CIL', [dx[0] - 0.35 + 0.1 * (k >> 2), lerp(3.0, TOP + 0.3, E.in(a)), dx[2] + 0.55], {flat: true, sw: 0.5, sd: 0.26, ry: k, rz: 0.4 * Math.sin(a * 6 + k)}); }
    }
    // AAA slaps onto the table, the pipe drops
    [B.a1, B.a2, B.a3].forEach((fr, k) => {
      const a = (f - (fr - 4)) / 8; if (a < 0 || f >= B.soldiers) return;
      const y = lerp(2.2, TOP + 0.07 + k * 0.02, E.in(Math.min(1, a)));
      slip('AAA', h(0.7 + k * 0.55, y, -2.1), {flat: true, sw: 0.5, sd: 0.26, ry: 0.15 * (k - 1)});
      burst(h(0.7 + k * 0.55, TOP + 0.15, -2.1), fr + 1, 5, 0.3, 12);
    });
    // heart doodle on a slip (girlfriends)
    if (f >= B.soldiers - 8 && f < B.wait + 40) {
      const hp = handOf(C0, cam, 0.4, 1.32, 0.12), s = E.back(ramp(f, B.soldiers - 8, B.soldiers + 8));
      slip('HEART', hp, {sw: 0.34 * s + 0.01, sd: 0.4 * s + 0.01});
      for (let k = 0; k < 3; k++) { const a = (f - (B.girl8 - 4 + k * 8)); if (a > 0 && a < 36) heart(h(0.7 + k * 0.5, 2.0 + a * 0.03, -0.7), 0.6 * Math.sin(Math.min(1, a / 36) * Math.PI) ** 0.6 + 0.04, 0.3 * Math.sin(a * 0.3)); }
    }
    // the guess: the six-letter slip with the clerk writing under it
    if (f >= B.cb10 - 4 && f < B.fits + 70) {
      const hp = f < HARDCUT ? h(0.6, TOP + 0.04, -1.5) : h(0.6, TOP + 0.06, -1.5), s = E.smooth(ramp(f, B.cb10 - 4, B.cb10 + 10));
      slip('CC', hp, {flat: true, sw: 1.0 * s + 0.01, sd: 0.27 * s + 0.01, ry: 0.0, rz: -0.35});
      if (f >= B.guess10) { const g = E.smooth(ramp(f, B.guess10 + 4, B.test10 + 6)); slip('CC', [hp[0] + 0.0, hp[1] + 0.025, hp[2] + 0.32], {flat: true, sw: 1.0 * g + 0.01, sd: 0.27 * g + 0.01, ry: 0.0, rz: -0.35}); }
      if (f >= B.guess10 && f < B.test10) burst([hp[0] - 0.3 + 0.7 * ramp(f, B.guess10, B.test10), hp[1] + 0.2, hp[2] + 0.4], f, 0, 0, 1);
    }
    // the padlock springs open on "clicks"
    show(w.padlock, f >= HARDCUT - 2 && f < B.another);
    if (w.padlock.visible) {
      w.padlock.position.set(...h(0.55, TOP + 0.4, -1.5)); w.padlock.lookAt(camV); w.padlock.rotateZ(0.06 * Math.sin(f * 0.1));
      const o = E.back(ramp(f, B.clicks - 2, B.clicks + 8)); w.shackle.position.y = 0.2 + 0.2 * o; w.shackle.rotation.z = -0.5 * o;
      burst(h(0.55, TOP + 0.55, -1.5), B.clicks, 8, 0.5, 14);
      slip('CC', h(0.55, TOP + 0.04, -1.5), {flat: true, sw: 0.9, sd: 0.24, rz: -0.35});
    }
    // the rotor-position card flies to the board, the tea trolley arrives
    show(w.hutCard, f >= B.another + 20 && f < LS(13) + 1000);
    const cardT = E.out(ramp(f, B.another + 26, B.third + 12));
    const hc = handOf(C0, cam, 0.3, 1.5, 0.1);
    w.hutCard.position.set(...lerp3(hc, h(0.0, 2.15, -3.5), cardT)); w.hutCard.rotation.set(0, 0, (1 - cardT) * 0.6); w.hutCard.scale.setScalar(0.8 + 0.2 * cardT);
    if (f < B.third + 12 && cardT < 1) w.hutCard.lookAt(camV);
    const pinned = ramp(f, B.third + 12, B.third + 20);
    if (pinned > 0 && pinned < 1) burst(h(0.0, 2.15, -3.4), B.third + 14, 7, 0.5, 14);
    // the TEA 3D trolley rolls in; cups appear; steam
    const tr = E.smooth(ramp(f, LS(13) - 30, LS(13) + 10));
    show(w.trolley, f >= LS(13) - 40 && f < LS(14) + 40);
    w.trolley.position.set(...lerp3(h(-5.0, 0, 0.55), TROL, tr)); w.trolley.rotation.y = 0.2;
    w.cups.forEach((c, i) => {
      const t0 = B.tea - 4 + i * 4, on = f >= t0 && f < LS(14) + 40, raise = E.smooth(ramp(f, B.tell - 2, B.tell + 14));
      show(c, on); const src = lerp3(h(-1.55 + i * 0.2, 0.9, 0.5), (i < 4 ? [...(i === 0 ? handOf(C1, cam, 0.35, 1.5, 0.1) : i === 1 ? handOf(EXP[1], cam, 0.35, 1.5, 0.1) : i === 2 ? handOf(EXP[2], cam, 0.35, 1.5, 0.1) : handOf(MO, cam, 0.45, 1.6, 0.1))] : h(-2.1, 1.5, 0.5)) as V3, raise);
      c.position.set(...src);
    });
    if (f >= B.tea - 4 && f < LS(14) + 40) for (let k = 0; k < 4; k++) rise(h(-1.45, 1.2, 0.5), B.tea - 4 + k * 3, B.tea + 400, 12, 30, 0.012, 0.08);
    // the big CC slip: lifted over desk three, red ring, glowing cells one and four
    const bs = f >= DIVE0 - 4 && f < LS(15);
    show(w.bigSlip, bs); show(w.ring, false);
    if (bs) {
      w.bigSlip.position.set(...SLIPP); w.bigSlip.rotation.set(0.55, 0.25 * Math.sin(f * 0.03) + 0.25, 0.04 * Math.sin(f * 0.07)); w.bigSlip.scale.setScalar(E.back(ramp(f, DIVE0 - 4, DIVE0 + 8)) + 0.001);
      const gl = (m: THREE.Mesh, a: number) => { (m.material as THREE.MeshBasicMaterial).opacity = a; };
      const g1 = E.smooth(ramp(f, B.letters14 - 2, B.letters14 + 8)), g4 = E.smooth(ramp(f, B.four14 - 4, B.four14 + 8)), pulse = 0.65 + 0.3 * Math.sin(f * 0.3);
      gl(w.glow1, g1 * pulse); gl(w.glow4, g4 * pulse);
      w.glow1.position.y = w.glow4.position.y = 0.016 + 0.02 * Math.max(g1, g4);
      const p = clamp((f - (B.you14 - 3)) / 12), rOn = f >= B.you14 - 3 && f < LS(15) - 4, fade = 1 - ramp(f, LS(15) - 14, LS(15) - 4);
      show(w.ring, rOn && fade > 0.02 && p > 0.02);
      if (w.ring.visible) { w.ring.geometry.dispose(); w.ring.geometry = ringGeo(V(SLIPP).add(new THREE.Vector3(0, 0.2, 0.15)), cam, 0.82, 0.36, p); (w.ring.material as THREE.MeshBasicMaterial).opacity = 1; w.ring.scale.setScalar(0.4 + 0.6 * fade); }
      if (f > B.letters14 && f < B.secret14) for (let k = 0; k < 3; k++) spark(add3(SLIPP, [-0.5 + (k % 2) * 0.6 + Math.sin(f * 0.1 + k) * 0.05, 0.4 + 0.1 * k + 0.1 * Math.sin(f * 0.2 + k), 0.2]), 0.9 + 0.3 * Math.sin(f * 0.3 + k), f * 0.1 + k);
    }
    // the mocker's pipe and its smoke; it drops on the third A
    const pd = ramp(f, B.a3, B.a3 + 22), pipeOn = f >= B.hey - 6 && f < LS(15) && !(pd > 0 && pd >= 1) || f >= LS(20);
    if (pipeOn) {
      const hd = headAt(MO, 'mocker'), mp = handOf([hd[0], 0, hd[2]], cam, -0.16, hd[1] - 0.17, 0.2);
      const fall = f >= B.a3 ? E.in(pd) : 0;
      show(w.pipe, f >= LS(20) || f < B.a3 + 24); w.pipe.visible = f >= LS(20) || (f >= B.hey - 6 && f < B.a3 + 24 && f < LS(15));
      w.pipe.position.set(mp[0], lerp(mp[1], 0.12, fall), mp[2] + 0.1 * fall); w.pipe.lookAt(camV); w.pipe.rotateZ(fall * 2.2);
      if (fall < 0.05) rise([mp[0] - 0.28, mp[1] + 0.1, mp[2]], B.hey - 6, f, 9, 36, 0.016, 0.1, '#e8e4ee');
    }
    // the stack of loose slips of the board's header: the slide across the desk ("Always. Fine, test it.")
    if (f >= LS(20) + 20 && f < LS(22)) {
      const sl = E.smooth(ramp(f, B.always - 6, B.fine + 8)), a = lerp3(h(0.5, TOP + 0.03, -1.2), h(1.55, TOP + 0.03, -1.2), sl);
      slip('CIL', a, {flat: true, sw: 0.62, sd: 0.33, ry: 0.1});
      if (sl > 0.02 && sl < 0.9) burst([a[0] - 0.4, a[1] + 0.1, a[2]], f, 0, 0, 1);
    }
  } else if (sec === 'park') {
    w.smoke.forEach((m, i) => { const ph = ((f * 0.5 + i * 22) % 176) / 176; m.position.set(PARK[0] - 4.5 + ph * 2.5, 9.9 + ph * 3.5, -16); m.scale.setScalar(0.5 + ph * 1.3); (m.material as THREE.MeshBasicMaterial).opacity = 0.6 * (1 - ph) * ramp(ph, 0, 0.1); });
    w.ripples.forEach((m, i) => { const ph = ((f + i * 25) % 75) / 75; m.scale.setScalar(0.3 + ph * 1.4); (m.material as THREE.MeshBasicMaterial).opacity = 0.45 * (1 - ph); });
    w.birds.forEach((b, i) => { const hd = b.getObjectByName('head'); if (hd) hd.rotation.z = 0.5 * Math.max(0, Math.sin(f * 0.1 + i * 1.7)); b.position.y = 0.18 + 0.03 * Math.abs(Math.sin(f * 0.14 + i)); b.position.x = PARK[0] - 3 + i * 2.2 + 0.4 * Math.sin(f * 0.02 + i); b.position.x -= PARK[0] - PARK[0]; });
    w.bikes.forEach((b, i) => { const sp = 0.06 + i * 0.015, x = ((f * sp + i * 11) % 30) - 15; b.position.set(PARK[0] + (i % 2 ? -x : x), 0, -3.4 - i * 0.7); b.rotation.y = i % 2 ? Math.PI : 0; b.traverse((o) => { if (o.userData.wheel) o.rotation.z = f * 0.2 * (o.type === 'Mesh' ? 1 : 1); }); });
    // ball slides off, mug is grabbed
    const sl = E.in(ramp(f, B.nothing - 4, B.grab + 4));
    const bx = lerp(-0.4, -1.05, sl), fall = ramp(f, B.grab - 2, B.grab + 14), by = TOP + 0.16 - (E.in(fall)) * (TOP + 0.16 - 0.16) + (fall >= 1 ? 0.12 * Math.abs(Math.sin((f - B.grab - 14) * 0.25)) * Math.exp(-(f - B.grab - 14) * 0.08) : 0);
    w.ball.position.set(bx - (fall >= 1 ? 0.5 * ramp(f, B.grab + 14, B.lazy) : 0), by, fall > 0 ? 0.25 * fall : 0); w.ball.rotation.z = -sl * 5 - fall * 3;
    const lift = E.smooth(ramp(f, B.lazy - 2, B.tells + 6)), hp = handOf(TH0, cam, 0.3, 1.55, 0.1);
    w.mug.position.set(...lerp3([0.45, TOP, 0] as V3, [hp[0] - PT[0], hp[1], hp[2] - PT[2]] as V3, lift)); w.mug.rotation.z = 0.2 * lift * Math.sin(f * 0.2);
    if (f > B.lazy && f < B.tells + 14) burst(h(0, 0, 0).map((_, k) => [PT[0] + 0.45, TOP + 0.4, PT[2]][k]) as V3, B.lazy + 2, 6, 0.4, 14);
    // the lock: dials spin to 1234, the shackle pops, the bike wobbles free
    const dials = [B.one16, B.two16, B.three16, B.four16];
    w.lockDials.forEach((d, i) => { const a = E.smooth(ramp(f, dials[i] - 6, dials[i] + 2)); d.rotation.y = (f < dials[i] - 6 ? 0 : (1 - a) * 7 + ((i + 1) / 10) * Math.PI * 2 + 0); });
    const op = E.back(ramp(f, B.try16 - 4, B.try16 + 6)), wob = f > B.try16 ? Math.sin((f - B.try16) * 0.5) * Math.exp(-(f - B.try16) * 0.05) : 0;
    w.lockShackle.position.y = 0.1 + 0.08 * op; w.lockShackle.rotation.z = -0.6 * op;
    w.lockBike.position.set(PARK[0] - 2.9 + 1.4 * E.in(ramp(f, B.try16 + 4, B.try16 + 40)), 0, -1.2 + 0.4 * E.in(ramp(f, B.try16 + 4, B.try16 + 40)));
    w.lockBike.rotation.set(0, 0.5 - 0.3 * ramp(f, B.try16 + 4, B.try16 + 40), 0.12 * wob);
    if (f >= B.try16 - 4 && f < B.try16 + 22) burst(LOCKP, B.try16 - 2, 8, 0.45, 16);
    if (f >= B.bike && f < B.try16) [B.one16, B.two16, B.three16, B.four16].forEach((fr, k) => { const a = f - fr; if (a >= 0 && a < 12) spark(add3(LOCKP, [-0.12 + k * 0.08, 0.12 + 0.01 * a, 0.12]), 0.8 * (1 - a / 12), a); });
  } else {
    // wall and cutaway share the stage
    w.wallClock.rotation.z = -(f / 30) * 0.5;
    const base = f < LS(22) ? 0 : f < B.whole ? 18 : 18, reveal = f < LS(22) ? 0 : base + Math.floor(12 * E.smooth(ramp(f, B.slip22, B.l22 + 10)) + 15 * E.smooth(ramp(f, B.whole - 4, B.covered + 4)));
    const nSlips = f < LS(22) ? 14 : reveal, nHearts = f < B.whole - 4 ? 0 : Math.floor(w.wallHearts.length * E.smooth(ramp(f, B.whole, B.sweet23 + 12)));
    w.wallSlips.forEach((m, i) => { const rank = ORDER.indexOf(i), on = rank < nSlips; show(m, on); const pin = m.userData.pin as THREE.Mesh; if (pin) show(pin, on); m.rotation.z = (m.userData.base as number) + (on ? 0.015 * Math.sin(f * 0.08 + i) : 0); });
    w.wallHearts.forEach((m, i) => { const on = i < nHearts; show(m, on); if (on) m.scale.setScalar(0.55 * (1 + 0.1 * Math.sin(f * 0.15 + i)) * E.back(ramp(f, B.whole + i * 1.5, B.whole + i * 1.5 + 10))); });
    show(w.wallPin, f >= LS(22) && f < LS(22) + 4000);
    const pt = E.in(ramp(f, B.clerk22, B.pins + 2)), hp = handOf(CW, cam, 0.35, 1.55, 0.1);
    w.wallPin.position.set(...lerp3(hp, WALLPIN, pt)); w.wallPin.rotation.set(0, 0, 0); if (pt < 1) w.wallPin.lookAt(camV);
    if (f >= B.pins && f < B.pins + 14) burst(WALLPIN, B.pins + 1, 8, 0.5, 13);
    if (f >= B.sweet23 - 8) for (let k = 0; k < 8; k++) { const a = f - (B.covered + k * 4); if (a > 0 && a < 60) heart(wl(-3 + k * 0.85, 0.6 + a * 0.035, 2.5), 0.5 * Math.sin(Math.min(1, a / 60) * Math.PI) ** 0.6 + 0.04, 0.2 * Math.sin(a * 0.2 + k)); }
    // the cutaway: rotors spin, wires, cards drop
    const spin = E.smooth(ramp(f, LS(17) + 2, B.opens - 4));
    w.rotors.forEach((r, i) => { r.rotation.x = f * 0.05 * (i + 1) * (1 - 0.8 * spin) + (spin * (i + 1) * 1.6); });
    w.dropCards.forEach((g, i) => {
      const t0 = B.opens + i * 7, a = (f - (t0 - 6)) / 14, on = f >= t0 - 6; show(g, on);
      const y = lerp(4.2, TOP + 0.04 + i * 0.02, E.in(clamp(a)));
      g.position.set(-1.2 + i * 0.8, y, -0.35); g.rotation.set(0, (1 - clamp(a)) * 1.2, 0);
      if (on && a >= 1 && a < 1.6) burst([XRAY[0] - 1.2 + i * 0.8, TOP + 0.2, -0.35], t0 + 8, 5, 0.3, 10);
    });
    if (f >= LS(17) && f < LS(18)) for (let k = 0; k < 3; k++) spark(xr(-0.95 + k * 0.95 + 0.7 * Math.sin(f * 0.1 + k), 1.2 + 0.9 * Math.abs(Math.sin(f * 0.08 + k * 2)), -0.8), 1.2, f * 0.2 + k);
  }
  // ---- the paper-sheet wipe over every set change ----
  const wp = WIPES.find((c) => Math.abs(f - c) <= 7);
  if (WIPE) {
    WIPE.visible = wp !== undefined;
    if (wp !== undefined) {
      const k = (f - (wp - 7)) / 14, x = lerp(0.72, -0.72, k), c = camAt(f), o = wipeCover;
      o.position.set(...c.pos); o.up.set(0, 1, 0); o.lookAt(...c.look); o.rotateZ((c.roll * Math.PI) / 180);
      const fw = new THREE.Vector3(0, 0, -1).applyQuaternion(o.quaternion), rt = new THREE.Vector3(1, 0, 0).applyQuaternion(o.quaternion);
      WIPE.position.copy(o.position).addScaledVector(fw, 0.4).addScaledVector(rt, x); WIPE.quaternion.copy(o.quaternion); WIPE.rotateZ(0.12 + 0.05 * (wp % 3));
    }
  }
}

// ---------- actors ----------
const walkIn = (from: V3, to: V3, f0: number, f1: number, f: number): {p: V3; w: number} => {
  const k = E.smooth(ramp(f, f0, f1)), moving = f > f0 && f < f1, seg = Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]);
  return {p: lerp3(from, to, k), w: moving ? walk(f, f0, 2.2, 0.55, k * seg).phase : -1};
};
function actors(f: number, sec: Sec): Actor[] {
  const out: Actor[] = [];
  const typing = (a: number, b: number) => (f >= a && f < b ? 1 : 0);
  if (sec === 'tent') {
    const ex = at<Pose['expr']>(f < LS(2)
      ? [[0, 'smile'], [B.picked, 'grin'], [B.sweet, 'smile'], [LS(1), 'neutral'], [B.operator1, 'think'], [B.twice, 'smile']]
      : f < LS(7) ? [[0, 'think'], [B.q6, 'smile'], [B.straight, 'think'], [B.row6, 'grin']]
        : [[0, 'neutral'], [B.fortune, 'bored'], [B.weak, 'worried'], [B.love, 'smile'], [LS(19), 'bored'], [B.same19, 'smile'], [B.night19, 'worried']], f);
    const A = f < LS(2) ? [[0, 'hang'], [B.pick - 6, 'hold'], [B.sweet + 6, 'hang'], [B.operator1 - 4, 'hold'], [B.twice + 10, 'hang']] :
      f < LS(7) ? [[LS(6), 'hang'], [B.types - 8, 'hold'], [B.row6 + 10, 'hang']] : [[LS(18), 'hang'], [B.weak - 4, 'hip'], [B.love + 10, 'hang'], [B.same19 - 4, 'hold'], [B.same19 + 40, 'hang']];
    const tp = typing(B.pick, B.sweet - 6) + typing(B.operator1 + 4, B.twice + 4) + typing(B.types - 4, B.row6 + 8) + typing(B.same19 + 2, B.same19 + 36);
    out.push(actor('operator', OPP, {expr: ex, ...arm('L', A as [number, 'hang'][], f), ...arm('R', A as [number, 'hang'][], f), look: f >= LS(18) && f < B.same19 - 4 ? 0.8 : 0.1,
      lean: tp ? 2 * Math.sin(f * 0.5) : 0, talk: 0}, f, 1));
  } else if (sec === 'hut') {
    const cl = f < B.another ? C0 : walkIn(C0, C1, B.another, B.another + 28, f).p, cw = f >= B.another && f < B.another + 28 ? walkIn(C0, C1, B.another, B.another + 28, f).w : -1;
    const clEx = at<Pose['expr']>([[0, 'deadpan'], [B.badly, 'neutral'], [B.look, 'smile'], [B.again4, 'deadpan'], [B.soldiers, 'worried'], [B.wait, 'neutral'], [B.cb10, 'think'], [B.fits, 'smile'],
      [B.third, 'grin'], [B.hold, 'smile'], [B.tell, 'grin'], [B.you14, 'think'], [LS(20), 'neutral'], [B.cillie20, 'smile'], [B.always, 'smug'], [B.fine, 'grin']], f);
    const clA = [[0, 'hang'], [B.codeb - 8, 'hold'], [B.badly - 4, 'hang'], [B.look - 4, 'point'], [B.again4 + 6, 'hold'], [B.soldiers - 8, 'hold'], [B.wait + 10, 'shrug'], [B.cb10 - 4, 'hold'], [B.guess10 - 4, 'point'], [B.test10 + 6, 'hold'],
      [B.another, 'hang'], [B.another + 26, 'up'], [B.third + 14, 'hang'], [B.tell - 3, 'up'], [B.you14, 'hang'], [LS(20), 'hang'], [B.cillie20 - 6, 'hold'], [B.always - 6, 'point'], [B.fine + 6, 'hang']] as [number, 'hang'][];
    out.push(actor('clerk', cl, {expr: clEx, ...arm('L', [[0, 'hang'], [B.badly - 6, 'shrug'], [B.look + 20, 'hang'], [B.soldiers - 8, 'hold'], [B.wait + 10, 'hang']], f), ...arm('R', clA, f), walk: cw, look: -0.3,
      props: f >= B.tell - 3 && f < LS(14) + 40 ? ['cup'] : [], propHand: 'R'}, f, 2));
    // the extras: heads down over papers; groan, snicker, hold up slips, lean in, raise cups
    EXP.forEach((p, i) => {
      const ex = at<Pose['expr']>([[0, 'think'], [B.stare, 'worried'], [B.hey + 20, 'bored'], [B.unbr + i * 3, 'laugh'], [B.again4, 'bored'], [B.weeks, 'think'], [B.same5 + i * 5, 'grin'], [B.desk2 + 14, 'worried'],
        [LS(7), 'think'], [B.a1, 'shock'], [B.soldiers, 'laugh'], [B.wait, 'think'], [B.cb10, 'worried'], [B.clicks, 'shock'], [B.third, 'grin'], [B.tea, 'smile'], [B.you14, 'think'], [LS(20), 'bored']], f);
      const crowd = f >= B.wait && f < B.fits + 20, groan = f >= B.stare && f < B.hey, snick = f >= B.unbr && f < B.badly - 2, cup = f >= B.tell - 3 && f < LS(14) + 40;
      out.push(actor(EXID[i], crowd ? [p[0] + (i % 2 ? -0.5 : 0.5) * ramp(f, B.wait, B.wait + 24), p[1], p[2] + 0.9 * ramp(f, B.wait, B.wait + 24)] : p, {expr: ex,
        ...arm('L', [[0, 'hold'], [B.unbr + i * 3, 'cross'], [B.badly, 'hold']], f), ...arm('R', [[0, 'hold'], [B.same5 + i * 5 - 4, 'up'], [B.desk2 + 18, 'hold'], [B.tell - 3 + i, 'up'], [LS(14) + 20, 'hold']], f),
        lean: (groan ? 6 : snick ? 7 * Math.sin(f * 0.5 + i) : 4) + (crowd ? -4 : 0), look: crowd ? 0.5 * (i % 2 ? 1 : -1) : -0.3, propHand: 'R', props: cup ? ['cup'] : [],
        talk: snick ? 0.5 + 0.4 * Math.sin(f * 1.4) : 0}, f, 20 + i));
    });
    // the mocker
    const moEx = at<Pose['expr']>([[0, 'smug'], [B.hey, 'smug'], [B.badly, 'sly'], [B.again4 - 4, 'bored'], [B.weeks, 'smug'], [LS(7), 'smug'], [B.a3, 'shock'], [B.soldiers, 'laugh'], [B.wait, 'think'], [B.girl9, 'think'], [B.cb10, 'sly'], [B.pattern, 'shock'],
      [B.third, 'worried'], [B.tell, 'smile'], [B.you14, 'think'], [LS(20), 'smug'], [B.cillie20, 'smug'], [B.fine, 'grin']], f);
    out.push(actor('mocker', MO, {expr: moEx, ...arm('L', [[0, 'hip']], f), ...arm('R', [[0, 'lean'], [B.hey - 4, 'lean'], [B.wait, 'ear'], [B.cb10 - 8, 'hip'], [B.pattern, 'up'], [B.pattern + 40, 'hip'], [LS(20) - 4, 'hip'], [B.hand - 4, 'shrug'], [B.always, 'hip']], f),
      talk: talk(f, B.hey, LE(3)), lean: f >= B.hey - 4 && f < B.badly ? -4 : 0, look: -0.3, propHand: 'R', props: f >= B.tell - 3 && f < LS(14) + 40 ? ['cup'] : []}, f, 3));
    // the supervisor with the tea trolley
    if (f >= LS(13) - 40 && f < LS(14) + 40) {
      const sw = walkIn(h(-5.4, 0, 0.45), SUP0, LS(13) - 40, LS(13) + 6, f);
      out.push(actor('supervisor', sw.p, {expr: at<Pose['expr']>([[0, 'smile'], [B.tea, 'grin'], [B.cillie13, 'smile'], [B.thank, 'wink']], f), walk: sw.w, ...arm('R', [[0, 'hang'], [B.somebody - 8, 'hold'], [B.tea + 8, 'up']], f), ...arm('L', [[0, 'hip']], f),
        look: 0.5, talk: talk(f, B.tell, B.thank + 12), propHand: 'R', props: f >= B.tell - 3 ? ['cup'] : []}, f, 4));
    }
  } else if (sec === 'park') {
    const wk = walkIn(TH0, TH1, B.bike - 18, B.bike + 12, f);
    const thEx = at<Pose['expr']>([[0, 'sly'], [B.nothing, 'angry'], [B.lazy - 2, 'grin'], [B.bike, 'sly'], [B.thieves, 'smug'], [B.try16, 'grin']], f);
    out.push(actor('thief', wk.p, {expr: thEx, walk: wk.w, ...arm('R', [[0, 'hold'], [B.nothing - 10, 'point'], [B.grab - 2, 'hold'], [B.lazy - 6, 'point'], [B.lazy + 6, 'up'], [B.tells + 10, 'hang'], [B.bike - 14, 'hang'], [B.one16 - 8, 'point'], [B.try16 + 12, 'up']], f),
      ...arm('L', [[0, 'hip'], [B.try16, 'wave']], f), look: 0.3, lean: f >= B.nothing && f < B.lazy ? -5 : 0}, f, 5));
    // a gardener cycles past in the background
    const gw = walk(f, 0, 0.7, 0.5);
    out.push(actor('exA', [PARK[0] - 12 + (gw.dist % 26), 0, -5.2], {expr: 'smile', walk: gw.phase, look: 0.5, armL: 'hold', armR: 'hold'}, f, 6));
    // an onlooker who watches the bike go
    out.push(actor('supervisor', pk(2.4, 0, 0.9), {expr: at<Pose['expr']>([[0, 'smile'], [B.try16, 'laugh']], f), armL: 'hold', armR: 'hip', look: -0.6, lean: f >= B.try16 ? 5 * Math.sin(f * 0.4) : 0}, f, 7));
  } else if (sec === 'xray') {
    out.push(actor('clerk', XC, {expr: at<Pose['expr']>([[0, 'think'], [B.reveals, 'smile'], [B.opens, 'grin']], f), ...arm('R', [[0, 'point'], [B.opens - 6, 'up']], f), armL: 'hip', look: 0.7, lean: -3}, f, 2));
    out.push(actor('mocker', XM, {expr: at<Pose['expr']>([[0, 'smug'], [B.wired, 'think'], [B.opens, 'shock']], f), ...arm('R', [[0, 'lean'], [B.opens, 'up']], f), armL: 'hip', look: -0.7}, f, 3));
    out.push(actor('exB', XE, {expr: at<Pose['expr']>([[0, 'think'], [B.opens, 'grin']], f), armL: 'hold', armR: 'hold', look: -0.7, lean: 5}, f, 21));
  } else if (sec === 'wall') {
    const clEx = at<Pose['expr']>([[0, 'smile'], [B.clerk22, 'smile'], [B.pins, 'smug'], [B.three22, 'grin']], f);
    out.push(actor('clerk', CW, {expr: clEx, ...arm('R', [[0, 'hold'], [B.clerk22 - 6, 'up'], [B.pins + 8, 'hold'], [B.whole, 'hip']], f), ...arm('L', [[0, 'hip']], f), look: -0.4}, f, 2));
    EW.forEach((p, i) => out.push(actor(EXID[i], p, {expr: at<Pose['expr']>([[0, 'think'], [B.pins, 'smile'], [B.whole, 'laugh']], f), armL: 'hold', armR: f >= B.whole ? 'cross' : 'hold', look: 0.4 - i * 0.4, lean: f >= B.whole ? 6 * Math.sin(f * 0.4 + i) : 3}, f, 21 + i)));
    out.push(actor('mocker', MW, {expr: at<Pose['expr']>([[0, 'smug'], [B.pins, 'worried'], [B.whole, 'smile']], f), ...arm('R', [[0, 'hip'], [B.whole, 'up']], f), armL: 'hip', look: 0.4}, f, 3));
  }
  return out;
}

// ---------- the Short ----------
const lensFor = (c: Cam): {focus: number; cinf: number} => {
  const d = Math.hypot(c.pos[0] - c.look[0], c.pos[1] - c.look[1], c.pos[2] - c.look[2]);
  return {focus: d, cinf: c.fov <= 34 ? 12 : c.fov <= 41 ? 7 : 0};
};
// faces that would be cropped by a frame edge, sit under a caption or grow too big FADE out (alpha averaged over +-8 frames), never pop
const capChunks = (() => {
  const out: {text: string; f0: number}[] = [];
  for (let i = 0; i < WORDS.length; i++) {
    const a = WORDS[i].w.replace(/^"|"$/g, ''), b = WORDS[i + 1]?.w.replace(/^"|"$/g, '');
    if (b && !/[.,!?]$/.test(a) && (a.length <= 4 || b.length <= 3) && (a + b).length <= 12) { out.push({text: `${a} ${b}`, f0: WORDS[i].f}); i++; } else out.push({text: a, f0: WORDS[i].f});
  }
  return out;
})();
const capAt = (f: number) => { const i = capChunks.findIndex((c, k) => f >= c.f0 && (k === capChunks.length - 1 || f < capChunks[k + 1].f0)); return i < 0 ? null : capChunks[i].text.replace(/[.,!?]+$/g, ''); };
const pcam = new THREE.PerspectiveCamera(40, 1080 / 1920, 0.05, 2500);
const rawHeads = (g: number): Head[] => { HEADS = []; actors(g, sectionAt(g)); return HEADS; };
const keyed = (hs: Head[]) => { const seen: Record<string, number> = {}; return hs.map((h2) => `${h2.id}#${(seen[h2.id] = (seen[h2.id] ?? 0) + 1)}`); };
const badCache = new Map<number, Map<string, number>>();
function badAt(g: number): Map<string, number> {
  const hit = badCache.get(g); if (hit) return hit;
  const c = camAt(g), m = new Map<string, number>(), hs = rawHeads(g), ks = keyed(hs), cap = capAt(g), capW = cap ? Math.min(1080 - 144, cap.length * 54 + 40) : 0;
  pcam.position.set(...c.pos); pcam.up.set(0, 1, 0); pcam.lookAt(...c.look); pcam.rotateZ((c.roll * Math.PI) / 180); pcam.fov = c.fov; pcam.updateProjectionMatrix(); pcam.updateMatrixWorld();
  const up = new THREE.Vector3(0, 1, 0).applyQuaternion(pcam.quaternion), right = new THREE.Vector3(1, 0, 0).applyQuaternion(pcam.quaternion), fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(pcam.quaternion);
  hs.forEach((hd, i) => {
    const p = new THREE.Vector3(...hd.p);
    if (p.clone().sub(pcam.position).dot(fwd) < 0.1) { m.set(ks[i], 1); return; }
    const s = p.clone().project(pcam), x = (s.x + 1) / 2 * 1080, y = (1 - s.y) / 2 * 1920;
    const e = p.clone().addScaledVector(right, hd.r).project(pcam), r = Math.abs((e.x + 1) / 2 * 1080 - x);
    const e2 = p.clone().addScaledVector(up, hd.r).project(pcam), rv = Math.abs((1 - e2.y) / 2 * 1920 - y);
    let bad = 0;
    if (x + r < 0 || x - r > 1080 || y + rv < 0 || y - rv > 1920) bad = 0;                                           // off screen: nothing to hide
    else {
      const outside = Math.max(0, r - x, x + r - 1080, rv - y, y + rv - 1920);
      if (cap && y + rv * 0.85 > 1240 && y - rv * 0.85 < 1362 && Math.abs(x - 540) < capW / 2 + r * 0.8) bad = 1;
      if (outside > 0.12 * r && r > 40 && !hd.moving) bad = 1;
      if (2 * r > 0.58 * 1080) bad = 1;
    }
    m.set(ks[i], bad);
  });
  if (badCache.size > 400) badCache.clear();
  badCache.set(g, m); return m;
}
const alphaOf = (key: string, f: number): number => {
  let sum = 0, n = 0;
  for (let g = Math.max(0, f - 8); g <= Math.min(DURATION - 1, f + 8); g++) { const v = badAt(g).get(key); if (v !== undefined) { sum += v; n++; } }
  return n ? 1 - clamp((sum / n - 0.1) / 0.4) : 1;
};
const fadedActors = (f: number): Actor[] => {
  HEADS = []; const acts = actors(f, sectionAt(f)), hs = HEADS.slice(), ks = keyed(hs);
  const al = ks.map((k) => alphaOf(k, f));
  HEADS = hs.filter((_, i) => al[i] >= 0.3);
  return acts.map((a, i) => (al[i] < 0.99 ? {...a, alpha: al[i]} : a));
};
export function heads(f: number): Head[] {
  fadedActors(f); return HEADS;
}
const wipeTex = (): THREE.CanvasTexture => {
  const c = document.createElement('canvas'); c.width = 512; c.height = 300; const g = c.getContext('2d') as CanvasRenderingContext2D;
  g.fillStyle = '#f2e8cc'; g.fillRect(0, 0, 512, 300); g.fillStyle = 'rgba(90,70,40,.12)'; for (let i = 0; i < 40; i++) g.fillRect(Math.random() * 512, Math.random() * 300, 30, 2);
  g.strokeStyle = '#5a4a36'; g.lineWidth = 10; g.strokeRect(5, 5, 502, 290); g.fillStyle = '#2a2630'; g.font = '150px "Lilita One"'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('C I L', 256, 156);
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; return tx;
};
export const CILLIES = {
  build: (e: Parameters<typeof buildWorld>[0]) => {
    W = buildWorld(e);
    WIPE = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.62), new THREE.MeshBasicMaterial({map: wipeTex(), fog: false, side: THREE.DoubleSide}));
    WIPE.visible = false; WIPE.renderOrder = 10; e.scene.add(WIPE);
    return updateWorld;
  },
  frame: (f: number): FrameState => {
    const cam = camAt(f), sec = sectionAt(f);
    const shadowAt: V3 = sec === 'tent' ? t(0, 1, -1.5) : sec === 'hut' ? h(0, 1, -1) : sec === 'park' ? pk(-1, 1, 0) : sec === 'xray' ? xr(0, 1, 0) : wl(0, 1, -2);
    return {cam, light: lightAt(f, sec), dof: lensFor(cam), actors: fadedActors(f), shadowAt};
  },
};
void lamp; void lerp; void TOP;
