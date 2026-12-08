// Canvas2D painted textures for toon sets (deterministic). planks/plaster/radial/rng follow the
// ricksclips-style kit's engine/web/paint.js (MIT, (c) 2026 @caesarscales); the rest are ours.
import * as THREE from 'three';

export const rng = (seed: number) => { let s = seed >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); };
export const canvas = (w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] => {
  const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d') as CanvasRenderingContext2D];
};
export const tex = (c: HTMLCanvasElement, rx = 1, ry = 1) => {
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
};
const hsl = (h: number, s: number, l: number, a = 1) => `hsla(${h},${s}%,${l}%,${a})`;
const blot = (g: CanvasRenderingContext2D, r: () => number, w: number, h: number, n: number, col: () => string, rad: [number, number]) => {
  for (let i = 0; i < n; i++) { g.fillStyle = col(); g.beginPath(); g.ellipse(r() * w, r() * h, rad[0] + r() * rad[1], (rad[0] + r() * rad[1]) * 0.6, r() * 3, 0, 7); g.fill(); }
};

export function brick(seed = 1, hue = 8, sat = 48, lig = 46) {
  const [c, g] = canvas(512, 512), r = rng(seed), bw = 64, bh = 28;
  g.fillStyle = hsl(30, 14, 70); g.fillRect(0, 0, 512, 512);                   // mortar
  for (let row = 0; row < 512 / bh + 1; row++) for (let col = -1; col < 512 / bw + 1; col++) {
    const x = col * bw + (row % 2) * bw / 2, y = row * bh, L = lig - 6 + r() * 12;
    g.fillStyle = hsl(hue + r() * 8 - 4, sat, L); g.fillRect(x + 3, y + 3, bw - 6, bh - 6);
    g.fillStyle = hsl(hue, sat, L + 8, 0.5); g.fillRect(x + 5, y + 4, bw - 12, 3);
    g.fillStyle = hsl(hue, sat, L - 12, 0.45); g.fillRect(x + 4, y + bh - 8, bw - 8, 4);
  }
  blot(g, r, 512, 512, 60, () => hsl(hue, 20, 30 + r() * 20, 0.12), [8, 30]);
  return c;
}
export function clapboard(seed = 2, hue = 190, sat = 30, lig = 72) {
  const [c, g] = canvas(256, 512), r = rng(seed), bh = 32;
  for (let y = 0; y < 512; y += bh) {
    const L = lig - 3 + r() * 6;
    const gr = g.createLinearGradient(0, y, 0, y + bh); gr.addColorStop(0, hsl(hue, sat, L + 6)); gr.addColorStop(1, hsl(hue, sat, L - 8));
    g.fillStyle = gr; g.fillRect(0, y, 256, bh);
    g.fillStyle = hsl(hue, sat, L - 26, 0.8); g.fillRect(0, y + bh - 3, 256, 3);
  }
  blot(g, r, 256, 512, 30, () => hsl(hue, 10, 40, 0.06), [6, 18]);
  return c;
}
export function sidewalk(seed = 3) {
  const [c, g] = canvas(512, 512), r = rng(seed);
  g.fillStyle = '#cfc6b8'; g.fillRect(0, 0, 512, 512);
  blot(g, r, 512, 512, 160, () => hsl(35, 10, 62 + r() * 18, 0.35), [3, 14]);
  g.strokeStyle = 'rgba(90,80,70,.75)'; g.lineWidth = 4;
  for (let x = 0; x <= 512; x += 128) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 512); g.stroke(); }
  for (let y = 0; y <= 512; y += 256) { g.beginPath(); g.moveTo(0, y); g.lineTo(512, y); g.stroke(); }
  for (let i = 0; i < 6; i++) { g.strokeStyle = 'rgba(70,60,50,.4)'; g.lineWidth = 1.5; g.beginPath(); let x = r() * 512, y = r() * 512; g.moveTo(x, y); for (let k = 0; k < 5; k++) { x += r() * 30 - 15; y += r() * 30 - 15; g.lineTo(x, y); } g.stroke(); }
  return c;
}
export function asphalt(seed = 4) {
  const [c, g] = canvas(512, 512), r = rng(seed);
  g.fillStyle = '#5d5a63'; g.fillRect(0, 0, 512, 512);
  blot(g, r, 512, 512, 900, () => hsl(250, 6, 30 + r() * 30, 0.5), [1, 3]);
  blot(g, r, 512, 512, 18, () => hsl(250, 8, 28, 0.25), [20, 60]);
  return c;
}
export function planks(seed = 5) {
  const [c, g] = canvas(512, 512), r = rng(seed), n = 8, w = 512 / n;
  for (let i = 0; i < n; i++) {
    const L = 50 + r() * 10, H = 28 + r() * 6;
    g.fillStyle = hsl(H, 42, L); g.fillRect(i * w, 0, w, 512);
    for (let k = 0; k < 12; k++) { g.strokeStyle = hsl(H - 4, 40, L - 10 - r() * 8, 0.5); g.lineWidth = 1 + r() * 2; g.beginPath(); const x = i * w + 4 + r() * (w - 8); g.moveTo(x, 0); g.bezierCurveTo(x + r() * 6 - 3, 170, x + r() * 6 - 3, 340, x + r() * 4 - 2, 512); g.stroke(); }
    g.fillStyle = 'rgba(30,18,10,.9)'; g.fillRect(i * w, 0, 3, 512);
  }
  return c;
}
export function plaster(seed = 6, hue = 40, lig = 86) {
  const [c, g] = canvas(256, 256), r = rng(seed);
  g.fillStyle = hsl(hue, 40, lig); g.fillRect(0, 0, 256, 256);
  blot(g, r, 256, 256, 40, () => hsl(hue, 30, lig - 10 + r() * 8, 0.5), [10, 30]);
  return c;
}
export function shingles(seed = 7, hue = 200, lig = 38) {
  const [c, g] = canvas(256, 256), r = rng(seed);
  g.fillStyle = hsl(hue, 20, lig - 10); g.fillRect(0, 0, 256, 256);
  for (let row = 0; row < 9; row++) for (let col = 0; col < 9; col++) {
    const x = col * 32 + (row % 2) * 16, y = row * 30; g.fillStyle = hsl(hue + r() * 10, 22, lig + r() * 10);
    g.fillRect(x + 1, y + 1, 30, 27); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(x + 1, y + 24, 30, 4);
  }
  return c;
}
export function awning(colA = '#2f8f83', colB = '#f4ead2') {
  const [c, g] = canvas(256, 128);
  for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? colB : colA; g.fillRect(i * 32, 0, 32, 128); }
  for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? colB : colA; g.beginPath(); g.arc(i * 32 + 16, 112, 16, 0, Math.PI); g.fill(); }
  g.globalCompositeOperation = 'destination-out'; g.fillRect(0, 124, 256, 4); g.globalCompositeOperation = 'source-over';
  return c;
}
/** A painted sign board: text auto-fitted to the board, optional border and sub line. */
export function sign(text: string, o: {w?: number; h?: number; bg?: string; fg?: string; border?: string; sub?: string; font?: string; glow?: string; aged?: boolean} = {}) {
  const {w = 512, h = 160, bg = '#f4e3b5', fg = '#2a2030', border = '#2a2030', sub, font = 'Lilita One', glow, aged = true} = o;
  const [c, g] = canvas(w, h);
  g.fillStyle = bg; g.fillRect(0, 0, w, h);
  if (aged) { const r = rng(text.length * 13 + w); blot(g, r, w, h, 30, () => 'rgba(80,60,40,.07)', [6, 24]); }
  if (border) { g.strokeStyle = border; g.lineWidth = Math.max(6, h * 0.06); g.strokeRect(g.lineWidth, g.lineWidth, w - 2 * g.lineWidth, h - 2 * g.lineWidth); }
  const lines = sub ? 2 : 1, main = sub ? h * 0.5 : h * 0.62;
  let size = main; g.font = `${size}px "${font}"`;
  while (g.measureText(text).width > w * 0.86 && size > 8) { size -= 2; g.font = `${size}px "${font}"`; }
  g.textAlign = 'center'; g.textBaseline = 'middle';
  if (glow) { g.shadowColor = glow; g.shadowBlur = size * 0.35; }
  g.fillStyle = fg; g.fillText(text, w / 2, lines === 2 ? h * 0.4 : h * 0.54);
  g.shadowBlur = 0;
  if (sub) { let s2 = h * 0.24; g.font = `${s2}px "${font}"`; while (g.measureText(sub).width > w * 0.86 && s2 > 8) { s2 -= 2; g.font = `${s2}px "${font}"`; } g.fillText(sub, w / 2, h * 0.76); }
  return c;
}
/** The planet for "the other side of the world": ocean, painted continents, cloud swirls. */
export function globe(seed = 8) {
  const [c, g] = canvas(1024, 512), r = rng(seed);
  g.fillStyle = '#3f8fd0'; g.fillRect(0, 0, 1024, 512);
  blot(g, r, 1024, 512, 40, () => hsl(205, 60, 50 + r() * 10, 0.4), [20, 60]);
  const land = (x: number, y: number, s: number) => {
    g.fillStyle = hsl(95 + r() * 30, 45, 50 + r() * 8); g.beginPath();
    for (let a = 0; a < 6.28; a += 0.3) { const rr = s * (0.6 + r() * 0.6); g.lineTo(x + Math.cos(a) * rr * 1.4, y + Math.sin(a) * rr); }
    g.closePath(); g.fill(); g.strokeStyle = '#2b3a2a'; g.lineWidth = 4; g.stroke();
  };
  for (const [x, y, s] of [[180, 170, 70], [240, 330, 55], [520, 160, 60], [560, 300, 70], [760, 180, 90], [860, 360, 45], [380, 460, 30]]) land(x, y, s);
  g.fillStyle = '#f4f6fa'; g.fillRect(0, 0, 1024, 26); g.fillRect(0, 486, 1024, 26);
  blot(g, r, 1024, 512, 30, () => 'rgba(255,255,255,.55)', [10, 30]);
  return c;
}
/** A soft painted cloud billboard. */
export function cloud(seed = 9) {
  const [c, g] = canvas(512, 256), r = rng(seed);
  for (let i = 0; i < 14; i++) {
    const x = 90 + r() * 330, y = 150 - Math.sin((x - 90) / 330 * Math.PI) * (40 + r() * 40), rad = 40 + r() * 50;
    const gr = g.createRadialGradient(x, y - rad * 0.3, rad * 0.2, x, y, rad);
    gr.addColorStop(0, 'rgba(255,250,240,1)'); gr.addColorStop(0.7, 'rgba(255,236,214,.95)'); gr.addColorStop(1, 'rgba(255,230,210,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, rad, 0, 7); g.fill();
  }
  return c;
}
export function radial(col = '0,0,0', a = 0.55) {
  const [c, g] = canvas(128, 128), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, `rgba(${col},${a})`); gr.addColorStop(0.55, `rgba(${col},${a * 0.6})`); gr.addColorStop(1, `rgba(${col},0)`);
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128); return c;
}
