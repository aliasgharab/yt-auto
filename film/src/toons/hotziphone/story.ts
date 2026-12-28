// "hotziphone": a seventeen-year-old unlocks the iPhone with a soldering iron and trades it for a sports car.
// Every beat is timed from the narration's word timings (public/voice/hotziphone.words.json): actions land
// 0-3 frames before their word, so a re-voiced script re-flows the whole Short.
//
// ACTION TIMELINE (word -> story action | reactor | FX | living background | foreground parallax | camera)
//  0 "one rule: one carrier ... swapped one for a sports car" -> blue 350Z skids in under the ONE CARRIER ONLY sign, George throws a phone that lands on the hood | three shoppers gasp, arms up | tyre smoke, $599 tag swings | pigeons, traffic, flag, line shuffles | sign posts + lamp post near lens | wide -> push_in -> hood macro -> crowd -> two-shot
//  1 "In 2007 an iPhone cost $500-600" -> shopper hands a fistful of cash across the table, bills flutter | clerk counts, eyes widen | bills | traffic, pigeons | table edge | pull_back_reveal from the cash
//  2 "people camp outside stores for days" -> sleeping bags unroll along the pavement | kid in a scarf yawns | bags | pigeons, traffic | bags near lens | tilt_up_reveal bag -> yawn
//  3 "only worked on one network ... Dead weight" -> locked phone, SIM tossed bounces off it, phone falls flat | owner slumps | sim | traffic | table | push_in macro
//  4 "typical forum jokes: Unlock it? With a screwdriver?" -> beard points at the laptop and laughs | glasses snickers | forum posts scroll | fan, clock, smoke, window clouds | bench edge | orbit
//  5 "It's a phone, not a lock-picking set / Call us when it's a brick" -> glasses waves his phone | beard slaps his knee | - | fan, smoke | laptop | foreground wipe feel via orbit
//  6 "The teenager is George Hotz. He stays calm" -> goggles drop, he lifts the iron, name tag pops | calm brows | tag | smoke, clock | iron | push_in
//  7 "Weeks go by. About 500 hours" -> calendar pages flip, pizza boxes pile up | George bends over the board | pages | clock, smoke | calendar | moving dissolve
//  8 "500 hours equals 20 days of nonstop work" -> clock above his head spins | he keeps soldering | clock, smoke | fan | bench | speed whip
//  9 "forum voices keep laughing: Five hundred hours? Get a hobby" -> beard types a jab | glasses shakes his head | scrolling posts | fan | laptop | push_in
// 10 "solders tiny wires onto the baseband chip" -> iron touches the chip, smoke thread | George squints | smoke, glow | fan | board | macro -> pull_back_reveal
// 11 "the phone accepts a different carrier's card" -> SIM slides in, screen lights with bars, star | George raises one brow | star | fan | bench | push_in
// 12 "Wait, a teenager with a soldering iron beat a giant company?" -> glasses stares, mouth open | beard drops his cup | cup | fan | bench | HARD CUT
// 13 "Then he posts a video. It goes viral, a CEO notices" -> view counter spins up, CEO leans to the screen | CEO's eyes widen | counter | ceiling fan, blinds | monitor | foreground wipe, push_in
// 14 "CEO of Certicell offers a trade. Not cash. Something with wheels" -> CEO jingles keys, points out the window at the blue car | George stares | glint | fan, blinds | desk | tilt_up_reveal
// 15 "One unlocked iPhone for a Nissan 350Z, plus 3 iPhones" -> boxes drop and stack next to phone and keys, handshake | CEO grins, staff cheer | boxes | fan | desk | orbit
// 16 "company gets a phone that works on any network. Years later he cracks the PS3" -> console cracks, spark | beard facepalms | spark | fan | pedestal | speed whip
// 17 "You see, an iPhone has two brains. One runs the apps" -> x-ray dive into the phone, back cover lifts, chip A icons light up | - | icons | data pulses, LEDs | chips | xray_dive
// 18 "The other, the baseband chip, talks to the carrier and guards the lock" -> chip B glows, red ring, tower beam | crowd waits | ring, beam | pulses | tower | push_in
// 19 "like a bouncer with a guest list. His wires let him talk to the bouncer" -> bouncer checks the list, wire plugs into his earpiece | crowd waits at the rope | wire | pulses | rope | xray_dive
// 20 "Change the list, and the bouncer waves everyone in" -> name crossed out, ANY written, crowd rushes in | crowd cheers | list | pulses | rope | follow_object
// 21 "A sign reading ONE CARRIER ONLY snaps in half across the hood of a sports car" -> sign falls and snaps over the hood | shoppers and George react | dust | traffic, pigeons | posts | pull_back_reveal, clean held punchline
import * as THREE from 'three';
import {Actor, FrameState, Light} from '../../toon/engine';
import {Arm, arm, drawToon, Outfit, Pose, poseKey} from '../../toon/cast';
import {aim, at, blinkAt, Cam, camFromKeys, CamKey, clamp, E, EaseName, idle, lerp, lerp3, ramp, talk, V3, walk} from '../../toon/motion';
import {LIGHTS} from '../../toon/lights';
import {add3, BENCH_TOP, BR, buildWorld, CAR_STOP, CAR_Z, CHIP_B, CW, DESK_TOP, DOOR, LAPTOP, OF, SF, SIDEWALK, SIGN_X, SIGN_Y, SIGN_Z, TABLE, World} from './world';
import wordsJson from '../../../public/voice/hotziphone.words.json';
import voiceJson from '../../../public/voice/hotziphone.json';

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
const GEORGE: Outfit = {shirt: '#f08a24', hood: '#d9701a', pants: '#3a3a52', hair: 'tuft', hairCol: '#17141c', goggles: '#7ab8e8', size: 'teen'};
const CAST: Record<string, Outfit> = {
  george: GEORGE,
  georgeG: {...GEORGE, goggleDown: true},
  mocker: {shirt: '#4f8f4a', shirt2: '#2e5f2f', pattern: 'stripes', pants: '#4a4a5c', beard: '#6a4428', moustache: true, bushy: true, hair: 'side', hairCol: '#6a4428', size: 'big'},
  mocker2: {shirt: '#8a55d6', pants: '#3a3a52', glasses: true, slim: true, hair: 'curly', hairCol: '#2d2018'},
  ceo: {shirt: '#24366b', shirt2: '#f4f6fa', pattern: 'cardigan', pants: '#24366b', tie: '#d63a3a', hair: 'comb', hairCol: '#c9ccd6'},
  bouncer: {shirt: '#17171c', shirt2: '#f4f6fa', pattern: 'cardigan', pants: '#17171c', shades: '#f2c200', tie: '#e8e8ee', size: 'big'},
  clerk: {shirt: '#3d7bd9', shirt2: '#fff4d0', pattern: 'vest', pants: '#2f2c38', lanyard: '#ffe14d', hair: 'side', hairCol: '#4a3326'},
  cA: {shirt: '#c0392b', hood: '#7a2a24', pants: '#3a3a48', hat: 'beanie', hatCol: '#f0b93a'},
  cB: {shirt: '#2f8f9a', hood: '#e9b44c', pants: '#4a4a5c', hair: 'curly', hairCol: '#8a4a2a'},
  cC: {shirt: '#7a4fc2', shirt2: '#f4ecd8', pattern: 'stripes', pants: '#2f2c38', hat: 'cap', hatCol: '#3d7be8'},
  cD: {shirt: '#e86aa0', hood: '#d93a5a', pants: '#3a3a48', hat: 'beanie', hatCol: '#7cc47a', size: 'kid'},
  cE: {shirt: '#6ab07a', pants: '#5c5a66', hat: 'flat', hatCol: '#8a5a3a', moustache: true, hairCol: '#3a2a20', size: 'big'},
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
// Actors fade, never pop (TOON.md CHARACTERS): a face that would be cut by the frame edge, sit under a caption or fill the
// frame fades by its badness averaged over +-8 frames (same tests as scripts/toon_faces.mjs), and leaves the head list once it is gone.
const PC = new THREE.PerspectiveCamera(40, 1080 / 1920, 0.05, 2500);
const CAPS = (() => {
  const out: {text: string; f0: number}[] = [];
  const cl = (s: string) => s.replace(/^"|"$/g, '');
  for (let i = 0; i < WORDS.length; i++) {
    const a = cl(WORDS[i].w), b = WORDS[i + 1] ? cl(WORDS[i + 1].w) : undefined;
    if (b && !/[.,!?]$/.test(a) && (a.length <= 4 || b.length <= 3) && (a + b).length <= 12) { out.push({text: `${a} ${b}`, f0: WORDS[i].f}); i++; } else out.push({text: a, f0: WORDS[i].f});
  }
  return out;
})();
const capAt = (f: number) => { const i = CAPS.findIndex((c, k) => f >= c.f0 && (k === CAPS.length - 1 || f < CAPS[k + 1].f0)); return i < 0 ? null : CAPS[i].text.replace(/[.,!?]+$/g, ''); };
const badAt = (p: V3, r: number, f: number, moving: boolean): number => {
  const c = camAt(clamp(f, 0, DURATION - 1));
  PC.position.set(...c.pos); PC.up.set(0, 1, 0); PC.lookAt(...c.look); PC.rotateZ((c.roll * Math.PI) / 180); PC.fov = c.fov; PC.updateProjectionMatrix(); PC.updateMatrixWorld();
  const P3 = new THREE.Vector3(...p);
  if (P3.clone().sub(PC.position).dot(new THREE.Vector3(0, 0, -1).applyQuaternion(PC.quaternion)) < 0.1) return 0;
  const up = new THREE.Vector3(0, 1, 0).applyQuaternion(PC.quaternion), right = new THREE.Vector3(1, 0, 0).applyQuaternion(PC.quaternion);
  const s = P3.clone().project(PC), x = (s.x + 1) / 2 * 1080, y = (1 - s.y) / 2 * 1920;
  const e = P3.clone().addScaledVector(right, r).project(PC), rr = Math.abs((e.x + 1) / 2 * 1080 - x);
  const e2 = P3.clone().addScaledVector(up, r).project(PC), rv = Math.abs((1 - e2.y) / 2 * 1920 - y);
  if (x + rr < 0 || x - rr > 1080 || y + rv < 0 || y - rv > 1920) return 0;
  const cap = capAt(clamp(f, 0, DURATION - 1)), capW = cap ? Math.min(1080 - 144, cap.length * 54 + 40) : 0;
  if (cap && y + rv * 0.85 > 1240 && y - rv * 0.85 < 1362 && Math.abs(x - 540) < capW / 2 + rr * 0.8) return 1;
  const outside = Math.max(0, rr - x, x + rr - 1080, rv - y, y + rv - 1920);
  if (outside > 0.15 * rr && rr < 300 && rr > 45 && !moving) return 1;
  if (2 * rr > 0.6 * 1080) return 1;
  return 0;
};
const fadeOf = (p: V3, r: number, f: number, moving: boolean): number => {
  let sum = 0;
  for (let k = -8; k <= 8; k += 2) sum += badAt(p, r, f + k, moving);
  const m = sum / 9, t = clamp((m - 0.2) / 0.5);
  return 1 - t * t * (3 - 2 * t);
};
const actor = (id: string, p: V3, pose: Pose, f: number, seed: number, extra: Partial<Actor> = {}): Actor => {
  const i = idle(f, seed);
  const ps: Pose = {blink: blinkAt(f, seed), headTilt: i.headTilt, bob: i.bob, ...pose, lean: (pose.lean ?? 0) + i.tilt};
  const h = headOf(CAST[id].size), hp: V3 = [p[0] + i.sway, p[1] + h.dy + (ps.bob ?? 0) * 2.25, p[2]], moving = (ps.walk ?? -1) >= 0;
  const al = (extra.alpha ?? 1) * fadeOf(hp, h.r, f, moving);
  if (al > 0.5) HEADS.push({id, p: hp, r: h.r, moving});
  return {key: poseKey(id, ps), draw: (g) => drawToon(g, CAST[id], ps), x: p[0] + i.sway, y: p[1], z: p[2], ...extra, alpha: al};
};
const arms = (f: number, L: [number, Arm][], R: [number, Arm][]): Partial<Pose> => ({...arm('L', L, f), ...arm('R', R, f)});
const headAt = (p: V3, id: string): V3 => [p[0], p[1] + headOf(CAST[id].size).dy, p[2]];

// ---------- places ----------
const GEO_SF: V3 = [-1.2, SIDEWALK, 1.9];
const SHOP: V3[] = [[0.0, SIDEWALK, 2.4], [0.95, SIDEWALK, 1.8], [1.9, SIDEWALK, 2.3]];
const CLERK: V3 = [3.5, SIDEWALK, 0.05], OWNER: V3 = [4.95, SIDEWALK, 1.55];
const LINE = (i: number): V3 => [7.0 + 2.1 * i, SIDEWALK, 0.45];
const LINE_CAST = ['cA', 'cD', 'cB', 'cC', 'cE', 'cA', 'cB'];
const GEO_BR = add3(BR, -0.7, 0, -4.1), BEARD_BR = add3(BR, 2.7, 0, -1.6), GLASS_BR = add3(BR, 3.75, 0, -1.9);
const CEO_OF = add3(OF, 1.95, 0, -3.2), GEO_OF = add3(OF, 1.0, 0, -2.1), BEARD_OF = add3(OF, 3.9, 0, -0.9);
const STAFF: V3[] = [add3(OF, -2.5, 0, -2.0), add3(OF, -3.5, 0, -1.2)];
const BOUNCER = add3(CW, 11.2, 0, -7.2);
const CROWD_CW = (i: number): V3 => add3(CW, DOOR[0] - CW[0] - 1.6 + (i % 3) * 1.5 - Math.floor(i / 3) * 0.7, 0, DOOR[2] - CW[2] + 2.9 + Math.floor(i / 3) * 1.3);
void SF; void LAPTOP;

// ---------- the beats ----------
const C1 = LS(4), C2 = cue(13, 'it') - 5, C3 = cue(17, 'you') + 4, C4 = LS(21), HARD = cue(12, 'wait');
const WIPES = [{cut: C1, mat: 'store'}, {cut: C2, mat: 'paper'}, {cut: C3, mat: 'screen'}, {cut: C4, mat: 'store'}] as const;
export const B = {
  skid: 22, throw0: 34, land: 72, then0: cue(0, 'then'), swapped: cue(0, 'swapped'), sports: cue(0, 'sports'),
  cost: cue(1, 'cost'), money: cue(1, '$500'), camp: cue(2, 'camp'), outside: cue(2, 'outside'), days: cue(2, 'days'),
  network: cue(3, 'network'), another: cue(3, 'another'), card: cue(3, 'card'), dead: cue(3, 'dead'),
  good: cue(4, 'good'), forum: cue(4, 'forum'), unlock: cue(4, 'unlock'), screwdriver: cue(4, 'screwdriver'), kid: cue(4, 'kid'),
  phone5: cue(5, 'phone'), set5: cue(5, 'set'), call: cue(5, 'call'), brick: cue(5, 'brick'),
  teen: cue(6, 'teenager'), george: cue(6, 'george'), stays: cue(6, 'stays'), calm: cue(6, 'calm'), keeps: cue(6, 'keeps'),
  weeks: cue(7, 'weeks'), hours7: cue(7, '500'), hours8: cue(8, '500'), equals: cue(8, 'equals'), nonstop: cue(8, 'nonstop'), breaks: cue(8, 'breaks'),
  typical: cue(9, 'typical'), five: cue(9, 'five'), hobby: cue(9, 'hobby'),
  solders: cue(10, 'solders'), wires: cue(10, 'wires'), baseband: cue(10, 'baseband'), carrier10: cue(10, 'carrier'),
  and11: cue(11, 'and'), accepts: cue(11, 'accepts'), card11: cue(11, 'card'),
  iron: cue(12, 'iron'), beat: cue(12, 'beat'), giant: cue(12, 'giant'),
  posts: cue(13, 'posts'), viral: cue(13, 'viral'), ceo13: cue(13, 'ceo'), notices: cue(13, 'notices'),
  ceo14: cue(14, 'ceo'), offers: cue(14, 'offers'), cash: cue(14, 'cash'), wheels: cue(14, 'wheels'),
  one15: cue(15, 'one'), nissan: cue(15, 'nissan'), plus: cue(15, 'plus'),
  gets: cue(16, 'gets'), any: cue(16, 'any'), years: cue(16, 'years'), cracks: cue(16, 'cracks'), three: cue(16, 'three'),
  you: cue(17, 'you'), brains: cue(17, 'brains'), apps: cue(17, 'apps'),
  baseband18: cue(18, 'baseband'), talks: cue(18, 'talks'), guards: cue(18, 'guards'),
  bouncer: cue(19, 'bouncer'), guest: cue(19, 'guest'), wires19: cue(19, 'wires'), direct: cue(19, 'directly'),
  change: cue(20, 'change'), list20: cue(20, 'list'), waves: cue(20, 'waves'), everyone: cue(20, 'everyone'),
  sign: cue(21, 'sign'), one21: cue(21, 'one'), only: cue(21, 'only'), snaps: cue(21, 'snaps'), half: cue(21, 'half'), hood: cue(21, 'hood'),
  lower: cue(6, 'calm') - 2,
};

// ---------- camera ----------
type Shot = {f: number; pos: V3; look: V3; fov: number; roll?: number; move?: number; ease?: EaseName; path?: V3[]; cut?: boolean;
  drift?: {pos?: V3; look?: V3; fov?: number; roll?: number; orbit?: number}};
const orbitAbout = (pos: V3, look: V3, deg: number): V3 => {
  const a = (deg * Math.PI) / 180, x = pos[0] - look[0], z = pos[2] - look[2];
  return [look[0] + x * Math.cos(a) + z * Math.sin(a), pos[1], look[2] - x * Math.sin(a) + z * Math.cos(a)];
};
const plus3 = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
/** a framing by intent for a point of interest (macro, prop): camera at look + off */
const mac = (look: V3, off: V3, fov: number, roll = 0) => ({pos: plus3(look, off), look, fov, roll});
const H = (p: V3, id: string) => headAt(p, id);
const GE = H(GEO_SF, 'george'), GB = H(GEO_BR, 'george'), GO = H(GEO_OF, 'george'), BEARD = H(BEARD_BR, 'mocker'), GLASS = H(GLASS_BR, 'mocker2');
const CEO = H(CEO_OF, 'ceo'), BEARDO = H(BEARD_OF, 'mocker'), BNC = H(BOUNCER, 'bouncer'), KID = H(LINE(1), 'cD'), CLK = H(CLERK, 'clerk'), OWN = H(OWNER, 'cB');
const SHOPH = H(SHOP[1], 'cB');
const SCREEN = add3(BR, 1.5, BENCH_TOP + 0.5, -3.2), BOARDP = add3(BR, -0.5, BENCH_TOP + 0.08, -2.95), BEDPH = add3(BR, 0.55, BENCH_TOP + 0.4, -3.15);
const MONITOR = add3(OF, 0.55, DESK_TOP + 0.45, -3.4), OFDESK = add3(OF, 0.0, DESK_TOP + 0.1, -3.2), PS3P = add3(OF, 3.0, 1.1, -2.0);
const CHIPAF = add3(CW, -8, 2.4, -8), CHIPBF = add3(CW, 8, 2.4, -8);
const SHOTS: Shot[] = [
  // ---- the hook (SF): the car skids in under the sign, $599 tag swings, shoppers gasp
  {f: 0, ...aim([-2.7, 1.5, 1.9], {R: 56, Y: 900, fov: 44, az: 12, el: 5, roll: -3}), move: 0, drift: {pos: [0.15, 0, -0.5]}},
  {f: 26, ...aim(GE, {X: 620, Y: 800, R: 160, fov: 38, az: -14, el: 2, roll: 2}), move: 10, drift: {pos: [0.05, 0, -0.15]}},
  {f: 56, ...mac([-5.6, 1.25, 1.7], [1.0, 0.7, 3.2], 40, 3), move: 10, drift: {pos: [-0.1, 0, -0.2], roll: -2}},
  {f: B.then0 - 3, ...aim(SHOPH, {X: 540, Y: 860, R: 78, fov: 42, az: -8, el: 4, roll: -2}), move: 11, drift: {pos: [0.1, 0, -0.2], roll: 2}},
  {f: B.swapped - 4, ...aim(GE, {X: 700, Y: 870, R: 108, fov: 40, az: 26, el: 4, roll: -3}), move: 12, drift: {pos: [-0.1, 0.02, -0.15], roll: 3}},
  {f: B.sports - 4, ...mac([-4.4, 1.0, 1.7], [3.4, 0.7, 3.9], 38, 3), move: 12, drift: {orbit: 14, pos: [0, 0, -0.1]}},
  // ---- 2007: cash at the table (pull_back_reveal from the bills)
  {f: LS(1), ...mac([3.2, 1.35, 1.0], [0.5, 0.3, 1.8], 34, -3), move: 12, drift: {pos: [0.05, 0, 0.15]}},
  {f: B.cost - 6, ...aim(CLK, {X: 500, Y: 830, R: 100, fov: 42, az: -14, el: 3, roll: 2}), move: 16, drift: {pos: [0.1, 0, -0.2], roll: -2}},
  {f: B.money - 4, ...aim(CLK, {X: 560, Y: 780, R: 195, fov: 38, az: 12, el: 0, roll: -2}), move: 11, drift: {pos: [0.05, 0, -0.12]}},
  // ---- the line (tilt_up_reveal from the bags to the yawning kid)
  {f: LS(2), ...mac([8.1, 0.3, 1.55], [1.4, 0.45, 2.4], 40, 4), move: 12, drift: {pos: [-0.1, 0.1, -0.1]}},
  {f: B.camp + 4, ...aim(KID, {X: 560, Y: 820, R: 150, r: 0.2, fov: 40, az: -10, el: -2, roll: -3}), move: 14, drift: {pos: [0.05, 0, -0.15], roll: 2}},
  {f: B.days - 6, ...aim([10.9, 1.3, 0.45], {Y: 900, R: 52, fov: 46, az: -10, el: 6, roll: 2}), move: 13, drift: {pos: [0.2, 0, -0.3], roll: -2}},
  // ---- one network: the locked phone, the SIM, dead weight
  {f: LS(3), ...mac([3.45, 1.4, 1.05], [0.5, 0.1, 2.0], 34, 3), move: 12, drift: {pos: [-0.05, 0, -0.2]}},
  {f: B.another - 4, ...aim(OWN, {X: 520, Y: 800, R: 125, fov: 40, az: -22, el: 2, roll: -3}), move: 11, drift: {pos: [0.1, 0, -0.15], roll: 2}},
  {f: B.dead - 5, ...mac([3.5, 0.95, 1.05], [0.9, 0.5, 2.1], 36, -3), move: 10, drift: {pos: [0.05, 0, -0.1]}},
  // ---- BR: the forum (cut 1 under the store wipe)
  {f: C1, cut: true, ...aim(BEARD, {X: 450, Y: 860, R: 112, fov: 42, az: -26, el: 3, roll: 2}), move: 0, drift: {orbit: 12, pos: [0, 0, -0.2]}},
  {f: B.unlock - 4, ...aim(BEARD, {X: 560, Y: 780, R: 195, fov: 38, az: 20, el: 0, roll: -3}), move: 11, drift: {pos: [0.05, 0, -0.1]}},
  {f: LS(5), ...aim(GLASS, {X: 520, Y: 800, R: 172, fov: 38, az: -18, el: 2, roll: 3}), move: 11, drift: {orbit: -10, pos: [0, 0, -0.1]}},
  {f: B.call - 4, ...aim(BEARD, {X: 540, Y: 820, R: 150, fov: 40, az: -34, el: 2, roll: -3}), move: 10, drift: {pos: [0.05, 0, -0.12], roll: 2}},
  // ---- George (push_in), the goggles, the iron
  {f: LS(6), ...aim(GB, {X: 540, Y: 800, R: 150, fov: 38, az: -10, el: 2, roll: 2}), move: 12, drift: {pos: [0, 0, -0.3], roll: -2}},
  {f: B.george - 4, ...aim(GB, {X: 540, Y: 960, R: 125, fov: 40, az: 12, el: 0, roll: -2}), move: 11, drift: {pos: [0.1, 0, -0.15]}},
  {f: B.stays + 2, ...aim(GB, {X: 540, Y: 780, R: 215, fov: 36, az: 4, el: 0, roll: 2}), move: 11, drift: {pos: [0, 0, -0.08], roll: -1}},
  {f: B.keeps - 3, ...mac(add3(BR, -0.3, 1.0, -3.1), [0.9, 0.5, 2.0], 38, -3), move: 10, drift: {orbit: -12, pos: [0, 0, -0.1]}},
  // ---- weeks go by (moving dissolve), 500 hours
  {f: LS(7), ...mac(add3(BR, -3.7, 1.95, -4.7), [0.8, -0.1, 2.7], 38, 3), move: 10, drift: {pos: [-0.1, 0, -0.2], roll: -2}},
  {f: B.hours7 - 6, ...aim(GB, {X: 420, Y: 860, R: 118, fov: 40, az: -32, el: 12, roll: 3}), move: 12, drift: {pos: [0.1, 0, -0.2], roll: -2}},
  // ---- the clock, speed whip
  {f: LS(8), ...aim(GB, {X: 540, Y: 1060, R: 96, fov: 40, az: 15, el: -8, roll: -2}), move: 11, drift: {pos: [0, 0, -0.15], roll: 2}},
  {f: B.equals + 2, ...aim(GB, {X: 430, Y: 850, R: 165, fov: 36, az: -36, el: -6, roll: 5}), move: 14, drift: {orbit: 10, pos: [0, 0, -0.1], roll: -3}},
  {f: B.breaks - 6, ...mac(BOARDP, [0.5, 0.7, 1.5], 34, -3), move: 10, drift: {pos: [0, 0, -0.1]}},
  // ---- the jokes keep coming
  {f: LS(9), ...aim(BEARD, {X: 580, Y: 800, R: 140, fov: 40, az: 26, el: 2, roll: -3}), move: 11, drift: {pos: [0, 0, -0.2], roll: 2}},
  {f: B.five - 4, ...aim(GLASS, {X: 520, Y: 800, R: 155, fov: 38, az: -24, el: 2, roll: 3}), move: 11, drift: {orbit: 8, pos: [0, 0, -0.1]}},
  {f: B.hobby - 4, ...mac(SCREEN, [-0.4, 0.2, 1.6], 34, -3), move: 10, drift: {pos: [0.05, 0, -0.1]}},
  // ---- the solder: macro on the chip, then pull back to George
  {f: LS(10), ...mac(add3(BR, -0.48, BENCH_TOP + 0.12, -2.95), [0.3, 0.45, 0.9], 30, 3), move: 10, drift: {pos: [-0.04, 0, -0.1]}},
  {f: B.baseband - 5, ...aim(GB, {X: 540, Y: 900, R: 100, fov: 40, az: -22, el: 10, roll: -3}), move: 20, drift: {pos: [0.1, 0, -0.2], roll: 2}},
  // ---- the SIM goes in
  {f: LS(11), ...mac(BEDPH, [0.3, 0.2, 1.7], 34, -3), move: 10, drift: {pos: [0, 0, -0.1]}},
  {f: B.card11 - 14, ...aim(GB, {X: 500, Y: 780, R: 205, fov: 36, az: 12, el: 0, roll: 2}), move: 11, drift: {pos: [0.04, 0, -0.1], roll: -2}},
  // ---- Wait: HARD CUT (hard cut 1)
  {f: HARD - 2, ...aim(GLASS, {X: 540, Y: 780, R: 200, fov: 36, az: 10, el: 0, roll: 3}), move: 9, drift: {pos: [0, 0, -0.1], roll: -2}},
  {f: B.iron - 14, ...aim(BEARD, {X: 540, Y: 800, R: 170, fov: 38, az: -16, el: 0, roll: -3}), move: 11, drift: {pos: [0.05, 0, -0.1]}},
  {f: B.giant - 4, ...aim(add3(BR, 3.2, 1.3, -1.8), {X: 540, Y: 860, R: 82, fov: 42, az: 10, el: 4, roll: 2}), move: 12, drift: {orbit: -8, pos: [0, 0, -0.15]}},
  // ---- the video goes viral (OF, cut 2 under the paper wipe)
  {f: LS(13), ...mac(SCREEN, [0.4, 0.2, 1.5], 34, 3), move: 12, drift: {pos: [0, 0, -0.1]}},
  {f: C2, cut: true, ...mac(MONITOR, [0.6, 0.15, 1.9], 34, -3), move: 0, drift: {pos: [-0.1, 0, -0.1], roll: 2}},
  {f: B.ceo13 - 4, ...aim(CEO, {X: 500, Y: 800, R: 175, fov: 38, az: -22, el: 2, roll: 3}), move: 11, drift: {pos: [0.05, 0, -0.12], roll: -2}},
  // ---- the offer (tilt_up_reveal desk -> face)
  {f: LS(14), ...mac(add3(OF, 1.6, 1.1, -3.2), [0.3, -0.25, 1.5], 38, 3), move: 0, drift: {pos: [0, 0.1, -0.1]}},
  {f: B.ceo14 + 2, ...aim(CEO, {X: 560, Y: 790, R: 200, fov: 38, az: 8, el: -4, roll: -3}), move: 14, drift: {pos: [0, 0, -0.1]}},
  {f: B.wheels - 14, ...aim(GO, {X: 520, Y: 800, R: 150, fov: 40, az: -14, el: 2, roll: 2}), move: 11, drift: {pos: [0.05, 0, -0.1], roll: -2}},
  // ---- the trade (orbit), the boxes, the handshake
  {f: LS(15), ...aim([OF[0] + 1.4, 1.3, OF[2] - 2.8], {X: 540, Y: 860, R: 92, fov: 42, az: -30, el: 3, roll: 2}), move: 11, drift: {orbit: 16, pos: [0, 0, -0.1]}},
  {f: B.nissan - 4, ...mac(OFDESK, [0.0, 0.55, 1.7], 34, -3), move: 11, drift: {pos: [0.05, 0, -0.1]}},
  {f: B.plus - 8, ...mac(add3(OF, -0.9, 1.2, -3.3), [0.5, 0.4, 1.8], 36, 3), move: 10, drift: {pos: [-0.05, 0, -0.1], roll: -2}},
  {f: B.plus + 14, ...aim([OF[0] + 1.45, 1.3, OF[2] - 2.6], {X: 540, Y: 870, R: 112, fov: 40, az: 8, el: 3, roll: -2}), move: 10, drift: {pos: [0, 0, -0.15], roll: 2}},
  // ---- works on any network; years later the PS3 (speed whip)
  {f: LS(16), ...aim(CEO, {X: 540, Y: 820, R: 135, fov: 40, az: -10, el: 2, roll: 2}), move: 10, drift: {pos: [0.05, 0, -0.15]}},
  {f: B.any - 6, ...mac(add3(OF, 0, DESK_TOP + 0.05, -3.1), [0.1, 0.5, 0.9], 32, -3), move: 10, drift: {pos: [0, 0, -0.05]}},
  {f: B.years - 4, ...mac(PS3P, [-0.9, 0.3, 2.5], 36, 3), move: 11, drift: {orbit: -10, pos: [0, 0, -0.1]}},
  {f: B.cracks - 6, ...mac(add3(PS3P, 0, -0.05, 0), [0.25, 0.15, 1.3], 30, -4), move: 7, drift: {pos: [0, 0, -0.1], roll: 3}},
  {f: B.three - 2, ...aim(BEARDO, {X: 540, Y: 800, R: 180, fov: 38, az: -14, el: 0, roll: 2}), move: 10, drift: {pos: [0, 0, -0.1], roll: -2}},
  // ---- You see: the dive into the phone (cut 3 under the screen wipe), then the chip world
  {f: LS(17) - 14, ...mac(add3(OF, 0, DESK_TOP + 0.04, -3.1), [0.0, 0.34, 0.5], 40, 0), move: 12, ease: 'in', drift: {pos: [0, -0.1, -0.2], fov: -6}},
  {f: C3, cut: true, ...mac([CW[0], 2.0, CW[2] - 12], [0, 6.5, 15], 46, 0), move: 0, drift: {orbit: 10, pos: [0, 0.6, -2.5]}},
  {f: B.brains - 16, ...mac([CW[0], 2.6, CW[2] - 12], [-3.0, 3.4, 13], 44, -3), move: 14, drift: {orbit: -8, pos: [0, 0, -0.8]}},
  {f: B.apps - 26, ...mac(CHIPAF, [1.0, 0.0, 9.0], 40, 3), move: 12, drift: {pos: [0.4, 0, -0.5], roll: -2}},
  {f: LS(18), ...mac(CHIPBF, [-2.2, 1.0, 11.5], 44, -3), move: 12, drift: {orbit: 10, pos: [0, 0, -0.8]}},
  {f: B.talks - 4, ...mac([CW[0] + 8.5, 6.5, CW[2] - 12], [-3.5, -3.0, 13], 50, 3), move: 12, drift: {pos: [0, 0.3, -0.6], roll: -2}},
  {f: B.guards - 5, ...mac(add3(DOOR, 0.2, 1.4, 0.2), [2.4, 0.2, 5.4], 40, -3), move: 10, drift: {pos: [0.1, 0, -0.2]}},
  // ---- the bouncer (analogy), the list, the wire
  {f: LS(19), ...aim(BNC, {X: 560, Y: 800, R: 150, fov: 38, az: -12, el: 2, roll: 2}), move: 12, drift: {pos: [0, 0, -0.15], roll: -2}},
  {f: B.guest - 4, ...mac(add3(DOOR, -1.9, 1.2, 0.7), [0.9, 0.0, 3.2], 36, -3), move: 11, drift: {orbit: 10, pos: [0, 0, -0.1]}},
  {f: B.wires19 - 4, ...aim(BNC, {X: 540, Y: 760, R: 215, fov: 36, az: 24, el: 0, roll: 3}), move: 11, drift: {pos: [0, 0, -0.1], roll: -2}},
  {f: B.direct - 8, ...aim(BNC, {X: 520, Y: 900, R: 105, fov: 42, az: 34, el: 14, roll: -2}), move: 12, drift: {pos: [0.1, 0, -0.2]}},
  {f: LS(20), ...mac(add3(DOOR, -1.9, 1.2, 0.7), [0.5, 0.1, 2.7], 36, 3), move: 10, drift: {pos: [0, 0, -0.1], roll: -2}},
  {f: B.waves - 14, ...aim(BNC, {X: 540, Y: 820, R: 130, fov: 40, az: -10, el: 3, roll: 2}), move: 11, drift: {pos: [0, 0, -0.15], roll: -2}},
  {f: B.everyone - 3, ...aim([DOOR[0] - 1.0, 1.4, DOOR[2] + 2.4], {X: 540, Y: 920, R: 70, fov: 44, az: 6, el: 6, roll: -2}), move: 11, drift: {pos: [1.0, 0, -0.5], roll: 2}},
  // ---- the ending (SF, cut 4 under the store wipe): sign, snap, reactions, a clean hold
  {f: C4, cut: true, ...aim([SIGN_X, 1.7, 1.2], {X: 540, Y: 900, R: 54, fov: 44, az: 14, el: 5, roll: -2}), move: 0, drift: {orbit: 8, pos: [0, 0, -0.3]}},
  {f: B.one21 - 6, ...mac([SIGN_X, SIGN_Y + 0.15, SIGN_Z], [0.9, -0.2, 3.6], 36, 3), move: 11, drift: {pos: [-0.1, 0, -0.1], roll: -2}},
  {f: B.snaps - 8, ...aim([SIGN_X, 1.3, 1.3], {X: 540, Y: 900, R: 62, fov: 44, az: -8, el: 4, roll: -2}), move: 14, drift: {pos: [0.1, 0.1, -0.2]}},
  {f: B.half + 6, ...aim([-3.3, 1.1, 1.9], {X: 540, Y: 940, R: 56, fov: 46, az: 4, el: 6, roll: 1}), move: 16, drift: {pos: [0, 0, -0.1], roll: 0, orbit: 3}},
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
      K.push({f: dEnd, pos: plus3(orbitAbout(s.pos, s.look, orb), d.pos ?? lerp3([0, 0, 0], [s.look[0] - s.pos[0], s.look[1] - s.pos[1], s.look[2] - s.pos[2]], 0.03)),
        look: plus3(s.look, d.look ?? [0, 0, 0]), fov: s.fov + (d.fov ?? -1.5), roll: (s.roll ?? 0) + (d.roll ?? 0), ease: 'smooth'});
    }
  });
  return K;
}
/** every camera key stays inside its set: the workshop and the office are rooms */
const inside = (k: CamKey): CamKey => {
  const c = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
  if (k.look[0] > 580) return {...k, pos: [c(k.pos[0], CW[0] - 30, CW[0] + 30), c(k.pos[1], 0.5, 22), c(k.pos[2], CW[2] - 40, CW[2] + 9)]};
  if (k.look[0] > 380) return {...k, pos: [OF[0] + c(k.pos[0] - OF[0], -4.2, 4.2), c(k.pos[1], 0.3, 3.0), OF[2] + c(k.pos[2] - OF[2], -4.9, 4.0)]};
  if (k.look[0] > 180) return {...k, pos: [BR[0] + c(k.pos[0] - BR[0], -4.2, 4.2), c(k.pos[1], 0.3, 3.0), BR[2] + c(k.pos[2] - BR[2], -4.5, 4.8)]};
  return {...k, pos: [k.pos[0], c(k.pos[1], 0.3, 20), c(k.pos[2], -1.0, 12)]};
};
const KEYS = keysFrom(SHOTS, DURATION).map(inside);
KEYS.forEach((k, i) => { if (i && k.f < KEYS[i - 1].f) throw new Error(`camera keys out of order at frame ${k.f} (a shot starts before the previous move lands)`); });
const KICKS = [{f: B.skid, a: 0.7}, {f: B.land, a: 0.6}, {f: B.dead, a: 0.4}, {f: B.cracks + 4, a: 0.8}, {f: B.snaps + 8, a: 0.9}];
const CAM_CACHE = new Map<number, Cam>();
export function camAt(f: number): Cam {
  const hit = CAM_CACHE.get(f); if (hit) return hit;
  const c = camFromKeys(KEYS, f, {kicks: KICKS, creep: 0}); CAM_CACHE.set(f, c); return c;
}

// ---------- sections, light ----------
type Section = 'sf' | 'br' | 'of' | 'cw';
const sectionAt = (f: number): Section => (f < C1 ? 'sf' : f < C2 ? 'br' : f < C3 ? 'of' : f < C4 ? 'cw' : 'sf');
const OF_LIGHT: Light = {...LIGHTS.golden, hemi: 1.2, fogNear: 60, fogFar: 600, skyTop: '#6f97da', skyHor: '#ffcd94'};
const BR_LIGHT: Light = {...LIGHTS.interior, fogNear: 60, fogFar: 500};

// ---------- world animation ----------
let W: World | null = null;
type Extra = {bedPhone: ReturnType<World['makePhone']>; sim: THREE.Mesh; ring: THREE.Mesh};
let X: Extra | null = null;
const show = (m: THREE.Object3D, on: boolean) => { m.visible = on; };
const arc = (a: V3, b: V3, t: number, h: number): V3 => { const p = lerp3(a, b, t); return [p[0], p[1] + h * Math.sin(t * Math.PI), p[2]]; };
function ringGeo(center: THREE.Vector3, cam: Cam, rx: number, ry: number, p: number, tube: number) {
  const fwd = new THREE.Vector3(cam.pos[0] - center.x, cam.pos[1] - center.y, cam.pos[2] - center.z).normalize();
  const right = new THREE.Vector3(0, 1, 0).cross(fwd).normalize(), up = fwd.clone().cross(right).normalize();
  const pts: THREE.Vector3[] = [], n = 48, a0 = 2.2, span = Math.PI * 2 * 1.08 * p;
  for (let i = 0; i <= n; i++) {
    const a = a0 + span * (i / n), w = 1 + 0.05 * Math.sin(a * 3 + 1) + 0.07 * (i / n);
    pts.push(center.clone().addScaledVector(right, Math.cos(a) * rx * w).addScaledVector(up, Math.sin(a) * ry * w).addScaledVector(fwd, 0.4));
  }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 64, tube, 6, false);
}
/** rising smoke puffs from a source (n spheres), strength 0..1 */
function smokeAt(list: THREE.Mesh[], f: number, src: V3, on: boolean, size = 1) {
  list.forEach((m, i) => {
    if (!on) { m.position.set(0, -50, 0); return; }
    const ph = ((f * 0.8 + i * (112 / list.length)) % 112) / 112;
    m.position.set(src[0] + Math.sin(ph * 6 + i) * 0.05 * size, src[1] + ph * 0.8 * size, src[2] + Math.cos(ph * 5 + i) * 0.04);
    m.scale.setScalar((0.25 + ph * 0.9) * size);
    (m.material as THREE.MeshToonMaterial).opacity = 0.7 * (1 - ph) * ramp(ph, 0, 0.12);
  });
}

function updateWorld(f: number) {
  const w = W as World, x = X as Extra, cam = camAt(f), camV = new THREE.Vector3(...cam.pos), sec = sectionAt(f);
  // ---- the wipe: a painted panel sweeps across the lens at each set change ----
  let wp = -1, wm: 'store' | 'paper' | 'screen' = 'store';
  for (const k of WIPES) if (f >= k.cut - 7 && f <= k.cut + 7) { wp = (f - (k.cut - 7)) / 14; wm = k.mat; }
  if (wp >= 0) {
    const fwd = new THREE.Vector3(...cam.look).sub(camV).normalize(), right = new THREE.Vector3().crossVectors(fwd, new THREE.Vector3(0, 1, 0)).normalize();
    const off = lerp(-1.05, 1.05, E.smooth(wp));
    w.wipe.material = w.wipeMats[wm]; w.wipe.visible = true;
    w.wipe.position.copy(camV).addScaledVector(fwd, 0.7).addScaledVector(right, off); w.wipe.lookAt(camV); w.wipe.rotateZ(0.25 * (wp - 0.5));
  } else w.wipe.visible = false;

  // ---- SF ----
  const carT = E.out(ramp(f, 0, 26)), carX = lerp(1.0, CAR_STOP, carT);
  w.car.position.set(carX, SIDEWALK + 0.04 * Math.exp(-Math.max(0, f - B.land) * 0.3) * Math.sin(Math.max(0, f - B.land) * 0.9) * (f > B.land ? 1 : 0), CAR_Z);
  w.car.rotation.y = 0.32 * (1 - carT) * Math.sin(f * 0.3) + 0.0; w.car.rotation.z = 0.03 * (1 - carT) * Math.sin(f * 0.4) + (f > B.snaps + 16 && f < B.snaps + 40 ? 0.012 * Math.sin((f - B.snaps) * 1.4) : 0);
  smokeAt(w.smoke, f, [carX + 2.2, 0.35, CAR_Z + 0.3], f < 44, 1.6);
  show(w.landPhone.g, f >= 48 && sec === 'sf');
  const lt = ramp(f, 48, B.land), lp = arc([GEO_SF[0] + 0.3, 1.4, GEO_SF[2]], [CAR_STOP - 1.45, 1.02 + SIDEWALK, CAR_Z], E.smooth(lt), 1.7);
  w.landPhone.g.position.set(...lp); w.landPhone.g.rotation.set(lt < 1 ? -lt * 7 : -Math.PI / 2 + 0.05, lt < 1 ? lt * 2 : 0.4, 0);
  w.tag.rotation.z = 0.14 * Math.sin(f * 0.12); w.tag.rotation.y = 0.2 * Math.sin(f * 0.07);
  const fall = f >= B.snaps ? E.in(ramp(f, B.snaps, B.snaps + 15)) : 0, rest = ramp(f, B.snaps + 15, B.snaps + 26);
  const hx = CAR_STOP - 1.45 - SIGN_X;
  const settle = Math.sin(rest * Math.PI * 3) * Math.exp(-rest * 3) * 0.06;
  w.signHalves.forEach((h, i) => {
    const s = i ? 1 : -1;
    h.position.set(lerp(s * 0.8, hx + s * 0.62, fall), lerp(SIDEWALK + SIGN_Y, 1.28, fall) + settle, lerp(0.04, CAR_Z - SIGN_Z - 0.1, fall));
    h.rotation.set(0.25 * fall, -s * 0.35 * fall, -s * (0.65 * fall + (f >= B.snaps - 6 ? 0.1 * Math.sin((f - B.snaps) * 2) * (1 - fall) : 0)));
  });
  w.pigeons.forEach((b, i) => {
    const hd = b.getObjectByName('head') as THREE.Object3D, t = f * 0.09 + i * 1.7;
    hd.rotation.z = 0.4 * Math.max(0, Math.sin(t)) - 0.1; b.position.y = (b.userData.y0 as number) + 0.02 * Math.abs(Math.sin(f * 0.13 + i));
    b.position.x = -0.6 + i * 0.55 + 0.25 * Math.sin(f * 0.02 + i * 2);
  });
  w.trafficG.forEach((g, i) => { g.position.x = i ? 70 - ((f * 0.16 + 30) % 140) : ((f * 0.16 + 10) % 140) - 70; g.position.z = i ? 8.4 : 6.2; g.rotation.y = i ? Math.PI : 0; });
  const bf = w.bannerFlag.geometry.attributes.position, b0 = w.bannerFlag.userData.base as Float32Array;
  for (let i = 0; i < bf.count; i++) bf.setZ(i, Math.sin(f * 0.2 + b0[i * 3 + 1] * 2) * 0.1 * (1 - (b0[i * 3 + 1] + 1.1) / 2.2));
  bf.needsUpdate = true;
  w.lamps.forEach((l, i) => l.scale.setScalar(1 + 0.05 * Math.sin(f * 0.3 + i)));
  // cash across the table (line 1)
  w.bills.forEach((b, i) => {
    const t0 = B.cost + i * 5, t = ramp(f, t0, t0 + 24);
    if (f < t0 || f > t0 + 40) { b.position.set(0, -50, 0); return; }
    const p = arc([OWNER[0] - 0.2, 1.25, OWNER[2]], [CLERK[0] + 0.1, 1.2, CLERK[2] + 0.1], E.smooth(t), 0.3);
    b.position.set(...p); b.rotation.set(Math.sin(f * 0.4 + i) * 0.5, f * 0.12 + i, Math.sin(f * 0.3 + i) * 0.4);
  });
  // sleeping bags unroll (line 2)
  w.bags.forEach((bag, i) => {
    const p = E.smooth(ramp(f, B.camp - 2 + i * 6, B.camp + 22 + i * 6)), pad = bag.children[0] as THREE.Mesh, roll = bag.children[1] as THREE.Mesh, pil = bag.children[2] as THREE.Mesh;
    pad.scale.x = Math.max(0.05, p); pad.position.x = -0.85 + 0.85 * p; roll.position.x = -0.85 + 1.7 * p; roll.visible = p < 0.98; pil.visible = p > 0.4;
  });
  // the demo phone: locked, the SIM bounces off it, it tips flat on "dead weight"
  const tip = E.in(ramp(f, B.dead - 2, B.dead + 8)), dp = w.demo.g;
  dp.rotation.x = -0.35 - 1.2 * tip; dp.position.set(0.05, 1.28 - 0.17 * tip, 0.14 + 0.1 * tip);
  w.demo.screen.material = w.phoneScreens.lock;
  const st = ramp(f, B.another, B.card + 10), sp0: V3 = [1.5, 1.2, 0.55], sp1: V3 = [0.08, 1.3, 0.3];
  show(w.sim, st > 0);
  const hit = 0.55;
  const simP = st < hit ? arc(sp0, sp1, st / hit, 0.5) : lerp3(sp1, [-0.5, 0.97, 0.45], E.out((st - hit) / (1 - hit)));
  const bounce = st >= hit ? Math.abs(Math.sin((st - hit) * 9)) * 0.25 * (1 - st) : 0;
  w.sim.position.set(simP[0], simP[1] + bounce + (st >= 1 ? 0 : 0), simP[2]); w.sim.rotation.set(f * 0.3, f * 0.2, 0);
  // ---- BR ----
  w.forumTex.offset.y = (f * 0.0045) % 1;
  w.calPages.forEach((p, i) => { const t0 = LS(7) + 4 + i * 20; p.rotation.x = -Math.PI * 0.98 * E.smooth(ramp(f, t0, t0 + 14)); });
  w.pizza.forEach((p, i) => { p.visible = f >= LS(7) + 18 + i * 14; });
  const spin = ramp(f, LS(8) - 4, LS(8) + 14) * (1 - ramp(f, B.breaks, B.breaks + 12));
  const clockA = f * 0.02 + (f - LS(8)) * (f > LS(8) ? 0.6 : 0) * spin - (f > B.breaks + 12 ? (B.breaks + 12 - LS(8)) * 0.6 : 0) * 0;
  w.clockMin.rotation.z = -(f * 0.05 + (spin > 0 ? (f - LS(8)) * 0.9 * spin : 0)); w.clockHr.rotation.z = -clockA * 0.1;
  w.blades.rotation.z = f * 0.5;
  w.cloudWin.position.x = -0.3 + 0.35 * Math.sin(f * 0.01);
  const iT = E.smooth(ramp(f, LS(10) - 4, B.solders + 6)) * (1 - E.smooth(ramp(f, B.carrier10 + 2, B.carrier10 + 22)));
  const iron = w.ironTip.parent?.parent as THREE.Object3D;
  iron.position.set(lerp(-0.1, -0.678, iT), lerp(BENCH_TOP + 0.04, 0.77 - 0.0, iT) + 0.01 * Math.sin(f * 0.3) * iT, lerp(-3.0, -2.95, iT));
  (w.ironTip.material as THREE.MeshToonMaterial).emissiveIntensity = 0.6 + 0.4 * Math.sin(f * 0.4);
  const tip3: V3 = add3(BR, iron.position.x + 0.198, iron.position.y + 0.119, iron.position.z);
  smokeAt(w.smokeBR, f, tip3, sec === 'br' && f >= B.george, 0.5 + 1.1 * iT);
  w.nameTag.position.set(GEO_BR[0] + 0.1, 2.28, GEO_BR[2] + 0.5); w.nameTag.lookAt(camV);
  w.nameTag.scale.setScalar(sec === 'br' && f >= B.george - 2 && f < B.stays + 30 ? Math.max(0.001, E.out(ramp(f, B.george - 2, B.george + 8)) * (1 - ramp(f, B.stays + 18, B.stays + 30))) : 0.001);
  // the phone on the bench: lock -> bars on "accepts", a SIM slides in, a star pops
  const bp = x.bedPhone; bp.g.position.set(...BEDPH); bp.g.position.y -= 0.2; bp.g.rotation.x = -0.4;
  bp.screen.material = f >= B.accepts + 2 && f < C2 ? w.phoneScreens.bars : w.phoneScreens.lock;
  const sl = E.smooth(ramp(f, B.and11, B.accepts)), pr = new THREE.Vector3(BEDPH[0] + 0.55 - 0.45 * sl, BEDPH[1] - 0.05, BEDPH[2] + 0.1);
  show(x.sim, f >= B.and11 - 6 && f < B.card11 + 20); x.sim.position.copy(pr); x.sim.rotation.set(0, 0, 0.2);
  const stp = ramp(f, B.accepts + 1, B.accepts + 16);
  show(w.spark, (stp > 0 && stp < 1 && sec === 'br') || (f >= B.cracks - 2 && f < B.cracks + 18 && sec === 'of'));
  if (sec === 'br') w.spark.position.set(BEDPH[0], BEDPH[1] + 0.1, BEDPH[2] + 0.25); else w.spark.position.set(PS3P[0], PS3P[1] + 0.1, PS3P[2] + 0.35);
  const sk = sec === 'br' ? stp : ramp(f, B.cracks - 2, B.cracks + 18);
  w.spark.scale.setScalar(Math.max(0.001, Math.sin(sk * Math.PI) * 0.6)); w.spark.rotation.z = sk * 2; w.spark.lookAt(camV);
  const cp = ramp(f, B.iron - 6, B.iron + 18), cupP = arc([BEARD_BR[0] - 0.6, 1.0, BEARD_BR[2] + 0.1], [BEARD_BR[0] - 0.9, 0.08, BEARD_BR[2] + 0.5], E.in(cp), 0.1);
  w.cupDrop.position.set(...(cp > 0 ? cupP : ([0, -50, 0] as V3))); w.cupDrop.rotation.set(cp * 7, 0, cp * 3);
  // ---- OF ----
  const cnt = Math.floor(clamp(ramp(f, B.viral - 4, B.notices + 4)) ** 1.6 * 6.99);
  w.monScreen.material = w.counterMats[f < B.viral - 4 ? 0 : cnt];
  w.slats.forEach((s, i) => { s.rotation.x = 0.6 * Math.sin(f * 0.03 + i * 0.25); });
  w.ofan.rotation.y = f * 0.3;
  w.glint.visible = Math.sin(f * 0.16) > 0.55; w.glint.scale.setScalar(1 + 0.4 * Math.sin(f * 0.3));
  w.iphoneBoxes.forEach((g, i) => {
    const t0 = B.plus - 6 + i * 8, t = ramp(f, t0, t0 + 10); show(g, f >= t0);
    g.position.set(OF[0] - 0.9, DESK_TOP + 0.07 + i * 0.15 + (1 - E.in(t)) * 1.4 + (t >= 1 ? 0.02 * Math.sin((f - t0 - 10) * 1.2) * Math.exp(-(f - t0 - 10) * 0.3) : 0), OF[2] - 3.3);
  });
  show(w.deskPhone.g, f >= B.one15 + 2 || f < C2); w.deskPhone.g.visible = sec === 'of' && f >= B.one15;
  w.keysObj.visible = f >= B.nissan + 4;
  w.ps3.visible = f >= B.years - 2; const sep = E.out(ramp(f, B.cracks, B.cracks + 14));
  w.ps3A.position.x = -0.12 - 0.22 * sep; w.ps3B.position.x = 0.12 + 0.22 * sep; w.ps3A.rotation.z = 0.2 * sep; w.ps3B.rotation.z = -0.2 * sep;
  // ---- CW ----
  const lift = E.smooth(ramp(f, C3 - 4, C3 + 20));
  w.cover.position.set(CW[0], 6.0 + lift * 18, CW[2] - 6 - lift * 8); w.cover.rotation.x = -lift * 0.8; w.cover.visible = lift < 0.99 && sec === 'cw';
  w.icons.forEach((m, i) => { (m.material as THREE.MeshToonMaterial).emissiveIntensity = f >= B.apps - 6 + i * 2 ? 0.85 + 0.15 * Math.sin(f * 0.2 + i) : 0.0; });
  const bOn = f >= B.baseband18 - 4;
  w.beam.visible = bOn && sec === 'cw'; (w.beam.material as THREE.MeshBasicMaterial).opacity = 0.16 + 0.07 * Math.sin(f * 0.25);
  w.beam.scale.set(1 + 0.08 * Math.sin(f * 0.3), 1, 1 + 0.08 * Math.sin(f * 0.3)); w.towerLamp.scale.setScalar(1 + 0.3 * Math.sin(f * 0.4));
  w.pulses.forEach((m, i) => {
    const r = w.roads[i % w.roads.length], t = (f * 0.011 * (1 + (i % 3) * 0.4) + i * 0.173) % 1;
    m.position.set(CW[0] + lerp(r[0][0], r[1][0], t), 0.3, CW[2] + lerp(r[0][2], r[1][2], t)); m.scale.setScalar(1 + 0.3 * Math.sin(f * 0.5 + i));
  });
  w.leds.forEach((l, i) => { l.scale.setScalar(Math.sin(f * 0.17 * (1 + (i % 4) * 0.2) + i * 1.9) > 0 ? 1.15 : 0.6); });
  const rOn = f >= B.baseband18 - 2 && f < B.guards + 20 && sec === 'cw';
  show(x.ring, rOn);
  if (rOn) { x.ring.geometry.dispose(); x.ring.geometry = ringGeo(new THREE.Vector3(CHIP_B[0] + 0.3, 2.6, CHIP_B[2] + 4.2), cam, 5.4, 3.4, clamp((f - (B.baseband18 - 2)) / 10), 0.07); }
  const wt = ramp(f, B.wires19 - 2, B.wires19 + 22), wire = w.wireTube;
  wire.geometry.setDrawRange(0, Math.floor(wt * (wire.userData.total as number))); wire.visible = wt > 0 && sec === 'cw';
  const gMat = f >= B.waves - 20 ? w.guestC[2] : f >= B.change + 4 ? w.guestC[1] : w.guestC[0];
  w.guestFace.material = gMat;
  w.rope.forEach((r) => show(r, f < B.waves + 8));
}

// ---------- actors ----------
const walkIn = (from: V3, to: V3, f0: number, f1: number, f: number): {p: V3; w: number} => {
  const t = E.smooth(ramp(f, f0, f1)), moving = f > f0 && f < f1;
  const seg = Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]);
  return {p: lerp3(from, to, t), w: moving ? walk(f, f0, 2.2, 0.55, t * seg).phase : -1};
};
type PE = Pose['expr'];
function actors(f: number, sec: Section): Actor[] {
  const out: Actor[] = [];
  if (sec === 'sf') {
    const end = f >= C4, t = end ? f - C4 : f;
    // George: throws the phone, smug beside the car
    const gex = end ? at<PE>([[0, 'smug'], [B.snaps - C4, 'shock'], [B.hood - C4, 'grin']], t) : at<PE>([[0, 'smile'], [B.throw0, 'sly'], [B.land, 'smug'], [B.sports, 'grin']], f);
    if (f < LS(1) - 4 || end) out.push(actor('george', GEO_SF, {expr: gex, ...arms(f, [[0, 'hang'], [B.sports, 'hip']], [[0, 'hang'], [B.throw0, 'up'], [B.land - 10, 'point'], [B.land + 6, 'hang']]), look: 0.7}, f, 1));
    // shoppers gasp
    const shEx = (i: number) => at<PE>(end ? [[0, 'neutral'], [B.snaps - C4 - 6, 'shock'], [B.hood - C4, i === 1 ? 'laugh' : 'shock'], [B.hood - C4 + 10, 'laugh']] : [[0, 'neutral'], [B.skid - 6, 'shock'], [B.land + 14, 'worried'], [B.sports, 'shock']], t);
    if (f < LS(1) || end) SHOP.forEach((p, i) => out.push(actor(['cA', 'cB', 'cC'][i], p, {expr: shEx(i), ...(end ? arms(f, [[0, 'hang'], [B.snaps - 6, 'up']], [[0, 'hang'], [B.snaps - 6, 'up']])
      : arms(f, [[0, 'hang'], [B.skid - 4 + i * 2, 'up'], [B.land + 16, 'mouth']], [[0, 'hang'], [B.skid - 2 + i * 2, 'up'], [B.land + 24, 'hang']])), look: -0.4 - 0.2 * i, lean: 4 * Math.sin(f * 0.09 + i)}, f, 20 + i)));
    // the table: the shopper pays, the clerk counts; later the owner of a locked phone slumps
    const pay = f >= B.cost - 6 && f < LS(2), sad = f >= LS(3);
    out.push(actor('clerk', CLERK, {expr: at<PE>([[0, 'smile'], [B.cost, 'grin'], [B.money, 'shock'], [LS(2), 'smile'], [LS(3), 'neutral'], [B.dead, 'deadpan']], f),
      ...arms(f, [[0, 'hold'], [B.dead, 'shrug']], [[0, 'hold'], [B.cost + 20, 'wave'], [B.cost + 40, 'hold']]), look: 0.3, lean: pay ? 4 * Math.sin(f * 0.25) : 0}, f, 5));
    out.push(actor('cB', OWNER, {expr: at<PE>([[0, 'smile'], [B.cost - 4, 'grin'], [LS(2), 'smile'], [LS(3), 'neutral'], [B.another, 'angry'], [B.card + 2, 'worried'], [B.dead, 'bored']], f),
      ...arms(f, [[0, 'hang'], [B.another + 10, 'hold'], [B.dead + 6, 'shrug']], [[0, 'hang'], [B.cost - 8, 'point'], [B.cost + 30, 'hang'], [B.another - 6, 'up'], [B.card - 6, 'point'], [B.card + 14, 'hang']]),
      look: -0.5, lean: sad && f >= B.dead ? -8 * E.smooth(ramp(f, B.dead, B.dead + 20)) : 0, squash: f >= B.dead ? 0.015 : 0}, f, 6));
    // the line: sleepy, then they unroll their bags
    for (let i = 0; i < 7; i++) {
      const id = LINE_CAST[i], yawn = i === 1 && f >= B.camp + 8 && f < B.days - 10;
      const ex = yawn ? 'bored' : end ? (f > B.snaps - 6 ? 'shock' : 'smile') : at<PE>([[0, i % 2 ? 'smile' : 'neutral'], [B.camp, 'bored'], [B.days, 'smile']], f);
      out.push(actor(id, LINE(i), {expr: ex, talk: yawn ? 0.9 * Math.sin(Math.PI * ramp(f, B.camp + 8, B.days - 10)) : 0,
        ...arms(f, [[0, 'hang'], [B.camp - 2 + i * 6, 'hold'], [B.camp + 26 + i * 6, 'hang']], [[0, 'hang'], [B.camp - 2 + i * 6, 'hold'], [B.camp + 26 + i * 6, 'hang']]),
        look: -0.5, lean: 4 * Math.sin(f * 0.05 + i * 1.7) + (yawn ? -5 : 0)}, f, 30 + i));
    }
  } else if (sec === 'br') {
    const id = f >= B.lower ? 'georgeG' : 'george';
    out.push(actor(id, GEO_BR, {expr: at<PE>([[0, 'smile'], [B.george, 'neutral'], [B.calm, 'smile'], [LS(8), 'deadpan'], [LS(10), 'think'], [B.accepts, 'think'], [B.card11 + 4, 'smile'], [B.giant, 'grin'], [LS(13), 'smug']], f),
      ...arms(f, [[0, 'hang'], [B.george - 6, 'hold']], [[0, 'hang'], [B.lower - 8, 'up'], [B.lower + 10, 'hold']]), look: 0.1,
      lean: 10 * E.smooth(ramp(f, B.hours7 - 6, B.hours7 + 20)) * (1 - ramp(f, B.breaks + 20, B.baseband - 8)) + 8 * ramp(f, LS(10), LS(10) + 16) * (1 - ramp(f, B.baseband, B.baseband + 16))}, f, 1));
    const bq = f >= B.unlock && f < LS(5) ? talk(f, B.unlock, LS(5) - 2) : f >= B.call && f < LS(6) ? talk(f, B.call, LS(6) - 2) : 0;
    const bex = at<PE>([[0, 'laugh'], [B.unlock - 4, 'smug'], [B.good, 'laugh'], [LS(5), 'laugh'], [B.call, 'smug'], [LS(6), 'smug'], [LS(9), 'smug'], [B.five, 'sly'], [B.hobby, 'smug'], [HARD, 'shock'], [B.iron - 14, 'shock']], f);
    const typing = f >= LS(9) && f < B.five + 28;
    out.push(actor('mocker', BEARD_BR, {expr: bex, talk: typing ? talk(f, B.five, B.five + 26) : bq,
      ...arms(f, [[0, 'cross'], [B.forum + 6, 'hold'], [B.unlock + 24, 'cross'], [B.call + 6, 'hip'], [LS(9), 'hold'], [LS(10), 'cross'], [HARD - 8, 'hold']],
        [[0, 'cross'], [B.forum - 2, 'point'], [B.unlock + 12, 'cross'], [B.call + 2, 'hip'], [LS(9), 'hold'], [LS(10), 'hold'], [HARD - 10, 'hold']]),
      props: f >= HARD - 8 && f < B.iron - 6 ? ['cup'] : [], propHand: 'R', look: 0.8, lean: bex === 'laugh' ? 5 * Math.sin(f * 0.5) : f >= B.call && f < LS(6) ? 4 * Math.sin(f * 0.6) : 0}, f, 2));
    const gq = f >= LS(5) && f < B.call ? talk(f, LS(5), B.call - 2) : f >= B.five + 28 && f < LS(10) ? talk(f, B.hobby, LS(10) - 4) : 0;
    const gex = at<PE>([[0, 'smile'], [B.forum + 10, 'laugh'], [B.unlock + 24, 'sly'], [LS(5), 'smug'], [B.call, 'laugh'], [LS(9), 'sly'], [B.five, 'neutral'], [B.five + 24, 'sly'], [LS(10), 'neutral'], [HARD, 'shock'], [B.giant, 'shock']], f);
    const shake = f >= B.five + 4 && f < B.hobby ? 0.9 * Math.sin(f * 0.5) : 0;
    out.push(actor('mocker2', GLASS_BR, {expr: gex, talk: gq,
      ...arms(f, [[0, 'hang'], [B.forum + 10, 'mouth'], [B.unlock + 20, 'hang'], [LS(9), 'hang']], [[0, 'hold'], [LS(5), 'wave'], [B.call, 'hold'], [HARD - 6, 'up']]),
      props: ['cellphone'], propHand: 'R', look: -0.8, headTilt: shake ? 7 * shake : 0, lean: gex === 'laugh' ? 6 * Math.sin(f * 0.45) : 0}, f, 3));
  } else if (sec === 'of') {
    const gw = walkIn(add3(OF, -3.4, 0, -4.4), GEO_OF, B.ceo14 - 26, B.ceo14 + 30, f);
    const cex = at<PE>([[0, 'neutral'], [B.viral, 'worried'], [B.ceo13, 'shock'], [B.notices, 'grin'], [B.offers, 'smug'], [B.cash, 'sly'], [B.wheels, 'grin'], [B.one15, 'grin'], [B.gets, 'smile']], f);
    out.push(actor('ceo', CEO_OF, {expr: cex, ...arms(f, [[0, 'hang'], [B.viral, 'lean'], [B.notices + 16, 'hang'], [B.offers - 6, 'up'], [B.nissan + 2, 'hang'], [B.plus + 8, 'point'], [B.gets + 8, 'hang']],
      [[0, 'hang'], [B.cash - 2, 'point'], [B.one15 + 4, 'hip'], [B.gets + 20, 'hang']]), props: [], propsL: f >= B.offers - 6 && f < B.nissan + 2 ? ['keys'] : [],
      look: -0.6, lean: -9 * E.smooth(ramp(f, B.viral - 4, B.viral + 14)) * (1 - ramp(f, B.notices + 8, B.notices + 30)), talk: f >= LS(14) && f < LE(14) ? talk(f, LS(14), LE(14) - 2) * 0.8 : 0}, f, 7));
    if (f >= B.ceo14 - 30) out.push(actor('george', gw.p, {expr: at<PE>([[0, 'neutral'], [B.cash, 'shock'], [B.wheels, 'worried'], [B.nissan, 'grin'], [B.plus + 10, 'grin']], f), walk: gw.w,
      ...arms(f, [[0, 'hang']], [[0, 'hang'], [B.plus + 6, 'point'], [B.gets + 14, 'hang']]), look: 0.6}, f, 1));
    STAFF.forEach((p, i) => out.push(actor(['cB', 'cC'][i], p, {expr: at<PE>([[0, 'neutral'], [B.viral, 'shock'], [B.plus + 10, 'laugh'], [B.gets + 10, 'grin']], f), propHand: 'R',
      ...arms(f, [[0, 'hang'], [B.plus + 6, 'up'], [B.gets + 24, 'hang']], [[0, 'hold'], [B.plus + 6, 'up'], [B.gets + 24, 'hold']]), props: f < B.plus ? ['cup'] : [], look: 0.6, lean: 4 * Math.sin(f * 0.07 + i)}, f, 40 + i)));
    const ba = clamp(ramp(f, B.years, B.years + 16));
    if (ba > 0) out.push(actor('mocker', BEARD_OF, {expr: at<PE>([[0, 'smug'], [B.cracks, 'shock'], [B.three, 'worried']], f), ...arms(f, [[0, 'cross']], [[0, 'cross'], [B.three - 4, 'mouth']]), look: -0.7, lean: f >= B.three ? -4 : 0}, f, 2, {alpha: ba}));
  } else {
    const bex = at<PE>([[0, 'deadpan'], [B.waves, 'grin']], f);
    out.push(actor('bouncer', BOUNCER, {expr: bex, ...arms(f, [[0, 'hold'], [B.wires19, 'ear'], [B.direct, 'hold'], [B.waves - 2, 'wave']], [[0, 'hold']]), props: ['page'], propHand: 'R',
      look: -0.6, lean: f >= B.change && f < B.waves ? 3 * Math.sin(f * 0.2) : 0}, f, 8));
    for (let i = 0; i < 5; i++) {
      const id = ['cA', 'cB', 'cC', 'cD', 'cE'][i], go = B.waves + 14 + i * 6, door: V3 = add3(DOOR, (i - 2) * 0.12, 0, 0.9);
      const wk = walkIn(CROWD_CW(i), door, go, go + 26, f);
      const nearDoor = Math.hypot(wk.p[0] - door[0], wk.p[2] - door[2]);
      out.push(actor(id, wk.p, {expr: at<PE>([[0, i % 2 ? 'bored' : 'neutral'], [B.change, 'worried'], [B.waves - 6, 'shock'], [B.waves + 4, 'grin']], f), walk: wk.w,
        ...arms(f, [[0, 'hang'], [B.waves + 2, 'up'], [go, 'hang']], [[0, 'hang'], [B.waves + 2, 'up'], [go, 'hang']]), look: -0.3, lean: 3 * Math.sin(f * 0.06 + i)}, f, 50 + i,
        {alpha: clamp(nearDoor / 0.9 + (f < go ? 1 : 0))}));
    }
  }
  return out;
}

// ---------- the Short ----------
const lensFor = (c: Cam): {focus: number; cinf: number} => {
  const d = Math.hypot(c.pos[0] - c.look[0], c.pos[1] - c.look[1], c.pos[2] - c.look[2]);
  return {focus: d, cinf: c.fov <= 34 ? 12 : c.fov <= 41 ? 7 : 0};
};
export function heads(f: number): Head[] { HEADS = []; actors(f, sectionAt(f)); return HEADS; }
export const HOTZIPHONE = {
  build: (e: Parameters<typeof buildWorld>[0]) => {
    W = buildWorld(e);
    const bedPhone = W.makePhone(1.7); const sim = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.09, 0.012), new THREE.MeshToonMaterial({gradientMap: e.grad, color: '#d9b84a'}));
    e.scene.add(sim); sim.visible = false;
    const ring = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({color: '#FF2A2A', fog: false})); e.scene.add(ring); ring.visible = false;
    X = {bedPhone, sim, ring};
    return updateWorld;
  },
  frame: (f: number): FrameState => {
    const cam = camAt(f), sec = sectionAt(f);
    HEADS = [];
    const light = sec === 'cw' ? LIGHTS.night : sec === 'of' ? OF_LIGHT : sec === 'br' ? BR_LIGHT : LIGHTS.day;
    const shadowAt: V3 = sec === 'cw' ? add3(CW, 4, 1, -9) : sec === 'of' ? add3(OF, 0, 1, -2) : sec === 'br' ? add3(BR, 0.5, 1, -2.5) : [0, 1, 1.5];
    return {cam, light, dof: lensFor(cam), actors: actors(f, sec), shadowAt};
  },
};
void TABLE; void CHIP_B; void clamp;
