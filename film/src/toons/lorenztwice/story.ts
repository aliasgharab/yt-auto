// "lorenztwice": the Lorenz cipher sent twice (Athens operator retypes 4000 letters, Tiltman lays the two tapes side by side).
// Every beat comes from the narration's word timings (public/voice/lorenztwice.words.json) via cue(); actions land 0-3 frames
// before their word. ACTION TIMELINE (clause: action | reactor | fx | living background | foreground parallax | camera -> SUBJECT):
//  L0  "Retype 4000 letters by hand": operator hammers the keys, tape spools (F) | colleague yawns (D) | hook board RETYPED ONCE in the
//      hut, tape texture scrolls, lamp flicker | tape + printer in front of the lens | push_in, then orbit  -> operator's face / the tape
//      "cut corners too": smug beat, colleague yawns on "too" -> colleague face | "He did... cost Germany": sweat drops, worried brows.
//  L1  "August 1941": date plate pops; "operator in Athens sends a huge message to Vienna": taps the send key, tape piles up
//      (follow_object, pull-back) -> the tape.
//  L2  "4000 characters" HARD CUT to Vienna: receiver pulls headphones off, waves the garbled page, shakes head; ticking clock,
//      dial needles twitch, wire baskets in the foreground -> receiver's face.
//  L3  wipe back to the hut: colleague puffs the pipe, points at SEND AGAIN, "Nobody's checking" -> operator sighs. Pipe smoke, oil lamp.
//  L4  "He groans" (shrug), "same wheel settings" (macro wheels), "types it all again" (colleague laughs into his mug) -> orbit.
//  L5  "shortens words": fingers blur, sweat; "Drops a letter / Swaps a phrase": tape 2 starts printing -> operator / hands.
//  L6  "saves a few minutes / costs secrets": pull_back_reveal, two tapes side by side (second tape prints beside the first).
//  L7  wipe to the British office: radio waves arc over the sea to the antenna (F), clerks rush in with two tapes (D, foreground).
//  L8  "John Tiltman": name label pops, he takes the tapes and frowns, clerks lean over his shoulders; smoke curls, pencil scratches.
//  L9  crate stamped UNBREAKABLE slides across the foreground (G) -> the crate, then its stamp from another angle.
//  L10 skeptic folds his arms, waves "Go home" (D), Tiltman stays calm and rolls up his sleeves -> skeptic / Tiltman.
//  L11 "how do you break a machine you've never seen?": clerk with round glasses raises a hand (orbit), others look at Tiltman.
//  L12 wipe to the strip desk: the two paper strips slide parallel under the banker's lamp; dust in the beam; pull_back_reveal.
//  L13 "They match, then split": pencil taps the first differing letter (macro), clerk gasps -> the letters.
//  L14 "guesses a word, another": guessed words appear above the letters, pencil scribbles faster (speed_whip); skeptic leans in.
//  L15 "Out comes the key": a long ribbon unrolls across the table, clerks cheer silently (tilt_up_reveal).
//  L16 "never seen the machine": Tiltman lifts the ribbon to show the empty table; skeptic drops his bowler (pull_back_reveal).
//  L17 "You see," x-ray dive into the strips; the ONE red ring draws on "see"; key tiles float onto every letter -> the strips.
//  L18 the tiles peel off both strips and vanish ("cancel it out") (x-ray dive, low along the strips, then top-down).
//  L19 two transparent slides overlap on a glowing projector (orbit) -> the slides.
//  L20 a guessed word clears, the text under it comes clean (push_in) -> the cleared word.
//  L21 ANALOGY in its own set: the tailor's loft, a stitched cloth of two versions, seams show (moving dissolve) -> the seam.
//  L22 wipe back: clerks sketch the machine around the key ribbon, Tiltman nods (follow_object) -> the sketch, then Tiltman.
//  L23 ENDING: the two strips slide into line under the lamp, the differing letters glow, held clean for the punchline.
// Every shot stacks A or D + F + G (foreground tape / crate / baskets / dust) + at least one of B, C, E.
import * as THREE from 'three';
import {Actor, FrameState, Light} from '../../toon/engine';
import {ArmTarget, drawToon, makeArms, Outfit, Pose, poseKey} from '../../toon/cast';
import {aim, at, blinkAt, Cam, camFromKeys, CamKey, clamp, E, EaseName, idle, lensFor, lerp, lerp3, q, ramp, smoothCam, talk, V3} from '../../toon/motion';
import {headKeys, makeFades} from '../../toon/fade';
import {captionAt} from '../../toon/captions';
import {LIGHTS} from '../../toon/lights';
import {buildWorld, CELL, DIFF_AT, NSTRIP, O_DSK, O_HUT, O_OFF, O_TLR, O_VIE, ORIGINS, STRIP_W, TOP, World} from './world';
import wordsJson from '../../../public/voice/lorenztwice.words.json';
import voiceJson from '../../../public/voice/lorenztwice.json';

// ---------- timing (from the voice) ----------
type Wd = {w: string; s: number; e: number; f: number};
type Ln = {text: string; start: number; end: number; startFrame: number; endFrame: number};
const WORDS = wordsJson as Wd[];
const LINES = (voiceJson as {lines: Ln[]}).lines;
const lineWords = LINES.map((ln) => WORDS.filter((w) => w.s >= ln.start - 0.02 && w.s < ln.end));
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9$]/g, '');
/** frame of the n-th word in line i starting with q */
export const cue = (i: number, qq: string, n = 0): number => {
  const ws = lineWords[i].filter((w) => norm(w.w).startsWith(norm(qq)));
  const w = ws[Math.min(n, ws.length - 1)];
  if (!w) throw new Error(`cue: "${qq}" not in line ${i}: ${LINES[i].text}`);
  return w.f;
};
const LS = (i: number) => LINES[i].startFrame, LE = (i: number) => LINES[i].endFrame;
export const DURATION = WORDS[WORDS.length - 1].f + 42;   // the last word ends ~0.5 s later, then the punchline holds ~0.7 s

// ---------- cast (new for this Short) ----------
const CAST: Record<string, Outfit> = {
  operator: {shirt: '#7a8a68', pants: '#4a5242', slim: true, headphones: '#2a2a30', hair: 'side', hairCol: '#3a2a20', cheeks: '#f0b8a8'},
  colleague: {shirt: '#e3a91c', pants: '#5a4a3a', size: 'big', moustache: true, bushy: true, hairCol: '#6a4a2a', hair: 'comb'},
  receiver: {shirt: '#d2643a', pants: '#3a3a48', headphones: '#2a2a30', hair: 'tuft', hairCol: '#2d2018', tie: '#f4ecd8'},
  tiltman: {shirt: '#28427a', pants: '#1c2440', slim: true, pencilEar: '#d4452f', hair: 'comb', hairCol: '#4a3a2a', tie: '#e8e0cc'},
  skeptic: {shirt: '#8a6a44', pants: '#5a432b', hat: 'flat', hatCol: '#4a3020', beard: '#f4f1ea', size: 'teen', tie: '#7a3f3f'},
  clerkA: {shirt: '#7a4fc2', shirt2: '#f4ecd8', pattern: 'cardigan', pants: '#3a3a48', glasses: true, round: true, size: 'teen', hair: 'tuft', hairCol: '#5a3a26'},
  clerkB: {shirt: '#8e5ad0', shirt2: '#e8d8f4', pattern: 'cardigan', pants: '#3a3a48', size: 'teen', hair: 'curly', hairCol: '#2d2018'},
  tailor: {shirt: '#2f9a8a', shirt2: '#f4ecd8', pattern: 'apron', pants: '#4a4152', moustache: true, hair: 'comb', hairCol: '#4a3a2a', size: 'adult'},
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
  HEADS.push({id, p: [p[0] + i.sway, p[1] + h.dy + (ps.bob ?? 0) * 2.25, p[2]], r: h.r, moving: (ps.walk ?? -1) >= 0});
  return {key: poseKey(id, ps), draw: (g) => drawToon(g, CAST[id], ps), x: p[0] + i.sway, y: p[1], z: p[2], ...extra};
};

// ---------- places ----------
const w3 = (O: V3, x: number, y: number, z: number): V3 => [O[0] + x, O[1] + y, O[2] + z];
const OP = w3(O_HUT, -0.5, 0, -1.2), CO = w3(O_HUT, 1.3, 0, -0.5), RC = w3(O_VIE, 0.1, 0, -1.2);
const TL = w3(O_OFF, 0.6, 0, -0.9), CLA = w3(O_OFF, -0.5, 0, -1.0), CLB = w3(O_OFF, 1.2, 0, -1.7), SKO = w3(O_OFF, 3.4, 0, 0.3);
const CLA_FROM = w3(O_OFF, -4.3, 0, 0.6), CLB_FROM = w3(O_OFF, -4.6, 0, 1.6);
const TLD = w3(O_DSK, 0, 0, -2.4), CLAD = w3(O_DSK, -1.8, 0, -2.3), CLBD = w3(O_DSK, 1.8, 0, -2.3), SKD = w3(O_DSK, 2.0, 0, -0.1);
const TAIL = w3(O_TLR, 0.5, 0, -0.9), CLAT = w3(O_TLR, -0.9, 0, -0.7);
const headAt = (p: V3, id: string): V3 => [p[0], p[1] + headOf(CAST[id].size).dy, p[2]];
const OPH = headAt(OP, 'operator'), COH = headAt(CO, 'colleague'), RCH = headAt(RC, 'receiver'), TLH = headAt(TL, 'tiltman');
const CLAH = headAt(CLA, 'clerkA'), SKOH = headAt(SKO, 'skeptic'), TLDH = headAt(TLD, 'tiltman'), CLADH = headAt(CLAD, 'clerkA');
const SKDH = headAt(SKD, 'skeptic'), TAILH = headAt(TAIL, 'tailor');
const stripX = (i: number) => O_DSK[0] - STRIP_W / 2 + (i + 0.5) * CELL;
const STRIPC: V3 = [O_DSK[0], TOP + 0.06, -1.33], MIS: V3 = [stripX(30), TOP + 0.06, -1.33];
const SLIDES: V3 = [O_DSK[0] + 3.4, 1.55, -1.62];
const SEAM: V3 = [O_TLR[0] + 0.17, 1.4, -2.05];

// ---------- the beats ----------
const c = cue;
export const B = {
  letters: c(0, 'letters'), hand: c(0, 'hand'), cut: c(0, 'cut'), too: c(0, 'too'), he: c(0, 'he'), cost: c(0, 'cost'), germany: c(0, 'germany'),
  august: c(1, 'august'), german: c(1, 'german'), athens: c(1, 'athens'), sends: c(1, 'sends'), huge: c(1, 'huge'), vienna: c(1, 'vienna'),
  chars: c(2, 'characters'), garbles: c(2, 'garbles'),
  bored: c(3, 'bored'), yawns: c(3, 'yawns'), just: c(3, 'just'), again3: c(3, 'again'), nobody: c(3, 'nobody'),
  groans: c(4, 'groans'), same4: c(4, 'same'), wheel: c(4, 'wheel'), types: c(4, 'types'), again4: c(4, 'again'),
  tired: c(5, 'tired'), shortens: c(5, 'shortens'), drops: c(5, 'drops'), swaps: c(5, 'swaps'),
  shortcut: c(6, 'shortcut'), costs: c(6, 'costs'), secrets: c(6, 'secrets'),
  two7: c(7, 'two'), one: c(7, 'one'), british: c(7, 'british'), both7: c(7, 'both'),
  britain: c(8, 'britain'), john: c(8, 'john'), gets: c(8, 'gets'), never8: c(8, 'never'),
  germans: c(9, 'germans'), trust: c(9, 'trust'), high: c(9, 'high'), talks: c(9, 'talks'),
  skeptic: c(10, 'skeptic'), folds: c(10, 'folds'), everyone: c(10, 'everyone'), unbreakable: c(10, 'unbreakable'), go: c(10, 'go'),
  wait: c(11, 'wait'), breakk: c(11, 'break'), seen11: c(11, 'seen'),
  lays: c(12, 'lays'), side: c(12, 'side'), letter12: c(12, 'letter'),
  match: c(13, 'match'), split: c(13, 'split'), lazy13: c(13, 'lazy'),
  guesses: c(14, 'guesses'), another: c(14, 'another'), pencil: c(14, 'pencil'), faster: c(14, 'faster'),
  out: c(15, 'out'), key15: c(15, 'key'), all15: c(15, 'all'),
  and16: c(16, 'and'), never16: c(16, 'never'), machine16: c(16, 'machine'),
  you: c(17, 'you'), see: c(17, 'see'), adds: c(17, 'adds'), secret: c(17, 'secret'), every: c(17, 'every'),
  use: c(18, 'use'), twice: c(18, 'twice'), cancel: c(18, 'cancel'),
  left: c(19, 'left'), two19: c(19, 'two'), projector: c(19, 'projector'),
  guess20: c(20, 'guess'), unravels: c(20, 'unravels'), key20: c(20, 'key'),
  like: c(21, 'like'), lie: c(21, 'lie'), seams: c(21, 'seams'),
  later: c(22, 'later'), others: c(22, 'others'), reconstruct: c(22, 'reconstruct'),
  two23: c(23, 'two'), slide: c(23, 'slide'), line: c(23, 'line'), lazy23: c(23, 'lazy'), bare: c(23, 'bare'),
};
const CUT1 = LS(2);                                    // hard cut #1 (on "4000", a word onset)

// ---------- camera ----------
type Shot = {f: number; pos: V3; look: V3; fov: number; roll?: number; move?: number; ease?: EaseName; path?: V3[]; fly?: boolean; cut?: boolean;
  drift?: {pos?: V3; look?: V3; fov?: number; roll?: number; orbit?: number}};
const orbitAbout = (pos: V3, look: V3, deg: number): V3 => {
  const a = (deg * Math.PI) / 180, x = pos[0] - look[0], z = pos[2] - look[2];
  return [look[0] + x * Math.cos(a) + z * Math.sin(a), pos[1], look[2] - x * Math.sin(a) + z * Math.cos(a)];
};
const add3 = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const towards = (a: V3, b: V3, t: number): V3 => lerp3(a, b, t);
type AO = Parameters<typeof aim>[1];
/** a shot aimed by intent: which point (face or object), where on screen, how big */
const S = (f: number, F: V3, o: AO, move = 12, drift?: Shot['drift'], extra: Partial<Shot> = {}): Shot => ({f, ...aim(F, o), move, drift, ...extra});
const SHOTS: Shot[] = [
  // L0 hook: frame 0 = the operator hammering keys under the RETYPED ONCE board, the camera already pushing
  S(0, OPH, {Y: 900, R: 135, fov: 42, az: 20, el: 3, roll: -2}, 0, {pos: [0.1, 0, -0.3], roll: 2}),
  S(c(0, 'by') - 2, [OP[0] - 0.7, 1.15, -2.2], {Y: 880, R: 210, r: 0.5, fov: 40, az: 26, el: 6, roll: 2}, 12, {pos: [0.1, 0.02, -0.2]}),               // the tape spools
  S(c(0, 'too') - 4, COH, {X: 600, Y: 850, R: 175, fov: 40, az: -22, el: 2, roll: -2}, 12, {pos: [0.08, 0, -0.15]}),                               // colleague yawns
  S(c(0, 'cost') - 5, OPH, {X: 480, Y: 830, R: 195, fov: 38, az: -26, el: -3, roll: 2}, 12, {pos: [0.05, 0.02, -0.15]}),                           // worried, sweating
  // L1
  S(B.august - 4, [OP[0], 1.5, -2.3], {Y: 860, R: 210, r: 0.55, fov: 40, az: 18, el: 8, roll: -2}, 12, {pos: [0.15, 0, -0.2]}),                   // printer + date plate
  S(B.german - 3, OPH, {X: 560, Y: 820, R: 180, fov: 40, az: -18, el: 2, roll: 2}, 12, {pos: [-0.1, 0, -0.15]}),                                  // the operator in Athens
  S(B.sends - 4, [OP[0] - 1.3, 0.95, -2.0], {Y: 880, R: 105, r: 0.7, fov: 46, az: 30, el: 8, roll: -2}, 13, {pos: [0.2, 0.05, -0.3]}),            // pull back: the huge tape
  S(B.vienna - 9, OPH, {X: 540, Y: 830, R: 170, fov: 38, az: -30, el: 2, roll: -2}, 12, {pos: [0.05, 0, -0.12]}),                                  // he watches the tape leave
  // L2 hard cut to Vienna
  S(CUT1, RCH, {Y: 820, R: 170, fov: 40, az: 12, el: 2, roll: 2}, 0, {pos: [0.05, 0, -0.2]}, {cut: true}),
  S(B.garbles - 26, RCH, {X: 560, Y: 780, R: 225, fov: 36, az: -14, el: 2, roll: -2}, 12, {pos: [-0.04, 0, -0.1]}),
  // L3 back to the hut: pipe, note, sigh
  S(LS(3) - 20, COH, {X: 560, Y: 850, R: 200, fov: 38, az: 16, el: 0, roll: -2}, 14, {pos: [0.06, 0, -0.15]}),
  S(B.just - 4, COH, {X: 780, Y: 800, R: 125, fov: 50, az: 22, el: -4, roll: 2}, 12, {pos: [0.12, 0, -0.2]}),                                    // points at SEND AGAIN
  S(B.nobody - 3, OPH, {X: 520, Y: 840, R: 190, fov: 38, az: 24, el: 2, roll: -2}, 12, {pos: [0.05, 0, -0.15]}),
  // L4
  S(B.groans - 6, OPH, {X: 560, Y: 820, R: 150, fov: 42, az: -10, el: 3, roll: 2}, 12, {orbit: 14}),
  S(B.same4 - 4, [OP[0], 1.44, -2.44], {Y: 800, R: 230, r: 0.3, fov: 34, az: 12, el: 10, roll: -2}, 11, {pos: [0.04, 0, -0.08]}),               // macro: the wheels
  S(B.types - 4, OPH, {X: 500, Y: 840, R: 175, fov: 40, az: 26, el: 2, roll: 2}, 12, {pos: [0.06, 0, -0.15]}),
  // L5
  S(LS(5) - 2, [OP[0], 1.3, -2.1], {Y: 860, R: 225, r: 0.4, fov: 36, az: -14, el: 10, roll: -2}, 11, {pos: [0.05, 0, -0.1]}),                  // fingers blur
  S(B.drops - 6, OPH, {X: 580, Y: 830, R: 180, fov: 40, az: 18, el: 0, roll: 2}, 12, {orbit: -12}),
  S(B.swaps - 4, [OP[0] - 1.6, 1.05, -2.1], {Y: 860, R: 200, r: 0.5, fov: 40, az: -28, el: 6, roll: -2}, 12, {pos: [0.08, 0.02, -0.15]}),     // tape 2 starts
  // L6
  S(LS(6) - 4, [OP[0] - 1.5, 1.0, -2.1], {Y: 900, R: 100, r: 0.8, fov: 46, az: 8, el: 8, roll: 2}, 13, {pos: [0.2, 0.05, -0.3]}),                 // two tapes side by side
  S(B.costs - 3, OPH, {X: 500, Y: 840, R: 160, fov: 40, az: 20, el: 2, roll: -2}, 12, {pos: [0.05, 0, -0.15]}),  // L7 to the British office: waves over the sea, the clerks rush in
  {f: LS(7) - 14, pos: [O_OFF[0] + 2.7, 1.8, 4.6], look: [O_OFF[0] + 2.3, 2.3, -9], fov: 46, roll: -1, move: 14, drift: {pos: [-0.5, 0.1, -0.4], roll: 1.5, orbit: 0}},
  S(B.british - 6, CLAH, {X: 500, Y: 840, R: 170, fov: 40, az: -14, el: 2, roll: 2}, 12, {pos: [0.08, 0, -0.15]}),
  // L8
  S(LS(8) - 2, TLH, {X: 560, Y: 810, R: 200, fov: 38, az: 10, el: 2, roll: -2}, 12, {pos: [0.06, 0, -0.15]}),
  S(B.never8 - 6, TLH, {X: 520, Y: 830, R: 150, fov: 42, az: -22, el: 1, roll: 2}, 12, {orbit: 12}),  // L9: the crate slides in
  S(LS(9) - 6, [O_OFF[0] + 0.9, 0.5, 1.3], {Y: 900, R: 250, r: 0.6, fov: 42, az: 0, el: 6, roll: -2}, 12, {pos: [0.1, 0, -0.2]}),
  S(LS(9) + 36, [O_OFF[0] + 0.9, 0.46, 1.4], {Y: 880, R: 250, r: 0.55, fov: 41, az: 12, el: 5, roll: 2}, 13, {pos: [0.05, 0, -0.12]}),
  S(B.high - 4, [O_OFF[0] + 0.9, 0.42, 1.55], {Y: 840, R: 250, r: 0.5, fov: 40, az: 24, el: 4, roll: 2}, 12, {orbit: -10}),
  // L10
  S(LS(10) - 2, SKOH, {X: 560, Y: 820, R: 190, fov: 40, az: -20, el: 2, roll: -2}, 12, {pos: [0.06, 0, -0.15]}),
  S(B.everyone - 4, SKOH, {X: 440, Y: 820, R: 150, fov: 44, az: 16, el: 0, roll: 2}, 12, {pos: [0.08, 0, -0.2]}),
  S(B.go + 2, TLH, {X: 540, Y: 830, R: 190, fov: 38, az: -8, el: 1, roll: -2}, 12, {pos: [0.05, 0, -0.15]}),
  // L11
  S(LS(11) - 2, CLAH, {X: 520, Y: 830, R: 200, fov: 40, az: 10, el: 2, roll: 2}, 12, {orbit: 14}),
  S(LS(11) + 38, TLH, {X: 540, Y: 830, R: 180, fov: 40, az: -16, el: 2, roll: -2}, 12, {pos: [0.05, 0, -0.12]}),
  // L12 to the strip desk
  S(LS(12) - 14, [O_DSK[0], TOP + 0.07, -1.33], {Y: 880, R: 270, r: 0.3, fov: 38, az: 0, el: 52, roll: 0}, 14, {pos: [0.05, 0, -0.1], orbit: 6}),
  S(B.lays - 1, [O_DSK[0], TOP + 0.07, -1.33], {Y: 880, R: 270, r: 0.4, fov: 42, az: 30, el: 40, roll: 0}, 12, {orbit: -8, fov: 0}),                   // strips slide together
  S(B.side + 2, TLDH, {X: 540, Y: 760, R: 120, fov: 48, az: 6, el: 16, roll: -2}, 13, {pos: [0.2, 0.05, -0.3]}),
  // L13
  S(B.match - 6, MIS, {Y: 860, R: 260, r: 0.2, fov: 36, az: 8, el: 58, roll: 2}, 12, {orbit: 10}),
  S(B.split - 2, TLDH, {X: 540, Y: 830, R: 175, fov: 40, az: 20, el: 2, roll: 2}, 12, {pos: [0.05, 0, -0.12]}),
  S(B.lazy13 - 22, CLADH, {X: 540, Y: 830, R: 190, fov: 40, az: 14, el: 2, roll: -2}, 12, {pos: [0.06, 0, -0.15]}),
  // L14
  S(LS(14) - 3, [O_DSK[0], TOP + 0.09, -1.15], {Y: 860, R: 240, r: 0.4, fov: 38, az: -10, el: 42, roll: -2}, 12, {orbit: -10}),
  S(B.pencil - 2, SKDH, {X: 480, Y: 840, R: 185, fov: 40, az: -16, el: 2, roll: 2}, 12, {pos: [0.06, 0, -0.15]}),
  // L15
  S(LS(15) - 3, [O_DSK[0], TOP + 0.1, -0.75], {Y: 880, R: 200, r: 0.5, fov: 40, az: 0, el: 46, roll: 2}, 12, {orbit: 10}),
  S(B.all15 - 5, [O_DSK[0], 1.35, -2.3], {Y: 780, R: 105, r: 0.5, fov: 46, az: 0, el: 6, roll: -2}, 12, {pos: [0.05, 0.05, -0.2]}),             // the clerks cheer
  // L16
  S(LS(16) - 3, TLDH, {X: 540, Y: 800, R: 140, fov: 44, az: 0, el: 2, roll: 2}, 13, {pos: [0.05, 0.05, -0.3]}),
  S(LS(16) + 34, SKDH, {X: 520, Y: 830, R: 190, fov: 40, az: 16, el: 2, roll: -2}, 12, {pos: [0.05, 0, -0.12]}),
  // L17 "You see,": x-ray dive into the strips, the red ring
  S(LS(17) - 8, STRIPC, {Y: 820, R: 300, r: 0.3, fov: 34, az: 0, el: 74, roll: 0}, 12, {orbit: 8}),
  S(B.secret - 6, STRIPC, {Y: 840, R: 290, r: 0.28, fov: 34, az: -24, el: 30, roll: -2}, 12, {orbit: 10}),
  // L18
  S(LS(18) - 3, [stripX(27), TOP + 0.1, -1.33], {Y: 860, R: 260, r: 0.2, fov: 34, az: 72, el: 12, roll: 2}, 12, {orbit: -10}),
  S(B.cancel - 14, STRIPC, {Y: 860, R: 290, r: 0.3, fov: 34, az: 0, el: 80, roll: 0}, 12, {orbit: 6}),
  // L19 slides on a projector
  S(LS(19) - 2, SLIDES, {Y: 800, R: 240, r: 0.6, fov: 38, az: 22, el: 4, roll: -2}, 26, {orbit: -14}),
  S(B.two19 + 12, SLIDES, {Y: 810, R: 200, r: 0.4, fov: 34, az: 32, el: 2, roll: -2}, 12, {orbit: 10}),                                      // closer on the slide
  S(B.projector - 8, SLIDES, {Y: 820, R: 250, r: 0.6, fov: 38, az: -26, el: 6, roll: 2}, 12, {orbit: 12}),
  // L20
  S(LS(20) - 2, SLIDES, {Y: 800, R: 270, r: 0.5, fov: 34, az: 0, el: 2, roll: 2}, 12, {pos: [0.04, 0, -0.1]}),
  S(LS(20) + 44, SLIDES, {Y: 820, R: 270, r: 0.5, fov: 33, az: -20, el: 4, roll: 2}, 14, {pos: [0.04, 0, -0.1]}),
  S(B.unravels + 4, [SLIDES[0], SLIDES[1] + 0.05, SLIDES[2]], {Y: 840, R: 290, r: 0.3, fov: 32, az: 10, el: 2, roll: -2}, 12, {pos: [0.03, 0, -0.08]}),
  // L21 the analogy: the tailor's loft
  S(LS(21) - 8, SEAM, {Y: 820, R: 250, r: 0.9, fov: 40, az: 6, el: 3, roll: 2}, 14, {orbit: 10}),
  S(B.lie - 4, TAILH, {X: 520, Y: 820, R: 185, fov: 40, az: 22, el: 1, roll: -2}, 12, {pos: [0.06, 0, -0.15]}),
  S(B.seams - 6, SEAM, {Y: 850, R: 270, r: 0.5, fov: 36, az: -8, el: 2, roll: 2}, 12, {pos: [0.05, 0, -0.12]}),
  // L22 back to the desk: the machine sketch, Tiltman nods
  S(LS(22) - 10, [O_DSK[0], TOP + 0.1, -0.7], {Y: 880, R: 210, r: 0.6, fov: 40, az: 0, el: 44, roll: -2}, 14, {orbit: 10}),
  S(B.later + 23, CLADH, {X: 520, Y: 830, R: 190, fov: 42, az: 22, el: 2, roll: -2}, 12, {pos: [0.05, 0, -0.12]}),
  S(B.reconstruct - 2, TLDH, {X: 540, Y: 820, R: 170, fov: 40, az: -14, el: 2, roll: 2}, 12, {pos: [0.05, 0, -0.15]}),
  // L23 ending: the strips slide into line, the differing letters glow, a clean held punchline
  S(LS(23) - 4, MIS, {Y: 880, R: 270, r: 0.3, fov: 36, az: 6, el: 56, roll: -2}, 13, {orbit: 8}),
  S(B.lazy23 - 10, [stripX(33), TOP + 0.08, -1.33], {Y: 880, R: 290, r: 0.3, fov: 34, az: -6, el: 74, roll: 0}, 13, {pos: [0.02, 0, -0.08], fov: -1, roll: 0}),
];
export const SHOT_FRAMES = SHOTS.map((s) => s.f);function keysFrom(shots: Shot[], end: number): CamKey[] {
  const K: CamKey[] = [];
  shots.forEach((s, i) => {
    const next = shots[i + 1], nf = next ? next.f : end;
    const arrive = s.f + (s.move ?? 12);
    if (s.cut) K.push({f: s.f, pos: s.pos, look: s.look, fov: s.fov, roll: s.roll ?? 0, cut: true});
    else K.push({f: arrive, pos: s.pos, look: s.look, fov: s.fov, roll: s.roll ?? 0, ease: s.ease ?? 'outHard', path: s.path, fly: s.fly});
    const d = s.drift ?? {};
    const dEnd = next?.cut ? nf - 1 : nf;
    const from = s.cut ? s.f : arrive;
    if (dEnd > from) {
      const orb = d.orbit ?? (i % 2 ? 1 : -1) * Math.min(12, 0.22 * (dEnd - from));
      K.push({f: dEnd, pos: add3(orbitAbout(s.pos, s.look, orb), d.pos ?? towards([0, 0, 0], [s.look[0] - s.pos[0], s.look[1] - s.pos[1], s.look[2] - s.pos[2]], 0.03)),
        look: add3(s.look, d.look ?? [0, 0, 0]), fov: s.fov + (d.fov ?? -1.5), roll: (s.roll ?? 0) + (d.roll ?? 0), ease: 'smooth'});
    }
  });
  return K;
}
const originOf = (x: number): V3 => ORIGINS.reduce((b, o) => (Math.abs(o[0] - x) < Math.abs(b[0] - x) ? o : b), ORIGINS[0]);
/** every camera key stays inside its set (the rooms are 10 m wide, open at the front) */
const inside = (k: CamKey): CamKey => {
  const cl = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
  const o = originOf(k.look[0]);
  return {...k, pos: [o[0] + cl(k.pos[0] - o[0], -4.4, 4.4), cl(k.pos[1], 0.35, 2.9), cl(k.pos[2], -2.5, 5.4)]};
};
const KEYS = keysFrom(SHOTS, DURATION).map(inside);
KEYS.forEach((k, i) => { if (i && k.f < KEYS[i - 1].f) throw new Error(`camera keys out of order at frame ${k.f} (a shot starts before the previous move lands)`); });
const KICKS = [{f: B.chars - 2, a: 0.5}, {f: B.unbreakable, a: 0.5}];
export const camAt = (f: number): Cam => camFromKeys(KEYS, f, {kicks: KICKS, creep: 0});
void smoothCam;

// ---------- sections, light ----------
type Section = 'hut' | 'vienna' | 'office' | 'desk' | 'loft';
const SECS: Section[] = ['hut', 'vienna', 'office', 'desk', 'loft'];
const sectionAt = (cam: Cam): Section => SECS[ORIGINS.indexOf(originOf(cam.look[0]))];
const LIGHT: Record<Section, Light> = {hut: LIGHTS.interior, vienna: LIGHTS.day, office: LIGHTS.night, desk: {...LIGHTS.night, hemi: 1.25, sat: 1.1}, loft: LIGHTS.golden};

// ---------- world animation ----------
let W: World | null = null;
const show = (m: THREE.Object3D, on: boolean) => { m.visible = on; };
const typing = (f: number, a: number, b: number, sp: number, ph = 0): Partial<Pose> => {
  if (f < a || f >= b) return {armL: 'hold', armR: 'hold'};
  const env = ramp(f, a, a + 8) * (1 - ramp(f, b - 8, b));
  return {armL: 'hold', armL2: 'lean', mixL: q(env * (0.5 + 0.5 * Math.sin(f * sp + ph)), 2), armR: 'hold', armR2: 'lean', mixR: q(env * (0.5 + 0.5 * Math.sin(f * sp + ph + 2.4)), 2)};
};
const TYPING: [number, number, number][] = [[0, B.letters + 100, 0.7], [B.sends - 12, B.vienna + 8, 0.35], [B.types - 4, B.tired + 6, 0.6], [B.tired + 6, B.shortcut, 1.15]];
const typeSpeed = (f: number): number => { for (const [a, b, s] of TYPING) if (f >= a && f < b) return s; return 0; };

/** the ONE red ring: a hand-drawn loop around the strips (Errata accent), drawn on "see", gone by the end of the line */
function ringGeo(center: THREE.Vector3, cam: Cam, rx: number, ry: number, p: number) {
  const fwd = new THREE.Vector3(cam.pos[0] - center.x, cam.pos[1] - center.y, cam.pos[2] - center.z).normalize();
  const right = new THREE.Vector3(0, 1, 0).cross(fwd).normalize(), up = fwd.clone().cross(right).normalize();
  const pts: THREE.Vector3[] = [], n = 48, a0 = 2.2, span = Math.PI * 2 * 1.08 * p;
  for (let i = 0; i <= n; i++) {
    const a = a0 + span * (i / n), wv = 1 + 0.06 * Math.sin(a * 3 + 1) + 0.08 * (i / n);
    pts.push(center.clone().addScaledVector(right, Math.cos(a) * rx * wv).addScaledVector(up, Math.sin(a) * ry * wv).addScaledVector(fwd, 0.04));
  }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 64, 0.0095, 6, false);
}
const puffPos = (src: V3, f: number, f0: number, k: number): {p: V3; s: number} | null => {
  const a = (f - f0 - k * 18 + 1080) % 108; if (a < 0) return null;
  return {p: [src[0] + 0.05 * Math.sin(a * 0.2 + k), src[1] + a * 0.007, src[2] + 0.02 * Math.cos(a * 0.17 + k)], s: (0.5 + a * 0.02) * (1 - ramp(a, 70, 108)) * ramp(a, 0, 8)};
};
const SECT_AT_FRAME = (f: number) => sectionAt(camAt(f));

function updateWorld(f: number) {
  const w = W as World, cam = camAt(f), sec = SECT_AT_FRAME(f);
  const camV = new THREE.Vector3(...cam.pos);
  // ---- hut ----
  const sp = typeSpeed(f);
  w.keys.forEach((k, i) => { k.position.y = 0.53 - (sp > 0 ? 0.03 * Math.max(0, Math.sin(f * sp * 1.3 + i * 1.7)) : 0); });
  const tapeRun = Math.min(f, B.tired + 90) * 0.012 + Math.max(0, f - B.tired - 90) * 0.003;
  const m0 = w.tapeMats[0].map as THREE.Texture, m1 = w.tapeMats[1].map as THREE.Texture;
  m0.offset.y = -tapeRun; m1.offset.y = -Math.max(0, f - B.types) * 0.013;
  w.tape1.scale.set(1, 0.55 + 0.45 * ramp(f, 0, B.sends + 20), 1);
  w.tape1.position.y = 0.85 + 0.5 * (1 - w.tape1.scale.y) * 1.7 * 0.5 - 0.0;
  show(w.tape2, f >= B.types - 2 && sec === 'hut'); w.tape2.scale.set(1, 0.3 + 0.7 * ramp(f, B.types, B.costs + 30), 1);
  w.tape2.position.y = 0.85 + (1 - w.tape2.scale.y) * 0.85;
  w.lamp.scale.setScalar(1 + 0.16 * Math.sin(f * 0.53) + 0.08 * Math.sin(f * 1.31));
  ((w.lampLight.material) as THREE.MeshBasicMaterial).opacity = 0.75 + 0.2 * Math.sin(f * 0.47) + 0.05 * Math.sin(f * 1.9);
  w.hookBoard.rotation.z = 0.02 * Math.sin(f * 0.07); w.hookBoard.position.y = 2.2 + 0.015 * Math.sin(f * 0.05);
  show(w.hookBoard, f < B.august + 30);
  w.noteSend.rotation.z = 0.05 + 0.02 * Math.sin(f * 0.09);
  const dp = E.smooth(ramp(f, B.august - 3, B.august + 9)) * (1 - ramp(f, B.athens + 20, B.athens + 30));
  show(w.datePlate, dp > 0.02); w.datePlate.scale.setScalar(Math.max(0.001, dp));
  // the colleague's pipe + smoke, and the operator's sweat drops (hut only)
  const pipeOn = sec === 'hut';
  const cHead = COH, dx = cam.pos[0] - cHead[0], dz = cam.pos[2] - cHead[2], dl = Math.hypot(dx, dz) || 1;
  show(w.pipe, pipeOn); w.pipe.position.set(cHead[0] + (dx / dl) * 0.2 - (dz / dl) * 0.04, cHead[1] - 0.1, cHead[2] + (dz / dl) * 0.2 + (dx / dl) * 0.04); w.pipe.lookAt(camV); w.pipe.rotateZ(-0.2);
  w.pipeSmoke.forEach((s, k) => { const pp = pipeOn ? puffPos([w.pipe.position.x + 0.05, w.pipe.position.y + 0.08, w.pipe.position.z], f, 0, k) : null; show(s, !!pp); if (pp) { s.position.set(...pp.p); s.scale.setScalar(pp.s + 0.001); } });
  const sweatOn = sec === 'hut' && (f < B.germany + 30 || (f >= B.tired - 8 && f < B.secrets));
  w.sweat.forEach((s, k) => { const a = ((f * 0.9 + k * 13) % 40) / 40; show(s, sweatOn); s.position.set(OPH[0] + 0.25 + k * 0.03, OPH[1] + 0.2 - a * 0.35, OPH[2] + 0.1); s.scale.setScalar(Math.max(0.001, 1 - ramp(a, 0.7, 1)) * (0.8 + 0.3 * k)); });
  // ---- vienna ----
  w.needles.forEach((n, i) => { n.rotation.z = 0.5 * Math.sin(f * 0.21 + i * 2) + 0.25 * Math.sin(f * 0.63 + i); });
  w.clockSec.rotation.z = -Math.floor(f / 30) * (Math.PI / 30) - (f % 30 > 26 ? ((f % 30) - 26) * 0.0 : 0); w.clockMin.rotation.z = -f * 0.0012;
  // ---- office ----
  w.arcs.forEach((a, i) => { const t = ((f * 0.014 + i * 0.2) % 1); a.position.set(O_OFF[0] + lerp(-13, 0.6, t), 1.7 + 0.5 * Math.sin(t * 3), -8.5); a.rotation.y = Math.PI / 2; a.scale.setScalar(0.5 + 1.4 * t); (a.material as THREE.MeshToonMaterial).opacity = 0.95 * (1 - ramp(t, 0.55, 1)) * ramp(t, 0, 0.1); });
  w.antenna.rotation.z = 0.01 * Math.sin(f * 0.05);
  w.curtains.forEach((cc, k) => { const pa = cc.geometry.attributes.position, b0 = cc.userData.base as Float32Array; for (let i = 0; i < pa.count; i++) { const y = b0[i * 3 + 1]; pa.setZ(i, Math.sin(f * 0.07 + y * 2.2 + k * 2) * 0.06); } pa.needsUpdate = true; });
  w.smoke.forEach((s, k) => { const pp = sec === 'office' ? puffPos(w3(O_OFF, 1.7, TOP + 0.08, -1.6), f, 0, k) : null; show(s, !!pp); if (pp) { s.position.set(...pp.p); s.scale.setScalar(pp.s + 0.001); } });
  w.pencilOff.position.x = 0.3 + 0.06 * Math.sin(f * 0.9); w.pencilOff.rotation.y = 0.3 * Math.sin(f * 0.7);
  const nt = E.smooth(ramp(f, B.john - 3, B.john + 7)) * (1 - ramp(f, B.never8 - 6, B.never8 + 2));
  show(w.nameTag, nt > 0.02); w.nameTag.position.set(TLH[0] + 0.05, TLH[1] + 0.52 + 0.02 * Math.sin(f * 0.1), TLH[2] + 0.1); w.nameTag.lookAt(camV); w.nameTag.scale.setScalar(Math.max(0.001, nt));
  const cr = E.out(ramp(f, LS(9) - 8, LS(9) + 40)), crOut = 1 - E.smooth(ramp(f, LS(10) - 4, LS(10) + 6));
  show(w.crate, f >= LS(9) - 8 && f < LS(10) + 8 && sec === 'office'); w.crate.position.set(lerp(-3.4, 0.9, cr), 0, lerp(2.2, 1.4, cr)); w.crate.rotation.y = 0.35 * (1 - cr); w.crate.scale.setScalar(Math.max(0.001, crOut));
  // ---- strip desk ----
  const lay = E.smooth(ramp(f, B.lays - 4, B.side + 14)), apart = E.smooth(ramp(f, B.later - 6, B.later + 10)) * (1 - E.smooth(ramp(f, B.two23, B.line)));
  w.stripA.position.x = O_DSK[0] * 0 + lerp(-1.5, 0, lay) - 0.18 * apart; w.stripB.position.x = lerp(1.5, 0, lay) + 0.32 * apart;
  w.stripA.position.x += O_DSK[0]; w.stripB.position.x += O_DSK[0];
  w.stripA.position.x -= O_DSK[0]; w.stripB.position.x -= O_DSK[0];
  w.labelSame.position.x = -2.3 - 0.3 * (1 - lay);
  // pencil: taps the split, scribbles, rests
  const tap = ramp(f, B.split - 10, B.split - 2) * (1 - ramp(f, B.lazy13 + 6, B.lazy13 + 16));
  const scr = ramp(f, B.guesses - 4, B.guesses) * (1 - ramp(f, B.faster + 40, B.faster + 50));
  const idle0: V3 = [1.0, TOP + 0.08, -0.7];
  const tapP: V3 = [stripX(DIFF_AT) - O_DSK[0] + 0.12, TOP + 0.09 + 0.05 * Math.max(0, Math.sin(f * 0.6)), -1.25];
  const scrP: V3 = [-0.4 + 1.5 * ramp(f, B.guesses, B.faster) + 0.12 * Math.sin(f * (1.2 + 1.4 * ramp(f, B.pencil, B.faster))), TOP + 0.09 + 0.02 * Math.sin(f * 2.3), -0.95 + 0.07 * Math.sin(f * 1.7)];
  const pp = lerp3(lerp3(idle0, tapP, tap), scrP, scr);
  w.pencil.position.set(...pp); w.pencil.rotation.z = 0.6 - 0.2 * tap; w.pencil.rotation.y = 0.25 * Math.sin(f * 0.5) * scr;
  // guessed words
  const gpos = [stripX(8) - O_DSK[0], stripX(22) - O_DSK[0], stripX(36) - O_DSK[0]], gt = [B.guesses + 4, B.another + 2, B.pencil + 6];
  w.guess.forEach((g, i) => { const s = E.back(ramp(f, gt[i], gt[i] + 9)) * (1 - E.smooth(ramp(f, B.you + 6, B.you + 14))); show(g, s > 0.02); g.position.set(O_DSK[0] + gpos[i], TOP + 0.075, -0.93); g.scale.setScalar(Math.max(0.001, s)); });
  // the key ribbon unrolls, Tiltman lifts it
  const rl = E.smooth(ramp(f, B.out, B.all15 + 30)), lift = E.smooth(ramp(f, LS(16) + 2, LS(16) + 26)), gone = E.smooth(ramp(f, B.you - 2, B.you + 10));
  show(w.ribbon, f >= B.out - 2 && f < B.you + 12 && sec === 'desk'); w.ribbon.scale.set(Math.max(0.001, rl), Math.max(0.001, 1 - gone), 1);
  w.ribbon.position.set(-2.1, TOP + 0.07 + 0.95 * lift, -0.75 - 0.55 * lift); w.ribbon.rotation.x = -Math.PI / 2 + 0.9 * lift;
  // the ONE red ring, and the key tiles floating onto the letters
  const rOn = f >= B.see - 2 && f < LE(17) + 2 && sec === 'desk';
  show(w.ring, rOn);
  if (rOn) { w.ring.geometry.dispose(); w.ring.geometry = ringGeo(new THREE.Vector3(O_DSK[0] + 0.0, TOP + 0.08, -1.33), cam, 0.58, 0.3, clamp((f - (B.see - 2)) / 12)); }
  w.tiles.forEach((t, i) => {
    const strip = i < 12 ? 0 : 1, k = i % 12, idx = 21 + k, z = strip ? -1.5 : -1.15;
    const t0 = B.adds + 2 + k * 3, land = E.out(ramp(f, t0, t0 + 14)), peel = E.smooth(ramp(f, B.cancel - 6 + k * 1.5, B.cancel + 20 + k * 1.5));
    const on = f >= t0 && f < B.left + 4 && sec === 'desk' && peel < 0.999;
    show(t, on);
    t.position.set(stripX(idx), TOP + 0.075 + (1 - land) * 0.7 + peel * 0.9, z); t.scale.setScalar(Math.max(0.001, (0.6 + 0.4 * land) * (1 - peel)));
    t.rotation.z = (1 - land) * 1.4 + peel * 2.5;
  });
  // the glow on the lazy letters (ending), an orange, not the ring's red
  const gl = E.smooth(ramp(f, B.line + 6, B.lazy23 + 16));
  w.glows.forEach((g, i) => { (g.material as THREE.MeshBasicMaterial).opacity = gl * (0.55 + 0.35 * Math.sin(f * 0.18 + i)); show(g, gl > 0.01); });
  // projector + slides
  const ov = E.smooth(ramp(f, B.two19, B.two19 + 36)), cl = E.smooth(ramp(f, B.unravels - 4, B.unravels + 20));
  const on19 = f >= LS(19) - 16 && f < LS(21) - 4;
  const base: V3 = [SLIDES[0] - O_DSK[0], SLIDES[1], SLIDES[2]];
  [w.box, w.slide1, w.slide2, w.slideClear, w.beam].forEach((m) => show(m, on19 && sec === 'desk'));
  w.box.position.set(base[0], base[1], base[2] - 0.08); w.slide1.position.set(base[0] - 0.05, base[1], base[2]); w.slide2.position.set(base[0] + (1 - ov) * 1.05 + 0.04, base[1] + (1 - ov) * 0.1, base[2] + 0.04);
  w.slideClear.position.set(base[0] - 0.05, base[1], base[2] + 0.08); (w.slideClear.material as THREE.MeshBasicMaterial).opacity = cl;
  w.beam.position.set(base[0], base[1], base[2] + 1.1); w.beam.rotation.x = -Math.PI / 2; w.beam.scale.set(1 + 0.03 * Math.sin(f * 0.2), 1, 1);
  // dust in the lamp beam (the desk's living background)
  w.dust.forEach((d2, k) => { const a = ((f * 0.4 + k * 31) % 200) / 200; show(d2, sec === 'desk'); d2.position.set(O_DSK[0] - 1.6 + 0.9 * Math.sin(k * 1.7 + f * 0.013) + k * 0.05, TOP + 0.2 + a * 1.1, -1.5 + 0.7 * Math.cos(k * 2.3 + f * 0.011)); d2.scale.setScalar(0.6 + 0.6 * Math.sin(k + f * 0.05) ** 2); });
  // the machine sketch (L22)
  const sk = E.smooth(ramp(f, B.others, B.reconstruct + 14)), skOut = 1 - E.smooth(ramp(f, LS(23) - 14, LS(23) + 2));
  show(w.sketch, sk > 0.02 && skOut > 0.02 && sec === 'desk'); w.sketch.scale.setScalar(Math.max(0.001, sk * skOut)); w.sketch.position.set(-0.1, TOP + 0.09, -0.7);
  // the skeptic's bowler falls (L16)
  const hd = f - B.machine16 + 8, hy = SKDH[1] + 0.12 - 4.9 * 1.6 * Math.max(0, hd / 30) ** 2;
  show(w.hat, hd >= 0 && sec === 'desk' && f < B.you + 20); w.hat.position.set(SKDH[0] - 0.3 - 0.2 * ramp(hd, 0, 20), Math.max(0.03, hy), SKDH[2] + 0.2); w.hat.rotation.z = 0.3 + hd * 0.05 * (hy > 0.05 ? 1 : 0);
  // ---- loft ----
  const st = ramp(f, B.like, B.seams + 10);
  w.stitches.forEach((s, i) => { show(s, st > i / w.stitches.length && sec === 'loft'); });
  const ndl = Math.min(11, Math.floor(st * 12));
  show(w.needle, st > 0 && st < 1 && sec === 'loft'); w.needle.position.set(O_TLR[0] + 0.3 + 0.06 * Math.sin(f * 0.6), 0.62 + ndl * 0.13 + 0.03 * Math.sin(f * 0.9), -2.0); w.needle.rotation.z = 0.5;
  [w.clothL, w.clothR].forEach((m, k) => { const pa = m.geometry.attributes.position; for (let i = 0; i < pa.count; i++) pa.setZ(i, 0.03 * Math.sin(f * 0.05 + pa.getX(i) * 3 + k)); pa.needsUpdate = true; });
}

// ---------- actors ----------
const walkTo = (from: V3, to: V3, f0: number, f1: number, f: number): {p: V3; w: number} => {
  const t = E.smooth(ramp(f, f0, f1)), moving = f > f0 && f < f1;
  const seg = Math.hypot(to[0] - from[0], to[2] - from[2]);
  const ph = ((t * seg) / 1.1) % 1;
  return {p: lerp3(from, to, t), w: moving ? ph : -1};
};
function actors(f: number, sec: Section): Actor[] {
  const out: Actor[] = [];
  if (sec === 'hut') {
    const ex = at<Pose['expr']>([[0, 'bored'], [B.hand, 'deadpan'], [B.he, 'worried'], [B.august, 'bored'], [B.sends, 'deadpan'], [LS(3), 'bored'], [B.nobody, 'deadpan'], [B.groans, 'angry'],
      [B.same4, 'bored'], [B.types, 'worried'], [B.tired, 'worried'], [B.costs, 'deadpan'], [B.secrets, 'worried']], f);
    const groan = f >= B.groans && f < B.groans + 30;
    const tw = TYPING.find(([x, y]) => f >= x && f < y);
    const a: Partial<Pose> = groan ? {armL: 'shrug', armR: 'shrug'} : f >= B.same4 - 2 && f < B.types - 4 ? {armL: 'hold', armR: 'point'} : tw ? typing(f, tw[0], tw[1], tw[2]) : typing(f, 0, 0, 0.7);
    out.push(actor('operator', OP, {expr: ex, look: f < B.he ? 0.3 : 0.5, ...a, talk: 0}, f, 1));
    const yawn = f >= B.too - 6 && f < B.too + 22;
    const point = f >= B.just - 2 && f < B.again3 + 16, laugh = f >= B.types - 2 && f < B.tired + 2;
    const cex = at<Pose['expr']>([[0, 'bored'], [B.too - 6, 'deadpan'], [B.too + 22, 'bored'], [B.yawns - 2, 'deadpan'], [B.just, 'sly'], [B.nobody + 10, 'smug'], [B.types - 2, 'laugh'], [B.tired + 2, 'smug']], f);
    out.push(actor('colleague', CO, {expr: cex, look: -0.5, talk: talk(f, B.just, B.nobody + 24), armR: yawn ? 'mouth' : laugh ? 'up' : 'hold', armL: point ? 'point' : 'hip', props: laugh ? ['mug'] : [], propHand: 'R', lean: laugh ? 6 * Math.sin(f * 0.45) : 0}, f, 2));
  } else if (sec === 'vienna') {
    const bad = f >= B.garbles - 20;
    out.push(actor('receiver', RC, {expr: at<Pose['expr']>([[0, 'neutral'], [CUT1 + 14, 'angry'], [B.garbles, 'worried']], f), look: -0.3, talk: talk(f, CUT1 + 20, B.garbles + 20) * 0.6,
      armL: f < CUT1 + 16 ? 'ear' : 'hip', armR: 'up', props: ['page'], propHand: 'R', lean: bad ? 4 * Math.sin(f * 0.5) : 0, headTilt: bad ? 10 * Math.sin(f * 0.45) : 0}, f, 3));
  } else if (sec === 'office') {
    const cw = walkTo(CLA_FROM, CLA, LS(7) + 40, B.gets - 14, f), cw2 = walkTo(CLB_FROM, CLB, LS(7) + 52, B.gets - 8, f);
    const leaning = f >= B.gets + 8;
    out.push(actor('tiltman', TL, {expr: at<Pose['expr']>([[0, 'neutral'], [B.gets - 4, 'think'], [LS(9), 'neutral'], [B.everyone, 'deadpan'], [B.go + 6, 'think']], f), look: -0.3,
      armL: f >= B.go ? 'hip' : 'hold', armR: f >= B.go + 12 ? 'hold' : 'hold', props: f >= B.gets - 10 && f < LS(9) ? ['page'] : [], propHand: 'R'}, f, 4));
    out.push(actor('clerkA', cw.p, {expr: at<Pose['expr']>([[0, 'shock'], [B.wait, 'think']], f), walk: cw.w, look: 0.5, armL: f < B.gets - 10 ? 'hold' : 'hang', armR: f >= B.wait ? 'up' : 'hang', lean: leaning ? 8 : 0}, f, 5));
    out.push(actor('clerkB', cw2.p, {expr: at<Pose['expr']>([[0, 'shock'], [B.wait, 'worried']], f), walk: cw2.w, look: -0.5, armL: f < B.gets - 6 ? 'hold' : 'hang', armR: 'hang', lean: leaning ? -8 : 0}, f, 6));
    if (f >= LS(10) - 40) {
      const sw = walkTo(w3(O_OFF, 4.5, 0, 1.0), SKO, LS(10) - 40, LS(10) + 6, f);
      out.push(actor('skeptic', sw.p, {expr: at<Pose['expr']>([[0, 'smug'], [B.everyone, 'angry']], f), walk: sw.w, look: -0.5, talk: talk(f, B.everyone, B.go + 24), armL: f >= B.go - 2 ? 'wave' : 'cross', armR: f >= B.go - 2 ? 'hang' : 'cross', lean: 0}, f, 7));
    }
  } else if (sec === 'desk') {
    const sexp = at<Pose['expr']>([[0, 'smug'], [B.pencil, 'shock'], [B.machine16 - 6, 'shock'], [B.later, 'think']], f);
    out.push(actor('tiltman', TLD, {expr: at<Pose['expr']>([[0, 'think'], [B.match, 'deadpan'], [B.guesses, 'think'], [B.out, 'grin'], [B.and16 - 2, 'smug'], [B.later, 'smug'], [B.two23, 'smile']], f), look: 0.2,
      armL: f >= B.and16 - 6 && f < B.you + 6 ? 'up' : f >= B.later - 4 && f < B.reconstruct + 10 ? 'hip' : 'hold', armR: f >= B.and16 - 6 && f < B.you + 6 ? 'up' : f >= B.reconstruct - 6 ? 'hip' : 'hold'}, f, 4));
    const cheer = f >= B.all15 - 4 && f < B.and16 + 20;
    out.push(actor('clerkA', CLAD, {expr: at<Pose['expr']>([[0, 'shock'], [B.split, 'shock'], [B.lazy13 + 24, 'smile'], [B.all15 - 4, 'grin'], [B.and16 + 20, 'smile']], f), look: 0.4, armL: cheer ? 'up' : f >= B.later ? 'point' : 'hold', armR: cheer ? 'up' : 'hold', lean: 5 * Math.sin(f * 0.2)}, f, 5));
    out.push(actor('clerkB', CLBD, {expr: at<Pose['expr']>([[0, 'shock'], [B.all15 - 4, 'grin'], [B.and16 + 20, 'smile']], f), look: -0.4, armL: cheer ? 'up' : 'hold', armR: cheer ? 'up' : f >= B.later ? 'point' : 'hold', lean: -5 * Math.sin(f * 0.2)}, f, 6));
    const sk = walkTo(w3(O_DSK, 4.6, 0, 0.6), SKD, B.guesses - 4, B.guesses + 44, f);
    if (f >= B.guesses - 4 && f < B.you + 20) out.push(actor('skeptic', sk.p, {expr: sexp, walk: sk.w, look: -0.4, talk: f >= B.pencil && f < B.pencil + 40 ? 0.7 : 0, armL: f >= B.pencil + 40 ? 'up' : 'cross', armR: f >= B.pencil + 40 ? 'up' : 'cross', lean: f >= B.pencil ? 9 : 0}, f, 7));
  } else {
    out.push(actor('tailor', TAIL, {expr: at<Pose['expr']>([[0, 'smug'], [B.seams, 'deadpan']], f), look: 0.5, talk: talk(f, B.like, B.lie + 30) * 0.3, armL: 'hold', armR: f >= B.like && f < B.seams + 20 ? 'point' : 'hold'}, f, 8));
    out.push(actor('clerkA', CLAT, {expr: at<Pose['expr']>([[0, 'think'], [B.seams, 'shock']], f), look: -0.5, armL: 'hip', armR: f >= B.seams ? 'up' : 'hold', lean: 4 * Math.sin(f * 0.2)}, f, 5));
  }
  return out;
}

// ---------- the Short ----------
const rawActors = (f: number): {acts: Actor[]; hs: Head[]} => {
  if (EASED) easedArms('', 0);
  HEADS = []; WANTED = []; FRAME = f;
  const acts = actors(f, sectionAt(camAt(f))); return {acts, hs: HEADS};
};
const easedArms = makeArms(DURATION, (f) => { EASED = false; rawActors(f); EASED = true; return WANTED; });
const fade = makeFades(DURATION, camAt, (f) => rawActors(f).hs, captionAt(WORDS));
const cast = (f: number): {acts: Actor[]; hs: Head[]} => {
  const {acts, hs} = rawActors(f), al = headKeys(hs).map(([k]) => fade(k, f));
  return {acts: acts.map((a, i) => ({...a, alpha: (a.alpha ?? 1) * al[i]})), hs: hs.filter((_, i) => al[i] >= 0.3)};
};
/** heads on screen at f (world centre + radius): film/scripts/toon_faces.mjs checks captions and edges with it */
export function heads(f: number): Head[] {
  return cast(f).hs;
}
export const LORENZ = {
  build: (e: Parameters<typeof buildWorld>[0]) => { W = buildWorld(e); return updateWorld; },
  frame: (f: number): FrameState => {
    const cam = camAt(f), sec = sectionAt(cam);
    const o = originOf(cam.look[0]);
    return {cam, light: LIGHT[sec], dof: lensFor(cam), actors: cast(f).acts, shadowAt: [o[0], 1, 0]};
  },
};
void NSTRIP;
