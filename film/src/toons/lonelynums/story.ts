// "lonelynums": Mohan Srivastava, the Tic-Tac-Toe scratch tickets and the numbers that appear only once.
// Every beat is timed from the narration's word timings (public/voice/lonelynums.words.json) with cue(line, word):
// actions land 0-3 frames before their word, so a re-voiced script re-flows the whole Short.
//
// ACTION TIMELINE (frames; A story action | D reactor | F living set | G foreground parallax | cam)
//  0   "The lottery swore its scratch tickets were pure luck."   A Mohan holds a ticket up to the lamp, PURE LUCK? banner and the $3 / $1,000,000
//      price sign behind him (the hook, readable at frame 0)    D clerk rolls her eyes (128)   F clock ticks, neon flickers, customers pass the window
//      G tickets rack / lamp shade in front   cam: MS on Mohan, then macro on the rack (scratch 32), tilt up to the banner (pure 58)
//  88  "One statistician read them without scratching."  A ticket to the lamp (read 112)  D clerk  cam: CU, macro ticket + lamp, clerk CU
//  151 "Mohan Srivastava gets a Tic-Tac-Toe ticket as a gift."  A macro of the ticket on the counter, pull back to the two-shot, title macro, he picks it up (ticket 211)
//      D skeptic arms crossed   F bell, clock   cam: pull_back_reveal
//  244 "He's a geological statistician, so he studies it."  A squint, pencil behind the ear   D skeptic watches  cam: orbit CU, two-shot
//  334 "A skeptic sneers, 'It's a lottery, genius. Just scratch it.'"  A skeptic points + laughs (374 mouth flaps)  D Mohan deadpan  cam: orbit around the skeptic, CU Mohan
//  448 "Nobody beats a lottery with a pencil."  A skeptic mimes a tiny pencil (489)  D Mohan takes the pencil from behind his ear  cam: push_in
//  506 "He stays calm. He keeps studying the tiny numbers."  A desk at night: the pencil hovers over the grid, magnifier  F lamp moth, curtains  cam: follow the pencil, lens macro
//  596 "His desk looks like a crime wall, but with lottery tickets."  A tickets pop onto the cork board, strings link them (every ~5 frames)  D moth circles the lamp  cam: pull_back_reveal
//  691 "Hours later, he spots something. Some numbers appear only once in a grid."  A Mohan leans closer, the pencil circles 4, 9, 6, 5 one by one (716, 752, 770, 790)  cam: push_in macros
//  818 "Wait, the printed numbers hint at the winners?"  A stare, macro on the silver coating  cam: push_in
//  888 "He grabs a stack of tickets and marks the winners without scratching."  A X marks pop onto six tickets (every 11 frames)  cam: speed_whip into the desk
//  986 "Then he scratches, and nearly all his picks pay."  A coins scrape the coating of six tickets, WIN appears (996 + 7 each), flakes fly
//      D skeptic drops his cap (nearly 1024), clerk startled  cam: foreground_wipe (flight into the store)
//  1073 "He could have bought a thousand tickets. He picks up the phone instead."  A tickets rain down (1073-1115), flight to the lobby, he lifts the corded phone (1122)
//      D official drops his clipboard (1143)  F phones ring, ceiling fan, staff walk by  cam: hard-free flight (hard_cut replaced by a whip)
//  1165 "The lottery pulls the game. A redesigned one replaces it."  A official peels the old poster, it falls, pins the new one (1235)  D staff shrug  cam: tilt_up_reveal
//  1261 "You see, every ticket's grids are filled with numbers, and some show up only once."  A x-ray dive into the giant ticket, the ONE red ring draws round a
//      single number (1267), the loners glow (1352+)  cam: xray_dive
//  1392 "Those loners are like the one kid in a class photo with no twin."  A the kid in yellow stands alone at the edge of the class photo  D pairs of twins in matching clothes
//      F dust in the sunbeams, kids fidget  cam: moving_dissolve flight, CU kid, twins
//  1494 "Winning tickets hide three loners in a row. Losing tickets can't."  A three loners light up in a row (1521+), the bar joins them (1548), the losing row stays dark  cam: push_in, orbit
//  1604 "The coating hides the picture. The pattern shows through."  A silver coating covers the ticket, a light beam makes the pattern show through (1657)  cam: orbit
//  1694 "He scratches the ticket he picked. Three in a row."  A Mohan scrapes, three stars line up (1745), confetti, the skeptic faints into the chip crates, bags fly,
//      the PURE LUCK? banner drops crooked  D clerk shocked  cam: push_in then a locked wide (the punchline holds 0.87 s)
import * as THREE from 'three';
import {Actor, FrameState, Light} from '../../toon/engine';
import {arm, drawToon, Outfit, Pose, poseKey} from '../../toon/cast';
import {aim, at, blinkAt, Cam, camFromKeys, CamKey, clamp, E, EaseName, idle, lerp, lerp3, ramp, talk, V3, walk} from '../../toon/motion';
import {LIGHTS} from '../../toon/lights';
import {buildWorld, cellPos, CORNER, DESK, GRID, GYM, LOBBY, O, ringGeo, ROOM, World} from './world';
import wordsJson from '../../../public/voice/lonelynums.words.json';
import voiceJson from '../../../public/voice/lonelynums.json';

// ---------- timing (from the voice) ----------
type Wd = {w: string; s: number; e: number; f: number};
type Ln = {text: string; start: number; end: number; startFrame: number; endFrame: number};
const WORDS = wordsJson as Wd[];
const LINES = (voiceJson as {lines: Ln[]}).lines;
const lineWords = LINES.map((ln) => WORDS.filter((w) => w.s >= ln.start - 0.02 && w.s < ln.end));
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9$]/g, '');
/** frame of the n-th word in line i starting with q (falls back to the line start, so a re-voiced script never crashes the render) */
export const cue = (i: number, q: string, n = 0): number => {
  const ws = lineWords[i].filter((w) => norm(w.w).startsWith(norm(q)));
  const w = ws[Math.min(n, ws.length - 1)];
  return w ? w.f : LINES[i].startFrame;
};
const LS = (i: number) => LINES[i].startFrame, LE = (i: number) => LINES[i].endFrame;
export const DURATION = LE(LINES.length - 1) + 26;      // the punchline holds ~0.87 s

export const B = {
  scratch: cue(0, 'scratch'), pure: cue(0, 'pure'), one: cue(0, 'one'), read: cue(0, 'read'), scratching0: cue(0, 'scratching'),
  mohan: cue(1, 'mohan'), gets: cue(1, 'gets'), tic: cue(1, 'tic'), ticket1: cue(1, 'ticket'), geo: cue(1, 'geological'), stat: cue(1, 'statistician'), so1: cue(1, 'so'), studies: cue(1, 'studies'),
  skeptic: cue(2, 'skeptic'), its: cue(2, "it's"), genius: cue(2, 'genius'), just: cue(2, 'just'),
  nobody: cue(3, 'nobody'), pencil: cue(3, 'pencil'),
  stays: cue(4, 'stays'), keeps: cue(4, 'keeps'), tiny: cue(4, 'tiny'),
  crime: cue(5, 'crime'), wall: cue(5, 'wall'), tickets5: cue(5, 'tickets'),
  hours: cue(6, 'hours'), spots: cue(6, 'spots'), some6: cue(6, 'some'), once6: cue(6, 'once'),
  wait: cue(7, 'wait'), hint: cue(7, 'hint'),
  grabs: cue(8, 'grabs'), marks: cue(8, 'marks'), winners8: cue(8, 'winners'),
  then9: cue(9, 'then'), scratches9: cue(9, 'scratches'), nearly: cue(9, 'nearly'), pay: cue(9, 'pay'),
  could: cue(10, 'could'), thousand: cue(10, '1000'), picks10: cue(10, 'picks'), instead: cue(10, 'instead'),
  pulls: cue(11, 'pulls'), game: cue(11, 'game'), replaces: cue(11, 'replaces'),
  you: cue(12, 'you'), see: cue(12, 'see'), grids: cue(12, 'grids'), some12: cue(12, 'some'), show12: cue(12, 'show'), once12: cue(12, 'once'),
  those: cue(13, 'those'), kid: cue(13, 'kid'), twin: cue(13, 'twin'),
  winning: cue(14, 'winning'), three: cue(14, 'three'), row: cue(14, 'row'), losing: cue(14, 'losing'),
  coating: cue(15, 'coating'), picture: cue(15, 'picture'), pattern: cue(15, 'pattern'), through: cue(15, 'through'),
  scratches16: cue(16, 'scratches'), picked: cue(16, 'picked'), win: cue(16, '3'),
};
// set changes (camera flights); the flight starts a few frames before the line and lands on its first word
const F_DESK = LS(4) - 8, F_CORNER2 = LS(9) - 10, F_LOBBY = cue(10, 'picks') - 14, F_GRID = LS(12) - 6, F_GYM = LS(13) - 1, F_GRID2 = LS(14) - 8, F_CORNER3 = LS(16) - 8;

// ---------- cast (new for this Short) ----------
const CAST: Record<string, Outfit> = {
  mohan: {shirt: '#2fa39a', pants: '#3a3a48', hair: 'side', hairCol: '#17141a', glasses: true, pencilEar: '#f2c23a'},
  mohanB: {shirt: '#2fa39a', pants: '#3a3a48', hair: 'side', hairCol: '#17141a', glasses: true},
  skeptic: {shirt: '#ff8a1f', shirt2: '#ffb347', pattern: 'vest', pants: '#3a4a6a', hat: 'cap', hatCol: '#c8302a', moustache: true, bushy: true, hairCol: '#3a2418', size: 'big'},
  skepticBare: {shirt: '#ff8a1f', shirt2: '#ffb347', pattern: 'vest', pants: '#3a4a6a', hair: 'tuft', moustache: true, bushy: true, hairCol: '#3a2418', size: 'big'},
  clerk: {shirt: '#8a5ac8', shirt2: '#f4ecd8', pattern: 'cardigan', pants: '#4a4152', hair: 'curly', hairCol: '#c4c4cc'},
  kid: {shirt: '#ffd23a', pants: '#3a3a48', hair: 'tuft', hairCol: '#2d2018', size: 'kid', hood: '#f2b800'},
  official: {shirt: '#24324f', pants: '#24324f', tie: '#2fa04a', hair: 'none', size: 'adult'},
  pass1: {shirt: '#e86aa0', pants: '#4a5a8a', hat: 'beanie', hatCol: '#3fb0a0'},
  pass2: {shirt: '#4ab3d9', pants: '#6b4a7a', hair: 'curly', hairCol: '#8a4a2a'},
  staff1: {shirt: '#f4f1ea', pants: '#2f2c38', hair: 'comb', hairCol: '#9a9aa4', tie: '#d96a4a'},
  staff2: {shirt: '#7a4fc2', pants: '#2f2c38', hair: 'side', hairCol: '#5a3a26', size: 'teen'},
  twinA: {shirt: '#e8508a', pants: '#3a3a48', hair: 'curly', hairCol: '#2d2018', size: 'kid'},
  twinB: {shirt: '#3a7ad8', pants: '#3a3a48', hair: 'side', hairCol: '#5a3a26', size: 'kid'},
  twinC: {shirt: '#3fb0a0', pants: '#4a4152', hair: 'tuft', hairCol: '#8a4a2a', size: 'kid'},
};
type Size = 'kid' | 'teen' | 'adult' | 'big';
const PX = 2.25 / 1000;                                  // card metres per design pixel
/** head centre above the soles (m) and head radius (m) for a card size (cast.ts geometry) */
const headOf = (size: Size = 'adult') => {
  const sc = size === 'kid' ? 0.74 : size === 'teen' ? 0.88 : 1, R = size === 'kid' ? 128 : 112;
  const py = 975 - (975 - (535 - 0.82 * R)) * sc;
  return {dy: (1000 - py) * PX - 2.25 * 0.025, r: R * 1.06 * sc * PX};
};
export type Head = {id: string; p: V3; r: number; moving?: boolean};
let HEADS: Head[] = [];
/** world position of a hand: side 'L'/'R' is the SCREEN's left/right; dx, dy from the cast.ts arm table (design px from the shoulder) */
const HAND: Record<string, [number, number]> = {up: [88, -138], hold: [-20, 96], ear: [50, -90], hang: [26, 168], point: [168, -12]};
const handAt = (p: V3, side: 'L' | 'R', a: keyof typeof HAND, z = 0.08): V3 => {
  const [hx, hy] = HAND[a], s = side === 'R' ? 1 : -1;
  return [p[0] + s * (62 + hx) * PX, p[1] + (975 - (545 + hy)) * PX, p[2] + z];
};
const headAt = (p: V3, id: string): V3 => [p[0], p[1] + headOf(CAST[id].size).dy, p[2]];
const mid = (a: V3, b: V3): V3 => lerp3(a, b, 0.5);

// ---------- places ----------
const C = (x: number, y: number, z: number): V3 => O(CORNER, x, y, z);
const MC1 = C(-1.6, 0, -0.3), SK1 = C(1.5, 0, 0.5), CL = C(-2.6, 0, -2.9), MC2 = C(-0.2, 0, -0.9), SK2 = C(1.6, 0, 0.2);
const MD = O(DESK, -2.1, 0, -2.5);
const ML = O(LOBBY, -0.2, 0, -0.4), OF = O(LOBBY, 3.4, 0, -2.6);
const KIDS: [string, string, V3][] = [
  ['twinA', 'a1', O(GYM, -1.9, 0, 0.4)], ['twinA', 'a2', O(GYM, -1.35, 0, 0.4)], ['twinB', 'b1', O(GYM, -0.6, 0, 0.4)], ['twinB', 'b2', O(GYM, -0.05, 0, 0.4)],
  ['twinC', 'c1', O(GYM, -1.5, 0.45, -0.7)], ['twinC', 'c2', O(GYM, -0.95, 0.45, -0.7)], ['kid', 'loner', O(GYM, 3.0, 0, 0.4)],
];
const MH1 = headAt(MC1, 'mohan'), SKH1 = headAt(SK1, 'skeptic'), CLH = headAt(CL, 'clerk'), MH2 = headAt(MC2, 'mohanB'), SKH2 = headAt(SK2, 'skepticBare');
const MDH = headAt(MD, 'mohanB'), MLH = headAt(ML, 'mohanB'), OFH = headAt(OF, 'official');
const KIDH = headAt(KIDS[6][2], 'kid'), TWB = mid(headAt(KIDS[2][2], 'twinB'), headAt(KIDS[3][2], 'twinB'));
const GT: V3 = O(GRID, 0, 3.0, -1.5), TW = 3.6, TH = 5.0;
const cellW = (c: number, r: number, z = 0.1): V3 => { const [x, y] = cellPos(c, r, TW, TH); return [GT[0] + x, GT[1] + y, GT[2] + z]; };
const DG: V3 = O(DESK, -0.6, 2.05, -3.1);
const dcell = (c: number, r: number, z = 0.03): V3 => { const [x, y] = cellPos(c, r, 1.5, 2.1); return [DG[0] + x, DG[1] + y, DG[2] + z]; };
const END_T: V3 = C(-2.2, 1.3, -1.6);

// ---------- camera ----------
type Shot = {f: number; pos: V3; look: V3; fov: number; roll?: number; move?: number; ease?: EaseName; drift?: {pos?: V3; look?: V3; fov?: number; roll?: number; orbit?: number}};
/** a macro / insert camera on point t: distance d, azimuth az and elevation el (deg) */
const mac = (t: V3, o: {d: number; az?: number; el?: number; fov?: number; roll?: number}) => {
  // el <= -25 means "looking down at a table" (camera ABOVE the target); mild negative el is a low camera looking up
  const az = ((o.az ?? 0) * Math.PI) / 180, e0 = o.el ?? 0, el = ((e0 <= -25 ? -e0 : e0) * Math.PI) / 180;
  return {pos: [t[0] + Math.sin(az) * Math.cos(el) * o.d, t[1] + Math.sin(el) * o.d, t[2] + Math.cos(az) * Math.cos(el) * o.d] as V3, look: t, fov: o.fov ?? 36, roll: o.roll ?? 0};
};
const wide = (pos: V3, look: V3, fov = 46, roll = 0) => ({pos, look, fov, roll});
const orbitAbout = (pos: V3, look: V3, deg: number): V3 => {
  const a = (deg * Math.PI) / 180, x = pos[0] - look[0], z = pos[2] - look[2];
  return [look[0] + x * Math.cos(a) + z * Math.sin(a), pos[1], look[2] - x * Math.sin(a) + z * Math.cos(a)];
};
const add3 = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const FL = {move: 10, ease: 'smooth' as EaseName};         // a flight between two sets: smooth, ~1/3 s
const SHOTS: Shot[] = [
  // ---- hook (corner store): the stakes are on the wall, the banner reads PURE LUCK?
  {f: 0, ...aim(MH1, {X: 540, Y: 900, R: 125, fov: 40, az: 14, el: 0, roll: -4}), move: 0, drift: {orbit: -7}},
  {f: B.scratch - 4, ...mac(C(-1.2, 1.95, -3.3), {d: 3.6, az: -14, fov: 34, roll: 3}), move: 10},
  {f: B.pure - 4, ...mac(C(-1.2, 3.0, -3.3), {d: 4.4, az: 12, el: -8, fov: 38, roll: -3}), move: 10},
  {f: B.one - 3, ...aim(MH1, {X: 540, Y: 790, R: 205, fov: 36, az: -12, el: 3, roll: 3}), move: 10},
  {f: B.read - 3, ...mac(C(-1.3, 2.1, -0.2), {d: 3.4, az: 10, el: -4, fov: 36, roll: -3}), move: 9},
  {f: B.scratching0 - 2, ...aim(CLH, {X: 540, Y: 840, R: 170, fov: 38, az: 10, el: 2, roll: 2}), move: 9},
  // ---- the gift
  {f: LS(1) - 2, ...mac(C(-2.3, 0.9, -1.85), {d: 1.7, el: -52, fov: 34, roll: 3}), move: 9},
  {f: B.mohan + 14, ...aim(mid(MH1, SKH1), {X: 540, Y: 900, R: 62, fov: 44, az: -6, el: 4, roll: -2}), move: 14},
  {f: B.tic - 4, ...mac(C(-2.3, 0.92, -2.15), {d: 1.5, el: -48, fov: 32, roll: -2}), move: 10},
  {f: B.ticket1 - 2, ...aim(MH1, {X: 540, Y: 800, R: 190, fov: 36, az: 12, el: 2, roll: 2}), move: 10},
  {f: B.geo - 6, ...aim(MH1, {X: 540, Y: 860, R: 150, fov: 40, az: -22, el: 3, roll: -2}), move: 10},
  {f: B.so1 - 3, ...aim(mid(MH1, SKH1), {X: 540, Y: 880, R: 70, fov: 44, az: 8, el: 4, roll: 2}), move: 12},
  // ---- the skeptic
  {f: LS(2) - 2, ...aim(SKH1, {X: 540, Y: 800, R: 190, fov: 36, az: 22, el: 0, roll: -3}), move: 9},
  {f: B.its - 2, ...aim(SKH1, {X: 540, Y: 860, R: 130, fov: 40, az: -16, el: 2, roll: 3}), move: 9},
  {f: B.just - 4, ...aim(MH1, {X: 540, Y: 800, R: 220, fov: 36, az: -8, el: 2, roll: -2}), move: 9},
  {f: LS(3) - 2, ...aim(SKH1, {X: 540, Y: 800, R: 150, fov: 38, az: 8, el: 3, roll: 3}), move: 9},
  {f: B.pencil - 2, ...aim(MH1, {X: 540, Y: 790, R: 210, fov: 36, az: 10, el: 2, roll: -3}), move: 9},
  // ---- the desk at night
  {f: F_DESK, ...aim(MDH, {X: 540, Y: 880, R: 125, fov: 40, az: 16, el: 2, roll: 3}), ...FL},
  {f: B.keeps - 4, ...mac(DG, {d: 3.0, az: -8, fov: 36, roll: -2}), move: 11},
  {f: B.tiny - 6, ...mac(O(DESK, -0.6, 0.9, -1.1), {d: 1.3, el: -55, fov: 30, roll: 3}), move: 10},
  {f: LS(5) - 2, ...mac(O(DESK, -2.4, 2.6, -3.2), {d: 1.4, fov: 32, roll: -2}), move: 8},
  {f: LS(5) + 10, ...wide(O(DESK, 0.2, 1.8, 6.2), O(DESK, -1.0, 1.0, -2.8), 46, 2), move: 14},
  {f: B.crime - 2, ...mac(O(DESK, -0.8, 2.1, -3.2), {d: 5, az: 28, el: 2, fov: 40, roll: -2}), move: 12},
  {f: B.tickets5 - 2, ...mac(O(DESK, -1.4, 1.75, -1.65), {d: 2.2, az: -12, fov: 34, roll: 2}), move: 10},
  {f: LS(6) - 1, ...aim(MDH, {X: 540, Y: 790, R: 200, fov: 36, az: -14, el: 2, roll: 3}), move: 10},
  {f: B.spots - 1, ...mac(dcell(0, 1), {d: 1.7, az: 6, fov: 32, roll: -2}), move: 9},
  {f: B.some6 - 2, ...mac(DG, {d: 3.0, az: -10, fov: 36, roll: 2}), move: 10},
  {f: B.once6 - 6, ...mac(mid(dcell(1, 1), dcell(2, 1)), {d: 2.2, az: -8, fov: 32, roll: -2}), move: 10},
  {f: LS(7) - 2, ...aim(MDH, {X: 540, Y: 780, R: 215, fov: 36, az: 8, el: 2, roll: 2}), move: 10},
  {f: B.hint - 6, ...mac(O(DESK, -0.8, 0.88, -1.2), {d: 1.5, el: -50, fov: 30, roll: -3}), move: 10},
  {f: LS(8) - 2, ...aim(MDH, {X: 540, Y: 880, R: 110, fov: 40, az: 12, el: 2, roll: 2}), move: 6},
  {f: B.marks - 14, ...mac(O(DESK, 0.0, 0.88, -1.2), {d: 5.0, el: -40, fov: 34, roll: -3}), move: 10},
  {f: B.winners8 - 3, ...aim(MDH, {X: 540, Y: 800, R: 190, fov: 36, az: -10, el: 2, roll: 3}), move: 10},
  // ---- back in the store: the scratch
  {f: F_CORNER2, ...mac(C(-1.65, 0.9, -1.85), {d: 3.8, el: -35, fov: 34, roll: 2}), ...FL},
  {f: B.nearly - 6, ...aim(SKH2, {X: 540, Y: 800, R: 190, fov: 36, az: 12, el: 2, roll: -3}), move: 10},
  {f: B.pay - 10, ...mac(C(-1.65, 0.9, -1.85), {d: 4.6, az: -10, el: -28, fov: 34, roll: 2}), move: 10},
  {f: LS(10) - 1, ...aim(MH2, {X: 540, Y: 800, R: 190, fov: 36, az: -10, el: 2, roll: 2}), move: 10},
  {f: B.thousand - 4, ...wide(C(0.5, 1.9, 6.2), C(-1.5, 1.8, -1.0), 46, -2), move: 12},
  // ---- the lobby
  {f: F_LOBBY, ...mac(O(LOBBY, 1.2, 1.4, -1.6), {d: 1.8, az: -10, fov: 32, roll: 2}), ...FL},
  {f: B.picks10 + 4, ...aim(MLH, {X: 540, Y: 800, R: 200, fov: 36, az: 12, el: 2, roll: -2}), move: 10},
  {f: B.instead - 3, ...aim(OFH, {X: 540, Y: 850, R: 150, fov: 38, az: -14, el: 2, roll: 2}), move: 10},
  {f: LS(11) - 2, ...mac(O(LOBBY, 3.0, 2.4, -3.3), {d: 2.8, az: -18, el: -20, fov: 34, roll: 3}), move: 9},
  {f: B.game - 1, ...aim(OFH, {X: 540, Y: 800, R: 175, fov: 38, az: 12, el: -2, roll: -2}), move: 16},
  {f: B.replaces - 20, ...mac(O(LOBBY, 3.2, 1.7, -3.0), {d: 5.2, az: 8, fov: 38, roll: -2}), move: 10},
  {f: LS(11) + 82, ...wide(O(LOBBY, 0.6, 2.2, 6.4), O(LOBBY, 0.6, 1.6, -1.5), 48, 2), move: 10},
  // ---- "You see,": the x-ray dive into the giant ticket
  {f: F_GRID, ...mac(O(LOBBY, -2.7, 2.1, -3.3), {d: 3.0, fov: 34}), move: 6, ease: 'in' as EaseName},
  {f: B.you + 1, ...mac(add3(GT, [0, 0, 0.1]), {d: 6.5, az: 0, el: 2, fov: 40, roll: 0}), ...FL},
  {f: B.grids - 2, ...mac(mid(cellW(1, 1), cellW(2, 2)), {d: 3.4, az: -14, fov: 34, roll: -2}), move: 11},
  {f: B.some12 - 20, ...mac(mid(cellW(1, 0), cellW(2, 1)), {d: 3.2, az: 18, el: 4, fov: 34, roll: 2}), move: 11},
  {f: B.some12 - 4, ...mac(cellW(0, 1), {d: 2.2, az: -16, fov: 32, roll: -2}), move: 11},
  // ---- the class photo
  {f: F_GYM, ...wide(O(GYM, 1.6, 1.5, 7.0), O(GYM, 0.4, 1.0, 0), 44, 2), move: 1, ease: 'in' as EaseName},
  {f: B.kid - 2, ...aim(KIDH, {X: 540, Y: 820, R: 180, fov: 36, az: -14, el: 2, roll: -3}), move: 11},
  {f: B.twin - 16, ...aim(TWB, {X: 540, Y: 860, R: 110, fov: 40, az: 16, el: 2, roll: 3}), move: 11},
  // ---- three in a row
  {f: F_GRID2, ...mac(mid(cellW(0, 1), cellW(2, 1)), {d: 7.2, fov: 36, roll: 2}), ...FL},
  {f: B.three + 12, ...mac(mid(cellW(0, 1), cellW(2, 1)), {d: 5.2, az: -24, el: 3, fov: 34, roll: -2}), move: 11},
  {f: B.losing - 2, ...mac(mid(cellW(1, 2), cellW(2, 2)), {d: 3.0, az: 14, fov: 34, roll: 2}), move: 10},
  // ---- the coating
  {f: LS(15) - 2, ...mac(add3(GT, [0, 0, 0.1]), {d: 7.5, az: -10, el: 4, fov: 42, roll: -2}), move: 10},
  {f: B.pattern - 6, ...mac(mid(cellW(1, 1), cellW(2, 2)), {d: 3.0, az: 22, fov: 34, roll: 2}), move: 11},
  // ---- the ending
  {f: F_CORNER3, ...aim(MH2, {X: 540, Y: 860, R: 125, fov: 40, az: 10, el: 2, roll: -2}), ...FL},
  {f: B.picked - 14, ...mac(END_T, {d: 3.0, az: 4, fov: 32, roll: 2}), move: 10},
  {f: B.win - 1, ...wide(C(0.8, 2.1, 6.6), C(0.4, 1.4, -1.0), 46), move: 12, drift: {pos: [0, 0, -0.05] as V3, fov: -0.5, roll: 0, orbit: 1.5}},
].sort((a, b) => a.f - b.f);

function keysFrom(shots: Shot[], end: number): CamKey[] {
  const K: CamKey[] = [];
  shots.forEach((s, i) => {
    const next = shots[i + 1], nf = next ? next.f : end;
    const arrive = s.f + Math.max(0, Math.min(s.move ?? 12, nf - s.f - 2));
    K.push({f: arrive, pos: s.pos, look: s.look, fov: s.fov, roll: s.roll ?? 0, ease: s.ease ?? 'outHard'});
    const d = s.drift ?? {};
    if (nf > arrive) {
      const orb = d.orbit ?? (i % 2 ? 1 : -1) * Math.min(12, 0.2 * (nf - arrive));
      K.push({f: nf, pos: add3(orbitAbout(s.pos, s.look, orb), d.pos ?? lerp3([0, 0, 0], [s.look[0] - s.pos[0], s.look[1] - s.pos[1], s.look[2] - s.pos[2]], 0.03)),
        look: add3(s.look, d.look ?? [0, 0, 0]), fov: s.fov + (d.fov ?? -1.5), roll: (s.roll ?? 0) + (d.roll ?? 0), ease: 'smooth'});
    }
  });
  return K;
}
// ---------- regions: which little world the camera is in ----------
type Reg = 'desk' | 'corner' | 'lobby' | 'grid' | 'gym';
const REGS: {id: Reg; off: V3; H: number; light: Light}[] = [
  {id: 'desk', off: DESK, H: 3.6, light: LIGHTS.night}, {id: 'corner', off: CORNER, H: 3.8, light: LIGHTS.interior}, {id: 'lobby', off: LOBBY, H: 4.4, light: LIGHTS.day},
  {id: 'grid', off: GRID, H: 11, light: LIGHTS.stage}, {id: 'gym', off: GYM, H: 5.2, light: LIGHTS.golden},
];
const dist2 = (a: V3, b: V3) => Math.hypot(a[0] - b[0], a[2] - b[2]);
const nearest = (p: V3) => REGS.map((r) => ({r, d: dist2(p, r.off)})).sort((a, b) => a.d - b.d);
/** every camera key stays inside its set (walls, ceiling); keys far from every set (flight points) are left alone */
const inside = (k: CamKey): CamKey => {
  const {r, d} = nearest(k.look)[0];
  if (d > 14) return k;
  const c = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
  const [ox, , oz] = r.off, grid = r.id === 'grid';
  return {...k, pos: [ox + c(k.pos[0] - ox, grid ? -9 : -ROOM.x + 0.4, grid ? 9 : ROOM.x - 0.4), c(k.pos[1], 0.35, r.H - 0.35), oz + c(k.pos[2] - oz, grid ? -9 : ROOM.zBack + 0.7, grid ? 10 : 7.0)]};
};
const KEYS = keysFrom(SHOTS, DURATION).map(inside);
KEYS.forEach((k, i) => { if (i && k.f < KEYS[i - 1].f) throw new Error(`camera keys out of order at frame ${k.f}`); });
const KICKS = [{f: B.nearly, a: 0.6}, {f: B.win, a: 1.0}, {f: B.pulls, a: 0.5}, {f: B.thousand, a: 0.4}];
const CAMS = new Map<number, Cam>();
export function camAt(f: number): Cam {
  const k = Math.round(f * 1000) / 1000;
  const hit = CAMS.get(k); if (hit) return hit;
  const c = camFromKeys(KEYS, f, {kicks: KICKS});
  if (CAMS.size > 600) CAMS.clear();
  CAMS.set(k, c); return c;
}
const regionAt = (cam: Cam): Reg => nearest(cam.pos)[0].r.id;
const mixLight = (a: Light, b: Light, t: number): Light => {
  const col = (x: string | undefined, y: string | undefined, d: string) => new THREE.Color(x ?? d).lerp(new THREE.Color(y ?? d), t).getStyle();
  const n = (x: number | undefined, y: number | undefined, d: number) => lerp(x ?? d, y ?? d, t);
  return {sky: col(a.sky, b.sky, '#fff'), ground: col(a.ground, b.ground, '#888'), hemi: n(a.hemi, b.hemi, 1), sun: col(a.sun, b.sun, '#fff'), sunI: n(a.sunI, b.sunI, 1), az: n(a.az, b.az, 60), el: n(a.el, b.el, 50),
    fog: col(a.fog, b.fog, '#fff'), fogNear: n(a.fogNear, b.fogNear, 40), fogFar: n(a.fogFar, b.fogFar, 300), skyTop: col(a.skyTop, b.skyTop, '#88f'), skyHor: col(a.skyHor, b.skyHor, '#fff'),
    sunDisc: col(a.sunDisc, b.sunDisc, '#000000'), sunSize: n(a.sunSize, b.sunSize, 0), sat: n(a.sat, b.sat, 1.1), gain: col(a.gain, b.gain, '#ffffff'), lift: col(a.lift, b.lift, '#000000'), vig: n(a.vig, b.vig, 0.2)};
};
function lightAt(cam: Cam): Light {
  const [a, b] = nearest(cam.pos), t = clamp((a.d / (a.d + b.d) - 0.3) / 0.4);
  return t <= 0 ? a.r.light : mixLight(a.r.light, b.r.light, E.smooth(t));
}

// ---------- fading actors out of bad framings (never a one-frame pop) ----------
const PC = new THREE.PerspectiveCamera(40, 1080 / 1920, 0.05, 2500);
const FW = new THREE.Vector3(), RT = new THREE.Vector3(), UP = new THREE.Vector3(), PV = new THREE.Vector3();
function badAt(hp: V3, r: number, moving: boolean, c: Cam): number {
  PC.position.set(...c.pos); PC.up.set(0, 1, 0); PC.lookAt(...c.look); PC.rotateZ((c.roll * Math.PI) / 180); PC.fov = c.fov; PC.updateProjectionMatrix(); PC.updateMatrixWorld();
  FW.set(0, 0, -1).applyQuaternion(PC.quaternion);
  PV.set(...hp); if (PV.clone().sub(PC.position).dot(FW) < 0.1) return 0;
  RT.set(1, 0, 0).applyQuaternion(PC.quaternion); UP.set(0, 1, 0).applyQuaternion(PC.quaternion);
  const s = PV.clone().project(PC), x = (s.x + 1) / 2 * 1080, y = (1 - s.y) / 2 * 1920;
  const e = PV.clone().addScaledVector(RT, r).project(PC), px = Math.abs((e.x + 1) / 2 * 1080 - x);
  const e2 = PV.clone().addScaledVector(UP, r).project(PC), py = Math.abs((1 - e2.y) / 2 * 1920 - y);
  if (x + px < 0 || x - px > 1080 || y + py < 0 || y - py > 1920) return 0;
  if (y + py * 0.85 > 1230 && y - py * 0.85 < 1372 && Math.abs(x - 540) < 400 + px * 0.8) return 1;      // under the captions
  const outside = Math.max(0, px - x, x + px - 1080, py - y, y + py - 1920);
  if (outside > 0.12 * px && px < 300 && px > 40 && !moving) return 1;                                 // a cropped face
  if (2 * px > 0.58 * 1080) return 1;
  return 0;
}
const fadeOf = (hp: V3, r: number, moving: boolean, f: number): number => {
  let s = 0, n = 0;
  for (let o = -8; o <= 8; o += 2) { s += badAt(hp, r, moving, camAt(clamp(f + o, 0, DURATION))); n++; }
  return clamp(1 - (s / n) * 2.5);
};
const actor = (id: string, p: V3, pose: Pose, f: number, seed: number, extra: Partial<Actor> & {roll?: number} = {}): Actor[] => {
  const i = idle(f, seed), o = CAST[id], h = headOf(o.size);
  const ps: Pose = {blink: blinkAt(f, seed), headTilt: i.headTilt, bob: i.bob, ...pose, lean: (pose.lean ?? 0) + i.tilt};
  const roll = extra.roll ?? 0, x = p[0] + i.sway;
  const hp: V3 = [x - h.dy * Math.sin(roll), p[1] + h.dy * Math.cos(roll) + (ps.bob ?? 0) * 2.25, p[2]];
  const moving = (ps.walk ?? -1) >= 0 || Math.abs(roll) > 0.01;
  const alpha = fadeOf(hp, h.r, moving, f);
  if (alpha < 0.03) return [];
  if (alpha >= 0.5) HEADS.push({id, p: hp, r: h.r, moving});
  return [{key: poseKey(id, ps), draw: (g) => drawToon(g, o, ps), x, y: p[1], z: p[2], alpha, ...extra}];
};
const lookCam = (f: number, p: V3) => clamp(-0.6 * Math.sign(camAt(f).pos[0] - p[0]));

// ---------- world animation ----------
let W: World | null = null;
const show = (m: THREE.Object3D, on: boolean) => { m.visible = on; };
/** a thrown piece: parabola from `from` with velocity v (m/s), landing on the floor with a small bounce */
const fly = (from: V3, v: V3, t: number, floor: number): V3 => {
  const g = 9.8; let y = from[1] + v[1] * t - 0.5 * g * t * t;
  if (y < floor) { const tl = (v[1] + Math.sqrt(v[1] * v[1] + 2 * g * (from[1] - floor))) / g, b = t - tl; y = floor + Math.max(0, 0.18 * Math.sin(Math.min(Math.PI, b * 7)) * Math.exp(-b * 2)); }
  return [from[0] + v[0] * t, y, from[2] + v[2] * t];
};
const rnd = (i: number, k: number) => Math.sin(i * 12.9898 + k * 78.233) * 0.5 + 0.5;

function updateWorld(f: number) {
  const w = W as World, cam = camAt(f), camV = new THREE.Vector3(...cam.pos);
  void camV;
  const reg = regionAt(cam);
  // ---------------- corner ----------------
  w.clockHand.rotation.z = -f * 0.0035 - 0.03 * Math.sin(f * 0.21);
  w.bell.rotation.z = 0.05 * Math.sin(f * 0.07) + (f >= B.win ? 0.4 * Math.sin(f * 0.5) * Math.exp(-(f - B.win) * 0.05) : 0);
  w.neonMesh.material = (f % 47 < 3 || f % 31 === 0) ? w.neonOn : w.neon;
  const bt = ramp(f, B.win + 4, B.win + 22);
  w.banner.rotation.z = 0.02 * Math.sin(f * 0.05) - 0.62 * E.in(bt) * (f >= B.win ? 1 : 0);
  show(w.counterTicket, f < B.ticket1 - 1);
  w.payTickets.forEach((m, i) => {
    const t0 = B.scratches9 + i * 7, t1 = t0 + 9;
    const inStore = f >= F_CORNER2 && f < F_LOBBY + 30;
    m.coat.visible = inStore && f < t1; m.win.visible = inStore && f >= t1;
    const c = m.coat.scale; c.set(1 - 0.5 * ramp(f, t0, t1), 1 - 0.5 * ramp(f, t0, t1), 1);
  });
  w.flakes.forEach((m, i) => {
    const k = i % 7, st = i < 7 ? B.scratches9 + k * 7 + 2 : B.scratches16 + 2 + k * 6, a = (f - st) / 30;
    const ok = a >= 0 && a < 0.7 && (i < 7 ? k < 6 : k < 4);
    if (!ok) { m.position.set(0, -50, 0); return; }
    const base: V3 = i < 7 ? C(-2.9 + k * 0.5, 0.9, -1.85) : [END_T[0] + (k - 1.5) * 0.15, END_T[1] - 0.2, END_T[2] + 0.2];
    const p = fly(base, [(rnd(i, 1) - 0.5) * 1.2, 1.6 + rnd(i, 2), 0.5 + rnd(i, 3)], a, 0.86);
    m.position.set(...p); m.rotation.set(a * 9, a * 7, 0);
  });
  // cap: drops off his head on "nearly all"
  const capOn = f >= B.nearly - 2 && f < F_LOBBY + 20;
  show(w.cap, capOn);
  if (capOn) { const a = (f - (B.nearly - 2)) / 30, hd = headAt(SK2, 'skepticBare'); const p = fly([hd[0], hd[1] + 0.3, hd[2] + 0.05], [0.5, 1.2, 0.3], a, 0.12); w.cap.position.set(...p); w.cap.rotation.set(a * 2, a * 3, a * 5); }
  // tickets rain on "could have bought 1,000" (and the clipboard falls in the lobby, and the ending's confetti)
  w.confetti.forEach((m, i) => {
    let on = false;
    if (f >= B.could - 2 && f < B.thousand + 40 && i < 24) {
      const t0 = B.could + i * 1.6, a = (f - t0) / 30; on = a >= 0;
      if (on) { const p = fly(C(-3.2 + rnd(i, 1) * 5.4, 4.0 + rnd(i, 2), -1.2 + rnd(i, 3) * 1.8), [0, 0, 0], a, 0.1 + 0.02 * (i % 5)); m.position.set(...p); m.rotation.set(a * 3 + i, i, a * 4); m.scale.setScalar(2.6); }
    } else if (f >= B.win - 2 && i >= 0) {
      const a = (f - B.win - 1 - (i % 7)) / 30; on = a >= 0 && a < 2.2;
      if (on) { const p = fly(add3(END_T, [0, 0.1, 0.1]), [(rnd(i, 4) - 0.5) * 4.4, 3.2 + rnd(i, 5) * 2.2, (rnd(i, 6) - 0.2) * 2.4], a, 0.1); m.position.set(...p); m.rotation.set(a * 6 + i, a * 4, a * 7); m.scale.setScalar(1.7); }
    }
    if (f >= F_LOBBY + 18 && f < B.instead + 40 && i === 24) {            // the official's clipboard
      on = f >= B.instead - 6; const a = (f - (B.instead - 6)) / 30;
      if (on) { const hd = handAt(OF, 'R', 'hold', 0.1), p = fly(hd, [0.2, 0.4, 0.5], a, 0.05); m.position.set(...p); m.rotation.set(Math.PI / 2 + a * 4, 0, a * 3); m.scale.set(3.6, 1, 5); }
    } else if (i === 24) on = false;
    show(m, on); if (!on) m.position.set(0, -50, 0);
  });
  show(w.endTicket, f >= F_CORNER3);
  w.endCoats.forEach((m, i) => { const t = ramp(f, B.scratches16 + 2 + i * 12, B.scratches16 + 12 + i * 12 + (i === 2 ? 6 : 0)); m.visible = t < 1; m.scale.setScalar(1 - 0.4 * t); });
  w.endSyms.forEach((m, i) => { const t = ramp(f, B.win - 1, B.win + 9); m.visible = t > 0; m.scale.setScalar(Math.max(0.01, E.smooth(t) * (1 + 0.1 * Math.sin(f * 0.2 + i)))); m.rotation.z = f * 0.02; });
  w.chipBags.forEach((b, i) => {
    const h0 = w.chipHome[i], a = (f - (B.win + 2 + (i % 4))) / 30;
    if (a < 0) { b.position.set(...h0); b.rotation.set(0, 0, 0); return; }
    const p = fly(h0, [(rnd(i, 7) - 0.3) * 3.2, 2.0 + rnd(i, 8) * 2.5, (rnd(i, 9) - 0.2) * 2.4], a, 0.12);
    b.position.set(...p); b.rotation.set(a * 5 + i, a * 3, a * 4);
  });
  // ---------------- desk ----------------
  const bulb = O(DESK, -1.4, 1.7, -1.65);
  const ma = f * 0.19;
  w.moth.position.set(bulb[0] + Math.cos(ma) * 0.36, bulb[1] + 0.1 * Math.sin(ma * 1.7) + 0.05, bulb[2] + Math.sin(ma) * 0.3);
  w.moth.rotation.y = -ma;
  w.moth.children.forEach((c) => { if (c.name === 'wl') c.rotation.z = 0.6 * Math.sin(f * 1.1); if (c.name === 'wr') c.rotation.z = -0.6 * Math.sin(f * 1.1); });
  (w.lampBulb.material as THREE.MeshToonMaterial).emissiveIntensity = 1.5 + 0.12 * Math.sin(f * 0.37) + 0.08 * Math.sin(f * 0.9);
  w.curtains.forEach((c, k) => {
    const pa = c.geometry.attributes.position, b0 = c.userData.base as Float32Array;
    for (let i = 0; i < pa.count; i++) { const x = b0[i * 3], y = b0[i * 3 + 1], hang = 0.5 - y / 2.2; pa.setZ(i, Math.sin(f * 0.1 + x * 6 + y * 2.5 + k * 2) * 0.09 * Math.max(0, hang + 0.3)); pa.setX(i, x + Math.sin(f * 0.08 + y * 2 + k) * 0.04 * Math.max(0, hang)); }
    pa.needsUpdate = true;
  });
  w.crimeItems.forEach((g, i) => { const t = ramp(f, LS(5) + i * 5, LS(5) + i * 5 + 8); show(g, t > 0); g.scale.setScalar(Math.max(0.01, E.smooth(t))); });
  w.strings.forEach((s, i) => { show(s, f >= LS(5) + 30 + i * 5); });
  // the pencil rings (graphite) circle the four loners one by one
  const ringT = [B.spots - 1, B.some6 + 4, B.once6 - 12, B.once6 + 8];
  w.penRings.forEach((m, i) => {
    const p = ramp(f, ringT[i], ringT[i] + 14); show(m, p > 0.02);
    if (p > 0.02 && (p < 1 || !m.userData.done)) { m.geometry.dispose(); const c = cellPos(i, 1, 1.5, 2.1); m.geometry = ringGeo([DG[0] - DESK[0] + c[0], DG[1] + c[1], DG[2] - DESK[2] + 0.04], 0.17, 0.12, p, 0.011); m.userData.done = p >= 1; }
  });
  // the pencil: hovers over the grid, circles the loners, then taps the marked tickets
  const pe = w.pencil;
  let pp: V3 = O(DESK, 1.6, 1.6, -1.0);
  if (f >= F_DESK && f < F_CORNER2) {
    if (f < LS(5)) { const k = f * 0.08; pp = [dcell(1 + Math.round(Math.sin(f * 0.02) * 1.4) * 0 , 1)[0] + 0.35 * Math.sin(k), dcell(0, 0)[1] - 0.25 - 0.2 * Math.abs(Math.sin(k * 0.8)), DG[2] + 0.2]; }
    else if (f < LS(8)) { const i = clamp(Math.floor((f - (B.spots - 1)) / 20), 0, 3), c = dcell(i, 1, 0.12); pp = [c[0] + 0.12, c[1] + 0.06, c[2]]; }
    else { const i = clamp(Math.floor((f - B.marks + 14) / 11), 0, 5); pp = O(DESK, -1.0 + i * 0.4 + 0.1, 0.96, -1.1); }
  }
  pe.position.set(...pp); pe.rotation.set(0.9, 0, -0.5); show(pe, f >= F_DESK && f < F_CORNER2);
  w.deskTickets.forEach((m, i) => {
    m.coat.visible = f >= B.wait; m.win.visible = false;
    const t = ramp(f, B.marks - 10 + i * 11, B.marks - 2 + i * 11); m.xmark.visible = t > 0; m.xmark.scale.setScalar(Math.max(0.01, E.smooth(t)));
  });
  // ---------------- lobby ----------------
  w.fan.rotation.y = f * 0.12;
  w.handset.visible = f < B.picks10 - 4;
  w.handset.rotation.z = f >= B.could - 2 && f < B.picks10 - 4 ? 0.06 * Math.sin(f * 1.7) : 0;
  const pt = ramp(f, B.pulls - 2, B.pulls + 14), fall = B.game - 6;
  show(w.oldPoster, f < fall + 22);
  w.oldPoster.rotation.x = -0.95 * E.out(pt) - 0.4 * ramp(f, fall, fall + 18);
  w.oldPoster.rotation.z = 0.5 * E.smooth(ramp(f, fall, fall + 18));
  w.oldPoster.position.set(3.0 + 0.3 * ramp(f, fall, fall + 20), 2.95 - 2.2 * E.in(ramp(f, fall, fall + 20)), -3.4 + 0.4 * ramp(f, fall, fall + 20));
  const np = ramp(f, B.replaces - 18, B.replaces - 4); show(w.newPoster, np > 0); w.newPoster.scale.setScalar(Math.max(0.01, E.out(np)));
  // ---------------- grid ----------------
  const ringP = ramp(f, B.see - 2, B.see + 18), ringOn = f >= B.see - 2 && f < F_GYM + 4;
  show(w.red, ringOn);
  if (ringOn && (ringP < 1 || !w.red.userData.done)) { w.red.geometry.dispose(); const c = cellW(0, 1, 0.12); w.red.geometry = ringGeo(c, 0.3, 0.26, ringP, 0.022); w.red.userData.done = ringP >= 1; }
  const glow = (i: number) => {
    if (f >= B.some12 && f < F_GYM) return ramp(f, B.show12 + i * 5, B.show12 + i * 5 + 8);
    if (f >= F_GRID2 && f < B.losing) return i < 3 ? ramp(f, B.winning + 6 + i * 9, B.winning + 14 + i * 9) : 0;
    if (f >= B.losing && f < B.pattern - 2) return 0.25 * (i < 3 ? 1 : 0);
    if (f >= B.pattern - 2) return i < 3 ? ramp(f, B.pattern - 2, B.pattern + 8) : 0;
    return 0;
  };
  w.glowCells.forEach((m, i) => { const t = glow(i); show(m, t > 0.01); (m.material as THREE.MeshBasicMaterial).opacity = 0.62 * t + 0.08 * t * Math.sin(f * 0.3 + i); });
  show(w.rowBar, (f >= B.row - 3 && f < B.losing + 2) || f >= B.pattern + 6);
  const co = f < B.coating - 4 ? 0 : f < B.picture ? 0.97 * ramp(f, B.coating - 4, B.coating + 10) : f < B.pattern - 4 ? 0.97 : 0.97 - 0.62 * ramp(f, B.pattern - 4, B.pattern + 8);
  show(w.coat, f >= B.coating - 4 && f < F_CORNER3 + 4); (w.coat.material as THREE.MeshToonMaterial).opacity = co;
  show(w.beam, f >= B.coating - 4 && f < F_CORNER3); (w.beam.material as THREE.MeshBasicMaterial).opacity = 0.18 * ramp(f, B.coating - 4, B.coating + 12) * (0.8 + 0.2 * Math.sin(f * 0.3));
  w.sparks.forEach((m, i) => { const a = f * 0.012 + i * 1.7; m.position.set(Math.cos(a) * (2.2 + (i % 4) * 0.7), 1.4 + (i % 5) * 0.9 + 0.3 * Math.sin(f * 0.04 + i), -1.0 + Math.sin(a) * 1.4); });
  // ---------------- gym ----------------
  w.dust.forEach((m, i) => { const a = f * 0.006 + i * 0.7; m.position.set(-4 + ((i * 1.37 + f * 0.004) % 8), 0.8 + ((i * 0.53 + f * 0.003 * (1 + (i % 3) * 0.3)) % 3.6), -1.2 + Math.sin(a) * 1.8); });
  w.beams.forEach((b, i) => { (b.material as THREE.MeshBasicMaterial).opacity = 0.12 + 0.03 * Math.sin(f * 0.02 + i); });
  void reg;
}

// ---------- actors ----------
const walkAcross = (x0: number, x1: number, f: number, f0: number, f1: number) => { const t = ramp(f, f0, f1); return {x: lerp(x0, x1, t), w: t > 0 && t < 1 ? walk(f, f0, 1.0, 0.5, Math.abs(x1 - x0) * t).phase : -1}; };
function actors(f: number, reg: Reg): Actor[] {
  const out: Actor[] = [];
  if (reg === 'corner') {
    const second = f >= F_CORNER2 - 6 && f < LS(4);
    const late = f >= F_CORNER2 - 6;
    // Mohan: hook ticket, gift, calm under mockery (pencil behind the ear), then scratching at the counter
    const mid1 = !late;
    const mex = at<Pose['expr']>([[0, 'smug'], [B.one, 'think'], [B.read + 8, 'smile'], [LS(1), 'neutral'], [B.ticket1, 'think'], [B.so1, 'think'], [LS(2), 'deadpan'], [B.pencil - 4, 'sly'],
      [F_CORNER2, 'grin'], [B.nearly, 'smug'], [B.could, 'grin'], [F_CORNER3, 'think'], [B.picked, 'smile'], [B.win - 2, 'grin']], f);
    const mp = mid1 ? MC1 : MC2;
    const mohanId = mid1 && f < B.pencil + 6 ? 'mohan' : 'mohanB';
    const handUp = f >= B.win - 2;
    const pose: Pose = mid1 ? {expr: mex, look: -0.2, propsL: f < 140 || f >= B.ticket1 ? ['ticket'] : [],
      ...arm('L', [[0, 'up'], [B.scratching0 + 2, 'hang'], [B.ticket1 - 8, 'hold']], f), ...arm('R', [[0, 'hang'], [B.pencil - 6, 'ear'], [B.pencil + 6, 'hold']], f), lean: 0}
      : {expr: mex, look: 0.3, props: handUp ? [] : ['coin'], propHand: 'R', ...arm('R', [[0, 'hold'], [B.win - 3, 'up']], f), ...arm('L', [[0, 'hold'], [B.win - 3, 'up']], f), lean: handUp ? -3 : 3 * Math.sin(f * 0.2)};
    if (!(f >= LS(4) && f < F_CORNER2 - 6)) out.push(...actor(mohanId, mp, pose, f, 1));
    // skeptic: arms crossed, points and laughs, mimes a pencil, stops laughing, drops his cap, faints into the chips
    const sk2 = late, faint = ramp(f, B.win + 2, B.win + 26);
    const sex = at<Pose['expr']>([[0, 'smug'], [LS(2), 'laugh'], [LS(3), 'smug'], [B.pencil - 6, 'laugh'], [LS(4), 'smug'], [F_CORNER2, 'shock'], [B.nearly + 30, 'worried'], [F_CORNER3, 'smug'], [B.win, 'shock']], f);
    const sp: V3 = sk2 ? SK2 : SK1;
    const spose: Pose = {expr: sex, look: -0.4, talk: talk(f, B.its - 2, LE(2)) * 0.8 + talk(f, LS(3), LE(3) - 4) * 0.6,
      ...arm('R', [[0, 'hip'], [LS(1), 'cross'], [B.its - 4, 'point'], [LS(3) - 6, 'hold'], [LS(3) + 30, 'cross'], [F_CORNER2, 'up'], [B.nearly + 40, 'hang'], [B.win - 2, 'up']], f),
      ...arm('L', [[0, 'hip'], [LS(1), 'cross'], [B.its - 4, 'hip'], [LS(3) + 30, 'cross'], [F_CORNER2, 'up'], [B.nearly + 40, 'hang'], [B.win - 2, 'up']], f),
      lean: sex === 'laugh' ? 7 * Math.sin(f * 0.45) : 0, squash: sex === 'laugh' ? 0.02 * Math.sin(f * 0.9) : 0};
    const fp: V3 = [sp[0] + 1.3 * E.smooth(faint), sp[1] + 0.35 * E.smooth(faint), sp[2] - 0.2 * faint];
    out.push(...actor(f >= B.nearly - 2 ? 'skepticBare' : 'skeptic', fp, spose, f, 2, {roll: -1.45 * E.in(faint) * (f >= B.win + 2 ? 1 : 0)}));
    // the clerk behind the counter
    const cex = at<Pose['expr']>([[0, 'bored'], [B.read + 14, 'deadpan'], [B.scratching0 - 4, 'bored'], [F_CORNER2 + 12, 'shock'], [F_LOBBY, 'shock'], [F_CORNER3, 'neutral'], [B.win - 2, 'shock'], [B.win + 20, 'laugh']], f);
    out.push(...actor('clerk', CL, {expr: cex, look: 0.4, ...arm('L', [[0, 'hold'], [F_CORNER2 + 12, 'up'], [F_LOBBY - 6, 'hold'], [B.win - 2, 'up']], f), ...arm('R', [[0, 'hold'], [F_CORNER2 + 12, 'up'], [F_LOBBY - 6, 'hold'], [B.win - 2, 'up']], f),
      headTilt: f > B.scratching0 - 24 && f < B.scratching0 + 16 ? 10 * Math.sin(ramp(f, B.scratching0 - 24, B.scratching0 + 16) * Math.PI) : 0}, f, 3));
    // customers pass the window outside
    const p1 = ((f * 0.045 + 3) % 16) - 6, p2 = 9 - ((f * 0.038 + 5) % 16);
    out.push(...actor('pass1', C(p1, 0, -5.4), {expr: 'smile', walk: walk(f, 0, 1.0, 0.5, p1 + 20).phase, look: 0.5}, f, 4));
    out.push(...actor('pass2', C(p2, 0, -5.8), {expr: 'neutral', walk: walk(f, 0, 1.0, 0.5, 40 - p2).phase, look: -0.5}, f, 5, {flip: true}));
    void second;
  } else if (reg === 'desk') {
    const ex = at<Pose['expr']>([[0, 'think'], [B.stays, 'neutral'], [LS(5), 'worried'], [B.hours, 'think'], [B.spots - 4, 'shock'], [B.spots + 8, 'grin'], [B.wait - 2, 'shock'], [B.wait + 30, 'think'], [LS(8), 'grin'], [B.winners8, 'smug'], [LS(9) - 8, 'grin']], f);
    out.push(...actor('mohanB', MD, {expr: ex, look: 0.15, ...arm('R', [[0, 'hold'], [B.spots - 4, 'point'], [B.marks - 14, 'hold']], f), ...arm('L', [[0, 'hold'], [B.wait, 'hip'], [B.marks - 14, 'hold']], f),
      lean: -9 * E.smooth(ramp(f, B.hours, B.spots)) * (f < B.wait ? 1 : 0.3), talk: 0}, f, 1));
  } else if (reg === 'lobby') {
    const ex = at<Pose['expr']>([[0, 'smug'], [B.picks10 + 4, 'grin'], [B.instead, 'smug']], f);
    out.push(...actor('mohanB', ML, {expr: ex, look: 0.2, props: f >= B.picks10 ? ['phone'] : [], ...arm('L', [[0, 'hang'], [B.picks10 - 4, 'ear']], f), ...arm('R', [[0, 'hang'], [B.picks10 + 12, 'hip']], f), talk: talk(f, B.picks10 + 8, B.instead + 4) * 0.7}, f, 1));
    const oex = at<Pose['expr']>([[0, 'worried'], [B.instead - 6, 'shock'], [LS(11), 'angry'], [B.game, 'worried'], [B.replaces - 12, 'neutral'], [B.replaces, 'smile']], f);
    out.push(...actor('official', OF, {expr: oex, look: -0.5, props: f < B.instead - 6 ? ['page'] : [], propHand: 'R',
      ...arm('R', [[0, 'hold'], [B.instead - 6, 'up'], [B.instead + 8, 'hang'], [B.replaces - 14, 'up'], [B.replaces + 14, 'hip']], f), ...arm('L', [[0, 'hold'], [B.pulls - 4, 'up'], [B.game + 14, 'hang']], f)}, f, 6));
    const s1 = walkAcross(-5.2, 5.4, f, F_LOBBY - 4, F_LOBBY + 110), s2 = walkAcross(5.4, -5.2, f, LS(11) - 20, LS(11) + 100);
    out.push(...actor('staff1', O(LOBBY, s1.x, 0, -2.9), {expr: 'neutral', walk: s1.w, look: 0.5, armL: 'hold', armR: 'hang'}, f, 7, {flip: false}));
    out.push(...actor('staff2', O(LOBBY, s2.x, 0, -3.1), {expr: f > B.replaces ? 'smile' : 'neutral', walk: s2.w, look: -0.5, ...arm('L', [[0, 'hang'], [B.replaces + 6, 'shrug']], f)}, f, 8));
  } else if (reg === 'gym') {
    KIDS.forEach(([id, key, p], i) => {
      const loner = key === 'loner', seed = 20 + i;
      const ex: Pose['expr'] = loner ? 'grin' : i % 2 ? 'smile' : 'grin';
      const arms = loner ? {...arm('R', [[0, 'hang'], [B.kid - 4, 'wave']], f), armL: 'hip' as const} : {armL: 'hang' as const, armR: 'hang' as const};
      out.push(...actor(id, p, {expr: ex, look: loner ? -0.5 : 0, ...arms, lean: 2 * Math.sin(f * 0.06 + i * 2)}, f, seed));
    });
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
  HEADS = []; actors(f, regionAt(camAt(f))); return HEADS;
}
const FOCUS: Record<Reg, V3> = {desk: O(DESK, -1, 1, -2), corner: C(-1, 1, -1), lobby: O(LOBBY, 1, 1, -1), grid: O(GRID, 0, 2, 0), gym: O(GYM, 0, 1, 0)};
export const LONELYNUMS = {
  build: (e: Parameters<typeof buildWorld>[0]) => { W = buildWorld(e); return updateWorld; },
  frame: (f: number): FrameState => {
    const cam = camAt(f), reg = regionAt(cam);
    HEADS = [];
    return {cam, light: lightAt(cam), dof: lensFor(cam), actors: actors(f, reg), shadowAt: FOCUS[reg]};
  },
};
void lookCam;
