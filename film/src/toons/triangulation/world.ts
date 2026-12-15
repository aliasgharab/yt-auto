// World for "triangulation": a cramped university security lab at night (snow and city lights through a tall
// window, a hallway with a water cooler through the door), a hall full of iPhones for the emergency patch, the
// giant inside of an iPhone as a city (the "You see," x-ray dive: an iMessage post office with an AUTO PREVIEW
// chute, an old fax machine, the OLD FAX CODE pixel-stamping factory, rows of stamps to the horizon, the main CPU
// tower), and a living room with a domino track (the "stamps work like dominoes" demo).
// Every set is its own place in one three.js scene; story.ts shows only the set the camera is in.
// Lab: back wall (window, long desk) at z = -3, the camera side is +z, the door is in the right wall (x = 4.2).
import * as THREE from 'three';
import {ToonEngine} from '../../toon/engine';
import * as P from '../../toon/paint';
import {V3} from '../../toon/motion';

export const LAB: V3 = [0, 0, 0];
export const PATCH: V3 = [0, 0, -150];
export const INSIDE: V3 = [150, 0, -40];
export const DOMS: V3 = [-150, 0, -40];
export const DESK_TOP = 0.72;
export const CART: V3 = [0.15, 0, -0.3];
export const CART_TOP = 0.8;
/** the phone resting on the foam pad of the cart (centre), tilted back */
export const PH_REST: V3 = [0.15, 1.02, -0.3];
export const PH_TILT = -0.5;
export const MONS: V3[] = [[-1.65, 1.14, -2.5], [-0.4, 1.14, -2.55], [0.95, 1.14, -2.5]];
export const KEYB: V3 = [-0.35, DESK_TOP, -2.12];
export const WINDOW: V3 = [0, 2.25, -3.0];
export const DOOR: V3 = [4.2, 0, 0.9];
export const COOLER: V3 = [5.5, 0, 0.9];
export const RUG: V3 = [0.5, 0, 1.15];
/** inside the phone (absolute) */
const I = (x: number, y: number, z: number): V3 => [INSIDE[0] + x, INSIDE[1] + y, INSIDE[2] + z];
export const PO: V3 = I(-2.0, 0, -1.8);
export const CHUTE_TOP: V3 = I(-1.35, 2.35, -0.75);
export const CHUTE_BOT: V3 = I(0.35, 0.45, 1.25);
export const FAX: V3 = I(1.35, 0, 1.7);
export const FAC: V3 = I(5.4, 0, -1.6);
export const GRID_N = 8, CELL = 0.4;
export const CPU: V3 = I(-5.2, 0, -5.6);
export const CPU_H = 2.4;
export const MIC: V3 = I(-6.8, 0, -0.8), CAMI: V3 = I(-2.6, 0, -9.0), MSG: V3 = I(1.6, 0, -8.0);
/** living room (absolute) */
const Dm = (x: number, y: number, z: number): V3 => [DOMS[0] + x, DOMS[1] + y, DOMS[2] + z];
export const TABLE: V3 = Dm(0, 0.72, -0.3);
export const NUMSIGN: V3 = Dm(1.0, 0.72, -0.2);
/** domino slots on the table: [x, z, dir angle (rad, 0 = +x), branch] */
export const DOMINO: [number, number, number, number][] = (() => {
  const out: [number, number, number, number][] = [];
  for (let i = 0; i < 9; i++) out.push([TABLE[0] - 1.0 + i * 0.1, TABLE[2] + 0.0, 0, 0]);
  for (const s of [-1, 1]) for (let i = 0; i < 9; i++) {
    const t = i / 8, x = TABLE[0] - 0.12 + i * 0.1, z = TABLE[2] + s * 0.24 * Math.sin(Math.PI * Math.min(1, t * 1.25));
    out.push([x, z, -s * 0.5 * Math.cos(Math.PI * Math.min(1, t * 1.25)), s]);
  }
  return out;
})();
/** the patch hall */
export const PODIUM: V3 = [PATCH[0] - 1.3, 0, PATCH[2] + 2.2];
export const BUTTON: V3 = [PATCH[0] - 0.55, 1.05, PATCH[2] + 2.15];
export const BANNER: V3 = [PATCH[0], 5.2, PATCH[2] - 7];
export const SEA_COLS = 30, SEA_ROWS = 40;
export const ROWS_COLS = 13, ROWS_N = 34;
/** Errata's accent red: ONLY the hand-drawn ring on the trick object uses it */
export const ACCENT = '#FF2A2A';

type TFn = (c: string, extra?: THREE.MeshToonMaterialParameters) => THREE.MeshToonMaterial;
type Hole = {a0: number; a1: number; y0: number; y1: number; open?: boolean};

// ---------- painted textures for this Short ----------
const fitText = (g: CanvasRenderingContext2D, t: string, x: number, y: number, maxW: number, size: number, font = 'Lilita One') => {
  let s = size; g.font = `${s}px "${font}"`; while (g.measureText(t).width > maxW && s > 8) { s -= 2; g.font = `${s}px "${font}"`; } g.fillText(t, x, y);
};
function hexTex(seed: number, col: string) {
  const [c, g] = P.canvas(512, 1024), r = P.rng(seed);
  g.fillStyle = '#0e1a2a'; g.fillRect(0, 0, 512, 1024);
  g.font = 'bold 30px monospace'; g.textBaseline = 'middle';
  const hx = '0123456789ABCDEF';
  for (let row = 0; row < 32; row++) {
    const y = 16 + row * 32;
    g.fillStyle = 'rgba(160,190,220,.55)'; g.fillText((row * 16).toString(16).padStart(4, '0'), 10, y);
    for (let k = 0; k < 6; k++) { g.fillStyle = r() < 0.12 ? '#ffd86a' : col; g.fillText(hx[Math.floor(r() * 16)] + hx[Math.floor(r() * 16)], 100 + k * 66, y); }
  }
  return c;
}
function phoneScreen(kind: 'home' | 'msgs' | 'open' | 'update' | 'lock') {
  const [c, g] = P.canvas(400, 800);
  const gr = g.createLinearGradient(0, 0, 0, 800);
  gr.addColorStop(0, kind === 'open' ? '#1b1822' : '#5a7ad8'); gr.addColorStop(1, kind === 'open' ? '#1b1822' : '#b08ad8');
  g.fillStyle = gr; g.fillRect(0, 0, 400, 800);
  g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'middle';
  if (kind !== 'open') { g.font = '30px "Lilita One"'; g.fillText('9:41', 200, 40); }
  if (kind === 'home' || kind === 'lock') {
    const cols = ['#5fc46a', '#f2b33d', '#4fb3e9', '#e86aa0', '#8a6ad8', '#f08a24', '#2fb3a0', '#ffd84a', '#7ec4ec', '#c8b0ff', '#9be36a', '#f6a23a'];
    if (kind === 'lock') { g.font = '110px "Lilita One"'; g.fillText('9:41', 200, 220); }
    else for (let i = 0; i < 16; i++) { const x = 70 + (i % 4) * 87, y = 130 + Math.floor(i / 4) * 110; g.fillStyle = cols[i % cols.length]; g.beginPath(); g.roundRect(x - 32, y - 32, 64, 64, 16); g.fill(); g.fillStyle = 'rgba(255,255,255,.8)'; g.fillRect(x - 22, y + 42, 44, 6); }
    g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.roundRect(30, 680, 340, 90, 30); g.fill();
    for (let i = 0; i < 4; i++) { g.fillStyle = cols[(i * 3) % cols.length]; g.beginPath(); g.roundRect(55 + i * 82, 695, 60, 60, 15); g.fill(); }
  } else if (kind === 'msgs') {
    g.fillStyle = '#f4f2fa'; g.fillRect(0, 70, 400, 730); g.fillStyle = '#2a2030'; g.font = '34px "Lilita One"'; g.fillText('Messages', 200, 110);
    for (let i = 0; i < 6; i++) { g.fillStyle = i % 2 ? '#4fb3e9' : '#d9d5e6'; g.beginPath(); g.roundRect(i % 2 ? 150 : 30, 170 + i * 92, 220, 60, 26); g.fill(); }
  } else if (kind === 'update') {
    g.font = '40px "Lilita One"'; g.fillText('UPDATING', 200, 330); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(60, 390, 280, 26); g.fillStyle = '#7fffb0'; g.fillRect(60, 390, 200, 26);
  } else {
    g.fillStyle = '#ffffff'; g.fillRect(40, 220, 320, 320); g.fillStyle = '#1b1822'; g.font = '30px "Lilita One"'; g.fillText('PREVIEW', 200, 600);
    g.fillStyle = '#ffd84a'; g.beginPath(); g.arc(200, 380, 120, 0, 7); g.fill(); g.fillStyle = '#2c2a48'; g.fillRect(90, 330, 220, 46);
    g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(155, 352, 22, 16, 0, 0, 7); g.ellipse(245, 352, 22, 16, 0, 0, 7); g.fill();
    g.strokeStyle = '#1b1822'; g.lineWidth = 12; g.beginPath(); g.arc(200, 410, 60, 0.2, Math.PI - 0.2); g.stroke();
  }
  g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(150, 778, 100, 8);
  return c;
}
/** the GIF icon's picture sticker: white frame, sky, hill, sun, GIF badge (masked: a burglar smiley) */
function gifPicture(masked: boolean) {
  const [c, g] = P.canvas(256, 256);
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, 256, 256);
  g.fillStyle = masked ? '#ffe9a8' : '#8fd0f6'; g.fillRect(18, 18, 220, 220);
  if (masked) {
    g.fillStyle = '#ffd23a'; g.beginPath(); g.arc(128, 132, 84, 0, 7); g.fill(); g.lineWidth = 8; g.strokeStyle = '#1b1822'; g.stroke();
    g.fillStyle = '#2c2a48'; g.fillRect(44, 96, 168, 40);
    g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(98, 116, 18, 13, 0, 0, 7); g.ellipse(158, 116, 18, 13, 0, 0, 7); g.fill();
    g.fillStyle = '#1b1822'; g.beginPath(); g.arc(98, 116, 6, 0, 7); g.arc(158, 116, 6, 0, 7); g.fill();
    g.lineWidth = 9; g.beginPath(); g.arc(128, 150, 40, 0.25, Math.PI - 0.25); g.stroke();
  } else {
    g.fillStyle = '#ffd23a'; g.beginPath(); g.arc(178, 74, 28, 0, 7); g.fill();
    g.fillStyle = '#5fc46a'; g.beginPath(); g.moveTo(18, 238); g.lineTo(18, 170); g.quadraticCurveTo(90, 100, 150, 168); g.quadraticCurveTo(200, 140, 238, 180); g.lineTo(238, 238); g.closePath(); g.fill();
  }
  g.fillStyle = '#2f6fd8'; g.beginPath(); g.roundRect(150, 196, 92, 50, 12); g.fill();
  g.fillStyle = '#ffffff'; g.font = '40px "Lilita One"'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('GIF', 196, 222);
  g.lineWidth = 10; g.strokeStyle = '#1b1822'; g.strokeRect(5, 5, 246, 246);
  return c;
}
/** the code under the sticker: black and dark-red pixel checks with stamp marks */
function pixelTex() {
  const [c, g] = P.canvas(256, 256), n = 8, s = 256 / n, r = P.rng(77);
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { g.fillStyle = (i + j) % 2 ? '#1b1822' : '#c8344a'; g.fillRect(i * s, j * s, s, s); if (r() < 0.4) { g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(i * s + 8, j * s + 8, 8, 8); } }
  return c;
}
function docTex() {
  const [c, g] = P.canvas(512, 704);
  g.fillStyle = '#fbf8f0'; g.fillRect(0, 0, 512, 704);
  g.fillStyle = '#2a2030'; g.font = '46px "Lilita One"'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText('DOCUMENT.PDF', 40, 60);
  g.fillRect(40, 96, 432, 6);
  const r = P.rng(5);
  for (let k = 0; k < 15; k++) { g.fillStyle = '#7a7488'; g.fillRect(40, 140 + k * 36, 160 + r() * 270, 14); }
  for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) { g.fillStyle = (i + j) % 2 ? '#1b1822' : '#c8344a'; g.fillRect(300 + i * 30, 600 + j * 30, 30, 30); }
  g.lineWidth = 10; g.strokeStyle = '#2a2030'; g.strokeRect(5, 5, 502, 694);
  return c;
}
function tagTex() {
  const [c, g] = P.canvas(768, 300);
  g.fillStyle = '#f7e7c0'; g.beginPath(); g.roundRect(10, 10, 748, 280, 36); g.fill(); g.lineWidth = 14; g.strokeStyle = '#2a2030'; g.stroke();
  g.fillStyle = '#2a2030'; g.beginPath(); g.arc(60, 150, 20, 0, 7); g.fill();
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = '#1e7a55'; fitText(g, '0 TAPS', 420, 110, 600, 150);
  g.fillStyle = '#2a2030'; fitText(g, 'REQUIRED', 420, 225, 560, 100);
  return c;
}
function pcbTex() {
  const [c, g] = P.canvas(1024, 1024), r = P.rng(31);
  g.fillStyle = '#1f7a6a'; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 90; i++) { g.strokeStyle = r() < 0.5 ? 'rgba(240,200,90,.75)' : 'rgba(160,230,200,.45)'; g.lineWidth = 4 + r() * 5; g.beginPath(); let x = r() * 1024, y = r() * 1024; g.moveTo(x, y);
    for (let k = 0; k < 4; k++) { if (r() < 0.5) x += (r() - 0.5) * 300; else y += (r() - 0.5) * 300; g.lineTo(x, y); } g.stroke(); g.fillStyle = '#f0c85a'; g.beginPath(); g.arc(x, y, 9, 0, 7); g.fill(); }
  for (let i = 0; i < 60; i++) { g.fillStyle = 'rgba(10,40,40,.35)'; g.fillRect(r() * 1024, r() * 1024, 30 + r() * 40, 16); }
  return c;
}
function ribbonTex() {
  const [c, g] = P.canvas(256, 64), cols = ['#f2b33d', '#5fb3d9', '#f4f0e6', '#8cc63f', '#b89cff', '#f08a24', '#e86aa0', '#f4f0e6'];
  for (let i = 0; i < 16; i++) { g.fillStyle = cols[i % cols.length]; g.fillRect(0, i * 4, 256, 4); }
  g.fillStyle = 'rgba(0,0,0,.25)'; for (let i = 0; i < 16; i++) g.fillRect(0, i * 4 + 3, 256, 1);
  return c;
}
function chipTop(label: string, sub = '') {
  const [c, g] = P.canvas(512, 512);
  g.fillStyle = '#2c2a36'; g.fillRect(0, 0, 512, 512); g.fillStyle = '#3a3846'; g.fillRect(24, 24, 464, 464);
  g.fillStyle = '#ececf4'; g.textAlign = 'center'; g.textBaseline = 'middle'; fitText(g, label, 256, sub ? 220 : 256, 420, 150);
  if (sub) { g.fillStyle = '#9a98aa'; fitText(g, sub, 256, 340, 380, 60); }
  g.fillStyle = '#9a98aa'; g.beginPath(); g.arc(70, 70, 18, 0, 7); g.fill();
  return c;
}
function pinsTex() {
  const [c, g] = P.canvas(256, 64);
  g.fillStyle = '#2c2a36'; g.fillRect(0, 0, 256, 64);
  for (let i = 0; i < 16; i++) { g.fillStyle = '#c9ced6'; g.fillRect(i * 16 + 4, 24, 8, 40); g.fillStyle = '#ffffff'; g.fillRect(i * 16 + 5, 26, 3, 34); }
  return c;
}
function gridTex() {
  const [c, g] = P.canvas(512, 512), s = 512 / GRID_N;
  g.fillStyle = '#f4f2ea'; g.fillRect(0, 0, 512, 512);
  g.strokeStyle = '#9a98b0'; g.lineWidth = 4; for (let i = 0; i <= GRID_N; i++) { g.beginPath(); g.moveTo(i * s, 0); g.lineTo(i * s, 512); g.moveTo(0, i * s); g.lineTo(512, i * s); g.stroke(); }
  return c;
}
function corkTex() {
  const [c, g] = P.canvas(512, 384), r = P.rng(12);
  g.fillStyle = '#c08a56'; g.fillRect(0, 0, 512, 384);
  for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${90 + r() * 60},${50 + r() * 40},${20 + r() * 20},.5)`; g.fillRect(r() * 512, r() * 384, 3, 3); }
  g.lineWidth = 24; g.strokeStyle = '#8a5a3a'; g.strokeRect(12, 12, 488, 360);
  return c;
}
function shelfBooks(seed: number) {
  const [c, g] = P.canvas(512, 512), r = P.rng(seed), cols = ['#c8463c', '#2f6fa8', '#e8b83a', '#5aa86a', '#7a4fc2', '#f08a24', '#3a3a48', '#e86aa0'];
  g.fillStyle = '#6a4a34'; g.fillRect(0, 0, 512, 512);
  for (let row = 0; row < 4; row++) { const y0 = row * 128; g.fillStyle = '#4a3424'; g.fillRect(0, y0 + 116, 512, 12);
    for (let x = 6; x < 500;) { const w = 16 + r() * 22, h = 70 + r() * 36; g.fillStyle = cols[Math.floor(r() * cols.length)]; g.fillRect(x, y0 + 116 - h, w - 3, h); g.fillStyle = 'rgba(255,255,255,.4)'; g.fillRect(x + 3, y0 + 128 - h, w - 9, 5); x += w; } }
  return c;
}
function rugTex(a: string, b: string, c2: string) {
  const [c, g] = P.canvas(512, 512);
  g.fillStyle = a; g.fillRect(0, 0, 512, 512); g.fillStyle = b; g.fillRect(36, 36, 440, 440); g.fillStyle = a; g.fillRect(64, 64, 384, 384);
  g.fillStyle = c2; for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) { g.save(); g.translate(104 + i * 61, 104 + j * 61); g.rotate(Math.PI / 4); g.fillRect(-14, -14, 28, 28); g.restore(); }
  return c;
}
function wallpaper() {
  const [c, g] = P.canvas(256, 256);
  g.fillStyle = '#e9d8b8'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#d8c09a';
  for (let x = 0; x < 256; x += 64) { g.fillRect(x, 0, 18, 256); }
  g.fillStyle = '#c8a87a'; for (let y = 16; y < 256; y += 64) for (let x = 41; x < 256; x += 64) { g.beginPath(); g.arc(x, y, 6, 0, 7); g.fill(); }
  return c;
}
function stickyTex(col: string, line: string) {
  const [c, g] = P.canvas(128, 128);
  g.fillStyle = col; g.fillRect(0, 0, 128, 128); g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(0, 0, 128, 18);
  g.fillStyle = '#2a2030'; g.font = '22px "Lilita One"'; g.textAlign = 'center'; g.textBaseline = 'middle'; fitText(g, line, 64, 62, 112, 30);
  g.fillStyle = '#7a7488'; g.fillRect(16, 90, 96, 6);
  return c;
}
function skullFlag() {
  const [c, g] = P.canvas(256, 160);
  g.fillStyle = '#1b1822'; g.fillRect(0, 0, 256, 160);
  g.fillStyle = '#f4f0e6'; const px = (x: number, y: number) => g.fillRect(64 + x * 16, 16 + y * 16, 16, 16);
  ['00111100', '01111110', '11011011', '11111111', '01100110', '00111100', '00100100'].forEach((row, y) => [...row].forEach((v, x) => v === '1' && px(x, y)));
  return c;
}
function numCard(n: string) {
  const [c, g] = P.canvas(256, 192);
  g.fillStyle = '#fffaf0'; g.fillRect(0, 0, 256, 192); g.lineWidth = 12; g.strokeStyle = '#2a2030'; g.strokeRect(6, 6, 244, 180);
  g.fillStyle = n === '4' ? '#1e9e55' : '#2f6fa8'; g.font = '150px "Lilita One"'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(n, 128, 104);
  return c;
}
function parcelTex() {
  const [c, g] = P.canvas(256, 256);
  g.fillStyle = '#c99a62'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#e8d2a8'; g.fillRect(118, 0, 20, 256);
  g.fillStyle = '#fffaf0'; g.fillRect(30, 150, 196, 80); g.fillStyle = '#2a2030'; g.font = '40px "Lilita One"'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('TO: APPLE', 128, 190);
  return c;
}
function folderTex(label: string) {
  const [c, g] = P.canvas(256, 200);
  g.fillStyle = '#f2c14a'; g.beginPath(); g.roundRect(6, 30, 244, 164, 14); g.fill(); g.beginPath(); g.roundRect(6, 8, 100, 40, 10); g.fill();
  g.fillStyle = '#ffd86a'; g.beginPath(); g.roundRect(6, 60, 244, 134, 14); g.fill();
  g.fillStyle = '#6a4a1a'; g.font = '34px "Lilita One"'; g.textAlign = 'center'; g.textBaseline = 'middle'; fitText(g, label, 128, 126, 220, 38);
  return c;
}
function glowTex(col: string) { return P.radial(col, 0.9); }
function seaPhone() {
  const [c, g] = P.canvas(64, 128);
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, 64, 128); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(10, 70, 44, 8);
  return c;
}

export function buildWorld(e: ToonEngine) {
  const T: TFn = (c, extra = {}) => e.toon({color: c, ...extra});
  const S = e.scene;
  const M = {
    trim: T('#f4ecd8'), trimDark: T('#3c3346'), dark: T('#2f2c38'), metal: T('#a9b8c2'), wood: e.texMat(P.planks(9), 1, 1), woodDark: e.texMat(P.planks(19), 1, 1, '#a07a5a'),
    glass: new THREE.MeshToonMaterial({gradientMap: e.grad, color: '#cfeaf6', transparent: true, opacity: 0.2, depthWrite: false}),
    lit: T('#ffe2a0', {emissive: '#ffb84a', emissiveIntensity: 1}), white: T('#fbf8f0'), paper: T('#f6f0dc'), card: T('#c99a62'), black: T('#26242e'),
    beige: T('#e9dcc0'), gold: T('#e8b83a', {emissive: '#6a4a00', emissiveIntensity: 0.3}),
  };
  const signBoard = (parent: THREE.Object3D, text: string, x: number, y: number, z: number, w: number, h: number, o: Parameters<typeof P.sign>[1] = {}, frame: THREE.Material = M.trimDark) => {
    const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g);
    e.add(e.tbox(w + 0.08, h + 0.08, 0.06, 1), frame, 0, 0, 0, g, false);
    e.add(new THREE.PlaneGeometry(w, h), e.toon({map: P.tex(P.sign(text, {w: Math.max(256, Math.round(256 * w / h / 2) * 2), h: 256, ...o}))}), 0, 0, 0.035, g, false);
    return g;
  };
  const group = (at: V3, parent: THREE.Object3D = S) => { const g = new THREE.Group(); g.position.set(...at); parent.add(g); return g; };
  const wall = (parent: THREE.Object3D, along: 'x' | 'z', at: number, a0: number, a1: number, h: number, holes: Hole[], mat: THREE.Material, thick = 0.2) => {
    const box = (xa: number, xb: number, ya: number, yb: number) => {
      if (xb - xa < 0.01 || yb - ya < 0.01) return;
      if (along === 'x') e.add(e.tbox(xb - xa, yb - ya, thick, 2), mat, (xa + xb) / 2, (ya + yb) / 2, at, parent, false);
      else e.add(e.tbox(thick, yb - ya, xb - xa, 2), mat, at, (ya + yb) / 2, (xa + xb) / 2, parent, false);
    };
    let cur = a0;
    for (const o of [...holes].sort((p, q) => p.a0 - q.a0)) {
      box(cur, o.a0, 0, h); box(o.a0, o.a1, 0, o.y0); box(o.a0, o.a1, o.y1, h); cur = o.a1;
      const cx = (o.a0 + o.a1) / 2, cy = (o.y0 + o.y1) / 2, w = o.a1 - o.a0, hh = o.y1 - o.y0;
      const put = (gw: THREE.BufferGeometry, m: THREE.Material, u: number, y: number) => along === 'x' ? e.add(gw, m, u, y, at, parent, false) : e.add(gw, m, at, y, u, parent, false);
      const bx = (w2: number, h2: number, d2: number) => along === 'x' ? e.tbox(w2, h2, d2, 1) : e.tbox(d2, h2, w2, 1);
      put(bx(w + 0.16, 0.08, thick + 0.06), M.trim, cx, o.y1 + 0.04); if (o.y0 > 0.05) put(bx(w + 0.26, 0.07, thick + 0.18), M.trim, cx, o.y0 - 0.035);
      put(bx(0.08, hh, thick + 0.06), M.trim, o.a0 - 0.04, cy); put(bx(0.08, hh, thick + 0.06), M.trim, o.a1 + 0.04, cy);
      if (!o.open && o.y0 > 0.05) {
        put(bx(0.05, hh, 0.06), M.trim, cx, cy); put(bx(w, 0.05, 0.06), M.trim, cx, o.y0 + hh * 0.6);
        const pane = put(new THREE.PlaneGeometry(w, hh), M.glass, cx, cy); if (along === 'z') pane.rotation.y = Math.PI / 2; pane.userData.ndSkip = true;
      }
    }
    box(cur, a1, 0, h);
  };
  const facade = (parent: THREE.Object3D, x: number, z: number, w: number, h: number, mat: THREE.Material, floors: number, lit = 0) => {
    const g = group([x, 0, z], parent);
    e.add(e.tbox(w, h, 3, 4), mat, 0, h / 2, -1.5, g, false);
    e.add(e.tbox(w + 0.4, 0.4, 3.4, 1), M.trim, 0, h + 0.2, -1.4, g, false);
    const cols = Math.max(1, Math.floor(w / 2));
    for (let f = 0; f < floors; f++) for (let i = 0; i < cols; i++) {
      const wx = -w / 2 + (i + 0.5) * (w / cols), wy = 1.4 + f * (h - 1.4) / floors + 0.6;
      e.add(new THREE.BoxGeometry(1.0, 1.3, 0.1), (i * 3 + f + lit) % 4 === 0 ? T('#3a4a7a') : M.lit, wx, wy, 0.03, g, false);
    }
    return g;
  };
  const sets = {lab: group(LAB), patch: group(PATCH), inside: group(INSIDE), doms: group(DOMS)};

  // =====================================================================================
  // LAB (origin): night, snow outside, monitors glowing
  // =====================================================================================
  const lab = sets.lab;
  const floorMat = e.texMat((() => { const [c, g] = P.canvas(256, 256); g.fillStyle = '#9aa6b8'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#8894a8'; g.fillRect(0, 0, 128, 128); g.fillRect(128, 128, 128, 128); g.strokeStyle = 'rgba(40,40,60,.35)'; g.lineWidth = 3; g.strokeRect(0, 0, 256, 256); g.strokeRect(0, 0, 128, 128); return c; })(), 8, 8);
  const plasterL = e.texMat(P.plaster(41, 200, 82), 2, 2);
  e.add(e.tbox(8.6, 0.1, 7.8, 2), floorMat, 0, -0.05, 0.9, lab, false);
  e.add(e.tbox(9.0, 0.12, 8.2, 2), T('#e8e6ee'), 0, 3.36, 0.9, lab, false);
  wall(lab, 'x', -3.1, -4.4, 4.4, 3.3, [{a0: -1.8, a1: 1.8, y0: 1.52, y1: 3.05, open: true}], plasterL);
  wall(lab, 'z', -4.3, -3.0, 4.8, 3.3, [], plasterL);
  wall(lab, 'z', 4.3, -3.0, 4.8, 3.3, [{a0: DOOR[2] - 0.6, a1: DOOR[2] + 0.6, y0: 0, y1: 2.3, open: true}], plasterL);
  wall(lab, 'x', 4.9, -4.4, 4.4, 3.3, [], plasterL);
  e.add(e.tbox(8.6, 0.16, 0.05, 1), M.trimDark, 0, 0.08, -2.99, lab, false);
  // window sashes (the lower one opens for the parcel), mullions, sill plants
  const sashLo = group([0, 0, -3.1], lab), sashHi = group([0, 0, -3.12], lab);
  for (const [g, y0] of [[sashLo, 1.52], [sashHi, 2.3]] as [THREE.Group, number][]) {
    e.add(e.tbox(3.6, 0.07, 0.07, 1), M.trim, 0, y0 + 0.035, 0, g, false); e.add(e.tbox(3.6, 0.07, 0.07, 1), M.trim, 0, y0 + 0.72, 0, g, false);
    for (const x of [-1.77, -0.6, 0.6, 1.77]) e.add(e.tbox(0.06, 0.75, 0.07, 1), M.trim, x, y0 + 0.37, 0, g, false);
    const pane = e.add(new THREE.PlaneGeometry(3.5, 0.68), M.glass, 0, y0 + 0.37, 0, g, false); pane.userData.ndSkip = true;
  }
  for (const x of [-1.4, 1.35]) { const pot = group([x, 1.52, -2.9], lab); e.add(new THREE.CylinderGeometry(0.09, 0.07, 0.16, 10), T('#d96a4a'), 0, 0.08, 0, pot); for (let k = 0; k < 4; k++) { const lf = e.add(new THREE.SphereGeometry(0.07, 8, 6), T('#5aa86a'), (k - 1.5) * 0.05, 0.22 + (k % 2) * 0.05, 0, pot); lf.scale.set(0.6, 1.3, 0.6); } }
  // ceiling lights
  for (const [x, z] of [[-1.8, -0.6], [1.6, -0.6], [-1.8, 2.2], [1.6, 2.2]]) e.add(new THREE.BoxGeometry(1.2, 0.05, 0.36), T('#ffffff', {emissive: '#e8f0ff', emissiveIntensity: 0.9}), x, 3.28, z, lab, false);
  // the long desk under the window
  e.add(e.tbox(5.8, 0.06, 0.86, 1), e.texMat(P.planks(43), 3, 1, '#d8b08a'), 0, DESK_TOP - 0.03, -2.42, lab);
  for (const x of [-2.8, 2.8]) e.add(e.tbox(0.06, DESK_TOP - 0.06, 0.8, 1), M.dark, x, (DESK_TOP - 0.06) / 2, -2.42, lab);
  e.add(e.tbox(0.6, 0.55, 0.7, 1), T('#8a94a8'), -2.3, 0.34, -2.42, lab);                     // drawer unit
  for (let k = 0; k < 3; k++) e.add(new THREE.BoxGeometry(0.4, 0.02, 0.02), M.dark, -2.3, 0.18 + k * 0.17, -2.06, lab, false);
  // three monitors, scrolling hex
  const hexMats: THREE.MeshToonMaterial[] = [];
  MONS.forEach((m, i) => {
    const g = group(m, lab);
    e.add(e.tbox(0.9, 0.58, 0.05, 1), M.dark, 0, 0, 0, g);
    const tx = P.tex(hexTex(3 + i, ['#7fffb0', '#7fd8ff', '#c8b0ff'][i]), 1, 0.5);
    const mat = e.toon({map: tx, emissive: '#ffffff', emissiveMap: tx, emissiveIntensity: 0.75}); hexMats.push(mat);
    e.add(new THREE.PlaneGeometry(0.82, 0.5), mat, 0, 0, 0.027, g, false);
    e.add(e.tbox(0.06, 0.32, 0.06, 1), M.dark, 0, -0.42, -0.04, g); e.add(e.tbox(0.3, 0.03, 0.2, 1), M.dark, 0, -0.42 - 0.15 + 0.01, -0.02, g);
  });
  // keyboard, mouse, coffee cups (appear "weeks later"), a lamp
  const kb = group(KEYB, lab); e.add(e.tbox(0.5, 0.03, 0.17, 1), T('#d9d5df'), 0, 0.015, 0, kb);
  for (let r = 0; r < 3; r++) e.add(new THREE.BoxGeometry(0.44, 0.012, 0.035), T('#8a8698'), 0, 0.035, -0.05 + r * 0.05, kb, false);
  e.add(new THREE.SphereGeometry(0.035, 10, 8), T('#d9d5df'), 0.36, 0.02, 0.02, kb).scale.set(1, 0.5, 1.4);
  const cups: THREE.Group[] = [];
  for (let i = 0; i < 6; i++) { const cp = group([-2.0 + i * 0.32 + (i > 2 ? 2.4 : 0), DESK_TOP, -2.15 - (i % 2) * 0.15], lab);
    e.add(new THREE.CylinderGeometry(0.045, 0.035, 0.12, 12), M.white, 0, 0.06, 0, cp); e.add(new THREE.CylinderGeometry(0.047, 0.047, 0.035, 12), T('#8a5a3a'), 0, 0.06, 0, cp); cups.push(cp); }
  const lamp = group([2.45, DESK_TOP, -2.55], lab);
  e.add(new THREE.CylinderGeometry(0.1, 0.12, 0.04, 14), M.dark, 0, 0.02, 0, lamp);
  e.add(new THREE.CylinderGeometry(0.015, 0.015, 0.45, 6), M.dark, 0, 0.25, 0, lamp);
  const shade = e.add(new THREE.ConeGeometry(0.14, 0.18, 16, 1, true), T('#2fb3a0', {side: THREE.DoubleSide}), 0.05, 0.5, 0.05, lamp); shade.rotation.z = 0.5;
  e.add(new THREE.SphereGeometry(0.05, 10, 8), M.lit, 0.08, 0.45, 0.06, lamp, false);
  // desk fan
  const fan = group([2.0, DESK_TOP, -2.3], lab); fan.rotation.y = -0.5;
  e.add(new THREE.CylinderGeometry(0.1, 0.12, 0.04, 14), T('#5fb3d9'), 0, 0.02, 0, fan); e.add(new THREE.CylinderGeometry(0.02, 0.02, 0.26, 6), T('#5fb3d9'), 0, 0.15, 0, fan);
  const fanHead = group([0, 0.3, 0.02], fan); e.add(new THREE.TorusGeometry(0.16, 0.012, 6, 24), M.metal, 0, 0, 0.02, fanHead, false);
  const fanBlades = group([0, 0, 0.02], fanHead);
  for (let k = 0; k < 3; k++) { const b = e.add(new THREE.BoxGeometry(0.13, 0.06, 0.008), T('#f4f0e6'), 0, 0, 0, fanBlades, false); b.rotation.z = (k * Math.PI * 2) / 3; b.translateX(0.07); }
  e.add(new THREE.SphereGeometry(0.03, 8, 6), T('#5fb3d9'), 0, 0, 0.03, fanHead, false);
  // corkboard with sticky notes (they flutter in the fan's draught)
  const cork = group([-3.25, 1.75, -3.0], lab);
  e.add(new THREE.BoxGeometry(1.3, 0.95, 0.04), e.toon({map: P.tex(corkTex())}), 0, 0, 0, cork);
  const notes: THREE.Mesh[] = [];
  const nc = ['#ffe96a', '#9be3c8', '#f6b8c8', '#b8d8ff', '#ffd08a'], nl = ['iOS 14?', 'PDF?', 'GIF??', 'ZERO CLICK', 'APPLE', 'CALL TEAM', 'JBIG2', 'BACKUP'];
  for (let i = 0; i < 8; i++) { const n = e.add(new THREE.PlaneGeometry(0.2, 0.2), e.toon({map: P.tex(stickyTex(nc[i % 5], nl[i])), side: THREE.DoubleSide}), -0.45 + (i % 4) * 0.3, 0.22 - Math.floor(i / 4) * 0.42, 0.03, cork, false); n.rotation.z = (i % 3 - 1) * 0.08; notes.push(n); }
  e.add(e.tbox(1.4, 0.06, 0.08, 1), M.trimDark, 0, 0.5, 0.02, cork, false);
  // left side desk for the lab workers, a pin-board shelf with phones
  e.add(e.tbox(0.6, 0.05, 2.6, 1), e.texMat(P.planks(44), 1, 3, '#c9a07a'), -3.95, DESK_TOP, -1.2, lab);
  for (const z of [-2.4, 0.0]) e.add(e.tbox(0.5, DESK_TOP, 0.06, 1), M.dark, -3.95, DESK_TOP / 2, z, lab);
  const sideMon = group([-4.05, 1.08, -1.4], lab); sideMon.rotation.y = Math.PI / 2;
  e.add(e.tbox(0.7, 0.45, 0.05, 1), M.dark, 0, 0, 0, sideMon);
  const sideTx = P.tex(hexTex(9, '#ffd86a'), 1, 0.5); const sideMat = e.toon({map: sideTx, emissive: '#ffffff', emissiveMap: sideTx, emissiveIntensity: 0.7}); hexMats.push(sideMat);
  e.add(new THREE.PlaneGeometry(0.63, 0.38), sideMat, 0, 0, 0.027, sideMon, false);
  // the cart with the foam pad (the phone's bench), cables to the desk
  const cart = group(CART, lab);
  e.add(e.tbox(0.7, 0.04, 0.5, 1), M.metal, 0, CART_TOP - 0.02, 0, cart); e.add(e.tbox(0.7, 0.04, 0.5, 1), M.metal, 0, 0.3, 0, cart);
  for (const [x, z] of [[-0.32, -0.22], [0.32, -0.22], [-0.32, 0.22], [0.32, 0.22]]) { e.add(e.tbox(0.03, CART_TOP, 0.03, 1), M.metal, x, CART_TOP / 2, z, cart); e.add(new THREE.SphereGeometry(0.03, 8, 6), M.dark, x, 0.03, z, cart, false); }
  const pad = e.add(e.tbox(0.42, 0.08, 0.34, 1), T('#4a86c8'), 0, CART_TOP + 0.04, -0.02, cart); pad.rotation.x = 0.15;
  for (let k = 0; k < 4; k++) e.add(new THREE.BoxGeometry(0.4, 0.02, 0.03), T('#3a6aa8'), 0, CART_TOP + 0.09, -0.14 + k * 0.08, cart, false);
  e.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(CART[0] + 0.05, CART_TOP + 0.1, CART[2] - 0.15), new THREE.Vector3(CART[0] + 0.2, 0.5, CART[2] - 0.6),
    new THREE.Vector3(-0.2, 0.05, -1.6), new THREE.Vector3(-0.4, 0.4, -2.0), new THREE.Vector3(-0.5, DESK_TOP + 0.02, -2.3)]), 40, 0.012, 6), T('#2a2430'), 0, 0, 0, lab, false);
  e.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(CART[0] - 0.1, CART_TOP + 0.1, CART[2] - 0.15), new THREE.Vector3(CART[0] - 0.3, 0.45, CART[2] - 0.4),
    new THREE.Vector3(-0.9, 0.05, -1.4), new THREE.Vector3(-1.2, 0.5, -2.1), new THREE.Vector3(-1.3, DESK_TOP + 0.02, -2.4)]), 40, 0.012, 6), T('#e8584a'), 0, 0, 0, lab, false);
  // boxes of old phones, crates, a bin
  const oldPhone = (parent: THREE.Object3D, x: number, y: number, z: number, rz: number, col: string) => { const p = e.add(e.tbox(0.09, 0.17, 0.015, 1), T(col), x, y, z, parent, false); p.rotation.set(-0.3, 0, rz); };
  for (const [x, z, ry, n] of [[3.1, -2.2, 0.2, 0], [3.65, -1.35, -0.3, 1], [3.55, 2.3, 0.4, 2], [-3.6, 1.6, 0.1, 3]] as [number, number, number, number][]) {
    const b = group([x, 0, z], lab); b.rotation.y = ry;
    e.add(e.tbox(0.62, 0.42, 0.46, 1), M.card, 0, 0.21, 0, b);
    for (const s of [-1, 1]) { const fl = e.add(e.tbox(0.62, 0.02, 0.22, 1), M.card, 0, 0.42, s * 0.3, b); fl.rotation.x = s * 0.7; }
    for (let k = 0; k < 6; k++) oldPhone(b, -0.22 + k * 0.09, 0.45, -0.05 + (k % 2) * 0.1, (k % 3 - 1) * 0.3, ['#2f2c38', '#f4f0e6', '#5a6a8a', '#e86aa0'][(k + n) % 4]);
    if (n === 1) { const b2 = group([0, 0.42, 0], b); b2.rotation.y = 0.3; e.add(e.tbox(0.5, 0.32, 0.4, 1), M.card, 0, 0.16, 0, b2); }
  }
  // rug (the burglar's carpet)
  const rug = e.add(new THREE.PlaneGeometry(3.0, 2.0), e.toon({map: P.tex(rugTex('#7a4fc2', '#f2b33d', '#5fb3d9'))}), RUG[0], 0.008, RUG[2], lab, false); rug.rotation.x = -Math.PI / 2; rug.receiveShadow = true;
  // a whiteboard on the left wall and a clock
  const wb = group([-4.18, 1.65, 0.9], lab); wb.rotation.y = Math.PI / 2;
  e.add(e.tbox(1.8, 1.0, 0.04, 1), M.white, 0, 0, 0, wb); e.add(e.tbox(1.86, 1.06, 0.03, 1), M.metal, 0, 0, -0.01, wb);
  e.add(new THREE.PlaneGeometry(1.6, 0.8), e.toon({map: P.tex(P.sign('iMESSAGE → ??? → PWNED', {w: 1024, h: 512, bg: '#fbf8f0', fg: '#2f6fa8', border: '', aged: false}))}), 0, 0, 0.025, wb, false);
  const clock = group([1.2, 2.95, -2.98], lab);
  e.add(new THREE.CylinderGeometry(0.2, 0.2, 0.04, 24), M.white, 0, 0, 0, clock).rotation.x = Math.PI / 2;
  e.add(new THREE.TorusGeometry(0.2, 0.02, 6, 24), M.dark, 0, 0, 0.01, clock, false);
  const handM = e.add(new THREE.BoxGeometry(0.02, 0.16, 0.01), M.dark, 0, 0, 0.03, clock, false); handM.geometry.translate(0, 0.07, 0);
  const handH = e.add(new THREE.BoxGeometry(0.025, 0.11, 0.01), M.dark, 0, 0, 0.035, clock, false); handH.geometry.translate(0, 0.045, 0);
  // the hallway through the door: water cooler, a poster, a bench
  e.add(e.tbox(2.4, 0.1, 6, 2), floorMat, 6.1, -0.05, 0.9, lab, false);
  e.add(e.tbox(2.6, 0.12, 6.2, 2), T('#e8e6ee'), 6.1, 3.36, 0.9, lab, false);
  wall(lab, 'z', 7.3, -2.2, 4.0, 3.3, [], e.texMat(P.plaster(45, 40, 80), 2, 2));
  const cooler = group(COOLER, lab);
  e.add(e.tbox(0.36, 0.95, 0.36, 1), M.white, 0, 0.475, 0, cooler);
  e.add(new THREE.BoxGeometry(0.06, 0.04, 0.05), T('#5fb3d9'), -0.07, 0.8, 0.19, cooler, false); e.add(new THREE.BoxGeometry(0.06, 0.04, 0.05), T('#e86a4a'), 0.07, 0.8, 0.19, cooler, false);
  const jug = e.add(new THREE.CylinderGeometry(0.16, 0.16, 0.42, 16), new THREE.MeshToonMaterial({gradientMap: e.grad, color: '#8fd3f0', transparent: true, opacity: 0.7}), 0, 1.17, 0, cooler, false);
  e.add(new THREE.SphereGeometry(0.16, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), jug.material, 0, 1.38, 0, cooler, false);
  const bubbles: THREE.Mesh[] = [];
  for (let i = 0; i < 6; i++) bubbles.push(e.add(new THREE.SphereGeometry(0.025, 8, 6), T('#e6f8ff'), 0, 1.0, 0, cooler, false));
  signBoard(lab, 'SECURITY LAB', 6.0, 2.0, -2.1, 1.2, 0.4, {bg: '#2f6fa8', fg: '#ffffff', border: '#ffffff', aged: false});
  const bench = group([6.6, 0, 2.6], lab); e.add(e.tbox(0.5, 0.06, 1.4, 1), M.woodDark, 0, 0.45, 0, bench); for (const z of [-0.6, 0.6]) e.add(e.tbox(0.45, 0.45, 0.06, 1), M.dark, 0, 0.225, z, bench);
  // OUTSIDE the window: snowy street far below, city facades with lit windows, a tall tower with a pod (Toronto skyline)
  const out = group([0, -14, 0], lab);
  e.add(new THREE.PlaneGeometry(200, 120), T('#dfe6f4'), 0, 0, -50, out, false).rotation.x = -Math.PI / 2;
  const bm = [e.texMat(P.brick(1, 12, 30, 40), 2, 3), e.texMat(P.clapboard(5, 210, 20, 50), 2, 2), e.texMat(P.brick(3, 30, 20, 46), 2, 3)];
  for (let i = 0; i < 14; i++) { const x = -26 + i * 4 + (i % 3) * 0.6, z = -18 - (i % 4) * 7; facade(out, x, z, 3.2 + (i % 3), 12 + ((i * 7) % 11), bm[i % 3], 4 + (i % 3), i); }
  const tower = group([9, 0, -60], out);
  e.add(new THREE.CylinderGeometry(0.9, 2.2, 38, 10), T('#c9cfe0'), 0, 19, 0, tower);
  e.add(new THREE.CylinderGeometry(3.2, 2.6, 2.6, 18), T('#e9ecf4'), 0, 30, 0, tower);
  e.add(new THREE.TorusGeometry(3.1, 0.25, 6, 24), M.lit, 0, 30, 0, tower, false).rotation.x = Math.PI / 2;
  e.add(new THREE.CylinderGeometry(0.2, 0.6, 14, 8), T('#c9cfe0'), 0, 44, 0, tower);
  const towerLight = e.add(new THREE.SphereGeometry(0.5, 10, 8), T('#ffffff', {emissive: '#ff9a6a', emissiveIntensity: 1}), 0, 51.3, 0, tower, false);
  // snowfall in front of the window (points, refreshed per frame)
  const SNOW = 420, snowPos = new Float32Array(SNOW * 3), snowSeed = new Float32Array(SNOW * 3), sr = P.rng(99);
  for (let i = 0; i < SNOW; i++) { snowSeed[i * 3] = (sr() - 0.5) * 16; snowSeed[i * 3 + 1] = sr() * 20; snowSeed[i * 3 + 2] = -3.4 - sr() * 9; }
  const snowGeo = new THREE.BufferGeometry(); snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
  const snow = new THREE.Points(snowGeo, new THREE.PointsMaterial({color: '#ffffff', size: 0.07, sizeAttenuation: true, fog: false}));
  snow.userData.ndSkip = true; snow.frustumCulled = false; lab.add(snow);

  // ---------- the hero phone (3D), the fake GIF icons, tags, ticks, folders, parcel, FX ----------
  const phone = group([0, -50, 0]);
  e.add(e.tbox(0.24, 0.48, 0.03, 1), T('#26242e'), 0, 0, 0, phone);
  e.add(new THREE.BoxGeometry(0.07, 0.015, 0.01), T('#0a0a10'), 0, 0.215, 0.017, phone, false);
  const screens = {home: phoneScreen('home'), msgs: phoneScreen('msgs'), open: phoneScreen('open'), update: phoneScreen('update'), lock: phoneScreen('lock')};
  const screenMats = Object.fromEntries(Object.entries(screens).map(([k, c]) => [k, new THREE.MeshBasicMaterial({map: P.tex(c), toneMapped: false})])) as Record<keyof typeof screens, THREE.MeshBasicMaterial>;
  const redMat = new THREE.MeshBasicMaterial({map: P.tex(screens.lock), color: '#ff8a90', toneMapped: false});
  const screen = e.add(new THREE.PlaneGeometry(0.22, 0.44), screenMats.lock, 0, 0, 0.0165, phone, false);
  const phoneGlow = e.add(new THREE.PlaneGeometry(0.9, 1.2), new THREE.MeshBasicMaterial({map: P.tex(glowTex('255,70,90')), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false}), 0, 0, -0.03, phone, false);
  phoneGlow.userData.ndSkip = true;
  const picTex = P.tex(gifPicture(false)), maskTex = P.tex(gifPicture(true)), pixTex = P.tex(pixelTex());
  const pixMat = e.toon({map: pixTex}), picMat = new THREE.MeshBasicMaterial({map: picTex, side: THREE.DoubleSide}), maskMat = new THREE.MeshBasicMaterial({map: maskTex, side: THREE.DoubleSide});
  const sideMat2 = T('#e8e4f0');
  type Gif = {g: THREE.Group; sticker: THREE.Group; label: THREE.Mesh | null; tag: THREE.Group | null};
  const makeGif = (masked: boolean, label: boolean, tag: boolean): Gif => {
    const g = group([0, -50, 0]);
    e.add(new THREE.BoxGeometry(0.16, 0.16, 0.025), [sideMat2, sideMat2, sideMat2, sideMat2, pixMat, sideMat2], 0, 0, 0, g);
    const sticker = group([-0.08, 0, 0.0135], g);
    e.add(new THREE.PlaneGeometry(0.16, 0.16), masked ? maskMat : picMat, 0.08, 0, 0.001, sticker, false);
    let lab2: THREE.Mesh | null = null;
    if (label) { lab2 = e.add(new THREE.PlaneGeometry(0.15, 0.05), e.toon({map: P.tex(P.sign('TOTALLY A GIF', {w: 768, h: 256, bg: '#fff07a', fg: '#2a2030', border: '#2a2030', aged: false})), side: THREE.DoubleSide}), 0.08, -0.035, 0.004, sticker, false); lab2.rotation.z = 0.06; }
    let tg: THREE.Group | null = null;
    if (tag) {
      tg = group([0.075, -0.075, 0.01], g);
      e.add(new THREE.CylinderGeometry(0.0025, 0.0025, 0.07, 4), M.dark, 0, -0.035, 0, tg, false);
      const t = e.add(new THREE.PlaneGeometry(0.3, 0.117), e.toon({map: P.tex(tagTex()), side: THREE.DoubleSide, transparent: true, alphaTest: 0.5}), 0.12, -0.11, 0, tg, false); t.rotation.z = 0.05;
    }
    return {g, sticker, label: lab2, tag: tg};
  };
  const hero = makeGif(false, true, true);
  const stack: Gif[] = Array.from({length: 13}, (_, i) => makeGif(i % 4 === 3, i === 0, false));
  const pour: THREE.Group[] = Array.from({length: 80}, () => makeGif(true, false, false).g);
  const wrapGeo = new THREE.IcosahedronGeometry(0.035, 1), wp = wrapGeo.attributes.position, wr = P.rng(4);
  for (let i = 0; i < wp.count; i++) { const k = 0.7 + wr() * 0.6; wp.setXYZ(i, wp.getX(i) * k, wp.getY(i) * k, wp.getZ(i) * k); } wrapGeo.computeVertexNormals();
  const wrapper = e.add(wrapGeo, T('#f4f0e6'), 0, -50, 0, S, false);
  const ticks: THREE.Group[] = [];
  for (let i = 0; i < 3; i++) {
    const g = group([0, -50, 0]);
    e.add(e.tbox(0.12, 0.12, 0.03, 1), T('#5fc46a'), 0, 0, 0, g);
    e.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(-0.035, 0.0, 0.02), new THREE.Vector3(-0.01, -0.03, 0.02), new THREE.Vector3(0.04, 0.035, 0.02)], false, 'catmullrom', 0), 12, 0.01, 6), M.white, 0, 0, 0, g, false);
    ticks.push(g);
  }
  const folders: THREE.Mesh[] = [];
  const fl = ['BACKUP', 'SMS', 'PHOTOS', 'MAIL', 'LOGS', 'MESSAGES', 'NOTES', 'APPS'];
  for (let i = 0; i < 8; i++) folders.push(e.add(new THREE.PlaneGeometry(0.2, 0.156), e.toon({map: P.tex(folderTex(fl[i])), transparent: true, alphaTest: 0.5, side: THREE.DoubleSide, emissive: '#3a2a00', emissiveIntensity: 0.3}), 0, -50, 0, S, false));
  const bigFolder = e.add(new THREE.BoxGeometry(0.34, 0.26, 0.03), [sideMat2, sideMat2, sideMat2, sideMat2, e.toon({map: P.tex(folderTex('MESSAGES'))}), sideMat2], 0, -50, 0, S, false);
  const parcel = group([0, -50, 0]);
  e.add(e.tbox(0.18, 0.13, 0.14, 1), e.toon({map: P.tex(parcelTex())}), 0, 0, 0, parcel);
  e.add(new THREE.TorusGeometry(0.03, 0.008, 6, 12), T('#e8584a'), 0, 0.075, 0, parcel, false).rotation.x = Math.PI / 2;
  const drops: THREE.Mesh[] = [];
  for (let i = 0; i < 12; i++) drops.push(e.add(new THREE.SphereGeometry(0.018, 8, 6), T('#8a5a3a'), 0, -50, 0, S, false));
  const steam: THREE.Mesh[] = [];
  for (let i = 0; i < 4; i++) { const s = e.add(new THREE.SphereGeometry(0.03, 8, 6), new THREE.MeshToonMaterial({gradientMap: e.grad, color: '#ffffff', transparent: true, opacity: 0.7}), 0, -50, 0, S, false); s.userData.ndSkip = true; steam.push(s); }
  const starShape = new THREE.Shape(); for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2 + Math.PI / 2, rr = k % 2 ? 0.035 : 0.08; if (k) starShape.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); else starShape.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); }
  const starGeo = new THREE.ExtrudeGeometry(starShape, {depth: 0.015, bevelEnabled: false});
  const stars: THREE.Mesh[] = [];
  for (let i = 0; i < 6; i++) stars.push(e.add(starGeo, T(i % 2 ? '#ffe96a' : '#ffffff', {emissive: '#ffe080', emissiveIntensity: 0.6}), 0, -50, 0, S, false));
  const shoes: THREE.Mesh[] = [];
  for (let i = 0; i < 2; i++) {
    const sh = e.add(new THREE.SphereGeometry(0.11, 14, 10), T('#8a4a26'), 0, -50, 0, S); sh.scale.set(1.7, 0.72, 1.0);
    e.add(new THREE.BoxGeometry(0.36, 0.05, 0.2), T('#f4ead2'), 0, -0.06, 0, sh, false).scale.set(1 / 1.7, 1 / 0.72, 1);   // white sole
    shoes.push(sh);
  }
  const spot = e.add(new THREE.CylinderGeometry(0.25, 0.85, 3.2, 24, 1, true), new THREE.MeshBasicMaterial({color: '#fff6d8', transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false}), RUG[0] - 0.2, 1.6, RUG[2], lab, false);
  spot.userData.ndSkip = true;
  const spotPool = e.add(new THREE.CircleGeometry(0.9, 24), new THREE.MeshBasicMaterial({color: '#fff2c0', transparent: true, opacity: 0.35, depthWrite: false, blending: THREE.AdditiveBlending}), RUG[0] - 0.2, 0.015, RUG[2], lab, false);
  spotPool.rotation.x = -Math.PI / 2; spotPool.userData.ndSkip = true;
  const motes: THREE.Mesh[] = [];
  for (let i = 0; i < 10; i++) { const m = e.add(new THREE.SphereGeometry(0.012, 6, 4), new THREE.MeshBasicMaterial({color: '#fffbe8'}), 0, -50, 0, lab, false); m.userData.ndSkip = true; motes.push(m); }
  const ceilSpot = group([RUG[0] - 0.2, 3.28, RUG[2]], lab); e.add(new THREE.CylinderGeometry(0.16, 0.22, 0.2, 14), M.dark, 0, -0.06, 0, ceilSpot); e.add(new THREE.CircleGeometry(0.15, 14), M.lit, 0, -0.17, 0, ceilSpot, false).rotation.x = Math.PI / 2;
  // the ONE red ring (Errata accent) and the transition wiper
  const ring = e.add(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({color: ACCENT, fog: false}), 0, 0, 0, S, false);
  ring.userData.ndSkip = true; ring.renderOrder = 5;
  const wipeMats = {
    glow: new THREE.MeshBasicMaterial({map: P.tex(P.radial('255,250,240', 1)), color: '#ffffff', fog: false, depthTest: false, transparent: true}),
    banner: new THREE.MeshBasicMaterial({map: P.tex(P.sign('EMERGENCY UPDATE', {w: 1536, h: 512, bg: '#2f6fa8', fg: '#ffffff', border: '#ffffff', aged: false})), fog: false, depthTest: false}),
    domino: new THREE.MeshBasicMaterial({map: P.tex((() => { const [c, g] = P.canvas(512, 1024); g.fillStyle = '#fbf8f0'; g.fillRect(0, 0, 512, 1024); g.fillStyle = '#1b1822'; g.fillRect(0, 500, 512, 24); for (const [x, y] of [[150, 200], [362, 300], [256, 760], [150, 860], [362, 660]]) { g.beginPath(); g.arc(x, y, 50, 0, 7); g.fill(); } g.lineWidth = 30; g.strokeRect(15, 15, 482, 994); return c; })()), fog: false, depthTest: false}),
    stamp: new THREE.MeshBasicMaterial({map: P.tex(pixelTex()), fog: false, depthTest: false}),
    gif: new THREE.MeshBasicMaterial({map: maskTex, fog: false, depthTest: false}),
  };
  const wiper = e.add(new THREE.PlaneGeometry(1, 1), wipeMats.glow, 0, -50, 0, S, false); wiper.userData.ndSkip = true; wiper.renderOrder = 10; wiper.frustumCulled = false;

  // =====================================================================================
  // PATCH HALL: a sea of iPhones, the EMERGENCY UPDATE banner, the engineer's giant button
  // =====================================================================================
  const ph = sets.patch;
  e.add(new THREE.PlaneGeometry(80, 90), e.texMat((() => { const [c, g] = P.canvas(256, 256); g.fillStyle = '#e6e8f0'; g.fillRect(0, 0, 256, 256); g.strokeStyle = '#c8ccd8'; g.lineWidth = 4; g.strokeRect(0, 0, 256, 256); return c; })(), 40, 45), 0, 0, -30, ph, false).rotation.x = -Math.PI / 2;
  e.add(e.tbox(80, 14, 0.4, 4), T('#f4f4f8'), 0, 7, -46, ph, false);
  for (let i = 0; i < 9; i++) e.add(new THREE.BoxGeometry(5, 0.2, 1.0), T('#ffffff', {emissive: '#ffffff', emissiveIntensity: 0.8}), -20 + i * 5, 12, -10 - (i % 3) * 12, ph, false);
  const ban = signBoard(ph, 'EMERGENCY UPDATE', 0, BANNER[1], BANNER[2] - PATCH[2], 7.0, 1.3, {bg: '#2f6fa8', fg: '#ffffff', border: '#ffffff', aged: false});
  for (const x of [-3.2, 3.2]) e.wire([x, BANNER[1] + 0.65, BANNER[2] - PATCH[2]], [x * 1.2, 12, BANNER[2] - PATCH[2] - 1], 0, 0.02, M.dark, ph);
  e.add(e.tbox(7.2, 0.6, 0.12, 1), M.dark, 0, BANNER[1] - 1.15, BANNER[2] - PATCH[2], ph, false);
  const barFill = e.add(new THREE.BoxGeometry(1, 0.46, 0.14), T('#5fc46a', {emissive: '#2a8a3a', emissiveIntensity: 0.5}), 0, BANNER[1] - 1.15, BANNER[2] - PATCH[2] + 0.02, ph, false);
  barFill.geometry.translate(0.5, 0, 0);
  void ban;
  const podium = group([PODIUM[0] - PATCH[0], 0, PODIUM[2] - PATCH[2]], ph);
  e.add(e.tbox(1.8, 0.7, 1.0, 1), T('#3a3a48'), 0.4, 0.35, -0.2, podium);
  e.add(e.tbox(1.9, 0.06, 1.1, 1), T('#d9d5df'), 0.4, 0.73, -0.2, podium);
  const btnBase = group([BUTTON[0] - PODIUM[0], 0.76, BUTTON[2] - PODIUM[2] - 0.0], podium);
  e.add(new THREE.CylinderGeometry(0.3, 0.34, 0.12, 24), M.dark, 0, 0.06, 0, btnBase);
  const btn = e.add(new THREE.CylinderGeometry(0.24, 0.24, 0.14, 24), T('#f08a24', {emissive: '#a04a00', emissiveIntensity: 0.4}), 0, 0.17, 0, btnBase);
  signBoard(podium, 'PATCH', 0.4, 0.38, 0.32, 0.8, 0.3, {bg: '#fffaf0', fg: '#2a2030', aged: false});
  const seaN = SEA_COLS * SEA_ROWS;
  const seaBody = new THREE.InstancedMesh(new THREE.BoxGeometry(0.26, 0.5, 0.03), T('#26242e'), seaN);
  const seaScr = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.22, 0.44), new THREE.MeshBasicMaterial({map: P.tex(seaPhone()), toneMapped: false}), seaN);
  const mtx = new THREE.Matrix4(), q0 = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.25, 0, 0));
  for (let r = 0; r < SEA_ROWS; r++) for (let c = 0; c < SEA_COLS; c++) {
    const i = r * SEA_COLS + c, x = (c - (SEA_COLS - 1) / 2) * 0.7 + (r % 2) * 0.35, z = -0.5 - r * 0.9;
    mtx.compose(new THREE.Vector3(x, 0.3, z), q0, new THREE.Vector3(1, 1, 1)); seaBody.setMatrixAt(i, mtx);
    mtx.compose(new THREE.Vector3(x, 0.3, z).add(new THREE.Vector3(0, 0.004, 0.0165).applyQuaternion(q0)), q0, new THREE.Vector3(1, 1, 1)); seaScr.setMatrixAt(i, mtx);
    seaScr.setColorAt(i, new THREE.Color('#5a6a8a'));
  }
  for (const m of [seaBody, seaScr]) { m.userData.ndSkip = true; m.frustumCulled = false; ph.add(m); }
  seaBody.castShadow = false; seaBody.receiveShadow = false;
  for (let r = 0; r < SEA_ROWS; r += 4) e.add(e.tbox(0.1, 0.12, 0.1, 1), M.metal, -11, 0.06, -0.5 - r * 0.9, ph, false);

  // =====================================================================================
  // INSIDE THE iPHONE: a circuit city
  // =====================================================================================
  const ins = sets.inside;
  e.add(new THREE.PlaneGeometry(60, 60), e.texMat(pcbTex(), 6, 6), 0, 0, -6, ins, false).rotation.x = -Math.PI / 2;
  const ribbon = P.tex(ribbonTex(), 12, 1);
  const road = (x: number, z: number, len: number, along: 'x' | 'z') => { const m = e.add(new THREE.PlaneGeometry(along === 'x' ? len : 1.1, along === 'x' ? 1.1 : len), e.toon({map: along === 'x' ? ribbon : P.tex((() => { const [c, g] = P.canvas(64, 256); g.save(); g.translate(64, 0); g.rotate(Math.PI / 2); g.drawImage(ribbonTex(), 0, 0); g.restore(); return c; })(), 1, 12)}), x, 0.01, z, ins, false); m.rotation.x = -Math.PI / 2; };
  road(0, 0.6, 30, 'x'); road(2.6, -6, 26, 'z'); road(-3.6, -6, 20, 'z');
  const roadLights: THREE.Mesh[] = [], lampOn = T('#fff2a0', {emissive: '#ffd040', emissiveIntensity: 1}), lampOff = T('#4a5a5a');
  for (let k = 0; k < 24; k++) for (const s of [-1, 1]) roadLights.push(e.add(new THREE.SphereGeometry(0.05, 8, 6), lampOff, -11.5 + k * 1.0, 0.05, 0.6 + s * 0.62, ins, false));
  for (let k = 0; k < 18; k++) for (const s of [-1, 1]) roadLights.push(e.add(new THREE.SphereGeometry(0.05, 8, 6), lampOff, 2.6 + s * 0.62, 0.05, 6 - k * 1.0, ins, false));
  const pinsMat = e.texMat(pinsTex(), 4, 1);
  const chip = (x: number, z: number, w: number, h: number, d: number, label: string, sub = '') => {
    const g = group([x, 0, z], ins);
    e.add(e.tbox(w + 0.3, 0.06, d + 0.3, 1), M.gold, 0, 0.03, 0, g, false);
    e.add(new THREE.BoxGeometry(w, h, d), [pinsMat, pinsMat, e.toon({map: P.tex(chipTop(label, sub))}), M.black, pinsMat, pinsMat], 0, h / 2 + 0.06, 0, g);
    e.add(e.tbox(w * 0.5, 0.08, d * 0.5, 1), T('#3a3846'), 0, h + 0.1, 0, g, false);
    const led = e.add(new THREE.SphereGeometry(0.06, 8, 6), lampOff, w * 0.38, h + 0.1, d * 0.38, g, false);
    for (const s of [-1, 1]) e.add(e.tbox(w + 0.04, 0.04, 0.04, 1), M.metal, 0, h * 0.3 + 0.06, s * (d / 2 + 0.02), g, false);
    return {g, led};
  };
  const chips = [chip(-7.5, -4, 2.2, 1.6, 2.2, 'RAM', '6 GB'), chip(6.5, 3.5, 1.6, 1.0, 1.6, 'WiFi'), chip(-6.0, 3.6, 2.0, 1.2, 1.4, 'NAND', '256 GB'), chip(9.0, -6.0, 2.4, 2.0, 2.4, 'GPU'),
    chip(-1.0, -10, 2.6, 1.8, 2.0, 'MODEM'), chip(5.8, -10.5, 2.0, 1.4, 2.0, 'AUDIO'), chip(-10, -9, 2.0, 2.6, 2.0, 'SECURE', 'ENCLAVE'), chip(10.5, 1.2, 1.4, 0.9, 1.4, 'NFC'), chip(-3.0, 4.5, 1.2, 0.7, 1.2, 'GYRO')];
  // the main CPU tower (the flag goes on top)
  const cpu = chip(CPU[0] - INSIDE[0], CPU[2] - INSIDE[2], 3.2, CPU_H, 3.2, 'MAIN CPU', 'A14');
  const flag = group([0, CPU_H + 0.12, 0], cpu.g);
  e.add(new THREE.CylinderGeometry(0.035, 0.035, 1.6, 8), M.metal, 0, 0.8, 0, flag);
  const flagGeo = new THREE.PlaneGeometry(0.9, 0.56, 12, 4); flagGeo.translate(0.45, 0, 0);
  const flagCloth = e.add(flagGeo, e.toon({map: P.tex(skullFlag()), side: THREE.DoubleSide}), 0.035, 1.3, 0, flag, false);
  flagCloth.userData.base = Float32Array.from(flagGeo.attributes.position.array as Float32Array);
  // the iMessage post office with the AUTO PREVIEW chute
  const po = group([PO[0] - INSIDE[0], 0, PO[2] - INSIDE[2]], ins);
  e.add(e.tbox(2.6, 2.9, 2.0, 2), e.texMat(P.clapboard(14, 215, 40, 86), 2, 2), 0, 1.45, 0, po);
  e.add(e.tbox(2.9, 0.18, 2.3, 1), T('#2f6fa8'), 0, 2.98, 0, po);
  const roofG = new THREE.CylinderGeometry(0.01, 1.7, 0.8, 4, 1); roofG.rotateY(Math.PI / 4); const roofM = e.add(roofG, T('#4fb3e9'), 0, 3.46, 0, po); roofM.scale.set(1, 1, 0.8);
  for (const x of [-1.05, -0.35, 0.35, 1.05]) e.add(new THREE.CylinderGeometry(0.07, 0.07, 1.9, 10), M.white, x, 0.95, 1.08, po);
  e.add(e.tbox(2.5, 0.14, 0.4, 1), M.white, 0, 1.95, 1.08, po);
  e.add(e.tbox(0.7, 1.4, 0.06, 1), M.woodDark, -0.6, 0.7, 1.02, po);
  for (const x of [0.45]) { e.add(e.tbox(0.7, 0.7, 0.06, 1), M.trim, x, 1.3, 1.02, po); e.add(new THREE.PlaneGeometry(0.6, 0.6), M.lit, x, 1.3, 1.06, po, false); }
  const bubble = group([0, 2.45, 1.05], po);
  e.add(e.tbox(1.5, 0.55, 0.08, 1), T('#5fc46a'), 0, 0, 0, bubble);
  const tail = e.add(new THREE.ConeGeometry(0.12, 0.25, 3), T('#5fc46a'), -0.5, -0.33, 0, bubble, false); tail.rotation.z = 0.4;
  e.add(new THREE.PlaneGeometry(1.36, 0.42), e.toon({map: P.tex(P.sign('iMESSAGE', {w: 768, h: 256, bg: '#5fc46a', fg: '#ffffff', border: '', aged: false}))}), 0, 0, 0.045, bubble, false);
  // the chute: a trough from a hatch on the post office's side down to the fax machine
  const cv = new THREE.Vector3(...CHUTE_BOT).sub(new THREE.Vector3(...CHUTE_TOP)), clen = cv.length();
  const chute = group([(CHUTE_TOP[0] + CHUTE_BOT[0]) / 2 - INSIDE[0], (CHUTE_TOP[1] + CHUTE_BOT[1]) / 2, (CHUTE_TOP[2] + CHUTE_BOT[2]) / 2 - INSIDE[2]], ins);
  chute.lookAt(new THREE.Vector3(...CHUTE_BOT));
  const chuteMat = T('#c9ced6');
  e.add(e.tbox(0.7, 0.04, clen, 1), chuteMat, 0, -0.1, 0, chute); for (const s of [-1, 1]) e.add(e.tbox(0.04, 0.22, clen, 1), T('#9aa2ac'), s * 0.35, 0.0, 0, chute);
  for (let k = 0; k < 4; k++) e.add(new THREE.CylinderGeometry(0.03, 0.03, 1.6, 6), M.metal, 0.3, -0.9, -clen / 2 + 0.4 + k * (clen - 0.8) / 3, chute, false);
  const hatch = group([CHUTE_TOP[0] - INSIDE[0], CHUTE_TOP[1], CHUTE_TOP[2] - INSIDE[2] - 0.25], ins);
  e.add(e.tbox(0.9, 0.7, 0.3, 1), T('#2f6fa8'), 0, 0.1, 0, hatch); e.add(new THREE.PlaneGeometry(0.7, 0.5), M.dark, 0, 0.08, 0.16, hatch, false);
  signBoard(hatch, 'AUTO PREVIEW', 0, 0.8, 0.12, 1.6, 0.42, {bg: '#ffe96a', fg: '#2a2030', aged: false});
  const parcels: THREE.Mesh[] = [];
  const envMat = e.toon({map: P.tex((() => { const [c, g] = P.canvas(128, 96); g.fillStyle = '#fbf8f0'; g.fillRect(0, 0, 128, 96); g.strokeStyle = '#2a2030'; g.lineWidth = 6; g.strokeRect(3, 3, 122, 90); g.beginPath(); g.moveTo(3, 3); g.lineTo(64, 54); g.lineTo(125, 3); g.stroke(); return c; })())});
  for (let i = 0; i < 4; i++) parcels.push(e.add(new THREE.BoxGeometry(0.34, 0.04, 0.26), [M.white, M.white, envMat, M.white, M.white, M.white], 0, -50, 0, S, false));
  // the old fax machine
  const fax = group([FAX[0] - INSIDE[0], 0, FAX[2] - INSIDE[2]], ins); fax.rotation.y = -0.35;
  const faxBody = group([0, 0, 0], fax);
  e.add(e.tbox(1.3, 0.55, 0.95, 1), M.beige, 0, 0.3, 0, faxBody);
  const topP = e.add(e.tbox(1.3, 0.08, 0.6, 1), T('#d8c8a8'), 0, 0.62, -0.1, faxBody); topP.rotation.x = 0.25;
  const trayIn = e.add(e.tbox(0.8, 0.02, 0.5, 1), T('#bfb39a'), 0.1, 0.78, -0.55, faxBody); trayIn.rotation.x = -0.7;
  e.add(e.tbox(0.8, 0.02, 0.35, 1), T('#bfb39a'), 0.1, 0.2, 0.62, faxBody);
  e.add(new THREE.BoxGeometry(0.85, 0.03, 0.04), T('#1b1822'), 0.1, 0.6, -0.4, faxBody, false);
  const lcd = e.add(new THREE.BoxGeometry(0.34, 0.12, 0.02), T('#9be3a0', {emissive: '#3a8a3a', emissiveIntensity: 0.6}), -0.3, 0.6, 0.22, faxBody, false); lcd.rotation.x = -0.9;
  const faxKeys: THREE.Mesh[] = [];
  for (let k = 0; k < 9; k++) faxKeys.push(e.add(new THREE.BoxGeometry(0.07, 0.03, 0.07), T('#5a5a6a'), 0.12 + (k % 3) * 0.1, 0.6, 0.12 + Math.floor(k / 3) * 0.1, faxBody, false));
  const handset = group([-0.75, 0.42, 0], faxBody);
  e.add(new THREE.CapsuleGeometry(0.07, 0.6, 4, 8), M.beige, 0, 0, 0, handset).rotation.x = Math.PI / 2;
  for (const z of [-0.32, 0.32]) e.add(new THREE.SphereGeometry(0.11, 10, 8), M.beige, 0, 0.0, z, handset).scale.set(1, 0.7, 1);
  const helix: THREE.Vector3[] = []; for (let k = 0; k <= 60; k++) { const t = k / 60; helix.push(new THREE.Vector3(-0.68 + 0.05 * Math.cos(t * 50), 0.2 + 0.05 * Math.sin(t * 50), -0.3 + t * 0.6)); }
  e.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(helix), 200, 0.012, 5), M.dark, 0, 0, 0, faxBody, false);
  signBoard(fax, 'FAX', 0.35, 0.3, 0.49, 0.5, 0.2, {bg: '#fffaf0', fg: '#2a2030', aged: false});
  const doc = group([0, -50, 0]);
  const docHalf = (side: number) => { const pv = group([0, 0, 0], doc); const m = e.add(new THREE.PlaneGeometry(0.4, 1.1), e.toon({map: P.tex(docTex()), side: THREE.DoubleSide}), side * 0.2, 0, 0, pv, false);
    const uv = m.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, side < 0 ? uv.getX(i) * 0.5 : 0.5 + uv.getX(i) * 0.5); return pv; };
  const docL = docHalf(-1), docR = docHalf(1);
  // the OLD FAX CODE factory: a picture-frame grid floor, a gantry with four giant rubber stamps
  const fac = group([FAC[0] - INSIDE[0], 0, FAC[2] - INSIDE[2]], ins);
  const G = GRID_N * CELL;
  e.add(new THREE.BoxGeometry(G, 0.06, G), [M.white, M.white, e.toon({map: P.tex(gridTex())}), M.white, M.white, M.white], 0, 0.03, 0, fac, false);
  for (const [w, d, x, z] of [[G + 0.36, 0.18, 0, -G / 2 - 0.09], [G + 0.36, 0.18, 0, G / 2 + 0.09], [0.18, G, -G / 2 - 0.09, 0], [0.18, G, G / 2 + 0.09, 0]] as [number, number, number, number][]) e.add(e.tbox(w, 0.16, d, 1), M.gold, x, 0.08, z, fac);
  for (const x of [-G / 2 - 0.45, G / 2 + 0.45]) { e.add(e.tbox(0.3, 3.6, 0.3, 1), T('#5a6a8a'), x, 1.8, -0.4, fac); e.add(e.tbox(0.6, 0.12, 0.6, 1), M.dark, x, 0.06, -0.4, fac); }
  e.add(e.tbox(G + 1.3, 0.4, 0.4, 1), T('#5a6a8a'), 0, 3.6, -0.4, fac);
  for (let k = 0; k < 6; k++) e.add(new THREE.BoxGeometry(0.06, 0.32, 0.42), T('#f2b33d'), -G / 2 - 0.2 + k * (G + 0.4) / 5, 3.6, -0.4, fac, false);
  signBoard(fac, 'OLD FAX CODE', 0, 4.2, -0.35, 2.6, 0.62, {bg: '#3a3a48', fg: '#ffe96a', border: '#ffe96a', aged: false});
  const stamps: THREE.Group[] = [];
  for (let k = 0; k < 4; k++) {
    const s = group([-G / 2 + CELL * (1 + k * 2), 3.0, (k % 2 ? 0.6 : -0.6)], fac);
    e.add(new THREE.CylinderGeometry(0.06, 0.06, 1.2, 8), M.metal, 0, 0.6, 0, s, false);
    e.add(new THREE.CylinderGeometry(0.16, 0.2, 0.36, 12), T(['#e8b83a', '#5fb3d9', '#8cc63f', '#b89cff'][k]), 0, 0.05, 0, s);
    e.add(e.tbox(0.7, 0.18, 0.7, 1), M.woodDark, 0, -0.22, 0, s);
    e.add(e.tbox(0.64, 0.08, 0.64, 1), T('#3a2a4a'), 0, -0.35, 0, s);
    stamps.push(s);
  }
  const pixMats = {w: T('#f4f2ea'), b: T('#1b1822'), y: T('#ffd23a')};
  const pixels: THREE.Mesh[] = [];
  const smile = ['00111100', '01111110', '11011011', '11111111', '11111111', '10111101', '01000010', '00111100'];
  for (let j = 0; j < GRID_N; j++) for (let i = 0; i < GRID_N; i++) {
    const on = smile[j][i] === '1';
    pixels.push(e.add(new THREE.BoxGeometry(CELL * 0.92, 0.1, CELL * 0.92), on ? pixMats.y : pixMats.b, 0, -50, 0, S, false));
  }
  const tinyChip = group([0, -50, 0]);
  e.add(new THREE.BoxGeometry(0.9, 0.22, 0.9), [pinsMat, pinsMat, e.toon({map: P.tex(chipTop('TINY', 'COMPUTER')), emissive: '#4a3a8a', emissiveIntensity: 0.4}), M.black, pinsMat, pinsMat], 0, 0, 0, tinyChip);
  const chipGlow = e.add(new THREE.PlaneGeometry(2.2, 2.2), new THREE.MeshBasicMaterial({map: P.tex(glowTex('140,255,200')), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false}), 0, 0.12, 0, tinyChip, false);
  chipGlow.rotation.x = -Math.PI / 2; chipGlow.userData.ndSkip = true;
  const chipLegs: THREE.Mesh[] = [];
  for (const [x, z] of [[-0.3, 0.46], [0.3, 0.46], [-0.3, -0.46], [0.3, -0.46]]) chipLegs.push(e.add(new THREE.BoxGeometry(0.06, 0.3, 0.06), M.metal, x, -0.2, z, tinyChip, false));
  // rows of stamps to the horizon (instanced: no ink, they sit in the haze)
  const rowN = ROWS_COLS * ROWS_N;
  const rowHead = new THREE.InstancedMesh(new THREE.BoxGeometry(0.7, 0.4, 0.7), T('#8a6a4a'), rowN);
  const rowHandle = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.15, 0.18, 0.4, 8), T('#e8b83a'), rowN);
  const rowPad = new THREE.InstancedMesh(new THREE.BoxGeometry(0.5, 0.02, 0.5), T('#ffd23a', {emissive: '#6a5a10', emissiveIntensity: 0.4}), rowN);
  for (const m of [rowHead, rowHandle, rowPad]) { m.userData.ndSkip = true; m.frustumCulled = false; ins.add(m); }
  // giant mic, camera and message icons (they flash red at the end of "You see")
  const iconMat = T('#d9d5e6'), iconRed = T('#f0444a', {emissive: '#a01020', emissiveIntensity: 0.7});
  const micG = group([MIC[0] - INSIDE[0], 0, MIC[2] - INSIDE[2]], ins);
  const micHead = e.add(new THREE.CapsuleGeometry(0.42, 0.6, 6, 14), iconMat, 0, 2.5, 0, micG);
  e.add(new THREE.TorusGeometry(0.6, 0.06, 6, 20, Math.PI), M.metal, 0, 2.3, 0, micG, false).rotation.z = Math.PI;
  e.add(new THREE.CylinderGeometry(0.06, 0.06, 1.8, 8), M.metal, 0, 0.9, 0, micG); e.add(new THREE.CylinderGeometry(0.6, 0.7, 0.12, 16), M.dark, 0, 0.06, 0, micG);
  const camG = group([CAMI[0] - INSIDE[0], 0, CAMI[2] - INSIDE[2]], ins);
  const camBody = e.add(e.tbox(2.0, 1.3, 1.0, 1), iconMat, 0, 1.4, 0, camG);
  e.add(new THREE.CylinderGeometry(0.42, 0.48, 0.5, 20), M.dark, 0, 1.4, 0.7, camG).rotation.x = Math.PI / 2;
  e.add(new THREE.CylinderGeometry(0.3, 0.3, 0.05, 20), T('#5fb3d9', {emissive: '#2a6a9a', emissiveIntensity: 0.4}), 0, 1.4, 0.96, camG, false).rotation.x = Math.PI / 2;
  e.add(e.tbox(0.6, 0.25, 0.6, 1), iconMat, -0.5, 2.15, 0, camG); e.add(e.tbox(1.0, 0.76, 0.9, 1), M.dark, 0, 0.38, 0, camG);
  const msgG = group([MSG[0] - INSIDE[0], 0, MSG[2] - INSIDE[2]], ins);
  const msgBody = e.add(new THREE.CapsuleGeometry(0.7, 1.0, 6, 16), iconMat, 0, 2.0, 0, msgG); msgBody.rotation.z = Math.PI / 2; msgBody.scale.set(1, 1, 0.5);
  const msgTail = e.add(new THREE.ConeGeometry(0.3, 0.6, 4), iconMat, -0.9, 1.3, 0, msgG); msgTail.rotation.z = -0.6;
  for (const x of [-0.5, 0, 0.5]) e.add(new THREE.SphereGeometry(0.14, 10, 8), M.dark, x, 2.0, 0.36, msgG, false);
  e.add(e.tbox(1.0, 1.1, 0.8, 1), M.dark, 0, 0.55, 0, msgG);
  // a few tall chip towers in the distance (depth layers)
  for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2, d = 20 + (i % 3) * 4; const h = 3 + (i % 4) * 1.5;
    e.add(new THREE.BoxGeometry(2.5, h, 2.5), [pinsMat, pinsMat, M.black, M.black, pinsMat, pinsMat], Math.cos(a) * d, h / 2, -6 + Math.sin(a) * d, ins, false); }

  // =====================================================================================
  // LIVING ROOM with the domino track (the "stamps work like dominoes" demo)
  // =====================================================================================
  const dm = sets.doms;
  const wp2 = e.texMat(wallpaper(), 3, 2);
  e.add(e.tbox(6.4, 0.1, 6.4, 2), e.texMat(P.planks(71), 4, 4, '#d8a878'), 0, -0.05, 0.4, dm, false);
  e.add(e.tbox(6.6, 0.12, 6.6, 2), T('#f4ecdc'), 0, 2.86, 0.4, dm, false);
  wall(dm, 'x', -2.8, -3.3, 3.3, 2.8, [{a0: -1.9, a1: -0.5, y0: 0.9, y1: 2.3}], wp2);
  wall(dm, 'z', -3.2, -2.8, 3.6, 2.8, [], wp2); wall(dm, 'z', 3.2, -2.8, 3.6, 2.8, [{a0: 1.0, a1: 2.0, y0: 0, y1: 2.2, open: true}], wp2);
  wall(dm, 'x', 3.7, -3.3, 3.3, 2.8, [], wp2);
  const dRug = e.add(new THREE.PlaneGeometry(3.6, 2.6), e.toon({map: P.tex(rugTex('#c8463c', '#f4ecdc', '#2f6fa8'))}), 0, 0.008, -0.2, dm, false); dRug.rotation.x = -Math.PI / 2;
  const tbl = group([TABLE[0] - DOMS[0], 0, TABLE[2] - DOMS[2]], dm);
  e.add(e.tbox(2.6, 0.06, 1.1, 1), e.texMat(P.planks(72), 2, 1, '#b07a4a'), 0, 0.69, 0, tbl);
  for (const [x, z] of [[-1.2, -0.45], [1.2, -0.45], [-1.2, 0.45], [1.2, 0.45]]) e.add(new THREE.CylinderGeometry(0.04, 0.03, 0.66, 8), M.woodDark, x, 0.33, z, tbl);
  const dLamp = group([-1.05, 0.72, -0.35], tbl);
  e.add(new THREE.CylinderGeometry(0.09, 0.11, 0.05, 14), T('#2f6fa8'), 0, 0.025, 0, dLamp);
  e.add(new THREE.CylinderGeometry(0.015, 0.015, 0.36, 6), M.dark, 0, 0.2, 0, dLamp);
  e.add(new THREE.CylinderGeometry(0.12, 0.2, 0.22, 16, 1, true), T('#fff0c8', {side: THREE.DoubleSide, emissive: '#ffcf70', emissiveIntensity: 0.5}), 0, 0.42, 0, dLamp);
  const dBulb = e.add(new THREE.SphereGeometry(0.05, 10, 8), M.lit, 0, 0.38, 0, dLamp, false);
  const lampPool = e.add(new THREE.CircleGeometry(0.6, 24), new THREE.MeshBasicMaterial({color: '#ffe0a0', transparent: true, opacity: 0.3, depthWrite: false, blending: THREE.AdditiveBlending}), -1.05, 0.725, -0.3, tbl, false);
  lampPool.rotation.x = -Math.PI / 2; lampPool.userData.ndSkip = true;
  const bowl = group([1.0, 0.72, -0.38], tbl);
  e.add(new THREE.SphereGeometry(0.16, 16, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), T('#e8584a', {side: THREE.DoubleSide}), 0, 0.15, 0, bowl);
  const pr = P.rng(8), pops: THREE.Mesh[] = [];
  for (let k = 0; k < 14; k++) pops.push(e.add(new THREE.IcosahedronGeometry(0.035, 0), M.white, (pr() - 0.5) * 0.2, 0.14 + pr() * 0.06, (pr() - 0.5) * 0.2, bowl, false));
  const dominoes: THREE.Group[] = DOMINO.map(([x, z, a]) => {
    const g = group([x - DOMS[0], 0.72, z - DOMS[2]], dm); g.rotation.y = -a;
    const m = e.add(e.tbox(0.022, 0.13, 0.065, 1), M.white, 0, 0.065, 0, g);
    m.geometry.translate(0.011, 0, 0); m.position.x = -0.011;
    for (const y of [0.035, 0.095]) for (const s of [-1, 1]) e.add(new THREE.SphereGeometry(0.008, 6, 4), M.black, s * 0.012, y, 0, g, false);
    return g;
  });
  const numG = group([NUMSIGN[0] - DOMS[0], 0.72, NUMSIGN[2] - DOMS[2]], dm);
  e.add(e.tbox(0.06, 0.02, 0.2, 1), M.dark, 0, 0.01, 0, numG);
  const numFlip = group([0, 0.03, 0], numG);
  const n2 = e.add(new THREE.PlaneGeometry(0.3, 0.22), e.toon({map: P.tex(numCard('2'))}), 0, 0.12, 0.003, numFlip, false);
  const n4 = e.add(new THREE.PlaneGeometry(0.3, 0.22), e.toon({map: P.tex(numCard('4'))}), 0, 0.12, -0.003, numFlip, false); n4.rotation.y = Math.PI;
  void n2;
  const shelf = group([1.9, 0, -2.55], dm);
  e.add(new THREE.BoxGeometry(1.6, 2.0, 0.4), [M.woodDark, M.woodDark, M.woodDark, M.woodDark, e.toon({map: P.tex(shelfBooks(3))}), M.woodDark], 0, 1.0, 0, shelf);
  e.add(new THREE.SphereGeometry(0.12, 12, 8), T('#5fb3d9'), -0.4, 2.12, 0, shelf); e.add(new THREE.ConeGeometry(0.1, 0.3, 8), T('#5aa86a'), 0.4, 2.15, 0, shelf);
  const sofa = group([-2.2, 0, 1.7], dm); sofa.rotation.y = 0.5;
  e.add(e.tbox(1.8, 0.45, 0.8, 1), T('#5a8ac8'), 0, 0.3, 0, sofa); e.add(e.tbox(1.8, 0.5, 0.2, 1), T('#4a7ab8'), 0, 0.7, -0.35, sofa);
  for (const x of [-0.95, 0.95]) e.add(e.tbox(0.2, 0.6, 0.8, 1), T('#4a7ab8'), x, 0.4, 0, sofa);
  const curtains: THREE.Mesh[] = [];
  for (const x of [-2.15, -0.25]) { const cg = new THREE.PlaneGeometry(0.5, 1.7, 6, 8); const c = e.add(cg, T('#f2b33d', {side: THREE.DoubleSide}), x, 1.65, -2.65, dm, false); c.userData.base = Float32Array.from(cg.attributes.position.array as Float32Array); curtains.push(c); }
  const pend = group([-2.6, 2.1, -2.68], dm);
  e.add(e.tbox(0.3, 0.6, 0.12, 1), M.woodDark, 0, 0, 0, pend); e.add(new THREE.CylinderGeometry(0.1, 0.1, 0.02, 16), M.white, 0, 0.15, 0.07, pend, false).rotation.x = Math.PI / 2;
  const pendulum = group([0, -0.05, 0.08], pend); e.add(new THREE.BoxGeometry(0.01, 0.35, 0.01), M.gold, 0, -0.17, 0, pendulum, false); e.add(new THREE.CylinderGeometry(0.05, 0.05, 0.015, 12), M.gold, 0, -0.35, 0, pendulum, false).rotation.x = Math.PI / 2;
  const dOut = group([0, -0.5, -12], dm);
  for (let i = 0; i < 6; i++) facade(dOut, -10 + i * 4, -2 - (i % 2) * 4, 3.4, 6 + (i % 3) * 2, bm[i % 3], 3, i + 2);

  return {
    sets, hexMats, cups, fanBlades, notes, handM, handH, bubbles, snow, snowSeed, towerLight, sashLo,
    phone, screen, screenMats, redMat, phoneGlow, hero, stack, pour, wrapper, ticks, folders, bigFolder, parcel, drops, steam, stars, shoes, spot, spotPool, motes,
    ring, wiper, wipeMats,
    barFill, btn, seaScr,
    roadLights, lampOn, lampOff, chips, cpu, flag, flagCloth, parcels, faxBody, faxKeys, handset, doc, docL, docR, stamps, pixels, tinyChip, chipGlow, chipLegs,
    rowHead, rowHandle, rowPad, micHead, camBody, msgBody, msgTail, iconMat, iconRed,
    dominoes, numFlip, dBulb, lampPool, pops, curtains, pendulum,
  };
}
export type World = ReturnType<typeof buildWorld>;
