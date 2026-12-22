// "eniactubes": ENIAC's 17,000 vacuum tubes and the decision to never switch it off.
//
// ACTION TIMELINE (every beat is timed from public/voice/eniactubes.words.json with cue(line, word); actions land 0-3
// frames before their word). Layers: A story action, B face, C body, D reactors, E props/FX, F living background
// (clock, fan, dust in sunbeams, steam, pendant lamp, tube flicker, panel lights), G parallax (dust motes streaming past
// the lens, foreground plank wipe, orbit drifts on every shot).
//  L1 "The most fragile computer ... switched it off." A: a gloved hand reaches for the wall switch and the hazard GUARD
//     stops it on "nobody" | B: tech worried -> gasp (shock, hand to mouth) | D: eckert calm beside him | E: clang kick,
//     banner "NEVER SWITCHED OFF / 17,000 TUBES" on the wall (the hook, readable by 2 s) | camera: push in on tech, macro
//     on the guard, close on the gasp.
//  L2 "ENIAC had about 17,000 glass vacuum tubes..." A: the rack rows light up one after another (sweep) | D: crowd points
//     up | E: brass ENIAC plate macro | camera: pull_back_reveal from the plate to the wide, then crowd faces, bulb macro.
//  L3 "Skeptics laughed ... a chandelier." A: doubter waves at the racks | D: crowd giggles | E: a chandelier drops in over
//     the racks on "chandelier" | camera: push_in on the doubter, wide, low angle up at the chandelier.
//  L4 "Another doubter cackles ... spare bulbs." A: doubter2 lifts the SPARE BULBS crate | D: tech steadies the ladder |
//     camera: orbit around doubter2 and the crate.
//  L5 "Picture one doubter holding a stopwatch..." A: doubter clicks the stopwatch on "ten minutes" | D: eckert calm |
//     F: chalkboard corner, coffee steam, swinging pendant | camera: whip to the corner, push_in.
//  L6 "Bulbs burn out ..." A: the bench bulb POPS on "out" (shards, flash) | D: kid jumps, crowd gasps | camera: follow.
//  L7 "Everyone else shut machines down ... Eckert did the opposite." A: racks dim on "shut"; eckert slides the guard over the
//     switch on "opposite" | D: doubter frowns | camera: foreground_wipe (plank crosses the lens).
//  L8 "So Presper Eckert's team ... never cut the power." A: the DO NOT SWITCH OFF tag is hung on the box | D: tech nods |
//     camera: push_in.
//  L9 "Not at night ... dim and orange." A: the lights fade out, the tubes stay orange | D: doubter peers into the dark |
//     camera: moving_dissolve (day -> night while the camera glides).
//  L10 "Ten minutes pass ..." A: stopwatch needle passes ten, "10 MIN PASSED" pops | D: doubter shakes the watch |
//     camera: push_in.
//  L11 "An hour passes. Then a whole day." A: wall clock spins | D: doubter2 yawns on a crate | camera: speed_whip to the clock.
//  L12 "Wait, isn't leaving 17,000 bulbs burning ..." A: kid raises hand with notebook | D: crowd leans in | camera: push_in.
//  L13 "No. That's the twist. Tubes mostly died at switching on." A: eckert flicks the switch, one tube POPS on "on" |
//     D: doubter flinches | camera: quick whip (not a cut), macro on the tube.
//  L14 "Even so, one still died about once every two days." A: tech lifts the dead tube | D: eckert shrugs | camera: follow.
//  L15 "Technicians hunted it down ..." A: tech climbs the ladder and swaps the tube | D: crowd claps | camera: orbit.
//  L16 "Two days, not ten minutes ... three hundred times." A: the stopwatch drops and cracks | D: doubter stares |
//     camera: push_in, then a dive into the tube's glass.
//  L17 "You see, a cold filament is a brittle wire." The ONE red ring draws round the filament (hard cut 1, x-ray into the
//     giant cut-away tube; the analogy room) | camera: xray_dive.
//  L18 "Switching on blasts it with heat, like boiling water into a cold glass." A: the kettle (a character with eyes) pours
//     into a cold glass that cracks | D: kid winces | camera: pull_back_reveal from the kettle's face.
//  L19 "Do that 17,000 times, and something always cracks." A: the mini filaments snap one after another | camera: xray_dive.
//  L20 "Cold starts are the killer. Warm tubes just glow on." A: the warm filament pulses steadily | camera: push_in.
//  L21 "A long dark room glows orange ..." (hard cut 2) A: all tubes glow dimly in the dark hall, breathing | D: everyone
//     looks up, DO NOT SWITCH OFF tag on the box (the ironic sign) | camera: tilt_up_reveal, held clean on the punchline.
import * as THREE from 'three';
import {Actor, FrameState, Light} from '../../toon/engine';
import {arm, Arm, drawToon, Outfit, Pose, poseKey} from '../../toon/cast';
import {aim, at, blinkAt, Cam, camFromKeys, CamKey, clamp, E, EaseName, idle, lerp, lerp3, ramp, talk, V3, walk} from '../../toon/motion';
import {LIGHTS} from '../../toon/lights';
import {BENCH, buildWorld, CHAND, GL, HERO_TUBE, LADDER, World, ACCENT} from './world';
import wordsJson from '../../../public/voice/eniactubes.words.json';
import voiceJson from '../../../public/voice/eniactubes.json';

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

// ---------- cast ----------
const CAST: Record<string, Outfit> = {
  eckert: {shirt: '#58b86a', shirt2: '#f4f1ea', pants: '#3a3a48', hair: 'side', hairCol: '#3a2a20', glasses: true, round: true, slim: true},
  doubter: {shirt: '#7a5238', pants: '#4a3a2c', bow: '#d63a3a', hat: 'flat', hatCol: '#3a2a22', moustache: true, hairCol: '#2a2020', size: 'big'},
  doubter2: {shirt: '#e8c43a', shirt2: '#f4ecd8', pattern: 'cardigan', pants: '#5a5a66', beard: '#b8b8bc', hair: 'tuft', hairCol: '#b8b8bc', slim: true},
  tech: {shirt: '#3a6fcf', pants: '#2f56a0', hat: 'cap', hatCol: '#2a4a8a', hairCol: '#4a3326'},
  crowdA: {shirt: '#8a5ad0', shirt2: '#f4ecd8', pants: '#4a4a58', hair: 'curly', hairCol: '#2d2018'},
  crowdB: {shirt: '#f08a24', pants: '#4a5a88', hat: 'beanie', hatCol: '#8a5ad0', hairCol: '#4a3326', size: 'teen'},
  kid: {shirt: '#ec6aa8', pants: '#3a3a48', hair: 'curly', hairCol: '#4a2a18', size: 'kid'},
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
const fade = (f: number, a: number, b: number, c = 1e9, d = 1e9) => ramp(f, a, b) * (1 - ramp(f, c, d));

// ---------- tracks: [arrival frame, spot]; a walk eases in during the frames before each arrival ----------
type Key = [number, V3];
const trk = (keys: Key[], f: number): {p: V3; w: number} => {
  if (f <= keys[0][0]) return {p: keys[0][1], w: -1};
  for (let i = 0; i < keys.length - 1; i++) {
    const [t0, p0] = keys[i], [t1, p1] = keys[i + 1];
    if (f >= t1) continue;
    const d = Math.hypot(p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]);
    const dur = Math.max(1, Math.min(t1 - t0, Math.round((d * 30) / 1.9)));
    const st = t1 - dur;
    if (f < st || d < 0.05) return {p: p0, w: -1};
    const u = E.smooth((f - st) / dur);
    return {p: lerp3(p0, p1, u), w: walk(f, st, 2.0, 0.55, u * d).phase};
  }
  return {p: keys[keys.length - 1][1], w: -1};
};
const BOXT: V3 = [11.2, 0, -1.9], BOXE: V3 = [9.9, 0, -2.0], BOXE2: V3 = [10.9, 0, -2.3], LADF: V3 = [5.2, 0, -4.6], LADU: V3 = [4.4, 1.9, -5.05];
const CORNER: V3 = [8.9, 0, -3.5], A0: V3 = [-3.2, 0, 1.2], B0: V3 = [-1.5, 0, 1.8], K0: V3 = [0.2, 0, 1.5], D1: V3 = [-0.4, 0, 1.2], D2P: V3 = [4.4, 0, 0.9];
const A1: V3 = [5.5, 0, -1.3], K1: V3 = [6.9, 0, -1.2], B1: V3 = [8.2, 0, -1.2], K2: V3 = [6.2, 0, 0.6], A2: V3 = [4.8, 0, 0.9], B2: V3 = [7.6, 0, 1.0];
const A3: V3 = [3.2, 0, -3.3], K3: V3 = [4.4, 0, -3.0], B3: V3 = [5.8, 0, -3.3];
const GLE: V3 = [GL[0] - 2.5, 0, GL[2] - 0.2], GLK: V3 = [GL[0] + 1.8, 0, GL[2] + 0.3], GLA: V3 = [GL[0] - 4.0, 0, GL[2] + 0.6];
const STAND: V3 = [7.7, 0, -1.7];

// ---------- the beats ----------
export const B = {
  survived: cue(0, 'survived'), nobody: cue(0, 'nobody'), switched: cue(0, 'switched'), off: cue(0, 'off'),
  eniac: cue(1, 'ENIAC'), about: cue(1, 'about'), glass1: cue(1, 'glass'), tubes: cue(1, 'tubes'), each: cue(1, 'each'), lightbulb: cue(1, 'lightbulb'),
  skeptics: cue(2, 'skeptics'), n17: cue(2, '17000'), notc: cue(2, 'not'), chand: cue(2, 'chandelier'),
  another: cue(3, 'another'), better: cue(3, 'better'), ladder: cue(3, 'ladder'), crate: cue(3, 'crate'), spare: cue(3, 'spare'),
  picture: cue(4, 'picture'), stopwatch: cue(4, 'stopwatch'), give: cue(4, 'give'), ten: cue(4, '10min'), smirks: cue(4, 'smirks'),
  burn: cue(5, 'burn'), out6: cue(5, 'out'), everyone6: cue(5, 'everyone'), tubes6: cue(5, 'tubes'), flipped: cue(5, 'flipped'),
  shut: cue(6, 'shut'), eckert7: cue(6, 'eckert'), opposite: cue(6, 'opposite'),
  so8: cue(7, 'so'), thing: cue(7, 'thing'), they8: cue(7, 'they'), power: cue(7, 'power'),
  not9: cue(8, 'not'), jobs: cue(8, 'jobs'), filaments: cue(8, 'filaments'), glowing: cue(8, 'glowing'), orange: cue(8, 'orange'),
  ten10: cue(9, '10min'), pass: cue(9, 'pass'), stopwatch10: cue(9, 'stopwatch'), doubter10: cue(9, 'doubter'), frowning: cue(9, 'frowning'),
  hour: cue(10, 'hour'), then11: cue(10, 'then'), still: cue(10, 'still'),
  wait: cue(11, 'wait'), n17b: cue(11, '17000'), burning: cue(11, 'burning'), wear: cue(11, 'wear'),
  no: cue(12, 'no'), twist: cue(12, 'twist'), moment: cue(12, 'moment'), switching: cue(12, 'switching'), on13: cue(12, 'on'),
  even: cue(13, 'even'), one14: cue(13, 'one'), once: cue(13, 'once'),
  technicians: cue(14, 'technicians'), min15: cue(14, '15min'), swapped: cue(14, 'swapped'), going: cue(14, 'going'),
  days16: cue(15, '2days'), beats: cue(15, 'beats'), bet: cue(15, 'bet'), nearly: cue(15, 'nearly'),
  you: cue(16, 'you'), see: cue(16, 'see'), cold17: cue(16, 'cold'), brittle: cue(16, 'brittle'),
  switching18: cue(17, 'switching'), heat: cue(17, 'heat'), pouring: cue(17, 'pouring'), into: cue(17, 'into'), glass18: cue(17, 'glass'),
  do19: cue(18, 'do'), n17c: cue(18, '17000'), something: cue(18, 'something'), cracks: cue(18, 'cracks'),
  cold20: cue(19, 'cold'), killer: cue(19, 'killer'), warm: cue(19, 'warm'), glow20: cue(19, 'glow'),
  a21: cue(20, 'a'), room: cue(20, 'room'), glows: cue(20, 'glows'), orange21: cue(20, 'orange'), n17d: cue(20, '17000'), breathing: cue(20, 'breathing'),
};
const CUT1 = B.you - 2, CUT2 = LS(20);                    // the two hard cuts: into the glass room, and back to the dark hall
const HOUT = B.skeptics + 128;                            // (the chandelier is pulled up again after this)

// ---------- tracks per character ----------
const TR: Record<string, Key[]> = {
  tech: [[0, BOXT], [470, LADF], [990, [11.3, 0, -1.4]], [1640, LADF], [1840, LADU], [1990, LADF], [2300, [11.6, 0, -1.0]]],
  eckert: [[0, BOXE], [520, BOXE2], [2300, [10.6, 0, -1.6]]],
  doubter: [[0, D1], [445, D1], [566, CORNER], [2300, [6.6, 0, 0.2]]],
  doubter2: [[0, D2P], [1000, D2P], [1060, [7.7, 0, -1.7]], [2300, [5.2, 0, 1.0]]],
  crowdA: [[0, A0], [520, A0], [690, A1], [1400, A1], [1500, A2], [1770, A3], [2300, [8.0, 0, -0.2]]],
  crowdB: [[0, B0], [520, B0], [700, B1], [1400, B1], [1500, B2], [1770, B3], [2300, [9.0, 0, 0.2]]],
  kid: [[0, K0], [520, K0], [710, K1], [1400, K1], [1500, K2], [1770, K3], [2300, [7.2, 0, 0.9]]],
};
const posOf = (id: string, f: number) => trk(TR[id], f);
const hall = (id: string, f: number): V3 => { const p = posOf(id, f).p, h = headOf(CAST[id].size); return [p[0], p[1] + h.dy, p[2]]; };
const gl = (p: V3, id: string): V3 => { const h = headOf(CAST[id].size); return [p[0], p[1] + h.dy, p[2]]; };
const hd = (id: string, f: number): V3 => (id === 'glE' ? gl(GLE, 'eckert') : id === 'glK' ? gl(GLK, 'kid') : hall(id, f));
const mid = (a: V3, b: V3, c?: V3): V3 => (c ? [(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3, (a[2] + b[2] + c[2]) / 3] : [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]);
const add3 = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const HT: V3 = [HERO_TUBE[0], HERO_TUBE[1] + 0.15, HERO_TUBE[2]];
const TC: V3 = [GL[0] - 0.9, 2.0, GL[2] - 2.5];                  // the giant filament
const KT: V3 = [GL[0] + 2.1, 1.55, GL[2] - 2.4];                 // the kettle's face

// ---------- camera ----------
type Shot = {f: number; pos: V3; look: V3; fov: number; roll?: number; move?: number; ease?: EaseName; path?: V3[]; cut?: boolean;
  drift?: {pos?: V3; look?: V3; fov?: number; roll?: number; orbit?: number}};
const orbitAbout = (pos: V3, look: V3, deg: number): V3 => {
  const a = (deg * Math.PI) / 180, x = pos[0] - look[0], z = pos[2] - look[2];
  return [look[0] + x * Math.cos(a) + z * Math.sin(a), pos[1], look[2] - x * Math.sin(a) + z * Math.cos(a)];
};
type AO = Parameters<typeof aim>[1];
/** a camera shot aimed at a face (or a group centre) */
const S = (f: number, F: V3, o: AO, extra: Partial<Shot> = {}): Shot => ({f, ...aim(F, o), move: 17, ease: 'smooth', ...extra});
const M = (f: number, look: V3, off: V3, fov: number, extra: Partial<Shot> = {}): Shot => ({f, pos: add3(look, off), look, fov, roll: 0, move: 17, ease: 'smooth', ...extra});
const f1 = (d: number) => d;     // frame offsets read nicely at call sites
const SHOTS: Shot[] = [
  // ---- L1: the hook. Frame 0: tech, the wall box and the banner "NEVER SWITCHED OFF / 17,000 TUBES"; the hand is already reaching
  S(0, hd('tech', 0), {X: 470, Y: 1040, R: 85, fov: 48, az: -40, el: 3, roll: -3}, {move: 0, drift: {pos: [0.5, 0.1, -0.5], roll: 3, orbit: 8}}),
  M(B.survived - 4, [12.1, 1.2, -2.8], [-1.9, 0.5, 1.3], 34, {roll: 3, drift: {orbit: -10}}),
  S(B.nobody - 3, hd('tech', B.nobody), {X: 540, Y: 860, R: 215, fov: 38, az: -28, el: -2, roll: -2}, {drift: {pos: [0.05, 0.02, -0.15], roll: 2}}),
  // ---- L2: pull back from the brass plate to the lit rows
  M(LS(1) - 3, [0, 2.62, -6.4], [-0.5, 0.05, 1.5], 32, {roll: 2, move: 8, drift: {pos: [0.3, 0.2, 0.9]}}),
  S(B.about - 4, mid(hd('crowdA', 170), hd('crowdB', 170), hd('kid', 170)), {Y: 900, R: 58, fov: 48, az: 6, el: 8, roll: -2}, {move: 13, drift: {orbit: 7}}),
  S(B.glass1 - 4, hd('crowdA', 190), {X: 440, Y: 850, R: 175, fov: 38, az: 14, el: -5, roll: 2}, {drift: {pos: [0.05, 0.02, -0.12], roll: -2}}),
  S(B.each - 2, hd('kid', 230), {X: 620, Y: 810, R: 195, fov: 38, az: -14, el: -3, roll: -2}, {drift: {pos: [-0.05, 0, -0.12], roll: 2}}),
  M(B.lightbulb - 6, HT, [0.7, 0.15, 1.5], 30, {roll: 2, drift: {orbit: -12}}),
  // ---- L3: skeptics laugh, "chandelier"
  S(LS(2) - 3, hd('doubter', 300), {X: 540, Y: 870, R: 205, fov: 38, az: -14, el: -3, roll: 2}, {drift: {pos: [0.05, 0.02, -0.15], roll: -2}}),
  S(B.n17 - 3, mid(hd('doubter', 340), hd('crowdA', 340), hd('kid', 340)), {Y: 900, R: 66, fov: 46, az: 8, el: 6, roll: -2}, {drift: {orbit: 9}}),
  S(B.notc - 4, hd('doubter', 380), {X: 500, Y: 840, R: 175, fov: 38, az: 22, el: -2, roll: 3}, {drift: {pos: [-0.1, 0.03, -0.12], roll: -2}}),
  S(B.chand - 8, hd('doubter', 410), {X: 540, Y: 1020, R: 118, fov: 46, az: 0, el: -16, roll: -2}, {drift: {pos: [0.05, 0.1, -0.2], roll: 2}}),
  // ---- L4: doubter2 + crate + ladder (orbit)
  S(LS(3) - 3, hd('doubter2', 460), {X: 540, Y: 780, R: 185, fov: 38, az: -22, el: -4, roll: -2}, {drift: {orbit: 14}}),
  S(B.ladder - 5, hd('tech', 500), {X: 560, Y: 900, R: 130, fov: 42, az: 14, el: 4, roll: 2}, {drift: {orbit: -12}}),
  S(B.crate - 3, hd('doubter2', 520), {X: 540, Y: 820, R: 125, fov: 40, az: 6, el: -6, roll: -2}, {drift: {orbit: 12}}),
  M(B.spare - 4, [4.4, 0.95, 1.2], [0.5, 0.2, 1.6], 30, {roll: 2, drift: {orbit: -10}}),
  // ---- L5: the corner, the stopwatch
  S(LS(4) - 3, hd('doubter', 585), {X: 540, Y: 860, R: 150, fov: 40, az: 6, el: 2, roll: 2}, {move: 13, drift: {orbit: 8}}),
  M(B.stopwatch - 6, [9.4, 0.8, -3.3], [0.1, 0.1, 1.5], 28, {roll: -2, drift: {orbit: -10}}),
  S(B.give - 5, hd('eckert', 640), {X: 560, Y: 840, R: 190, fov: 38, az: 10, el: 0, roll: -2}, {drift: {pos: [0.05, 0, -0.12], roll: 2}}),
  S(B.smirks - 11, hd('doubter', 662), {X: 540, Y: 840, R: 225, fov: 38, az: -14, el: -2, roll: 2}, {drift: {pos: [0.05, 0.02, -0.12], roll: -2}}),
  // ---- L6: the bench bulb pops
  M(LS(5) - 3, add3(BENCH, [0, 1.3, 0]), [0.5, 0.2, 1.7], 30, {roll: 2, move: 12, drift: {orbit: 10}}),
  S(B.out6 + 5, hd('kid', 720), {X: 540, Y: 830, R: 205, fov: 38, az: -10, el: -2, roll: -3}, {move: 9, drift: {pos: [0.05, 0, -0.12], roll: 2}}),
  S(B.everyone6 - 4, mid(hd('crowdA', 730), hd('kid', 730), hd('crowdB', 730)), {Y: 900, R: 72, fov: 46, az: -6, el: 8, roll: 2}, {drift: {orbit: -9}}),
  S(B.tubes6 - 3, hd('crowdA', 760), {X: 600, Y: 800, R: 170, fov: 38, az: 18, el: -2, roll: -2}, {drift: {pos: [-0.1, 0.02, -0.1], roll: 2}}),
  S(B.flipped - 18, hd('crowdB', 785), {X: 480, Y: 830, R: 150, fov: 40, az: -22, el: 2, roll: 2}, {drift: {orbit: 12}}),
  // ---- L7: shut down vs the opposite (foreground wipe at the start)
  {f: LS(6) - 4, pos: [3.5, 2.4, 5.4], look: [-2, 2.3, -6], fov: 50, roll: -2, move: 10, drift: {orbit: 6}},
  S(B.shut - 3, hd('doubter', 845), {X: 540, Y: 830, R: 150, fov: 40, az: -18, el: 0, roll: 2}, {drift: {pos: [0.1, 0, -0.1], roll: -2}}),
  S(B.eckert7 - 4, hd('eckert', 905), {X: 560, Y: 820, R: 175, fov: 40, az: -48, el: 2, roll: -2}, {drift: {orbit: 8}}),
  // ---- L8: the tag
  S(LS(7) - 3, hd('eckert', 940), {X: 540, Y: 860, R: 175, fov: 38, az: -30, el: 0, roll: 2}, {drift: {pos: [0.05, 0, -0.12], roll: -2}}),
  M(B.thing - 12, [12.3, 1.9, -2.7], [-1.5, 0.2, 1.1], 32, {roll: -2, drift: {orbit: 10}}),
  S(B.they8 - 3, hd('tech', 1025), {X: 540, Y: 850, R: 200, fov: 38, az: -40, el: 0, roll: 2}, {drift: {pos: [0.05, 0, -0.1], roll: -2}}),
  S(B.power - 8, mid(hd('tech', 1050), hd('eckert', 1050)), {X: 540, Y: 840, R: 100, fov: 42, az: -40, el: 4, roll: -2}, {drift: {orbit: 8}}),
  // ---- L9: night falls, the tubes stay lit
  S(LS(8) - 3, hd('doubter', 1075), {X: 540, Y: 880, R: 175, fov: 38, az: -10, el: 0, roll: 2}, {drift: {pos: [0.05, 0, -0.12], roll: -2}}),
  {f: B.jobs - 4, pos: [0, 2.6, 5.3], look: [0, 2.5, -6.5], fov: 50, roll: 2, move: 12, drift: {orbit: -8}},
  M(B.filaments - 2, [-6.8, 1.7, -6.4], [0.7, 0.2, 1.6], 30, {roll: -2, drift: {orbit: 12}}),
  S(B.glowing - 3, hd('doubter', 1160), {X: 540, Y: 880, R: 205, fov: 38, az: 16, el: 0, roll: 2}, {drift: {pos: [0.05, 0, -0.12], roll: -2}}),
  M(B.orange - 12, HT, [0.9, 0.2, 1.4], 30, {roll: 2, drift: {orbit: -12}}),
  // ---- L10: ten minutes pass
  S(LS(9) - 3, hd('doubter', 1210), {X: 540, Y: 880, R: 195, fov: 38, az: -12, el: 0, roll: -2}, {drift: {pos: [0.05, 0, -0.12], roll: 2}}),
  M(B.pass - 8, [9.4, 0.8, -3.3], [0.1, 0.1, 1.5], 28, {roll: 2, move: 9, drift: {orbit: -9}}),
  S(B.stopwatch10 - 3, hd('eckert', 1245), {X: 540, Y: 860, R: 170, fov: 40, az: 14, el: 0, roll: -2}, {drift: {pos: [-0.05, 0, -0.12], roll: 2}}),
  S(B.doubter10 - 4, hd('doubter', 1290), {X: 540, Y: 850, R: 230, fov: 38, az: -10, el: -2, roll: 2}, {drift: {pos: [0.05, 0.02, -0.12], roll: -2}}),
  // ---- L11: the clock spins (speed whip), the yawn
  M(LS(10) - 7, [-12.9, 4.5, -2.5], [3.3, -0.5, 1.3], 34, {roll: 3, move: 12, drift: {orbit: -8}}),
  S(B.then11 - 3, hd('doubter2', 1375), {X: 540, Y: 800, R: 180, fov: 40, az: -16, el: -3, roll: -2}, {move: 8, drift: {orbit: 10}}),
  S(B.still - 3, hd('doubter2', 1405), {X: 540, Y: 820, R: 215, fov: 38, az: 12, el: -2, roll: 2}, {drift: {pos: [0.05, 0, -0.1], roll: -2}}),
  // ---- L12: "Wait, isn't ..."
  S(LS(11) - 3, hd('kid', 1440), {X: 540, Y: 800, R: 195, fov: 38, az: -12, el: -3, roll: -2}, {move: 9, drift: {pos: [0.05, 0, -0.12], roll: 2}}),
  S(B.n17b - 4, mid(hd('crowdA', 1470), hd('kid', 1470), hd('crowdB', 1470)), {Y: 880, R: 88, fov: 44, az: 8, el: 6, roll: 2}, {drift: {orbit: -9}}),
  M(B.burning - 3, [6.8, 1.7, -6.4], [-0.6, 0.2, 1.7], 30, {roll: -2, drift: {orbit: 10}}),
  S(B.wear - 3, hd('kid', 1540), {X: 540, Y: 810, R: 225, fov: 38, az: 14, el: -3, roll: 2}, {drift: {pos: [0.05, 0, -0.1], roll: -2}}),
  // ---- L13: the twist (a six-frame whip, not a cut)
  S(LS(12) - 3, hd('eckert', 1570), {X: 540, Y: 860, R: 200, fov: 38, az: -40, el: 0, roll: -2}, {move: 11, drift: {pos: [0.05, 0, -0.12], roll: 2}}),
  S(B.twist - 6, hd('doubter', 1600), {X: 540, Y: 840, R: 180, fov: 40, az: -16, el: 0, roll: 2}, {drift: {pos: [0.05, 0, -0.12], roll: -2}}),
  S(B.moment - 8, hd('eckert', 1650), {X: 560, Y: 830, R: 165, fov: 40, az: -52, el: 2, roll: -2}, {drift: {orbit: 8}}),
  M(B.switching - 5, HT, [0.8, 0.3, 3.4], 28, {roll: 2, move: 8, drift: {orbit: -10}}),
  // ---- L14: the dead tube
  S(LS(13) - 3, hd('tech', 1700), {X: 540, Y: 850, R: 195, fov: 38, az: 14, el: 0, roll: 2}, {drift: {pos: [-0.05, 0, -0.12], roll: -2}}),
  S(B.one14 - 3, hd('eckert', 1720), {X: 540, Y: 850, R: 200, fov: 38, az: -40, el: 0, roll: -2}, {drift: {pos: [0.05, 0, -0.12], roll: 2}}),
  S(B.once - 3, hd('tech', 1750), {X: 540, Y: 860, R: 135, fov: 42, az: 20, el: 6, roll: 2}, {drift: {orbit: 10}}),
  // ---- L15: tech swaps the tube (orbit), the crowd claps
  S(LS(14) - 3, hd('tech', 1800), {X: 540, Y: 760, R: 175, fov: 38, az: -22, el: -8, roll: -2}, {drift: {orbit: 16}}),
  S(B.min15 - 4, hd('tech', 1840), {X: 540, Y: 760, R: 150, fov: 40, az: 24, el: -6, roll: 2}, {drift: {orbit: -16}}),
  M(B.swapped - 6, HT, [0.9, 0.4, 3.0], 28, {roll: 2, drift: {orbit: 12}}),
  S(B.going - 4, mid(hd('crowdA', 1895), hd('kid', 1895), hd('crowdB', 1895)), {Y: 900, R: 82, fov: 44, az: 0, el: 6, roll: -2}, {drift: {orbit: 8}}),
  // ---- L16: the stopwatch drops, the doubter stares, the dive
  S(LS(15) - 3, hd('doubter', 1912), {X: 540, Y: 860, R: 190, fov: 38, az: -16, el: 0, roll: -2}, {drift: {pos: [0.05, 0, -0.12], roll: 2}}),
  M(B.beats - 6, [8.7, 0.9, -3.0], [-0.3, 0.5, 3.4], 34, {roll: 3, drift: {orbit: 8}}),
  S(B.bet - 3, hd('doubter', 2000), {X: 540, Y: 840, R: 235, fov: 38, az: -10, el: -2, roll: -2}, {drift: {pos: [0.05, 0.02, -0.15], roll: 2}}),
  M(B.nearly + 14, HT, [0.4, 0.1, 2.2], 26, {roll: 0, move: 8, drift: {pos: [0, 0, -0.1], roll: 0}}),
  // ---- L17..20: the glass room (hard cut 1 on "You")
  {f: CUT1, cut: true, ...{pos: add3(TC, [0.4, 0.2, 3.2]) as V3, look: TC, fov: 30, roll: 0}, move: 0, drift: {orbit: 8, roll: 2}},
  S(B.cold17 - 5, hd('glE', 0), {X: 540, Y: 860, R: 200, fov: 38, az: -12, el: 0, roll: -2}, {drift: {pos: [0.05, 0, -0.12], roll: 2}}),
  M(B.brittle - 6, TC, [0.0, 0.0, 2.2], 42, {roll: 0, move: 10, drift: {orbit: -10}}),
  M(LS(17) - 3, KT, [0.5, 0.1, 1.3], 30, {roll: 3, move: 8, drift: {orbit: 8}}),
  {f: B.heat - 6, pos: [GL[0] + 0.2, 2.5, GL[2] + 3.4], look: [GL[0] + 0.5, 1.6, GL[2] - 2.4], fov: 46, roll: -2, move: 12, drift: {orbit: -8}},
  M(B.pouring - 4, [GL[0] + 1.0, 1.5, GL[2] - 2.1], [0.4, 0.6, 3.0], 34, {roll: 2, drift: {orbit: 10}}),
  S(B.into - 3, hd('glK', 0), {X: 540, Y: 840, R: 205, fov: 38, az: 20, el: -2, roll: -2}, {drift: {pos: [-0.05, 0, -0.1], roll: 2}}),
  M(B.glass18 - 6, [GL[0] + 0.55, 1.35, GL[2] - 1.9], [0.2, 0.3, 2.2], 30, {roll: -2, move: 9, drift: {orbit: -8}}),
  {f: LS(18) - 3, pos: [GL[0] - 0.4, 3.0, GL[2] + 0.2], look: [GL[0] + 0.4, 3.35, GL[2] - 4.45], fov: 44, roll: 2, move: 10, drift: {orbit: 6}},
  M(B.n17c - 2, [GL[0] - 0.9, 3.5, GL[2] - 4.45], [0.9, 0.0, 4.0], 34, {roll: -2, move: 11, drift: {pos: [0.5, 0, -0.4]}}),
  M(B.n17c + 38, [GL[0] + 0.7, 3.5, GL[2] - 4.45], [-0.6, 0.0, 4.0], 34, {roll: 2, move: 11, drift: {pos: [-0.4, 0, -0.3]}}),
  {f: B.cracks - 6, pos: [GL[0], 3.2, GL[2] + 2.6], look: [GL[0] + 0.3, 3.3, GL[2] - 4.45], fov: 48, roll: -2, move: 12, drift: {orbit: 7}},
  {f: LS(19) - 3, pos: add3(TC, [1.9, 0.5, 3.0]) as V3, look: TC, fov: 36, roll: 2, move: 10, drift: {fov: -4, roll: -2}},
  M(B.warm - 3, TC, [0.15, 0.0, 2.2], 30, {roll: -2, drift: {orbit: 10}}),
  S(B.glow20 - 8, hd('glE', 0), {X: 540, Y: 860, R: 215, fov: 38, az: 10, el: 0, roll: 2}, {drift: {pos: [0.05, 0, -0.1], roll: -2}}),
  // ---- L21: back in the dark hall (hard cut 2), the tilt-up reveal
  {f: CUT2, cut: true, pos: [3.0, 0.35, 5.4], look: [2.0, 0.7, -0.5], fov: 44, roll: -2, move: 0, drift: {pos: [0.1, 0.05, -0.1], roll: 1}},
  {f: B.room - 4, pos: [3.0, 0.45, 5.4], look: [-1.5, 3.1, -6.8], fov: 52, roll: 2, move: 38, ease: 'smooth', drift: {pos: [0.4, 0.1, -0.2], roll: -1}},
  {f: B.n17d - 5, pos: [-10.8, 2.2, 4.6], look: [0.5, 2.4, -6.5], fov: 50, roll: -2, move: 14, drift: {orbit: -8}},
  S(B.breathing - 8, hd('eckert', 2570), {X: 540, Y: 900, R: 175, fov: 40, az: -52, el: 2, roll: 2}, {move: 14, drift: {pos: [0.05, 0, -0.08], roll: -1, orbit: 3}}),
];
void f1;
function keysFrom(shots: Shot[], end: number): CamKey[] {
  const K: CamKey[] = [];
  shots.forEach((s, i) => {
    const next = shots[i + 1], nf = next ? next.f : end;
    const arrive = s.f + (s.move ?? 12);
    if (s.cut) K.push({f: s.f, pos: s.pos, look: s.look, fov: s.fov, roll: s.roll ?? 0, cut: true});
    else K.push({f: arrive, pos: s.pos, look: s.look, fov: s.fov, roll: s.roll ?? 0, ease: s.ease ?? 'out', path: s.path});
    const d = s.drift ?? {};
    const dEnd = next?.cut ? nf - 1 : nf;
    const from = s.cut ? s.f : arrive;
    if (dEnd > from) {
      const orb = d.orbit ?? (i % 2 ? 1 : -1) * Math.min(10, 0.18 * (dEnd - from));
      const fwd: V3 = [s.look[0] - s.pos[0], s.look[1] - s.pos[1], s.look[2] - s.pos[2]];
      K.push({f: dEnd, pos: add3(orbitAbout(s.pos, s.look, orb), d.pos ?? lerp3([0, 0, 0], fwd, 0.03)),
        look: add3(s.look, d.look ?? [0, 0, 0]), fov: s.fov + (d.fov ?? -1.5), roll: (s.roll ?? 0) + (d.roll ?? 0), ease: 'smooth'});
    }
  });
  return K;
}
const inGlass = (f: number) => f >= CUT1 && f < CUT2;
/** every camera key stays inside its set (the hall and the glass room are rooms) */
const inside = (k: CamKey): CamKey => {
  const c = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
  if (inGlass(k.f)) return {...k, pos: [GL[0] + c(k.pos[0] - GL[0], -4.7, 4.7), c(k.pos[1], 0.45, 5.2), GL[2] + c(k.pos[2] - GL[2], -4.3, 3.9)]};
  return {...k, pos: [c(k.pos[0], -12.3, 12.3), c(k.pos[1], 0.3, 5.5), c(k.pos[2], -7.3, 5.6)]};
};
const KEYS = keysFrom(SHOTS, DURATION).map(inside);
KEYS.forEach((k, i) => { if (i && k.f < KEYS[i - 1].f) throw new Error(`camera keys out of order at frame ${k.f} (a shot starts before the previous move lands)`); });
const KICKS = [{f: B.nobody, a: 0.35}, {f: B.out6, a: 0.3}, {f: B.on13, a: 0.3}, {f: B.beats + 14, a: 0.3}];
export function camAt(f: number): Cam { return camFromKeys(KEYS, f, {kicks: KICKS, creep: 0.0008}); }

// ---------- light ----------
const lerpLight = (a: Light, b: Light, t: number): Light => {
  const out: Record<string, unknown> = {...a};
  (Object.keys(a) as (keyof Light)[]).forEach((k) => {
    const x = a[k], y = b[k];
    if (typeof x === 'number' && typeof y === 'number') out[k] = lerp(x, y, t);
    else if (typeof x === 'string' && typeof y === 'string' && x[0] === '#') out[k] = `#${new THREE.Color(x).lerp(new THREE.Color(y), t).getHexString()}`;
  });
  return out as unknown as Light;
};
const nightAmt = (f: number) => (f >= CUT2 ? 1 : ramp(f, B.not9 - 2, B.not9 + 38) * (1 - ramp(f, LE(10) - 2, LE(10) + 14)));
const HALL_LIGHT: Light = {...LIGHTS.day, hemi: 1.15, sunI: 1.5, fog: '#d8d2c4', fogNear: 40, fogFar: 160, vig: 0.22};
const NIGHT_LIGHT: Light = {...LIGHTS.night, hemi: 1.25, sunI: 0.5, fog: '#26307a', fogNear: 22, fogFar: 90};

// ---------- world animation ----------
let W: World | null = null;
const show = (m: THREE.Object3D, on: boolean) => { m.visible = on; };
const rr = (i: number, k: number) => Math.sin(i * 12.9898 + k * 78.233) * 0.5 + 0.5;
function ringGeo(center: THREE.Vector3, cam: Cam, rx: number, ry: number, p: number) {
  const fwd = new THREE.Vector3(cam.pos[0] - center.x, cam.pos[1] - center.y, cam.pos[2] - center.z).normalize();
  const right = new THREE.Vector3(0, 1, 0).cross(fwd).normalize(), up = fwd.clone().cross(right).normalize();
  const pts: THREE.Vector3[] = [], n = 48, a0 = 2.2, span = Math.PI * 2 * 1.08 * p;
  for (let i = 0; i <= n; i++) {
    const a = a0 + span * (i / n), w = 1 + 0.06 * Math.sin(a * 3 + 1) + 0.08 * (i / n);
    pts.push(center.clone().addScaledVector(right, Math.cos(a) * rx * w).addScaledVector(up, Math.sin(a) * ry * w).addScaledVector(fwd, 0.08));
  }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 64, 0.014, 6, false);
}
/** a burst of shards and a flash at p, starting at frame f0 */
function burst(w: World, f: number, f0: number, p: V3, idx0: number, n: number) {
  const t = f - f0;
  for (let k = 0; k < n; k++) {
    const s = w.shards[idx0 + k]; if (!s) continue;
    if (t < 0 || t > 40) { if (t > 40 || t < 0) s.position.set(0, -50, 0); continue; }
    const a = rr(idx0 + k, 1) * Math.PI * 2, sp = 0.5 + rr(idx0 + k, 2) * 1.2, tt = t / 30;
    s.position.set(p[0] + Math.cos(a) * sp * tt, p[1] + 0.9 * tt - 4.0 * tt * tt + 0.1, p[2] + Math.sin(a) * sp * tt * 0.7 + 0.1);
    s.rotation.set(t * 0.4 + k, t * 0.3, k); s.scale.setScalar(1 + rr(k, 3));
  }
}
function updateWorld(f: number) {
  const w = W as World, cam = camAt(f), camV = new THREE.Vector3(...cam.pos);
  const night = nightAmt(f), glass = inGlass(f);
  // ---- living hall (F): tube glow, flicker, panel lights, clock, fan, dust, steam, pendant ----
  const shutdown = 1 - 0.85 * ramp(f, B.shut, B.shut + 10) * (1 - ramp(f, B.opposite - 2, B.opposite + 16));
  const lightUp = (k: number) => ramp(f, B.eniac + 6 + k * 7, B.eniac + 22 + k * 7);
  w.rackTubeMats.forEach((m, k) => {
    const dayBase = f < B.eniac ? 0.2 : lerp(0.2, 0.75, lightUp(k)) * (f > B.eniac + 100 ? 0.8 : 1), nightLv = f >= B.glows ? 1.0 + 0.35 * Math.sin(f * 0.07 + k) : 1.25;
    const flick = 1 + 0.12 * Math.sin(f * 0.31 + k * 2.3) + 0.06 * Math.sin(f * 0.77 + k);
    m.emissiveIntensity = lerp(dayBase, nightLv, night) * flick * shutdown;
    m.emissive.set(night > 0.5 ? '#ff8a2a' : '#ffa850');
  });
  w.viewMat.emissiveIntensity = lerp(0.5, 0.06, night);
  w.panel.forEach((l, i) => { l.material = Math.sin(f * 0.17 * (1 + (i % 5) * 0.11) + i * 1.9) > 0.3 ? w.lampOn : w.lampOff; });
  w.hHand.rotation.z = -f * 0.0006; w.mHand.rotation.z = -f * 0.0073 - (f > B.hour ? 6 * ramp(f, B.hour - 2, B.hour + 60) * (1 - ramp(f, B.still + 5, B.still + 25)) : 0) * 6.28 * 0.6;
  w.sHand.rotation.z = -(f / 30) * (Math.PI / 30) * 6 - (f >= B.hour && f < B.still ? (f - B.hour) * 0.35 : 0);
  w.blades.rotation.y = f * 0.035;
  w.motes.forEach((m, i) => {
    const fw = new THREE.Vector3(cam.look[0] - cam.pos[0], cam.look[1] - cam.pos[1], cam.look[2] - cam.pos[2]).normalize();
    const rt = new THREE.Vector3(0, 1, 0).cross(fw).normalize(), upv = fw.clone().cross(rt).normalize();
    const d = 1.6 + rr(i, 1) * 5, drift = f * 0.004 * (0.5 + rr(i, 3));
    const p = camV.clone().addScaledVector(fw, d).addScaledVector(rt, (rr(i, 2) - 0.5) * d * 0.9 + Math.sin(f * 0.02 + i) * 0.1).addScaledVector(upv, ((rr(i, 4) - 0.5) * d * 0.9 + drift % 1.2) - 0.1);
    m.position.copy(p); m.scale.setScalar(0.25 + rr(i, 5) * 0.5); m.visible = !glass || i < 12;
  });
  const sw = Math.sin(f * 0.045) * 0.16; w.pend.rotation.z = sw; w.pend.rotation.x = Math.sin(f * 0.037) * 0.08;
  w.steam.forEach((s, i) => {
    const cup = w.cups[i % 2], ph = ((f * 0.9 + i * 28) % 90) / 90, cp = new THREE.Vector3(); cup.getWorldPosition(cp);
    s.position.set(cp.x + Math.sin(ph * 6 + i) * 0.05, cp.y + 0.2 + ph * 0.7, cp.z); s.scale.setScalar(0.6 + ph * 1.6);
    (s.material as THREE.MeshToonMaterial).opacity = 0.7 * (1 - ph) * ramp(ph, 0, 0.1);
  });
  w.dust.forEach((d, i) => { const ph = ((f * 0.6 + i * 17) % 80) / 80; d.position.set(9.0 + (i - 3) * 0.35 + Math.sin(ph * 5 + i) * 0.1, 1.7 - ph * 0.8, -7.4 + ph * 0.2); d.scale.setScalar(0.5 + ph); (d.material as THREE.MeshToonMaterial).opacity = 0.35 * (1 - ph) * ramp(ph, 0, 0.1); });
  // ---- the wall box: banner, hand, guard, lever, tag ----
  const hx = ramp(f, 0, B.nobody - 2), he = E.in(hx), recoil = f >= B.nobody - 2 ? Math.exp(-(f - B.nobody + 2) * 0.28) * Math.sin((f - B.nobody + 2) * 1.3) * 0.1 : 0;
  const handP = lerp3([10.6, 1.15, -1.5], [12.12, 1.2, -2.95], he), retreat = ramp(f, B.off, B.off + 14);
  show(w.hand, f < B.off + 16);
  w.hand.position.set(handP[0] - recoil * 0.5 - retreat * 1.6, handP[1] + 0.02 * Math.sin(f * 0.5), handP[2] + recoil * 0.4 + retreat * 1.2);
  w.hand.lookAt(12.9, 1.2, -3.0); w.hand.rotateZ(0.25);
  const open1 = ramp(f, 700, 714) * (1 - ramp(f, B.opposite - 8, B.opposite + 8)), open2 = ramp(f, B.moment - 14, B.moment) * (1 - ramp(f, B.on13 + 20, B.on13 + 36));
  w.guard.position.y = 1.2 + 0.95 * Math.max(open1, open2);
  w.lever.rotation.z = f >= B.switching && f < B.on13 + 20 ? lerp(0.5, -0.55, E.out(ramp(f, B.switching, B.switching + 8))) : f >= B.shut && f < B.opposite ? -0.55 : 0.5;
  const tg = ramp(f, B.thing - 2, B.thing + 6);
  show(w.tag, f >= B.thing - 2); w.tag.position.y = 1.95 + 0.9 * (1 - E.in(tg)); w.tag.rotation.z = Math.sin(f * 0.16) * 0.1 * Math.exp(-Math.max(0, f - B.thing) * 0.03) * tg;
  w.tag.scale.setScalar(1 + (f >= CUT2 ? 0.45 : 0));
  // ---- the heroic tube: glow, pops on "switching on", back lit when swapped ----
  const popped = f >= B.on13 && f < B.swapped + 2, lit = f < B.on13 || f >= B.swapped + 2;
  w.heroGlow.emissiveIntensity = (lit ? 1.0 + 0.2 * Math.sin(f * 0.3) + (f >= B.swapped + 2 ? 0.4 * (1 - ramp(f, B.swapped + 2, B.swapped + 30)) : 0) : 0.02) * (f < B.eniac ? 0.5 : 1) * (night > 0.5 ? 1.2 : 1);
  w.heroFil.visible = !popped || f < B.on13;
  // ---- pops: the bench bulb on "out", the hero tube on "on" ----
  const bp = f - B.out6, hp = f - B.on13;
  show(w.pop, (bp >= 0 && bp < 10) || (hp >= 0 && hp < 10));
  if (w.pop.visible) { const src: V3 = bp >= 0 && bp < 10 ? [BENCH[0], BENCH[1] + 1.3, BENCH[2] + 0.1] : [HT[0], HT[1], HT[2] + 0.25], t = bp >= 0 && bp < 10 ? bp : hp;
    w.pop.position.set(...src); w.pop.scale.setScalar(Math.sin((t / 10) * Math.PI) * 2.2 + 0.01); w.pop.lookAt(camV); w.pop.rotateZ(t * 0.3); }
  burst(w, f, B.out6, [BENCH[0], BENCH[1] + 1.2, BENCH[2]], 0, 6); burst(w, f, B.on13, [HT[0], HT[1], HT[2] + 0.2], 6, 6);
  const bulbLive = f < B.out6;
  w.bb.visible = bulbLive; w.benchBulbMat.emissiveIntensity = bulbLive ? 0.9 + 0.5 * ramp(f, B.out6 - 14, B.out6) * Math.abs(Math.sin(f * 0.9)) : 0;
  // ---- chandelier drops in over the racks ----
  const cs = f >= B.chand - 12 && f < HOUT + 30;
  show(w.chand, cs);
  if (cs) { w.chand.position.set(CHAND[0], lerp(7.0, 3.9, E.out(ramp(f, B.chand - 12, B.chand + 10))) + 2.6 * E.smooth(ramp(f, HOUT + 5, HOUT + 30)), CHAND[2]);
    w.chand.rotation.z = Math.sin(f * 0.12) * 0.12 * Math.exp(-Math.max(0, f - B.chand) * 0.02); w.chand.rotation.y = f * 0.01; }
  // ---- stopwatch + the spare bulbs crate + the stand ----
  const dbt = posOf('doubter', f).p, d2 = posOf('doubter2', f).p;
  const swFall = f >= B.beats, swT = f - B.beats, swLand = 14;
  show(w.stopwatch, f >= B.stopwatch - 2 && !glass);
  if (w.stopwatch.visible) {
    // held at hip height to the camera's right of the doubter and toward the lens, so it never covers his face
    const cfw = new THREE.Vector3(cam.look[0] - cam.pos[0], 0, cam.look[2] - cam.pos[2]).normalize(), crt = new THREE.Vector3(0, 1, 0).cross(cfw).normalize();
    const held: V3 = [dbt[0] - crt.x * 0.5 - cfw.x * 0.25, 0.72 + 0.03 * Math.sin(f * 0.2), dbt[2] - crt.z * 0.5 - cfw.z * 0.25];
    const y = swFall ? lerp(held[1], 0.14, Math.min(1, (swT / swLand) ** 2)) : held[1];
    w.stopwatch.position.set(held[0] + (swFall ? 0.1 * Math.min(1, swT / swLand) : 0), y, held[2] + (swFall ? 0.15 * Math.min(1, swT / swLand) : 0));
    w.stopwatch.lookAt(camV); if (swFall) w.stopwatch.rotateZ(Math.min(swT, swLand) * 0.5);
    w.stopwatch.scale.setScalar(1.6 * Math.max(0.01, ramp(f, B.stopwatch - 2, B.stopwatch + 6)) * (swFall ? 1.0 : 1));
    w.swNeedle.rotation.z = f < B.give ? 0 : -((f - B.give) * 0.2);
    w.swBtn.position.y = f >= B.give - 1 && f < B.give + 4 ? 0.16 : 0.19;
    w.swDial.material = swFall && swT >= swLand ? w.swMatCrack : w.swMatOk;
  }
  const tp = ramp(f, B.pass - 2, B.pass + 8), tq = 1 - ramp(f, B.pass + 36, B.pass + 46);
  show(w.tenPop, f >= B.pass - 2 && f < B.pass + 46); w.tenPop.position.set(dbt[0] - 0.1, 2.35 + 0.04 * Math.sin(f * 0.15), dbt[2] + 0.3); w.tenPop.lookAt(camV); w.tenPop.scale.setScalar(Math.max(0.01, E.back(tp) * tq * 1.15));
  show(w.carried, f >= B.another + 6 && f < LS(10) - 6);
  w.carried.position.set(d2[0], 0.82 + (f >= B.crate - 4 && f < B.crate + 22 ? 0.2 * Math.sin(ramp(f, B.crate - 4, B.crate + 22) * Math.PI) : 0), d2[2] + 0.32); w.carried.lookAt(camV); w.carried.rotation.x = 0; w.carried.rotation.z = 0;
  show(w.stand, f >= LS(10) - 6 && f < B.wait + 40); w.stand.position.set(STAND[0], 0, STAND[2]);
  w.marks.forEach((m, i) => { const s = ramp(f, B.out6 + i * 2, B.out6 + 12 + i * 2) * (1 - ramp(f, B.out6 + 40, B.out6 + 50)); show(m, s > 0.01);
    const who = [posOf('kid', f).p, posOf('crowdA', f).p, posOf('crowdB', f).p][i]; m.position.set(who[0], 1.75 + (i === 0 ? -0.1 : 0.15), who[2]); m.scale.setScalar(E.back(s) * 1.2); m.lookAt(camV); });
  // dead tube in the tech's hands (from "once" until it is swapped), carried to the ladder
  const tech = posOf('tech', f).p;
  show(w.deadTube, f >= B.one14 && f < B.swapped + 4 && !glass);
  if (w.deadTube.visible) w.deadTube.position.set(tech[0] + 0.2, tech[1] + 1.0 + (f < B.one14 + 14 ? 0.3 * (1 - ramp(f, B.one14, B.one14 + 14)) : 0), tech[2] + 0.22);
  // foreground wipe: a plank crosses the lens at the start of L7
  const wp = ramp(f, LS(6) - 6, LS(6) + 12);
  show(w.plank, wp > 0 && wp < 1 && !glass);
  if (w.plank.visible) { const fw = new THREE.Vector3(cam.look[0] - cam.pos[0], cam.look[1] - cam.pos[1], cam.look[2] - cam.pos[2]).normalize(); const rt = new THREE.Vector3(0, 1, 0).cross(fw).normalize();
    const p = camV.clone().addScaledVector(fw, 0.9).addScaledVector(rt, lerp(1.4, -1.4, wp)); w.plank.position.copy(p); w.plank.lookAt(camV); }
  // ---- the glass room ----
  if (glass) {
    const tcv = new THREE.Vector3(...TC);
    const hot = f < B.switching18 ? 0.08 + 0.1 * ramp(f, CUT1, B.see) : f < B.warm ? 1.5 + 0.3 * Math.sin(f * 0.4) : 0.95 + 0.25 * Math.sin((f - B.warm) * 0.2);
    w.bigGlow.emissiveIntensity = hot * (f >= B.switching18 && f < B.switching18 + 8 ? 1.6 : 1) * (f >= B.cracks - 12 && f < B.cold20 ? 0.8 : 1);
    w.bigGlow.color.set(f < B.switching18 ? '#8a8480' : '#ffe9b0'); w.bigGlow.emissive.set(f < B.switching18 ? '#ff9a3a' : '#ff9a3a');
    const rOn = f >= B.see - 2 && f < B.switching18 - 2;
    show(w.ring, rOn);
    if (rOn) { w.ring.geometry.dispose(); w.ring.geometry = ringGeo(tcv, cam, 0.5, 0.72, clamp((f - (B.see - 2)) / 10)); }
    // kettle: steam always, tilt + pour on "pouring", the glass cracks on "glass"
    const tilt = E.smooth(ramp(f, B.pouring - 6, B.pouring + 10)) * (1 - E.smooth(ramp(f, B.glass18 + 10, B.glass18 + 30)));
    w.kettle.rotation.z = tilt * 0.85; w.kettle.position.x = lerp(2.1, 1.45, tilt); w.kettle.position.y = 1.05 + 0.08 * tilt;
    w.kettle.updateMatrixWorld(true);
    const spout = w.kettle.localToWorld(new THREE.Vector3(-0.75, 0.32, 0)), tgt = new THREE.Vector3(GL[0] + 0.55, 1.45, GL[2] - 1.9);
    const sOn = tilt > 0.55 && f < B.glass18 + 10;
    show(w.stream, sOn);
    if (sOn) { const mid2 = spout.clone().add(tgt).multiplyScalar(0.5), len = spout.distanceTo(tgt); w.stream.position.copy(mid2); w.stream.scale.set(1, len, 1); w.stream.lookAt(tgt); w.stream.rotateX(Math.PI / 2); }
    w.water.scale.y = Math.max(0.01, E.smooth(ramp(f, B.pouring + 6, B.glass18 - 4)));
    w.kSteam.forEach((s, i) => { const ph = ((f * 0.8 + i * 22) % 130) / 130; s.position.set(GL[0] + 1.9 + Math.sin(ph * 6 + i) * 0.12 - tilt * 0.5, 2.15 + ph * 1.1, GL[2] - 2.4); s.scale.setScalar(0.5 + ph * 1.4); (s.material as THREE.MeshToonMaterial).opacity = 0.7 * (1 - ph) * ramp(ph, 0, 0.08); });
    const cr = f - B.glass18;
    w.cracks.forEach((c, i) => { c.visible = cr >= 4 + i * 2; });
    w.glassG.position.x = GL[0] + 0.55 + (cr >= 4 && cr < 18 ? Math.sin(cr * 2.2) * 0.012 : 0);
    // the mini filaments snap one after another on "17,000 times ... cracks"
    w.miniFil.forEach((fl, i) => { const t0 = B.n17c + 4 + i * 9, t = f - t0; fl.visible = t < 0; const sp = w.miniSpark[i]; show(sp, t >= 0 && t < 9); sp.scale.setScalar(Math.sin((Math.max(0, t) / 9) * Math.PI) * 1.6 + 0.01); sp.lookAt(camV); });
    w.shards.forEach((s, i) => { if (i < 12) { const cc = f - (B.glass18 + 4); if (cc >= 0 && cc < 36) { const a = rr(i, 1) * 6.28, t = cc / 30; s.position.set(GL[0] + 0.55 + Math.cos(a) * 0.5 * t, 1.5 + 0.7 * t - 3.5 * t * t, GL[2] - 1.9 + Math.sin(a) * 0.4 * t + 0.3); s.rotation.set(cc * 0.4, cc * 0.3, i); s.scale.setScalar(1.3); } else if (f >= B.glass18) s.position.set(0, -50, 0); } });
  } else { w.ring.visible = false; }
}

// ---------- actors ----------
const X = (id: string, f: number) => posOf(id, f);
const A = (side: 'L' | 'R', tl: [number, Arm][], f: number) => arm(side, tl, f);
const ex = (tl: [number, Pose['expr']][], f: number) => at<Pose['expr']>(tl, f);
function actors(f: number): Actor[] {
  const out: Actor[] = [];
  if (inGlass(f)) {
    const E0 = ex([[0, 'smile'], [B.cold17, 'think'], [B.switching18, 'grin'], [B.do19, 'smug'], [B.cracks, 'think'], [B.warm - 2, 'smile'], [B.glow20 - 4, 'grin']], f);
    out.push(actor('eckert', GLE, {expr: E0, look: 0.5, talk: talk(f, B.cold17, B.brittle + 20) * 0.7, ...A('L', [[0, 'hip']], f), ...A('R', [[0, 'hang'], [CUT1 + 4, 'point'], [B.brittle + 12, 'hold'], [B.heat - 4, 'point'], [B.pouring, 'hold'], [B.warm - 8, 'point']], f)}, f, 1));
    out.push(actor('kid', GLK, {expr: ex([[0, 'smile'], [B.into, 'worried'], [B.glass18 + 2, 'shock'], [B.do19, 'worried'], [B.warm, 'smile']], f), look: -0.6, ...A('L', [[0, 'hold']], f), ...A('R', [[0, 'hold'], [B.glass18, 'mouth'], [B.do19, 'hold']], f), props: [], propsL: []}, f, 4));
    out.push(actor('crowdA', GLA, {expr: ex([[0, 'smile'], [B.glass18 + 2, 'shock'], [B.do19, 'think']], f), look: 0.6, ...A('L', [[0, 'hang']], f), ...A('R', [[0, 'hang'], [B.something, 'shrug']], f)}, f, 5));
    return out;
  }
  const dq = f;
  // tech
  const t = X('tech', f), tAct = f >= B.technicians - 6 && f < B.swapped + 16;
  out.push(actor('tech', t.p, {
    expr: ex([[0, 'worried'], [B.nobody, 'shock'], [B.off + 6, 'worried'], [LS(1), 'smile'], [B.another + 40, 'think'], [B.thing, 'smile'], [B.they8, 'grin'], [B.n17b, 'think'], [LS(13), 'worried'], [B.swapped, 'grin'], [B.going, 'smile'], [CUT2, 'smile']], f),
    walk: t.w, look: -0.6, lean: f >= B.they8 && f < B.power ? 5 * Math.sin((f - B.they8) * 0.3) : 0, talk: 0,
    ...A('L', [[0, 'hang'], [B.nobody, 'mouth'], [B.off + 10, 'hang'], [B.ladder - 6, 'hold'], [B.spare + 20, 'hang'], [B.one14 - 4, 'hold'], [LS(14) - 4, 'up'], [B.going, 'hang'], [CUT2, 'hip']], f),
    ...A('R', [[0, 'point'], [B.nobody + 2, 'hang'], [B.ladder - 6, 'hold'], [B.spare + 20, 'hang'], [B.one14 - 4, 'up'], [LS(14) - 4, 'up'], [B.going, 'hang']], f),
  }, f, 2));
  void tAct;
  // eckert
  const e = X('eckert', f);
  out.push(actor('eckert', e.p, {
    expr: ex([[0, 'smile'], [B.give, 'deadpan'], [B.smirks, 'smile'], [B.eckert7, 'sly'], [B.opposite, 'wink'], [B.they8, 'smile'], [B.twist, 'smug'], [B.one14, 'deadpan'], [B.technicians, 'smile'], [B.days16, 'smug'], [CUT2, 'smile']], f),
    walk: e.w, look: -0.5, talk: 0,
    ...A('L', [[0, 'hang'], [B.so8, 'hip'], [B.twist, 'hang'], [B.one14, 'shrug'], [B.technicians - 6, 'hang']], f),
    ...A('R', [[0, 'hang'], [B.eckert7 - 6, 'point'], [B.opposite + 10, 'hang'], [B.moment - 10, 'point'], [B.on13 + 10, 'hang'], [CUT2, 'hip']], f),
  }, f, 3));
  // doubter (mockery, stopwatch)
  if (f >= 270) {
    const d = X('doubter', f), a = fade(f, 270, 284);
    const dEx = ex([[0, 'smug'], [B.skeptics, 'laugh'], [B.notc, 'smug'], [B.chand, 'laugh'], [B.picture, 'smug'], [B.give, 'sly'], [B.smirks, 'smug'], [B.shut, 'angry'], [B.opposite, 'worried'], [B.not9 + 20, 'think'], [B.ten10, 'deadpan'], [B.pass, 'think'], [B.frowning - 8, 'angry'], [B.no, 'worried'], [B.on13, 'shock'], [B.on13 + 20, 'think'], [B.beats, 'shock'], [B.bet, 'deadpan'], [CUT2, 'think']], f);
    out.push(actor('doubter', d.p, {
      expr: dEx, walk: d.w, look: 0.5, talk: talk(f, B.skeptics + 6, B.chand + 18) * 0.8 + talk(f, B.give, B.smirks + 6) * 0.6,
      lean: dEx === 'laugh' ? 6 * Math.sin(f * 0.4) : 0,
      ...A('L', [[0, 'hip'], [B.skeptics + 10, 'wave'], [B.notc - 6, 'hip']], f),
      ...A('R', [[0, 'hang'], [B.skeptics + 10, 'point'], [B.chand + 6, 'hip'], [B.stopwatch - 8, 'hold'], [B.give - 3, 'up'], [B.give + 8, 'hold'], [B.doubter10 + 8, 'up'], [B.doubter10 + 30, 'hold'], [B.beats - 6, 'up'], [B.beats + 4, 'hang'], [B.bet, 'cross'], [CUT2, 'hip']], f),
    }, f, 6, {alpha: a}));
  }
  // doubter2 (cackles with the spare bulbs crate; yawns on a crate)
  if (f >= 430) {
    const d = X('doubter2', f), a = fade(f, 430, 442);
    const onCrate = f >= LS(10) - 6 && f < B.wait + 40;
    out.push(actor('doubter2', [d.p[0], d.p[1] + (onCrate ? 0.45 : 0), d.p[2]], {
      expr: ex([[0, 'laugh'], [B.better, 'sly'], [B.picture, 'smug'], [B.not9, 'think'], [LS(10), 'bored'], [B.then11, 'bored'], [B.still + 22, 'deadpan'], [B.wait, 'shock'], [B.no, 'worried'], [B.technicians, 'shock'], [B.going, 'worried']], f),
      walk: d.w, look: -0.5, talk: talk(f, B.another + 10, B.better) * 0.8, lean: f < B.better ? 7 * Math.sin(f * 0.45) : 0,
      ...A('L', [[0, 'hold'], [LS(10) - 8, 'hang'], [B.then11 - 4, 'mouth'], [B.still + 6, 'hang']], f),
      ...A('R', [[0, 'hold'], [LS(10) - 8, 'hang'], [B.then11 - 4, 'hang']], f), squash: 0,
    }, f, 7, {alpha: a}));
  }
  // crowd: A, B, kid
  if (f >= 90) {
    const a = fade(f, 90, 104);
    const gigg = f >= B.skeptics + 6 && f < B.better;
    const A_ = X('crowdA', f), B_ = X('crowdB', f), K_ = X('kid', f);
    out.push(actor('crowdA', A_.p, {
      expr: ex([[0, 'smile'], [B.each, 'grin'], [B.skeptics + 8, 'laugh'], [B.better, 'smile'], [B.out6, 'shock'], [B.everyone6, 'worried'], [B.wait + 20, 'think'], [B.no, 'shock'], [B.going, 'grin']], f),
      walk: A_.w, look: 0.6, lean: gigg ? 5 * Math.sin(f * 0.37) : f >= B.wait && f < B.no ? -7 : 0,
      ...A('L', [[0, 'hang'], [B.glass1 - 4, 'point'], [B.skeptics, 'hang'], [B.out6, 'up'], [B.everyone6 + 20, 'hang'], [B.going - 6, 'up']], f),
      ...A('R', [[0, 'hang'], [B.about, 'up'], [B.skeptics, 'cross'], [B.better, 'hang'], [B.going - 6, 'wave']], f),
    }, f, 8, {alpha: a}));
    out.push(actor('crowdB', B_.p, {
      expr: ex([[0, 'smile'], [B.each, 'grin'], [B.skeptics + 12, 'laugh'], [B.better, 'smile'], [B.out6, 'shock'], [B.tubes6, 'worried'], [B.wait, 'think'], [B.no, 'shock'], [B.going, 'grin']], f),
      walk: B_.w, look: 0.5, lean: gigg ? -5 * Math.sin(f * 0.33) : f >= B.wait && f < B.no ? 7 : 0,
      ...A('L', [[0, 'hang'], [B.each, 'point'], [B.skeptics, 'cross'], [B.better, 'hang'], [B.out6, 'mouth'], [B.tubes6, 'hang'], [B.going - 6, 'wave']], f),
      ...A('R', [[0, 'hang'], [B.going - 6, 'up']], f),
    }, f, 9, {alpha: a}));
    out.push(actor('kid', K_.p, {
      expr: ex([[0, 'smile'], [B.each, 'grin'], [B.skeptics + 10, 'laugh'], [B.better, 'smile'], [B.out6, 'shock'], [B.tubes6, 'worried'], [B.wait - 2, 'think'], [B.wait + 20, 'smile'], [B.no, 'grin'], [B.going, 'laugh']], f),
      walk: K_.w, look: -0.5, squash: f >= B.out6 && f < B.out6 + 10 ? 0.03 : 0, lean: f >= B.out6 && f < B.out6 + 12 ? -8 : 0,
      ...A('L', [[0, 'hang'], [B.each, 'point'], [B.skeptics, 'cross'], [B.better, 'hang'], [B.out6, 'up'], [B.tubes6, 'hang'], [LS(11) - 6, 'hold']], f),
      ...A('R', [[0, 'hang'], [B.out6, 'up'], [B.tubes6, 'hang'], [LS(11) - 6, 'hold'], [B.wait, 'up'], [B.no + 20, 'hold'], [B.going - 6, 'up']], f),
      props: f >= LS(11) - 6 && f < B.no + 40 ? ['page'] : [], propHand: 'L',
    }, f, 10, {alpha: a}));
  }
  void dq;
  return out;
}

// ---------- the Short ----------
const lensFor = (c: Cam): {focus: number; cinf: number} => {
  const d = Math.hypot(c.pos[0] - c.look[0], c.pos[1] - c.look[1], c.pos[2] - c.look[2]);
  return {focus: d, cinf: c.fov <= 34 ? 12 : c.fov <= 41 ? 7 : 0};
};
// caption chunks (same grouping as ToonCaptions) so a face is never left under a caption or cut by an edge
const CHUNKS: {text: string; f0: number}[] = [];
for (let i = 0; i < WORDS.length; i++) {
  const a = WORDS[i].w.replace(/^"|"$/g, ''), b = WORDS[i + 1]?.w.replace(/^"|"$/g, '');
  if (b && !/[.,!?]$/.test(a) && (a.length <= 4 || b.length <= 3) && (a + b).length <= 12) { CHUNKS.push({text: `${a} ${b}`, f0: WORDS[i].f}); i++; } else CHUNKS.push({text: a, f0: WORDS[i].f});
}
const camObj = new THREE.PerspectiveCamera(40, 1080 / 1920, 0.05, 2500);
/** ids whose head is bad at frame f: partly outside the frame, wider than ~58%, or under the caption chunk */
const BAD_CACHE = new Map<number, Set<string>>();
function badIds(f: number): Set<string> {
  const hit = BAD_CACHE.get(f);
  if (hit) return hit;
  const saved = HEADS; HEADS = []; actors(f); const hs = HEADS; HEADS = saved;
  const c = camAt(f), bad = new Set<string>();
  camObj.position.set(...c.pos); camObj.up.set(0, 1, 0); camObj.lookAt(...c.look); camObj.rotateZ((c.roll * Math.PI) / 180); camObj.fov = c.fov; camObj.updateProjectionMatrix(); camObj.updateMatrixWorld();
  const up = new THREE.Vector3(0, 1, 0).applyQuaternion(camObj.quaternion), right = new THREE.Vector3(1, 0, 0).applyQuaternion(camObj.quaternion), fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(camObj.quaternion);
  const ci = CHUNKS.findIndex((k, j) => f >= k.f0 && (j === CHUNKS.length - 1 || f < CHUNKS[j + 1].f0)), cap = ci < 0 ? null : CHUNKS[ci].text.replace(/[.,!?]+$/g, '');
  const capW = cap ? Math.min(1080 - 144, cap.length * 54 + 40) : 0;
  for (const h of hs) {
    const p = new THREE.Vector3(...h.p);
    let isBad = false;
    if (p.clone().sub(camObj.position).dot(fwd) > 0.1) {
      const s = p.clone().project(camObj), x = ((s.x + 1) / 2) * 1080, y = ((1 - s.y) / 2) * 1920;
      const r = Math.abs(((p.clone().addScaledVector(right, h.r).project(camObj).x + 1) / 2) * 1080 - x), rv = Math.abs(((1 - p.clone().addScaledVector(up, h.r).project(camObj).y) / 2) * 1920 - y);
      const out = Math.max(0, r - x, x + r - 1080, rv - y, y + rv - 1920);
      if (r > 40 && !h.moving && x + r > 0 && x - r < 1080 && out > 0.1 * r) isBad = true;
      if (2 * r > 0.58 * 1080) isBad = true;
      if (cap && y + rv * 0.9 > 1240 && y - rv * 0.9 < 1362 && Math.abs(x - 540) < capW / 2 + r * 0.9 && x + r > 0 && x - r < 1080) isBad = true;
    }
    if (isBad) bad.add(h.id);
  }
  if (BAD_CACHE.size > 400) BAD_CACHE.clear();
  BAD_CACHE.set(f, bad);
  return bad;
}
/** actors for frame f, fading out any whose head is bad (edge / oversize / caption) instead of popping them */
function visibleActors(f: number): Actor[] {
  HEADS = []; const all = actors(f), hs = HEADS;
  const keepA: Actor[] = [], keepH: Head[] = [], badNow = badIds(f);
  const shotLo = f < CUT1 ? 0 : f < CUT2 ? CUT1 : CUT2, shotHi = f < CUT1 ? CUT1 - 1 : f < CUT2 ? CUT2 - 1 : Number.MAX_SAFE_INTEGER;
  all.forEach((a, i) => {
    const id = hs[i].id;
    let n = 0;
    for (let s = -3; s <= 3; s++) if (badIds(Math.max(0, Math.max(shotLo, Math.min(shotHi, f + s)))).has(id)) n++;
    // a short fade at the edges of a bad stretch only: inside it the actor is simply out (no long translucent ghosts)
    const alpha = Math.max(0, Math.min(1, 1 - n / 3)) * (a.alpha ?? 1);
    if (alpha >= 0.5 && !badNow.has(id)) keepH.push(hs[i]);
    if (alpha > 0.03) { if (alpha < 1) a.alpha = alpha; keepA.push(a); }
  });
  HEADS = keepH; return keepA;
}
/** heads on screen at f (world centre + radius): film/scripts/toon_faces.mjs checks captions and edges with it */
export function heads(f: number): Head[] { visibleActors(f); return HEADS; }
export const ENIACTUBES = {
  build: (e: Parameters<typeof buildWorld>[0]) => { W = buildWorld(e); return updateWorld; },
  frame: (f: number): FrameState => {
    const cam = camAt(f), glass = inGlass(f);
    HEADS = [];
    const light = glass ? LIGHTS.stage : lerpLight(HALL_LIGHT, NIGHT_LIGHT, nightAmt(f));
    const shadowAt: V3 = glass ? [GL[0], 1, GL[2] - 1] : [0, 1, -2];
    return {cam, light, dof: lensFor(cam), actors: visibleActors(f), shadowAt};
  },
};
void ACCENT; void LADDER;
