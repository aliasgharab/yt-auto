// "debugdoor": the Morris worm (1988): a grad student typed a command into the TO: line of a mail server and thousands of computers obeyed.
// Every beat is timed from the narration's word timings (public/voice/debugdoor.words.json): actions land 0-3 frames before their
// word, so a re-voiced script re-flows the whole Short.
//
// ACTION TIMELINE (per clause: story action | reactor | FX | living background | parallax foreground | camera -- and the SUBJECT)
// Sets: NIGHT (dorm, one glowing terminal), LAB (1980s computer lab), MAP (control room), DRIVE (drive-through = the analogy).
// Layers: A story, B face, C body, D reactors, E FX, F living background (always on), G parallax (lamp / chair / bell / cone at the lens).
// hook  "A grad student typed a command ... and thousands of computers obeyed."   [0-161]
//   0    Morris at the terminal, the sign "TYPE IT IN THE TO: LINE" + "6,000 COMPUTERS" in the world | two students watch | screen glow, rain on glass | desk lamp passes the lens | push-in. SUBJECT: Morris's face (sign above it)
//   typed(26) "TO:" fills in on the screen (stage 1) | command(40) | goes(81) the screen flashes white-green
//   48   macro on the screen. SUBJECT: the TO: line typing "|/bin/sh" (stage 1 -> 2 "SENDING" on "address")
//   100  "and thousands of computers" 32 tiny glowing computers fly out of the screen and hover | students gasp | pull-back to wide. SUBJECT: Morris with the swarm
// context "November, 1988. Everyone knows mail just carries letters."   [163-289]
//   157  whip to the LAB. admin sips from a mug beside the server (armR hold -> up) | students nod (lean) | tape reel spins, cursors blink, window light | chair + lamp at the lens
//        macro on the mug -> 213 "Everyone" pull-back reveal of the lab. SUBJECT: the mug, then the admin's face with the server
// context "Robert Morris, a Cornell student, writes a small program that crawls from machine to machine."   [291-445]
//   287  orbit around Morris holding the floppy up (ticket prop) | operator glances (look) | reel, cursors. SUBJECT: Morris's face
//   347  operator's face glances over ("writes a small program"). SUBJECT: operator
//   392  "crawls" the green worm crawls along the desk from terminal to terminal (follow: look drifts right) | cursors. SUBJECT: the worm
// mockery "Its way in? Sendmail's debug mode, which admins left switched on. Nobody guards a mailbox."   [447-629]
//   442  push-in wide: admin + server. admin points at the DEBUG: ON sticker on "debug"(495) | sticker pulses
//   484  "debug mode" sticker macro (SENDMAIL + DEBUG: ON wholly in frame, no one in front). SUBJECT: the DEBUG: ON sticker
//   548  "admins left switched on" admin laughs (laugh at "Nobody" 586) | students chuckle (lean) | Morris calm half smile. SUBJECT: admin's face
// escalation "The worm slips into one machine. Then another. Within hours, it's racing across the country."   [631-787]
//   631  HARD CUT 1 to MAP: wide on the US map, first red dot on "slips" | rain on the window | bell at the lens
//   688  "Then another" follow the red dots west (look drifts left) | phones ring (jiggle + notes) | dots multiply. SUBJECT: the spreading dots
//   738  "racing across the country" operator on the phone, increasingly panicked | all phones ringing. SUBJECT: operator's face
// wait "Wait, a mailbox runs commands?"   [789-850]
//   785  speed whip: operator + admin; operator points at the screen on "mailbox" | admin's mug drops on "commands"(827) (kick) | coffee splash. SUBJECT: operator, then the falling mug
// twist "Yes. About six thousand machines, roughly a tenth of the internet, crawl to a halt."   [852-1000]
//   850  macro of one terminal then 878 pull-back reveal: terminals freeze one by one (884, 901, 920, 934, 951) | operator clutches the headset (920) | phones stop. SUBJECT: the frozen screens, then operator
// you_see "You see, debug mode reads the recipient line like a keyboard."   [1002-1115]
//   994  whip back to NIGHT: macro on the TO: line, THE ONE RED RING draws around it on "You see," | 1030 x-ray dive closer and sideways on "debug mode" | 1074 pull back to Morris's hands on the keys ("keyboard"); the ring fades with its reason
// you_see "It's a drive-through speaker where the cook obeys anything you whisper."   [1117-1209]
//   1110 whip to DRIVE: wide, cars roll past, steam from the kitchen, cone at the lens. ORDER HERE speaker, cook in the yellow window
//   1158 driver whispers (3D whisper dashes drift to the speaker) -> the cook flips a burger on "whisper"(1192) | driver grins. SUBJECT: cook + speaker
// escalation "The worm asks each machine if it's already infected. But one time in seven, it copies itself anyway."   [1211-1370]
//   1206 whip to the LAB: macro on the terminal, the worm asks (ALREADY INFECTED?) 1223, answer YES (1268) | operator groans | 1290 copies of the worm pop out of it on "copies itself" and ignore the answer. SUBJECT: the worm and the screen
// escalation "Copies pile up. Machines choke."   [1372-1441]
//   1368 tilt-up reveal: floppy disks pile on the left desk (macro on the pile) -> students' faces as they back away | the machine chokes (screen dies on "choke")
// twist "Morris becomes the first person convicted under the Computer Fraud and Abuse Act."   [1443-1577]
//   1443 HARD CUT 2: Morris in the lab-turned-courtroom, judge behind the bench | 1484 the gavel lands beside Morris on "convicted"(1492) (kick) | admin watches stunned. SUBJECT: Morris, then the gavel, then the admin
// twist "His sentence: three years probation, four hundred hours of community service."   [1579-1713]
//   1575 follow Morris sweeping the floor with a broom across the lab (dust puffs) | students whisper (mouth arm) 1650. SUBJECT: Morris, then the whispering students
// ending "In one lab, a frozen machine sits buried under copies of the same program."   [1715-1837]
//   1710 macro on the frozen screen, 1743 floppy disks rain down | 1762 pull back to the heap burying the machine; students wide-eyed, admin stunned. SUBJECT: the machine, then the mountain
import * as THREE from 'three';
import {Actor, FrameState, Light} from '../../toon/engine';
import {ArmTarget, drawToon, makeArms, Outfit, Pose, poseKey} from '../../toon/cast';
import {aim, AimOpts, at, blinkAt, Cam, camFromKeys, CamKey, clamp, E, EaseName, idle, lensFor, lerp, lerp3, ramp, smoothCam, talk, V3, walk} from '../../toon/motion';
import {headKeys, makeFades} from '../../toon/fade';
import {captionAt} from '../../toon/captions';
import {LIGHTS} from '../../toon/lights';
import {buildWorld, CITIES, DRIVE, HERO_TERM, LAB, loc, MAP, MAPB, NIGHT, ORIGINS, World} from './world';
import wordsJson from '../../../public/voice/debugdoor.words.json';
import voiceJson from '../../../public/voice/debugdoor.json';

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

// ---------- cast (new for this Short) ----------
const CAST: Record<string, Outfit> = {
  morris: {shirt: '#3fa86a', pants: '#33405e', glasses: true, hair: 'side', hairCol: '#4a3326', slim: true},
  admin: {shirt: '#e8862e', shirt2: '#f4e2c0', pattern: 'cardigan', pants: '#5a4a3a', moustache: true, hair: 'comb', hairCol: '#9a9aa0', size: 'big'},
  operator: {shirt: '#8a5cc8', pants: '#2f2c38', headphones: '#d94a4a', hair: 'tuft', hairCol: '#3a2a20', slim: true},
  cook: {shirt: '#fbfbf6', shirt2: '#e9e4d6', pattern: 'apron', pants: '#3a3a48', hat: 'chef', hatCol: '#ffffff', hatLift: 0.12, size: 'big', round: true, cheeks: '#f2a0a0'},
  sa: {shirt: '#3a6fd0', hood: '#2f55a8', tie: '#2fb3a8', pants: '#3a3a48', size: 'teen', hair: 'curly', hairCol: '#2d2018'},
  sb: {shirt: '#3a6fd0', hood: '#2f55a8', tie: '#2fb3a8', pants: '#4a4152', size: 'teen', hair: 'tuft', hairCol: '#8a4a2a'},
  sc: {shirt: '#3a6fd0', hood: '#2f55a8', tie: '#2fb3a8', pants: '#3a3a48', size: 'teen', hair: 'side', hairCol: '#1a1a22'},
  driver: {shirt: '#e86aa0', pants: '#3a3a48', hat: 'cap', hatCol: '#2f6fa8', hairCol: '#2a2020', moustache: false},
  judge: {shirt: '#25222c', shirt2: '#f4f1ea', pattern: 'vest', pants: '#25222c', hair: 'comb', hairCol: '#b8b8c0', glasses: true, size: 'big'},
};
type Size = 'kid' | 'teen' | 'adult' | 'big';
const PX = 2.25 / 1000;                                  // card metres per design pixel
/** head centre above the soles (m) and head radius (m) for a card size (cast.ts geometry) */
const headOf = (size: Size = 'adult') => {
  const sc = size === 'kid' ? 0.74 : size === 'teen' ? 0.88 : 1, R = size === 'kid' ? 128 : 112;
  const py = 975 - (975 - (535 - 0.82 * R)) * sc;
  return {dy: (1000 - py) * PX - 2.25 * 0.025, r: R * 1.06 * sc * PX, rv: R * sc * PX};
};
export type Head = {id: string; p: V3; r: number; moving?: boolean};
let HEADS: Head[] = [];
/** the frame being built, the arms its characters want, and (not while makeArms collects them) the eased arms to draw */
let FRAME = 0, WANTED: ArmTarget[] = [], EASED = true;

const actor = (id: string, p: V3, pose: Pose, f: number, seed: number, extra: Partial<Actor> = {}): Actor => {
  const i = idle(f, seed);
  const nth = HEADS.filter((h) => h.id === id).length + 1, key = nth > 1 ? `${id}#${nth}` : id;
  WANTED.push({key, p, pose});
  const ps: Pose = {blink: blinkAt(f, seed), headTilt: i.headTilt, bob: i.bob, ...pose, ...(EASED ? easedArms(key, FRAME) : {}), lean: (pose.lean ?? 0) + i.tilt};
  const h = headOf(CAST[id].size);
  HEADS.push({id, p: [p[0] + i.sway, p[1] + h.dy + (ps.bob ?? 0) * 2.25, p[2]], r: h.r, moving: (ps.walk ?? -1) >= 0});
  return {key: poseKey(id, ps), draw: (g) => drawToon(g, CAST[id], ps), x: p[0] + i.sway, y: p[1], z: p[2], ...extra};
};

// ---------- places ----------
const L = (x: number, y: number, z: number): V3 => loc(LAB, x, y, z);
const N = (x: number, y: number, z: number): V3 => loc(NIGHT, x, y, z);
const Mp = (x: number, y: number, z: number): V3 => loc(MAP, x, y, z);
const Dv = (x: number, y: number, z: number): V3 => loc(DRIVE, x, y, z);
const MO_N = N(0, 0, -1.0), SA_N = N(-1.55, 0, 0.5), SB_N = N(1.6, 0, 0.8);
const MO_L = L(-1.2, 0, 0.7), AD_L = L(1.9, 0, -1.3), OP_L = L(0.4, 0, 2.0), JUDGE = L(-2.7, 0, -1.95), MO_C = L(-1.4, 0, 0.3), AD_C = L(1.9, 0, 0.0);
const ST_L: V3[] = [L(-1.6, 0, 1.9), L(-2.4, 0, 2.3), L(-3.4, 0, 2.0)];
const ST_BACK: V3[] = [L(-0.5, 0, 2.4), L(-1.3, 0, 2.9), L(-2.4, 0, 2.7)];
const OP_M = Mp(1.0, 0, 1.2), AD_M = Mp(-1.2, 0, 1.5);
const COOK = Dv(-0.4, 0, -1.2), DRIVER = Dv(1.2, 0, 2.5), POST = Dv(1.4, 1.5, 1.7);
const SCR_N = N(0, 0.99 + 0.23 * HERO_TERM.s, HERO_TERM.z + 0.236 * HERO_TERM.s);          // centre of the big screen
SCR_N[0] = NIGHT[0];
const RING_C: V3 = [SCR_N[0] - 0.116, 1.515, SCR_N[2] + 0.004];                              // the TO: line
const headAt = (p: V3, id: string): V3 => [p[0], p[1] + headOf(CAST[id].size).dy, p[2]];

// ---------- the beats ----------
export const B = {
  typed: cue(0, 'typed'), command: cue(0, 'command'), address: cue(0, 'address'), goes: cue(0, 'goes'), thousands: cue(0, 'thousands'), obeyed: cue(0, 'obeyed'),
  nov: cue(1, 'november'), everyone: cue(1, 'everyone'), mail: cue(1, 'mail'), carries: cue(1, 'carries'),
  robert: cue(2, 'robert'), writes: cue(2, 'writes'), crawls: cue(2, 'crawls'), machine2: cue(2, 'machine', 1),
  its: cue(3, 'its'), debug: cue(3, 'debug'), left: cue(3, 'left'), nobody: cue(3, 'nobody'), mailbox: cue(3, 'mailbox'),
  slips: cue(4, 'slips'), then: cue(4, 'then'), within: cue(4, 'within'), racing: cue(4, 'racing'),
  wait: cue(5, 'wait'), mailbox5: cue(5, 'mailbox'), commands: cue(5, 'commands'),
  yes: cue(6, 'yes'), about: cue(6, 'about'), machines: cue(6, 'machines'), roughly: cue(6, 'roughly'), tenth: cue(6, 'tenth'), internet: cue(6, 'internet'), crawl: cue(6, 'crawl'), halt: cue(6, 'halt'),
  you: cue(7, 'you'), see: cue(7, 'see'), debug7: cue(7, 'debug'), recipient: cue(7, 'recipient'), keyboard: cue(7, 'keyboard'),
  its8: cue(8, 'its'), drive: cue(8, 'drive'), speaker: cue(8, 'speaker'), cook: cue(8, 'cook'), anything: cue(8, 'anything'), whisper: cue(8, 'whisper'),
  worm9: cue(9, 'worm'), asks: cue(9, 'asks'), infected: cue(9, 'infected'), but9: cue(9, 'but'), copies9: cue(9, 'copies'), anyway: cue(9, 'anyway'),
  copies10: cue(10, 'copies'), pile: cue(10, 'pile'), machines10: cue(10, 'machines'), choke: cue(10, 'choke'),
  morris11: cue(11, 'morris'), first: cue(11, 'first'), convicted: cue(11, 'convicted'), computer: cue(11, 'computer'), act: cue(11, 'act'),
  his: cue(12, 'his'), sentence: cue(12, 'sentence'), probation: cue(12, 'probation'), service: cue(12, 'service'),
  in13: cue(13, 'in'), frozen: cue(13, 'frozen'), buried: cue(13, 'buried'), copies13: cue(13, 'copies'), program13: cue(13, 'program'),
};
const CUT1 = LS(4), CUT2 = LS(11);               // the only two hard cuts, both on word onsets
const sectionAt = (cam: Cam): number => { const x = cam.look[0]; return x < -20 ? 0 : x < 20 ? 1 : x < 60 ? 2 : 3; };   // 0 night, 1 lab, 2 map, 3 drive

// ---------- camera ----------
type Shot = {f: number; pos: V3; look: V3; fov: number; roll?: number; move?: number; ease?: EaseName; cut?: boolean;
  drift?: {pos?: V3; look?: V3; fov?: number; roll?: number; orbit?: number}};
/** rotate the camera about the look point's vertical axis (deg): the drift orbits, so near and far layers part (parallax) */
const orbitAbout = (pos: V3, look: V3, deg: number): V3 => {
  const a = (deg * Math.PI) / 180, x = pos[0] - look[0], z = pos[2] - look[2];
  return [look[0] + x * Math.cos(a) + z * Math.sin(a), pos[1], look[2] - x * Math.sin(a) + z * Math.cos(a)];
};
const add3 = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sh = (f: number, F: V3, o: AimOpts, extra: Partial<Shot> = {}): Shot => ({f, ...aim(F, o), ...extra});
const MOH_N = headAt(MO_N, 'morris'), MOH_L = headAt(MO_L, 'morris'), ADH_L = headAt(AD_L, 'admin'), OPH_L = headAt(OP_L, 'operator');
const OPH_M = headAt(OP_M, 'operator'), ADH_M = headAt(AD_M, 'admin'), CKH = headAt(COOK, 'cook'), DRH = headAt(DRIVER, 'driver');
const JGH = headAt(JUDGE, 'judge'), MOH_C = headAt(MO_C, 'morris'), ADH_C = headAt(AD_C, 'admin'), S1H = headAt(ST_L[0], 'sa'), S2H = headAt(ST_L[1], 'sb');
const STICKER = L(3.0, 1.45, -2.49), FROZEN = L(0.3, 1.0 + 0.04 + 0.23 * 1.15 + 0.0, 1.3 - 0.05 + 0.236 * 1.15), PILE_A = L(-2.9, 1.2, 1.2);
const WORM_P0 = L(-2.4, 1.1, -2.35);
const SHOTS: Shot[] = [
  // HOOK (night): frame 0 is Morris typing under the sign "TYPE IT IN THE TO: LINE"; the push-in is already moving
  sh(0, MOH_N, {Y: 1030, R: 118, fov: 40, az: 20, el: 2, roll: -2}, {move: 0}),
  sh(1, MOH_N, {Y: 1030, R: 132, fov: 40, az: 6, el: 3, roll: 1}, {move: 13, drift: {pos: [0.04, 0.02, -0.25]}}),
  // "typed a command where the email address goes": macro on the TO: line
  sh(46, RING_C, {Y: 880, R: 240, r: 0.2, fov: 34, az: 12, el: 2, roll: -2}, {move: 12, drift: {pos: [-0.05, 0, -0.15], orbit: -8}}),
  // "and thousands of computers obeyed": pull back, the swarm
  sh(98, MOH_N, {Y: 940, R: 82, fov: 46, az: -10, el: 5, roll: 1}, {move: 14, drift: {pos: [0.05, 0.05, -0.3], roll: -1}}),
  // CONTEXT (lab): whip in, macro on the admin's mug, then the pull-back reveal
  sh(149, [AD_L[0] + 0.45, 1.25, AD_L[2]], {Y: 900, R: 170, r: 0.14, fov: 34, az: -12, el: 2, roll: 1}, {move: 8, ease: 'linear'}),
  sh(211, L(0.0, 1.3, 0.0), {Y: 900, R: 78, r: 0.25, fov: 50, az: 6, el: 6, roll: -1}, {move: 16, ease: 'smooth', drift: {pos: [0.1, 0, -0.4], roll: 1}}),
  // "Robert Morris, a Cornell student": orbit round Morris and his floppy
  sh(287, MOH_L, {Y: 920, R: 200, fov: 38, az: -28, el: 2, roll: 1}, {move: 12, drift: {orbit: 12}}),
  sh(349, OPH_L, {Y: 900, R: 195, fov: 38, az: 12, el: 2, roll: -1}, {move: 12, drift: {orbit: -6}}),
  // "crawls from machine to machine": follow the worm along the desk
  sh(392, WORM_P0, {Y: 900, R: 130, r: 0.2, fov: 36, az: -6, el: 4, roll: -1}, {move: 12, drift: {pos: [1.9, 0, 0], look: [1.9, 0, 0], orbit: 0}}),
  // MOCKERY: the admin and the server, then the DEBUG: ON sticker, then his laugh
  sh(442, [2.35, 1.5, -1.4], {Y: 960, R: 74, r: 0.25, fov: 44, az: -12, el: 3, roll: 1}, {move: 12, drift: {pos: [0.15, 0, -0.5]}}),
  sh(484, STICKER, {Y: 900, R: 190, r: 0.3, fov: 36, az: 18, el: 2, roll: -1}, {move: 12, drift: {pos: [0, 0, -0.2], orbit: -7}}),
  sh(548, ADH_L, {Y: 900, R: 195, fov: 38, az: -10, el: 3, roll: 1}, {move: 12, drift: {orbit: 8}}),
  // ESCALATION (map): hard cut to the wall, follow the dots west, then the operator
  sh(CUT1, [0, 2.0, 0.0].map((v, i) => v + MAP[i]) as V3, {Y: 940, R: 100, r: 0.4, fov: 56, az: 4, el: 0, roll: 0}, {cut: true, move: 0, drift: {pos: [0.3, 0, -0.5]}}),
  sh(688, Mp(1.2, 1.9, -1.6), {Y: 930, R: 100, r: 0.4, fov: 52, az: 8, el: 0, roll: 1}, {move: 12, drift: {pos: [-2.6, 0, 0], look: [-2.6, 0, 0], orbit: 0}}),
  sh(738, OPH_M, {Y: 900, R: 200, fov: 38, az: -14, el: 2, roll: -1}, {move: 12, drift: {orbit: 8}}),
  // WAIT: speed whip, operator and admin, the mug drops
  sh(776, [(OP_M[0] + AD_M[0]) / 2, 1.5, OP_M[2]], {Y: 900, R: 82, r: 0.25, fov: 46, az: 0, el: 3, roll: -1}, {move: 24, ease: 'smooth', drift: {pos: [0.1, 0, -0.4], roll: 1}}),
  // TWIST: macro on one terminal, then the pull-back reveal while the screens freeze
  sh(850, Mp(0.0, 1.35, -2.4), {Y: 900, R: 230, r: 0.2, fov: 34, az: 4, el: 3, roll: 1}, {move: 12, drift: {pos: [0, 0, -0.1], orbit: -5}}),
  sh(878, Mp(0.0, 1.4, -1.0), {Y: 940, R: 62, r: 0.25, fov: 52, az: 6, el: 5, roll: -1}, {move: 16, ease: 'smooth', drift: {pos: [-0.2, 0, -0.5], roll: 1}}),
  sh(946, OPH_M, {Y: 900, R: 205, fov: 38, az: 10, el: 1, roll: 1}, {move: 12, drift: {orbit: -8}}),
  // YOU SEE (night): whip to the TO: line, the red ring, the x-ray dive, back to the keys
  sh(984, RING_C, {Y: 900, R: 240, r: 0.2, fov: 34, az: 4, el: 1, roll: 0}, {move: 8, ease: 'linear', drift: {pos: [0.02, 0, -0.1], orbit: 5}}),
  sh(1030, RING_C, {Y: 900, R: 285, r: 0.2, fov: 30, az: -26, el: 3, roll: 1}, {move: 12, drift: {pos: [0, 0, -0.15], orbit: 12}}),
  sh(1072, MOH_N, {Y: 940, R: 160, fov: 40, az: 18, el: 2, roll: -1}, {move: 14, drift: {orbit: -10}}),
  // the analogy (drive-through): whip, wide with the cars, then the whisper and the flip
  sh(1100, [0.6, 1.4, 0.0].map((v, i) => v + DRIVE[i]) as V3, {Y: 940, R: 70, r: 0.25, fov: 48, az: -8, el: 4, roll: 1}, {move: 8, ease: 'linear', drift: {pos: [0.2, 0, -0.5], roll: -1}}),
  sh(1156, [(COOK[0] + DRIVER[0]) / 2, 1.45, 0.4].map((v, i) => (i === 0 ? v : v)) as V3, {Y: 940, R: 76, r: 0.25, fov: 46, az: 6, el: 3, roll: -1}, {move: 12, drift: {pos: [0, 0, -0.4], orbit: 8}}),
  // ESCALATION (lab): whip, macro on the terminal and the worm, the copies
  sh(1198, L(-0.4, 1.35, -2.8), {Y: 900, R: 190, r: 0.25, fov: 34, az: -12, el: 2, roll: 1}, {move: 8, ease: 'linear', drift: {orbit: -6}}),
  sh(1262, OPH_L, {Y: 900, R: 190, fov: 38, az: -14, el: 2, roll: -1}, {move: 12, drift: {orbit: 8}}),
  sh(1288, L(-0.5, 1.3, -2.6), {Y: 920, R: 120, r: 0.35, fov: 40, az: -18, el: 3, roll: 1}, {move: 12, drift: {pos: [0, 0, -0.3], orbit: 8}}),
  // "Copies pile up. Machines choke.": the pile, tilt up to the students
  sh(1368, PILE_A, {Y: 900, R: 200, r: 0.35, fov: 38, az: 10, el: -8, roll: 0}, {move: 12, drift: {pos: [0, 0.1, -0.1]}}),
  sh(1399, S1H, {Y: 900, R: 175, fov: 38, az: 8, el: 4, roll: 1}, {move: 14, drift: {orbit: 8}}),
  // TWIST (court): hard cut, the gavel, the stunned admin
  sh(CUT2, MOH_C, {Y: 930, R: 160, fov: 38, az: 12, el: 2, roll: -1}, {cut: true, move: 0, drift: {orbit: 8}}),
  sh(1484, [-2.0, 1.35, -0.7].map((v, i) => v + LAB[i]) as V3, {Y: 940, R: 88, r: 0.25, fov: 44, az: 8, el: 4, roll: 1}, {move: 12, drift: {pos: [0, 0, -0.3]}}),
  sh(1509, ADH_C, {Y: 900, R: 190, fov: 38, az: -12, el: 2, roll: -1}, {move: 12, drift: {orbit: 8}}),
  // "three years probation, four hundred hours": follow the sweeping, then the whisperers
  sh(1575, L(-1.6, 1.3, 2.6), {Y: 920, R: 130, r: 0.3, fov: 42, az: 8, el: 4, roll: 1}, {move: 12, drift: {pos: [3.0, 0, 0], look: [3.0, 0, 0], orbit: 0}}),
  sh(1650, S2H, {Y: 900, R: 165, fov: 38, az: -10, el: 3, roll: -1}, {move: 12, drift: {orbit: 8}}),
  // ENDING: macro on the frozen screen, then the pull-back onto the mountain
  sh(1708, FROZEN, {Y: 900, R: 210, r: 0.22, fov: 34, az: 4, el: 2, roll: 0}, {move: 12, drift: {pos: [0, 0, -0.1], orbit: -5}}),
  sh(1758, L(0.3, 1.3, 1.3), {Y: 920, R: 190, r: 0.9, fov: 46, az: -6, el: 6, roll: 1}, {move: 16, drift: {pos: [0.4, 0, -0.3], orbit: 8}}),
];
function keysFrom(shots: Shot[], end: number): CamKey[] {
  const K: CamKey[] = [];
  shots.forEach((s, i) => {
    const next = shots[i + 1], nf = next ? next.f : end;
    const arrive = s.f + (s.move ?? 12);
    if (s.cut) K.push({f: s.f, pos: s.pos, look: s.look, fov: s.fov, roll: s.roll ?? 0, cut: true});
    else K.push({f: arrive, pos: s.pos, look: s.look, fov: s.fov, roll: s.roll ?? 0, ease: s.ease ?? 'outHard'});
    const d = s.drift ?? {};
    const dEnd = next?.cut ? nf - 1 : nf;
    const from = s.cut ? s.f : arrive;
    if (dEnd > from) {
      const orb = d.orbit ?? (i % 2 ? 1 : -1) * Math.min(12, 0.22 * (dEnd - from));
      const fwd: V3 = [s.look[0] - s.pos[0], s.look[1] - s.pos[1], s.look[2] - s.pos[2]];
      K.push({f: dEnd, pos: add3(orbitAbout(s.pos, s.look, orb), d.pos ?? lerp3([0, 0, 0], fwd, 0.03)),
        look: add3(s.look, d.look ?? [0, 0, 0]), fov: s.fov + (d.fov ?? 0), roll: (s.roll ?? 0) + (d.roll ?? 0), ease: 'smooth'});
    }
  });
  return K;
}
/** every camera key stays inside its set: they are rooms */
const inside = (k: CamKey): CamKey => {
  const c = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
  const o = ORIGINS.reduce((best, p) => (Math.abs(p[0] - k.look[0]) < Math.abs(best[0] - k.look[0]) ? p : best), ORIGINS[0]);
  if (o === DRIVE) return {...k, pos: [DRIVE[0] + c(k.pos[0] - DRIVE[0], -7, 7), c(k.pos[1], 0.4, 4.5), c(k.pos[2], -1.0, 7.5)]};
  return {...k, pos: [o[0] + c(k.pos[0] - o[0], -4.0, 4.0), c(k.pos[1], 0.4, 3.2), c(k.pos[2], -3.0, 6.8)]};
};
const KEYS = keysFrom(SHOTS, DURATION).map(inside);
KEYS.forEach((k, i) => { if (i && k.f < KEYS[i - 1].f) throw new Error(`camera keys out of order at frame ${k.f} (a shot starts before the previous move lands)`); });
const KICKS = [{f: B.commands - 2, a: 0.45}, {f: B.convicted, a: 0.8}, {f: B.program13 - 4, a: 0.6}];     // a dropped mug, a gavel, the last disks landing
export const camAt = (f: number): Cam => camFromKeys(KEYS, f, {kicks: KICKS, creep: 0});

// ---------- light ----------
const RAIN_LIGHT: Light = {sky: '#cdd8ea', ground: '#7a7a98', hemi: 1.1, sun: '#dbe6ff', sunI: 1.1, az: 60, el: 55, fog: '#aebcd4', fogNear: 30, fogFar: 200,
  skyTop: '#7f93b8', skyHor: '#c0cde0', sat: 1.08, lift: '#080a14', vig: 0.22};
const DRIVE_LIGHT: Light = {...LIGHTS.golden};
const LIGHT_OF = [LIGHTS.night, LIGHTS.interior, RAIN_LIGHT, DRIVE_LIGHT];

// ---------- world animation ----------
let W: World | null = null;
const show = (m: THREE.Object3D, on: boolean) => { m.visible = on; };
const FREEZE = [B.about + 3, B.machines, B.roughly, B.tenth, B.internet];          // when each control-room terminal freezes
const rnd = (i: number, k: number) => Math.sin(i * 12.9898 + k * 78.233) * 0.5 + 0.5;
type Dk = {x: number; y: number; z: number; ry: number; rx: number; rz: number; rho: number};
/** a heap of n floppy disks round a centre (y = the surface): R = radius, H = height at the middle */
const heap = (c: V3, n: number, R: number, H: number, seed: number): Dk[] => Array.from({length: n}, (_, i) => {
  const rho = R * Math.sqrt(rnd(i, seed)), a = rnd(i, seed + 3) * Math.PI * 2, slope = (rho / R) * 0.5;
  return {x: c[0] + Math.cos(a) * rho, y: c[1] + (1 - rho / R) * H + 0.02 * rnd(i, seed + 5), z: c[2] + Math.sin(a) * rho * 0.8, ry: rnd(i, seed + 7) * 6.28, rx: -Math.sin(a) * slope, rz: Math.cos(a) * slope, rho};
});
const HEAP_A = heap(PILE_A, 40, 0.5, 0.45, 11), HEAP_B = heap(L(0.3, 1.0, 1.3), 100, 0.8, 1.05, 23);
const RANK_B = HEAP_B.map((d, i) => i).sort((a, b) => HEAP_B[b].rho - HEAP_B[a].rho), RANK_A = HEAP_A.map((d, i) => i).sort((a, b) => HEAP_A[b].rho - HEAP_A[a].rho);

/** the ONE red ring: a hand-drawn loop round the TO: line (Errata accent), drawn on "You see,", gone after "keyboard" */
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

const sweepAt = (f: number): {x: number; z: number; ph: number} => {
  const t = E.smooth(ramp(f, B.his + 4, B.service + 14));
  return {x: lerp(-2.0, 1.2, t), z: lerp(2.6, 2.75, t), ph: Math.sin(f * 0.2)};
};

function updateWorld(f: number) {
  const w = W as World, cam = camAt(f), camV = new THREE.Vector3(...cam.pos);
  // ---- night: screen stages, the flash, the swarm, the rain ----
  const stage = f < B.command - 3 ? 0 : f < B.address ? 1 : f < B.thousands - 2 ? 2 : f < LS(7) ? 3 : f < B.keyboard - 8 ? 1 : 2;
  w.nightScreen.material = w.nightSt[stage];
  const fl = ramp(f, B.goes - 3, B.goes + 1) * (1 - ramp(f, B.goes + 1, B.goes + 8));
  w.flashMat.opacity = 0.75 * fl + 0.12 * Math.max(0, Math.sin(f * 0.3));
  w.flash.visible = true;
  (w.termLight.material as THREE.MeshBasicMaterial).opacity = 0.08 + 0.05 * Math.sin(f * 0.2) + 0.2 * fl;
  w.hookBoard.rotation.z = 0.012 * Math.sin(f * 0.09);
  w.dl.rotation.y = 0.2 * Math.sin(f * 0.02);
  w.drops.forEach((d, i) => { const ph = ((f * 0.9 + i * 23) % 120) / 120; d.position.set(2.7 + (rnd(i, 1) - 0.5) * 1.5, 2.8 - ph * 1.35, -3.44); d.visible = true; });
  w.minis.forEach((m, i) => {
    const t0 = B.thousands + i * 1.15, t = ramp(f, t0, t0 + 22), on = f >= t0 && f < LS(1) + 6;
    show(m, on);
    if (!on) return;
    const a = (rnd(i, 2) - 0.5) * 2, tx = a * 3.3, ty = 0.9 + rnd(i, 3) * 2.2, tz = -1.6 + rnd(i, 4) * 4.6;
    const e = E.out(t);
    m.position.set(NIGHT[0] + lerp(0, tx, e), lerp(1.35, ty, e) + 0.06 * Math.sin(f * 0.1 + i) * t + 0.5 * Math.sin(t * Math.PI), lerp(-1.8, tz, e));
    m.scale.setScalar(Math.max(0.01, 0.6 + 0.7 * E.back(t))); m.lookAt(camV); m.rotateZ(0.15 * Math.sin(f * 0.07 + i));
  });
  const rOn = f >= B.you + 1 && f < B.keyboard + 14, rp = clamp((f - (B.you + 3)) / 11);
  show(w.ring, rOn && rp > 0.02);
  if (rOn && rp > 0.02) { w.ring.geometry.dispose(); w.ring.geometry = ringGeo(new THREE.Vector3(...RING_C), cam, 0.2, 0.072, rp); (w.ring.material as THREE.MeshBasicMaterial).opacity = 1 - ramp(f, B.keyboard + 2, B.keyboard + 14); }
  // ---- lab: reels, cursors, the sticker, the worms, the disks, the court, the broom ----
  w.reels.forEach((r, i) => { r.rotation.z = f * (i ? -0.16 : 0.16); });
  w.labScreens.forEach((s, i) => { s.material = i === 2 && f >= B.asks - 2 && f < B.choke ? (f >= B.infected ? w.labYes : w.labAsk) : i === 2 && f >= B.choke ? w.labDead : w.labOk[Math.floor(f / 15 + i) % 2]; });
  const dbg = ramp(f, B.debug - 3, B.debug + 6) * (1 - ramp(f, B.mailbox, B.mailbox + 10));
  w.sticker.scale.setScalar(1 + 0.12 * Math.sin(f * 0.18) + 0.2 * dbg);
  w.lamp.rotation.z = 0.05 * Math.sin(f * 0.03);
  const wormOn = (f >= B.crawls - 6 && f < LS(3)) || (f >= B.asks - 8 && f < B.copies10);
  const crawl = ramp(f, B.crawls - 2, B.machine2 + 6);
  w.worms.forEach((wm, k) => {
    let on = false, base: V3 = [0, 0, 0];
    if (f < LS(3) && k === 0 && wormOn) { on = true; base = L(lerp(-2.6, -0.6, crawl), 1.08, -2.35); }
    if (f >= B.asks - 8 && f < B.copies10) {
      const app = E.smooth(ramp(f, B.asks - 8, B.asks + 10));
      if (k === 0) { on = true; base = L(lerp(-1.6, -0.8, app), 1.08, lerp(-1.4, -2.3, app)); if (f >= B.infected) base = L(-0.8 + 0.03 * Math.sin(f * 0.2), 1.08, -2.3); }
      else { const t0 = B.copies9 + (k - 1) * 6; on = f >= t0; base = L(-0.8 + k * 0.42 * E.out(ramp(f, t0, t0 + 14)), 1.08, -2.3 + (k - 2) * 0.12 * E.out(ramp(f, t0, t0 + 14))); }
    }
    show(wm.g, on);
    if (!on) return;
    wm.seg.forEach((sg, i) => sg.position.set(-i * 0.13 + 0.0, 0.05 + 0.04 * Math.sin(f * 0.25 - i * 0.9) + 0.08 * Math.max(0, Math.sin(f * 0.25 - i * 0.9)), 0.03 * Math.sin(f * 0.1 + i)));
    wm.g.position.set(...base); wm.g.rotation.y = k === 0 && f < LS(3) ? 0 : -0.5;
    wm.g.scale.setScalar(k === 0 ? 1 : 0.8 + 0.2 * E.back(ramp(f, B.copies9 + (k - 1) * 6, B.copies9 + (k - 1) * 6 + 10)));
  });
  w.disks.forEach((d, i) => {
    let tgt: Dk | null = null, t0 = 0;
    if (f >= B.copies10 - 8 && f < CUT2) { if (i < 40) { tgt = HEAP_A[i]; t0 = B.copies10 + RANK_A.indexOf(i) * 1.5; } }
    else if (f >= B.frozen) { tgt = HEAP_B[i]; t0 = B.frozen + 2 + RANK_B.indexOf(i) * 0.8; }
    if (!tgt || f < t0) { d.visible = false; return; }
    d.visible = true;
    const t = ramp(f, t0, t0 + 13), y = tgt.y + 3.2 * (1 - t * t);
    d.position.set(tgt.x, y, tgt.z); d.rotation.set(tgt.rx + (1 - t) * 1.4, tgt.ry + (1 - t) * 3, tgt.rz);
  });
  show(w.bench, f >= CUT2 - 2 && f < LS(13));
  show(w.gavel, f >= CUT2 - 2 && f < LS(13));
  const gt = ramp(f, B.convicted - 7, B.convicted - 1);
  w.gavel.position.set(-0.2, 1.22 + 0.5 * (1 - E.in(gt)) * (f < B.convicted + 4 ? 1 : 0) + (f >= B.convicted + 4 ? 0 : 0), 0.1 + 0.0);
  w.gavel.rotation.z = (1 - E.in(gt)) * 0.9 * (f < B.convicted + 4 ? 1 : 0);
  const sw = sweepAt(f), sweeping = f >= B.his && f < LS(13);
  show(w.broom, sweeping);
  w.broom.position.set(sw.x + 0.45 + 0.25 * sw.ph, 0, sw.z + 0.1); w.broom.rotation.z = -(0.3 + 0.08 * sw.ph);
  w.dust.forEach((d, i) => {
    const ph = ((f - B.his + i * 11) % 40) / 40;
    if (!sweeping) { d.position.set(0, -50, 0); return; }
    d.position.set(LAB[0] + sw.x + 0.7 + 0.25 * sw.ph + ph * 0.5, 0.1 + ph * 0.3, sw.z + 0.2 + (i % 3) * 0.1); d.scale.setScalar(0.5 + ph); (d.material as THREE.MeshToonMaterial).opacity = 0.7 * (1 - ph);
  });
  // ---- map: dots spread, phones ring, screens freeze, the mug falls ----
  w.dots.forEach((d, i) => {
    const t0 = i === 0 ? B.slips + 2 : i === 1 ? B.then + 1 : B.within - 2 + (i - 2) * 2.4;
    const s = E.back(ramp(f, t0, t0 + 10)), pulse = 1 + 0.25 * Math.max(0, Math.sin(f * 0.2 + i));
    d.visible = f >= t0 && f < LS(7) - 4; d.scale.setScalar(Math.max(0.001, s * pulse * (i > 1 ? 1 : 1.3)));
  });
  const ringing = f >= B.then - 4 && f < B.halt;
  w.phones.forEach((p, i) => {
    const j = ringing ? 0.025 * Math.sin(f * 1.7 + i) : 0;
    p.position.y = 0.99 + (ringing ? 0.02 * Math.max(0, Math.sin(f * 1.7 + i)) : 0); p.rotation.z = j * 3; p.rotation.y = j;
  });
  w.bubbles.forEach((b, i) => {
    const on = ringing && f < B.halt - 4, ph = ((f * 0.5 + i * 9) % 30) / 30, p = w.phones[i % 4];
    b.visible = on; b.position.set(MAP[0] - 3.4 + (i % 4) * 1.5 + 0.2 * Math.sin(ph * 6 + i), 1.35 + ph * 0.5, -2.6 + 0.0); b.scale.setScalar(Math.sin(ph * Math.PI) * 1.2 + 0.01); void p;
  });
  w.mapScreens.forEach((s, i) => { s.material = f >= FREEZE[i] ? w.mapDead : w.mapOk[Math.floor(f / 15 + i) % 2]; });
  w.rain2.forEach((d, i) => { const ph = ((f * 1.1 + i * 17) % 90) / 90; d.position.set(-3.7 + (rnd(i, 1) - 0.5) * 1.3, 3.0 - ph * 1.2, -3.44); d.visible = true; });
  w.bell.rotation.z = 0.06 * Math.sin(f * 0.04);
  const mt = (f - (B.commands - 2)) / 30, mg = 4.9 * 1.6;
  show(w.mug, f >= B.commands - 2 && f < LS(7) + 4); show(w.coffee, f >= B.commands + 8 && f < LS(7) + 4);
  if (w.mug.visible) {
    const y0 = 1.05, tl = Math.sqrt((y0 - 0.06) / mg), tt = Math.min(mt, tl), y = mt < tl ? y0 - mg * tt * tt : 0.06;
    w.mug.position.set(MAP[0] - 0.7, y, AD_M[2] + 0.25 + 0.1 * Math.min(1, mt * 3)); w.mug.rotation.z = mt < tl ? 1.8 * mt : 1.57 + 0.1 * Math.sin(Math.min(mt - tl, 0.5) * 12) * Math.exp(-(mt - tl) * 5);
    w.coffee.position.set(MAP[0] - 0.55, 0.04, AD_M[2] + 0.35); w.coffee.scale.set(1 + 4 * ramp(f, B.commands + 8, B.commands + 22), 0.12, 1 + 4 * ramp(f, B.commands + 8, B.commands + 22));
  }
  // ---- drive: cars, steam, the whisper, the burger ----
  w.cars.forEach((c, i) => { c.position.set(DRIVE[0] - 18 + ((f * 0.13 + i * 13) % 42), 0.06, 4.6 + (i % 2) * 0.1); });
  w.steam.forEach((s, i) => { const ph = ((f * 0.9 + i * 30) % 150) / 150; s.position.set(DRIVE[0] - 1.5 + Math.sin(ph * 5 + i) * 0.2, 3.2 + ph * 2.0, -2.0); s.scale.setScalar(0.5 + ph * 1.2); (s.material as THREE.MeshToonMaterial).opacity = 0.8 * (1 - ph) * ramp(ph, 0, 0.1); s.visible = true; });
  w.whisper.forEach((d, i) => {
    const t0 = B.anything + i * 2, t = ramp(f, t0, t0 + 16), on = f >= t0 && f < B.whisper + 6;
    d.visible = on; if (!on) return;
    d.position.set(lerp(DRIVER[0] - 0.2, POST[0] + 0.1, E.smooth(t)), lerp(1.55, POST[1], t) + 0.05 * Math.sin(i * 2), lerp(DRIVER[2] - 0.1, POST[2] + 0.25, t)); d.rotation.z = 1.4; d.scale.setScalar(Math.sin(t * Math.PI) + 0.01);
  });
  const ft = ramp(f, B.whisper - 2, B.whisper + 24), fy = ft > 0 ? 1.35 + 1.5 * Math.sin(ft * Math.PI) : 0;
  show(w.patty, f >= B.whisper - 6 && f < LS(9)); show(w.bun, f >= B.whisper + 14 && f < LS(9));
  w.patty.position.set(DRIVE[0] - 0.4, f < B.whisper - 2 ? 1.04 : fy, -0.45 + 0.25 * ft); w.patty.rotation.x = ft * Math.PI * 4;
  w.bun.position.set(DRIVE[0] - 0.4, 1.12, -0.45); w.bun.rotation.x = Math.PI;
}

// ---------- actors ----------
const walkIn = (from: V3, to: V3, f0: number, f1: number, f: number): {p: V3; w: number} => {
  const t = E.smooth(ramp(f, f0, f1)); const moving = f > f0 && f < f1;
  const seg = Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]);
  return {p: lerp3(from, to, t), w: moving ? walk(f, f0, 2.2, 0.55, t * seg).phase : -1};
};
const sine = (f: number, per: number, amp: number) => amp * Math.sin((f / per) * Math.PI * 2);
function actors(f: number, sec: number): Actor[] {
  const out: Actor[] = [];
  if (sec === 0) {
    const typing = f < B.keyboard + 20;
    const ex = at<Pose['expr']>([[0, 'smile'], [B.goes, 'smug'], [B.obeyed, 'smile'], [LS(7), 'smile'], [B.keyboard, 'smug']], f);
    out.push(actor('morris', MO_N, {expr: ex, armL: 'hold', armL2: 'hip', mixL: typing ? 0.2 + 0.2 * Math.sin(f * 0.55) : 0, armR: 'hold', armR2: 'hip', mixR: typing ? 0.2 + 0.2 * Math.sin(f * 0.55 + 2) : 0, look: -0.2}, f, 1));
    const shock = f >= B.thousands - 4 && f < LS(1);
    const sx = at<Pose['expr']>([[0, 'worried'], [B.thousands, 'shock'], [LS(1), 'worried'], [LS(7), 'worried']], f);
    out.push(actor('sa', SA_N, {expr: sx, armL: shock ? 'up' : 'hold', armR: 'hang', look: 0.7, lean: shock ? 4 : 0}, f, 2));
    out.push(actor('sb', SB_N, {expr: sx, armR: shock ? 'up' : 'cross', armL: 'cross', look: -0.7}, f, 3));
  } else if (sec === 1) {
    // admin: sips beside the server, points at the sticker, laughs, then stands stunned
    const sipping = f >= B.everyone && f < B.mail + 12;
    const laugh = f >= B.nobody - 2 && f < LS(4);
    const adEx = at<Pose['expr']>([[0, 'smug'], [B.its, 'smug'], [B.left, 'smug'], [B.nobody - 2, 'laugh'], [LS(4), 'smug'], [B.copies9, 'worried'], [B.convicted - 2, 'shock'], [LS(12), 'shock']], f);
    const adP = f >= CUT2 ? AD_C : AD_L;
    const pointing = f >= B.debug - 3 && f < B.nobody - 2;
    out.push(actor('admin', adP, {expr: adEx, talk: f >= B.its && f < B.mailbox ? talk(f, B.its, B.mailbox) * 0.5 : 0,
      armR: sipping ? 'up' : pointing ? 'point' : f < B.debug - 3 ? 'hold' : f >= CUT2 ? 'hang' : 'hold', props: f < CUT2 && !pointing ? ['mug'] : f < CUT2 ? [] : [], propHand: 'R',
      armL: laugh ? 'hip' : 'hang', lean: laugh ? sine(f, 14, 6) : 0, look: -0.4}, f, 4));
    // students: nod, chuckle, back away from the pile, whisper, wide-eyed
    const sideOf = (i: number): V3 => f < B.copies10 + 18 ? ST_L[i] : f < CUT2 ? lerp3(ST_L[i], ST_BACK[i], E.smooth(ramp(f, B.copies10 + 18, B.choke + 16))) : ST_L[i];
    if ((f < CUT2 - 1 && (f < 392 || f >= 472)) || f >= B.his) {
      const back = f >= B.copies10 + 18 && f < CUT2;
      ['sa', 'sb', 'sc'].forEach((id, i) => {
        if (i === 1 && f >= B.his && f < 1640) return;       // sb stands off-screen behind the lens here: spawning him mid-fade flickered
        const t = f >= B.copies10 + 18 && f < CUT2 ? E.smooth(ramp(f, B.copies10 + 18, B.choke + 16)) : 0;
        const mv = back && t > 0 && t < 1;
        const whisper = f >= B.service - 40 && f < LS(13) && i < 2;
        const awe = f >= B.frozen;
        const ex = awe ? 'shock' : whisper ? 'worried' : back ? 'worried' : f >= B.nobody && f < LS(4) ? 'laugh' : f >= B.copies9 ? 'worried' : 'smile';
        out.push(actor(id, sideOf(i), {expr: ex as Pose['expr'], walk: mv ? walk(f, B.copies10 + 18, 2.0, 0.55, t * 1.4).phase : -1,
          armL: whisper && i === 0 ? 'mouth' : awe ? 'up' : 'hold', armR: whisper && i === 1 ? 'mouth' : awe ? 'up' : 'hang',
          look: whisper ? (i ? 0.7 : -0.7) : back ? -0.7 : 0.4, lean: whisper ? (i ? -7 : 7) : (f < LS(2) ? sine(f + i * 7, 26, 4) : f >= B.nobody && f < LS(4) ? sine(f + i * 5, 12, 4) : 0)}, f, 5 + i));
      });
    }
    // Morris: holds the floppy, calm under the mockery, in the dock, sweeping
    if (f >= LS(2) - 6 && f < B.asks - 10 || f >= CUT2) {
      const sw = sweepAt(f), sweeping = f >= B.his && f < LS(13);
      const p: V3 = f >= B.his ? L(sw.x, 0, sw.z) : f >= CUT2 ? MO_C : MO_L;
      const ex = at<Pose['expr']>([[0, 'smile'], [B.nobody, 'smile'], [CUT2, 'neutral'], [B.convicted, 'worried'], [B.his, 'deadpan'], [LS(13), 'worried']], f);
      const floppy = f >= LS(2) - 6 && f < LS(3) - 10;
      out.push(actor('morris', p, {expr: ex, walk: sweeping && f < B.service + 8 && f > B.his + 4 ? walk(f, B.his, 1.8, 0.5, E.smooth(ramp(f, B.his + 4, B.service + 14)) * 3.2).phase : -1,
        armR: floppy ? 'up' : sweeping ? 'hold' : 'hang', armL: sweeping ? 'hold' : 'hang', props: floppy ? ['ticket'] : [], propHand: 'R', look: sweeping ? 0.6 : 0,
        lean: sweeping ? 4 + 3 * Math.sin(f * 0.2) : 0}, f, 1));
    }
    // operator: glances at Morris, groans at the copies
    if (f < CUT2 - 1 && (f < 548 || f >= 1198)) {
      const glance = f >= LS(2) && f < B.crawls;
      const opEx = at<Pose['expr']>([[0, 'neutral'], [LS(2), 'think'], [B.asks, 'worried'], [B.infected, 'shock'], [B.copies9, 'bored'], [B.choke, 'worried']], f);
      out.push(actor('operator', OP_L, {expr: opEx, armR: 'hip', armL: f >= B.copies9 ? 'up' : 'hang', look: glance ? -0.9 : 0.2, lean: f >= B.copies9 ? sine(f, 30, 3) : 0}, f, 8));
    }
    // the judge, behind the bench
    if (f >= CUT2 && f < 1570) {
      const hit = f >= B.convicted - 7 && f < B.convicted + 6;
      out.push(actor('judge', JUDGE, {expr: at<Pose['expr']>([[0, 'deadpan'], [B.convicted - 6, 'angry'], [B.act, 'deadpan']], f), armR: f < B.convicted + 4 ? 'up' : 'hold', armL: 'hold',
        look: 0.5, talk: f < B.convicted ? talk(f, B.first, B.convicted) * 0.4 : 0, lean: hit ? 3 : 0}, f, 9));
    }
  } else if (sec === 2) {
    // operator: phones ring, points at the screen, clutches the headset
    const opEx = at<Pose['expr']>([[0, 'worried'], [B.within, 'shock'], [B.wait, 'shock'], [B.yes, 'worried'], [B.roughly, 'shock']], f);
    const onPhone = f >= B.within - 6 && f < B.wait;
    const clutch = f >= B.roughly - 2;
    out.push(actor('operator', OP_M, {expr: opEx, armL: onPhone ? 'ear' : f >= B.wait - 2 && f < B.yes ? 'point' : 'hang', props: onPhone ? ['phone'] : clutch ? ['headset'] : [], propHand: 'R',
      armR: clutch ? 'up' : f >= B.mailbox5 - 4 && f < B.yes ? 'point' : 'hang', look: -0.7, talk: onPhone ? talk(f, B.within, B.wait) * 0.6 : 0, lean: sine(f, 16, f >= B.within ? 4 : 1.5)}, f, 8));
    const drop = f >= B.commands - 2;
    out.push(actor('admin', AD_M, {expr: at<Pose['expr']>([[0, 'smug'], [B.within, 'worried'], [B.commands - 3, 'shock']], f), armR: drop ? 'hang' : 'hold', props: drop ? [] : ['mug'], propHand: 'R',
      armL: drop ? 'up' : 'hip', look: 0.7, lean: drop ? sine(f, 12, 3) : 0}, f, 4));
  } else {
    // the analogy: the cook in his yellow window, the driver at the speaker
    const flip = f >= B.whisper - 4 && f < B.whisper + 22;
    out.push(actor('cook', COOK, {expr: at<Pose['expr']>([[0, 'smile'], [B.anything, 'grin'], [B.whisper, 'wink'], [B.whisper + 22, 'grin']], f), armR: flip ? 'up' : 'hold', armL: 'hold', look: 0.3,
      lean: sine(f, 40, 2)}, f, 6));
    const whis = f >= B.anything - 6 && f < B.whisper + 4;
    out.push(actor('driver', DRIVER, {expr: at<Pose['expr']>([[0, 'smile'], [B.anything - 6, 'sly'], [B.whisper + 6, 'grin']], f), armL: whis ? 'mouth' : 'hip', armR: 'hang', look: -0.8,
      lean: whis ? -5 : 0}, f, 7));
  }
  return out;
}

// ---------- the Short ----------
const rawActors = (f: number): {acts: Actor[]; hs: Head[]} => {
  if (EASED) easedArms('', 0);        // work the arms out first: doing it halfway through a frame would overwrite HEADS/WANTED/FRAME
  HEADS = []; WANTED = []; FRAME = f;
  const acts = actors(f, sectionAt(camAt(f))); return {acts, hs: HEADS};
};
/** the cast above just names the arm pose it wants; the kit's makeArms turns every switch into an 8-frame movement */
const easedArms = makeArms(DURATION, (f) => { EASED = false; rawActors(f); EASED = true; return WANTED; });
/** badly framed characters fade out with the kit's makeFades (never write your own: the copies flickered) */
const fade = makeFades(DURATION, camAt, (f) => rawActors(f).hs, captionAt(WORDS));
/** actors with their fades; actor() pushes exactly one head per actor, so the two lists line up */
const cast = (f: number): {acts: Actor[]; hs: Head[]} => {
  const {acts, hs} = rawActors(f), al = headKeys(hs).map(([k]) => fade(k, f));
  return {acts: acts.map((a, i) => ({...a, alpha: (a.alpha ?? 1) * al[i]})), hs: hs.filter((_, i) => al[i] >= 0.3)};
};
/** heads on screen at f (world centre + radius): film/scripts/toon_faces.mjs checks captions and edges with it */
export function heads(f: number): Head[] {
  return cast(f).hs;
}
void [CITIES, MAPB, lensFor, smoothCam, LS, ADH_M, CKH, DRH, JGH, walkIn];
export const DEBUGDOOR = {
  build: (e: Parameters<typeof buildWorld>[0]) => { W = buildWorld(e); return updateWorld; },
  frame: (f: number): FrameState => {
    const cam = camAt(f), sec = sectionAt(cam);
    const shadowAt: V3 = [ORIGINS[sec][0] + 0.3, 0.8, 0.6];
    return {cam, light: LIGHT_OF[sec], dof: lensFor(cam), actors: cast(f).acts, shadowAt};
  },
};
