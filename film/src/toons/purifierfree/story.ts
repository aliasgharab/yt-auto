// "purifierfree": a casino built a fortress and lost its secrets through a smart thermometer on a fish tank.
// Every beat is timed from the narration's word timings (public/voice/purifierfree.words.json): actions land 0-3 frames
// before their word, so a re-voiced script re-flows the whole Short.
//
// ACTION TIMELINE (clause by clause; A story, B face, C body, D reactor, E fx, F living bg, G foreground parallax, cam)
//  L0  hook      "casino built a fortress" A dots leak from the thermometer under the hanging headline placard (FORTRESS BEATEN / BY A FISH TANK);
//                B guard A gapes  D "!" pops over him  F fish, bubbles, slot lights, guests  G rope posts + plant  cam: stakes wide -> whip to vault door
//                "then lost its secrets" macro of the leaking thermometer -> "through a fish tank" pull-back to tank + guard
//  L1  "cameras, guards, firewall thick as a vault door"  A tilt up the FIREWALL vault door, ceiling camera blinks, two guards march in and stand proud
//  L2  "front desk / glowing fish tank / smart thermometer"  A desk, tank glow-up, goldfish swims past the thermometer tag, macro then pull-back
//  L3  chief taps the glass "fortress unbeatable"  A chief walks up and taps the glass (kick)  B smug brows, mouth flaps  D guard A nods
//  L4  guard laughs "hacker is a goldfish"  A guard laughs, doubles over  D chief grins  E goldfish winks (orbit)
//  L5  hideout: attacker studies the thermometer on the laptop, calm  A attacker types, screen shows the tank  F fan turns, screens flicker  push through
//  L6  guard B snorts "water temperature?"  A snort + laugh  D everybody cracks up  G foreground rope post wipe
//  L7  chief wipes a tear "fish count cards!"  A wipes tear  D guards slap knees  E tiny cards? (laugh marks)
//  L8  night: "thermometer becomes a door"  A LED glows, little door swings open with light  F lobby at night, chandeliers, fish
//  L9  "weak forgotten way in, wired to the network"  A cable glows, orange dot rides it  cam follows the dot (two orbiting follows)
//  L10 "attacker slips through, heads for the database"  A dot runs the server-room cable to the HIGH ROLLERS cabinet  follow x2, macro on sign
//  L11 "nothing happens ... night one a trickle, two bigger, three the guards nap"  A stream grows each night, NIGHT n sign  D guard naps (zzz)  F fans, lamps
//  L12 "ten gigabytes drifted out"  A overflowing stream leaves through the door, 10 GB sign  pull back
//  L13 "Where to? Finland"  A dots land in the glowing FINLAND box  F snow, aurora  whip
//  L14 "Wait, the fish tank did that?"  A guard points, "!" marks  D chief freezes  hard cut
//  L15 "alarm catches a thermometer chatting with Finland, cuts the connection"  A analyst taps tablet, chat bubbles, cable snaps + sparks  E beacon pulses
//  L16 "guards stare at the tank, the fish stare back"  A guards lean in  D goldfish stares  orbit
//  L17 "chief goes pale... gadget nobody remembered"  A chief sits  D guard pats shoulder
//  L18 "You see, the thermometer was already inside the network"  A the ONE red ring on the thermometer, x-ray dive into the server room
//  L19 "attacker skipped the firewall"  A dot circles the FIREWALL door and never touches it (follow orbit)
//  L20 "like a plumber your own staff let in"  A plumber strolls the offices  D staff wave him on  F office life  follow
//  L21 "the vault door guarded a front entrance he never used"  A closed empty door, a moth, dust  push in
//  L22 ending: thermometer glows red, goldfish glides past smug  A + pull-back to the whole lobby, then a clean held close-up of the fish
import * as THREE from 'three';
import {Actor, FrameState, Light} from '../../toon/engine';
import {drawToon, Outfit, Pose, poseKey} from '../../toon/cast';
import {at, blinkAt, Cam, camFromKeys, CamKey, clamp, E, EaseName, idle, lerp, lerp3, ramp, talk, V3} from '../../toon/motion';
import {LIGHTS} from '../../toon/lights';
import {buildWorld, CABINET, D, DC, DC_BOX, DESK, F, FIN, FINBOX, H, HIDE, HIDE_BOX, LOBBY_BOX, O, OFF_BOX, OFFICE, TANK, THERMO, VAULT, World} from './world';
import wordsJson from '../../../public/voice/purifierfree.words.json';
import voiceJson from '../../../public/voice/purifierfree.json';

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
export const DURATION = WORDS[WORDS.length - 1].f + Math.round((WORDS[WORDS.length - 1].e - WORDS[WORDS.length - 1].s) * 30) + 24;

// ---------- cast (new for this Short) ----------
const CAST: Record<string, Outfit> = {
  chief: {shirt: '#23365e', shirt2: '#cfd3da', pants: '#1b2238', size: 'big', moustache: true, hairCol: '#9a9aa0', lanyard: '#c9ccd4', hair: 'comb', round: true},
  guard: {shirt: '#d4403a', pants: '#2d3140', hat: 'flat', hatCol: '#5a5a66', hairCol: '#4a3326', slim: true},
  guard2: {shirt: '#d4403a', pants: '#2d3140', hat: 'cap', hatCol: '#2f3a6b', hairCol: '#3a2a20', size: 'big'},
  attacker: {shirt: '#f08a24', hood: '#d9741a', pants: '#33384a', glasses: true, hair: 'side', hairCol: '#3a2a20', slim: true},
  analyst: {shirt: '#4f9a5a', shirt2: '#e8e2d0', pattern: 'cardigan', pants: '#55524f'},
  plumber: {shirt: '#e2c13a', shirt2: '#2f6fb0', pattern: 'apron', pants: '#2f6fb0', hat: 'cap', hatCol: '#c8423b', moustache: true, hairCol: '#4a3326', size: 'big'},
  staffA: {shirt: '#8a6ac8', pants: '#3a3a48', hair: 'curly', hairCol: '#2d2018'},
  staffB: {shirt: '#d8a040', pants: '#4a4152', glasses: true, hair: 'side', hairCol: '#5a3a26'},
  staffC: {shirt: '#3a9a8a', pants: '#2f2c38', hair: 'tuft', hairCol: '#4a3326', size: 'teen'},
  guestA: {shirt: '#d86aa8', pants: '#2f2c38', hair: 'curly', hairCol: '#2d2018'},
  guestB: {shirt: '#4ab3d9', shirt2: '#ffffff', pattern: 'stripes', pants: '#6b4a7a', hat: 'flat', hatCol: '#7a5a3a'},
  guestC: {shirt: '#9a58e8', pants: '#3a3a48', hair: 'side', hairCol: '#8a4a2a', size: 'teen'},
};
type Size = 'kid' | 'teen' | 'adult' | 'big';
const PX = 2.25 / 1000;
const headOf = (size: Size = 'adult') => {
  const sc = size === 'kid' ? 0.74 : size === 'teen' ? 0.88 : 1, R = size === 'kid' ? 128 : 112;
  const py = 975 - (975 - (535 - 0.82 * R)) * sc;
  return {dy: (1000 - py) * PX - 2.25 * 0.025, r: R * 1.06 * sc * PX};
};
export type Head = {id: string; p: V3; r: number; moving?: boolean};
let HEADS: Head[] = [];
let PROBE = false;
// Background extras fade out while their face would be cut by a frame edge or sit under the caption band
// (the subject nearest the camera's look point is never faded: that shot is reframed instead).
const _cam = new THREE.PerspectiveCamera(40, 1080 / 1920, 0.05, 2500);
const BAD_CACHE = new Map<number, Set<string>>();
function badIds(f: number): Set<string> {
  const hit = BAD_CACHE.get(f);
  if (hit) return hit;
  const saved = HEADS; HEADS = []; PROBE = true;
  const set = sectAt(f)[1];
  actors(f, set);
  const hs = HEADS; HEADS = saved; PROBE = false;
  const c = camAt(f), bad = new Set<string>();
  _cam.position.set(...c.pos); _cam.up.set(0, 1, 0); _cam.lookAt(...c.look); _cam.rotateZ((c.roll * Math.PI) / 180);
  _cam.fov = c.fov; _cam.updateProjectionMatrix(); _cam.updateMatrixWorld();
  const right = new THREE.Vector3(1, 0, 0).applyQuaternion(_cam.quaternion), upv = new THREE.Vector3(0, 1, 0).applyQuaternion(_cam.quaternion);
  const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(_cam.quaternion);
  let subject = '', best = 1e9;
  for (const h of hs) { if (h.id.startsWith('guest')) continue; const d = Math.hypot(h.p[0] - c.look[0], h.p[1] - c.look[1], h.p[2] - c.look[2]); if (d < best) { best = d; subject = h.id; } }
  for (const h of hs) {
    if (h.id === subject) continue;
    const p = new THREE.Vector3(...h.p);
    if (p.clone().sub(_cam.position).dot(fwd) < 0.1) continue;
    const s = p.clone().project(_cam), x = ((s.x + 1) / 2) * 1080, y = ((1 - s.y) / 2) * 1920;
    const e = p.clone().addScaledVector(right, h.r).project(_cam), r = Math.abs(((e.x + 1) / 2) * 1080 - x);
    const e2 = p.clone().addScaledVector(upv, h.r).project(_cam), rv = Math.abs(((1 - e2.y) / 2) * 1920 - y);
    if (x + r < 0 || x - r > 1080 || y + rv < 0 || y - rv > 1920) continue;
    const outside = Math.max(0, r - x, x + r - 1080, rv - y, y + rv - 1920);
    const crop = outside > 0.1 * r && r > 40 && !h.moving;
    const band = y + rv * 0.9 > 1230 && y - rv * 0.9 < 1372 && Math.abs(x - 540) < 380 + r * 0.8;
    if (crop || band || 2 * r > 0.55 * 1080) bad.add(h.id);
  }
  if (BAD_CACHE.size > 400) BAD_CACHE.clear();
  BAD_CACHE.set(f, bad);
  return bad;
}
const cullAlpha = (id: string, f: number): number => {
  // Smooth fade over +-8 frames, one sample per frame: alpha falls 1/6 per newly-bad sample instead of
  // the old thirds (1, 2/3, 1/3, 0), which stepped visibly on the Dec 18 render. The window stops at
  // section boundaries so badness from the previous set cannot fade an actor in the new one.
  const sec = sectAt(f), si = SECTS.indexOf(sec), lo = sec[0], hi = si + 1 < SECTS.length ? SECTS[si + 1][0] - 1 : Number.MAX_SAFE_INTEGER;
  let n = 0;
  for (let s = -8; s <= 8; s++) if (badIds(Math.max(0, Math.max(lo, Math.min(hi, f + s)))).has(id)) n++;
  return Math.max(0, Math.min(1, 1 - n / 6));
};
const actor = (id: string, p: V3, pose: Pose, f: number, seed: number, extra: Partial<Actor> = {}): Actor => {
  const i = idle(f, seed);
  const ps: Pose = {blink: blinkAt(f, seed), headTilt: i.headTilt, bob: i.bob, ...pose, lean: (pose.lean ?? 0) + i.tilt};
  const h = headOf(CAST[id].size);
  const head: Head = {id, p: [p[0] + i.sway, p[1] + h.dy + (ps.bob ?? 0) * 2.25, p[2]], r: h.r, moving: (ps.walk ?? -1) >= 0};
  if (PROBE) { HEADS.push(head); return {key: '', draw: () => {}, x: 0, y: 0, z: 0}; }
  const a = cullAlpha(id, f);
  if (a >= 0.35 && !badIds(f).has(id)) HEADS.push(head);
  return {key: poseKey(id, ps), draw: (g) => drawToon(g, CAST[id], ps), x: p[0] + i.sway, y: p[1], z: p[2], ...(a < 1 ? {alpha: a} : {}), ...extra};
};
const headAt = (p: V3, id: string): V3 => [p[0], p[1] + headOf(CAST[id].size).dy, p[2]];

/** a route of keys [frame, position, 'cut'?]; eased moves between keys (walking while moving), 'cut' keys jump on their frame */
type RK = [number, V3, 'cut'?];
function route(keys: RK[], stride = 0.55) {
  const len = (a: V3, b: V3) => Math.hypot(b[0] - a[0], b[2] - a[2]);
  const cum: number[] = [0];
  for (let i = 1; i < keys.length; i++) cum[i] = cum[i - 1] + (keys[i][2] ? 0 : len(keys[i - 1][1], keys[i][1]));
  return (f: number): {p: V3; w: number; dir: number} => {
    if (f <= keys[0][0]) return {p: keys[0][1], w: -1, dir: 0};
    for (let i = 1; i < keys.length; i++) {
      const a = keys[i - 1], b = keys[i];
      if (f < b[0]) {
        if (b[2]) return {p: a[1], w: -1, dir: 0};
        const t = E.smooth(ramp(f, a[0], b[0])), mv = len(a[1], b[1]) > 0.02 && t > 0.001 && t < 0.999;
        return {p: lerp3(a[1], b[1], t), w: mv ? ((cum[i - 1] + t * len(a[1], b[1])) / (2 * stride)) % 1 : -1, dir: b[1][0] - a[1][0]};
      }
    }
    return {p: keys[keys.length - 1][1], w: -1, dir: 0};
  };
}

// ---------- the beats ----------
export const B = {
  fortress: cue(0, 'fortress'), then: cue(0, 'then'), lost: cue(0, 'lost'), secrets: cue(0, 'secrets'), fish0: cue(0, 'fish'),
  cameras: cue(1, 'cameras'), guards: cue(1, 'guards'), firewall: cue(1, 'firewall'), vault: cue(1, 'vault'),
  desk: cue(2, 'desk'), glowing: cue(2, 'glowing'), tank2: cue(2, 'tank'), smart: cue(2, 'smart'), thermo2: cue(2, 'thermometer'),
  chief3: cue(3, 'chief'), taps: cue(3, 'taps'), glass: cue(3, 'glass'), our: cue(3, 'our'), unbeat: cue(3, 'unbeat'), nobody3: cue(3, 'nobody'), gets: cue(3, 'gets'),
  guard4: cue(4, 'guard'), laughs: cue(4, 'laughs'), unless: cue(4, 'unless'), hacker: cue(4, 'hacker'), goldfish4: cue(4, 'goldfish'),
  far: cue(5, 'far'), attacker5: cue(5, 'attacker'), studies: cue(5, 'studies'), thermo5: cue(5, 'thermometer'), he: cue(5, 'he'), calm: cue(5, 'calm'),
  another: cue(6, 'another'), snorts: cue(6, 'snorts'), whats: cue(6, 'what'), steal: cue(6, 'steal'), water: cue(6, 'water'), temp: cue(6, 'temperature'),
  chief7: cue(7, 'chief'), wipes: cue(7, 'wipes'), tear: cue(7, 'tear'), next: cue(7, 'next'), count: cue(7, 'count'), cards: cue(7, 'cards'),
  then8: cue(8, 'then'), night: cue(8, 'night'), thermo8: cue(8, 'thermometer'), becomes: cue(8, 'becomes'), door: cue(8, 'door'),
  weak: cue(9, 'weak'), forgot: cue(9, 'forgotten'), way: cue(9, 'way'), wired: cue(9, 'wired'), network: cue(9, 'network'), everything: cue(9, 'everything'),
  att10: cue(10, 'attacker'), slips: cue(10, 'slips'), heads: cue(10, 'heads'), high: cue(10, 'high'), database: cue(10, 'database'),
  nothing: cue(11, 'nothing'), n1: cue(11, '1'), trickle: cue(11, 'trickle'), n2: cue(11, '2'), bigger: cue(11, 'bigger'), n3: cue(11, '3'), guards11: cue(11, 'guards'), nap: cue(11, 'nap'),
  end12: cue(12, 'end'), ten: cue(12, '10'), high12: cue(12, 'high'), drifted: cue(12, 'drifted'), out: cue(12, 'out'),
  where: cue(13, 'where'), device: cue(13, 'device'), finland: cue(13, 'finland'),
  wait: cue(14, 'wait'), fish14: cue(14, 'fish'), did: cue(14, 'did'),
  yes: cue(15, 'yes'), alarm: cue(15, 'alarm'), catches: cue(15, 'catches'), thermo15: cue(15, 'thermometer'), chatting: cue(15, 'chatting'), finland15: cue(15, 'finland'), cuts: cue(15, 'cuts'), connection: cue(15, 'connection'),
  guards16: cue(16, 'guards'), stare: cue(16, 'stare'), tank16: cue(16, 'tank'), fish16: cue(16, 'fish'), stare2: cue(16, 'stare', 1), back: cue(16, 'back'),
  chief17: cue(17, 'chief'), pale: cue(17, 'pale'), fortress17: cue(17, 'fortress'), beaten: cue(17, 'beaten'), gadget: cue(17, 'gadget'), nobody17: cue(17, 'nobody'), online: cue(17, 'online'),
  you: cue(18, 'you'), thermo18: cue(18, 'thermometer'), already: cue(18, 'already'), inside: cue(18, 'inside'), network18: cue(18, 'network'),
  so: cue(19, 'so'), attacker19: cue(19, 'attacker'), skipped: cue(19, 'skipped'), firewall19: cue(19, 'firewall'), completely: cue(19, 'completely'),
  its: cue(20, "it's"), plumber: cue(20, 'plumber'), staff: cue(20, 'staff'), let: cue(20, 'let'), nobody20: cue(20, 'nobody'), checks: cue(20, 'checks'), rooms: cue(20, 'rooms'), wanders: cue(20, 'wanders'),
  and21: cue(21, 'and'), vault21: cue(21, 'vault'), guarded: cue(21, 'guarded'), front: cue(21, 'front'), entrance: cue(21, 'entrance'), never: cue(21, 'never'), used: cue(21, 'used'),
  lobby22: cue(22, 'lobby'), tiny: cue(22, 'tiny'), thermo22: cue(22, 'thermometer'), glows: cue(22, 'glows'), red: cue(22, 'red'), goldfish22: cue(22, 'goldfish'), glides: cue(22, 'glides'), past: cue(22, 'past'), looking: cue(22, 'looking'), smug: cue(22, 'smug'),
};
const FOLLOW1 = B.weak + 8, FOLLOW1_END = B.everything + 12;      // the dot rides the lobby cable
const DOT_DC0 = LS(10) + 2;                                       // and the server-room cable
const SNAP = B.cuts + 2;                                          // the cable snaps
const RING0 = B.thermo18 - 3, RING1 = B.inside - 2;               // the ONE red ring
const ALARM0 = LS(15), ALARM1 = LS(19) + 2;

// ---------- sections (which little world, which light) ----------
type SetId = 'lobby' | 'hide' | 'dc' | 'fin' | 'office';
const SECTS: [number, SetId, string][] = [
  [0, 'lobby', 'interior'], [LS(5), 'hide', 'night'], [LS(6) - 1, 'lobby', 'interior'], [LS(8), 'lobby', 'night'], [LS(10) - 2, 'dc', 'dc'],
  [LS(13), 'fin', 'night'], [LS(14), 'lobby', 'interior'], [ALARM0, 'lobby', 'golden'], [B.inside + 2, 'dc', 'dc'], [LS(19) - 3, 'lobby', 'golden'],
  [LS(20) - 2, 'office', 'interior'], [LS(21) - 3, 'lobby', 'golden'],
];
const sectAt = (f: number) => { let s = SECTS[0]; for (const x of SECTS) if (f >= x[0]) s = x; return s; };
const LIGHT_DC: Light = {...LIGHTS.stage, hemi: 1.35, sat: 1.1};
const lightOf = (name: string): Light => (name === 'dc' ? LIGHT_DC : LIGHTS[name]);

// ---------- places ----------
const LOB = LOBBY_BOX;
const CHAIR: V3 = [1.9, 0, -1.0], CH_TAP: V3 = [1.0, 0, -1.5], GA_TANK: V3 = [-1.7, 0, -1.4], GB_TANK: V3 = [3.2, 0, -0.8];
const FLANK_A: V3 = [-5.0, 0, -3.3], FLANK_B: V3 = [-1.9, 0, -3.3];
const AN: V3 = [-2.8, 0, -0.5], AT: V3 = H(0.3, 0, -1.55), GNAP: V3 = D(-2.6, 0, 3.0);
const VAULT_P: V3 = [VAULT[0], 1.75, VAULT[2]];
const GA_R = route([[0, GA_TANK], [LS(1) - 4, GA_TANK], [LS(1) - 3, [-8.2, 0, -3.3], 'cut'], [LS(1) + 30, FLANK_A], [B.desk - 8, FLANK_A], [B.smart, [-2.2, 0, -1.2]],
  [B.unbeat, [-2.2, 0, -1.2]], [LS(5), [-2.2, 0, -1.2]], [LS(8) - 6, [-2.2, 0, -1.2]], [LS(8) - 3, [-3.6, 0, 1.0], 'cut'], [LS(14), [-2.2, 0, -1.2], 'cut'], [B.alarm - 12, [-2.0, 0, -1.2]], [B.guards16 - 4, [-2.0, 0, -1.2]], [B.stare + 14, [-1.2, 0, -1.25]]]);
const GB_R = route([[0, [4.6, 0, 0.5]], [LS(1) - 4, [4.6, 0, 0.5]], [LS(1) - 3, [-1.9, 0, -2.2], 'cut'], [LS(1) + 26, FLANK_B], [B.desk, FLANK_B], [B.taps - 10, GB_TANK],
  [LS(5), GB_TANK], [LS(8) - 6, GB_TANK], [LS(8) - 3, [4.8, 0, 1.8], 'cut'], [LS(14), [3.2, 0, -0.8], 'cut'], [B.guards16 - 6, [3.2, 0, -0.8]], [B.guards16 + 24, [0.55, 0, -1.3]], [B.nobody17, [0.55, 0, -1.3]], [B.nobody17 + 24, [2.9, 0, -0.6]]]);
const CH_R = route([[0, [1.9, 0, -0.7]], [B.chief3 + 8, [1.9, 0, -0.7]], [B.taps + 6, CH_TAP], [LS(8) - 6, CH_TAP], [LS(8) - 3, [3.8, 0, 1.2], 'cut'], [LS(14), CH_TAP, 'cut'], [ALARM0, CHAIR, 'cut']]);

// ---------- camera ----------
type Shot = {f: number; pos: V3; look: V3; fov: number; roll?: number; move?: number; ease?: EaseName; path?: V3[]; cut?: boolean;
  drift?: {pos?: V3; look?: V3; fov?: number; roll?: number; orbit?: number}};
const orbitAbout = (pos: V3, look: V3, deg: number): V3 => {
  const a = (deg * Math.PI) / 180, x = pos[0] - look[0], z = pos[2] - look[2];
  return [look[0] + x * Math.cos(a) + z * Math.sin(a), pos[1], look[2] - x * Math.sin(a) + z * Math.cos(a)];
};
const add3 = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
/** a camera that puts world point F at screen (X, Y) px with its radius r (m) drawn R px: framing by intent */
const aim = (F: V3, o: {X?: number; Y?: number; R: number; r?: number; fov?: number; az?: number; el?: number; roll?: number}) => {
  const fov = o.fov ?? 40, r = o.r ?? 0.252, t = Math.tan((fov * Math.PI) / 360);
  const d = (r * 960) / (o.R * t);
  const az = ((o.az ?? 0) * Math.PI) / 180, el = ((o.el ?? 0) * Math.PI) / 180;
  const sa = Math.sin(az), ca = Math.cos(az), se = Math.sin(el), ce = Math.cos(el);
  const dir: V3 = [sa * ce, se, ca * ce], right: V3 = [ca, 0, -sa], up: V3 = [-sa * se, ce, -ca * se];
  const dy = (((o.Y ?? 960) - 960) / 960) * d * t, dx = (((o.X ?? 540) - 540) / 540) * d * t * (1080 / 1920);
  const look: V3 = [F[0] + up[0] * dy - right[0] * dx, F[1] + up[1] * dy, F[2] + up[2] * dy - right[2] * dx];
  return {pos: [look[0] + dir[0] * d, look[1] + dir[1] * d, look[2] + dir[2] * d] as V3, look, fov, roll: o.roll ?? 0};
};
const mid = (a: V3, b: V3): V3 => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
const hCH = headAt(CH_TAP, 'chief'), hCHS = headAt(CHAIR, 'chief'), hGA = headAt(GA_TANK, 'guard'), hGAt = headAt([-2.2, 0, -1.2], 'guard'), hGB = headAt(GB_TANK, 'guard2'), hATT = headAt(AT, 'attacker');
const hAN = headAt(AN, 'analyst'), hNAP = headAt(GNAP, 'guard'), hFA = headAt(FLANK_A, 'guard'), hFB = headAt(FLANK_B, 'guard2'), hCHW = headAt([1.9, 0, -0.7], 'chief');
const FISH_FRONT: V3 = [TANK[0] + 0.1, 1.5, TANK[2] + 0.36], GROUP_L = mid(hCH, hGAt);
const S = (f: number, F: V3, o: Parameters<typeof aim>[1], extra: Partial<Shot> = {}): Shot => ({f, ...aim(F, o), ...extra});
const SHOTS: Shot[] = [
  // L0 HOOK: frame 0 = the headline placard over the leaking tank, the vault door behind; guard gaping
  S(0, [-0.6, 2.0, -2.4], {r: 1.0, R: 400, X: 740, Y: 720, fov: 40, az: 16, el: 5, roll: -4}, {move: 0}),
  S(B.fortress - 3, [VAULT[0] + 0.3, 1.9, VAULT[2]], {r: 1.5, R: 330, Y: 940, az: -16, el: -4, roll: 3}, {move: 10}),
  S(B.then - 2, THERMO, {r: 0.3, R: 300, Y: 900, az: 24, el: 2, roll: -3}, {move: 10}),
  S(B.fish0 - 5, mid(hGA, [TANK[0] + 0.4, 1.6, TANK[2]]), {r: 1.4, R: 270, Y: 900, az: -10, el: 4, roll: 2}, {move: 11}),
  // L1 the fortress: tilt up the vault door, ceiling camera, guards flank it
  S(LS(1) - 2, [VAULT[0], 0.6, VAULT[2]], {r: 0.9, R: 330, Y: 1050, az: -8, el: -14, roll: 2}, {move: 10}),
  S(B.cameras - 4, [-6.8, 4.0, -4.6], {r: 0.4, R: 300, Y: 700, az: 40, el: -18, roll: -3}, {move: 11}),
  S(B.guards - 4, mid(hFA, hFB), {r: 1.5, R: 190, Y: 900, az: -4, el: 2, roll: 2}, {move: 12}),
  S(B.firewall - 3, [VAULT[0], 3.0, VAULT[2] + 0.9], {r: 0.9, R: 340, X: 290, Y: 900, az: 8, el: -4, roll: -2}, {move: 10}),
  S(cue(1, 'as') - 2, [VAULT[0], 1.7, VAULT[2]], {r: 2.0, R: 280, Y: 930, az: -22, el: 6, roll: 3}, {move: 12}),
  // L2 desk, tank, goldfish, thermometer: macro then pull back
  S(LS(2) - 2, mid(DESK, [DESK[0] - 1.6, 1.2, DESK[2]]), {r: 1.5, R: 300, Y: 900, az: 18, el: 3, roll: -2}, {move: 12}),
  S(B.glowing - 4, [TANK[0], 1.5, TANK[2]], {r: 1.35, R: 360, Y: 920, az: -12, el: 2, roll: 2}, {move: 12}),
  S(B.tank2 - 3, FISH_FRONT, {r: 0.5, R: 330, Y: 820, az: 8, el: 0, roll: -3}, {move: 10}),
  S(B.smart - 4, [THERMO[0], THERMO[1] - 0.2, THERMO[2]], {r: 0.4, R: 300, Y: 900, az: 20, el: 2, roll: 3}, {move: 10}),
  S(B.thermo2 + 8, [TANK[0] + 0.3, 1.4, TANK[2]], {r: 1.8, R: 320, Y: 930, az: -6, el: 4, roll: -2}, {move: 16}),
  // L3 the chief taps the glass
  S(LS(3) - 2, headAt([1.9, 0, -0.7], 'chief'), {r: 0.27, R: 215, Y: 820, az: -12, el: 0, roll: 2}, {move: 11}),
  S(B.taps - 4, mid(hCH, [THERMO[0], 1.5, THERMO[2]]), {r: 0.9, R: 330, Y: 900, az: 14, el: 2, roll: -3}, {move: 11}),
  S(B.our - 3, hCH, {r: 0.27, R: 235, Y: 800, az: -20, el: -2, roll: 3}, {move: 11}),
  S(B.unbeat - 1, hGAt, {r: 0.25, R: 200, Y: 820, az: 10, el: 3, roll: -2}, {move: 10}),
  S(B.nobody3 - 3, hCH, {r: 0.27, R: 260, Y: 780, az: 8, el: -8, roll: 2}, {move: 11}),
  // L4 guard laughs: orbit
  S(LS(4) - 2, hGAt, {r: 0.25, R: 235, Y: 800, az: -30, el: 0, roll: 3}, {move: 11, drift: {orbit: 26}}),
  S(B.unless - 4, mid(hCH, hGAt), {r: 1.4, R: 190, Y: 880, az: 20, el: 4, roll: -3}, {move: 12}),
  S(B.goldfish4 - 4, FISH_FRONT, {r: 0.38, R: 290, Y: 880, az: -6, el: 0, roll: 2}, {move: 10}),
  // L5 the hideout: attacker studies the thermometer, calm
  S(LS(5) - 6, H(0.0, 1.3, -2.4), {r: 0.5, R: 340, Y: 760, az: 8, el: 6, roll: -3}, {move: 8}),
  S(B.attacker5 - 4, hATT, {r: 0.25, R: 215, Y: 790, az: 14, el: 0, roll: 2}, {move: 11, drift: {orbit: -16}}),
  S(B.thermo5 - 3, H(0.0, 1.22, -2.5), {r: 0.3, R: 230, X: 340, Y: 820, az: -8, el: 4, roll: -3}, {move: 10}),
  S(B.he - 2, hATT, {r: 0.25, R: 250, Y: 780, az: -14, el: -3, roll: 2}, {move: 12}),
  // L6 guard B snorts; everybody cracks up
  S(LS(6) - 6, hGB, {r: 0.27, R: 210, Y: 800, az: -14, el: 0, roll: -3}, {move: 9}),
  S(B.whats - 4, mid(hGB, hCH), {r: 1.4, R: 200, Y: 880, az: 12, el: 3, roll: 3}, {move: 11}),
  S(B.steal - 2, [THERMO[0], 1.5, THERMO[2]], {r: 0.5, R: 280, Y: 900, az: -18, el: 0, roll: -2}, {move: 10}),
  S(B.water - 3, mid(hGB, hGAt), {r: 2.2, R: 180, Y: 900, az: 4, el: 5, roll: 2}, {move: 12}),
  // L7 chief wipes a tear
  S(LS(7) - 2, hCH, {r: 0.27, R: 240, Y: 800, az: 16, el: 0, roll: -2}, {move: 11}),
  S(B.next - 4, mid(hGAt, hGB), {r: 2.0, R: 190, Y: 880, az: -10, el: 4, roll: 3}, {move: 11}),
  S(B.count - 4, hCH, {r: 0.27, R: 280, Y: 790, az: -6, el: -4, roll: -3}, {move: 10}),
  // L8 night: the thermometer becomes a door
  S(LS(8) - 4, [TANK[0], 1.6, TANK[2]], {r: 1.7, R: 320, Y: 920, az: 14, el: 4, roll: -3}, {move: 9}),
  S(B.thermo8 - 4, THERMO, {r: 0.3, R: 330, Y: 900, az: -14, el: 2, roll: 3}, {move: 10, drift: {orbit: 14}}),
  S(B.becomes + 2, THERMO, {r: 0.2, R: 400, Y: 900, az: 4, el: 0, roll: 0}, {move: 9, drift: {pos: [0, 0, -0.18], roll: 0}}),
  // L9 / L10 follows are built in follow(); these are their entry shots
  S(LS(9) - 2, [THERMO[0] + 0.3, 0.9, THERMO[2]], {r: 0.7, R: 280, Y: 940, az: 18, el: 6, roll: -2}, {move: 10}),
  S(B.weak - 4, [THERMO[0] + 0.1, 0.4, THERMO[2] + 0.1], {r: 0.5, R: 300, Y: 900, az: -10, el: 18, roll: 3}, {move: 10}),
  S(FOLLOW1, [THERMO[0], 0.3, THERMO[2]], {r: 0.6, R: 300, Y: 900, az: 10, el: 14, roll: 0}, {move: 6}),
  S(DOT_DC0 - 6, D(-4.8, 0.4, 2.0), {r: 0.7, R: 300, Y: 920, az: 60, el: 14, roll: 0}, {move: 8}),
  // L10-L12 the server room: sign macro, the three nights
  S(B.high - 5, [CABINET[0], 2.25, CABINET[2] + 0.5], {r: 1.0, R: 330, Y: 900, az: -10, el: -4, roll: 2}, {move: 10}),
  S(B.database - 3, [CABINET[0], 1.5, CABINET[2]], {r: 1.9, R: 300, Y: 930, az: 16, el: 4, roll: -3}, {move: 11, drift: {orbit: -16}}),
  S(LS(11) - 3, D(0.2, 1.6, -1.0), {r: 2.8, R: 230, Y: 900, az: 30, el: 8, roll: 3}, {move: 12}),
  S(B.n1 - 6, [CABINET[0] + 0.5, 1.4, CABINET[2] + 0.6], {r: 0.8, R: 330, Y: 900, az: -22, el: 4, roll: -3}, {move: 10}),
  S(B.n2 - 6, D(1.4, 1.8, -2.4), {r: 1.5, R: 300, Y: 900, az: 12, el: 0, roll: 3}, {move: 10}),
  S(B.n3 - 5, D(1.0, 1.5, -2.2), {r: 2.0, R: 290, Y: 910, az: -24, el: 8, roll: -2}, {move: 10}),
  S(B.guards11 - 3, hNAP, {r: 0.25, R: 235, Y: 800, fov: 62, az: 6, el: 2, roll: 2}, {move: 11, drift: {orbit: 14}}),
  S(B.nap + 8, mid(hNAP, D(0, 1.5, -3.0)), {r: 3.4, R: 180, Y: 900, az: 22, el: 8, roll: -3}, {move: 14}),
  S(LS(12) - 3, [CABINET[0], 1.9, CABINET[2] + 0.4], {r: 1.3, R: 340, Y: 900, az: -10, el: -6, roll: 3}, {move: 10}),
  S(B.ten - 4, D(2.4, 2.9, -2.4), {r: 0.8, R: 330, Y: 880, az: -22, el: -2, roll: -3}, {move: 10}),
  S(B.high12 - 4, D(1.4, 1.7, -2.8), {r: 2.4, R: 250, Y: 920, az: 28, el: 6, roll: 2}, {move: 10, drift: {orbit: -18}}),
  S(B.drifted - 4, D(1.0, 1.9, -1.5), {r: 4.2, R: 180, Y: 940, az: 0, el: 8, roll: -2}, {move: 14}),
  // L13 Finland
  S(LS(13) - 6, F(-1.2, 1.6, 0), {r: 3.2, R: 220, Y: 900, az: -14, el: 6, roll: 3}, {move: 2, drift: {orbit: 12}}),
  S(B.device - 5, [FINBOX[0], 1.2, FINBOX[2]], {r: 1.1, R: 340, Y: 920, az: 16, el: 4, roll: -3}, {move: 10, drift: {orbit: -20}}),
  S(B.finland - 5, [FINBOX[0], 1.6, FINBOX[2]], {r: 0.9, R: 330, Y: 900, az: -12, el: -2, roll: 2}, {move: 10}),
  // L14 hard cut
  S(LS(14), hGAt, {r: 0.25, R: 250, Y: 800, az: 8, el: 0, roll: 0}, {cut: true, move: 0}),
  S(B.fish14 - 3, hCH, {r: 0.27, R: 250, Y: 790, az: -10, el: 2, roll: 3}, {move: 8}),
  // L15 the alarm
  S(ALARM0 - 4, hAN, {r: 0.25, R: 215, X: 300, Y: 800, az: -6, el: 0, roll: -3}, {move: 6}),
  S(B.alarm - 3, [VAULT[0], 4.0, VAULT[2] + 0.5], {r: 1.0, R: 300, X: 300, Y: 690, az: 10, el: -14, roll: 3}, {move: 5}),
  S(B.thermo15 - 4, [THERMO[0] + 0.2, 1.6, THERMO[2]], {r: 0.6, R: 300, Y: 900, az: -16, el: 0, roll: -3}, {move: 10}),
  S(B.finland15 - 4, mid(hAN, hGAt), {r: 1.3, R: 210, Y: 880, az: 14, el: 4, roll: 2}, {move: 11}),
  S(SNAP - 5, [1.6, 0.4, -1.8], {r: 1.0, R: 300, Y: 920, az: -12, el: 12, roll: -3}, {move: 8}),
  S(B.connection - 3, hAN, {r: 0.25, R: 260, Y: 780, az: 8, el: -3, roll: 3}, {move: 10}),
  // L16 guards stare; fish stare back (orbit)
  S(LS(16) - 2, mid(headAt([-1.2, 0, -1.25], 'guard'), headAt([0.55, 0, -1.3], 'guard2')), {r: 1.2, R: 230, Y: 880, az: 20, el: 2, roll: -2}, {move: 10, drift: {orbit: -20}}),
  S(B.tank16 - 4, FISH_FRONT, {r: 0.4, R: 230, X: 380, Y: 800, az: 0, el: 0, roll: 2}, {move: 9}),
  S(B.stare2 - 3, FISH_FRONT, {r: 0.3, R: 420, Y: 860, az: -14, el: 2, roll: -3}, {move: 10, drift: {orbit: 22}}),
  // L17 the chief goes pale and sits
  S(LS(17) - 2, hCHS, {r: 0.27, R: 250, Y: 800, az: 12, el: 0, roll: 3}, {move: 10}),
  S(B.fortress17 - 3, mid(hCHS, headAt([2.9, 0, -0.6], 'guard2')), {r: 1.3, R: 210, Y: 880, az: -14, el: 3, roll: -3}, {move: 11}),
  S(B.gadget - 4, [THERMO[0], 1.5, THERMO[2]], {r: 0.45, R: 300, Y: 740, az: 16, el: 0, roll: 3}, {move: 10}),
  S(B.nobody17 - 3, hCHS, {r: 0.27, R: 235, Y: 690, az: -6, el: -6, roll: -2}, {move: 10}),
  // L18 you see: the ring, then the x-ray dive into the network
  S(LS(18) - 4, THERMO, {r: 0.3, R: 290, Y: 940, az: 10, el: 0, roll: 0}, {move: 9}),
  S(B.inside - 6, THERMO, {r: 0.05, R: 700, Y: 960, az: 0, el: 0, roll: 0}, {move: 9, ease: 'in'}),
  S(B.network18 - 4, D(1.0, 1.5, -1.8), {r: 3.2, R: 260, Y: 930, az: 30, el: 8, roll: -3}, {move: 8, ease: 'out'}),
  // L19 the firewall skipped
  S(LS(19) - 3, [VAULT[0], 1.7, VAULT[2]], {r: 2.2, R: 300, Y: 930, az: -20, el: 4, roll: 3}, {move: 8}),
  S(B.attacker19 + 4, [VAULT[0] + 0.5, 1.8, VAULT[2] + 1.0], {r: 1.7, R: 330, Y: 920, az: 28, el: 6, roll: -3}, {move: 10, drift: {orbit: 22}}),
  S(B.firewall19 - 3, [VAULT[0], 1.7, VAULT[2]], {r: 2.4, R: 290, Y: 920, az: -6, el: -4, roll: 2}, {move: 10}),
  // L20 the plumber: office tour
  S(LS(20) - 2, O(-5.4, 1.2, 0.5), {r: 1.8, R: 240, Y: 900, az: -20, el: 6, roll: -2}, {move: 8}),
  S(B.staff - 5, O(-3.5, 1.3, 0.2), {r: 1.6, R: 280, Y: 880, az: 10, el: 2, roll: 3}, {move: 11}),
  S(B.nobody20 - 4, O(-1.0, 1.3, 0.3), {r: 1.6, R: 290, Y: 880, az: -26, el: 3, roll: -3}, {move: 11, drift: {orbit: 14}}),
  S(B.rooms - 4, O(1.4, 1.2, 0.3), {r: 1.8, R: 270, Y: 880, az: 8, el: 6, roll: 2}, {move: 11}),
  S(B.wanders - 3, O(5.4, 1.2, 0.2), {r: 2.2, R: 230, Y: 760, az: 30, el: 8, roll: -2}, {move: 12}),
  // L21 the vault door guards nothing
  S(LS(21) - 3, [VAULT[0], 1.7, VAULT[2]], {r: 2.0, R: 320, Y: 930, az: 0, el: 0, roll: 0}, {move: 8}),
  S(B.guarded - 3, [VAULT[0] + 1.2, 1.2, VAULT[2] + 0.9], {r: 0.8, R: 320, Y: 900, az: 30, el: -4, roll: 3}, {move: 11}),
  S(B.entrance - 4, [VAULT[0], 1.75, VAULT[2] + 0.9], {r: 0.8, R: 360, Y: 900, az: -14, el: 0, roll: -2}, {move: 10}),
  // L22 the ending: glowing red thermometer, pull back, goldfish
  S(LS(22) - 3, THERMO, {r: 0.25, R: 350, Y: 900, az: 12, el: 0, roll: -2}, {move: 9}),
  S(B.glows - 4, [THERMO[0], 1.5, THERMO[2]], {r: 0.3, R: 360, Y: 900, az: -8, el: 2, roll: 3}, {move: 10}),
  S(B.goldfish22 - 5, [TANK[0], 1.5, TANK[2] + 0.4], {r: 1.5, R: 330, Y: 900, az: 4, el: 0, roll: -2}, {move: 12}),
  S(B.past - 3, mid(headAt([-2.8, 0, -0.5], 'analyst'), [0.5, 1.5, -2.4]), {r: 3.4, R: 190, Y: 940, az: -12, el: 8, roll: 2}, {move: 14}),
  S(B.looking - 5, [FISH_FRONT[0] + 0.5, 1.5, FISH_FRONT[2]], {r: 0.42, R: 300, Y: 880, az: 0, el: 0, roll: 0}, {move: 12, drift: {pos: [0, 0, -0.06], roll: 0, orbit: 0}}),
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
      const orb = d.orbit ?? (i % 2 ? 1 : -1) * Math.min(12, 0.22 * (dEnd - from));
      const fwd: V3 = [s.look[0] - s.pos[0], s.look[1] - s.pos[1], s.look[2] - s.pos[2]];
      K.push({f: dEnd, pos: add3(orbitAbout(s.pos, s.look, orb), d.pos ?? [fwd[0] * 0.03, fwd[1] * 0.03, fwd[2] * 0.03]),
        look: add3(s.look, d.look ?? [0, 0, 0]), fov: s.fov + (d.fov ?? -1.5), roll: (s.roll ?? 0) + (d.roll ?? 0), ease: 'smooth'});
    }
  });
  return K;
}
/** every camera key stays inside its set */
const inside = (k: CamKey): CamKey => {
  const c = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
  const L = k.look;
  const rm = (o: V3, b: {x0: number; x1: number; z0: number; z1: number; h: number}): CamKey => ({...k, pos: [o[0] + c(k.pos[0] - o[0], b.x0 + 0.5, b.x1 - 0.5), c(k.pos[1], 0.35, b.h - 0.35), o[2] + c(k.pos[2] - o[2], b.z0 + 0.5, b.z1 - 0.6)]});
  if (Math.abs(L[0] - HIDE[0]) < 8 && Math.abs(L[2] - HIDE[2]) < 8) return rm(HIDE, HIDE_BOX);
  if (Math.abs(L[0] - DC[0]) < 8 && Math.abs(L[2] - DC[2]) < 8) return rm(DC, DC_BOX);
  if (Math.abs(L[0] - OFFICE[0]) < 12 && Math.abs(L[2] - OFFICE[2]) < 8) return rm(OFFICE, OFF_BOX);
  if (Math.abs(L[0] - FIN[0]) < 20 && Math.abs(L[2] - FIN[2]) < 20) return {...k, pos: [k.pos[0], c(k.pos[1], 0.5, 12), k.pos[2]]};
  return rm([0, 0, 0], LOB);
};
const KEYS = keysFrom(SHOTS, DURATION).map(inside);
KEYS.forEach((k, i) => { if (i && k.f < KEYS[i - 1].f) throw new Error(`camera keys out of order at frame ${k.f}`); });
const KICKS = [{f: B.taps + 2, a: 0.5}, {f: B.taps + 10, a: 0.4}, {f: B.laughs, a: 0.5}, {f: B.door, a: 0.5}, {f: SNAP, a: 1.0}, {f: B.wait, a: 0.6}, {f: B.pale, a: 0.5}, {f: B.finland, a: 0.5}];

// the attacker dot's roads (lobby cable, server-room cable) and the camera that follows it
let W: World | null = null;
const curveAt = (c: THREE.CatmullRomCurve3, u: number) => { const p = c.getPointAt(clamp(u, 0, 0.9999)); return new THREE.Vector3(p.x, p.y, p.z); };
const u1 = (f: number) => E.smooth(ramp(f, FOLLOW1 - 6, FOLLOW1_END));
const u2 = (f: number) => E.smooth(ramp(f, DOT_DC0, B.database - 8));
type Follow = {f0: number; f1: number; curve: () => THREE.CatmullRomCurve3; u: (f: number) => number; off: V3; spin: number};
const FOLLOWS: Follow[] = [
  {f0: FOLLOW1, f1: lerp(FOLLOW1, FOLLOW1_END, 0.5) | 0, curve: () => (W as World).cableCurve, u: u1, off: [-0.9, 0.9, 1.9], spin: 0.9},
  {f0: (lerp(FOLLOW1, FOLLOW1_END, 0.5) | 0), f1: FOLLOW1_END + 2, curve: () => (W as World).cableCurve, u: u1, off: [1.3, 1.1, 2.0], spin: -0.8},
  {f0: DOT_DC0 + 2, f1: DOT_DC0 + 40, curve: () => (W as World).dcCurve, u: u2, off: [-1.3, 1.1, 1.8], spin: 0.8},
  {f0: DOT_DC0 + 40, f1: B.high - 8, curve: () => (W as World).dcCurve, u: u2, off: [1.2, 0.9, 2.1], spin: -0.7},
];
export function camAt(f: number): Cam {
  const base = camFromKeys(KEYS, f, {kicks: KICKS, creep: 0});
  for (const fo of FOLLOWS) {
    if (f >= fo.f0 && f < fo.f1 && W) {
      const p = curveAt(fo.curve(), fo.u(f)), ahead = curveAt(fo.curve(), fo.u(f) + 0.06);
      const a = fo.spin * ramp(f, fo.f0, fo.f1), ca = Math.cos(a), sa = Math.sin(a);
      const pos: V3 = [p.x + fo.off[0] * ca + fo.off[2] * sa, p.y + fo.off[1], p.z - fo.off[0] * sa + fo.off[2] * ca];
      const look: V3 = [lerp(p.x, ahead.x, 0.6), lerp(p.y, ahead.y, 0.6), lerp(p.z, ahead.z, 0.6)];
      const w = Math.min(E.smooth(ramp(f, fo.f0, fo.f0 + 7)), 1 - E.smooth(ramp(f, fo.f1 - 6, fo.f1)));
      return {pos: lerp3(base.pos, pos, w), look: lerp3(base.look, look, w), fov: lerp(base.fov, 40, w), roll: lerp(base.roll, 2 * Math.sin(f * 0.05), w)};
    }
  }
  return base;
}

// ---------- world animation ----------
const show = (m: THREE.Object3D, on: boolean) => { m.visible = on; };
type DotFx = {p: V3; c: 'att' | 'data'; s: number};
const ease = E.smooth;
function dotsAt(f: number): DotFx[] {
  const out: DotFx[] = [];
  const w = W as World;
  const data = (p: THREE.Vector3, s = 1) => out.push({p: [p.x, p.y, p.z], c: 'data', s});
  // hook + L1-L2: the thermometer leaks data dots up into the ceiling (L0), a tiny trickle later
  if (f < B.fish0 + 24) for (let k = 0; k < 9; k++) { const t = ((f * 0.011 + k / 9) % 1); data(new THREE.Vector3(THERMO[0] + 0.1 + t * 0.9 + 0.1 * Math.sin(k + f * 0.1), THERMO[1] + 0.2 + t * 2.0, THERMO[2] + 0.15 + 0.2 * Math.sin(k * 2 + f * 0.08)), 1.1 * (1 - t * 0.5)); }
  // L8: the door opens: a puff of dots
  if (f >= B.door - 2 && f < B.door + 40) for (let k = 0; k < 8; k++) { const t = ramp(f, B.door - 2 + k * 2, B.door + 22 + k * 2); if (t > 0 && t < 1) data(new THREE.Vector3(THERMO[0] + (k - 3.5) * 0.06, THERMO[1] + 0.1 + t * 0.7, THERMO[2] + 0.1 + t * 0.5), 1 - t); }
  // L9: the attacker dot (orange, with a tail) rides the lobby cable
  if (f >= FOLLOW1 - 8 && f <= FOLLOW1_END + 2) for (let k = 0; k < 4; k++) { const p = curveAt(w.cableCurve, u1(f) - k * 0.018); out.push({p: [p.x, p.y + 0.06, p.z], c: 'att', s: 1 - k * 0.12}); }
  // L10: the same dot runs the server-room cable to the cabinet, then slips in
  if (f >= DOT_DC0 - 2 && f < B.database + 14) for (let k = 0; k < 4; k++) {
    const u = u2(f) - k * 0.03, p = curveAt(w.dcCurve, u), inC = ramp(f, B.database - 4, B.database + 12);
    out.push({p: [p.x, p.y + 0.06 + inC * 0.5, p.z - inC * 0.2], c: 'att', s: (1 - k * 0.12) * (1 - inC * 0.8)});
  }
  // L11-L12: the stream out of the cabinet grows each night, then overflows
  const n = f < B.database + 6 ? 0 : f < B.n1 ? 0 : f < B.n2 ? 4 : f < B.n3 ? 14 : f < B.ten ? 30 : f < LS(13) ? 52 : 0;
  if (n > 0) for (let k = 0; k < n; k++) {
    const t = (f * (f > B.ten ? 0.016 : 0.01) + k / n) % 1;
    const sx = CABINET[0] + 1.0 + t * 2.4, sy = 1.4 + Math.sin(t * Math.PI) * (f > B.ten ? 1.8 : 0.9) + (k % 3) * 0.05, sz = CABINET[2] + 0.7 - t * 0.5 + 0.2 * Math.sin(k * 2.1 + f * 0.05);
    data(new THREE.Vector3(sx, sy, sz), f > B.ten ? 1.5 : 1);
  }
  // L13: the dots land in the FINLAND box
  if (f >= LS(13) - 2 && f < LS(14)) for (let k = 0; k < 30; k++) {
    const t = (f * 0.012 + k / 30) % 1, p = curveAt(w.finCurve, t); data(p, 1.3 * (1 - ramp(t, 0.9, 1)));
  }
  // L15: a few data dots shuttle up the lobby wall toward the 'Finland' side until the cable snaps
  if (f >= B.chatting - 4 && f < SNAP) for (let k = 0; k < 6; k++) { const p = curveAt(w.cableCurve, ((f * 0.02 + k / 6) % 1) * 0.3); data(p, 1.2); }
  // L19: the attacker dot circles the FIREWALL door and never touches it
  if (f >= LS(19) - 3 && f < LS(20)) {
    const t = ramp(f, LS(19) - 3, LS(20) - 4), a = -0.9 + t * Math.PI * 1.6;
    for (let k = 0; k < 4; k++) { const aa = a - k * 0.16; out.push({p: [VAULT[0] + Math.cos(aa) * 2.4, 1.75 + Math.sin(aa) * 2.05, VAULT[2] + 1.45], c: 'att', s: 1 - k * 0.12}); }
  }
  return out;
}

/** the ONE red ring around the trick object (Errata accent), drawn on "thermometer" */
function ringGeo(center: THREE.Vector3, cam: Cam, rx: number, ry: number, p: number) {
  const fwd = new THREE.Vector3(cam.pos[0] - center.x, cam.pos[1] - center.y, cam.pos[2] - center.z).normalize();
  const right = new THREE.Vector3(0, 1, 0).cross(fwd).normalize(), up = fwd.clone().cross(right).normalize();
  const pts: THREE.Vector3[] = [], n = 48, a0 = 2.2, span = Math.PI * 2 * 1.08 * p;
  for (let i = 0; i <= n; i++) {
    const a = a0 + span * (i / n), w = 1 + 0.06 * Math.sin(a * 3 + 1) + 0.08 * (i / n);
    pts.push(center.clone().addScaledVector(right, Math.cos(a) * rx * w).addScaledVector(up, Math.sin(a) * ry * w).addScaledVector(fwd, 0.08));
  }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 64, 0.011, 6, false);
}

function updateWorld(f: number) {
  const w = W as World, cam = camAt(f), camV = new THREE.Vector3(...cam.pos), set = sectAt(f)[1];
  const bill = (m: THREE.Object3D) => m.lookAt(camV);
  // glows face the camera; the thermometer and beacon glows are driven below
  w.glows.forEach((g) => bill(g));
  // fish: swim in the tank (local to the tank group)
  w.fish.forEach((fi, i) => {
    const t = f * (0.012 + i * 0.003) + i * 2.1, x = 0.85 * Math.sin(t), y = 1.45 + 0.3 * Math.sin(t * 1.7 + i), z = 0.28 * Math.sin(t * 0.8 + i * 3);
    const dx = Math.cos(t), dz = 0.28 * 0.8 * Math.cos(t * 0.8 + i * 3) / 0.85;
    fi.position.set(x, y, z); fi.rotation.y = Math.atan2(-dz * 0.4, dx); (fi.getObjectByName('tail') as THREE.Object3D).rotation.y = 0.5 * Math.sin(f * 0.5 + i);
  });
  // the goldfish: swims past the thermometer on "tank", stares at us on "fish stare", glides past smug at the end
  {
    const g = w.goldfish; let x: number, y = 1.5, z = 0.2, ry = 0, smug = 0;
    if (f >= B.tank2 - 10 && f < B.thermo2 + 24) { const t = ease(ramp(f, B.tank2 - 10, B.thermo2 + 24)); x = lerp(-0.95, 0.95, t); z = 0.3; ry = 0; y = 1.45 + 0.05 * Math.sin(f * 0.2); }
    else if (f >= B.fish16 - 10 && f < B.back + 30) { const t = ease(ramp(f, B.fish16 - 10, B.fish16 + 6)); x = lerp(-0.6, 0.15, t); z = lerp(0.1, 0.33, t); ry = -Math.PI / 2 * t; y = 1.5 + 0.02 * Math.sin(f * 0.2); }
    else if (f >= B.goldfish22 - 8) { const t = ease(ramp(f, B.goldfish22 - 8, B.past + 4)); const tt = ease(ramp(f, B.past + 4, B.looking + 6)); x = lerp(-0.95, 0.6, t); z = 0.33; ry = -Math.PI / 2 * tt; y = 1.5 + 0.04 * Math.sin(f * 0.17); smug = tt; }
    else { const t = f * 0.007; x = 0.8 * Math.sin(t + 1); y = 1.4 + 0.2 * Math.sin(t * 1.3); z = -0.2 + 0.1 * Math.sin(t * 0.9); ry = Math.cos(t + 1) > 0 ? 0 : Math.PI; }
    g.position.set(x, y, z); g.rotation.y = ry; (g.getObjectByName('tail') as THREE.Object3D).rotation.y = 0.5 * Math.sin(f * 0.45);
    w.goldLids.forEach((l) => show(l, smug > 0.5));
  }
  w.bubbles.forEach((b, i) => { const t = (f * 0.012 + i * 0.37) % 1; b.position.set(-0.8 + (i % 5) * 0.4 + 0.04 * Math.sin(f * 0.2 + i), 1.1 + t * 1.0, 0.1 + 0.15 * Math.sin(i * 3)); b.scale.setScalar(0.6 + 0.4 * Math.sin(t * Math.PI)); });
  // slot machines blink
  w.slotMats.forEach((m, i) => { (m as THREE.MeshToonMaterial).emissiveIntensity = 0.5 + 0.7 * Math.max(0, Math.sin(f * 0.23 * (1 + (i % 4) * 0.2) + i * 1.9)); });
  w.chandeliers.forEach((c, i) => { c.scale.setScalar(1 + 0.15 * Math.sin(f * 0.2 + i)); });
  // placard sways in the hook
  w.placard.rotation.z = 0.02 * Math.sin(f * 0.07); w.placard.rotation.y = 0.04 * Math.sin(f * 0.045);
  // fans, lamps (server room lamps blink; hideout screens flicker)
  w.fans.forEach((fa, i) => { fa.rotation.z += 0.0; fa.rotation.z = f * (0.28 + (i % 3) * 0.05); });
  w.lamps.forEach((l, i) => { const on = Math.sin(f * 0.19 * (1 + (i % 5) * 0.13) + i * 2.1) > 0.15; l.material = i < 3 ? (Math.sin(f * 0.15 + i) > 0.5 ? w.lampRed : w.lampOff) : on ? w.lampOn : w.lampOff; });
  w.screens.forEach((s, i) => { (s.material as THREE.MeshBasicMaterial).color.setScalar(0.82 + 0.18 * Math.sin(f * 0.31 + i * 2.2) * Math.sin(f * 0.07)); });
  // the thermometer: green LED, the little door on "door", red glow in the ending
  const open = ease(ramp(f, B.door - 6, B.door + 10)) * (1 - ease(ramp(f, LS(14) - 4, LS(14))));
  w.thermoDoor.rotation.y = -2.1 * open; show(w.thermoInside, open > 0.05);
  const red = ramp(f, B.glows - 2, B.glows + 12);
  w.thermoLed.material = red > 0.2 ? w.ledRed : w.ledGreen; w.thermoLed.scale.setScalar(1 + 0.6 * Math.max(0, Math.sin(f * 0.3)) + red * 1.2);
  const tg = w.thermoGlow;
  show(tg, (open > 0.1 && f < LS(14)) || red > 0.05 || (f >= B.thermo15 - 4 && f < SNAP + 10));
  tg.position.set(THERMO[0], THERMO[1] + 0.2, THERMO[2] + 0.12); tg.scale.setScalar(0.8 + 0.5 * open + red * 1.6 + 0.15 * Math.sin(f * 0.3));
  // chat bubbles rise from the thermometer toward Finland (L15)
  w.chat.forEach((c, i) => {
    const t0 = B.chatting - 2 + i * 9, t = ramp(f, t0, t0 + 26); show(c, f >= t0 && f < t0 + 28 && f < SNAP);
    c.position.set(THERMO[0] + 0.5 + t * 1.2, THERMO[1] + 0.3 + t * 0.9 + i * 0.12, THERMO[2] + 0.3); bill(c); c.scale.setScalar(Math.max(0.01, E.back(ramp(t, 0, 0.2)) * (1 - ramp(t, 0.8, 1))) * 1.3);
  });
  // the alarm beacon pulses red from the alarm until the firewall line
  const al = f >= ALARM0 && f < LS(20) - 2, pulse = 0.5 + 0.5 * Math.sin(f * 0.42);
  w.beacon.children[1].visible = true; ((w.beacon.children[1] as THREE.Mesh).material as THREE.Material) = al && pulse > 0.35 ? w.beaconMat : w.beaconOff;
  show(w.beam, al && pulse > 0.35); w.beacon.rotation.y = f * 0.1;
  show(w.beaconGlow, al); w.beaconGlow.position.set(VAULT[0], 4.1, VAULT[2] + 0.7); w.beaconGlow.scale.setScalar(0.6 + 0.9 * pulse);
  // the cable: snaps on "cuts": the thermometer half falls limp, the far half pulls away; sparks
  const sn = ramp(f, SNAP, SNAP + 16), snapped = f >= SNAP;
  w.cableA.rotation.z = snapped ? -0.5 * E.out(sn) + 0.06 * Math.sin(f * 0.4) * (1 - sn) : 0; w.cableA.position.y = snapped ? -0.05 * E.out(sn) : 0;
  w.cableB.position.x = snapped ? 0.5 * E.out(sn) : 0; w.cableB.position.y = snapped ? 0.04 * Math.sin(sn * Math.PI) : 0;
  const bp = curveAt(w.cableCurve, 0.3);
  show(w.sparks, f >= SNAP - 1 && f < SNAP + 14); w.sparks.position.set(bp.x, bp.y + 0.05, bp.z); w.sparks.scale.setScalar(Math.sin(ramp(f, SNAP - 1, SNAP + 14) * Math.PI) * 1.8 + 0.01); w.sparks.rotation.z = f * 0.3; bill(w.sparks);
  // "!" marks: guard A gapes at the hook; the guards and chief when the tank is blamed
  const mk: [V3, number, number][] = [[headAt(GA_TANK, 'guard'), 4, B.fish0 + 20], [hGAt, LS(14) + 3, LS(14) + 40], [hCH, LS(14) + 8, LS(14) + 44], [hGB, LS(14) + 11, LS(14) + 45]];
  w.marks.forEach((m, i) => { const [p, a, b] = mk[i]; const t = ramp(f, a, a + 10); show(m, f >= a && f < b && set === 'lobby'); m.position.set(p[0], p[1] + 0.55, p[2]); bill(m); m.scale.setScalar(Math.max(0.01, E.back(t)) * 1.3); });
  // zzz over the napping guard
  w.zzz.forEach((z, i) => { const t = ((f * 0.012 + i / 3) % 1); show(z, f >= B.guards11 - 4 && f < LS(12) + 20 && set === 'dc'); z.position.set(GNAP[0] + 0.3 + t * 0.4, GNAP[1] + 2.0 + t * 0.7, GNAP[2] + 0.1); bill(z); z.scale.setScalar(Math.sin(t * Math.PI) * 1.4 + 0.01); });
  // the NIGHT n and 10 GB signs
  const nsel = f < B.n2 - 8 ? 0 : f < B.n3 - 8 ? 1 : 2;
  w.nightSign.material = w.nightMats[nsel]; show(w.nightSign, f >= B.nothing - 4 && f < B.ten - 6); w.nightSign.scale.setScalar(1 + 0.12 * Math.max(0, Math.sin(ramp(f, [B.n1, B.n2, B.n3][nsel] - 2, [B.n1, B.n2, B.n3][nsel] + 10) * Math.PI)));
  const st = E.back(ramp(f, B.ten - 3, B.ten + 8)); show(w.sizeSign, f >= B.ten - 3 && f < LS(13)); w.sizeSign.scale.setScalar(Math.max(0.01, st)); w.sizeSign.rotation.z = 0.04 * Math.sin(f * 0.1);
  // data dots
  const fx = dotsAt(f), usedA = 0; void usedA; let ia = 0, id = 4;
  w.dots.forEach((d) => { d.visible = false; });
  for (const d of fx) { const idx = d.c === 'att' ? (ia < 4 ? ia++ : -1) : (id < w.dots.length ? id++ : -1); if (idx < 0) continue; const m = w.dots[idx]; m.visible = true; m.position.set(...d.p); m.scale.setScalar(Math.max(0.01, d.s)); }
  // snow, moths, the lobby's life
  w.snow.forEach((s, i) => { const t = (f * 0.006 + i * 0.173) % 1; show(s, set === 'fin'); s.position.set(FIN[0] - 8 + ((i * 7) % 16) + Math.sin(f * 0.05 + i) * 0.5, 9 - t * 9.2, FIN[2] - 5 + ((i * 3) % 9)); });
  w.moth.forEach((m, i) => { const on = f >= B.guarded - 8 && f < LS(22); show(m, on); m.position.set(VAULT[0] + 1.0 + 0.6 * Math.sin(f * 0.13 + i * 2), 1.5 + 0.4 * Math.sin(f * 0.17 + i), VAULT[2] + 1.1 + 0.3 * Math.cos(f * 0.11 + i)); });
  // the red ring: only on the thermometer, only while "thermometer ... inside the network"
  const rOn = f >= RING0 && f < RING1;
  show(w.ring, rOn);
  if (rOn) { w.ring.geometry.dispose(); w.ring.geometry = ringGeo(new THREE.Vector3(THERMO[0], THERMO[1] - 0.06, THERMO[2]), cam, 0.19, 0.42, clamp((f - RING0) / 10)); }
}

// ---------- actors ----------
type Ex = Pose['expr'];
const guestRoute = (x0: number, z: number, dir: number, speed: number, id: string, seed: number, f: number): Actor => {
  const dist = (f / 30) * speed, span = 18, x = ((x0 + dir * dist + 9) % span + span) % span - 9;
  return actor(id, [x, 0, z], {expr: 'smile', walk: ((dist / 1.1) % 1), look: dir * 0.6, armL: id === 'guestB' ? 'hold' : 'hang'}, f, seed, {flip: dir < 0});
};
function actors(f: number, set: SetId): Actor[] {
  const out: Actor[] = [];
  if (set === 'lobby') {
    const alarm = f >= ALARM0, post = f >= LS(14);
    // L21 is an empty door by design (a moth, dust): the cast steps out of the shot
    if (f >= LS(21) - 3 && f < LS(22) - 4) { out.push(guestRoute(-6, 2.2, 1, 0.9, 'guestA', 5, f), guestRoute(4, 3.6, -1, 1.3, 'guestB', 6, f), guestRoute(8, 5.4, -1, 1.7, 'guestC', 7, f)); return out; }
    const ga = GA_R(f), gb = GB_R(f), ch = CH_R(f);
    // guard A: gapes at the hook, flanks the door, nods, laughs, points, leans in
    const gaEx = at<Ex>([[0, 'shock'], [B.fish0 + 22, 'neutral'], [LS(1) + 4, 'smug'], [B.unbeat, 'smile'], [B.guard4 + 2, 'laugh'], [B.hacker + 14, 'grin'], [LS(6), 'laugh'], [B.water, 'laugh'], [LS(7), 'laugh'],
      [LS(14), 'shock'], [ALARM0, 'worried'], [B.guards16, 'worried'], [B.nobody17, 'worried']], f);
    const laugh = (f >= B.laughs - 2 && f < B.goldfish4 + 30) || (f >= B.water && f < LS(8));
    out.push(actor('guard', ga.p, {expr: gaEx, walk: ga.w, armR: f < B.fish0 + 22 ? 'up' : f >= LS(14) && f < ALARM0 ? 'point' : laugh ? 'hip' : f >= LS(1) + 30 && f < B.desk ? 'hip' : 'hang',
      armL: f < B.fish0 + 22 ? 'up' : laugh ? 'hip' : 'hang', look: 0.4, talk: 0, lean: laugh ? 8 * Math.sin(f * 0.45) : f >= B.guards16 && f < B.guards16 + 40 ? 8 * ramp(f, B.guards16, B.guards16 + 30) : 0,
      squash: laugh ? 0.03 * Math.sin(f * 0.8) : 0}, f, 2));
    const gbEx = at<Ex>([[0, 'neutral'], [LS(1) + 20, 'smug'], [B.taps, 'smile'], [B.guard4 + 6, 'laugh'], [B.another, 'smug'], [B.snorts, 'laugh'], [LS(8), 'neutral'], [LS(14), 'shock'], [ALARM0, 'worried'], [B.nobody17, 'sly']], f);
    const gbLaugh = (f >= B.snorts && f < LS(8)) || (f >= B.laughs && f < B.goldfish4 + 24);
    out.push(actor('guard2', gb.p, {expr: gbEx, walk: gb.w, armL: gbLaugh ? 'cross' : f >= LS(1) + 28 && f < B.desk ? 'hip' : f >= B.nobody17 + 6 && f < B.nobody17 + 40 ? (Math.floor(f / 8) % 2 ? 'hold' : 'up') : 'hang', armR: gbLaugh ? 'cross' : 'hang',
      look: -0.4, talk: talk(f, B.whats, B.temp + 20), lean: gbLaugh ? -7 * Math.sin(f * 0.5 + 1) : 0}, f, 3));
    const chEx = at<Ex>([[0, 'smug'], [B.chief3, 'smug'], [B.our, 'grin'], [B.nobody3, 'smug'], [B.laughs, 'grin'], [LS(5), 'smug'], [B.another, 'smile'], [LS(7), 'laugh'], [B.next, 'laugh'], [LS(8), 'smug'], [LS(14), 'shock'],
      [ALARM0, 'worried'], [B.pale, 'shock'], [B.pale + 20, 'worried'], [B.goldfish22 - 20, 'deadpan']], f);
    const tapping = f >= B.taps + 4 && f < B.glass + 14, wipe = f >= B.wipes - 2 && f < B.next - 4;
    const seatY = post && f >= B.pale + 10 ? -0.2 * ease(ramp(f, B.pale + 10, B.pale + 36)) : 0;
    out.push(actor('chief', [ch.p[0], ch.p[1] + seatY, ch.p[2]], {expr: chEx, walk: ch.w, armR: tapping ? (Math.floor(f / 6) % 2 ? 'point' : 'hip') : wipe ? 'mouth' : f >= B.our && f < B.laughs ? 'hip' : post ? 'hang' : 'hang', armL: f >= B.our && f < B.laughs ? 'hip' : 'hang',
      look: -0.3, talk: talk(f, B.our - 2, B.gets + 14), lean: seatY < 0 ? -8 * ease(ramp(f, B.pale + 10, B.pale + 36)) : wipe ? 4 : 0, squash: f >= B.laughs && f < B.goldfish4 + 24 ? 0.025 * Math.sin(f * 0.7) : 0}, f, 1));
    // the analyst walks in with her tablet when the alarm goes, taps it, and stays
    if (alarm) {
      const an = route([[ALARM0, [-6.4, 0, 0.2], 'cut'], [ALARM0 + 4, [-6.4, 0, 0.2]], [ALARM0 + 40, AN]])(f);
      out.push(actor('analyst', an.p, {expr: at<Ex>([[0, 'worried'], [B.catches, 'angry'], [SNAP, 'smug'], [B.guards16, 'think'], [B.pale, 'shock'], [B.goldfish22, 'neutral']], f), walk: an.w,
        armL: 'hold', armR: f >= B.alarm && f < SNAP + 10 ? (Math.floor(f / 5) % 2 ? 'hold' : 'hip') : 'hold', props: ['calc'], look: 0.4, talk: talk(f, B.yes, B.connection)}, f, 4));
    }
    // life: guests stroll the lobby (mid-ground and close to the lens)
    out.push(guestRoute(-6, 2.2, 1, 0.9, 'guestA', 5, f), guestRoute(4, 3.6, -1, 1.3, 'guestB', 6, f), guestRoute(8, 5.4, -1, 1.7, 'guestC', 7, f));
  } else if (set === 'hide') {
    const typing = Math.floor(f / 7) % 2 === 0;
    out.push(actor('attacker', AT, {expr: f >= B.he ? 'smug' : f >= B.thermo5 ? 'think' : 'smile', armL: typing ? 'hold' : 'hip', armR: typing ? 'hip' : 'hold', look: -0.5, lean: f >= B.thermo5 ? 5 : 2 * Math.sin(f * 0.07),
      talk: 0}, f, 8));
  } else if (set === 'dc') {
    if (f < LS(13)) out.push(actor('guard', GNAP, {expr: 'bored', blink: f >= B.guards11 - 6 ? 1 : blinkAt(f, 5), armL: 'cross', armR: 'cross', lean: -9 + 3 * Math.sin(f * 0.05), look: 0.3, headTilt: 10 + 4 * Math.sin(f * 0.05)}, f, 9));
  } else if (set === 'office') {
    const x0 = -6.4, x1 = 6.6, pl = route([[LS(20) - 4, O(x0, 0, 0.9)], [B.plumber - 8, O(x0, 0, 0.9)], [LS(21) - 8, O(x1, 0, 0.9)]], 0.5)(f);
    out.push(actor('plumber', pl.p, {expr: at<Ex>([[0, 'neutral'], [B.rooms, 'sly'], [B.wanders, 'smug']], f), walk: pl.w, armR: 'hold', props: ['bag'], propHand: 'R', look: 0.3, talk: 0}, f, 11));
    const stf: [string, number][] = [['staffA', -6.6], ['staffB', -2.2], ['staffC', 2.2]];
    stf.forEach(([id, sx], i) => {
      const near = Math.abs(pl.p[0] - O(sx, 0, 0)[0]) < 2.4 && f > B.staff - 14, wave = near ? (Math.floor(f / 6) % 2 ? 'wave' : 'up') : 'hold';
      out.push(actor(id, O(sx, 0, -3.1), {expr: near ? 'smile' : 'neutral', armL: wave as Pose['armL'], armR: near ? 'hip' : 'hold', look: pl.p[0] > O(sx, 0, 0)[0] ? 0.6 : -0.6, props: near ? [] : ['page'], talk: near ? 0.4 : 0}, f, 12 + i));
    });
  }
  return out;
}

// ---------- the Short ----------
const lensFor = (c: Cam): {focus: number; cinf: number} => {
  const d = Math.hypot(c.pos[0] - c.look[0], c.pos[1] - c.look[1], c.pos[2] - c.look[2]);
  return {focus: d, cinf: c.fov <= 34 ? 12 : c.fov <= 41 ? 7 : 0};
};
export function heads(f: number): Head[] { HEADS = []; actors(f, sectAt(f)[1]); return HEADS; }
export const PURIFIERFREE = {
  build: (e: Parameters<typeof buildWorld>[0]) => { W = buildWorld(e); return updateWorld; },
  frame: (f: number): FrameState => {
    const cam = camAt(f), [, set, lightName] = sectAt(f);
    HEADS = [];
    const shadowAt: V3 = set === 'dc' ? D(0, 1, 0) : set === 'hide' ? H(0, 1, 0) : set === 'fin' ? F0() : set === 'office' ? O(0, 1, 0) : [0.5, 1, -1];
    return {cam, light: lightOf(lightName), dof: lensFor(cam), actors: actors(f, set), shadowAt};
  },
};
function F0(): V3 { return [FIN[0], 1, FIN[2]]; }
void LS; void LE; void DESK; void lerp; void ALARM1; void VAULT_P; void hCHW; void GROUP_L;
