// "purifierfree": the casino that got robbed through its fish tank thermometer (hook: FISH TANK HACK).
//
// ACTION TIMELINE (every beat is timed from public/voice/purifierfree.words.json with cue(line, word); an action lands
// 0-3 frames before its word, so re-voicing re-flows the whole Short). Layers: A story, B face, C body, D reactors,
// E props/FX, F living background, G foreground parallax. Camera: a fast move into each composition, then an orbit drift.
//  0 hook      "Hackers stole"  A: the HIGH ROLLERS list slides out of the thermometer; E: bubbles, wifi arcs; D: fish stares at the lens;
//              F: slot lamps blink, guests wander; G: stanchions, plants, chandelier; cam: macro thermometer -> sign "FISH TANK HACK" -> fish
//  1 context   "You see"       A: manager points at the gadgets; D: guests clap; cam: macro slot lamps -> pull back reveal
//  2 context   "buys a smart tank"  A: manager lifts the thermometer and clips it in; D: guest peers; E: wifi arcs pulse "internet"
//  3 context   "armed guards"  A: guards flank the vault door; E: vault gleam, FIREWALL castle wall rises + torches; cam: tilt up reveal
//  4 mockery   "brags"         A: manager taps the tank + quote (mouth flaps); D: guests laugh; cam: orbit
//  5 mockery   "A guard grins" A: guard walks over and leans on the tank; D: fish bumps the glass
//  6 mockery   "Another guest" A: guest waves the handbag + quote; D: manager wheezes; E: toy shark cruises the tank
//  7 mockery   "Far away"      A: hacker sips tea in the attic; F: rain, curtains, screen glow; cam: whip into the attic
//  8 escalat.  "Weeks later"   A: hacker points at the glowing dot (tank) on the screen; E: dot pulses
//  9 escalat.  "slips through" A: hacker shrinks into the screen, appears in the network corridor; cam: push through the screen
// 10 escalat.  "walks past"    A: tiny hacker walks the corridor (gait from distance); D: wall cameras sweep and miss him; F: racks blink
// 11 escalat.  "finds the list" A: HIGH ROLLERS folder opens on the laptop (attic); cam: orbit the folder
// 12 escalat.  "copies 10 GB"  E: progress bar fills; cam: speed whip
// 13 escalat.  "sends it all"  E: packets fly along the cable to the far computer, label FINLAND; cam: follow the packets
// 14 wait      "Wait,"         HARD CUT: guest points at the tank open-mouthed; D: fish shrugs
// 15 twist     "never touches" A: hacker leans back, empty hands
// 16 twist     "Nobody notices" D: guards stare at the vault; cam: pull back reveal
// 17 twist     "Only a security program" E: red alert flashes on the desk screen; A: guard drops his coffee; E: flood of packets leaves the tank
// 18 twist     "AI"           A: a robot head scans the data stream (network); E: red wall monitor
// 19 twist     "forgot the fish" A: manager stares at the water; D: fish stares back
// 20 you_see   "a house"       analogy: the house + cat at the cat flap (iris open); F: leaves drift, tail swishes; E: padlock wobbles
// 21 you_see   "thermometer"   x-ray dive into the thermometer: chip, wifi, open padlock; the ONE red ring on the thermometer
// 22 you_see   "cat flap"      A: the cat slips through the flap; E: flap swings
// 23 you_see   "every room"    A: doors open one after another along the corridor; cam: push through
// 24 you_see   "Total haul"    A: cash and chips vanish ("no"), the list of names unrolls; cam: tilt up
// 25 ending    "Ten gigabytes" E: a glowing data stream pours out of the tank; D: the fish swims through it; ironic label ALL SYSTEMS NORMAL
import * as THREE from 'three';
import {Actor, FrameState, Light} from '../../toon/engine';
import {drawToon, Outfit, Pose, poseKey} from '../../toon/cast';
import {at, blinkAt, Cam, camFromKeys, CamKey, clamp, E, EaseName, idle, lerp, lerp3, ramp, talk, V3, walk} from '../../toon/motion';
import {LIGHTS} from '../../toon/lights';
import {ACCENT, ATTIC, buildWorld, HOUSE, LOBBY, NET, TANK, THERM, World} from './world';
import wordsJson from '../../../public/voice/purifierfree.words.json';
import voiceJson from '../../../public/voice/purifierfree.json';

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
export const DURATION = LE(LINES.length - 1) + 22;      // the punchline holds ~0.7 s

// ---------- cast ----------
const CAST: Record<string, Outfit> = {
  hacker: {shirt: '#2f9e5a', hood: '#2a8a4e', pants: '#34405e', hair: 'side', hairCol: '#2a2230', slim: true},
  manager: {shirt: '#7a3fb0', bow: '#e8b83a', pants: '#2a2036', moustache: true, hairCol: '#16121a', size: 'big', round: true},
  guard: {shirt: '#243566', pants: '#1c2644', hat: 'cap', hatCol: '#243566', hatBand: '#cf4545', hairCol: '#2a2020', shoes: '#15121c'},
  guest: {shirt: '#f08a2c', shirt2: '#fff1d0', pattern: 'cardigan', pants: '#6a4a7a', hair: 'curly', hairCol: '#c4c4cc', size: 'teen', cheeks: '#f4a0a0'},
  guest2: {shirt: '#2fa39a', pants: '#3a3a52', hair: 'comb', hairCol: '#8a8a94'},
  guest3: {shirt: '#e86aa0', shirt2: '#fff', pattern: 'stripes', pants: '#4a4a6a', hair: 'curly', hairCol: '#3a2418', size: 'teen'},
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
  const i = idle(f, seed), s = extra.s ?? 1;
  const ps: Pose = {blink: blinkAt(f, seed), headTilt: i.headTilt, bob: i.bob, ...pose, lean: (pose.lean ?? 0) + i.tilt};
  const h = headOf(CAST[id].size);
  HEADS.push({id, p: [p[0] + i.sway, p[1] + (h.dy + (ps.bob ?? 0) * 2.25) * s, p[2]], r: h.r * s, moving: (ps.walk ?? -1) >= 0});
  return {key: poseKey(id, ps), draw: (g) => drawToon(g, CAST[id], ps), x: p[0] + i.sway, y: p[1], z: p[2], ...extra};
};

// the cat (our analogy character): a small yellow cat with a blue collar, drawn on the same 600x1000 card
type CatPose = {tail: number; blink: number; look: number; walk: number};
function drawCat(g: CanvasRenderingContext2D, c: CatPose) {
  const INK = '#1b1822', Y = '#f6c948', Y2 = '#e0a52c';
  const st = (pts: [number, number][], w: number, col = INK) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.lineWidth = w; g.strokeStyle = col; g.lineCap = 'round'; g.stroke(); };
  const el = (x: number, y: number, rx: number, ry: number, fill: string, lw = 8) => { g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fillStyle = fill; g.fill(); if (lw) { g.lineWidth = lw; g.strokeStyle = INK; g.stroke(); } };
  // tail swish
  const sw = c.tail * 70;
  g.beginPath(); g.moveTo(390, 930); g.bezierCurveTo(480, 930 - 10, 500 + sw, 800, 450 + sw, 700); g.lineWidth = 36; g.strokeStyle = INK; g.lineCap = 'round'; g.stroke(); g.lineWidth = 22; g.strokeStyle = Y; g.stroke();
  const wl = c.walk >= 0 ? Math.sin(c.walk * Math.PI * 2) * 22 : 0;
  el(300, 860, 118, 108, Y);                                   // body
  for (const [x, o] of [[235, wl], [365, -wl]] as [number, number][]) el(x + o * 0.5, 962, 44, 22, Y2);   // paws
  for (let k = 0; k < 3; k++) st([[212 + k * 8, 800 + k * 40], [250 + k * 8, 810 + k * 40]], 7, Y2);
  // head
  el(300, 700, 124, 106, Y);
  for (const s of [-1, 1]) { g.beginPath(); g.moveTo(300 + s * 40, 612); g.lineTo(300 + s * 110, 520); g.lineTo(300 + s * 120, 636); g.closePath(); g.fillStyle = Y; g.fill(); g.lineWidth = 8; g.strokeStyle = INK; g.stroke();
    g.beginPath(); g.moveTo(300 + s * 70, 610); g.lineTo(300 + s * 108, 560); g.lineTo(300 + s * 112, 622); g.closePath(); g.fillStyle = '#f2a0a8'; g.fill(); }
  for (const s of [-1, 1]) { st([[300 + s * 8, 602], [300 + s * 12, 628]], 7, Y2); st([[300 + s * 30, 606], [300 + s * 38, 626]], 7, Y2); }
  const lk = c.look * 12;
  for (const s of [-1, 1]) {
    const x = 300 + s * 48 + lk;
    if (c.blink >= 1) st([[x - 18, 690], [x + 18, 690]], 8);
    else { el(x, 686, 22, 28, '#ffffff', 6); el(x + lk * 0.4, 690, 9, 21, INK, 0); }
    st([[x - 24, 640 - s * 4], [x + 24, 640 + s * 4 - 6]], 9);                        // brows (curious: one higher)
  }
  g.beginPath(); g.moveTo(288, 726); g.lineTo(312, 726); g.lineTo(300, 742); g.closePath(); g.fillStyle = '#e8708a'; g.fill();
  st([[300, 742], [300, 756]], 5); g.beginPath(); g.arc(280, 756, 20, 0, Math.PI); g.stroke(); g.beginPath(); g.arc(320, 756, 20, 0, Math.PI); g.stroke();
  for (const s of [-1, 1]) for (const k of [0, 1]) st([[300 + s * 62, 738 + k * 12], [300 + s * 120, 726 + k * 26]], 4);
  // blue collar + bell
  g.beginPath(); g.ellipse(300, 790, 92, 26, 0, 0.1, Math.PI - 0.1); g.lineWidth = 26; g.strokeStyle = INK; g.stroke(); g.lineWidth = 15; g.strokeStyle = '#3a82e0'; g.stroke();
  el(300, 826, 17, 17, '#f2c94c', 6);
}
const CATH = {dy: 0.6, r: 0.27};
const catActor = (p: V3, c: CatPose, f: number, s: number, extra: Partial<Actor> = {}): Actor => {
  const q = (x: number) => Math.round(x * 25) / 25;
  HEADS.push({id: 'cat', p: [p[0], p[1] + CATH.dy * s, p[2]], r: CATH.r * s});
  return {key: `cat|${q(c.tail)}|${c.blink}|${q(c.look)}|${q(c.walk)}`, draw: (g) => drawCat(g, c), x: p[0], y: p[1], z: p[2], s, ...extra};
};

// ---------- places ----------
const A3 = (o: V3) => (x: number, y: number, z: number): V3 => [o[0] + x, o[1] + y, o[2] + z];
const AT = A3(ATTIC), NT = A3(NET), HS = A3(HOUSE);
const MGR: V3 = [-2.4, 0, -0.5], GST: V3 = [3.0, 0, 0.9], G1V: V3 = [4.2, 0, -4.8], G2V: V3 = [6.4, 0, -4.8], G1T: V3 = [1.0, 0, -0.9];
const HK: V3 = AT(0.9, 0, -1.2);
const SCR_DOT: V3 = AT(-1.9, 1.3, -2.7);
const FLAP_W: V3 = HS(0.6, 0.4, 2.5);
const GS = 1.1;                                                                 // the guards are tall

const g1Pos = (f: number): V3 => {
  if (f < 520) return G1V;
  if (f < 575) return lerp3(G1V, G1T, E.smooth(ramp(f, 520, 575)));
  if (f < 1480) return G1T;
  return G1V;
};
const pingPong = (a: V3, b: V3, f: number, speed: number, off = 0): {p: V3; w: number; flip: boolean} => {
  const L = Math.hypot(b[0] - a[0], b[2] - a[2]), d = (((f + off) / 30) * speed) % (2 * L), t = d < L ? d / L : 2 - d / L;
  return {p: lerp3(a, b, t), w: walk(f, 0, 1, 0.55, d).phase, flip: (d < L) === (b[0] < a[0])};
};
// the hacker in the network is tiny
const HN_S = 0.45;
const hnPos = (f: number): V3 => {
  const a = NT(-8, 0, 0.9), b = NT(6, 0, 0.9);
  const t = E.smooth(ramp(f, 1024, 1144));
  return f < 1024 ? a : lerp3(a, b, t);
};
const hnWalk = (f: number) => (f > 1024 && f < 1144 ? walk(f, 1024, 2.2, 0.5, E.smooth(ramp(f, 1024, 1144)) * 14).phase : -1);

// ---------- the beats ----------
export const B = {
  hackers: cue(0, 'hackers'), list0: cue(0, 'list'), therm0: cue(0, 'thermometer'), tank0: cue(0, 'tank'),
  yousee1: cue(1, 'you'), casino1: cue(1, 'casino'), gadgets: cue(1, 'gadgets'),
  buys: cue(2, 'buys'), tank2: cue(2, 'tank'), reports: cue(2, 'reports'), temp: cue(2, 'temperature'), internet: cue(2, 'internet'),
  armed: cue(3, 'armed'), guards3: cue(3, 'guards'), vaults: cue(3, 'vaults'), firewall: cue(3, 'firewall'), castle: cue(3, 'castle'),
  manager: cue(4, 'manager'), brags: cue(4, 'brags'), ourfish: cue(4, 'fish'), wifi: cue(4, 'wi'), you4: cue(4, 'you'),
  guard5: cue(5, 'guard'), grins: cue(5, 'grins'), who: cue(5, 'who'), gold: cue(5, 'goldfish'),
  guest6: cue(6, 'guest'), laughs: cue(6, 'laughs'), careful: cue(6, 'careful'), shark: cue(6, 'shark'), tweet: cue(6, 'tweet'),
  faraway: cue(7, 'far'), hacker7: cue(7, 'hacker'), hears: cue(7, 'hears'), joke: cue(7, 'joke'), calm: cue(7, 'calm'),
  weeks: cue(8, 'weeks'), hacker8: cue(8, 'hacker'), finds: cue(8, 'finds'), tanks: cue(8, 'tank'), therm8: cue(8, 'thermometer'), online: cue(8, 'online'),
  then9: cue(9, 'then'), night: cue(9, 'night'), slips: cue(9, 'slips'), through: cue(9, 'through'), into: cue(9, 'into'), network: cue(9, 'network'),
  then10: cue(10, 'then'), walks: cue(10, 'walks'), slot: cue(10, 'slot'), cameras: cue(10, 'cameras'), cashier: cue(10, 'cashier'), cage: cue(10, 'cage'),
  then11: cue(11, 'then'), finds11: cue(11, 'finds'), list11: cue(11, 'list'), high: cue(11, 'high'), bet: cue(11, 'bet'), address: cue(11, 'address'),
  then12: cue(12, 'then'), copies: cue(12, 'copies'), gb: cue(12, '10'),
  then13: cue(13, 'then'), sends: cue(13, 'sends'), computer: cue(13, 'computer'), finland: cue(13, 'finland'),
  wait: cue(14, 'wait'), fish14: cue(14, 'fish'), did: cue(14, 'did'),
  never: cue(15, 'never'), touches: cue(15, 'touches'), chip: cue(15, 'chip'),
  nobody: cue(16, 'nobody'), notices: cue(16, 'notices'), guards16: cue(16, 'guards'), doors: cue(16, 'doors'), vault16: cue(16, 'vault'), shut: cue(16, 'shut'),
  only: cue(17, 'only'), security: cue(17, 'security'), spots: cue(17, 'spots'), strange: cue(17, 'strange'), flood: cue(17, 'flood'), data: cue(17, 'data'), tank17: cue(17, 'tank'),
  sec18: cue(18, 'security'), ai: cue(18, 'ai'), learned: cue(18, 'learned'), normal: cue(18, 'normal'), habits: cue(18, 'habits'),
  casino19: cue(19, 'casino'), guarded: cue(19, 'guarded'), vault19: cue(19, 'vault'), forgot: cue(19, 'forgot'), fish19: cue(19, 'fish'),
  yousee20: cue(20, 'you'), network20: cue(20, 'network'), house: cue(20, 'house'), locked: cue(20, 'locked'), door20: cue(20, 'door'), flap20: cue(20, 'flap'),
  therm21: cue(21, 'thermometer'), tiny: cue(21, 'tiny'), computer21: cue(21, 'computer'), almost: cue(21, 'almost'), protection: cue(21, 'protection'),
  burglar: cue(22, 'burglar'), front: cue(22, 'front'), crawls: cue(22, 'crawls'), flap22: cue(22, 'flap'),
  once: cue(23, 'once'), inside: cue(23, 'inside'), room: cue(23, 'room'), connects: cue(23, 'connects'), next: cue(23, 'next'),
  total: cue(24, 'total'), no1: cue(24, 'no'), no2: cue(24, 'no', 1), one24: cue(24, 'one'), richest: cue(24, 'richest'), town: cue(24, 'town'),
  gb25: cue(25, '10'), pour: cue(25, 'pour'), tank25: cue(25, 'tank'), fish25: cue(25, 'fish'), keeps: cue(25, 'keeps'), swimming: cue(25, 'swimming'),
};
const SEC_AT: [number, Sec][] = [[0, 'lobby'], [B.faraway + 4, 'attic'], [B.through + 8, 'net'], [B.then11 - 2, 'attic'], [B.then13 - 2, 'net'], [B.wait, 'lobby'],
  [B.never - 2, 'attic'], [B.nobody - 2, 'lobby'], [B.sec18 - 2, 'net'], [B.casino19 - 2, 'lobby'], [B.yousee20 + 1, 'house'], [B.therm21 - 3, 'lobby'],
  [B.burglar - 3, 'house'], [B.once - 2, 'net'], [B.total - 2, 'attic'], [B.gb25 - 2, 'lobby']];
type Sec = 'lobby' | 'attic' | 'net' | 'house';
const sectionAt = (f: number): Sec => { let s: Sec = 'lobby'; for (const [k, v] of SEC_AT) if (f >= k) s = v; return s; };
const CUT_1 = B.wait;                                      // hard cut #1 (a word onset)

// ---------- fish ----------
const stareAt = (f: number) => (f >= B.tank0 - 18 && f < LE(0)) || (f >= B.wait && f < B.never - 4) || (f >= B.fish19 - 24 && f < LE(19)) || (f >= B.gold - 4 && f < B.guest6 - 2);
function fishLocal(k: number, f: number): {p: V3; yaw: number; roll: number} {
  const w = 0.021 + k * 0.004, A = 1.0 - k * 0.07, ph = k * 1.9;
  const x = A * Math.sin(f * w + ph), dx = Math.cos(f * w + ph);
  let p: V3 = [x, 1.55 + 0.22 * Math.sin(f * 0.017 + ph * 2) + k * 0.03, 0.15 * Math.sin(f * 0.013 + ph) - 0.15 + k * 0.1];
  let yaw = dx > 0 ? 0 : Math.PI, roll = 0.08 * Math.sin(f * 0.2 + k);
  if (k === 0) {
    if (stareAt(f)) {
      const t = E.smooth(ramp(f, f < 200 ? B.tank0 - 18 : f < B.guest6 ? B.gold - 4 : f < 1500 ? B.wait : B.fish19 - 24, (f < 200 ? B.tank0 - 18 : f < B.guest6 ? B.gold - 4 : f < 1500 ? B.wait : B.fish19 - 24) + 10));
      const bump = f >= B.gold + 6 && f < B.gold + 22 ? 0.07 * Math.sin(ramp(f, B.gold + 6, B.gold + 22) * Math.PI) : 0;
      const shrug = f >= B.fish14 && f < B.fish14 + 24 ? 0.25 * Math.sin(ramp(f, B.fish14, B.fish14 + 24) * Math.PI * 2) : 0;
      p = lerp3(p, [0.15, 1.58, 0.36 + bump], t); yaw = lerp(yaw, -Math.PI / 2, t); roll = shrug + 0.05 * Math.sin(f * 0.15);
    }
  }
  return {p, yaw, roll};
}
const fishWorld = (f: number): V3 => { const l = fishLocal(0, f); return [TANK[0] + l.p[0], TANK[1] + l.p[1], TANK[2] + l.p[2]]; };

// ---------- cat path ----------
const CAT_S = 0.8;
const catPos = (f: number, head = false): V3 => {
  const a = HS(1.1, 0, 3.6), b = HS(0.6, 0, 2.9), flap = HS(0.6, 0, 2.2);
  const p: V3 = f < B.crawls - 6 ? a : f < B.flap22 - 6 ? lerp3(a, b, E.smooth(ramp(f, B.crawls - 6, B.flap22 - 6))) : lerp3(b, flap, E.smooth(ramp(f, B.flap22 - 6, B.flap22 + 14)));
  return head ? [p[0], p[1] + CATH.dy * CAT_S, p[2]] : p;
};
const catWalking = (f: number) => (f > B.crawls - 6 && f < B.flap22 + 14 ? walk(f, B.crawls - 6, 1.4, 0.35, E.smooth(ramp(f, B.crawls - 6, B.flap22 + 14)) * 4.5).phase : -1);

// ---------- camera ----------
type Shot = {f: number; pos: V3; look: V3; fov: number; roll?: number; move?: number; ease?: EaseName; cut?: boolean;
  drift?: {pos?: V3; look?: V3; fov?: number; roll?: number; orbit?: number}};
const orbitAbout = (pos: V3, look: V3, deg: number): V3 => {
  const a = (deg * Math.PI) / 180, x = pos[0] - look[0], z = pos[2] - look[2];
  return [look[0] + x * Math.cos(a) + z * Math.sin(a), pos[1], look[2] - x * Math.sin(a) + z * Math.cos(a)];
};
const add3 = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
/** a camera that puts world point F at screen (X, Y) px, drawn with radius R px (r = its radius in m), seen from az / el (deg) */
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
const hd = (p: V3, id: string, s = 1): V3 => [p[0], p[1] + headOf(CAST[id].size).dy * s, p[2]];
const TG: Record<string, (f: number) => V3> = {
  mt: () => [-1.7, 1.55, -1.3], mgr: () => hd(MGR, 'manager'), guest: () => hd(GST, 'guest'), g1: (f) => hd(g1Pos(f), 'guard', GS), g2: () => hd(G2V, 'guard', GS),
  g1v: () => hd(G1V, 'guard', GS), fish: (f) => fishWorld(f), therm: () => [THERM[0], THERM[1] + 0.1, THERM[2]], tank: () => [TANK[0], 1.6, TANK[2]],
  sign: () => [TANK[0], 3.55, TANK[2] + 0.4], vault: () => [5.3, 1.9, -6.0], sec: () => [1.0, 1.5, -4.7], slots: () => [8.2, 1.6, -2.0], gc: () => hd([-3.8, 0, 0.8], 'guest2'),
  hk: () => hd(HK, 'hacker'), dot: () => SCR_DOT, folder: () => AT(-0.3, 1.9, -2.1), bar: () => AT(-0.8, 2.5, -3.0), scroll: () => AT(-0.8, 1.7, -1.6), cashp: () => AT(1.0, 1.2, -2.3),
  hn: (f) => hd(hnPos(f), 'hacker', HN_S), robot: () => NT(-6, 1.9, -0.6), alert: () => NT(-17.5, 2.3, -2.7), fin: () => NT(34, 1.4, 2.0), vaultN: () => NT(16, 1.9, -2.8),
  cat: () => hd(HS(0.5, 0, 5.4), 'guest', 0.001), doorW: () => HS(-1.0, 1.4, 2.5), flapW: () => FLAP_W, house: () => HS(0, 2.0, 2.0),
};
const Sh = (f: number, t: string, o: {R: number; X?: number; Y?: number; az?: number; el?: number; fov?: number; roll?: number; r?: number; move?: number; drift?: Shot['drift']; cut?: boolean}): Shot =>
  ({f, ...aim(TG[t](f + (o.move ?? 12)), o), move: o.move ?? 12, drift: o.drift, cut: o.cut});
const catAim = (f: number, o: Parameters<typeof aim>[1], move = 12): Shot => ({f, ...aim(catPos(f + move, true), o), move});
const NOW = (a: number, b: number) => (a + b) >> 1;
void NOW;
const dr = (x: number, y: number, z: number, roll = 2): Shot['drift'] => ({pos: [x, y, z], roll});

const SHOTS: Shot[] = [
  // ---- 0 HOOK: the list slides out of the thermometer, on frame 0 ----
  Sh(0, 'sign', {R: 200, r: 1.0, Y: 520, fov: 44, az: -14, el: -3, roll: -4, move: 0, drift: dr(0.3, 0.1, -0.3, -3)}),
  Sh(B.list0 - 14, 'therm', {R: 330, r: 0.4, X: 540, Y: 940, fov: 38, az: 28, el: 2, roll: 3, move: 11, drift: dr(0.05, 0.1, -0.2)}),
  Sh(B.therm0 - 8, 'therm', {R: 260, r: 0.4, X: 640, Y: 860, fov: 36, az: -22, el: 3, roll: -3, move: 10, drift: dr(0.05, 0, -0.15)}),
  Sh(B.tank0 - 18, 'fish', {R: 300, r: 0.4, X: 540, Y: 820, fov: 36, az: 6, el: 0, roll: 3, move: 12, drift: dr(0.05, 0.02, -0.2, -2)}),
  // ---- 1 "You see, this casino loves gadgets" ----
  Sh(LS(1) - 2, 'slots', {R: 360, r: 0.8, X: 540, Y: 900, fov: 36, az: -50, el: 4, roll: 3, move: 10, drift: dr(-0.2, 0, -0.2, -3)}),
  Sh(B.casino1 - 4, 'mgr', {R: 120, X: 440, Y: 860, fov: 42, az: 18, el: 3, roll: -2, move: 12, drift: dr(0.2, 0, -0.3)}),
  Sh(B.gadgets - 6, 'guest', {R: 130, X: 640, Y: 840, fov: 40, az: -15, el: 2, roll: 2, move: 11, drift: dr(0.1, 0, -0.2, -2)}),
  // ---- 2 "buys a smart tank" ----
  Sh(LS(2) - 3, 'mt', {R: 170, r: 1.0, X: 540, Y: 880, fov: 42, az: 12, el: 4, roll: -2, move: 12, drift: dr(0.15, 0.05, -0.25)}),
  Sh(B.tank2 - 6, 'guest', {R: 170, X: 620, Y: 800, fov: 38, az: -28, el: 0, roll: 3, move: 11, drift: dr(0.05, 0, -0.15, -3)}),
  Sh(B.reports - 3, 'therm', {R: 300, r: 0.4, X: 460, Y: 880, fov: 36, az: 18, el: 2, roll: -3, move: 10, drift: dr(0.04, 0, -0.1)}),
  Sh(B.temp - 2, 'tank', {R: 210, r: 1.0, X: 560, Y: 780, fov: 46, az: -5, el: 8, roll: 2, move: 12, drift: dr(-0.2, 0.15, -0.3, -2)}),
  // ---- 3 guards, vaults, firewall: tilt up from the vault door to the guard faces ----
  {f: LS(3) - 2, pos: [5.3, 0.55, -1.6], look: [5.3, 0.6, -5.8], fov: 44, roll: 3, move: 11, drift: {pos: [0.1, 0.9, -0.1], look: [0, 1.4, 0.5], roll: -2}},
  Sh(B.armed - 3, 'g1v', {R: 150, X: 400, Y: 760, fov: 38, az: 8, el: -3, roll: -2, move: 11, drift: dr(0.2, 0, -0.2)}),
  Sh(B.vaults - 4, 'vault', {R: 300, r: 1.4, X: 540, Y: 900, fov: 40, az: 12, el: 2, roll: 3, move: 11, drift: dr(0.1, 0.05, -0.3, -3)}),
  Sh(B.firewall - 4, 'g2', {R: 70, r: 0.9, X: 560, Y: 960, fov: 50, az: 4, el: 10, roll: -2, move: 12, drift: dr(0.3, 0, -0.3)}),
  Sh(B.castle - 4, 'g1v', {R: 130, X: 560, Y: 760, fov: 40, az: -14, el: 2, roll: 2, move: 10, drift: dr(0.1, 0, -0.2, -2)}),
  // ---- 4 the manager brags (orbit) ----
  Sh(LS(4) - 3, 'mgr', {R: 200, X: 520, Y: 780, fov: 38, az: 28, el: 2, roll: -3, move: 12, drift: {pos: [0, 0, 0], orbit: 14, roll: 2}}),
  Sh(B.ourfish - 4, 'mgr', {R: 270, X: 560, Y: 740, fov: 34, az: -8, el: 0, roll: 2, move: 10, drift: dr(0.04, 0, -0.1, -2)}),
  Sh(B.wifi - 3, 'guest', {R: 150, X: 600, Y: 820, fov: 42, az: -20, el: 1, roll: -2, move: 11, drift: dr(0.1, 0, -0.2)}),
  // ---- 5 the guard grins ----
  Sh(LS(5) - 2, 'g1', {R: 130, X: 520, Y: 800, fov: 42, az: 24, el: 1, roll: 3, move: 12, drift: dr(-0.1, 0, -0.2, -2)}),
  Sh(B.who - 3, 'g1', {R: 230, X: 560, Y: 720, fov: 36, az: -10, el: -2, roll: -3, move: 10, drift: dr(0.04, 0, -0.1)}),
  Sh(B.gold - 3, 'fish', {R: 280, r: 0.4, X: 520, Y: 820, fov: 36, az: 14, el: 0, roll: 2, move: 9, drift: dr(0.03, 0, -0.1, -2)}),
  // ---- 6 the guest and the shark (follow) ----
  Sh(LS(6) - 2, 'guest', {R: 180, X: 480, Y: 780, fov: 40, az: -20, el: 2, roll: -3, move: 12, drift: dr(0.2, 0, -0.2)}),
  Sh(B.careful - 3, 'guest', {R: 260, X: 560, Y: 720, fov: 36, az: -12, el: 0, roll: 3, move: 10, drift: dr(0.05, 0, -0.1, -2)}),
  Sh(B.shark - 4, 'tank', {R: 380, r: 1.0, X: 500, Y: 800, fov: 44, az: -2, el: 6, roll: -2, move: 11, drift: dr(-0.1, 0.1, -0.3)}),
  Sh(B.tweet - 2, 'mgr', {R: 190, X: 540, Y: 760, fov: 38, az: -16, el: 2, roll: 3, move: 10, drift: dr(0.06, 0, -0.1, -2)}),
  // ---- 7 far away: the attic ----
  Sh(B.faraway - 3, 'hk', {R: 60, r: 1.2, X: 540, Y: 940, fov: 52, az: 14, el: 6, roll: -3, move: 8, drift: dr(0.2, 0, -0.3)}),
  Sh(B.hacker7 - 4, 'hk', {R: 150, X: 600, Y: 800, fov: 40, az: -12, el: 2, roll: 2, move: 11, drift: dr(0.05, 0, -0.2, -2)}),
  Sh(B.joke - 3, 'hk', {R: 230, X: 520, Y: 740, fov: 36, az: 8, el: -2, roll: -2, move: 10, drift: dr(0.04, 0, -0.1)}),
  // ---- 8 weeks later: the dot on the screen ----
  Sh(LS(8) - 2, 'dot', {R: 300, r: 0.5, X: 540, Y: 860, fov: 38, az: -18, el: 3, roll: 3, move: 11, drift: dr(0.1, 0, -0.1, -3)}),
  Sh(B.hacker8 - 2, 'hk', {R: 130, X: 620, Y: 820, fov: 42, az: 20, el: 2, roll: -2, move: 11, drift: dr(0.1, 0, -0.25)}),
  Sh(B.therm8 - 6, 'dot', {R: 420, r: 0.5, X: 520, Y: 840, fov: 34, az: 4, el: 0, roll: 2, move: 10, drift: dr(0.03, 0, -0.1, -2)}),
  Sh(B.online - 2, 'hk', {R: 210, X: 460, Y: 760, fov: 38, az: -10, el: 0, roll: -3, move: 10, drift: dr(0.05, 0, -0.1)}),
  // ---- 9 he slips through it (push into the screen, whip into the network) ----
  Sh(LS(9) - 2, 'hk', {R: 150, X: 560, Y: 800, fov: 40, az: 10, el: 2, roll: 2, move: 11, drift: dr(0, 0, -0.1, -2)}),
  Sh(B.slips - 4, 'dot', {R: 700, r: 0.5, X: 540, Y: 860, fov: 32, az: 0, el: 0, roll: -3, move: 9, drift: dr(0, 0, -0.2)}),
  {f: B.through + 2, pos: NT(-13, 1.5, 3.0), look: NT(-9, 0.7, 0.9), fov: 50, roll: 3, move: 8, drift: {pos: [0.5, 0, -0.3], roll: -2}},
  {f: B.network - 8, pos: NT(-5, 1.4, 3.0), look: NT(-7, 0.9, 0), fov: 46, roll: -2, move: 12, drift: {pos: [0.5, 0.1, -0.2], roll: 2}},
  // ---- 10 he walks past the slot machines, cameras, cashier cage (follow the walker) ----
  {f: LS(10) - 2, pos: NT(-7.5, 1.0, 3.0), look: NT(-7.5, 0.9, 0.9), fov: 44, roll: 3, move: 11, drift: {pos: [1.5, 0, -0.1], look: [1.6, 0, 0], roll: -2}},
  Sh(B.slot - 6, 'hn', {R: 150, r: 0.25, X: 540, Y: 860, fov: 42, az: 20, el: 4, roll: -2, move: 11, drift: dr(1.0, 0.05, -0.1)}),
  Sh(B.cameras - 4, 'hn', {R: 110, r: 0.25, X: 560, Y: 900, fov: 42, az: -14, el: 10, roll: -2, move: 10, drift: dr(0.3, 0.05, -0.1)}),
  Sh(B.cameras + 6, 'hn', {R: 110, r: 0.25, X: 600, Y: 900, fov: 42, az: -14, el: 10, roll: -2, move: 8, drift: dr(0.3, 0.05, -0.1)}),
  Sh(B.cashier - 5, 'hn', {R: 130, r: 0.25, X: 520, Y: 840, fov: 42, az: -22, el: 3, roll: -2, move: 11, drift: dr(0.8, 0, -0.1)}),
  Sh(B.cage - 4, 'hn', {R: 200, r: 0.25, X: 560, Y: 800, fov: 38, az: 8, el: 0, roll: 2, move: 10, drift: dr(0.2, 0, -0.1, -2)}),
  // ---- 11 he finds the list (attic, folder) ----
  Sh(B.then11 - 2, 'folder', {R: 250, r: 0.6, X: 540, Y: 680, fov: 40, az: 30, el: 4, roll: -3, move: 8, drift: dr(-0.1, 0.05, -0.2)}),
  Sh(B.list11 - 6, 'hk', {R: 150, X: 400, Y: 840, fov: 42, az: -8, el: 2, roll: 3, move: 11, drift: dr(0.1, 0, -0.2, -3)}),
  Sh(B.high - 5, 'folder', {R: 360, r: 0.6, X: 540, Y: 820, fov: 36, az: -26, el: 2, roll: -2, move: 10, drift: dr(0.1, 0, -0.1)}),
  Sh(B.bet - 4, 'hk', {R: 210, X: 600, Y: 760, fov: 38, az: 12, el: 0, roll: 2, move: 10, drift: dr(-0.04, 0, -0.1, -2)}),
  Sh(B.address - 4, 'folder', {R: 280, r: 0.6, X: 250, Y: 640, fov: 40, az: 4, el: 6, roll: -2, move: 10, drift: dr(0.06, 0.04, -0.2)}),
  // ---- 12 copies 10 GB ----
  Sh(B.then12 - 3, 'bar', {R: 260, r: 1.0, X: 540, Y: 860, fov: 42, az: -14, el: 6, roll: 4, move: 8, drift: dr(0.3, 0, -0.2, -3)}),
  Sh(B.gb - 5, 'hk', {R: 170, X: 520, Y: 800, fov: 40, az: 6, el: 0, roll: -2, move: 10, drift: dr(0.05, 0, -0.2)}),
  // ---- 13 sends it all to Finland: follow the packets down the corridor ----
  {f: B.then13 - 3, pos: NT(-10, 1.1, 2.6), look: NT(-6, 0.5, -0.1), fov: 46, roll: -3, move: 8, drift: {pos: [4, 0, 0], look: [4, 0, 0], roll: 3}},
  {f: B.computer - 12, pos: NT(26, 1.0, 2.6), look: NT(31, 0.8, 0.5), fov: 46, roll: 3, move: 14, drift: {pos: [1.5, 0.2, 0.2], roll: -2}},
  {f: B.finland - 5, pos: NT(30, 1.9, 7.0), look: NT(34.5, 1.7, 2.0), fov: 40, roll: -2, move: 10, drift: {pos: [0.6, 0, -0.3], roll: 2}},
  // ---- 14 HARD CUT: "Wait, a fish tank did that?" ----
  Sh(CUT_1, 'guest', {R: 240, X: 440, Y: 760, fov: 38, az: 18, el: 0, roll: 4, move: 0, cut: true, drift: dr(0.06, 0, -0.1, -3)}),
  Sh(B.fish14 - 4, 'fish', {R: 260, r: 0.4, X: 580, Y: 800, fov: 38, az: -12, el: 0, roll: -2, move: 10, drift: dr(0.04, 0, -0.1)}),
  // ---- 15 the hacker never touches a single chip ----
  Sh(B.never - 3, 'hk', {R: 150, X: 540, Y: 800, fov: 42, az: -14, el: 4, roll: 3, move: 8, drift: dr(0.1, 0, -0.2, -3)}),
  Sh(B.touches - 4, 'hk', {R: 110, X: 540, Y: 860, fov: 44, az: 10, el: 6, roll: -2, move: 11, drift: dr(0.1, 0, -0.2)}),
  Sh(B.chip - 4, 'hk', {R: 230, X: 560, Y: 730, fov: 36, az: 0, el: -2, roll: 2, move: 10, drift: dr(0.03, 0, -0.1, -2)}),
  // ---- 16 nobody notices (pull back from the vault wheel) ----
  {f: B.nobody - 3, pos: [4.6, 1.8, -3.9], look: [5.3, 1.9, -6.0], fov: 38, roll: -3, move: 8, drift: {pos: [-0.3, 0.1, 0.9], roll: 3}},
  Sh(B.notices - 4, 'g1v', {R: 80, r: 1.2, X: 540, Y: 940, fov: 54, az: -26, el: 6, roll: 2, move: 12, drift: dr(-0.3, 0, -0.3, -2)}),
  Sh(B.guards16 - 4, 'g1v', {R: 160, X: 400, Y: 790, fov: 40, az: 16, el: 0, roll: -2, move: 10, drift: dr(0.2, 0, -0.2)}),
  Sh(B.vault16 - 4, 'vault', {R: 260, r: 1.4, X: 540, Y: 880, fov: 40, az: 12, el: 2, roll: 3, move: 10, drift: dr(0.1, 0.05, -0.3, -3)}),
  Sh(B.shut - 3, 'g2', {R: 190, X: 600, Y: 760, fov: 38, az: -12, el: 0, roll: -2, move: 10, drift: dr(0.05, 0, -0.1)}),
  // ---- 17 a security program spots a flood of data: the red alert, the coffee ----
  Sh(B.only - 3, 'sec', {R: 300, r: 0.5, X: 540, Y: 860, fov: 38, az: 14, el: 3, roll: 3, move: 11, drift: dr(0.1, 0, -0.1, -3)}),
  Sh(B.spots - 5, 'g1v', {R: 210, X: 520, Y: 740, fov: 38, az: -18, el: -2, roll: -3, move: 9, drift: dr(0.05, 0, -0.1)}),
  Sh(B.strange - 4, 'mt', {R: 230, r: 1.0, X: 540, Y: 820, fov: 44, az: 16, el: 4, roll: 2, move: 11, drift: dr(-0.1, 0.1, -0.3, -2)}),
  Sh(B.data - 6, 'therm', {R: 160, r: 0.4, X: 540, Y: 720, fov: 44, az: -12, el: -4, roll: -2, move: 10, drift: dr(0.2, 0.2, -0.3)}),
  // ---- 18 the AI that learned the network's habits (network, orbit) ----
  Sh(B.sec18 - 2, 'robot', {R: 330, r: 0.6, X: 540, Y: 820, fov: 40, az: 26, el: 2, roll: -3, move: 8, drift: {pos: [0, 0, 0], orbit: 16, roll: 3}}),
  Sh(B.learned - 4, 'robot', {R: 200, r: 0.6, X: 560, Y: 760, fov: 44, az: -30, el: 4, roll: 2, move: 11, drift: {pos: [0, 0, 0], orbit: -14, roll: -2}}),
  Sh(B.normal - 5, 'alert', {R: 230, r: 1.0, X: 540, Y: 880, fov: 44, az: 30, el: 0, roll: -2, move: 11, drift: dr(0.2, 0, -0.2)}),
  // ---- 19 it forgot the fish ----
  Sh(B.casino19 - 3, 'mgr', {R: 150, X: 500, Y: 800, fov: 42, az: -20, el: 2, roll: 3, move: 8, drift: dr(0.1, 0, -0.2, -3)}),
  Sh(B.forgot - 5, 'mgr', {R: 260, X: 540, Y: 740, fov: 36, az: 6, el: 0, roll: -2, move: 11, drift: dr(0.03, 0, -0.1)}),
  Sh(B.fish19 - 7, 'fish', {R: 340, r: 0.4, X: 540, Y: 800, fov: 36, az: 4, el: 0, roll: 2, move: 10, drift: dr(0.02, 0, -0.12, -2)}),
  // ---- 20 the analogy: a house with a locked door and a cat flap ----
  Sh(B.yousee20 - 2, 'house', {R: 230, r: 3.0, X: 540, Y: 900, fov: 46, az: 14, el: 6, roll: -3, move: 8, drift: {pos: [0, 0, 0], orbit: 10, roll: 3}}),
  Sh(B.house - 4, 'house', {R: 300, r: 3.0, X: 480, Y: 880, fov: 44, az: -24, el: 4, roll: 2, move: 11, drift: {pos: [0, 0, 0], orbit: -10, roll: -2}}),
  Sh(B.locked - 3, 'doorW', {R: 360, r: 0.8, X: 540, Y: 860, fov: 38, az: -8, el: 2, roll: -3, move: 10, drift: dr(0.1, 0, -0.1, 3)}),
  catAim(B.flap20 - 6, {R: 230, r: 0.27, X: 540, Y: 780, fov: 38, az: 16, el: 4, roll: 3}, 10),
  // ---- 21 x-ray dive into the thermometer, the ONE red ring ----
  {f: B.therm21 - 8, pos: [1.4, 1.9, -0.2], look: [0.1, 1.65, -1.9], fov: 46, roll: -3, move: 10, drift: {pos: [-0.5, -0.1, -0.7], roll: 3}},
  Sh(B.tiny - 6, 'therm', {R: 340, r: 0.4, X: 540, Y: 860, fov: 34, az: 12, el: 0, roll: 2, move: 10, drift: {pos: [0, 0, 0], orbit: 14, roll: -3}}),
  Sh(B.almost - 5, 'therm', {R: 380, r: 0.4, X: 560, Y: 880, fov: 32, az: -20, el: 3, roll: -2, move: 10, drift: {pos: [0, 0, 0], orbit: 12, roll: 2}}),
  Sh(B.protection - 4, 'therm', {R: 250, r: 0.4, X: 540, Y: 820, fov: 40, az: 0, el: 2, roll: 2, move: 10, drift: dr(0.1, 0, -0.3, -2)}),
  // ---- 22 the burglar (the cat) crawls through the cat flap ----
  Sh(B.burglar - 3, 'doorW', {R: 270, r: 1.0, X: 540, Y: 880, fov: 44, az: 8, el: 4, roll: -3, move: 8, drift: dr(0.2, 0, -0.2)}),
  catAim(B.crawls - 4, {R: 160, r: 0.27, X: 540, Y: 860, fov: 42, az: -20, el: 6, roll: 3}, 11),
  Sh(B.flap22 - 6, 'flapW', {R: 520, r: 0.5, X: 520, Y: 860, fov: 36, az: 20, el: 6, roll: -2, move: 9, drift: dr(0.05, 0, -0.1, 2)}),
  // ---- 23 every room connects to the next: doors open one after another ----
  {f: B.once - 3, pos: NT(-14, 1.5, 2.8), look: NT(-9, 1.4, -2.9), fov: 46, roll: 3, move: 8, drift: {pos: [3, 0, 0], look: [3, 0, 0], roll: -2}},
  {f: B.room - 8, pos: NT(-3, 1.4, 2.4), look: NT(0, 1.4, -2.9), fov: 44, roll: -3, move: 14, drift: {pos: [3.5, 0, 0], look: [3.5, 0, 0], roll: 3}},
  {f: B.next - 6, pos: NT(4, 1.4, 1.2), look: NT(9, 1.3, -3.0), fov: 40, roll: 2, move: 10, drift: {pos: [1.5, 0, -0.8], look: [0.6, 0, 0], roll: -2}},
  // ---- 24 total haul: the cash and chips vanish, the list unrolls ----
  Sh(B.total - 3, 'cashp', {R: 360, r: 0.5, X: 540, Y: 650, fov: 38, az: -8, el: 14, roll: -3, move: 8, drift: dr(-0.1, 0, -0.1, 3)}),
  Sh(B.no2 - 5, 'hk', {R: 150, X: 460, Y: 800, fov: 42, az: -10, el: 2, roll: 2, move: 10, drift: dr(0.1, 0, -0.2, -2)}),
  {f: B.one24 - 4, pos: AT(-0.8, 0.5, -0.3), look: AT(-0.8, 1.7, -1.6), fov: 40, roll: -3, move: 11, drift: {pos: [0, 1.0, 0.1], look: [0, 0.4, 0], roll: 2}},
  Sh(B.richest - 4, 'hk', {R: 210, X: 600, Y: 760, fov: 38, az: 12, el: 0, roll: 2, move: 10, drift: dr(-0.06, 0, -0.1, -2)}),
  // ---- 25 ending: ten gigabytes pour out of the tank, the fish keeps swimming ----
  Sh(B.gb25 - 3, 'therm', {R: 200, r: 0.4, X: 540, Y: 940, fov: 46, az: 8, el: -2, roll: 3, move: 8, drift: dr(0.1, 0.1, -0.5, -3)}),
  Sh(B.pour - 4, 'tank', {R: 130, r: 1.0, X: 540, Y: 900, fov: 50, az: -14, el: 8, roll: -2, move: 12, drift: {pos: [0, 0, 0], orbit: 14, roll: 2}}),
  Sh(B.tank25 - 2, 'fish', {R: 260, r: 0.4, X: 480, Y: 820, fov: 42, az: 14, el: 2, roll: 2, move: 11, drift: dr(0.05, 0, -0.2, -2)}),
  Sh(B.keeps - 3, 'tank', {R: 105, r: 1.0, X: 540, Y: 900, fov: 54, az: -6, el: 6, roll: -2, move: 12, drift: dr(-0.1, 0.1, -0.5, 2)}),
  Sh(B.swimming - 2, 'tank', {R: 140, r: 1.0, X: 540, Y: 860, fov: 54, az: 0, el: 3, roll: 0, move: 12, drift: dr(0, 0, -0.1, 0)}),
];
function keysFrom(shots: Shot[], end: number): CamKey[] {
  const K: CamKey[] = [];
  shots.forEach((s, i) => {
    const next = shots[i + 1], nf = next ? next.f : end;
    const arrive = s.f + (s.move ?? 12);
    if (s.cut) K.push({f: s.f, pos: s.pos, look: s.look, fov: s.fov, roll: s.roll ?? 0, cut: true});
    else K.push({f: arrive, pos: s.pos, look: s.look, fov: s.fov, roll: s.roll ?? 0, ease: s.ease ?? 'outHard'});
    const d = s.drift ?? {};
    const dEnd = next?.cut ? nf - 1 : nf, from = s.cut ? s.f : arrive;
    if (dEnd > from) {
      const orb = d.orbit ?? (i % 2 ? 1 : -1) * Math.min(12, 0.22 * (dEnd - from));
      K.push({f: dEnd, pos: add3(orbitAbout(s.pos, s.look, orb), d.pos ?? [0, 0, 0]), look: add3(s.look, d.look ?? [0, 0, 0]), fov: s.fov + (d.fov ?? -1.5), roll: (s.roll ?? 0) + (d.roll ?? 0), ease: 'smooth'});
    }
  });
  return K;
}
const cl = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
/** every camera key stays inside its set */
const inside = (k: CamKey): CamKey => {
  const p = k.pos;
  if (k.look[0] < -100) return {...k, pos: [cl(p[0], ATTIC[0] - 3.6, ATTIC[0] + 3.6), cl(p[1], 0.35, 3.0), cl(p[2], ATTIC[2] - 2.6, ATTIC[2] + 3.6)]};
  if (k.look[0] > 100 && k.look[0] < 190) {
    const far = p[0] > NET[0] + 24;
    return {...k, pos: [cl(p[0], NET[0] - 24, NET[0] + 44), cl(p[1], 0.4, far ? 6 : 3.7), far ? cl(p[2], NET[2] - 8, NET[2] + 10) : cl(p[2], NET[2] - 2.5, NET[2] + 3.2)]};
  }
  if (k.look[2] < -100) return {...k, pos: [cl(p[0], -14, 14), cl(p[1], 0.3, 8), cl(p[2], HOUSE[2] + 0.5, HOUSE[2] + 14)]};
  return {...k, pos: [cl(p[0], -8.4, 8.4), cl(p[1], 0.4, 5.3), cl(p[2], -5.6, 6.6)]};
};
const KEYS = keysFrom(SHOTS, DURATION).map(inside);
KEYS.forEach((k, i) => { if (i && k.f < KEYS[i - 1].f) throw new Error(`camera keys out of order at frame ${k.f}`); });
const KICKS = [{f: B.gold + 6, a: 0.7}, {f: B.spots, a: 1.0}, {f: B.shut + 6, a: 0.4}, {f: B.castle, a: 0.6}, {f: B.flap22, a: 0.4}, {f: B.pour, a: 0.8}, {f: B.wait, a: 0.6}, {f: B.gb, a: 0.5}];
export function camAt(f: number): Cam { return camFromKeys(KEYS, f, {kicks: KICKS, creep: 0}); }

// ---------- light ----------
const LIGHT_AT: Record<Sec, Light> = {
  lobby: {...LIGHTS.interior, hemi: 1.3},
  attic: {...LIGHTS.night, hemi: 1.15},
  net: {...LIGHTS.stage, hemi: 1.35, fogNear: 40, fogFar: 200},
  house: LIGHTS.golden,
};

// ---------- world animation ----------
let W: World | null = null;
const show = (m: THREE.Object3D, on: boolean) => { m.visible = on; };
const thermScale = (f: number) => 1 + 0.7 * E.smooth(ramp(f, B.therm21 + 6, B.therm21 + 24)) * (1 - E.smooth(ramp(f, B.protection + 12, B.protection + 26)));
const thermLift = (f: number) => 0.9 * E.smooth(ramp(f, LS(2) + 1, LS(2) + 16)) * (1 - E.smooth(ramp(f, B.tank2 - 4, B.tank2 + 8)));

/** the ONE red ring: a hand-drawn loop round the thermometer, drawn on "thermometer", gone after "protection" */
function ringGeo(center: THREE.Vector3, cam: Cam, rx: number, ry: number, p: number) {
  const fwd = new THREE.Vector3(cam.pos[0] - center.x, cam.pos[1] - center.y, cam.pos[2] - center.z).normalize();
  const right = new THREE.Vector3(0, 1, 0).cross(fwd).normalize(), up = fwd.clone().cross(right).normalize();
  const pts: THREE.Vector3[] = [], n = 48, a0 = 2.2, span = Math.PI * 2 * 1.08 * p;
  for (let i = 0; i <= n; i++) {
    const a = a0 + span * (i / n), w = 1 + 0.06 * Math.sin(a * 3 + 1) + 0.08 * (i / n);
    pts.push(center.clone().addScaledVector(right, Math.cos(a) * rx * w).addScaledVector(up, Math.sin(a) * ry * w).addScaledVector(fwd, 0.08));
  }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 64, 0.011, 6, false);
}
const packetsAt = (f: number): {p: V3; s: number}[] => {
  const out: {p: V3; s: number}[] = [];
  if (f >= B.sends - 6 && f < B.finland + 12) {                 // along the cable to the far computer
    for (let k = 0; k < 34; k++) {
      const t0 = B.sends - 4 + k * 1.6, u = (f - t0) / 46; if (u < 0 || u > 1) continue;
      out.push({p: NT(lerp(-10, 33, u), 0.35 + 0.25 * Math.sin(u * 20 + k) + 1.1 * u * u, -0.1 + 2.0 * E.in(u) * 0.6 + 0.2 * (k % 3 - 1)), s: 1 - 0.5 * ramp(u, 0.85, 1)});
    }
  }
  if (f >= B.strange && f < LE(17) + 4) {                       // the flood leaving the tank (lobby)
    for (let k = 0; k < 26; k++) {
      const t0 = B.strange + 6 + k * 1.8, u = (f - t0) / 46; if (u < 0 || u > 1) continue;
      const sx = ((k * 37) % 11 - 5) * 0.35;
      out.push({p: [THERM[0] + sx * u * 2.4, THERM[1] + 0.8 + 2.4 * u * (1 - 0.55 * u), THERM[2] + 2.8 * u], s: Math.min(1, u * 6) * (1 - 0.6 * ramp(u, 0.8, 1))});
    }
  }
  if (f >= B.sec18 && f < LE(18) + 2) {                         // the normal habit: tidy lanes the AI knows
    for (let k = 0; k < 30; k++) {
      const lane = k % 3, x = ((f * 0.07 + k * 0.9) % 14) - 10;
      out.push({p: NT(x, 0.5 + lane * 0.5, 1.1 - lane * 0.2 + 0.6), s: 0.8});
    }
  }
  if (f >= B.pour - 8 && f < B.pour + 96) {                     // the ending: a stream pours out of the tank
    for (let k = 0; k < 66; k++) {
      const t0 = B.pour - 6 + k * 1.2, u = (f - t0) / 58; if (u < 0 || u > 1) continue;
      const sx = ((k * 53) % 13 - 6) * 0.3, sz = ((k * 29) % 7 - 3) * 0.2;
      out.push({p: [TANK[0] + 0.1 * (k % 5 - 2) + sx * u * 1.6, 2.35 + 3.2 * u * (1 - 0.7 * u), TANK[2] + 0.2 + sz * 0.4 + 2.4 * u], s: Math.min(1, u * 8) * (1 - 0.8 * ramp(u, 0.85, 1))});
    }
  }
  return out;
};

function updateWorld(f: number) {
  const w = W as World, cam = camAt(f), camV = new THREE.Vector3(...cam.pos), sec = sectionAt(f);
  // ---- lobby ----
  w.fish.forEach((fi, k) => { const l = fishLocal(k, f); fi.position.set(...l.p); fi.rotation.set(0, l.yaw, l.roll); const tl = fi.getObjectByName('tail'); if (tl) tl.rotation.y = 0.5 * Math.sin(f * 0.5 + k); });
  w.bubbles.forEach((b, i) => { const ph = ((f * 0.011 + i * 0.173) % 1); b.position.set(-1.1 + (i * 0.27) % 2.2, 1.1 + ph * 1.0, 0.1 * Math.sin(i * 2 + f * 0.05)); b.scale.setScalar(0.6 + ph * 0.7); });
  w.lamps.forEach((l, i) => { l.material = Math.sin(f * 0.23 * (1 + (i % 4) * 0.13) + i * 1.7) > -0.1 ? w.lampOn : w.lampOff; });
  w.chandelier.rotation.z = 0.05 * Math.sin(f * 0.04); w.chandelier.rotation.x = 0.03 * Math.sin(f * 0.031);
  w.hookSign.rotation.z = 0.025 * Math.sin(f * 0.06);
  // hook: the list slides out of the thermometer (local to the tank group)
  const lt = ramp(f, 0, 44), lv = f < B.tank0 + 22;
  show(w.listCard, lv);
  w.listCard.position.set(lerp(1.0, 0.55, E.smooth(lt)), lerp(2.15, 2.85, E.smooth(lt)) + 0.04 * Math.sin(f * 0.12), lerp(0.3, 0.75, E.smooth(lt)));
  w.listCard.scale.setScalar(Math.max(0.001, lerp(0.25, 1, E.out(lt)) * (1 - E.in(ramp(f, B.tank0 + 8, B.tank0 + 22)))));
  w.listCard.rotation.set(0, -0.3 * (1 - lt) + 0.15 * Math.sin(f * 0.06), 0.1 * Math.sin(f * 0.1));
  // the thermometer: lifted and clipped in by the manager; wifi arcs; x-ray insides
  const sc = thermScale(f), xray = f >= B.therm21 + 10 && f < B.protection + 16;
  w.therm.position.set(1.0, 1.62 + thermLift(f), 0.3); w.therm.scale.setScalar(sc); w.therm.rotation.z = 0.2 * thermLift(f) * Math.sin(f * 0.3);
  show(w.cutaway, xray); show(w.thermCase, !xray);
  const wf = (f >= B.reports && f < B.internet + 24) || (f >= 0 && f < B.tank0 + 10) || xray || (f >= B.strange && f < B.tank17 + 10) || (f >= B.pour && f < B.pour + 70);
  w.wifi.forEach((a, i) => { (a.material as THREE.MeshBasicMaterial).opacity = wf ? Math.max(0, Math.sin(f * 0.22 - i * 1.1)) * 0.9 : 0; a.scale.setScalar(1 + 0.04 * Math.sin(f * 0.22 - i)); });
  w.lock.position.x = 0.0; w.lock.rotation.z = 0.18 * Math.sin(f * 0.35);
  w.vaultGleam.position.set(lerp(-1.5, 1.5, ((f * 0.013) % 1)), 0, 0.55);
  show(w.vaultGleam, true);
  // the firewall castle rises on "firewall", drops on the guard's line
  const cs = E.back(ramp(f, B.firewall - 2, B.firewall + 16)) * (1 - E.in(ramp(f, LS(4), LS(4) + 14)));
  w.castle.scale.setScalar(Math.max(0.001, cs)); w.torches.forEach((t, i) => t.scale.set(1, 0.8 + 0.4 * Math.sin(f * 0.4 + i * 2), 1));
  // the shark's cameo
  show(w.shark, f >= B.shark - 8 && f < B.faraway - 4);
  w.shark.position.set(lerp(-1.2, 1.2, E.smooth(ramp(f, B.shark - 8, B.tweet + 14))), 1.75 + 0.05 * Math.sin(f * 0.2), 0.05); w.shark.rotation.y = 0;
  // the desk monitor: green, then the red alert on "spots"
  w.secMon.material = f >= B.spots - 1 && f < B.sec18 ? (Math.floor(f / 4) % 2 ? w.secAlert : w.secOk) : w.secOk;
  // the guard's cup falls when he is startled
  const cup = w.cup, cd = f - (B.spots - 2);
  show(cup, cd >= 0 && f < B.sec18);
  if (cup.visible) { const t = cd / 30, y0 = 1.15, y = Math.max(0.07, y0 - 0.5 * 9.8 * t * t); cup.position.set(G1V[0] + 0.45 + 0.1 * t, y, G1V[2] + 0.5); cup.rotation.set(t * 5 * (y > 0.07 ? 1 : 0), 0, t * 3 * (y > 0.07 ? 1 : 0)); }
  // ---- attic ----
  w.rain.forEach((r, i) => { r.position.set(ATTIC[0] + 1.62 + (i % 9) * 0.095, ATTIC[1] + 2.55 - ((f * 0.085 + i * 0.37) % 1.35), ATTIC[2] - 3.0); });
  w.curtains.forEach((c, k) => { const pa = c.geometry.attributes.position, b0 = c.userData.base as Float32Array;
    for (let i = 0; i < pa.count; i++) { const x = b0[i * 3], y = b0[i * 3 + 1]; pa.setZ(i, Math.sin(f * 0.1 + x * 5 + y * 2 + k * 2) * 0.06); pa.setX(i, x + Math.sin(f * 0.08 + y * 2 + k) * 0.025); }
    pa.needsUpdate = true; });
  w.screens.forEach((s, i) => { (s.material as THREE.MeshBasicMaterial).color.setScalar(0.88 + 0.12 * Math.sin(f * 0.4 + i * 2) * Math.sin(f * 0.13)); });
  const dv = f >= B.weeks - 4 && f < B.slips + 20;
  show(w.dot, dv); w.dot.scale.setScalar(1 + 0.5 * Math.max(0, Math.sin(f * 0.3)) + (f >= B.therm8 - 4 && f < B.online ? 0.6 : 0));
  const fo = E.back(ramp(f, B.finds11 - 2, B.finds11 + 10)); show(w.folder, f >= B.finds11 - 2 && f < B.then12);
  w.folder.scale.setScalar(Math.max(0.001, fo)); w.folder.rotation.y = 0.12 * Math.sin(f * 0.05); w.folder.rotation.z = 0.04 * Math.sin(f * 0.09);
  const bp = E.smooth(ramp(f, B.then12 + 2, B.gb + 22)); show(w.barGroup, f >= B.then12 - 4 && f < B.then13 + 4);
  w.barFill.scale.x = Math.max(0.001, bp); w.barFill.position.x = -1.35 + 1.35 * bp;
  const so = ramp(f, B.one24 - 2, B.town); show(w.scroll, f >= B.one24 - 2);
  const face = w.scroll.getObjectByName('face') as THREE.Object3D; face.scale.y = Math.max(0.001, E.smooth(so)); face.position.y = -0.85 * face.scale.y;
  w.scroll.rotation.z = 0.03 * Math.sin(f * 0.08);
  show(w.cash, f >= B.total - 4 && f < B.no2 + 14);
  w.cash.children.forEach((c, i) => { const t0 = i < 4 ? B.no1 : B.no2, s2 = 1 - E.in(ramp(f, t0, t0 + 10)); c.scale.setScalar(Math.max(0.001, s2)); });
  // ---- network ----
  w.leds.forEach((l, i) => { l.material = Math.sin(f * 0.17 * (1 + (i % 5) * 0.2) + i * 2.3) > -0.3 ? w.ledOn : w.ledOff; });
  w.netCams.forEach((c, i) => { c.rotation.y = 0.9 * Math.sin(f * 0.06 + i * 1.3) + (f > B.then10 && f < B.cage + 20 ? 0.8 * Math.sin((f - B.then10) * 0.09) : 0); });
  w.doors.forEach((d, i) => { const t0 = B.inside + 6 + i * 12; d.rotation.y = -1.7 * E.out(ramp(f, t0, t0 + 18)); });
  w.robot.position.set(NET[0] - 6 + 0.5 * Math.sin(f * 0.03), 1.9 + 0.08 * Math.sin(f * 0.1), NET[2] - 0.6); w.robot.rotation.y = 0.5 * Math.sin(f * 0.04); w.robot.rotation.z = 0.05 * Math.sin(f * 0.07);
  w.scan.rotation.z = 0.5 * Math.sin(f * 0.09); w.scan.visible = f >= B.sec18 - 4 && f < LE(18) + 2;
  w.alertMon.material = f >= B.strange - 20 && f < B.casino19 + 4 && Math.floor(f / 5) % 2 === 0 ? w.alertOn : w.alertOff;
  w.pines.forEach((p, i) => { p.rotation.z = 0.04 * Math.sin(f * 0.07 + i); });
  // packets
  const pk = packetsAt(f), used = new Set<number>();
  w.packets.forEach((m) => { m.visible = false; });
  pk.forEach((q, i) => { const m = w.packets[i % w.packets.length]; if (used.has(i % w.packets.length)) return; used.add(i % w.packets.length); m.visible = true; m.position.set(...q.p); m.scale.setScalar(Math.max(0.001, q.s)); m.rotation.set(f * 0.1 + i, f * 0.07, 0); });
  // ---- house ----
  w.houseGroup.scale.setScalar(Math.max(0.001, f < B.yousee20 - 2 ? 0.001 : E.back(ramp(f, B.yousee20, B.yousee20 + 16)) * 1 + 0.0));
  w.flap.rotation.x = 0.9 * Math.sin(ramp(f, B.flap22 - 6, B.flap22 + 16) * Math.PI);
  w.houseSigns[1].scale.setScalar(1 + 0.06 * Math.sin(f * 0.2));
  w.leaves.forEach((l, i) => { const ph = ((f * 0.012 + i * 0.137) % 1); l.position.set(HOUSE[0] - 7 + ((f * 0.02 + i * 1.3) % 14), HOUSE[1] + 4.5 - ph * 4.3, HOUSE[2] + 3 + (i % 5) * 1.1 + Math.sin(f * 0.05 + i)); l.rotation.set(f * 0.07 + i, f * 0.05, i); });
  // ---- the red ring on the thermometer ----
  const rOn = f >= B.therm21 + 1 && f < B.protection + 16;
  show(w.ring, rOn);
  if (rOn) {
    const p = clamp((f - (B.therm21 + 1)) / 10), fade = 1 - ramp(f, B.protection + 4, B.protection + 16);
    const c = new THREE.Vector3(THERM[0], THERM[1], THERM[2] + 0.02);
    w.ring.geometry.dispose(); w.ring.geometry = ringGeo(c, cam, 0.27 * sc, 0.5 * sc, p);
    (w.ring.material as THREE.MeshBasicMaterial).opacity = fade; void camV; void ACCENT;
  }
  void sec;
}

// ---------- actors ----------
type Ex = Pose['expr'];
const clap = (f: number, a: number, b: number) => (f >= a && f < b && Math.floor(f / 6) % 2 === 0);
function lobbyActors(f: number): Actor[] {
  const out: Actor[] = [];
  // the manager
  const mEx = at<Ex>([[0, 'smug'], [B.casino1 - 6, 'grin'], [B.buys, 'smug'], [B.brags - 4, 'smug'], [B.shark, 'laugh'], [B.tweet + 6, 'laugh'], [B.wait, 'worried'], [B.nobody - 2, 'smug'], [B.casino19, 'think'], [B.forgot, 'shock'], [B.gb25, 'shock']], f);
  const lifting = f >= LS(2) - 4 && f < B.tank2 + 10;
  out.push(actor('manager', MGR, {expr: mEx, armR: f >= LS(1) && f < LE(1) ? 'point' : f >= B.brags - 2 && f < B.ourfish + 20 ? 'point' : f >= B.tweet - 4 && f < LE(6) ? 'cross' : 'hang',
    armL: lifting ? 'up' : f >= B.brags - 2 && f < LE(4) ? 'hip' : f >= B.tweet - 4 && f < LE(6) ? 'cross' : 'hold',
    talk: (f >= B.ourfish - 8 && f < LE(4)) ? talk(f, B.ourfish - 8, LE(4)) : 0, look: f >= B.casino19 ? 0.6 : -0.2,
    lean: f >= B.tweet - 4 && f < LE(6) ? 8 * Math.sin(f * 0.5) : f >= B.forgot && f < LE(19) ? 4 : 0, squash: f >= B.tweet && f < LE(6) ? 0.03 * Math.sin(f * 0.8) : 0}, f, 1));
  // the guard who grins (and leans on the tank), the other one at the vault
  const g1 = g1Pos(f), g1w = f >= 520 && f < 575 ? walk(f, 520, 2.2, 0.55, E.smooth(ramp(f, 520, 575)) * Math.hypot(G1T[0] - G1V[0], G1T[2] - G1V[2])).phase : -1;
  const g1Ex = at<Ex>([[0, 'bored'], [B.guard5, 'sly'], [B.who - 2, 'laugh'], [B.gold + 14, 'smug'], [B.wait, 'shock'], [B.never - 2, 'bored'], [B.spots - 4, 'shock'], [B.casino19, 'worried']], f);
  const coffee = f >= B.only - 2 && f < B.spots - 2;
  out.push(actor('guard', g1, {expr: g1Ex, walk: g1w, armR: coffee ? 'hold' : f >= B.grins && f < B.wait ? 'hip' : f >= B.spots - 2 && f < B.spots + 40 ? 'up' : 'hang', armL: f >= B.armed && f < B.manager ? 'cross' : f >= B.spots - 2 && f < B.spots + 40 ? 'up' : 'hang',
    props: coffee ? ['cup'] : [], talk: f >= B.who - 2 && f < LE(5) ? talk(f, B.who - 2, LE(5)) : 0, look: f >= B.vault16 - 30 && f < B.casino19 ? -0.6 : 0.2, lean: f >= B.grins && f < B.wait ? -7 : 0}, f, 2, {s: GS, flip: g1[0] === G1T[0] ? false : false}));
  const g2Ex = at<Ex>([[0, 'bored'], [B.guards16, 'deadpan'], [B.spots, 'shock'], [B.casino19, 'bored']], f);
  out.push(actor('guard', G2V, {expr: g2Ex, armL: 'hang', armR: f >= B.armed && f < B.manager ? 'cross' : 'hang', look: f >= B.vault16 - 30 ? -0.7 : 0.3}, f, 3, {s: GS, flip: true}));
  // the old woman with the sparkly handbag
  const gEx = at<Ex>([[0, 'smile'], [B.casino1, 'grin'], [B.tank2 - 6, 'think'], [B.who, 'laugh'], [B.laughs, 'grin'], [B.careful - 2, 'smug'], [B.tweet + 4, 'laugh'], [B.wait, 'shock'], [B.nobody, 'smile']], f);
  out.push(actor('guest', GST, {expr: gEx, propsL: ['bag'], armL: f >= B.guest6 && f < LE(6) ? 'wave' : f >= B.wait && f < B.never ? 'hold' : 'hang',
    armR: clap(f, LS(1), LE(1)) || clap(f, B.who, B.laughs) ? 'hold' : f >= B.wait && f < B.never - 4 ? 'point' : f >= B.tank2 - 6 && f < B.guards16 - 200 ? 'hip' : 'hang',
    talk: f >= B.careful - 2 && f < LE(6) ? talk(f, B.careful - 2, LE(6)) : 0, look: f >= B.tank2 - 6 && f < LS(3) ? -0.7 : 0.3, lean: f >= B.tank2 - 6 && f < LS(3) ? -8 : f >= B.laughs && f < B.careful ? 6 * Math.sin(f * 0.4) : 0}, f, 4));
  // extras: guests wander through the lobby, laugh and clap
  const e1 = pingPong([-6.8, 0, -1.0], [-5.2, 0, -1.8], f, 0.5, 20), e2 = pingPong([-6.4, 0, 1.4], [-5.0, 0, 0.4], f, 0.5, 70), e3 = pingPong([-5.4, 0, -3.4], [-2.8, 0, -4.2], f, 0.5, 10);
  const ex2 = at<Ex>([[0, 'smile'], [B.who, 'laugh'], [B.laughs + 4, 'grin'], [B.wait, 'shock'], [B.nobody, 'smile']], f);
  out.push(actor('guest2', e1.p, {expr: ex2, walk: f >= B.wait && f < B.never ? -1 : e1.w, armL: clap(f, LS(1), LE(1)) ? 'hold' : 'hang', armR: clap(f, LS(1), LE(1)) ? 'hold' : 'hang', look: 0.4}, f, 5, {flip: e1.flip}));
  out.push(actor('guest3', e2.p, {expr: ex2, walk: e2.w, armL: 'hang', armR: clap(f, LS(1), LE(1)) ? 'hold' : 'hang', look: -0.4}, f, 6, {flip: e2.flip}));
  out.push(actor('guest2', e3.p, {expr: 'smile', walk: e3.w, armR: 'hold', look: 0.3}, f, 7, {flip: e3.flip}));
  return out;
}
function atticActors(f: number): Actor[] {
  const gone = f >= B.through + 6 && f < B.then11 - 2, slipT = f >= B.then11 - 2 ? 0 : E.smooth(ramp(f, B.slips - 6, B.through + 6));
  if (gone) return [];
  const into = lerp3(HK, AT(-1.9, 0.9, -2.2), slipT);
  const ex = at<Ex>([[0, 'smile'], [B.hears - 2, 'think'], [B.joke, 'smug'], [B.calm, 'smug'], [B.weeks, 'smile'], [B.finds, 'grin'], [B.night, 'sly'], [B.then11, 'grin'], [B.then12, 'smug'], [B.gb + 10, 'grin'],
    [B.never, 'smile'], [B.chip, 'smug'], [B.total, 'grin'], [B.richest, 'grin']], f);
  const sip = f >= B.faraway && f < B.weeks - 6;
  const arm = f >= B.hacker8 && f < B.slips ? 'point' : f >= B.never && f < B.never + 60 ? 'cross' : f >= B.then11 - 2 && f < B.then12 ? 'point' : f >= B.total ? 'hip' : 'hang';
  return [actor('hacker', into, {expr: ex, armL: arm === 'point' ? 'point' : arm === 'cross' ? 'cross' : arm === 'hip' ? 'hip' : 'hang', armR: sip ? 'mouth' : f >= B.touches ? 'hang' : 'hold', props: sip ? ['cup'] : [],
    look: -0.6, lean: f >= B.never && f < B.never + 70 ? 10 : 0}, f, 8, {s: lerp(1, 0.2, slipT), alpha: 1 - 0.7 * slipT})];
}
function netActors(f: number): Actor[] {
  const out: Actor[] = [];
  const pop = E.back(ramp(f, B.through + 8, B.into + 6));
  if (f < B.then13 + 8 && f >= B.through + 6) {
    const ex = at<Ex>([[0, 'think'], [B.network, 'sly'], [B.then10, 'smug'], [B.cameras, 'sly'], [B.cage + 10, 'smile']], f);
    out.push(actor('hacker', hnPos(f), {expr: ex, walk: hnWalk(f), armL: 'hang', armR: f >= B.cameras && f < B.cameras + 40 ? 'hip' : 'hang', look: 0.5}, f, 8, {s: HN_S * Math.max(0.05, pop)}));
  }
  return out;
}
function houseActors(f: number): Actor[] {
  const cp = catPos(f), tail = Math.sin(f * 0.12), wlk = catWalking(f);
  const into = ramp(f, B.flap22 + 2, B.flap22 + 16);
  return [catActor(cp, {tail: wlk >= 0 ? 0.3 * Math.sin(f * 0.3) : tail, blink: blinkAt(f, 9), look: wlk >= 0 ? 0 : 0.8 * Math.sin(f * 0.04), walk: wlk}, f, CAT_S * (1 - 0.35 * into), {alpha: 1 - E.in(into)})];
}
void drawToon;

// ---------- the Short ----------
const lensFor = (c: Cam): {focus: number; cinf: number} => {
  const d = Math.hypot(c.pos[0] - c.look[0], c.pos[1] - c.look[1], c.pos[2] - c.look[2]);
  return {focus: d, cinf: c.fov <= 34 ? 12 : c.fov <= 41 ? 7 : 0};
};
function actorsAt(f: number): Actor[] {
  const sec = sectionAt(f);
  return sec === 'lobby' ? lobbyActors(f) : sec === 'attic' ? atticActors(f) : sec === 'net' ? netActors(f) : houseActors(f);
}
/** heads on screen at f (world centre + radius): film/scripts/toon_faces.mjs checks captions and edges with it */
export function heads(f: number): Head[] {
  HEADS = []; actorsAt(f); return HEADS;
}
export const PURIFIERFREE = {
  build: (e: Parameters<typeof buildWorld>[0]) => { W = buildWorld(e); return updateWorld; },
  frame: (f: number): FrameState => {
    const cam = camAt(f), sec = sectionAt(f);
    HEADS = [];
    const cen: Record<Sec, V3> = {lobby: [0, 1, -1], attic: AT(0, 1, -1.5), net: cam.look, house: HS(0, 1, 3)};
    return {cam, light: LIGHT_AT[sec], dof: lensFor(cam), actors: actorsAt(f), shadowAt: cen[sec]};
  },
};
void LOBBY; void THREE;