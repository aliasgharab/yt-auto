// World for "lonelynums": Mohan Srivastava and the scratch tickets whose printed numbers gave the winners away.
// Five little worlds sit side by side along x, each a closed diorama the camera flies between:
//   DESK (night home office) | CORNER (store, interior) | LOBBY (lottery head office, day) | GYM (class photo, golden) | GRID (stage: the giant ticket)
import * as THREE from 'three';
import {ToonEngine} from '../../toon/engine';
import * as P from '../../toon/paint';
import {V3} from '../../toon/motion';

export const DESK: V3 = [-60, 0, 0], CORNER: V3 = [0, 0, 0], LOBBY: V3 = [60, 0, 0], GYM: V3 = [120, 0, -70], GRID: V3 = [60, 0, -70];
export const ACCENT = '#FF2A2A';                 // the ONE red ring (trick object only)
export const ROOM = {x: 5, zBack: -3.6, zFront: 7.5};
export const O = (o: V3, x: number, y: number, z: number): V3 => [o[0] + x, o[1] + y, o[2] + z];

/** the number grid printed on every ticket: singles (appear once) are the whole second row: 4, 9, 6, 5 */
export const GRID_NUMS = [[3, 7, 3, 7], [4, 9, 6, 5], [8, 2, 8, 2], [1, 1, 3, 7]];
export const SINGLE_ROW = 1;
/** centre of grid cell (c, r) on a ticket plane of size W x H (local x right, y up) */
export const cellPos = (c: number, r: number, W: number, H: number): [number, number] =>
  [(0.08 + 0.84 * (c + 0.5) / 4 - 0.5) * W, (0.5 - (0.26 + 0.6 * (r + 0.5) / 4)) * H];

export type Mini = {g: THREE.Group; coat: THREE.Mesh; win: THREE.Mesh; xmark: THREE.Group};
export type World = {
  // corner
  clockHand: THREE.Object3D; bell: THREE.Group; neon: THREE.Material; neonOn: THREE.Material; neonMesh: THREE.Mesh; banner: THREE.Group;
  counterTicket: THREE.Group; chipBags: THREE.Mesh[]; chipHome: V3[]; payTickets: Mini[]; flakes: THREE.Mesh[]; cap: THREE.Group;
  confetti: THREE.Mesh[]; endTicket: THREE.Group; endCoats: THREE.Mesh[]; endSyms: THREE.Mesh[]; crates: THREE.Group;
  // desk
  moth: THREE.Group; curtains: THREE.Mesh[]; crimeItems: THREE.Group[]; strings: THREE.Mesh[]; penRings: THREE.Mesh[]; deskTickets: Mini[]; pencil: THREE.Group;
  lampBulb: THREE.Mesh; deskGrid: THREE.Group;
  // lobby
  handset: THREE.Group; fan: THREE.Group; oldPoster: THREE.Group; newPoster: THREE.Group; rings: THREE.Mesh[];
  // grid
  glowCells: THREE.Mesh[]; rowBar: THREE.Mesh; coat: THREE.Mesh; beam: THREE.Mesh; red: THREE.Mesh; sparks: THREE.Mesh[]; gridTicket: THREE.Group;
  // gym
  dust: THREE.Mesh[]; beams: THREE.Mesh[];
};

/** a hand-drawn loop in the plane z = c[2] around (c[0], c[1]); p = how much of it is drawn (0..1) */
export function ringGeo(c: V3, rx: number, ry: number, p: number, rad = 0.012) {
  const pts: THREE.Vector3[] = [], n = 48, a0 = 2.2, span = Math.PI * 2 * 1.06 * p;
  for (let i = 0; i <= n; i++) {
    const a = a0 + span * (i / n), w = 1 + 0.05 * Math.sin(a * 3 + 1) + 0.07 * (i / n);
    pts.push(new THREE.Vector3(c[0] + Math.cos(a) * rx * w, c[1] + Math.sin(a) * ry * w, c[2]));
  }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 64, rad, 6, false);
}

function ticketCanvas(W = 720, H = 1000, title = true, band = '#e8508a') {
  const [c, g] = P.canvas(W, H);
  g.fillStyle = '#fff2cf'; g.fillRect(0, 0, W, H);
  g.strokeStyle = '#2a2030'; g.lineWidth = 14; g.strokeRect(10, 10, W - 20, H - 20);
  if (title) {
    g.fillStyle = band; g.fillRect(24, H * 0.04, W - 48, H * 0.17);
    g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `${H * 0.09}px "Lilita One"`; g.fillText('TIC-TAC-TOE', W / 2, H * 0.125);
  }
  for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) {
    const x = W * (0.08 + 0.84 * k / 4) + 6, y = H * (0.26 + 0.6 * r / 4) + 6, w = W * 0.84 / 4 - 12, h = H * 0.6 / 4 - 12;
    g.fillStyle = '#ffffff'; g.beginPath(); g.roundRect(x, y, w, h, 16); g.fill(); g.lineWidth = 6; g.strokeStyle = '#2a2030'; g.stroke();
    g.fillStyle = '#2a2030'; g.font = `${h * 0.7}px "Lilita One"`; g.fillText(String(GRID_NUMS[r][k]), x + w / 2, y + h * 0.54);
  }
  g.fillStyle = '#2a2030'; g.font = `${H * 0.05}px "Lilita One"`; g.fillText('MATCH 3 IN A ROW', W / 2, H * 0.925);
  return c;
}

export function buildWorld(e: ToonEngine): World {
  const T = (c: string, extra: THREE.MeshToonMaterialParameters = {}) => e.toon({color: c, ...extra});
  const S = e.scene;
  const M = {
    wood: e.texMat(P.planks(9), 1, 1), floor: e.texMat(P.planks(11), 3, 3), floorDark: e.texMat(P.planks(12), 3, 3, '#9a8a9a'),
    cream: e.texMat(P.plaster(21, 38, 84), 2, 2), mint: e.texMat(P.plaster(22, 160, 80), 2, 2), blue: e.texMat(P.plaster(23, 222, 62), 2, 2),
    sand: e.texMat(P.plaster(24, 42, 80), 2, 2), brick: e.texMat(P.brick(5, 12, 40, 52), 1, 1), walk: e.texMat(P.sidewalk(7), 6, 6),
    road: e.texMat(P.asphalt(8), 12, 12), trim: T('#f4ecd8'), dark: T('#3c3346'), metal: T('#9fb7c2'),
    glass: T('#2c3c5c'), glassLit: T('#ffd79a', {emissive: '#b8741c', emissiveIntensity: 0.6}), lamp: T('#fff4d0', {emissive: '#ffd27a', emissiveIntensity: 1}),
  };
  const signBoard = (parent: THREE.Object3D, text: string, x: number, y: number, z: number, w: number, h: number, o: Parameters<typeof P.sign>[1] = {}) => {
    const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g);
    e.add(e.tbox(w + 0.12, h + 0.12, 0.1, 1), M.dark, 0, 0, 0, g);
    e.add(new THREE.PlaneGeometry(w, h), e.toon({map: P.tex(P.sign(text, {w: Math.round(512 * w / h * 0.5) * 2 || 512, h: 256, ...o}))}), 0, 0, 0.06, g, false);
    return g;
  };
  const group = (off: V3) => { const g = new THREE.Group(); g.position.set(...off); S.add(g); return g; };

  /** a closed diorama: floor, side walls, a back wall (optionally with a window hole), outside ground and a skyline */
  const room = (off: V3, o: {wall: THREE.Material; floor: THREE.Material; H: number; win?: [number, number, number, number]; night?: boolean; sky?: string}) => {
    const g = group(off), {zBack: zb, zFront: zf} = ROOM, H = o.H, W = ROOM.x;
    e.add(e.tbox(2 * W + 0.8, 0.2, zf - zb, 2), o.floor, 0, -0.1, (zb + zf) / 2, g, false);
    for (const s of [-1, 1]) e.add(e.tbox(0.3, H, zf - zb, 2), o.wall, s * (W + 0.15), H / 2, (zb + zf) / 2, g, false);
    if (o.win) {
      const [x0, x1, y0, y1] = o.win;
      e.add(e.tbox(x0 + W + 0.3, H, 0.3, 2), o.wall, (x0 - W - 0.3) / 2, H / 2, zb, g, false);
      e.add(e.tbox(W + 0.3 - x1, H, 0.3, 2), o.wall, (x1 + W + 0.3) / 2, H / 2, zb, g, false);
      e.add(e.tbox(x1 - x0, y0, 0.3, 2), o.wall, (x0 + x1) / 2, y0 / 2, zb, g, false);
      e.add(e.tbox(x1 - x0, H - y1, 0.3, 2), o.wall, (x0 + x1) / 2, (H + y1) / 2, zb, g, false);
      e.add(e.tbox(x1 - x0 + 0.3, 0.12, 0.4, 1), M.trim, (x0 + x1) / 2, y0 - 0.02, zb + 0.1, g);
      e.add(new THREE.BoxGeometry(0.07, y1 - y0, 0.08), M.trim, (x0 + x1) / 2, (y0 + y1) / 2, zb + 0.05, g, false);
      e.add(new THREE.BoxGeometry(x1 - x0, 0.07, 0.08), M.trim, (x0 + x1) / 2, (y0 + y1) / 2, zb + 0.05, g, false);
      const gl = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, y1 - y0), new THREE.MeshToonMaterial({gradientMap: e.grad, color: '#bfe3f2', transparent: true, opacity: 0.2}));
      gl.position.set((x0 + x1) / 2, (y0 + y1) / 2, zb + 0.02); gl.userData.ndSkip = true; g.add(gl);
      // outside: ground, a far row of buildings (night: lit windows)
      e.add(new THREE.PlaneGeometry(120, 60), M.walk, 0, 0.0, zb - 30, g, false).rotation.x = -Math.PI / 2;
      for (let i = -5; i <= 5; i++) {
        const h = 5 + ((i * 7 + 21) % 7), b = new THREE.Group(); b.position.set(i * 6.2, 0, zb - 16 - (i % 2) * 3); g.add(b);
        e.add(e.tbox(5.6, h, 4, 2), [M.brick, M.cream, M.blue, M.sand][(i + 5) % 4], 0, h / 2, 0, b, false);
        for (let r = 1; r < h - 0.5; r += 1.5) for (let k = -1; k <= 1; k++) e.add(new THREE.BoxGeometry(0.7, 0.8, 0.05), (((i + r * 2 + k) | 0) % 2 === 0 || o.night) && ((i * 3 + k + Math.floor(r)) % 3 !== 0) ? M.glassLit : M.glass, k * 1.6, r + 0.4, 2.02, b, false);
      }
    } else e.add(e.tbox(2 * W + 0.8, H, 0.3, 2), o.wall, 0, H / 2, zb, g, false);
    e.add(e.tbox(2 * W, 0.22, 0.1, 1), M.dark, 0, 0.11, zb + 0.2, g);
    e.add(e.tbox(2 * W, 0.1, 0.06, 1), M.trim, 0, 1.1, zb + 0.18, g);
    return g;
  };
  /** a small lottery ticket on a table: coating that scratches off, a WIN under it, an X that gets pencilled on */
  const mini = (parent: THREE.Object3D, x: number, y: number, z: number, rot: number, band: string): Mini => {
    const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.set(-Math.PI / 2, 0, rot); parent.add(g);
    const body = e.add(new THREE.PlaneGeometry(0.34, 0.5), e.toon({map: P.tex(ticketCanvas(256, 360, true, band)), side: THREE.DoubleSide}), 0, 0, 0, g, false);
    body.userData.ndSkip = false;
    const win = e.add(new THREE.PlaneGeometry(0.26, 0.1), e.toon({map: P.tex(P.sign('WIN!', {w: 256, h: 100, bg: '#ffe14d', fg: '#2a2030', border: '#2a2030', aged: false}))}), 0, -0.04, 0.004, g, false);
    win.visible = false;
    const coat = e.add(new THREE.PlaneGeometry(0.28, 0.12), e.toon({color: '#b9c0c8', emissive: '#6a7078', emissiveIntensity: 0.3}), 0, -0.04, 0.008, g, false);
    coat.visible = false;
    const xmark = new THREE.Group(); xmark.position.set(0, 0.0, 0.01); g.add(xmark); xmark.visible = false;
    for (const s of [-1, 1]) { const b = e.add(new THREE.BoxGeometry(0.3, 0.035, 0.012), T('#2a2030'), 0, 0, 0, xmark, false); b.rotation.z = s * 0.9; }
    return {g, coat, win, xmark};
  };

  // =============================================================== CORNER STORE (interior)
  const c = room(CORNER, {wall: M.cream, floor: M.floor, H: 3.8, win: [1.6, 3.6, 1.1, 2.7]});
  // counter (left), register, candy jars
  const counter = new THREE.Group(); counter.position.set(-2.2, 0, -2.0); c.add(counter);
  e.add(e.tbox(3.6, 0.75, 0.9, 1), M.wood, 0, 0.375, 0, counter);
  e.add(e.tbox(3.8, 0.1, 1.1, 1), T('#5a4a5e'), 0, 0.8, 0, counter);
  e.add(e.tbox(0.5, 0.3, 0.4, 1), T('#8aa0a8'), -1.4, 1.0, 0, counter); e.add(new THREE.BoxGeometry(0.4, 0.22, 0.06), M.glassLit, -1.4, 1.27, 0.1, counter, false);
  for (let i = 0; i < 4; i++) e.add(new THREE.SphereGeometry(0.14, 12, 10), T(['#f2a43a', '#7fd0c0', '#e86aa0', '#b89cff'][i]), 0.9 + i * 0.28, 1.0, 0.1, counter);
  // scratch-ticket rack + the PURE LUCK banner (swings on a hanger)
  const rack = new THREE.Group(); rack.position.set(-1.2, 0, -3.35); c.add(rack);
  e.add(e.tbox(2.6, 1.5, 0.12, 1), M.dark, 0, 1.95, 0, rack);
  const cols = ['#e8508a', '#3fb0a0', '#f2a43a', '#7a8cff', '#9be36a'];
  for (let r = 0; r < 4; r++) for (let k = 0; k < 5; k++) e.add(new THREE.PlaneGeometry(0.4, 0.28), T(cols[(r * 2 + k) % 5], {emissive: cols[(r * 2 + k) % 5], emissiveIntensity: 0.18, side: THREE.DoubleSide}), -1.0 + k * 0.5, 1.5 + r * 0.34, 0.08, rack, false);
  const banner = new THREE.Group(); banner.position.set(-1.2, 3.35, -3.4); c.add(banner);
  signBoard(banner, 'PURE LUCK?', 0, -0.4, 0, 3.6, 0.8, {bg: '#ffe14d', fg: '#2a2030', border: '#2a2030', aged: false});
  e.wire([-1.7, 0, 0], [-1.7, -0.3, 0], 0, 0.012, M.dark, banner); e.wire([1.7, 0, 0], [1.7, -0.3, 0], 0, 0.012, M.dark, banner);
  signBoard(c, 'WIN $1,000,000', 0.55, 2.0, -3.43, 1.5, 0.62, {bg: '#e8f8e0', fg: '#1e7a45', border: '#1e7a45', sub: '$3 A TICKET', aged: false});
  signBoard(c, 'JACKPOT', -4.4, 2.2, -3.43, 1.0, 0.5, {bg: '#7a4fc2', fg: '#ffe9a8', border: '#ffe9a8', aged: false});
  // clock, posters, window neon + WINNERS HERE
  const clock = new THREE.Group(); clock.position.set(1.1, 3.2, -3.4); c.add(clock);
  e.add(new THREE.CylinderGeometry(0.4, 0.4, 0.08, 28), T('#fdf6e4'), 0, 0, 0, clock).rotation.x = Math.PI / 2;
  for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; e.add(new THREE.BoxGeometry(0.03, 0.07, 0.02), T('#2a2030'), Math.sin(a) * 0.32, Math.cos(a) * 0.32, 0.05, clock, false); }
  const clockHand = new THREE.Group(); clockHand.position.set(0, 0, 0.07); clock.add(clockHand);
  e.add(new THREE.BoxGeometry(0.025, 0.3, 0.015), T('#2a2030'), 0, 0.15, 0, clockHand, false);
  signBoard(c, 'WINNERS HERE', 2.6, 1.5, -3.38, 1.7, 0.42, {bg: '#fff5d8', fg: '#d3561e', border: '#d3561e', aged: false});
  const neon = T('#ff9ac8', {emissive: '#ff5aa0', emissiveIntensity: 1.2}), neonOn = T('#ffd0e4', {emissive: '#ff8ac0', emissiveIntensity: 2});
  const neonMesh = e.add(new THREE.PlaneGeometry(0.9, 0.3), neon, 2.6, 2.4, -3.38, c, false);
  const door = e.add(e.tbox(0.12, 2.4, 1.3, 1), T('#2f6f8a'), 5.0, 1.2, 2.4, c); void door;
  e.add(new THREE.BoxGeometry(0.06, 1.8, 0.9), M.glassLit, 4.93, 1.3, 2.4, c, false);
  const bell = new THREE.Group(); bell.position.set(4.8, 2.7, 2.4); c.add(bell);
  e.add(new THREE.BoxGeometry(0.06, 0.2, 0.06), M.dark, 0, 0.1, 0, bell, false);
  e.add(new THREE.ConeGeometry(0.12, 0.2, 14, 1, true), T('#e9b44c', {side: THREE.DoubleSide}), 0, -0.1, 0, bell);
  for (const x of [-1, 2.2]) { e.add(new THREE.CylinderGeometry(0.012, 0.012, 0.7, 6), M.dark, x, 3.45, -0.4, c, false); e.add(new THREE.ConeGeometry(0.4, 0.3, 16, 1, true), T('#2f6e64', {side: THREE.DoubleSide}), x, 3.0, -0.4, c, false); e.add(new THREE.SphereGeometry(0.12, 10, 8), M.lamp, x, 2.88, -0.4, c, false); }
  // chip crates (right) and bags that explode
  const crates = new THREE.Group(); crates.position.set(3.0, 0, -2.0); c.add(crates);
  for (let i = 0; i < 3; i++) e.add(e.tbox(0.95, 0.6, 0.8, 1), M.wood, -0.5 + i * 1.0, 0.3, 0, crates);
  for (let i = 0; i < 2; i++) e.add(e.tbox(0.95, 0.6, 0.8, 1), M.wood, i * 1.0, 0.9, 0, crates);
  e.add(e.tbox(0.95, 0.6, 0.8, 1), M.wood, 0.5, 1.5, 0, crates);
  const chipBags: THREE.Mesh[] = [], chipHome: V3[] = [], bagCols = ['#e86a3a', '#f2c23a', '#3fb0a0', '#b89cff', '#e8508a', '#7ad04a'];
  for (let i = 0; i < 12; i++) {
    const p: V3 = [2.4 + (i % 4) * 0.5, 2.15 + Math.floor(i / 4) * 0.36, -2.0 + (i % 3 - 1) * 0.12];
    chipHome.push(p);
    const b = e.add(new THREE.BoxGeometry(0.42, 0.34, 0.1), T(bagCols[i % 6]), p[0], p[1], p[2], c); chipBags.push(b);
  }
  signBoard(c, 'CHIPS 2 FOR $5', 3.6, 2.9, -2.6, 1.6, 0.4, {bg: '#ffe9a8', fg: '#c8402e', border: '#c8402e', aged: false});
  e.add(e.tbox(1.1, 1.9, 0.7, 1), T('#cfe6f2'), -4.5, 0.95, 1.2, c);                           // drinks cooler
  e.add(new THREE.BoxGeometry(0.9, 1.5, 0.05), M.glassLit, -4.5, 1.0, 1.58, c, false);
  const rugs = e.add(new THREE.PlaneGeometry(3.2, 1.6), T('#7a4fc2'), 0.2, 0.012, 1.2, c, false); rugs.rotation.x = -Math.PI / 2;
  // the Tic-Tac-Toe ticket lying on the counter ("TIC-TAC-TOE" at its top)
  const counterTicket = new THREE.Group(); counterTicket.position.set(-2.3, 0.87, -1.85); counterTicket.rotation.x = -Math.PI / 2; counterTicket.rotation.z = 0.15; c.add(counterTicket);
  e.add(new THREE.PlaneGeometry(0.55, 0.76), e.toon({map: P.tex(ticketCanvas(360, 500)), side: THREE.DoubleSide}), 0, 0, 0, counterTicket, false);
  // marked tickets on the counter whose coating gets scratched off
  const payTickets = [0, 1, 2, 3, 4, 5].map((i) => mini(c, -2.9 + i * 0.5, 0.865, -1.85, 0.05 * (i % 3 - 1), ['#e8508a', '#3fb0a0', '#f2a43a'][i % 3]));
  const flakes: THREE.Mesh[] = []; for (let i = 0; i < 14; i++) flakes.push(e.add(new THREE.BoxGeometry(0.05, 0.012, 0.04), T('#c9ced4'), 0, -50, 0, S, false));
  const cap = new THREE.Group(); S.add(cap); cap.visible = false;
  e.add(new THREE.SphereGeometry(0.25, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), T('#c8302a'), 0, 0, 0, cap);
  e.add(new THREE.BoxGeometry(0.34, 0.03, 0.22), T('#a02420'), 0.2, -0.01, 0, cap);
  const confetti: THREE.Mesh[] = []; for (let i = 0; i < 28; i++) confetti.push(e.add(i % 2 ? new THREE.CylinderGeometry(0.06, 0.06, 0.016, 14) : new THREE.BoxGeometry(0.1, 0.012, 0.06), T(['#ffe14d', '#e8508a', '#3fb0a0', '#b89cff', '#f2a43a'][i % 5], {emissive: i % 2 ? '#7a4a00' : '#000000', emissiveIntensity: 0.3}), 0, -50, 0, S, false));
  const endTicket = new THREE.Group(); endTicket.position.set(-2.2, 1.3, -1.6); endTicket.rotation.x = -0.15; c.add(endTicket);
  e.add(e.tbox(1.2, 0.7, 0.05, 1), M.dark, 0, 0, -0.04, endTicket);
  e.add(new THREE.PlaneGeometry(1.14, 0.64), e.toon({map: P.tex(P.sign('SCRATCH · 3 IN A ROW', {w: 768, h: 420, bg: '#fff2cf', fg: '#2a2030', border: '#e8508a', aged: false}))}), 0, 0, 0.001, endTicket, false);
  const endCoats: THREE.Mesh[] = [], endSyms: THREE.Mesh[] = [];
  for (let i = 0; i < 3; i++) {
    const x = -0.33 + i * 0.33;
    e.add(new THREE.CircleGeometry(0.13, 20), T('#ffffff'), x, -0.1, 0.008, endTicket, false);
    const s = e.add(new THREE.CircleGeometry(0.1, 5), T('#ffe14d', {emissive: '#ffb400', emissiveIntensity: 0.9}), x, -0.1, 0.012, endTicket, false); s.visible = false; endSyms.push(s);
    const co = e.add(new THREE.CircleGeometry(0.13, 20), e.toon({color: '#b9c0c8', emissive: '#6a7078', emissiveIntensity: 0.3}), x, -0.1, 0.02, endTicket, false); endCoats.push(co);
  }

  // =============================================================== DESK (night)
  const d = room(DESK, {wall: M.blue, floor: M.floorDark, H: 3.6, win: [2.3, 4.2, 0.9, 2.7], night: true});
  const desk = new THREE.Group(); desk.position.set(0, 0, -1.4); d.add(desk);
  e.add(e.tbox(3.6, 0.08, 1.2, 1), M.wood, 0, 0.76, 0, desk);
  for (const [x, z] of [[-1.7, -0.5], [1.7, -0.5], [-1.7, 0.5], [1.7, 0.5]]) e.add(e.tbox(0.08, 0.76, 0.08, 1), M.wood, x, 0.38, z, desk);
  e.add(e.tbox(1.0, 0.5, 1.0, 1), T('#6a5a6a'), 1.2, 0.5, 0, desk);
  const lamp = new THREE.Group(); lamp.position.set(-1.4, 0.8, -0.25); desk.add(lamp);
  e.add(new THREE.CylinderGeometry(0.2, 0.24, 0.06, 16), M.dark, 0, 0, 0, lamp);
  e.add(new THREE.CylinderGeometry(0.02, 0.02, 0.9, 8), M.dark, 0, 0.45, 0, lamp);
  e.add(new THREE.ConeGeometry(0.28, 0.26, 16, 1, true), T('#2f6e64', {side: THREE.DoubleSide}), 0, 0.95, 0, lamp);
  const lampBulb = e.add(new THREE.SphereGeometry(0.12, 12, 10), T('#fff4d0', {emissive: '#ffe2a0', emissiveIntensity: 1.6}), 0, 0.9, 0, lamp, false);
  const moth = new THREE.Group(); d.add(moth);
  e.add(new THREE.SphereGeometry(0.025, 8, 6), T('#c8b8a0'), 0, 0, 0, moth, false).scale.set(1, 1, 2.2);
  for (const s of [-1, 1]) { const w = e.add(new THREE.PlaneGeometry(0.1, 0.07), T('#e8dcc4', {side: THREE.DoubleSide}), s * 0.05, 0, 0, moth, false); w.rotation.x = -Math.PI / 2; w.name = s < 0 ? 'wl' : 'wr'; }
  const stackCols = ['#e8508a', '#3fb0a0', '#f2a43a', '#7a8cff'];
  for (let i = 0; i < 4; i++) for (let k = 0; k < 6 - i; k++) e.add(new THREE.BoxGeometry(0.3, 0.025, 0.42), T(stackCols[(i + k) % 4]), 0.4 + i * 0.36, 0.82 + k * 0.03, 0.15 + (k % 2) * 0.02, desk);
  const cup = new THREE.Group(); cup.position.set(1.3, 0.8, -0.3); desk.add(cup);
  e.add(new THREE.CylinderGeometry(0.1, 0.09, 0.2, 14), T('#d96a4a'), 0, 0.1, 0, cup);
  for (let i = 0; i < 5; i++) { const p = e.add(new THREE.CylinderGeometry(0.01, 0.01, 0.3, 6), T(['#f2c23a', '#3fb0a0', '#e8508a', '#f2c23a', '#7a8cff'][i]), -0.04 + i * 0.02, 0.25, 0, cup, false); p.rotation.z = (i - 2) * 0.15; }
  const lens = new THREE.Group(); lens.position.set(-0.6, 0.83, 0.3); lens.rotation.x = -Math.PI / 2 + 0.2; desk.add(lens);
  e.add(new THREE.TorusGeometry(0.17, 0.02, 8, 24), T('#3a3242'), 0, 0, 0, lens);
  e.add(new THREE.CircleGeometry(0.16, 20), new THREE.MeshToonMaterial({gradientMap: e.grad, color: '#cfeaff', transparent: true, opacity: 0.4}), 0, 0, 0.004, lens, false).userData.ndSkip = true;
  e.add(new THREE.CylinderGeometry(0.02, 0.025, 0.3, 8), T('#7a4a2a'), 0, -0.3, 0, lens, false);
  const deskTickets = [0, 1, 2, 3, 4, 5].map((i) => mini(desk, -0.9 + (i % 3) * 0.45 + 0.0, 1.0 + 0.002, 0.05 + Math.floor(i / 3) * 0.0 + (i % 3) * 0.0, 0.08 * (i - 2.5), ['#e8508a', '#3fb0a0', '#f2a43a'][i % 3]));
  deskTickets.forEach((m, i) => { m.g.position.set(-1.0 + i * 0.4, 0.806, 0.2); });
  const pencil = new THREE.Group(); d.add(pencil);
  e.add(new THREE.CylinderGeometry(0.012, 0.012, 0.34, 6), T('#f2c23a'), 0, 0.17, 0, pencil, false);
  e.add(new THREE.ConeGeometry(0.012, 0.05, 6), T('#3a3242'), 0, -0.02, 0, pencil, false).rotation.z = Math.PI;
  // the crime wall: a cork board of pinned tickets, strings and the taped-up note LONERS
  const board = new THREE.Group(); board.position.set(-1.0, 2.2, -3.3); d.add(board);
  e.add(e.tbox(5.2, 2.5, 0.1, 1), T('#b88a58'), 0, 0, 0, board);
  e.add(e.tbox(5.4, 0.12, 0.14, 1), M.dark, 0, 1.31, 0, board); e.add(e.tbox(5.4, 0.12, 0.14, 1), M.dark, 0, -1.31, 0, board);
  const crimeItems: THREE.Group[] = [], strings: THREE.Mesh[] = [], pins: V3[] = [];
  const pinCols = ['#e8508a', '#3fb0a0', '#f2a43a', '#7a8cff', '#9be36a', '#fff2cf'];
  for (let i = 0; i < 14; i++) {
    const g = new THREE.Group(), px = -2.3 + (i % 7) * 0.78 + (i > 6 ? 0.2 : 0), py = i > 6 ? -0.6 : 0.55 + (i % 2) * 0.12; g.position.set(px, py, 0.08); g.rotation.z = Math.sin(i * 2.1) * 0.15; board.add(g);
    e.add(new THREE.PlaneGeometry(0.5, 0.36), T(pinCols[i % 6], {side: THREE.DoubleSide}), 0, 0, 0, g, false);
    for (let k = 0; k < 3; k++) e.add(new THREE.BoxGeometry(0.34 - k * 0.05, 0.025, 0.01), T('#2a2030'), 0, 0.09 - k * 0.08, 0.01, g, false);
    e.add(new THREE.SphereGeometry(0.03, 8, 6), T('#2a2030'), 0, 0.15, 0.03, g, false);
    g.visible = false; crimeItems.push(g); pins.push([px, py + 0.15, 0.13]);
  }
  for (let i = 0; i < 13; i++) {
    const a = pins[i], b = pins[(i * 5 + 3) % 14 === i ? (i + 1) % 14 : (i * 5 + 3) % 14];
    const s = e.wire(a, b, 0.05, 0.012, T('#d8b848'), board); s.visible = false; strings.push(s);
  }
  signBoard(board, 'LONERS', 1.2, 0.0, 0.08, 1.0, 0.36, {bg: '#fff8c0', fg: '#2a2030', border: '#2a2030', aged: false});
  e.add(new THREE.TorusGeometry(0.62, 0.012, 6, 36), T('#555560'), 1.2, 0.0, 0.12, board, false).scale.set(1, 0.42, 1);
  // the grid he is studying (a ticket pinned to the wall beside the board) and its pencil rings
  const deskGrid = new THREE.Group(); deskGrid.position.set(-0.6, 2.05, -3.1); d.add(deskGrid);
  e.add(new THREE.PlaneGeometry(1.5, 2.1), e.toon({map: P.tex(ticketCanvas(720, 1000)), side: THREE.DoubleSide}), 0, 0, 0, deskGrid, false);
  const penRings: THREE.Mesh[] = [];
  for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({color: '#4a4a52', fog: false})); m.userData.ndSkip = true; m.visible = false; d.add(m); penRings.push(m); }
  const curtains: THREE.Mesh[] = [];
  const fabric = (() => { const [cv, g] = P.canvas(256, 256); for (let x = 0; x < 256; x += 32) { const gr = g.createLinearGradient(x, 0, x + 32, 0); gr.addColorStop(0, '#c8602f'); gr.addColorStop(0.5, '#e8884a'); gr.addColorStop(1, '#c8602f'); g.fillStyle = gr; g.fillRect(x, 0, 32, 256); } return cv; })();
  for (const x of [2.1, 4.4]) {
    const cm = e.add(new THREE.PlaneGeometry(0.6, 2.2, 6, 10), e.toon({map: P.tex(fabric), side: THREE.DoubleSide}), x, 1.9, ROOM.zBack + 0.2, d, false);
    cm.userData.base = (cm.geometry.attributes.position.array as Float32Array).slice(); curtains.push(cm);
  }
  e.add(new THREE.CircleGeometry(0.5, 24), T('#fff4d0', {emissive: '#fff4d0', emissiveIntensity: 1}), 3.8, 2.4, ROOM.zBack - 22, d, false);   // moon
  e.add(e.tbox(1.4, 1.6, 0.5, 1), T('#5a4a5e'), -4.2, 0.8, 1.0, d);                              // armchair clutter
  e.add(new THREE.BoxGeometry(0.7, 0.2, 0.5), T('#3fb0a0'), -4.1, 1.7, 1.0, d);

  // =============================================================== LOBBY (day)
  const l = room(LOBBY, {wall: M.mint, floor: e.texMat(P.sidewalk(14), 5, 5, '#f4ecf8'), H: 4.4});
  signBoard(l, 'STATE LOTTERY', 0, 3.4, -3.4, 5.2, 1.2, {bg: '#2c3e74', fg: '#ffe9a8', border: '#ffe9a8', glow: '#ffb84a', aged: false});
  const reception = new THREE.Group(); reception.position.set(1.0, 0, -1.6); l.add(reception);
  e.add(e.tbox(3.4, 1.1, 0.9, 1), T('#f4ecd8'), 0, 0.55, 0, reception); e.add(e.tbox(3.6, 0.1, 1.1, 1), T('#3c3346'), 0, 1.15, 0, reception);
  const phoneBase = new THREE.Group(); phoneBase.position.set(0.2, 1.2, 0.0); reception.add(phoneBase);
  e.add(e.tbox(0.5, 0.14, 0.4, 1), T('#2f2c38'), 0, 0.07, 0, phoneBase);
  const handset = new THREE.Group(); handset.position.set(0, 0.2, 0); phoneBase.add(handset);
  e.add(new THREE.CapsuleGeometry(0.04, 0.34, 4, 8), T('#2f2c38'), 0, 0, 0, handset, false).rotation.z = Math.PI / 2;
  e.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(0.2, 1.3, 0.1), new THREE.Vector3(0.45, 1.05, 0.3), new THREE.Vector3(0.7, 1.25, 0.2), new THREE.Vector3(0.9, 1.2, 0.1)]), 24, 0.012, 5), M.dark, 0.2, 0, 0, reception, false);
  e.add(new THREE.CylinderGeometry(0.1, 0.08, 0.12, 14), M.dark, -0.9, 1.26, 0, reception);
  const plant = new THREE.Group(); plant.position.set(-4.0, 0, -2.6); l.add(plant);
  e.add(new THREE.CylinderGeometry(0.4, 0.3, 0.7, 16), T('#c8602f'), 0, 0.35, 0, plant);
  for (let i = 0; i < 5; i++) e.add(new THREE.SphereGeometry(0.4, 12, 10), T(['#4f9e4a', '#62b04f', '#3f8a46'][i % 3]), Math.sin(i * 1.7) * 0.3, 1.1 + i * 0.16, Math.cos(i * 1.7) * 0.3, plant);
  const frame = new THREE.Group(); frame.position.set(-2.7, 2.1, -3.4); l.add(frame);
  e.add(e.tbox(1.9, 2.6, 0.1, 1), T('#c9a24a'), 0, 0, 0, frame);
  e.add(new THREE.PlaneGeometry(1.6, 2.28), e.toon({map: P.tex(ticketCanvas(720, 1000))}), 0, 0, 0.06, frame, false);
  const oldPoster = new THREE.Group(); oldPoster.position.set(3.0, 2.95, -3.4); l.add(oldPoster);
  signBoard(oldPoster, 'TIC-TAC-TOE', 0, -0.55, 0, 1.4, 1.1, {bg: '#e8508a', fg: '#ffffff', border: '#ffffff', sub: 'PLAY NOW', aged: false});
  const newPoster = new THREE.Group(); newPoster.position.set(3.0, 2.4, -3.4); l.add(newPoster);
  signBoard(newPoster, 'NEW GAME!', 0, 0, 0, 1.4, 1.1, {bg: '#3fb0a0', fg: '#ffffff', border: '#ffffff', sub: 'SAFER · SMARTER', aged: false}); newPoster.visible = false;
  const fan = new THREE.Group(); fan.position.set(0, 4.0, 0.5); l.add(fan);
  e.add(new THREE.CylinderGeometry(0.02, 0.02, 0.3, 6), M.dark, 0, 0.15, 0, fan);
  for (let i = 0; i < 4; i++) { const b = e.add(new THREE.BoxGeometry(1.1, 0.02, 0.24), T('#c9a24a'), 0, 0, 0, fan, false); b.position.set(Math.cos(i * Math.PI / 2) * 0.62, 0, Math.sin(i * Math.PI / 2) * 0.62); b.rotation.y = -i * Math.PI / 2; }
  e.add(e.tbox(0.12, 2.8, 2.0, 1), M.dark, 5.0, 1.4, 3.4, l); e.add(new THREE.BoxGeometry(0.05, 2.5, 1.7), M.glassLit, 4.93, 1.4, 3.4, l, false);
  const rings: THREE.Mesh[] = [];
  for (let i = 0; i < 2; i++) { const bench = e.add(e.tbox(1.6, 0.4, 0.5, 1), T('#6a5a8a'), -3.6 + i * 0.0, 0.2, 3.2 + i * 1.6, l); void bench; }
  signBoard(l, 'CLAIMS · WINNERS', -4.4, 2.0, -3.42, 1.5, 0.45, {bg: '#fff5d8', fg: '#2c3e74', border: '#2c3e74', aged: false});

  // =============================================================== GYM (golden)
  const y = room(GYM, {wall: M.sand, floor: e.texMat(P.planks(31), 4, 4, '#ffe0b0'), H: 5.2});
  signBoard(y, 'CLASS PHOTO DAY', 0, 4.1, -3.4, 4.4, 0.9, {bg: '#2f6fa8', fg: '#ffffff', border: '#ffffff', aged: false});
  for (let i = 0; i < 4; i++) { e.add(e.tbox(10.2 - i * 0.6, 0.45, 0.8, 1), T(['#b88a58', '#c8985a'][i % 2]), 0, 0.225 + i * 0.45, -0.7 - 0.8 * i, y); }
  const line = e.add(new THREE.PlaneGeometry(0.1, 10), T('#f4f1ea'), 0, 0.012, 3.0, y, false); line.rotation.x = -Math.PI / 2; line.rotation.z = Math.PI / 2;
  const hoop = new THREE.Group(); hoop.position.set(-4.85, 3.3, 1.5); y.add(hoop);
  e.add(e.tbox(0.08, 1.2, 1.8, 1), T('#f4f1ea'), 0, 0, 0, hoop); e.add(new THREE.TorusGeometry(0.25, 0.02, 6, 20), T('#e8884a'), 0.3, -0.4, 0, hoop, false).rotation.x = Math.PI / 2;
  const tri = new THREE.Group(); tri.position.set(0, 0, 4.4); y.add(tri);
  for (const [dx, dz] of [[-0.3, 0.2], [0.3, 0.2], [0, -0.3]]) e.add(new THREE.CylinderGeometry(0.02, 0.025, 1.5, 6), M.dark, dx, 0.75, dz, tri, false);
  e.add(e.tbox(0.5, 0.35, 0.4, 1), T('#2a2030'), 0, 1.6, 0, tri); e.add(new THREE.CylinderGeometry(0.12, 0.12, 0.2, 14), T('#9fb7c2'), 0, 1.6, 0.25, tri, false).rotation.x = Math.PI / 2;
  for (let i = 0; i < 4; i++) e.add(new THREE.SphereGeometry(0.19, 12, 10), T(['#e8884a', '#f2c23a'][i % 2]), -4.0 + i * 0.5, 0.19, 1.0 + (i % 2) * 0.4, y);
  const beams: THREE.Mesh[] = [], dust: THREE.Mesh[] = [];
  for (let i = 0; i < 3; i++) {
    const b = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 9), new THREE.MeshBasicMaterial({color: '#ffe9b0', transparent: true, opacity: 0.14, depthWrite: false, side: THREE.DoubleSide, fog: false}));
    b.position.set(-3 + i * 3.2, 2.6, -1.2 + i * 0.4); b.rotation.set(0, 0, -0.5); b.userData.ndSkip = true; y.add(b); beams.push(b);
    e.add(new THREE.BoxGeometry(0.9, 1.4, 0.06), M.glassLit, -3 + i * 3.2, 3.0, ROOM.zBack + 0.2, y, false);
  }
  for (let i = 0; i < 20; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.025, 6, 5), new THREE.MeshBasicMaterial({color: '#fff6d8', transparent: true, opacity: 0.8, fog: false})); m.userData.ndSkip = true; y.add(m); dust.push(m); }

  // =============================================================== GRID (stage): the giant ticket
  const gr = group(GRID);
  e.add(new THREE.CylinderGeometry(9, 9.5, 0.3, 40), T('#4a4a8a'), 0, -0.15, 0, gr, false);
  const back = e.add(new THREE.CylinderGeometry(11, 11, 14, 36, 1, true), e.toon({color: '#7a68c8', side: THREE.BackSide}), 0, 7, 0, gr, false); void back;
  for (let i = 0; i < 6; i++) { const a = -2.4 + i * 0.5; e.add(new THREE.CylinderGeometry(0.05, 0.05, 6 + (i % 3), 6), T('#3c3346'), Math.sin(a) * 7.5, 3, -Math.cos(a) * 7.5, gr, false); }
  const gridTicket = new THREE.Group(); gridTicket.position.set(0, 3.0, -1.5); gr.add(gridTicket);
  const TW = 3.6, TH = 5.0;
  e.add(e.tbox(TW + 0.3, TH + 0.3, 0.12, 1), M.dark, 0, 0, -0.08, gridTicket);
  e.add(new THREE.PlaneGeometry(TW, TH), e.toon({map: P.tex(ticketCanvas(720, 1000)), emissive: '#ffffff', emissiveMap: P.tex(ticketCanvas(720, 1000)), emissiveIntensity: 0.25}), 0, 0, 0.001, gridTicket, false);
  for (const s of [-1, 1]) e.add(e.tbox(0.12, 0.6, 0.12, 1), M.dark, s * 1.5, -2.8, -0.1, gridTicket);
  signBoard(gridTicket, 'TIC-TAC-TOE', 0, TH / 2 + 0.55, 0.02, 2.6, 0.55, {bg: '#e8508a', fg: '#ffffff', border: '#ffffff', aged: false});
  const glowCells: THREE.Mesh[] = [];
  for (let k = 0; k < 4; k++) {
    const [cx, cy] = cellPos(k, SINGLE_ROW, TW, TH);
    const m = e.add(new THREE.PlaneGeometry(TW * 0.84 / 4 - 0.06, TH * 0.6 / 4 - 0.06), new THREE.MeshBasicMaterial({color: '#ffe14d', transparent: true, opacity: 0.55, fog: false}), cx, cy, 0.02, gridTicket, false);
    m.userData.ndSkip = true; m.visible = false; glowCells.push(m);
  }
  const rowBar = e.add(new THREE.BoxGeometry(TW * 0.63, 0.07, 0.04), T('#ffb400', {emissive: '#ffb400', emissiveIntensity: 1}), cellPos(1, SINGLE_ROW, TW, TH)[0] + TW * 0.105 - 0.0, cellPos(0, SINGLE_ROW, TW, TH)[1], 0.04, gridTicket, false);
  rowBar.visible = false;
  const coat = e.add(new THREE.PlaneGeometry(TW * 0.86, TH * 0.64), new THREE.MeshToonMaterial({gradientMap: e.grad, color: '#b9c0c8', emissive: '#7a8088', emissiveIntensity: 0.35, transparent: true, opacity: 0}), 0, cellPos(0, 1.5, TW, TH)[1], 0.05, gridTicket, false);
  coat.visible = false; coat.userData.ndSkip = true;
  const beam = new THREE.Mesh(new THREE.ConeGeometry(2.6, 9, 24, 1, true), new THREE.MeshBasicMaterial({color: '#fff2c0', transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide, fog: false}));
  beam.position.set(0, 7.5, 3.0); beam.rotation.x = 0.55; beam.userData.ndSkip = true; beam.visible = false; gr.add(beam);
  const red = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({color: ACCENT, depthTest: false, depthWrite: false, transparent: true, fog: false, side: THREE.DoubleSide}));
  red.renderOrder = 50; red.frustumCulled = false; red.userData.ndSkip = true; red.visible = false; S.add(red);
  const sparks: THREE.Mesh[] = [];
  for (let i = 0; i < 16; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 5), new THREE.MeshBasicMaterial({color: '#fff6d8', transparent: true, opacity: 0.8, fog: false})); m.userData.ndSkip = true; gr.add(m); sparks.push(m); }

  return {clockHand, bell, neon, neonOn, neonMesh, banner, counterTicket, chipBags, chipHome, payTickets, flakes, cap, confetti, endTicket, endCoats, endSyms, crates,
    moth, curtains, crimeItems, strings, penRings, deskTickets, pencil, lampBulb, deskGrid,
    handset, fan, oldPoster, newPoster, rings, glowCells, rowBar, coat, beam, red, sparks, gridTicket, dust, beams};
}
export const GRID_TICKET = {pos: O(GRID, 0, 3.0, -1.5), W: 3.6, H: 5.0};
