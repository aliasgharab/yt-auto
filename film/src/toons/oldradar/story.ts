// "oldradar": Colonel Zoltan Dani, an old long-wave radar and the stealth jet that flew the same road every night.
// Every beat is timed from the narration's word timings (public/voice/oldradar.words.json): actions land 0-3 frames
// before their word, so a re-voiced script re-flows the whole Short.
//
// ACTION TIMELINE (A story action | R reactor | F/E fx + living world | G foreground parallax | C camera; layers B/D/F/G marked)
//  0   "The stealth jet" (0-12)      A black jet glides along the glowing road | R the hidden dish turns toward it | F searchlights, stars, drifting
//                                    dust, crickets | G the HOOK board "SAME ROAD. SHOT DOWN." and hay bales in front | C f0 low push up at jet + board
//  12  "had one rule: never" (30-50) A jet banks along its road | R Dani points up from the map table | F cloud shadows | G dish edge | C whip to the dish, tracks jet
//  53  "fly the same road twice"     A jet repeats the glowing path | R crew shift weight | F road studs | G board post | C follow jet low
//  103 "Night after night"           A jet loops the path and leaves faint trail puffs | R Dani marks the map | F lantern, crickets | G map table | C follow jet, then Dani face
//  175 "You see, Colonel Dani"       [tarp wipe -> day yard] A Dani salutes beside the rusty launcher | R crew polish rails | F flags, extras walk | G crates | C pull-back reveal
//  310 "Nice museum, colonel"        A visitor slaps the dish, tag swings, laughs | R crew sigh, Dani deadpan | F flags | G crate | C push-in on the visitor, then the tag
//  422 "Dani stays calm"             A Dani writes in a notebook | R visitor shrugs and strolls off | F dust | G fence | C push-in, tilt to the sky
//  499 "Weeks of nights"             [map-sheet wipe -> night] A pins pile on one pencil line | R crew count pins | F lantern | G table edge | C overhead push, face
//  597 "Between nights, his crew"    A soldiers tow the launcher past the NEW FIELD sign | R Dani points the way | F dust, crickets | G sign post | C follow object
//  689 "Then one night, a faint blip" A green screen shows a tiny blip crawling | R crew lean in wide-eyed | F dish scanning | G console edge | C push-in
//  792 "Everyone said radar could not see it" A poster STEALTH ONLY | R crew glance at each other | C hard whip
//  851 "Wait, how do you shoot a ghost" A small soldier scratches his head | R tall soldier shrugs | C push-in
//  902 "The crew flicks on the targeting radar. Then they fire" A Dani slams the big switch | R crew cover ears | F dish spins up | C speed whip
//  1015 "Two missiles leave the launcher" A two rockets climb on smoke trails, one hits | R pilot's smile drops | F smoke | C follow object
//  1101 "The pilot ejects"           A parachute opens beneath the stars | R Dani watches through binoculars | C tilt-up reveal
//  1169 "You see, stealth angles"    A the red ring on the old dish; x-ray dive to the jet's flat panels, small waves ricochet | C x-ray dive
//  1257 "Long waves... bass through a wall" [crate wipe -> flat] A bass rattles the photos, notes walk through the wall | R teen covers ears | C orbit
//  1404 "a repeated road"            [rug wipe -> field] A the old dish swings to the glowing road | R crew nod | C push-in
//  1503 "The invisible jet drops"    A the burning jet tumbles down the glowing road, crash | R crew and Dani stare, MUSEUM PIECE? tag swings | C pull-back reveal, held faces
import * as THREE from 'three';
import {Actor, FrameState, Light} from '../../toon/engine';
import {arm, drawToon, Outfit, Pose, poseKey} from '../../toon/cast';
import {aim, at, blinkAt, Cam, camFromKeys, CamKey, clamp, E, EaseName, idle, lerp, lerp3, ramp, talk, V3, walk} from '../../toon/motion';
import {LIGHTS} from '../../toon/lights';
import {ACCENT, buildWorld, CONSOLE, DISH_C, DISH_P, DISH_R, FL, FLAT_X, LAUNCH_R0, MAPT, NEWF, ROAD, SIGN_NF, World, YARD_X, YD} from './world';
import wordsJson from '../../../public/voice/oldradar.words.json';
import voiceJson from '../../../public/voice/oldradar.json';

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
const LS = (i: number) => LINES[i].startFrame, LE = (i: number) => LINES[i].endFrame;
export const DURATION = WORDS[WORDS.length - 1].f + 44;   // the punchline holds ~1 s after the last word starts

// ---------- cast (new for this Short) ----------
const CAST: Record<string, Outfit> = {
  dani: {shirt: '#5f6b3a', pants: '#464f2c', hat: 'flat', hatCol: '#16151b', moustache: true, hairCol: '#9a9aa4', size: 'adult'},
  visitor: {shirt: '#d62f3a', shirt2: '#ffd23a', tie: '#ffd23a', pants: '#3a3a48', hair: 'comb', hairCol: '#5a3a26', size: 'big', cheeks: '#f08a8a'},
  crewA: {shirt: '#2f5fb0', pants: '#2f5fb0', headphones: '#f08a24', hair: 'tuft', hairCol: '#4a3326', size: 'kid'},
  crewB: {shirt: '#2f5fb0', pants: '#2a4f98', headphones: '#f08a24', hair: 'side', hairCol: '#2a2020', size: 'adult', slim: true},
  pilot: {shirt: '#f4f4f6', pants: '#e4e6ec', hat: 'cap', hatCol: '#c4c8d2', hatBand: '#8a909c', size: 'adult', slim: true, lanyard: '#2f5fb0'},
  wall: {shirt: '#7a4fc2', pants: '#3a3a48', hood: '#7a4fc2', hair: 'curly', hairCol: '#2d2018', size: 'teen', headphones: undefined},
  guard: {shirt: '#8a8f9a', pants: '#464f2c', hat: 'cap', hatCol: '#5f6b3a', size: 'adult', hairCol: '#2a2020'},
  tourist: {shirt: '#3fae9a', shirt2: '#f4ecd8', pattern: 'stripes', pants: '#d8c48a', hat: 'beanie', hatCol: '#e9b44c', size: 'teen'},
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
// framing guard: an actor whose face would be cropped, hidden under a caption or oversized fades out (never pops):
// badness is averaged over +-8 frames, exactly the rules toon_faces.mjs checks
const CAPS = (() => {
  const out: {text: string; f0: number}[] = [];
  for (let i = 0; i < WORDS.length; i++) {
    const a = WORDS[i].w.replace(/^"|"$/g, ''), b = WORDS[i + 1]?.w.replace(/^"|"$/g, '');
    if (b && !/[.,!?]$/.test(a) && (a.length <= 4 || b.length <= 3) && (a + b).length <= 12) { out.push({text: `${a} ${b}`, f0: WORDS[i].f}); i++; } else out.push({text: a, f0: WORDS[i].f});
  }
  return out;
})();
const GCAM = new THREE.PerspectiveCamera(40, 1080 / 1920, 0.05, 2500);
const badAt = (p: V3, r: number, ff: number, moving: boolean): number => {
  const c = camAt(ff);
  GCAM.position.set(...c.pos); GCAM.up.set(0, 1, 0); GCAM.lookAt(...c.look); GCAM.rotateZ((c.roll * Math.PI) / 180); GCAM.fov = c.fov; GCAM.updateProjectionMatrix(); GCAM.updateMatrixWorld();
  const P3 = new THREE.Vector3(...p);
  if (P3.clone().sub(GCAM.position).dot(new THREE.Vector3(0, 0, -1).applyQuaternion(GCAM.quaternion)) < 0.1) return 0;
  const up = new THREE.Vector3(0, 1, 0).applyQuaternion(GCAM.quaternion), right = new THREE.Vector3(1, 0, 0).applyQuaternion(GCAM.quaternion);
  const s = P3.clone().project(GCAM), x = (s.x + 1) / 2 * 1080, y = (1 - s.y) / 2 * 1920;
  const e = P3.clone().addScaledVector(right, r).project(GCAM), rr = Math.abs((e.x + 1) / 2 * 1080 - x);
  const e2 = P3.clone().addScaledVector(up, r).project(GCAM), rv = Math.abs((1 - e2.y) / 2 * 1920 - y);
  if (x + rr < 0 || x - rr > 1080 || y + rv < 0 || y - rv > 1920) return 0;
  const i = CAPS.findIndex((cc, k) => ff >= cc.f0 && (k === CAPS.length - 1 || ff < CAPS[k + 1].f0)), cap = i < 0 ? '' : CAPS[i].text.replace(/[.,!?]+$/g, ''), capW = Math.min(1080 - 144, cap.length * 54 + 40);
  if (cap && y + rv * 0.85 > 1240 && y - rv * 0.85 < 1362 && Math.abs(x - 540) < capW / 2 + rr * 0.8) return 1;
  const outside = Math.max(0, rr - x, x + rr - 1080, rv - y, y + rv - 1920);
  if (outside > 0.12 * rr && rr < 300 && rr > 40 && !moving) return 1;
  if (2 * rr > 0.58 * 1080) return 1;
  return 0;
};
const actor = (id: string, p: V3, pose: Pose, f: number, seed: number, extra: Partial<Actor> = {}): Actor => {
  const hh = headOf(CAST[id].size), hp = (_ff: number): V3 => [p[0], p[1] + hh.dy, p[2]];
  let bad = 0; for (let k = -8; k <= 8; k += 2) bad += badAt(hp(f + k), hh.r, f + k, (pose.walk ?? -1) >= 0);
  const guard = clamp(1 - 6 * (bad / 9));
  extra = {...extra, alpha: (extra.alpha ?? 1) * guard};
  const i = idle(f, seed);
  const ps: Pose = {blink: blinkAt(f, seed), headTilt: i.headTilt, bob: i.bob, ...pose, lean: (pose.lean ?? 0) + i.tilt};
  const h = headOf(CAST[id].size);
  const al = extra.alpha ?? 1;
  if (al > 0.5) HEADS.push({id, p: [p[0] + i.sway, p[1] + h.dy + (ps.bob ?? 0) * 2.25, p[2]], r: h.r, moving: (ps.walk ?? -1) >= 0});
  return {key: poseKey(id, ps), draw: (g) => drawToon(g, CAST[id], ps), x: p[0] + i.sway, y: p[1], z: p[2], ...extra};
};
const headAt = (p: V3, id: string): V3 => [p[0], p[1] + headOf(CAST[id].size).dy, p[2]];

// ---------- the beats ----------
export const B = {
  stealth: cue(0, 'stealth'), jet0: cue(0, 'jet'), never: cue(0, 'never'), fly: cue(0, 'fly'), same0: cue(0, 'same'), road0: cue(0, 'road'), twice: cue(0, 'twice'),
  night: cue(1, 'night'), after: cue(1, 'after'), flew: cue(1, 'flew'), road1: cue(1, 'road'),
  yousee: cue(2, 'you'), colonel: cue(2, 'colonel'), dani: cue(2, 'dani'), commands: cue(2, 'commands'), missile: cue(2, 'missile'), battery: cue(2, 'battery'), built: cue(2, 'built'), sixties: cue(2, '1960s'),
  nice: cue(3, 'nice'), museum: cue(3, 'museum'), colonel3: cue(3, 'colonel'), visitor: cue(3, 'visitor'), laughs: cue(3, 'laughs'), does: cue(3, 'does'), horse: cue(3, 'horse'),
  dani4: cue(4, 'dani'), calm: cue(4, 'calm'), he: cue(4, 'he'), watches: cue(4, 'watches'), sky: cue(4, 'sky'),
  weeks: cue(5, 'weeks'), nights: cue(5, 'nights'), same5: cue(5, 'same'), corridor: cue(5, 'corridor'), same5b: cue(5, 'same', 1), hour: cue(5, 'hour'),
  between: cue(6, 'between'), crew6: cue(6, 'crew'), drags: cue(6, 'drags'), battery6: cue(6, 'battery'), newf: cue(6, 'new'), field6: cue(6, 'field'),
  then7: cue(7, 'then'), night7: cue(7, 'night'), faint: cue(7, 'faint'), blip: cue(7, 'blip'), crawls: cue(7, 'crawls'), old7: cue(7, 'old'), radar7: cue(7, 'radar'),
  everyone: cue(8, 'everyone'), radar8: cue(8, 'radar'), see8: cue(8, 'see'),
  wait: cue(9, 'wait'), shoot: cue(9, 'shoot'), ghost: cue(9, 'ghost'),
  crew10: cue(10, 'crew'), flicks: cue(10, 'flicks'), targeting: cue(10, 'targeting'), seconds: cue(10, 'seconds'), then10: cue(10, 'then'), fire: cue(10, 'fire'),
  two: cue(11, '2'), leave: cue(11, 'leave'), launcher: cue(11, 'launcher'), one: cue(11, '1'), jet11: cue(11, 'jet'),
  pilot: cue(12, 'pilot'), ejects: cue(12, 'ejects'), dark: cue(12, 'dark'), field12: cue(12, 'field'),
  yousee13: cue(13, 'you'), see13: cue(13, 'see'), stealth13: cue(13, 'stealth'), angles: cue(13, 'angles'), bounce: cue(13, 'bounce'), short13: cue(13, 'short'), waves13: cue(13, 'waves'), away: cue(13, 'away'),
  long14: cue(14, 'long'), waves14: cue(14, 'waves'), fatter: cue(14, 'fatter'), bass: cue(14, 'bass'), wall: cue(14, 'wall'), treble: cue(14, 'treble'), stays: cue(14, 'stays'), thump: cue(14, 'thump'), walks: cue(14, 'walks'), in14: cue(14, 'in'),
  and15: cue(15, 'and'), repeated: cue(15, 'repeated'), road15: cue(15, 'road'), tells: cue(15, 'tells'), crew15: cue(15, 'crew'), exactly: cue(15, 'exactly'), where: cue(15, 'where'), listen: cue(15, 'listen'),
  invisible: cue(16, 'invisible'), jet16: cue(16, 'jet'), drops: cue(16, 'drops'), out16: cue(16, 'out'), night16: cue(16, 'night'), right: cue(16, 'right'), same16: cue(16, 'same'), old16: cue(16, 'old'), road16: cue(16, 'road'),
};
// set changes (covered by a foreground wipe, never a hard cut): the swap lands mid-wipe
const WIPES = [{c: B.yousee - 2, i: 0}, {c: LS(5) - 2, i: 1}, {c: LS(14) - 2, i: 2}, {c: LS(15) - 2, i: 3}];
const WIPE_LEN = 20;
const YARD0 = WIPES[0].c, YARD1 = WIPES[1].c, FLAT0 = WIPES[2].c, FLAT1 = WIPES[3].c;
type Section = 'field' | 'yard' | 'flat';
const sectionAt = (f: number): Section => (f >= FLAT0 && f < FLAT1 ? 'flat' : f >= YARD0 && f < YARD1 ? 'yard' : 'field');

// ---------- places ----------
const D_MAP: V3 = [-4.0, 0, 2.2];
const CA_HOOK: V3 = [2.1, 0, -0.1], CB_HOOK: V3 = [4.9, 0, -0.1];
const D_CON: V3 = [6.5, 0, 1.0];
const D_BIN: V3 = [4.4, 0, 2.5];
const YD_D: V3 = YD(-3.0, 0, 0.5), YD_A: V3 = YD(-6.4, 0, -0.6), YD_B: V3 = YD(-4.4, 0, -0.5);
const YD_V_END: V3 = YD(1.9, 0, -0.1);
const TEEN: V3 = FL(-3.6, 0, 0.4);

// jet: where it is on its road at frame f
const jetU = (f: number) => (f < 175 ? 0.3 + 0.00075 * f : 0.43 + (f - 175) * 0.0000767);
const roadAt = (u: number): V3 => { const p = ROAD.getPointAt(clamp(u, 0, 0.9995)); return [p.x, p.y, p.z]; };
const roadTan = (u: number): V3 => { const t = ROAD.getTangentAt(clamp(u, 0, 0.9995)); return [t.x, t.y, t.z]; };
const HIT_F = B.jet11 - 3;
const U_HIT = jetU(HIT_F);
const JET_HIT: V3 = roadAt(U_HIT);
const U_DIAG = 0.5, JET_DIAG: V3 = roadAt(U_DIAG);
const U_FALL0 = 0.58, FALL0 = B.invisible - 2, FALL1 = B.road16 + 4;
const fallU = (f: number) => lerp(U_FALL0, 0.998, E.in(ramp(f, FALL0, FALL1)) * 0.55 + 0.45 * ramp(f, FALL0, FALL1));
const jetNow = (f: number): V3 => (f >= FALL0 ? roadAt(fallU(f)) : f >= B.waves13 - 80 && f < FLAT0 ? JET_DIAG : roadAt(jetU(f)));
/** a bezier for the rockets: leave the boom's tip, climb on its heading, reach the target */
const NEWF_TIP: V3 = [NEWF[0] + 0.74, 2.48, NEWF[2]];
const rocketAt = (k: number, t: number): V3 => {
  const s: V3 = [NEWF_TIP[0], NEWF_TIP[1], NEWF_TIP[2] + (k ? 0.32 : -0.32)];
  const hit = k === 0, e: V3 = hit ? JET_HIT : [JET_HIT[0] + 9, JET_HIT[1] + 16, JET_HIT[2] - 10];
  const c: V3 = [s[0] + 8.1, s[1] + 5.8, s[2] - (hit ? 4 : 1)];
  const a = 1 - t;
  return [a * a * s[0] + 2 * a * t * c[0] + t * t * e[0], a * a * s[1] + 2 * a * t * c[1] + t * t * e[1], a * a * s[2] + 2 * a * t * c[2] + t * t * e[2]];
};
const ROCKET0 = B.two - 2, ROCKET1 = HIT_F;

// the launcher: parked on its rails, towed onto the road past the NEW FIELD sign, ends at NEWF
const TOW0 = B.between, TOW1 = B.field6 + 6;
const LPATH: V3[] = [LAUNCH_R0, [LAUNCH_R0[0], 0, NEWF[2]], NEWF];
const launcherAt = (f: number): {p: V3; dist: number} => {
  const t = E.smooth(ramp(f, TOW0, TOW1)), s1 = Math.abs(LPATH[1][2] - LPATH[0][2]), s2 = Math.abs(LPATH[2][0] - LPATH[1][0]), tot = s1 + s2, d = t * tot;
  const p: V3 = d < s1 ? lerp3(LPATH[0], LPATH[1], d / s1) : lerp3(LPATH[1], LPATH[2], (d - s1) / s2);
  return {p, dist: d};
};

// ---------- camera ----------
type Shot = {f: number; pos: V3; look: V3; fov: number; roll?: number; move?: number; ease?: EaseName; path?: V3[]; cut?: boolean; trk?: (f: number) => V3;
  drift?: {pos?: V3; look?: V3; fov?: number; roll?: number; orbit?: number}};
const orbitAbout = (pos: V3, look: V3, deg: number): V3 => {
  const a = (deg * Math.PI) / 180, x = pos[0] - look[0], z = pos[2] - look[2];
  return [look[0] + x * Math.cos(a) + z * Math.sin(a), pos[1], look[2] - x * Math.sin(a) + z * Math.cos(a)];
};
const add3 = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
/** a camera on a sphere round a world point (for props and places; faces use the kit's aim()) */
const orb = (t: V3, d: number, az: number, el: number, fov: number, roll = 0, off: V3 = [0, 0, 0]) => {
  const a = (az * Math.PI) / 180, e = (el * Math.PI) / 180, look: V3 = [t[0] + off[0], t[1] + off[1], t[2] + off[2]];
  return {pos: [look[0] + Math.sin(a) * Math.cos(e) * d, look[1] + Math.sin(e) * d, look[2] + Math.cos(a) * Math.cos(e) * d] as V3, look, fov, roll};
};
const mid = (a: V3, b: V3): V3 => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
const DANI_H = (p: V3) => headAt(p, 'dani');
const MARK = (f: number): V3 => [MAPT[0] + 0.0, 1.05, MAPT[2] + 0.0 * f];

const SHOTS: Shot[] = [
  // HOOK: frame 0 = the jet on its road, the board SAME ROAD. SHOT DOWN. in the world, the dish behind, camera already moving
  {f: 0, pos: [4.5, 1.0, 10.5], look: [-4.5, 8.5, -8], fov: 54, roll: -2, move: 0, drift: {pos: [0.5, 0.2, -1.0], look: [1.5, 0.5, 0], roll: 2}},
  // "never fly": swing to the dish (it turns toward the jet)
  {f: B.never - 6, ...orb([DISH_C[0], DISH_C[1] - 0.6, DISH_C[2]], 11, 38, 6, 42, 3), move: 10, drift: {pos: [-0.2, 0.1, -0.3], roll: -2}},
  // "the same road twice": follow the jet low
  {f: B.same0 - 5, ...orb(jetNow(B.same0), 24, -30, -8, 44, -3, [0, 0, 0]), move: 9, trk: (f) => jetNow(f), drift: {pos: [0.2, 0, -0.3], roll: 2}},
  // "Night after night": the trail loop above the field, a sweep
  {f: B.night - 3, ...orb(jetNow(B.night), 20, 18, -4, 46, 2, [0, 0, 0]), move: 10, trk: (f) => jetNow(f), drift: {pos: [0.2, 0.1, -0.3], roll: -2}},
  // "flew the same road": Dani marks the map (face)
  {f: B.flew - 5, ...aim(headAt(D_MAP, 'dani'), {X: 600, Y: 820, R: 200, fov: 38, az: 14, el: 4, roll: -3}), move: 10, drift: {pos: [0.06, 0.02, -0.1], roll: 2}},
  // ---- YARD (cut under the tarp wipe) ----
  {f: YARD0, cut: true, ...orb(YD(-5.4, 0.7, -2.6), 5.5, 16, 8, 40, -2), move: 0, drift: {pos: [0.3, 0, -0.3], roll: 2}},
  // "Colonel Zoltan Dani": Dani salutes
  {f: B.colonel - 5, ...aim(headAt(YD_D, 'dani'), {X: 520, Y: 800, R: 190, fov: 38, az: -12, el: 2, roll: 2}), move: 11, drift: {pos: [0.05, 0.02, -0.12], roll: -2}},
  // "missile battery": pull-back reveal of the whole yard
  {f: B.missile - 4, ...orb(YD(-1.5, 1.8, -2.0), 17, -10, 8, 50, -2), move: 12, drift: {pos: [0.5, 0.1, -0.5], roll: 2}},
  // "built in the 1960s": crew polish the rust
  {f: B.built - 5, ...aim(headAt(YD_A, 'crewA'), {X: 540, Y: 860, R: 170, r: 0.18, fov: 38, az: 24, el: 0, roll: -3}), move: 10, drift: {pos: [0.06, 0, -0.1], roll: 2}},
  // "Nice museum": the visitor's grin
  {f: B.nice - 5, ...aim(headAt(YD_V_END, 'visitor'), {X: 540, Y: 780, R: 215, fov: 38, az: -14, el: 2, roll: 3}), move: 9, drift: {pos: [-0.05, 0.02, -0.1], roll: -2}},
  // "museum... slap": the dish and its MUSEUM PIECE? tag
  {f: B.museum - 4, ...orb(YD(5.0, 1.9, -1.0), 6.4, 12, 6, 42, -2), move: 8, drift: {pos: [0.2, 0.05, -0.2], roll: 2}},
  // "colonel,": Dani deadpan
  {f: B.colonel3 - 3, ...aim(headAt(YD_D, 'dani'), {X: 540, Y: 800, R: 200, fov: 38, az: 10, el: 1, roll: -2}), move: 8, drift: {pos: [0.04, 0.02, -0.1], roll: 2}},
  // "a visitor laughs": wide, crew sigh
  {f: B.visitor - 4, ...orb(YD(-1.5, 1.4, -0.5), 11, 6, 6, 46, 2), move: 11, drift: {pos: [0.3, 0.1, -0.3], roll: -2}},
  // "Does it come with a horse?": the visitor again, mouth flapping
  {f: B.does - 4, ...aim(headAt(YD_V_END, 'visitor'), {X: 480, Y: 760, R: 230, fov: 36, az: 20, el: 0, roll: -3}), move: 9, drift: {pos: [0.05, 0, -0.1], roll: 2}},
  // "Dani stays calm": the notebook
  {f: B.dani4 - 4, ...aim(headAt(YD_D, 'dani'), {X: 560, Y: 840, R: 200, fov: 38, az: -16, el: 3, roll: 2}), move: 10, drift: {pos: [0.05, 0.02, -0.1], roll: -2}},
  // "He just watches": visitor shrugs, walks off
  {f: B.he - 3, ...orb(YD(0.5, 1.3, 0.2), 9, 22, 4, 46, -2), move: 9, drift: {pos: [-0.3, 0.05, -0.2], roll: 2}},
  // "the sky": tilt up past Dani to the sky
  {f: B.watches + 6, ...orb(YD(-3.0, 3.2, 0.5), 8, 8, -14, 44, 3, [0, 1.0, 0]), move: 10, drift: {pos: [0.1, 0.2, -0.2], roll: -2}},
  // ---- FIELD, night (cut under the map-sheet wipe): the map and its pins ----
  {f: YARD1, cut: true, ...orb([MAPT[0], 1.0, MAPT[2]], 3.0, 10, 52, 42, -2), move: 0, drift: {pos: [0.1, 0.1, 0.1], roll: 2}},
  // "nights": crew count pins
  {f: B.nights - 4, ...aim(headAt([-6.0, 0, 2.3], 'crewA'), {X: 540, Y: 840, R: 190, r: 0.18, fov: 38, az: 22, el: 2, roll: 3}), move: 10, drift: {pos: [0.05, 0, -0.1], roll: -2}},
  // "Same corridor": over the table, the pencil line
  {f: B.same5 - 4, ...orb([MAPT[0], 1.0, MAPT[2]], 2.0, -14, 40, 40, 3), move: 10, drift: {pos: [0.1, 0.05, 0.05], roll: -2, orbit: 18}},
  // "Same hour": Dani looks at the sky
  {f: B.same5b - 4, ...aim(headAt(D_MAP, 'dani'), {X: 500, Y: 820, R: 210, fov: 38, az: -20, el: -2, roll: -2}), move: 9, drift: {pos: [0.05, 0, -0.1], roll: 2}},
  // "Between nights, his crew drags": follow the launcher on the road
  {f: B.between - 4, ...orb(launcherAt(B.drags).p, 11, 14, 8, 48, -3, [1.5, 1.4, 0]), move: 10, trk: (f) => launcherAt(f).p, drift: {pos: [0.2, 0.1, -0.3], roll: 2}},
  // "drags the battery": low front angle on the crew pulling
  {f: B.battery6 - 4, ...orb(launcherAt(B.battery6 + 6).p, 7.5, -26, 2, 44, 3, [2.6, 1.3, 0]), move: 9, trk: (f) => launcherAt(f).p, drift: {pos: [0.1, 0, -0.2], roll: -2}},
  // "a new field": the NEW FIELD sign, Dani points
  {f: B.newf - 4, ...orb(SIGN_NF, 6.5, 12, 4, 44, -2, [0.3, 1.5, 0]), move: 8, drift: {pos: [0.2, 0.05, -0.2], roll: 2}},
  // "Then one night": console and crew, wide
  {f: B.then7 - 3, ...orb(CONSOLE, 8.5, 6, 6, 46, 2, [0.5, 1.2, 0.4]), move: 10, drift: {pos: [0.3, 0.1, -0.3], roll: -2}},
  // "a faint blip crawls": the green screen
  {f: B.faint - 4, ...orb(CONSOLE, 3.4, -4, 2, 36, -2, [0, 1.5, 0]), move: 8, drift: {pos: [0.1, 0.02, -0.15], roll: 2, orbit: 10}},
  // "across the old radar": crew lean in, eyes wide
  {f: B.crawls + 4, ...aim(headAt(CA_HOOK, 'crewA'), {X: 600, Y: 820, R: 200, r: 0.18, fov: 38, az: 12, el: 0, roll: 3}), move: 9, drift: {pos: [0.05, 0, -0.1], roll: -2}},
  // "the old radar": the dish silhouette and its scan
  {f: B.old7 - 4, ...orb(DISH_C, 12, 20, 0, 44, -3, [0, -0.6, 0]), move: 10, drift: {pos: [-0.3, 0.1, -0.3], roll: 2}},
  // "Everyone said": the poster STEALTH ONLY (a fast whip, no cut)
  {f: B.everyone - 3, ...orb([6.6, 1.55, -0.6], 4.2, 16, 2, 40, -3), move: 5, drift: {pos: [0.1, 0.02, -0.15], roll: 2}},
  // "radar could not see it": crew glance at each other
  {f: B.radar8 - 2, ...orb(mid(CA_HOOK, CB_HOOK), 8, -8, 2, 46, 2, [0, 1.1, 0]), move: 9, drift: {pos: [0.2, 0, -0.2], roll: -2}},
  // "Wait, how do you shoot": the small soldier scratches his head
  {f: B.wait - 3, ...aim(headAt(CA_HOOK, 'crewA'), {X: 460, Y: 800, R: 220, r: 0.18, fov: 36, az: -14, el: 0, roll: -3}), move: 8, drift: {pos: [0.05, 0, -0.1], roll: 2}},
  // "a ghost?": the tall soldier shrugs
  {f: B.shoot + 2, ...aim(headAt(CB_HOOK, 'crewB'), {X: 600, Y: 780, R: 190, fov: 38, az: 14, el: 2, roll: 2}), move: 8, drift: {pos: [0.05, 0, -0.1], roll: -2}},
  // "The crew flicks on the targeting radar": dish spins up
  {f: B.crew10 - 3, ...orb(DISH_C, 10, -22, 2, 46, 2, [0, -0.8, 0]), move: 9, drift: {pos: [0.3, 0.1, -0.2], roll: -2}},
  // "for seconds": the CRT crosshair
  {f: B.targeting + 2, ...orb(CONSOLE, 3.2, 6, 0, 36, -2, [0, 1.5, 0]), move: 7, drift: {pos: [0.1, 0, -0.15], roll: 2}},
  // "Then they fire": Dani slams the switch (speed whip in)
  {f: B.then10 - 3, ...aim(headAt(D_CON, 'dani'), {X: 440, Y: 800, R: 210, fov: 38, az: 22, el: 0, roll: 4}), move: 6, drift: {pos: [0.05, 0, -0.1], roll: -2}},
  // "Two missiles leave the launcher": whip to the launcher, rockets climb
  {f: B.fire + 6, ...orb(NEWF, 7.5, -20, 10, 48, -4, [1.4, 2.2, 0]), move: 7, drift: {pos: [0.2, 0.2, -0.3], roll: 3}},
  // "One finds the jet": follow the rockets up
  {f: B.launcher + 2, ...orb(JET_HIT, 32, 0, -6, 52, 3, [-6, -8, 22]), move: 10, drift: {pos: [0.2, 0.2, -0.3], roll: -2}},
  // "the jet": close on the jet and the pilot
  {f: HIT_F - 20, ...orb(JET_HIT, 11, 20, -14, 44, -3, [0, -0.5, 0]), move: 9, drift: {pos: [0.2, 0, -0.3], roll: 2}},
  // "The pilot ejects": parachute opens beneath the stars
  {f: B.pilot - 4, ...orb(JET_HIT, 14, -30, -16, 50, 3, [0, -3, 0]), move: 9, drift: {pos: [0.3, -0.5, -0.3], roll: -2}},
  // "dark field": Dani with binoculars, tilt up to the chute
  {f: B.dark - 6, ...aim(headAt(D_BIN, 'dani'), {X: 540, Y: 860, R: 200, fov: 38, az: 8, el: -6, roll: -2}), move: 9, drift: {pos: [0.05, 0.1, -0.1], roll: 2}},
  // "You see,": the old dish, the red ring
  {f: B.yousee13 - 4, ...orb(DISH_C, 11, 24, 0, 44, -3, [0, -0.6, 0]), move: 9, drift: {pos: [0.15, 0.05, -0.2], roll: 2}},
  // "stealth angles": x-ray dive up the beam to the jet
  {f: B.stealth13 + 8, ...orb(JET_DIAG, 17, 12, -20, 54, 4, [0, 0, 0]), move: 8, drift: {pos: [0.2, 0.1, -0.3], roll: -2}},
  // "bounce short radar waves": macro on the flat panels
  {f: B.short13 - 4, ...orb(JET_DIAG, 7.5, -24, 20, 40, -3, [0, 0.4, 0]), move: 9, drift: {pos: [0.2, 0.05, -0.15], roll: 2, orbit: 16}},
  // ---- FLAT (cut under the crate-lid wipe) ----
  {f: FLAT0, cut: true, ...orb(FL(-0.5, 1.5, -0.5), 8.5, 28, 6, 52, -2), move: 0, drift: {pos: [0.2, 0, -0.3], roll: 2, orbit: 22}},
  // "Long waves are fatter. Like bass": the boombox
  {f: B.fatter - 3, ...orb(FL(-2.1, 1.0, -1.2), 4.2, 28, 4, 40, 3), move: 10, drift: {pos: [0.1, 0, -0.1], roll: -2, orbit: 20}},
  // "through a wall": the rattling photos
  {f: B.wall - 5, ...orb(FL(0.2, 1.7, -0.5), 6.5, 70, 3, 46, -3), move: 10, drift: {pos: [0.1, 0, -0.1], roll: 2, orbit: 22}},
  // "treble stays out": the teen covers his ears
  {f: B.treble - 3, ...aim(headAt(TEEN, 'wall'), {X: 540, Y: 800, R: 200, fov: 38, az: -20, el: 2, roll: 2}), move: 9, drift: {pos: [0.05, 0, -0.1], roll: -2}},
  // "the thump walks in": through-the-wall side view
  {f: B.thump - 4, ...orb(FL(0, 1.5, -0.8), 6.6, -60, 4, 48, -2), move: 9, drift: {pos: [0.1, 0, -0.1], roll: 2, orbit: -22}},
  // ---- FIELD again (cut under the rug wipe) ----
  {f: FLAT1, cut: true, ...orb(DISH_C, 9.5, 8, -2, 44, 2, [0, -1.2, 0]), move: 0, drift: {pos: [0.1, 0.05, -0.2], roll: -2}},
  // "a repeated road tells the crew": the road above, the crew nod
  {f: B.repeated - 3, ...aim(headAt([-0.4, 0, 1.6], 'crewA'), {X: 560, Y: 820, R: 190, r: 0.18, fov: 38, az: 12, el: 0, roll: -3}), move: 9, drift: {pos: [0.05, 0, -0.1], roll: 2}},
  // "exactly where": the dish swings to the road
  {f: B.exactly - 4, ...orb(DISH_C, 12, -26, 2, 46, 3, [1.0, -0.4, 0]), move: 10, drift: {pos: [-0.2, 0.1, -0.3], roll: -2}},
  // "to listen": Dani, ear to the night
  {f: B.listen - 4, ...aim(headAt([0.4, 0, 2.3], 'dani'), {X: 540, Y: 820, R: 200, fov: 38, az: -10, el: 0, roll: 2}), move: 9, drift: {pos: [0.05, 0, -0.1], roll: -2}},
  // "The invisible jet drops out of the night": the burning jet comes down the road (follow)
  {f: B.invisible - 4, ...orb(roadAt(0.6), 34, 6, -8, 54, -3, [0, 0, 0]), move: 10, trk: (f) => jetNow(f), drift: {pos: [0.2, 0, -0.3], roll: 2}},
  // "right on the same old road": pull-back reveal of the whole field
  {f: B.right - 6, ...orb([24, 6, 0], 38, 4, 4, 48, -2, [-2, 6, 0]), move: 12, drift: {pos: [0.4, 0.1, -0.4], roll: 2}},
  // the held punchline: faces, the tag swings on the old dish
  {f: B.road16 + 4, ...aim(mid(headAt([-0.4, 0, 1.6], 'crewA'), headAt([0.9, 0, 2.3], 'dani')), {X: 540, Y: 860, R: 200, fov: 42, az: 6, el: 0, roll: 1}), move: 10, drift: {pos: [0.03, 0.01, -0.06], roll: 0}},
];
function keysFrom(shots: Shot[], end: number): CamKey[] {
  const K: CamKey[] = [];
  shots.forEach((s, i) => {
    const next = shots[i + 1], nf = next ? next.f : end;
    const arrive = s.f + (s.move ?? 12);
    if (s.cut) K.push({f: s.f, pos: s.pos, look: s.look, fov: s.fov, roll: s.roll ?? 0, cut: true});
    else K.push({f: arrive, pos: s.pos, look: s.look, fov: s.fov, roll: s.roll ?? 0, ease: s.ease ?? 'outHard', path: s.path});
    const d = s.drift ?? {};
    const dEnd = next?.cut ? nf - 1 : nf;
    const from = s.cut ? s.f : arrive;
    if (dEnd > from) {
      const orbit = d.orbit ?? (i % 2 ? 1 : -1) * Math.min(12, 0.22 * (dEnd - from));
      K.push({f: dEnd, pos: add3(orbitAbout(s.pos, s.look, orbit), d.pos ?? [0, 0, 0]), look: add3(s.look, d.look ?? [0, 0, 0]), fov: s.fov + (d.fov ?? -1.5), roll: (s.roll ?? 0) + (d.roll ?? 0), ease: 'smooth'});
    }
  });
  return K;
}
/** every camera key stays inside its set: the flat is a room; the yard and field keep a ground floor */
const inside = (k: CamKey): CamKey => {
  const c = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
  if (k.look[0] > FLAT_X - 40 && k.look[0] < FLAT_X + 40) return {...k, pos: [c(k.pos[0], FLAT_X - 5.4, FLAT_X + 5.4), c(k.pos[1], 0.35, 2.9), c(k.pos[2], -3.4, 3.7)]};
  return {...k, pos: [k.pos[0], Math.max(0.35, k.pos[1]), k.pos[2]]};
};
const KEYS = keysFrom(SHOTS, DURATION).map(inside);
KEYS.forEach((k, i) => { if (i && k.f < KEYS[i - 1].f) throw new Error(`camera keys out of order at frame ${k.f} (a shot starts before the previous move lands)`); });
const KICKS = [{f: B.museum, a: 0.5}, {f: B.then10 + 4, a: 0.9}, {f: HIT_F, a: 1.0}, {f: FALL1 - 4, a: 0.9}];
const SHOT_F = SHOTS.map((s) => s.f);
export function camAt(f: number): Cam {
  const base = camFromKeys(KEYS, f, {kicks: KICKS, creep: 0});
  const i = SHOT_F.reduce((acc, sf, k) => (f >= sf ? k : acc), 0), s = SHOTS[i];
  let c: Cam = base;
  if (s.trk) {
    const w = ramp(f, s.f, s.f + (s.move ?? 12)), a = s.trk(s.f), b = s.trk(f), dl: V3 = [(b[0] - a[0]) * w, (b[1] - a[1]) * w, (b[2] - a[2]) * w];
    c = {...base, pos: add3(base.pos, dl), look: add3(base.look, dl)};
  }
  return {...c, flash: f >= HIT_F && f < HIT_F + 3 ? [0.9, 0.55, 0.2][f - HIT_F] : 0};
}

// ---------- the dish's aim (yaw, pitch toward a world point) ----------
const aimAt = (from: V3, to: V3): [number, number] => { const dx = to[0] - from[0], dy = to[1] - from[1], dz = to[2] - from[2]; return [Math.atan2(dx, dz), Math.atan2(dy, Math.hypot(dx, dz))]; };
function dishAim(f: number): [number, number] {
  const rest: [number, number] = [-0.75, 0.12];
  const jetA = aimAt(DISH_C, jetNow(Math.min(f, 175))), roadA = aimAt(DISH_C, roadAt(0.52));
  const scan: [number, number] = [0.3 * Math.sin(f * 0.025), 0.55 + 0.1 * Math.sin(f * 0.04)];
  const mix = (a: [number, number], b: [number, number], t: number): [number, number] => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
  if (f < 175) return mix(rest, jetA, E.smooth(ramp(f, B.never - 10, B.same0 + 12)));
  if (f < B.yousee13) return mix(jetA, scan, E.smooth(ramp(f, 175, 200)));
  if (f < B.exactly - 8) return f >= B.crew10 && f < B.fire ? [scan[0] + (f - B.crew10) * 0.12, 0.8] : mix(scan, aimAt(DISH_C, JET_DIAG), E.smooth(ramp(f, B.yousee13 - 4, B.yousee13 + 10)));
  if (f < B.invisible) return mix(aimAt(DISH_C, JET_DIAG), roadA, E.smooth(ramp(f, B.exactly - 8, B.exactly + 14)));
  return mix(roadA, aimAt(DISH_C, jetNow(f)), E.smooth(ramp(f, B.invisible, B.drops + 6)));
}

// ---------- world animation ----------
let W: World | null = null;
const show = (m: THREE.Object3D, on: boolean) => { m.visible = on; };
const tmpQ = new THREE.Quaternion(), X_AXIS = new THREE.Vector3(1, 0, 0), Y_AXIS = new THREE.Vector3(0, 1, 0);
const orient = (o: THREE.Object3D, dir: V3, axis: THREE.Vector3) => { tmpQ.setFromUnitVectors(axis, new THREE.Vector3(...dir).normalize()); o.quaternion.copy(tmpQ); };

/** the green radar screen: sweep, blips, the lock */
function drawCrt(g: CanvasRenderingContext2D, f: number, mode: 'idle' | 'blip' | 'lock') {
  g.fillStyle = '#031a0a'; g.fillRect(0, 0, 256, 256);
  g.strokeStyle = 'rgba(80,255,120,.35)'; g.lineWidth = 2;
  for (const r of [40, 80, 120]) { g.beginPath(); g.arc(128, 128, r, 0, 7); g.stroke(); }
  g.beginPath(); g.moveTo(8, 128); g.lineTo(248, 128); g.moveTo(128, 8); g.lineTo(128, 248); g.stroke();
  const a = f * 0.09;
  for (let k = 0; k < 14; k++) { g.strokeStyle = `rgba(110,255,140,${0.5 * (1 - k / 14)})`; g.lineWidth = 4; g.beginPath(); g.moveTo(128, 128); g.lineTo(128 + Math.cos(a - k * 0.06) * 120, 128 + Math.sin(a - k * 0.06) * 120); g.stroke(); }
  if (mode !== 'idle') {
    const t = clamp((f - B.blip) / 70), bx = 40 + 150 * t, by = 150 - 55 * Math.sin(t * 2.4), big = mode === 'lock' ? 11 : 6;
    g.fillStyle = mode === 'lock' ? '#e8ffe8' : '#b8ffc0'; g.beginPath(); g.arc(mode === 'lock' ? 170 : bx, mode === 'lock' ? 100 : by, big + 2 * Math.sin(f * 0.5), 0, 7); g.fill();
    if (mode === 'lock') { g.strokeStyle = '#e8ffe8'; g.lineWidth = 4; g.strokeRect(146, 76, 48, 48); }
  }
}

function updateWorld(f: number) {
  const w = W as World, cam = camAt(f), camV = new THREE.Vector3(...cam.pos);
  const sec = sectionAt(f);
  // living world: clouds drift over the ground, crickets glow, dust drifts, searchlights sweep, stars twinkle, flags wave
  w.clouds.forEach((c, i) => { c.position.x = -40 + ((i * 22 + f * 0.05) % 90); });
  w.fireflies.forEach((m, i) => { const b = m.userData.base as THREE.Vector3; m.position.set(b.x + Math.sin(f * 0.03 + i) * 0.6, b.y + Math.sin(f * 0.05 + i * 2) * 0.25, b.z + Math.cos(f * 0.027 + i) * 0.5); m.visible = Math.sin(f * 0.1 + i * 1.7) > -0.3 && sec === 'field'; });
  w.dust.forEach((m, i) => { const b = m.userData.base as THREE.Vector3, dx = sec === 'yard' ? YARD_X : 0; m.position.set(dx + b.x + ((f * 0.02 + i) % 2) - 1, b.y + Math.sin(f * 0.04 + i) * 0.2, b.z + Math.sin(f * 0.03 + i * 2) * 0.3); });
  w.searchlights.forEach((m, i) => { m.rotation.z = 0.35 * Math.sin(f * 0.012 + i * 2.1); m.rotation.x = 0.25 * Math.cos(f * 0.01 + i * 1.3); m.position.y = 70 * Math.cos(m.rotation.z) * 0.98; });
  w.stars.forEach((s, i) => { s.scale.setScalar(0.8 + 0.3 * Math.sin(f * 0.07 + i * 1.9)); });
  w.net.rotation.z = 0.02 * Math.sin(f * 0.05); w.net.position.y = 3.4 + 0.05 * Math.sin(f * 0.07);
  w.flags.forEach((fl, k) => { const pa = fl.geometry.attributes.position, b0 = fl.userData.base as Float32Array; for (let i = 0; i < pa.count; i++) { const x = b0[i * 3], y = b0[i * 3 + 1]; pa.setZ(i, Math.sin(f * 0.2 + x * 3 + y + k) * 0.18 * (x + 1.1)); } pa.needsUpdate = true; });
  w.windows.forEach((m, i) => { m.position.y = m.position.y; void i; });
  // the hook board sways a hair; the road glows and breathes
  w.hookBill.rotation.y = 0.05 * Math.sin(f * 0.04); (w.roadGlow.material as THREE.MeshBasicMaterial).opacity = 0.2 + 0.07 * Math.sin(f * 0.08);
  // the old dish: aims; the yard dish jiggles when the visitor slaps it
  const [yaw, pit] = dishAim(f);
  w.dishYaw.rotation.order = 'YXZ'; w.dishYaw.rotation.y = yaw; w.dishYaw.rotation.x = -pit;
  const slap = ramp(f, B.museum, B.museum + 26), shake = Math.sin(slap * 40) * Math.exp(-slap * 5) * (slap > 0 ? 1 : 0);
  w.dishYard.rotation.order = 'YXZ'; w.dishYard.rotation.y = 0.25 + 0.04 * Math.sin(f * 0.03) + 0.12 * shake; w.dishYard.rotation.x = -0.15;
  w.dishTag.rotation.z = 0.7 * shake + 0.05 * Math.sin(f * 0.08);
  // the launcher: parked, towed, parked at the new field; its missiles leave on "Two"
  const L = launcherAt(f);
  w.launcher.position.set(...L.p);
  w.boom.rotation.z = 0.62 + (f >= B.two - 12 && f < B.two + 4 ? 0.0 : 0);
  w.missiles.forEach((m) => { m.visible = f < ROCKET0 + 2; });
  show(w.yardLauncher, true);
  // rockets
  w.rockets.forEach((r, k) => {
    const t1 = k === 0 ? ramp(f, ROCKET0 + k * 2, ROCKET1) : ramp(f, ROCKET0 + 3, ROCKET1 + 18);
    const on = f >= ROCKET0 + k * 2 && f < (k === 0 ? ROCKET1 + 1 : ROCKET1 + 18);
    show(r, on);
    if (on) { const p = rocketAt(k, E.in(t1) * 0.4 + t1 * 0.6), p2 = rocketAt(k, Math.min(1, E.in(t1) * 0.4 + t1 * 0.6 + 0.01)); r.position.set(...p); orient(r, [p2[0] - p[0], p2[1] - p[1], p2[2] - p[2]], X_AXIS); }
  });
  // smoke: the rocket trails (0-29) and the jet's faint trail / burning trail (30-69)
  const smokeOn: boolean[] = new Array(w.smoke.length).fill(false);
  const puff = (idx: number, p: V3, s: number, op: number, tint = '#d8d8e0') => {
    const m = w.smoke[idx]; smokeOn[idx] = true; m.visible = op > 0.02; m.position.set(...p); m.scale.setScalar(Math.max(0.01, s));
    (m.material as THREE.MeshToonMaterial).opacity = clamp(op); (m.material as THREE.MeshToonMaterial).color.set(tint);
  };
  for (let k = 0; k < 2; k++) {
    const t1 = k === 0 ? ramp(f, ROCKET0, ROCKET1) : ramp(f, ROCKET0 + 3, ROCKET1 + 18);
    if (f < ROCKET0 + k * 2 || f > ROCKET1 + 40) continue;
    for (let j = 0; j < 15; j++) {
      const tt = Math.max(0, (k === 0 ? E.in(t1) * 0.4 + t1 * 0.6 : E.in(t1) * 0.4 + t1 * 0.6) - j * 0.022), age = j * 2.2 + (f > ROCKET1 + (k ? 18 : 0) ? f - ROCKET1 : 0);
      if (tt <= 0 && j > 0) continue;
      const p = rocketAt(k, tt); puff(k * 15 + j, [p[0], p[1] + 0.2 * Math.sin(j + f * 0.1), p[2]], 0.7 + age * 0.05, 0.85 - age * 0.018);
    }
  }
  const trailing = f < 175 || (f >= FALL0 && f < FALL1 + 20);
  if (trailing) for (let j = 0; j < 14; j++) {
    const p = f >= FALL0 ? jetNow(f - j * 2) : roadAt(jetU(Math.max(0, f - j * 7))), burn = f >= FALL0;
    puff(30 + j, [p[0], p[1] - (burn ? 0.3 : 0), p[2]], (burn ? 1.4 : 0.9) + j * 0.1, (burn ? 0.8 : 0.35) * (1 - j / 14), burn ? '#585866' : '#c8d0f0');
  }
  // the jet
  const jet = w.jet;
  const hitT = (f - HIT_F) / 30;
  let jv = false, jp: V3 = [0, 0, 0], jt: V3 = [1, 0, 0], jscale = 1, spin = 0;
  if (f < HIT_F) { jv = true; jp = jetNow(f); jt = roadTan(jetU(Math.min(f, 1100))); }
  else if (f < HIT_F + 42) { jv = true; jp = [JET_HIT[0] + hitT * 5, JET_HIT[1] - 4.9 * hitT * hitT * 3, JET_HIT[2] - hitT * 2]; jt = roadTan(U_HIT); spin = hitT * 5; }
  else if (f >= B.pilot + 50 && f < FLAT0 - 4) { jv = true; jp = JET_DIAG; jt = roadTan(U_DIAG); jscale = 1.6; }
  else if (f >= FALL0 && f < FALL1) { jv = true; jp = jetNow(f); jt = roadTan(fallU(f)); spin = (f - FALL0) * 0.09; }
  show(jet, jv && !(f >= FLAT0 && f < FLAT1));
  if (jv) { jet.position.set(...jp); jet.scale.setScalar(jscale); jet.lookAt(jp[0] + jt[0], jp[1] + jt[1], jp[2] + jt[2]); jet.rotateZ(0.25 * Math.sin(f * 0.03) + spin); }
  // flames on the burning jet and a fire on the field at the crash
  const burning = (f >= HIT_F + 1 && f < HIT_F + 42) || (f >= FALL0 && f < FALL1);
  w.flames.forEach((m, i) => {
    const crashed = f >= FALL1;
    if (burning) { const a = f * 0.4 + i * 1.7; show(m, true); m.position.set(jp[0] + Math.sin(a) * 1.4, jp[1] + Math.abs(Math.sin(a * 0.7 + i)) * 1.4 - 0.2, jp[2] + Math.cos(a) * 0.8); m.scale.setScalar(0.9 + 0.5 * Math.sin(a * 1.3)); }
    else if (crashed && i < 14) { const end = roadAt(0.998), a = f * 0.35 + i; show(m, true); m.position.set(end[0] + (i - 7) * 0.5, end[1] + 0.3 + Math.abs(Math.sin(a)) * 1.4, end[2] + Math.sin(i * 2) * 0.8); m.scale.setScalar(1.0 + 0.5 * Math.sin(a)); }
    else show(m, false);
  });
  const bl = w.blast, bt = f - HIT_F, bt2 = f - FALL1;
  show(bl, (bt >= 0 && bt < 16) || (bt2 >= 0 && bt2 < 22));
  if (bl.visible) { const c = bt >= 0 && bt < 16 ? JET_HIT : roadAt(0.998), a = bt >= 0 && bt < 16 ? bt : bt2; bl.position.set(...c); bl.scale.setScalar(0.4 + a * (bt >= 0 && bt < 16 ? 0.1 : 0.25)); bl.rotation.y = a * 0.2; }
  // parachute: opens after "ejects", sinks past the stars
  const cp = f >= B.ejects + 4 && f < FLAT0 - 6;
  const pilotP = (ff: number): V3 => [JET_HIT[0] + 3 + ramp(ff, B.ejects, B.dark + 40) * 4, JET_HIT[1] - 2 - E.smooth(ramp(ff, B.ejects + 8, B.dark + 40)) * 7 + (ramp(ff, B.ejects - 4, B.ejects + 14) < 1 ? 3 * (1 - ramp(ff, B.ejects - 4, B.ejects + 14)) : 0), JET_HIT[2] + 1];
  show(w.chute, cp && f < B.yousee13 + 6);
  if (w.chute.visible) { const p = pilotP(f), op = ramp(f, B.ejects + 4, B.ejects + 16); w.chute.position.set(p[0], p[1] - 0.4, p[2]); w.chute.scale.setScalar(op); w.chute.lookAt(camV.x, w.chute.position.y, camV.z); w.chute.rotation.z = 0.05 * Math.sin(f * 0.09); }
  // the map: pencil line and pins
  const pl = ramp(f, B.flew + 4, B.road1) * 0.3 + ramp(f, B.weeks + 14, B.hour) * 0.7;
  show(w.pencil, pl > 0.02 && sec === 'field');
  w.pencil.position.set(MAPT[0] - 0.8 + 1.5 * pl * 0.5, 1.025, MAPT[2] + 0.05); w.pencil.scale.set(Math.max(0.01, 1.5 * pl), 1, 1); w.pencil.rotation.y = -0.18;
  w.pins.forEach((m, i) => { const t0 = B.weeks + 12 + i * 4, s = E.back(ramp(f, t0, t0 + 8)); show(m, f >= t0 && f < FLAT0 && f >= YARD1 && f < B.then7 + 4); const u = i / 13; m.position.set(MAPT[0] - 0.75 + 1.5 * u + 0.03 * Math.sin(i * 5), 1.09 + (1 - s) * 0.5, MAPT[2] + 0.05 - 0.18 * u + 0.05 * Math.cos(i * 3)); m.scale.setScalar(Math.max(0.01, s)); });
  w.pinsYard.forEach((m) => { m.scale.setScalar(1 + 0.2 * Math.sin(f * 0.1)); });
  // the CRT (field) and the yard's screen
  const mode = f >= B.then10 - 4 && f < B.fire + 20 ? 'lock' : f >= B.faint - 4 && f < B.then10 - 8 ? 'blip' : 'idle';
  drawCrt(w.crt.g, f, mode); w.crt.tex.needsUpdate = true;
  if (sec === 'yard') { drawCrt(w.crtYard.g, f, 'idle'); w.crtYard.tex.needsUpdate = true; }
  w.lever.rotation.x = -0.9 * E.smooth(ramp(f, B.then10 - 4, B.then10 + 3));
  // radar waves in the x-ray dive: short waves bounce off the jet's flat panels
  const WN = w.waves.length, dive0 = B.see13 + 2, dive1 = B.away + 24;
  w.waves.forEach((m, i) => {
    const on = f >= dive0 && f < dive1;
    if (!on) { m.visible = false; return; }
    const r1 = Math.sin(i * 12.9898) * 0.5 + 0.5, r2 = Math.sin(i * 78.233) * 0.5 + 0.5, r3 = Math.sin(i * 39.346) * 0.5 + 0.5;
    const ph = (((f - dive0) / 40 + i / WN) % 1 + 1) % 1;
    const hit: V3 = [JET_DIAG[0] + (r1 - 0.5) * 4.4, JET_DIAG[1] + 0.3, JET_DIAG[2] + (r2 - 0.5) * 3.4];
    const src: V3 = [hit[0] - 16 + r3 * 4, hit[1] - 12, hit[2] + 22];
    const away: V3 = [hit[0] + (r1 < 0.5 ? -1 : 1) * (9 + r2 * 8), hit[1] + 3 + r3 * 7, hit[2] - 10 - r1 * 5];
    const p = ph < 0.5 ? lerp3(src, hit, ph * 2) : lerp3(hit, away, (ph - 0.5) * 2), d = ph < 0.5 ? [hit[0] - src[0], hit[1] - src[1], hit[2] - src[2]] as V3 : [away[0] - hit[0], away[1] - hit[1], away[2] - hit[2]] as V3;
    m.visible = true; m.position.set(...p); orient(m, d, Y_AXIS); m.scale.setScalar(1.3 * (1 - 0.5 * ramp(ph, 0.5, 1)));
  });
  // the ring (the ONE red ring): a hand-drawn loop round the old dish at "You see,"
  const rOn = f >= B.yousee13 + 1 && f < B.stealth13 + 12;
  show(w.ring, rOn);
  if (rOn) {
    const p = clamp((f - (B.yousee13 + 1)) / 9), fade = 1 - ramp(f, B.stealth13 + 4, B.stealth13 + 12);
    w.ring.geometry.dispose(); w.ring.geometry = ringGeo(new THREE.Vector3(DISH_C[0], DISH_C[1], DISH_C[2]), cam, DISH_R * 1.28, DISH_R * 1.28, p);
    (w.ring.material as THREE.MeshBasicMaterial).opacity = fade;
  }
  // flat: boombox pulses, photos rattle, notes walk through the wall (bass) or bounce off it (treble)
  const bb = ramp(f, FLAT0, FLAT0 + 10) * (f < FLAT1 ? 1 : 0), beat = Math.max(0, Math.sin(f * 0.62));
  w.boomboxCones.forEach((c) => c.scale.set(1 + 0.18 * beat * bb, 1 + 0.18 * beat * bb, 0.5 + 0.3 * beat * bb));
  const amp = ramp(f, B.fatter, B.thump + 14);
  w.photos.forEach((p, i) => { p.rotation.x = amp * 0.12 * Math.sin(f * 0.9 + i * 1.3) * bb; p.position.y = 1.5 + (i % 2) * 0.7 + amp * 0.025 * Math.sin(f * 1.3 + i) * bb; });
  w.boombox.position.y = 0.012 * Math.sin(f * 0.62) * bb;
  w.notes.forEach((n, i) => {
    const bass = i < 8, k = bass ? i : i - 8, per = bass ? 46 : 38, t0 = (bass ? B.fatter : B.treble - 20) + k * (bass ? 9 : 7);
    const on = sec === 'flat' && f >= t0 && f < (bass ? FLAT1 : B.thump + 8);
    if (!on) { show(n, false); return; }
    const ph = (((f - t0) / per) % 1 + 1) % 1, wallX = FLAT_X;
    const from: V3 = FL(-1.7, 1.0 + (k % 4) * 0.2, -1.4 + (k % 3) * 0.5);
    let p: V3, s: number;
    if (bass) { p = [lerp(from[0], FLAT_X + 4.3, ph), from[1] + 0.4 * Math.sin(ph * 6 + k), from[2] + 0.4 * Math.sin(ph * 4 + k)]; s = 1.7 * Math.sin(Math.PI * Math.min(1, ph * 1.2)) ** 0.5 + 0.2; }
    else { const reach = clamp(ph * 2); const x = ph < 0.5 ? lerp(from[0], wallX - 0.2, reach) : lerp(wallX - 0.2, from[0] + 0.3, (ph - 0.5) * 2); p = [x, from[1] + 0.5 * Math.sin(ph * 5 + k), from[2]]; s = 0.8 * (1 - 0.7 * ramp(ph, 0.6, 1)); }
    show(n, true); n.position.set(...p); n.scale.setScalar(Math.max(0.01, s)); n.lookAt(camV); n.rotateZ(0.3 * Math.sin(f * 0.2 + i));
  });
  // 3D props held by hands: binoculars (Dani, "dark field"), notebook (Dani writing)
  const binos = f >= B.pilot + 6 && f < B.yousee13 - 2;
  show(w.binos, binos);
  if (binos) { const h = headAt(D_BIN, 'dani'); w.binos.position.set(h[0], h[1] - 0.03, h[2] + 0.32); w.binos.lookAt(camV); w.binos.rotateY(Math.PI / 2); w.binos.scale.setScalar(1.5); }
  const nb = f >= B.dani4 - 2 && f < YARD1;
  show(w.notebook, nb);
  if (nb) { w.notebook.position.set(YD_D[0] + 0.18, 1.3 + 0.015 * Math.sin(f * 0.4), YD_D[2] + 0.35); w.notebook.lookAt(camV); w.notebook.rotateX(-0.2); w.notebook.scale.setScalar(1.6); }
  // the foreground wipes: a big 3D panel slides past the lens while the set swaps behind it
  w.wipes.forEach((g, k) => {
    const wp = WIPES[k], t = (f - (wp.c - WIPE_LEN / 2)) / WIPE_LEN, on = t >= 0 && t <= 1;
    show(g, on);
    if (!on) return;
    const fwd = new THREE.Vector3(...cam.look).sub(camV).normalize(), right = new THREE.Vector3().crossVectors(fwd, new THREE.Vector3(0, 1, 0)).normalize();
    const off = lerp(1.05, -1.05, t) * (cam.fov > 50 ? 1.3 : 1), p = camV.clone().addScaledVector(fwd, 1.35).addScaledVector(right, off);
    g.position.copy(p); g.lookAt(camV); g.scale.set(0.62, 1, 1); g.rotateZ((k % 2 ? -1 : 1) * 0.12 * (1 - 2 * t));
  });
  void DISH_P;
}

/** the ONE red ring: a hand-drawn loop (Errata accent), drawn in 9 frames, facing the lens */
function ringGeo(center: THREE.Vector3, cam: Cam, rx: number, ry: number, p: number) {
  const fwd = new THREE.Vector3(cam.pos[0] - center.x, cam.pos[1] - center.y, cam.pos[2] - center.z).normalize();
  const right = new THREE.Vector3(0, 1, 0).cross(fwd).normalize(), up = fwd.clone().cross(right).normalize();
  const pts: THREE.Vector3[] = [], n = 48, a0 = 2.2, span = Math.PI * 2 * 1.06 * Math.max(0.02, p);
  for (let i = 0; i <= n; i++) {
    const a = a0 + span * (i / n), wv = 1 + 0.05 * Math.sin(a * 3 + 1) + 0.06 * (i / n);
    pts.push(center.clone().addScaledVector(right, Math.cos(a) * rx * wv).addScaledVector(up, Math.sin(a) * ry * wv).addScaledVector(fwd, 0.8));
  }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 64, 0.07, 6, false);
}

// ---------- actors ----------
function actors(f: number, sec: Section): Actor[] {
  const out: Actor[] = [];
  if (sec === 'field') {
    // beats: map (f < 175 and weeks), tow, console, binoculars, finale
    const tow =f >= TOW0 && f < B.then7 - 2, con = f >= B.then7 - 2 && f < B.pilot - 6, bin = f >= B.pilot - 6 && f < FLAT0, fin = f >= FLAT1;
    let dp: V3 = D_MAP, ap: V3 = CA_HOOK, bp: V3 = CB_HOOK, aw = -1, bw = -1, dw = -1;
    if (f >= YARD1 && f < TOW0) { ap = [-6.0, 0, 2.3]; bp = [-3.4, 0, 2.5]; }
    if (tow) {
      const L = launcherAt(f), moving = f > TOW0 && f < TOW1 - 4, ph = (d: number, o: number) => (moving ? walk(f, TOW0, 1, 0.55, d + o).phase : -1);
      ap = [L.p[0] + 2.6, 0, L.p[2] + 0.9]; bp = [L.p[0] + 3.9, 0, L.p[2] + 0.5]; dp = [L.p[0] + 6.4, 0, L.p[2] + 1.6];
      aw = ph(L.dist, 0); bw = ph(L.dist, 0.4); dw = ph(L.dist, 0.2);
    }
    if (con) { dp = D_CON; }
    if (bin) { dp = D_BIN; }
    if (fin) { dp = [0.5, 0, 2.3]; ap = [-0.5, 0, 1.6]; bp = [1.9, 0, 1.5]; }
    // Dani
    const dEx = at<Pose['expr']>([[0, 'deadpan'], [B.dani4, 'deadpan'], [B.weeks, 'think'], [B.between, 'smile'], [B.then7, 'worried'], [B.faint, 'think'], [B.wait, 'deadpan'], [B.then10 - 2, 'angry'], [B.fire + 4, 'smug'],
      [B.ejects, 'think'], [B.dark, 'sly'], [B.exactly, 'smug'], [B.invisible, 'think'], [B.drops, 'shock'], [B.road16 - 2, 'deadpan']], f);
    const dArmR = arm('R', [[0, 'hang'], [B.never - 8, 'point'], [B.same0 + 20, 'hang'], [B.flew - 8, 'hold'], [YARD1, 'hold'], [B.between + 4, 'point'], [B.faint, 'hang'], [B.then10 - 8, 'point'], [B.then10 + 2, 'hold'],
      [B.pilot - 4, 'mouth'], [B.yousee13 - 6, 'hang'], [B.exactly - 6, 'point'], [B.listen - 6, 'hang']], f);
    const dArmL = arm('L', [[0, 'hip'], [B.then7, 'hang'], [B.pilot - 4, 'hold'], [B.yousee13 - 6, 'hip'], [B.listen - 6, 'ear'], [B.drops - 4, 'hip']], f);
    out.push(actor('dani', dp, {expr: dEx, ...dArmR, ...dArmL, look: f < 175 ? 0.6 : bin ? 0.3 : -0.4, walk: dw, lean: f >= B.never - 6 && f < B.never + 20 ? -3 : 0}, f, 1));
    // crew
    const aEx = at<Pose['expr']>([[0, 'smile'], [B.weeks, 'think'], [B.nights, 'smile'], [B.between, 'worried'], [B.then7, 'neutral'], [B.faint, 'shock'], [B.radar8, 'worried'], [B.wait, 'think'], [B.shoot + 2, 'worried'],
      [B.then10 + 2, 'shock'], [B.fire, 'worried'], [B.dark, 'shock'], [B.repeated, 'smile'], [B.exactly, 'grin'], [B.drops, 'shock']], f);
    const bEx = at<Pose['expr']>([[0, 'neutral'], [B.between, 'worried'], [B.then7, 'neutral'], [B.faint, 'shock'], [B.radar8, 'think'], [B.wait, 'neutral'], [B.shoot + 2, 'deadpan'], [B.then10 + 2, 'worried'], [B.dark, 'shock'],
      [B.repeated, 'smile'], [B.exactly, 'grin'], [B.drops, 'shock']], f);
    const covers = f >= B.then10 + 4 && f < B.two + 12;
    out.push(actor('crewA', ap, {expr: aEx, ...arm('R', [[0, 'hang'], [B.nights - 4, 'point'], [B.same5, 'hang'], [B.between, 'hold'], [B.faint - 6, 'point'], [B.wait - 2, 'ear'], [B.wait + 18, 'hang'], [B.then10 + 4, 'ear'], [B.two + 12, 'hang'], [B.repeated, 'up'], [B.repeated + 14, 'hang']], f),
      ...arm('L', [[0, 'hang'], [B.between, 'hold'], [B.faint - 6, 'hang'], [B.then10 + 4, 'ear'], [B.two + 12, 'hang']], f), walk: aw, look: -0.5, lean: f >= B.faint - 4 && f < B.old7 ? 7 : 0,
      talk: 0}, f, 2));
    out.push(actor('crewB', bp, {expr: bEx, ...arm('R', [[0, 'hang'], [B.between, 'hold'], [B.shoot, 'shrug'], [B.shoot + 24, 'hang'], [B.then10 + 4, 'ear'], [B.two + 12, 'hang'], [B.repeated + 4, 'up'], [B.repeated + 18, 'hang']], f),
      ...arm('L', [[0, 'hang'], [B.between, 'hold'], [B.shoot, 'shrug'], [B.shoot + 24, 'hang'], [B.then10 + 4, 'ear'], [B.two + 12, 'hang']], f), walk: bw, look: 0.5, lean: f >= B.faint - 4 && f < B.old7 ? -6 : 0}, f, 3));
    void covers;
    // the pilot: rides the jet's back (smile, then shock at the hit), ejects, hangs under the chute
    if (f >= B.two - 30 && f < B.yousee13 + 6 && f >= B.leave - 6) {
      const hung = f >= B.ejects, pj = hung ? pilotP2(f) : ([JET_HIT[0] - 0.05, JET_HIT[1] + 0.6, JET_HIT[2] - 0.4] as V3);
      const pEx = at<Pose['expr']>([[0, 'smug'], [B.one - 6, 'shock'], [B.ejects + 10, 'worried'], [B.dark, 'neutral']], f);
      out.push(actor('pilot', pj, {expr: pEx, ...arm('L', [[0, 'hip'], [B.ejects, 'up']], f), ...arm('R', [[0, 'hip'], [B.ejects, 'up']], f), look: 0.3}, f, 5, {blob: false, s: hung ? 0.7 : 0.55, alpha: ramp(f, B.leave - 6, B.leave + 6)}));
    }
  } else if (sec === 'yard') {
    const dEx = at<Pose['expr']>([[0, 'deadpan'], [B.dani, 'neutral'], [B.nice, 'deadpan'], [B.colonel3, 'neutral'], [B.dani4, 'deadpan']], f);
    out.push(actor('dani', YD_D, {expr: dEx, ...arm('R', [[0, 'hang'], [B.dani - 6, 'ear'], [B.sixties + 18, 'hang'], [B.dani4 - 4, 'hold']], f), ...arm('L', [[0, 'hip'], [B.dani4 - 4, 'hold']], f), look: 0.4}, f, 1));
    const polish = Math.sin(f * 0.35) * 0.5 + 0.5;
    out.push(actor('crewA', YD_A, {expr: at<Pose['expr']>([[0, 'bored'], [B.horse, 'bored'], [B.horse + 4, 'worried']], f), ...arm('R', [[0, 'hang'], [B.missile - 6, 'hold']], f), armL: 'hold', armL2: 'wave', mixL: ramp(f, B.missile - 6, B.missile + 8) * polish * 0.9, look: 0.6}, f, 2));
    out.push(actor('crewB', YD_B, {expr: at<Pose['expr']>([[0, 'neutral'], [B.horse, 'bored']], f), armR: 'hold', armR2: 'wave', mixR: ramp(f, B.missile - 6, B.missile + 8) * (1 - polish) * 0.9, ...arm('L', [[0, 'hang'], [B.missile - 6, 'hold']], f), look: 0.4,
      lean: f >= B.horse && f < B.horse + 20 ? 4 : 0}, f, 3));
    // the visitor: strolls in, slaps the dish, laughs, shrugs and strolls off
    const vin = E.smooth(ramp(f, B.nice - 40, B.nice - 6)), vout = E.smooth(ramp(f, B.he, B.he + 36));
    const vx = lerp(9, YD_V_END[0] - YARD_X, vin) + vout * 6;
    const vp: V3 = [YARD_X + vx, 0, lerp(2.0, YD_V_END[2], vin) + vout * 1.5];
    const moving = (vin > 0 && vin < 1) || (vout > 0 && vout < 1);
    const vEx = at<Pose['expr']>([[0, 'smile'], [B.nice, 'laugh'], [B.does + 2, 'grin'], [B.horse + 6, 'laugh'], [B.dani4 + 6, 'smug'], [B.he, 'neutral']], f);
    const vTalk = talk(f, B.nice, B.laughs - 6) + talk(f, B.does, B.horse + 8);
    out.push(actor('visitor', vp, {expr: vEx, talk: clamp(vTalk), ...arm('R', [[0, 'hang'], [B.nice - 4, 'up'], [B.museum + 6, 'hip'], [B.does, 'point'], [B.dani4, 'hang'], [B.he, 'shrug'], [B.he + 30, 'hang']], f), ...arm('L', [[0, 'hang'], [B.museum, 'hip']], f),
      walk: moving ? walk(f, B.nice - 40, 1.2, 0.55, (vin + vout) * 7).phase : -1, lean: vEx === 'laugh' ? 6 * Math.sin(f * 0.4) : 0, look: -0.4, squash: vEx === 'laugh' ? 0.02 * Math.sin(f * 0.8) : 0}, f, 6));
    // background life: a guard and a tourist cross the yard
    const ga = walk(f, 0, 0.9, 0.55), gb = walk(f, 0, 0.7, 0.55);
    out.push(actor('guard', [YARD_X - 9 + ((ga.dist + 6) % 20), 0, -5.4], {expr: 'neutral', walk: ga.phase, look: 0.6, armL: 'hold', armR: 'hang'}, f, 7, {alpha: 1 - ramp(Math.abs(((ga.dist + 6) % 20) - 10), 8, 10)}));
    out.push(actor('tourist', [YARD_X + 11 - ((gb.dist + 4) % 22), 0, 2.8], {expr: 'smile', walk: gb.phase, look: -0.6, armR: 'up', armL: 'hang'}, f, 8, {alpha: 1 - ramp(Math.abs(((gb.dist + 4) % 22) - 11), 9, 11)}));
  } else {
    const hits = f >= B.bass && f < B.in14 + 14;
    out.push(actor('wall', TEEN, {expr: at<Pose['expr']>([[0, 'grin'], [B.fatter, 'shock'], [B.treble, 'angry'], [B.thump, 'worried']], f), ...arm('R', [[0, 'hang'], [B.fatter - 6, 'ear']], f), ...arm('L', [[0, 'hold'], [B.fatter - 6, 'ear']], f),
      look: 0.7, lean: hits ? 5 * Math.sin(f * 0.62) : 0, squash: hits ? 0.015 * Math.sin(f * 0.62) : 0}, f, 9));
  }
  return out;
}
const pilotP2 = (f: number): V3 => {
  const r = (ff: number) => ramp(ff, B.ejects, B.dark + 40);
  return [JET_HIT[0] + 3 + r(f) * 4, JET_HIT[1] - 2 - E.smooth(ramp(f, B.ejects + 8, B.dark + 40)) * 7 + 3 * (1 - ramp(f, B.ejects - 4, B.ejects + 14)), JET_HIT[2] + 1];
};

// ---------- the Short ----------
const lensFor = (c: Cam): {focus: number; cinf: number} => {
  const d = Math.hypot(c.pos[0] - c.look[0], c.pos[1] - c.look[1], c.pos[2] - c.look[2]);
  return {focus: d, cinf: c.fov <= 34 ? 12 : c.fov <= 41 ? 7 : 0};
};
/** heads on screen at f (world centre + radius): film/scripts/toon_faces.mjs checks captions and edges with it */
export function heads(f: number): Head[] {
  HEADS = []; actors(f, sectionAt(f)); return HEADS;
}
export const OLDRADAR = {
  build: (e: Parameters<typeof buildWorld>[0]) => { W = buildWorld(e); return updateWorld; },
  frame: (f: number): FrameState => {
    const cam = camAt(f), sec = sectionAt(f);
    HEADS = [];
    const light: Light = sec === 'yard' ? LIGHTS.day : sec === 'flat' ? LIGHTS.interior : LIGHTS.night;
    const shadowAt: V3 = sec === 'yard' ? [YARD_X, 1, 0] : sec === 'flat' ? [FLAT_X, 1, 0] : [0, 1, 0];
    return {cam, light, dof: lensFor(cam), actors: actors(f, sec), shadowAt};
  },
};
void LS; void LE; void MARK; void DANI_H;
