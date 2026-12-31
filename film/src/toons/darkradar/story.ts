// "darkradar": Zoltan Dani, an old long-wave radar, and the stealth jet that was "invisible".
// Every beat is timed from the narration's word timings (public/voice/darkradar.words.json): actions land 0-3 frames
// before their word, so a re-voiced script re-flows the whole Short.
//
// ACTION TIMELINE (A story action | R reactor | F living world/FX | G foreground parallax | C camera | S subject)
//   0 "The jet is invisible to radar"  A blip creeps onto the green screen under the taped headline INVISIBLE JET. OLD RADAR. | R Dani leans to the screen | F sweep, clock, swinging cable, steam | G console + mugs | C f0 push-in, drift orbit | S screen + headline
//  56 "yet an old Soviet radar finds it" A the blip pulses, tag OLD BUT GOLD | R Dani's calm half-smile | F LEDs | C face aim | S Dani's face
// 112 "March 1999. NATO bombs Serbia"   A SERBIA 1999 sign, flashes on the horizon | R crows watch | F grass, clouds, dust truck | G hay | C low reveal, then the sign | S the sign
// 209 "F-117 stealth fighter flies over like a ghost" A the black jet crosses the sky | R crows scatter | F clouds | C tilt-up follow | S the jet
// 306 "Commander Zoltan Dani runs one missile battery" A Dani pats the tarp | R crew stare | C face, pull-back reveal | S Dani, then the battery
// 389 "decades-old gear"                A the rusty rocket sags | R crew stare | C macro | S the rocket
// 426 "Any crewman could joke: ..."     A the crewman taps the rocket, mouth flaps | R crew chuckle | C push-ins | S the crewman
// 536 "Dani stays calm" / "radar mostly off" A Dani's calm face, then the lever sits at RADAR: OFF | R crewman shrugs | C cut to cabin | S the switch sign
// 616 "switches on for a few seconds, then shuts down" A the lever flicks on and off | R the crew counts on fingers | C orbit | S the lever
// 728 "Each pulse tells the enemy"      A ping rings spread from the trailer | R Dani winces | C foreground-wipe in | S the trailer / Dani
// 809 "anti-radar missiles find you"    A a tiny missile streaks across the sky | R crew duck | C follow object | S the missile
// 902 "keeps moving ... Pack. Drive. Repeat." A the convoy rolls in, crew roll cables and load crates | R the driver yawns | F dust, birds | C moving dissolve | S convoy, crew, driver
//1049 "Are we a missile battery or a moving company?" A the crewman points at MOVING COMPANY? | R crew laugh hauling boxes | C push-ins | S the crewman
//1147 "how do you shoot a plane nobody can see?" A the crewman scratches his head under the stars | R Dani smiles at the radar | F stars, moon | C push-in | S the crewman
//1224 "long waves ... Stealth was not built for those" A a long wave rolls over the screen | R Dani nods | C push-through | S the screen
//1364 "On March 27th the jet crosses his range" A the jet slides over the stars | R crew freeze, staring up | C speed whip | S the jet
//1440 "Dani switches the targeting radar on. He fires two missiles." A the dish spins, two missiles leap | R the crewman covers his ears | C follow object | S Dani, dish, launcher
//1542 "The F-117 is hit."              A the jet breaks in a flash | R the pilot ejects | C follow, hard cut on "Then" | S the jet
//1586 "his crew packs up and moves"    A crew pack and run, trucks roll | C hard cut | S the crew
//1662 "The joker crewman goes quiet"   A the crewman drops his cap | R Dani raises one eyebrow | C push-in | S the crewman
//1706 "78 days ... battery survives"   A the convoy rolls past a flipping calendar | R crew wave from the trucks | F dust, birds, sunset | C follow object | S the calendar, the crew
//1828 "You see, stealth is a shape"    A the ONE red ring on the old green screen, then the jet turns, flat panels | C x-ray dive | S the screen, the jet
//1912 "Flat tilted panels bounce radar waves away" A thin waves bounce off the panels | C orbit | S the jet
//1988 "like tilting a mirror so the flashlight beam misses your eyes" A mirror tilts, the beam slides past the kid | R the kid squints, shrugs | C orbit | S the mirror, the kid
//2076 "That trick works on short waves" A thin waves bounce | C follow | S the jet
//2158 "Long waves are wider than those panels ... echo straight back" A fat waves wash over the jet and echo | C x-ray dive | S the jet
//2303 "old radar finds a rough blip. Then the missile radar locks on" A blip, crosshair locks | R Dani presses the switch | C push-in | S the screen
//2440 "The invisible jet drops through the dark ... screen still glows" A the burning jet falls past the stars, the green screen glows | R Dani and the crewman watch | C pull-back reveal, held | S the jet, then the faces
import * as THREE from 'three';
import {Actor, FrameState, Light} from '../../toon/engine';
import {Arm, arm, ArmTarget, drawToon, makeArms, Outfit, Pose, poseKey} from '../../toon/cast';
import {aim, at, blinkAt, Cam, camFromKeys, CamKey, clamp, E, EaseName, idle, lensFor, lerp, lerp3, ramp, smoothCam, talk, V3, walk} from '../../toon/motion';
import {headKeys, makeFades} from '../../toon/fade';
import {captionAt} from '../../toon/captions';
import {LIGHTS} from '../../toon/lights';
import {ACCENT, AN, buildWorld, CAB, CAB_X, DISH_TOP, FT, JD, KIDP, LAUNCH, MIRROR, RD, RD_X, RUSTY, SCREEN, SCREEN_R, SWITCH, TORCH, World} from './world';
import wordsJson from '../../../public/voice/darkradar.words.json';
import voiceJson from '../../../public/voice/darkradar.json';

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
const LS = (i: number) => LINES[i].startFrame;
export const DURATION = Math.round(WORDS[WORDS.length - 1].e * 30) + 22;   // the punchline holds ~0.7 s after the last word ends

// ---------- cast (new for this Short) ----------
const CAST: Record<string, Outfit> = {
  dani: {shirt: '#6b7f3a', shirt2: '#4a5a2a', pants: '#3a3a48', hat: 'flat', hatCol: '#b8323a', beard: '#2a2020', hairCol: '#2a2020', size: 'adult'},
  crewman: {shirt: '#f2d230', shirt2: '#4a4a56', pattern: 'vest', pants: '#3a4a78', hat: 'cap', hatCol: '#2f6fd0', slim: true, hairCol: '#4a3326', size: 'adult'},
  crewmanH: {shirt: '#f2d230', shirt2: '#4a4a56', pattern: 'vest', pants: '#3a4a78', slim: true, hair: 'tuft', hairCol: '#4a3326', size: 'adult'},
  crewA: {shirt: '#f08a24', pants: '#e07a1c', hair: 'side', hairCol: '#2a2020', size: 'big'},
  crewB: {shirt: '#f08a24', pants: '#e07a1c', hair: 'tuft', hairCol: '#6a4a2e', size: 'kid'},
  crewC: {shirt: '#f08a24', pants: '#e07a1c', hat: 'beanie', hatCol: '#5a5a66', size: 'adult', hairCol: '#2a2020'},
  pilot: {shirt: '#7a4fc2', pants: '#6a40b0', hat: 'beanie', hatCol: '#f4f4f6', goggles: '#2a2a3a', size: 'adult'},
  driver: {shirt: '#2f8f8a', pants: '#3a3a48', hat: 'flat', hatCol: '#8a8a94', moustache: true, hairCol: '#a0a0a8', size: 'adult', round: true},
  kid: {shirt: '#e86aa0', pants: '#3a3a48', hair: 'curly', hairCol: '#2d2018', size: 'kid'},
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
let FRAME = 0, WANTED: ArmTarget[] = [], EASED = true;
const actor = (id: string, p: V3, pose: Pose, f: number, seed: number, extra: Partial<Actor> = {}): Actor => {
  const i = idle(f, seed), sc = extra.s ?? 1;
  const nth = HEADS.filter((h) => h.id === id).length + 1, key = nth > 1 ? `${id}#${nth}` : id;
  WANTED.push({key, p, pose});
  const ps: Pose = {blink: blinkAt(f, seed), headTilt: i.headTilt, bob: i.bob, ...pose, ...(EASED ? easedArms(key, FRAME) : {}), lean: (pose.lean ?? 0) + i.tilt};
  const h = headOf(CAST[id].size);
  HEADS.push({id, p: [p[0] + i.sway, p[1] + (h.dy + (ps.bob ?? 0) * 2.25) * sc, p[2]], r: h.r * sc, moving: (ps.walk ?? -1) >= 0});
  return {key: poseKey(id, ps), draw: (g) => drawToon(g, CAST[id], ps), x: p[0] + i.sway, y: p[1], z: p[2], ...extra};
};
const headAt = (p: V3, id: string, s = 1): V3 => [p[0], p[1] + headOf(CAST[id].size).dy * s, p[2]];
const FA = (id: string, p: V3, o: Parameters<typeof aim>[1], s = 1) => aim(headAt(p, id, s), {r: headOf(CAST[id].size).r * s, ...o});

// ---------- the beats ----------
const c = cue;
export const B = {
  jet0: c(0, 'jet'), invisible: c(0, 'invisible'), radar0: c(0, 'radar'), yet: c(0, 'yet'), old0: c(0, 'old'), finds: c(0, 'finds'),
  march: c(1, 'march'), nato: c(1, 'nato'), bombs: c(1, 'bombs'), serbia: c(1, 'serbia'), f117: c(1, 'f117'), stealth1: c(1, 'stealth'), flies: c(1, 'flies'), like: c(1, 'like'), ghost1: c(1, 'ghost'),
  commander: c(2, 'commander'), dani2: c(2, 'dani'), runs: c(2, 'runs'), battery2: c(2, 'battery'), decades: c(2, 'decades'), gear: c(2, 'gear'),
  any: c(3, 'any'), crewman3: c(3, 'crewman'), joke3: c(3, 'joke'), oldq: c(3, 'old'), ghost3: c(3, 'ghost'), cute: c(3, 'cute'),
  dani4: c(4, 'dani'), calm: c(4, 'calm'), his: c(4, 'his'), radar4: c(4, 'radar'), off: c(4, 'off'),
  radars: c(5, 'radars'), hunted: c(5, 'hunted'), switches5: c(5, 'switches'), on5: c(5, 'on'), few: c(5, 'few'), seconds: c(5, 'seconds'), then5: c(5, 'then'), shuts: c(5, 'shuts'),
  each: c(6, 'each'), pulse: c(6, 'pulse'), enemy: c(6, 'enemy'), exactly: c(6, 'exactly'), where: c(6, 'where'),
  stay: c(7, 'stay'), toolong: c(7, 'long'), anti: c(7, 'anti'), find: c(7, 'find'), you7: c(7, 'you'),
  first: c(8, 'first'), keeps: c(8, 'keeps'), moving8: c(8, 'moving'), pack: c(8, 'pack'), drive: c(8, 'drive'), repeat: c(8, 'repeat'),
  another: c(9, 'another'), are: c(9, 'are'), moving9: c(9, 'moving'), company: c(9, 'company'),
  wait: c(10, 'wait'), shoot: c(10, 'shoot'), nobody: c(10, 'nobody'), see10: c(10, 'see'),
  his11: c(11, 'his'), early: c(11, 'early'), uses: c(11, 'uses'), long11: c(11, 'long'), stealth11: c(11, 'stealth'), built: c(11, 'built'), those: c(11, 'those'),
  on12: c(12, 'on'), march12: c(12, 'march'), jet12: c(12, 'jet'), crosses: c(12, 'crosses'),
  dani13: c(13, 'dani'), targeting: c(13, 'targeting'), on13: c(13, 'on'), fires: c(13, 'fires'), two: c(13, '2'),
  f117b: c(14, 'f117'), hit: c(14, 'hit'), then14: c(14, 'then'), crew14: c(14, 'crew'), packs: c(14, 'packs'), moves: c(14, 'moves'),
  joker: c(15, 'joker'), goes: c(15, 'goes'), quiet: c(15, 'quiet'),
  campaign: c(16, 'campaign'), d78: c(16, '78'), his16: c(16, 'his'), survives: c(16, 'survives'),
  you17: c(17, 'you'), see17: c(17, 'see'), stealth17: c(17, 'stealth'), shape: c(17, 'shape'), magic: c(17, 'magic'),
  flat: c(18, 'flat'), panels: c(18, 'panels'), bounce: c(18, 'bounce'), like18: c(18, 'like'), tilting: c(18, 'tilting'), mirror: c(18, 'mirror'), beam: c(18, 'beam'), misses: c(18, 'misses'), eyes: c(18, 'eyes'),
  that19: c(19, 'that'), short19: c(19, 'short'), modern: c(19, 'modern'),
  long20: c(20, 'long'), wider: c(20, 'wider'), panels20: c(20, 'panels'), wash: c(20, 'wash'), echo: c(20, 'echo'), back: c(20, 'back'),
  old21: c(21, 'old'), blip: c(21, 'blip'), then21: c(21, 'then'), locks: c(21, 'locks'), seconds21: c(21, 'seconds'),
  invisible22: c(22, 'invisible'), drops: c(22, 'drops'), dark: c(22, 'dark'), old22: c(22, 'old'), screen22: c(22, 'screen'), glows: c(22, 'glows'),
};
const HIT_F = B.hit - 3, LAUNCH_F = B.fires - 2, NIGHT0 = 1100;
const CAP_F = B.goes + 4;              // the cap drops
const CRASH_F = B.glows - 12;          // the burning jet lands

// ---------- places ----------
const D_HOOK = CAB(0.45, 0, -0.85), D_SW = CAB(1.05, 0, -0.95), D_SCR = CAB(0.35, 0, -0.75);
const CM_CAB = CAB(-1.9, 0, -0.3), CA_CAB = CAB(2.9, 0, 0.5);
const D_TARP: V3 = [-2.2, 0, 0.3], CM_ROCK: V3 = [-0.4, 0, 0.5];
const D_TRL: V3 = [2.4, 0, 0.6], CM_TRL: V3 = [0.4, 0, 1.6];
const D_N: V3 = [2.4, 0, 0.9], CM_N: V3 = [0.2, 0, 1.4], D_WIN: V3 = [1.4, 0, 0.2];
const SIGN_P: V3 = [-8.6, 1.8, 3.0];

// ---------- the convoy ----------
const convoyDist = (f: number) => (f < 1400 ? -18 + 16 * E.out(ramp(f, 895, 985)) + (f > 1150 ? 30 : 0) : -22 + 0.17 * (f - 1700));
const convoyPos = (i: number, f: number): V3 => [RD_X + convoyDist(f) - 6.4 * i, 0, 0.3];
const moving = (f: number) => (f >= 895 && f < 990) || f >= 1700;

// ---------- the jet ----------
const JH: V3 = [16, 9, -19];
const JET_A: V3 = [-30, 7, -20], JET_B: V3 = [30, 5.5, -14], JET_N0: V3 = [-30, 9.5, -26];
const FALL0 = B.invisible22 - 4, FALL_END: V3 = [-3.5, 0.7, -9];
const jetNow = (f: number): V3 => {
  if (f < 400) return lerp3(JET_A, JET_B, ramp(f, 130, 300));
  if (f >= FALL0) return lerp3([8, 15, -14], FALL_END, E.in(ramp(f, FALL0, CRASH_F)));
  if (f >= 1600 && f < 1800) { const t = (f - HIT_F) / 30; return [JH[0] + t * 4, JH[1] - 4.9 * t * t * 1.5, JH[2] + t * 1.5]; }
  if (f >= 1800) return JD;
  const t = ramp(f, 1364, HIT_F); return lerp3(JET_N0, JH, 1 - (1 - t) * (1 - t));
};
const jetVisible = (f: number) => (f >= 100 && f < 330) || (f >= 1364 && f < HIT_F + 75) || (f >= 1850 && f < 2307) || f >= B.invisible22 - 12;
const rocketAt = (k: number, t: number): V3 => {
  const s: V3 = [-2.6, 3.5, -2.6 + (k ? 0.3 : -0.3)], ctl: V3 = [-1 + 8 * k, 15, -6], e: V3 = [JH[0] + (k ? 0.8 : 0), JH[1], JH[2]];
  const a = 1 - t; return [a * a * s[0] + 2 * a * t * ctl[0] + t * t * e[0], a * a * s[1] + 2 * a * t * ctl[1] + t * t * e[1], a * a * s[2] + 2 * a * t * ctl[2] + t * t * e[2]];
};
const AM_A: V3 = [-40, 14, -22], AM_B: V3 = [4.5, 5.5, -1.5], AM_C: V3 = [38, 10, 9];
const amAt = (t: number): V3 => { const a = 1 - t; return [a * a * AM_A[0] + 2 * a * t * AM_B[0] + t * t * AM_C[0], a * a * AM_A[1] + 2 * a * t * AM_B[1] + t * t * AM_C[1], a * a * AM_A[2] + 2 * a * t * AM_B[2] + t * t * AM_C[2]]; };
const AM0 = B.stay - 2, AM1 = B.find + 10;
const truckMovAt = (f: number): V3 => [-34 + ((f * 0.09) % 68), 0, -7.6];
const PILOT_P = (f: number): V3 => [JH[0] + 1.5 + ramp(f, HIT_F, HIT_F + 70) * 3, JH[1] - 1.2 - E.smooth(ramp(f, HIT_F + 8, HIT_F + 90)) * 9, JH[2] + 0.6];

// ---------- camera ----------
type Shot = {f: number; pos: V3; look: V3; fov: number; roll?: number; move?: number; ease?: EaseName; cut?: boolean; trk?: (f: number) => V3;
  drift?: {pos?: V3; look?: V3; fov?: number; roll?: number; orbit?: number}};
const orbitAbout = (pos: V3, look: V3, deg: number): V3 => {
  const a = (deg * Math.PI) / 180, x = pos[0] - look[0], z = pos[2] - look[2];
  return [look[0] + x * Math.cos(a) + z * Math.sin(a), pos[1], look[2] - x * Math.sin(a) + z * Math.cos(a)];
};
const add3 = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const orb = (t: V3, d: number, az: number, el: number, fov: number, roll = 0, off: V3 = [0, 0, 0]) => {
  const a = (az * Math.PI) / 180, e = (el * Math.PI) / 180, look: V3 = [t[0] + off[0], t[1] + off[1], t[2] + off[2]];
  return {pos: [look[0] + Math.sin(a) * Math.cos(e) * d, look[1] + Math.sin(e) * d, look[2] + Math.cos(a) * Math.cos(e) * d] as V3, look, fov, roll};
};
/** a camera near the ground looking up at a world point (so the horizon stays in the picture) */
const low = (t: V3, d: number, az: number, fov: number, roll = 0, off: V3 = [0, 0, 0]) => {
  const a = (az * Math.PI) / 180, look: V3 = [t[0] + off[0], t[1] + off[1], t[2] + off[2]];
  return {pos: [look[0] + Math.sin(a) * d, 1.1, look[2] + Math.cos(a) * d] as V3, look, fov, roll};
};
const mid = (a: V3, b: V3): V3 => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
const TRL_C: V3 = [FT[0], 1.6, FT[2]];
const SCREEN_W: V3 = [SCREEN[0], SCREEN[1], SCREEN[2]];
const jetT = (f: number) => jetNow(f);
const SHOTS: Shot[] = [
  // HOOK: frame 0 = the headline and the green screen with a blip, Dani leaning in; the camera already pushing
  {f: 0, ...orb([SCREEN[0] + 0.55, 1.9, SCREEN[2]], 4.6, 8, 2, 60, 1), move: 0, drift: {pos: [0.2, 0, -0.5], roll: -1, orbit: 7}},
  {f: B.yet - 5, ...FA('dani', D_HOOK, {X: 600, Y: 830, R: 190, fov: 40, az: -14, el: 2, roll: -1}), move: 11, drift: {pos: [0.05, 0, -0.1], roll: 1}},
  // ---- FIELD (day) ----
  {f: B.march - 8, ...low([2, 8, -16], 24, -12, 54, 1), move: 10, drift: {pos: [0.3, 0.2, -0.3], roll: -1}},
  {f: B.nato - 6, ...orb(SIGN_P, 5.8, 14, 4, 44, -1), move: 10, drift: {pos: [0.1, 0.05, -0.2], roll: 1}},
  {f: B.f117 - 5, ...low(jetNow(B.f117 + 20), 26, -26, 48, 1), move: 11, drift: {pos: [0.2, 0.1, -0.3], roll: -1}},
  {f: B.like - 4, ...low(jetNow(B.like + 20), 18, 32, 46, -1), move: 10, drift: {pos: [0.2, 0, -0.3], roll: 1}},
  // "Commander Zoltan Dani": his face by the tarp
  {f: B.commander - 5, ...FA('dani', D_TARP, {X: 540, Y: 820, R: 200, fov: 38, az: 4, el: 2, roll: -1}), move: 11, drift: {pos: [0.05, 0.02, -0.12], roll: 1}},
  {f: B.runs - 4, ...orb([-2, 1.5, -1], 15, -12, 8, 52, 1), move: 12, drift: {pos: [0.5, 0.1, -0.5], roll: -1}},
  {f: B.decades - 4, ...orb([RUSTY[0], 0.95, RUSTY[2]], 5.2, -22, 6, 42, -1), move: 10, drift: {pos: [0.1, 0, -0.15], roll: 1}},
  {f: B.any - 4, ...orb(mid(CM_ROCK, [RUSTY[0], 1, RUSTY[2]]), 6.5, 24, 6, 44, 1), move: 10, drift: {pos: [0.1, 0.03, -0.2], roll: -1}},
  {f: B.oldq - 4, ...FA('crewman', CM_ROCK, {X: 540, Y: 800, R: 220, fov: 38, az: -14, el: 2, roll: 1}), move: 10, drift: {pos: [0.05, 0, -0.1], roll: -1}},
  {f: B.ghost3 - 4, ...orb([-1.2, 1.3, 1.0], 8.5, 4, 5, 48, -1), move: 10, drift: {pos: [0.15, 0.05, -0.2], roll: 1}},
  {f: B.dani4 - 3, ...FA('dani', D_TARP, {X: 540, Y: 820, R: 210, fov: 38, az: 22, el: 3, roll: -1}), move: 10, drift: {pos: [0.04, 0.02, -0.1], roll: 1}},
  // ---- CABIN: the switch panel ----
  {f: B.his - 8, ...orb(SWITCH, 2.7, -12, 6, 38, 1, [0, 0.1, 0]), move: 10, drift: {pos: [0.08, 0, -0.12], roll: -1}},
  {f: B.radars - 6, ...orb(CAB(0.4, 1.4, -1.0), 5.4, -22, 6, 52, -1), move: 11, drift: {pos: [0.1, 0.05, -0.2], roll: 1}},
  {f: B.switches5 - 5, ...orb(SWITCH, 2.5, 20, 4, 36, 1, [0, 0.05, 0]), move: 10, drift: {pos: [0.06, 0, -0.1], roll: -1}},
  {f: B.few - 3, ...FA('crewA', CA_CAB, {X: 540, Y: 830, R: 190, fov: 38, az: 16, el: 2, roll: -1}), move: 10, drift: {pos: [0.05, 0, -0.1], roll: 1}},
  // ---- FIELD: the ping, the missile ----
  {f: B.each - 10, ...orb(TRL_C, 11, 10, 4, 50, 1), move: 11, drift: {pos: [0.3, 0.1, -0.3], roll: -1, orbit: 14}},
  {f: B.exactly - 4, ...FA('dani', D_TRL, {X: 520, Y: 810, R: 210, fov: 38, az: 8, el: 2, roll: -1}), move: 10, drift: {pos: [0.05, 0, -0.1], roll: 1}},
  {f: B.stay - 5, ...low([3, 4, -4], 17, -18, 54, -1), move: 10, drift: {pos: [0.2, 0.1, -0.3], roll: 1}},
  {f: B.anti + 14, ...FA('crewman', CM_TRL, {X: 540, Y: 810, R: 200, fov: 38, az: -10, el: 2, roll: 1}), move: 10, drift: {pos: [0.05, 0, -0.1], roll: -1}},
  // ---- ROAD ----
  {f: B.first - 8, ...orb(RD(-9, 1.5, 0.3), 17, -8, 4, 50, 1), move: 10, drift: {pos: [0.4, 0.1, -0.4], roll: -1}},
  {f: B.keeps - 5, ...orb(convoyPos(1, B.keeps + 30), 10, 28, 6, 46, -1, [0, 1.4, 0]), move: 10, drift: {pos: [0.2, 0, -0.3], roll: 1}},
  {f: B.pack - 4, ...orb(RD(-6.2, 1.1, 2.4), 6.5, -14, 4, 44, 1), move: 10, drift: {pos: [0.15, 0, -0.2], roll: -1}},
  {f: B.drive - 5, ...FA('driver', [convoyPos(0, 1020)[0] + 1.1, 1.15, 1.55], {X: 540, Y: 820, R: 190, fov: 38, az: -20, el: 3, roll: -1}, 0.55), move: 10, drift: {pos: [0.05, 0, -0.1], roll: 1}},
  {f: B.another - 4, ...FA('crewman', RD(-12.0, 0, 2.8), {X: 540, Y: 820, R: 200, fov: 38, az: -16, el: 2, roll: 1}), move: 10, drift: {pos: [0.05, 0, -0.1], roll: -1}},
  {f: B.are + 2, ...orb(RD(-14.2, 1.5, 1.5), 9.5, -4, 3, 46, -1, [0.4, 0.2, 0]), move: 10, drift: {pos: [0.1, 0.03, -0.15], roll: 1}},
  // ---- FIELD (night) ----
  {f: B.wait - 8, ...FA('crewman', CM_N, {X: 540, Y: 820, R: 200, fov: 38, az: 12, el: 2, roll: 1}), move: 10, drift: {pos: [0.05, 0, -0.1], roll: -1}},
  {f: B.shoot + 8, ...FA('dani', D_N, {X: 600, Y: 830, R: 200, fov: 38, az: -20, el: 2, roll: -1}), move: 10, drift: {pos: [0.05, 0, -0.1], roll: 1}},
  // ---- CABIN: long waves ----
  {f: B.his11 - 8, ...orb(CAB(-0.2, 1.6, -1.8), 4.4, 8, 3, 46, 1), move: 10, drift: {pos: [0.15, 0, -0.3], roll: -1}},
  {f: B.uses - 6, ...orb(SCREEN_W, 2.6, -10, 2, 38, -1, [0, 0, 0]), move: 10, drift: {pos: [0.1, 0, -0.2], roll: 1, orbit: 8}},
  {f: B.stealth11 + 4, ...FA('dani', D_SCR, {X: 520, Y: 830, R: 200, fov: 38, az: 14, el: 2, roll: -1}), move: 10, drift: {pos: [0.05, 0, -0.1], roll: 1}},
  // ---- NIGHT: the jet crosses, the shot ----
  {f: B.on12 - 6, ...low(jetNow(B.on12 + 30), 30, 6, 52, 1), move: 8, drift: {pos: [0.3, 0.1, -0.3], roll: -1}},
  {f: B.jet12 - 3, ...low(jetNow(B.crosses + 40), 19, -14, 50, -1), move: 10, drift: {pos: [0.2, 0.1, -0.3], roll: 1}},
  {f: B.dani13 - 2, ...FA('dani', D_WIN, {X: 460, Y: 820, R: 200, fov: 38, az: 18, el: 2, roll: -1}), move: 10, drift: {pos: [0.05, 0, -0.1], roll: 1}},
  {f: B.targeting - 3, ...orb([FT[0], 4.1, FT[2] + 0.5], 8.5, -24, 10, 48, 1), move: 10, drift: {pos: [0.2, 0.1, -0.3], roll: -1}},
  {f: B.fires - 4, ...orb([LAUNCH[0] + 0.5, 2.2, LAUNCH[2]], 9.5, 22, 8, 48, -1), move: 10, drift: {pos: [0.2, 0.1, -0.3], roll: 1}},
  {f: B.f117b - 4, ...low(mid(JH, [2, 7, -8]), 24, 8, 54, 1), move: 10, drift: {pos: [0.2, 0.2, -0.3], roll: -1}},
  {f: B.then14, cut: true, ...orb([6.6, 1.3, 1.4], 8.0, 14, 4, 46, -1), move: 0, drift: {pos: [0.2, 0.05, -0.3], roll: 1}},
  {f: B.packs - 4, ...orb([8.0, 1.5, 0.2], 9.5, -26, 8, 48, 1), move: 11, drift: {pos: [0.3, 0.1, -0.3], roll: -1}},
  {f: B.joker - 4, ...FA('crewman', [0.9, 0, 1.4], {X: 450, Y: 820, R: 210, fov: 38, az: 12, el: 2, roll: 1}), move: 10, drift: {pos: [0.04, 0, -0.1], roll: -1}},
  // ---- ROAD again: 78 days ----
  {f: B.campaign - 10, ...orb(convoyPos(1, B.campaign + 40), 12, 8, 4, 48, -1, [0, 1.4, 0]), move: 11, drift: {pos: [0.4, 0.1, -0.3], roll: 1}},
  {f: B.d78 - 4, ...orb(convoyPos(0, B.d78 + 40), 8, 12, 4, 44, 1, [0, 1.4, 0]), move: 10, drift: {pos: [0.1, 0.03, -0.15], roll: -1}},
  {f: B.his16 + 2, ...orb(convoyPos(2, B.his16 + 40), 8.5, -26, 8, 46, -1, [0, 1.6, 0]), move: 10, drift: {pos: [0.2, 0.05, -0.2], roll: 1}},
  // ---- "You see,": the red ring on the old screen, then the x-ray dive to the jet ----
  {f: B.you17 - 14, ...orb(SCREEN_W, 3.0, 8, 2, 40, 1), move: 11, drift: {pos: [0.08, 0, -0.15], roll: -1}},
  {f: B.stealth17 - 1, ...orb(JD, 10, 16, -6, 50, -1, [0, 0.1, 0]), move: 9, drift: {pos: [0.3, 0.1, -0.4], roll: 1, orbit: 18}},
  {f: B.flat - 6, ...orb(JD, 8.5, -30, 22, 42, 1, [0, 0.4, 0]), move: 10, drift: {pos: [0.2, 0.05, -0.2], roll: -1, orbit: 18}},
  {f: B.bounce - 6, ...orb(mid(JD, DISH_TOP), 24, 22, -4, 50, -1), move: 10, drift: {pos: [0.2, 0.1, -0.3], roll: 1}},
  // ---- ANALOGY: the mirror and the flashlight ----
  {f: B.like18 - 6, ...orb(AN(-0.8, 1.0, 1.2), 3.6, -70, 6, 56, 1), move: 10, drift: {pos: [0.25, 0.05, -0.3], roll: -1, orbit: 16}},
  {f: B.mirror + 12, ...orb(AN(-0.3, 1.0, 1.4), 3.4, -75, 8, 56, 1), move: 10, drift: {pos: [0.05, 0, -0.1], roll: -1}},
  // ---- NIGHT: short waves, long waves ----
  {f: B.that19 - 6, ...orb(JD, 14, -18, 4, 46, -1, [0, 0.4, 0]), move: 10, trk: undefined, drift: {pos: [0.2, 0.1, -0.3], roll: 1}},
  {f: B.short19 + 4, ...orb(JD, 8, 24, 18, 40, 1, [0, 0.4, 0]), move: 10, drift: {pos: [0.2, 0.05, -0.2], roll: -1, orbit: 16}},
  {f: B.long20 - 6, ...orb(mid(JD, DISH_TOP), 26, 28, 2, 52, -1), move: 10, drift: {pos: [0.3, 0.1, -0.3], roll: 1}},
  {f: B.panels20 - 4, ...orb(JD, 11, -26, 4, 44, 1, [0, 0.4, 0]), move: 10, drift: {pos: [0.2, 0, -0.25], roll: -1, orbit: 14}},
  {f: B.wash - 3, ...orb(JD, 15, 30, -6, 46, -1), move: 10, drift: {pos: [0.2, 0.05, -0.25], roll: 1}},
  {f: B.echo - 5, ...orb(mid(JD, DISH_TOP), 22, -30, 6, 50, 1), move: 10, drift: {pos: [0.2, 0.1, -0.3], roll: -1}},
  // ---- CABIN: the lock ----
  {f: B.old21 - 4, ...orb(SCREEN_W, 3.4, 10, 3, 40, -1), move: 10, drift: {pos: [0.1, 0, -0.2], roll: 1}},
  {f: B.then21 - 4, ...FA('dani', D_SW, {X: 540, Y: 830, R: 200, fov: 38, az: -14, el: 2, roll: 1}), move: 10, drift: {pos: [0.05, 0, -0.1], roll: -1}},
  {f: B.locks - 4, ...orb(SCREEN_W, 2.5, -8, 2, 36, -1), move: 10, drift: {pos: [0.06, 0, -0.12], roll: 1}},
  // ---- NIGHT: the ending ----
  {f: B.invisible22 - 6, ...low([4, 9, -10], 24, -12, 52, 1), move: 11, drift: {pos: [0.3, 0.2, -0.4], roll: -1}},
  {f: B.dark - 8, ...low([0, 6, -6], 20, 18, 52, -1), move: 10, drift: {pos: [0.3, 0.1, -0.4], roll: 1}},
  {f: B.old22 - 6, ...FA('dani', D_N, {X: 420, Y: 800, R: 190, fov: 40, az: 6, el: 0, roll: -1}), move: 12, drift: {pos: [0.03, 0.01, -0.06], roll: 0}},
  {f: B.screen22 + 8, ...orb([2.0, 1.55, 0.2], 9.5, 0, 4, 44, 0), move: 14, drift: {pos: [0.04, 0.01, -0.12], roll: 0, orbit: 3}},
];
const MV: number[] = [];
function keysFrom(shots: Shot[], end: number): CamKey[] {
  const K: CamKey[] = [];
  let prevLook: V3 | null = null;
  shots.forEach((s, i) => {
    const next = shots[i + 1], nf = next ? next.f : end;
    // a big pan takes longer: 13 frames for a small one, up to 28 for a swing across the set (never into the next shot's start)
    const dist = Math.hypot(s.look[0] - s.pos[0], s.look[1] - s.pos[1], s.look[2] - s.pos[2]) || 1;
    const pan = prevLook ? Math.hypot(s.look[0] - prevLook[0], s.look[1] - prevLook[1], s.look[2] - prevLook[2]) / dist : 0;
    const mv = Math.min(Math.max(13, Math.round(13 + 10 * Math.min(1.5, pan))), Math.max(13, nf - s.f - 16));
    prevLook = s.look; MV[i] = s.cut ? 0 : mv;
    const arrive = s.f + (s.cut ? 0 : mv);
    if (s.cut) K.push({f: s.f, pos: s.pos, look: s.look, fov: s.fov, roll: (s.roll ?? 0) * 0.4, cut: true});
    else K.push({f: arrive, pos: s.pos, look: s.look, fov: s.fov, roll: (s.roll ?? 0) * 0.4, ease: s.ease ?? 'outHard'});
    const d = s.drift ?? {};
    const dEnd = next?.cut ? nf - 1 : nf;
    const from = s.cut ? s.f : arrive;
    if (dEnd > from) {
      const orbit = d.orbit ?? (i % 2 ? 1 : -1) * Math.min(12, 0.22 * (dEnd - from));
      K.push({f: dEnd, pos: add3(orbitAbout(s.pos, s.look, orbit), d.pos ?? [0, 0, 0]), look: add3(s.look, d.look ?? [0, 0, 0]), fov: s.fov + (d.fov ?? -1.5), roll: ((s.roll ?? 0) + (d.roll ?? 0)) * 0.4, ease: 'smooth'});
    }
  });
  return K;
}
/** every camera key stays inside its set: the cabin and the kid's room are rooms; the field keeps a ground floor */
const inside = (k: CamKey): CamKey => {
  const cl = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
  if (k.look[0] < -450) return {...k, pos: [cl(k.pos[0], AN(-3.6, 0, 0)[0], AN(3.6, 0, 0)[0]), cl(k.pos[1], 0.4, 3.0), cl(k.pos[2], -2.6, 3.6)]};
  if (k.look[0] < -150) return {...k, pos: [cl(k.pos[0], CAB_X - 3.3, CAB_X + 3.3), cl(k.pos[1], 0.4, 2.9), cl(k.pos[2], -1.6, 2.2)]};
  return {...k, pos: [k.pos[0], Math.max(0.4, k.pos[1]), k.pos[2]]};
};
const KEYS = keysFrom(SHOTS, DURATION).map(inside);
KEYS.forEach((k, i) => { if (i && k.f < KEYS[i - 1].f) throw new Error(`camera keys out of order at frame ${k.f} (a shot starts before the previous move lands)`); });
const KICKS = [{f: B.fires, a: 0.7}, {f: HIT_F, a: 1.0}, {f: CRASH_F, a: 0.9}];
const SHOT_F = SHOTS.map((s) => s.f);
export function camAt(f: number): Cam {
  const base = camFromKeys(KEYS, f, {kicks: KICKS, creep: 0});
  const i = SHOT_F.reduce((acc, sf, k) => (f >= sf ? k : acc), 0);
  let cam: Cam = base;
  // a tracking shot follows its object; the follow fades out as the next shot's move lands (never a one-frame jump)
  for (const k of [i - 1, i]) {
    const sk = SHOTS[k]; if (k < 0 || !sk?.trk) continue;
    const nx = SHOTS[k + 1], mv = MV[k] || 13;
    const w = ramp(f, sk.f, sk.f + mv) * (k === i || !nx ? 1 : 1 - ramp(f, nx.f, nx.f + (MV[k + 1] || 1))), a = sk.trk(sk.f), b = sk.trk(f);
    const dl: V3 = [(b[0] - a[0]) * w * 0.6, (b[1] - a[1]) * w * 0.6, (b[2] - a[2]) * w * 0.6];
    cam = {...cam, pos: add3(cam.pos, dl), look: add3(cam.look, dl)};
  }
  return {...cam, flash: f >= HIT_F && f < HIT_F + 3 ? [0.9, 0.55, 0.2][f - HIT_F] : 0};
}

// ---------- sections, light ----------
type Section = 'field' | 'cabin' | 'road' | 'room';
const sectionAt = (f: number): Section => { const x = camAt(f).look[0]; return x < -450 ? 'room' : x < -150 ? 'cabin' : x > 150 ? 'road' : 'field'; };
const lightFor = (f: number, sec: Section): Light => (sec === 'cabin' ? LIGHTS.interior : sec === 'room' ? LIGHTS.interior : sec === 'road' ? LIGHTS.golden : f >= NIGHT0 ? LIGHTS.night : LIGHTS.day);

// ---------- world animation ----------
let W: World | null = null;
const show = (m: THREE.Object3D, on: boolean) => { m.visible = on; };
const tmpQ = new THREE.Quaternion(), X_AXIS = new THREE.Vector3(1, 0, 0), Y_AXIS = new THREE.Vector3(0, 1, 0), Z_AXIS = new THREE.Vector3(0, 0, 1);
const orient = (o: THREE.Object3D, dir: V3, axis: THREE.Vector3) => { tmpQ.setFromUnitVectors(axis, new THREE.Vector3(...dir).normalize()); o.quaternion.copy(tmpQ); };
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];

/** the green radar screen: sweep, blips, a long wave, the lock */
type CrtMode = 'off' | 'idle' | 'blip' | 'wave' | 'lock';
function drawCrt(g: CanvasRenderingContext2D, f: number, mode: CrtMode, blipK = 1) {
  g.fillStyle = mode === 'off' ? '#021208' : '#031a0a'; g.fillRect(0, 0, 256, 256);
  if (mode === 'off') { g.fillStyle = 'rgba(80,255,120,.08)'; g.beginPath(); g.arc(128, 128, 90, 0, 7); g.fill(); return; }
  g.strokeStyle = 'rgba(80,255,120,.35)'; g.lineWidth = 2;
  for (const r of [40, 80, 120]) { g.beginPath(); g.arc(128, 128, r, 0, 7); g.stroke(); }
  g.beginPath(); g.moveTo(8, 128); g.lineTo(248, 128); g.moveTo(128, 8); g.lineTo(128, 248); g.stroke();
  const a = f * 0.09;
  for (let k = 0; k < 14; k++) { g.strokeStyle = `rgba(110,255,140,${0.5 * (1 - k / 14)})`; g.lineWidth = 4; g.beginPath(); g.moveTo(128, 128); g.lineTo(128 + Math.cos(a - k * 0.06) * 120, 128 + Math.sin(a - k * 0.06) * 120); g.stroke(); }
  if (mode === 'wave') {
    g.strokeStyle = '#c8ffd0'; g.lineWidth = 9; g.beginPath();
    for (let x = 0; x <= 256; x += 4) { const y = 128 + 62 * Math.sin((x + f * 5) * 0.045); if (x) g.lineTo(x, y); else g.moveTo(x, y); }
    g.stroke();
  }
  if (mode === 'blip' || mode === 'lock') {
    const bx = mode === 'lock' ? 168 : 150 + 8 * Math.sin(f * 0.07), by = mode === 'lock' ? 96 : 92, big = (mode === 'lock' ? 11 : 6) * blipK;
    g.fillStyle = mode === 'lock' ? '#e8ffe8' : '#b8ffc0'; g.beginPath(); g.arc(bx, by, big + 2 * Math.sin(f * 0.5), 0, 7); g.fill();
    if (mode === 'lock') { g.strokeStyle = '#e8ffe8'; g.lineWidth = 4; g.strokeRect(bx - 26, by - 26, 52, 52); }
  }
}
const crtMode = (f: number): CrtMode => {
  if (f < 36) return 'idle';
  if (f < B.his - 8) return 'blip';
  if (f < B.switches5 + 2) return 'off';
  if (f < B.then5 + 2) return 'idle';
  if (f < B.his11) return 'off';
  if (f < 1366) return 'wave';
  if (f >= B.locks - 4) return 'lock';
  if (f >= B.old21 - 4) return 'blip';
  return f >= B.you17 - 14 && f < 1914 ? 'blip' : 'idle';
};
const leverOn = (f: number) => (f >= B.switches5 + 1 && f < B.then5 + 4) || (f >= B.then21 + 4);

function ringGeo(center: THREE.Vector3, cam: Cam, rx: number, ry: number, p: number) {
  const fwd = new THREE.Vector3(cam.pos[0] - center.x, cam.pos[1] - center.y, cam.pos[2] - center.z).normalize();
  const right = new THREE.Vector3(0, 1, 0).cross(fwd).normalize(), up = fwd.clone().cross(right).normalize();
  const pts: THREE.Vector3[] = [], n = 48, a0 = 2.2, span = Math.PI * 2 * 1.06 * Math.max(0.02, p);
  for (let i = 0; i <= n; i++) {
    const a = a0 + span * (i / n), wv = 1 + 0.05 * Math.sin(a * 3 + 1) + 0.06 * (i / n);
    pts.push(center.clone().addScaledVector(right, Math.cos(a) * rx * wv).addScaledVector(up, Math.sin(a) * ry * wv).addScaledVector(fwd, 0.3));
  }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 64, 0.032, 6, false);
}

const flap = (g: THREE.Group, t: number, amp = 0.9) => { const l = g.getObjectByName('wl'), r = g.getObjectByName('wr'); if (l) l.rotation.x = amp * Math.sin(t); if (r) r.rotation.x = -amp * Math.sin(t); };
const mirrorPhi = (f: number) => lerp(45, 20, E.smooth(ramp(f, B.tilting + 2, B.mirror + 24))) * (Math.PI / 180);

function updateWorld(f: number) {
  const w = W as World, cam = camAt(f), camV = new THREE.Vector3(...cam.pos), sec = sectionAt(f);
  const night = f >= NIGHT0, fieldNight = sec === 'field' && night;
  // ---- sky extras ----
  w.stars.forEach((s, i) => { s.visible = fieldNight; s.scale.setScalar(0.8 + 0.3 * Math.sin(f * 0.07 + i * 1.9)); });
  w.moon.visible = fieldNight; w.clouds.forEach((m, i) => { m.visible = !night || sec !== 'field'; m.position.x = (m.userData.base as THREE.Vector3).x + ((f * 0.05 * (1 + i * 0.1)) % 60) - 30; });
  w.glowPlane.visible = fieldNight; w.glowLight.intensity = fieldNight ? 1.8 + 0.3 * Math.sin(f * 0.2) : 0;
  (w.glowPlane.material as THREE.MeshBasicMaterial).opacity = 0.55 + 0.15 * Math.sin(f * 0.17); w.glowPlane.lookAt(camV);
  w.grassTufts.forEach((m, i) => { const b = m.userData.base as THREE.Vector3; m.rotation.z = 0.18 * Math.sin(f * 0.07 + i * 1.3); m.position.x = b.x + 0.04 * Math.sin(f * 0.07 + i); });
  w.bombs.forEach((m, i) => { const on = f >= B.nato + i * 8 && f < B.f117 + 10 && Math.sin(f * 0.8 + i * 3) > -0.2 && sec === 'field'; m.visible = on; m.scale.setScalar(0.6 + 0.5 * Math.abs(Math.sin(f * 0.5 + i))); });
  // ---- cabin ----
  const mode = crtMode(f); drawCrt(w.crt.g, f, mode, 1 + 0.3 * Math.sin(f * 0.2)); w.crt.tex.needsUpdate = true;
  if (sec === 'field') { drawCrt(w.crt2.g, f, f >= B.targeting ? 'blip' : 'idle'); w.crt2.tex.needsUpdate = true; }
  w.clockMin.rotation.z = -f * 0.05; w.clockHour.rotation.z = -f * 0.004;
  w.cable.rotation.z = 0.28 * Math.sin(f * 0.09) + 0.06 * Math.sin(f * 0.27); w.cable.rotation.x = 0.1 * Math.sin(f * 0.07);
  w.headline.rotation.z = 0.012 * Math.sin(f * 0.05); w.tagCab.rotation.z = 0.12 + 0.03 * Math.sin(f * 0.08);
  w.leds.forEach((l, i) => { const on = Math.sin(f * (0.13 + 0.03 * i) + i * 2.1) > -0.2; (l.material as THREE.MeshToonMaterial).emissiveIntensity = on ? 1.1 : 0.1; });
  w.steam.forEach((s, i) => { const ph = ((f * 0.9 + i * 31) % 80) / 80, b = Math.floor(i / 2); s.position.y = 1.1 + ph * 0.5; s.position.x = (b ? 1.2 : 0.9) + 0.04 * Math.sin(f * 0.2 + i); s.scale.setScalar(0.6 + ph); (s.material as THREE.MeshToonMaterial).opacity = 0.5 * (1 - ph); });
  const lv = leverOn(f), flick = (f >= B.his + 6 && f < B.his + 18 ? 0.35 * Math.sin(ramp(f, B.his + 6, B.his + 18) * Math.PI) : 0);
  const lt = lv ? 0.75 : -0.75 + flick, arm = w.lever.getObjectByName('arm') as THREE.Object3D;
  arm.rotation.z = lerp(arm.rotation.z || -0.75, lt, 0.45); w.switchSign.material = lv ? w.swOn : w.swOff;
  // ---- the ONE red ring on the old green screen at "You see," ----
  const rOn = f >= B.you17 + 1 && f < B.you17 + 28;
  show(w.ring, rOn);
  if (rOn) {
    const p = clamp((f - (B.you17 + 1)) / 9), fade = 1 - ramp(f, B.you17 + 20, B.you17 + 28);
    w.ring.geometry.dispose(); w.ring.geometry = ringGeo(new THREE.Vector3(SCREEN[0], SCREEN[1], SCREEN[2]), cam, SCREEN_R * 1.42, SCREEN_R * 1.42, p);
    (w.ring.material as THREE.MeshBasicMaterial).opacity = fade;
  }
  // ---- field: crows, tarp, rusty rocket, trucks, dish ----
  const scat = ramp(f, B.flies - 2, B.flies + 70);
  w.crows.forEach((g, i) => {
    const perch: V3 = [-9 + i * 2.7, 1.25, -9.2], showC = sec === 'field' && !night;
    g.visible = showC; if (!showC) return;
    if (scat <= 0) { g.position.set(perch[0], perch[1] + 0.02 * Math.abs(Math.sin(f * 0.12 + i)), perch[2]); g.rotation.set(0, 0.5 * Math.sin(f * 0.03 + i), 0); flap(g, 0, 0); }
    else {
      const ph = f * 0.05 + i * 1.7, r = 6 + i * 1.3, circ: V3 = [perch[0] * 0.6 + Math.cos(ph) * r, 9 + i * 0.7 + Math.sin(ph * 0.7) * 1.2, -16 + Math.sin(ph) * r * 0.5];
      const u = E.smooth(scat); g.position.set(...lerp3(perch, circ, u)); g.rotation.set(0, -ph + 1.2 + (u < 1 ? 0 : 0), 0.15 * Math.sin(f * 0.1)); flap(g, f * 0.55 + i, 0.9);
    }
  });
  const tarpOff = ramp(f, B.dani13 - 14, B.dani13 + 10);
  w.tarp.visible = tarpOff < 1; w.tarp.position.set(LAUNCH[0], 3.4 * E.in(tarpOff), LAUNCH[2]); w.tarp.rotation.set(0.5 * tarpOff, 0, 0.4 * tarpOff); w.tarp.scale.setScalar(Math.max(0.01, 1 - 0.3 * tarpOff));
  (w.boomRails.userData.missiles as THREE.Group[]).forEach((m) => { m.visible = f < LAUNCH_F + 2; });
  const tap = f >= B.any + 6 && f < B.any + 40 ? Math.sin((f - B.any - 6) * 0.9) * Math.exp(-(f - B.any - 6) * 0.07) : 0;
  w.rustyRocket.rotation.z = 0.03 * tap + 0.01 * Math.sin(f * 0.1); w.rustyRocket.position.y = 0.01 * Math.abs(tap);
  const tm = truckMovAt(f); w.truckMov.visible = sec === 'field' && !night; w.truckMov.position.set(...tm);
  w.dust.forEach((m, i) => { const age = ((f * 0.6 + i * 9) % 90), on = w.truckMov.visible; m.visible = on; m.position.set(tm[0] - 2.4 - age * 0.05, 0.4 + age * 0.012, tm[2] + 0.2 * Math.sin(i * 2)); m.scale.setScalar(0.5 + age * 0.018); (m.material as THREE.MeshToonMaterial).opacity = 0.55 * (1 - age / 90); });
  const park = ramp(f, B.moves - 14, B.moves + 36); w.truckPark.position.set(9.5 + 14 * E.in(park), 0, -4.2 + 1.5 * park);
  // the dish: turns idly, snaps toward the sky when the targeting radar goes on
  const lock = ramp(f, B.targeting, B.targeting + 14);
  w.dishYaw.rotation.set(0, 0.5 * Math.sin(f * 0.03) + lock * (f * 0.18 % 6.28) * 0.0 + lock * 0.5 * Math.sin(f * 0.5), 0);
  w.dishYaw.rotation.x = -0.35 - 0.35 * lock; w.tagField.rotation.z = 0.04 * Math.sin(f * 0.09);
  // ping rings: three pulses spread from the trailer's roof on "Each pulse tells the enemy"
  w.pingRings.forEach((m, i) => { const t0 = B.each + i * 18, t = (f - t0) / 44, on = t >= 0 && t < 1 && sec === 'field'; m.visible = on; if (on) { m.position.set(FT[0], 2.9, FT[2]); m.scale.setScalar(0.6 + t * 15); (m.material as THREE.MeshBasicMaterial).opacity = 0.75 * (1 - t); } });
  // ---- the jet, rockets, smoke, flames, the blast ----
  const smokeOn = new Set<number>();
  const puff = (idx: number, p: V3, s: number, op: number, tint = '#d8d8e0') => { const m = w.smoke[idx]; smokeOn.add(idx); m.visible = op > 0.02; m.position.set(...p); m.scale.setScalar(Math.max(0.01, s)); const mm = m.material as THREE.MeshToonMaterial; mm.opacity = clamp(op); mm.color.set(tint); };
  const jet = w.jet, jv = jetVisible(f) && (sec === 'field');
  const jp = jetNow(f), jp2 = jetNow(f + 2);
  const fallingIn = f >= FALL0, brk = f >= HIT_F && f < HIT_F + 80, brokenT = (f - HIT_F) / 30;
  show(jet, jv && !(f >= HIT_F + 75 && f < 1850));
  if (jv) {
    jet.position.set(...jp);
    jet.scale.setScalar(f >= 1850 && f < 2307 ? 1.5 : 1);
    if (f >= 1850 && f < 2307) { jet.rotation.set(0.08 * Math.sin(f * 0.03), (f - B.you17) * 0.012, 0.1 * Math.sin(f * 0.04)); }
    else { jet.lookAt(jp[0] + (jp2[0] - jp[0]) * 10 + 0.001, jp[1] + (jp2[1] - jp[1]) * 10, jp[2] + (jp2[2] - jp[2]) * 10 + 0.001); jet.rotateZ((brk ? brokenT * 5 : 0) + (fallingIn ? (f - FALL0) * 0.06 : 0) + 0.12 * Math.sin(f * 0.03)); }
  }
  w.rockets.forEach((r, k) => {
    const t0 = LAUNCH_F + k * 4, t = ramp(f, t0, HIT_F), on = f >= t0 && f < HIT_F + 1 && sec === 'field';
    show(r, on);
    if (on) { const e = E.in(t) * 0.4 + t * 0.6, p = rocketAt(k, e), p2 = rocketAt(k, Math.min(1, e + 0.01)); r.position.set(...p); orient(r, sub(p2, p), X_AXIS); }
    if (f >= t0 && f < HIT_F + 40) for (let j = 0; j < 15; j++) {
      const tt = Math.max(0, E.in(Math.min(1, t)) * 0.4 + Math.min(1, t) * 0.6 - j * 0.022), age = j * 2.2 + (f > HIT_F ? f - HIT_F : 0);
      if (tt <= 0 && j > 0) continue; const p = rocketAt(k, tt); puff(k * 15 + j, [p[0], p[1] + 0.2 * Math.sin(j + f * 0.1), p[2]], 0.7 + age * 0.05, 0.85 - age * 0.018);
    }
  });
  const am = w.antiMissile, amt = clamp((f - AM0) / (AM1 - AM0)), amOn = f >= AM0 && f < AM1 && sec === 'field';
  show(am, amOn);
  if (amOn) { const p = amAt(amt), p2 = amAt(Math.min(1, amt + 0.01)); am.position.set(...p); orient(am, sub(p2, p), X_AXIS); for (let j = 0; j < 22; j++) { const tt = Math.max(0, amt - j * 0.012); const q = amAt(tt); puff(45 + j, q, 0.45 + j * 0.05, 0.8 - j * 0.035); } }
  const burning = (f >= HIT_F + 1 && f < HIT_F + 75) || (f >= FALL0 && f < CRASH_F + 70);
  if (sec === 'field' && ((f >= HIT_F && f < HIT_F + 75) || (f >= FALL0))) for (let j = 0; j < 14; j++) { const q = f >= FALL0 ? jetNow(f - j * 2) : jetNow(f - j * 2); puff(30 + j, [q[0], q[1] - 0.3, q[2]], 1.2 + j * 0.1, 0.8 * (1 - j / 14), '#585866'); }
  w.smoke.forEach((m, i) => { if (!smokeOn.has(i)) m.visible = false; });
  w.flames.forEach((m, i) => {
    const crashed = f >= CRASH_F;
    if (burning && !crashed && sec === 'field') { const a = f * 0.4 + i * 1.7; show(m, true); m.position.set(jp[0] + Math.sin(a) * 1.4, jp[1] + Math.abs(Math.sin(a * 0.7 + i)) * 1.4 - 0.2, jp[2] + Math.cos(a) * 0.8); m.scale.setScalar(0.9 + 0.5 * Math.sin(a * 1.3)); }
    else if (crashed && i < 14 && sec === 'field') { const a = f * 0.35 + i; show(m, true); m.position.set(FALL_END[0] + (i - 7) * 0.5, 0.3 + Math.abs(Math.sin(a)) * 1.4, FALL_END[2] + Math.sin(i * 2) * 0.8); m.scale.setScalar(1.0 + 0.5 * Math.sin(a)); }
    else show(m, false);
  });
  const bt = f - HIT_F, bt2 = f - CRASH_F;
  show(w.blast, sec === 'field' && ((bt >= 0 && bt < 16) || (bt2 >= 0 && bt2 < 22)));
  if (w.blast.visible) { const cc = bt >= 0 && bt < 16 ? JH : FALL_END, a = bt >= 0 && bt < 16 ? bt : bt2; w.blast.position.set(...cc); w.blast.scale.setScalar(0.4 + a * (bt >= 0 && bt < 16 ? 0.12 : 0.25)); w.blast.rotation.y = a * 0.2; }
  // the pilot's parachute opens after the hit
  const cp = f >= HIT_F + 12 && f < HIT_F + 75 && sec === 'field';
  show(w.chute, cp);
  if (cp) { const p = PILOT_P(f), op = ramp(f, HIT_F + 12, HIT_F + 26); w.chute.position.set(p[0], p[1] - 0.2, p[2]); w.chute.scale.setScalar(Math.max(0.01, op * 0.8)); w.chute.lookAt(camV.x, w.chute.position.y, camV.z); w.chute.rotation.z = 0.05 * Math.sin(f * 0.09); }
  // the crewman's cap falls
  const ct = (f - CAP_F) / 22, capOn = f >= CAP_F && f < CAP_F + 80 && sec === 'field';
  show(w.cap, capOn);
  if (capOn) { const y = Math.max(0.05, 1.75 - 1.75 * ct * ct * 1.2); w.cap.position.set(0.9 + 0.3 * Math.min(1, ct), y, 1.5); w.cap.rotation.set(0.3 * ct, 0, 0.5 * Math.min(1, ct) + 0.8 * (1 - Math.min(1, ct)) * Math.sin(ct * 6)); }
  // ---- radar waves: thin (short waves), fat (long waves), echoes ----
  const WN = w.thin.length, src: V3 = [DISH_TOP[0], DISH_TOP[1], DISH_TOP[2]], t0 = B.flat - 12, t1 = B.long20 - 2;
  w.thin.forEach((m, i) => {
    const on = sec === 'field' && f >= t0 && f < t1 && !(f > B.bounce + 40 && f < B.that19 - 8);
    if (!on) { m.visible = false; return; }
    const r1 = Math.sin(i * 12.9898) * 0.5 + 0.5, r2 = Math.sin(i * 78.233) * 0.5 + 0.5, r3 = Math.sin(i * 39.346) * 0.5 + 0.5, ph = (((f - t0) / 44 + i / WN) % 1 + 1) % 1;
    const hit: V3 = [JD[0] + (r1 - 0.5) * 6, JD[1] + 0.4, JD[2] + (r2 - 0.5) * 4.5];
    const away: V3 = [hit[0] + (r1 < 0.5 ? -1 : 1) * (10 + r2 * 9), hit[1] + 4 + r3 * 8, hit[2] - 8 - r1 * 6];
    const p = ph < 0.5 ? lerp3(src, hit, ph * 2) : lerp3(hit, away, (ph - 0.5) * 2), d = ph < 0.5 ? sub(hit, src) : sub(away, hit);
    m.visible = true; m.position.set(...p); orient(m, d, Y_AXIS); m.scale.setScalar(1.3 * (1 - 0.5 * ramp(ph, 0.5, 1)));
  });
  w.fat.forEach((m, i) => {
    const on = sec === 'field' && f >= B.long20 - 4 && f < B.old21 - 6;
    if (!on) { m.visible = false; return; }
    const ph = (((f - B.long20) / 64 + i / w.fat.length) % 1 + 1) % 1, d = sub(JD, src), p = lerp3(src, [JD[0] + d[0] * 0.4, JD[1] + d[1] * 0.4, JD[2] + d[2] * 0.4], ph);
    m.visible = true; m.position.set(...p); orient(m, d, Z_AXIS); m.scale.setScalar(0.4 + ph * 1.0);
  });
  w.echo.forEach((m, i) => {
    const on = sec === 'field' && f >= B.echo - 6 && f < B.old21 - 6;
    if (!on) { m.visible = false; return; }
    const ph = (((f - B.echo) / 38 + i / w.echo.length) % 1 + 1) % 1, d = sub(src, JD);
    m.visible = true; m.position.set(...lerp3(JD, src, ph)); orient(m, d, Z_AXIS); m.scale.setScalar(2.0 - ph * 1.3);
  });
  // ---- road: convoy, wheels, dust, birds, crates, calendar ----
  const mv = moving(f) ? 1 : 0;
  w.convoy.forEach((g, i) => { const p = convoyPos(i, f); g.position.set(p[0], 0.02 * mv * Math.sin(f * 0.6 + i * 2), p[2]); g.rotation.z = 0.004 * mv * Math.sin(f * 0.5 + i); });
  w.roadDust.forEach((m, i) => { const p = convoyPos(i % 4, f), age = (f * 0.7 + i * 7) % 56, on = sec === 'road' && (mv === 1 || (f > 1010 && f < 1150)); m.visible = on; m.position.set(p[0] - 2.8 - age * 0.06, 0.5 + age * 0.02, 0.3 + 1.6 + 0.4 * Math.sin(i)); m.scale.setScalar(0.5 + age * 0.03); (m.material as THREE.MeshToonMaterial).opacity = 0.5 * (1 - age / 56); });
  w.birds.forEach((g, i) => { g.visible = sec === 'road'; const u = ((f * 0.012 + i * 0.2) % 1); g.position.set(RD_X - 30 + u * 70, 11 + i * 0.8 + 0.5 * Math.sin(f * 0.1 + i), -20 + i * 2); g.rotation.y = 0; flap(g, f * 0.5 + i, 0.8); });
  const calOn = f >= B.campaign - 6 && f < B.survives + 40, day = Math.max(1, Math.min(78, Math.round(1 + 77 * ramp(f, B.d78 - 2, B.survives))));
  if (sec === 'road') {
    const g = w.cal.g; g.fillStyle = '#f4ecd8'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#b3261e'; g.fillRect(0, 0, 256, 56);
    g.fillStyle = '#ffffff'; g.font = '44px "Lilita One"'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('MARCH', 128, 30);
    g.fillStyle = '#23232b'; g.font = '150px "Lilita One"'; g.fillText(String(calOn ? day : 24), 128, 150); g.font = '36px "Lilita One"'; g.fillText('DAY', 128, 232); w.cal.tex.needsUpdate = true;
  }
  const fl = (f - (B.d78 - 2)) % 7; show(w.calFlip, sec === 'road' && calOn && fl >= 0 && fl < 7); w.calFlip.rotation.x = -Math.PI * 0.95 * clamp(fl / 6);
  w.boxes.forEach((b, i) => {
    if (sec !== 'road') return;
    const pile: V3 = RD(-8.4 + (i % 3) * 0.6, 0.25 + 0.45 * Math.floor(i / 3), 2.9), bed: V3 = [convoyPos(0, f)[0] - 1.6 + (i % 3) * 0.6, 1.75, 0.3];
    const k = i * 22, u = clamp((((f - 940 - k) % 180) + 180) % 180 / 90), tr = u < 1 ? u : 2 - u;
    if (f < B.pack - 6) b.position.set(...pile); else if (f > 1100) b.position.set(...bed); else b.position.set(...lerp3(pile, bed, E.smooth(tr)));
  });
  // ---- analogy room: the mirror tilts, the beam slides past the kid ----
  const phi = mirrorPhi(f); w.mirror.rotation.y = phi;
  const ty = 0.78, tip: V3 = [TORCH[0] + 0.45, ty, TORCH[2]], mp: V3 = [MIRROR[0], ty, MIRROR[2]];
  const n: V3 = [-Math.cos(phi), 0, Math.sin(phi)], dd = [1, 0, 0], dn = dd[0] * n[0] + dd[2] * n[2], r: V3 = [dd[0] - 2 * dn * n[0], 0, dd[2] - 2 * dn * n[2]];
  const L = 7, end2: V3 = [mp[0] + r[0] * L, ty, mp[2] + r[2] * L];
  const beam = (m: THREE.Mesh, a: V3, b: V3) => { const d = sub(b, a), len = Math.hypot(...d); m.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); orient(m, d, Y_AXIS); m.scale.set(1, len, 1); };
  beam(w.beams[0], tip, mp); beam(w.beams[1], mp, end2); w.beams.forEach((m) => { m.visible = sec === 'room'; });
  w.torchGlow.scale.setScalar(1 + 0.1 * Math.sin(f * 0.3)); w.torchGlow.visible = sec === 'room';
  const hitK = Math.abs(phi * 180 / Math.PI - 45) < 4;
  show(w.flashes[0], sec === 'room' && hitK); w.flashes[0].position.set(KIDP[0] + 0.0, 0.8, KIDP[2] - 0.05); w.flashes[0].lookAt(camV);
}

// ---------- actors ----------
const lineup = (f: number): 'a' | 'b' => (f >= 1100 ? 'b' : 'a');
function actors(f: number, sec: Section): Actor[] {
  const out: Actor[] = [];
  if (sec === 'cabin') {
    const hook = f < 130, prog = f >= 400 && f < 760;
    const dp = hook ? D_HOOK : (f >= B.his11 - 12 && f < 1370) || f >= B.then21 - 16 ? D_SCR : D_SW;
    const dEx = at<Pose['expr']>([[0, 'think'], [B.yet, 'smile'], [B.dani4, 'deadpan'], [B.switches5, 'smug'], [B.each - 14, 'deadpan'], [B.his11, 'smile'], [B.stealth11, 'smug'], [B.you17, 'smile'], [B.old21, 'smile'], [B.locks, 'smug']], f);
    out.push(actor('dani', f >= B.then21 - 16 ? D_SW : dp, {expr: dEx, ...arm2('R', [[0, 'hang'], [B.his - 10, 'point'], [B.few, 'hang'], [B.then21 - 2, 'point']], f), armL: 'hip', look: hook ? -0.7 : 0.4,
      lean: hook ? -8 + 3 * ramp(f, B.yet - 8, B.yet + 6) : f >= B.his11 && f < 1366 ? 3 * Math.sin(f * 0.1) : 0}, f, 1));
    const cEx = at<Pose['expr']>([[0, 'smug'], [B.dani4, 'smug'], [B.off - 4, 'deadpan'], [B.his11, 'worried'], [B.old21, 'shock'], [B.then21, 'worried']], f);
    out.push(actor('crewman', CM_CAB, {expr: cEx, ...arm2('R', [[0, 'cross'], [B.off - 8, 'shrug'], [B.off + 16, 'cross']], f), armL: 'cross', look: 0.5, lean: hook ? 3 : 0}, f, 2));
    if (prog || f >= B.then21 - 20) out.push(actor('crewA', CA_CAB, {expr: at<Pose['expr']>([[0, 'bored'], [B.few - 4, 'think'], [B.then21, 'shock']], f),
      ...arm2('R', [[0, 'hang'], [B.few - 6, 'up'], [B.seconds + 12, 'hang']], f), armL: f >= B.few - 6 && f < B.seconds + 20 ? 'hold' : 'hang', look: 0.5, lean: f >= B.few - 4 && f < B.seconds + 12 ? 4 * Math.sin(f * 0.25) : 0}, f, 3));
  } else if (sec === 'field') {
    const nightF = f >= NIGHT0;
    // ---- Dani ----
    let dp: V3 = D_TARP, cp: V3 = CM_ROCK;
    if (f >= 700 && f < NIGHT0) { dp = D_TRL; cp = CM_TRL; }
    if (nightF) { dp = f >= B.dani13 - 14 && f < B.fires + 40 ? D_WIN : D_N; cp = CM_N; }
    const dEx = at<Pose['expr']>([[0, 'smile'], [B.commander, 'smile'], [B.dani4, 'deadpan'], [B.each + 20, 'worried'], [B.exactly, 'worried'], [B.stay, 'worried'], [B.wait + 10, 'smile'], [B.shoot + 8, 'smug'], [B.dani13, 'deadpan'], [B.fires, 'angry'], [B.hit, 'grin'],
      [B.joker + 10, 'smug'], [B.goes, 'sly'], [B.invisible22, 'smile'], [B.dark, 'smug']], f);
    out.push(actor('dani', dp, {expr: dEx, ...arm2('R', [[0, 'hang'], [B.commander + 24, 'hold'], [B.battery2 + 20, 'hang'], [B.dani13 + 2, 'point'], [B.fires + 14, 'hang'], [B.goes, 'hip'], [B.dark, 'hang']], f),
      armL: nightF && f >= B.hit && f < B.hit + 40 ? 'up' : 'hip', look: -0.4, lean: f >= B.exactly - 2 && f < B.exactly + 30 ? -5 : 0}, f, 1));
    // ---- the crewman: grins, taps, jokes, scratches his head, covers his ears, drops his cap ----
    const hatless = f >= CAP_F;
    const cEx = at<Pose['expr']>([[0, 'grin'], [B.oldq, 'grin'], [B.ghost3, 'laugh'], [B.dani4, 'deadpan'], [B.stay, 'worried'], [B.wait - 4, 'think'], [B.shoot + 8, 'worried'], [B.jet12, 'shock'], [B.fires, 'shock'], [B.then14, 'worried'], [B.joker, 'deadpan'], [B.goes, 'shock'], [B.invisible22, 'shock'], [B.dark, 'worried']], f);
    const scratch = f >= B.wait - 2 && f < B.shoot + 8 ? 0.5 + 0.5 * Math.sin(f * 0.6) : 0;
    const flap2 = talk(f, B.oldq, B.cute + 8);
    void scratch;
    const crewmanArms: Partial<Pose> = {
      ...arm2('R', [[0, 'hip'], [B.any + 2, 'hold'], [B.oldq - 4, 'point'], [B.cute + 6, 'hip'], [B.wait - 2, 'up'], [B.shoot + 8, 'hip'], [B.jet12 + 4, 'up'], [B.jet12 + 30, 'hang'], [B.fires - 2, 'ear'], [B.fires + 40, 'hang']], f),
      ...arm2('L', [[0, 'hip'], [B.fires - 2, 'ear'], [B.fires + 40, 'hip']], f)};
    out.push(actor(hatless ? 'crewmanH' : 'crewman', cp, {expr: cEx, talk: flap2, ...crewmanArms, look: 0.4, lean: f >= B.ghost3 && f < B.cute ? 5 * Math.sin(f * 0.5) : f >= B.stay + 38 && f < B.stay + 80 ? 9 : 0}, f, 2));
    // ---- the orange crew: stare, chuckle, count, duck, run ----
    const chuckle = f >= B.ghost3 && f < B.cute + 8;
    const duck = f >= B.anti + 8 && f < B.you7 + 30;
    const run = f >= B.then14 + 2 && f < B.moves + 30;
    const rp = (k: number): {p: V3; w: number} => {
      const base: V3 = nightF ? [[-1.3, 0, 1.9], [4.4, 0, 1.4], [6.4, 0, 0.9]][k] as V3 : f >= 700 ? [[3.4, 0, 1.4], [5.6, 0, 1.3], [1.4, 0, 2.1]][k] as V3 : [[-2.6, 0, 1.5], [-1.0, 0, 2.1], [1.8, 0, 1.2]][k] as V3;
      if (!run) return {p: base, w: -1};
      const u = E.smooth(ramp(f, B.then14 + 4 + k * 3, B.moves + 6)), to: V3 = [9.5 + k * 0.7 - 1.5, 0, -2.0 + k * 0.5], p = lerp3(base, to, u);
      return {p, w: u > 0 && u < 1 ? walk(f, 0, 2.6, 0.55, u * Math.hypot(to[0] - base[0], to[2] - base[2])).phase : -1};
    };
    (['crewA', 'crewB', 'crewC'] as const).forEach((id, k) => {
      const r = rp(k), ex = at<Pose['expr']>([[0, 'bored'], [B.decades, 'worried'], [B.oldq, 'neutral'], [B.ghost3, 'laugh'], [B.dani4, 'bored'], [B.each + 20, 'worried'], [B.anti + 6, 'shock'], [B.wait, 'bored'], [B.jet12, 'shock'], [B.fires, 'shock'], [B.hit, 'worried'], [B.then14, 'bored']], f);
      const arms: Partial<Pose> = duck ? {armL: 'up', armR: 'up'} : run ? {armL: 'hold', armR: 'hold'} : f >= B.jet12 && f < B.jet12 + 60 ? {armL: 'hang', armR: 'hang'} : chuckle ? {armR: 'hold', armR2: 'hip', mixR: 0.5 + 0.5 * Math.sin(f * 0.6 + k), armL: 'hip'} : {armL: 'hang', armR: k === 1 ? 'cross' : 'hang'};
      if (f < 112) return;
      out.push(actor(id, r.p, {expr: f >= B.jet12 && f < B.jet12 + 60 ? 'shock' : ex, ...arms, walk: r.w, look: 0.5 - 0.5 * k, lean: duck ? 11 : chuckle ? 6 * Math.sin(f * 0.5 + k) : 0, squash: chuckle ? 0.02 * Math.sin(f * 0.9 + k) : 0}, f, 3 + k));
    });
    // ---- the pilot: small in the cockpit, ejects on the hit ----
    if (f >= 1364 && f < HIT_F + 75) {
      const ej = f >= HIT_F + 4, p: V3 = ej ? PILOT_P(f) : [jetNow(f)[0], jetNow(f)[1] + 0.35, jetNow(f)[2] + 0.5];
      out.push(actor('pilot', p, {expr: ej ? 'shock' : at<Pose['expr']>([[0, 'smug'], [B.jet12, 'smile'], [HIT_F - 20, 'worried']], f), armL: ej ? 'up' : 'hang', armR: ej ? 'up' : 'hang', look: 0.3}, f, 5, {blob: false, s: ej ? 0.7 : 0.4, alpha: ramp(f, 1364, 1380)}));
    }
  } else if (sec === 'road') {
    const visit2 = f >= 1700;
    if (!visit2) {
      // the driver: yawning behind the door of the lead truck
      const tp = convoyPos(0, f), dEx = at<Pose['expr']>([[0, 'bored'], [B.drive - 6, 'bored'], [B.drive + 2, 'shock'], [B.repeat + 4, 'bored']], f);
      out.push(actor('driver', [tp[0] + 1.1, 1.15, 1.55], {expr: dEx, talk: f >= B.drive - 2 && f < B.repeat ? 0.5 + 0.5 * Math.sin(f * 0.25) : 0, armL: 'hang', armR: 'hang', look: -0.3}, f, 6, {s: 0.55, blob: false}));
      // crew haul crates between the pile and the truck bed; the crewman points at the sign
      (['crewA', 'crewB', 'crewC'] as const).forEach((id, k) => {
        const per = 90, s = (f - 940 + k * 22) / per, u = (((s % 2) + 2) % 2), tr = u < 1 ? u : 2 - u, a: V3 = RD(-8.4, 0, 2.9 + 0.3 * k), b: V3 = [convoyPos(0, f)[0] - 2.6, 0, 1.9 + 0.3 * k];
        const pos = f < B.pack - 6 ? lerp3(a, b, 0.5) : lerp3(a, b, E.smooth(tr)), dist = Math.max(0, s) * 5.5, still = f < B.pack - 6;
        out.push(actor(id, pos, {expr: at<Pose['expr']>([[0, 'bored'], [B.company - 14, 'laugh']], f), armL: 'hold', armR: 'hold', walk: still ? -1 : walk(f, 0, 1, 0.55, dist).phase, look: 0.4, lean: f >= B.company - 14 ? 5 * Math.sin(f * 0.5 + k) : 0}, f, 3 + k, {flip: u > 1 && !still}));
      });
      const cEx = at<Pose['expr']>([[0, 'grin'], [B.another, 'smug'], [B.are, 'grin'], [B.company, 'laugh']], f);
      out.push(actor('crewman', RD(-12.0, 0, 2.8), {expr: cEx, talk: talk(f, B.are, B.company + 14), ...arm2('R', [[0, 'hip'], [B.moving9 - 8, 'point']], f), armL: 'hip', look: -0.6, lean: f >= B.company ? 5 * Math.sin(f * 0.5) : 0}, f, 2));
    } else {
      // the crew wave from the trucks as the convoy rolls on
      const on = (id: string, i: number, off: V3, expr: Pose['expr'], seed: number) => { const p = convoyPos(i, f); out.push(actor(id, [p[0] + off[0], off[1], p[2] + off[2]], {expr, armR: 'wave', armR2: 'up', mixR: 0.5 + 0.5 * Math.sin(f * 0.3 + seed), armL: 'hip', look: -0.3, lean: 3 * Math.sin(f * 0.2 + seed)}, f, seed, {blob: false})); };
      on('crewA', 0, [-1.2, 1.5, 0.3], 'grin', 3); on('crewB', 3, [-1.2, 1.5, 0.3], 'smile', 4); on('crewC', 1, [0.5, 2.8, 0.2], 'grin', 5); on('crewman', 2, [-0.6, 2.8, 0.2], 'smug', 2);
    }
  } else {
    // the kid in the mirror room: squints at the beam, shrugs when it misses
    const hitNow = Math.abs(mirrorPhi(f) * 180 / Math.PI - 45) < 4;
    out.push(actor('kid', KIDP, {expr: hitNow ? 'worried' : f >= B.misses ? 'smile' : 'sly', armR: f >= B.eyes - 6 ? 'shrug' : hitNow ? 'up' : 'hang', armL: f >= B.eyes - 6 ? 'shrug' : hitNow ? 'mouth' : 'hang', look: -0.6, lean: hitNow ? -4 : 0}, f, 9));
  }
  return out;
}
const arm2 = (side: 'L' | 'R', tl: [number, Arm][], f: number) => arm(side, tl, f);

// ---------- the Short ----------
const rawActors = (f: number): {acts: Actor[]; hs: Head[]} => {
  if (EASED) easedArms('', 0);
  HEADS = []; WANTED = []; FRAME = f;
  const acts = actors(f, sectionAt(f)); return {acts, hs: HEADS};
};
const easedArms = makeArms(DURATION, (f) => { EASED = false; rawActors(f); EASED = true; return WANTED; });
const baseFade = makeFades(DURATION, camAt, (f) => rawActors(f).hs, captionAt(WORDS));
/** the kit's fade, with good gaps under 45 frames filled in (its 24-frame rest still reads as a flicker to the camera check) */
let fadeCurves: Map<string, Float32Array> | null = null;
const fade = (key: string, f: number): number => {
  if (!fadeCurves) {
    fadeCurves = new Map();
    const keys = new Set<string>();
    for (let g = 0; g < DURATION; g += 15) headKeys(rawActors(g).hs).forEach(([k]) => keys.add(k));
    for (const k of keys) {
      const hide = new Uint8Array(DURATION);
      for (let g = 0; g < DURATION; g++) hide[g] = baseFade(k, g) < 0.5 ? 1 : 0;
      for (let i = 0; i < DURATION;) {
        let j = i; while (j < DURATION && hide[j] === hide[i]) j++;
        if (!hide[i] && j - i < 45 && i > 0 && j < DURATION) hide.fill(1, i, j);
        i = j;
      }
      // a slow 16-frame fade (slope under the flicker check's 0.12/frame), so a short hide is never read as a flicker
      const near = new Float32Array(DURATION).fill(1e6);
      for (let i = 0, d = 1e6; i < DURATION; i++) { d = hide[i] ? 0 : d + 1; near[i] = d; }
      for (let i = DURATION - 1, d = 1e6; i >= 0; i--) { d = hide[i] ? 0 : d + 1; near[i] = Math.min(near[i], d); }
      fadeCurves.set(k, near.map((d) => E.smooth(clamp(d / 16))));
    }
  }
  return fadeCurves.get(key)?.[Math.max(0, Math.min(DURATION - 1, Math.round(f)))] ?? baseFade(key, f);
};
const cast = (f: number): {acts: Actor[]; hs: Head[]} => {
  const {acts, hs} = rawActors(f), al = headKeys(hs).map(([k]) => fade(k, f));
  return {acts: acts.map((a, i) => ({...a, alpha: (a.alpha ?? 1) * al[i]})), hs: hs.filter((_, i) => al[i] >= 0.3)};
};
/** heads on screen at f (world centre + radius): film/scripts/toon_faces.mjs checks captions and edges with it */
export function heads(f: number): Head[] { return cast(f).hs; }
export const DARKRADAR = {
  build: (e: Parameters<typeof buildWorld>[0]) => { W = buildWorld(e); return updateWorld; },
  frame: (f: number): FrameState => {
    const cam = camAt(f), sec = sectionAt(f);
    const shadowAt: V3 = sec === 'cabin' ? CAB(0, 1, -0.5) : sec === 'room' ? AN(0, 1, 1) : sec === 'road' ? RD(-6, 1, 1) : [1, 1, 0];
    return {cam, light: lightFor(f, sec), dof: lensFor(cam), actors: cast(f).acts, shadowAt};
  },
};
void lineup; void MV; void jetT; void LS; void smoothCam; void Z_AXIS; void lerp;
