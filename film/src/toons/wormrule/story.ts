// "wormrule": Robert Morris, the 1988 worm, and the "trust everyone" rule of the early internet.
// Every beat is timed from the narration's word timings (public/voice/wormrule.words.json): actions land 0-3 frames
// before their word, so a re-voiced script re-flows the whole Short.
//
// ACTION TIMELINE  (A story action | B face | D reactor | E FX | F living background | G foreground parallax | CAM)
//  1 "The early internet had one rule: trust your neighbors." [0-65]
//    A the tiny worm shoulders the TRUST door open (frame 0, door already ajar, light spills) | D a row of computers wave flags, crowd1 waves it in
//    E door light, plaque "TRUST EVERYONE RULE" over the door = the stakes in the world | F flags wag, fluorescents glow | G corridor desks and monitors sweep past
//    CAM push_through (low, behind the worm, pushes down the corridor and orbits), then a face of crowd1 at "trust"
//  1b "One student's program took that very seriously." [86-166]  D crowd2 and crowd3 stare after the worm, salute | CAM faces, then a whip to the lab
//  2 "He logs in to an MIT computer from Cornell, so nobody traces it back to him." [169-296]
//    A Morris types (arms alternate) | D the terminal flips to "MIT" on "MIT" | E blinking cursors | F snow falls past the window, tube flickers | G cables, mug
//    CAM push_in on Morris, macro on the screen, a smug face on "nobody", wide high shot
//  3 "Robert Morris, twenty-three, releases a tiny program." [298-398]
//    A Morris presses Enter on "releases" | D the worm drops out of the screen, lands on the desk and crawls off | E flyers flutter on the corkboard | CAM follow_object (3 keys)
//  4 "It slips in through a mail program's secret debug door." [400-492]
//    A the worm climbs the mail cabinet and squeezes through the DEBUG hatch | E hatch flap swings | F snow, tube | G cabinet edge | CAM orbit (macro orbit, then hatch macro)
//  5 "A worm? Does it at least bring snacks?" [494-565]  HARD CUT 1 on "A"
//    A admin_a laughs and raises his mug | D Morris stays calm | F reels spin, lamps blink, clock ticks | G cabinet edges | CAM two-shot, then close
//  6 "One tiny program? It'll fizzle by lunch." [567-646]
//    A admin_b yawns and shrugs | D admin_a snickers | CAM push_in, orbit
//  7 "Then night falls. About six thousand computers start crawling." [648-751]
//    A server lamps turn red one by one | D the admins stop smiling | E clock hand spins | CAM tilt_up_reveal (cabinet lamps, then wide), faces
//  8 "Fans scream. Screens freeze. Phones ring in every university office." [753-884]
//    A phones ring off the hook | D the crowd runs in circles | E fans spin and shake, the console screen freezes on "Screens freeze" | CAM speed_whip to the fans, phones, wide
//  9 "Wait, why won't it stop after one copy per machine?" [886-976]
//    A admin_a scratches his head at the frozen screen | D admin_b points | CAM push_in, then the x-ray dive into the screen (956)
// 10 "You see, the worm asks each computer, "Already infected?" If yes, it should leave." [979-1121]
//    A the worm knocks on the computer's door and the door answers YES | D the worm turns to go | E the die + the ONE red ring on "see", the speech tag | F LEDs blink | CAM xray_dive
// 11 "But a smart admin could lie and answer yes. So one time in seven, it copies itself anyway." [1123-1277]
//    A the worm rolls the die and it lands on 1 IN 7 | D the fake YES sign wobbles, copies pop out | CAM xray_dive (macros), wide
// 12 "That's like a kid who hears "no dessert" and sneaks a cookie one night in seven." [1280-1398]
//    A cookie_kid grabs a cookie from the COOKIES jar | D the cat clock stares | F tap drips, tail swings, moon | CAM pull_back_reveal from the jar sign
// 13 "Each machine drowns in copies, like a mailbox jammed with flyers." [1400-1512]
//    A a machine bursts with stacked worm copies | D admins dig through the pile | E flyers rain down | CAM push_in
// 14 "He says he meant it to be harmless." [1514-1572]  HARD CUT 2 on "He"
//    A Morris shrugs in front of the judge | D the judge raises one eyebrow | F dust in the sunbeams, flag, clerk shuffles papers | CAM two-shot, judge, Morris
// 15 "A court gives him three years' probation, four hundred service hours, and a ten thousand dollar fine." [1574-1734]
//    A the judge bangs the gavel on "fine" | D Morris nods | E scales sway | CAM push_in, scales macro, gavel macro
// 16 "Years later, MIT hires him as a professor." [1736-1812]
//    A Morris walks into a classroom with a chalk stick | D students clap | F snow at the window | CAM follow_object
// 17 "Every door marked TRUST creaks open, and a thousand identical worms wriggle in." [1814-1963]
//    A the TRUST door swings wide | D worms pour through, the computers panic, the crowd gasps | E 34 worms | CAM pull_back_reveal from the TRUST sign, low, wide; held punchline
import * as THREE from 'three';
import {Actor, FrameState, Light} from '../../toon/engine';
import {Arm, armJoints, arm, drawToon, Expr, Outfit, Pose, poseKey} from '../../toon/cast';
import {aim, AimOpts, at, blinkAt, Cam, camFromKeys, CamKey, clamp, E, EaseName, idle, lerp, lerp3, ramp, spline, talk, V3, walk} from '../../toon/motion';
import {LIGHTS} from '../../toon/lights';
import {buildWorld, HALL, LAB, MACH, INSIDE, KITCHEN, COURT, CLASS, ROOMS, SEGS, WORMS, World, ACCENT} from './world';
import wordsJson from '../../../public/voice/wormrule.words.json';
import voiceJson from '../../../public/voice/wormrule.json';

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
export const DURATION = LE(LINES.length - 1) + 22;       // the punchline holds ~0.75 s

// ---------- cast ----------
const CAST: Record<string, Outfit> = {
  morris: {shirt: '#f08a24', hood: '#f08a24', pants: '#3a4a6a', hair: 'tuft', hairCol: '#6a4328', glasses: true, slim: true},
  admin_a: {shirt: '#4aa35a', pants: '#5a5048', moustache: true, bushy: true, hair: 'comb', hairCol: '#1b1822', size: 'big'},
  admin_b: {shirt: '#8a5ac2', shirt2: '#e8dcc8', pattern: 'cardigan', pants: '#3a3a48', slim: true},
  judge: {shirt: '#2f2a3a', shirt2: '#f4f1ea', pattern: 'cardigan', pants: '#2f2a3a', hair: 'curly', hairCol: '#f2f0ee', glasses: true, earrings: '#e8c34a'},
  cookie_kid: {shirt: '#ffd23a', pants: '#ffd23a', shoes: '#f0a0c8', hair: 'tuft', hairCol: '#6a4328', size: 'kid', cheeks: '#f4a0a0'},
  crowd1: {shirt: '#d9483a', pants: '#3a3a48', hair: 'curly', hairCol: '#2d2018'},
  crowd2: {shirt: '#2fa39a', shirt2: '#ffffff', pattern: 'stripes', pants: '#4d6fa8', hair: 'side', hairCol: '#8a4a2a', glasses: true},
  crowd3: {shirt: '#8a5a3a', shirt2: '#d8c8a8', pattern: 'vest', pants: '#3a3a48', hat: 'flat', hatCol: '#4a3326', size: 'teen'},
  crowd4: {shirt: '#e0603a', pants: '#2f2c38', hair: 'tuft', hairCol: '#3a2a20', size: 'teen'},
  clerk: {shirt: '#8a5a3a', pants: '#4a4152', hair: 'comb', hairCol: '#9a9aa4', glasses: true, bushy: true},
};
type Size = 'kid' | 'teen' | 'adult' | 'big';
const PX = 2.25 / 1000;
const headOf = (id: string) => {
  const size: Size = CAST[id].size ?? 'adult';
  const sc = size === 'kid' ? 0.74 : size === 'teen' ? 0.88 : 1, R = size === 'kid' ? 128 : 112;
  const py = 975 - (975 - (535 - 0.82 * R)) * sc;
  return {dy: (1000 - py) * PX - 2.25 * 0.025, r: R * 1.06 * sc * PX, sc};
};
export type Head = {id: string; p: V3; r: number; moving?: boolean};
let HEADS: Head[] = [];
const A = (o: V3) => (x: number, y: number, z: number): V3 => [o[0] + x, o[1] + y, o[2] + z];
const h = A(HALL), l = A(LAB), m = A(MACH), n = A(INSIDE), k = A(KITCHEN), c = A(COURT), s = A(CLASS);
const hd = (id: string, p: V3): V3 => [p[0], p[1] + headOf(id).dy, p[2]];
const face = (id: string, p: V3, o: Omit<AimOpts, 'r'>) => aim(hd(id, p), {...o, r: headOf(id).r});

// ---------- the beats ----------
export const B = {
  trust: cue(0, 'trust'), neighbors: cue(0, 'neighbors'), one0: cue(0, 'one', 1), seriously: cue(0, 'seriously'),
  mit: cue(1, 'mit'), cornell: cue(1, 'cornell'), nobody: cue(1, 'nobody'), traces: cue(1, 'traces'),
  robert: cue(2, 'robert'), t23: cue(2, '23'), releases: cue(2, 'releases'), program2: cue(2, 'program'),
  slips: cue(3, 'slips'), mail: cue(3, 'mail'), secret: cue(3, 'secret'), door3: cue(3, 'door'),
  worm: cue(4, 'worm'), snacks: cue(4, 'snacks'), bring: cue(4, 'bring'),
  one5: cue(5, 'one'), fizzle: cue(5, 'fizzle'), lunch: cue(5, 'lunch'),
  then6: cue(6, 'then'), falls: cue(6, 'falls'), t6000: cue(6, '6000'), computers: cue(6, 'computers'), crawling: cue(6, 'crawling'),
  fans: cue(7, 'fans'), scream: cue(7, 'scream'), screens: cue(7, 'screens'), freeze: cue(7, 'freeze'), phones: cue(7, 'phones'), ring: cue(7, 'ring'), office: cue(7, 'office'),
  wait: cue(8, 'wait'), why: cue(8, 'why'), stop: cue(8, 'stop'), copy: cue(8, 'copy'), machine8: cue(8, 'machine'),
  you: cue(9, 'you'), see: cue(9, 'see'), asks: cue(9, 'asks'), already: cue(9, 'already'), infected: cue(9, 'infected'), if9: cue(9, 'if'), yes9: cue(9, 'yes'), leave: cue(9, 'leave'),
  but10: cue(10, 'but'), admin: cue(10, 'admin'), lie: cue(10, 'lie'), yes10: cue(10, 'yes'), in7: cue(10, '1in7'), copies10: cue(10, 'copies'), anyway: cue(10, 'anyway'),
  thats: cue(11, 'that'), kid: cue(11, 'kid'), no: cue(11, 'no'), dessert: cue(11, 'dessert'), sneaks: cue(11, 'sneaks'), cookie: cue(11, 'cookie'), night11: cue(11, 'night'), seven: cue(11, 'seven'),
  each: cue(12, 'each'), drowns: cue(12, 'drowns'), copies12: cue(12, 'copies'), mailbox: cue(12, 'mailbox'), flyers: cue(12, 'flyers'),
  he13: cue(13, 'he'), meant: cue(13, 'meant'), harmless: cue(13, 'harmless'),
  court: cue(14, 'court'), years3: cue(14, '3years'), probation: cue(14, 'probation'), t400: cue(14, '400'), hours: cue(14, 'hours'), t10000: cue(14, '$10000'), fine: cue(14, 'fine'),
  years: cue(15, 'years'), mit15: cue(15, 'mit'), hires: cue(15, 'hires'), professor: cue(15, 'professor'),
  every: cue(16, 'every'), door16: cue(16, 'door'), trust16: cue(16, 'trust'), creaks: cue(16, 'creaks'), open: cue(16, 'open'), t1000: cue(16, '1000'), identical: cue(16, 'identical'), worms16: cue(16, 'worms'), wriggle: cue(16, 'wriggle'),
};
const S_LAB = LS(1) - 11, S_MACH = LS(4), S_IN0 = B.wait + 70, S_KIT = LS(11) - 8, S_MACH2 = LS(12) - 6, S_COURT = LS(13), S_CLASS = LS(15) - 10, S_HALL2 = LS(16) - 8;
const DIVE0 = B.copy + 16;                                // the x-ray dive into the frozen screen starts here (3 keys)

// ---------- routes: a worm follows a path by arc length (body trails the head) ----------
class Route {
  samp: V3[] = []; cum: number[] = [0]; arcW: number[] = []; times: number[];
  constructor(wp: [number, V3][]) {
    const P = wp.map((w) => w[1]); this.times = wp.map((w) => w[0]);
    const N = 240;
    for (let j = 0; j <= N; j++) this.samp.push(spline(P, j / N));
    for (let j = 1; j <= N; j++) this.cum.push(this.cum[j - 1] + Math.hypot(...(this.samp[j].map((v, i) => v - this.samp[j - 1][i]) as V3)));
    this.arcW = P.map((_, i) => this.cum[Math.round((i / (P.length - 1)) * N)]);
  }
  arcAt(f: number): number {
    const t = this.times, L = t.length - 1;
    if (f <= t[0]) return this.arcW[0];
    if (f >= t[L]) return this.arcW[L];
    let i = 0; while (f >= t[i + 1]) i++;
    return lerp(this.arcW[i], this.arcW[i + 1], (f - t[i]) / (t[i + 1] - t[i]));
  }
  pointAt(sv: number): V3 {
    const N = this.samp.length - 1, total = this.cum[N];
    if (sv <= 0) { const a = this.samp[0], b = this.samp[Math.min(3, N)], d = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) || 1; return [a[0] + ((b[0] - a[0]) / d) * sv, a[1] + ((b[1] - a[1]) / d) * sv, a[2] + ((b[2] - a[2]) / d) * sv]; }
    if (sv >= total) return this.samp[N];
    let lo = 0, hi = N; while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (this.cum[mid] <= sv) lo = mid; else hi = mid; }
    return lerp3(this.samp[lo], this.samp[hi], (sv - this.cum[lo]) / (this.cum[hi] - this.cum[lo] || 1));
  }
  /** SEGS points, head first */
  trail(f: number, spacing: number): V3[] { const sv = this.arcAt(f); return Array.from({length: SEGS}, (_, i) => this.pointAt(sv - i * spacing)); }
  head(f: number): V3 { return this.pointAt(this.arcAt(f)); }
}
const HALL_W = new Route([[0, h(0, 0.13, -10.15)], [70, h(0, 0.13, -11.9)]]);
const LAB_W = new Route([[B.releases + 2, l(-1.58, 1.16, -3.5)], [B.releases + 14, l(-1.4, 0.9, -3.28)], [B.releases + 42, l(0.8, 0.88, -3.3)], [B.releases + 56, l(1.05, 0.1, -3.1)],
  [B.releases + 82, l(2.7, 0.1, -3.1)], [B.slips + 8, l(2.95, 0.42, -3.45)], [B.secret - 4, l(2.99, 0.62, -3.56)], [B.door3 + 10, l(2.99, 0.62, -4.3)]]);
const IN_W = new Route([[S_IN0 - 14, n(-0.3, 0.28, 0.4)], [B.already - 50, n(-0.3, 0.28, -0.9)], [B.asks, n(0.1, 0.28, -3.9)], [B.asks + 8, n(0.1, 0.28, -3.75)], [B.asks + 14, n(0.1, 0.28, -3.92)],
  [B.asks + 22, n(0.1, 0.28, -3.76)], [B.asks + 30, n(0.1, 0.28, -3.92)], [B.leave - 6, n(0.1, 0.28, -3.9)], [B.leave + 14, n(-1.3, 0.28, -3.2)], [B.but10 + 10, n(-1.6, 0.28, -2.0)], [B.in7 - 14, n(-0.4, 0.28, -1.4)]]);

// ---------- actors' paths ----------
const smooth = (f: number, a: number, b: number) => E.smooth(ramp(f, a, b));
const KIT_FROM = k(-2.0, 0, -1.9), KIT_TO = k(-0.78, 0, -2.4);
const kidAt = (f: number): V3 => lerp3(KIT_FROM, KIT_TO, smooth(f, B.dessert + 8, B.cookie - 3));
const ADMIN_A0 = m(-0.9, 0, 0.2), ADMIN_A1 = m(1.0, 0, 1.9), ADMIN_B0 = m(1.5, 0, 0.0), ADMIN_B1 = m(3.0, 0, 1.9), MORRIS_M = m(0.0, 0, 0.65);
const adminA = (f: number): V3 => (f >= S_MACH2 ? m(1.7, 0, 0.9) : lerp3(ADMIN_A0, ADMIN_A1, smooth(f, B.screens, B.office + 8)));
const adminB = (f: number): V3 => (f >= S_MACH2 ? m(4.4, 0, 0.6) : lerp3(ADMIN_B0, ADMIN_B1, smooth(f, B.phones, B.office + 12)));
const MORRIS_L = l(-1.1, 0, -2.9), MORRIS_C = c(-1.2, 0, -1.95);
const CLS_FROM = s(3.7, 0, 1.0), CLS_TO = s(0.5, 0, 0.3);
const morrisCls = (f: number) => lerp3(CLS_FROM, CLS_TO, smooth(f, S_CLASS + 24, B.hires + 20));
const CROWD = [h(-0.7, 0, -4.6), h(0.75, 0, -6.2), h(-0.6, 0, -8.0)];
const STUD = [s(-2.55, 0, -1.9), s(-0.85, 0, -1.9), s(0.85, 0, -1.9), s(2.55, 0, -1.9)];
const circle = (i: number, f: number): V3 => {
  const a = (f - B.office + 100) * 0.075 * (i % 2 ? -1 : 1) + i * 2.1;
  return m(0.3 + Math.cos(a) * 2.3, 0, 0.3 + Math.sin(a) * 1.7);
};
const JUDGE = c(0, 0.5, -3.9), CLERK = c(2.6, 0, -1.6), SPECT = [c(-2.9, 0, 0.9), c(2.9, 0, 1.2)];

// ---------- camera ----------
type Shot = {f: number; pos: V3; look: V3; fov: number; roll?: number; move?: number; ease?: EaseName; path?: V3[]; cut?: boolean;
  drift?: {pos?: V3; look?: V3; fov?: number; roll?: number; orbit?: number}};
const orbitAbout = (pos: V3, look: V3, deg: number): V3 => {
  const a = (deg * Math.PI) / 180, x = pos[0] - look[0], z = pos[2] - look[2];
  return [look[0] + x * Math.cos(a) + z * Math.sin(a), pos[1], look[2] - x * Math.sin(a) + z * Math.cos(a)];
};
const add3 = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const raw = (f: number, pos: V3, look: V3, fov: number, o: Partial<Shot> = {}): Shot => ({f, pos, look, fov, ...o});
const af = (f: number, id: string, p: V3, o: Omit<AimOpts, 'r'>, extra: Partial<Shot> = {}): Shot => ({f, ...face(id, p, o), ...extra});
const CD = (b: number) => b;
const wl = (f: number) => LAB_W.head(f);
const SHOTS: Shot[] = [
  // ---- HOOK: the worm shoulders open the TRUST door; the camera pushes through the corridor behind it ----
  raw(0, h(0.35, 0.8, -4.6), h(0, 1.9, -10.5), 56, {roll: -3, move: 0, drift: {pos: [-0.3, 0.1, -3.0], roll: 2}}),
  af(55, 'crowd1', CROWD[0], {X: 380, Y: 800, R: 150, az: 24, el: 3, roll: 2, fov: 40}, {move: 11, drift: {pos: [0.1, 0, -0.2]}}),
  af(100, 'crowd2', CROWD[1], {X: 640, Y: 780, R: 170, az: -22, el: 2, roll: -2, fov: 40}, {move: 11}),
  af(130, 'crowd3', CROWD[2], {X: 420, Y: 820, R: 120, az: 18, el: 4, roll: 2, fov: 42}, {move: 10}),
  // ---- LAB ----
  af(S_LAB, 'morris', MORRIS_L, {X: 390, Y: 800, R: 200, az: 32, el: 2, roll: 3, fov: 40}, {move: 12, drift: {pos: [0.05, 0, -0.3]}}),
  raw(B.mit - 6, l(-1.3, 1.3, -2.3), l(-1.7, 1.13, -3.66), 36, {roll: -3, move: 10, drift: {pos: [0.05, 0, -0.1]}}),
  af(B.nobody - 6, 'morris', MORRIS_L, {X: 650, Y: 770, R: 180, az: -30, el: 0, roll: -2, fov: 40}, {move: 11}),
  raw(B.traces + 6, l(2.6, 2.8, 3.6), l(-0.4, 1.2, -3.2), 46, {roll: 2, move: 12, drift: {pos: [0.2, -0.2, -0.3]}}),
  af(LS(2), 'morris', MORRIS_L, {X: 540, Y: 830, R: 230, az: 6, el: 1, roll: -2, fov: 38}, {move: 11}),
  raw(B.releases - 24, l(-1.9, 1.15, -2.8), l(-1.5, 0.95, -3.55), 32, {roll: 3, move: 10}),
  raw(B.releases, l(-0.6, 1.5, -2.5), wl(B.releases + 8), 34, {roll: -2, move: 9, ease: 'out'}),
  raw(B.releases + 20, l(0.0, 1.2, -2.2), wl(B.releases + 34), 36, {roll: 2, move: 8}),
  raw(B.releases + 38, l(1.6, 0.8, -2.3), wl(B.releases + 52), 38, {roll: -2, move: 8}),
  raw(B.slips - 3, l(4.1, 1.0, -2.0), l(2.95, 0.55, -3.55), 34, {roll: 2, move: 10, drift: {orbit: -16}}),
  raw(B.mail + 4, l(2.2, 1.0, -2.4), l(2.99, 0.6, -3.56), 32, {roll: -2, move: 10, drift: {orbit: 14}}),
  raw(B.secret - 6, l(3.5, 0.85, -2.5), l(2.99, 0.62, -3.58), 28, {roll: 3, move: 9, drift: {orbit: -10}}),
  // ---- MACHINE ROOM: the mockery (HARD CUT 1) ----
  af(S_MACH, 'admin_a', ADMIN_A0, {X: 330, Y: 760, R: 140, az: 6, el: 2, roll: -2, fov: 40}, {cut: true, move: 0}),
  af(B.bring - 4, 'admin_a', ADMIN_A0, {X: 560, Y: 770, R: 230, az: -12, el: 0, roll: 3, fov: 40}, {move: 10}),
  af(LS(5), 'admin_b', ADMIN_B0, {X: 650, Y: 790, R: 200, az: -20, el: 0, roll: -3, fov: 40}, {move: 11}),
  af(B.fizzle - 4, 'morris', MORRIS_M, {X: 400, Y: 800, R: 190, az: 18, el: 0, roll: 2, fov: 40}, {move: 11}),
  // ---- night: the lamps turn red (tilt-up reveal) ----
  raw(LS(6), m(-2.0, 0.45, -2.2), m(-2.4, 0.8, -4.4), 42, {roll: -3, move: 12, drift: {look: [0.3, 1.5, 0], pos: [0.2, 0.3, 0]}}),
  raw(B.t6000 - 4, m(0.0, 1.7, 3.8), m(0, 1.9, -4.2), 54, {roll: 2, move: 12}),
  af(B.computers + 8, 'admin_a', ADMIN_A0, {X: 420, Y: 790, R: 210, az: 14, el: 0, roll: -2, fov: 40}, {move: 10}),
  // ---- chaos: fans, screens, phones ----
  raw(B.fans - 3, m(-3.2, 2.5, -0.6), m(-1.2, 3.0, -4.4), 50, {roll: 3, move: 8, drift: {orbit: 10}}),
  raw(B.screens - 3, m(2.0, 1.2, 3.4), m(2.0, 1.1, 0.95), 38, {roll: -2, move: 8}),
  raw(B.phones - 3, m(3.4, 1.7, 0.8), m(5.4, 1.5, -1.2), 38, {roll: 3, move: 8, drift: {orbit: -10}}),
  raw(B.office - 14, m(0, 2.4, 4.4), m(0.3, 1.0, 0.2), 56, {roll: -2, move: 10, drift: {orbit: 10}}),
  // ---- "Wait, why won't it stop": admins at the frozen console ----
  {f: B.wait - 4, ...face('admin_a', ADMIN_A1, {X: 180, Y: 760, R: 100, az: 0, el: 3, roll: 2, fov: 56}), move: 11, drift: {pos: [0.2, 0, -0.2]}},
  af(B.stop - 6, 'admin_b', ADMIN_B1, {X: 650, Y: 800, R: 200, az: -18, el: 0, roll: -2, fov: 40}, {move: 10}),
  raw(B.copy - 4, m(2.0, 1.3, 3.0), m(2.0, 1.12, 1.25), 34, {roll: 2, move: 10}),
  // ---- X-RAY DIVE: into the screen, down through the floor, into the machine's insides ----
  raw(DIVE0 - 6, m(2.0, 1.12, 1.9), m(2.0, 1.1, 1.15), 44, {roll: 0, move: 6, ease: 'smooth'}),
  raw(DIVE0, m(2.0, 1.1, 1.05), m(2.0, -12, 1.0), 50, {roll: 0, move: 6, ease: 'smooth'}),
  raw(DIVE0 + 6, n(2.0, 6.0, 1.0), n(1.9, -1, 0.5), 50, {roll: 0, move: 7, ease: 'smooth'}),
  raw(B.see - 6, n(2.8, 1.2, 0.7), n(-0.4, 0.75, -1.2), 44, {roll: -3, move: 11, ease: 'out', drift: {pos: [-0.2, 0, -0.1], orbit: 12}}),
  raw(B.asks - 2, n(1.0, 0.8, -2.7), n(0.1, 0.6, -4.1), 36, {roll: 3, move: 10, drift: {orbit: -10}}),
  raw(B.already - 8, n(-2.5, 1.5, -1.0), n(0.0, 1.3, -3.9), 42, {roll: -2, move: 11, drift: {orbit: 10}}),
  raw(B.if9 - 4, n(1.5, 1.8, -1.9), n(0.2, 1.7, -4.3), 38, {roll: 2, move: 10}),
  raw(B.leave - 6, n(-3.0, 1.0, 0.0), n(-0.5, 0.5, -3.0), 46, {roll: -3, move: 10, drift: {orbit: 12}}),
  raw(B.but10 - 2, n(2.4, 1.3, 0.8), n(-0.9, 0.7, -2.4), 44, {roll: 2, move: 11}),
  raw(B.lie - 6, n(1.0, 1.3, 1.6), n(-0.6, 1.2, -2.6), 50, {roll: -2, move: 10, drift: {orbit: -10}}),
  raw(B.in7 - 8, n(1.3, 0.9, 0.5), n(-0.1, 0.35, -0.9), 36, {roll: 3, move: 10, drift: {orbit: 10}}),
  raw(B.copies10 - 4, n(2.8, 1.4, 1.3), n(-0.3, 0.55, -1.4), 46, {roll: -2, move: 10}),
  raw(B.anyway - 4, n(3.0, 2.8, 3.3), n(0.0, 0.5, -1.5), 54, {roll: 2, move: 10}),
  // ---- KITCHEN: the analogy ----
  raw(S_KIT, k(-0.4, 0.8, -2.3), k(-0.4, 0.8, -3.0), 32, {roll: -3, move: 8, drift: {pos: [0.02, 0.02, 0.3]}}),
  af(B.kid - 4, 'cookie_kid', KIT_FROM, {X: 560, Y: 830, R: 150, az: 14, el: 2, roll: 2, fov: 40}, {move: 11}),
  raw(B.dessert - 6, k(-1.8, 1.4, -1.3), k(-2.7, 1.35, -2.58), 34, {roll: -3, move: 10, drift: {orbit: 12}}),
  af(B.sneaks - 4, 'cookie_kid', lerp3(KIT_FROM, KIT_TO, 0.6), {X: 470, Y: 830, R: 140, az: -22, el: 0, roll: 3, fov: 40}, {move: 10}),
  raw(B.cookie - 3, k(0.3, 1.0, -1.7), k(-0.5, 0.85, -2.75), 32, {roll: -2, move: 9}),
  raw(B.night11 - 4, k(-0.9, 2.1, -1.9), k(-1.5, 2.25, -3.4), 34, {roll: 2, move: 9}),
  af(B.seven - 2, 'cookie_kid', KIT_TO, {X: 540, Y: 820, R: 190, az: 6, el: 1, roll: -2, fov: 38}, {move: 10}),
  // ---- MACHINE ROOM again: the machine bursts ----
  raw(S_MACH2, m(0.9, 1.5, 4.2), m(3.2, 1.0, -1.0), 50, {roll: 2, move: 10, drift: {orbit: -12}}),
  af(B.copies12 - 8, 'admin_a', adminA(B.copies12), {X: 400, Y: 800, R: 180, az: 26, el: 0, roll: -2, fov: 40}, {move: 10}),
  raw(B.mailbox - 6, m(2.4, 2.4, 1.8), m(3.2, 1.2, -0.8), 44, {roll: 3, move: 10, drift: {orbit: 10}}),
  af(B.flyers - 6, 'admin_b', adminB(B.flyers), {X: 640, Y: 800, R: 170, az: -16, el: 0, roll: -3, fov: 40}, {move: 10}),
  // ---- COURT (HARD CUT 2) ----
  {f: S_COURT, ...face('morris', MORRIS_C, {X: 300, Y: 900, R: 105, az: -10, el: 2, roll: 2, fov: 46}), cut: true, move: 0, drift: {pos: [0.1, 0, -0.3]}},
  af(B.meant - 4, 'judge', JUDGE, {X: 540, Y: 780, R: 175, az: -4, el: -3, roll: -2, fov: 40}, {move: 10}),
  af(B.harmless - 6, 'morris', MORRIS_C, {X: 560, Y: 820, R: 200, az: 14, el: 1, roll: 3, fov: 40}, {move: 10}),
  raw(LS(14), c(0, 2.6, 4.6), c(0, 1.5, -2.5), 52, {roll: -2, move: 10, drift: {orbit: 10}}),
  af(B.years3 - 8, 'judge', JUDGE, {X: 560, Y: 790, R: 210, az: 12, el: -4, roll: 2, fov: 38}, {move: 10}),
  raw(B.t400 - 8, c(-0.7, 1.7, -1.2), c(-1.9, 1.45, -2.85), 34, {roll: -3, move: 10, drift: {orbit: -10}}),
  af(B.hours + 2, 'morris', MORRIS_C, {X: 520, Y: 820, R: 200, az: 20, el: 1, roll: 2, fov: 40}, {move: 10}),
  raw(B.fine - 20, c(1.7, 1.6, -1.2), c(0.5, 1.25, -2.85), 32, {roll: -2, move: 9}),
  af(B.fine + 3, 'judge', JUDGE, {X: 540, Y: 790, R: 200, az: -6, el: -3, roll: 2, fov: 38}, {move: 8}),
  // ---- CLASSROOM ----
  raw(S_CLASS, s(0.4, 1.7, 3.6), s(0, 1.3, -2.5), 50, {roll: -2, move: 10, drift: {orbit: -10}}),
  af(B.mit15 - 10, 'crowd2', STUD[1], {X: 560, Y: 800, R: 160, az: 10, el: 0, roll: 2, fov: 40}, {move: 10}),
  {f: B.hires - 4, ...face('morris', morrisCls(B.hires + 4), {X: 440, Y: 820, R: 170, az: 22, el: 1, roll: -2, fov: 42}), move: 10},
  {f: B.hires + 16, ...face('morris', morrisCls(B.hires + 20), {X: 560, Y: 820, R: 190, az: 14, el: 1, roll: 2, fov: 40}), move: 14, ease: 'smooth'},
  af(B.professor - 4, 'morris', CLS_TO, {X: 540, Y: 800, R: 210, az: 4, el: 0, roll: -2, fov: 38}, {move: 10}),
  // ---- ENDING: back to the TRUST door ----
  raw(S_HALL2, h(0.25, 1.85, -8.3), h(0, 1.75, -10.7), 30, {roll: 2, move: 8, drift: {orbit: 8}}),
  raw(B.trust16 - 10, h(0.3, 1.5, -3.4), h(0, 1.5, -10.5), 50, {roll: -2, move: 14, ease: 'smooth'}),
  raw(B.open + 2, h(0.9, 0.8, -5.2), h(-0.1, 0.5, -10.2), 46, {roll: 3, move: 10, drift: {orbit: -10}}),
  raw(B.identical - 6, h(-0.6, 0.35, -6.5), h(0.1, 0.3, -9.4), 40, {roll: -3, move: 10, drift: {orbit: 10}}),
  raw(B.wriggle - 6, h(0.0, 2.0, 0.6), h(0, 1.2, -9), 56, {roll: 1, move: 14, ease: 'smooth', drift: {pos: [0, 0, 0.3], roll: 0, fov: 0, orbit: 0}}),
];
function keysFrom(shots: Shot[], end: number): CamKey[] {
  const K: CamKey[] = [];
  shots.forEach((sh, i) => {
    const next = shots[i + 1], nf = next ? next.f : end;
    const arrive = sh.f + (sh.move ?? 12);
    if (sh.cut) K.push({f: sh.f, pos: sh.pos, look: sh.look, fov: sh.fov, roll: sh.roll ?? 0, cut: true});
    else K.push({f: arrive, pos: sh.pos, look: sh.look, fov: sh.fov, roll: sh.roll ?? 0, ease: sh.ease ?? 'outHard', path: sh.path});
    const d = sh.drift ?? {};
    const dEnd = next?.cut ? nf - 1 : nf;
    const from = sh.cut ? sh.f : arrive;
    if (dEnd > from + 2) {
      const orb = d.orbit ?? (i % 2 ? 1 : -1) * Math.min(12, 0.2 * (dEnd - from));
      const dir: V3 = [sh.look[0] - sh.pos[0], sh.look[1] - sh.pos[1], sh.look[2] - sh.pos[2]];
      K.push({f: dEnd, pos: add3(orbitAbout(sh.pos, sh.look, orb), d.pos ?? lerp3([0, 0, 0], dir, 0.03)), look: add3(sh.look, d.look ?? [0, 0, 0]), fov: sh.fov + (d.fov ?? -1.5),
        roll: (sh.roll ?? 0) + (d.roll ?? 0), ease: 'smooth'});
    }
  });
  return K;
}
/** the room a point belongs to (by its x, and the machine's insides under the floor) */
const roomOf = (p: V3): keyof typeof ROOMS => {
  if (p[1] < -8) return 'inside';
  const names: (keyof typeof ROOMS)[] = ['hall', 'lab', 'mach', 'kitchen', 'court', 'class'];
  const xs = [0, 40, 80, 120, 160, 200];
  let best = 0; xs.forEach((x, i) => { if (Math.abs(p[0] - x) < Math.abs(p[0] - xs[best])) best = i; });
  return names[best];
};
/** every camera key stays inside its set (open front: a little behind the front edge) */
const inside = (key: CamKey): CamKey => {
  if (roomOf(key.look) !== roomOf(key.pos)) return key;                 // a dive key: the camera is between two sets
  const r = ROOMS[roomOf(key.look)], o = r.o, ci = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
  return {...key, pos: [o[0] + ci(key.pos[0] - o[0], -r.hw + 0.3, r.hw - 0.3), o[1] + ci(key.pos[1] - o[1], 0.25, r.h - 0.25), o[2] + ci(key.pos[2] - o[2], r.z0 + 0.3, r.z1 + 0.6)]};
};
const KEYS = keysFrom(SHOTS, DURATION).map(inside);
KEYS.forEach((kk, i) => { if (i && kk.f < KEYS[i - 1].f) throw new Error(`camera keys out of order at frame ${kk.f} (key ${i}): a shot starts before the previous move lands`); });
const KICKS = [{f: B.releases + 2, a: 0.5}, {f: B.scream, a: 0.7}, {f: B.freeze, a: 0.6}, {f: B.in7 + 14, a: 0.6}, {f: B.drowns, a: 0.8}, {f: B.fine, a: 1.0}, {f: B.creaks + 14, a: 0.8}];
export function camAt(f: number): Cam { return camFromKeys(KEYS, f, {kicks: KICKS, creep: 0}); }

// ---------- visibility: actors fade out where the face rules would be broken ----------
const cam3 = new THREE.PerspectiveCamera(40, 1080 / 1920, 0.05, 2500);
function bad(f: number, p: V3, r: number, moving: boolean): number {
  const cc = camAt(f);
  cam3.position.set(...cc.pos); cam3.up.set(0, 1, 0); cam3.lookAt(...cc.look); cam3.rotateZ((cc.roll * Math.PI) / 180); cam3.fov = cc.fov; cam3.updateProjectionMatrix(); cam3.updateMatrixWorld();
  const v = new THREE.Vector3(...p);
  if (v.clone().sub(cam3.position).dot(new THREE.Vector3(0, 0, -1).applyQuaternion(cam3.quaternion)) < 0.1) return 0;
  const sp = v.clone().project(cam3), x = ((sp.x + 1) / 2) * 1080, y = ((1 - sp.y) / 2) * 1920;
  const up = new THREE.Vector3(0, 1, 0).applyQuaternion(cam3.quaternion), rt = new THREE.Vector3(1, 0, 0).applyQuaternion(cam3.quaternion);
  const e1 = v.clone().addScaledVector(rt, r).project(cam3), rr = Math.abs(((e1.x + 1) / 2) * 1080 - x);
  const e2 = v.clone().addScaledVector(up, r).project(cam3), rv = Math.abs(((1 - e2.y) / 2) * 1920 - y);
  if (x + rr < 0 || x - rr > 1080 || y + rv < 0 || y - rv > 1920) return 0;
  if (y + rv * 0.85 > 1240 && y - rv * 0.85 < 1362 && Math.abs(x - 540) < 360 + rr * 0.8) return 1;
  const outside = Math.max(0, rr - x, x + rr - 1080, rv - y, y + rv - 1920);
  if (outside > 0.12 * rr && rr < 300 && rr > 45 && !moving) return 1;
  if (2 * rr > 0.6 * 1080) return 1;
  return 0;
}
/** 1 = fully visible; fades by the bad share over +-8 frames (never a one-frame pop) */
function visAt(f: number, p: V3, r: number, moving: boolean): number {
  let b = 0, cnt = 0;
  for (let d = -8; d <= 8; d += 2) { b += bad(Math.max(0, f + d), p, r, moving); cnt++; }
  return 1 - E.smooth(ramp(b / cnt, 0.05, 0.35));
}

const actor = (id: string, p: V3, pose: Pose, f: number, seed: number, extra: Partial<Actor> = {}, always = false): Actor | null => {
  const i = idle(f, seed);
  const ps: Pose = {blink: blinkAt(f, seed), headTilt: i.headTilt, bob: i.bob, ...pose, lean: (pose.lean ?? 0) + i.tilt};
  const hh = headOf(id), moving = (ps.walk ?? -1) >= 0;
  const hp: V3 = [p[0] + i.sway, p[1] + hh.dy + (ps.bob ?? 0) * 2.25, p[2]];
  void always;
  const vis = visAt(f, hp, hh.r, moving);
  const alpha = (extra.alpha ?? 1) * vis;
  if (alpha < 0.03) return null;
  if (alpha > 0.5) HEADS.push({id, p: hp, r: hh.r, moving});
  return {key: poseKey(id, ps), draw: (g) => drawToon(g, CAST[id], ps), x: p[0] + i.sway, y: p[1], z: p[2], ...extra, alpha};
};

// ---------- world animation ----------
let W: World | null = null;
const vis = (m3: THREE.Object3D, on: boolean) => { m3.visible = on; };
function handAt(p: V3, id: string, side: 'L' | 'R', a: Arm, cam: Cam): V3 {
  const j = armJoints(a), sc = headOf(id).sc, sx = side === 'R' ? 336 : 264;
  const hx = sx + (side === 'R' ? j.hand[0] : -j.hand[0]), hy = 535 + j.hand[1];
  const dx = (hx - 300) * PX * sc, dy = (975 - hy) * PX * sc, phi = Math.atan2(cam.pos[0] - p[0], cam.pos[2] - p[2]);
  return [p[0] + dx * Math.cos(phi), p[1] + dy, p[2] - dx * Math.sin(phi)];
}
function ringGeo(center: THREE.Vector3, cam: Cam, rx: number, ry: number, p: number) {
  const fwd = new THREE.Vector3(cam.pos[0] - center.x, cam.pos[1] - center.y, cam.pos[2] - center.z).normalize();
  const right = new THREE.Vector3(0, 1, 0).cross(fwd).normalize(), up = fwd.clone().cross(right).normalize();
  const pts: THREE.Vector3[] = [], nn = 48, a0 = 2.2, span = Math.PI * 2 * 1.08 * p;
  for (let i = 0; i <= nn; i++) {
    const a = a0 + span * (i / nn), w = 1 + 0.06 * Math.sin(a * 3 + 1) + 0.08 * (i / nn);
    pts.push(center.clone().addScaledVector(right, Math.cos(a) * rx * w).addScaledVector(up, Math.sin(a) * ry * w).addScaledVector(fwd, 0.06));
  }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 64, 0.0095, 6, false);
}
function setWorm(i: number, pts: V3[], scale: number, f: number, wig = 1, on = true) {
  const w = (W as World).worms[i]; w.g.visible = on;
  if (!on) return;
  pts.forEach((p, kk) => {
    const prev = pts[Math.max(0, kk - 1)], nx = pts[Math.min(pts.length - 1, kk + 1)];
    let tx = nx[0] - prev[0], tz = nx[2] - prev[2]; const tl = Math.hypot(tx, tz) || 1; tx /= tl; tz /= tl;
    const off = wig * scale * 0.22 * Math.sin(f * 0.42 - kk * 1.15) * (kk / 5);
    w.segs[kk].position.set(p[0] - tz * off, p[1] + wig * scale * 0.05 * Math.sin(f * 0.5 - kk), p[2] + tx * off);
    w.segs[kk].scale.setScalar(scale);
  });
  const a = pts[0], b = pts[1]; w.segs[0].rotation.set(0, Math.atan2(a[0] - b[0], a[2] - b[2]), 0);
}
/** a straight-moving worm: head at p, heading dir (xz), trailing behind */
const straight = (p: V3, dir: V3, scale: number): V3[] => Array.from({length: SEGS}, (_, kk) => [p[0] - dir[0] * kk * 0.62 * scale, p[1], p[2] - dir[2] * kk * 0.62 * scale] as V3);

function updateWorld(f: number) {
  const w = W as World, cam = camAt(f), camV = new THREE.Vector3(...cam.pos);
  w.worms.forEach((x) => { x.g.visible = false; });
  w.tag.visible = false; w.die.visible = false; w.ring.visible = false; w.fakeYes.visible = false; w.heldCookie.visible = false; w.chalk.visible = false;
  // ---- hall ----
  const dopen = f < 1000 ? 0.3 + 0.9 * smooth(f, 2, 42) : 0.12 + 1.4 * smooth(f, B.creaks - 6, B.open + 18);
  w.door.rotation.y = dopen;
  const wave = f < 1000 ? ramp(f, 4, 30) * (1 - 0.5 * ramp(f, 110, 150)) : 0.3 * (1 - ramp(f, B.open, B.open + 20));
  const drop = f >= B.t1000 ? 0.7 * ramp(f, B.t1000, B.t1000 + 10) : 0;
  w.flags.forEach((g, i) => { g.rotation.z = 0.55 * wave * Math.sin(f * 0.45 + i * 1.3) - drop; });
  const panic = f >= B.t1000 - 6;
  w.hallScreens.forEach((sc, i) => { sc.material = panic && f >= B.t1000 - 6 + i * 2 ? w.scrShock : w.scrHappy; });
  if (f < 70) setWorm(0, HALL_W.trail(f, 0.62 * 0.12), 0.12, f, 1);
  w.plaque.rotation.z = 0.01 * Math.sin(f * 0.06);
  // the ending's flood of worms
  if (f >= B.t1000 - 4) {
    for (let i = 1; i < WORMS; i++) {
      const t0 = B.t1000 - 4 + (i - 1) * 2.1, a = f - t0; if (a < 0) continue;
      const sx = ((i * 37) % 11) / 11 - 0.5, sc = 0.13 + 0.05 * ((i * 7) % 5) / 5, z = -10.7 + a * 0.115;
      setWorm(i, straight([sx * 1.1 + 0.08 * Math.sin(a * 0.2 + i), 0.1 + 0.55 * sc, z], [0, 0, 1], sc), sc, f + i * 5, 1.2, z < 4.2);
    }
  }
  // ---- lab ----
  w.labScreen.material = f >= B.mit - 2 ? w.scrMit : w.scrLogin;
  w.cursors.forEach((cu, i) => { cu.visible = Math.floor((f + i * 9) / 14) % 2 === 0; });
  w.tube.material = (f % 61 < 3) || (f % 97 > 92) ? w.tubeDim : w.tubeOn;
  w.flakes.forEach((fl, i) => { fl.position.set(0.65 + (((i * 37) % 100) / 100) * 1.3 + 0.05 * Math.sin(f * 0.07 + i), 2.95 - (((f * 0.012 + i * 0.137) % 1) * 1.1), -4.38); });
  w.labFlyers.forEach((p, i) => { p.rotation.z = 0.1 * (i % 3 - 1) + 0.04 * Math.sin(f * 0.1 + i); });
  w.hatch.rotation.y = -1.25 * smooth(f, B.mail + 12, B.mail + 26) * (1 - smooth(f, B.door3 + 4, B.door3 + 16));
  if (f >= B.releases + 1 && f < B.door3 + 18) {
    const sc = 0.1, pts = LAB_W.trail(f, 0.62 * sc);
    setWorm(0, pts, sc, f, 1, f < B.door3 + 14);
  }
  // ---- machine room ----
  const redAt = (i: number) => B.then6 + 3 + i * 0.82;
  w.lamps.forEach((lp, i) => { lp.material = f >= redAt(i) && f < S_IN0 + 60 ? (f > B.crawling && Math.floor((f + i) / 6) % 5 === 0 ? w.lampOff : w.lampRed) : Math.sin(f * 0.21 * (1 + (i % 5) * 0.13) + i * 2.1) > 0.2 ? w.lampGreen : w.lampOff; });
  w.reels.forEach((r, i) => { r.rotation.z = f * (i % 2 ? -0.09 : 0.09) * (f >= B.fans ? 3 : 1); });
  const scream = f >= B.scream - 2;
  w.fans.forEach((fa, i) => { fa.rotation.y = f * (scream ? 0.7 : 0.18) * (i % 2 ? -1 : 1); (fa.parent as THREE.Object3D).position.x = (scream ? 0.015 * Math.sin(f * 1.7 + i) : 0); });
  const ringing = f >= B.phones - 2 && f < B.you;
  w.phones.forEach((ph, i) => {
    ph.g.rotation.z = ringing ? 0.07 * Math.sin(f * 1.3 + i * 1.7) : 0;
    ph.rec.position.y = 0.22 + (ringing ? 0.05 * Math.abs(Math.sin(f * 0.9 + i)) * smooth(f, B.phones, B.ring + 6) : 0);
    ph.rec.rotation.z = ringing ? 0.5 * smooth(f, B.phones + i * 3, B.phones + i * 3 + 10) * Math.sin(f * 0.8 + i) : 0;
  });
  w.clockHand.rotation.z = -f * (f >= B.then6 ? 0.07 : 0.01);
  w.consoleScr.material = f >= B.freeze ? w.scrFrozen : w.scrOk;
  // the machine bursts: worms stack up around it, flyers rain (line 12)
  if (f >= B.each - 6 && f < S_COURT) {
    for (let i = 1; i < WORMS; i++) {
      const t0 = B.drowns - 4 + (i - 1) * 1.6, a = f - t0; if (a < 0) continue;
      const ang = i * 2.4, rad = 0.5 + 0.9 * (((i * 13) % 7) / 7), sc = 0.13 + 0.04 * ((i * 5) % 4) / 4, lay = Math.floor((i - 1) / 9);
      const land = m(3.2 + Math.cos(ang) * rad * 1.3, 0.07 + lay * 0.11, -1.0 + Math.sin(ang) * rad), src = m(3.2, 1.6, -0.9), tt = clamp(a / 14);
      const p: V3 = [lerp(src[0], land[0], tt), lerp(src[1], land[1], tt) + 1.1 * Math.sin(tt * Math.PI), lerp(src[2], land[2], tt)];
      setWorm(i, straight(p, [Math.cos(ang), 0, Math.sin(ang)], sc), sc, f + i * 3, a < 14 ? 0.2 : 1);
    }
  }
  w.flyers.forEach((p, i) => {
    const t0 = B.mailbox - 6 + i * 2.4, a = f - t0;
    if (a < 0 || f >= S_COURT) { p.position.set(0, -50, 0); return; }
    const yy = Math.max(0.04, 3.6 - a * 0.045), settled = yy <= 0.04;
    p.position.set(m(3.2, 0, -0.8)[0] + Math.cos(i * 2.7) * 1.3 + (settled ? 0 : 0.35 * Math.sin(a * 0.12 + i)), yy + m(0, 0, 0)[1], m(0, 0, -0.8)[2] + Math.sin(i * 2.7) * 0.9);
    p.rotation.set(settled ? -Math.PI / 2 : Math.sin(a * 0.15 + i) * 0.9, i, settled ? 0 : a * 0.1);
  });
  // ---- inside the machine ----
  w.leds.forEach((lg, i) => { lg.material = Math.sin(f * 0.17 * (1 + (i % 4) * 0.2) + i * 1.9) > 0.1 ? w.ledOn : w.ledOff; });
  const inSec = f >= S_IN0 - 14 && f < S_KIT + 2;
  w.port.position.z = -4.7 + (f >= B.asks + 4 && f < B.asks + 36 ? 0.03 * Math.sin(f * 2.4) : 0);
  if (inSec) {
    const sc = 0.5, pts = IN_W.trail(f, 0.62 * sc), hp = pts[0], dirv = [pts[0][0] - pts[1][0], pts[0][2] - pts[1][2]], dl = Math.hypot(dirv[0], dirv[1]) || 1;
    setWorm(0, pts, sc, f, 0.8);
    const side: V3 = [-dirv[1] / dl, 0, dirv[0] / dl];                      // worm's right-hand side (xz)
    const dsc = 0.8, rollT = ramp(f, B.in7 - 4, B.in7 + 22);
    const held: V3 = [hp[0] + side[0] * 0.5 * sc * 2.2, hp[1] + 0.25, hp[2] + side[2] * 0.5 * sc * 2.2];
    const land: V3 = n(0.55, 0.26, -0.55), tos: V3 = [lerp(held[0], land[0], E.out(rollT)), lerp(held[1], land[1], rollT) + 1.2 * Math.sin(rollT * Math.PI), lerp(held[2], land[2], E.out(rollT))];
    const dieP = f >= B.in7 - 4 ? tos : held;
    vis(w.die, true); w.die.position.set(...dieP); w.die.scale.setScalar(dsc * (f >= B.in7 + 22 ? 0.85 : 1));
    const tmp = new THREE.Object3D(); tmp.position.set(...dieP); tmp.lookAt(camV);
    const wob = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.25 * Math.sin(f * 0.07), 0.35 * Math.sin(f * 0.05), 0.12 * Math.sin(f * 0.09)));
    const held0 = tmp.quaternion.clone().multiply(wob);
    w.die.quaternion.copy(f >= B.in7 - 4 ? new THREE.Quaternion().setFromEuler(new THREE.Euler(rollT * 14, rollT * 11, 0)).slerp(tmp.quaternion, E.out(ramp(rollT, 0.55, 1))) : held0);
    // the ONE red ring: drawn around the die on "see", gone at "If"
    if (f >= B.see - 1 && f < B.asks + 28) {
      vis(w.ring, true); w.ring.geometry.dispose(); w.ring.geometry = ringGeo(new THREE.Vector3(...dieP), cam, 0.52 * dsc, 0.52 * dsc, clamp((f - (B.see - 1)) / 10));
    }
    // the speech tag
    const tg = E.back(ramp(f, B.already - 3, B.already + 6)) * (1 - ramp(f, B.leave + 6, B.leave + 14));
    if (tg > 0.01) { vis(w.tag, true); w.tag.position.set(hp[0], hp[1] + 1.15, hp[2]); w.tag.lookAt(camV); w.tag.scale.setScalar(Math.max(0.001, 0.62 * tg)); w.tag.position.y += 0.03 * Math.sin(f * 0.12); }
    // the computer's door answers YES
    const yt = ramp(f, B.yes9 - 3, B.yes9 + 7), yOn = f >= B.yes9 - 3 && f < B.leave + 10;
    const lieT = ramp(f, B.lie - 6, B.lie + 6), lieOn = f >= B.lie - 6 && f < B.copies10 + 30;
    if (yOn || lieOn) {
      vis(w.fakeYes, true); w.fakeYes.position.set(n(0.0, 0, 0)[0] + (lieOn && !yOn ? 0.3 : 0), n(0, 2.3, 0)[1] - (yOn ? (1 - E.back(yt)) * 1.2 : (1 - E.back(lieT)) * 1.2), n(0, 0, -3.95)[2] + (lieOn && !yOn ? 0.4 : 0));
      w.fakeYes.rotation.z = lieOn && !yOn ? 0.18 * Math.sin((f - B.lie) * 0.45) * Math.exp(-Math.max(0, f - B.lie) * 0.015) : 0.03 * Math.sin(f * 0.3);
      w.fakeYes.rotation.y = 0; w.fakeYes.scale.setScalar(1);
    }
    // copies pop out around the hero (one time in seven)
    for (let i = 1; i <= 4; i++) {
      const t0 = B.copies10 + (i - 1) * 6, ps = E.back(ramp(f, t0, t0 + 10)); if (f < t0) continue;
      const off: V3 = [[1.1, 0, -0.5], [-0.9, 0, 0.5], [1.4, 0, 0.9], [-1.5, 0, -0.6]][i - 1] as V3;
      setWorm(i, straight(n(-0.4 + off[0], 0.26, -1.4 + off[2]), [0.4 * (i % 2 ? 1 : -1), 0, 1], 0.5 * ps), 0.5 * ps, f + i * 7, 1);
    }
  }
  // ---- kitchen ----
  const grab = ramp(f, B.sneaks, B.cookie), kp = kidAt(f);
  w.jarLid.position.y = 0.41 + 0.22 * smooth(f, B.sneaks + 4, B.cookie - 2) * (1 - smooth(f, B.seven + 6, B.seven + 14)); w.jarLid.rotation.z = 0.5 * smooth(f, B.sneaks + 4, B.cookie - 2) * (1 - smooth(f, B.seven + 6, B.seven + 14));
  w.cookies[0].visible = f < B.cookie + 2;
  if (f >= B.cookie + 2 && f < S_MACH2) {
    const hp2 = handAt(kp, 'cookie_kid', 'R', 'up', cam); vis(w.heldCookie, true); w.heldCookie.position.set(hp2[0], hp2[1] + 0.02, hp2[2] + 0.04); w.heldCookie.lookAt(camV); w.heldCookie.rotateX(Math.PI / 2);
  }
  void grab;
  w.catTail.rotation.z = 0.55 * Math.sin(f * 0.11);
  const stare = ramp(f, B.cookie, B.cookie + 10), look = Math.max(-1, Math.min(1, (kp[0] - k(-1.5, 0, 0)[0]) * 0.8));
  w.catEyes.forEach((pu, i) => { pu.position.x = (i ? 1 : -1) * 0.12 + 0.03 * (stare > 0 ? 1 : Math.sin(f * 0.05)) * look; pu.scale.setScalar(1 + 0.4 * stare); });
  const dp = (f % 44) / 44; w.drip.position.y = 0.74 - Math.pow(dp, 2) * 0.1; w.drip.visible = dp > 0.1;
  // ---- court ----
  const beam = w.scales.userData.beam as THREE.Object3D; beam.rotation.z = 0.12 * Math.sin(f * 0.05) + (f > B.probation ? 0.18 * Math.sin((f - B.probation) * 0.09) : 0);
  const gh = w.gavel.userData.head as THREE.Object3D;
  gh.rotation.z = -0.9 * smooth(f, B.fine - 20, B.fine - 3) * (1 - smooth(f, B.fine - 3, B.fine)) + (f >= B.fine ? 0.05 * Math.exp(-(f - B.fine) * 0.3) * Math.sin((f - B.fine) * 1.2) : 0);
  const pa = w.courtFlag.geometry.attributes.position, base = w.courtFlag.userData.base as Float32Array;
  for (let i = 0; i < pa.count; i++) { const x = base[i * 3], y = base[i * 3 + 1]; pa.setZ(i, Math.sin(f * 0.12 + x * 3 + y) * 0.07 * (x + 0.5)); }
  pa.needsUpdate = true;
  w.motes.forEach((mo, i) => { mo.position.set(((i * 29) % 9) / 9 * 6 - 3 + 0.2 * Math.sin(f * 0.02 + i), 1 + (((f * 0.006 + i * 0.173) % 1) * 3.5), -3 + ((i * 17) % 10) / 10 * 5); });
  w.papers.forEach((p, i) => { p.rotation.z = 0.2 * i + 0.15 * Math.sin(f * 0.4 + i * 1.3); p.position.y = 0.84 + 0.006 * i + (Math.sin(f * 0.4 + i) > 0.7 ? 0.04 : 0); });
  // ---- class ----
  if (f >= B.hires + 20 && f < S_HALL2) {
    const hp3 = handAt(morrisCls(f), 'morris', 'R', 'point', cam); vis(w.chalk, true); w.chalk.position.set(hp3[0], hp3[1], hp3[2] + 0.03); w.chalk.rotation.z = 0.8;
  }
  void camV; void ACCENT; void CD; void talk; void walk; void lerp;
}

// ---------- actors ----------
const walkIn = (from: V3, to: V3, f0: number, f1: number, f: number): {p: V3; w: number} => {
  const t = E.smooth(ramp(f, f0, f1)), moving = f > f0 && f < f1, seg = Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]);
  return {p: lerp3(from, to, t), w: moving ? walk(f, f0, 2.2, 0.55, t * seg).phase : -1};
};
type Room = keyof typeof ROOMS;
function actors(f: number, room: Room): Actor[] {
  const out: Actor[] = [], push = (a: Actor | null) => { if (a) out.push(a); };
  const cam = camAt(f);
  if (room === 'hall') {
    const end = f >= S_HALL2;
    const ex1 = end ? at<Expr>([[0, 'smile'], [B.creaks - 4, 'shock'], [B.t1000 + 8, 'worried']], f) : at<Expr>([[0, 'smile'], [B.neighbors, 'laugh'], [B.one0, 'grin']], f);
    push(actor('crowd1', CROWD[0], {expr: ex1, look: 0.6, ...(end ? arm('R', [[0, 'hang'], [B.t1000 + 4, 'up']], f) : arm('R', [[0, 'hang'], [B.trust - 8, 'wave']], f)), ...(end ? arm('L', [[0, 'hang'], [B.t1000 + 8, 'up']], f) : {armL: 'hang'})}, f, 21));
    push(actor('crowd2', CROWD[1], {expr: end ? at<Expr>([[0, 'smile'], [B.creaks - 2, 'shock'], [B.t1000 + 6, 'worried']], f) : at<Expr>([[0, 'smile'], [B.one0, 'shock']], f), look: -0.6,
      ...(end ? arm('R', [[0, 'hang'], [B.t1000 + 2, 'up']], f) : arm('L', [[0, 'hang'], [B.neighbors - 6, 'wave']], f)), ...(end ? {armL: 'hang'} : {armR: 'hang'})}, f, 22));
    push(actor('crowd3', CROWD[2], {expr: end ? at<Expr>([[0, 'smile'], [B.creaks, 'shock']], f) : at<Expr>([[0, 'smile'], [B.seriously - 12, 'think'], [B.seriously + 4, 'grin']], f), look: 0.5,
      ...arm('R', [[0, 'hang'], [end ? B.t1000 : B.seriously - 14, end ? 'up' : 'hip']], f), armL: 'hang'}, f, 23));
  } else if (room === 'lab') {
    const typing = f < B.releases - 12, cr = Math.round((0.5 + 0.5 * Math.sin(f * 0.55)) * 40) / 40;
    const exM = at<Expr>([[0, 'smile'], [B.nobody - 4, 'smug'], [LS(2), 'smile'], [B.releases - 4, 'grin'], [B.releases + 20, 'smug']], f);
    push(actor('morris', MORRIS_L, {expr: exM, look: 0.45, ...(typing ? {armR: 'hold' as Arm, armR2: 'hip' as Arm, mixR: cr * (1 - ramp(f, B.releases - 26, B.releases - 12))} : arm('R', [[0, 'hold'], [B.releases - 10, 'point'], [B.releases + 18, 'hang']], f)),
      ...(typing ? {armL: 'hold' as Arm, armL2: 'hip' as Arm, mixL: (1 - cr) * (1 - ramp(f, B.releases - 26, B.releases - 12))} : arm('L', [[0, 'hold'], [B.releases + 4, 'hip']], f)), talk: talk(f, LS(2), LE(2) - 20) * 0.5}, f, 1, {}, true));
  } else if (room === 'mach') {
    const a = adminA(f), b = adminB(f), second = f >= S_MACH2;
    const wa = !second ? walkIn(ADMIN_A0, ADMIN_A1, B.screens, B.office + 8, f) : {p: a, w: -1}, wb = !second ? walkIn(ADMIN_B0, ADMIN_B1, B.phones, B.office + 12, f) : {p: b, w: -1};
    const exA = second ? at<Expr>([[0, 'shock'], [B.drowns, 'worried'], [B.mailbox, 'shock']], f) : at<Expr>([[0, 'laugh'], [LS(5), 'smug'], [B.then6 + 6, 'deadpan'], [B.t6000, 'shock'], [B.fans, 'worried'], [B.wait, 'think'], [B.stop, 'worried']], f);
    const mugs = !second && f < B.lunch + 6;
    push(actor('admin_a', wa.p, {expr: exA, walk: wa.w, look: -0.3, talk: talk(f, LS(4), LE(4)) * 0.6, lean: exA === 'laugh' ? 6 * Math.sin(f * 0.5) : 0,
      ...(second ? arm('R', [[0, 'hip'], [B.each, 'point'], [B.drowns, 'up']], f) : arm('R', [[0, 'hold'], [B.bring - 6, 'up'], [B.snacks + 14, 'hold'], [B.t6000, 'hip'], [B.wait - 2, 'ear'], [B.stop + 14, 'hip']], f)),
      armL: second ? 'point' : 'hang', props: mugs ? ['mug'] : [], propHand: 'R'}, f, 31, {}, !second && f < B.then6));
    const exB = second ? at<Expr>([[0, 'shock'], [B.drowns + 6, 'worried']], f) : at<Expr>([[0, 'bored'], [LS(5), 'bored'], [B.fizzle + 8, 'smug'], [B.then6 + 6, 'deadpan'], [B.t6000, 'shock'], [B.wait, 'worried'], [B.stop - 6, 'shock']], f);
    const yawn = f >= LS(5) + 4 && f < LS(5) + 44 ? 0.4 + 0.4 * Math.sin((f - LS(5)) * 0.2) : 0;
    push(actor('admin_b', wb.p, {expr: exB, walk: wb.w, look: 0.3, talk: yawn, lean: 0,
      ...(second ? arm('R', [[0, 'hang'], [B.each + 10, 'up']], f) : arm('R', [[0, 'cross'], [B.fizzle - 14, 'shrug'], [B.fizzle + 6, 'cross'], [B.then6 + 10, 'hang'], [B.stop - 6, 'point'], [B.stop + 20, 'hip']], f)),
      ...(second ? arm('L', [[0, 'hang'], [B.each + 10, 'up']], f) : arm('L', [[0, 'cross'], [B.then6 + 10, 'hang']], f))}, f, 32));
    if (!second && f < B.then6 + 10) {
      const al = 1 - smooth(f, B.fizzle + 6, B.then6 + 8);
      push(actor('morris', MORRIS_M, {expr: at<Expr>([[0, 'smile'], [B.fizzle, 'smug']], f), look: -0.3, armR: 'hang', armL: 'hang'}, f, 1, {alpha: al}));
    }
    if (!second && f >= B.crawling - 8 && f < B.wait + 14) {
      const al = smooth(f, B.crawling - 8, B.fans + 2) * (1 - smooth(f, B.office + 6, B.wait + 12));
      for (let i = 0; i < 3; i++) {
        const cp = circle(i, f), cp2 = circle(i, f + 1), dist = Math.hypot(cp2[0] - cp[0], cp2[2] - cp[2]) * 30 / 2.5;
        const ids = ['crowd1', 'crowd2', 'crowd4'], flip = Math.sign(cp2[0] - cp[0]) < 0;
        push(actor(ids[i], cp, {expr: i % 2 ? 'shock' : 'worried', walk: ((f * 0.05 * (1 + i * 0.1) + i * 0.3) % 1), armL: 'up', armR: 'up', armL2: 'wave', armR2: 'wave', mixL: Math.round((0.5 + 0.5 * Math.sin(f * 0.5 + i)) * 40) / 40, mixR: Math.round((0.5 + 0.5 * Math.cos(f * 0.5 + i)) * 40) / 40, look: flip ? -0.6 : 0.6}, f, 40 + i, {alpha: al}));
        void dist;
      }
    }
  } else if (room === 'kitchen') {
    const kp = kidAt(f), w2 = walkIn(KIT_FROM, KIT_TO, B.dessert + 8, B.cookie - 3, f);
    const exK = at<Expr>([[0, 'bored'], [B.no, 'worried'], [B.dessert + 12, 'sly'], [B.cookie, 'grin'], [B.seven, 'smug']], f);
    push(actor('cookie_kid', kp, {expr: exK, walk: w2.w, look: f < B.dessert + 8 ? 0.7 : -0.1, ...arm('R', [[0, 'hang'], [B.cookie - 8, 'up'], [B.seven + 20, 'hold']], f), ...arm('L', [[0, 'hang'], [B.no - 4, 'cross'], [B.dessert + 8, 'hang']], f)}, f, 51, {}, true));
  } else if (room === 'court') {
    const exJ = at<Expr>([[0, 'deadpan'], [B.meant, 'think'], [B.harmless + 8, 'deadpan'], [B.court, 'angry'], [B.fine + 4, 'deadpan']], f);
    push(actor('judge', JUDGE, {expr: exJ, look: 0, talk: f >= B.court && f < B.fine - 6 ? 0.3 + 0.3 * Math.sin(f * 1.6) : 0, ...arm('R', [[0, 'hold'], [B.fine - 22, 'up'], [B.fine + 2, 'hold']], f), armL: 'hold'}, f, 61, {}, true));
    const exM = at<Expr>([[0, 'smile'], [B.meant, 'smug'], [B.harmless, 'smile'], [B.court, 'worried'], [B.t10000, 'deadpan'], [B.fine + 6, 'neutral']], f);
    push(actor('morris', MORRIS_C, {expr: exM, look: 0.3, lean: f >= B.hours - 4 && f < B.fine ? 3 * Math.sin(f * 0.18) : 0, ...arm('R', [[0, 'hang'], [LS(13), 'shrug'], [B.harmless + 14, 'hang']], f), ...arm('L', [[0, 'hang'], [LS(13), 'shrug'], [B.harmless + 14, 'hang']], f)}, f, 1, {}, true));
    push(actor('clerk', CLERK, {expr: 'bored', look: -0.5, armR: 'hold', armL: 'hold', props: ['page'], propHand: 'R', lean: 3 * Math.sin(f * 0.4)}, f, 62));
    SPECT.forEach((sp, i) => push(actor(i ? 'crowd2' : 'crowd1', sp, {expr: f >= B.fine ? 'shock' : 'worried', look: i ? -0.5 : 0.5, armL: 'hang', armR: 'hang'}, f, 63 + i)));
  } else if (room === 'class') {
    ['crowd1', 'crowd2', 'crowd3', 'crowd4'].forEach((id, i) => {
      const cm = Math.round((0.5 + 0.5 * Math.sin(f * 0.8 + i * 0.7)) * 40) / 40;
      const T0 = B.mit15 - 12, sw = f >= T0 + 16, ws = ramp(f, T0 + 16, T0 + 28);
      push(actor(id, STUD[i], {expr: at<Expr>([[0, 'smile'], [B.hires, 'grin']], f), look: 0.2 * (i - 1.5),
        ...(sw ? {armL: 'up' as Arm, armL2: 'wave' as Arm, mixL: cm * ws, armR: 'up' as Arm, armR2: 'wave' as Arm, mixR: (1 - cm) * ws} : {...arm('L', [[0, 'hang'], [T0 + i * 2, 'up']], f), ...arm('R', [[0, 'hang'], [T0 + i * 2, 'up']], f)})}, f, 70 + i));
    });
    const mw = walkIn(CLS_FROM, CLS_TO, S_CLASS + 24, B.hires + 20, f);
    push(actor('morris', mw.p, {expr: at<Expr>([[0, 'smile'], [B.professor, 'grin']], f), walk: mw.w, look: -0.2, ...arm('R', [[0, 'hang'], [B.hires + 6, 'point']], f), armL: 'hang'}, f, 1, {}, true));
  }
  void cam;
  return out;
}

// ---------- the Short ----------
const lightOf = (room: Room): Light => (room === 'lab' || room === 'kitchen' ? LIGHTS.night : room === 'inside' ? LIGHTS.stage : room === 'court' || room === 'class' ? LIGHTS.day : LIGHTS.interior);
const lensFor = (cc: Cam): {focus: number; cinf: number} => {
  const d = Math.hypot(cc.pos[0] - cc.look[0], cc.pos[1] - cc.look[1], cc.pos[2] - cc.look[2]);
  return {focus: d, cinf: cc.fov <= 34 ? 12 : cc.fov <= 41 ? 7 : 0};
};
/** heads on screen at f (world centre + radius): film/scripts/toon_faces.mjs checks captions and edges with it */
export function heads(f: number): Head[] {
  HEADS = []; actors(f, roomOf(camAt(f).look)); return HEADS;
}
export const WORMRULE = {
  build: (e: Parameters<typeof buildWorld>[0]) => { W = buildWorld(e); return updateWorld; },
  frame: (f: number): FrameState => {
    const cam = camAt(f), room = roomOf(cam.look);
    HEADS = [];
    const o = ROOMS[room].o;
    return {cam, light: lightOf(room), dof: lensFor(cam), actors: actors(f, room), shadowAt: [o[0], o[1] + 1, o[2]]};
  },
};
