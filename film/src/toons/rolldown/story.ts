// "rolldown": James Harvey, Cash WinFall and the roll-down weeks. Every beat is timed from the narration's word
// timings (public/voice/rolldown.words.json) with cue(line, word): actions land 0-3 frames before their word.
//
// ACTION TIMELINE (word -> story action | reactor | FX | living background | foreground parallax | camera)
// L0 hook  "An MIT student beat the lottery with math... and the state kept selling him tickets."
//   f0 "An": Harvey's hand slams the 300,000-TICKETS bundle on the counter (lands f3), newspaper board reads
//        "$2 TICKETS, BEATEN BY MATH" | clerk eyes the bundle | impact kick, printer spitting paper ribbon | pennants
//        sway, fan turns, snow outside the door | LOTTO pennants near the lens | fast pull-back reveal from f1
//   "lottery": macro, the printer spits a burst of tickets (2nd beat ~1.1 s) | - | tickets arc out | ribbon | - | swing in
//   "math": Harvey close, calm half-smile, brochure in hand | clerk behind | - | fan | pennant | push in + orbit
//   "state kept selling": official in the STATE LOTTERY window counts cash, waves for more on "selling" | Harvey looks
//        over | bill flick | booth lamp | counter edge | fast move left; "tickets": wide, printer stream, all three
// L1 "The game is Cash WinFall. Every ticket costs two dollars."
//   "The": macro on the terminal ("$2 ✓") -> "Cash": tilt up, the CASH WINFALL $2 poster lights, bulbs chase
//   "Every": wide on the queue, each shopper slides two coins across the counter (staggered 6 f) | bored faces |
//   "costs": macro, coins slide and clink by the terminal
// L2 "Everyone knows the lottery is a sucker's game."
//   "Everyone": shopper 1 close, scratching a ticket | "lottery": queue nods along (head tilts) | "sucker's": the
//   ticket is tossed, camera follows it down into the bin of losers, the queue sighs above
// L3 "Say you can beat it, and the clerk laughs: 'Sure. And my goldfish runs a bank.'"
//   "Say": two-shot Harvey + clerk | "clerk laughs": push in, clerk sprays coffee (3D droplets), kick | "Sure":
//   clerk close, mouth flapping, points at the bowl | "goldfish": macro, the goldfish in a tiny tie swims a circle |
//   "runs a bank": wide, shoppers snicker, Harvey deadpan
// L4 "James Harvey doesn't argue. He reads the rules."
//   foreground wipe past the aisle rack to Harvey; JAMES HARVEY label pops on "James" | "He reads": he unfolds the
//   brochure, clerk still chuckling behind (two-shot)
// L5 "And in those rules, he spots one strange word: roll-down."
//   brochure (3D) below his calm face | "spots": Harvey close, eyes widen | "word": push in from above onto the
//   brochure, his finger stops on the highlighted ROLL-DOWN line, it glows on "roll-down"
// L6 HARD CUT #1 on "He" -> dorm (night, snow): friends dump envelopes, cash pile grows on "pool their cash" |
//   "They buy": Harvey tallies chalk marks on the probability board | "huge batches": wide, friends cheer, fan papers
//   flutter, moth at the lamp | wipe (a fat cash envelope sweeps the lens) back to the store
// L7 "Hundreds of thousands of tickets, one drawing." low on the cartons -> tilt up as the TICKETS cartons stack to
//   the ceiling | "one drawing": clerk's jaw drops, "!" pops
// L8 "The printer wheezes like a marathon runner." orbit the printer: headband on, it sweats drops and coughs paper on
//   "wheezes" | "marathon": clerk fans it with a magazine
// L9 "Wait, more tickets just means more losing, right?" wide: shopper 1 holds one ticket up beside the carton
//   mountain, queue tilts heads | "losing": push in on the puzzled face
// L10 "Not on those weeks. They win, again and again, for years." friends slap prize cheques on the counter, the stack
//   climbs on "win" / "again" / "again" | calendar pages fly off the wall | "years": clerk faints into the snack
//   rack, bags scatter | wipe (a calendar page) to the office
// L11 "And the state knows. It keeps selling, because it earns on every ticket." office wide, ball cage tumbling,
//   clock ticking, flag outside | official close, nods | "earns": coins clink into the STATE CUT drawer | "every
//   ticket": official winks at the camera | push through into the drawer
// L12 you_see X-RAY DIVE down the drawer shaft into the prize vault | the ONE red ring draws round the $2M sack on
//   "jackpot" | "hits $2M": the meter rolls $1.4M -> $1.7M -> $2,000,000 | "nobody matches": six balls bounce off their
//   six slots | Harvey stands under the tower pointing up
// L13 "...the money slides down to the smaller prizes." the sack tips on "slides"; gold coins pour, follow them down
//   MATCH 5 -> 4 -> 3, heaps grow; Harvey grins under MATCH 3 | wipe (a cookie bag) to the bakery
// L14 analogy: baker at closing, OPEN sign flips to CLOSED on "closing" | "same price": the chalkboard SAME PRICE,
//   MORE COOKIES | "extra cookies": baker piles cookies on every plate | "every plate": the customer grins | wipe
// L15 dorm: the balance scale; the ticket lands in one pan on "ticket", the scale tips on "worth more" (one ticket
//   outweighs two dollar coins), Harvey taps it on "than $2"
// L16 "Buy enough, and luck evens out." macro on floor tickets -> pull back: a wave flips them all to WIN, friends cheer
// L17 HARD CUT #2 on "The" -> store: printer humming close | "and the ticket pile": tilt up as the pile buries the
//   counter | "climbs past the clerk's head": it swallows the clerk, only his hand pokes out holding the coffee;
//   Harvey and the queue stare up; LIMIT: NONE note on the printer. Held 0.75 s.
import * as THREE from 'three';
import {Actor, FrameState, Light} from '../../toon/engine';
import {drawToon, Outfit, Pose, poseKey} from '../../toon/cast';
import {at, blinkAt, Cam, camFromKeys, CamKey, clamp, E, EaseName, idle, lerp, lerp3, ramp, talk, V3, walk} from '../../toon/motion';
import {LIGHTS} from '../../toon/lights';
import {BAKERY, BOWL, BOXES, buildWorld, CALENDAR, CHECKS, COUNTER_TOP, DORM, OFFICE, PILE, PLATES, POSTER, PRINTER, SACK, SCALE, SHAFT, SLOTS, TERMINAL, TRAYS, VAULT_Y, World} from './world';
import wordsJson from '../../../public/voice/rolldown.words.json';
import voiceJson from '../../../public/voice/rolldown.json';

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
export const DURATION = LE(LINES.length - 1) + 18;      // the punchline holds ~0.8 s after the last word ends

// ---------- cast (new for this Short; real people are OUR characters with a name label) ----------
const CAST: Record<string, Outfit> = {
  harvey: {shirt: '#2fa3a0', hood: '#23807e', backpack: '#e3b23c', pants: '#3a4a6b', glasses: true, hair: 'side', hairCol: '#3a2a20', slim: true},
  clerk: {shirt: '#f6f4f0', shirt2: '#8a2a3a', pattern: 'apron', pants: '#3a3a48', moustache: true, bushy: true, hair: 'tuft', hairCol: '#1b1822', size: 'big'},
  fA: {shirt: '#5a6a8a', pants: '#3a3a48', hat: 'beanie', hatCol: '#f08a24', shirt2: '#fff1c8', hatLift: 0.08},
  fB: {shirt: '#7a4fc2', shirt2: '#b89cff', pattern: 'stripes', pants: '#4a4152', hair: 'curly', hairCol: '#2d2018'},
  fC: {shirt: '#9be36a', pants: '#5a5a7a', hair: 'tuft', hairCol: '#8a4a2a'},
  official: {shirt: '#24324f', shirt2: '#1a2440', pattern: 'vest', tie: '#c9a040', pants: '#24324f', hair: 'comb', hairCol: '#a8a8b4'},
  baker: {shirt: '#f4f0ea', shirt2: '#ffffff', pattern: 'apron', apronStripe: '#f19ab8', pants: '#6a5a6a', hat: 'chef', hatLift: 0.12, cheeks: '#f6b8c8', size: 'teen', round: true},
  qA: {shirt: '#c8463c', pants: '#3a3a48', hat: 'flat', hatCol: '#3a3a48'},
  qB: {shirt: '#8a5a3a', shirt2: '#c9a070', pattern: 'stripes', pants: '#4a4a5a', hair: 'curly', hairCol: '#2a2020', size: 'big'},
  qC: {shirt: '#7ec4ec', pants: '#6b4a7a', hair: 'side', hairCol: '#8a4a2a'},
};
const PX = 2.25 / 1000;                                  // card metres per design pixel
/** head centre above the soles (m) and head radius (m) for an outfit (cast.ts geometry) */
const headOf = (o: Outfit) => {
  const size = o.size ?? 'adult';
  const sc = size === 'kid' ? 0.74 : size === 'teen' ? 0.88 : 1, R = size === 'kid' ? 128 : 112;
  const wide = (size === 'big' ? 1.18 : 1) * (o.round ? 1.2 : 1) * (o.slim ? 0.9 : 1), tall = o.slim ? 1.06 : 1;
  const py = 975 - (975 - (535 - 0.82 * R)) * sc * tall;
  return {dy: (1000 - py) * PX - 2.25 * 0.025, r: R * 1.06 * sc * wide * PX};
};
export type Head = {id: string; p: V3; r: number; moving?: boolean};
let HEADS: Head[] = [];

const actor = (id: string, p: V3, pose: Pose, f: number, seed: number, extra: Partial<Actor> = {}): Actor => {
  const i = idle(f, seed);
  const ps: Pose = {blink: blinkAt(f, seed), headTilt: i.headTilt, bob: i.bob, ...pose, lean: (pose.lean ?? 0) + i.tilt};
  const h = headOf(CAST[id]), roll = extra.roll ?? 0, dy = h.dy + (ps.bob ?? 0) * 2.25;
  HEADS.push({id, p: [p[0] + i.sway - Math.sin(roll) * dy, p[1] + Math.cos(roll) * dy, p[2]], r: h.r, moving: (ps.walk ?? -1) >= 0});
  return {key: poseKey(id, ps), draw: (g) => drawToon(g, CAST[id], ps), x: p[0] + i.sway, y: p[1], z: p[2], ...extra};
};
const headAt = (p: V3, id: string): V3 => [p[0], p[1] + headOf(CAST[id]).dy, p[2]];
const add3 = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const mid = (a: V3, b: V3): V3 => lerp3(a, b, 0.5);

// ---------- places ----------
const HV: V3 = [-1.25, 0, -0.15], CL: V3 = [PILE[0], 0, -1.75], CL2: V3 = [1.15, 0, -1.75], OFS: V3 = [-3.65, 0, -3.95];
const Q: V3[] = [[1.15, 0, 0.3], [1.85, 0, 0.5], [2.55, 0, 0.7]];
const FS: V3[] = [[-2.85, 0, 0.55], [-2.25, 0, 0.85], [-1.75, 0, 0.7]];
const D = (x: number, y: number, z: number): V3 => [DORM[0] + x, DORM[1] + y, DORM[2] + z];
const O = (x: number, y: number, z: number): V3 => [OFFICE[0] + x, y, OFFICE[2] + z];
const K = (x: number, y: number, z: number): V3 => [BAKERY[0] + x, BAKERY[1] + y, BAKERY[2] + z];
const HD: V3 = D(1.2, 0, -1.5), HD2: V3 = D(0.85, 0, -1.35);
const FD: V3[] = [D(-0.85, 0, -1.15), D(-0.1, 0, -0.75), D(0.6, 0, -1.2)];
const FD2: V3[] = [D(-1.9, 0, -1.1), D(-1.15, 0, -0.85), D(2.0, 0, -1.2)];
const OFP: V3 = O(1.0, 0, -1.7), HVV: V3 = [OFFICE[0] + 2.3, VAULT_Y, OFFICE[2] - 0.6];
const BKP: V3 = K(-0.4, 0, -1.45), CUP: V3 = K(1.05, 0, 0.2);
const BRO: V3 = [HV[0] + 0.02, 0.86, HV[2] + 0.36];      // the 3D brochure, held low in front of him
const DRAWER_TOP: V3 = [SHAFT[0], 0.62, SHAFT[2]];

// ---------- the beats ----------
export const B = {
  beat0: cue(0, 'beat'), lottery0: cue(0, 'lottery'), math: cue(0, 'math'), state0: cue(0, 'state'), selling0: cue(0, 'selling'), tickets0: cue(0, 'tickets'),
  cash1: cue(1, 'cash'), every1: cue(1, 'every'), costs: cue(1, 'costs'), two1: cue(1, '$2'),
  lottery2: cue(2, 'lottery'), sucker: cue(2, 'sucker'), game2: cue(2, 'game'),
  clerk: cue(3, 'clerk'), laughs: cue(3, 'laughs'), sure: cue(3, 'sure'), goldfish: cue(3, 'goldfish'), runs: cue(3, 'runs'), bank: cue(3, 'bank'),
  james: cue(4, 'james'), argue: cue(4, 'argue'), he4: cue(4, 'he'), reads: cue(4, 'reads'),
  spots: cue(5, 'spots'), strange: cue(5, 'strange'), word: cue(5, 'word'), rolldown: cue(5, 'rolldown'),
  pool: cue(6, 'pool'), cash6: cue(6, 'cash'), they6: cue(6, 'they'), huge: cue(6, 'huge'), batches: cue(6, 'batches'),
  of7: cue(7, 'of'), tickets7: cue(7, 'tickets'), one7: cue(7, 'one'), drawing: cue(7, 'drawing'),
  printer8: cue(8, 'printer'), wheezes: cue(8, 'wheezes'), like8: cue(8, 'like'), marathon: cue(8, 'marathon'),
  wait: cue(9, 'wait'), more9: cue(9, 'more'), losing: cue(9, 'losing'), right: cue(9, 'right'),
  not: cue(10, 'not'), win: cue(10, 'win'), again1: cue(10, 'again', 0), again2: cue(10, 'again', 1), years: cue(10, 'years'),
  knows: cue(11, 'knows'), it11: cue(11, 'it'), selling11: cue(11, 'selling'), earns: cue(11, 'earns'), every11: cue(11, 'every'), ticket11: cue(11, 'ticket'),
  you: cue(12, 'you'), see: cue(12, 'see'), jackpot: cue(12, 'jackpot'), hits: cue(12, 'hits'), twoM: cue(12, '$2m'), nobody: cue(12, 'nobody'), numbers: cue(12, 'numbers'),
  money: cue(13, 'money'), slides: cue(13, 'slides'), down: cue(13, 'down'), smaller: cue(13, 'smaller'), prizes: cue(13, 'prizes'),
  bakery: cue(14, 'bakery'), closing: cue(14, 'closing'), same: cue(14, 'same'), extra: cue(14, 'extra'), every14: cue(14, 'every'), plate: cue(14, 'plate'),
  average: cue(15, 'average'), ticket15: cue(15, 'ticket'), worth: cue(15, 'worth'), more15: cue(15, 'more'), two15b: cue(15, '$2', 1),
  buy: cue(16, 'buy'), and16: cue(16, 'and'), luck: cue(16, 'luck'), out: cue(16, 'out'),
  humming: cue(17, 'humming'), and17: cue(17, 'and'), pile: cue(17, 'pile'), climbs: cue(17, 'climbs'), past: cue(17, 'past'), clerks: cue(17, 'clerks'), head: cue(17, 'head'),
};
const CUT1 = LS(6), CUT2 = LS(17);                         // hard cuts, on word onsets ("He", "The")
const WIPES: {f: number; mat: 'envelope' | 'calendar' | 'bag' | 'ticket'}[] = [
  {f: LS(7) - 2, mat: 'envelope'}, {f: LS(11) - 3, mat: 'calendar'}, {f: LS(14) - 2, mat: 'bag'}, {f: LS(15) - 2, mat: 'ticket'}];
const [W1, W2, W3, W4] = WIPES.map((w) => w.f);
const DIVE0 = LS(12) - 8;                                  // the x-ray dive into the STATE CUT drawer (14 frames)

// ---------- camera ----------
type Shot = {f: number; pos: V3; look: V3; fov: number; roll?: number; move?: number; ease?: EaseName; path?: V3[]; cut?: boolean;
  drift?: {pos?: V3; look?: V3; fov?: number; roll?: number; orbit?: number}};
const orbitAbout = (pos: V3, look: V3, deg: number): V3 => {
  const a = (deg * Math.PI) / 180, x = pos[0] - look[0], z = pos[2] - look[2];
  return [look[0] + x * Math.cos(a) + z * Math.sin(a), pos[1], look[2] - x * Math.sin(a) + z * Math.cos(a)];
};
/** A camera that puts world point F (a face) at screen (X, Y) px, drawn with radius R px (r = its radius in m),
 *  seen from direction az (deg around y, 0 = from +z) and el (deg up). Framing by intent, not by guesswork. */
const aim = (F: V3, o: {X?: number; Y?: number; R: number; r?: number; fov?: number; az?: number; el?: number; roll?: number}) => {
  const fov = o.fov ?? 40, r = o.r ?? 0.267, t = Math.tan((fov * Math.PI) / 360);
  const d = (r * 960) / (o.R * t);
  const az = ((o.az ?? 0) * Math.PI) / 180, el = ((o.el ?? 0) * Math.PI) / 180;
  const sa = Math.sin(az), ca = Math.cos(az), se = Math.sin(el), ce = Math.cos(el);
  const dir: V3 = [sa * ce, se, ca * ce], right: V3 = [ca, 0, -sa], up: V3 = [-sa * se, ce, -ca * se];
  const dy = (((o.Y ?? 960) - 960) / 960) * d * t, dx = (((o.X ?? 540) - 540) / 540) * d * t * (1080 / 1920);
  const look: V3 = [F[0] + up[0] * dy - right[0] * dx, F[1] + up[1] * dy, F[2] + up[2] * dy - right[2] * dx];
  return {pos: [look[0] + dir[0] * d, look[1] + dir[1] * d, look[2] + dir[2] * d] as V3, look, fov, roll: o.roll ?? 0};
};
/** a macro on an object: camera d metres from T, from direction az/el */
const mac = (T: V3, o: {d: number; az?: number; el?: number; fov?: number; roll?: number}) => {
  const az = ((o.az ?? 0) * Math.PI) / 180, el = ((o.el ?? 0) * Math.PI) / 180;
  return {pos: [T[0] + o.d * Math.sin(az) * Math.cos(el), T[1] + o.d * Math.sin(el), T[2] + o.d * Math.cos(az) * Math.cos(el)] as V3, look: T, fov: o.fov ?? 40, roll: o.roll ?? 0};
};
const H = headAt(HV, 'harvey'), C = headAt(CL, 'clerk'), OS = headAt(OFS, 'official');
const QH = Q.map((p, i) => headAt(p, ['qA', 'qB', 'qC'][i])), FSH = mid(headAt(FS[0], 'fA'), headAt(FS[2], 'fC'));
const HDH = headAt(HD, 'harvey'), HD2H = headAt(HD2, 'harvey'), FDH = headAt(FD[1], 'fB'), FD2H = headAt(FD2[1], 'fB');
const OFH = headAt(OFP, 'official'), HVVH = headAt(HVV, 'harvey'), BKH = headAt(BKP, 'baker'), CUH = headAt(CUP, 'qC');
const PR: V3 = add3(PRINTER, [0, 0.12, 0]);
const SHOTS: Shot[] = [
  // L0 HOOK: frame 0 is the slam, the stakes on the bundle band and the newspaper board; then a fast pull-back reveal
  {f: 0, ...aim(H, {X: 700, Y: 690, R: 120, fov: 44, az: 18, el: 6, roll: -4}), move: 0},
  {f: 1, ...aim(mid(H, C), {X: 680, Y: 800, R: 84, fov: 44, az: 8, el: 5, roll: 2}), move: 15, drift: {pos: [0.15, 0, -0.2]}},
  {f: B.lottery0 - 6, ...mac(PR, {d: 1.05, az: 70, el: 20, fov: 40, roll: 3}), move: 10, drift: {orbit: -8}},
  {f: B.math - 5, ...aim(H, {X: 330, Y: 760, R: 200, fov: 38, az: -12, el: 2, roll: -2}), move: 11},
  // hard cut, framed from the right: from the left the camera was clamped at the wall behind the aisle rack (a dark
  // foreground slab) and the whip pan passed through an empty set (QA 2.5 s)
  {f: B.state0 - 6, cut: true, ...aim(OS, {X: 560, Y: 820, R: 135, fov: 42, az: 12, el: 9, roll: 2}), move: 0, drift: {orbit: 4}},
  {f: B.tickets0 - 5, ...aim(mid(H, C), {X: 630, Y: 880, R: 60, fov: 46, az: 6, el: 8, roll: -2}), move: 12},
  // L1: terminal macro -> tilt up to the poster -> the queue -> coins
  {f: LS(1) - 3, ...mac(add3(TERMINAL, [0, 0.22, 0.05]), {d: 0.95, az: 35, el: 30, fov: 40, roll: -2}), move: 10},
  {f: B.cash1 - 10, pos: [0.5, 1.95, 2.0], look: [POSTER[0], POSTER[1] - 0.1, POSTER[2]], fov: 40, move: 14, ease: 'smooth', drift: {orbit: 6}},
  {f: B.every1 - 4, ...aim(QH[1], {X: 640, Y: 820, R: 70, fov: 44, az: -20, el: 6, roll: 2}), move: 12},
  {f: B.costs - 3, ...mac(add3(TERMINAL, [0, 0.22, 0.05]), {d: 0.7, az: -30, el: 10, fov: 38, roll: -3}), move: 9},
  // L2: scratch, nods, toss into the bin
  {f: LS(2) - 4, ...aim(QH[0], {X: 300, Y: 760, R: 190, fov: 38, az: 12, el: 0, roll: 2}), move: 11},
  {f: B.lottery2 - 5, ...aim(mid(QH[1], QH[2]), {X: 640, Y: 820, R: 100, fov: 42, az: -8, el: 4, roll: -2}), move: 12},
  {f: B.sucker - 4, ...aim(QH[0], {X: 320, Y: 560, R: 70, fov: 46, az: 25, el: 22, roll: 3}), move: 12},
  // L3: mockery
  {f: LS(3) - 4, ...aim(mid(H, C), {Y: 800, R: 110, fov: 42, az: -6, el: 3, roll: 2}), move: 12},
  {f: B.clerk - 5, ...aim(C, {X: 520, Y: 740, R: 175, fov: 38, az: 8, el: -2, roll: 3}), move: 10},
  {f: B.sure - 3, ...aim(C, {X: 420, Y: 720, R: 205, fov: 36, az: -10, el: 0, roll: -2}), move: 10},
  {f: B.goldfish - 6, ...mac(add3(BOWL, [0, 0.16, 0]), {d: 0.8, az: -45, el: 8, fov: 36, roll: 2}), move: 9},
  {f: B.runs - 3, ...aim(QH[1], {X: 610, Y: 860, R: 62, fov: 46, az: -14, el: 6, roll: -2}), move: 12},
  // L4: foreground wipe past the aisle rack, name label; he unfolds the rules
  {f: LS(4) - 7, pos: [-4.35, 1.3, 4.3], look: H, fov: 34, roll: -2, move: 5},
  {f: LS(4) - 2, ...aim(H, {X: 560, Y: 800, R: 125, fov: 34, az: -16, el: 3, roll: 2}), move: 16, ease: 'smooth'},
  {f: B.he4 - 4, ...aim(H, {X: 640, Y: 800, R: 200, fov: 40, az: 20, el: 2, roll: -2}), move: 11},
  // L5: the brochure, his eyes, the ROLL-DOWN line
  {f: LS(5) - 5, ...aim(H, {X: 480, Y: 600, R: 240, fov: 40, az: 4, el: 14, roll: 2}), move: 12},
  {f: B.spots - 5, ...aim(H, {X: 260, Y: 760, R: 190, fov: 36, az: -8, el: 0, roll: -2}), move: 10},
  {f: B.word - 9, ...mac(add3(BRO, [0, -0.03, 0]), {d: 0.62, az: 0, el: 65, fov: 36, roll: 1}), move: 9, path: [[BRO[0], 0.95, BRO[2] + 0.9]], drift: {orbit: 4, pos: [0, -0.04, -0.06]}},
  // L6 CUT 1: dorm
  {f: CUT1, cut: true, ...aim(mid(FDH, HDH), {X: 640, Y: 820, R: 52, fov: 44, az: -18, el: 20, roll: 2}), move: 0},
  {f: B.cash6 - 6, ...mac(D(0.25, 0.8, -2.05), {d: 0.8, az: -20, el: 60, fov: 40, roll: -2}), move: 10},
  {f: B.they6 - 3, ...aim(HDH, {X: 540, Y: 760, R: 165, fov: 38, az: -15, el: 2, roll: 2}), move: 10},
  {f: B.huge - 4, ...aim(mid(FDH, HDH), {X: 560, Y: 900, R: 54, fov: 46, az: 10, el: 10, roll: -2}), move: 12},
  // L7 (after the envelope wipe): low on the cartons, tilt up to the ceiling, the clerk's jaw
  {f: W1, cut: true, ...mac([BOXES[0], 0.55, BOXES[2] + 0.6], {d: 1.9, az: -28, el: -4, fov: 44, roll: 2}), move: 0},
  {f: B.of7 - 6, pos: [2.9, 0.9, 0.0], look: [BOXES[0] - 0.05, 2.9, BOXES[2]], fov: 46, move: 24, ease: 'smooth', drift: {orbit: -5}},
  {f: B.one7 - 4, ...aim(C, {X: 540, Y: 820, R: 170, fov: 40, az: -10, el: -4, roll: -3}), move: 10},
  // L8: orbit the printer, then the clerk fanning it
  {f: LS(8) - 4, ...mac(PR, {d: 1.0, az: 100, el: 40, fov: 38, roll: 2}), move: 10, drift: {orbit: 0}},
  {f: B.wheezes - 2, ...mac(PR, {d: 0.95, az: 45, el: 16, fov: 38, roll: -2}), move: 20, ease: 'smooth', path: [mac(PR, {d: 1.0, az: 74, el: 28}).pos], drift: {orbit: 6}},
  {f: B.marathon - 5, ...aim(C, {X: 800, Y: 740, R: 135, fov: 40, az: -15, el: 4, roll: 2}), move: 11},
  // L9: one ticket vs the mountain
  {f: LS(9) - 4, ...aim(QH[0], {X: 360, Y: 860, R: 70, fov: 46, az: -30, el: 6, roll: -2}), move: 12},
  {f: B.losing - 6, ...aim(QH[0], {X: 240, Y: 760, R: 200, fov: 38, az: -8, el: 0, roll: 2}), move: 10},
  // L10: cheques, the calendar, the faint
  {f: LS(10) - 4, ...aim(FSH, {X: 480, Y: 860, R: 85, fov: 44, az: 8, el: 6, roll: 2}), move: 12},
  {f: B.again1 - 4, ...mac(add3(CALENDAR, [0, 0, 0.02]), {d: 1.35, az: -8, el: -6, fov: 40, roll: -2}), move: 10},
  {f: B.again2 - 4, ...aim(FSH, {X: 520, Y: 980, R: 56, fov: 48, az: -10, el: 10, roll: 2}), move: 12},
  {f: B.years - 6, ...aim(C, {X: 400, Y: 780, R: 140, fov: 40, az: -18, el: 3, roll: -3}), move: 10},
  // L11 (after the calendar wipe): the lottery office
  {f: W2, cut: true, ...aim(OFH, {X: 660, Y: 860, R: 68, fov: 46, az: -12, el: 6, roll: -2}), move: 0},
  {f: B.it11 - 4, ...aim(OFH, {X: 540, Y: 740, R: 180, fov: 38, az: 10, el: 0, roll: 2}), move: 11},
  {f: B.earns - 6, ...mac(DRAWER_TOP, {d: 1.0, az: 14, el: 38, fov: 40, roll: -2}), move: 10},
  {f: B.every11 - 4, ...aim(OFH, {X: 540, Y: 720, R: 215, fov: 36, az: 0, el: 0, roll: 0}), move: 9},
  // L12 "You see,": push through into the drawer, down the shaft, into the prize vault
  {f: DIVE0, pos: [SHAFT[0] + 0.05, 1.45, SHAFT[2] + 0.3], look: [SHAFT[0], 0.3, SHAFT[2]], fov: 50, roll: 0, move: 6, ease: 'smooth'},
  {f: DIVE0 + 6, pos: [SHAFT[0], -0.95, SHAFT[2]], look: [SHAFT[0], -6, SHAFT[2] - 0.05], fov: 50, roll: 0, move: 8, ease: 'smooth'},
  {f: DIVE0 + 14, pos: [OFFICE[0] + 0.9, VAULT_Y + 3.0, OFFICE[2] + 3.4], look: [OFFICE[0] - 0.2, VAULT_Y + 3.7, OFFICE[2] - 2.5], fov: 50, roll: -2, move: 11, ease: 'out', drift: {pos: [0.2, 0.1, -0.3], roll: 3}},
  {f: B.hits - 4, pos: [OFFICE[0] - 0.2, VAULT_Y + 4.2, OFFICE[2] + 3.4], look: [OFFICE[0] - 0.7, VAULT_Y + 5.0, OFFICE[2] - 3.0], fov: 46, roll: 2, move: 10},
  {f: B.nobody - 5, ...mac(add3(SLOTS, [0, 0.1, 0]), {d: 2.2, az: 18, el: -4, fov: 40, roll: -2}), move: 10},
  {f: B.numbers - 4, ...aim(HVVH, {X: 640, Y: 1060, R: 70, fov: 50, az: -18, el: -14, roll: 3}), move: 12},
  // L13: follow the money down the trays
  {f: LS(13) - 3, ...mac(SACK, {d: 3.0, az: 22, el: 6, fov: 42, roll: -2}), move: 10},
  {f: B.down - 6, ...mac(TRAYS[1], {d: 3.3, az: 10, el: 10, fov: 44, roll: 2}), move: 12},
  {f: B.smaller - 4, ...aim(HVVH, {X: 400, Y: 880, R: 95, fov: 42, az: 12, el: 2, roll: -2}), move: 11},
  // L14 (after the cookie-bag wipe): the bakery
  {f: W3, cut: true, ...aim(BKH, {X: 480, Y: 880, R: 72, fov: 46, az: -10, el: 6, roll: 2}), move: 0},
  {f: B.same - 4, ...aim(BKH, {X: 520, Y: 900, R: 78, fov: 42, az: 4, el: -10, roll: -2}), move: 11},
  {f: B.extra - 5, ...mac(add3(PLATES[1], [0, 0.1, 0]), {d: 2.3, az: 15, el: 30, fov: 40, roll: 2}), move: 10},
  {f: B.every14 - 4, ...aim(CUH, {X: 560, Y: 760, R: 200, fov: 38, az: -15, el: 2, roll: -2}), move: 10},
  // L15 (after the ticket wipe): dorm, the scale
  {f: W4, cut: true, ...aim(HD2H, {X: 700, Y: 800, R: 115, fov: 42, az: -16, el: 6, roll: 2}), move: 0},
  {f: B.ticket15 - 4, ...mac(add3(SCALE, [0, 0.3, 0]), {d: 1.05, az: 6, el: 10, fov: 38, roll: -2}), move: 10},
  {f: B.more15 - 4, ...aim(HD2H, {X: 600, Y: 760, R: 185, fov: 38, az: -25, el: 4, roll: 2}), move: 10},
  // L16: tiny tickets -> pull back over the wave
  {f: LS(16) - 4, ...mac(D(-0.3, 0.02, 1.0), {d: 0.95, az: 0, el: 55, fov: 40, roll: -2}), move: 9},
  {f: B.and16 - 6, ...aim(FD2H, {Y: 860, R: 46, fov: 50, az: 0, el: 16, roll: 2}), move: 16},
  // L17 CUT 2: the printer hums, the pile climbs, the clerk is buried
  {f: CUT2, cut: true, ...mac(PR, {d: 0.95, az: -60, el: 45, fov: 38, roll: 2}), move: 0},
  {f: B.and17 - 4, pos: [0.5, 0.95, 2.6], look: [-0.3, 0.85, -1.5], fov: 44, roll: -2, move: 12},
  {f: B.climbs - 4, pos: [0.1, 1.7, 3.4], look: [-0.2, 1.4, -1.5], fov: 46, roll: 2, move: 14, ease: 'smooth'},
  {f: B.clerks - 6, pos: [1.7, 1.9, 4.4], look: [-0.5, 1.25, -1.6], fov: 58, roll: -1, move: 12, drift: {pos: [0, 0.05, 0.1], orbit: 0, roll: 1}},
];
function keysFrom(shots: Shot[], end: number): CamKey[] {
  const K: CamKey[] = [];
  shots.forEach((s, i) => {
    const next = shots[i + 1], nf = next ? next.f : end;
    const arrive = s.f + (s.move ?? 12);
    if (s.cut) K.push({f: s.f, pos: s.pos, look: s.look, fov: s.fov, roll: s.roll ?? 0, cut: true});
    else if (s.move === 0) K.push({f: s.f, pos: s.pos, look: s.look, fov: s.fov, roll: s.roll ?? 0});
    else K.push({f: arrive, pos: s.pos, look: s.look, fov: s.fov, roll: s.roll ?? 0, ease: s.ease ?? 'outHard', path: s.path});
    const d = s.drift ?? {};
    const dEnd = next?.cut ? nf - 1 : nf;
    const from = s.cut || s.move === 0 ? s.f : arrive;
    if (dEnd > from + 1) {
      const orb = d.orbit ?? (i % 2 ? 1 : -1) * Math.min(12, 0.22 * (dEnd - from));     // the drift orbits its subject (parallax)
      K.push({f: dEnd, pos: add3(orbitAbout(s.pos, s.look, orb), d.pos ?? lerp3([0, 0, 0], [s.look[0] - s.pos[0], s.look[1] - s.pos[1], s.look[2] - s.pos[2]], 0.04)),
        look: add3(s.look, d.look ?? [0, 0, 0]), fov: s.fov + (d.fov ?? -1.5), roll: (s.roll ?? 0) + (d.roll ?? 0), ease: 'smooth'});
    }
  });
  return K;
}
/** every camera key stays inside its set (rooms are rooms; the dive shaft is left alone) */
const inside = (k: CamKey): CamKey => {
  const c = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
  const [x, y, z] = k.pos, room = (C0: V3, x0: number, x1: number, y1: number, z0: number, z1: number, y0 = 0.25): CamKey =>
    ({...k, pos: [C0[0] + c(x - C0[0], x0, x1), c(y, C0[1] + y0, C0[1] + y1), C0[2] + c(z - C0[2], z0, z1)]});
  if (Math.abs(x) < 30 && Math.abs(z) < 30) return room([0, 0, 0], -4.4, 4.4, 3.2, -3.0, 5.8);
  if (Math.abs(x - DORM[0]) < 30) return room(DORM, -3.0, 3.0, 2.8, -2.4, 3.8);
  if (Math.abs(x - OFFICE[0]) < 30) {
    const inShaft = Math.abs(x - SHAFT[0]) < 0.25 && Math.abs(z - SHAFT[2]) < 0.25 && y < 1.6;
    if (inShaft) return k;
    if (y < -0.5) return room([OFFICE[0], VAULT_Y, OFFICE[2]], -4.9, 4.9, 6.2, -3.9, 4.4, 0.3);
    return room(OFFICE, -3.8, 3.8, 3.4, -2.8, 4.8);
  }
  return room(BAKERY, -3.0, 3.0, 2.8, -2.4, 3.8);
};
const KEYS = keysFrom(SHOTS, DURATION).map(inside);
KEYS.forEach((k, i) => { if (i && k.f < KEYS[i - 1].f) throw new Error(`camera keys out of order at frame ${k.f} (a shot starts before the previous move lands)`); });
const KICKS = [{f: 3, a: 0.9}, {f: B.laughs, a: 0.6}, {f: B.wheezes, a: 0.6}, {f: B.win, a: 0.6}, {f: B.years, a: 0.8}, {f: B.twoM, a: 0.6},
  {f: B.slides, a: 0.7}, {f: B.more15, a: 0.5}, {f: B.head, a: 0.9}];
export function camAt(f: number): Cam { return camFromKeys(KEYS, f, {kicks: KICKS, creep: 0}); }

// ---------- sections, light ----------
type Section = 'store' | 'dorm' | 'office' | 'vault' | 'bakery';
const sectionAt = (f: number, cam: Cam): Section =>
  f < CUT1 ? 'store' : f < W1 ? 'dorm' : f < W2 ? 'store' : f < W3 ? (cam.pos[1] < -0.6 ? 'vault' : 'office') : f < W4 ? 'bakery' : f < CUT2 ? 'dorm' : 'store';
const VAULT_LIGHT: Light = {sky: '#fff0d8', ground: '#8a7a9c', hemi: 1.5, sun: '#ffe2b0', sunI: 0.7, az: 60, el: 70,
  fog: '#e8d4b8', fogNear: 40, fogFar: 160, skyTop: '#8fb6ee', skyHor: '#f6dcc0', sat: 1.12, lift: '#08060e', vig: 0.22};
const STORE_LIGHT: Light = {...LIGHTS.interior, hemi: 1.25};
const DORM_LIGHT: Light = {...LIGHTS.night, hemi: 1.25, sunI: 1.0, ground: '#4a4488'};
const OFFICE_LIGHT: Light = {...LIGHTS.day, hemi: 1.2, sunI: 1.6, az: 80, el: 55};
const BAKERY_LIGHT: Light = {...LIGHTS.golden, hemi: 1.15, sunI: 1.8, el: 40};

// ---------- world animation ----------
let W: World | null = null;
const show = (m: THREE.Object3D, on: boolean) => { m.visible = on; };
const hide = (m: THREE.Object3D) => { m.position.set(0, -50, 0); };
const rnd = (i: number, k: number) => Math.sin(i * 12.9898 + k * 78.233) * 0.5 + 0.5;
const arc = (a: V3, b: V3, t: number, h: number): V3 => { const p = lerp3(a, b, t); return [p[0], p[1] + h * Math.sin(Math.PI * clamp(t)), p[2]]; };
const tmpCam = new THREE.PerspectiveCamera(40, 1080 / 1920, 0.05, 100);
const camBasis = (c: Cam) => {
  tmpCam.position.set(...c.pos); tmpCam.up.set(0, 1, 0); tmpCam.lookAt(...c.look); tmpCam.rotateZ((c.roll * Math.PI) / 180); tmpCam.updateMatrixWorld();
  return tmpCam;
};
/** the ONE red ring: a hand-drawn loop around the $2M sack (Errata accent), drawn on "jackpot", gone before "nobody" */
function ringGeo(center: THREE.Vector3, cam: Cam, rx: number, ry: number, p: number) {
  const fwd = new THREE.Vector3(cam.pos[0] - center.x, cam.pos[1] - center.y, cam.pos[2] - center.z).normalize();
  const right = new THREE.Vector3(0, 1, 0).cross(fwd).normalize(), up = fwd.clone().cross(right).normalize();
  const pts: THREE.Vector3[] = [], n = 48, a0 = 2.2, span = Math.PI * 2 * 1.06 * p;
  for (let i = 0; i <= n; i++) {
    const a = a0 + span * (i / n), w = 1 + 0.06 * Math.sin(a * 3 + 1) + 0.07 * (i / n);
    pts.push(center.clone().addScaledVector(right, Math.cos(a) * rx * w).addScaledVector(up, Math.sin(a) * ry * w).addScaledVector(fwd, 0.5));
  }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 64, 0.035, 6, false);
}
/** pile height (m) at frame f: it buries the counter, then climbs past the clerk's head */
const pileH = (f: number) => f < CUT2 ? 0 : 0.35 + 0.55 * E.smooth(ramp(f, CUT2, B.pile)) + 1.6 * E.smooth(ramp(f, B.pile, B.head - 6));

/** pushes a flying prop out of the cone between the camera and a face (radius rr m at the face), so it never covers
 *  the eyes (QA 58.6 s: the ending's ticket flurry read as a censor bar over the clerk) */
const clearOfFace = (p: V3, cam: Cam, face: V3, rr: number): V3 => {
  const o = new THREE.Vector3(...cam.pos), h = new THREE.Vector3(...face).sub(o), hl = h.length(); h.divideScalar(hl);
  const v = new THREE.Vector3(...p).sub(o), t = v.dot(h);
  if (t <= 0.05 || t > hl + rr) return p;
  const perp = v.clone().addScaledVector(h, -t), need = (rr * t) / hl, d = perp.length();
  if (d >= need) return p;
  const dir = d > 1e-4 ? perp.divideScalar(d) : new THREE.Vector3(1, 0, 0).cross(h).normalize();
  return v.addScaledVector(dir, need - d).add(o).toArray() as V3;
};

function updateWorld(f: number) {
  const w = W as World, cam = camAt(f), sec = sectionAt(f, cam);
  const camV = new THREE.Vector3(...cam.pos);
  // ---------- store life ----------
  w.fanBlades.rotation.y = f * 0.09;
  w.pennants.forEach((p, i) => { p.rotation.x = 0.25 * Math.sin(f * 0.11 + i * 0.7); p.rotation.z = 0.08 * Math.sin(f * 0.07 + i); });
  w.neonG.scale.setScalar(Math.floor(f / 3) % 17 === 0 ? 0.97 : 1); w.neonG.visible = Math.floor(f / 2) % 23 !== 5;
  w.bell.rotation.z = (f < 24 ? 0.5 * Math.sin(f * 0.8) * (1 - f / 24) : 0) + 0.04 * Math.sin(f * 0.2);
  const fa = f * 0.05; w.fish.position.set(Math.cos(fa) * 0.08, 0.15 + 0.015 * Math.sin(f * 0.13), Math.sin(fa) * 0.08); w.fish.rotation.y = -fa - Math.PI / 2; w.fish.rotation.z = 0.15 * Math.sin(f * 0.5);
  w.prLed.visible = Math.floor(f / 6) % 2 === 0;
  w.boothBill.rotation.z = f < LS(3) ? 0.6 * Math.max(0, Math.sin(f * 0.5)) : 0.1 * Math.sin(f * 0.1);
  // poster lights up on "Cash": emissive glow + chasing bulbs
  const pl = ramp(f, B.cash1 - 3, B.cash1 + 5);
  w.posterMat.emissiveIntensity = 0.7 * pl; w.poster.scale.setScalar(1 + 0.06 * Math.sin(clamp(pl) * Math.PI));
  w.bulbs.forEach((b, i) => { b.material = pl > 0 && (Math.floor(f / 3) + i) % 3 === 0 ? w.bulbOn : w.bulbOff; });
  // the printer: headband from "The printer" (L8) on; wheezing, coughing paper, sweating
  const band = f >= LS(8) - 4; show(w.headband, band); show(w.bandTail, band);
  const wheeze = f >= LS(8) && f < LS(9) ? 1 : 0;
  const cough = Math.max(0, Math.sin(ramp(f, B.wheezes - 2, B.wheezes + 8) * Math.PI)) + Math.max(0, Math.sin(ramp(f, B.like8, B.like8 + 8) * Math.PI));
  w.prBody.scale.set(1 + 0.03 * wheeze * Math.sin(f * 0.6), 1 + 0.07 * wheeze * Math.sin(f * 0.6) + 0.12 * cough, 1);
  w.prBody.rotation.z = 0.05 * cough * Math.sin(f * 2.1) + (f >= CUT2 ? 0.012 * Math.sin(f * 1.7) : 0);
  w.bandTail.rotation.z = 0.5 + 0.3 * Math.sin(f * 0.4);
  w.sweat.forEach((d, i) => {
    const per = 22, a = ((f - i * 4) % per + per) % per, on = wheeze && f - i * 4 > LS(8);
    if (!on) { hide(d); return; }
    const s = i % 2 ? 1 : -1;
    d.position.set(PRINTER[0] + s * (0.16 + a * 0.012), PRINTER[1] + 0.22 + a * 0.02 - 0.0016 * a * a, PRINTER[2] + 0.05 + (i % 3) * 0.04);
  });
  // ribbon of tickets out of the slot (fast in the hook, the batches and the ending; slow otherwise)
  const speed = f < LS(1) || (f >= W1 && f < LS(10)) || f >= CUT2 ? 0.09 : 0.03;
  w.ribbon.forEach((r, i) => {
    const u = ((f * speed + i / w.ribbon.length) % 1);
    const x = PRINTER[0] - 0.02 + 0.03 * Math.sin(u * 9 + i), z = PRINTER[2] + 0.16 + u * 0.35, y = PRINTER[1] + 0.17 + 0.12 * Math.sin(u * Math.PI) - u * 0.17;
    r.position.set(x, Math.max(COUNTER_TOP + 0.01, y), z); r.rotation.set(-0.3 - u * 1.2, 0.2 * Math.sin(i), 0.15 * Math.sin(u * 7));
  });
  // the hook bundle: mid-slam on frame 0, lands on frame 3, stays on the counter
  const bt = E.in(ramp(f, -2, 3));
  w.bundle.position.set(HV[0] + 0.5,lerp(1.05, COUNTER_TOP, bt) + (f >= 3 && f < 9 ? 0.02 * Math.sin((f - 3) * 1.6) * (1 - (f - 3) / 6) : 0), -0.75);
  w.bundle.rotation.set(0, 0.25, lerp(-0.25, 0, bt)); show(w.bundle, f < CUT1);
  // A-frame newspaper board sways slightly in the door draught
  w.paperG.rotation.z = 0.01 * Math.sin(f * 0.09);
  // tickets pool: hook burst from the printer; the tossed loser into the bin; the ending flurry onto the pile
  w.tickets.forEach((t, i) => {
    let p: V3 | null = null, rot = 0;
    if (f < LS(1) + 10 && i < 24) {
      const t0 = B.lottery0 - 4 + i * 2.2, a = (f - t0) / 30;
      if (a >= 0 && a < 1.6) { const dst: V3 = [PRINTER[0] - 0.6 + rnd(i, 1) * 1.1, COUNTER_TOP + 0.01 + i * 0.002, PRINTER[2] + 0.05 + rnd(i, 2) * 0.35]; p = arc([PRINTER[0], PRINTER[1] + 0.18, PRINTER[2] + 0.15], dst, clamp(a * 1.4), 0.35 + rnd(i, 3) * 0.3); rot = a * 9; }
    } else if (f >= B.sucker - 4 && f < LS(3) + 6 && i === 0) {
      const a = ramp(f, B.sucker - 2, B.sucker + 16);
      p = arc([Q[0][0] + 0.25, 1.05, Q[0][2] + 0.1], [0.1, 0.5, 0.75], E.smooth(a), 0.25); rot = a * 8;
    } else if (f >= CUT2 && i < 40) {
      const per = 26, t0 = CUT2 + (i * 5.7) % per, a = (((f - t0) % per) + per) % per / per, h = pileH(f);
      p = arc([PRINTER[0], PRINTER[1] + 0.2, PRINTER[2] + 0.1], [PILE[0] + (rnd(i, 4) - 0.5) * 1.6, Math.max(0.6, h * 0.8) + rnd(i, 5) * 0.3, PILE[2] + (rnd(i, 6) - 0.3) * 0.9], a, 0.6 + rnd(i, 7) * 0.6);
      rot = a * 10 + i;
    }
    if (!p) { hide(t); return; }
    if (f >= CUT2) p = clearOfFace(p, cam, C, 0.5);
    t.position.set(...p); t.lookAt(camV); t.rotateZ(rot); t.rotateX(0.4 * Math.sin(rot));
  });
  // coins: shoppers slide two coins each ("Every ticket costs two dollars"); the official drops coins in the drawer
  w.coins.forEach((c, i) => {
    let p: V3 | null = null;
    if (f >= B.every1 - 2 && f < LS(3) && i < 6) {
      const k = Math.floor(i / 2), t0 = B.every1 + k * 6 + (i % 2) * 3, a = E.smooth(ramp(f, t0, t0 + 14));
      if (f >= t0) p = [lerp(Math.min(1.3, Q[k][0] - 0.05),TERMINAL[0] + 0.45 + k * 0.12, a), COUNTER_TOP + 0.008 + (i % 2) * 0.011, lerp(-0.62, -0.78 + (i % 2) * 0.02, a)];
    } else if (f >= B.selling11 && f < DIVE0 + 4 && i < 8) {
      const t0 = B.earns - 6 + i * 2.5, a = ramp(f, t0, t0 + 9);
      if (f >= t0 && a < 1) p = [SHAFT[0] + 0.05 + (rnd(i, 1) - 0.5) * 0.2, lerp(1.05, 0.55, a * a), SHAFT[2] + (rnd(i, 2) - 0.5) * 0.2];
    }
    if (!p) { hide(c); return; }
    c.position.set(...p); c.rotation.set(f >= B.earns - 8 ? f * 0.4 + i : 0, 0, 0);
  });
  w.drawerCoins.forEach((c, i) => show(c, f >= B.earns + 3 + i * 1.3));
  // coffee spray on "laughs"
  w.drops.forEach((d, i) => {
    const t0 = B.laughs - 1, a = (f - t0) / 30;
    if (a < 0 || a > 0.7) { hide(d); return; }
    d.position.set(C[0] + (rnd(i, 1) - 0.5) * 0.9 * a * 2, C[1] - 0.08 + a * (1.4 + rnd(i, 2)) - 4.9 * a * a, C[2] + 0.15 + a * (1.2 + rnd(i, 3) * 0.8));
    d.scale.setScalar(0.6 + rnd(i, 4) * 0.8);
  });
  // "!" marks: the clerk's jaw on "one drawing", the shoppers when he faints
  const mk: [V3, number][] = [[C, B.one7], [QH[0], B.years], [QH[1], B.years + 2]];
  w.marks.forEach((m, i) => {
    const [hp, t0] = mk[i], on = sec === 'store' && f >= t0 - 2 && f < t0 + 34;
    show(m, on); if (!on) return;
    m.position.set(hp[0] + 0.32, hp[1] + 0.42, hp[2]); m.scale.setScalar(E.back(ramp(f, t0 - 2, t0 + 7)) * 1.1); m.rotation.z = 0.15 * Math.sin(f * 0.3 + i);
  });
  // cartons stack to the ceiling (L7), layer by layer
  w.boxes.forEach((b, i) => {
    const t0 = LS(7) - 1 + i * 1.65, on = f >= W1 && f >= t0;
    show(b, on || f >= CUT2); if (!on) return;
    const base = b.userData.base as THREE.Vector3, a = E.out(ramp(f, t0, t0 + 6));
    b.position.set(base.x, base.y + 0.5 * (1 - a), base.z);
  });
  // cheques stack higher on "win" / "again" / "again"
  w.checks.forEach((c, i) => {
    const t0 = B.win - 3 + i * ((B.years - B.win) / 14);
    show(c, f >= t0 && f < W2 + 1 || (f >= CUT2 && f >= 0));
    const a = E.out(ramp(f, t0, t0 + 5)); c.position.y = CHECKS[1] + 0.012 + i * 0.024 + 0.4 * (1 - a);
  });
  // calendar pages fly off ("again and again, for years")
  w.calPages.forEach((p, i) => {
    if (i === w.calPages.length - 1) return;                     // JAN stays
    const t0 = B.again1 - 6 + i * 4, a = ramp(f, t0, t0 + 16);
    if (f < t0 || f < W1) { p.position.set(0, 0, 0.02 + i * 0.002); p.rotation.set(0, 0, 0); p.visible = true; return; }
    p.visible = a < 1;
    p.position.set(Math.sin(i * 1.7) * a * 1.2, a * 0.8 - a * a * 1.6, 0.02 + a * 1.4); p.rotation.set(-a * 1.5, a * 2 * Math.sin(i), a * 3 * Math.cos(i));
  });
  // snack bags scatter when the clerk faints into the rack
  w.snackBags.forEach((b, i) => {
    const base = b.userData.base as THREE.Vector3, a = ramp(f, B.years + 2, B.years + 14), on = f >= B.years + 2 && f < W2 + 2;
    if (!on) { b.position.copy(base); b.rotation.set(0, 0, 0); return; }
    b.position.set(base.x + (rnd(i, 1) - 0.5) * 0.8 * a, Math.max(0.12, base.y + a * 0.5 - a * a * 1.6), base.z + a * (0.3 + rnd(i, 2) * 0.5)); b.rotation.set(a * 3 * rnd(i, 3), a * 2, a * 4 * (rnd(i, 4) - 0.5));
  });
  // the ending: the pile rises, buries the counter and the clerk; his hand pokes out holding the coffee
  const h = pileH(f);
  show(w.pile, h > 0.01); w.pile.scale.set(1.55 + 0.25 * ramp(h, 0.5, 2.0), Math.max(0.001, h), 1.0 + 0.2 * ramp(h, 0.5, 2.0));
  const poke = h > 1.62; show(w.pokeArm, poke);
  if (poke) { w.pokeArm.position.set(PILE[0] + 0.12, h - 0.5 + 0.2 * E.out(ramp(h, 1.62, 1.95)), PILE[2] + 0.22); w.pokeArm.rotation.z = 0.12 * Math.sin(f * 0.25); }
  // snow (outside the store door; outside the dorm window)
  w.snow.forEach((s, i) => {
    const fall = (f * (0.012 + rnd(i, 1) * 0.01) + rnd(i, 2)) % 1;
    if (sec === 'store') s.position.set(1.6 + rnd(i, 3) * 5, 3.6 - fall * 3.8, -3.6 - rnd(i, 4) * 6);
    else if (sec === 'dorm') s.position.set(DORM[0] - 2 + rnd(i, 3) * 4 + 0.2 * Math.sin(f * 0.05 + i), 3.2 - fall * 3.4, DORM[2] - 3.0 - rnd(i, 4) * 5);
    else hide(s);
  });
  // ---------- dorm ----------
  const ma = f * 0.21; w.moth.position.set(-0.1 + 0.16 * Math.cos(ma), 0.48 + 0.06 * Math.sin(f * 0.37), 0.02 + 0.13 * Math.sin(ma));
  w.moth.rotation.y = -ma; w.moth.children.forEach((c) => { if (c.name) c.rotation.y = (c.name === 'wl' ? 1 : -1) * 0.9 * Math.abs(Math.sin(f * 1.3)); });
  w.fanB.rotation.z = f * 0.7;
  w.flutter.forEach((p, i) => {
    const u = ((f * 0.012 + i / 7) % 1), a = u * Math.PI * 2;
    p.position.set(DORM[0] - 1.0 + u * 2.4, 0.4 + 1.1 * Math.sin(u * Math.PI) + 0.15 * Math.sin(a * 3 + i), DORM[2] - 1.0 + 0.4 * Math.sin(a + i));
    p.rotation.set(Math.sin(f * 0.2 + i) * 1.2, f * 0.05 + i, Math.cos(f * 0.17 + i) * 0.9);
  });
  // envelopes fly from the friends' hands to the desk ("pool their cash"), the cash pile appears
  w.envelopes.forEach((env, i) => {
    const t0 = B.pool - 4 + i * 6, a = E.smooth(ramp(f, t0, t0 + 12));
    if (f < t0 || f >= W1 || f < CUT1) { hide(env); return; }
    const src = headAt(FD[i], ['fA', 'fB', 'fC'][i]);
    env.position.set(...arc([src[0] + 0.2, src[1] - 0.3, src[2] + 0.1], D(-0.05 + i * 0.12, 0.79 + i * 0.022, -2.05), a, 0.45)); env.rotation.set(0, i * 0.5 + a * 2, (1 - a) * 2.5);
  });
  w.cashBills.forEach((b, i) => show(b, f >= B.pool + 8 + i * 1.6));
  w.bills.forEach((b, i) => {
    const t0 = B.pool + 6 + i * 3, a = (f - t0) / 30;
    if (f < CUT1 || f >= W1 || a < 0 || a > 1.4) { hide(b); return; }
    b.position.set(DORM[0] + (rnd(i, 1) - 0.5) * 1.4, 1.5 + a * 0.6 - a * a * 0.9, DORM[2] - 1.7 + (rnd(i, 2) - 0.5) * 0.6); b.rotation.set(f * 0.3 + i, f * 0.2, Math.sin(f * 0.25 + i));
  });
  w.tallies.forEach((t, i) => show(t, f >= B.they6 - 2 + i * 2 || f >= W4));
  // the scale: wobbles level, the ticket lands on "ticket", tips toward it on "worth more", jiggles on Harvey's tap
  const tip = 0.26 * E.back(ramp(f, B.worth - 2, B.worth + 12), 1.4), tap = f >= B.two15b - 4 ? 0.06 * Math.sin((f - B.two15b + 4) * 0.9) * Math.exp(-(f - B.two15b + 4) * 0.12) : 0;
  const ang = tip + tap + 0.04 * Math.sin(f * 0.13) * (1 - ramp(f, B.worth - 2, B.worth + 4));
  w.beam.rotation.z = ang;
  w.pans.forEach((p) => { const s = p.userData.s as number; p.position.set(s * 0.3 * Math.cos(ang), 0.52 + s * 0.3 * Math.sin(ang) - 0.24, 0); });
  const tk = w.pans[0].children[w.pans[0].children.length - 1]; tk.visible = f >= B.ticket15 - 2 || f < W4;
  tk.position.y = 0.02 + 0.3 * (1 - E.out(ramp(f, B.ticket15 - 2, B.ticket15 + 4)));
  // the ticket carpet: a wave flips every ticket to WIN
  w.carpet.forEach((m) => {
    const u = m.userData.u as number, v = m.userData.v as number, base = m.userData.base as THREE.Vector3;
    m.visible = f >= W4 + 40 && f < CUT2;
    const t0 = B.and16 - 10 + (u * 0.7 + (1 - v) * 0.5) * 34, a = E.smooth(ramp(f, t0, t0 + 8));
    m.position.set(base.x, base.y + 0.12 * Math.sin(a * Math.PI), base.z); m.rotation.z = a * Math.PI;
  });
  // ---------- office + vault ----------
  w.cage.rotation.set(f * 0.05, f * 0.11, 0);
  w.balls.forEach((b, i) => {
    const t = f * (0.09 + i * 0.007) + i * 2.1;
    b.position.set(0.34 * Math.sin(t) * Math.cos(t * 0.7 + i), 1.75 - 0.25 + 0.2 * Math.abs(Math.sin(t * 1.3 + i)), 0.34 * Math.cos(t * 0.9) * Math.sin(t * 0.5 + i));
  });
  w.hands.forEach((hg) => { const k = hg.userData.k as number; hg.rotation.z = -(k === 0 ? Math.floor(f / 30) * (Math.PI / 30) : f * 0.0015) + (k === 0 && f % 30 < 3 ? -0.03 : 0); });
  { const pa = w.govFlag.geometry.attributes.position, base = w.govFlag.userData.base as Float32Array;
    for (let i = 0; i < pa.count; i++) { const x = base[i * 3], y = base[i * 3 + 1]; pa.setZ(i, Math.sin(f * 0.2 + x * 3 + y) * 0.15 * (x + 1.2)); }
    pa.needsUpdate = true; }
  w.vLamps.forEach((l, i) => { l.rotation.z = 0.08 * Math.sin(f * 0.06 + i * 1.3); l.rotation.x = 0.05 * Math.sin(f * 0.05 + i); });
  // the meter rolls to $2,000,000 on "hits" / "$2M"
  w.meter.material = f >= B.twoM - 2 ? w.meterMats[2] : f >= B.hits - 2 ? w.meterMats[1] : w.meterMats[0];
  w.meter.scale.setScalar(1 + 0.1 * Math.max(0, Math.sin(ramp(f, B.twoM - 2, B.twoM + 8) * Math.PI)));
  // the sack glows (gold), breathes, then tips toward the trays on "slides"
  const tipA = E.smooth(ramp(f, B.slides - 6, B.slides + 8));
  w.sackBody.rotation.z = -0.75 * tipA + 0.03 * Math.sin(f * 0.15); w.sackBody.position.x = 0.35 * tipA;
  w.sackBody.scale.setScalar(1 + 0.025 * Math.sin(f * 0.2));
  (w.sackGlow.material as THREE.MeshBasicMaterial).opacity = f >= DIVE0 && f < B.slides ? 0.16 + 0.08 * Math.sin(f * 0.3) : 0;
  // six balls bounce off their six slots ("nobody matches all six numbers")
  w.slotBalls.forEach((b, k) => {
    const t0 = B.nobody - 3 + k * 4, a = (f - t0) / 30;
    if (a < 0 || a > 1.3 || f >= W3) { hide(b); return; }
    const sx = SLOTS[0] - 0.85 + k * 0.34, hit = 0.22;
    const y = a < hit ? SLOTS[1] + 1.2 - (1.25 / (hit * hit)) * a * a : SLOTS[1] - 0.05 + 2.4 * (a - hit) - 6 * (a - hit) * (a - hit);
    b.position.set(sx + (a < hit ? 0 : (k % 2 ? 1 : -1) * (a - hit) * 0.9), y, SLOTS[2] + 0.25 + (a < hit ? 0 : (a - hit) * 0.8));
  });
  // gold coins pour down the trays: MATCH 5 first, then overflow to 4 and 3; heaps grow
  const mouth: V3 = [SACK[0] + 0.7 + 0.35, SACK[1] + 0.35, SACK[2] + 0.1];
  w.bigCoins.forEach((c, i) => {
    const t0 = B.slides - 2 + i * 1.6, a = ramp(f, t0, t0 + 14), tray = i < 14 ? 0 : i < 27 ? 1 : 2;
    if (f < t0 || a >= 1 || f >= W3) { hide(c); return; }
    const dst = TRAYS[tray];
    c.position.set(...arc(mouth, [dst[0] + (rnd(i, 1) - 0.5) * 0.6, dst[1] + 0.2, dst[2] + (rnd(i, 2) - 0.5) * 0.4], E.in(a) * 0.6 + a * 0.4, 0.3 + tray * 0.15)); c.rotation.set(f * 0.5 + i, f * 0.3, i);
  });
  w.heaps.forEach((hp, k) => {
    const g = E.out(ramp(f, B.slides + 6 + k * 18, B.slides + 34 + k * 18)); show(hp, g > 0.01 && f < W3);
    hp.scale.set(1.1, Math.max(0.001, 0.55 * g), 0.9);
  });
  // ---------- bakery ----------
  const sw = Math.sin(f * 0.09) * 0.12 + (f >= B.closing - 3 ? 0.4 * Math.sin((f - B.closing + 3) * 0.45) * Math.exp(-(f - B.closing + 3) * 0.08) : 0);
  w.doorSign.rotation.z = sw;
  const flip = ramp(f, B.closing - 4, B.closing + 4); w.doorSign.rotation.y = flip > 0 && flip < 1 ? Math.sin(flip * Math.PI) * 1.4 : 0;
  w.dsFace.material = flip >= 0.5 ? w.dsClosed : w.dsOpen;
  w.plateCookies.forEach((list, k) => list.forEach((c, j) => {
    const t0 = B.extra - 4 + k * 7 + j * 2.6, a = E.out(ramp(f, t0, t0 + 5)); show(c, f >= t0 || j < 2);
    c.position.y = (0.035 + (j > 3 ? 0.03 : 0) + (j > 5 ? 0.03 : 0)) + (j < 2 ? 0 : 0.25 * (1 - a));
  }));
  w.flyCookies.forEach((c, i) => {
    const k = i % 3, t0 = B.extra - 10 + i * 4, a = ramp(f, t0, t0 + 8);
    if (f < t0 || a >= 1 || sec !== 'bakery') { hide(c); return; }
    c.position.set(...arc([BKP[0] + 0.25, 1.0, BKP[2] + 0.4], [PLATES[k][0], PLATES[k][1] + 0.12, PLATES[k][2]], E.smooth(a), 0.3)); c.rotation.set(a * 6, 0, a * 3);
  });
  w.steam.forEach((s, i) => {
    const ph = ((f * 0.8 + i * 30) % 180) / 180;
    if (sec !== 'bakery') { hide(s); return; }
    s.position.set(BAKERY[0] + 1.8 + Math.sin(ph * 5 + i) * 0.15, 2.7 + ph * 1.2, BAKERY[2] - 2.35 + ph * 0.3); s.scale.setScalar(0.5 + ph * 1.4);
    (s.material as THREE.MeshToonMaterial).opacity = 0.8 * (1 - ph) * ramp(ph, 0, 0.1);
  });
  // ---------- labels, brochure, ring, wipe ----------
  const nt = ramp(f, B.james - 3, B.james + 7), non = f >= B.james - 3 && f < B.he4 + 2;
  show(w.nameTag, non); if (non) { w.nameTag.position.set(HV[0] - 0.85, 1.62 + 0.02 * Math.sin(f * 0.1), HV[2] + 0.2); w.nameTag.lookAt(camV); w.nameTag.scale.setScalar(Math.max(0.001, E.back(nt) * (1 - ramp(f, B.he4 - 4, B.he4 + 2)))); }
  const bOn = f >= LS(5) - 6 && f < CUT1;
  show(w.brochure, bOn);
  if (bOn) {
    w.brochure.position.set(...BRO); w.brochure.lookAt(camV); w.brochure.rotateZ(0.04 * Math.sin(f * 0.1));
    const ft = E.smooth(ramp(f, B.spots - 2, B.word - 2));
    w.finger.position.set(lerp(0.24, 0.12, ft), lerp(0.12, -0.075, ft) + 0.008 * Math.sin(f * 0.4) * (1 - ft), 0.02);
    (w.brGlow.material as THREE.MeshBasicMaterial).opacity = 0.55 * ramp(f, B.rolldown - 3, B.rolldown + 3) * (0.8 + 0.2 * Math.sin(f * 0.5));
  }
  const rOn = f >= B.jackpot - 2 && f < B.nobody - 6;
  show(w.ring, rOn);
  if (rOn) {
    const p = clamp((f - (B.jackpot - 2)) / 9), sp = new THREE.Vector3(), sb = w.sackBody;
    sb.getWorldPosition(sp); sp.y += 0.72;
    w.ring.geometry.dispose(); w.ring.geometry = ringGeo(sp, cam, 0.9, 0.95, p);
  }
  const wp = WIPES.find((x) => f >= x.f - 7 && f <= x.f + 7);
  show(w.wiper, !!wp);
  if (wp) {
    const c = camBasis(cam), dist = 0.22, hh = dist * Math.tan((cam.fov * Math.PI) / 360), hw = hh * 1080 / 1920;
    const u = 1 - 2 * E.smooth(ramp(f, wp.f - 7, wp.f + 7)), cw = hw * 6, ch = hh * 2.6;
    const right = new THREE.Vector3(1, 0, 0).applyQuaternion(c.quaternion), fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(c.quaternion), up = new THREE.Vector3(0, 1, 0).applyQuaternion(c.quaternion);
    w.wiper.position.copy(c.position).addScaledVector(fwd, dist).addScaledVector(right, u * (hw + cw / 2)).addScaledVector(up, 0.1 * hh * u);
    w.wiper.quaternion.copy(c.quaternion); w.wiper.rotateZ(0.12 * u); w.wiper.scale.set(cw, ch, 1);
    w.wiper.material = w.wipeMats[wp.mat];
  }
}

// ---------- actors ----------
const walkIn = (from: V3, to: V3, f0: number, f1: number, f: number): {p: V3; w: number} => {
  const t = E.smooth(ramp(f, f0, f1)); const moving = f > f0 && f < f1;
  const seg = Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]);
  return {p: lerp3(from, to, t), w: moving ? walk(f, f0, 2.0, 0.55, t * seg).phase : -1};
};
function actors(f: number, sec: Section): Actor[] {
  const out: Actor[] = [];
  if (sec === 'store') {
    const end = f >= CUT2;
    // Harvey at the counter: the slam, calm under mockery, reading, then grinning through the batches
    const hx = at<Pose['expr']>([[0, 'smug'], [B.beat0, 'grin'], [B.math - 4, 'smile'], [B.selling0, 'sly'], [LS(1), 'smile'], [LS(3), 'smile'], [B.laughs, 'deadpan'],
      [B.runs, 'smile'], [B.argue, 'deadpan'], [B.he4, 'think'], [B.spots - 2, 'shock'], [B.word, 'think'], [B.rolldown - 2, 'sly'],
      [W1, 'grin'], [B.one7, 'smug'], [B.wheezes, 'laugh'], [B.wait, 'smug'], [B.not, 'grin'], [B.win, 'laugh'], [B.years, 'grin'],
      [CUT2, 'smug'], [B.climbs, 'grin'], [B.clerks, 'laugh']], f);
    const slam = 1 - E.out(ramp(f, -2, 3));
    const reading = f >= B.reads - 2 && f < LS(5) - 6, low = f >= LS(5) - 6 && f < CUT1;
    const cheer = (f >= B.win && f < B.win + 14) || (f >= B.again2 && f < B.again2 + 12);
    out.push(actor('harvey', HV, {expr: hx, look: f >= B.state0 && f < B.tickets0 ? -0.9 : f >= LS(3) && f < LS(4) ? 0.6 : end ? 0.3 : 0,
      armR: f < 30 ? 'lean' : low ? 'hold' : reading ? 'hold' : cheer ? 'up' : f >= B.huge && f < CUT1 ? 'hip' : 'hang', armR2: f < 30 ? 'up' : undefined, mixR: f < 30 ? slam : 0,
      armL: low || reading ? 'hold' : cheer ? 'up' : 'hold', props: reading ? ['brochureOpen'] : [], propsL: !low && !reading && f < CUT1 ? ['brochure'] : [],
      lean: f < 8 ? 6 * slam : 0, headTilt: low ? 10 : undefined}, f, 1));
    // the clerk: smug, laughs and sprays coffee, mocks with the goldfish, jaw drops, fans the printer, faints, gets buried
    const fainted = f >= B.years - 2 && f < W2;
    const cx = at<Pose['expr']>([[0, 'smug'], [LS(1), 'bored'], [LS(2), 'smug'], [B.clerk - 2, 'laugh'], [B.sure - 2, 'smug'], [B.runs, 'laugh'], [LS(4), 'smug'], [B.argue, 'laugh'],
      [LS(5), 'smug'], [W1, 'neutral'], [B.one7 - 2, 'shock'], [LS(8) - 4, 'worried'], [B.marathon - 2, 'think'], [B.wait, 'smug'], [B.losing, 'sly'], [B.not, 'shock'], [B.win, 'worried'], [B.years - 2, 'shock'], [B.years + 4, 'deadpan'],
      [CUT2, 'worried'], [B.pile, 'shock']], f);
    const fanning = f >= B.marathon - 4 && f < LS(9);
    const rollA = fainted ? -0.55 * E.smooth(ramp(f, B.years - 2, B.years + 10)) : 0;
    // L1-L2 he walks to the register to take the coins, and back for the mockery
    const cw = f < LS(2) ? walkIn(CL, CL2, LS(1) + 2, LS(1) + 30, f) : walkIn(CL2, CL, LS(3) - 34, LS(3) - 6, f);
    const cpos: V3 = fainted ? [CL[0] + 0.3 * E.smooth(ramp(f, B.years - 2, B.years + 10)), 0, CL[2] - 0.2] : f >= LS(1) && f < LS(3) ? cw.p : CL;
    if (pileH(f) < 1.7) out.push(actor('clerk', cpos, {walk: f >= LS(1) && f < LS(3) ? cw.w : undefined,expr: cx, look: f >= LS(8) - 4 && f < LS(9) ? -0.4 : end ? -0.2 : 0,
      talk: Math.max(talk(f, B.sure - 1, LE(3)), f >= B.one7 && f < B.one7 + 26 ? 0.7 : 0),
      armR: f >= B.sure - 2 && f < LE(3) ? 'point' : fanning ? 'wave' : end ? 'up' : 'hold', armR2: fanning ? 'point' : undefined, mixR: fanning ? 0.5 + 0.5 * Math.sin(f * 0.9) : 0,
      armL: fainted ? 'up' : end ? 'hold' : 'hold', propsL: ['cup'], props: fanning ? ['fan'] : [], propHand: 'R', blink: fainted && f > B.years + 4 ? 1 : undefined,
      lean: cx === 'laugh' ? -8 + 4 * Math.sin(f * 0.6) : 0, squash: cx === 'laugh' ? 0.015 * Math.sin(f * 0.9) : 0}, f, 2, {roll: rollA}));
    // the official in the STATE LOTTERY window: counts cash, waves for more
    const waving = f >= B.selling0 - 3 && f < LS(1) + 6;
    out.push(actor('official', OFS, {expr: at<Pose['expr']>([[0, 'smug'], [B.selling0 - 3, 'grin'], [LS(1) + 6, 'smug'], [B.win, 'sly']], f), look: 0.5,
      armL: 'hold', armR: waving ? 'wave' : 'hold', armR2: waving ? 'up' : undefined, mixR: waving ? 0.5 + 0.5 * Math.sin(f * 0.6) : 0}, f, 3));
    // the queue: coins, the scratch, nods, snickers, one ticket vs the mountain, shock
    const qOn = f < W2 || end;
    if (qOn) Q.forEach((p, i) => {
      const id = ['qA', 'qB', 'qC'][i];
      const slide = f >= B.every1 + i * 6 - 3 && f < B.every1 + i * 6 + 14;
      const scratch = i === 0 && f >= LS(2) - 6 && f < B.sucker;
      const toss = i === 0 && f >= B.sucker - 3 && f < B.sucker + 8;
      const oneVsMany = i === 0 && f >= LS(9) - 4 && f < LS(10);
      const ex = at<Pose['expr']>([[0, 'bored'], [B.lottery2, i ? 'smug' : 'bored'], [B.sucker, i ? 'smug' : 'worried'], [B.runs - 1, 'laugh'], [LS(4), 'bored'], [W1, 'shock'], [LS(8), 'bored'],
        [LS(9), i ? 'think' : 'think'], [B.losing, i ? 'smug' : 'worried'], [B.not, 'shock'], [B.years, 'shock'], [CUT2, 'bored'], [B.pile, 'shock']], f);
      const nod = f >= B.lottery2 - 2 && f < LS(3) && i > 0 ? 9 * Math.sin((f - B.lottery2) * 0.35) : 0;
      const tiltHead = f >= LS(9) && f < LS(10) && i > 0 ? (i === 1 ? 14 : -14) * E.smooth(ramp(f, LS(9), LS(9) + 10)) : 0;
      out.push(actor(id, p, {expr: ex, look: oneVsMany ? 0.8 : -0.4, armR: slide ? 'lean' : scratch ? 'hold' : toss ? 'wave' : oneVsMany ? 'point' : end && f > B.pile ? 'up' : 'hang',
        armR2: scratch ? 'point' : undefined, mixR: scratch ? 0.3 + 0.3 * Math.sin(f * 1.6) : 0,
        armL: oneVsMany ? 'up' : scratch ? 'hold' : 'hang', propsL: oneVsMany ? ['ticket'] : [], props: scratch ? ['ticket'] : [],
        headTilt: nod + tiltHead || undefined, lean: ex === 'laugh' ? 6 * Math.sin(f * 0.5 + i) : slide ? -5 : 0, squash: ex === 'worried' && i === 0 && f >= B.sucker && f < LS(3) ? -0.02 : 0}, f, 4 + i));
    });
    // the friends (L9-L10): walk in, slap cheques on the counter, cheer
    if (f >= W1 && f < W2) FS.forEach((p, i) => {
      const id = ['fA', 'fB', 'fC'][i], wi = walkIn([p[0] - 2.2, 0, p[2] + 0.4], p, LS(9) - 6 + i * 4, LS(10) - 6 + i * 4, f);
      if (f < LS(9) - 6 + i * 4) return;
      const slap = [B.win, B.again1, B.again2].some((t) => f >= t - 4 + i * 2 && f < t + 4 + i * 2);
      const ex = at<Pose['expr']>([[0, 'smile'], [B.not, 'grin'], [B.win, 'laugh'], [B.again2 + 6, 'grin'], [B.years, 'shock']], f);
      out.push(actor(id, wi.p, {expr: ex, walk: wi.w, look: -0.5, armR: slap ? 'lean' : f >= B.win ? 'up' : 'hold', armR2: slap ? 'up' : undefined, mixR: slap ? 0.5 : 0,
        armL: f >= B.again2 + 6 ? 'wave' : 'hold', props: f < B.years ? ['check'] : []}, f, 7 + i));
    });
  } else if (sec === 'dorm') {
    if (f < W1) {
      // L6: friends dump envelopes on the desk, Harvey tallies on the board, all cheer on "huge batches"
      const hx = at<Pose['expr']>([[0, 'smile'], [B.they6 - 2, 'think'], [B.huge, 'grin']], f);
      const writing = f >= B.they6 - 3 && f < B.huge + 6;
      out.push(actor('harvey', HD, {expr: hx, look: 0.7, armR: writing ? 'wave' : 'hip', armR2: writing ? 'point' : undefined, mixR: writing ? 0.5 + 0.4 * Math.sin(f * 0.8) : 0, armL: 'hold', propsL: ['brochure']}, f, 1));
      FD.forEach((p, i) => {
        const id = ['fA', 'fB', 'fC'][i], t0 = B.pool - 4 + i * 6, dumping = f >= t0 - 4 && f < t0 + 8;
        const ex = at<Pose['expr']>([[0, 'grin'], [t0 + 6, 'smile'], [B.huge, 'laugh']], f);
        out.push(actor(id, p, {expr: ex, look: 0.3 - i * 0.3, armR: dumping ? 'lean' : f >= B.huge ? 'up' : f < t0 ? 'hold' : 'hang', armR2: dumping ? 'up' : undefined, mixR: dumping ? 1 - ramp(f, t0 - 4, t0 + 4) : 0,
          armL: f >= B.huge ? 'up' : 'hang', props: f < t0 ? ['envelope'] : [], lean: dumping ? -6 : 0}, f, 7 + i));
      });
    } else {
      // L15-L16: Harvey by the scale, taps it; friends watch, then cheer over the wave
      const hx = at<Pose['expr']>([[0, 'smile'], [B.average, 'think'], [B.worth, 'shock'], [B.more15 + 4, 'grin'], [B.luck, 'laugh']], f);
      const tapping = f >= B.two15b - 6 && f < B.two15b + 6;
      out.push(actor('harvey', HD2, {expr: hx, look: -0.6, armL: tapping ? 'lean' : f >= B.luck ? 'up' : 'hold', armL2: tapping ? 'point' : undefined, mixL: tapping ? 0.5 + 0.5 * Math.sin(f * 1.2) : 0,
        armR: f >= B.luck ? 'up' : 'hip', propsL: f < B.ticket15 - 2 ? ['ticket'] : []}, f, 1));
      FD2.forEach((p, i) => {
        const id = ['fA', 'fB', 'fC'][i];
        const ex = at<Pose['expr']>([[0, 'think'], [B.worth + i * 2, 'shock'], [B.more15 + 6, 'grin'], [B.buy + i * 3, 'laugh']], f);
        const cheer = f >= B.buy + i * 3;
        out.push(actor(id, p, {expr: ex, look: i === 2 ? -0.6 : 0.6, armR: cheer ? 'up' : 'hold', armL: cheer ? 'wave' : 'hang', armL2: cheer ? 'up' : undefined, mixL: cheer ? 0.5 + 0.5 * Math.sin(f * 0.5 + i) : 0}, f, 7 + i));
      });
    }
  } else if (sec === 'office') {
    const ox = at<Pose['expr']>([[0, 'smug'], [B.knows - 2, 'sly'], [B.it11, 'smug'], [B.earns - 2, 'grin'], [B.every11 - 3, 'wink'], [B.ticket11 + 6, 'grin']], f);
    const dropping = f >= B.earns - 8 && f < B.earns + 10;
    out.push(actor('official', OFP, {expr: ox, look: f >= B.every11 - 3 ? 0 : -0.4, armL: 'hold', props: dropping ? ['coin'] : [], propsL: ['calc'],
      armR: dropping ? 'lean' : f >= B.selling11 - 2 && f < B.earns - 8 ? 'point' : 'hold', headTilt: f >= B.it11 && f < B.earns ? 8 * Math.sin((f - B.it11) * 0.4) : undefined}, f, 3));
  } else if (sec === 'vault') {
    const vx = at<Pose['expr']>([[0, 'smile'], [B.twoM, 'grin'], [B.nobody, 'think'], [B.slides, 'shock'], [B.smaller, 'grin']], f);
    out.push(actor('harvey', HVV, {expr: vx, look: -0.5, armL: f < B.slides ? 'up' : 'wave', armR: f >= B.smaller ? 'up' : 'hip', propsL: [], props: ['brochure']}, f, 1));
  } else {
    // bakery: the baker piles cookies, the customer grins
    const bx = at<Pose['expr']>([[0, 'smile'], [B.closing - 2, 'grin'], [B.same, 'smug'], [B.extra, 'laugh'], [B.plate, 'grin']], f);
    const piling = f >= B.extra - 10 && f < B.plate + 6;
    out.push(actor('baker', BKP, {expr: bx, look: f >= B.closing - 2 && f < B.same ? 0.8 : 0.2, armL: f >= B.same - 2 && f < B.extra - 10 ? 'up' : 'hold',
      armR: piling ? 'lean' : 'hip', armR2: piling ? 'hold' : undefined, mixR: piling ? 0.5 + 0.5 * Math.sin(f * 0.7) : 0}, f, 11));
    const cx = at<Pose['expr']>([[0, 'neutral'], [B.closing, 'smile'], [B.extra, 'shock'], [B.every14 - 2, 'grin']], f);
    out.push(actor('qC', CUP, {expr: cx, look: -0.5, armR: f >= B.every14 - 2 ? 'up' : 'hang', armL: 'hold', props: [], lean: f >= B.every14 - 2 ? -4 : 0}, f, 6));
  }
  return out;
}

// ---------- the Short ----------
const lensFor = (c: Cam): {focus: number; cinf: number} => {
  const d = Math.hypot(c.pos[0] - c.look[0], c.pos[1] - c.look[1], c.pos[2] - c.look[2]);
  return {focus: d, cinf: c.fov <= 34 ? 10 : c.fov <= 41 ? 6 : 0};
};
/** heads on screen at f (world centre + radius): film/scripts/toon_faces.mjs checks captions and edges with it */
export function heads(f: number): Head[] {
  HEADS = []; const cam = camAt(f); actors(f, sectionAt(f, cam)); return HEADS;
}
export const ROLLDOWN = {
  build: (e: Parameters<typeof buildWorld>[0]) => { W = buildWorld(e); return updateWorld; },
  frame: (f: number): FrameState => {
    const cam = camAt(f), sec = sectionAt(f, cam);
    HEADS = [];
    const light = sec === 'vault' ? VAULT_LIGHT : sec === 'dorm' ? DORM_LIGHT : sec === 'office' ? OFFICE_LIGHT : sec === 'bakery' ? BAKERY_LIGHT : STORE_LIGHT;
    const shadowAt: V3 = sec === 'store' ? [0, 1, -1] : sec === 'dorm' ? D(0, 1, -1) : sec === 'office' ? O(0, 1, -1) : sec === 'vault' ? [OFFICE[0], VAULT_Y + 2, OFFICE[2] - 1] : K(0, 1, -1);
    return {cam, light, dof: lensFor(cam), actors: actors(f, sec), shadowAt};
  },
};
