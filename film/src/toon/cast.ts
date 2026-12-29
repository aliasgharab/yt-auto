// "Errata toons": the channel's own character painter for toon Shorts (film/TOON.md CHARACTERS).
// Drawn on a 600x1000 card, soles at y = 975, centre x = 300. White unlit head with a heavier ink line
// at the bottom, brow-driven faces, a thick torso "shirt", chunky jointed limbs, one hat or prop.
export const INK = '#1b1822';
const HEAD = '#fbfaf7', HEAD_SH = '#d9d5df';

export type Expr = 'neutral' | 'smile' | 'grin' | 'smug' | 'shock' | 'worried' | 'laugh' | 'whistle' | 'think' | 'angry' | 'sly' | 'deadpan' | 'wink' | 'bored';
export type Arm = 'hang' | 'hip' | 'up' | 'wave' | 'point' | 'mouth' | 'ear' | 'shrug' | 'cross' | 'hold' | 'lean';
export type Outfit = {
  shirt: string; shirt2?: string; pattern?: 'plain' | 'stripes' | 'vest' | 'apron' | 'cardigan'; pants: string; shoes?: string;
  hat?: 'none' | 'cap' | 'capBack' | 'beanie' | 'flat' | 'chef'; hatCol?: string; hair?: 'none' | 'tuft' | 'side' | 'curly' | 'comb'; hairCol?: string;
  glasses?: boolean; moustache?: boolean; size?: 'kid' | 'teen' | 'adult' | 'big';
  /** raise the hat by this fraction of the head radius, so raised brows clear the brim (default 0) */
  hatLift?: number;
  /** optional extras (all off by default, so older casts draw exactly as before) */
  hood?: string; backpack?: string; tie?: string; cheeks?: string; slim?: boolean; round?: boolean; bushy?: boolean; apronStripe?: string;
  /** more extras (off by default): a full beard below the mouth, a lanyard with a badge, a loupe on a cord, headphones */
  beard?: string; lanyard?: string; loupe?: boolean; headphones?: string;
  /** a coloured band round a cap's crown, and a bow tie at the collar (both off by default) */
  hatBand?: string; bow?: string;
  /** big round earrings in this colour (off by default) */
  earrings?: string;
  /** a pencil tucked behind the right ear in this colour (off by default) */
  pencilEar?: string;
  /** a long ponytail behind the head, dark aviator shades, lettering on the chest, a swim ring round the waist (all off by default) */
  goggles?: string; goggleDown?: boolean; ponytail?: string; shades?: string; letters?: string; lettersCol?: string; swimRing?: string;
};
export type Pose = {
  expr: Expr; look?: number; armL?: Arm; armR?: Arm; armL2?: Arm; armR2?: Arm; mixL?: number; mixR?: number;
  walk?: number; blink?: number; talk?: number; headTilt?: number; lean?: number; props?: Prop[];
  propHand?: 'L' | 'R'; squash?: number; bob?: number;
  /** props held in the LEFT hand (props/propHand stay as they were) */
  propsL?: Prop[];
};

type Pt = [number, number];
export type Prop = 'whistle' | 'phone' | 'coin' | 'brochure' | 'brochureOpen' | 'cup' | 'calc' | 'envelope' | 'ticket' | 'fan' | 'check' | 'mug' | 'loupe' | 'pizza' | 'coupon' | 'page' | 'bag' | 'mic' | 'antenna' | 'headset' | 'duffel' | 'suitcase' | 'cellphone' | 'keys';
const D2R = Math.PI / 180;

// Elbow and hand of every arm pose, relative to the shoulder (x = outward, away from the body; y down). The elbow is
// given, not solved from the hand's height: that used to bend it into the body and flip it in one frame mid-blend.
// Bones are ~90 + ~86; mouth/ear are drawn foreshortened (the real elbow points at the viewer).
const ARMS: Record<Arm, [number, number, number, number]> = {
  hang: [36, 83, 26, 168], hip: [87, 24, 34, 92], up: [72, -54, 88, -138], wave: [83, -34, 100, -118], point: [88, 19, 168, -12],
  mouth: [52, 44, -34, -44], ear: [76, 2, 50, -90], shrug: [45, 78, 92, 6], cross: [6, 90, -78, 72], hold: [61, 66, -20, 96],
  lean: [71, 55, 60, 140],
};
/** poses whose hand touches the face: forearm and hand are drawn in front of the head */
const OVER_FACE: Arm[] = ['mouth', 'ear'];
const LEG = 250;

const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
/** Elbow and hand of a blend of two arm poses (same frame as ARMS). The shoulder turns and the elbow opens or closes, so a
 *  blend never flips or stretches the arm, and passes through a straight arm instead of folding the forearm back over the
 *  upper arm (film/scripts/toon_joints.mjs --rig sweeps every pair). */
export const armJoints = (a: Arm, b?: Arm, t = 0): {el: Pt; hand: Pt} => {
  const k = Math.max(0, Math.min(1, t)), mix = (x: number, y: number) => x + (y - x) * k;
  const J = [a, b ?? a].map((n) => {
    const [ex, ey, hx, hy] = ARMS[n], up = Math.atan2(ey, ex);
    return {up, u: Math.hypot(ex, ey), bend: wrap(Math.atan2(hy - ey, hx - ex) - up), f: Math.hypot(hx - ex, hy - ey)};
  });
  // a nearly closed elbow (hand at the mouth) can be reached from either side: take the side nearer to the other pose
  for (const [m, o] of [[0, 1], [1, 0]]) if (Math.abs(J[m].bend) > 2.6) J[m].bend = J[o].bend + wrap(J[m].bend - J[o].bend);
  const up = mix(J[0].up, J[1].up), fo = up + mix(J[0].bend, J[1].bend), u = mix(J[0].u, J[1].u), f = mix(J[0].f, J[1].f);
  const el: Pt = [u * Math.cos(up), u * Math.sin(up)];
  return {el, hand: [el[0] + f * Math.cos(fo), el[1] + f * Math.sin(fo)]};
};
/** Eased arm timeline: [[frame, pose], ...] -> the pose at f, turning into each new pose over `ease` frames that start at
 *  its frame. Spread it: {...arm('R', [[0, 'hang'], [B.reveal - 3, 'point']], f)}. Without makeArms below, never switch arm poses with a bare ternary. */
export const arm = (side: 'L' | 'R', tl: [number, Arm][], f: number, ease = 8): Partial<Pose> => {
  let i = 0; tl.forEach(([k], n) => { if (f >= k) i = n; });
  const t = i ? Math.min(1, (f - tl[i][0] + 1) / ease) : 1, m = t * t * (3 - 2 * t), from = tl[Math.max(0, i - 1)][1], to = tl[i][1];
  return side === 'L' ? {armL: from, armL2: to, mixL: m} : {armR: from, armR2: to, mixR: m};
};

export type ArmTarget = {key: string; p: [number, number, number]; pose: Pose};
/** Turns pose switches into movement for a whole Short, worked out once. `posesAt(f)` = every character of frame f with the
 *  arms it WANTS; the result gives the arms to draw. A switch takes `ease` frames; one that comes sooner waits for the turn
 *  before it. A character that appears, or jumps to another place, starts in its pose. An arm the Short blends itself
 *  (armL2/armR2) is left alone. */
export const makeArms = (duration: number, posesAt: (f: number) => ArmTarget[], ease = 8) => {
  type Turn = {from: Arm; to: Arm; n: number};
  let all: Map<string, Partial<Pose>>[] | null = null;
  return (key: string, f: number): Partial<Pose> => {
    if (!all) {
      const frames: Map<string, Partial<Pose>>[] = [];
      let live = new Map<string, {p: number[]; L: Turn; R: Turn}>();
      for (let g = 0; g < duration; g++) {
        const now: typeof live = new Map(), res = new Map<string, Partial<Pose>>();
        for (const {key: k, p, pose} of posesAt(g)) {
          const was = live.get(k), kept = was && Math.hypot(...p.map((v, i) => v - was.p[i])) <= 0.4 ? was : null;
          const next = (want: Arm, t?: Turn): Turn => !t ? {from: want, to: want, n: ease}
            : t.n < ease ? {...t, n: t.n + 1} : t.to !== want ? {from: t.to, to: want, n: 1} : t;
          const L = next(pose.armL ?? 'hang', kept?.L), R = next(pose.armR ?? 'hang', kept?.R);
          const mix = ({n}: Turn) => { const t = n / ease; return t * t * (3 - 2 * t); };
          const turning = (t: Turn) => t.from !== t.to && t.n < ease;
          now.set(k, {p, L, R});
          res.set(k, {
            ...(pose.armL2 ? {} : turning(L) ? {armL: L.from, armL2: L.to, mixL: mix(L)} : {armL: L.to}),
            ...(pose.armR2 ? {} : turning(R) ? {armR: R.from, armR2: R.to, mixR: mix(R)} : {armR: R.to}),
          });
        }
        live = now; frames.push(res);
      }
      all = frames;
    }
    return all[Math.max(0, Math.min(duration - 1, Math.round(f)))].get(key) ?? {};
  };
};

// ---------- primitives ----------
const path = (g: CanvasRenderingContext2D, pts: Pt[], close = false) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); if (close) g.closePath(); };
const stroke = (g: CanvasRenderingContext2D, pts: Pt[], w: number, col = INK) => { path(g, pts); g.lineWidth = w; g.strokeStyle = col; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke(); };
const ell = (g: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, fill: string | null, lw = 0, rot = 0) => {
  g.beginPath(); g.ellipse(x, y, Math.abs(rx), Math.abs(ry), rot, 0, Math.PI * 2); if (fill) { g.fillStyle = fill; g.fill(); } if (lw) { g.lineWidth = lw; g.strokeStyle = INK; g.stroke(); }
};
/** a limb: ink outline then colour, so chunky limbs read at 9:16 */
const limb = (g: CanvasRenderingContext2D, pts: Pt[], w: number, col: string) => { stroke(g, pts, w + 12, INK); stroke(g, pts, w, col); };
const rrect = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) => { g.beginPath(); g.roundRect(x, y, w, h, r); };

// ---------- face ----------
const BROWS: Record<Expr, [number, number, number, number]> = { // [angleL, raiseL, angleR, raiseR] (deg, px up)
  neutral: [4, 0, 4, 0], smile: [8, 4, 8, 4], grin: [10, 8, 10, 8], smug: [-6, -2, 14, 12], shock: [14, 18, 14, 18],
  worried: [22, 8, 22, 8], laugh: [10, 8, 10, 8], whistle: [6, 6, 6, 6], think: [-4, -2, 12, 10], angry: [-24, -6, -24, -6],
  sly: [-12, -4, 6, 6], deadpan: [0, -4, 0, -4], wink: [-8, -2, 14, 12], bored: [2, -6, 2, -6],
};
export function face(g: CanvasRenderingContext2D, R: number, p: Pose) {
  const e = p.expr, lk = (p.look ?? 0) * 10, ex = 0.36 * R, ey = -0.02 * R, blink = p.blink ?? 0;
  // eyes
  for (const s of [-1, 1]) {
    const x = s * ex + lk, y = ey;
    if (blink > 0.8 || e === 'deadpan') stroke(g, [[x - 15, y], [x + 15, y]], 8);
    else if (e === 'laugh') stroke(g, [[x + s * 12, y - 11], [x - s * 10, y], [x + s * 12, y + 11]], 7);   // > <
    else if (e === 'shock') { ell(g, x, y, 21, 23, '#ffffff', 5); ell(g, x + lk * 0.4, y + 2, 7, 7, INK); }
    else if (e === 'grin' || e === 'smile' || (e === 'wink' && s < 0)) { g.beginPath(); g.ellipse(x, y + 4, 11, 13, 0, Math.PI, 0); g.lineWidth = 8; g.strokeStyle = INK; g.lineCap = 'round'; g.stroke(); }
    else if (e === 'bored') { ell(g, x, y + 3, 10, 9, INK); g.fillStyle = HEAD; g.fillRect(x - 13, y - 12, 26, 12); stroke(g, [[x - 14, y], [x + 14, y]], 7); }
    else {
      ell(g, x, y, 9.5, 14.5 * (1 - blink * 0.85), INK);
      if (e === 'smug' || e === 'angry' || e === 'sly') { g.fillStyle = HEAD; g.fillRect(x - 13, y - 17, 26, 13); stroke(g, [[x - 13, y - 4], [x + 13, y - 4]], 6); }
    }
  }
  // brows: thick, high, always visible (emotion lives here). angle > 0 = inner end up (worried), < 0 = inner end down (angry)
  const b = BROWS[e];
  for (const s of [-1, 1]) {
    const [ang, up] = s < 0 ? [b[0], b[1]] : [b[2], b[3]], x = s * ex + lk * 0.5, y = -0.38 * R - up, a = ang * D2R, L = 19;
    stroke(g, [[x - s * L * Math.cos(a), y - L * Math.sin(a)], [x + s * L * Math.cos(a), y + L * Math.sin(a)]], 10);
  }
  // mouth
  const my = 0.4 * R, talk = p.talk ?? 0;
  if (talk > 0.05 || e === 'laugh') {
    const h = e === 'laugh' ? 30 : 8 + talk * 26;
    g.beginPath(); g.ellipse(lk * 0.5, my + 2, 30, h, 0, 0, Math.PI * 2); g.fillStyle = INK; g.fill();
    g.fillStyle = '#e46a6a'; g.beginPath(); g.ellipse(lk * 0.5, my + h * 0.55, 16, h * 0.35, 0, 0, Math.PI * 2); g.fill();
  } else if (e === 'grin') {
    g.beginPath(); g.moveTo(-40 + lk, my - 6); g.quadraticCurveTo(lk, my + 52, 40 + lk, my - 6); g.closePath(); g.fillStyle = INK; g.fill();
    g.fillStyle = '#ffffff'; g.fillRect(-30 + lk, my - 4, 60, 11);
  } else if (e === 'shock' || e === 'whistle') {
    ell(g, lk * 0.5 + (e === 'whistle' ? 8 : 0), my + 6, e === 'whistle' ? 9 : 15, e === 'whistle' ? 9 : 20, INK);
    if (e === 'whistle') { ell(g, -0.62 * R, 0.24 * R, 14, 9, 'rgba(240,120,120,.45)'); ell(g, 0.62 * R, 0.24 * R, 14, 9, 'rgba(240,120,120,.45)'); }
  } else if (e === 'worried' || e === 'angry') {
    g.beginPath(); g.moveTo(-26 + lk, my + 14); g.quadraticCurveTo(lk, my - 8, 26 + lk, my + 14); g.lineWidth = 8; g.strokeStyle = INK; g.lineCap = 'round'; g.stroke();
  } else if (e === 'smug' || e === 'sly' || e === 'wink') {
    g.beginPath(); g.moveTo(-24 + lk, my + 4); g.quadraticCurveTo(6 + lk, my + 16, 30 + lk, my - 8); g.lineWidth = 8; g.strokeStyle = INK; g.lineCap = 'round'; g.stroke();
  } else if (e === 'smile' || e === 'think') {
    g.beginPath(); g.moveTo(-28 + lk, my); g.quadraticCurveTo(lk, my + (e === 'think' ? 6 : 24), 28 + lk, my); g.lineWidth = 8; g.strokeStyle = INK; g.lineCap = 'round'; g.stroke();
  } else stroke(g, [[-20 + lk, my + 4], [20 + lk, my + 4]], 8);
}

// ---------- headwear ----------
function hat(g: CanvasRenderingContext2D, R: number, o: Outfit, look: number) {
  const c = o.hatCol ?? '#3a6fd8';
  g.save(); g.translate(0, -(o.hatLift ?? 0) * R);
  if (o.hair === 'tuft') { stroke(g, [[-10, -R + 6], [-22, -R - 26]], 10); stroke(g, [[4, -R + 4], [6, -R - 30]], 10); stroke(g, [[16, -R + 6], [30, -R - 22]], 10); }
  if (o.hair === 'side') { g.beginPath(); g.ellipse(0, -0.5 * R, R * 1.02, R * 0.56, 0, Math.PI * 1.02, Math.PI * 1.98); g.quadraticCurveTo(-R * 0.1, -R * 0.42, -R * 0.9, -R * 0.3); g.fillStyle = o.hairCol ?? '#4a3326'; g.fill(); g.lineWidth = 7; g.strokeStyle = INK; g.stroke(); }
  if (o.hair === 'curly') for (let i = -4; i <= 4; i++) ell(g, i * R * 0.2, -R * 0.86 + Math.abs(i) * 6, R * 0.17, R * 0.15, o.hairCol ?? '#2d2018', 6);
  if (o.hair === 'comb') {                                        // a comb-over: side tufts plus three thin strands across the top
    for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * R * 0.92, -0.18 * R, R * 0.2, R * 0.34, 0, 0, Math.PI * 2); g.fillStyle = o.hairCol ?? '#9a9aa4'; g.fill(); g.lineWidth = 6; g.strokeStyle = INK; g.stroke(); }
    for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(-R * 0.95, -0.3 * R - k * 12); g.quadraticCurveTo(-R * 0.1, -R * (1.12 - k * 0.05), R * 0.8, -0.62 * R + k * 8); g.lineWidth = 9; g.strokeStyle = INK; g.lineCap = 'round'; g.stroke(); g.lineWidth = 4; g.strokeStyle = o.hairCol ?? '#9a9aa4'; g.stroke(); }
  }
  if (o.hat === 'chef') {                                         // tall puffy toque: band on the crown, puffs above
    const cc = o.hatCol ?? '#ffffff';
    for (const [x, y, r] of [[-0.55, -1.75, 0.42], [0.55, -1.75, 0.42], [0, -1.95, 0.48]] as [number, number, number][]) ell(g, x * R, y * R, r * R, r * R * 0.9, cc, 8);
    rrect(g, -0.72 * R, -1.75 * R, 1.44 * R, 0.95 * R, 18); g.fillStyle = cc; g.fill(); g.lineWidth = 8; g.strokeStyle = INK; g.stroke();
    rrect(g, -0.82 * R, -0.98 * R, 1.64 * R, 0.3 * R, 12); g.fillStyle = cc; g.fill(); g.stroke();
    for (const x of [-0.3, 0.3]) stroke(g, [[x * R, -1.65 * R], [x * R, -1.05 * R]], 4, 'rgba(0,0,0,.25)');
  }
  if (o.hat === 'cap' || o.hat === 'capBack') {
    g.beginPath(); g.ellipse(0, -0.5 * R, R * 1.04, R * 0.62, 0, Math.PI, 0); g.closePath(); g.fillStyle = c; g.fill(); g.lineWidth = 9; g.strokeStyle = INK; g.stroke();
    stroke(g, [[0, -1.1 * R], [0, -0.52 * R]], 4, 'rgba(0,0,0,.35)'); ell(g, 0, -1.1 * R, 9, 6, c, 5);
    if (o.hatBand) { g.beginPath(); g.ellipse(0, -0.5 * R, R * 1.0, R * 0.24, 0, Math.PI, Math.PI * 2); g.lineWidth = 16; g.strokeStyle = o.hatBand; g.stroke(); }
    if (o.hat === 'cap') { g.beginPath(); g.ellipse(look * 30 + 40, -0.5 * R, R * 0.78, R * 0.16, 0.08, 0, Math.PI * 2); g.fillStyle = c; g.fill(); g.lineWidth = 8; g.stroke(); }
    else { g.beginPath(); g.ellipse(-R * 0.9, -0.82 * R, R * 0.38, R * 0.13, 0.5, 0, Math.PI * 2); g.fillStyle = c; g.fill(); g.lineWidth = 8; g.stroke(); }
  }
  if (o.hat === 'beanie') {
    g.beginPath(); g.ellipse(0, -0.48 * R, R * 1.0, R * 0.7, 0, Math.PI, 0); g.closePath(); g.fillStyle = c; g.fill(); g.lineWidth = 9; g.strokeStyle = INK; g.stroke();
    rrect(g, -R * 1.04, -0.6 * R, R * 2.08, R * 0.22, 14); g.fillStyle = o.shirt2 ?? '#f2f2f2'; g.fill(); g.lineWidth = 8; g.stroke();
    ell(g, 0, -1.2 * R, 22, 20, o.shirt2 ?? '#f2f2f2', 7);
  }
  if (o.hat === 'flat') {
    g.beginPath(); g.ellipse(-6, -0.56 * R, R * 1.06, R * 0.44, -0.06, Math.PI, 0); g.closePath(); g.fillStyle = c; g.fill(); g.lineWidth = 9; g.strokeStyle = INK; g.stroke();
    g.beginPath(); g.ellipse(18, -0.52 * R, R * 0.9, R * 0.12, 0.02, 0, Math.PI); g.fillStyle = c; g.fill(); g.lineWidth = 8; g.stroke();
  }
  g.restore();
  if (o.ponytail) { g.beginPath(); g.moveTo(R * 0.7, -R * 0.55); g.quadraticCurveTo(R * 1.9, -R * 0.3, R * 1.5, R * 1.1); g.quadraticCurveTo(R * 1.25, R * 0.3, R * 0.8, -R * 0.1); g.closePath(); g.fillStyle = o.ponytail; g.fill(); g.lineWidth = 7; g.strokeStyle = INK; g.stroke(); ell(g, R * 0.78, -R * 0.42, 14, 14, '#d9d6cf', 5); }
  if (o.shades) {
    for (const s of [-1, 1]) {
      const cx2 = s * 0.36 * R + look * 6, cy2 = -0.04 * R;
      g.beginPath(); g.moveTo(cx2 - 36, cy2 - 22); g.lineTo(cx2 + 36, cy2 - 22); g.quadraticCurveTo(cx2 + 32, cy2 + 40, cx2, cy2 + 36); g.quadraticCurveTo(cx2 - 32, cy2 + 40, cx2 - 36, cy2 - 22);
      g.fillStyle = o.shades; g.fill(); g.lineWidth = 6; g.strokeStyle = INK; g.stroke();
    }
    stroke(g, [[-0.36 * R + 36 + look * 6, -0.06 * R - 18], [0.36 * R - 36 + look * 6, -0.06 * R - 18]], 6);
  }
  if (o.goggles && o.goggleDown) {                                // goggles pulled down over the eyes (tinted lenses, the eyes and brows still show)
    stroke(g, [[-R * 0.98, -0.1 * R], [R * 0.98, -0.1 * R]], 15, INK); stroke(g, [[-R * 0.98, -0.1 * R], [R * 0.98, -0.1 * R]], 8, '#3a3a46');
    for (const s of [-1, 1]) { ell(g, s * 0.36 * R + look * 6, -0.02 * R, 36, 31, 'rgba(122,184,232,0.38)', 8); ell(g, s * 0.36 * R - 12, -0.1 * R, 8, 6, '#ffffff'); }
  } else if (o.goggles) {                                         // goggles pushed up on the forehead: a strap round the head, two lenses above the brows
    stroke(g, [[-R * 0.98, -0.62 * R], [R * 0.98, -0.62 * R]], 15, INK); stroke(g, [[-R * 0.98, -0.62 * R], [R * 0.98, -0.62 * R]], 8, '#3a3a46');
    for (const s of [-1, 1]) { ell(g, s * 0.42 * R, -0.74 * R, 30, 27, o.goggles, 7); ell(g, s * 0.42 * R - 8, -0.8 * R, 8, 6, '#ffffff'); }
  }
  if (o.glasses) { for (const s of [-1, 1]) ell(g, s * 0.36 * R + look * 6, -0.02 * R, 27, 25, null, 6); stroke(g, [[-0.36 * R + 27 + look * 6, -0.06 * R], [0.36 * R - 27 + look * 6, -0.06 * R]], 6); }
  if (o.pencilEar) { stroke(g, [[R * 0.86, -0.18 * R], [R * 1.12, -0.72 * R]], 17, INK); stroke(g, [[R * 0.88, -0.2 * R], [R * 1.1, -0.68 * R]], 9, o.pencilEar); stroke(g, [[R * 0.86, -0.18 * R], [R * 0.9, -0.1 * R]], 9, INK); }
  if (o.moustache) {
    const k = o.bushy ? 1.45 : 1;
    g.beginPath(); g.ellipse(-18 * k, 0.26 * R, 24 * k, 11 * k, 0.25, 0, Math.PI * 2); g.ellipse(18 * k, 0.26 * R, 24 * k, 11 * k, -0.25, 0, Math.PI * 2); g.fillStyle = o.hairCol ?? '#3a2a20'; g.fill(); g.lineWidth = 5; g.strokeStyle = INK; g.stroke();
  }
  if (o.beard) {                                                  // a full beard hugging the jaw below the mouth (the mouth stays clear)
    const a0 = 0.1 * Math.PI, a1 = 0.9 * Math.PI;
    g.beginPath(); g.ellipse(0, 0.04 * R, R * 1.1, R * 1.08, 0, a0, a1);
    g.quadraticCurveTo(-R * 0.55, 0.56 * R, 0, 0.7 * R); g.quadraticCurveTo(R * 0.55, 0.56 * R, R * 1.1 * Math.cos(a0), 0.04 * R + R * 1.08 * Math.sin(a0));
    g.closePath(); g.fillStyle = o.beard; g.fill(); g.lineWidth = 7; g.strokeStyle = INK; g.stroke();
  }
  if (o.headphones) {                                             // a band over the crown, a cup on each ear
    g.beginPath(); g.ellipse(0, -0.08 * R, R * 1.14, R * 1.06, 0, Math.PI * 1.06, Math.PI * 1.94); g.lineCap = 'round';
    g.lineWidth = 24; g.strokeStyle = INK; g.stroke(); g.lineWidth = 12; g.strokeStyle = o.headphones; g.stroke();
    for (const s of [-1, 1]) { rrect(g, s * R * 1.06 - 0.17 * R, -0.3 * R, 0.34 * R, 0.56 * R, 0.14 * R); g.fillStyle = o.headphones; g.fill(); g.lineWidth = 7; g.strokeStyle = INK; g.stroke(); }
  }
  if (o.earrings) { for (const s of [-1, 1]) { stroke(g, [[s * R * 1.04, 0.2 * R], [s * R * 1.04, 0.34 * R]], 5); ell(g, s * R * 1.04, 0.34 * R + 20, 17, 20, o.earrings, 6); } }
  if (o.cheeks) { for (const s of [-1, 1]) { ell(g, s * 0.64 * R, 0.24 * R, 17, 11, o.cheeks); for (let k = 0; k < 4; k++) ell(g, s * (0.56 + 0.07 * (k % 2)) * R, (0.16 + 0.05 * k) * R, 3.5, 3.5, '#ffffff'); } }
}

function prop(g: CanvasRenderingContext2D, kind: Prop, hand: Pt) {
  if (kind === 'whistle') {
    g.save(); g.translate(hand[0], hand[1] - 8); g.rotate(-0.2);
    rrect(g, -6, -13, 58, 26, 11); g.fillStyle = '#ffd23a'; g.fill(); g.lineWidth = 6; g.strokeStyle = INK; g.stroke();
    ell(g, 46, 0, 9, 9, '#ffe98a', 5); rrect(g, 8, -21, 18, 10, 4); g.fillStyle = '#ffd23a'; g.fill(); g.stroke(); g.restore();
  } else if (kind === 'phone') {
    g.save(); g.translate(hand[0], hand[1]); g.rotate(0.35);
    rrect(g, -14, -70, 28, 140, 12); g.fillStyle = '#2f2c38'; g.fill(); g.lineWidth = 6; g.strokeStyle = INK; g.stroke();
    ell(g, 0, -66, 24, 16, '#2f2c38', 6); ell(g, 0, 66, 24, 16, '#2f2c38', 6); g.restore();
  } else if (kind === 'coin') {
    ell(g, hand[0], hand[1] - 6, 18, 18, '#f0b93a', 5); stroke(g, [[hand[0] - 6, hand[1] - 10], [hand[0] + 4, hand[1] - 14]], 4, '#fff3c0');
  } else {
    g.save(); g.translate(hand[0], hand[1]); g.lineWidth = 6; g.strokeStyle = INK;
    const card = (w: number, h: number, fill: string, r = 6) => { rrect(g, -w / 2, -h / 2, w, h, r); g.fillStyle = fill; g.fill(); g.stroke(); };
    if (kind === 'brochure') {                                    // a folded rule brochure (tri-fold, lines of print)
      g.rotate(-0.18); g.translate(0, -34); card(62, 84, '#f6f0dc');
      stroke(g, [[-10, -38], [-10, 38]], 4, '#b9ae90'); for (let k = 0; k < 5; k++) stroke(g, [[2, -26 + k * 12], [22, -26 + k * 12]], 4, '#6a6a7a');
      g.fillStyle = '#2f8f9a'; g.fillRect(-26, -36, 12, 14);
    } else if (kind === 'brochureOpen') {                         // held open in front of the chest
      card(170, 110, '#f6f0dc'); stroke(g, [[-28, -52], [-28, 52]], 4, '#b9ae90'); stroke(g, [[28, -52], [28, 52]], 4, '#b9ae90');
      for (let k = 0; k < 6; k++) for (const x0 of [-76, -20, 36]) stroke(g, [[x0, -36 + k * 14], [x0 + 38, -36 + k * 14]], 4, k === 3 && x0 === -20 ? '#f0b93a' : '#6a6a7a');
    } else if (kind === 'cup') {                                  // paper coffee cup with a lid and sleeve
      g.translate(0, -30); g.beginPath(); g.moveTo(-24, -34); g.lineTo(24, -34); g.lineTo(18, 34); g.lineTo(-18, 34); g.closePath(); g.fillStyle = '#fbf6ee'; g.fill(); g.stroke();
      rrect(g, -21, -6, 42, 22, 4); g.fillStyle = '#8a5a3a'; g.fill(); g.stroke(); rrect(g, -28, -44, 56, 13, 5); g.fillStyle = '#4a3a44'; g.fill(); g.stroke();
    } else if (kind === 'calc') {                                 // a gold calculator
      g.rotate(0.15); g.translate(0, -30); card(58, 78, '#e8b83a', 8); rrect(g, -20, -30, 40, 16, 3); g.fillStyle = '#c9e6c0'; g.fill(); g.stroke();
      for (let r2 = 0; r2 < 3; r2++) for (let c2 = 0; c2 < 3; c2++) ell(g, -14 + c2 * 14, 2 + r2 * 13, 4.5, 4.5, INK);
    } else if (kind === 'envelope') {                             // a fat envelope of cash
      g.rotate(-0.2); g.translate(0, -24); card(84, 54, '#e9dfc4', 4); stroke(g, [[-42, -27], [0, 4], [42, -27]], 5);
      rrect(g, -30, -40, 50, 16, 3); g.fillStyle = '#7cc47a'; g.fill(); g.stroke();
    } else if (kind === 'ticket') {                               // one lottery ticket held up
      g.rotate(0.12); g.translate(0, -44); card(56, 92, '#fff8e6', 4); g.fillStyle = '#f19ab8'; g.fillRect(-25, -43, 50, 18);
      for (let k = 0; k < 4; k++) stroke(g, [[-16, -8 + k * 12], [16, -8 + k * 12]], 4, '#6a6a7a');
    } else if (kind === 'fan') {                                  // a rolled-open magazine used as a fan
      g.rotate(-0.5); g.translate(0, -40); card(70, 96, '#5fb3d9', 4); g.fillStyle = '#ffe9a8'; g.fillRect(-30, -42, 60, 20);
    } else if (kind === 'mug') {                                  // a fat coffee mug, WORLD'S BEST on the side
      g.translate(0, -34); rrect(g, -32, -38, 64, 76, 10); g.fillStyle = '#fbf8f0'; g.fill(); g.stroke();
      g.beginPath(); g.ellipse(36, 0, 16, 20, 0, -Math.PI / 2, Math.PI / 2); g.lineWidth = 9; g.stroke();
      g.fillStyle = '#6a3a24'; g.fillRect(-28, -36, 56, 8);
      g.fillStyle = '#7a4fc2'; g.font = '15px "Lilita One"'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText("WORLD'S", 0, -8); g.fillText('BEST', 0, 12);
    } else if (kind === 'loupe') {                                // a jeweller's loupe held up
      g.rotate(-0.5); stroke(g, [[0, 0], [0, -40]], 14); stroke(g, [[0, 0], [0, -40]], 7, '#e8b83a');
      ell(g, 0, -70, 34, 34, '#cfeaf6', 9); ell(g, -9, -79, 9, 9, '#ffffff');
    } else if (kind === 'pizza') {                                // a big slice with pepperoni
      g.rotate(0.5); g.translate(0, -34);
      g.beginPath(); g.moveTo(-34, -40); g.lineTo(34, -40); g.lineTo(0, 46); g.closePath(); g.fillStyle = '#f2c14e'; g.fill(); g.stroke();
      rrect(g, -38, -52, 76, 16, 8); g.fillStyle = '#d98f3a'; g.fill(); g.stroke();
      ell(g, -10, -18, 8, 8, '#b5483a', 4); ell(g, 12, -10, 8, 8, '#b5483a', 4); ell(g, 0, 14, 7, 7, '#b5483a', 4);
    } else if (kind === 'coupon') {                               // a pizza coupon flag
      g.rotate(-0.25); g.translate(0, -50); card(84, 54, '#fff4b8', 4); g.fillStyle = '#c8452e'; g.font = '22px "Lilita One"'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('PIZZA', 0, -8); g.fillText('-10%', 0, 14);
    } else if (kind === 'page') {                                 // a paper resume held up
      g.rotate(-0.1); g.translate(0, -48); card(66, 88, '#fdfcf6', 3);
      for (let k = 0; k < 6; k++) stroke(g, [[-22, -32 + k * 12], [k % 3 === 2 ? 4 : 22, -32 + k * 12]], 4, '#9a9aa8');
    } else if (kind === 'bag') {                                  // a sparkly handbag on a strap
      g.translate(0, -10); stroke(g, [[-22, -8], [-18, -52], [18, -52], [22, -8]], 7);
      rrect(g, -42, -8, 84, 62, 14); g.fillStyle = '#b44fd8'; g.fill(); g.stroke(); rrect(g, -42, -8, 84, 18, 8); g.fillStyle = '#e29af0'; g.fill(); g.stroke();
      for (const [x, y] of [[-22, 24], [6, 36], [24, 18], [-6, 18]]) { stroke(g, [[x - 7, y], [x + 7, y]], 3, '#ffffff'); stroke(g, [[x, y - 7], [x, y + 7]], 3, '#ffffff'); }
    } else if (kind === 'mic') {                                  // a hand microphone: grip + round grille
      g.rotate(-0.25); stroke(g, [[0, 0], [0, -46]], 20); stroke(g, [[0, 0], [0, -46]], 11, '#3a3844');
      ell(g, 0, -64, 22, 22, '#9a9aa8', 7); for (const y of [-72, -64, -56]) stroke(g, [[-14, y], [14, y]], 3, '#5a5a68');
    } else if (kind === 'check') {                                // a big prize cheque
      g.rotate(-0.08); g.translate(0, -36); card(170, 74, '#f3fbef', 6); stroke(g, [[-70, 14], [40, 14]], 4, '#6a6a7a');
      g.fillStyle = '#2f8a5a'; g.font = '30px "Lilita One"'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('$$$', 52, -12);
    } else if (kind === 'antenna') {                              // a radio direction-finding antenna: a rod with crossbars, held up
      g.rotate(0.12); stroke(g, [[0, 30], [0, -190]], 12); stroke(g, [[0, 30], [0, -190]], 5, '#c9ccd2');
      for (const [y, w] of [[-190, 34], [-150, 46], [-110, 58], [-70, 46]] as [number, number][]) { stroke(g, [[-w, y], [w, y]], 10); stroke(g, [[-w, y], [w, y]], 4, '#c9ccd2'); }
      ell(g, 0, 28, 14, 14, '#4a4856', 5);
    } else if (kind === 'headset') {                              // headphones held up in one hand
      g.translate(0, -30); g.beginPath(); g.arc(0, 0, 36, Math.PI, 0); g.lineWidth = 16; g.strokeStyle = INK; g.stroke(); g.lineWidth = 8; g.strokeStyle = '#4a4856'; g.stroke();
      for (const s of [-1, 1]) { rrect(g, s * 36 - 13, -4, 26, 44, 10); g.fillStyle = '#4a4856'; g.fill(); g.lineWidth = 6; g.strokeStyle = INK; g.stroke(); }
    } else if (kind === 'duffel') {                               // a duffel bag with antennas poking out
      g.translate(0, 8); rrect(g, -62, -8, 124, 70, 28); g.fillStyle = '#3f4a5a'; g.fill(); g.lineWidth = 7; g.strokeStyle = INK; g.stroke();
      rrect(g, -58, 10, 116, 12, 4); g.fillStyle = '#d9d6cf'; g.fill(); stroke(g, [[-30, -8], [-18, -34], [18, -34], [30, -8]], 8);
      stroke(g, [[-36, -2], [-46, -62]], 7); stroke(g, [[-30, -2], [-30, -78]], 7); ell(g, -30, -80, 7, 7, '#d9d6cf', 4);
    } else if (kind === 'suitcase') {                             // a hard suitcase
      g.translate(0, 20); rrect(g, -44, -4, 88, 66, 8); g.fillStyle = '#7a5a3a'; g.fill(); g.lineWidth = 7; g.strokeStyle = INK; g.stroke();
      stroke(g, [[-18, -4], [-18, -22], [18, -22], [18, -4]], 7); for (const x of [-26, 26]) stroke(g, [[x, 6], [x, 54]], 4, '#d9b66a');
    } else if (kind === 'keys') {                                 // a car key fob on a ring, held up
      g.translate(0, -30); ell(g, 0, -34, 15, 15, null, 6); rrect(g, -17, -22, 34, 58, 12); g.fillStyle = '#2f2c38'; g.fill(); g.stroke();
      ell(g, 0, 0, 8, 8, '#3d7be8', 4); ell(g, 0, 20, 6, 6, '#c8c8d0', 3);
    } else if (kind === 'cellphone') {                            // a brick cell phone with a glowing screen and a stubby antenna
      g.rotate(0.1); g.translate(0, -52); rrect(g, -20, -62, 40, 124, 10); g.fillStyle = '#d9d6cf'; g.fill(); g.lineWidth = 6; g.strokeStyle = INK; g.stroke();
      stroke(g, [[-8, -62], [-8, -92]], 8); rrect(g, -13, -50, 26, 30, 4); g.fillStyle = '#ffe98a'; g.fill(); g.stroke();
      for (let r2 = 0; r2 < 3; r2++) for (let c2 = 0; c2 < 3; c2++) ell(g, -10 + c2 * 10, -8 + r2 * 12, 3.5, 3.5, INK);
    }
    g.restore();
  }
}

/** Draw one character in the card's 600x1000 design space. */
export function drawToon(g: CanvasRenderingContext2D, o: Outfit, p: Pose) {
  const size = o.size ?? 'adult';
  const sc = size === 'kid' ? 0.74 : size === 'teen' ? 0.88 : 1, wide = (size === 'big' ? 1.18 : 1) * (o.round ? 1.2 : 1) * (o.slim ? 0.9 : 1);
  const tall = o.slim ? 1.06 : 1;
  g.save();
  g.translate(300, 975 + (p.bob ?? 0) * 1000); g.scale(sc * wide * (1 + (p.squash ?? 0)), sc * tall * (1 - (p.squash ?? 0))); g.translate(-300, -975);
  const cx = 300, hipY = 975 - LEG, shY = hipY - 190, R = size === 'kid' ? 128 : 112;
  const lean = (p.lean ?? 0) * D2R;
  const tilt = (pt: Pt): Pt => { const dx = pt[0] - cx, dy = pt[1] - hipY; return [cx + dx * Math.cos(lean) - dy * Math.sin(lean), hipY + dx * Math.sin(lean) + dy * Math.cos(lean)]; };
  // legs (walk cycle: planted feet, swing lift)
  const ph = p.walk ?? -1;
  for (const s of [-1, 1]) {
    const hip: Pt = [cx + s * 30, hipY - 8];
    let fx = cx + s * 38, fy = 970;
    if (ph >= 0) { const a = (ph + (s > 0 ? 0.5 : 0)) * Math.PI * 2; fx += Math.sin(a) * 30; fy -= Math.max(0, Math.cos(a)) * 30; }
    // seen from the front a lifted knee comes towards the viewer: it bows a little OUTWARD, never across the other leg
    const foot: Pt = [fx, fy], knee: Pt = [(hip[0] + fx) / 2 + s * (4 + 0.4 * (970 - fy)), (hip[1] + fy) / 2];
    limb(g, [hip, knee, foot], 40, o.pants);
    ell(g, foot[0] + s * 10, foot[1] + 2, 34, 16, o.shoes ?? '#2b2530', 6);
  }
  // torso "shirt" (pill), leaning from the hips
  g.save(); g.translate(cx, hipY); g.rotate(lean); g.translate(-cx, -hipY);
  const tw = 156;
  if (o.backpack) { rrect(g, cx - tw / 2 - 26, shY - 10, tw + 52, 170, 40); g.fillStyle = o.backpack; g.fill(); g.lineWidth = 9; g.strokeStyle = INK; g.stroke(); }
  rrect(g, cx - tw / 2, shY - 30, tw, hipY - shY + 62, 64); g.fillStyle = o.shirt; g.fill();
  if (o.pattern === 'stripes') { g.save(); g.clip(); g.fillStyle = o.shirt2 ?? '#ffffff'; for (let y = shY - 20; y < hipY + 40; y += 34) g.fillRect(cx - tw, y, tw * 2, 13); g.restore(); }
  if (o.pattern === 'vest') { g.save(); g.clip(); g.fillStyle = o.shirt2 ?? '#3a3a48'; g.fillRect(cx - tw / 2, shY - 40, tw * 0.34, 400); g.fillRect(cx + tw * 0.16, shY - 40, tw * 0.34, 400); g.restore(); }
  if (o.pattern === 'apron') {
    rrect(g, cx - 52, shY + 40, 104, hipY - shY + 10, 18); g.fillStyle = o.shirt2 ?? '#f4f0e6'; g.fill();
    if (o.apronStripe) { g.save(); g.clip(); g.fillStyle = o.apronStripe; for (let x = cx - 52; x < cx + 52; x += 26) g.fillRect(x + 4, shY + 40, 9, 300); g.restore(); rrect(g, cx - 52, shY + 40, 104, hipY - shY + 10, 18); }
    g.lineWidth = 6; g.strokeStyle = INK; g.stroke();
  }
  if (o.pattern === 'cardigan') {                                 // an open jacket / cardigan: the inner shirt shows down the middle
    g.save(); g.clip(); g.fillStyle = o.shirt2 ?? '#f4f0e6';
    g.beginPath(); g.moveTo(cx - 30, shY - 40); g.lineTo(cx + 30, shY - 40); g.lineTo(cx + 20, hipY + 40); g.lineTo(cx - 20, hipY + 40); g.closePath(); g.fill(); g.restore();
    stroke(g, [[cx - 30, shY - 26], [cx - 20, hipY + 30]], 5); stroke(g, [[cx + 30, shY - 26], [cx + 20, hipY + 30]], 5);
    for (let k = 0; k < 3; k++) ell(g, cx + 44, shY + 50 + k * 52, 7, 7, INK);
  }
  rrect(g, cx - tw / 2, shY - 30, tw, hipY - shY + 62, 64); g.lineWidth = 11; g.strokeStyle = INK; g.stroke();
  stroke(g, [[cx - 22, shY - 22], [cx, shY - 2], [cx + 22, shY - 22]], 6);              // collar
  if (o.letters) { g.fillStyle = o.lettersCol ?? '#ffd23a'; g.font = '44px "Lilita One"'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(o.letters, cx, shY + 52); }
  if (o.swimRing) { g.beginPath(); g.ellipse(cx, hipY - 40, 118, 34, 0, 0, Math.PI * 2); g.lineWidth = 34; g.strokeStyle = INK; g.stroke(); g.lineWidth = 22; g.strokeStyle = o.swimRing; g.stroke(); g.beginPath(); g.ellipse(cx, hipY - 40, 118, 34, 0, 0.2, 1.2); g.lineWidth = 8; g.strokeStyle = '#ffffff'; g.stroke(); }
  if (o.lanyard) {                                                // a lanyard with an ID badge
    for (const s of [-1, 1]) { stroke(g, [[cx + s * 34, shY - 20], [cx + s * 4, shY + 92]], 10); stroke(g, [[cx + s * 34, shY - 20], [cx + s * 4, shY + 92]], 5, o.lanyard); }
    rrect(g, cx - 24, shY + 88, 48, 62, 6); g.fillStyle = '#ffffff'; g.fill(); g.lineWidth = 5; g.strokeStyle = INK; g.stroke();
    g.fillStyle = o.lanyard; g.fillRect(cx - 20, shY + 92, 40, 14);
    stroke(g, [[cx - 14, shY + 122], [cx + 14, shY + 122]], 4, '#6a6a7a'); stroke(g, [[cx - 14, shY + 136], [cx + 8, shY + 136]], 4, '#6a6a7a');
  }
  if (o.loupe && !(p.props ?? []).includes('loupe')) {           // the loupe hangs on its cord while it is not in the hand
    g.beginPath(); g.moveTo(cx + 26, shY - 22); g.quadraticCurveTo(cx + 70, shY + 60, cx + 54, shY + 150); g.lineWidth = 4; g.strokeStyle = INK; g.stroke();
    ell(g, cx + 54, shY + 172, 22, 22, '#cfeaf6', 7); ell(g, cx + 48, shY + 166, 6, 6, '#ffffff');
  }
  if (o.bow) {
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(cx, shY + 2); g.lineTo(cx + s * 40, shY - 16); g.lineTo(cx + s * 40, shY + 20); g.closePath(); g.fillStyle = o.bow; g.fill(); g.lineWidth = 6; g.strokeStyle = INK; g.stroke(); }
    ell(g, cx, shY + 2, 11, 11, o.bow, 6);
  }
  if (o.tie) { g.beginPath(); g.moveTo(cx - 10, shY - 6); g.lineTo(cx + 10, shY - 6); g.lineTo(cx + 15, shY + 96); g.lineTo(cx, shY + 116); g.lineTo(cx - 15, shY + 96); g.closePath(); g.fillStyle = o.tie; g.fill(); g.lineWidth = 5; g.strokeStyle = INK; g.stroke(); }
  if (o.backpack) for (const s of [-1, 1]) { rrect(g, cx + s * 50 - 11, shY - 26, 22, 150, 9); g.fillStyle = o.backpack; g.fill(); g.lineWidth = 6; g.strokeStyle = INK; g.stroke(); }
  if (o.hood) {                                                   // hoodie: a soft hood rolled behind the neck, two drawstrings
    g.beginPath(); g.ellipse(cx, shY - 22, 92, 34, 0, Math.PI * 0.98, Math.PI * 2.02); g.fillStyle = o.hood; g.fill(); g.lineWidth = 8; g.strokeStyle = INK; g.stroke();
    for (const s of [-1, 1]) stroke(g, [[cx + s * 16, shY - 4], [cx + s * 20, shY + 60]], 5, '#f4f0e6');
  }
  g.restore();
  // arms: joints from the pose table; a hand on the face gets its forearm drawn again over the head
  const hands: Record<'L' | 'R', Pt> = {L: [0, 0], R: [0, 0]};
  const overHead: (() => void)[] = [];
  for (const s of [-1, 1] as const) {
    const side = s < 0 ? 'L' : 'R';
    const sh = tilt([cx + s * 64, shY + 6]);
    const a = (s < 0 ? p.armL : p.armR) ?? 'hang', b = s < 0 ? p.armL2 : p.armR2, t = (b && (s < 0 ? p.mixL : p.mixR)) || 0;
    const J = armJoints(a, b, t);
    const el: Pt = [sh[0] + s * J.el[0], sh[1] + J.el[1]], hand: Pt = [sh[0] + s * J.hand[0], sh[1] + J.hand[1]];
    limb(g, [sh, el, hand], 30, o.shirt);
    ell(g, hand[0], hand[1], 17, 17, INK); hands[side] = hand;
    if ((t < 0.98 && OVER_FACE.includes(a)) || (t > 0.02 && b && OVER_FACE.includes(b))) overHead.push(() => {
      stroke(g, [el, hand], 42, INK); stroke(g, [[el[0] + (sh[0] - el[0]) * 0.4, el[1] + (sh[1] - el[1]) * 0.4], el, hand], 30, o.shirt);
      ell(g, hand[0], hand[1], 17, 17, INK);
    });
  }
  // head (white, unlit, fixed soft shade; heavier ink at the bottom)
  const hc = tilt([cx, shY - 0.82 * R]);
  g.save(); g.translate(hc[0], hc[1]); g.rotate(((p.headTilt ?? 0) * D2R));
  const gr = g.createRadialGradient(-0.35 * R, -0.42 * R, 0.1 * R, 0, 0, 1.2 * R); gr.addColorStop(0, HEAD); gr.addColorStop(0.66, HEAD); gr.addColorStop(1, HEAD_SH);
  g.beginPath(); g.ellipse(0, 0, R * 1.06, R, 0, 0, Math.PI * 2); g.fillStyle = gr; g.fill(); g.lineWidth = 11; g.strokeStyle = INK; g.stroke();
  g.beginPath(); g.ellipse(0, 0, R * 1.06, R, 0, 0.3, Math.PI - 0.3); g.lineWidth = 17; g.stroke();
  face(g, R, p);
  hat(g, R, o, p.look ?? 0);
  g.restore();
  overHead.forEach((draw) => draw());
  for (const k of p.props ?? []) prop(g, k, k === 'whistle' ? [hc[0] + 6, hc[1] + 0.4 * R] : k === 'phone' ? [hc[0] - R * 1.02, hc[1] + 6]
    : k === 'brochureOpen' ? [(hands.L[0] + hands.R[0]) / 2, Math.min(hands.L[1], hands.R[1]) - 30] : hands[p.propHand ?? 'R']);
  for (const k of p.propsL ?? []) prop(g, k, hands.L);
  g.restore();
}

/** Stable cache key for a pose (canvas redraws only when the drawing would change).
 *  Field-aware steps: bob's whole range is +-0.008, so at the old blanket 0.02 step it rounded to 0 and
 *  never drew (dead breathing); walk phase steps at 0.02 made feet jump ~2 px per step. Defaults stay 0.02. */
export const poseKey = (id: string, p: Pose) => `${id}|${JSON.stringify(p, (k, v) => {
  if (typeof v !== 'number') return v;
  const step = k === 'bob' ? 500 : k === 'walk' ? 100 : 50;
  return Math.round(v * step) / step;
})}`;
