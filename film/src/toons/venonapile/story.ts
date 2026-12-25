// "venonapile": Moscow's perfect code, one printing mistake, and the codebreakers who noticed the same page twice.
// Every beat is timed from the narration's word timings (public/voice/venonapile.words.json): actions land 0-3 frames
// before their word, so a re-voiced script re-flows the whole Short.
//
// ACTION TIMELINE (A story action | R reactor | F living world | G foreground parallax | C camera). Rooms: FACT print shop, HALL
// Arlington Hall, IN the "You see," cutaway, DOORS the analogy, OFF Gardner's night office, CONF the rainy interview room.
//  0    "Moscow's perfect code was unbreakable" A the press spits two identical pages under the hook sign SAME PAGE, PRINTED TWICE | R printer stares | F rollers, flywheel, steam, swinging bulb, snow | G pad stack and barrel | C f0 push at the sign, whip to the pair
//  68   "Then someone printed the same page twice" A a fresh pair slides out and lands side by side | R printer's jaw drops | F steam | G ink barrel | C whip to pair, close on the PAD NO. SEVEN label, face
//  139  [hard cut 1] "Arlington Hall, 1943" A gatepost sign in the window, pull back to the whole hall | R clerks look up | F fan, clock, typewriters, clerk strolls past | G desk lamp | C pull_back_reveal
//  197  "Codebreakers stare at Soviet cables" A clerks hold cables up | R clerks scratch heads | F motes, lamps | G lamp | C faces, TOP SECRET stack
//  268  "Every cable is a wall of numbers" A a clerk holds a cable of numbers | R pencil falls from a clerk on "read" | F typewriter keys | C push_in macro
//  378  "Crack that? ... boil the ocean" A colleague laughs, points at the cable | R clerks snicker | F smoke from pipe | C orbit
//  472  "A supervisor shrugs ... Go home" A supervisor shrugs, puffs pipe | R codebreaker stays calm | F pipe smoke | C push_in, calm face
//  589  "lays two cables side by side" A codebreaker lays two cables on the desk | R colleague rolls eyes | F fan | C follow_object, high macro
//  677  "Weeks go by. The cable stack keeps growing" A a clerk dumps a bundle on the stack, the clock spins | R codebreaker nods | F clock | C tilt_up_reveal
//  760  "The jokes get louder. She keeps comparing" A she slides cables across the desk | R colleague mocks | C orbit
//  830  "She circles one number group. It appears in both" A pencil circle on the left cable then the right | R colleague stops laughing | C push_in
//  914  "Then another match. Then another. Then a whole column" A circles spread, a column | R clerks lean in | C speed_whip
//  1010 "Wait, a perfect code is repeating itself?" A supervisor takes the pipe out | R colleague's jaw drops | C push_in
//  1080 [wipe] "You see, the key is a pad of random numbers" A the torn page hovers, THE ONE RED RING, a hand tears a page | F digit wall, motes | C xray_dive
//  1189 "Use each page once" A the page slips into the locked box, padlock shuts | R clerks shake heads | C push_in
//  1269 "Use one twice ... cancels the key" A two cables slide together, the key number pops | C xray_dive
//  1388 [wipe] "Like two doors sharing one key" A one giant key opens door A then door B | R locksmith beams | C foreground_wipe, doors
//  1448 [hard cut 2] "In 1942 ... duplicated pad pages" A the press spits identical pages | R printer shrugs | C hard_cut
//  1584 "saved a few rubles and lost a few spies" A printer pockets coins, little spies fall out of a ledger | C moving_dissolve
//  1688 [wipe] "That one tiny repeat cracks open a network" A pencil circle glows on the cable | R codebreaker smiles | C push_in
//  1796 [wipe] "Linguist Meredith Gardner rebuilds the codebook" A Gardner writes words over the codebook | C push_in
//  1934 "In 1946 he reads his first message" A Gardner holds up the decoded page | R clerks gather | C pull_back_reveal
//  2011 "Code names fill the page. Manhattan Project" A names appear | R Gardner freezes | C push_in
//  2124 "about 3000 cables open up" A stacks of decoded cables rise | R clerks stare | C tilt_up_reveal
//  2218 "Venona points to Klaus Fuchs" A Gardner points at the photo | R Fuchs sweats | C follow_object
//  2349 "He had passed atomic secrets to Moscow" A Fuchs slides the envelope to the MOSCOW bag | C push_in
//  2417 [wipe] "Fuchs confesses in 1950" A Fuchs signs | R officer watches | C push_through
//  2483 "Moscow's page, printed twice, lies on a desk, circled in red" A two identical pages with the pencil circle | F rain, clock | C pull_back_reveal, held
import * as THREE from 'three';
import {Actor, FrameState, Light} from '../../toon/engine';
import {arm, drawToon, Outfit, Pose, poseKey} from '../../toon/cast';
import {aim, at, blinkAt, Cam, camFromKeys, CamKey, clamp, E, EaseName, idle, lerp, lerp3, ramp, talk, V3, walk} from '../../toon/motion';
import {LIGHTS} from '../../toon/lights';
import {ACCENT, buildWorld, CF, CMP_L, CMP_R, CONF_X, DESK_Y, DOOR_X, DOORA, DOORB, DR, FACT_X, FC, HALL_X, HL, IN, IN_X, LOCKBOX, OF, OFF_X, PADBIG, drawCable, drawDecoded, STACK, World} from './world';
import wordsJson from '../../../public/voice/venonapile.words.json';
import voiceJson from '../../../public/voice/venonapile.json';

void ACCENT;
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
  cb: {shirt: '#4f9a5a', shirt2: '#f4ecd8', pattern: 'cardigan', pants: '#5a4a6a', hair: 'side', hairCol: '#6a4226', glasses: true, size: 'adult', slim: true},
  col: {shirt: '#f4ecd8', shirt2: '#d9a21b', pattern: 'vest', pants: '#3a3a48', bow: '#c62828', moustache: true, hair: 'comb', hairCol: '#3a2a20', size: 'adult', slim: true},
  sup: {shirt: '#27356b', pants: '#1f2a4f', tie: '#c8c8d0', hair: 'tuft', hairCol: '#9a9aa4', size: 'big'},
  gar: {shirt: '#f4ecd8', shirt2: '#7a4fc2', pattern: 'vest', pants: '#4a4a58', hat: 'flat', hatCol: '#8a7a5a', size: 'adult', slim: true},
  fuchs: {shirt: '#c4602a', pants: '#3a3a48', glasses: true, hair: 'comb', hairCol: '#3a2a20', size: 'adult'},
  clA: {shirt: '#f4f4f6', pants: '#2fa39a', hair: 'curly', hairCol: '#3a2018', size: 'adult'},
  clB: {shirt: '#f4f4f6', pants: '#2fa39a', hair: 'side', hairCol: '#8a5a2a', size: 'adult', slim: true},
  clC: {shirt: '#f4f4f6', pants: '#2fa39a', hair: 'tuft', hairCol: '#2a2020', size: 'teen'},
  lock: {shirt: '#3a8fc4', shirt2: '#f4ecd8', pattern: 'apron', pants: '#6a4a2a', hat: 'cap', hatCol: '#e8584a', size: 'adult'},
  prn: {shirt: '#8a8a98', shirt2: '#4a4a58', pattern: 'apron', pants: '#4a3a2a', hat: 'flat', hatCol: '#2a2a34', moustache: true, hairCol: '#3a2a20', size: 'big'},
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
// framing guard: an actor whose face would be cropped, hidden under a caption or oversized fades out (never pops)
const CAPS = (() => {
  const out: {text: string; f0: number}[] = [];
  for (let i = 0; i < WORDS.length; i++) {
    const a = WORDS[i].w.replace(/^"|"$/g, ''), b = WORDS[i + 1]?.w.replace(/^"|"$/g, '');
    if (b && !/[.,!?]$/.test(a) && (a.length <= 4 || b.length <= 3) && (a + b).length <= 12) { out.push({text: `${a} ${b}`, f0: WORDS[i].f}); i++; } else out.push({text: a, f0: WORDS[i].f});
  }
  return out;
})();
const GCAM = new THREE.PerspectiveCamera(40, 1080 / 1920, 0.05, 2500);
const badAt = (p: V3, r: number, ff: number, moving: boolean): number => {
  const c = camAt(ff);
  GCAM.position.set(...c.pos); GCAM.up.set(0, 1, 0); GCAM.lookAt(...c.look); GCAM.rotateZ((c.roll * Math.PI) / 180); GCAM.fov = c.fov; GCAM.updateProjectionMatrix(); GCAM.updateMatrixWorld();
  const P3 = new THREE.Vector3(...p);
  if (P3.clone().sub(GCAM.position).dot(new THREE.Vector3(0, 0, -1).applyQuaternion(GCAM.quaternion)) < 0.1) return 0;
  const up = new THREE.Vector3(0, 1, 0).applyQuaternion(GCAM.quaternion), right = new THREE.Vector3(1, 0, 0).applyQuaternion(GCAM.quaternion);
  const s = P3.clone().project(GCAM), x = (s.x + 1) / 2 * 1080, y = (1 - s.y) / 2 * 1920;
  const e = P3.clone().addScaledVector(right, r).project(GCAM), rr = Math.abs((e.x + 1) / 2 * 1080 - x);
  const e2 = P3.clone().addScaledVector(up, r).project(GCAM), rv = Math.abs((1 - e2.y) / 2 * 1920 - y);
  if (x + rr < 0 || x - rr > 1080 || y + rv < 0 || y - rv > 1920) return 0;
  const i = CAPS.findIndex((cc, k) => ff >= cc.f0 && (k === CAPS.length - 1 || ff < CAPS[k + 1].f0)), cap = i < 0 ? '' : CAPS[i].text.replace(/[.,!?]+$/g, ''), capW = Math.min(1080 - 144, cap.length * 54 + 40);
  if (cap && y + rv * 0.85 > 1240 && y - rv * 0.85 < 1362 && Math.abs(x - 540) < capW / 2 + rr * 0.8) return 1;
  const outside = Math.max(0, rr - x, x + rr - 1080, rv - y, y + rv - 1920);
  if (outside > 0.12 * rr && rr < 300 && rr > 40 && !moving) return 1;
  if (2 * rr > 0.58 * 1080) return 1;
  return 0;
};
const actor = (id: string, p: V3, pose: Pose, f: number, seed: number, extra: Partial<Actor> = {}): Actor => {
  const hh = headOf(CAST[id].size), hp = (): V3 => [p[0], p[1] + hh.dy, p[2]];
  let bad = 0; for (let k = -8; k <= 8; k += 2) bad += badAt(hp(), hh.r, f + k, (pose.walk ?? -1) >= 0);
  const guard = id === 'prn' && f >= B.same0 - 12 && f < B.twice0 + 30 ? 1 : clamp(1 - 6 * (bad / 9));
  extra = {...extra, alpha: (extra.alpha ?? 1) * guard};
  const i = idle(f, seed);
  const ps: Pose = {blink: blinkAt(f, seed), headTilt: i.headTilt, bob: i.bob, ...pose, lean: (pose.lean ?? 0) + i.tilt};
  const al = extra.alpha ?? 1;
  if (al > 0.5) HEADS.push({id, p: [p[0] + i.sway, p[1] + hh.dy + (ps.bob ?? 0) * 2.25, p[2]], r: hh.r, moving: (ps.walk ?? -1) >= 0});
  return {key: poseKey(id, ps), draw: (g) => drawToon(g, CAST[id], ps), x: p[0] + i.sway, y: p[1], z: p[2], ...extra};
};
const headAt = (p: V3, id: string): V3 => [p[0], p[1] + headOf(CAST[id].size).dy, p[2]];

// ---------- the beats ----------
export const B = {
  moscow: cue(0, 'moscow'), unbreak: cue(0, 'unbreakable'), then0: cue(0, 'then'), printed: cue(0, 'printed'), same0: cue(0, 'same'), page0: cue(0, 'page'), twice0: cue(0, 'twice'),
  arl: cue(1, 'arlington'), y43: cue(1, '1943'), cbk: cue(1, 'codebreakers'), stare: cue(1, 'stare'), soviet1: cue(1, 'soviet'), cables1: cue(1, 'cables'),
  every: cue(2, 'every'), wall: cue(2, 'wall'), numbers: cue(2, 'numbers'), nobody2: cue(2, 'nobody'), read: cue(2, 'read'), word2: cue(2, 'word'),
  that3: cue(3, 'that'), colleague: cue(3, 'colleague'), laughs: cue(3, 'laughs'), boil: cue(3, 'boil'), ocean: cue(3, 'ocean'),
  sup: cue(4, 'supervisor'), shrugs: cue(4, 'shrugs'), means: cue(4, 'means'), go4: cue(4, 'go'), home: cue(4, 'home'),
  young: cue(5, 'young'), lays: cue(5, 'lays'), two5: cue(5, 'two'), side: cue(5, 'side'),
  weeks: cue(6, 'weeks'), cable6: cue(6, 'cable'), stack: cue(6, 'stack'), keeps6: cue(6, 'keeps'), growing: cue(6, 'growing'),
  jokes: cue(7, 'jokes'), louder: cue(7, 'louder'), she7: cue(7, 'she'), comparing: cue(7, 'comparing'),
  she8: cue(8, 'she'), circles: cue(8, 'circles'), group: cue(8, 'group'), appears: cue(8, 'appears'), both: cue(8, 'both'),
  another1: cue(9, 'another'), then9b: cue(9, 'then', 1), another2: cue(9, 'another', 1), then9c: cue(9, 'then', 2), column: cue(9, 'column'),
  wait: cue(10, 'wait'), repeating: cue(10, 'repeating'), itself: cue(10, 'itself'),
  yousee: cue(11, 'you'), key11: cue(11, 'key'), pad11: cue(11, 'pad'), random: cue(11, 'random'), one11: cue(11, 'one'), page11: cue(11, 'page'), message: cue(11, 'message'),
  use12: cue(12, 'use'), once: cue(12, 'once'), nobody12: cue(12, 'nobody'), crack12: cue(12, 'crack'),
  use13: cue(13, 'use'), twice13: cue(13, 'twice'), subtracting: cue(13, 'subtracting'), other: cue(13, 'other'), cancels: cue(13, 'cancels'), key13: cue(13, 'key'),
  like: cue(14, 'like'), doors: cue(14, 'doors'), sharing: cue(14, 'sharing'), one14: cue(14, 'one'), key14: cue(14, 'key'),
  in15: cue(15, 'in'), rushed: cue(15, 'rushed'), printing: cue(15, 'printing'), duplicated: cue(15, 'duplicated'), pad15: cue(15, 'pad'), pages15: cue(15, 'pages'),
  printers: cue(16, 'printers'), saved: cue(16, 'saved'), rubles: cue(16, 'rubles'), lost: cue(16, 'lost'), spies16: cue(16, 'spies'),
  that17: cue(17, 'that'), tiny: cue(17, 'tiny'), cracks: cue(17, 'cracks'), network: cue(17, 'network'), spies17: cue(17, 'spies'),
  linguist: cue(18, 'linguist'), meredith: cue(18, 'meredith'), rebuilds: cue(18, 'rebuilds'), codebook: cue(18, 'codebook'), word18: cue(18, 'word'), time: cue(18, 'time'),
  in19: cue(19, 'in'), he19: cue(19, 'he'), reads: cue(19, 'reads'), first: cue(19, 'first'), message19: cue(19, 'message'),
  code: cue(20, 'code'), names: cue(20, 'names'), fill: cue(20, 'fill'), spies20: cue(20, 'spies'), manhattan: cue(20, 'manhattan'),
  over: cue(21, 'over'), k3000: cue(21, '3000'), cables21: cue(21, 'cables'), up: cue(21, 'up'),
  venona: cue(22, 'venona'), clue: cue(22, 'clue'), pointing: cue(22, 'pointing'), klaus: cue(22, 'klaus'), fuchs22: cue(22, 'fuchs'), los: cue(22, 'los'), physicist: cue(22, 'physicist'),
  he23: cue(23, 'he'), passed: cue(23, 'passed'), secrets: cue(23, 'secrets'), moscow23: cue(23, 'moscow'),
  fuchs24: cue(24, 'fuchs'), confesses: cue(24, 'confesses'), y50: cue(24, '1950'),
  moscow25: cue(25, 'moscow'), page25: cue(25, 'page'), printed25: cue(25, 'printed'), twice25: cue(25, 'twice'), lies: cue(25, 'lies'), desk: cue(25, 'desk'), circled: cue(25, 'circled'), red: cue(25, 'red'),
};
// set changes: two hard cuts on word onsets (139, 1448) and five foreground wipes (the swap lands mid-wipe)
const CUT1 = LS(1), CUT2 = LS(15);
const WIPES = [1080, 1388, 1688, 1796, 2417];
const WIPE_LEN = 20;
type Section = 'fact' | 'hall' | 'inner' | 'doors' | 'office' | 'conf';
const sectionAt = (f: number): Section =>
  f < CUT1 ? 'fact' : f < WIPES[0] ? 'hall' : f < WIPES[1] ? 'inner' : f < CUT2 ? 'doors' : f < WIPES[2] ? 'fact' : f < WIPES[3] ? 'hall' : f < WIPES[4] ? 'office' : 'conf';

// ---------- places ----------
const CB_H = HL(-0.7, 0, -2.35), COL_H = HL(1.3, 0, -2.3), SUP_H = HL(2.95, 0, -2.15), CLA_H = HL(-2.3, 0, -2.3), CLB_H = HL(-3.4, 0, -2.0);
const PR_A = FC(-1.7, 0, 0.5), PR_B = FC(2.3, 0, 2.1), LEDGER = FC(3.6, DESK_Y + 0.1, 1.4);
const CB_I = IN(-2.4, 0, 0.3), CLA_I = IN(0.9, 0, 0.5), CLB_I = IN(3.7, 0, 0.3);
const LOCK_D = DR(0, 0, -1.4);
const GAR_A = OF(-0.4, 0, -2.7), GAR_B = OF(-1.4, 0, -2.7), FUCHS_O = OF(2.3, 0, -0.9);
const FUCHS_C = CF(-1.0, 0, -2.7), OFFICER = CF(1.4, 0, -2.7);
const TP: V3 = IN(-0.4, 2.0, -0.4);                                         // the torn page hovering over the pad (the trick object)
const CP_L: V3 = IN(-2.2, 1.7, -0.5), CP_R: V3 = IN(2.2, 1.7, -0.5), KEYT: V3 = IN(0, 3.0, -0.5);
const PAIR_A: V3 = CF(-0.38, DESK_Y + 0.05, -1.05), PAIR_B: V3 = CF(0.38, DESK_Y + 0.05, -1.05);
const CONF_PAPER: V3 = CF(-0.9, DESK_Y + 0.05, -1.0);

// ---------- camera ----------
type Shot = {f: number; pos: V3; look: V3; fov: number; roll?: number; move?: number; ease?: EaseName; path?: V3[]; cut?: boolean; drift?: {pos?: V3; look?: V3; fov?: number; roll?: number; orbit?: number}};
const orbitAbout = (pos: V3, look: V3, deg: number): V3 => {
  const a = (deg * Math.PI) / 180, x = pos[0] - look[0], z = pos[2] - look[2];
  return [look[0] + x * Math.cos(a) + z * Math.sin(a), pos[1], look[2] - x * Math.sin(a) + z * Math.cos(a)];
};
const add3 = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const orb = (t: V3, d: number, az: number, el: number, fov: number, roll = 0, off: V3 = [0, 0, 0]) => {
  const a = (az * Math.PI) / 180, e = (el * Math.PI) / 180, look: V3 = [t[0] + off[0], t[1] + off[1], t[2] + off[2]];
  return {pos: [look[0] + Math.sin(a) * Math.cos(e) * d, look[1] + Math.sin(e) * d, look[2] + Math.cos(a) * Math.cos(e) * d] as V3, look, fov, roll};
};
const fc = (id: string, p: V3, X: number, Y: number, R: number, az = 0, el = 0, fov = 38, roll = 0) => aim(headAt(p, id), {X, Y, R, fov, az, el, roll});
const mid = (a: V3, b: V3): V3 => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
const CMPM: V3 = [(CMP_L[0] + CMP_R[0]) / 2, DESK_Y + 0.04, CMP_L[2]];

const SHOTS: Shot[] = [
  // ---- HOOK (print shop): frame 0 = the sign SAME PAGE, PRINTED TWICE over the press, two identical pages on the feed table
  {f: 0, ...orb(FC(0.4, 2.3, 0), 6.0, 14, 8, 50, -3), move: 0},
  {f: B.unbreak - 6, ...fc('prn', PR_A, 520, 860, 215, 18, 2, 38, 3), move: 10},
  {f: B.then0 - 4, ...orb(FC(0.4, 1.2, 0.2), 4.2, -14, 14, 42, -2), move: 8},
  {f: B.same0 - 4, ...orb(FC(0.4, 1.3, 0.35), 3.4, 6, 22, 40, 3), move: 8},
  {f: B.twice0 - 3, ...fc('prn', PR_A, 560, 800, 160, -16, 0, 40, -3), move: 12},
  // ---- HALL (hard cut on "Arlington"): gatepost sign, pull back to the whole hall
  {f: CUT1, cut: true, ...orb([0.1, 1.55, -5.9], 4.2, 0, 2, 38, -2), move: 0},
  {f: B.y43 - 6, ...orb(HL(0, 1.3, -1.0), 10.5, 12, 8, 50, 2), move: 14},
  {f: B.cbk - 4, ...fc('clA', CLA_H, 540, 820, 190, 16, 2, 38, 3), move: 10},
  {f: B.soviet1 - 4, ...orb(STACK, 2.6, 18, 12, 40, -2, [0, 0.35, 0.2]), move: 9},
  {f: B.every - 3, ...orb(HL(-2.2, 1.0, -1.5), 2.6, -12, 6, 38, 2), move: 9},
  {f: B.wall - 4, ...fc('cb', CB_H, 500, 820, 195, -14, 2, 38, -3), move: 10},
  {f: B.nobody2 - 3, ...fc('clB', CLB_H, 560, 800, 200, 12, 0, 38, 2), move: 9},
  {f: B.read - 3, ...orb(HL(-3.0, 1.0, -1.0), 4.0, 10, 6, 44, -2), move: 8},
  {f: B.that3 - 5, ...fc('col', COL_H, 540, 800, 215, 12, 2, 38, -3), move: 9},
  {f: B.colleague - 4, ...orb(HL(0.2, 1.3, -1.8), 8.5, -16, 6, 48, 2), move: 10},
  {f: B.boil - 3, ...fc('col', COL_H, 480, 780, 230, -22, 0, 36, 3), move: 9},
  {f: B.sup - 4, ...fc('sup', SUP_H, 540, 800, 215, 16, 2, 38, -2), move: 10},
  {f: B.means - 4, ...fc('cb', CB_H, 560, 820, 200, 14, 0, 38, 2), move: 9},
  {f: B.go4 - 3, ...fc('sup', SUP_H, 500, 780, 225, -20, 0, 36, 3), move: 9},
  {f: B.young - 3, ...fc('cb', CB_H, 540, 820, 210, 20, 2, 38, -3), move: 9},
  {f: B.lays - 4, ...orb(CMPM, 2.4, 6, 52, 40, 3), move: 9},
  {f: B.side - 3, ...fc('col', COL_H, 560, 800, 205, 14, 0, 38, -2), move: 9},
  {f: B.weeks - 3, ...fc('cb', CB_H, 520, 800, 215, -18, 2, 38, 2), move: 9},
  {f: B.cable6 - 4, ...orb(STACK, 3.6, -14, -10, 46, 2, [0, 0.8, 0]), move: 10},
  {f: B.growing - 5, ...fc('cb', CB_H, 540, 820, 195, -16, 0, 38, -2), move: 9},
  {f: B.jokes - 3, ...fc('col', COL_H, 520, 780, 225, 18, 0, 36, 3), move: 9},
  {f: B.she7 - 4, ...orb(CMPM, 2.0, -10, 48, 38, -3), move: 9},
  {f: B.she8 - 3, ...fc('cb', CB_H, 560, 840, 200, 12, 2, 38, 2), move: 9},
  {f: B.group - 3, ...orb(CMPM, 1.9, 8, 56, 36, 3), move: 8},
  {f: B.appears - 3, ...fc('col', COL_H, 540, 800, 210, -14, 0, 38, -3), move: 8},
  {f: B.another1 - 4, ...orb(CMPM, 2.1, -14, 54, 38, -3), move: 6},
  {f: B.then9b - 3, ...fc('clA', CLA_H, 520, 820, 200, 20, 0, 38, 3), move: 8},
  {f: B.then9c - 3, ...orb(CMPM, 1.8, 12, 58, 36, 3), move: 8},
  {f: B.wait - 3, ...fc('sup', SUP_H, 540, 800, 215, -12, 0, 38, -2), move: 8},
  {f: B.repeating - 3, ...fc('col', COL_H, 540, 800, 220, 14, 0, 36, 3), move: 8},
  // ---- IN (wipe): the "You see," cutaway
  {f: WIPES[0], cut: true, ...orb(TP, 5.0, 8, 4, 40, -2), move: 0},
  {f: B.key11 - 3, ...orb(PADBIG, 5.0, 24, 18, 44, 3, [0, 1.0, 0]), move: 10},
  {f: B.random - 3, ...orb(IN(0, 3.4, -3.9), 4.6, -10, -2, 44, -2), move: 9},
  {f: B.one11 - 4, ...fc('cb', CB_I, 540, 820, 200, 22, 2, 38, -3), move: 9},
  {f: B.message - 3, ...orb(TP, 2.6, -18, 6, 38, 3), move: 9},
  {f: B.use12 - 3, ...orb(LOCKBOX, 4.2, 20, 14, 42, -2, [0, 0.9, 0]), move: 9},
  {f: B.nobody12 - 3, ...fc('clA', CLA_I, 520, 820, 200, 14, 0, 38, 2), move: 9},
  {f: B.use13 - 3, ...orb(IN(0, 1.8, -0.5), 7.0, 0, 6, 48, -2), move: 9},
  {f: B.subtracting - 4, ...orb(IN(0, 1.7, -0.5), 2.8, 10, 4, 38, 3), move: 8},
  {f: B.cancels - 4, ...orb(KEYT, 2.6, -8, -4, 36, -3), move: 7},
  {f: B.key13 - 3, ...fc('cb', CB_I, 560, 820, 200, 18, 0, 38, 2), move: 8},
  // ---- DOORS (wipe): one key, two doors
  {f: WIPES[1], cut: true, ...orb(DR(0, 1.7, -2.5), 8.6, 0, 6, 50, -2), move: 0},
  {f: B.doors - 4, ...orb(DR(DOORA[0] + 0.5, 1.4, -3.3), 3.6, 8, 4, 40, 3), move: 9},
  {f: B.sharing - 3, ...fc('lock', LOCK_D, 540, 820, 210, -10, 2, 38, -2), move: 9},
  {f: B.one14 - 3, ...orb(DR(DOORB[0] + 0.5, 1.4, -3.3), 3.6, -8, 4, 40, -3), move: 8},
  {f: B.key14 - 2, ...orb(DR(0, 1.7, -2.5), 7.6, -4, 8, 48, 2), move: 8},
  // ---- FACT again (hard cut on "In"): the twist
  {f: CUT2, cut: true, ...orb(FC(0.4, 1.8, 0), 7.2, -12, 8, 48, -2), move: 0},
  {f: B.rushed - 3, ...fc('prn', PR_A, 540, 830, 215, 16, 2, 38, 3), move: 9},
  {f: B.printing - 3, ...orb(FC(0.4, 1.2, 0.2), 3.0, 22, 10, 38, -2), move: 9},
  {f: B.duplicated - 3, ...orb(FC(0.4, 1.35, 0.35), 2.4, -8, 20, 36, 3), move: 8},
  {f: B.pad15 - 3, ...orb(FC(-1.0, 0.5, 0.9), 3.0, 14, 12, 38, -2), move: 8},
  {f: B.pages15 + 2, ...fc('prn', PR_A, 520, 830, 220, -14, 0, 36, -3), move: 8},
  {f: B.printers - 3, ...orb(mid(PR_A, PR_B), 7.0, 6, 8, 46, 2, [0, 1.0, 0]), move: 9},
  {f: B.saved - 3, ...fc('prn', PR_B, 540, 820, 210, -10, 0, 38, 2), move: 9},
  {f: B.lost - 3, ...orb(LEDGER, 3.4, -16, 10, 42, -2, [0, 0.6, 0]), move: 8},
  {f: B.spies16 - 3, ...orb(LEDGER, 6.0, 14, 8, 46, 2, [-1.0, 0.8, 0]), move: 8},
  // ---- HALL (wipe): the tiny repeat cracks a network
  {f: WIPES[2], cut: true, ...orb(CMPM, 2.0, 0, 52, 38, -2), move: 0},
  {f: B.cracks - 4, ...fc('cb', CB_H, 540, 820, 205, 14, 0, 38, 3), move: 9},
  {f: B.network - 3, ...orb(HL(0, 1.4, -1.2), 9.0, -10, 8, 50, -2), move: 10},
  // ---- OFFICE (wipe): Gardner
  {f: WIPES[3], cut: true, ...orb(OF(-0.3, DESK_Y + 0.1, -1.55), 2.3, 6, 48, 38, -2), move: 0},
  {f: B.meredith - 3, ...fc('gar', GAR_A, 540, 820, 205, 16, 2, 38, 3), move: 9},
  {f: B.rebuilds - 3, ...orb(OF(-3.3, 2.5, -3.8), 5.0, 14, 4, 42, -2), move: 9},
  {f: B.codebook - 3, ...orb(OF(-0.3, DESK_Y + 0.1, -1.55), 2.1, -10, 52, 38, 3), move: 8},
  {f: B.word18 - 3, ...fc('gar', GAR_A, 520, 820, 215, -16, 0, 36, -3), move: 8},
  {f: B.in19 - 3, ...orb(OF(0.2, 1.4, -2.0), 2.6, 4, 4, 38, 2), move: 8},
  {f: B.he19 - 3, ...orb(OF(0.8, 1.4, -1.2), 9.4, 8, 6, 50, -2), move: 12},
  {f: B.first - 3, ...fc('gar', GAR_A, 540, 820, 210, 14, 0, 38, 3), move: 8},
  {f: B.code - 3, ...orb(OF(0.2, 1.4, -2.0), 2.2, -6, 4, 36, -2), move: 8},
  {f: B.spies20 - 3, ...fc('gar', GAR_A, 540, 820, 225, -14, 0, 36, -3), move: 7},
  {f: B.manhattan - 3, ...orb(OF(-0.2, 2.5, -3.8), 4.2, 10, 0, 40, 2), move: 8},
  {f: B.over - 3, ...orb(OF(0, 0.6, 0.2), 6.0, 10, -12, 46, -2, [0, 0.8, 0]), move: 9},
  {f: B.k3000 - 3, ...orb(OF(0, 2.2, 0.2), 8.0, -8, -14, 48, 2, [0, 0.4, 0]), move: 10},
  {f: B.venona - 3, ...fc('gar', GAR_B, 520, 820, 205, 18, 0, 38, -3), move: 9},
  {f: B.pointing - 3, ...orb(OF(-0.2, 2.5, -3.8), 3.0, -10, 0, 38, 3), move: 8},
  {f: B.fuchs22 - 3, ...fc('fuchs', FUCHS_O, 540, 820, 215, -18, 0, 38, -2), move: 8},
  {f: B.los - 3, ...orb(OF(0.8, 1.5, -1.5), 6.6, 4, 6, 46, 2), move: 9},
  {f: B.he23 - 3, ...fc('fuchs', FUCHS_O, 560, 820, 220, 14, 0, 36, 3), move: 8},
  {f: B.secrets - 3, ...orb(OF(1.2, DESK_Y + 0.1, -1.9), 2.4, 12, 36, 38, -3), move: 8},
  // ---- CONF (wipe): the confession
  {f: WIPES[4], cut: true, ...orb(CF(0, 1.4, -1.5), 9.2, 0, 6, 50, -2), move: 0},
  {f: B.confesses - 3, ...orb(CONF_PAPER, 2.0, 8, 52, 38, 2), move: 8},
  {f: B.y50 - 3, ...fc('sup', OFFICER, 540, 820, 215, -14, 0, 38, -3), move: 8},
  {f: B.moscow25 - 4, ...orb(mid(PAIR_A, PAIR_B), 2.0, 0, 44, 36, -2), move: 9},
  {f: B.printed25 - 3, ...orb(mid(PAIR_A, PAIR_B), 3.0, -26, 28, 40, 3), move: 9},
  {f: B.lies - 4, ...orb(CF(0, 1.3, -1.8), 4.6, 8, 16, 46, -1, [0, 0, 0]), move: 14},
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
      const orbit = d.orbit ?? (i % 2 ? 1 : -1) * Math.min(12, 0.22 * (dEnd - from));
      K.push({f: dEnd, pos: add3(orbitAbout(s.pos, s.look, orbit), d.pos ?? [0, 0, 0]), look: add3(s.look, d.look ?? [0, 0, 0]), fov: s.fov + (d.fov ?? -1.5), roll: (s.roll ?? 0) + (d.roll ?? 0), ease: 'smooth'});
    }
  });
  return K;
}
const ROOMS = [HALL_X, FACT_X, OFF_X, CONF_X, IN_X, DOOR_X];
/** every camera key stays inside its room */
const inside = (k: CamKey): CamKey => {
  const c = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
  const rx = ROOMS.reduce((a, b) => (Math.abs(b - k.look[0]) < Math.abs(a - k.look[0]) ? b : a));
  return {...k, pos: [rx + c(k.pos[0] - rx, -4.5, 4.5), c(k.pos[1], 0.35, 4.4), c(k.pos[2], -3.3, 7.6)]};
};
const KEYS = keysFrom(SHOTS, DURATION).map(inside);
KEYS.forEach((k, i) => { if (i && k.f < KEYS[i - 1].f) throw new Error(`camera keys out of order at frame ${k.f} (a shot starts before the previous move lands)`); });
const KICKS = [{f: B.that3, a: 0.5}, {f: B.column, a: 0.7}, {f: B.cancels, a: 0.8}, {f: B.doors, a: 0.5}, {f: B.duplicated, a: 0.5}, {f: B.cracks, a: 0.6}, {f: B.spies20, a: 0.7}, {f: B.y50, a: 0.7}];
export function camAt(f: number): Cam {
  return camFromKeys(KEYS, f, {kicks: KICKS, creep: 0});
}

// ---------- the Short's light ----------
const RAIN: Light = {sky: '#b4c6dc', ground: '#5a6a88', hemi: 1.15, sun: '#e4ecf8', sunI: 1.2, az: 60, el: 55, fog: '#8a9cb4', fogNear: 30, fogFar: 200, skyTop: '#5a6c88', skyHor: '#9aaac0', sat: 1.08, lift: '#080a14', vig: 0.24};
const lightFor = (s: Section): Light => (s === 'fact' ? LIGHTS.golden : s === 'hall' ? LIGHTS.interior : s === 'inner' ? LIGHTS.stage : s === 'doors' ? LIGHTS.day : s === 'office' ? LIGHTS.night : RAIN);
const ROOM_X: Record<Section, number> = {fact: FACT_X, hall: HALL_X, inner: IN_X, doors: DOOR_X, office: OFF_X, conf: CONF_X};

// ---------- world animation ----------
let W: World | null = null;
const show = (m: THREE.Object3D, on: boolean) => { m.visible = on; };
const lerpArc = (a: V3, b: V3, t: number, arc: number): V3 => { const p = lerp3(a, b, t); return [p[0], p[1] + arc * Math.sin(t * Math.PI), p[2]]; };
let cacheL = -1, cacheR = -1, cacheBook = -1, cacheDec = '', cacheConf = -1;
const cableN = (f: number, right: boolean) => (f >= B.column ? 4 : f >= B.then9b ? 3 : f >= B.another1 ? 2 : f >= (right ? B.appears + 4 : B.group) ? 1 : 0);

function updateWorld(f: number) {
  const w = W as World, cam = camAt(f), camV = new THREE.Vector3(...cam.pos), sec = sectionAt(f);
  let pi = 0;
  const puff = (p: V3, s: number, op: number, col = '#f2eee8') => {
    if (pi >= w.puffs.length || op < 0.02) return; const m = w.puffs[pi++]; m.position.set(...p); m.scale.setScalar(Math.max(0.01, s));
    const mt = m.material as THREE.MeshToonMaterial; mt.opacity = clamp(op); mt.color.set(col);
  };
  w.puffs.forEach((m) => { m.position.y = -60; });
  // ---- the wipes: a big 3D panel slides past the lens while the room swaps behind it
  w.wipes.forEach((g, k) => {
    const t = (f - (WIPES[k] - WIPE_LEN / 2)) / WIPE_LEN, on = t >= 0 && t <= 1;
    show(g, on); if (!on) return;
    const fwd = new THREE.Vector3(...cam.look).sub(camV).normalize(), right = new THREE.Vector3().crossVectors(fwd, new THREE.Vector3(0, 1, 0)).normalize();
    const off = lerp(1.05, -1.05, t) * (cam.fov > 50 ? 1.3 : 1), p = camV.clone().addScaledVector(fwd, 1.35).addScaledVector(right, off);
    g.position.copy(p); g.lookAt(camV); g.scale.set(0.62, 1, 1); g.rotateZ((k % 2 ? -1 : 1) * 0.12 * (1 - 2 * t));
  });
  // ---- hall ----
  w.fan.rotation.y = f * 0.22;
  const spin = 40 * E.smooth(ramp(f, B.weeks - 2, B.stack + 10));
  w.hClock.min.rotation.z = -(f * 0.012 + spin); w.hClock.hr.rotation.z = -(f * 0.001 + spin / 12); w.hClock.sec.rotation.z = -f * 0.2;
  w.oClock.min.rotation.z = -f * 0.01; w.oClock.hr.rotation.z = -f * 0.0008; w.oClock.sec.rotation.z = -Math.floor(f / 30) * 0.105 - 0.105 * E.smooth(ramp(f % 30, 0, 4));
  w.cClock.min.rotation.z = -f * 0.01; w.cClock.hr.rotation.z = -f * 0.0008; w.cClock.sec.rotation.z = -Math.floor(f / 30) * 0.105 - 0.105 * E.smooth(ramp(f % 30, 0, 4));
  w.hallLamps.forEach((l, i) => { (l.material as THREE.MeshToonMaterial).emissiveIntensity = 0.55 + 0.12 * Math.sin(f * 0.13 + i * 2); });
  w.typeKeys.forEach((k, i) => { k.position.y = 0.19 + 0.025 * Math.max(0, Math.sin(f * 0.9 + i * 1.9)); });
  w.motes.forEach((m, i) => { const b = m.userData.base as THREE.Vector3; m.position.set(b.x + Math.sin(f * 0.02 + i) * 0.4, b.y + Math.sin(f * 0.03 + i * 2) * 0.2, b.z + Math.cos(f * 0.025 + i) * 0.3); });
  // cables on the desk
  const hallCmp = sec === 'hall' && (f >= B.lays - 8);
  const nL = cableN(f, false), nR = cableN(f, true);
  if (nL !== cacheL) { drawCable(w.cmpL.g, 11, nL, 'CABLE 1943'); w.cmpL.tex.needsUpdate = true; cacheL = nL; }
  if (nR !== cacheR) { drawCable(w.cmpR.g, 12, nR, 'CABLE 1943'); w.cmpR.tex.needsUpdate = true; cacheR = nR; }
  const lay = (t0: number, t1: number, from: V3, to: V3) => lerpArc(from, to, E.smooth(ramp(f, t0, t1)), 0.5);
  const slide = f >= B.she7 && f < B.she8 ? 0.16 * Math.sin(ramp(f, B.she7, B.she8) * Math.PI * 2) : 0;
  const pL = lay(B.lays - 6, B.lays + 14, HL(-1.6, 1.4, -0.6), [CMP_L[0] - 0.08 * 0 + slide, CMP_L[1], CMP_L[2]]), pR = lay(B.two5 + 4, B.side + 6, HL(1.8, 1.4, -0.6), [CMP_R[0] - slide, CMP_R[1], CMP_R[2]]);
  show(w.cableL, hallCmp); show(w.cableR, hallCmp);
  w.cableL.position.set(...pL); w.cableR.position.set(...pR);
  const flat = (g: THREE.Object3D, t: number) => { g.rotation.set(-Math.PI / 2 * E.smooth(t), 0, 0.04 * Math.sin(f * 0.05)); };
  flat(w.cableL, ramp(f, B.lays - 6, B.lays + 14)); flat(w.cableR, ramp(f, B.two5 + 4, B.side + 6));
  // a clerk's held cable (the wall of numbers) and the pencil that falls
  const held = sec === 'hall' && f >= B.soviet1 - 6 && f < B.that3 - 4;
  show(w.heldCable, held); w.heldCable.position.set(HL(-2.4, 1.55, -1.6)[0], 1.3 + 0.03 * Math.sin(f * 0.1), -1.5); w.heldCable.lookAt(camV); w.heldCable.scale.setScalar(0.9);
  const pn = ramp(f, B.read - 6, B.read + 12), pOn = sec === 'hall' && f >= B.read - 6 && f < B.that3;
  show(w.pen, pOn || (sec === 'conf' && f >= B.confesses - 6 && f < B.red));
  if (pOn) { w.pen.position.set(HL(-3.1, 1.0 - 0.9 * pn * pn, -1.4)[0], 1.0 - 0.9 * pn * pn, -1.4); w.pen.rotation.set(0, 0, 0.3 + pn * 4); }
  // the stack grows; a clerk dumps a bundle on it
  const grow = 5 + Math.floor(7 * ramp(f, B.stack + 8, B.comparing));
  w.stackSlabs.forEach((s, i) => { show(s, i < grow); });
  const dt = ramp(f, B.stack - 6, B.keeps6 + 8), dumpOn = sec === 'hall' && dt > 0 && dt < 1;
  show(w.dumpBundle, dumpOn); const dp = lerpArc(HL(2.0, 1.5, -0.7), [STACK[0], DESK_Y + 0.7, STACK[2]], E.in(dt), 0.5); w.dumpBundle.position.set(...dp); w.dumpBundle.rotation.set(0.2 * Math.sin(f * 0.5), f * 0.1, 0);
  // the supervisor's pipe: in his mouth, then in his hand on "Wait"
  const sh = headAt(SUP_H, 'sup'), pipeOn = sec === 'hall' && f >= B.sup && f < WIPES[0] - 6;
  show(w.pipeG, pipeOn);
  { const out = E.smooth(ramp(f, B.wait - 2, B.wait + 12)), mo: V3 = [sh[0] + 0.1, sh[1] - 0.2, sh[2] + 0.14], ha: V3 = [sh[0] + 0.62, sh[1] - 0.55, sh[2] + 0.2], pp = lerp3(mo, ha, out);
    w.pipeG.position.set(...pp); w.pipeG.rotation.set(0, -0.3, 0.1 - 0.5 * out + 0.04 * Math.sin(f * 0.1));
    if (pipeOn) for (let k = 0; k < 4; k++) { const a = (f * 0.7 + k * 14) % 56, t = a / 56; puff([pp[0] + 0.22 + 0.08 * Math.sin(a * 0.3 + k), pp[1] + 0.2 + t * 0.9, pp[2] + 0.05], 0.18 + 0.4 * t, 0.7 * (1 - t), '#d8d4cc'); } }
  // ---- fact (the print shop) ----
  w.rollers.forEach((r, i) => { r.rotation.set(0, 0, Math.PI / 2); r.rotateY(f * 0.35 * (i % 2 ? -1 : 1)); });
  w.flywheel.rotation.z = -f * 0.18; w.bulb.rotation.z = 0.12 * Math.sin(f * 0.045); w.hookSign.rotation.z = 0.02 * Math.sin(f * 0.05);
  w.snow.forEach((m, i) => { const b = m.userData.base as THREE.Vector3; m.position.set(b.x + Math.sin(f * 0.04 + i) * 0.3, 5.5 - ((f * 0.045 + i * 0.7) % 5.5), b.z); });
  w.outPages.forEach((g, i) => {
    const ph = ((f + 30 + (sec === 'fact' && f > 1000 ? 12 : 0)) % 60) / 60, u = E.out(ramp(ph, 0, 0.45)) * (1 - E.in(ramp(ph, 0.86, 1))), dx = i ? 0.36 : -0.36;
    const p = lerp3(FC(0.4 + dx, 1.0, -0.7), FC(0.4 + dx, 1.5, 0.45), u);
    show(g, sec === 'fact' && u > 0.02); g.position.set(p[0], p[1] + 0.025 * Math.sin(f * 0.4 + i), p[2]); g.rotation.set(-0.35 + 0.05 * Math.sin(f * 0.3 + i), 0, 0); g.scale.setScalar(0.3 + 1.1 * u);
  });
  if (sec === 'fact') for (let k = 0; k < 4; k++) { const a = (f * 0.6 + k * 17) % 68, t = a / 68; puff(FC(-0.6 + k * 0.5, 2.2 + t * 1.8, -0.2), 0.25 + 0.5 * t, 0.65 * (1 - t)); }
  // the printer's coins (a few rubles) fall into his pocket; the spies tumble out of the ledger
  w.coins.forEach((c, i) => {
    const t0 = B.saved - 6 + i * 2.4, t = (f - t0) / 18;
    if (sec !== 'fact' || t < 0 || t >= 1) { c.position.y = -50; return; }
    c.position.set(PR_B[0] + 0.3 + 0.05 * Math.sin(i * 3), lerp(3.0, 0.7, t * t), PR_B[2] + 0.15); c.rotation.set(t * 9, t * 5, 0);
  });
  w.spies.forEach((s, k) => {
    const t = (f - (B.lost + k * 7)) / 26, on = sec === 'fact' && t >= 0 && t < 1.15;
    show(s, on); if (!on) return;
    const x = LEDGER[0] - 0.4 - 0.9 * t * (k % 2 ? 1 : 1.5) + (k % 2 ? 1.6 * t : 0), y = Math.max(0, LEDGER[1] + 0.3 + 1.1 * Math.sin(Math.min(1, t) * Math.PI) - 1.0 * t * t);
    s.position.set(x, y, LEDGER[2] + 0.3 + 0.2 * k); s.rotation.z = t * (k % 2 ? 6 : -6); s.scale.setScalar(Math.max(0.01, 1.4 * (1 - ramp(t, 0.9, 1.15))));
  });
  // ---- inner (the "You see," cutaway) ----
  w.padSlabs.forEach((s, i) => { show(s, i < 11); });
  const tpOn = sec === 'inner' && f >= WIPES[0] - 8 && f < B.use12 + 28;
  show(w.tornPage, tpOn);
  if (tpOn) {
    const hand = IN(CB_I[0] - IN_X + 0.7, 1.15, CB_I[2] + 0.3), hov: V3 = [TP[0], TP[1] + 0.06 * Math.sin(f * 0.07), TP[2]];
    const p1 = lerp3(hov, hand, E.smooth(ramp(f, B.one11 - 6, B.page11 + 6))), slot: V3 = IN(LOCKBOX[0] - IN_X, 1.5, LOCKBOX[2] + 0.1), p2 = lerp3(p1, slot, E.smooth(ramp(f, B.use12 - 4, B.once + 8)));
    w.tornPage.position.set(...p2); w.tornPage.lookAt(camV.x, p2[1], camV.z); w.tornPage.rotateZ(0.05 * Math.sin(f * 0.08)); w.tornPage.scale.setScalar(1 - 0.7 * ramp(f, B.once + 4, B.once + 24));
  }
  const lk = ramp(f, B.nobody12 - 2, B.nobody12 + 6);
  w.padlock.scale.setScalar(1 + 0.4 * Math.sin(lk * Math.PI)); w.padlock.position.y = 0.95 - 0.04 * E.smooth(lk);
  w.lockBox.rotation.z = f >= B.crack12 && f < B.crack12 + 12 ? 0.02 * Math.sin((f - B.crack12) * 2.2) : 0;
  // two cables slide together; the key number pops
  const cabOn = sec === 'inner' && f >= B.use13 - 6 && f < WIPES[1] - 6, sl = E.smooth(ramp(f, B.subtracting, B.other + 8));
  show(w.cabP, cabOn); show(w.cabQ, cabOn);
  w.cabP.position.set(lerp(CP_L[0], IN(-0.5, 0, 0)[0], sl), CP_L[1] + 0.04 * Math.sin(f * 0.07), CP_L[2]); w.cabQ.position.set(lerp(CP_R[0], IN(0.5, 0, 0)[0], sl), CP_R[1] + 0.04 * Math.sin(f * 0.07 + 2), CP_R[2] + 0.02);
  w.cabP.lookAt(camV.x, CP_L[1], camV.z); w.cabQ.lookAt(camV.x, CP_R[1], camV.z);
  const kt = ramp(f, B.cancels - 2, B.cancels + 10), keyOn = sec === 'inner' && f >= B.use13 + 8 && f < B.cancels + 12;
  show(w.keyTag, keyOn && kt < 0.9); w.keyTag.position.set(KEYT[0], KEYT[1] + 0.06 * Math.sin(f * 0.08), KEYT[2]); w.keyTag.lookAt(camV); w.keyTag.scale.setScalar(Math.max(0.01, (1 + 0.2 * Math.sin(kt * Math.PI)) * (1 - E.in(kt)) * ramp(f, B.use13 + 8, B.use13 + 20)));
  if (sec === 'inner' && f >= B.cancels && f < B.cancels + 26) for (let k = 0; k < 8; k++) { const t = (f - B.cancels) / 26, a = (k / 8) * Math.PI * 2; puff([KEYT[0] + Math.cos(a) * 1.3 * t, KEYT[1] + Math.sin(a) * 1.0 * t, KEYT[2] + 0.1], 0.18 + 0.3 * t, 0.9 * (1 - t), '#ffe9a8'); }
  // the ONE red ring: a hand-drawn loop round the duplicated pad page, drawn on "You see,"
  const rOn = sec === 'inner' && f >= B.yousee + 1 && f < B.key11 + 18, rp = clamp((f - (B.yousee + 1)) / 9), rf = 1 - ramp(f, B.key11 + 8, B.key11 + 18);
  show(w.ring, rOn);
  if (rOn) { w.ring.geometry.dispose(); w.ring.geometry = ringGeo(new THREE.Vector3(TP[0], TP[1] + 0.06 * Math.sin(f * 0.07), TP[2]), cam, 0.98, 1.2, rp); (w.ring.material as THREE.MeshBasicMaterial).opacity = rf; }
  // ---- doors: the key opens door A, then door B ----
  const ka = DR(DOORA[0] - DOOR_X + 0.52, 1.35, DOORA[2] + 0.5), kb = DR(DOORB[0] - DOOR_X + 0.52, 1.35, DOORB[2] + 0.5), k0 = DR(0.0, 2.0, -1.2);
  const kA = E.smooth(ramp(f, B.like, B.doors)), kB = E.smooth(ramp(f, B.doors + 8, B.one14 - 2));
  const kp = f < B.doors + 8 ? lerpArc(k0, ka, kA, 0.4) : lerpArc(ka, kb, kB, 0.5);
  show(w.bigKey, sec === 'doors'); w.bigKey.position.set(...kp); w.bigKey.rotation.set(0, 0.3 * Math.sin(f * 0.1), Math.PI / 2 * (f < B.doors + 8 ? kA : 1) + 0.1 * Math.sin(f * 0.2));
  w.dA.piv.rotation.y = -1.25 * E.smooth(ramp(f, B.doors, B.doors + 14)); w.dB.piv.rotation.y = -1.25 * E.smooth(ramp(f, B.key14 - 6, B.key14 + 8));
  show(w.dA.glw, f >= B.doors); show(w.dB.glw, f >= B.key14 - 6);
  // ---- office ----
  w.cityWin.forEach((m, i) => { m.visible = Math.sin(f * 0.03 + i * 1.7) > -0.8; });
  const flick = 0.9 + 0.1 * Math.sin(f * 0.9) * Math.sin(f * 0.23);
  (w.oShade.material as THREE.MeshToonMaterial).emissiveIntensity = 0.9 * flick; (w.oBulb.material as THREE.MeshToonMaterial).emissiveIntensity = 1.4 * flick;
  (w.cShade.material as THREE.MeshToonMaterial).emissiveIntensity = 0.9 + 0.05 * Math.sin(f * 0.4);
  const bn = Math.floor(8 * ramp(f, B.rebuilds, B.time + 6));
  if (bn !== cacheBook) { w.drawBook(bn); cacheBook = bn; }
  if (sec === 'office') for (let k = 0; k < 4; k++) { const a = (f * 0.5 + k * 21) % 84, t = a / 84; puff(OF(1.0 + 0.1 * Math.sin(a * 0.2 + k), DESK_Y + 0.08 + t * 1.4, -1.55), 0.1 + 0.3 * t, 0.55 * (1 - t), '#d8d8e0'); }
  const dOn = sec === 'office' && f >= WIPES[3] + 120 && f < B.over + 10;
  const dn = Math.floor(4 * ramp(f, B.reads - 6, B.fill + 8)), nn = Math.floor(5 * ramp(f, B.names - 2, B.spies20 + 4));
  const dk = `${dn}/${Math.min(4, nn)}`;
  if (dk !== cacheDec) { drawDecoded(w.decCv.g, dn, Math.min(4, nn)); w.decCv.tex.needsUpdate = true; cacheDec = dk; }
  show(w.decoded, dOn || (sec === 'office' && f >= B.in19 - 8 && f < B.over + 10));
  w.decoded.position.set(GAR_A[0] + 0.78, 1.12 + 0.015 * Math.sin(f * 0.1), GAR_A[2] + 0.5); w.decoded.lookAt(camV); w.decoded.rotateZ(0.05 * Math.sin(f * 0.07));
  w.towers.forEach((t, i) => {
    const h = 0.1 + 2.4 * E.smooth(ramp(f, B.over + i * 5, B.over + i * 5 + 56)), on = sec === 'office' && f >= B.over - 2 && f < WIPES[4];
    show(t, on); t.scale.y = h; t.position.set(OFF_X + (t.userData.x as number) - 0.6, h / 2, 1.0 - (i % 2) * 1.5);
  });
  const en = E.smooth(ramp(f, B.secrets - 4, B.moscow23));
  show(w.envelope, sec === 'office' && f >= B.passed - 4 && f < WIPES[4] - 8);
  { const p = lerpArc(OF(2.3, DESK_Y + 0.3, -0.5), OF(1.7, DESK_Y + 0.55, -1.9), en, 0.5); w.envelope.position.set(...p); w.envelope.rotation.set(0.1, 0.5 + 0.2 * en, 0); w.envelope.scale.setScalar(1 + 0.4 * (1 - en)); }
  // Fuchs sweats
  w.sweat.forEach((m, i) => {
    const on = (sec === 'office' && f >= B.fuchs22 - 4 && f < WIPES[4]) || (sec === 'conf' && f >= WIPES[4] && f < B.moscow25), t = ((f * 0.04 + i * 0.27) % 1);
    const base = sec === 'conf' ? headAt(FUCHS_C, 'fuchs') : headAt(FUCHS_O, 'fuchs');
    if (!on) { m.position.y = -60; return; }
    m.position.set(base[0] + (i % 2 ? 0.32 : -0.32), base[1] + 0.25 - t * 0.5, base[2] + 0.1); m.scale.set(1 - 0.4 * t, 1.5 - 0.5 * t, 1);
  });
  // ---- conf ----
  w.rain.forEach((m, i) => { const b = m.userData.base as THREE.Vector3; m.position.set(b.x, 3.9 - ((f * 0.05 + i * 0.37) % 2.7), -4.02); void CONF_X; });
  const cn = ramp(f, B.confesses + 2, B.y50 + 6);
  if (Math.round(cn * 8) !== cacheConf) { cacheConf = Math.round(cn * 8); w.drawConfession(cn); }
  const cpOn = sec === 'conf' && f >= WIPES[4] && f < B.moscow25 - 6;
  show(w.confPaper, cpOn); w.confPaper.position.set(...CONF_PAPER); w.confPaper.rotation.set(-Math.PI / 2 + 0.25, 0, 0);
  show(w.pen, w.pen.visible || (cpOn && f >= B.confesses - 6));
  if (sec === 'conf' && f >= B.confesses - 6 && f < B.moscow25 - 6) { const x = CONF_PAPER[0] - 0.2 + 0.4 * cn + 0.02 * Math.sin(f * 1.3); w.pen.position.set(x, CONF_PAPER[1] + 0.25, CONF_PAPER[2] - 0.05 + 0.04 * Math.sin(f * 1.7)); w.pen.rotation.set(0.6, 0, -0.4); }
  const pr = ramp(f, B.moscow25 - 8, B.moscow25 + 6);
  show(w.pairA, sec === 'conf' && f >= B.moscow25 - 8); show(w.pairB, sec === 'conf' && f >= B.moscow25 - 8);
  for (const [g, p, dx] of [[w.pairA, PAIR_A, -1], [w.pairB, PAIR_B, 1]] as [THREE.Group, V3, number][]) {
    g.position.set(p[0] + dx * (1 - E.out(pr)) * 1.4, p[1] + 0.9 * (1 - E.out(pr)), p[2]); g.rotation.set(-Math.PI / 2 + 0.2, 0, dx * 0.03 * (1 - pr));
  }
  show(w.pairGlow, sec === 'conf' && f >= B.circled - 6); w.pairGlow.position.set((PAIR_A[0] + PAIR_B[0]) / 2, PAIR_A[1] + 0.05, PAIR_A[2]); w.pairGlow.rotation.x = -Math.PI / 2 + 0.2;
  w.pairGlow.scale.setScalar(1.9 + 0.2 * Math.sin(f * 0.1)); (w.pairGlow.material as THREE.MeshBasicMaterial).opacity = 0.16 * ramp(f, B.circled - 6, B.circled + 8);
  // the pencil circle glows on the cable in the hall (line 17)
  if (sec === 'hall' && f >= WIPES[2]) { w.pairGlow.visible = true; w.pairGlow.position.set(CMPM[0], DESK_Y + 0.06, CMPM[2]); w.pairGlow.rotation.x = -Math.PI / 2; w.pairGlow.scale.setScalar(1.0 + 0.1 * Math.sin(f * 0.15)); (w.pairGlow.material as THREE.MeshBasicMaterial).opacity = 0.2 * ramp(f, WIPES[2], WIPES[2] + 10); }
  void PADBIG;
}

/** the ONE red ring: a hand-drawn loop (Errata accent), drawn in 9 frames, facing the lens */
function ringGeo(center: THREE.Vector3, cam: Cam, rx: number, ry: number, p: number) {
  const fwd = new THREE.Vector3(cam.pos[0] - center.x, cam.pos[1] - center.y, cam.pos[2] - center.z).normalize();
  const right = new THREE.Vector3(0, 1, 0).cross(fwd).normalize(), up = fwd.clone().cross(right).normalize();
  const pts: THREE.Vector3[] = [], n = 48, a0 = 2.2, span = Math.PI * 2 * 1.06 * Math.max(0.02, p);
  for (let i = 0; i <= n; i++) {
    const a = a0 + span * (i / n), wv = 1 + 0.05 * Math.sin(a * 3 + 1) + 0.06 * (i / n);
    pts.push(center.clone().addScaledVector(right, Math.cos(a) * rx * wv).addScaledVector(up, Math.sin(a) * ry * wv).addScaledVector(fwd, 0.3));
  }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 64, 0.035, 6, false);
}

// ---------- actors ----------
const walkIn = (from: V3, to: V3, f0: number, f1: number, f: number): {p: V3; w: number} => {
  const t = E.smooth(ramp(f, f0, f1)), moving = f > f0 && f < f1, seg = Math.hypot(to[0] - from[0], to[2] - from[2]);
  return {p: lerp3(from, to, t), w: moving ? walk(f, f0, 1.0, 0.55, t * seg).phase : -1};
};
type Ex = Pose['expr'];
function actors(f: number, sec: Section): Actor[] {
  const out: Actor[] = [];
  if (sec === 'fact') {
    const late = f >= CUT2;
    const mv = walkIn(PR_A, PR_B, B.printers - 4, B.saved + 2, f);
    const pEx = at<Ex>([[0, 'deadpan'], [B.unbreak, 'bored'], [B.then0 + 4, 'worried'], [B.printed, 'shock'], [B.twice0, 'shock'], [CUT2, 'smug'], [B.rushed, 'neutral'], [B.duplicated + 4, 'deadpan'], [B.pages15, 'bored'], [B.printers, 'smile'], [B.saved, 'grin'], [B.lost, 'worried'], [B.spies16, 'shock']], f);
    out.push(actor('prn', late ? mv.p : PR_A, {expr: pEx, ...arm('R', [[0, 'hold'], [B.then0 - 2, 'up'], [B.twice0 + 4, 'hold'], [CUT2, 'hold'], [B.pages15 - 2, 'shrug'], [B.pages15 + 22, 'hold'], [B.saved - 2, 'hip']], f), ...arm('L', [[0, 'hip'], [B.then0, 'hold'], [B.pages15 - 2, 'shrug'], [B.pages15 + 22, 'hip'], [B.lost, 'up']], f), look: late ? 0.2 : 0.7, walk: late ? mv.w : -1, lean: pEx === 'shock' ? -4 : 0}, f, 1));
    // a second worker feeding paper at the shelf (living background)
    out.push(actor('clC', FC(-3.9, 0, -1.2), {expr: 'neutral', armR: 'hold', armR2: 'wave', mixR: 0.5 + 0.5 * Math.sin(f * 0.12), armL: 'hold', look: 0.5}, f, 4, {alpha: 0.95}));
  } else if (sec === 'hall') {
    const l17 = f >= WIPES[2];
    out.push(actor('cb', CB_H, {expr: at<Ex>([[0, 'neutral'], [B.stare, 'think'], [B.nobody2, 'worried'], [B.that3, 'deadpan'], [B.lays - 8, 'neutral'], [B.weeks, 'think'], [B.growing - 4, 'smile'], [B.she7, 'think'], [B.circles, 'smile'], [B.appears, 'grin'], [B.wait, 'think'], [WIPES[2], 'grin'], [B.cracks, 'smile']], f),
      ...arm('R', [[0, 'hang'], [B.lays - 8, 'hold'], [B.circles - 4, 'point'], [B.group + 6, 'hold'], [B.another1 - 4, 'point'], [B.wait, 'hold'], [WIPES[2], 'point']], f), ...arm('L', [[0, 'hang'], [B.lays - 8, 'hold'], [B.she7 - 4, 'point'], [B.circles - 4, 'hold']], f),
      look: f < B.young ? -0.3 : l17 ? 0.1 : 0.4, lean: f >= B.growing - 4 && f < B.growing + 20 ? 3 : 0}, f, 1));
    const colEx = at<Ex>([[0, 'smug'], [B.that3 - 4, 'laugh'], [B.ocean + 12, 'smug'], [B.side - 4, 'bored'], [B.weeks, 'smug'], [B.jokes, 'laugh'], [B.she8, 'smug'], [B.appears - 2, 'deadpan'], [B.another1, 'worried'], [B.wait + 4, 'shock'], [B.repeating, 'shock'], [WIPES[2], 'worried']], f);
    out.push(actor('col', COL_H, {expr: colEx, talk: clamp(talk(f, B.that3, B.that3 + 12) + talk(f, B.boil - 6, B.ocean + 8)), ...arm('R', [[0, 'hip'], [B.that3 - 4, 'point'], [B.laughs + 10, 'hip'], [B.jokes, 'point'], [B.she8, 'hip']], f), ...arm('L', [[0, 'cross'], [B.that3 - 4, 'hip'], [B.side - 4, 'cross'], [B.wait + 2, 'up']], f),
      look: -0.5, lean: colEx === 'laugh' ? 6 * Math.sin(f * 0.42) : 0, squash: colEx === 'laugh' ? 0.02 * Math.sin(f * 0.8) : 0}, f, 2));
    out.push(actor('sup', SUP_H, {expr: at<Ex>([[0, 'deadpan'], [B.sup, 'bored'], [B.shrugs, 'smug'], [B.means - 4, 'angry'], [B.home + 6, 'deadpan'], [B.she8, 'think'], [B.another1, 'worried'], [B.wait, 'shock'], [WIPES[2], 'think']], f), talk: clamp(talk(f, B.means - 8, B.home + 8)),
      ...arm('R', [[0, 'hold'], [B.shrugs - 2, 'shrug'], [B.shrugs + 20, 'hold'], [B.go4 - 3, 'point'], [B.home + 10, 'hold'], [B.wait + 2, 'hold']], f), ...arm('L', [[0, 'hip'], [B.shrugs - 2, 'shrug'], [B.shrugs + 20, 'hip']], f), look: -0.4}, f, 3));
    const scratch = f < B.that3 ? f >= B.stare - 4 : f >= B.that3 && f < B.sup;
    out.push(actor('clA', CLA_H, {expr: at<Ex>([[0, 'neutral'], [B.cbk, 'think'], [B.nobody2, 'worried'], [B.that3, 'smile'], [B.sup, 'smile'], [B.then9b - 2, 'shock'], [B.wait, 'shock']], f), armR: 'hold', ...arm('L', [[0, 'hang'], [B.cbk, 'ear'], [B.that3 - 2, 'hang'], [B.then9b - 2, 'hold']], f), look: 0.5, lean: f >= B.then9b - 2 && f < B.wait ? 8 : 0}, f, 4));
    out.push(actor('clB', CLB_H, {expr: at<Ex>([[0, 'neutral'], [B.cbk, 'worried'], [B.nobody2, 'bored'], [B.that3, 'laugh'], [B.sup, 'smile'], [B.then9b - 2, 'shock']], f), armL: 'hold', ...arm('R', [[0, 'hang'], [B.stare, 'ear'], [B.that3 - 2, 'hang']], f), look: 0.4, lean: f >= B.that3 && f < B.sup ? 5 * Math.sin(f * 0.45) : 0}, f, 5));
    void scratch;
    // a clerk strolls past in front with a stack
    const sw = walk(f, 0, 0.8, 0.55), cx = -7 + ((sw.dist + 3) % 16), edge = Math.abs(cx) > 5.4 ? 0 : 1;
    out.push(actor('clC', HL(cx, 0, 2.0), {expr: 'neutral', walk: sw.phase, armR: 'hold', armL: 'hold', props: ['page'], look: 0.5}, f, 6, {alpha: edge * (1 - ramp(Math.abs(cx), 4.2, 5.4))}));
  } else if (sec === 'inner') {
    out.push(actor('cb', CB_I, {expr: at<Ex>([[0, 'think'], [B.key11, 'smile'], [B.one11 - 4, 'grin'], [B.use12, 'smile'], [B.use13, 'think'], [B.cancels, 'grin']], f), ...arm('R', [[0, 'hip'], [B.one11 - 8, 'up'], [B.page11 + 12, 'hold'], [B.use12 - 6, 'point'], [B.nobody12, 'hold']], f), ...arm('L', [[0, 'hang'], [B.subtracting - 4, 'up'], [B.cancels + 8, 'hip']], f), look: 0.5}, f, 1));
    out.push(actor('clA', CLA_I, {expr: at<Ex>([[0, 'neutral'], [B.once, 'worried'], [B.nobody12, 'neutral'], [B.crack12, 'deadpan'], [B.use13, 'think'], [B.cancels, 'shock']], f), ...arm('R', [[0, 'hang'], [B.nobody12, 'cross']], f), armL: 'hold', look: -0.4, lean: f >= B.nobody12 && f < B.crack12 + 20 ? 4 * Math.sin(f * 0.35) : 0}, f, 2));
    out.push(actor('clB', CLB_I, {expr: at<Ex>([[0, 'neutral'], [B.once, 'worried'], [B.nobody12, 'sly'], [B.use13, 'think'], [B.cancels, 'shock']], f), ...arm('L', [[0, 'hang'], [B.nobody12, 'cross']], f), armR: 'hold', look: -0.5, headTilt: f >= B.nobody12 && f < B.crack12 + 20 ? 6 * Math.sin(f * 0.4) : 0}, f, 3));
  } else if (sec === 'doors') {
    out.push(actor('lock', LOCK_D, {expr: at<Ex>([[0, 'smile'], [B.doors, 'grin'], [B.sharing, 'smug'], [B.one14, 'shock'], [B.key14, 'laugh']], f), ...arm('R', [[0, 'hold'], [B.like, 'up'], [B.doors + 14, 'point'], [B.key14, 'up']], f), ...arm('L', [[0, 'hip'], [B.one14 - 4, 'point'], [B.key14 + 8, 'hip']], f), look: 0.2,
      lean: f >= B.key14 ? 5 * Math.sin(f * 0.4) : 0}, f, 1));
  } else if (sec === 'office') {
    const gp = f >= B.pointing - 14 ? walkIn(GAR_A, GAR_B, B.klaus - 70, B.pointing - 14, f) : {p: GAR_A, w: -1};
    const gx = f >= B.venona - 10 ? GAR_B : gp.p;
    const writing = f >= B.rebuilds && f < B.time + 6;
    out.push(actor('gar', gx, {expr: at<Ex>([[0, 'think'], [B.meredith, 'neutral'], [B.rebuilds, 'think'], [B.time, 'smile'], [B.in19, 'neutral'], [B.reads, 'smile'], [B.names, 'think'], [B.spies20 - 3, 'shock'], [B.over, 'neutral'], [B.venona, 'think'], [B.pointing, 'angry'], [B.he23, 'worried']], f),
      ...arm('R', [[0, 'hold'], [B.rebuilds - 4, 'hold'], [B.time + 8, 'hang'], [B.in19 - 10, 'up'], [B.over + 8, 'hang'], [B.pointing - 14, 'point'], [B.he23 + 20, 'hang']], f), ...arm('L', [[0, 'hold'], [B.in19 - 10, 'hip']], f),
      look: 0.5, lean: writing ? 2 + 2 * Math.sin(f * 0.5) : 0, walk: f >= B.klaus - 70 && f < B.venona - 10 ? gp.w : -1}, f, 1));
    // the clerks gather round the decoded page, then stare at the rising stacks
    const g1 = walkIn(OF(5.4, 0, 0.6), OF(1.4, 0, -0.6), B.in19 - 10, B.first, f), g2 = walkIn(OF(5.8, 0, 1.0), OF(2.4, 0, 0.4), B.in19 - 2, B.first + 8, f);
    if (f >= B.in19 - 10 && f < B.fuchs22 - 4) {
      out.push(actor('clA', g1.p, {expr: at<Ex>([[0, 'neutral'], [B.first, 'shock'], [B.over, 'worried']], f), walk: g1.w, armR: 'hold', ...arm('L', [[0, 'hold'], [B.over, 'ear']], f), look: -0.7}, f, 2));
      out.push(actor('clB', g2.p, {expr: at<Ex>([[0, 'neutral'], [B.first + 6, 'shock'], [B.over, 'think']], f), walk: g2.w, armL: 'hold', ...arm('R', [[0, 'hold'], [B.over, 'up']], f), look: -0.6}, f, 3));
    }
    if (f >= B.fuchs22 - 4) {
      const fx = walkIn(OF(5.6, 0, -0.9), FUCHS_O, B.fuchs22 - 24, B.fuchs22 - 4, f);
      out.push(actor('fuchs', fx.p, {expr: at<Ex>([[0, 'neutral'], [B.fuchs22, 'worried'], [B.he23, 'worried'], [B.passed, 'shock']], f), walk: fx.w, ...arm('R', [[0, 'hang'], [B.secrets - 8, 'point'], [B.moscow23 + 8, 'hang']], f), ...arm('L', [[0, 'hold'], [B.secrets - 8, 'hold']], f), look: -0.6,
        lean: f >= B.passed ? 3 * Math.sin(f * 0.3) : 0}, f, 4));
    }
  } else {
    const sg = f >= B.moscow25 - 8;
    out.push(actor('fuchs', FUCHS_C, {expr: at<Ex>([[0, 'worried'], [B.confesses, 'neutral'], [B.y50, 'bored'], [B.moscow25, 'deadpan']], f), ...arm('R', [[0, 'hang'], [B.confesses - 10, 'hold'], [B.y50 + 10, 'hang']], f), ...arm('L', [[0, 'hold'], [B.y50 + 10, 'hang']], f), look: 0.4}, f, 1));
    out.push(actor('sup', OFFICER, {expr: at<Ex>([[0, 'deadpan'], [B.confesses, 'angry'], [B.y50, 'smug'], [B.moscow25, 'think'], [B.circled, 'deadpan']], f), ...arm('R', [[0, 'hold'], [B.y50, 'point'], [B.lies, 'hold']], f), ...arm('L', [[0, 'hip']], f), look: -0.4, lean: sg ? 0 : 0}, f, 2));
  }
  return out;
}

// ---------- the Short ----------
const lensFor = (c: Cam): {focus: number; cinf: number} => {
  const d = Math.hypot(c.pos[0] - c.look[0], c.pos[1] - c.look[1], c.pos[2] - c.look[2]);
  return {focus: d, cinf: c.fov <= 34 ? 12 : c.fov <= 41 ? 7 : 0};
};
/** heads on screen at f (world centre + radius): film/scripts/toon_faces.mjs checks captions and edges with it */
export function heads(f: number): Head[] {
  HEADS = []; actors(f, sectionAt(f)); return HEADS;
}
export const VENONAPILE = {
  build: (e: Parameters<typeof buildWorld>[0]) => { W = buildWorld(e); return updateWorld; },
  frame: (f: number): FrameState => {
    const cam = camAt(f), sec = sectionAt(f);
    HEADS = [];
    return {cam, light: lightFor(sec), dof: lensFor(cam), actors: actors(f, sec), shadowAt: [ROOM_X[sec], 1, -1]};
  },
};
void LS; void CF; void CMP_R;
