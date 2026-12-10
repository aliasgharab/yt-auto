// "Errata toons": the channel's own character painter for toon Shorts (film/TOON.md CHARACTERS).
// Drawn on a 600x1000 card, soles at y = 975, centre x = 300. White unlit head with a heavier ink line
// at the bottom, brow-driven faces, a thick torso "shirt", chunky limbs with two-bone IK, one hat or prop.
export const INK = '#1b1822';
const HEAD = '#fbfaf7', HEAD_SH = '#d9d5df';

export type Expr = 'neutral' | 'smile' | 'grin' | 'smug' | 'shock' | 'worried' | 'laugh' | 'whistle' | 'think' | 'angry' | 'sly' | 'deadpan';
export type Arm = 'hang' | 'hip' | 'up' | 'wave' | 'point' | 'mouth' | 'ear' | 'shrug' | 'cross' | 'hold' | 'lean';
export type Outfit = {
  shirt: string; shirt2?: string; pattern?: 'plain' | 'stripes' | 'vest' | 'apron'; pants: string; shoes?: string;
  hat?: 'none' | 'cap' | 'capBack' | 'beanie' | 'flat'; hatCol?: string; hair?: 'none' | 'tuft' | 'side' | 'curly'; hairCol?: string;
  glasses?: boolean; moustache?: boolean; size?: 'kid' | 'teen' | 'adult' | 'big';
  /** raise the hat by this fraction of the head radius, so raised brows clear the brim (default 0) */
  hatLift?: number;
};
export type Pose = {
  expr: Expr; look?: number; armL?: Arm; armR?: Arm; armL2?: Arm; armR2?: Arm; mixL?: number; mixR?: number;
  walk?: number; blink?: number; talk?: number; headTilt?: number; lean?: number; props?: Prop[];
  propHand?: 'L' | 'R'; squash?: number; bob?: number;
};

type Pt = [number, number];
export type Prop = 'whistle' | 'phone' | 'coin';
const D2R = Math.PI / 180;

// hand targets relative to the shoulder, for the LEFT arm (o = outward, + is away from the body; dy down)
const ARMS: Record<Arm, [number, number]> = {
  hang: [26, 168], hip: [34, 92], up: [58, -160], wave: [100, -118], point: [168, -12], mouth: [-46, -66],
  ear: [38, -104], shrug: [92, 6], cross: [-78, 72], hold: [-20, 96], lean: [60, 140],
};
const ARM_U = 90, ARM_F = 86, LEG = 250;

const ik = (s: Pt, t: Pt, a: number, b: number, bendOut: number): [Pt, Pt] => {
  let dx = t[0] - s[0], dy = t[1] - s[1]; let d = Math.hypot(dx, dy);
  const maxd = a + b - 0.5; if (d > maxd) { dx *= maxd / d; dy *= maxd / d; d = maxd; }
  const ca = (a * a + d * d - b * b) / (2 * a * d), ang = Math.atan2(dy, dx) + bendOut * Math.acos(Math.max(-1, Math.min(1, ca)));
  const e: Pt = [s[0] + a * Math.cos(ang), s[1] + a * Math.sin(ang)];
  return [e, [s[0] + dx, s[1] + dy]];
};
const mixArm = (a: Arm, b: Arm | undefined, t: number | undefined): [number, number] => {
  const A = ARMS[a]; if (!b || !t) return A; const B = ARMS[b]; return [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t];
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
  sly: [-12, -4, 6, 6], deadpan: [0, -4, 0, -4],
};
function face(g: CanvasRenderingContext2D, R: number, p: Pose) {
  const e = p.expr, lk = (p.look ?? 0) * 10, ex = 0.36 * R, ey = -0.02 * R, blink = p.blink ?? 0;
  // eyes
  for (const s of [-1, 1]) {
    const x = s * ex + lk, y = ey;
    if (blink >= 1 || e === 'deadpan') stroke(g, [[x - 15, y], [x + 15, y]], 8);
    else if (e === 'laugh') stroke(g, [[x + s * 12, y - 11], [x - s * 10, y], [x + s * 12, y + 11]], 7);   // > <
    else if (e === 'shock') { ell(g, x, y, 21, 23, '#ffffff', 5); ell(g, x + lk * 0.4, y + 2, 7, 7, INK); }
    else if (e === 'grin' || e === 'smile') { g.beginPath(); g.ellipse(x, y + 4, 11, 13, 0, Math.PI, 0); g.lineWidth = 8; g.strokeStyle = INK; g.lineCap = 'round'; g.stroke(); }
    else {
      ell(g, x, y, 9.5, 14.5 * (blink ? 0.5 : 1), INK);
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
  } else if (e === 'smug' || e === 'sly') {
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
  if (o.hat === 'cap' || o.hat === 'capBack') {
    g.beginPath(); g.ellipse(0, -0.5 * R, R * 1.04, R * 0.62, 0, Math.PI, 0); g.closePath(); g.fillStyle = c; g.fill(); g.lineWidth = 9; g.strokeStyle = INK; g.stroke();
    stroke(g, [[0, -1.1 * R], [0, -0.52 * R]], 4, 'rgba(0,0,0,.35)'); ell(g, 0, -1.1 * R, 9, 6, c, 5);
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
  if (o.glasses) { for (const s of [-1, 1]) ell(g, s * 0.36 * R + look * 6, -0.02 * R, 27, 25, null, 6); stroke(g, [[-0.36 * R + 27 + look * 6, -0.06 * R], [0.36 * R - 27 + look * 6, -0.06 * R]], 6); }
  if (o.moustache) { g.beginPath(); g.ellipse(-18, 0.26 * R, 24, 11, 0.25, 0, Math.PI * 2); g.ellipse(18, 0.26 * R, 24, 11, -0.25, 0, Math.PI * 2); g.fillStyle = o.hairCol ?? '#3a2a20'; g.fill(); g.lineWidth = 5; g.strokeStyle = INK; g.stroke(); }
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
  }
}

/** Draw one character in the card's 600x1000 design space. */
export function drawToon(g: CanvasRenderingContext2D, o: Outfit, p: Pose) {
  const size = o.size ?? 'adult';
  const sc = size === 'kid' ? 0.74 : size === 'teen' ? 0.88 : 1, wide = size === 'big' ? 1.18 : 1;
  g.save();
  g.translate(300, 975 + (p.bob ?? 0) * 1000); g.scale(sc * wide * (1 + (p.squash ?? 0)), sc * (1 - (p.squash ?? 0))); g.translate(-300, -975);
  const cx = 300, hipY = 975 - LEG, shY = hipY - 190, R = size === 'kid' ? 128 : 112;
  const lean = (p.lean ?? 0) * D2R;
  const tilt = (pt: Pt): Pt => { const dx = pt[0] - cx, dy = pt[1] - hipY; return [cx + dx * Math.cos(lean) - dy * Math.sin(lean), hipY + dx * Math.sin(lean) + dy * Math.cos(lean)]; };
  // legs (walk cycle: planted feet, swing lift)
  const ph = p.walk ?? -1;
  for (const s of [-1, 1]) {
    const hip: Pt = [cx + s * 30, hipY - 8];
    let fx = cx + s * 38, fy = 970;
    if (ph >= 0) { const a = (ph + (s > 0 ? 0.5 : 0)) * Math.PI * 2; fx += Math.sin(a) * 30; fy -= Math.max(0, Math.cos(a)) * 30; }
    const [knee, foot] = ik(hip, [fx, fy], 128, 126, s);
    limb(g, [hip, knee, foot], 40, o.pants);
    ell(g, foot[0] + s * 10, foot[1] + 2, 34, 16, o.shoes ?? '#2b2530', 6);
  }
  // torso "shirt" (pill), leaning from the hips
  g.save(); g.translate(cx, hipY); g.rotate(lean); g.translate(-cx, -hipY);
  const tw = 156;
  rrect(g, cx - tw / 2, shY - 30, tw, hipY - shY + 62, 64); g.fillStyle = o.shirt; g.fill();
  if (o.pattern === 'stripes') { g.save(); g.clip(); g.fillStyle = o.shirt2 ?? '#ffffff'; for (let y = shY - 20; y < hipY + 40; y += 34) g.fillRect(cx - tw, y, tw * 2, 13); g.restore(); }
  if (o.pattern === 'vest') { g.save(); g.clip(); g.fillStyle = o.shirt2 ?? '#3a3a48'; g.fillRect(cx - tw / 2, shY - 40, tw * 0.34, 400); g.fillRect(cx + tw * 0.16, shY - 40, tw * 0.34, 400); g.restore(); }
  if (o.pattern === 'apron') { rrect(g, cx - 52, shY + 40, 104, hipY - shY + 10, 18); g.fillStyle = o.shirt2 ?? '#f4f0e6'; g.fill(); g.lineWidth = 6; g.strokeStyle = INK; g.stroke(); }
  rrect(g, cx - tw / 2, shY - 30, tw, hipY - shY + 62, 64); g.lineWidth = 11; g.strokeStyle = INK; g.stroke();
  stroke(g, [[cx - 22, shY - 22], [cx, shY - 2], [cx + 22, shY - 22]], 6);              // collar
  g.restore();
  // arms (two-bone IK, elbows bend outward/down)
  const hands: Record<'L' | 'R', Pt> = {L: [0, 0], R: [0, 0]};
  for (const s of [-1, 1] as const) {
    const side = s < 0 ? 'L' : 'R';
    const sh = tilt([cx + s * 64, shY + 6]);
    const [o2, dy] = mixArm((s < 0 ? p.armL : p.armR) ?? 'hang', s < 0 ? p.armL2 : p.armR2, s < 0 ? p.mixL : p.mixR);
    const [el, hand] = ik(sh, [sh[0] + s * o2, sh[1] + dy], ARM_U, ARM_F, dy < -40 ? -s : s);
    limb(g, [sh, el, hand], 30, o.shirt);
    ell(g, hand[0], hand[1], 17, 17, INK); hands[side] = hand;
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
  for (const k of p.props ?? []) prop(g, k, k === 'whistle' ? [hc[0] + 6, hc[1] + 0.4 * R] : k === 'phone' ? [hc[0] - R * 1.02, hc[1] + 6] : hands[p.propHand ?? 'R']);
  g.restore();
}

/** Stable cache key for a pose (canvas redraws only when the drawing would change). */
export const poseKey = (id: string, p: Pose) => `${id}|${JSON.stringify(p, (_, v) => (typeof v === 'number' ? Math.round(v * 50) / 50 : v))}`;
