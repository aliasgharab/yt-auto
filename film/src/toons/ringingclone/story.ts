// "ringingclone": Tsutomu Shimomura tracks Kevin Mitnick through the cell phone that never stopped chirping.
// Every beat is timed from the narration's word timings (public/voice/ringingclone.words.json): actions land 0-3
// frames before their word, so a re-voiced script re-flows the whole Short.
//
// ACTION TIMELINE (clause -> story action | reactor | FX | living background | foreground parallax | camera)
//  hook  "never let your phone talk" -> hacker taps the NO PHONES TALK note | phone on the side table chirps notes + light dots out
//        the window | curtains, lamp flicker, notes | curtains at the lens | wide through the window, push in, macro, orbit
//  "dodged the FBI"      -> hacker ducks behind a newspaper | agent walks past, peers, finds nothing | moths, neighbour on the walkway |
//        tree + lamp pass the lens | follow the agent, close peek, agent close
//  "clones accounts"     -> hacker swaps numbers into a phone | pile of phones grows | blinking pile, laptop | curtain | push-in, macro pile
//  "Christmas Day ..."   -> lab screens flash, files fly out of the window | Shimomura stares, calm | scrolling text, blinking routers,
//        Christmas lights | plant, cables | tilt-up reveal from the lights, wide, screens macro, calm close
//  "voicemail giggles"   -> voicemail light blinks, notes giggle out | Shimomura flat face | router leds | desk edge | macro, close
//  "does not laugh ..."  -> Shimomura zips the bag, walks off, agent follows with a suitcase | plane crosses the window | palms |
//        bag in the lens | close, push, follow
//  "logs point to Raleigh" -> a map pin lands on RALEIGH | agent scratches head | leds | desk | map macro, marker, agent, two-shot
//  "cell call, no address" -> signal dots spread over the rooftops | tech shrugs | moths, beacon | sign, tree | RALEIGH sign macro,
//        pull-back, high wide
//  "tech finds the tower" -> tech points, beams cover the buildings | Shimomura winces | beacon blink | lamp | tower tilt-up, wide
//  "chirping every hour" -> log printout scrolls past | hacker snores on the couch (Zzz) | phone notes | printout in the lens | follow
//  "cruise the streets"  -> van rolls, antenna out | agent holds headphones, tech steers | moths | lamps pass | follow orbit
//  "nobody is on a call" -> headphones quiet, dial flatlines | agent shakes head | beacon | table | dial macro, push
//  "how do you hear ..." -> agent lifts a headphone and frowns | Shimomura raises a finger | moths | table | push
//  "beeps get faster"    -> needle jumps, beeps speed up | tech leans over the antenna, grins | notes | orbit
//  "needle swings ... 202" -> needle at the building, door sign APT 202 | all three lean | dots | push through
//  "FBI knocks"          -> agent knocks, door swings open on the pizza hacker | hacker drops it | kick | push through, pile macro
//  "caught by the phone" -> agent holds up the glowing phone | hacker slumps | phones glow | push-in
//  "You see,"            -> the red ring draws round the phone | x-ray dive into the phone, shouts to the antenna | circuit board | dive
//  "kid yelling Marco"   -> phone shouts ID to the tower | kid yells Marco, swimmers turn | water | moving dissolve
//  "antenna turns"       -> Shimomura swings the antenna, kid swims to the shout | beeps rise | water | orbit
//  "cloning hid his name" -> name tag peels off the phone, signal line runs to APT 202 | dots | pull-back reveal
//  ending                -> the phone glows alone, light dots pulse into the night, NEVER LET IT TALK on the wall | push-in, hold
import * as THREE from 'three';
import {Actor, FrameState, Light} from '../../toon/engine';
import {arm, drawToon, Outfit, Pose, poseKey} from '../../toon/cast';
import {aim, at, blinkAt, Cam, camFromKeys, clamp, E, EaseName, idle, lerp, lerp3, ramp, talk, V3} from '../../toon/motion';
import {LIGHTS} from '../../toon/lights';
import {buildWorld, CHIP, FY, LAB, POOL, TOWER_TOP, World} from './world';
import wordsJson from '../../../public/voice/ringingclone.words.json';
import voiceJson from '../../../public/voice/ringingclone.json';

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
export const DURATION = LE(LINES.length - 1) + 20;      // the punchline holds ~0.7 s

// ---------- cast (new for this Short) ----------
const CAST: Record<string, Outfit> = {
  hacker: {shirt: '#d9463f', pants: '#3a3a48', hair: 'side', hairCol: '#3a2a20', glasses: true, round: true},
  shimo: {shirt: '#3f9a5a', hood: '#2f7a46', pants: '#2f3a4a', hair: 'side', hairCol: '#1f1a1a', ponytail: '#1f1a1a', slim: true},
  agent: {shirt: '#24324f', pants: '#1f2a44', shades: '#1b1822', letters: 'FBI', lettersCol: '#ffd23a', hairCol: '#2a2020', slim: true, size: 'big'},
  tech: {shirt: '#8c8c94', pants: '#6c6c76', hat: 'cap', hatCol: '#f08a24', hatBand: '#3a3a48', moustache: true, bushy: true, hairCol: '#4a3326', size: 'big'},
  kid: {shirt: '#f2c9a0', pants: '#7a4fc2', hair: 'curly', hairCol: '#2d2018', size: 'kid', swimRing: '#ffd23a'},
  swimA: {shirt: '#f2c9a0', pants: '#2f6e9a', hat: 'beanie', hatCol: '#e8553d', size: 'teen'},
  swimB: {shirt: '#f2c9a0', pants: '#e8553d', hair: 'curly', hairCol: '#8a4a2a'},
  neighbor: {shirt: '#4ab3d9', pants: '#6b4a7a', hat: 'flat', hatCol: '#2f5fb0'},
};
type Size = 'kid' | 'teen' | 'adult' | 'big';
const PX = 2.25 / 1000;
const headOf = (size: Size = 'adult') => {
  const sc = size === 'kid' ? 0.74 : size === 'teen' ? 0.88 : 1, R = size === 'kid' ? 128 : 112;
  const py = 975 - (975 - (535 - 0.82 * R)) * sc;
  return {dy: (1000 - py) * PX - 2.25 * 0.025, r: R * 1.06 * sc * PX};
};
export type Head = {id: string; p: V3; r: number; moving?: boolean};
const headAt = (p: V3, id: string): V3 => [p[0], p[1] + headOf(CAST[id].size).dy, p[2]];

// ---------- routes: ease-in-out between keyed stops; the walk phase follows the distance travelled ----------
type Key = [number, V3];
function route(keys: Key[]) {
  const cum: number[] = [0];
  for (let i = 1; i < keys.length; i++) cum.push(cum[i - 1] + Math.hypot(keys[i][1][0] - keys[i - 1][1][0], keys[i][1][2] - keys[i - 1][1][2]));
  return (f: number): {p: V3; w: number} => {
    if (f <= keys[0][0]) return {p: keys[0][1], w: -1};
    const n = keys.length - 1;
    if (f >= keys[n][0]) return {p: keys[n][1], w: -1};
    let i = 0; while (f >= keys[i + 1][0]) i++;
    const a = keys[i], b = keys[i + 1], seg = cum[i + 1] - cum[i];
    if (seg < 0.01) return {p: lerp3(a[1], b[1], E.smooth(ramp(f, a[0], b[0]))), w: -1};
    const t = E.smooth(ramp(f, a[0], b[0]));
    return {p: lerp3(a[1], b[1], t), w: (((cum[i] + seg * t) / 1.1) % 1 + 1) % 1};
  };
}

// ---------- the beats ----------
export const B = {
  rule: cue(0, 'rule'), never: cue(0, 'never'), talk: cue(0, 'talk'), his: cue(0, 'his'), night: cue(0, 'night'), asleep: cue(0, 'asleep'),
  kevin: cue(1, 'kevin'), mitnick: cue(1, 'mitnick'), dodged: cue(1, 'dodged'), fbi: cue(1, 'fbi'), over: cue(1, 'over'), years: cue(1, '2'),
  steals: cue(2, 'steals'), clones: cue(2, 'clones'), cell: cue(2, 'cell'), accounts: cue(2, 'accounts'), nobody: cue(2, 'nobody'), trace: cue(2, 'trace'), calls: cue(2, 'calls'),
  xmas: cue(3, 'christmas'), breaks: cue(3, 'breaks'), computers: cue(3, 'computers'), san: cue(3, 'san'),
  voicemail: cue(4, 'voicemail'), giggles: cue(4, 'giggles'), technique: cue(4, 'technique'), better: cue(4, 'better'), than: cue(4, 'than'),
  expert: cue(5, 'expert'), shimo: cue(5, 'shimomura'), not: cue(5, 'not'), laugh: cue(5, 'laugh'), flies: cue(5, 'flies'), bag: cue(5, 'bag'), gear: cue(5, 'gear'),
  weeks: cue(6, 'weeks'), raleigh: cue(6, 'raleigh'), north: cue(6, 'north'), but6: cue(6, 'but'), cell6: cue(6, 'cell'),
  addr: cue(7, 'address'), signal: cue(7, 'signal'), over7: cue(7, 'over'), city: cue(7, 'city'),
  tech: cue(8, 'tech'), tower: cue(8, 'tower'), covers: cue(8, 'covers'), aparts: cue(8, 'apartments'),
  chirp: cue(9, 'chirping'), hour: cue(9, 'hour'), never9: cue(9, 'never'), off: cue(9, 'off'),
  night10: cue(10, 'night'), cruise: cue(10, 'cruise'), antenna: cue(10, 'antenna'), window: cue(10, 'window'),
  problem: cue(11, 'problem'), call: cue(11, 'call'), sits: cue(11, 'sits'), silent: cue(11, 'silent'),
  wait: cue(12, 'wait'), hear: cue(12, 'hear'), sitting: cue(12, 'sitting'),
  block: cue(13, 'block'), beeps: cue(13, 'beeps'), metal: cue(13, 'metal'), pirate: cue(13, 'pirate'),
  then14: cue(14, 'then'), needle: cue(14, 'needle'), toward: cue(14, 'toward'), building: cue(14, 'building'), second: cue(14, 'second'), apartment: cue(14, 'apartment'), n202: cue(14, '202'),
  fbi15: cue(15, 'fbi'), knocks: cue(15, 'knocks'), inside: cue(15, 'inside'), sits15: cue(15, 'sits'), pile: cue(15, 'pile'), cloned: cue(15, 'cloned'),
  man: cue(16, 'man'), trail: cue(16, 'trail'), caught: cue(16, 'caught'), phone16: cue(16, 'phone'), hide: cue(16, 'hide'),
  you: cue(17, 'you'), see: cue(17, 'see'), switched: cue(17, 'switched'), never17: cue(17, 'never'), quiet: cue(17, 'quiet'),
  every: cue(18, 'every'), shouts: cue(18, 'shouts'), id: cue(18, 'id'), tower18: cue(18, 'tower'), kid: cue(18, 'kid'), marco: cue(18, 'marco'), pool: cue(18, 'pool'),
  and19: cue(19, 'and'), turn: cue(19, 'turn'), loudest: cue(19, 'loudest'), louder: cue(19, 'louder'), step: cue(19, 'step'),
  cloning: cue(20, 'cloning'), name: cue(20, 'name'), never20: cue(20, 'never'), where: cue(20, 'where'), started: cue(20, 'started'),
  on21: cue(21, 'on'), table: cue(21, 'table'), phone21: cue(21, 'phone'), shouting: cue(21, 'shouting'), dark: cue(21, 'dark'),
};

// ---------- places ----------
const HDESK: V3 = [1.55, FY, -6.55], HCOUCH: V3 = [-0.25, FY, -5.5], HDOOR: V3 = [-1.9, FY, -3.6];
const AGDOOR: V3 = [-2.45, FY, 0.1], AGIN: V3 = [-0.9, FY, -4.7], HSLUMP: V3 = [-2.6, FY, -4.3];
const PHONE: V3 = [0.55, FY + 0.94, -4.3];
const TBL: V3 = [-2.5, 0.16, 4.0];
const AG_T: V3 = [-4.4, 0.16, 4.4], TECH_T: V3 = [-0.9, 0.16, 4.4], SH_T: V3 = [0.6, 0.16, 4.2];
const L = (x: number, y: number, z: number): V3 => [LAB[0] + x, y, z];
const PL = (x: number, y: number, z: number): V3 => [POOL[0] + x, y, z];
const SHL: V3 = L(-0.6, 0, -1.9), SHM: V3 = L(1.2, 0, 1.7), AGM: V3 = L(2.6, 0, 1.5);
const KID: V3 = PL(1.4, -0.45, 0.6), SWA: V3 = PL(-2.4, -0.45, 1.8), SWB: V3 = PL(3.2, -0.45, -0.8), SHP: V3 = PL(3.6, 0, 4.3);
const STH: V3 = [3.0, 0.16, 3.2];
const agentSt = route([[146, [-5.0, 0.16, 3.9]], [205, [0.9, 0.16, 3.9]], [226, [0.9, 0.16, 3.9]], [264, [6.4, 0.16, 3.9]]]);
const neighbor = route([[140, [-6.5, FY, 0.2]], [250, [4.8, FY, 0.2]]]);
const vanX = (f: number) => (f < 1229 ? -70 : lerp(-34, 12, E.smooth(ramp(f, 1229, 1348))));
const VAN_Y = 0.45, VAN_Z = 6.4;
const vanAgent = (f: number): V3 => [vanX(f) + 1.0, VAN_Y, VAN_Z], vanTech = (f: number): V3 => [vanX(f) + 1.75, VAN_Y, VAN_Z];
const shimoLab = route([[600, SHL], [676, SHL], [684, [LAB[0] - 0.4, 0, -1.6]], [738, L(3.9, 0, -0.4)]]);
const agentLab = route([[700, L(-3.4, 0, 1.2)], [740, L(3.0, 0, 0.9)]]);

// ---------- camera ----------
type Aim = {X?: number; Y?: number; R: number; r?: number; fov?: number; az?: number; el?: number; roll?: number};
type Pt = V3 | ((f: number) => V3);
type Shot = {f: number; move?: number; ease?: EaseName; cut?: boolean; tgt?: Pt; aim?: Aim; pos?: Pt; look?: Pt; fov?: number; roll?: number;
  orbit?: number; push?: number; dlook?: V3; room?: 'apt' | 'lab'};
const pt = (p: Pt, f: number): V3 => (typeof p === 'function' ? p(f) : p);
const orbitAbout = (pos: V3, look: V3, deg: number): V3 => {
  const a = (deg * Math.PI) / 180, x = pos[0] - look[0], z = pos[2] - look[2];
  return [look[0] + x * Math.cos(a) + z * Math.sin(a), pos[1], look[2] - x * Math.sin(a) + z * Math.cos(a)];
};
const HH = (p: V3, id: string): V3 => headAt(p, id);
const hackerAtDesk = HH(HDESK, 'hacker'), hackerAtCouch = HH(HCOUCH, 'hacker');
const mid = (a: V3, b: V3): V3 => lerp3(a, b, 0.5);
const agentStH = (f: number) => HH(agentSt(f).p, 'agent');
const vanAgentH = (f: number) => HH(vanAgent(f), 'agent'), vanTechH = (f: number) => HH(vanTech(f), 'tech');
const kidPos = (f: number): V3 => lerp3(KID, PL(-0.4, -0.72, 2.6), E.smooth(ramp(f, B.and19 + 8, B.step + 10)));
const kidH = (f: number) => HH(kidPos(f), 'kid');
const shimoLabH =(f: number) => HH(shimoLab(f).p, 'shimo');
const midLab = mid(HH(SHM, 'shimo'), HH(AGM, 'agent')), midT = mid(HH(AG_T, 'agent'), HH(SH_T, 'shimo'));
const DIAL: V3 = [TBL[0] - 0.1, 1.37, TBL[2] + 0.2];
const MAPPT: V3 = L(4.9, 2.34, 2.92);
const SHOTS: Shot[] = [
  // ---- hook: the apartment, seen through the window, then in ----
  {f: 0, cut: true, tgt: hackerAtDesk, aim: {X: 730, Y: 900, R: 100, fov: 38, az: -6, el: 2, roll: -3}, orbit: 0.06},
  {f: B.never - 3, tgt: hackerAtDesk, aim: {X: 560, Y: 820, R: 160, fov: 52, az: -14, el: 2, roll: 2}, room: 'apt'},
  {f: B.his - 6, pos: [1.2, FY + 1.3, -2.9], look: PHONE, fov: 30, roll: 3, room: 'apt', orbit: 0.2},
  {f: B.night - 6, tgt: hackerAtCouch, aim: {X: 480, Y: 900, R: 105, fov: 42, az: 20, el: 4, roll: -2}},
  {f: B.asleep - 6, tgt: hackerAtCouch, aim: {X: 540, Y: 880, R: 170, fov: 52, az: -16, el: 2, roll: 3}, room: 'apt'},
  // ---- the FBI walks past ----
  {f: 140, ease: 'smooth', move: 14, tgt: HH(STH, 'hacker'), aim: {X: 700, Y: 880, R: 110, fov: 40, az: -18, el: 4, roll: -3}},
  {f: B.dodged - 4, tgt: agentStH, aim: {X: 420, Y: 900, R: 110, fov: 40, az: 12, el: 3, roll: 2}},
  {f: B.over - 4, tgt: HH(STH, 'hacker'), aim: {X: 540, Y: 880, R: 175, fov: 36, az: 10, el: 5, roll: -2}},
  {f: 222, tgt: agentStH, aim: {X: 600, Y: 880, R: 150, fov: 38, az: -25, el: 2, roll: 3}},
  // ---- he clones phones ----
  {f: 238, ease: 'smooth', move: 14, tgt: hackerAtDesk, aim: {X: 560, Y: 880, R: 140, fov: 50, az: -12, el: 4, roll: -2}, room: 'apt'},
  {f: B.clones - 3, tgt: hackerAtDesk, aim: {X: 540, Y: 800, R: 195, fov: 50, az: 14, el: -4, roll: 3}, room: 'apt'},
  {f: B.cell - 2, pos: [1.6, FY + 1.6, -3.4], look: [2.5, FY + 1.0, -5.9], fov: 30, roll: -3, room: 'apt', orbit: 0.2},
  {f: B.nobody - 4, tgt: hackerAtDesk, aim: {X: 640, Y: 900, R: 95, fov: 40, az: -8, el: 3, roll: -3}},
  {f: B.calls - 8, tgt: hackerAtDesk, aim: {X: 540, Y: 800, R: 200, fov: 50, az: -6, el: 0, roll: 2}, room: 'apt'},
  // ---- the lab ----
  {f: 389, ease: 'smooth', move: 14, pos: L(0.6, 2.2, 0.3), look: L(0.8, 2.3, -3.7), fov: 34, roll: -3, dlook: [0, -1.1, 0], room: 'lab'},
  {f: B.breaks - 3, tgt: HH(SHL, 'shimo'), aim: {X: 620, Y: 850, R: 90, fov: 42, az: 12, el: 2, roll: 2}, room: 'lab'},
  {f: B.computers - 4, pos: L(-1.6, 1.4, 1.0), look: L(-2.4, 1.3, -3.0), fov: 32, roll: 3, room: 'lab', orbit: -0.25},
  {f: B.san - 3, tgt: HH(SHL, 'shimo'), aim: {X: 540, Y: 860, R: 170, fov: 36, az: -10, el: 2, roll: -2}, room: 'lab'},
  {f: B.voicemail - 2, pos: L(-2.6, 1.5, -1.2), look: L(-2.9, 1.3, -3.0), fov: 28, roll: 2, room: 'lab', push: 1.5},
  {f: B.technique - 3, tgt: HH(SHL, 'shimo'), aim: {X: 480, Y: 900, R: 185, fov: 36, az: 15, el: -2, roll: 3}, room: 'lab'},
  {f: B.better - 2, tgt: HH(SHL, 'shimo'), aim: {X: 640, Y: 900, R: 100, fov: 42, az: -18, el: 6, roll: -3}, room: 'lab'},
  // ---- Shimomura does not laugh, flies east ----
  {f: B.expert - 4, tgt: HH(SHL, 'shimo'), aim: {X: 540, Y: 860, R: 150, fov: 38, az: 6, el: 0, roll: 0}, room: 'lab'},
  {f: B.not - 8, tgt: HH(SHL, 'shimo'), aim: {X: 540, Y: 800, R: 215, fov: 34, az: -8, el: -3, roll: -2}, room: 'lab', push: 1.4},
  {f: B.flies - 5, tgt: shimoLabH, aim: {X: 480, Y: 900, R: 85, fov: 44, az: -20, el: 4, roll: 3}, room: 'lab'},
  {f: B.bag - 3, tgt: shimoLabH, aim: {X: 540, Y: 700, R: 120, fov: 36, az: 10, el: 0, roll: -2}, room: 'lab'},
  {f: B.gear - 1, tgt: shimoLabH, aim: {X: 380, Y: 880, R: 100, fov: 42, az: -10, el: 2, roll: 2}, room: 'lab'},
  // ---- the map ----
  {f: 739, ease: 'smooth', move: 14, pos: L(1.6, 2.25, 2.4), look: L(4.95, 2.2, 2.6), fov: 36, roll: 2, room: 'lab', orbit: 0.2},
  {f: B.raleigh - 3, pos: L(2.9, 2.4, 2.7), look: MAPPT, fov: 28, roll: -3, room: 'lab', orbit: 0.3},
  {f: B.north - 3, tgt: HH(AGM, 'agent'), aim: {X: 540, Y: 880, R: 170, fov: 36, az: -14, el: 2, roll: 2}, room: 'lab'},
  {f: B.but6 - 2, tgt: HH(SHM, 'shimo'), aim: {X: 560, Y: 860, R: 160, fov: 36, az: 10, el: 0, roll: -2}, room: 'lab'},
  {f: B.cell6 - 2, tgt: midLab, aim: {X: 540, Y: 900, R: 110, fov: 40, az: 8, el: 3, roll: 2}, room: 'lab'},
  // ---- a cell call has no address ----
  {f: 866, ease: 'smooth', move: 14, pos: [17.2, 2.5, 8.4], look: [20, 2.7, 4.2], fov: 34, roll: -3, orbit: 0.2},
  {f: B.addr - 12, tgt: HH([7.6, 0.16, 3.3], 'tech'), aim: {X: 560, Y: 860, R: 70, fov: 44, az: -20, el: 8, roll: -3}},
  {f: B.signal - 12, pos: [-2, 3, 14], look: [-14, 8, -6], fov: 48, roll: 2, orbit: 0.15},
  {f: B.over7 - 3, pos: [14, 14, 18], look: [-8, 6, -6], fov: 52, roll: -2, orbit: -0.2},
  {f: B.city - 5, tgt: HH([7.6, 0.16, 3.3], 'tech'), aim: {X: 540, Y: 880, R: 165, fov: 36, az: 12, el: 2, roll: 2}},
  // ---- the tower ----
  {f: 995, tgt: HH([7.6, 0.16, 3.3], 'tech'), aim: {X: 500, Y: 860, R: 150, fov: 38, az: -20, el: 2, roll: -3}},
  {f: B.tower - 18, pos: [-28, 1.5, -2], look: [-33.5, 4, -14], fov: 46, roll: 3, dlook: [0, 10, 0], orbit: 0.2},
  {f: B.covers - 6, pos: [-6, 9, 22], look: [-12, 8, -6], fov: 54, roll: -2, orbit: 0.25},
  {f: B.aparts - 6, pos: [10, 6, 12], look: [-4, 5, -1], fov: 40, roll: 2, orbit: -0.2},
  {f: 1112, tgt: HH([9.2, 0.16, 3.4], 'shimo'), aim: {X: 500, Y: 870, R: 165, fov: 36, az: -25, el: 2, roll: 2}},
  // ---- the snoring phone ----
  {f: 1121, ease: 'smooth', move: 14, tgt: hackerAtCouch, aim: {X: 500, Y: 860, R: 130, fov: 50, az: 18, el: 2, roll: -3}, room: 'apt'},
  {f: B.chirp - 3, pos: [-0.6, FY + 1.3, -3.1], look: PHONE, fov: 28, roll: 2, room: 'apt', orbit: -0.2},
  {f: B.hour - 3, tgt: hackerAtCouch, aim: {X: 700, Y: 900, R: 95, fov: 42, az: -10, el: 6, roll: -2}},
  {f: B.never9 - 3, tgt: hackerAtCouch, aim: {X: 540, Y: 860, R: 190, fov: 50, az: 10, el: 0, roll: 2}, room: 'apt'},
  // ---- the van ----
  {f: 1226, ease: 'smooth', move: 14, tgt: vanAgentH, aim: {X: 500, Y: 900, R: 60, fov: 40, az: -30, el: 6, roll: -3}},
  {f: B.cruise + 4, tgt: vanAgentH, aim: {X: 560, Y: 900, R: 95, fov: 40, az: 35, el: 3, roll: 2}},
  {f: B.antenna - 3, tgt: vanAgentH, aim: {X: 480, Y: 880, R: 150, fov: 36, az: -40, el: 6, roll: -3}},
  {f: B.window - 6, tgt: vanTechH, aim: {X: 600, Y: 880, R: 150, fov: 36, az: 25, el: 2, roll: 3}},
  // ---- the dial goes quiet ----
  {f: 1345, ease: 'smooth', move: 14, pos: [-2.2, 1.5, 5.6], look: DIAL, fov: 28, roll: 2, push: 1.2},
  {f: B.problem + 14, tgt: HH(AG_T, 'agent'), aim: {X: 540, Y: 860, R: 150, fov: 38, az: 12, el: 0, roll: -2}},
  {f: B.sits - 12, pos: [-2.5, 2.2, 10], look: [-2.0, 1.2, 4.2], fov: 40, roll: -2, orbit: 0.2},
  {f: B.sits + 2, tgt: HH(AG_T, 'agent'), aim: {X: 540, Y: 850, R: 200, fov: 34, az: -8, el: 0, roll: 2}},
  {f: B.wait - 4, tgt: HH(AG_T, 'agent'), aim: {X: 500, Y: 850, R: 190, fov: 34, az: 14, el: 0, roll: 2}},
  {f: B.hear - 3, tgt: HH(SH_T, 'shimo'), aim: {X: 560, Y: 850, R: 170, fov: 36, az: -12, el: 2, roll: -2}},
  {f: B.sitting - 3, tgt: midT, aim: {X: 540, Y: 900, R: 105, fov: 40, az: 10, el: 2, roll: 2}},
  // ---- the beeps get faster ----
  {f: B.block - 3, tgt: HH(TECH_T, 'tech'), aim: {X: 540, Y: 900, R: 75, fov: 42, az: -35, el: 6, roll: 2}, orbit: 0.35},
  {f: B.beeps - 4, pos: [-3.2, 1.55, 5.4], look: DIAL, fov: 28, roll: -2, push: 1.2},
  {f: B.metal - 2, tgt: HH(SH_T, 'shimo'), aim: {X: 560, Y: 860, R: 120, fov: 38, az: 20, el: 2, roll: 3}},
  {f: B.pirate - 1, tgt: HH(TECH_T, 'tech'), aim: {X: 520, Y: 870, R: 170, fov: 36, az: -14, el: 2, roll: -2}},
  // ---- the needle swings to apartment 202 ----
  {f: B.then14 - 3, pos: [-2.2, 1.55, 5.2], look: DIAL, fov: 24, roll: 3, push: 1.0},
  {f: B.toward - 4, pos: [-3, 2.0, 9], look: [-2.5, FY, -1], fov: 46, roll: -2, orbit: 0.2},
  {f: B.second - 2, pos: [-2.5, 2.6, 6.5], look: [-2.45, FY + 0.8, -0.5], fov: 36, roll: 2, dlook: [0, 0.8, 0]},
  {f: B.apartment - 3, pos: [-2.3, FY + 1.3, 2.6], look: [-2.45, FY + 1.8, -0.88], fov: 26, roll: -3, push: 1.5},
  // ---- the knock ----
  {f: 1806, ease: 'smooth', move: 12, tgt: HH(AGDOOR, 'agent'), aim: {X: 520, Y: 860, R: 150, fov: 38, az: -22, el: -3, roll: -3}},
  {f: B.knocks - 4, tgt: HH(AGDOOR, 'agent'), aim: {X: 560, Y: 850, R: 200, fov: 34, az: 8, el: -2, roll: 2}},
  {f: B.knocks + 10, tgt: HH(HDOOR, 'hacker'), aim: {X: 540, Y: 880, R: 140, fov: 38, az: -12, el: 0, roll: -2}, orbit: 0.1},
  {f: B.inside - 4, tgt: HH(HDOOR, 'hacker'), aim: {X: 540, Y: 860, R: 260, fov: 34, az: 5, el: 0, roll: 2}, ease: 'out'},
  {f: B.sits15 + 2, pos: [1.0, FY + 1.5, -3.6], look: [2.5, FY + 1.0, -5.9], fov: 30, roll: -2, room: 'apt', orbit: 0.2},
  {f: B.cloned - 4, tgt: hackerAtDesk, aim: {X: 540, Y: 880, R: 140, fov: 50, az: 10, el: 2, roll: 2}, room: 'apt'},
  // ---- caught ----
  {f: 1930, ease: 'smooth', move: 12, tgt: HH(AGIN, 'agent'), aim: {X: 540, Y: 860, R: 150, fov: 50, az: -10, el: 0, roll: -2}, room: 'apt'},
  {f: B.trail - 3, tgt: HH(HSLUMP, 'hacker'), aim: {X: 540, Y: 870, R: 190, fov: 50, az: 12, el: -2, roll: 3}, room: 'apt'},
  {f: B.caught - 2, pos: [-0.5, FY + 1.7, -2.2], look: [-0.55, FY + 1.65, -4.7], fov: 36, roll: -3, room: 'apt', orbit: 0.2},
  {f: B.hide - 14, tgt: HH(HSLUMP, 'hacker'), aim: {X: 540, Y: 880, R: 170, fov: 50, az: -8, el: 0, roll: 2}, room: 'apt'},
  // ---- "You see," the red ring and the x-ray dive ----
  {f: 2034, ease: 'smooth', move: 8, pos: [0.9, FY + 1.25, -2.6], look: PHONE, fov: 30, roll: 2, room: 'apt'},
  {f: 2062, ease: 'smooth', move: 7, pos: [0.55, FY + 0.6, -3.8], look: [0.55, FY + 0.2, -4.3], fov: 44, roll: 0},
  {f: 2069, ease: 'smooth', move: 9, pos: [0.55, -8, -4], look: [0.55, -14, -3.5], fov: 50, roll: 0},
  {f: 2078, ease: 'out', move: 10, pos: [CHIP[0] + 0.5, CHIP[1] + 1.6, CHIP[2] + 3.0], look: [CHIP[0] + 0.5, CHIP[1] + 1.4, CHIP[2] - 3], fov: 50, roll: -2, orbit: 0.3},
  {f: B.never17 - 4, pos: [CHIP[0] + 2.6, CHIP[1] + 1.4, CHIP[2] + 2.2], look: [CHIP[0] + 3.4, CHIP[1] + 2.2, CHIP[2] - 2.6], fov: 44, roll: 3, orbit: -0.3},
  {f: B.quiet - 6, pos: [CHIP[0] - 1, CHIP[1] + 1.2, CHIP[2] + 2.5], look: [CHIP[0], CHIP[1] + 2.3, CHIP[2] - 3.3], fov: 40, roll: -2, push: 1.5},
  // ---- the pool: a kid yelling Marco ----
  {f: 2133, ease: 'smooth', move: 14, pos: PL(-5.2, 1.0, 6.6), look: PL(-6.2, 0.75, 4.7), fov: 30, roll: 2, orbit: 0.2},
  {f: B.shouts - 5, pos: PL(-3, 2.0, 8), look: PL(-9, 3, -4), fov: 48, roll: -2, orbit: 0.2},
  {f: B.tower18 - 4, pos: PL(-10, 2.5, -6), look: PL(-14, 7, -14), fov: 40, roll: 3, orbit: -0.2},
  {f: B.kid - 12, tgt: kidH, aim: {X: 540, Y: 870, R: 170, fov: 38, az: -12, el: 14, roll: -2}},
  {f: B.marco - 3, tgt: kidH, aim: {X: 540, Y: 900, R: 85, fov: 44, az: 15, el: 20, roll: 2}, orbit: 0.3},
  {f: B.pool - 3, pos: PL(6, 7, 9.5), look: PL(0, -0.4, 0), fov: 48, roll: -2, orbit: 0.25},
  // ---- the antenna turns ----
  {f: 2274, tgt: HH(SHP, 'shimo'), aim: {X: 500, Y: 850, R: 150, fov: 38, az: -18, el: 2, roll: -3}},
  {f: B.turn - 2, tgt: kidH, aim: {X: 540, Y: 900, R: 80, fov: 42, az: 25, el: 18, roll: 2}, orbit: 0.4},
  {f: B.loudest + 4, tgt: kidH, aim: {X: 540, Y: 880, R: 160, fov: 38, az: -10, el: 14, roll: -2}},
  {f: B.louder - 2, tgt: HH(SHP, 'shimo'), aim: {X: 560, Y: 860, R: 130, fov: 38, az: 15, el: 2, roll: 3}},
  {f: B.step - 6, tgt: kidH, aim: {X: 540, Y: 870, R: 200, fov: 36, az: 6, el: 12, roll: -2}},
  // ---- the name peels off, the signal started at APT 202 ----
  {f: 2398, ease: 'smooth', move: 12, pos: [0.95, FY + 1.3, -3.3], look: [0.55, FY + 1.0, -4.3], fov: 28, roll: 2, room: 'apt', orbit: 0.2},
  {f: B.name - 4, pos: [-0.3, FY + 1.5, -3.0], look: [0.4, FY + 1.2, -4.6], fov: 34, roll: -2, room: 'apt'},
  {f: B.never20 - 3, pos: [-2.6, FY + 1.8, -3.0], look: [0.3, FY + 1.1, -5.0], fov: 46, roll: 2, room: 'apt', orbit: 0.2},
  {f: B.where - 4, pos: [-6, FY + 2.4, 8], look: [-2.5, FY + 1.2, -1], fov: 46, roll: -2, orbit: 0.15},
  {f: B.started - 4, pos: [-1.0, FY + 1.0, 2.5], look: [-2.45, FY + 1.7, -0.9], fov: 30, roll: 3},
  // ---- the ending ----
  {f: 2510, ease: 'smooth', move: 12, pos: [1.6, FY + 1.3, 2.4], look: [0.55, FY + 0.9, -5.0], fov: 40, roll: -2, orbit: 0.1},
  {f: B.phone21 - 3, pos: [1.0, FY + 1.1, -1.8], look: PHONE, fov: 32, roll: 2, room: 'apt', orbit: -0.15},
  {f: B.shouting - 4, pos: [0.2, FY + 1.5, -2.0], look: [0.4, FY + 1.3, -5.2], fov: 46, roll: -1, room: 'apt', push: 1.0},
];
SHOTS.forEach((s, i) => { s.move = s.move ?? 12; if (i && s.f < SHOTS[i - 1].f + 3) throw new Error(`shot at ${s.f} starts too early after ${SHOTS[i - 1].f}`); });

function fit(pos: V3, room?: 'apt' | 'lab'): V3 {
  const c = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
  if (room === 'apt' && pos[2] < 0.2) {
    const z = pos[2] > -1.6 ? (pos[2] > -0.8 ? pos[2] : -1.6) : pos[2];
    return [c(pos[0], -3.15, 3.15), c(pos[1], FY + 0.5, FY + 3.0), z < -0.8 ? c(z, -6.4, -1.55) : z];
  }
  if (room === 'lab') return [c(pos[0], LAB[0] - 4.7, LAB[0] + 4.7), c(pos[1], 0.35, 3.6), c(pos[2], -3.4, 7)];
  return pos;
}
function shotCam(s: Shot, i: number, f: number): Cam {
  const u = clamp(f - s.f - (s.move ?? 12), 0, 140), rate = s.orbit ?? (i % 2 ? 0.1 : -0.1);
  if (s.tgt && s.aim) {
    const a = s.aim, c = aim(pt(s.tgt, f), {...a, az: (a.az ?? 0) + rate * u, fov: (a.fov ?? 40) * (1 - 0.0003 * u * (s.push ?? 1)), roll: (a.roll ?? 0) * (1 - u / 160)});
    return {pos: fit(c.pos, s.room), look: c.look, fov: c.fov, roll: c.roll};
  }
  const look0 = pt(s.look as Pt, f), look: V3 = [look0[0] + (s.dlook?.[0] ?? 0) * u / 100, look0[1] + (s.dlook?.[1] ?? 0) * u / 100, look0[2] + (s.dlook?.[2] ?? 0) * u / 100];
  const pos = orbitAbout(pt(s.pos as Pt, f), look, rate * u);
  const t = (look[0] - pos[0]) * 0.0008 * u * (s.push ?? 1), t2 = (look[1] - pos[1]) * 0.0008 * u * (s.push ?? 1), t3 = (look[2] - pos[2]) * 0.0008 * u * (s.push ?? 1);
  return {pos: fit([pos[0] + t, pos[1] + t2, pos[2] + t3], s.room), look, fov: (s.fov ?? 40) * (1 - 0.0002 * u), roll: (s.roll ?? 0) * (1 - u / 160)};
}
const KICKS = [{f: B.knocks, a: 0.8}, {f: B.knocks + 14, a: 0.5}, {f: B.caught, a: 0.6}, {f: B.marco, a: 0.4}, {f: B.breaks, a: 0.5}, {f: B.raleigh + 8, a: 0.6}];
const camCache = new Map<number, Cam>();
function rawCam(f: number): Cam {
  let i = 0; while (i + 1 < SHOTS.length && f >= SHOTS[i + 1].f) i++;
  const s = SHOTS[i], cur = shotCam(s, i, f);
  if (i === 0 || s.cut) return cur;
  const m = E[s.ease ?? 'outHard'](ramp(f, s.f, s.f + (s.move ?? 12)));
  if (m >= 1) return cur;
  const prev = shotCam(SHOTS[i - 1], i - 1, f);
  return {pos: lerp3(prev.pos, cur.pos, m), look: lerp3(prev.look, cur.look, m), fov: lerp(prev.fov, cur.fov, m), roll: lerp(prev.roll, cur.roll, m)};
}
export function camAt(f: number): Cam {
  const hit = camCache.get(f); if (hit) return hit;
  const r = rawCam(f);
  const c = camFromKeys([{f: 0, pos: r.pos, look: r.look, fov: r.fov, roll: r.roll}], f, {kicks: KICKS, creep: 0});
  if (camCache.size > 400) camCache.clear();
  camCache.set(f, c); return c;
}

// ---------- light ----------
const mixCol = (a: string, b: string, t: number) => `#${new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString()}`;
const mixLight = (a: Light, b: Light, t: number): Light => {
  if (t <= 0.001) return a; if (t >= 0.999) return b;
  const n = (x: number, y: number) => lerp(x, y, t), c = (x: string, y: string) => mixCol(x, y, t);
  return {sky: c(a.sky, b.sky), ground: c(a.ground, b.ground), hemi: n(a.hemi, b.hemi), sun: c(a.sun, b.sun), sunI: n(a.sunI, b.sunI), az: n(a.az, b.az), el: n(a.el, b.el),
    fog: c(a.fog, b.fog), fogNear: n(a.fogNear, b.fogNear), fogFar: n(a.fogFar, b.fogFar), skyTop: c(a.skyTop, b.skyTop), skyHor: c(a.skyHor, b.skyHor),
    sunDisc: b.sunDisc ?? a.sunDisc, sunSize: n(a.sunSize ?? 0, b.sunSize ?? 0), sat: n(a.sat, b.sat), gain: c(a.gain ?? '#ffffff', b.gain ?? '#ffffff'),
    lift: c(a.lift ?? '#000000', b.lift ?? '#000000'), vig: n(a.vig ?? 0.2, b.vig ?? 0.2)};
};
const NIGHT = {...LIGHTS.night, hemi: 1.15}, INTERIOR = LIGHTS.interior;
function lightAt(cam: Cam): Light {
  const [x, y, z] = cam.pos;
  const wApt = Math.abs(x) < 9 && y > FY - 1.2 && y < FY + 4 && z < 3.2 ? clamp((3.2 - z) / 2.4) : 0;
  const wLab = ramp(-x, 40, 80), wPool = ramp(x, 120, 170), wChip = ramp(-y, 8, 16);
  let l = mixLight(NIGHT, INTERIOR, Math.max(wApt, wLab));
  l = mixLight(l, LIGHTS.golden, wPool);
  return mixLight(l, LIGHTS.stage, wChip);
}

// ---------- world animation ----------
let W: World | null = null;
const show = (m: THREE.Object3D, on: boolean) => { m.visible = on; };
type Fx = {pos: V3; s: number; c?: number; spin?: number};
/** things that flow from a to b: one every `every` frames, each lives `life` frames */
function stream(out: Fx[], f: number, a: V3, b: V3, f0: number, f1: number, every: number, life: number, arc = 0.3, jit = 0.15, size = 1): void {
  for (let t0 = f0, k = 0; t0 <= f1; t0 += every, k++) {
    const age = f - t0; if (age < 0 || age > life) continue;
    const t = age / life, j = Math.sin(k * 12.9898) * jit, j2 = Math.cos(k * 78.233) * jit;
    const p = lerp3(a, b, t);
    out.push({pos: [p[0] + j, p[1] + arc * Math.sin(t * Math.PI) + j2 * 0.6, p[2] + j2], s: size * Math.sqrt(Math.sin(t * Math.PI)), c: k, spin: Math.sin(age * 0.2 + k) * 0.4});
  }
}
const BEEPS: number[] = []; for (let t = B.block + 6; t < B.then14 - 6; t += Math.round(lerp(26, 5, ramp(t, B.block, B.then14 - 8)))) BEEPS.push(t);
const LOUD: number[] = []; for (let t = B.turn; t < B.step + 8; t += Math.round(lerp(22, 5, ramp(t, B.turn, B.step)))) LOUD.push(t);
const APT_CHIRP = (f: number) => (f < 142) || (f >= 1126 && f < 1230) || (f >= 2036 && f < 2078) || f >= 2398;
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
const RING0 = B.you + 4, RING1 = 2072;
const PIZZA_DROP = B.knocks + 22;

function updateWorld(f: number) {
  const w = W as World, cam = camAt(f), camV = new THREE.Vector3(...cam.pos);
  const notes: Fx[] = [], dots: Fx[] = [];
  const PH: V3 = [PHONE[0], PHONE[1] + 0.2, PHONE[2]];
  // --- the chirping phone (apartment): notes up, light dots out of the window ---
  if (APT_CHIRP(f)) {
    const f0 = f < 300 ? 0 : f < 1500 ? 1126 : f < 2100 ? 2036 : 2398;
    stream(notes, f, PH, [PH[0] + 0.1, PH[1] + 1.2, PH[2] + 0.1], f0, 3000, 17, 34, 0.1, 0.12, 0.9);
    stream(dots, f, PH, [1.3, FY + 1.4, 1.6], f0, 3000, 5, 26, 0.35, 0.3, 1.0);
  }
  // --- lab: voicemail giggles, files fly out of the window ---
  const VM: V3 = L(-2.9, 1.5, -2.8);
  stream(notes, f, VM, [VM[0] + 0.4, VM[1] + 1.0, VM[2] + 1.4], B.giggles - 4, B.than + 10, 11, 26, 0.2, 0.15, 1.0);
  w.files.forEach((m, i) => {
    const t0 = B.breaks - 2 + i * 6, age = (f - t0) % 48, on = f >= t0 && f < B.san + 20;
    if (!on) { m.position.set(0, -50, 0); return; }
    const t = age / 48, p = lerp3(L(-2.6 + (i % 3) * 0.3, 1.4, -2.7), L(3.0, 2.6, -4.2), E.smooth(t));
    m.position.set(p[0], p[1] + 0.5 * Math.sin(t * Math.PI), p[2]); m.rotation.set(t * 5 + i, t * 3, t * 2); m.scale.setScalar(Math.sin(t * Math.PI) ** 0.4);
  });
  // --- signal dots spread over the rooftops, the beams ---
  const SIG0 = B.addr, SIG1 = B.tower + 40;
  for (let k = 0; k < 3; k++) stream(dots, f, [TOWER_TOP[0], TOWER_TOP[1] - 1 - k, TOWER_TOP[2] + 1], [TOWER_TOP[0] + 20 + k * 12, 7 - k * 1.5, -5 + k * 2], SIG0 + k * 3, SIG1, 7, 70, 2.5, 0.8, 2.2);
  w.beams.forEach((b, i) => { show(b, f >= B.tower - 4 && f < B.chirp + 8); (b.material as THREE.MeshBasicMaterial).opacity = 0.1 * ramp(f, B.tower, B.covers + 6) * (0.8 + 0.2 * Math.sin(f * 0.2 + i)); });
  // --- beeps (quiet at first, faster and faster) and the shouts rising at the pool ---
  BEEPS.forEach((t0, k) => { const age = f - t0; if (age < 0 || age > 22) return; const t = age / 22; notes.push({pos: [DIAL[0] + 0.3 + 0.2 * t, DIAL[1] + 0.2 + 0.7 * t, DIAL[2] + 0.1], s: Math.sin(t * Math.PI) ** 0.5 * (0.7 + 0.5 * ramp(t0, B.block, B.then14)), c: k, spin: 0.3 * Math.sin(age)}); });
  LOUD.forEach((t0, k) => { const age = f - t0; if (age < 0 || age > 22) return; const t = age / 22; const a = PL(3.6, 3.2 + 0.7 * t, 4.3); notes.push({pos: a, s: Math.sin(t * Math.PI) ** 0.5 * (0.8 + 0.8 * ramp(t0, B.turn, B.step)), c: k, spin: 0.3 * Math.sin(age)}); });
  // --- the needle: dead flat, then wandering, jumping, then swinging hard toward the building ---
  const wander = 0.5 * Math.sin(f * 0.21) + 0.3 * Math.sin(f * 0.63);
  const flat = f < B.problem ? -0.95 : f < B.block ? -1.05 + 0.02 * Math.sin(f * 0.5) : f < B.then14 ? lerp(-0.6, 0.4, ramp(f, B.block, B.then14)) + wander * lerp(0.2, 0.8, ramp(f, B.block, B.then14)) : lerp(0.4, 1.35, E.out(ramp(f, B.then14, B.toward)));
  w.needle.rotation.z = -flat;
  // --- the pool: shouts (bubbles) to the tower and Marco ---
  w.bubbles.forEach((b, i) => {
    let vis = false, p: V3 = [0, -50, 0], s = 1;
    if (i === 0) { const t = ramp(f, B.shouts, B.tower18 + 4); vis = t > 0 && t < 1; p = lerp3(PL(-6.2, 1.6, 4.7), PL(-12, 5.5, -10), E.smooth(t)); s = 1.4 - 0.5 * t; }
    if (i === 1) { const t = ramp(f, B.id - 2, B.id + 26); vis = t > 0 && t < 1; p = lerp3(PL(-6.0, 1.4, 4.6), PL(-9, 3.6, 0), E.out(t)); s = Math.sin(t * Math.PI) * 1.2; }
    if (i === 2) { const t = ramp(f, B.marco - 2, B.marco + 40); vis = t > 0 && t < 1; p = [KID[0] + 0.5, KID[1] + 2.4 + 0.3 * t, KID[2] + 0.3]; s = E.back(ramp(t, 0, 0.2)) * (1 - ramp(t, 0.7, 1)) * 1.6; }
    show(b, vis && s > 0.02); b.position.set(...p); b.lookAt(camV); b.scale.setScalar(Math.max(0.001, s));
  });
  // --- inside the phone: ID shouts run from the antenna to the far wall ---
  if (f >= 2078 && f < 2136) {
    const A: V3 = [CHIP[0] + 3.4, CHIP[1] + 2.9, CHIP[2] - 2.6];
    stream(dots, f, A, [CHIP[0] - 3.2, CHIP[1] + 2.2, CHIP[2] - 0.5], 2078, 2136, 4, 30, 0.5, 0.2, 1.6);
    stream(notes, f, A, [CHIP[0] - 1.0, CHIP[1] + 3.0, CHIP[2] + 1.0], 2080, 2136, 14, 34, 0.6, 0.3, 1.1);
  }
  // --- the name tag peels off the phone; the signal runs back to APT 202; the ending pulses ---
  const tg = ramp(f, B.cloning + 14, B.name + 6), tgv = f >= B.cloning + 10 && f < B.never20 + 14;
  show(w.nameTag, tgv);
  if (tgv) {
    const p = lerp3([PHONE[0] - 0.05, PHONE[1] + 0.05, PHONE[2] + 0.2], [PHONE[0] - 0.9, PHONE[1] + 1.4, PHONE[2] + 0.8], E.smooth(tg));
    w.nameTag.position.set(p[0], p[1], p[2]); w.nameTag.lookAt(camV); w.nameTag.rotateZ(0.5 * E.smooth(tg) + 0.1 * Math.sin(f * 0.3)); w.nameTag.scale.setScalar(lerp(0.5, 1.1, E.out(tg)) * (1 - ramp(f, B.never20 + 6, B.never20 + 14)));
  }
  stream(dots, f, [TOWER_TOP[0] + 2, TOWER_TOP[1] - 8, TOWER_TOP[2] + 6], [-2.45, FY + 2.3, 0.3], B.never20 - 6, B.started + 6, 3, 52, 1.2, 0.25, 1.6);
  if (f >= B.on21 - 4) stream(dots, f, [PHONE[0], PHONE[1] + 0.2, PHONE[2]], [1.3, FY + 1.5, 2.8], B.on21 - 4, 3000, 8, 34, 0.5, 0.35, 1.8);
  // --- place the pools ---
  const place = (pool: THREE.Object3D[], list: Fx[], bill: boolean) => {
    pool.forEach((m, i) => {
      const fx = list[i]; if (!fx || fx.s < 0.02) { m.visible = false; if (!bill) m.position.set(0, -50, 0); return; }
      m.visible = true; m.position.set(...fx.pos); m.scale.setScalar(fx.s);
      if (bill) { m.lookAt(camV); m.rotateZ(fx.spin ?? 0); } else (m as THREE.Mesh).material = (m as THREE.Mesh).material;
    });
  };
  const ns = notes.map((n, i) => ({...n, c: (n.c ?? i) % 6}));
  const used = new Set<number>(); w.notes.forEach((n) => show(n, false));
  for (const nf of ns) { let idx = -1; for (let k = nf.c ?? 0; k < w.notes.length; k += 6) if (!used.has(k)) { idx = k; break; } if (idx < 0) continue; used.add(idx); const n = w.notes[idx]; n.visible = true; n.position.set(...nf.pos); n.scale.setScalar(Math.max(0.001, nf.s)); n.lookAt(camV); n.rotateZ(nf.spin ?? 0); }
  w.dots.forEach((m, i) => { const fx = dots[i]; if (!fx || fx.s < 0.02) { m.position.set(0, -50, 0); return; } m.position.set(...fx.pos); m.scale.setScalar(fx.s * 0.4); });
  void place;
  // --- apartment ---
  w.trickPhone.scale.setScalar(1 + (APT_CHIRP(f) ? 0.07 * Math.max(0, Math.sin(f * 0.55)) : 0));
  w.trickPhone.rotation.z = APT_CHIRP(f) ? 0.05 * Math.sin(f * 1.9) * Math.max(0, Math.sin(f * 0.3)) : 0;
  show(w.trickPhone, !(f >= B.man - 6 && f < B.phone16 + 40 && f < 2036));
  (w.trickGlow.material as THREE.MeshBasicMaterial).opacity = 0.55 + 0.25 * Math.sin(f * 0.4) * Math.sin(f * 0.11);
  w.lampMat.emissiveIntensity = 0.9 + 0.3 * Math.sin(f * 0.7) * Math.sin(f * 0.23);
  w.curtains.forEach((c, k) => {
    const pa = c.geometry.attributes.position, b0 = c.userData.base as Float32Array;
    for (let i = 0; i < pa.count; i++) { const x = b0[i * 3], y = b0[i * 3 + 1]; pa.setZ(i, Math.sin(f * 0.14 + x * 5 + y * 2 + k * 2) * 0.1 * (0.5 - y / 1.7 + 0.2)); pa.setX(i, x + Math.sin(f * 0.11 + y * 2 + k) * 0.05); }
    pa.needsUpdate = true;
  });
  const pileN = f < B.clones ? 1 : Math.min(8, 1 + Math.floor((f - B.clones) / 14));
  w.phonePile.forEach((p, i) => { show(p, i < pileN); p.scale.setScalar(1 + (i === pileN - 1 && f < B.nobody ? 0.2 * Math.max(0, Math.sin(ramp(f, B.clones + i * 14, B.clones + i * 14 + 8) * Math.PI)) : 0)); });
  const dr = E.smooth(ramp(f, B.knocks + 6, B.knocks + 22));
  w.door.rotation.y = 1.75 * dr;
  show(w.pizza, f >= PIZZA_DROP && f < B.sits15 + 40);
  const pd = ramp(f, PIZZA_DROP, PIZZA_DROP + 14); w.pizza.position.set(HDOOR[0] + 0.45, FY + 1.0 - 0.95 * pd * pd, HDOOR[2] + 0.2); w.pizza.rotation.set(pd * 2.2, pd * 3, 0.3 * pd);
  // newspaper (hacker hides behind it on the street)
  const np = f >= 142 && f < 246, up = ramp(f, B.mitnick - 6, B.mitnick + 8) * (1 - ramp(f, B.over + 8, B.over + 20)) + 0.0;
  show(w.newspaper, np); w.newspaper.position.set(STH[0], STH[1] + 0.95 + 0.25 * (1 - E.smooth(ramp(f, 142, B.mitnick + 6))) * 0 + 0.2 * up, STH[2] + 0.4); w.newspaper.lookAt(camV); w.newspaper.rotateZ(0.04 * Math.sin(f * 0.2));
  // name labels
  const lab = (g: THREE.Group, p: V3, f0: number, f1: number) => { const s = E.back(ramp(f, f0, f0 + 9)) * (1 - ramp(f, f1 - 6, f1)); show(g, s > 0.01); g.position.set(p[0], p[1] + 0.62, p[2]); g.lookAt(camV); g.scale.setScalar(Math.max(0.001, s * 1.15)); };
  lab(w.nameMit, HH(STH, 'hacker'), B.mitnick - 2, B.dodged + 20);
  lab(w.nameShimo, HH(shimoLab(f).p, 'shimo'), B.shimo - 2, B.flies + 4);
  // zzz over the snoring hacker
  w.zs.forEach((z, i) => {
    const on = (f >= B.asleep - 8 && f < 142) || (f >= 1126 && f < 1230), t = ((f + i * 22) % 66) / 66;
    if (!on) { z.position.set(0, -50, 0); return; }
    z.position.set(HCOUCH[0] + 0.35 + 0.25 * t, FY + 2.1 + 0.6 * t, HCOUCH[2] + 0.2); z.lookAt(camV); z.scale.setScalar(0.6 + 0.8 * t * (1 - ramp(t, 0.8, 1)));
  });
  // the log printout sweeps past the lens
  const lg = ramp(f, 1124, 1190); show(w.logSheet, f >= 1124 && f < 1190);
  if (w.logSheet.visible) {
    const fwd = new THREE.Vector3(...cam.look).sub(camV).normalize(), right = new THREE.Vector3(0, 1, 0).cross(fwd).normalize().negate(), upv = new THREE.Vector3().crossVectors(right, fwd).normalize();
    const p = camV.clone().addScaledVector(fwd, 1.1).addScaledVector(right, lerp(1.3, -1.5, E.smooth(lg))).addScaledVector(upv, lerp(-0.2, 0.3, lg));
    w.logSheet.position.copy(p); w.logSheet.lookAt(camV); w.logSheet.rotateZ(0.2); w.logTex.offset.y = -f * 0.01;
  }
  // --- street ---
  const vx = vanX(f); w.van.position.set(vx, 0, VAN_Z); w.van.position.y = f >= 1229 && f < 1348 ? 0.02 * Math.sin(f * 0.8) : 0; w.mast.rotation.z = -0.6 + 0.1 * Math.sin(f * 0.3); w.mast.rotation.y = f * 0.05;
  w.table.position.set(...TBL);
  const bc = Math.floor(f / 24) % 2 === 0 && f % 24 < 8; w.beacon.material = bc ? w.beaconOn : w.beaconOff;
  w.lampGlows.forEach((g, i) => { (g.material as THREE.MeshBasicMaterial).opacity = 0.75 + 0.15 * Math.sin(f * 0.3 + i * 2) * Math.sin(f * 0.07); });
  const lampX = [-16, -4, 12, 22, -40, 34];
  w.moths.forEach((m, i) => { const a = f * (0.12 + 0.02 * (i % 3)) + i * 1.7, lx = lampX[i % 4] + 1.0; m.position.set(lx + Math.cos(a) * 0.5, 5.3 + 0.25 * Math.sin(a * 1.7), 4.4 + Math.sin(a) * 0.5); });
  // marker pin on RALEIGH, the plane in the lab window
  const mt = ramp(f, B.raleigh - 6, B.raleigh + 6), mk = w.marker; show(mk, f >= B.raleigh - 6 && f < B.cell6 + 60);
  mk.position.set(MAPPT[0] - 0.02 - 1.0 * (1 - E.in(mt)) * 0, MAPPT[1] + 1.5 * (1 - E.in(mt)), MAPPT[2]); mk.rotation.z = 0.3 * (1 - mt);
  const pf = ramp(f, B.flies - 4, B.gear + 20); show(w.plane, pf > 0 && pf < 1); w.plane.scale.setScalar(0.7); w.plane.position.set(LAB[0] - 16 + 36 * pf, 2.6 + 0.5 * pf, -9);
  // --- lab ---
  w.screenTex.offset.y = (f * 0.012) % 1;
  w.screens.forEach((s, i) => { (s.material as THREE.MeshBasicMaterial).opacity = 1; s.visible = f >= B.breaks - 1 && f < B.san + 14 ? Math.floor(f / 3 + i) % 4 !== 0 : true; });
  w.routerLeds.forEach((l, i) => { l.material = Math.sin(f * 0.37 * (1 + (i % 5) * 0.21) + i * 2.3) > 0.2 ? w.ledOn : w.ledOff; });
  w.xmas.forEach((x, i) => { x.scale.setScalar(0.8 + 0.4 * Math.max(0, Math.sin(f * 0.2 + i * 1.3))); });
  const vmb = f >= B.voicemail - 10 && f < B.shimo ? Math.floor(f / 8) % 2 === 0 : Math.floor(f / 30) % 3 === 0; w.vmLight.material = vmb ? w.vmOn : w.vmOff; w.vmLight.scale.setScalar(vmb ? 1.5 : 1);
  // --- pool water ---
  if (cam.pos[0] > 120) {
    const pa = w.water.geometry.attributes.position;
    for (let i = 0; i < pa.count; i++) { const x = w.waterBase[i * 3], z = w.waterBase[i * 3 + 2]; pa.setY(i, 0.05 * Math.sin(x * 1.7 + f * 0.13) + 0.04 * Math.cos(z * 2.1 + f * 0.1) + (f >= B.marco && f < B.marco + 30 ? 0.04 * Math.sin(x * 4 - f * 0.5) : 0)); }
    pa.needsUpdate = true;
    w.rings.forEach((r, i) => { r.position.y = -0.12 + 0.03 * Math.sin(f * 0.1 + i * 2); r.rotation.z = f * 0.01 * (i + 1); });
  }
  // --- the ONE red ring, round the trick phone on "You see," ---
  const rOn = f >= RING0 && f < RING1; show(w.ring, rOn && f !== RING0);
  if (rOn) { w.ring.geometry.dispose(); w.ring.geometry = ringGeo(new THREE.Vector3(PHONE[0], PHONE[1] + 0.02, PHONE[2]), cam, 0.25, 0.32, clamp((f - RING0) / 14)); }
}

// ---------- actors ----------
type Raw = {uid: string; id: string; p: V3; pose: Pose; seed: number; alpha?: number; blob?: boolean; ground?: number};
const fade = (f: number, a: number, b: number) => ramp(f, a, b);
function rawActors(f: number): Raw[] {
  const out: Raw[] = [];
  const add = (uid: string, id: string, p: V3, pose: Pose, seed: number, extra: Partial<Raw> = {}) => out.push({uid, id, p, pose, seed, ...extra});
  const S2 = (a: number, b: number) => f >= a && f < b;
  const sw = Math.sin(f * 0.34);
  // ---------- the apartment, the hook ----------
  if (S2(0, 148)) {
    const ex = at<Pose['expr']>([[0, 'smug'], [B.talk, 'smile'], [B.his, 'worried']], f);
    add('hk-desk', 'hacker', HDESK, {expr: ex, ...arm('L', [[0, 'hip']], f), armR: 'point', armR2: 'wave', mixR: Math.max(0, Math.sin(f * 0.35 - 1.2)) * (f > 14 && f < B.his ? 1 : 0), look: 0.6, talk: f > B.rule - 4 && f < B.talk ? 0.5 + 0.5 * sw : 0}, 1, {alpha: 1 - fade(f, 92, 104)});
    add('hk-couch', 'hacker', HCOUCH, {expr: 'deadpan', armL: 'hang', armR: 'hang', lean: 5 + 4 * Math.sin(f * 0.16), talk: 0.35 + 0.35 * Math.sin(f * 0.16), headTilt: 8}, 2, {alpha: fade(f, 98, 110)});
  }
  // ---------- the street: the hacker hides, the agent walks past ----------
  if (S2(138, 250)) {
    const a = agentSt(f);
    add('hk-st', 'hacker', STH, {expr: at<Pose['expr']>([[0, 'worried'], [B.over, 'sly'], [B.over + 24, 'smug']], f), armL: 'hold', armR: 'hold', look: f > 190 && f < 232 ? 0.8 : -0.4, lean: -3}, 3, {alpha: fade(f, 138, 150) * (1 - fade(f, 238, 250))});
    add('ag-st', 'agent', a.p, {expr: at<Pose['expr']>([[0, 'neutral'], [205, 'think'], [226, 'deadpan']], f), walk: a.w, ...arm('L', [[0, 'hang'], [208, 'hip']], f), ...arm('R', [[0, 'hang'], [210, 'point'], [224, 'hang']], f), look: f > 205 && f < 226 ? 0.9 : 0.2}, 4, {alpha: fade(f, 138, 150) * (1 - fade(f, 244, 252))});
    const nb = neighbor(f); add('nb', 'neighbor', nb.p, {expr: 'smile', walk: nb.w, armR: 'hang', armL: 'hang'}, 5, {alpha: 1 - fade(f, 238, 250)});
  }
  // ---------- the apartment: he clones phones ----------
  if (S2(240, 398)) {
    add('hk-desk2', 'hacker', HDESK, {expr: at<Pose['expr']>([[0, 'smug'], [B.clones, 'sly'], [B.cell, 'grin'], [B.trace, 'smug']], f), ...arm('R', [[0, 'hang'], [B.steals + 6, 'hold']], f), ...arm('L', [[0, 'hip'], [B.accounts, 'hold']], f),
      props: f >= B.steals + 6 ? ['cellphone'] : [], propHand: 'R', look: 0.3, lean: 3 * Math.sin(f * 0.2)}, 1, {alpha: fade(f, 240, 252) * (1 - fade(f, 388, 398))});
  }
  // ---------- the lab ----------
  if (S2(394, 742)) {
    const s = shimoLab(f);
    const walking = f >= 676;
    add('sh-lab', 'shimo', s.p, {expr: at<Pose['expr']>([[0, 'deadpan'], [B.breaks, 'neutral'], [B.technique, 'deadpan'], [B.expert, 'neutral'], [B.not, 'deadpan'], [B.flies, 'neutral']], f), walk: s.w,
      ...arm('L', [[0, 'hang']], f), ...arm('R', [[0, 'hang'], [B.flies, 'hold']], f), props: f >= B.flies + 6 ? ['duffel'] : [], propHand: 'R', look: walking ? 0.2 : -0.9, lean: walking ? 0 : 0}, 6, {alpha: 1 - fade(f, 732, 742)});
    if (f >= 700) { const a = agentLab(f); add('ag-lab', 'agent', a.p, {expr: 'neutral', walk: a.w, ...arm('L', [[0, 'hold']], f), propsL: ['suitcase'], armR: 'hang', look: 0.4}, 7, {alpha: fade(f, 700, 712) * (1 - fade(f, 732, 742))}); }
  }
  // ---------- the map ----------
  if (S2(740, 870)) {
    add('sh-map', 'shimo', SHM, {expr: at<Pose['expr']>([[0, 'think'], [B.north, 'neutral'], [B.but6, 'worried'], [B.cell6, 'think']], f), ...arm('R', [[0, 'hold'], [B.raleigh - 6, 'point']], f), armL: 'hip', look: 0.9}, 8, {alpha: fade(f, 740, 752) * (1 - fade(f, 860, 870))});
    add('ag-map', 'agent', AGM, {expr: at<Pose['expr']>([[0, 'think'], [B.north, 'worried'], [B.cell6, 'deadpan']], f), ...arm('R', [[0, 'hang'], [B.north - 2, 'mouth'], [B.north + 30, 'hang']], f), armL: 'hip', look: -0.8}, 9, {alpha: fade(f, 740, 752) * (1 - fade(f, 860, 870))});
  }
  // ---------- the street: the cell call has no address, the tower ----------
  if (S2(868, 1128)) {
    const tx: V3 = [7.6, 0.16, 3.3], sx: V3 = [9.2, 0.16, 3.4];
    add('tech-st', 'tech', tx, {expr: at<Pose['expr']>([[0, 'think'], [B.signal, 'deadpan'], [B.city, 'bored'], [B.tech, 'smile'], [B.tower, 'grin']], f),
      ...arm('L', [[0, 'hang'], [B.city - 4, 'shrug'], [B.tech - 6, 'hang'], [B.tower - 8, 'point']], f), ...arm('R', [[0, 'hang'], [B.city - 4, 'shrug'], [B.tech - 6, 'hip']], f), look: -0.7}, 10, {alpha: fade(f, 868, 880) * (1 - fade(f, 1118, 1128))});
    add('sh-st', 'shimo', sx, {expr: at<Pose['expr']>([[0, 'think'], [B.covers + 4, 'worried'], [B.aparts, 'shock']], f), armL: 'hang', armR: 'hang', look: -0.7, lean: f > B.covers + 4 ? -4 : 0}, 11, {alpha: fade(f, 868, 880) * (1 - fade(f, 1118, 1128))});
  }
  // ---------- the apartment: the phone chirps all night ----------
  if (S2(1124, 1232)) add('hk-couch2', 'hacker', HCOUCH, {expr: 'deadpan', armL: 'hang', armR: 'hang', lean: 5 + 4 * Math.sin(f * 0.16), talk: 0.35 + 0.35 * Math.sin(f * 0.16), headTilt: 8}, 2, {alpha: fade(f, 1124, 1136) * (1 - fade(f, 1222, 1232))});
  // ---------- the van ----------
  if (S2(1226, 1352)) {
    const a = vanAgent(f), t = vanTech(f);
    add('ag-van', 'agent', a, {expr: at<Pose['expr']>([[0, 'neutral'], [B.cruise, 'think'], [B.antenna, 'smug']], f), armR: 'hold', props: ['headset'], propHand: 'R', armL: 'hold', look: 0.4}, 12, {blob: false, alpha: fade(f, 1226, 1238) * (1 - fade(f, 1342, 1352))});
    add('tech-van', 'tech', t, {expr: at<Pose['expr']>([[0, 'smile'], [B.cruise, 'grin']], f), armL: 'hold', armR: 'hold', look: 0.2}, 13, {blob: false, alpha: fade(f, 1226, 1238) * (1 - fade(f, 1342, 1352))});
  }
  // ---------- the group at the meter ----------
  if (S2(1346, 1814)) {
    const aa = fade(f, 1346, 1358) * (1 - fade(f, 1802, 1814));
    const agentEx = at<Pose['expr']>([[0, 'think'], [B.problem + 8, 'worried'], [B.sits - 4, 'sly'], [B.wait, 'deadpan'], [B.hear, 'worried'], [B.block, 'neutral'], [B.toward, 'shock']], f);
    add('ag-t', 'agent', AG_T, {expr: agentEx, ...arm('R', [[0, 'hold'], [B.wait - 6, 'up'], [B.hear + 14, 'hold']], f), props: ['headset'], propHand: 'R', armL: 'hip', look: 0.5, lean: f > B.sits - 6 && f < B.sits + 30 ? 5 * Math.sin(f * 0.4) : 0}, 14, {alpha: aa});
    add('tech-t', 'tech', TECH_T, {expr: at<Pose['expr']>([[0, 'think'], [B.beeps, 'grin'], [B.toward, 'shock']], f), ...arm('R', [[0, 'hang'], [B.block - 4, 'hold']], f), armL: 'hold', lean: f >= B.block && f < B.then14 ? 8 : f >= B.toward ? -5 : 0, look: -0.4}, 15, {alpha: aa});
    add('sh-t', 'shimo', SH_T, {expr: at<Pose['expr']>([[0, 'neutral'], [B.hear, 'smug'], [B.block, 'think'], [B.toward, 'grin']], f), ...arm('R', [[0, 'hold'], [B.hear - 3, 'up']], f), props: ['antenna'], propHand: 'R', armL: 'hip', look: -0.5}, 16, {alpha: aa});
  }
  // ---------- the knock ----------
  if (S2(1802, 1880)) {
    add('ag-door', 'agent', AGDOOR, {expr: at<Pose['expr']>([[0, 'deadpan'], [B.knocks + 16, 'smug']], f), armL: 'hip', ...arm('R', [[0, 'hang'], [B.knocks - 14, 'up'], [B.knocks - 4, 'wave'], [B.knocks + 5, 'up'], [B.knocks + 13, 'wave'], [B.knocks + 21, 'up'], [B.knocks + 30, 'hang']], f, 9), look: -0.3}, 17, {alpha: fade(f, 1802, 1814) * (1 - fade(f, B.knocks + 16, B.knocks + 28))});
    add('hk-door', 'hacker', HDOOR, {expr: at<Pose['expr']>([[0, 'grin'], [PIZZA_DROP - 2, 'shock'], [PIZZA_DROP + 20, 'worried']], f), ...arm('R', [[0, 'hold'], [PIZZA_DROP, 'hang']], f), armL: 'hip', props: f < PIZZA_DROP ? ['pizza'] : [], propHand: 'R', look: 0.3}, 1, {alpha: fade(f, B.knocks + 4, B.knocks + 14) * (1 - fade(f, 1866, 1880))});
  }
  // ---------- caught, inside ----------
  if (S2(1872, 2040)) {
    add('hk-desk3', 'hacker', f < 1925 ? HDESK : HSLUMP, {expr: at<Pose['expr']>([[0, 'worried'], [B.man, 'deadpan'], [B.caught, 'bored']], f), armL: 'hang', armR: 'hang', lean: f > B.trail ? lerp(0, 12, ramp(f, B.trail, B.trail + 30)) : 0, headTilt: f > B.trail ? lerp(0, 14, ramp(f, B.trail, B.trail + 30)) : 0, look: 0.3}, 1, {alpha: f < 1925 ? fade(f, 1872, 1884) * (1 - fade(f, 1912, 1925)) : fade(f, 1920, 1932) * (1 - fade(f, 2030, 2040))});
    if (f >= 1916) add('ag-in', 'agent', AGIN, {expr: at<Pose['expr']>([[0, 'smug'], [B.caught, 'grin']], f), ...arm('R', [[0, 'hang'], [B.man - 4, 'up']], f), props: f >= B.man - 4 && f < 2034 ? ['cellphone'] : [], propHand: 'R', armL: 'hip', look: 0.2}, 18, {alpha: fade(f, 1916, 1930) * (1 - fade(f, 2026, 2038))});
  }
  // ---------- the pool ----------
  if (S2(2132, 2410)) {
    const pa = fade(f, 2132, 2144) * (1 - fade(f, 2398, 2410));
    const headsTurn = f >= B.marco ? -0.9 : 0.3;
    add('kid', 'kid', KID, {expr: at<Pose['expr']>([[0, 'smile'], [B.kid, 'grin'], [B.marco, 'laugh'], [B.pool + 8, 'grin']], f), talk: f >= B.marco - 2 && f < B.marco + 14 ? 0.5 + 0.5 * sw : 0, armL: 'up', armR: 'wave', look: 0.4, squash: 0}, 19, {alpha: pa, blob: false});
    add('swA', 'swimA', SWA, {expr: f >= B.marco ? 'shock' : 'smile', look: headsTurn, armL: 'hang', armR: 'hang'}, 20, {alpha: pa, blob: false});
    add('swB', 'swimB', SWB, {expr: f >= B.marco ? 'grin' : 'neutral', look: headsTurn, armL: 'hang', armR: 'hang'}, 21, {alpha: pa, blob: false});
    const sw2 = f >= B.and19 ? Math.sin((f - B.and19) * 0.07) : 0;
    add('sh-pool', 'shimo', SHP, {expr: at<Pose['expr']>([[0, 'think'], [B.and19, 'smug'], [B.louder, 'grin']], f), ...arm('R', [[0, 'hang'], [B.and19 - 6, 'up']], f), props: f >= B.and19 - 6 ? ['antenna'] : [], propHand: 'R', armL: 'hip', look: -0.6 + 0.5 * sw2, lean: -2 + 6 * sw2}, 22, {alpha: pa});
  }
  return out;
}
function resolve(f: number): Raw[] {
  return rawActors(f).map((r) => (r.uid === 'kid' ? {...r, p: kidPos(f)} : r));
}

// ---------- face policing: faces that would break the rules fade out, never pop ----------
const capChunks = (() => {
  const out: {text: string; f0: number}[] = [];
  for (let i = 0; i < WORDS.length; i++) {
    const a = WORDS[i].w.replace(/^"|"$/g, ''), b = WORDS[i + 1]?.w.replace(/^"|"$/g, '');
    if (b && !/[.,!?]$/.test(a) && (a.length <= 4 || b.length <= 3) && (a + b).length <= 12) { out.push({text: `${a} ${b}`, f0: WORDS[i].f}); i++; } else out.push({text: a, f0: WORDS[i].f});
  }
  return out;
})();
const capAt = (f: number) => { const i = capChunks.findIndex((c, k) => f >= c.f0 && (k === capChunks.length - 1 || f < capChunks[k + 1].f0)); return i < 0 ? null : capChunks[i].text.replace(/[.,!?]+$/g, ''); };
const PC = new THREE.PerspectiveCamera(40, 1080 / 1920, 0.05, 2500);
function badness(f: number, h: Head): number {
  const c = camAt(f);
  PC.position.set(...c.pos); PC.up.set(0, 1, 0); PC.lookAt(...c.look); PC.rotateZ((c.roll * Math.PI) / 180); PC.fov = c.fov; PC.updateProjectionMatrix(); PC.updateMatrixWorld();
  const up = new THREE.Vector3(0, 1, 0).applyQuaternion(PC.quaternion), right = new THREE.Vector3(1, 0, 0).applyQuaternion(PC.quaternion);
  const p = new THREE.Vector3(...h.p);
  if (p.clone().sub(PC.position).dot(new THREE.Vector3(0, 0, -1).applyQuaternion(PC.quaternion)) < 0.1) return 0;
  const s = p.clone().project(PC), x = (s.x + 1) / 2 * 1080, y = (1 - s.y) / 2 * 1920;
  const r = Math.abs((p.clone().addScaledVector(right, h.r).project(PC).x + 1) / 2 * 1080 - x), rv = Math.abs((1 - (p.clone().addScaledVector(up, h.r).project(PC).y + 1) / 2) * 1920 - y);
  if (x + r < 0 || x - r > 1080 || y + rv < 0 || y - rv > 1920) return 0;
  const cap = capAt(f), capW = cap ? Math.min(936, cap.length * 54 + 40) : 0;
  let bad = 0;
  if (cap && y + rv * 0.85 > 1240 && y - rv * 0.85 < 1362 && Math.abs(x - 540) < capW / 2 + r * 0.8) bad = 1;
  const outside = Math.max(0, r - x, x + r - 1080, rv - y, y + rv - 1920);
  if (outside > 0.15 * r && r < 300 && r > 45 && !h.moving) bad = 1;
  if (2 * r > 0.6 * 1080) bad = 1;
  return bad;
}
const AUTO = true;
type Placed = {raw: Raw; head: Head; alpha: number};
function placed(f: number): Placed[] {
  const now = resolve(f);
  const nbrs: Map<string, Raw>[] = [];
  for (let k = -8; k <= 8; k += 2) { const m = new Map<string, Raw>(); resolve(f + k).forEach((r) => m.set(r.uid, r)); nbrs.push(m); }
  return now.map((raw) => {
    const mk = (r: Raw): Head => { const h = headOf(CAST[r.id].size), i = idle(f, r.seed); return {id: r.uid, p: [r.p[0] + i.sway, r.p[1] + h.dy + (r.pose.bob ?? 0) * 2.25, r.p[2]], r: h.r, moving: (r.pose.walk ?? -1) >= 0}; };
    let bad = 0, n = 0;
    nbrs.forEach((m, j) => { const r = m.get(raw.uid); if (!r) return; bad += badness(f + (j - 4) * 2, mk(r)); n++; });
    const auto = AUTO ? 1 - E.smooth(clamp((n ? bad / n : 0) * 1.4)) : 1;
    const alpha = (raw.alpha ?? 1) * auto;
    return {raw, head: mk(raw), alpha};
  });
}
function toActor(pl: Placed, f: number): Actor {
  const r = pl.raw, i = idle(f, r.seed);
  const ps: Pose = {blink: blinkAt(f, r.seed), headTilt: i.headTilt, bob: i.bob, ...r.pose, lean: (r.pose.lean ?? 0) + i.tilt};
  return {key: poseKey(r.id, ps), draw: (g) => drawToon(g, CAST[r.id], ps), x: r.p[0] + i.sway, y: r.p[1], z: r.p[2], alpha: pl.alpha, blob: r.blob, ground: r.ground};
}
/** heads on screen at f (world centre + radius): scripts/toon_faces.mjs checks captions and edges with it */
export function heads(f: number): Head[] { return placed(f).filter((p) => p.alpha >= 0.5).map((p) => p.head); }

// ---------- the Short ----------
const lensFor = (c: Cam): {focus: number; cinf: number} => {
  const d = Math.hypot(c.pos[0] - c.look[0], c.pos[1] - c.look[1], c.pos[2] - c.look[2]);
  return {focus: d, cinf: c.fov <= 34 ? 12 : c.fov <= 41 ? 7 : 0};
};
export const RINGINGCLONE = {
  build: (e: Parameters<typeof buildWorld>[0]) => { W = buildWorld(e); return updateWorld; },
  frame: (f: number): FrameState => {
    const cam = camAt(f);
    return {cam, light: lightAt(cam), dof: lensFor(cam), actors: placed(f).map((p) => toActor(p, f)), shadowAt: cam.look};
  },
};
void talk; void LS;
