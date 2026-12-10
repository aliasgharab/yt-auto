// World for "rolldown": a Boston corner store (counter, lottery terminal, ticket printer, the state's teller
// window, a brick street through the glass door), a snowy dorm room, the state lottery office with the prize
// vault under it (the "You see," x-ray dive goes down through the STATE CUT drawer), and a bakery at closing.
// Every set is its own room at its own place in one three.js scene; walls and ceilings cast no shadows, so the
// key light reaches inside. Store: counter along x at z ~ -0.9, back wall at z = -3.2, camera side is +z.
import * as THREE from 'three';
import {ToonEngine} from '../../toon/engine';
import * as P from '../../toon/paint';
import {V3} from '../../toon/motion';

export const STORE: V3 = [0, 0, 0];
export const DORM: V3 = [-150, 0, -40];
export const OFFICE: V3 = [150, 0, -40];
/** the prize vault under the lottery office: its floor height */
export const VAULT_Y = -8;
export const BAKERY: V3 = [0, 0, -150];
/** the drawer/shaft the "You see," dive goes down (office coordinates, absolute) */
export const SHAFT: V3 = [OFFICE[0] + 0.3, 0, OFFICE[2] - 0.35];
export const SHAFT_R = 0.3;
/** prize tower spots in the vault (absolute) */
export const SACK: V3 = [OFFICE[0] - 0.7, VAULT_Y + 4.65, OFFICE[2] - 2.5];
export const TRAYS: V3[] = [[OFFICE[0] + 1.4, VAULT_Y + 3.0, OFFICE[2] - 2.4], [OFFICE[0] + 2.7, VAULT_Y + 2.0, OFFICE[2] - 2.3], [OFFICE[0] + 4.0, VAULT_Y + 1.0, OFFICE[2] - 2.2]];
export const SLOTS: V3 = [OFFICE[0] - 3.2, VAULT_Y + 4.7, OFFICE[2] - 3.75];
/** store props (absolute = local, the store sits at the origin) */
export const COUNTER_TOP = 0.75;
export const PRINTER: V3 = [-0.35, COUNTER_TOP, -0.9];
export const TERMINAL: V3 = [-1.0, COUNTER_TOP, -0.95];
export const BOWL: V3 = [0.55, COUNTER_TOP, -0.85];
export const POSTER: V3 = [-1.0, 2.45, -3.08];
export const CALENDAR: V3 = [-2.45, 2.5, -3.06];
export const CHECKS: V3 = [-2.3, COUNTER_TOP, -0.9];
export const BOXES: V3 = [2.25, 0, -2.35];
export const PILE: V3 = [0.0, 0, -1.6];
export const PAPER: V3 = [-2.2, 0, 0.35];                 // the A-frame newspaper board (hook text)
/** dorm desk + scale, bakery plates (absolute) */
export const DESK: V3 = [DORM[0] + 0.3, 0.75, DORM[2] - 2.1];
export const SCALE: V3 = [DORM[0] + 0.15, 0.75, DORM[2] - 2.0];
export const PLATES: V3[] = [-1.4, -0.4, 0.6].map((x) => [BAKERY[0] + x, 0.92, BAKERY[2] - 0.62] as V3);
/** Errata's accent red: ONLY the hand-drawn ring on the trick object uses it */
export const ACCENT = '#FF2A2A';

type TFn = (c: string, extra?: THREE.MeshToonMaterialParameters) => THREE.MeshToonMaterial;
type Hole = {a0: number; a1: number; y0: number; y1: number; open?: boolean};   // open: a teller hatch, no glass or mullions

// ---------- painted textures for this Short ----------
const checker = (a: string, b: string, n = 8) => { const [c, g] = P.canvas(256, 256), s = 256 / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { g.fillStyle = (i + j) % 2 ? a : b; g.fillRect(i * s, j * s, s, s); } g.strokeStyle = 'rgba(0,0,0,.18)'; g.lineWidth = 2; for (let i = 0; i <= n; i++) { g.beginPath(); g.moveTo(i * s, 0); g.lineTo(i * s, 256); g.moveTo(0, i * s); g.lineTo(256, i * s); g.stroke(); } return c; };
function ticketTex(win = false) {
  const [c, g] = P.canvas(128, 192);
  g.fillStyle = win ? '#ffd84a' : '#fff8e6'; g.fillRect(0, 0, 128, 192);
  g.fillStyle = win ? '#f08a24' : '#f19ab8'; g.fillRect(0, 0, 128, 40);
  g.fillStyle = '#2a2030'; g.font = '26px "Lilita One"'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(win ? 'WIN!' : 'CASH', 64, 21);
  for (let k = 0; k < 5; k++) { g.fillStyle = '#6a6a7a'; g.fillRect(18, 58 + k * 24, 92, 8); }
  g.strokeStyle = '#2a2030'; g.lineWidth = 6; g.strokeRect(3, 3, 122, 186);
  return c;
}
function newspaper() {
  const [c, g] = P.canvas(768, 960);
  g.fillStyle = '#f3efe4'; g.fillRect(0, 0, 768, 960);
  g.fillStyle = '#2a2030'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = '70px "Lilita One"'; g.fillText('CITY DAILY', 384, 70); g.fillRect(40, 118, 688, 8);
  const fit = (t: string, y: number, max: number) => { let s = max; g.font = `${s}px "Lilita One"`; while (g.measureText(t).width > 700 && s > 20) { s -= 4; g.font = `${s}px "Lilita One"`; } g.fillText(t, 384, y); };
  g.fillStyle = '#1f5f9a'; fit('$2 TICKETS,', 240, 170);
  g.fillStyle = '#2a2030'; fit('BEATEN BY MATH', 420, 150);
  g.fillRect(40, 512, 688, 6);
  g.font = '44px "Lilita One"'; g.fillStyle = '#5a5068'; g.fillText('STATE KEEPS SELLING', 384, 566);
  g.fillStyle = '#d8d2c4'; g.fillRect(60, 610, 300, 300);
  g.save(); g.translate(210, 760); g.fillStyle = '#fff8e6'; g.strokeStyle = '#2a2030'; g.lineWidth = 8; for (let k = 0; k < 4; k++) { g.save(); g.rotate(-0.3 + k * 0.2); g.fillRect(-50, -80, 100, 160); g.strokeRect(-50, -80, 100, 160); g.restore(); } g.restore();
  for (let k = 0; k < 9; k++) { g.fillStyle = '#9a94a4'; g.fillRect(400, 630 + k * 30, 300, 12); }
  return c;
}
function chalk(lines: [string, number, number, number][], w = 1024, h = 768, bg = '#2f4a3e') {
  const [c, g] = P.canvas(w, h);
  g.fillStyle = bg; g.fillRect(0, 0, w, h);
  const r = P.rng(w + h); for (let i = 0; i < 40; i++) { g.fillStyle = 'rgba(255,255,255,.04)'; g.beginPath(); g.ellipse(r() * w, r() * h, 30 + r() * 80, 20 + r() * 40, r() * 3, 0, 7); g.fill(); }
  g.textAlign = 'center'; g.textBaseline = 'middle';
  for (const [t, y, s, rot] of lines) { g.save(); g.translate(w / 2, y); g.rotate(rot); g.font = `${s}px "Lilita One"`; g.fillStyle = 'rgba(250,248,236,.92)'; g.fillText(t, 0, 0); g.restore(); }
  g.strokeStyle = '#6b4a2a'; g.lineWidth = 26; g.strokeRect(13, 13, w - 26, h - 26);
  return c;
}
function shelfTex(seed: number, cols: string[], rows = 4) {
  const [c, g] = P.canvas(512, 256), r = P.rng(seed);
  g.fillStyle = '#5a4a3c'; g.fillRect(0, 0, 512, 256);
  for (let row = 0; row < rows; row++) {
    const y0 = row * (256 / rows); g.fillStyle = '#d9cfc0'; g.fillRect(0, y0 + 256 / rows - 8, 512, 8);
    for (let x = 4; x < 508;) { const w = 18 + r() * 20; g.fillStyle = cols[Math.floor(r() * cols.length)]; g.fillRect(x, y0 + 10 + r() * 8, w - 3, 256 / rows - 26); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(x + 3, y0 + 16, w - 9, 6); x += w; }
  }
  return c;
}
function scratchTex() {
  const [c, g] = P.canvas(1024, 256), cols = ['#f2b33d', '#5fb3d9', '#8cc63f', '#b89cff', '#f08a24', '#4fc0a8', '#f19ab8', '#ffd84a'];
  g.fillStyle = '#c9ced6'; g.fillRect(0, 0, 1024, 256);
  for (let i = 0; i < 8; i++) {
    const x = 8 + i * 127; g.fillStyle = '#3a3a48'; g.fillRect(x, 6, 118, 244);
    g.fillStyle = cols[i]; g.fillRect(x + 8, 18, 102, 190); g.fillStyle = '#fffbe8'; g.fillRect(x + 18, 70, 82, 60);
    g.fillStyle = '#2a2030'; g.font = '34px "Lilita One"'; g.textAlign = 'center'; g.fillText(['$1', '$2', '$5', '$2', '$10', '$1', '$3', '$5'][i], x + 59, 112);
    g.fillStyle = '#9aa2ac'; g.fillRect(x + 20, 218, 78, 10);
  }
  return c;
}
function calendarTex(month: string) {
  const [c, g] = P.canvas(384, 512);
  g.fillStyle = '#fbf7ee'; g.fillRect(0, 0, 384, 512); g.fillStyle = '#2f6fa8'; g.fillRect(0, 0, 384, 130);
  g.fillStyle = '#ffffff'; g.font = '84px "Lilita One"'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(month, 192, 70);
  g.fillStyle = '#9a94a4'; for (let r = 0; r < 5; r++) for (let k = 0; k < 7; k++) g.fillRect(18 + k * 51, 160 + r * 68, 40, 50);
  return c;
}
function fishTex() { return P.sign('LIMIT: NONE', {w: 512, h: 512, bg: '#fff07a', fg: '#2a2030', border: '', sub: '~ mgmt', aged: false}); }

export function buildWorld(e: ToonEngine) {
  const T: TFn = (c, extra = {}) => e.toon({color: c, ...extra});
  const S = e.scene;
  const M = {
    trim: T('#f4ecd8'), trimDark: T('#3c3346'), dark: T('#2f2c38'), metal: T('#a9b8c2'), wood: e.texMat(P.planks(9), 1, 1), woodDark: e.texMat(P.planks(19), 1, 1, '#a07a5a'),
    glass: new THREE.MeshToonMaterial({gradientMap: e.grad, color: '#cfeaf6', transparent: true, opacity: 0.22, depthWrite: false}),
    lit: T('#ffe2a0', {emissive: '#ffb84a', emissiveIntensity: 1}), white: T('#fbf8f0'), paper: T('#f6f0dc'),
    gold: T('#f0b93a', {emissive: '#7a4a00', emissiveIntensity: 0.35}), brick: e.texMat(P.brick(1), 1, 1), brick2: e.texMat(P.brick(2, 18, 30, 52), 1, 1),
    walk: e.texMat(P.sidewalk(7), 1, 1), road: e.texMat(P.asphalt(8), 20, 4),
  };
  const signTex = (text: string, o: Parameters<typeof P.sign>[1]) => e.toon({map: P.tex(P.sign(text, o)), side: THREE.DoubleSide});
  /** a sign board: frame + painted face, text auto-fitted (TOON.md WORLD: in-world signs) */
  const signBoard = (parent: THREE.Object3D, text: string, x: number, y: number, z: number, w: number, h: number, o: Parameters<typeof P.sign>[1] = {}, frame: THREE.Material = M.trimDark) => {
    const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g);
    e.add(e.tbox(w + 0.08, h + 0.08, 0.06, 1), frame, 0, 0, 0, g, false);
    const face = e.add(new THREE.PlaneGeometry(w, h), e.toon({map: P.tex(P.sign(text, {w: Math.max(256, Math.round(256 * w / h / 2) * 2), h: 256, ...o}))}), 0, 0, 0.035, g, false);
    return {g, face};
  };
  const group = (at: V3, parent: THREE.Object3D = S) => { const g = new THREE.Group(); g.position.set(...at); parent.add(g); return g; };
  /** a wall along x (at z) or along z (at x), built in strips around its holes; trims and glass in the holes */
  const wall = (parent: THREE.Object3D, along: 'x' | 'z', at: number, a0: number, a1: number, h: number, holes: Hole[], mat: THREE.Material, glass = true, thick = 0.2) => {
    const box = (xa: number, xb: number, ya: number, yb: number) => {
      if (xb - xa < 0.01 || yb - ya < 0.01) return;
      if (along === 'x') e.add(e.tbox(xb - xa, yb - ya, thick, 2), mat, (xa + xb) / 2, (ya + yb) / 2, at, parent, false);
      else e.add(e.tbox(thick, yb - ya, xb - xa, 2), mat, at, (ya + yb) / 2, (xa + xb) / 2, parent, false);
    };
    let cur = a0;
    for (const o of [...holes].sort((p, q) => p.a0 - q.a0)) {
      box(cur, o.a0, 0, h); box(o.a0, o.a1, 0, o.y0); box(o.a0, o.a1, o.y1, h); cur = o.a1;
      // trim + mullion + sill
      const cx = (o.a0 + o.a1) / 2, cy = (o.y0 + o.y1) / 2, w = o.a1 - o.a0, hh = o.y1 - o.y0;
      const put = (gw: THREE.BufferGeometry, m: THREE.Material, u: number, y: number, off: number) => along === 'x' ? e.add(gw, m, u, y, at + off, parent, false) : e.add(gw, m, at + off, y, u, parent, false);
      const bx = (w2: number, h2: number, d2: number) => along === 'x' ? e.tbox(w2, h2, d2, 1) : e.tbox(d2, h2, w2, 1);
      put(bx(w + 0.16, 0.08, thick + 0.06), M.trim, cx, o.y1 + 0.04, 0); if (o.y0 > 0.05) put(bx(w + 0.24, 0.07, thick + 0.16), M.trim, cx, o.y0 - 0.035, 0);
      put(bx(0.08, hh, thick + 0.06), M.trim, o.a0 - 0.04, cy, 0); put(bx(0.08, hh, thick + 0.06), M.trim, o.a1 + 0.04, cy, 0);
      if (glass && !o.open && o.y0 > 0.05) {
        put(bx(0.05, hh, 0.06), M.trim, cx, cy, 0); put(bx(w, 0.05, 0.06), M.trim, cx, o.y0 + hh * 0.62, 0);
        const pane = put(new THREE.PlaneGeometry(w, hh), M.glass, cx, cy, 0); if (along === 'z') pane.rotation.y = Math.PI / 2; pane.userData.ndSkip = true;
      }
    }
    box(cur, a1, 0, h);
  };
  /** a simple room: floor, ceiling, four walls (holes per wall), in the group's local frame */
  const room = (g: THREE.Object3D, x0: number, x1: number, z0: number, z1: number, h: number, wallMat: THREE.Material, floorMat: THREE.Material, ceilMat: THREE.Material,
    holes: {back?: Hole[]; left?: Hole[]; right?: Hole[]; front?: Hole[]} = {}, floor = true) => {
    if (floor) e.add(e.tbox(x1 - x0, 0.1, z1 - z0, 2), floorMat, (x0 + x1) / 2, -0.05, (z0 + z1) / 2, g, false);
    e.add(e.tbox(x1 - x0 + 0.4, 0.12, z1 - z0 + 0.4, 2), ceilMat, (x0 + x1) / 2, h + 0.06, (z0 + z1) / 2, g, false);
    wall(g, 'x', z0 - 0.1, x0 - 0.2, x1 + 0.2, h, holes.back ?? [], wallMat);
    wall(g, 'x', z1 + 0.1, x0 - 0.2, x1 + 0.2, h, holes.front ?? [], wallMat);
    wall(g, 'z', x0 - 0.1, z0, z1, h, holes.left ?? [], wallMat);
    wall(g, 'z', x1 + 0.1, z0, z1, h, holes.right ?? [], wallMat);
    // skirting + crown
    for (const [w, d, x, z] of [[x1 - x0, 0.06, (x0 + x1) / 2, z0 + 0.03], [0.06, z1 - z0, x0 + 0.03, (z0 + z1) / 2], [0.06, z1 - z0, x1 - 0.03, (z0 + z1) / 2]] as [number, number, number, number][]) {
      e.add(e.tbox(w, 0.16, d, 1), M.trimDark, x, 0.08, z, g, false); e.add(e.tbox(w, 0.1, d, 1), M.trim, x, h - 0.05, z, g, false);
    }
  };
  /** a facade (for the views out of windows): body, cornice, rows of windows */
  const facade = (parent: THREE.Object3D, x: number, z: number, w: number, h: number, mat: THREE.Material, floors: number, lit = 0, ry = 0) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; parent.add(g);
    e.add(e.tbox(w, h, 3, 2), mat, 0, h / 2, -1.5, g, false);
    e.add(e.tbox(w + 0.4, 0.4, 3.4, 1), M.trim, 0, h + 0.2, -1.4, g, false);
    const cols = Math.max(1, Math.floor(w / 2));
    for (let f = 0; f < floors; f++) for (let i = 0; i < cols; i++) {
      const wx = -w / 2 + (i + 0.5) * (w / cols), wy = 1.4 + f * (h - 1.4) / floors + 0.6;
      e.add(e.tbox(1.1, 1.5, 0.1, 1), M.trim, wx, wy, 0.02, g, false);
      e.add(new THREE.BoxGeometry(0.9, 1.3, 0.06), (i + f + lit) % 3 === 0 ? M.lit : T('#3a4a6a'), wx, wy, 0.06, g, false);
    }
    return g;
  };

  // =====================================================================================
  // CORNER STORE (origin)
  // =====================================================================================
  const st = group(STORE);
  const tile = e.texMat(checker('#e9e2d2', '#7fb7a8', 8), 6, 6);
  const plasterS = e.texMat(P.plaster(61, 48, 84), 2, 2);
  room(st, -4.6, 4.6, -3.2, 6, 3.4, plasterS, tile, T('#f3efe6'),
    {back: [{a0: -4.3, a1: -3.0, y0: 0.85, y1: 1.75, open: true},   // the STATE LOTTERY hatch: its mullion cut through the official's face (QA)
{a0: 2.9, a1: 3.8, y0: 0, y1: 2.4}, {a0: 3.95, a1: 4.45, y0: 1.0, y1: 2.2}]});
  // wainscot (lower wall panels) on the back wall
  e.add(e.tbox(9.2, 0.95, 0.04, 2), e.texMat(P.planks(62), 3, 1, '#8fc4b4'), 0, 0.5, -3.07, st, false);
  // ceiling: fluorescent panels, a slow ceiling fan, LOTTO pennants (foreground parallax)
  for (const [x, z] of [[-2, 0], [1.5, 0], [-2, 3], [1.5, 3]]) e.add(new THREE.BoxGeometry(1.2, 0.05, 0.4), T('#ffffff', {emissive: '#fff4dc', emissiveIntensity: 0.9}), x, 3.36, z, st, false);
  const fan = group([0.4, 3.05, 1.6], st);
  e.add(new THREE.CylinderGeometry(0.02, 0.02, 0.35, 6), M.dark, 0, 0.17, 0, fan, false);
  const fanBlades = group([0, 0, 0], fan);
  e.add(new THREE.CylinderGeometry(0.12, 0.12, 0.1, 12), M.dark, 0, 0, 0, fanBlades, false);
  for (let k = 0; k < 4; k++) { const b = e.add(new THREE.BoxGeometry(0.7, 0.02, 0.16), M.woodDark, 0, 0, 0, fanBlades, false); b.rotation.y = (k * Math.PI) / 2; b.translateX(0.4); }
  const pennants: THREE.Mesh[] = [];
  const pcols = ['#f2b33d', '#2f8f9a', '#b89cff', '#8cc63f', '#f08a24', '#5fb3d9'];
  for (const zz of [0.9, 2.6]) {
    e.wire([-4.5, 2.95, zz], [4.5, 2.95, zz], 0.25, 0.008, M.dark, st);
    for (let i = 0; i < 16; i++) {
      const x = -4.2 + i * 0.56, sag = 0.25 * 4 * ((x + 4.5) / 9) * (1 - (x + 4.5) / 9);
      const pg = new THREE.ConeGeometry(0.13, 0.32, 3); pg.rotateZ(Math.PI); pg.translate(0, -0.16, 0);
      const pm = e.add(pg, T(pcols[i % 6], {side: THREE.DoubleSide}), x, 2.95 - sag, zz, st, false); pm.scale.set(1, 1, 0.15); pennants.push(pm);
    }
  }
  // the counter: wood front, dark top, sticker strip
  e.add(e.tbox(4.2, 0.7, 0.66, 2), e.texMat(P.planks(63), 2, 1, '#c98a5a'), -0.7, 0.35, -0.9, st);
  e.add(e.tbox(4.36, 0.06, 0.78, 1), T('#3d3a48'), -0.7, 0.72, -0.9, st);
  signBoard(st, 'LOTTERY SOLD HERE', -0.7, 0.42, -0.555, 2.4, 0.3, {bg: '#ffe9a8', fg: '#1f5f9a', border: '', aged: false});
  // lottery terminal (slanted screen) and the ticket printer (the sticky note: LIMIT: NONE)
  const term = group(TERMINAL, st);
  e.add(e.tbox(0.4, 0.12, 0.32, 1), M.dark, 0, 0.06, 0, term);
  const scr = e.add(e.tbox(0.36, 0.26, 0.05, 1), M.dark, 0, 0.27, -0.08, term); scr.rotation.x = -0.35;
  const scrFace = e.add(new THREE.PlaneGeometry(0.31, 0.21), e.toon({map: P.tex(P.sign('$2 ✓', {w: 384, h: 256, bg: '#173a2a', fg: '#7fffb0', border: '', aged: false})), emissive: '#2a7a4a', emissiveIntensity: 0.5}), 0, 0.27, -0.05, term, false);
  scrFace.rotation.x = -0.35;
  const printer = group(PRINTER, st);
  const prBody = group([0, 0, 0], printer);
  e.add(e.tbox(0.34, 0.2, 0.3, 1), T('#e8e4dc'), 0, 0.1, 0, prBody);
  e.add(e.tbox(0.36, 0.05, 0.32, 1), T('#4a4a58'), 0, 0.215, 0, prBody);
  e.add(new THREE.BoxGeometry(0.22, 0.015, 0.02), T('#111'), 0, 0.175, 0.155, prBody, false);
  const prLed = e.add(new THREE.SphereGeometry(0.014, 8, 6), T('#9be36a', {emissive: '#5ac83a', emissiveIntensity: 1}), 0.13, 0.13, 0.155, prBody, false);
  const note = e.add(new THREE.PlaneGeometry(0.15, 0.15), e.toon({map: P.tex(fishTex()), side: THREE.DoubleSide}), -0.08, 0.09, 0.152, prBody, false); note.rotation.z = 0.12;
  const headband = e.add(new THREE.TorusGeometry(0.2, 0.025, 8, 24), T('#2fb3a0'), 0, 0.2, 0, prBody, false); headband.rotation.x = Math.PI / 2; headband.scale.set(1.0, 0.85, 1);
  const bandTail = e.add(new THREE.BoxGeometry(0.03, 0.12, 0.04), T('#2fb3a0'), 0.2, 0.16, -0.05, prBody, false); bandTail.rotation.z = 0.5;
  // goldfish bowl (the goldfish wears a tiny tie)
  const bowl = group(BOWL, st);
  const bowlGlass = e.add(new THREE.SphereGeometry(0.17, 20, 14), M.glass, 0, 0.17, 0, bowl, false); bowlGlass.userData.ndSkip = true;
  const water = e.add(new THREE.SphereGeometry(0.155, 20, 14, 0, Math.PI * 2, Math.PI * 0.32, Math.PI * 0.68), new THREE.MeshToonMaterial({gradientMap: e.grad, color: '#8fd3f0', transparent: true, opacity: 0.45}), 0, 0.17, 0, bowl, false);
  water.userData.ndSkip = true;
  e.add(new THREE.TorusGeometry(0.1, 0.012, 6, 20), M.glass, 0, 0.335, 0, bowl, false).rotation.x = Math.PI / 2;
  const fish = group([0, 0.15, 0], bowl);
  const fb = e.add(new THREE.SphereGeometry(0.045, 12, 10), T('#f28a2a'), 0, 0, 0, fish, false); fb.scale.set(1.4, 1, 0.7);
  const ft = e.add(new THREE.ConeGeometry(0.035, 0.06, 4), T('#f6a23a'), -0.075, 0, 0, fish, false); ft.rotation.z = Math.PI / 2;
  e.add(new THREE.SphereGeometry(0.009, 6, 6), T('#111'), 0.04, 0.015, 0.026, fish, false);
  e.add(new THREE.BoxGeometry(0.014, 0.04, 0.01), T('#2f4f9a'), 0.02, -0.03, 0.03, fish, false);
  e.add(new THREE.BoxGeometry(0.026, 0.012, 0.01), T('#2f4f9a'), 0.02, -0.008, 0.03, fish, false);
  // register
  const reg = group([1.15, COUNTER_TOP, -0.95], st);
  e.add(e.tbox(0.38, 0.16, 0.34, 1), T('#5a6a8a'), 0, 0.08, 0, reg);
  const rtop = e.add(e.tbox(0.34, 0.12, 0.2, 1), T('#5a6a8a'), 0, 0.22, -0.06, reg); rtop.rotation.x = -0.3;
  e.add(new THREE.BoxGeometry(0.2, 0.06, 0.02), T('#9be36a', {emissive: '#3a8a2a', emissiveIntensity: 0.6}), 0, 0.3, -0.03, reg, false);
  // the A-frame newspaper board in front of the counter: the hook text, readable on frame 0
  const paperG = group(PAPER, st); paperG.rotation.y = 0.22;
  const npTex = e.toon({map: P.tex(newspaper())});
  for (const s of [1, -1]) {
    const leaf = group([0, 0, 0], paperG); leaf.rotation.x = s * 0.16; if (s < 0) leaf.rotation.y = Math.PI;
    e.add(e.tbox(0.86, 1.08, 0.04, 1), M.trimDark, 0, 0.56, 0.09, leaf);
    e.add(new THREE.PlaneGeometry(0.78, 0.98), npTex, 0, 0.57, 0.115, leaf, false);
  }
  // the state's teller window in the back wall: STATE LOTTERY booth with the official's cash desk
  signBoard(st, 'STATE LOTTERY', -3.65, 2.02, -3.04, 1.4, 0.32, {bg: '#24324f', fg: '#f4e3b5', border: '#f4e3b5', aged: false});
  const booth = group([-3.65, 0, -4.0], st);
  e.add(e.tbox(2.0, 0.1, 1.8, 1), M.woodDark, 0, -0.05, 0, booth, false);
  e.add(e.tbox(2.0, 2.4, 0.1, 1), e.texMat(P.planks(64), 1, 1, '#b08a6a'), 0, 1.2, -0.85, booth, false);
  for (const s of [-1, 1]) e.add(e.tbox(0.1, 2.4, 1.8, 1), e.texMat(P.planks(65), 1, 1, '#b08a6a'), s * 1.0, 1.2, 0, booth, false);
  e.add(e.tbox(2.0, 0.1, 1.8, 1), T('#e8e0d0'), 0, 2.4, 0, booth, false);
  e.add(e.tbox(1.3, 0.06, 0.5, 1), M.wood, 0, 0.84, 0.55, booth);                 // the sill/desk under the window
  e.add(new THREE.SphereGeometry(0.1, 10, 8), M.lit, 0.4, 2.1, -0.2, booth, false);
  const boothCash = group([-0.25, 0.87, 0.55], booth);
  for (let k = 0; k < 6; k++) e.add(new THREE.BoxGeometry(0.22, 0.02, 0.1), T(k % 2 ? '#7cc47a' : '#9ad898'), 0, k * 0.021, 0, boothCash, false);
  const boothBill = e.add(new THREE.BoxGeometry(0.22, 0.008, 0.1), T('#9ad898'), 0, 0.14, 0, boothCash, false);
  // poster CASH WINFALL $2 above the terminal (lights up on "Cash"), scratch-card dispensers, cigarettes, snacks
  const poster = signBoard(st, 'CASH WINFALL $2', POSTER[0], POSTER[1], POSTER[2], 1.7, 0.85, {bg: '#1f5f9a', fg: '#ffe14d', border: '#ffe14d', sub: 'ROLL-DOWN WEEKS!', aged: false, glow: '#ffb84a'});
  const posterMat = poster.face.material as THREE.MeshToonMaterial; posterMat.emissive = new THREE.Color('#1f3f6a'); posterMat.emissiveIntensity = 0;
  const bulbs: THREE.Mesh[] = [];
  for (let i = 0; i < 18; i++) {
    const t = i / 18, per = 2 * (1.78 + 0.93), d = t * per;
    const [bx, by] = d < 1.78 ? [-0.89 + d, 0.465] : d < 2.71 ? [0.89, 0.465 - (d - 1.78)] : d < 4.49 ? [0.89 - (d - 2.71), -0.465] : [-0.89, -0.465 + (d - 4.49)];
    bulbs.push(e.add(new THREE.SphereGeometry(0.03, 8, 6), T('#7a6a4a'), bx, by, 0.05, poster.g, false));
  }
  e.add(new THREE.PlaneGeometry(2.5, 0.72), e.toon({map: P.tex(scratchTex())}), -1.5, 1.45, -3.08, st, false);
  e.add(e.tbox(2.6, 0.05, 0.12, 1), M.trimDark, -1.5, 1.08, -3.04, st, false);
  e.add(new THREE.PlaneGeometry(1.6, 0.9), e.toon({map: P.tex(shelfTex(66, ['#e8e4dc', '#f2b33d', '#5fb3d9', '#c84a3a', '#2f8f83', '#f4ecd8'], 4))}), 0.8, 1.85, -3.08, st, false);
  const snack = group([0.75, 0, -2.85], st);
  e.add(e.tbox(1.6, 1.05, 0.4, 1), M.trimDark, 0, 0.52, 0, snack);
  e.add(new THREE.PlaneGeometry(1.5, 0.95), e.toon({map: P.tex(shelfTex(67, ['#f08a24', '#ffd84a', '#8cc63f', '#b89cff', '#5fb3d9', '#e86aa0'], 3))}), 0, 0.55, 0.205, snack, false);
  const snackBags: THREE.Mesh[] = [];
  const bagCols = ['#f08a24', '#ffd84a', '#8cc63f', '#b89cff', '#5fb3d9', '#e86aa0'];
  for (let i = 0; i < 8; i++) { const b = e.add(new THREE.BoxGeometry(0.16, 0.22, 0.06), T(bagCols[i % 6]), -0.6 + i * 0.17, 1.17, 0.05, snack, false); b.userData.base = b.position.clone(); snackBags.push(b); }
  // calendar on the back wall (pages fly off on "again and again, for years")
  const cal = group(CALENDAR, st);
  e.add(e.tbox(0.6, 0.8, 0.03, 1), M.trimDark, 0, 0, 0, cal, false);
  const months = ['DEC', 'NOV', 'OCT', 'SEP', 'AUG', 'JUL', 'JUN', 'MAY', 'APR', 'MAR', 'FEB', 'JAN'];
  const calPages = months.map((m, i) => { const p = e.add(new THREE.PlaneGeometry(0.54, 0.72), e.toon({map: P.tex(calendarTex(m)), side: THREE.DoubleSide}), 0, 0, 0.02 + i * 0.002, cal, false); return p; });
  // ticket box tower (line 8): 2x2 columns of cartons, 9 layers to the ceiling
  const boxMat = e.texMat((() => { const [c, g] = P.canvas(256, 256); g.fillStyle = '#c9a070'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#a07a4a'; g.fillRect(0, 118, 256, 20); g.fillStyle = '#2a2030'; g.font = '44px "Lilita One"'; g.textAlign = 'center'; g.fillText('TICKETS', 128, 80); g.font = '30px "Lilita One"'; g.fillText('x 10,000', 128, 200); return c; })(), 1, 1);
  const boxes: THREE.Mesh[] = [];
  for (let l = 0; l < 9; l++) for (let k = 0; k < 4; k++) {
    const b = e.add(new THREE.BoxGeometry(0.5, 0.36, 0.48), boxMat, BOXES[0] + (k % 2 ? 0.26 : -0.26) + (l % 2 ? 0.03 : -0.02), 0.18 + l * 0.37, BOXES[2] + (k < 2 ? -0.25 : 0.25), st);
    b.userData.base = b.position.clone(); b.rotation.y = (k * 0.07 + l * 0.05) % 0.15 - 0.07; b.visible = false; boxes.push(b);
  }
  // prize cheques stack on the counter's left end
  const checkTex = e.toon({map: P.tex(P.sign('PAY: $$$ WINNER', {w: 640, h: 256, bg: '#f3fbef', fg: '#2f8a5a', border: '#2f8a5a', aged: false}))});
  const checks: THREE.Mesh[] = [];
  for (let i = 0; i < 14; i++) {
    const c = e.add(new THREE.BoxGeometry(0.66, 0.02, 0.3), [M.white, M.white, checkTex, M.white, M.white, M.white], CHECKS[0], CHECKS[1] + 0.012 + i * 0.024, CHECKS[2], st, false);
    c.rotation.y = ((i * 37) % 11 - 5) * 0.03; c.visible = false; checks.push(c);
  }
  // aisle racks near the lens (foreground parallax), gumball machine, trash bin full of losing tickets
  for (const [x, z0] of [[-3.55, 1.0], [3.6, 1.2]] as [number, number][]) {
    const r = group([x, 0, z0 + 1.2], st);
    e.add(e.tbox(0.5, 1.55, 2.4, 1), M.trimDark, 0, 0.78, 0, r);
    for (const s of [-1, 1]) { const f = e.add(new THREE.PlaneGeometry(2.3, 1.45), e.toon({map: P.tex(shelfTex(70 + x, bagCols, 4))}), s * 0.255, 0.8, 0, r, false); f.rotation.y = s * Math.PI / 2; }
  }
  const gum = group([-2.2, 0, 2.7], st);
  gum.scale.setScalar(0.7);   // its red cap sat at face height and read as a bar across a face in the L10 shot (QA, 2026-12-10)
  e.add(new THREE.CylinderGeometry(0.05, 0.12, 0.9, 10), T('#c84a3a'), 0, 0.45, 0, gum);
  const gg = e.add(new THREE.SphereGeometry(0.24, 16, 12), M.glass, 0, 1.12, 0, gum, false); gg.userData.ndSkip = true;
  for (let i = 0; i < 26; i++) { const a = i * 2.4, rr = 0.15 * Math.sqrt((i % 9) / 9); e.add(new THREE.SphereGeometry(0.035, 8, 6), T(pcols[i % 6]), Math.cos(a) * rr, 1.02 + Math.floor(i / 9) * 0.07, Math.sin(a) * rr, gum, false); }
  e.add(new THREE.CylinderGeometry(0.1, 0.1, 0.06, 12), T('#c84a3a'), 0, 1.38, 0, gum);
  const bin = group([0.1, 0, 0.75], st);
  e.add(new THREE.CylinderGeometry(0.2, 0.17, 0.55, 14, 1, true), T('#6a7a8a', {side: THREE.DoubleSide}), 0, 0.27, 0, bin);
  e.add(new THREE.CylinderGeometry(0.19, 0.19, 0.04, 14), T('#fff8e6'), 0, 0.48, 0, bin, false);
  // outside the glass door: sidewalk, road, brick facades, a lamp post, a bell over the door
  const out = group([0, 0, 0], st);
  e.add(e.tbox(30, 0.12, 4, 2), M.walk, 0, 0.0, -5.4, out, false);
  const rd = e.add(new THREE.PlaneGeometry(60, 8), M.road, 0, -0.04, -11.4, out, false); rd.rotation.x = -Math.PI / 2;
  for (let i = -3; i <= 3; i++) facade(out, i * 6.2, -16.5, 6, 7 + ((i * 5 + 9) % 4), [M.brick, M.brick2][(i + 3) % 2], 3, i);
  const post = group([3.3, 0, -5.3], out);
  e.add(new THREE.CylinderGeometry(0.06, 0.09, 3.6, 8), M.trimDark, 0, 1.8, 0, post);
  e.add(new THREE.SphereGeometry(0.2, 10, 8), M.lit, 0, 3.7, 0, post, false);
  const bell = group([3.35, 2.48, -3.05], st);
  e.add(new THREE.ConeGeometry(0.07, 0.1, 12, 1, true), T('#e8b83a', {side: THREE.DoubleSide}), 0, -0.07, 0, bell, false);
  e.add(new THREE.CylinderGeometry(0.008, 0.008, 0.06, 6), M.dark, 0, -0.01, 0, bell, false);
  const doorLeaf = group([2.9, 0, -3.1], st);
  e.add(e.tbox(0.06, 2.35, 0.06, 1), M.trimDark, 0.03, 1.18, 0, doorLeaf); e.add(e.tbox(0.06, 2.35, 0.06, 1), M.trimDark, 0.87, 1.18, 0, doorLeaf);
  e.add(e.tbox(0.9, 0.12, 0.06, 1), M.trimDark, 0.45, 0.06, 0, doorLeaf); e.add(e.tbox(0.9, 0.08, 0.06, 1), M.trimDark, 0.45, 2.33, 0, doorLeaf);
  const dg = e.add(new THREE.PlaneGeometry(0.8, 2.15), M.glass, 0.45, 1.2, 0, doorLeaf, false); dg.userData.ndSkip = true;
  e.add(new THREE.BoxGeometry(0.3, 0.04, 0.04), T('#c9ced6'), 0.6, 1.1, 0.05, doorLeaf, false);
  // the neon OPEN sign in the narrow window
  const neonG = group([4.2, 1.6, -3.0], st);
  const neonMat = T('#ff8a5a', {emissive: '#ff5a2a', emissiveIntensity: 1.2});
  e.add(new THREE.BoxGeometry(0.44, 0.24, 0.02), T('#1b1822'), 0, 0, -0.02, neonG, false);
  e.add(new THREE.PlaneGeometry(0.4, 0.2), e.toon({map: P.tex(P.sign('OPEN', {w: 384, h: 192, bg: '#1b1822', fg: '#ffb08a', border: '#5fd0f0', glow: '#ff7a4a', aged: false})), emissive: '#ff6a3a', emissiveIntensity: 0.6}), 0, 0, 0.0, neonG, false);
  void neonMat;

  // =====================================================================================
  // DORM ROOM (night)
  // =====================================================================================
  const dm = group(DORM);
  room(dm, -3.2, 3.2, -2.6, 4, 3.0, e.texMat(P.plaster(71, 215, 78), 2, 2), e.texMat(P.planks(72), 2, 2), T('#e8e4f0'), {back: [{a0: -0.7, a1: 0.9, y0: 1.05, y1: 2.35}]});
  // outside: brick campus, a dome, snow
  const dout = group([0, 0, 0], dm);
  e.add(new THREE.PlaneGeometry(60, 30), T('#e8eef8'), 0, 0, -18, dout, false).rotation.x = -Math.PI / 2;
  for (let i = -2; i <= 2; i++) facade(dout, i * 7.5, -12, 7, 8 + (i % 2) * 2, M.brick, 3, i + 1);
  const dome = group([3, 0, -28], dout);
  e.add(new THREE.CylinderGeometry(5, 5, 8, 24), T('#e8e2d6'), 0, 6, 0, dome, false);
  for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI - Math.PI; e.add(new THREE.CylinderGeometry(0.3, 0.3, 6, 8), T('#f4efe6'), Math.cos(a) * 5.6, 3, Math.sin(a) * -5.6 + 0.5, dome, false); }
  e.add(new THREE.SphereGeometry(5.2, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), T('#c9d2d8'), 0, 10, 0, dome, false);
  e.add(new THREE.CylinderGeometry(0.6, 0.8, 1.4, 12), T('#e8e2d6'), 0, 15.7, 0, dome, false);
  // bunk bed
  const bunk = group([-2.4, 0, -1.8], dm);
  for (const [x, z] of [[-0.7, -0.6], [0.7, -0.6], [-0.7, 0.6], [0.7, 0.6]]) e.add(e.tbox(0.08, 2.2, 0.08, 1), M.woodDark, x, 1.1, z, bunk);
  for (const [y, col] of [[0.45, '#5a7ad8'], [1.55, '#e86aa0']] as [number, string][]) {
    e.add(e.tbox(1.4, 0.08, 1.25, 1), M.woodDark, 0, y - 0.06, 0, bunk); e.add(e.tbox(1.3, 0.16, 1.15, 1), T(col), 0, y + 0.06, 0, bunk);
    e.add(e.tbox(0.4, 0.12, 0.9, 1), M.white, -0.4, y + 0.2, 0, bunk);
  }
  // the desk under the window: papers, a lamp with a moth, an envelope pile, the balance scale
  const desk = group([DESK[0] - DORM[0], 0, DESK[2] - DORM[2]], dm);
  e.add(e.tbox(1.9, 0.06, 0.75, 1), M.wood, 0, 0.72, 0, desk);
  for (const s of [-1, 1]) e.add(e.tbox(0.06, 0.7, 0.7, 1), M.wood, s * 0.9, 0.35, 0, desk);
  const papers: THREE.Mesh[] = [];
  for (let i = 0; i < 8; i++) { const p = e.add(new THREE.PlaneGeometry(0.21, 0.29), M.paper, -0.7 + (i % 4) * 0.2, 0.76 + i * 0.002, -0.2 + Math.floor(i / 4) * 0.25, desk, false); p.rotation.x = -Math.PI / 2; p.rotation.z = (i * 0.7) % 1 - 0.5; }
  const lampD = group([0.75, 0.75, -0.15], desk);
  e.add(new THREE.CylinderGeometry(0.08, 0.1, 0.04, 12), M.dark, 0, 0.02, 0, lampD);
  const arm = e.add(new THREE.CylinderGeometry(0.015, 0.015, 0.45, 6), M.dark, 0, 0.24, 0, lampD); arm.rotation.z = 0.25;
  const shade = e.add(new THREE.ConeGeometry(0.12, 0.16, 14, 1, true), T('#2fb3a0', {side: THREE.DoubleSide}), -0.08, 0.48, 0.02, lampD); shade.rotation.z = 0.5;
  e.add(new THREE.SphereGeometry(0.05, 10, 8), M.lit, -0.1, 0.43, 0.02, lampD, false);
  const moth = group([0, 0, 0], lampD);
  for (const s of [-1, 1]) { const w = e.add(new THREE.CircleGeometry(0.03, 8), T('#d8cfb8', {side: THREE.DoubleSide}), s * 0.025, 0, 0, moth, false); w.name = s < 0 ? 'wl' : 'wr'; }
  e.add(new THREE.CapsuleGeometry(0.008, 0.03, 4, 6), T('#6a5a4a'), 0, 0, 0, moth, false).rotation.z = Math.PI / 2;
  const cashPile = group([-0.05, 0.75, 0.05], desk);
  const cashBills: THREE.Mesh[] = [];
  for (let i = 0; i < 20; i++) { const b = e.add(new THREE.BoxGeometry(0.2, 0.012, 0.09), T(i % 3 ? '#7cc47a' : '#a6e0a0'), ((i * 37) % 9 - 4) * 0.04, 0.01 + Math.floor(i / 5) * 0.014, ((i * 53) % 7 - 3) * 0.035, cashPile, false); b.rotation.y = (i * 0.9) % 1.6 - 0.8; b.visible = false; cashBills.push(b); }
  // chalkboard of probability scribbles (tally marks are 3D chalk sticks that appear)
  const board = e.add(new THREE.PlaneGeometry(1.7, 1.3), e.toon({map: P.tex(chalk([['P(6 of 6) = 1 in 9.3M', 120, 64, -0.02], ['EV = Σ prize × P', 260, 70, 0.03], ['ROLL-DOWN → EV > $2', 420, 80, -0.03], ['BUY:', 600, 70, 0]]))}), 2.15, 1.6, -2.58, dm, false);
  void board;
  const tallies: THREE.Mesh[] = [];
  for (let i = 0; i < 20; i++) { const grp = Math.floor(i / 5), k = i % 5; const t = e.add(new THREE.BoxGeometry(0.018, 0.16, 0.01), T('#f4f2e8'), 2.15 - 0.2 + grp * 0.2 + (k < 4 ? k * 0.032 : 0.05), 1.06, -2.56, dm, false); if (k === 4) { t.rotation.z = 1.1; t.scale.y = 1.15; } t.visible = false; tallies.push(t); }
  // pizza boxes, the box fan, fluttering papers
  for (let i = 0; i < 5; i++) { const pb = e.add(e.tbox(0.5, 0.06, 0.5, 1), T(i % 2 ? '#e8d8b8' : '#f0e2c4'), 2.5 + ((i * 7) % 3 - 1) * 0.02, 0.03 + i * 0.065, -0.6, dm); pb.rotation.y = (i * 0.3) % 0.4 - 0.2; }
  e.add(new THREE.PlaneGeometry(0.4, 0.4), e.toon({map: P.tex(P.sign('PIZZA', {w: 256, h: 256, bg: '#f0e2c4', fg: '#c84a3a', border: '#c84a3a', aged: false}))}), 2.5, 0.37, -0.6, dm, false).rotation.x = -Math.PI / 2;
  const boxFan = group([-1.35, 0, -1.3], dm); boxFan.rotation.y = 0.9;
  e.add(e.tbox(0.6, 0.6, 0.14, 1), T('#5fb3d9'), 0, 0.33, 0, boxFan);
  const fanB = group([0, 0.33, 0.08], boxFan);
  for (let k = 0; k < 3; k++) { const b = e.add(new THREE.BoxGeometry(0.42, 0.1, 0.01), T('#e8eef8'), 0, 0, 0, fanB, false); b.rotation.z = (k * Math.PI * 2) / 3; }
  const flutter: THREE.Mesh[] = [];
  for (let i = 0; i < 7; i++) { const p = e.add(new THREE.PlaneGeometry(0.21, 0.28), e.toon({color: '#f6f0dc', side: THREE.DoubleSide}), 0, 0, 0, dm, false); flutter.push(p); }
  // balance scale on the desk: post, pivoting beam, two pans (one ticket vs two dollar coins)
  const scale = group([SCALE[0] - DORM[0], SCALE[1], SCALE[2] - DORM[2]], dm);
  e.add(new THREE.CylinderGeometry(0.12, 0.14, 0.04, 16), T('#c9a040'), 0, 0.02, 0, scale);
  e.add(new THREE.CylinderGeometry(0.018, 0.018, 0.5, 8), T('#c9a040'), 0, 0.27, 0, scale);
  const beam = group([0, 0.52, 0], scale);
  e.add(new THREE.BoxGeometry(0.6, 0.025, 0.03), T('#c9a040'), 0, 0, 0, beam);
  e.add(new THREE.SphereGeometry(0.03, 10, 8), T('#e8c060'), 0, 0, 0.0, beam, false);
  const pans: THREE.Group[] = [];
  for (const s of [-1, 1]) {
    const pan = group([0, 0, 0], scale);
    for (const dz of [-0.05, 0.05]) e.add(new THREE.CylinderGeometry(0.003, 0.003, 0.24, 4), M.dark, 0, 0.12, dz, pan, false);
    e.add(new THREE.CylinderGeometry(0.11, 0.08, 0.03, 16), T('#e8c060'), 0, 0, 0, pan);
    pan.userData.s = s; pans.push(pan);
  }
  const panTicket = e.add(new THREE.BoxGeometry(0.1, 0.008, 0.15), [M.white, M.white, e.toon({map: P.tex(ticketTex(true))}), M.white, M.white, M.white], 0, 0.02, 0, pans[0], false);
  const panCoins = [0, 1].map((k) => e.add(new THREE.CylinderGeometry(0.045, 0.045, 0.012, 16), M.gold, 0.0 + k * 0.01, 0.022 + k * 0.013, k * 0.01, pans[1], false));
  void panTicket; void panCoins;
  // the ticket carpet (line 17): rows of tiny tickets that flip to winners in a wave
  const tGeo = new THREE.BoxGeometry(0.2, 0.006, 0.28);
  const tLose = e.toon({map: P.tex(ticketTex(false))}), tWin = e.toon({map: P.tex(ticketTex(true))});
  const carpet: THREE.Mesh[] = [];
  for (let i = 0; i < 13; i++) for (let j = 0; j < 9; j++) {
    const m = e.add(tGeo, [M.white, M.white, tLose, tWin, M.white, M.white], DORM[0] - 2.6 + i * 0.43 + ((j * 13) % 5) * 0.02, 0.01, DORM[2] - 1.3 + j * 0.5, S, false);
    m.rotation.y = ((i * 7 + j * 3) % 9 - 4) * 0.08; m.userData.base = m.position.clone(); m.userData.u = i / 12; m.userData.v = j / 8; m.visible = false; carpet.push(m);
  }
  const winMats = {tLose, tWin};

  // =====================================================================================
  // STATE LOTTERY OFFICE (day) + PRIZE VAULT below
  // =====================================================================================
  const of = group(OFFICE);
  const panel = e.texMat(P.planks(81), 2, 1, '#c08a5a');
  // floor in four slabs around the shaft hole under the STATE CUT drawer
  {
    const hx0 = SHAFT[0] - OFFICE[0] - SHAFT_R, hx1 = SHAFT[0] - OFFICE[0] + SHAFT_R, hz0 = SHAFT[2] - OFFICE[2] - SHAFT_R, hz1 = SHAFT[2] - OFFICE[2] + SHAFT_R;
    const fm = e.texMat(checker('#2f6e5a', '#3a8068', 6), 4, 4);
    const slab = (xa: number, xb: number, za: number, zb: number) => e.add(e.tbox(xb - xa, 0.1, zb - za, 2), fm, (xa + xb) / 2, -0.05, (za + zb) / 2, of, false);
    slab(-4, hx0, -3, 5); slab(hx1, 4, -3, 5); slab(hx0, hx1, -3, hz0); slab(hx0, hx1, hz1, 5);
  }
  room(of, -4, 4, -3, 5, 3.6, e.texMat(P.plaster(82, 40, 82), 2, 2), M.wood, T('#f4efe6'), {back: [{a0: -3.4, a1: -2.0, y0: 0.9, y1: 3.0}, {a0: 2.0, a1: 3.4, y0: 0.9, y1: 3.0}]}, false);
  e.add(e.tbox(8, 1.1, 0.04, 2), panel, 0, 0.55, -2.97, of, false);
  for (const s of [-1, 1]) { const p = e.add(e.tbox(0.04, 1.1, 8, 2), panel, s * 3.97, 0.55, 1, of, false); void p; }
  // outside: the grey government building with columns, a flagpole
  const gov = group([0, 0, -15], of);
  e.add(new THREE.PlaneGeometry(60, 30), M.walk, 0, 0, 5, gov, false).rotation.x = -Math.PI / 2;
  e.add(e.tbox(26, 12, 4, 2), T('#b9bcc4'), 0, 6, -2, gov, false);
  e.add(e.tbox(27, 1.2, 5, 1), T('#d8dae0'), 0, 12.4, -1.6, gov, false);
  for (let k = 0; k < 12; k++) e.add(new THREE.CylinderGeometry(0.4, 0.45, 10, 12), T('#e4e6ec'), -11 + k * 2, 5.2, 0.6, gov, false);
  const govFlag = e.add(new THREE.PlaneGeometry(2.4, 1.4, 10, 5), e.toon({color: '#2f6fa8', side: THREE.DoubleSide}), 3.2, 15.2, 0.5, gov, false);
  govFlag.userData.base = (govFlag.geometry.attributes.position.array as Float32Array).slice();
  e.add(new THREE.CylinderGeometry(0.06, 0.06, 4, 6), M.trimDark, 2, 14.5, 0.5, gov, false);
  // the drawing machine: pedestal, a wire cage that spins, numbered balls tumbling inside
  const machine = group([-1.9, 0, -1.9], of);
  e.add(new THREE.CylinderGeometry(0.35, 0.45, 0.9, 16), T('#2f4f9a'), 0, 0.45, 0, machine);
  e.add(new THREE.CylinderGeometry(0.08, 0.08, 0.35, 8), M.metal, 0, 1.05, 0, machine);
  const cage = group([0, 1.75, 0], machine);
  for (let k = 0; k < 4; k++) { const r = e.add(new THREE.TorusGeometry(0.55, 0.018, 6, 32), M.metal, 0, 0, 0, cage, false); r.rotation.y = (k * Math.PI) / 4; }
  e.add(new THREE.TorusGeometry(0.55, 0.018, 6, 32), M.metal, 0, 0, 0, cage, false).rotation.x = Math.PI / 2;
  const balls: THREE.Mesh[] = [];
  const ballCols = ['#f2b33d', '#5fb3d9', '#8cc63f', '#b89cff', '#f08a24', '#4fc0a8', '#e86aa0', '#ffd84a', '#f4f0e6', '#6a8ad8'];
  for (let i = 0; i < 10; i++) balls.push(e.add(new THREE.SphereGeometry(0.075, 12, 10), T(ballCols[i]), 0, 1.75, 0, machine, false));
  // ledger desk (open under the drawer), the official's ledger and lamp, the STATE CUT drawer
  const desk2 = group([0.9, 0, -0.9], of);
  e.add(e.tbox(1.9, 0.07, 0.85, 1), e.texMat(P.planks(83), 1, 1, '#8a5a3a'), 0, 0.76, 0, desk2);
  e.add(e.tbox(0.08, 0.74, 0.8, 1), e.texMat(P.planks(84), 1, 1, '#8a5a3a'), 0.9, 0.37, 0, desk2);
  e.add(e.tbox(1.9, 0.6, 0.05, 1), e.texMat(P.planks(85), 1, 1, '#7a4a2a'), 0, 0.42, -0.4, desk2);
  e.add(e.tbox(0.08, 0.74, 0.8, 1), e.texMat(P.planks(86), 1, 1, '#8a5a3a'), -0.26, 0.37, 0, desk2);
  const ledger = group([0.35, 0.8, -0.05], desk2);
  for (const s of [-1, 1]) { const pg = e.add(new THREE.BoxGeometry(0.3, 0.02, 0.4), M.paper, s * 0.155, 0, 0, ledger, false); pg.rotation.z = -s * 0.06; }
  e.add(new THREE.BoxGeometry(0.64, 0.015, 0.44), T('#7a2a3a'), 0, -0.015, 0, ledger, false);
  const bLamp = group([0.75, 0.8, -0.25], desk2);
  e.add(new THREE.CylinderGeometry(0.02, 0.02, 0.3, 6), T('#c9a040'), 0, 0.15, 0, bLamp);
  e.add(new THREE.CylinderGeometry(0.1, 0.16, 0.1, 12, 1, true), T('#2f8a5a', {side: THREE.DoubleSide}), 0, 0.32, 0.04, bLamp);
  // the drawer pulls out of the desk front-left; its label reads STATE CUT; the shaft starts under it
  const drawer = group([SHAFT[0] - OFFICE[0], 0.56, SHAFT[2] - OFFICE[2]], of);
  for (const [w, d, x, z] of [[0.62, 0.03, 0, -0.27], [0.62, 0.03, 0, 0.27], [0.03, 0.56, -0.3, 0], [0.03, 0.56, 0.3, 0]] as [number, number, number, number][]) e.add(e.tbox(w, 0.16, d, 1), M.woodDark, x, 0, z, drawer);
  const cutSign = signBoard(drawer, 'STATE CUT', 0, 0.0, 0.3, 0.5, 0.13, {bg: '#f4e3b5', fg: '#24324f', border: '', aged: false}, T('#c9a040'));
  void cutSign;
  const drawerCoins: THREE.Mesh[] = [];
  for (let i = 0; i < 16; i++) { const c = e.add(new THREE.CylinderGeometry(0.04, 0.04, 0.012, 14), M.gold, ((i * 29) % 9 - 4) * 0.05, -0.06 + Math.floor(i / 8) * 0.013, ((i * 17) % 7 - 3) * 0.06, drawer, false); c.visible = false; drawerCoins.push(c); }
  // the shaft: dark square walls from the drawer down into the vault ceiling
  {
    const dm2 = new THREE.MeshBasicMaterial({color: '#140f18', side: THREE.DoubleSide, fog: false});
    const top = 0.5, bot = VAULT_Y + 6.4, h = top - bot;
    for (const [dx, dz, ry] of [[0, -SHAFT_R, 0], [0, SHAFT_R, 0], [-SHAFT_R, 0, Math.PI / 2], [SHAFT_R, 0, Math.PI / 2]] as [number, number, number][]) {
      const w = e.add(new THREE.PlaneGeometry(SHAFT_R * 2, h), dm2, SHAFT[0] + dx, bot + h / 2, SHAFT[2] + dz, S, false); w.rotation.y = ry;
    }
  }
  // giant framed cheque, clock, filing cabinets
  signBoard(of, 'PAY THE BEARER $1,000,000', 0.2, 2.25, -2.93, 2.3, 0.75, {bg: '#f3fbef', fg: '#2f6e5a', border: '#2f6e5a', sub: 'STATE LOTTERY · WINNER', aged: false}, T('#c9a040'));
  const clock = group([0.2, 3.15, -2.92], of);
  e.add(new THREE.CylinderGeometry(0.2, 0.2, 0.05, 24), M.white, 0, 0, 0, clock).rotation.x = Math.PI / 2;
  e.add(new THREE.TorusGeometry(0.2, 0.02, 6, 24), M.trimDark, 0, 0, 0.01, clock, false);
  const hands = [0.14, 0.1].map((l, k) => { const hgrp = group([0, 0, 0.04], clock); const hh = e.add(new THREE.BoxGeometry(0.015, l, 0.01), M.dark, 0, l / 2, 0, hgrp, false); void hh; hgrp.userData.k = k; return hgrp; });
  for (const z of [-2.4, -1.6]) { const cab = group([3.6, 0, z], of); e.add(e.tbox(0.6, 1.4, 0.7, 1), T('#8a96a4'), 0, 0.7, 0, cab); for (let k = 0; k < 3; k++) { e.add(new THREE.BoxGeometry(0.02, 0.36, 0.6), T('#a8b4c0'), -0.31, 0.25 + k * 0.45, 0, cab, false); e.add(new THREE.BoxGeometry(0.03, 0.03, 0.14), M.metal, -0.33, 0.33 + k * 0.45, 0, cab, false); } }
  // ---------- the vault ----------
  const vt = group([OFFICE[0], VAULT_Y, OFFICE[2]]);
  {
    const conc = e.texMat(P.plaster(91, 30, 72), 2, 2);
    e.add(e.tbox(10.4, 0.1, 9, 2), e.texMat(checker('#c9b48a', '#b49a6a', 8), 5, 5), 0, -0.05, 0.25, vt, false);
    wall(vt, 'x', -4.1, -5.2, 5.2, 6.5, [], e.texMat(P.brick(92, 28, 36, 56), 3, 2));
    for (const s of [-1, 1]) wall(vt, 'z', s * 5.1, -4.1, 4.6, 6.5, [], conc);
    // ceiling slab with the shaft hole
    const hx0 = SHAFT[0] - OFFICE[0] - SHAFT_R, hx1 = SHAFT[0] - OFFICE[0] + SHAFT_R, hz0 = SHAFT[2] - OFFICE[2] - SHAFT_R, hz1 = SHAFT[2] - OFFICE[2] + SHAFT_R;
    const piece = (xa: number, xb: number, za: number, zb: number) => e.add(e.tbox(xb - xa, 0.2, zb - za, 2), conc, (xa + xb) / 2, 6.5, (za + zb) / 2, vt, false);
    piece(-5.2, hx0, -4.2, 4.6); piece(hx1, 5.2, -4.2, 4.6); piece(hx0, hx1, -4.2, hz0); piece(hx0, hx1, hz1, 4.6);
  }
  // prize tower: top platform (the sack), then MATCH 5 / 4 / 3 trays stepping down to the right
  const tower = group([0, 0, 0], vt);
  const plat = (x0: number, x1: number, y: number, z: number) => {
    e.add(e.tbox(x1 - x0, 0.14, 1.1, 1), M.woodDark, (x0 + x1) / 2, y - 0.07, z, tower);
    for (const xx of [x0 + 0.08, x1 - 0.08]) for (const dz of [-0.45, 0.45]) e.add(e.tbox(0.1, y, 0.1, 1), M.trimDark, xx, y / 2, z + dz, tower);
  };
  plat(-1.9, 0.5, 4.0, -2.5);
  const trayMeshes: THREE.Mesh[] = [];
  const heaps: THREE.Mesh[] = [];
  TRAYS.forEach((tp, i) => {
    const lx = tp[0] - OFFICE[0], ly = tp[1] - VAULT_Y, lz = tp[2] - OFFICE[2];
    plat(lx - 0.62, lx + 0.62, ly, lz);
    const tr = e.add(e.tbox(1.1, 0.12, 0.9, 1), T(['#2f8f9a', '#7a5ac8', '#e9894a'][i]), lx, ly + 0.06, lz, tower); trayMeshes.push(tr);
    const heap = e.add(new THREE.SphereGeometry(0.42, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), M.gold, lx, ly + 0.11, lz, tower, false); heap.scale.set(1.1, 0.001, 0.9); heap.visible = false; heaps.push(heap);
    signBoard(tower, `MATCH ${5 - i}`, lx, ly - 0.32, lz + 0.56, 1.0, 0.36, {bg: '#fff5d8', fg: '#24324f', border: '#24324f', sub: ['$4,000+', '$150+', '$5+'][i], aged: false});
  });
  // the sack: a lumpy burlap bag, rope tie, $2M tag (it tips toward the trays)
  const sack = group([SACK[0] - OFFICE[0], SACK[1] - VAULT_Y - 0.65, SACK[2] - OFFICE[2]], vt);
  const sackBody = group([0, 0, 0], sack);
  const burlap = e.texMat((() => { const [c, g] = P.canvas(256, 256); g.fillStyle = '#d9b37a'; g.fillRect(0, 0, 256, 256); g.strokeStyle = 'rgba(120,80,40,.35)'; g.lineWidth = 3; for (let i = 0; i < 256; i += 10) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 256); g.moveTo(0, i); g.lineTo(256, i); g.stroke(); } return c; })(), 2, 2);
  const sb = e.add(new THREE.SphereGeometry(0.72, 24, 18), burlap, 0, 0.66, 0, sackBody); sb.scale.set(1, 0.95, 0.9);
  e.add(new THREE.CylinderGeometry(0.16, 0.3, 0.35, 14), burlap, 0, 1.45, 0, sackBody);
  e.add(new THREE.TorusGeometry(0.19, 0.04, 6, 16), T('#8a5a2a'), 0, 1.32, 0, sackBody, false).rotation.x = Math.PI / 2;
  for (const s of [-1, 1]) { const tuft = e.add(new THREE.ConeGeometry(0.12, 0.28, 8), burlap, s * 0.12, 1.7, 0, sackBody, false); tuft.rotation.z = -s * 0.5; }
  const sackTag = signBoard(sackBody, '$2M', 0, 0.62, 0.66, 0.8, 0.5, {bg: '#ffe9a8', fg: '#2f6e5a', border: '#2f6e5a', aged: false}, T('#c9a040'));
  void sackTag;
  const sackGlow = e.add(new THREE.SphereGeometry(0.95, 20, 14), new THREE.MeshBasicMaterial({color: '#ffd84a', transparent: true, opacity: 0, depthWrite: false, fog: false}), 0, 0.7, 0, sackBody, false);
  sackGlow.userData.ndSkip = true;
  // jackpot meter on the back wall (rolls up to $2,000,000)
  const meterG = group([-0.7, 5.75, -4.0], vt);
  e.add(e.tbox(2.6, 0.8, 0.08, 1), M.trimDark, 0, 0, 0, meterG);
  const meterMats = ['$1,400,000', '$1,700,000', '$2,000,000'].map((t, k) => e.toon({map: P.tex(P.sign(t, {w: 1024, h: 300, bg: '#1b1822', fg: k === 2 ? '#ffe14d' : '#9be36a', border: '', sub: 'JACKPOT', glow: k === 2 ? '#ffb84a' : undefined, aged: false})), emissive: '#ffffff', emissiveIntensity: 0.12}));
  const meter = e.add(new THREE.PlaneGeometry(2.5, 0.72), meterMats[0], 0, 0, 0.05, meterG, false);
  // the six-number slot board (six balls miss their slots)
  const slotG = group([SLOTS[0] - OFFICE[0], SLOTS[1] - VAULT_Y, SLOTS[2] - OFFICE[2]], vt);
  e.add(e.tbox(2.2, 0.8, 0.1, 1), T('#2f4f9a'), 0, 0, 0, slotG);
  for (let k = 0; k < 6; k++) { e.add(new THREE.CylinderGeometry(0.11, 0.11, 0.03, 16), T('#0f0c14'), -0.85 + k * 0.34, -0.05, 0.06, slotG, false).rotation.x = Math.PI / 2; e.add(new THREE.TorusGeometry(0.12, 0.02, 6, 18), T('#e8b83a'), -0.85 + k * 0.34, -0.05, 0.07, slotG, false); }
  signBoard(slotG, 'MATCH ALL 6', 0, 0.55, 0.0, 1.6, 0.28, {bg: '#ffe9a8', fg: '#24324f', border: '', aged: false});
  const slotBalls = Array.from({length: 6}, (_, k) => e.add(new THREE.SphereGeometry(0.1, 14, 10), T(ballCols[k]), 0, -50, 0, S, false));
  // pipes, swinging pendant lamps
  for (let k = 0; k < 3; k++) e.add(new THREE.CylinderGeometry(0.07, 0.07, 10, 10), T(['#7a5a3a', '#4a6a8a', '#6a7a6a'][k]), 0, 5.9 - k * 0.22, -3.9 + k * 0.05, vt, false).rotation.z = Math.PI / 2;
  const vLamps = [-2.6, 1.0, 3.6].map((x) => { const lg = group([x, 6.4, 0.6], vt); e.add(new THREE.CylinderGeometry(0.01, 0.01, 1.3, 6), M.dark, 0, -0.65, 0, lg, false); e.add(new THREE.ConeGeometry(0.28, 0.24, 14, 1, true), T('#2f6e5a', {side: THREE.DoubleSide}), 0, -1.35, 0, lg, false); e.add(new THREE.SphereGeometry(0.1, 10, 8), M.lit, 0, -1.42, 0, lg, false); return lg; });

  // =====================================================================================
  // BAKERY AT CLOSING (golden)
  // =====================================================================================
  const bk = group(BAKERY);
  room(bk, -3.2, 3.2, -2.6, 4, 3.0, e.texMat(P.plaster(101, 345, 88), 2, 2), e.texMat(checker('#f6e6ea', '#e9a8b8', 8), 5, 5), T('#fbf4ee'),
    {back: [{a0: -3.0, a1: -1.85, y0: 0.9, y1: 2.3}, {a0: 2.3, a1: 3.05, y0: 0, y1: 2.3}]});
  // outside: awning over the window, a street with facades in golden light
  const bout = group([0, 0, 0], bk);
  const awn = e.add(new THREE.PlaneGeometry(1.8, 0.9), e.toon({map: P.tex(P.awning('#e86a8a', '#fbf4ee')), side: THREE.DoubleSide, alphaTest: 0.5}), -2.42, 2.55, -3.1, bout, false); awn.rotation.x = 0.7;
  e.add(e.tbox(30, 0.1, 4, 2), M.walk, 0, 0, -5, bout, false);
  e.add(new THREE.PlaneGeometry(60, 10), M.road, 0, -0.03, -12, bout, false).rotation.x = -Math.PI / 2;
  for (let i = -3; i <= 3; i++) facade(bout, i * 6.4, -17, 6.2, 6 + ((i * 3 + 7) % 4), [M.brick2, e.texMat(P.clapboard(5, 30, 40, 72), 1, 1)][(i + 3) % 2], 2, i);
  // display case (glass), trays of cookies inside, three paper plates with "$2" tents on top
  const caseG = group([-0.3, 0, -0.65], bk);
  e.add(e.tbox(3.6, 0.45, 0.62, 1), T('#e86a8a'), 0, 0.225, 0, caseG);
  e.add(e.tbox(3.66, 0.05, 0.66, 1), T('#f4ecd8'), 0, 0.9, 0, caseG);
  for (const s of [-1, 1]) e.add(e.tbox(0.05, 0.45, 0.62, 1), T('#f4ecd8'), s * 1.8, 0.67, 0, caseG);
  const cg = e.add(new THREE.PlaneGeometry(3.55, 0.44), M.glass, 0, 0.67, 0.31, caseG, false); cg.userData.ndSkip = true;
  const cookieMat = T('#d9a05a'), chipMat = T('#4a2a1a');
  const cookie = (parent: THREE.Object3D, x: number, y: number, z: number, s = 1) => {
    const c = group([x, y, z], parent);
    e.add(new THREE.CylinderGeometry(0.07 * s, 0.075 * s, 0.025 * s, 14), cookieMat, 0, 0, 0, c, false);
    for (let k = 0; k < 4; k++) e.add(new THREE.SphereGeometry(0.012 * s, 6, 4), chipMat, Math.cos(k * 1.7) * 0.04 * s, 0.013 * s, Math.sin(k * 1.7) * 0.04 * s, c, false);
    return c;
  };
  for (let row = 0; row < 2; row++) for (let i = 0; i < 12; i++) cookie(caseG, -1.6 + i * 0.29, 0.5 + row * 0.0, -0.12 + row * 0.2);
  const plateCookies: THREE.Group[][] = [];
  PLATES.forEach((p, i) => {
    const pl = group([p[0] - BAKERY[0], p[1], p[2] - BAKERY[2]], bk);
    e.add(new THREE.CylinderGeometry(0.2, 0.16, 0.02, 20), M.white, 0, 0.01, 0, pl);
    e.add(new THREE.TorusGeometry(0.19, 0.012, 6, 24), T('#f4ecd8'), 0, 0.02, 0, pl, false).rotation.x = Math.PI / 2;
    const tent = signBoard(pl, '$2', 0.0, 0.08, 0.26, 0.2, 0.12, {bg: '#fff5d8', fg: '#24324f', border: '', aged: false}); tent.g.rotation.x = -0.3;
    const list: THREE.Group[] = [];
    for (let k = 0; k < 7; k++) { const c = cookie(pl, (k === 0 ? 0 : Math.cos(k * 1.1) * 0.08), 0.035 + (k > 3 ? 0.03 : 0) + (k > 5 ? 0.03 : 0), k === 0 ? 0 : Math.sin(k * 1.1) * 0.06); c.visible = false; list.push(c); }
    plateCookies.push(list); void i;
  });
  // chalkboard SAME PRICE, MORE COOKIES; oven with steam; a rack of trays; the door sign OPEN -> CLOSED
  e.add(new THREE.PlaneGeometry(2.0, 1.2), e.toon({map: P.tex(chalk([['SAME PRICE,', 250, 150, -0.03], ['MORE COOKIES', 480, 140, 0.02], ['♥ closing time ♥', 660, 60, 0]]))}), -0.5, 2.05, -2.58, bk, false);
  const oven = group([1.45, 0, -2.3], bk);
  e.add(e.tbox(1.2, 1.5, 0.55, 1), T('#9aa4b0'), 0, 0.75, 0, oven);
  e.add(e.tbox(0.9, 0.55, 0.04, 1), M.dark, 0, 0.75, 0.28, oven);
  e.add(new THREE.PlaneGeometry(0.7, 0.35), T('#ffb84a', {emissive: '#ff8a2a', emissiveIntensity: 1}), 0, 0.75, 0.305, oven, false);
  e.add(new THREE.CylinderGeometry(0.1, 0.1, 1.2, 10), T('#9aa4b0'), 0.35, 2.1, -0.05, oven, false);
  const rack = group([-2.7, 0, -1.9], bk);
  for (const [x, z] of [[-0.3, -0.25], [0.3, -0.25], [-0.3, 0.25], [0.3, 0.25]]) e.add(e.tbox(0.04, 1.7, 0.04, 1), M.metal, x, 0.85, z, rack);
  for (let k = 0; k < 4; k++) { e.add(e.tbox(0.62, 0.02, 0.5, 1), M.metal, 0, 0.35 + k * 0.4, 0, rack, false); for (let i = 0; i < 3; i++) cookie(rack, -0.18 + i * 0.18, 0.38 + k * 0.4, 0); }
  const doorSign = group([2.67, 1.75, -2.55], bk);
  e.wire([-0.12, 0.25, 0], [0.12, 0.25, 0], -0.15, 0.006, M.dark, doorSign);
  const dsOpen = e.toon({map: P.tex(P.sign('OPEN', {w: 384, h: 192, bg: '#fff5d8', fg: '#2f8a5a', border: '#2f8a5a', aged: false})), side: THREE.DoubleSide});
  const dsClosed = e.toon({map: P.tex(P.sign('CLOSED', {w: 384, h: 192, bg: '#fff5d8', fg: '#7a2a3a', border: '#7a2a3a', aged: false})), side: THREE.DoubleSide});
  const dsFace = e.add(new THREE.PlaneGeometry(0.4, 0.2), dsOpen, 0, 0.05, 0, doorSign, false);
  const bDoor = group([2.3, 0, -2.6], bk);
  e.add(e.tbox(0.06, 2.3, 0.06, 1), M.trimDark, 0.03, 1.15, 0, bDoor); e.add(e.tbox(0.06, 2.3, 0.06, 1), M.trimDark, 0.72, 1.15, 0, bDoor);
  const bdg = e.add(new THREE.PlaneGeometry(0.66, 2.2), M.glass, 0.375, 1.15, 0, bDoor, false); bdg.userData.ndSkip = true;

  // =====================================================================================
  // FX pools (real 3D, inked)
  // =====================================================================================
  const tkLose = e.toon({map: P.tex(ticketTex(false)), side: THREE.DoubleSide}), tkWin = e.toon({map: P.tex(ticketTex(true)), side: THREE.DoubleSide});
  const tickets: THREE.Mesh[] = [];
  for (let i = 0; i < 46; i++) { const m = e.add(new THREE.PlaneGeometry(0.1, 0.15), tkLose, 0, -50, 0, S, false); tickets.push(m); }
  // the printer's paper ribbon: a chain of segments flowing out of the slot
  const ribbon: THREE.Mesh[] = [];
  for (let i = 0; i < 14; i++) ribbon.push(e.add(new THREE.PlaneGeometry(0.09, 0.07), tkLose, 0, -50, 0, S, false));
  // the hook's fat bundle (paper band "300,000 TICKETS")
  const bundle = group([0, -50, 0]);
  e.add(new THREE.BoxGeometry(0.3, 0.16, 0.2), [M.paper, M.paper, e.toon({map: P.tex(ticketTex(false))}), M.paper, M.paper, M.paper], 0, 0.08, 0, bundle);
  const band = e.add(new THREE.BoxGeometry(0.1, 0.17, 0.21), T('#2f8f9a'), 0, 0.08, 0, bundle, false); void band;
  e.add(new THREE.PlaneGeometry(0.28, 0.12), e.toon({map: P.tex(P.sign('300,000', {w: 512, h: 220, bg: '#fff5d8', fg: '#24324f', border: '#24324f', sub: 'TICKETS', aged: false}))}), 0, 0.08, 0.103, bundle, false);
  const coins: THREE.Mesh[] = [];
  for (let i = 0; i < 44; i++) coins.push(e.add(new THREE.CylinderGeometry(0.035, 0.035, 0.01, 14), M.gold, 0, -50, 0, S, false));
  const bigCoins: THREE.Mesh[] = [];
  for (let i = 0; i < 40; i++) bigCoins.push(e.add(new THREE.CylinderGeometry(0.09, 0.09, 0.025, 16), M.gold, 0, -50, 0, S, false));
  const drops: THREE.Mesh[] = [];
  for (let i = 0; i < 14; i++) drops.push(e.add(new THREE.SphereGeometry(0.03, 8, 6), T('#8a5a3a'), 0, -50, 0, S, false));
  const sweat: THREE.Mesh[] = [];
  for (let i = 0; i < 6; i++) { const d = e.add(new THREE.SphereGeometry(0.025, 10, 8), T('#9fd8f6', {emissive: '#3a8ac8', emissiveIntensity: 0.3}), 0, -50, 0, S, false); d.scale.set(0.8, 1.3, 0.8); sweat.push(d); }
  const envelopes: THREE.Mesh[] = [];
  for (let i = 0; i < 3; i++) envelopes.push(e.add(new THREE.BoxGeometry(0.24, 0.02, 0.14), [M.paper, M.paper, T('#e9dfc4'), M.paper, M.paper, M.paper], 0, -50, 0, S, false));
  const bills: THREE.Mesh[] = [];
  for (let i = 0; i < 14; i++) bills.push(e.add(new THREE.BoxGeometry(0.18, 0.006, 0.08), T(i % 2 ? '#7cc47a' : '#a6e0a0', {side: THREE.DoubleSide}), 0, -50, 0, S, false));
  const flyCookies: THREE.Group[] = [];
  for (let i = 0; i < 6; i++) { const c = cookie(S, 0, -50, 0); flyCookies.push(c); }
  const snow: THREE.Mesh[] = [];
  const snowMat = T('#ffffff', {emissive: '#ffffff', emissiveIntensity: 0.4});
  for (let i = 0; i < 60; i++) snow.push(e.add(new THREE.SphereGeometry(0.03, 6, 4), snowMat, 0, -50, 0, S, false));
  const steam: THREE.Mesh[] = [];
  const steamMat = new THREE.MeshToonMaterial({gradientMap: e.grad, color: '#f6efe8', transparent: true, opacity: 0.8});
  for (let i = 0; i < 6; i++) steam.push(e.add(new THREE.SphereGeometry(0.16, 10, 8), steamMat.clone(), 0, -50, 0, S, false));
  const marks: THREE.Group[] = [];
  for (let i = 0; i < 3; i++) { const m = group([0, -50, 0]); e.add(new THREE.CapsuleGeometry(0.04, 0.18, 4, 8), T('#ffcc33'), 0, 0.16, 0, m); e.add(new THREE.SphereGeometry(0.045, 10, 8), T('#ffcc33'), 0, -0.03, 0, m); m.visible = false; marks.push(m); }
  // the ending pile: a mound of tickets around the clerk; the clerk's arm + coffee poke out of the top
  const pileTex = e.texMat((() => { const [c, g] = P.canvas(512, 512), r = P.rng(5); g.fillStyle = '#fff8e6'; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 260; i++) { g.save(); g.translate(r() * 512, r() * 512); g.rotate(r() * 6); g.fillStyle = ['#fff8e6', '#f6e8c8', '#ffeef4'][i % 3]; g.fillRect(-22, -32, 44, 64); g.fillStyle = i % 2 ? '#f19ab8' : '#f0b93a'; g.fillRect(-22, -32, 44, 13); g.strokeStyle = 'rgba(42,32,48,.55)'; g.lineWidth = 3; g.strokeRect(-22, -32, 44, 64); g.restore(); } return c; })(), 2, 2);
  const pile = e.add(new THREE.SphereGeometry(1.0, 28, 16, 0, Math.PI * 2, 0, Math.PI / 2), pileTex, PILE[0], 0, PILE[2], S);
  pile.scale.set(1.5, 0.001, 1.0); pile.visible = false;
  const pokeArm = group([PILE[0] + 0.1, 0, PILE[2] + 0.2]);
  e.add(new THREE.CylinderGeometry(0.05, 0.055, 0.5, 10), T('#7a2a3a'), 0, 0.25, 0, pokeArm);
  e.add(new THREE.SphereGeometry(0.06, 10, 8), T('#1b1822'), 0, 0.53, 0, pokeArm);
  const pokeCup = group([0.0, 0.6, 0.02], pokeArm);
  e.add(new THREE.CylinderGeometry(0.06, 0.045, 0.16, 14), M.white, 0, 0.0, 0, pokeCup);
  e.add(new THREE.CylinderGeometry(0.048, 0.048, 0.06, 14), T('#8a5a3a'), 0, -0.01, 0, pokeCup, false);
  e.add(new THREE.CylinderGeometry(0.065, 0.065, 0.025, 14), T('#4a3a44'), 0, 0.09, 0, pokeCup, false);
  pokeArm.visible = false;
  // the foreground wipe: a giant ticket / calendar page / bakery bag that sweeps across the lens
  const wipeMats = {ticket: new THREE.MeshBasicMaterial({map: P.tex(ticketTex(false)), fog: false, side: THREE.DoubleSide}),
    calendar: new THREE.MeshBasicMaterial({map: P.tex(calendarTex('JAN')), fog: false, side: THREE.DoubleSide}),
    bag: new THREE.MeshBasicMaterial({map: P.tex(P.sign('FRESH COOKIES', {w: 512, h: 768, bg: '#f4e2c4', fg: '#c8566a', border: '#c8566a', aged: true})), fog: false, side: THREE.DoubleSide}),
    envelope: new THREE.MeshBasicMaterial({map: P.tex(P.sign('$$$', {w: 768, h: 512, bg: '#e9dfc4', fg: '#2f8a5a', border: '#8a7a5a', aged: true})), fog: false, side: THREE.DoubleSide})};
  const wiper = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), wipeMats.ticket); wiper.visible = false; wiper.renderOrder = 40; wiper.frustumCulled = false; S.add(wiper);
  // the name label (pops beside Harvey on his name)
  const nameTag = group([0, -50, 0]);
  e.add(e.tbox(1.12, 0.36, 0.05, 1), M.trimDark, 0, 0, -0.03, nameTag);
  e.add(new THREE.PlaneGeometry(1.06, 0.3), signTex('JAMES HARVEY', {w: 1024, h: 290, bg: '#fffaf0', fg: '#2a2030', border: '#2a2030', aged: false}), 0, 0, 0, nameTag, false);
  // the brochure (3D, for the macro on the ROLL-DOWN line)
  const brochure = group([0, -50, 0]);
  const brTex = (() => {
    const [c, g] = P.canvas(1024, 640);
    g.fillStyle = '#f6f0dc'; g.fillRect(0, 0, 1024, 640);
    g.fillStyle = '#2f8f9a'; g.fillRect(0, 0, 1024, 90); g.fillStyle = '#ffffff'; g.font = '58px "Lilita One"'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('CASH WINFALL · HOW TO PLAY', 512, 47);
    g.strokeStyle = '#c9bea0'; g.lineWidth = 4; for (const x of [341, 683]) { g.beginPath(); g.moveTo(x, 90); g.lineTo(x, 640); g.stroke(); }
    for (let k = 0; k < 9; k++) for (const x0 of [30, 372, 714]) { if (k === 4 && x0 === 372) continue; g.fillStyle = '#8a8496'; g.fillRect(x0, 130 + k * 54, 270 - ((k * 37 + x0) % 90), 18); }
    g.fillStyle = '#ffe14d'; g.fillRect(362, 330, 300, 74);
    g.fillStyle = '#24324f'; g.font = '62px "Lilita One"'; g.fillText('ROLL-DOWN', 512, 369);
    return c;
  })();
  e.add(new THREE.BoxGeometry(0.66, 0.42, 0.01), [M.paper, M.paper, M.paper, M.paper, e.toon({map: P.tex(brTex)}), M.paper], 0, 0, 0, brochure, false);
  const brGlow = e.add(new THREE.PlaneGeometry(0.22, 0.06), new THREE.MeshBasicMaterial({color: '#fff6a0', transparent: true, opacity: 0, depthWrite: false, fog: false}), 0, -0.0, 0.007, brochure, false);
  brGlow.userData.ndSkip = true;
  const finger = e.add(new THREE.CapsuleGeometry(0.018, 0.08, 4, 8), T('#1b1822'), 0.05, -0.08, 0.02, brochure, false);
  // the ONE red ring: a hand-drawn loop around the $2M sack, rebuilt as it draws (story.ts sets its geometry)
  const ring = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({color: ACCENT, depthTest: false, depthWrite: false, transparent: true, fog: false, side: THREE.DoubleSide}));
  ring.renderOrder = 50; ring.frustumCulled = false; ring.userData.ndSkip = true; ring.visible = false; S.add(ring);
  e.addClouds(14, 47);

  return {
    // store
    fanBlades, pennants, printer, prBody, prLed, headband, bandTail, fish, poster: poster.g, posterMat, bulbs, bulbOn: T('#fff3a0', {emissive: '#ffd23a', emissiveIntensity: 1.3}), bulbOff: T('#7a6a4a'),
    boothBill, snackBags, calPages, boxes, checks, bell, neonG, scrFace, paperG,
    // dorm
    moth, cashBills, tallies, fanB, flutter, beam, pans, carpet, winMats, papers,
    // office + vault
    cage, balls, drawer, drawerCoins, hands, govFlag, sack, sackBody, sackGlow, meter, meterMats, slotBalls, heaps, vLamps, trayMeshes,
    // bakery
    plateCookies, doorSign, dsFace, dsOpen, dsClosed,
    // fx
    tickets, tkLose, tkWin, ribbon, bundle, coins, bigCoins, drops, sweat, envelopes, bills, flyCookies, snow, steam, marks, pile, pokeArm, wiper, wipeMats, nameTag, brochure, brGlow, finger, ring,
  };
}
export type World = ReturnType<typeof buildWorld>;
