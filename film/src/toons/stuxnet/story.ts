// "stuxnet": one thumb drive, a worm that hunts one Siemens box, and the loop of fake "NORMAL" that hid it.
// ACTION TIMELINE (every beat is timed with cue(line, word) from public/voice/stuxnet.words.json; actions land 0-3 frames
// before their word). Layers: A story, B face, C body, D reactor, E FX, F living background, G foreground parallax.
//  L0 hook      A drive slides into the laptop (slid) | D engineer stares, screen says NORMAL | E centrifuges shake, a rotor cracks (shredded)
//               F cooling fan, lamps | G laptop + tag in the foreground | cam: macro push_in on laptop+"1 THUMB DRIVE" tag -> window -> cylinder -> engineer face
//               SUBJECT: the drive / the window of cylinders / the cracking cylinder / the engineer's face
//  L1 context   "You see," the ONE red ring on the drive on a desk, then pull back | A researcher phones (call) | D coworker spins the chair
//               F snow, radiator steam, code scrolling | G row of computers | cam: pull_back_reveal, then researcher face with phone
//  L2 context   A monitor reboots again and again (rebooting) | D researcher frowns | cam: macro push_in then face
//  L3 mockery   A coworker laughs, leans back | D researcher deadpan | cam: HARD CUT 1 on "Rebooting?", then researcher
//  L4 mockery   A coworker points at the plug, it slides out (genius) | D others snicker (researcher smirk) | cam: push_in on the coworker + plug
//  L5 mockery   A researcher opens the code (opens), monitor scrolls | D coworker stops smiling | cam: face, macro on the code
//  L6 escalation A stamp glows on the file (stamp) | D researcher gasps | cam: pull_back_reveal from the stamp macro to his face
//  L7 escalation A four holes open in a window (4..holes) | D coworker leans in | cam: orbit the window, then coworker
//  L8 escalation A worm hops over computers, stops at the grey SIEMENS box (siemens) | D researcher points | cam: follow_object along the row
//  L9 wait      A coworker scratches his head | D researcher nods | cam: push_in on faces
//  L10 twist    A drive goes hand to hand to the plant's laptop (rides..drives) | D guard eats, ignoring | cam: follow_object, then guard
//  L11 twist    A dial needle swings past 1064 HZ SAFE (way past) | D cylinders shake harder | cam: fast move to the dial, then the window
//  L12 you_see  A worm records the dial needles | cam: x-ray dive through a dial into the cutaway, orbit
//  L13 analogy  A burglars tiptoe past the monitor showing an empty hallway (burglars) | D guard watches calmly | cam: pull_back_reveal
//  L14 twist    A engineer scratches his head at NORMAL | D guard shrugs | cam: push_in
//  L15 twist    A rows of cylinders crack one by one (machines..die) | D engineer drops the clipboard | cam: low angle, tilt_up_reveal to his face
//  L16 ending   A the last centrifuge bursts (apart) | D green lamps keep glowing, NORMAL sign | cam: push_in, then a held clean frame
import * as THREE from 'three';
import {Actor, FrameState, Light} from '../../toon/engine';
import {ArmTarget, drawToon, makeArms, Outfit, Pose, poseKey} from '../../toon/cast';
import {aim, at, blinkAt, Cam, camFromKeys, CamKey, clamp, E, EaseName, idle, lensFor, lerp, lerp3, ramp, talk, V3, walk} from '../../toon/motion';
import {headKeys, makeFades} from '../../toon/fade';
import {captionAt} from '../../toon/captions';
import {LIGHTS} from '../../toon/lights';
import {ACCENT, buildWorld, CONTROL, COLS, CUT, HALL, OFFICE, PLANT, World} from './world';
import wordsJson from '../../../public/voice/stuxnet.words.json';
import voiceJson from '../../../public/voice/stuxnet.json';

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
  researcher: {shirt: '#1f9e9a', pants: '#3a3f55', glasses: true, hair: 'side', hairCol: '#5a3a26', size: 'teen'},
  coworker: {shirt: '#f08a24', hood: '#f08a24', pants: '#3a3a48', beard: '#c2452a', hair: 'tuft', hairCol: '#c2452a', headphones: '#2a2a38', slim: true},
  engineer: {shirt: '#f4f4f8', shirt2: '#3a5f9a', pattern: 'cardigan', pants: '#6a6a78', hat: 'cap', hatCol: '#f2c230', hatLift: 0.25, moustache: true, hairCol: '#8a8a94'},
  burglarA: {shirt: '#7a4fc2', shirt2: '#f0e8ff', pattern: 'stripes', pants: '#2a2a38', shades: '#111118', hat: 'beanie', hatCol: '#1b1822', slim: true},
  burglarB: {shirt: '#7a4fc2', shirt2: '#2a2a38', pattern: 'stripes', pants: '#2a2a38', shades: '#111118', hat: 'beanie', hatCol: '#1b1822', size: 'teen'},
  guard: {shirt: '#27406b', pants: '#1f2f4e', hat: 'cap', hatCol: '#2f9c4a', hairCol: '#3a2a20', size: 'big', lanyard: '#ffd34a'},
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
  const i = idle(f, seed);
  const nth = HEADS.filter((h) => h.id === id).length + 1, key = nth > 1 ? `${id}#${nth}` : id;
  WANTED.push({key, p, pose});
  const ps: Pose = {blink: blinkAt(f, seed), headTilt: i.headTilt, bob: i.bob, ...pose, ...(EASED ? easedArms(key, FRAME) : {}), lean: (pose.lean ?? 0) + i.tilt};
  const h = headOf(CAST[id].size);
  // an actor the story fades out by hand (alpha < 1) is not judged by the framing fades: a tiny head is never "badly framed"
  HEADS.push({id, p: [p[0] + i.sway, p[1] + h.dy + (ps.bob ?? 0) * 2.25, p[2]], r: (extra.alpha ?? 1) < 1 ? 0.001 : h.r, moving: (ps.walk ?? -1) >= 0});
  return {key: poseKey(id, ps), draw: (g) => drawToon(g, CAST[id], ps), x: p[0] + i.sway, y: p[1], z: p[2], ...extra};
};

// ---------- places ----------
const sh = (o: V3, x: number, y: number, z: number): V3 => [o[0] + x, o[1] + y, o[2] + z];
const RS_O = sh(OFFICE, 0.9, 0, 0.4), CW_O = sh(OFFICE, -1.3, 0, 0.5);
const EN_C = sh(CONTROL, 0.7, 0, 0.1), GD_C = sh(CONTROL, -2.6, 0, 0.8);
const CW_P = sh(PLANT, -0.9, 0, 2.4), EN_P = sh(PLANT, 0.2, 0, 2.6), GD_P = sh(PLANT, 2.6, 0, 2.0);
const GD_H = sh(HALL, -1.0, 0, -1.0);
const headAt = (p: V3, id: string): V3 => [p[0], p[1] + headOf(CAST[id].size).dy, p[2]];
const RSH = headAt(RS_O, 'researcher'), CWH = headAt(CW_O, 'coworker'), ENC = headAt(EN_C, 'engineer'), GDC = headAt(GD_C, 'guard');
const ENP = headAt(EN_P, 'engineer'), GDP = headAt(GD_P, 'guard'), GDH = headAt(GD_H, 'guard');
const bx = (f: number) => lerp(HALL[0] + 5.2, HALL[0] - 4.6, ramp(f, 1580, 1712));          // burglars' x
const BGH = headAt([bx(1672), 0, 0.8], 'burglarA');
const DRIVE_DESK = sh(OFFICE, 1.9, 0.8, -1.4), FILE_AT = sh(OFFICE, 3.0, 0.85, -1.45), LC = sh(PLANT, 2.6, 0, -1);

// ---------- the beats ----------
export const B = {
  slid: cue(0, 'slid'), and0: cue(0, 'and'), shred: cue(0, 'shredded'), every0: cue(0, 'every'),
  you1: cue(1, 'you'), antiv: cue(1, 'antivirus'), gets: cue(1, 'gets'), call: cue(1, 'call'),
  cust: cue(2, 'customer'), says: cue(2, 'says'), keep: cue(2, 'keep'), reb2: cue(2, 'rebooting'),
  reb3: cue(3, 'rebooting'), that3: cue(3, 'that'), cow3: cue(3, 'coworker'),
  unpl: cue(4, 'unplugging'), gen: cue(4, 'genius'),
  res5: cue(5, 'researcher'), laugh5: cue(5, 'laugh'), he5: cue(5, 'he'), opens: cue(5, 'opens'),
  finds: cue(6, 'finds'), stolen: cue(6, 'stolen'), stamp: cue(6, 'stamp'),
  four: cue(7, '4'), holes: cue(7, 'holes'), nobody: cue(7, 'nobody'),
  worm: cue(8, 'worm'), exact: cue(8, 'exact'), siem: cue(8, 'siemens'), ign: cue(8, 'ignores'),
  wait: cue(9, 'wait'), mill: cue(9, 'millions'), comp9: cue(9, 'computers'), hunt: cue(9, 'hunt'),
  yes: cue(10, 'yes'), rides: cue(10, 'rides'), nat: cue(10, 'natanz'), waits: cue(10, 'waits'),
  spins: cue(11, 'spins'), hz: cue(11, '1410'), way: cue(11, 'way'), safe: cue(11, 'safe'),
  rec: cue(12, 'records'), normal12: cue(12, 'normal'),
  replays: cue(13, 'replays'), like: cue(13, 'like'), foot: cue(13, 'footage'), burg: cue(13, 'burglars'), past: cue(13, 'past'),
  eng: cue(14, 'engineers'), blame: cue(14, 'blame'),
  thou: cue(15, '1000'), mach: cue(15, 'machines'), die: cue(15, 'die'),
  green: cue(16, 'green'), last: cue(16, 'last'), spin16: cue(16, 'spins'), apart: cue(16, 'apart'),
};
const DIVE0 = LS(12) - 15;                                // the x-ray dive (through a dial into the cutaway)
const CUT1 = LS(3);                                       // hard cut #1 (on a word onset)

// ---------- camera ----------
type Shot = {f: number; pos: V3; look: V3; fov: number; roll?: number; move?: number; ease?: EaseName; cut?: boolean;
  drift?: {pos?: V3; look?: V3; fov?: number; roll?: number; orbit?: number}; free?: boolean};
const orbitAbout = (pos: V3, look: V3, deg: number): V3 => {
  const a = (deg * Math.PI) / 180, x = pos[0] - look[0], z = pos[2] - look[2];
  return [look[0] + x * Math.cos(a) + z * Math.sin(a), pos[1], look[2] - x * Math.sin(a) + z * Math.cos(a)];
};
const add3 = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const towards = (a: V3, b: V3, t: number): V3 => lerp3(a, b, t);
const o = (x: number, y: number, z: number): V3 => sh(OFFICE, x, y, z), c = (x: number, y: number, z: number): V3 => sh(CONTROL, x, y, z);
const p = (x: number, y: number, z: number): V3 => sh(PLANT, x, y, z), h = (x: number, y: number, z: number): V3 => sh(HALL, x, y, z), xr = (x: number, y: number, z: number): V3 => sh(CUT, x, y, z);
const DIAL_W: V3 = c(-2.52, 1.35, -3.95);                  // the small dial the x-ray dive flies through (row 2, column 4)
const SHOTS: Shot[] = [
  // HOOK: frame 0 is the trick happening (drive sliding into the laptop, tag "1 THUMB DRIVE", NORMAL screen glowing behind)
  {f: 0, pos: c(-0.15, 1.4, 5.2), look: c(-0.15, 1.5, 1.2), fov: 52, roll: 0, move: 0, drift: {pos: [0.1, 0, -0.45], roll: 1, orbit: 3}},
  // second beat: the window, centrifuges shaking
  {f: B.and0 - 9, pos: c(3.4, 1.9, 3.2), look: c(4.8, 2.2, -4.0), fov: 40, roll: -1, move: 18, drift: {pos: [0.5, 0, -0.3], roll: 1}},
  // "shredded": the cracking cylinder
  {f: B.shred - 7, pos: c(4.4, 1.8, -1.6), look: c(4.85, 1.7, -6.1), fov: 32, roll: 1, move: 11, drift: {pos: [0.15, 0, -0.2], roll: -1}},
  // "every screen said fine": the engineer under the NORMAL screen
  {f: B.every0 - 6, ...aim(ENC, {X: 560, Y: 800, R: 165, fov: 38, az: 22, el: 3, roll: -1}), move: 18, drift: {roll: 1}},
  // "You see,": macro on the drive on the desk (the red ring)
  {f: LS(1), pos: o(2.0, 1.25, -0.05), look: DRIVE_DESK, fov: 30, roll: 0, move: 13, drift: {pos: [0.1, 0.05, -0.1]}},
  // pull back: the whole office (researcher phones, coworker spins)
  {f: B.antiv - 34, pos: o(2.6, 1.8, 4.5), look: o(0.3, 1.5, 0.0), fov: 46, roll: 1, move: 16, drift: {pos: [-0.3, 0, -0.3], roll: -1}},
  {f: B.gets - 4, ...aim(RSH, {X: 540, Y: 800, R: 170, fov: 38, az: -14, el: 2, roll: 1}), move: 12},
  // L2: the monitor that reboots
  {f: LS(2), pos: o(3.6, 1.5, 0.3), look: o(3.9, 1.38, -2.75), fov: 32, roll: -1, move: 12, drift: {pos: [0.15, 0, -0.2], roll: 1}},
  {f: B.keep - 4, ...aim(RSH, {X: 540, Y: 780, R: 200, fov: 36, az: 10, el: 0, roll: -1}), move: 17},
  // L3: HARD CUT 1 on "Rebooting?": the coworker laughing
  {f: CUT1, cut: true, ...aim(CWH, {X: 540, Y: 800, R: 185, fov: 38, az: 0, el: 3, roll: 1}), move: 0, drift: {roll: -1}},
  {f: B.that3 + 2, ...aim(RSH, {X: 420, Y: 820, R: 160, fov: 42, az: -8, el: 2, roll: -1}), move: 13},
  // L4: "Try unplugging it": the coworker and the plug post
  {f: LS(4) - 1, ...aim(CWH, {X: 690, Y: 840, R: 120, fov: 44, az: 6, el: 2, roll: 1}), move: 12, drift: {orbit: -6}},
  // L5: he doesn't laugh, he opens the code
  {f: LS(5), ...aim(RSH, {X: 540, Y: 800, R: 190, fov: 36, az: 14, el: 1, roll: -1}), move: 12},
  {f: B.he5 - 3, pos: o(2.5, 1.5, 0.3), look: o(2.75, 1.4, -2.75), fov: 32, roll: 1, move: 11, drift: {pos: [0.2, 0, -0.2]}},
  // L6: the stamp on the file, then pull back to his gasp
  {f: LS(6), pos: o(3.0, 1.2, -0.3), look: FILE_AT, fov: 30, roll: -1, move: 12, drift: {pos: [-0.1, 0.05, -0.1]}},
  {f: B.stolen - 3, ...aim(RSH, {X: 540, Y: 840, R: 150, fov: 40, az: -18, el: 2, roll: 1}), move: 17},
  // L7: four holes open in a window (orbit), then the coworker leans in
  {f: LS(7), pos: o(2.4, 2.1, 2.4), look: o(2.2, 2.15, -0.9), fov: 46, roll: -1, move: 12, drift: {orbit: 9}},
  {f: B.nobody - 4, ...aim(CWH, {X: 420, Y: 800, R: 200, fov: 38, az: 10, el: 2, roll: -1}), move: 12},
  // L8: the worm races along the row (follow), stops at the SIEMENS box, the researcher points
  {f: LS(8), pos: o(-2.6, 1.3, 3.4), look: o(-2.8, 0.7, 1.3), fov: 36, roll: 1, move: 12, drift: {pos: [5.3, 0, 0], look: [5.3, 0, 0], orbit: 0}},
  {f: B.exact - 6, pos: o(2.8, 1.5, 3.2), look: o(3.4, 0.7, 1.3), fov: 34, roll: -1, move: 12, drift: {pos: [0.15, 0, -0.2]}},
  {f: B.ign - 4, ...aim(RSH, {X: 540, Y: 820, R: 165, fov: 38, az: -12, el: 2, roll: 1}), move: 17},
  // L9: "Wait, a virus that skips millions..."
  {f: LS(9), ...aim(CWH, {X: 540, Y: 800, R: 190, fov: 38, az: -10, el: 2, roll: 1}), move: 12},
  {f: B.comp9 - 5, ...aim(RSH, {X: 540, Y: 820, R: 170, fov: 38, az: 12, el: 0, roll: -1}), move: 12},
  // L10: the drive goes hand to hand in the plant (follow), then the guard who ignores it all
  {f: LS(10), pos: p(-0.3, 1.4, 5.3), look: p(-0.4, 1.15, 2.4), fov: 36, roll: 1, move: 14, drift: {pos: [0.5, 0.0, -0.5], look: [0.1, -0.1, 0.5], orbit: 0}},
  {f: B.rides + 24, ...aim(GDP, {X: 600, Y: 800, R: 170, fov: 40, az: 14, el: 2, roll: -1}), move: 17},
  // L11: whip to the dial, the needle swings past safe; the window shakes
  {f: LS(11), pos: c(2.6, 2.0, 0.4), look: c(2.55, 1.75, -3.93), fov: 34, roll: -1, move: 14, drift: {pos: [0.0, 0.0, -0.3]}},
  {f: B.hz + 20, pos: c(5.6, 1.8, 2.2), look: c(4.8, 2.2, -4.0), fov: 40, roll: 1, move: 12, drift: {orbit: 7}},
  // L12: x-ray dive through a dial into the cutaway
  {f: DIVE0, pos: c(-2.52, 1.38, -1.5), look: DIAL_W, fov: 42, roll: 0, move: 11, ease: 'smooth', free: true},
  {f: DIVE0 + 11, pos: xr(-2.52, 1.4, 4.4), look: xr(-1.5, 1.3, -1.5), fov: 50, roll: 0, move: 13, ease: 'smooth', free: true},
  {f: B.rec - 6, pos: xr(1.2, 1.7, 3.6), look: xr(0, 1.2, -2.6), fov: 46, roll: 1, move: 12, ease: 'smooth', drift: {orbit: 14, pos: [0, 0.1, 0]}},
  // L13: the analogy: the monitor, pull back to the hallway, the guard, the burglars
  {f: LS(13), pos: h(-2.3, 1.6, 1.8), look: h(-2.6, 1.55, -2.85), fov: 34, roll: -1, move: 14, drift: {orbit: 4}},
  {f: B.like - 5, pos: h(1.2, 1.9, 6.0), look: h(-0.8, 1.3, -0.5), fov: 48, roll: 1, move: 16, drift: {orbit: -6}},
  {f: B.foot - 4, ...aim(GDH, {X: 600, Y: 820, R: 150, fov: 40, az: 10, el: 2, roll: -1}), move: 12},
  {f: B.burg - 4, ...aim(BGH, {X: 540, Y: 840, R: 125, fov: 42, az: 6, el: 1, roll: 1}), move: 12, drift: {pos: [-1.5, 0, 0], look: [-1.5, 0, 0], orbit: 0}},
  // L14: the engineer stares at NORMAL; the guard shrugs
  {f: LS(14), ...aim(ENC, {X: 540, Y: 820, R: 170, fov: 38, az: 24, el: 3, roll: 1}), move: 14},
  {f: B.blame - 3, ...aim(GDC, {X: 560, Y: 800, R: 170, fov: 38, az: -22, el: 2, roll: -1}), move: 12},
  // L15: the rows crack, low angle, then tilt up to the engineer dropping his clipboard
  {f: LS(15), pos: p(0.9, 0.5, 4.6), look: p(2.4, 1.9, -3.0), fov: 44, roll: -1, move: 14, drift: {orbit: 5}},
  {f: B.die - 2, ...aim(ENP, {X: 540, Y: 800, R: 150, fov: 40, az: -14, el: 0, roll: 1}), move: 17},
  // L16: the ending: green lamps on every cylinder, then the last one
  {f: LS(16), pos: p(-1.4, 1.6, 5.6), look: p(1.6, 1.5, -1.0), fov: 46, roll: 1, move: 13, drift: {orbit: -8}},
  {f: B.last - 5, pos: p(1.1, 1.7, 3.6), look: p(2.7, 1.5, -1.0), fov: 40, roll: -1, move: 12, drift: {fov: -5, orbit: 0, pos: [0.2, 0, -0.6]}},
];
function keysFrom(shots: Shot[], end: number): CamKey[] {
  const K: CamKey[] = [];
  shots.forEach((s, i) => {
    const next = shots[i + 1], nf = next ? next.f : end;
    const move = s.cut ? 0 : Math.max(5, Math.min(s.move ?? 12, nf - s.f - 2));
    const arrive = s.f + move;
    if (s.cut) K.push({f: s.f, pos: s.pos, look: s.look, fov: s.fov, roll: s.roll ?? 0, cut: true});
    else K.push({f: arrive, pos: s.pos, look: s.look, fov: s.fov, roll: s.roll ?? 0, ease: s.ease ?? 'outHard'});
    const d = s.drift ?? {};
    const dEnd = next?.cut ? nf - 1 : nf;
    const from = s.cut ? s.f : arrive;
    if (dEnd > from) {
      const orb = d.orbit ?? (i % 2 ? 1 : -1) * Math.min(10, 0.18 * (dEnd - from));
      K.push({f: dEnd, pos: add3(orbitAbout(s.pos, s.look, orb), d.pos ?? towards([0, 0, 0], [s.look[0] - s.pos[0], s.look[1] - s.pos[1], s.look[2] - s.pos[2]], 0.03)),
        look: add3(s.look, d.look ?? [0, 0, 0]), fov: s.fov + (d.fov ?? -1.5), roll: (s.roll ?? 0) + (d.roll ?? 0), ease: 'smooth'});
    }
  });
  return K;
}
/** every camera key stays inside its set (the sets are rooms) */
const inside = (k: CamKey): CamKey => {
  const cl = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
  const [lx, , lz] = k.look;
  if (lz < -6 && Math.abs(lx - CUT[0]) < 8 && lz > -21) return {...k, pos: [cl(k.pos[0], CUT[0] - 5.4, CUT[0] + 5.4), cl(k.pos[1], 0.5, 4.4), cl(k.pos[2], CUT[2] - 6.4, CUT[2] + 9)]};
  if (lx < 30) return {...k, pos: [cl(k.pos[0], OFFICE[0] - 4.6, OFFICE[0] + 4.6), cl(k.pos[1], 0.3, 3.2), cl(k.pos[2], -3.5, 6.6)]};
  if (lx < 90) return {...k, pos: [cl(k.pos[0], CONTROL[0] - 5.4, CONTROL[0] + 5.4), cl(k.pos[1], 0.3, 3.9), cl(k.pos[2], -3.5, 6.6)]};
  if (lx < 150) return {...k, pos: [cl(k.pos[0], PLANT[0] - 5.2, PLANT[0] + 5.4), cl(k.pos[1], 0.3, 5.5), cl(k.pos[2], -28, 6.6)]};
  return {...k, pos: [cl(k.pos[0], HALL[0] - 4.4, HALL[0] + 4.4), cl(k.pos[1], 0.3, 3.0), cl(k.pos[2], -3.4, 6.6)]};
};
const FREE = new Set(SHOTS.filter((s) => s.free).map((s) => s.f));
const KEYS = keysFrom(SHOTS, DURATION).map((k) => (FREE.has(k.f) || SHOTS.some((s) => s.free && s.f + (s.move ?? 12) === k.f) ? k : inside(k)));
KEYS.forEach((k, i) => { if (i && k.f < KEYS[i - 1].f) throw new Error(`camera keys out of order at frame ${k.f}`); });
const KICKS = [{f: B.shred, a: 0.5}, {f: B.apart - 2, a: 0.6}];
export const camAt = (f: number): Cam => camFromKeys(KEYS, f, {kicks: KICKS, creep: 0});

// ---------- sections, light ----------
type Section = 'office' | 'control' | 'cut' | 'plant' | 'hall';
const sectionAt = (cam: Cam): Section => {
  const [lx, , lz] = cam.look;
  if (lz < -6.5 && lz > -21 && Math.abs(lx - CUT[0]) < 8) return 'cut';
  return lx < 30 ? 'office' : lx < 90 ? 'control' : lx < 150 ? 'plant' : 'hall';
};
const CUT_LIGHT: Light = {sky: '#b8f4ee', ground: '#2a6a7a', hemi: 1.3, sun: '#dffcff', sunI: 0.7, az: 60, el: 70, fog: '#0f3a4a', fogNear: 25, fogFar: 90,
  skyTop: '#0f2a3a', skyHor: '#1f5a6a', sat: 1.15, lift: '#04121c', vig: 0.24};
const LIGHT: Record<Section, Light> = {office: LIGHTS.interior, control: LIGHTS.interior, plant: LIGHTS.stage, hall: LIGHTS.night, cut: CUT_LIGHT};

// ---------- the ONE red ring (hand-drawn, on the thumb drive at "You see,") ----------
function ringGeo(center: THREE.Vector3, cam: Cam, rx: number, ry: number, pr: number) {
  const fwd = new THREE.Vector3(cam.pos[0] - center.x, cam.pos[1] - center.y, cam.pos[2] - center.z).normalize();
  const right = new THREE.Vector3(0, 1, 0).cross(fwd).normalize(), up = fwd.clone().cross(right).normalize();
  const pts: THREE.Vector3[] = [], n = 48, a0 = 2.2, span = Math.PI * 2 * 1.08 * pr;
  for (let i = 0; i <= n; i++) {
    const a = a0 + span * (i / n), w = 1 + 0.06 * Math.sin(a * 3 + 1) + 0.08 * (i / n);
    pts.push(center.clone().addScaledVector(right, Math.cos(a) * rx * w).addScaledVector(up, Math.sin(a) * ry * w).addScaledVector(fwd, 0.04));
  }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 64, 0.0055, 6, false);
}

// ---------- world animation ----------
let W: World | null = null;
const show = (m: THREE.Object3D, on: boolean) => { m.visible = on; };
const RING0 = LS(1) - 2, RING1 = B.antiv + 2;
/** where the thumb drive is at frame f */
function driveAt(f: number): {pos: V3; rot: number; on: boolean} {
  if (f < B.and0 + 60 + 100) {                              // the hook: slides into the laptop port
    if (f < LS(1) - 1) { const t = E.smooth(ramp(f, 6, B.slid + 6)); return {pos: c(lerp(-1.0, -0.78, t), 0.82, 1.15), rot: 0, on: true}; }
    return {pos: DRIVE_DESK, rot: 0.5, on: f < LS(10) - 2};
  }
  return {pos: DRIVE_DESK, rot: 0.5, on: f < LS(10) - 2};
}
function updateWorld(f: number) {
  const w = W as World, cam = camAt(f), camV = new THREE.Vector3(...cam.pos);
  // scrolling code on every monitor
  w.scroll.forEach((t, i) => { t.offset.y = -((f * (0.006 + (i % 3) * 0.002)) % 1); });
  // the reboot monitor: reboots again and again in L2-L3, plain code otherwise
  const ph = f % 24;
  w.rebootMon.material = f >= LS(2) - 4 && f < B.gen ? (ph < 15 ? w.matBoot : ph < 20 ? w.matBoot2 : w.matCode) : w.matCode;
  // the thumb drive
  const dr = driveAt(f);
  show(w.drive, f >= LS(10) - 2 ? true : dr.on);
  let dpos = dr.pos, drot = dr.rot;
  if (f >= LS(10) - 2 && f < LS(11) + 0) {
    const hand: V3 = p(-0.38, 1.02, 2.45), port: V3 = p(-0.66, 0.9, 3.3), start: V3 = p(-1.2, 1.0, 2.4);
    const t1 = E.smooth(ramp(f, B.yes, B.rides + 2)), t2 = E.smooth(ramp(f, cue(10, 'drives'), cue(10, 'into') + 10));
    dpos = f < B.rides ? lerp3(start, hand, t1) : lerp3(hand, port, t2); drot = 0;
    w.drive.position.set(...dpos); w.drive.rotation.set(0, drot, 0);
  } else if (f >= LS(11)) show(w.drive, false);
  if (f < LS(10) - 2) { w.drive.position.set(...dpos); w.drive.rotation.set(0, drot, 0); }
  // the ring
  const rOn = f >= RING0 && f < RING1 + 14;
  show(w.ring, rOn);
  if (rOn) {
    const pr = clamp((f - RING0) / 10), cen = new THREE.Vector3(DRIVE_DESK[0], DRIVE_DESK[1], DRIVE_DESK[2]);
    w.ring.geometry.dispose(); w.ring.geometry = ringGeo(cen, cam, 0.15, 0.09, pr);
    (w.ring.material as THREE.MeshBasicMaterial).opacity = 1 - ramp(f, RING1, RING1 + 14);
  }
  // hook: the laptop glows, the centrifuges in the window shake and the middle one cracks
  (w.laptopGlow.material as THREE.MeshToonMaterial).emissiveIntensity = 0.7 + 0.25 * Math.sin(f * 0.3);
  const crackT = (j: number): number => {
    if (j < 3) return j === 1 ? B.shred : j === 2 ? B.shred + 14 : 99999;
    const k = Math.floor((j - 3) / 2), s = (j - 3) % 2;
    return j === 4 ? 99999 : LS(15) + 4 + (7 - k) * 5.5 + s * 2.5;
  };
  w.cyl.forEach((g, j) => {
    const b0 = g.userData.b0 ?? (g.userData.b0 = g.position.x), z0 = g.userData.z0 ?? (g.userData.z0 = g.position.z);
    const ct = crackT(j), cracked = f >= ct;
    let amp = 0.004;
    if (j < 3) amp = f < LS(1) ? 0.012 + 0.05 * E.smooth(ramp(f, 30, 120)) : f >= LS(11) && f < LS(12) ? 0.03 + 0.07 * E.smooth(ramp(f, B.spins, B.hz + 40)) : 0.006;
    else {
      amp = f >= LS(15) ? (cracked ? 0.015 : 0.03) : 0.004;
      if (j === 4 && f >= B.spin16) amp = 0.02 + 0.1 * E.in(ramp(f, B.spin16, B.apart));
      if (j === 4 && f >= B.apart - 2) amp = 0;
    }
    g.position.x = b0 + amp * Math.sin(f * 1.7 + j * 2.1); g.position.z = z0 + amp * 0.6 * Math.sin(f * 2.3 + j);
    g.rotation.z = cracked && j !== 4 ? (j % 2 ? -1 : 1) * 0.05 * E.smooth(ramp(f, ct, ct + 10)) : 0;
    w.cylCrack[j].visible = cracked;
    w.cylLamp[j].material = j >= 3 && f < LS(15) && f >= LS(10) && (f + j * 7) % 44 > 38 ? w.lampOff : w.lampOn;
    if (j === 4) g.visible = f < B.apart - 1;
  });
  // the last centrifuge bursts into pieces on "apart"
  const fb = B.apart - 1;
  w.chunks.forEach((ch, i) => {
    const t = (f - fb) / 30;
    if (t < 0) { ch.position.set(0, -50, 0); return; }
    const a = i * 1.05 + 0.4, vx = Math.cos(a) * (0.6 + 0.25 * (i % 3)), vz = Math.sin(a) * 0.5, vy = 2.6 + (i % 3) * 0.7;
    const tl = Math.min(t, (vy + Math.sqrt(vy * vy + 2 * 9.8 * 1.4)) / 9.8);
    const y = Math.max(0.17, LC[1] + 1.4 + vy * tl - 4.9 * tl * tl);
    ch.position.set(LC[0] + vx * tl, y, LC[2] + vz * tl); ch.rotation.set(tl * 5 + i, tl * 4, tl * 3);
  });
  w.puff.forEach((m, i) => {
    const t = (f - fb - i * 2) / 15;
    if (t < 0 || t > 1) { m.position.set(0, -50, 0); return; }
    m.position.set(LC[0] + Math.cos(i * 1.7) * 0.5 * t, LC[1] + 0.8 + t * 1.2, LC[2] + Math.sin(i * 1.7) * 0.4 * t); m.scale.setScalar(0.4 + t * 0.9);
    (m.material as THREE.MeshToonMaterial).opacity = 0.85 * (1 - t);
  });
  w.plantLamps.forEach((l, i) => { l.material = f < LS(16) && f > LS(10) && f < LS(11) && (f + i * 9) % 50 > 42 ? w.lampOff : w.lampOn; });
  show(w.normalSign, f >= LS(15));
  // office: chair spin, steam, snow, plug, stamp glow, holes, the worm
  w.chair.rotation.y = f * 0.05 + 6 * E.smooth(ramp(f, LS(1) + 6, B.call + 30)) - 4 * E.smooth(ramp(f, LS(3), LS(3) + 20));
  w.steam.forEach((s, i) => { const t = ((f * 0.012 + i * 0.2) % 1); s.position.set(-0.9 + (i - 2) * 0.26 + Math.sin(t * 6 + i) * 0.05, 0.9 + t * 1.15, -3.55); s.scale.setScalar(0.5 + t); (s.material as THREE.MeshToonMaterial).opacity = 0.7 * (1 - t) * ramp(t, 0, 0.1); });
  w.snow.forEach((s, i) => { const t = ((f * 0.01 + i * 0.137) % 1); s.position.set(-0.9 + ((i % 7) - 3) * 0.27 + Math.sin(f * 0.05 + i) * 0.04, 2.75 - t * 1.4, -3.83); });
  const pl = E.smooth(ramp(f, B.gen - 4, B.gen + 10));
  w.plug.position.set(0, 1.0 - 0.1 * pl, 0.22 + 0.42 * pl); w.plug.rotation.x = 0.4 * pl;
  const sg = f >= LS(6) && f < LS(7) ? 0.22 + 0.5 * E.smooth(ramp(f, B.finds, B.stamp)) + 0.15 * Math.sin(f * 0.4) : 0;
  (w.stampGlow.material as THREE.MeshBasicMaterial).opacity = clamp(sg, 0, 0.8); w.stampGlow.scale.setScalar(1 + 0.2 * Math.sin(f * 0.4));
  w.holeWin.visible = f >= LS(7) - 3 && f < LS(8) + 2;
  w.holeWin.scale.setScalar(Math.max(0.001, E.smooth(ramp(f, LS(7) - 3, LS(7) + 6)) * (1 - ramp(f, LS(8) - 6, LS(8) + 2))));
  w.holeWin.position.y = 2.15 + 0.03 * Math.sin(f * 0.12);
  w.holes.forEach((hm, i) => { const t = E.smooth(ramp(f, B.four + i * 9, B.four + i * 9 + 9)); hm.scale.set(Math.max(0.001, t), 1, Math.max(0.001, t)); });
  // worm (office strip): races left to right, hopping over each computer, stops at the SIEMENS box
  const wormOn = f >= LS(8) && f < LS(9) + 30;
  const wx = (g: number) => lerp(-3.5, 3.0, E.smooth(ramp(g, LS(8) + 2, B.siem)));
  w.worm.forEach((m, i) => {
    if (!wormOn) { m.position.set(0, -50, 0); return; }
    const g = f - i * 2.4, x = wx(g), hop = w.strip.reduce((a, cc) => a + Math.max(0, 1 - Math.pow((x - (cc.position.x + 0.1)) / 0.5, 2)) * 0.34, 0);
    m.position.set(OFFICE[0] + x, 0.66 + hop + 0.03 * Math.sin(f * 0.6 + i * 0.9), OFFICE[2] + 1.3 + 0.06 * Math.sin(g * 0.3));
    m.scale.setScalar(1 + 0.08 * Math.sin(f * 0.5 - i));
  });
  // control room: the wall needles twitch, the fan turns, the hero dial swings past safe
  w.wallNeedles.forEach((n, i) => { n.rotation.z = 0.25 + 0.22 * Math.sin(f * 0.07 + i * 1.3) + 0.05 * Math.sin(f * 0.4 + i); });
  const sw = E.smooth(ramp(f, B.spins, B.way + 6)), jit = f >= B.way ? 0.05 * Math.sin(f * 1.3) : 0;
  w.heroNeedle.rotation.z = f < LS(11) ? 0.55 + 0.04 * Math.sin(f * 0.2) : f < LS(12) ? lerp(0.55, -1.85, sw) + jit : 0.55;
  w.fan.rotation.y = f * 0.15;
  w.ctlLamps.forEach((l, i) => { l.scale.setScalar(1 + 0.15 * Math.sin(f * 0.1 + i)); });
  // hall: the clock ticks, the sack follows the second thief
  w.clockHand.rotation.z = -Math.floor(f / 30) * 0.1047;
  const bOn = f >= 1560 && f < 1725;
  show(w.sack, bOn); w.sack.position.set(bx(f) + 1.25 + 0.4, 0.55, 0.95); w.sack.rotation.y = 0; w.sack.lookAt(camV.x, 0.55, camV.z);
  w.monitorFace.scale.set(1, 1, 1);
  // cutaway: dials twitch, yellow readings fly into the worm, the worm coils and listens
  w.cutDials.forEach((n, i) => { n.rotation.z = 0.2 + 0.7 * Math.sin(f * 0.09 + i * 1.4); });
  w.cutDots.forEach((d, i) => {
    const t = (f * 0.028 + i * 0.125) % 1, si = i % 5, from = xr(-3.4 + si * 1.7, 2.1 + (si % 2) * 0.5, -6.6), to = xr(0, 0.9, -2.2);
    const pp = lerp3(from, to, E.smooth(t)); d.position.set(pp[0], pp[1] + 0.3 * Math.sin(t * Math.PI), pp[2]); d.scale.setScalar(Math.sin(t * Math.PI) ** 0.5 + 0.01);
  });
  w.cutWorm.forEach((m, i) => {
    const a = -i * 0.5 + f * 0.012;
    m.position.set(CUT[0] + Math.cos(a * 1.0) * (1.6 - i * 0.07), 0.38 + 0.05 * Math.sin(f * 0.2 + i), CUT[2] - 2.2 + Math.sin(a) * 1.2);
    m.scale.setScalar(1 + 0.05 * Math.sin(f * 0.3 + i));
  });
  // the clipboard: in the engineer's hand, drops on "die"
  const drop = E.in(ramp(f, B.die, B.die + 12)), inPlant = f >= LS(15);
  show(w.clip, inPlant && f < B.apart);
  w.clip.position.set(EN_P[0] + 0.34, 0.95 - 0.78 * drop, EN_P[2] + 0.18); w.clip.rotation.set(-0.3 * drop, 0.2, 1.4 * drop); w.clip.lookAt(camV.x, w.clip.position.y, camV.z); w.clip.rotateZ(1.2 * drop);
  void COLS; void ACCENT;
}

// ---------- actors ----------
const walkIn = (from: V3, to: V3, f0: number, f1: number, f: number): {p: V3; w: number} => {
  const t = E.smooth(ramp(f, f0, f1)); const moving = f > f0 && f < f1;
  const seg = Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]);
  return {p: lerp3(from, to, t), w: moving ? walk(f, f0, 2.2, 0.55, t * seg).phase : -1};
};
function actors(f: number, sec: Section): Actor[] {
  const out: Actor[] = [];
  if (sec === 'office') {
    const phone = f >= B.gets - 4 && f < B.says + 6, reading = f >= B.he5 - 2 && f < LS(7);
    const rex = at<Pose['expr']>([[0, 'neutral'], [B.gets - 4, 'think'], [B.keep - 3, 'worried'], [B.reb3 + 2, 'deadpan'], [B.gen, 'sly'], [LS(5), 'deadpan'], [B.he5, 'think'], [B.finds, 'shock'],
      [LS(7), 'worried'], [LS(8), 'think'], [B.exact - 8, 'smug'], [B.ign - 3, 'grin'], [B.mill + 8, 'smile']], f);
    out.push(actor('researcher', RS_O, {expr: rex, armL: phone ? 'ear' : reading ? 'hold' : f >= B.ign - 8 && f < LS(9) ? 'hang' : 'hang',
      armR: f >= B.exact - 8 && f < LS(9) ? 'point' : reading ? 'hold' : 'hold', look: f >= B.he5 - 2 && f < LS(8) ? 0.6 : f >= B.exact - 8 && f < LS(9) ? 0.9 : 0,
      props: phone ? ['phone'] : !reading && !(f >= B.exact - 8 && f < LS(9)) ? ['mug'] : [], lean: reading ? 4 : 0}, f, 1,
      {alpha: 1 - E.smooth(ramp(f, LS(8) - 10, LS(8) - 2)) * (1 - E.smooth(ramp(f, B.exact - 20, B.exact - 10)))}));
    const cex = at<Pose['expr']>([[0, 'smug'], [LS(1) + 20, 'grin'], [LS(3) - 2, 'laugh'], [B.gen, 'sly'], [B.opens, 'deadpan'], [LS(6), 'neutral'], [B.nobody - 6, 'worried'], [B.nobody + 20, 'shock'], [LS(9), 'think'], [B.mill + 10, 'worried']], f);
    const laugh = f >= LS(3) - 2 && f < LS(4) - 4;
    out.push(actor('coworker', CW_O, {expr: cex, armR: laugh ? 'cross' : f < LS(3) - 4 ? 'hold' : 'hip', armL: f >= LS(4) - 3 && f < LS(5) + 2 ? 'point' : laugh ? 'cross' : 'hip',
      lean: laugh ? -7 * Math.sin(f * 0.37) : f >= B.nobody - 6 && f < LS(8) ? 8 : f < LS(3) - 4 ? 5 * Math.sin(f * 0.13) : 0,
      squash: laugh ? 0.025 * Math.sin(f * 0.74) : 0, talk: f >= LS(3) && f < LS(4) ? talk(f, LS(3), B.cow3) : 0,
      look: f >= LS(3) ? 0.5 : -0.3, armR2: f >= B.wait - 2 && f < LS(10) ? 'mouth' : undefined}, f, 2));
  } else if (sec === 'control') {
    const eex = at<Pose['expr']>([[0, 'worried'], [B.shred, 'shock'], [B.every0, 'think'], [B.spins - 3, 'worried'], [B.safe, 'shock'], [LS(14), 'think'], [B.eng + 20, 'worried'], [B.blame, 'think']], f);
    out.push(actor('engineer', EN_C, {expr: eex, armL: f >= B.shred - 3 && f < LS(1) ? 'up' : f >= LS(14) ? 'mouth' : 'hold', armR: 'hold', look: 0.2, lean: f >= B.shred ? 5 * Math.sin(f * 1.3) : 0}, f, 3));
    const shrug = f >= B.blame - 2;
    out.push(actor('guard', GD_C, {expr: shrug ? 'deadpan' : 'bored', armL: shrug ? 'shrug' : 'hang', armR: shrug ? 'shrug' : 'hold', props: shrug ? [] : ['pizza'], talk: shrug ? 0 : 0.35 + 0.35 * Math.sin(f * 0.6), look: -0.4}, f, 4));
  } else if (sec === 'plant') {
    if (f < LS(11)) {
      const cw = walkIn(sh(PLANT, -2.4, 0, 2.4), CW_P, LS(10) - 20, LS(10) + 2, f);
      out.push(actor('coworker', cw.p, {expr: 'sly', armR: f >= B.yes - 2 ? 'point' : 'hold', armL: 'hip', walk: cw.w, look: 0.6}, f, 2));
    }
    const give = f >= B.yes - 2 && f < LS(11);
    out.push(actor('engineer', f >= LS(15) ? EN_P : EN_P, {expr: f < LS(11) ? (f >= B.rides ? 'think' : 'neutral') : f < B.die - 6 ? 'shock' : f < B.apart ? 'worried' : 'shock',
      armL: give ? 'point' : f >= LS(15) ? 'hold' : 'hold', armR: f >= LS(15) && f < B.die ? 'hold' : 'hang', look: f < LS(11) ? -0.3 : 0.3, lean: f >= LS(15) ? 3 * Math.sin(f * 0.9) : 0}, f, 3));
    out.push(actor('guard', GD_P, {expr: f >= B.apart ? 'shock' : f >= LS(15) ? 'deadpan' : 'bored', armR: f >= B.apart ? 'up' : 'hold', armL: 'hang', props: f >= B.apart ? [] : ['pizza'],
      talk: f < LS(15) ? 0.35 + 0.35 * Math.sin(f * 0.6) : 0, look: -0.5}, f, 4,
      {alpha: 1 - E.smooth(ramp(f, LS(15) - 12, LS(15) - 4)) * (1 - E.smooth(ramp(f, B.die + 6, B.die + 18)))}));
  } else if (sec === 'hall') {
    out.push(actor('guard', GD_H, {expr: f >= B.foot ? 'deadpan' : 'bored', armL: 'hold', armR: 'hold', look: -0.7, props: f < B.replays ? ['pizza'] : []}, f, 4));
    const x1 = bx(f), mv = f > 1580 && f < 1712, dist = Math.abs(x1 - (HALL[0] + 5.2));
    const wp = mv ? walk(f, 1580, 1.4, 0.35, dist).phase : -1;
    out.push(actor('burglarA', [x1, 0, 0.8], {expr: 'sly', armL: 'hang', armR: 'hang', walk: wp, lean: -6, look: -0.6}, f, 5));
    out.push(actor('burglarB', [x1 + 1.25, 0, 0.95], {expr: 'grin', armL: 'hang', armR: 'hold', walk: wp, lean: -5, look: -0.6}, f, 6));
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
const cast = (f: number): {acts: Actor[]; hs: Head[]} => {
  const {acts, hs} = rawActors(f), al = headKeys(hs).map(([k]) => fade(k, f));
  return {acts: acts.map((a, i) => ({...a, alpha: (a.alpha ?? 1) * al[i]})), hs: hs.filter((_, i) => al[i] >= 0.3)};
};
/** heads on screen at f (world centre + radius): film/scripts/toon_faces.mjs checks captions and edges with it */
export function heads(f: number): Head[] {
  return cast(f).hs;
}
export const SHOT_COUNT = SHOTS.length;
export const STUXNET = {
  build: (e: Parameters<typeof buildWorld>[0]) => { W = buildWorld(e); return updateWorld; },
  frame: (f: number): FrameState => {
    const cam = camAt(f), sec = sectionAt(cam);
    const shadowAt: V3 = sec === 'office' ? o(0.5, 1, 0) : sec === 'control' ? c(0.5, 1, 1) : sec === 'plant' ? p(0.5, 1, 2) : sec === 'hall' ? h(0, 1, 0) : xr(0, 1, -2);
    return {cam, light: LIGHT[sec], dof: lensFor(cam), actors: cast(f).acts, shadowAt};
  },
};
