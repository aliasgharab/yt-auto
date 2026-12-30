// "fakepage": Dan Kaminsky's 2008 DNS flaw. Every beat is timed from the narration's word timings
// (public/voice/fakepage.words.json) with cue(line, word): actions land 0-3 frames before their word.
//
// ACTION TIMELINE (clause: action / reactor / FX / living background / foreground parallax / camera; SUBJECT = what the move aims at)
//  L0 "He asked the internet for a page that doesn't exist," f0: Dan types a fake address in the lab, hook banner FAKE PAGE, REAL BANK on the wall
//     / skeptic sips coffee / key clicks, screens scroll green text, server LEDs blink / blinds sway / mug + cables in front. cam: push_in.
//     SUBJECT Dan's face. "exist," the bank door on the big screen CRACKS (insert on the monitor, 2nd beat at 2 s). "and nearly stole every bank."
//     skeptic spits coffee (drops fly) / crowd leans in. SUBJECT skeptic's face.
//  L1 "2008. Dan Kaminsky finds a crack in the internet's phone book." wipe to the reception desk, macro of the giant notebook, pulls back
//     to Dan pointing at "DNS: PHONE BOOK" / crowd leans in / fan flutters sticky notes. cam: pull_back_reveal. SUBJECT notebook, then Dan.
//  L2 "Every provider keeps a notebook of addresses. Ask once, and it remembers for hours." clerk writes an address and closes the cover
//     on "Ask" / orbit. SUBJECT clerk's face, then the page insert, then clerk grinning.
//  L3 "Engineers laugh. 'Hack a notebook? Good luck, genius.'" wipe to lab, skeptic taps Dan's shoulder, mimes a tiny violin / crowd snickers. push_in.
//  L4 "A forger must guess a secret number first. One in 65,000." desk: clerk holds up the SECRET NUMBER sticky (sticky insert) / boss shakes head. push_in.
//  L5 "The boss shrugs. 'You'd need years of guessing.'" HARD CUT to lab: boss checks a plate-sized wristwatch (insert) / Dan stays calm, sips tea.
//  L6 "Dan stays calm. Then one night, he types a fake address." Dan taps enter (keyboard insert, the screen shows fake-7391.bank.com) / skeptic yawns. follow_object.
//  L7 "Then another. Then thousands, every second." wipe to the toy street: packets stream down cable roads at the notebook kiosk / clerk flips pages. speed_whip.
//  L8 "Wait, why would a fake page break a real bank?" lab: skeptic scratches his head / crowd shrugs. push_in.
//  L9 "Because the notebook has never seen it. So every guess is a brand new race." desk: low macro of the notebook tilts up to the clerk,
//     blank page, new race of toy cars on the desk / boss drops his pen. tilt_up_reveal.
//  L10 "Weeks later, he quietly flies in rivals from every big tech company." wipe to the glass boardroom, engineers file in / boss glares. moving_dissolve.
//  L11 "Secret meeting. Secret patch. Everyone fixes it the same day." whiteboard PATCH DAY, everyone presses the green button together / Dan smiles. foreground_wipe.
//  L12 "You see, the forged reply also says, I run the bank's whole address book." desk: THE ONE RED RING draws round the notebook on "You see,",
//     x-ray dive into the page where the fake note slides in / clerk accepts it. xray_dive.
//  L13 "It's like a receptionist who trusts any sticky note with the right number." the clerk IS the analogy (her own desk set):
//     she sticks the fake note on the bank page / a stranger grins at the desk. push_in.
//  L14 "And the bank's front door swings open onto a stranger's empty room." wipe to the toy street: bank.com door swings open, light and bills pour out,
//     Dan, skeptic and boss gape / camera pushes through the door onto one empty chair. push_through.
import * as THREE from 'three';
import {Actor, FrameState, Light} from '../../toon/engine';
import {ArmTarget, drawToon, makeArms, Outfit, Pose, poseKey} from '../../toon/cast';
import {aim, AimOpts, at, blinkAt, Cam, camFromKeys, CamKey, clamp, E, EaseName, idle, lensFor, lerp, lerp3, ramp, talk, V3, walk} from '../../toon/motion';
import {headKeys, makeFades} from '../../toon/fade';
import {captionAt} from '../../toon/captions';
import {LIGHTS} from '../../toon/lights';
import {BANK, BOARD, buildWorld, BUTTON, DESK, LAB, NB_DESK, NB_H, NB_NET, NB_W, NET, World} from './world';
import wordsJson from '../../../public/voice/fakepage.words.json';
import voiceJson from '../../../public/voice/fakepage.json';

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
export const DURATION = WORDS[WORDS.length - 1].f + 30 + 25;      // the last word + the punchline holds ~0.85 s

// ---------- cast ----------
const CAST: Record<string, Outfit> = {
  dan: {shirt: '#f08a24', hood: '#d9731a', pants: '#34496e', hair: 'side', hairCol: '#3a2a20', beard: '#3a2a20', glasses: true},
  skeptic: {shirt: '#2fa39a', lanyard: '#e8584a', pants: '#4a4a58', slim: true, hair: 'comb', hairCol: '#5a3a26'},
  boss: {shirt: '#6a3fa0', tie: '#c8402e', pants: '#2f2a48', size: 'big', round: true, hair: 'none'},
  clerk: {shirt: '#f2d23a', shirt2: '#fff1c8', pattern: 'cardigan', pants: '#7a4a6a', size: 'kid', hair: 'curly', hairCol: '#7a4a2a', cheeks: '#f4a0a0'},
  crowd: {shirt: '#8a8a94', lanyard: '#3fb84a', pants: '#3a3a48', hair: 'tuft', hairCol: '#4a3326'},
  crowd2: {shirt: '#9a9aa4', lanyard: '#3fb84a', pants: '#4a4a58', size: 'teen', glasses: true, hair: 'curly', hairCol: '#2d2018'},
  crowd3: {shirt: '#7a7a86', lanyard: '#3fb84a', pants: '#3a3a48', size: 'kid', hair: 'side', hairCol: '#8a4a2a'},
  stranger: {shirt: '#3a3a4a', hood: '#2a2a34', pants: '#2a2a34', hairCol: '#2a2020', hair: 'none'},
};
type Size = 'kid' | 'teen' | 'adult' | 'big';
const PX = 2.25 / 1000;
/** head centre above the soles (m) and head radius (m) for a card size (cast.ts geometry) */
const headOf = (size: Size = 'adult') => {
  const sc = size === 'kid' ? 0.74 : size === 'teen' ? 0.88 : 1, R = size === 'kid' ? 128 : 112;
  const py = 975 - (975 - (535 - 0.82 * R)) * sc;
  return {dy: (1000 - py) * PX - 2.25 * 0.025, r: R * 1.06 * sc * PX};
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
  HEADS.push({id, p: [p[0] + i.sway, p[1] + h.dy + (ps.bob ?? 0) * 2.25, p[2]], r: h.r, moving: (ps.walk ?? -1) >= 0});
  return {key: poseKey(id, ps), draw: (g) => drawToon(g, CAST[id], ps), x: p[0] + i.sway, y: p[1], z: p[2], ...extra};
};

// ---------- places ----------
const L = (x: number, z: number): V3 => [LAB[0] + x, 0, z], D = (x: number, z: number): V3 => [DESK[0] + x, 0, z];
const Bd = (x: number, z: number): V3 => [BOARD[0] + x, 0, z], N = (x: number, z: number): V3 => [NET[0] + x, 0, z];
const DAN_L = L(-1.7, -2.5), SKEP_L = L(1.5, -2.0), BOSS_L = L(3.1, -1.0), CR1_L = L(-3.6, -1.2), CR2_L = L(-4.6, 0.0), CR3_L = L(4.9, 0.4);
const CLERK_D = D(3.0, -2.4), DAN_D = D(0.5, -0.7), BOSS_D = D(-2.0, -0.2), CR1_D = D(-3.5, -0.8), CR2_D = D(-4.5, 0.3), STR_D = D(1.4, 0.6);
const DAN_B = Bd(3.4, -3.4), BOSS_B = Bd(-2.8, -3.4);
const CLERK_N = N(-1.6, -1.9), DAN_N = N(-0.4, 3.2), SKEP_N = N(0.9, 3.8), BOSS_N = N(5.0, 3.4), CR_N = N(6.2, 4.2);
const hd = (p: V3, id: string): V3 => [p[0], p[1] + headOf(CAST[id].size).dy, p[2]];
const NBC = (o: V3): V3 => [o[0], NB_DESK[1] + NB_H * 0.5, o[2]];

// ---------- the beats ----------
export const B = {
  exist: cue(0, 'exist'), stole: cue(0, 'stole'), bank0: cue(0, 'bank'),
  kam: cue(1, 'kaminsky'), crack: cue(1, 'crack'), phone: cue(1, 'phone'),
  every: cue(2, 'every'), notebook2: cue(2, 'notebook'), addr: cue(2, 'addresses'), ask: cue(2, 'ask'), rem: cue(2, 'remembers'), hours: cue(2, 'hours'),
  eng: cue(3, 'engineers'), laugh: cue(3, 'laugh'), hack: cue(3, 'hack'), good: cue(3, 'good'), genius: cue(3, 'genius'),
  forger: cue(4, 'forger'), secret: cue(4, 'secret'), one: cue(4, 'one'), n65: cue(4, '65'),
  boss: cue(5, 'boss'), shrugs: cue(5, 'shrugs'), years: cue(5, 'years'), guessing: cue(5, 'guessing'),
  calm: cue(6, 'calm'), then6: cue(6, 'then'), types: cue(6, 'types'), fake6: cue(6, 'fake'), address6: cue(6, 'address'),
  another: cue(7, 'another'), thousands: cue(7, 'thousands'), second: cue(7, 'second'),
  wait: cue(8, 'wait'), why: cue(8, 'why'), fake8: cue(8, 'fake'), bank8: cue(8, 'bank'),
  because: cue(9, 'because'), never: cue(9, 'never'), seen: cue(9, 'seen'), brand: cue(9, 'brand'), race: cue(9, 'race'),
  weeks: cue(10, 'weeks'), quietly: cue(10, 'quietly'), rivals: cue(10, 'rivals'), company: cue(10, 'company'),
  secret11: cue(11, 'secret'), patch: cue(11, 'patch'), everyone: cue(11, 'everyone'), day: cue(11, 'day'),
  yousee: cue(12, 'you'), forged: cue(12, 'forged'), says: cue(12, 'says'), irun: cue(12, 'run'), book: cue(12, 'book'),
  its: cue(13, "it's"), recept: cue(13, 'receptionist'), sticky: cue(13, 'sticky'), number: cue(13, 'number'),
  and14: cue(14, 'and'), swings: cue(14, 'swings'), onto: cue(14, 'onto'), empty: cue(14, 'empty'), room: cue(14, 'room'),
};
const SET = (x: number) => (x < -50 ? 'net' : x < 50 ? 'lab' : x < 150 ? 'desk' : 'board');
type Section = 'lab' | 'desk' | 'board' | 'net';
const ORIGIN: Record<Section, V3> = {lab: LAB, desk: DESK, board: BOARD, net: NET};

// ---------- camera ----------
type Shot = {f: number; pos: V3; look: V3; fov: number; roll?: number; move?: number; ease?: EaseName; cut?: boolean; drift?: {pos?: V3; look?: V3; fov?: number; roll?: number; orbit?: number}};
const orbitAbout = (pos: V3, look: V3, deg: number): V3 => {
  const a = (deg * Math.PI) / 180, x = pos[0] - look[0], z = pos[2] - look[2];
  return [look[0] + x * Math.cos(a) + z * Math.sin(a), pos[1], look[2] - x * Math.sin(a) + z * Math.cos(a)];
};
const add3 = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const face = (f: number, head: V3, o: AimOpts, move = 12, drift?: Shot['drift'], cut = false): Shot => ({f, ...aim(head, o), move, drift, cut});
/** a face-less insert (macro of a named object doing something): camera at `pos` (relative to the look point) */
const macro = (f: number, look: V3, off: V3, fov: number, roll = 0, move = 12, drift?: Shot['drift']): Shot => ({f, pos: add3(look, off), look, fov, roll, move, drift});
const clerkHead = hd(CLERK_D, 'clerk'), clerkN = hd(CLERK_N, 'clerk');
const NBD = NBC(NB_DESK);
const SCR: V3 = [LAB[0] + 0.2, 2.0, -4.5], KEYB: V3 = [LAB[0] + 0.2, 1.1, -3.9];
const WATCH: V3 = [BOSS_L[0] - 0.55, 0.9, BOSS_L[2] + 0.35], BTN: V3 = [BOARD[0], 1.0, -1.0], WB: V3 = [BOARD[0] - 2.6, 3.0, -5.25];
const SHOTS: Shot[] = [
  // HOOK: frame 0 is Dan typing the fake address under the banner, the camera already pushing in
  face(0, hd(DAN_L, 'dan'), {X: 540, Y: 1130, R: 72, fov: 38, az: 0, el: 2, roll: -1}, 0, {pos: [0.1, 0, -0.5]}),
  macro(60, SCR, [1.5, 0.2, 6.5], 40, 1, 12, {pos: [-0.1, 0, -0.3]}),                                   // the door cracks on "exist,"
  face(100, hd(SKEP_L, 'skeptic'), {X: 540, Y: 860, R: 195, fov: 38, az: -12, el: 0, roll: 1}, 12),    // "stole": the spit take
  // L1
  macro(120, NBD, [0.8, 0.2, 5.5], 40, -1, 14, {pos: [0.5, 0.1, 1.4]}),                                // pull-back reveal of the notebook
  face(168, hd(DAN_D, 'dan'), {X: 690, Y: 900, R: 150, fov: 38, az: -4, el: 2, roll: -1}, 12, {orbit: 10}),
  // L2
  face(240, clerkHead, {X: 470, Y: 880, R: 175, fov: 38, az: -14, el: 3, roll: 1}, 12),
  macro(284, NBD, [-0.3, 0.2, 4.2], 38, -1, 12, {pos: [0.12, 0, -0.1]}),                               // she writes an address
  face(326, clerkHead, {X: 600, Y: 850, R: 205, fov: 38, az: 18, el: 0, roll: -1}, 12),
  // L3
  face(389, hd(SKEP_L, 'skeptic'), {X: 520, Y: 870, R: 140, fov: 40, az: 8, el: 2, roll: 1}, 14),
  face(438, hd(DAN_L, 'dan'), {X: 400, Y: 880, R: 190, fov: 38, az: 22, el: 1, roll: -1}, 12),
  // L4
  face(503, clerkHead, {X: 470, Y: 880, R: 150, fov: 40, az: -10, el: 2, roll: 1}, 14, {orbit: -9}),
  macro(542, [CLERK_D[0] + 0.8, 1.1, CLERK_D[2] + 0.6], [0.3, 0.1, 3.0], 36, -1, 11, {pos: [0.1, 0, -0.1]}),
  face(584, hd(BOSS_D, 'boss'), {X: 560, Y: 880, R: 170, fov: 40, az: -10, el: 1, roll: 1}, 12),
  // L5: the hard cut
  face(628, hd(BOSS_L, 'boss'), {X: 540, Y: 880, R: 175, fov: 40, az: 6, el: 1, roll: -1}, 0, undefined, true),
  macro(668, WATCH, [0, 0.1, 3.0], 36, 1, 11, {pos: [0.1, 0.05, -0.1]}),
  face(700, hd(DAN_L, 'dan'), {X: 470, Y: 890, R: 205, fov: 38, az: -14, el: 1, roll: -1}, 12),
  // L6
  face(752, hd(DAN_L, 'dan'), {X: 560, Y: 900, R: 175, fov: 38, az: 16, el: 1, roll: 1}, 12),                 // Dan types the fake address
  face(800, hd(SKEP_L, 'skeptic'), {X: 540, Y: 880, R: 150, fov: 40, az: 8, el: 1, roll: 1}, 12),
  // L7: the toy street
  {f: 822, pos: [NET[0] + 8.5, 1.5, 3.2], look: [NB_NET[0] + 1.5, 0.9, -1.8], fov: 36, roll: 1, move: 9, drift: {pos: [-1.2, 0.1, -0.4], orbit: -6}},
  face(866, clerkN, {X: 520, Y: 880, R: 175, fov: 38, az: 12, el: 1, roll: -1}, 11),
  // L8
  face(904, hd(SKEP_L, 'skeptic'), {X: 540, Y: 880, R: 165, fov: 40, az: -12, el: 1, roll: -1}, 14),
  face(944, hd(CR1_L, 'crowd'), {X: 560, Y: 880, R: 145, fov: 40, az: 12, el: 1, roll: 1}, 12),
  // L9: tilt up from the notebook to the clerk
  macro(978, NBD, [0.3, -0.4, 5.0], 40, 1, 12, {pos: [0, 0.2, 0.1]}),
  face(1020, clerkHead, {X: 540, Y: 880, R: 175, fov: 38, az: 12, el: 0, roll: -1}, 12),
  face(1062, hd(BOSS_D, 'boss'), {X: 520, Y: 880, R: 150, fov: 40, az: 6, el: 1, roll: 1}, 12),
  macro(1092, [DESK[0], 0.85, -2.2], [0.3, 0.5, 3.5], 36, -1, 11, {pos: [0, 0, -0.1]}),                         // the new race
  // L10: the glass boardroom
  face(1114, hd(Bd(-2.0, -3.4), 'crowd'), {X: 540, Y: 880, R: 105, fov: 44, az: 6, el: 10, roll: 1}, 14, {orbit: 12}),
  face(1172, hd(BOSS_B, 'boss'), {X: 540, Y: 880, R: 175, fov: 40, az: 10, el: 1, roll: -1}, 12),
  // L11
  face(1237, hd(DAN_B, 'dan'), {X: 700, Y: 900, R: 120, fov: 44, az: -12, el: 3, roll: -1}, 12),
  macro(1280, WB, [0.5, -0.3, 5.5], 42, 1, 12, {pos: [-0.1, 0, -0.1]}),
  macro(1306, BTN, [0.8, 0.9, 3.4], 36, -1, 10, {pos: [0, 0, -0.1]}),
  face(1336, hd(DAN_B, 'dan'), {X: 540, Y: 880, R: 200, fov: 38, az: -4, el: 1, roll: 1}, 12),
  // L12: the ONE red ring, then the x-ray dive into the page
  macro(1346, NBD, [0.4, 0.1, 6.6], 42, -1, 20, {pos: [0.1, 0, 0.1]}),
  macro(1378, [NB_DESK[0], NBD[1] - 0.1, NB_DESK[2]], [0.3, 0.2, 3.0], 34, 1, 9, {pos: [0, 0, -0.1]}),
  face(1428, clerkHead, {X: 540, Y: 870, R: 180, fov: 38, az: -14, el: 1, roll: -1}, 12),
  // L13: the analogy
  face(1486, clerkHead, {X: 520, Y: 870, R: 215, fov: 38, az: 10, el: 1, roll: 1}, 14),
  macro(1536, NBD, [0.2, 0.1, 4.0], 36, -1, 11, {pos: [0, 0, -0.1]}),
  face(1568, hd(STR_D, 'stranger'), {X: 540, Y: 880, R: 150, fov: 40, az: -10, el: 1, roll: 1}, 11),
  // L14: the biggest spectacle
  {f: 1592, pos: [BANK[0] + 0.5, 2.6, 5.8], look: [BANK[0], 2.4, BANK[2] + 2.0], fov: 46, roll: -1, move: 14, drift: {pos: [0, 0.3, -0.5]}},
  {f: 1624, pos: [BANK[0] - 0.6, 1.5, BANK[2] + 5.8], look: [BANK[0], 1.9, BANK[2] + 1.0], fov: 40, roll: 1, move: 12, drift: {pos: [0.2, 0.05, -0.8]}},
  {f: 1652, pos: [BANK[0] + 1.5, 1.9, BANK[2] + 6.2], look: [BANK[0] - 0.2, 1.6, BANK[2] + 0.6], fov: 40, roll: 0, move: 14, drift: {pos: [-0.3, 0, -0.9]}},
];
const SOFT = new Set([584, 700, 1062, 1306, 1346]);
function keysFrom(shots: Shot[], end: number): CamKey[] {
  const K: CamKey[] = [];
  shots = shots.map((s) => (SOFT.has(s.f) ? {...s, ease: 'smooth' as EaseName, move: Math.max(s.move ?? 16, 24)} : s));
  shots.forEach((s, i) => {
    const next = shots[i + 1], nf = next ? next.f : end;
    const arrive = s.f + (s.move === 0 ? 0 : Math.max(s.move ?? 16, 16));
    if (s.cut) K.push({f: s.f, pos: s.pos, look: s.look, fov: s.fov, roll: s.roll ?? 0, cut: true});
    else K.push({f: arrive, pos: s.pos, look: s.look, fov: s.fov, roll: s.roll ?? 0, ease: s.ease ?? 'outHard'});
    const d = s.drift ?? {}, dEnd = next?.cut ? nf - 1 : nf, from = s.cut ? s.f : arrive;
    if (dEnd > from) {
      const orb = d.orbit ?? (i % 2 ? 1 : -1) * Math.min(12, 0.22 * (dEnd - from));
      K.push({f: dEnd, pos: add3(orbitAbout(s.pos, s.look, orb), d.pos ?? [0, 0, 0]), look: add3(s.look, d.look ?? [0, 0, 0]), fov: s.fov + (d.fov ?? -1.5), roll: (s.roll ?? 0) + (d.roll ?? 0), ease: 'smooth'});
    }
  });
  return K;
}
/** every camera key stays inside its set: rooms have walls, the street is wide */
const inside = (k: CamKey): CamKey => {
  const c = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v)), s = SET(k.look[0]), o = ORIGIN[s];
  if (s === 'net') return {...k, pos: [c(k.pos[0] - o[0], -16, 16) + o[0], c(k.pos[1], 0.4, 9), c(k.pos[2], -4.2, 13)]};
  return {...k, pos: [c(k.pos[0] - o[0], -6.3, 6.3) + o[0], c(k.pos[1], 0.4, 4.9), c(k.pos[2], -4.4, 6.6)]};
};
const KEYS = keysFrom(SHOTS, DURATION).map(inside);
KEYS.forEach((k, i) => { if (i && k.f < KEYS[i - 1].f) throw new Error(`camera keys out of order at frame ${k.f}`); });
const KICKS = [{f: B.stole + 4, a: 0.5}, {f: B.swings + 2, a: 0.8}];
export const camAt = (f: number): Cam => camFromKeys(KEYS, f, {kicks: KICKS});

// ---------- light ----------
const secOf = (f: number, cam: Cam): Section => SET(cam.look[0]) as Section;
void secOf;
const LIGHT: Record<Section, Light> = {lab: LIGHTS.interior, desk: LIGHTS.golden, board: LIGHTS.day, net: LIGHTS.night};

// ---------- world animation ----------
let W: World | null = null;
const show = (m: THREE.Object3D, on: boolean) => { m.visible = on; };
function ringGeo(center: THREE.Vector3, cam: Cam, rx: number, ry: number, p: number) {
  const fwd = new THREE.Vector3(cam.pos[0] - center.x, cam.pos[1] - center.y, cam.pos[2] - center.z).normalize();
  const right = new THREE.Vector3(0, 1, 0).cross(fwd).normalize(), up = fwd.clone().cross(right).normalize();
  const pts: THREE.Vector3[] = [], n = 48, a0 = 2.2, span = Math.PI * 2 * 1.08 * p;
  for (let i = 0; i <= n; i++) {
    const a = a0 + span * (i / n), w = 1 + 0.06 * Math.sin(a * 3 + 1) + 0.08 * (i / n);
    pts.push(center.clone().addScaledVector(right, Math.cos(a) * rx * w).addScaledVector(up, Math.sin(a) * ry * w).addScaledVector(fwd, 0.1));
  }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 64, 0.02, 6, false);
}
const deskOpen = (f: number) => clamp(E.smooth(ramp(f, B.addr - 30, B.addr - 6)) - E.smooth(ramp(f, B.ask, B.ask + 16)) + E.smooth(ramp(f, B.because - 10, B.because + 12))
  - E.smooth(ramp(f, B.company - 6, B.company + 2)) + E.smooth(ramp(f, B.yousee - 22, B.yousee - 6)));
const netOpen = (f: number) => E.smooth(ramp(f, B.another - 8, B.another + 8));
const spitFrom = (): V3 => hd(SKEP_L, 'skeptic');

function updateWorld(f: number) {
  const w = W as World, cam = camAt(f), camV = new THREE.Vector3(...cam.pos);
  const face2 = (m: THREE.Object3D) => { m.lookAt(camV); };
  // ---- lab ----
  w.hookSign.rotation.z = 0.012 * Math.sin(f * 0.09);
  w.screen.material = f >= B.fake6 && f < B.wait + 60 ? w.scrFake : f >= B.exist && f < LS(1) + 100 && f < 400 ? w.scrCrack : w.scrOk;
  w.crawl.forEach((t, i) => { t.offset.y = -(f * 0.012 * (1 + i * 0.3)) % 1; });
  w.leds.forEach((l, i) => { l.material = Math.sin(f * 0.23 * (1 + (i % 4) * 0.2) + i * 1.9) > 0.1 ? w.ledOn : w.ledOff; });
  w.blinds.forEach((b, i) => { b.rotation.x = 0.25 * Math.sin(f * 0.04 + i * 0.4); });
  const sp = spitFrom();
  w.drops.forEach((d, i) => {
    const t = (f - (B.stole + 2 + (i % 5))) / 30;
    if (t < 0 || t > 0.9) { d.position.set(0, -50, 0); return; }
    const a = i * 2.4;
    d.position.set(sp[0] + 0.22 + Math.cos(a) * t * 1.6, sp[1] - 0.15 + 1.2 * t - 4.0 * t * t, sp[2] + 0.3 + Math.sin(a) * t * 0.9 + t * 1.4);
    d.scale.setScalar(1 + 0.6 * Math.sin(i));
  });
  show(w.watch, f >= B.shrugs + 2 && f < B.years + 40);
  w.watch.position.set(WATCH[0], WATCH[1] + 0.03 * Math.sin(f * 0.1), WATCH[2]); face2(w.watch); w.watch.rotateZ(0.12 * Math.sin(f * 0.07));
  // ---- desk ----
  const nb = w.nbDesk, op = deskOpen(f);
  nb.cover.rotation.y = -2.9 * op;
  nb.page.material = f >= B.never - 2 && f < B.weeks ? nb.pageNew : nb.pageOld;
  const ft = E.out(ramp(f, B.forged - 4, B.forged + 22));
  show(nb.fake, f >= B.forged - 4 && f < B.number + 12);
  const stuck = E.smooth(ramp(f, B.sticky + 2, B.number - 4));
  nb.fake.position.set(lerp(NB_W * 0.95, 0, ft) + (f >= B.sticky ? lerp(0, 0.2, stuck) : 0), NB_H * 0.55 + (f >= B.sticky ? lerp(0, 0.12, stuck) : 0), 0.14 + 0.3 * (1 - ft));
  nb.fake.rotation.z = 0.35 * (1 - ft) + 0.05 * Math.sin(f * 0.1);
  const stT = ramp(f, B.forger + 2, B.secret - 2);
  show(w.sticky, f >= B.forger + 2 && f < LE(4) + 4);
  w.sticky.position.set(CLERK_D[0] + 0.8, 0.75 + 0.45 * E.smooth(stT) + 0.02 * Math.sin(f * 0.12), CLERK_D[2] + 0.6); face2(w.sticky); w.sticky.scale.setScalar(0.7 + 0.5 * E.smooth(stT));
  (w.fan.userData.blades as THREE.Object3D).rotation.z = f * 0.5;
  w.fluff.forEach((s, i) => {
    const a = (f * 0.03 + i * 0.25) % 1;
    s.position.set(DESK[0] + 1.3 - a * 2.6, 1.5 + 0.5 * Math.sin(a * 6 + i) + a * 0.3, -2.0 + 0.3 * Math.sin(a * 5)); s.rotation.set(a * 6, a * 4 + i, a * 7);
  });
  w.sticks.slice(4, 10).forEach((s, i) => {
    show(s, true);
    const o = ([[-0.2, 0.62, 0.2], [0.22, 0.55, 0.2], [0.0, 0.45, 0.2], [-0.18, 0.38, 0.2], [0.24, 0.35, 0.2], [0.02, 0.6, 0.25]] as V3[])[i];
    s.position.set(CLERK_D[0] + o[0], Math.max(0.3, o[1]), CLERK_D[2] + o[2] + 0.1); s.rotation.set(0, 0, 0.3 * Math.sin(i * 2 + f * 0.05)); face2(s);
  });
  w.sticks.slice(10).forEach((s) => { s.position.set(0, -50, 0); });
  const rt = ramp(f, B.race - 6, B.race + 22);
  w.racers.forEach((r, i) => {
    show(r, f >= B.race - 8 && f < B.weeks);
    r.position.set(DESK[0] - 1.9 + 3.8 * E.smooth(clamp(rt * (0.9 + i * 0.07))), 0.87, -2.15 + i * 0.28);
  });
  show(w.pen, f >= B.brand - 2 && f < B.weeks);
  { const pt = (f - (B.brand - 2)) / 30; w.pen.position.set(BOSS_D[0] - 0.5, Math.max(0.1, 1.5 - 4.9 * pt * pt), BOSS_D[2] + 0.4); w.pen.rotation.z = pt * 6; }
  w.bell.position.y = f >= B.ask && f < B.ask + 8 ? 0.77 + 0.06 * Math.sin(ramp(f, B.ask, B.ask + 8) * Math.PI) : 0.77;
  // the ONE red ring, round the notebook on "You see,"
  const rOn = f >= B.yousee - 2 && f < B.irun - 4;
  show(w.ring, rOn);
  if (rOn) {
    const p = clamp((f - (B.yousee - 2)) / 12) * (1 - ramp(f, B.irun - 14, B.irun - 4)), c = new THREE.Vector3(NBD[0], NBD[1] + 0.1, NBD[2]);
    if (p > 0.02) { w.ring.geometry.dispose(); w.ring.geometry = ringGeo(c, cam, NB_W * 0.5 + 0.55, NB_H * 0.5 + 0.2, p); } else show(w.ring, false);
  }
  // ---- boardroom ----
  w.clockHand.rotation.z = -f * 0.0035; w.clockHand.rotation.z -= 0.0;
  const bp = ramp(f, B.everyone + 12, B.everyone + 18), bq = ramp(f, B.everyone + 22, B.everyone + 30);
  w.button.position.y = 0.98 - 0.12 * Math.sin(bp * Math.PI) * (1 - bq);
  w.chairs.forEach((c, i) => { c.rotation.y = 0.12 * Math.sin(f * 0.03 + i * 1.7); });
  // ---- street ----
  const rush = ramp(f, B.another - 8, B.another + 14) * (1 - ramp(f, B.because - 20, B.because - 4));
  w.packets.forEach((p, i) => {
    const lane = i % 3, speed = 0.006 + 0.004 * (i % 4) + rush * 0.012;
    const on = i < 8 || (rush > 0.02 && i < 8 + Math.floor(16 * rush));
    show(p, on);
    const u = ((f * speed + i * 0.173) % 1 + 1) % 1;
    p.position.set(NET[0] + lerp(15, NB_NET[0] - NET[0] + 1.2, u), 0.3 + 0.03 * Math.sin(f * 0.3 + i), -1.1 - lane * 0.55);
    p.rotation.y = 0.1 * Math.sin(f * 0.2 + i);
  });
  const nn = w.nbNet; nn.cover.rotation.y = -2.9 * netOpen(f) + 0.4 * Math.sin(f * 0.5) * netOpen(f) * ramp(f, B.another + 8, B.another + 14) * (1 - ramp(f, B.because - 20, B.because - 6));
  show(nn.fake, false);
  const dr = E.smooth(ramp(f, B.swings - 2, B.swings + 22));
  w.door.rotation.y = -1.9 * dr;
  (w.doorLight.material as THREE.MeshBasicMaterial).opacity = 0.3 * dr; w.doorLight.visible = dr > 0.02;
  w.bills.forEach((b, i) => {
    const t = (f - (B.swings + 6 + i * 2)) / 30;
    if (t < 0 || t > 1.8) { b.position.set(0, -50, 0); return; }
    b.position.set(BANK[0] + (i % 5 - 2) * 0.35 + t * (i % 3 - 1) * 0.9, 1.4 + t * 2.4 - 1.5 * t * t, BANK[2] + 1.0 + t * 3.4); b.rotation.set(t * 5 + i, t * 4, t * 3);
  });
  w.bankSign.position.y = 4.15 + 0.02 * Math.sin(f * 0.2);
  w.steam.forEach((s, i) => { const ph = ((f * 0.7 + i * 40) % 160) / 160; s.position.set(-8 + Math.sin(ph * 5 + i) * 0.2, 0.3 + ph * 2.6, 1.5); s.scale.setScalar(0.5 + ph * 1.4); (s.material as THREE.MeshToonMaterial).opacity = 0.55 * (1 - ph); });
}

// ---------- actors ----------
const walkTo = (from: V3, to: V3, f0: number, f1: number, f: number): {p: V3; w: number} => {
  const t = E.smooth(ramp(f, f0, f1)), moving = f > f0 && f < f1, seg = Math.hypot(to[0] - from[0], to[2] - from[2]);
  return {p: lerp3(from, to, t), w: moving ? walk(f, f0, 2.2, 0.55, t * seg).phase : -1};
};
function actors(f: number, sec: Section): Actor[] {
  const out: Actor[] = [];
  if (sec === 'lab') {
    const typing = f < B.stole + 20 || (f >= B.then6 && f < B.address6 + 40);
    const dex = at<Pose['expr']>([[0, 'smile'], [B.exist, 'sly'], [B.stole, 'grin'], [B.eng, 'smile'], [B.good, 'neutral'], [B.boss, 'smile'], [B.then6, 'sly'], [B.wait, 'smile']], f);
    const sip = f >= B.boss + 40 && f < B.then6 - 6 && Math.floor((f - B.boss) / 24) % 2 === 1;
    out.push(actor('dan', DAN_L, {expr: dex, armL: 'hold', armR: f >= B.exist - 4 && f < B.exist + 40 ? 'point' : sip ? 'up' : typing && Math.floor(f / 7) % 2 ? 'hip' : 'hold',
      look: 0.5, props: f >= B.boss && f < B.then6 ? ['mug'] : [], talk: 0}, f, 1));
    const skx = at<Pose['expr']>([[0, 'smile'], [B.exist, 'neutral'], [B.stole - 3, 'shock'], [B.stole + 30, 'worried'], [B.eng, 'laugh'], [B.hack, 'smug'], [B.good + 4, 'laugh'], [B.boss + 10, 'neutral'], [B.then6 + 10, 'bored'],
      [B.address6 + 4, 'bored'], [B.wait, 'think'], [B.fake8, 'worried']], f);
    const mugOn = f < B.stole + 24;
    const taps = f >= B.hack - 4 && f < B.good, violin = f >= B.good - 2 && f < LE(3);
    out.push(actor('skeptic', SKEP_L, {expr: skx, armL: taps ? 'point' : violin ? 'hold' : 'hang', armR: mugOn ? 'hold' : violin ? (Math.floor(f / 10) % 2 ? 'wave' : 'up') : f >= B.wait && f < B.fake8 + 20 ? 'mouth' : 'hang', look: -0.4, props: mugOn ? ['mug'] : [], lean: f >= B.eng && f < B.hack ? 6 * Math.sin(f * 0.4) : 0, talk: talk(f, B.hack, B.genius)}, f, 2));
    if (f >= LS(5) - 4) out.push(actor('boss', BOSS_L, {expr: at<Pose['expr']>([[0, 'angry'], [B.shrugs, 'smug'], [B.years, 'angry'], [B.then6, 'bored']], f), armL: f >= B.shrugs && f < B.years + 20 ? 'hold' : 'cross', armR: f >= B.shrugs && f < B.years + 20 ? 'up' : 'cross',
      look: -0.5, talk: talk(f, B.years, B.guessing)}, f, 3));
    const lfx = at<Pose['expr']>([[0, 'curious' as never], [B.stole, 'shock'], [B.eng, 'laugh'], [B.good + 6, 'smile'], [B.wait, 'neutral'], [B.fake8 + 6, 'worried']], f);
    const ex = (x: Pose['expr']) => (x as string) === 'curious' ? 'worried' : x;
    out.push(actor('crowd', CR1_L, {expr: ex(lfx), armL: f >= B.fake8 + 6 && f < B.fake8 + 60 ? 'shrug' : 'hip', armR: f >= B.fake8 + 6 && f < B.fake8 + 60 ? 'shrug' : 'hang', look: 0.6, lean: f < B.stole + 30 ? 4 * ramp(f, B.exist, B.stole) : (f >= B.eng ? 5 * Math.sin(f * 0.4) : 0)}, f, 4));
    out.push(actor('crowd2', CR2_L, {expr: ex(lfx), armL: 'hang', armR: f >= B.fake8 + 8 && f < B.fake8 + 60 ? 'shrug' : 'hang', look: 0.7, lean: f >= B.eng && f < B.good ? 5 * Math.sin(f * 0.45 + 1) : 0}, f, 5));
    out.push(actor('crowd3', CR3_L, {expr: ex(lfx), armL: 'hang', armR: 'hang', look: -0.7, squash: f >= B.eng && f < B.good ? 0.03 * Math.sin(f * 0.8) : 0}, f, 6));
  } else if (sec === 'desk') {
    const wr = f >= B.addr - 12 && f < B.ask - 2, hold = f >= B.forger + 2 && f < B.n65 + 40, accept = f >= B.forged && f < B.its;
    const cex = at<Pose['expr']>([[0, 'smile'], [B.every, 'grin'], [B.addr - 12, 'think'], [B.ask, 'smile'], [B.rem, 'grin'], [B.forger, 'think'], [B.secret, 'grin'], [B.never - 4, 'worried'], [B.seen, 'shock'], [B.race - 6, 'grin'], [B.yousee, 'neutral'], [B.forged, 'smile'], [B.its, 'grin'], [B.sticky - 6, 'sly']], f);
    const flip = f >= B.never - 12 && f < B.race - 8;
    out.push(actor('clerk', CLERK_D, {expr: cex, armL: wr || flip || (f >= B.sticky - 4 && f < B.number + 10) ? 'point' : accept ? 'hold' : 'hang', armR: hold ? 'up' : f >= B.race - 6 && f < B.weeks ? 'up' : accept ? 'hold' : 'hang',
      look: -0.4, talk: talk(f, B.every, B.hours) + 0, lean: f >= B.race - 6 && f < B.weeks ? 4 * Math.sin(f * 0.5) : 0}, f, 7));
    const sh = LS(1) <= f && f < LS(3);
    out.push(actor('dan', DAN_D, {expr: at<Pose['expr']>([[0, 'smile'], [B.kam, 'smug'], [B.phone, 'sly'], [B.because, 'smile'], [B.yousee, 'smug']], f), armL: sh && f < B.phone + 40 && f > B.kam - 4 ? 'point' : 'hang', armR: f >= B.because ? 'hip' : 'hang', look: -0.7}, f, 1));
    if (f >= LS(4) - 4) out.push(actor('boss', BOSS_D, {expr: at<Pose['expr']>([[0, 'angry'], [B.one, 'angry'], [B.boss, 'neutral'], [B.because, 'neutral'], [B.brand - 2, 'shock']], f), armL: f >= B.brand - 2 && f < B.brand + 30 ? 'up' : 'cross', armR: f >= B.brand - 2 && f < B.brand + 30 ? 'up' : 'cross',
      look: -0.6, lean: f >= B.one && f < B.boss ? 8 * Math.sin(f * 0.5) : 0}, f, 3));
    const lean = (a: number, b: number) => 6 * E.smooth(ramp(f, a, a + 12)) * (1 - E.smooth(ramp(f, b, b + 20)));
    out.push(actor('crowd', CR1_D, {expr: f >= B.crack ? 'worried' : 'neutral', armL: 'hang', armR: f >= B.because && f < B.seen + 30 ? 'hip' : 'hang', look: 0.7, lean: lean(B.kam, B.phone + 30) + (f >= B.because ? 4 : 0)}, f, 4));
    out.push(actor('crowd2', CR2_D, {expr: f >= B.crack ? 'worried' : 'neutral', armL: 'hang', armR: 'hang', look: 0.8, lean: lean(B.kam + 4, B.phone + 30)}, f, 5));
    if (f >= B.its - 4) { const sw = walkTo(D(5.0, 1.4), STR_D, B.its - 4, B.sticky - 8, f);
      out.push(actor('stranger', sw.p, {expr: f >= B.sticky - 6 ? 'sly' : 'neutral', walk: sw.w, armL: f >= B.number ? 'hip' : 'hang', armR: f >= B.sticky ? 'point' : 'hang', look: -0.6}, f, 8)); }
  } else if (sec === 'board') {
    const slots = [Bd(-2.0, -3.4), Bd(-0.4, -3.4), Bd(1.2, -3.4), Bd(5.1, -3.0)], ids = ['crowd', 'crowd2', 'crowd3', 'skeptic'];
    ids.forEach((id, i) => {
      const w0 = B.weeks + i * 12, wk = walkTo(Bd(-8.5 + i * 0.6, -2.4), slots[i], w0, w0 + 70, f);
      const press = f >= B.everyone + 12 && f < B.everyone + 34;
      out.push(actor(id, wk.p, {expr: at<Pose['expr']>([[0, 'neutral'], [B.rivals, 'smile'], [B.patch, 'think'], [B.everyone + 12, 'grin']], f), walk: wk.w, armL: press ? 'point' : 'hang', armR: press ? 'point' : 'hang', look: 0.3, lean: press ? 4 : 0}, f, 10 + i));
    });
    const bw = walkTo(Bd(-9.0, -3.0), BOSS_B, B.weeks + 2, B.weeks + 55, f);
    out.push(actor('boss', bw.p, {expr: f < B.company ? 'angry' : f < B.secret11 ? 'angry' : f >= B.everyone + 12 ? 'sly' : 'neutral', walk: bw.w, armL: bw.w < 0 && f < B.everyone + 12 ? 'cross' : 'hang', armR: bw.w < 0 && f < B.everyone + 12 ? 'cross' : 'hang', look: 0.3}, f, 3));
    out.push(actor('dan', DAN_B, {expr: at<Pose['expr']>([[0, 'smile'], [B.quietly, 'sly'], [B.everyone + 12, 'smile'], [B.day, 'grin']], f), armL: f >= B.patch - 2 && f < B.everyone ? 'point' : f >= B.everyone + 12 && f < B.everyone + 34 ? 'point' : 'hang', armR: 'hip', look: -0.4}, f, 1));
  } else {
    const flipP = f >= B.another && f < B.because - 20;
    out.push(actor('clerk', CLERK_N, {expr: f < B.wait ? (f >= B.another ? 'shock' : 'neutral') : 'neutral', armL: flipP ? 'up' : 'hang', armR: flipP ? (Math.floor(f / 9) % 2 ? 'wave' : 'up') : 'hang', look: -0.5}, f, 7));
    if (f >= B.and14 - 6) {
      const sh = f >= B.swings;
      out.push(actor('dan', DAN_N, {expr: sh ? 'shock' : 'worried', armL: sh ? 'up' : 'hang', armR: 'hang', look: 0.4}, f, 1));
      out.push(actor('skeptic', SKEP_N, {expr: sh ? 'shock' : 'worried', armL: sh ? 'mouth' : 'hang', armR: 'hang', look: 0.4}, f, 2));
      out.push(actor('boss', BOSS_N, {expr: sh ? 'shock' : 'angry', armL: sh ? 'up' : 'cross', armR: sh ? 'up' : 'cross', look: -0.4}, f, 3));
      out.push(actor('crowd', CR_N, {expr: sh ? 'shock' : 'worried', armL: 'hang', armR: sh ? 'shrug' : 'hang', look: -0.5}, f, 4));
    }
  }
  return out;
}

// ---------- the Short ----------
const rawActors = (f: number): {acts: Actor[]; hs: Head[]} => {
  if (EASED) easedArms('', 0);
  HEADS = []; WANTED = []; FRAME = f;
  const acts = actors(f, SET(camAt(f).look[0]) as Section); return {acts, hs: HEADS};
};
const easedArms = makeArms(DURATION, (f) => { EASED = false; rawActors(f); EASED = true; return WANTED; });
const fade = makeFades(DURATION, camAt, (f) => rawActors(f).hs, captionAt(WORDS));
const cast = (f: number): {acts: Actor[]; hs: Head[]} => {
  const {acts, hs} = rawActors(f), al = headKeys(hs).map(([k]) => fade(k, f));
  return {acts: acts.map((a, i) => ({...a, alpha: (a.alpha ?? 1) * al[i]})), hs: hs.filter((_, i) => al[i] >= 0.3)};
};
/** heads on screen at f (world centre + radius): film/scripts/toon_faces.mjs checks captions and edges with it */
export function heads(f: number): Head[] { return cast(f).hs; }
void BUTTON; void NB_NET; void KEYB; void lensFor;
export const FAKEPAGE = {
  build: (e: Parameters<typeof buildWorld>[0]) => { W = buildWorld(e); return updateWorld; },
  frame: (f: number): FrameState => {
    const cam = camAt(f), sec = SET(cam.look[0]) as Section, o = ORIGIN[sec];
    return {cam, light: LIGHT[sec], dof: lensFor(cam), actors: cast(f).acts, shadowAt: [o[0], 1, sec === 'net' ? 0 : -1]};
  },
};
