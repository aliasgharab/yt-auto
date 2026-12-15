// The analogy character: a walking GIF thumbnail with tiny legs, a smiley face, a cartoon burglar mask and a sack,
// red-and-black checker pixels showing at its edges. Drawn on the kit's 600x1000 card (soles at y = 975); the face
// uses the kit's brow-driven face painter, so it stays pure white with thick brows above the mask.
import {Expr, face, INK, Pose} from '../../toon/cast';

export type GifPose = {
  expr: Expr; look?: number; blink?: number; walk?: number; armL?: 'hang' | 'up' | 'wave' | 'sack' | 'point'; armR?: 'hang' | 'up' | 'wave' | 'sack' | 'point';
  wave?: number; socks?: boolean; sack?: boolean; tilt?: number; tip?: number; sweat?: number; talk?: number;
};
/** head (the thumbnail) centre above the soles, in design px, and its half size */
export const GIF_HEAD_Y = 700, GIF_HALF = 150;
const PIX = '#c8344a';

export function drawGif(g: CanvasRenderingContext2D, p: GifPose) {
  const cx = 300, top = GIF_HEAD_Y - GIF_HALF, bot = GIF_HEAD_Y + GIF_HALF, tip = p.tip ?? 0;
  g.save();
  g.translate(cx, 975); g.rotate(((p.tilt ?? 0) * Math.PI) / 180); g.translate(-cx, -975 - tip * 26);
  const line = (pts: [number, number][], w: number, col = INK) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.lineWidth = w; g.strokeStyle = col; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke(); };
  // the sack, slung behind the left shoulder
  if (p.sack) {
    g.beginPath(); g.ellipse(cx - 150, top + 10, 92, 104, -0.35, 0, Math.PI * 2); g.fillStyle = '#b58a5a'; g.fill(); g.lineWidth = 11; g.strokeStyle = INK; g.stroke();
    line([[cx - 190, top - 70], [cx - 150, top - 92], [cx - 110, top - 76]], 10);
    g.fillStyle = '#f4ecd8'; g.font = '64px "Lilita One"'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('$', cx - 156, top + 22);
  }
  // legs: short ink noodles, shoes or socks
  const ph = p.walk ?? -1;
  for (const s of [-1, 1]) {
    let fx = cx + s * 52, fy = 968 + tip * 26;
    if (ph >= 0) { const a = (ph + (s > 0 ? 0.5 : 0)) * Math.PI * 2; fx += Math.sin(a) * 34; fy -= Math.max(0, Math.cos(a)) * 34; }
    line([[cx + s * 44, bot - 6], [(cx + s * 44 + fx) / 2 + s * 10, (bot + fy) / 2], [fx, fy]], 34); line([[cx + s * 44, bot - 6], [(cx + s * 44 + fx) / 2 + s * 10, (bot + fy) / 2], [fx, fy]], 20, '#3a3a48');
    g.beginPath();
    if (p.socks) { g.ellipse(fx + s * 8, fy, 34, 16, 0, 0, Math.PI * 2); g.fillStyle = '#f4f0e6'; g.fill(); g.lineWidth = 7; g.strokeStyle = INK; g.stroke(); line([[fx - 10, fy - 8], [fx + 14, fy - 8]], 6, '#5fb3d9'); }
    else { g.ellipse(fx + s * 10, fy + 2, 38, 18, 0, 0, Math.PI * 2); g.fillStyle = '#3a2a20'; g.fill(); g.lineWidth = 7; g.strokeStyle = INK; g.stroke(); }
  }
  // arms
  const arm = (s: number, k: GifPose['armL']) => {
    const sh: [number, number] = [cx + s * (GIF_HALF - 6), GIF_HEAD_Y + 30];
    const w = (p.wave ?? 0);
    const hand: [number, number] = k === 'up' ? [sh[0] + s * 70, sh[1] - 190] : k === 'wave' ? [sh[0] + s * (90 + 30 * w), sh[1] - 150 + 20 * Math.abs(w)]
      : k === 'sack' ? [cx - 150 + 40, top - 70] : k === 'point' ? [sh[0] + s * 170, sh[1] - 30] : [sh[0] + s * 40, sh[1] + 120];
    const el: [number, number] = [(sh[0] + hand[0]) / 2 + s * 24, (sh[1] + hand[1]) / 2 + 14];
    line([sh, el, hand], 30); line([sh, el, hand], 16, '#f4f0e6');
    g.beginPath(); g.ellipse(hand[0], hand[1], 18, 18, 0, 0, Math.PI * 2); g.fillStyle = INK; g.fill();
  };
  arm(-1, p.sack ? 'sack' : p.armL ?? 'hang'); arm(1, p.armR ?? 'hang');
  // the thumbnail: checker pixel border, white picture, ink frame
  g.fillStyle = INK; g.fillRect(cx - GIF_HALF - 10, top - 10, 2 * GIF_HALF + 20, 2 * GIF_HALF + 20);
  const n = 10, s2 = (2 * GIF_HALF) / n;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (i === 0 || j === 0 || i === n - 1 || j === n - 1) { g.fillStyle = (i + j) % 2 ? PIX : '#1b1822'; g.fillRect(cx - GIF_HALF + i * s2, top + j * s2, s2, s2); }
  g.fillStyle = '#fbfaf7'; g.fillRect(cx - GIF_HALF + s2 * 0.7, top + s2 * 0.7, 2 * GIF_HALF - s2 * 1.4, 2 * GIF_HALF - s2 * 1.4);
  g.lineWidth = 12; g.strokeStyle = INK; g.strokeRect(cx - GIF_HALF - 4, top - 4, 2 * GIF_HALF + 8, 2 * GIF_HALF + 8);
  // GIF badge
  g.fillStyle = '#2f6fd8'; g.beginPath(); g.roundRect(cx + GIF_HALF - 108, bot - 64, 96, 50, 10); g.fill(); g.lineWidth = 6; g.strokeStyle = INK; g.stroke();
  g.fillStyle = '#ffffff'; g.font = '38px "Lilita One"'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('GIF', cx + GIF_HALF - 60, bot - 38);
  // face: the burglar mask band (eye holes), then the kit's face over it
  const R = 104;
  g.save(); g.translate(cx, GIF_HEAD_Y - 10);
  const lk = (p.look ?? 0) * 10;
  g.fillStyle = '#2c2a48'; g.beginPath(); g.roundRect(-GIF_HALF + s2 * 0.7, -0.24 * R, 2 * GIF_HALF - s2 * 1.4, 0.44 * R, 18); g.fill();
  for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * 0.36 * R + lk, -0.02 * R, 26, 21, 0, 0, Math.PI * 2); g.fillStyle = '#fbfaf7'; g.fill(); }
  // mask ties flutter at the side
  line([[GIF_HALF - s2 * 0.7, -0.05 * R], [GIF_HALF + 30, -0.2 * R], [GIF_HALF + 58, -0.05 * R]], 10, '#2c2a48');
  const fp: Pose = {expr: p.expr, look: p.look, blink: p.blink, talk: p.talk};
  face(g, R, fp);
  if ((p.sweat ?? 0) > 0) { g.beginPath(); g.ellipse(-R * 0.95, -R * 0.55 + (p.sweat ?? 0) * 40, 10, 15, 0, 0, Math.PI * 2); g.fillStyle = '#8fd3f0'; g.fill(); g.lineWidth = 4; g.strokeStyle = INK; g.stroke(); }
  g.restore();
  g.restore();
}
