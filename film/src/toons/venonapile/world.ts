// World for "venonapile": six small rooms far apart (each a real set with a back wall, side walls, a ceiling and a view outside):
//   FACT  the Soviet print shop (hook + the twist)        HALL  Arlington Hall codebreaking room
//   IN    the "You see," cutaway (giant pad, locked box)  DOORS the analogy: one key, two doors
//   OFF   Gardner's night office                          CONF  the rainy interview room
// The story swaps rooms under foreground wipes (and two hard cuts on word onsets).
import * as THREE from 'three';
import {ToonEngine} from '../../toon/engine';
import * as P from '../../toon/paint';
import {V3} from '../../toon/motion';

export const ACCENT = '#FF2A2A';
export const HALL_X = 0, FACT_X = 100, OFF_X = -100, CONF_X = 200, IN_X = -200, DOOR_X = 300;
export const HL = (x: number, y: number, z: number): V3 => [HALL_X + x, y, z];
export const FC = (x: number, y: number, z: number): V3 => [FACT_X + x, y, z];
export const OF = (x: number, y: number, z: number): V3 => [OFF_X + x, y, z];
export const CF = (x: number, y: number, z: number): V3 => [CONF_X + x, y, z];
export const IN = (x: number, y: number, z: number): V3 => [IN_X + x, y, z];
export const DR = (x: number, y: number, z: number): V3 => [DOOR_X + x, y, z];
export const DESK_Y = 0.72;
/** landmarks the story aims at */
export const CMP_L = HL(-0.34, DESK_Y + 0.02, -1.45), CMP_R = HL(0.34, DESK_Y + 0.02, -1.45);
export const STACK = HL(2.7, DESK_Y, -1.7), TRAY = HL(0.3, DESK_Y, -1.5);
export const PRESS = FC(0.4, 0, -2.0), SLOT = FC(0.4, 1.0, -0.7);
export const OF_DESK = OF(0, DESK_Y, -1.9), BOARD = OF(-3.3, 2.2, -3.8), CONF_DESK = CF(0, DESK_Y, -1.2);
export const PADBIG = IN(-0.4, 0, -1.4), LOCKBOX = IN(2.2, 0, -1.2);
export const DOORA = DR(-2.4, 0, -3.6), DOORB = DR(2.4, 0, -3.6);

export type Cv = {c: HTMLCanvasElement; g: CanvasRenderingContext2D; tex: THREE.CanvasTexture};

// ---------- painted paper (cables, pad pages, the decoded page, a photo) ----------
const INKC = '#2a2030', PENCIL = '#b3261e';                 // the pencil red is NOT the accent (the accent is for the one ring)
const DUP_ROWS = [2, 4, 5, 7, 8, 9, 10];
export const CAB_W = 384, CAB_H = 768;
const cell = (c: number, row: number): [number, number] => [64 + c * 128, 104 + row * 52];
/** a wall of numbers; the same seed for the repeated groups, so two cables share them. n = circles drawn (0..4: three rings then the whole column) */
export function drawCable(g: CanvasRenderingContext2D, seed: number, n: number, title: string, dup = true) {
  g.fillStyle = '#efe4c4'; g.fillRect(0, 0, CAB_W, CAB_H);
  g.fillStyle = INKC; g.font = '38px "Lilita One"'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(title, CAB_W / 2, 34);
  g.fillRect(16, 62, CAB_W - 32, 4);
  const r = P.rng(seed), rd = P.rng(777);
  g.font = '40px "Lilita One"';
  for (let row = 0; row < 12; row++) for (let c = 0; c < 3; c++) {
    const isDup = dup && c === 1 && DUP_ROWS.includes(row), rr = isDup ? rd : r;
    const [x, y] = cell(c, row);
    g.fillStyle = INKC; g.fillText(String(10000 + Math.floor(rr() * 89999)), x, y);
  }
  g.strokeStyle = PENCIL; g.lineWidth = 7; g.lineCap = 'round';
  const ring = (row: number) => { const [x, y] = cell(1, row); g.beginPath(); g.ellipse(x, y, 66, 25, -0.05, 0, Math.PI * 2); g.stroke(); };
  if (n >= 1 && n < 4) ring(2);
  if (n >= 2 && n < 4) ring(4);
  if (n >= 3 && n < 4) ring(5);
  if (n >= 4) { const [x, y0] = cell(1, 2), [, y1] = cell(1, 10); g.beginPath(); g.roundRect(x - 72, y0 - 30, 144, y1 - y0 + 60, 26); g.stroke(); }
}
/** the decoded page: n lines of plain words, then the code names */
export function drawDecoded(g: CanvasRenderingContext2D, n: number, names: number) {
  g.fillStyle = '#f3ead0'; g.fillRect(0, 0, 384, 512);
  g.fillStyle = INKC; g.font = '40px "Lilita One"'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('DECODED', 192, 34); g.fillRect(16, 58, 352, 4);
  g.font = '34px "Lilita One"'; g.textAlign = 'left';
  const words = ['REPORT TO MOSCOW', 'THE BOMB PLANS', 'MEETING AT NIGHT', 'NEW MATERIAL'];
  for (let i = 0; i < Math.min(n, 4); i++) g.fillText(words[i], 24, 106 + i * 44);
  g.fillStyle = '#7a1a16';
  ['ANTENNA', 'LIBERAL', 'ENORMOZ', 'CHARLES'].forEach((s, i) => { if (names > i) g.fillText(s, 24, 300 + i * 54); });
}
function portrait(g: CanvasRenderingContext2D) {
  g.fillStyle = '#c9c2b0'; g.fillRect(0, 0, 256, 320);
  g.fillStyle = '#c4602a'; g.beginPath(); g.moveTo(10, 320); g.quadraticCurveTo(30, 190, 128, 190); g.quadraticCurveTo(226, 190, 246, 320); g.fill();
  g.fillStyle = '#fbfaf7'; g.beginPath(); g.ellipse(128, 120, 66, 74, 0, 0, 7); g.fill(); g.lineWidth = 7; g.strokeStyle = '#1b1822'; g.stroke();
  g.fillStyle = '#3a2a20'; g.beginPath(); g.ellipse(128, 70, 66, 26, 0, Math.PI, 0); g.fill();
  g.lineWidth = 6; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(128 + s * 28, 120, 24, 22, 0, 0, 7); g.stroke(); g.fillStyle = '#1b1822'; g.beginPath(); g.arc(128 + s * 28, 120, 6, 0, 7); g.fill(); }
  g.beginPath(); g.moveTo(104, 120); g.lineTo(152, 120); g.stroke(); g.beginPath(); g.moveTo(108, 160); g.quadraticCurveTo(128, 150, 148, 160); g.stroke();
}
const mkCv = (w: number, h: number): Cv => { const [c, g] = P.canvas(w, h); const tex = P.tex(c); return {c, g, tex}; };

export function buildWorld(e: ToonEngine) {
  const S = e.scene;
  const T = (c: string, extra: THREE.MeshToonMaterialParameters = {}) => e.toon({color: c, ...extra});
  const glow = (c: string, i = 1) => T(c, {emissive: c, emissiveIntensity: i});
  const basic = (c: string, o = 1, extra: THREE.MeshBasicMaterialParameters = {}) => new THREE.MeshBasicMaterial({color: c, transparent: o < 1, opacity: o, fog: false, ...extra});
  const M = {
    wood: e.texMat(P.planks(9), 1, 1), woodDark: e.texMat(P.planks(19), 1, 1, '#b08a64'), brick: e.texMat(P.brick(1), 1, 1), brick2: e.texMat(P.brick(2, 28, 40, 58), 1, 1),
    plaster: e.texMat(P.plaster(6, 40, 82), 1, 1), plasterG: e.texMat(P.plaster(7, 150, 70), 1, 1), plasterB: e.texMat(P.plaster(8, 215, 62), 1, 1),
    plasterW: e.texMat(P.plaster(12, 20, 70), 1, 1), conc: e.texMat(P.plaster(43, 30, 60), 2, 2), trim: T('#f4ecd8'), dark: T('#2f2c38'), metal: T('#9fb7c2'), iron: T('#4a4a58'),
    paper: T('#efe4c4'), cardboard: T('#c8a070'), leather: T('#7a4a2e'), green: T('#2f8f6a'), floorTile: e.texMat(P.sidewalk(21), 3, 3, '#cfd6d8'),
  };
  const box = (p: THREE.Object3D, w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number, cast = true) => e.add(e.tbox(w, h, d, 1), m, x, y, z, p, cast);
  const cyl = (p: THREE.Object3D, rt: number, rb: number, h: number, m: THREE.Material, x: number, y: number, z: number, seg = 14) => e.add(new THREE.CylinderGeometry(rt, rb, h, seg), m, x, y, z, p);
  const sph = (p: THREE.Object3D, r: number, m: THREE.Material, x: number, y: number, z: number) => e.add(new THREE.SphereGeometry(r, 14, 10), m, x, y, z, p, false);
  const signBoard = (parent: THREE.Object3D, text: string, x: number, y: number, z: number, w: number, h: number, o: Parameters<typeof P.sign>[1] = {}) => {
    const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g);
    e.add(e.tbox(w + 0.1, h + 0.1, 0.08, 1), M.dark, 0, 0, 0, g);
    const face = e.add(new THREE.PlaneGeometry(w, h), e.toon({map: P.tex(P.sign(text, {w: Math.round(512 * w / h * 0.5) * 2 || 512, h: 256, ...o}))}), 0, 0, 0.05, g, false);
    face.userData.ndSkip = false; return g;
  };
  const planeTex = (parent: THREE.Object3D, tex: THREE.Texture, w: number, h: number, x: number, y: number, z: number, extra: THREE.MeshToonMaterialParameters = {}) => {
    const m = e.add(new THREE.PlaneGeometry(w, h), e.toon({map: tex, side: THREE.DoubleSide, ...extra}), x, y, z, parent, false); m.userData.ndSkip = false; return m;
  };

  /** a room: floor, back wall with window openings (cx, width, y0, y1), side walls, ceiling. Returns its group */
  const room = (X: number, floor: THREE.Material, wall: THREE.Material, wins: [number, number, number, number][], ceil: THREE.Material = M.plaster) => {
    const g = new THREE.Group(); g.position.set(X, 0, 0); S.add(g);
    box(g, 10.6, 0.2, 13.4, floor, 0, -0.1, 2, false);
    for (const s of [-1, 1]) box(g, 0.3, 5.2, 13.4, wall, s * 5.15, 2.6, 2, false);
    box(g, 10.6, 0.2, 13.4, ceil, 0, 5.3, 2, false);
    // back wall around the window openings
    let x0 = -5.3; const sorted = [...wins].sort((a, b) => a[0] - b[0]);
    for (const [cx, w, y0, y1] of sorted) {
      const a = cx - w / 2, b = cx + w / 2;
      if (a > x0) box(g, a - x0, 5.2, 0.3, wall, (a + x0) / 2, 2.6, -4.15, false);
      box(g, w, y0, 0.3, wall, cx, y0 / 2, -4.15, false); box(g, w, 5.2 - y1, 0.3, wall, cx, (y1 + 5.2) / 2, -4.15, false);
      box(g, w + 0.3, 0.14, 0.4, M.trim, cx, y0 - 0.05, -3.98, false); box(g, w + 0.3, 0.14, 0.4, M.trim, cx, y1 + 0.05, -3.98, false);
      for (const s of [-1, 1]) box(g, 0.14, y1 - y0, 0.4, M.trim, cx + s * (w / 2 + 0.05), (y0 + y1) / 2, -3.98, false);
      const glass = e.add(new THREE.PlaneGeometry(w, y1 - y0), new THREE.MeshToonMaterial({gradientMap: e.grad, color: '#cfe6f2', transparent: true, opacity: 0.18}), cx, (y0 + y1) / 2, -4.1, g, false); glass.userData.ndSkip = true;
      box(g, 0.07, y1 - y0, 0.1, M.trim, cx, (y0 + y1) / 2, -4.08, false); box(g, w, 0.07, 0.1, M.trim, cx, (y0 + y1) / 2 + 0.3, -4.08, false);
      x0 = b;
    }
    if (x0 < 5.3) box(g, 5.3 - x0, 5.2, 0.3, wall, (5.3 + x0) / 2, 2.6, -4.15, false);
    box(g, 10.4, 0.2, 0.1, M.dark, 0, 0.1, -3.95, false);                               // skirting
    for (const s of [-1, 1]) box(g, 0.1, 0.2, 13, M.dark, s * 4.98, 0.1, 2, false);
    return g;
  };
  const wallClock = (parent: THREE.Object3D, x: number, y: number, z: number, ry = 0) => {
    const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; parent.add(g);
    cyl(g, 0.42, 0.42, 0.1, M.trim, 0, 0, 0, 24).rotation.x = Math.PI / 2;
    const [c, gg] = P.canvas(256, 256); gg.fillStyle = '#fbf6e8'; gg.fillRect(0, 0, 256, 256); gg.fillStyle = INKC;
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; gg.beginPath(); gg.arc(128 + Math.sin(a) * 100, 128 - Math.cos(a) * 100, i % 3 ? 5 : 9, 0, 7); gg.fill(); }
    const face = e.add(new THREE.CircleGeometry(0.38, 28), e.toon({map: P.tex(c)}), 0, 0, 0.06, g, false); face.userData.ndSkip = false;
    const mk = (len: number, wd: number, col: string) => { const h = new THREE.Group(); h.position.z = 0.09; g.add(h); const m = e.add(new THREE.BoxGeometry(wd, len, 0.02), T(col), 0, len / 2 - 0.03, 0, h, false); m.userData.ndSkip = true; return h; };
    return {min: mk(0.3, 0.035, '#2a2030'), hr: mk(0.2, 0.05, '#2a2030'), sec: mk(0.34, 0.015, '#8a2a1e')};
  };
  const lampGreen = (parent: THREE.Object3D, x: number, y: number, z: number) => {
    const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g);
    cyl(g, 0.12, 0.14, 0.05, M.dark, 0, 0.025, 0); cyl(g, 0.02, 0.02, 0.42, M.dark, 0, 0.26, 0, 6);
    const shade = e.add(new THREE.ConeGeometry(0.2, 0.17, 14, 1, true), T('#2f9a6a', {side: THREE.DoubleSide, emissive: '#2a8a5a', emissiveIntensity: 0.55}), 0.08, 0.5, 0, g, false); shade.rotation.z = 0.25;
    return shade;
  };

  // ============================== HALL: Arlington Hall ==============================
  const hall = room(HALL_X, M.wood, M.plasterG, [[-3.2, 1.8, 1.0, 3.9], [0, 1.8, 1.0, 3.9], [3.2, 1.8, 1.0, 3.9]]);
  // outside: the brick facade across the yard, a gatepost with the sign
  box(hall, 40, 12, 0.5, M.brick, 0, 6, -11, false); box(hall, 40, 0.4, 3, M.brick2, 0, 0.2, -9.6, false);
  const gate = new THREE.Group(); gate.position.set(0.1, 0, -6.4); hall.add(gate);
  box(gate, 0.8, 2.1, 0.8, M.brick2, 0, 1.05, 0); box(gate, 1.0, 0.2, 1.0, M.trim, 0, 2.2, 0); sph(gate, 0.2, T('#d8cfc0'), 0, 2.45, 0);
  signBoard(gate, 'ARLINGTON HALL', 0, 1.55, 0.48, 1.5, 0.42, {bg: '#f4ecd8', fg: '#2a2030', border: '#2a2030'});
  box(hall, 6, 1.2, 0.5, M.brick2, -3.8, 0.6, -6.9, false);
  const tree = new THREE.Group(); tree.position.set(-3.4, 0, -6); hall.add(tree); cyl(tree, 0.12, 0.18, 2.2, M.leather, 0, 1.1, 0, 7); sph(tree, 0.9, T('#4a8a4a'), 0, 2.5, 0); sph(tree, 0.65, T('#5a9a4a'), 0.5, 2.9, 0.1);
  // the long desks
  const desk = (g: THREE.Object3D, x: number, z: number, w: number, d = 1.0) => {
    box(g, w, 0.08, d, M.woodDark, x, DESK_Y - 0.04, z); box(g, w - 0.2, 0.18, 0.06, M.wood, x, DESK_Y - 0.17, z + d / 2 - 0.05);
    for (const sx of [-1, 1]) box(g, 0.1, DESK_Y - 0.08, d - 0.1, M.wood, x + sx * (w / 2 - 0.1), (DESK_Y - 0.08) / 2, z);
  };
  desk(hall, 0, -1.6, 7.6); desk(hall, -3.0, 2.6, 3.0, 0.9); desk(hall, 2.6, 3.4, 3.2, 0.9);
  const hallLamps: THREE.Mesh[] = [];
  for (const [x, z] of [[-4.3, -1.5], [4.3, -1.5], [-3.6, 2.5], [3.4, 3.4]] as [number, number][]) hallLamps.push(lampGreen(hall, x, DESK_Y, z));
  // typewriters: the keys really bounce
  const typeKeys: THREE.Mesh[] = [];
  for (const [x, z] of [[-2.0, -1.45], [1.8, -1.45], [-2.6, 2.5], [2.0, 3.3]] as [number, number][]) {
    const t = new THREE.Group(); t.position.set(x, DESK_Y, z); hall.add(t);
    box(t, 0.5, 0.16, 0.36, T('#3a3a48'), 0, 0.08, 0); box(t, 0.4, 0.08, 0.1, T('#3a3a48'), 0, 0.2, -0.14); cyl(t, 0.04, 0.04, 0.46, T('#d8d4cc'), 0, 0.27, -0.2, 8).rotation.z = Math.PI / 2;
    for (let k = 0; k < 4; k++) typeKeys.push(sph(t, 0.028, T('#f4ecd8'), -0.15 + k * 0.1, 0.19, 0.1) as THREE.Mesh);
    planeTex(t, P.tex(drawPaper()), 0.26, 0.2, 0, 0.32, -0.16, {}).rotation.x = -0.15;
  }
  function drawPaper() { const [c, g] = P.canvas(128, 100); g.fillStyle = '#f6efd8'; g.fillRect(0, 0, 128, 100); g.fillStyle = '#2a2030'; for (let i = 0; i < 6; i++) g.fillRect(10, 12 + i * 14, 70 + (i * 37) % 40, 5); return c; }
  // filing cabinets + a shelf on the left wall, a notice board and the wall clock on the right
  for (let i = 0; i < 3; i++) {
    const c = new THREE.Group(); c.position.set(-4.5, 0, -2.6 + i * 1.1); hall.add(c); box(c, 0.8, 1.5, 0.9, T('#6f7f8a'), 0, 0.75, 0);
    for (let k = 0; k < 3; k++) { box(c, 0.04, 0.34, 0.7, T('#4a5a66'), 0.42, 0.28 + k * 0.45, 0, false); box(c, 0.05, 0.05, 0.2, M.metal, 0.46, 0.34 + k * 0.45, 0, false); }
  }
  for (let k = 0; k < 3; k++) { box(hall, 0.5, 0.06, 3.2, M.wood, -4.75, 1.9 + k * 0.7, 0.3, false); for (let j = 0; j < 4; j++) box(hall, 0.4, 0.34, 0.5, T(['#c8a070', '#8a9ab4', '#d8c89a', '#a87a5a'][(j + k) % 4]), -4.75, 2.1 + k * 0.7, -0.8 + j * 0.75, false); }
  const hClock = wallClock(hall, 4.95, 3.6, 0.4, -Math.PI / 2);
  box(hall, 0.08, 1.2, 1.8, M.wood, 4.95, 2.0, 2.4, false); for (let i = 0; i < 6; i++) box(hall, 0.04, 0.3, 0.24, T(['#f4ecd8', '#e8d89a', '#d8e4ee'][i % 3]), 4.88, 2.0 + ((i * 7) % 5) * 0.1 - 0.2, 1.8 + (i % 3) * 0.6 + (i > 2 ? 0.1 : 0), false);
  // the ceiling fan
  const fan = new THREE.Group(); fan.position.set(0.5, 4.5, 1.2); hall.add(fan);
  cyl(hall, 0.03, 0.03, 0.8, M.dark, 0.5, 4.95, 1.2, 6); cyl(fan, 0.14, 0.14, 0.12, M.dark, 0, 0, 0);
  for (let i = 0; i < 4; i++) { const b = new THREE.Group(); b.rotation.y = (i / 4) * Math.PI * 2; fan.add(b); box(b, 1.1, 0.03, 0.26, M.wood, 0.7, 0, 0, false); }
  // the cable stack with TOP SECRET, the CABLES IN tray, paper everywhere
  const stackSlabs: THREE.Mesh[] = [];
  for (let i = 0; i < 12; i++) stackSlabs.push(box(hall, 0.62 - (i % 3) * 0.02, 0.05, 0.9, T(i % 2 ? '#efe4c4' : '#e6d9b4'), STACK[0] - HALL_X + ((i * 7) % 5 - 2) * 0.012, DESK_Y + 0.03 + i * 0.052, STACK[2], false));
  const topSecret = signBoard(hall, 'TOP SECRET', STACK[0] - HALL_X, DESK_Y + 0.36, STACK[2] + 0.5, 0.56, 0.2, {bg: '#efe4c4', fg: '#8a1c1c', border: '#8a1c1c', aged: false});
  topSecret.rotation.x = -0.2;
  const tray = new THREE.Group(); tray.position.set(TRAY[0] - HALL_X, DESK_Y, TRAY[2]); hall.add(tray);
  for (let i = 0; i < 6; i++) box(tray, 0.04, 0.2, 0.7, M.metal, -0.36 + i * 0.144, 0.1, 0, false);
  for (const z of [-0.35, 0.35]) box(tray, 0.8, 0.04, 0.04, M.metal, 0, 0.2, z, false);
  box(tray, 0.8, 0.03, 0.7, M.metal, 0, 0.02, 0, false); for (let i = 0; i < 3; i++) box(tray, 0.6, 0.04, 0.5, T('#efe4c4'), 0, 0.05 + i * 0.045, 0, false);
  signBoard(tray, 'CABLES IN', 0, 0.38, 0.4, 0.6, 0.18, {bg: '#d8c89a', fg: '#2a2030', border: '#2a2030'});
  for (let i = 0; i < 9; i++) { const pp = box(hall, 0.4, 0.03, 0.5, T('#efe4c4'), -4 + (i % 4) * 0.5 + (i > 3 ? 7.4 : 0), 0.02, 4.2 + (i % 3) * 0.6, false); pp.rotation.y = i * 1.3; }
  const bin = cyl(hall, 0.22, 0.17, 0.5, M.metal, 4.3, 0.25, 0.6); void bin;
  const motes: THREE.Mesh[] = []; for (let i = 0; i < 14; i++) { const m = sph(hall, 0.025, basic('#fff6d8', 0.7) as unknown as THREE.Material, 0, 1, 0); m.userData.ndSkip = true; m.userData.base = new THREE.Vector3(-4 + (i * 0.61) % 8, 1.2 + (i * 0.37) % 2.6, -2 + (i * 0.83) % 7); motes.push(m); }
  // the two cables the codebreaker compares (live canvases) + a held cable + the dump bundle
  const cmpL = mkCv(CAB_W, CAB_H), cmpR = mkCv(CAB_W, CAB_H), heldCv = mkCv(CAB_W, CAB_H), padCv = mkCv(CAB_W, CAB_H);
  drawCable(cmpL.g, 11, 0, 'CABLE 1943'); drawCable(cmpR.g, 12, 0, 'CABLE 1943'); drawCable(heldCv.g, 13, 0, 'CABLE 1943', false); drawCable(padCv.g, 5, 0, 'PAD NO. 7');
  const mkCable = (cv: Cv, w = 0.5, h = 1.0) => { const g = new THREE.Group(); S.add(g); const m = planeTex(g, cv.tex, w, h, 0, 0, 0); void m; box(g, w + 0.03, h + 0.03, 0.012, T('#bfb190'), 0, 0, -0.01, false); g.visible = false; return g; };
  const cableL = mkCable(cmpL), cableR = mkCable(cmpR), heldCable = mkCable(heldCv), dumpBundle = new THREE.Group(); S.add(dumpBundle);
  for (let i = 0; i < 4; i++) box(dumpBundle, 0.6, 0.05, 0.9, T('#efe4c4'), 0, i * 0.052, 0, false); dumpBundle.visible = false;

  // ============================== FACT: the Soviet print shop ==============================
  const fact = room(FACT_X, M.conc, M.brick2, [[-3.3, 1.7, 1.2, 3.8]], T('#6a5a4a'));
  // snowy yard outside
  box(fact, 40, 0.3, 24, T('#f2f6fa'), 0, -0.2, -16, false); box(fact, 40, 10, 0.5, T('#6a7a96'), 0, 5, -26, false);
  for (let i = 0; i < 4; i++) { const h = new THREE.Group(); h.position.set(-8 + i * 4.4, 0, -14); fact.add(h); box(h, 3, 3 + (i % 2) * 1.5, 3, [M.brick, M.brick2][i % 2], 0, 1.8, 0, false); e.add(new THREE.ConeGeometry(2.4, 1.2, 4), T('#f4f6fa'), 0, 4 + (i % 2) * 1.5, 0, h, false).rotation.y = Math.PI / 4; }
  const snow: THREE.Mesh[] = []; for (let i = 0; i < 30; i++) { const m = sph(fact, 0.05, basic('#ffffff') as unknown as THREE.Material, 0, 0, 0); m.userData.ndSkip = true; m.userData.base = new THREE.Vector3(-9 + (i * 1.37) % 12, 0, -4.5 - (i * 0.91) % 5); snow.push(m); }
  // the iron printing press
  const press = new THREE.Group(); press.position.set(PRESS[0] - FACT_X, 0, PRESS[2]); fact.add(press);
  box(press, 3.4, 0.5, 1.6, M.iron, 0, 0.25, 0); box(press, 3.0, 1.2, 1.3, T('#5a5a6a'), 0, 1.1, 0); box(press, 3.2, 0.2, 1.5, M.iron, 0, 1.8, 0);
  for (const s of [-1, 1]) { box(press, 0.25, 1.9, 1.5, M.iron, s * 1.5, 1.0, 0); }
  const rollers: THREE.Mesh[] = [];
  for (let i = 0; i < 3; i++) { const r = cyl(press, 0.22, 0.22, 2.7, i === 1 ? T('#2a2a38') : M.metal, 0, 1.0 + i * 0.28, 0.72, 16); r.rotation.z = Math.PI / 2; rollers.push(r); }
  box(press, 2.2, 0.06, 0.6, T('#d8cfb4'), 0, 0.98, 1.05, false);                                   // the feed table where pages come out
  const flywheel = new THREE.Group(); flywheel.position.set(1.8, 1.3, 0.1); press.add(flywheel);
  cyl(flywheel, 0.55, 0.55, 0.1, M.iron, 0, 0, 0, 20).rotation.x = Math.PI / 2; for (let i = 0; i < 4; i++) { const sp = box(flywheel, 0.9, 0.08, 0.14, T('#7a7a88'), 0, 0, 0.04, false); sp.rotation.z = (i / 4) * Math.PI; }
  const outPages: THREE.Group[] = [];
  for (let i = 0; i < 2; i++) { const g = new THREE.Group(); S.add(g); planeTex(g, padCv.tex, 0.5, 0.78, 0, 0, 0); box(g, 0.53, 0.81, 0.012, T('#bfb190'), 0, 0, -0.01, false); g.visible = false; outPages.push(g); }
  // shelves of small pads, barrels, crates, a hanging bare bulb
  for (let k = 0; k < 3; k++) { box(fact, 3.2, 0.08, 0.6, M.wood, 3.1, 1.0 + k * 0.85, -3.5, false); for (let j = 0; j < 8; j++) box(fact, 0.3, 0.3, 0.4, T(['#efe4c4', '#d8c89a', '#c8d4e0'][(j + k) % 3]), 1.9 + j * 0.34, 1.19 + k * 0.85, -3.5, false); }
  const padLabel = new THREE.Group(); padLabel.position.set(FC(-1.0, 0, 0)[0] - FACT_X, 0, 0.9); fact.add(padLabel);
  for (let i = 0; i < 5; i++) box(padLabel, 0.5, 0.05, 0.7, T('#efe4c4'), 0, 0.03 + i * 0.052, 0, false);
  box(padLabel, 0.54, 0.02, 0.74, T('#3a3a48'), 0, 0.0, 0, false);
  signBoard(padLabel, 'PAD NO. SEVEN', 0, 0.55, 0.15, 0.9, 0.26, {bg: '#efe4c4', fg: '#2a2030', border: '#2a2030'});
  for (const [x, z] of [[-4.2, -2.4], [-3.4, -3.2], [4.2, -2.0], [4.4, 0.4]] as [number, number][]) { cyl(fact, 0.45, 0.45, 1.0, T('#3a3a48'), x, 0.5, z, 16); cyl(fact, 0.46, 0.46, 0.08, M.metal, x, 0.7, z, 16); cyl(fact, 0.46, 0.46, 0.08, M.metal, x, 0.3, z, 16); }
  for (const [x, z, s] of [[-4.2, 0.2, 1], [-4.2, 1.2, 0.8], [3.4, 2.4, 1], [-1.2, -3.2, 1.2]] as [number, number, number][]) box(fact, 0.9 * s, 0.9 * s, 0.9 * s, M.wood, x, 0.45 * s, z);
  const bulb = new THREE.Group(); bulb.position.set(0.4, 5.0, -0.5); fact.add(bulb);
  cyl(bulb, 0.01, 0.01, 1.5, M.dark, 0, -0.75, 0, 5); sph(bulb, 0.16, glow('#fff0b8', 1.4), 0, -1.55, 0); cyl(bulb, 0.07, 0.07, 0.12, M.metal, 0, -1.4, 0, 8);
  const hookCv = mkCv(1024, 400);
  { const g = hookCv.g; g.fillStyle = '#f4e3b5'; g.fillRect(0, 0, 1024, 400); g.strokeStyle = '#2a2030'; g.lineWidth = 18; g.strokeRect(14, 14, 996, 372); g.fillStyle = '#2a2030'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '170px "Lilita One"'; g.fillText('SAME PAGE,', 512, 126); g.font = '150px "Lilita One"'; g.fillText('PRINTED TWICE', 512, 286); }
  const hookSign = new THREE.Group(); hookSign.position.set(0.5, 3.6, -0.2); fact.add(hookSign);
  box(hookSign, 3.5, 1.4, 0.1, M.dark, 0, 0, 0); planeTex(hookSign, hookCv.tex, 3.38, 1.3, 0, 0, 0.06);
  for (const s of [-1, 1]) cyl(hookSign, 0.015, 0.015, 1.2, M.dark, s * 1.5, 1.3, 0, 5);
  const ledger = new THREE.Group(); ledger.position.set(2.0, DESK_Y, 1.4); fact.add(ledger);
  box(fact, 1.6, 0.08, 0.9, M.woodDark, 3.6, DESK_Y - 0.04, 1.4); for (const sx of [-1, 1]) box(fact, 0.1, DESK_Y - 0.08, 0.8, M.wood, 3.6 + sx * 0.7, (DESK_Y - 0.08) / 2, 1.4);
  ledger.position.set(3.6, DESK_Y, 1.4); box(ledger, 0.6, 0.06, 0.45, T('#7a2a2a'), 0, 0.03, 0); box(ledger, 0.55, 0.05, 0.4, T('#efe4c4'), 0.0, 0.08, 0, false);
  const spies: THREE.Group[] = [];
  for (let i = 0; i < 4; i++) { const s = new THREE.Group(); S.add(s); e.add(new THREE.ConeGeometry(0.12, 0.34, 10), T('#3a3a48'), 0, 0.17, 0, s, false); sph(s, 0.07, T('#d8cfc0'), 0, 0.4, 0); cyl(s, 0.1, 0.1, 0.02, T('#2a2a34'), 0, 0.47, 0, 10); cyl(s, 0.06, 0.06, 0.07, T('#2a2a34'), 0, 0.5, 0, 10); s.visible = false; spies.push(s); }
  const coinMat = T('#e8a23a', {emissive: '#7a4a00', emissiveIntensity: 0.35});
  const coins: THREE.Mesh[] = []; for (let i = 0; i < 16; i++) coins.push(e.add(new THREE.CylinderGeometry(0.07, 0.07, 0.02, 16), coinMat, 0, -50, 0, S, false));

  // ============================== IN: the "You see," cutaway ==============================
  const inner = room(IN_X, T('#5a4a8c'), T('#6a5aa8'), [], T('#4a3a7a'));
  box(inner, 10, 0.1, 6, T('#8a78c4'), 0, 0.05, -1.2, false);
  for (let i = 0; i < 6; i++) { const col = e.add(new THREE.CylinderGeometry(0.2, 0.2, 5, 10), T('#8a78c4'), 0, 0, 0, inner); col.position.set(-4.4 + i * 1.76, 2.5, -3.7); }
  const digitsWall = mkCv(1024, 256); { const g = digitsWall.g; g.fillStyle = '#4a3a7a'; g.fillRect(0, 0, 1024, 256); g.fillStyle = '#b8a8f0'; g.font = '46px "Lilita One"'; g.textAlign = 'left'; const r = P.rng(31); for (let y = 0; y < 5; y++) { let s = ''; for (let i = 0; i < 22; i++) s += Math.floor(r() * 10) + (i % 5 === 4 ? ' ' : ''); g.fillText(s, 10, 36 + y * 50); } }
  planeTex(inner, digitsWall.tex, 8, 2, 0, 3.4, -3.95);
  // the giant pad
  const padBig = new THREE.Group(); padBig.position.set(PADBIG[0] - IN_X, 0, PADBIG[2]); inner.add(padBig);
  box(padBig, 1.5, 0.12, 2.0, T('#3a3a48'), 0, 0.06, 0);
  const padSlabs: THREE.Mesh[] = []; for (let i = 0; i < 12; i++) padSlabs.push(box(padBig, 1.4, 0.05, 1.9, T(i % 2 ? '#efe4c4' : '#e6d9b4'), 0, 0.15 + i * 0.052, 0, false));
  box(padBig, 1.5, 0.1, 0.25, T('#3a3a48'), 0, 0.82, -0.9, false);
  signBoard(padBig, 'PAD NO. SEVEN', 0, 0.3, 1.02, 1.0, 0.28, {bg: '#efe4c4', fg: '#2a2030', border: '#2a2030'});
  const tornPage = new THREE.Group(); S.add(tornPage); planeTex(tornPage, padCv.tex, 1.0, 1.55, 0, 0, 0); box(tornPage, 1.04, 1.59, 0.012, T('#bfb190'), 0, 0, -0.01, false); tornPage.visible = false;
  // the locked box
  const lockBox = new THREE.Group(); lockBox.position.set(LOCKBOX[0] - IN_X, 0, LOCKBOX[2]); inner.add(lockBox);
  box(lockBox, 1.6, 1.1, 1.1, T('#6f7f8a'), 0, 0.55, 0); box(lockBox, 1.7, 0.18, 1.2, T('#4a5a66'), 0, 1.2, 0); box(lockBox, 0.12, 1.1, 1.14, T('#4a5a66'), -0.5, 0.55, 0, false); box(lockBox, 0.12, 1.1, 1.14, T('#4a5a66'), 0.5, 0.55, 0, false);
  const padlock = new THREE.Group(); padlock.position.set(0, 0.95, 0.62); lockBox.add(padlock);
  box(padlock, 0.34, 0.3, 0.14, T('#e8b43a'), 0, 0, 0); e.add(new THREE.TorusGeometry(0.11, 0.035, 8, 16, Math.PI), T('#c8c8d0'), 0, 0.15, 0, padlock, false);
  // the key number and the two cables that slide together
  const keyCv = mkCv(512, 256); { const g = keyCv.g; g.fillStyle = '#ffe9a8'; g.fillRect(0, 0, 512, 256); g.strokeStyle = '#2a2030'; g.lineWidth = 14; g.strokeRect(10, 10, 492, 236); g.fillStyle = '#2a2030'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '70px "Lilita One"'; g.fillText('KEY', 256, 70); g.font = '120px "Lilita One"'; g.fillText('58317', 256, 176); }
  const keyTag = new THREE.Group(); S.add(keyTag); planeTex(keyTag, keyCv.tex, 1.3, 0.65, 0, 0, 0); keyTag.visible = false;
  const cabP = mkCable(cmpL, 0.9, 1.5), cabQ = mkCable(cmpR, 0.9, 1.5);
  const tickCv = mkCv(256, 256); { const g = tickCv.g; g.fillStyle = '#e8f4e0'; g.fillRect(0, 0, 256, 256); g.strokeStyle = '#1e9e55'; g.lineWidth = 26; g.lineCap = 'round'; g.beginPath(); g.moveTo(60, 130); g.lineTo(110, 190); g.lineTo(200, 70); g.stroke(); }

  // ============================== DOORS: one key, two doors (the analogy) ==============================
  const doors = room(DOOR_X, T('#c8b48a'), M.plasterW, [], M.plaster);
  box(doors, 10.4, 0.5, 0.3, T('#8a5a3a'), 0, 0.25, -3.9, false);
  const mkDoor = (x: number, col: string, label: string) => {
    const base = new THREE.Group(); base.position.set(x - DOOR_X, 0, DOORA[2]); doors.add(base);
    box(base, 1.9, 3.3, 0.2, T('#4a3a2a'), 0, 1.65, -0.05); const glw = e.add(new THREE.PlaneGeometry(1.5, 3.0), basic('#fff0b8', 1), 0, 1.5, 0.07, base, false); glw.userData.ndSkip = true; glw.visible = false;
    const piv = new THREE.Group(); piv.position.set(-0.78, 0, 0.1); base.add(piv);
    box(piv, 1.56, 3.0, 0.12, T(col), 0.78, 1.5, 0); box(piv, 1.2, 1.1, 0.04, T('#ffffff', {transparent: true, opacity: 0.25}), 0.78, 2.1, 0.08, false); box(piv, 1.2, 1.1, 0.04, T('#ffffff', {transparent: true, opacity: 0.25}), 0.78, 0.8, 0.08, false);
    cyl(piv, 0.1, 0.1, 0.16, T('#e8b43a'), 1.3, 1.3, 0.1, 10).rotation.x = Math.PI / 2; box(piv, 0.14, 0.04, 0.05, T('#2a2030'), 1.3, 1.3, 0.19, false);
    signBoard(base, label, 0, 3.6, 0.06, 1.3, 0.34, {bg: '#f4ecd8', fg: '#2a2030', border: '#2a2030'});
    return {piv, glw};
  };
  const dA = mkDoor(DOORA[0], '#d9683a', 'ROOM A'), dB = mkDoor(DOORB[0], '#3a8fc4', 'ROOM B');
  box(doors, 4.0, 0.1, 6, T('#8a3a3a'), 0, 0.06, 0.4, false);                                    // runner rug
  const bigKey = new THREE.Group(); S.add(bigKey);
  { const gold = T('#f2c23a', {emissive: '#a87a10', emissiveIntensity: 0.4}); e.add(new THREE.TorusGeometry(0.36, 0.1, 10, 22), gold, 0, 0.62, 0, bigKey, false); cyl(bigKey, 0.06, 0.06, 1.0, gold, 0, -0.1, 0, 8); box(bigKey, 0.3, 0.1, 0.08, gold, 0.14, -0.4, 0, false); box(bigKey, 0.22, 0.1, 0.08, gold, 0.11, -0.2, 0, false); }
  bigKey.visible = false;
  for (let i = 0; i < 5; i++) { const pl = new THREE.Group(); pl.position.set(-4.2 + i * 2.1, 0, 3.4 + (i % 2)); doors.add(pl); cyl(pl, 0.3, 0.22, 0.5, T('#a05a3a'), 0, 0.25, 0, 12); sph(pl, 0.38, T('#4a9a5a'), 0, 0.85, 0); }

  // ============================== OFF: Gardner's night office ==============================
  const office = room(OFF_X, M.woodDark, M.plasterB, [[2.6, 2.2, 1.2, 3.8]], T('#3a4a7a'));
  // the city outside: night buildings with lit windows
  const cityWin: THREE.Mesh[] = [];
  for (let i = 0; i < 9; i++) { const b = new THREE.Group(); b.position.set(-14 + i * 3.4, 0, -12 - (i % 3) * 3); office.add(b); const h = 5 + (i * 7) % 8; box(b, 2.8, h, 2.8, T(['#3a4a7a', '#44558a', '#2f3f6a'][i % 3]), 0, h / 2, 0, false);
    for (let k = 0; k < 6; k++) cityWin.push(box(b, 0.3, 0.4, 0.05, glow('#ffd88a', 1), -0.8 + (k % 3) * 0.8, 1.2 + Math.floor(k / 3) * 1.6 + (i % 2), 1.42, false)); }
  // the desk with cables and the Russian codebook
  desk(office, 0, -1.9, 4.2, 1.1);
  for (let i = 0; i < 3; i++) box(office, 0.55, 0.05 + i * 0.01, 0.8, T('#efe4c4'), -1.5 + i * 0.1, DESK_Y + 0.03 + i * 0.05, -1.7, false);
  const bookCv = mkCv(512, 384);
  const drawBook = (n: number) => { const g = bookCv.g; g.fillStyle = '#efe4c4'; g.fillRect(0, 0, 512, 384); g.fillStyle = INKC; g.fillRect(254, 0, 4, 384); g.font = '26px "Lilita One"'; g.textAlign = 'left'; g.textBaseline = 'middle';
    const r = P.rng(5), ru = ['ZVEZDA', 'ATOM', 'GOROD', 'NOCH', 'KLYUCH', 'DENGI', 'ZAVOD', 'PISMO'], en = ['STAR', 'ATOM', 'CITY', 'NIGHT', 'KEY', 'MONEY', 'PLANT', 'LETTER'];
    for (let i = 0; i < 8; i++) { const y = 30 + i * 44; g.fillStyle = '#7a8a9a'; g.fillText(ru[i], 20 + r() * 4, y); g.fillText(String(10000 + Math.floor(r() * 80000)), 130, y - 1);
      if (i < n) { g.fillStyle = '#2a2030'; g.fillText(en[i], 280, y); g.strokeStyle = '#2a2030'; g.lineWidth = 3; g.beginPath(); g.moveTo(272, y + 14); g.lineTo(480, y + 14); g.stroke(); } }
    bookCv.tex.needsUpdate = true; };
  drawBook(0);
  const book = new THREE.Group(); book.position.set(-0.3, DESK_Y + 0.06, -1.55); book.rotation.x = -0.12; office.add(book);
  box(book, 1.12, 0.06, 0.84, T('#7a2a2a'), 0, -0.01, 0, false); const bp = planeTex(book, bookCv.tex, 1.04, 0.78, 0, 0.03, 0); bp.rotation.x = -Math.PI / 2;
  const oLamp = new THREE.Group(); oLamp.position.set(1.4, DESK_Y, -2.2); office.add(oLamp);
  cyl(oLamp, 0.14, 0.17, 0.06, M.dark, 0, 0.03, 0); cyl(oLamp, 0.02, 0.02, 0.55, M.dark, 0, 0.3, 0, 6);
  const oShade = e.add(new THREE.ConeGeometry(0.24, 0.22, 14, 1, true), T('#f4c24a', {side: THREE.DoubleSide, emissive: '#f4a21a', emissiveIntensity: 0.9}), -0.08, 0.62, 0, oLamp, false); oShade.rotation.z = 0.3;
  const oBulb = sph(oLamp, 0.07, glow('#fff6c8', 1.4), -0.1, 0.56, 0);
  // the chalkboard
  const chalk = mkCv(512, 320); { const g = chalk.g; g.fillStyle = '#2f4a40'; g.fillRect(0, 0, 512, 320); g.strokeStyle = '#d8d4c4'; g.fillStyle = '#e8e4d4'; g.font = '40px "Lilita One"'; g.textAlign = 'left'; g.lineWidth = 5;
    ['1943   1944   1945', 'ZVEZDA = STAR', '31842 = ATOM', 'ENORMOZ = ?', 'NOCH = NIGHT'].forEach((s, i) => g.fillText(s, 26, 50 + i * 58)); g.strokeRect(6, 6, 500, 308); }
  const chalkB = new THREE.Group(); chalkB.position.set(-3.3, 2.5, -3.82); office.add(chalkB); box(chalkB, 2.5, 1.7, 0.08, T('#6a4a2a'), 0, 0, 0, false); planeTex(chalkB, chalk.tex, 2.34, 1.54, 0, 0, 0.05);
  // the pinboard with Fuchs's photo
  const photoCv = mkCv(256, 320); portrait(photoCv.g); photoCv.tex.needsUpdate = true;
  const pin = new THREE.Group(); pin.position.set(OFF_X + 0 - OFF_X, 2.5, -3.82); pin.position.x = -0.2; office.add(pin);
  box(pin, 2.0, 1.8, 0.08, T('#b88a58'), 0, 0, 0, false); box(pin, 0.55, 0.72, 0.03, T('#f4ecd8'), 0, 0.05, 0.06, false); planeTex(pin, photoCv.tex, 0.46, 0.58, 0, 0.07, 0.09);
  signBoard(pin, 'KLAUS FUCHS', 0, -0.52, 0.08, 0.9, 0.2, {bg: '#f4ecd8', fg: '#2a2030', border: '#2a2030', aged: false});
  signBoard(pin, 'LOS ALAMOS', -0.62, 0.62, 0.08, 0.6, 0.16, {bg: '#e8dcb8', fg: '#2a2030', border: '#2a2030'});
  signBoard(pin, 'MANHATTAN PROJECT', 0.55, 0.62, 0.08, 0.7, 0.16, {bg: '#e8dcb8', fg: '#2a2030', border: '#2a2030'});
  const oClock = wallClock(office, 4.95, 3.7, -1.0, -Math.PI / 2);
  // rising stacks of decoded cables (line 22) and the decoded page (live canvas)
  const towers: THREE.Mesh[] = [];
  for (let i = 0; i < 6; i++) { const t = box(office, 0.8, 1.0, 0.6, T(['#efe4c4', '#e6d9b4', '#d8c89a'][i % 3]), -3.4 + i * 1.4, 0.0, 1.0 - (i % 2) * 1.6 + 0.0, false); t.userData.x = -3.4 + i * 1.4; towers.push(t); t.visible = false; }
  const decCv = mkCv(384, 512); drawDecoded(decCv.g, 0, 0);
  const decoded = new THREE.Group(); S.add(decoded); planeTex(decoded, decCv.tex, 0.66, 0.88, 0, 0, 0); box(decoded, 0.69, 0.91, 0.012, T('#bfb190'), 0, 0, -0.01, false); decoded.visible = false;
  const envelope = new THREE.Group(); S.add(envelope); box(envelope, 0.46, 0.04, 0.3, T('#f4e8c8'), 0, 0, 0, false); box(envelope, 0.2, 0.045, 0.1, T('#c4602a'), 0, 0.005, 0, false); envelope.visible = false;
  const moscowBag = new THREE.Group(); moscowBag.position.set(1.7, DESK_Y, -2.0); office.add(moscowBag); box(moscowBag, 0.8, 0.5, 0.5, T('#5a4a3a'), 0, 0.25, 0); box(moscowBag, 0.7, 0.04, 0.4, T('#3a2a1a'), 0, 0.5, 0, false);
  signBoard(moscowBag, 'TO MOSCOW', 0, 0.3, 0.27, 0.6, 0.18, {bg: '#e8dcb8', fg: '#2a2030', border: '#2a2030'});
  const oSmoke = new THREE.Group(); void oSmoke;
  // the codebook "ashtray" with a cigarette that smokes
  const tray2 = new THREE.Group(); tray2.position.set(1.0, DESK_Y, -1.55); office.add(tray2); cyl(tray2, 0.13, 0.11, 0.04, T('#8a8f9a'), 0, 0.02, 0, 12); box(tray2, 0.16, 0.015, 0.02, T('#f4f4f6'), 0, 0.05, 0, false);

  // ============================== CONF: the rainy interview room ==============================
  const conf = room(CONF_X, M.floorTile, T('#8a9a9a'), [[0, 2.6, 1.2, 3.8]], T('#6a7a7a'));
  box(conf, 30, 12, 0.5, T('#5a6a80'), 0, 6, -9, false); for (let i = 0; i < 8; i++) box(conf, 1.2, 1.6, 0.1, glow('#e8c88a', 0.5), -7 + i * 2, 3 + (i % 3) * 2, -8.7, false);
  const rain: THREE.Mesh[] = [];
  for (let i = 0; i < 26; i++) { const m = e.add(new THREE.PlaneGeometry(0.03, 0.34), basic('#e8f2ff', 0.55), 0, 0, -4.02, conf, false); m.userData.ndSkip = true; m.userData.base = new THREE.Vector3(-1.2 + (i * 0.4157) % 2.4, 0, i); rain.push(m); }
  desk(conf, 0, -1.2, 3.0, 1.2);
  for (const x of [-1.2, 1.2]) { const ch = new THREE.Group(); ch.position.set(x, 0, 0.5); conf.add(ch); box(ch, 0.7, 0.08, 0.7, M.wood, 0, 0.5, 0); box(ch, 0.7, 0.8, 0.08, M.wood, 0, 0.95, x < 0 ? -0.3 : -0.3); for (const [dx, dz] of [[-0.3, -0.3], [0.3, -0.3], [-0.3, 0.3], [0.3, 0.3]]) box(ch, 0.06, 0.5, 0.06, M.wood, dx, 0.25, dz, false); }
  const cLamp = new THREE.Group(); cLamp.position.set(-1.0, DESK_Y, -1.4); conf.add(cLamp);
  cyl(cLamp, 0.14, 0.17, 0.06, M.dark, 0, 0.03, 0); cyl(cLamp, 0.02, 0.02, 0.5, M.dark, 0, 0.28, 0, 6);
  const cShade = e.add(new THREE.ConeGeometry(0.22, 0.2, 14, 1, true), T('#f4e8c8', {side: THREE.DoubleSide, emissive: '#ffe9a8', emissiveIntensity: 0.9}), 0.1, 0.56, 0, cLamp, false); cShade.rotation.z = -0.3; sph(cLamp, 0.06, glow('#fff6c8', 1.5), 0.1, 0.5, 0);
  const cClock = wallClock(conf, -4.95, 3.5, -1.0, Math.PI / 2);
  for (let i = 0; i < 4; i++) box(conf, 0.5, 0.04 + 0.002 * i, 0.7, T('#efe4c4'), 1.0 + (i % 2) * 0.04, DESK_Y + 0.03 + i * 0.045, -1.0, false);
  const cabCv = mkCv(CAB_W, CAB_H); drawCable(cabCv.g, 12, 0, 'CABLE 1943');
  const confCv = mkCv(384, 512);
  const drawConfession = (n: number) => { const g = confCv.g; g.fillStyle = '#f3ead0'; g.fillRect(0, 0, 384, 512); g.fillStyle = INKC; g.font = '34px "Lilita One"'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('STATEMENT', 192, 36); g.fillRect(24, 62, 336, 4);
    for (let i = 0; i < 7; i++) g.fillRect(34, 100 + i * 34, 250 + (i * 53) % 90, 6);
    if (n > 0) { g.strokeStyle = '#1a2a7a'; g.lineWidth = 7; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); const pts = [[60, 440], [90, 392], [110, 450], [130, 400], [160, 446], [200, 410], [250, 436], [320, 404]]; const m = Math.max(2, Math.ceil(pts.length * Math.min(1, n))); pts.slice(0, m).forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); }
    confCv.tex.needsUpdate = true; };
  drawConfession(0);
  const confPaper = new THREE.Group(); S.add(confPaper); planeTex(confPaper, confCv.tex, 0.66, 0.88, 0, 0, 0); box(confPaper, 0.69, 0.91, 0.012, T('#bfb190'), 0, 0, -0.01, false); confPaper.visible = false;
  const pen = new THREE.Group(); S.add(pen); cyl(pen, 0.018, 0.018, 0.34, T('#1a2a7a'), 0, 0, 0, 8); e.add(new THREE.ConeGeometry(0.018, 0.06, 8), T('#d8d8e0'), 0, -0.2, 0, pen, false); pen.visible = false;
  const pairA = new THREE.Group(), pairB = new THREE.Group(); S.add(pairA); S.add(pairB);
  const pairCv = mkCv(CAB_W, CAB_H); drawCable(pairCv.g, 5, 4, 'PAD NO. 7');
  for (const pg of [pairA, pairB]) { planeTex(pg, pairCv.tex, 0.6, 1.2, 0, 0, 0); box(pg, 0.63, 1.23, 0.012, T('#bfb190'), 0, 0, -0.01, false); pg.visible = false; }
  const pairGlow = e.add(new THREE.PlaneGeometry(1.5, 1.5), basic('#fff0b8', 0.28), 0, 0, 0, S, false); pairGlow.userData.ndSkip = true; pairGlow.visible = false;

  // ============================== shared FX ==============================
  const puffMat = new THREE.MeshToonMaterial({gradientMap: e.grad, color: '#f2eee8', transparent: true, opacity: 0.8});
  const puffs: THREE.Mesh[] = []; for (let i = 0; i < 36; i++) puffs.push(e.add(new THREE.SphereGeometry(0.2, 12, 10), puffMat.clone(), 0, -60, 0, S, false));
  const sweat: THREE.Mesh[] = []; for (let i = 0; i < 4; i++) { const m = e.add(new THREE.SphereGeometry(0.06, 10, 8), T('#9fd4f0'), 0, -60, 0, S, false); m.scale.set(1, 1.5, 1); sweat.push(m); }
  const pipeG = new THREE.Group(); S.add(pipeG); cyl(pipeG, 0.035, 0.035, 0.34, T('#4a2a1a'), 0, 0, 0, 8).rotation.z = Math.PI / 2; cyl(pipeG, 0.09, 0.07, 0.16, T('#4a2a1a'), 0.17, 0.08, 0, 10); pipeG.visible = false;
  const ring = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({color: ACCENT, depthTest: false, depthWrite: false, transparent: true, fog: false, side: THREE.DoubleSide}));
  ring.renderOrder = 50; ring.frustumCulled = false; ring.userData.ndSkip = true; ring.visible = false; S.add(ring);
  // foreground wipes: big 3D panels the story slides past the lens while the room swaps behind them
  const wipeCv = mkCv(512, 1024); { const g = wipeCv.g; drawCable(g, 99, 0, 'CABLE', false); }
  const wipeCv2 = mkCv(512, 1024); { const g = wipeCv2.g; drawCable(g, 57, 0, 'CABLE 1943', false); }
  const wipeMats = [e.toon({map: wipeCv.tex, side: THREE.DoubleSide}), T('#2a2030', {side: THREE.DoubleSide}), e.toon({map: P.tex(P.planks(31)), side: THREE.DoubleSide}), e.toon({map: wipeCv2.tex, side: THREE.DoubleSide}), e.toon({map: P.tex(P.planks(32)), side: THREE.DoubleSide, color: '#8aa0b8'})];
  const wipes: THREE.Group[] = wipeMats.map((mm) => {
    const g = new THREE.Group(); g.visible = false; S.add(g);
    const m = e.add(new THREE.PlaneGeometry(2.6, 5.2), mm, 0, 0, 0, g, false); m.userData.ndSkip = false;
    box(g, 2.7, 0.12, 0.1, M.dark, 0, 2.6, 0, false); box(g, 2.7, 0.12, 0.1, M.dark, 0, -2.6, 0, false);
    return g;
  });
  return {
    hall, fact, inner, doors, office, conf,
    hallLamps, typeKeys, hClock, fan, stackSlabs, topSecret, tray, motes, cmpL, cmpR, heldCv, cableL, cableR, heldCable, dumpBundle,
    snow, rollers, flywheel, outPages, bulb, hookSign, ledger, spies, coins, padCv, padLabel,
    padBig, padSlabs, tornPage, lockBox, padlock, keyTag, cabP, cabQ, tickCv,
    dA, dB, bigKey,
    cityWin, oLamp, oShade, oBulb, bookCv, drawBook, oClock, towers, decCv, decoded, envelope, moscowBag, pin,
    rain, cClock, confCv, drawConfession, confPaper, pen, pairA, pairB, pairGlow, cShade, cLamp,
    puffs, sweat, pipeG, ring, wipes, cabCv,
  };
}
export type World = ReturnType<typeof buildWorld>;
