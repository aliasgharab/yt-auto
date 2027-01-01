// World for "lorenztwice": five little sets far apart along x (the camera wipes between them):
// the Athens radio hut, the Vienna receiving room, the British night office, the strip desk (macro + projector)
// and the tailor's loft for the analogy. Everything except the characters is real 3D with the kit's ink outline.
import * as THREE from 'three';
import {ToonEngine} from '../../toon/engine';
import * as P from '../../toon/paint';
import {V3} from '../../toon/motion';

export const O_HUT: V3 = [0, 0, 0], O_VIE: V3 = [60, 0, 0], O_OFF: V3 = [120, 0, 0], O_DSK: V3 = [180, 0, 0], O_TLR: V3 = [240, 0, 0];
export const ORIGINS = [O_HUT, O_VIE, O_OFF, O_DSK, O_TLR];
export const ROOM_H = 3.3, TOP = 0.85;           // ceiling and the desk tops (people are ~1.6 m tall)
/** Errata's accent red: ONLY the hand-drawn ring on the strips uses it */
export const ACCENT = '#FF2A2A';
export const NSTRIP = 50, STRIP_W = 3.5, CELL = STRIP_W / NSTRIP, DIFF_AT = 26;

const ALPHA = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const letterAt = (r: () => number) => ALPHA[Math.floor(r() * 26)];
export const STRIP_A = (() => { const r = P.rng(71); return Array.from({length: NSTRIP}, () => letterAt(r)); })();
export const STRIP_B = (() => { const r = P.rng(72); return STRIP_A.map((l, i) => (i < DIFF_AT ? l : ((letterAt(r) === l ? 'Q' : letterAt(r))))); })();
export const MISMATCH = STRIP_A.map((l, i) => i >= DIFF_AT && STRIP_B[i] !== l);

export type World = {
  tape1: THREE.Mesh; tape2: THREE.Mesh; tapeMats: THREE.MeshToonMaterial[]; keys: THREE.Mesh[]; lamp: THREE.Mesh; lampLight: THREE.Mesh;
  hookBoard: THREE.Group; noteSend: THREE.Group; crate: THREE.Group;
  clockSec: THREE.Object3D; clockMin: THREE.Object3D; needles: THREE.Object3D[]; page: THREE.Group;
  arcs: THREE.Mesh[]; antenna: THREE.Group; smoke: THREE.Mesh[]; pencilOff: THREE.Group; nameTag: THREE.Group; datePlate: THREE.Group; curtains: THREE.Mesh[];
  stripA: THREE.Group; stripB: THREE.Group; tiles: THREE.Mesh[]; guess: THREE.Mesh[]; ribbon: THREE.Mesh; sketch: THREE.Mesh; pencil: THREE.Group;
  glows: THREE.Mesh[]; ring: THREE.Mesh; dust: THREE.Mesh[]; labelSame: THREE.Group;
  slide1: THREE.Mesh; slide2: THREE.Mesh; slideClear: THREE.Mesh; beam: THREE.Mesh; box: THREE.Mesh; projector: THREE.Group;
  clothL: THREE.Mesh; clothR: THREE.Mesh; stitches: THREE.Mesh[]; needle: THREE.Group; pipeSmoke: THREE.Mesh[]; pipe: THREE.Group; sweat: THREE.Mesh[];
  reels: THREE.Mesh[]; hat: THREE.Group;
};

const lettersCanvas = (letters: string[], w: number, h: number, ink: string, bg: string, holes = true) => {
  const [c, g] = P.canvas(w, h), n = letters.length, cw = w / n;
  g.fillStyle = bg; g.fillRect(0, 0, w, h);
  if (holes) { g.fillStyle = 'rgba(60,40,20,.35)'; for (let i = 0; i < n * 2; i++) { g.beginPath(); g.arc(i * cw / 2 + cw / 4, 8, 3, 0, 7); g.fill(); g.beginPath(); g.arc(i * cw / 2 + cw / 4, h - 8, 3, 0, 7); g.fill(); } }
  g.fillStyle = ink; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `bold ${Math.round(Math.min(h * 0.62, cw * 0.95))}px "Courier New", monospace`;
  letters.forEach((l, i) => g.fillText(l, i * cw + cw / 2, h / 2 + 3));
  g.strokeStyle = 'rgba(60,40,20,.5)'; g.lineWidth = 3; g.strokeRect(1, 1, w - 2, h - 2);
  return c;
};

export function buildWorld(e: ToonEngine): World {
  const T = (c: string, extra: THREE.MeshToonMaterialParameters = {}) => e.toon({color: c, ...extra});
  const S = e.scene;
  const M = {
    wood: e.texMat(P.planks(9), 1, 1), woodD: e.texMat(P.planks(19), 1, 1, '#a08a78'), trim: T('#efe4cc'), dark: T('#2f2c38'), metal: T('#8f9aa3'), metalD: T('#4a5058'),
    brass: T('#d8a83a'), paper: T('#f3ead0'), glass: T('#bfe3f2', {transparent: true, opacity: 0.35}), green: T('#2f7a55'),
    lit: T('#ffe2a0', {emissive: '#ffb84a', emissiveIntensity: 0.9}),
  };
  const box = (w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number, p: THREE.Object3D, cast = true) => e.add(e.tbox(w, h, d, 1.2), m, x, y, z, p, cast);
  const cyl = (r: number, h: number, m: THREE.Material, x: number, y: number, z: number, p: THREE.Object3D, seg = 16) => e.add(new THREE.CylinderGeometry(r, r, h, seg), m, x, y, z, p);
  const skip = <M2 extends THREE.Object3D>(o: M2) => { o.userData.ndSkip = true; return o; };
  const signTex = (text: string, o: Parameters<typeof P.sign>[1]) => e.toon({map: P.tex(P.sign(text, o)), side: THREE.DoubleSide});
  const board = (parent: THREE.Object3D, text: string, x: number, y: number, z: number, w: number, h: number, o: Parameters<typeof P.sign>[1] = {}) => {
    const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g);
    box(w + 0.1, h + 0.1, 0.06, M.dark, 0, 0, 0, g);
    e.add(new THREE.PlaneGeometry(w, h), e.toon({map: P.tex(P.sign(text, {w: Math.round((512 * w) / h / 2) * 2, h: 256, ...o}))}), 0, 0, 0.04, g, false);
    return g;
  };
  const group = (o: V3) => { const g = new THREE.Group(); g.position.set(...o); S.add(g); return g; };

  /** a room shell: floor, back wall (with an optional window opening), side walls, ceiling and beams */
  const room = (g: THREE.Group, wall: THREE.Material, floor: THREE.Material, open?: {x: number; y: number; w: number; h: number}, outside = '#7a9a68') => {
    box(10, 0.2, 9.4, floor, 0, -0.1, 1.5, g, false);
    const Z = -3.05, Wd = 10, H = ROOM_H;
    if (open) {
      const {x, y, w, h} = open, x0 = x - w / 2, x1 = x + w / 2, y0 = y - h / 2, y1 = y + h / 2;
      box(x0 + Wd / 2, H, 0.2, wall, (x0 - Wd / 2) / 2, H / 2, Z, g, false); box(Wd / 2 - x1, H, 0.2, wall, (x1 + Wd / 2) / 2, H / 2, Z, g, false);
      box(w, y0, 0.2, wall, x, y0 / 2, Z, g, false); box(w, H - y1, 0.2, wall, x, (y1 + H) / 2, Z, g, false);
      box(w + 0.3, 0.1, 0.4, M.trim, x, y0 - 0.05, Z + 0.1, g); box(w + 0.2, 0.12, 0.2, M.trim, x, y1 + 0.06, Z + 0.05, g);
      for (const s of [-1, 1]) box(0.1, h + 0.2, 0.22, M.trim, x + (s * w) / 2, y, Z + 0.05, g);
      box(0.06, h, 0.1, M.trim, x, y, Z, g); box(w, 0.06, 0.1, M.trim, x, y + h * 0.18, Z, g);
      const ground = e.add(new THREE.PlaneGeometry(200, 120), T(outside), 0, -0.4, -62, g, false); ground.rotation.x = -Math.PI / 2;
    } else box(Wd, H, 0.2, wall, 0, H / 2, Z, g, false);
    for (const s of [-1, 1]) box(0.2, H, 9.4, wall, s * 5, H / 2, 1.5, g, false);
    box(10.4, 0.2, 9.4, M.woodD, 0, H + 0.1, 1.5, g, false);
    for (let i = 0; i < 4; i++) box(10, 0.18, 0.2, M.trim, 0, H - 0.09, -2.6 + i * 2.6, g);
    box(10, 0.16, 0.08, M.trim, 0, 0.08, -2.96, g); box(0.08, 0.16, 9, M.trim, -4.94, 0.08, 1.5, g); box(0.08, 0.16, 9, M.trim, 4.94, 0.08, 1.5, g);
  };
  const table = (g: THREE.Group, w: number, d: number, x: number, z: number, top: THREE.Material = M.wood, h = TOP) => {
    box(w, 0.07, d, top, x, h, z, g);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(0.08, h, 0.08, M.woodD, x + sx * (w / 2 - 0.08), h / 2, z + sz * (d / 2 - 0.08), g);
    box(w - 0.2, 0.06, d - 0.2, M.woodD, x, h * 0.35, z, g);
  };
  const mug = (g: THREE.Object3D, x: number, y: number, z: number, col = '#9aa3ab') => { cyl(0.05, 0.1, T(col), x, y + 0.05, z, g, 12); e.add(new THREE.TorusGeometry(0.035, 0.009, 6, 10), T(col), x + 0.06, y + 0.05, z, g, false); };
  const reelGeo = (g: THREE.Object3D, x: number, y: number, z: number, r = 0.14) => {
    const m = cyl(r, 0.12, T('#e9dfc4'), x, y, z, g, 18); m.rotation.x = Math.PI / 2;
    const a = cyl(r * 1.15, 0.02, M.metalD, x, y, z + 0.07, g, 18); a.rotation.x = Math.PI / 2; const b = cyl(r * 1.15, 0.02, M.metalD, x, y, z - 0.07, g, 18); b.rotation.x = Math.PI / 2;
    return m;
  };
  const stripTex = (letters: string[]) => e.toon({map: P.tex(lettersCanvas(letters, 2560, 128, '#2a2030', '#f3ead0'))});

  // ============ ATHENS HUT ============
  const hut = group(O_HUT);
  room(hut, e.texMat(P.clapboard(4, 32, 40, 58), 1.6, 1.2), M.wood, {x: 2.5, y: 1.75, w: 1.3, h: 1.2});
  // shutters + painted Athens outside the window (a hill and a little temple)
  for (const s of [-1, 1]) { const sh = box(0.62, 1.25, 0.06, T('#4f7a5a'), 2.5 + s * 0.98, 1.75, -2.82, hut); sh.rotation.y = s * 0.55; }
  {
    const [c, g] = P.canvas(512, 256), gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#7fb0e8'); gr.addColorStop(1, '#f6e2b8'); g.fillStyle = gr; g.fillRect(0, 0, 512, 256);
    g.fillStyle = '#b89a6a'; g.beginPath(); g.moveTo(0, 256); g.lineTo(0, 170); g.quadraticCurveTo(200, 90, 512, 190); g.lineTo(512, 256); g.fill();
    g.fillStyle = '#efe6d2'; g.fillRect(180, 110, 140, 14); for (let i = 0; i < 7; i++) g.fillRect(186 + i * 20, 124, 9, 40); g.fillRect(176, 164, 148, 8);
    g.beginPath(); g.moveTo(180, 110); g.lineTo(250, 84); g.lineTo(320, 110); g.fill();
    skip(e.add(new THREE.PlaneGeometry(1.5, 0.75), new THREE.MeshBasicMaterial({map: P.tex(c)}), 2.5, 1.75, -3.6, hut, false));
  }
  // door + FUNKSTELLE ATHEN sign
  box(1.1, 2.3, 0.14, T('#6a4a32'), -3.7, 1.15, -2.92, hut); cyl(0.04, 0.05, M.brass, -3.35, 1.1, -2.82, hut, 10);
  board(hut, 'FUNKSTELLE ATHEN', -3.7, 2.72, -2.9, 2.3, 0.5, {bg: '#e9dcc0', fg: '#2a2030', border: '#2a2030'});
  // desk with the big cipher teleprinter
  table(hut, 3.3, 1.0, -1.3, -2.3);
  const tp = new THREE.Group(); tp.position.set(-0.5, TOP + 0.04, -2.3); hut.add(tp);
  box(0.95, 0.42, 0.62, M.metalD, 0, 0.21, 0, tp); box(1.0, 0.07, 0.66, M.metal, 0, 0.45, 0, tp);
  const roll = cyl(0.07, 0.8, T('#26222c'), 0, 0.62, 0.12, tp, 14); roll.rotation.z = Math.PI / 2;
  for (let r = 0; r < 3; r++) for (let k = 0; k < 9; k++) box(0.07, 0.04, 0.05, T('#e9e3d2'), -0.36 + k * 0.09, 0.5 - r * 0.02, 0.25 + r * 0.07, tp, false);
  const keys: THREE.Mesh[] = [];
  for (let k = 0; k < 6; k++) keys.push(box(0.06, 0.05, 0.06, T('#f2ead2'), -0.22 + k * 0.09, 0.53, 0.14, tp, false));
  for (let w = 0; w < 3; w++) { const wh = cyl(0.11, 0.07, M.metal, -0.3 + w * 0.3, 0.55, -0.14, tp, 18); wh.rotation.x = Math.PI / 2; box(0.02, 0.05, 0.13, T('#e9c25a'), -0.3 + w * 0.3, 0.56, -0.14, tp, false); }
  const tapeTex1 = P.tex(lettersCanvas(Array.from('KQXWJZMNBVTRGHFDSLPYUIOECA').concat(Array.from('WZKQJXMNRT')), 1152, 64, '#2a2030', '#efe7cf', true), 1, 1);
  // vertical tape texture: draw letters stacked (rotate the strip canvas look by using a tall canvas)
  const tallTape = (seed: number) => { const r = P.rng(seed), [c, g] = P.canvas(96, 1024); g.fillStyle = '#efe7cf'; g.fillRect(0, 0, 96, 1024); g.fillStyle = '#2a2030'; g.font = 'bold 40px "Courier New", monospace'; g.textAlign = 'center'; g.textBaseline = 'middle';
    for (let i = 0; i < 16; i++) g.fillText(ALPHA[Math.floor(r() * 26)], 48, i * 64 + 32); g.strokeStyle = 'rgba(60,40,20,.5)'; g.lineWidth = 3; g.strokeRect(2, 2, 92, 1020); return c; };
  void tapeTex1;
  const tapeMats = [1, 2].map((s) => { const t = P.tex(tallTape(90 + s), 1, 3); return e.toon({map: t, side: THREE.DoubleSide}); });
  const tapeGeo = (h: number) => { const geo = new THREE.PlaneGeometry(0.17, h, 1, 20); const pa = geo.attributes.position; for (let i = 0; i < pa.count; i++) { const y = pa.getY(i) / h + 0.5; pa.setZ(i, 0.0 + 0.5 * (1 - y) * (1 - y) * 0.8 + 0.08 * Math.sin(y * 9)); } geo.computeVertexNormals(); return geo; };
  const tape1 = e.add(tapeGeo(1.7), tapeMats[0], -2.38, TOP - 0.85 + 0.85, -2.05, hut, false); tape1.position.set(-1.9, 0.85, -2.2); tape1.rotation.y = 0.35;
  const tape2 = e.add(tapeGeo(1.7), tapeMats[1], -2.25, 0.85, -2.3, hut, false); tape2.rotation.y = 0.35; tape2.visible = false;
  // SEND AGAIN note + hook board ("RETYPED ONCE") + date plate
  const noteSend = board(hut, 'SEND AGAIN', -0.5, 1.7, -2.9, 1.0, 0.42, {bg: '#ffe9a8', fg: '#2a2030', border: '#8a5a20'}); noteSend.rotation.z = 0.05;
  const hookBoard = board(hut, 'RETYPED ONCE', -0.5, 2.2, -2.88, 2.7, 0.78, {bg: '#1f2a44', fg: '#ffe9a8', border: '#ffe9a8', sub: '4000 LETTERS, TWICE', aged: false});
  const datePlate = board(hut, 'ATHENS, AUG 1941', 1.0, 1.0, -2.9, 1.2, 0.3, {bg: '#e9dcc0', fg: '#2a2030', border: '#2a2030'});
  // wall map, reels, lamp, mugs, clutter
  {
    const [c, g] = P.canvas(512, 384); g.fillStyle = '#e8dcc0'; g.fillRect(0, 0, 512, 384); g.fillStyle = '#9fc6d8'; g.beginPath(); g.ellipse(300, 290, 160, 60, 0, 0, 7); g.fill();
    g.fillStyle = '#b7a06a'; for (const [x, y, rx, ry] of [[170, 110, 100, 60], [320, 150, 90, 50], [250, 220, 50, 30], [420, 100, 50, 60]]) { g.beginPath(); g.ellipse(x, y, rx, ry, 0.3, 0, 7); g.fill(); }
    g.strokeStyle = '#5a4a3a'; g.lineWidth = 3; g.strokeRect(2, 2, 508, 380); g.fillStyle = '#2a2030'; for (const [x, y] of [[230, 160], [330, 190]]) { g.beginPath(); g.arc(x, y, 7, 0, 7); g.fill(); }
    box(1.5, 1.1, 0.05, M.dark, -2.3, 1.5, -2.93, hut); e.add(new THREE.PlaneGeometry(1.4, 1.02), e.toon({map: P.tex(c)}), -2.3, 1.5, -2.9, hut, false);
  }
  const reels: THREE.Mesh[] = [];
  box(2.2, 0.06, 0.5, M.woodD, 3.3, 1.2, -2.65, hut); box(2.2, 0.06, 0.5, M.woodD, 3.3, 0.6, -2.65, hut);
  for (let i = 0; i < 5; i++) { reels.push(reelGeo(hut, 2.5 + i * 0.4, 1.36, -2.65)); reelGeo(hut, 2.5 + i * 0.4, 0.76, -2.65); }
  const crateWood = e.texMat(P.planks(29), 1, 1, '#b08a5a');
  const lampBody = new THREE.Group(); lampBody.position.set(0.9, TOP + 0.04, -2.35); hut.add(lampBody);
  cyl(0.09, 0.05, M.brass, 0, 0.03, 0, lampBody); cyl(0.06, 0.16, T('#fff2c4', {transparent: true, opacity: 0.55}), 0, 0.14, 0, lampBody, 12);
  const lamp = e.add(new THREE.SphereGeometry(0.045, 10, 8), T('#ffd46a', {emissive: '#ffb030', emissiveIntensity: 1.3}), 0, 0.17, 0, lampBody, false);
  const lampLight = skip(e.add(new THREE.PlaneGeometry(1.2, 1.2), new THREE.MeshBasicMaterial({map: P.tex(P.radial('255,205,110', 0.5)), transparent: true, depthWrite: false, fog: false}), 0.9, TOP + 0.25, -2.3, hut, false));
  for (const [x, z] of [[0.4, -2.0], [1.3, -2.6], [1.5, -2.1]]) mug(hut, x, TOP + 0.04, z, ['#9aa3ab', '#b4a48a', '#8e9aa3'][Math.abs(Math.round(x * 3)) % 3]);
  for (const [x, z, h2] of [[-4.3, -2.4, 0.9], [4.3, 1.0, 0.8], [-4.3, 1.8, 0.7]]) { cyl(0.36, h2, M.woodD, x, h2 / 2, z, hut); for (const y of [0.25, 0.65]) cyl(0.375, 0.04, M.metalD, x, y * h2, z, hut); }
  box(0.9, 0.5, 0.7, crateWood, 4.1, 0.25, -1.6, hut); box(0.7, 0.4, 0.6, crateWood, 4.2, 0.7, -1.55, hut);
  box(1.3, 0.05, 0.9, T('#5a4a3a'), 3.2, 0.02, 1.0, hut, false);       // rug
  box(0.08, 0.9, 0.08, M.woodD, -4.1, 0.4, 0.4, hut);                   // stool
  for (let i = 0; i < 3; i++) reelGeo(hut, 3.0 + i * 0.3, 0.14, 0.2 + i * 0.1, 0.16);

  // ============ VIENNA RECEIVING ROOM ============
  const vie = group(O_VIE);
  room(vie, e.texMat(P.plaster(12, 44, 80), 2, 2), M.wood, {x: 1.7, y: 1.85, w: 1.5, h: 2.3}, '#9aa8b8');
  for (const [x, h, z] of [[-14, 7, -30], [-4, 9, -34], [10, 8, -32], [22, 11, -36], [-24, 8, -38], [34, 6, -30]]) box(7, h, 6, e.texMat(P.brick(33 + Math.round(x), 20, 30, 56), 1, 1), x, h / 2 - 0.4, z, vie, false);
  const needles: THREE.Object3D[] = [];
  table(vie, 3.4, 0.9, -1.4, -2.3);
  for (let i = 0; i < 3; i++) {
    const r = new THREE.Group(); r.position.set(-2.4 + i * 1.1, TOP + 0.04, -2.35); vie.add(r);
    box(0.9, 0.55, 0.42, T(['#7a5a3a', '#4a5a6a', '#6a3a3a'][i]), 0, 0.28, 0, r); box(0.5, 0.36, 0.02, T('#ead9a8'), -0.14, 0.3, 0.22, r, false);
    for (const s of [0, 1]) cyl(0.06, 0.05, M.brass, 0.3, 0.16 + s * 0.22, 0.22, r, 14).rotation.x = Math.PI / 2;
    const n = new THREE.Group(); n.position.set(-0.14, 0.3, 0.24); r.add(n); box(0.015, 0.3, 0.01, T('#2a2030'), 0, 0.02, 0, n, false); needles.push(n);
    cyl(0.03, 0.4, M.metalD, 0.3, 0.7, -0.1, r, 6);
  }
  for (let i = 0; i < 3; i++) { const b = new THREE.Group(); b.position.set(3.0 + i * 0.5, 0, -1.5 + i * 0.7); vie.add(b);
    for (const [x, z, w, d] of [[0, -0.2, 0.4, 0.02], [0, 0.2, 0.4, 0.02], [-0.2, 0, 0.02, 0.4], [0.2, 0, 0.02, 0.4]]) box(w, 0.4, d, M.metalD, x, 0.3, z, b, false);
    for (let k = 0; k < 4; k++) e.add(new THREE.SphereGeometry(0.08, 8, 6), T('#f3ead0'), -0.08 + (k % 2) * 0.16, 0.5 + (k > 1 ? 0.05 : 0), -0.06 + (k > 1 ? 0.12 : 0), b, false); }
  {
    const rack = new THREE.Group(); rack.position.set(-4.1, 0, -1.0); vie.add(rack); cyl(0.04, 2.1, M.metalD, 0, 1.05, 0, rack, 8); cyl(0.3, 0.05, M.metalD, 0, 0.03, 0, rack, 12);
    for (let k = 0; k < 4; k++) { const a = k * 1.57 + 0.4; box(0.26, 0.03, 0.03, M.brass, Math.cos(a) * 0.14, 2.0, Math.sin(a) * 0.14, rack, false).rotation.y = -a; }
    box(0.55, 0.9, 0.18, T('#6a4a3a'), 0.05, 1.5, 0.06, rack); box(0.45, 0.7, 0.16, T('#3a4a6a'), -0.05, 1.5, -0.1, rack);
  }
  const clock = new THREE.Group(); clock.position.set(-0.5, 2.55, -2.92); vie.add(clock);
  cyl(0.32, 0.08, M.brass, 0, 0, 0, clock, 24).rotation.x = Math.PI / 2;
  { const [c, g] = P.canvas(256, 256); g.fillStyle = '#f7f0dc'; g.beginPath(); g.arc(128, 128, 120, 0, 7); g.fill(); g.fillStyle = '#2a2030'; g.font = 'bold 34px "Lilita One"'; g.textAlign = 'center'; g.textBaseline = 'middle';
    for (let i = 1; i <= 12; i++) g.fillText(String(i), 128 + Math.sin((i * Math.PI) / 6) * 92, 128 - Math.cos((i * Math.PI) / 6) * 92);
    e.add(new THREE.CircleGeometry(0.29, 28), e.toon({map: P.tex(c)}), 0, 0, 0.045, clock, false); }
  const clockMin = new THREE.Group(); clock.add(clockMin); clockMin.position.z = 0.06; box(0.025, 0.2, 0.01, T('#2a2030'), 0, 0.1, 0, clockMin, false);
  const clockSec = new THREE.Group(); clock.add(clockSec); clockSec.position.z = 0.07; box(0.01, 0.26, 0.01, T('#2a2030'), 0, 0.12, 0, clockSec, false);
  const page = new THREE.Group(); page.visible = false; S.add(page);
  e.add(new THREE.PlaneGeometry(0.3, 0.4), e.toon({map: P.tex(lettersCanvas(Array.from('XQJZKWQXJKZWMQXZ'), 512, 64, '#3a2a40', '#f3ead0')), side: THREE.DoubleSide}), 0, 0, 0, page, false).scale.set(1, 1, 1);
  box(1.6, 1.0, 0.06, T('#e9dcc0'), -2.4, 1.7, -2.92, vie); // wall notice board
  board(vie, 'EMPFANG WIEN', -2.4, 1.7, -2.86, 1.4, 0.5, {bg: '#e9dcc0', fg: '#2a2030', border: '#2a2030'});
  for (const x of [0.4, 0.8]) mug(vie, x, TOP + 0.04, -2.2);

  // ============ BRITISH NIGHT OFFICE ============
  const off = group(O_OFF);
  room(off, e.texMat(P.plaster(23, 28, 58), 2, 2), M.woodD, {x: 2.6, y: 1.9, w: 1.7, h: 1.6}, '#2a3a5a');
  // the sea + the British antenna outside the window (radio waves arc over it)
  const sea = skip(e.add(new THREE.PlaneGeometry(200, 80), T('#2f5a9a', {emissive: '#18305a', emissiveIntensity: 0.5}), 0, -0.5, -45, off, false)); sea.rotation.x = -Math.PI / 2;
  for (let i = 0; i < 6; i++) box(5 + i, 0.05, 0.2, T('#9ab8e8'), -16 + i * 7, -0.44, -7 - i * 3, off, false);
  const antenna = new THREE.Group(); antenna.position.set(2.2, 0, -9); off.add(antenna);
  cyl(0.08, 5.5, M.metalD, 0, 2.75, 0, antenna, 8); for (const y of [3.2, 4.1, 5.0]) box(1.6 - (y - 3.2) * 0.3, 0.06, 0.06, M.metal, 0, y, 0, antenna); e.add(new THREE.SphereGeometry(0.12, 10, 8), T('#fff2a0', {emissive: '#ffe066', emissiveIntensity: 1}), 0, 5.6, 0, antenna, false);
  box(5, 0.8, 3, T('#4a4640'), -3, -0.1, -9, off, false);
  const arcs: THREE.Mesh[] = [];
  for (let i = 0; i < 5; i++) { const a = skip(e.add(new THREE.TorusGeometry(1, 0.05, 8, 40, Math.PI * 0.7), T('#fff2a0', {emissive: '#ffe066', emissiveIntensity: 1, transparent: true, opacity: 0.9}), 0, 1.6, -8, off, false)); a.geometry.rotateZ(Math.PI * 0.15); arcs.push(a); }
  const curtains: THREE.Mesh[] = [];
  for (const s of [-1, 1]) { const c = e.add(new THREE.PlaneGeometry(0.9, 2.3, 8, 10), T('#17141c', {side: THREE.DoubleSide}), 2.6 + s * 1.15, 1.9, -2.85, off, false); c.userData.base = (c.geometry.attributes.position.array as Float32Array).slice(); curtains.push(c); }
  // the long table with paper strips, cabinets, chalkboard, typewriter, cups, hanging lamp
  table(off, 5.2, 1.1, 0.2, -1.95);
  const strewn = [[-1.6, -2.1], [-0.9, -1.8], [-0.2, -2.2], [0.5, -1.75], [1.2, -2.15], [1.8, -1.8], [-1.2, -2.3], [0.9, -2.35]];
  strewn.forEach(([x, z], i) => { const r = P.rng(200 + i); const p = e.add(new THREE.PlaneGeometry(0.9, 0.09), e.toon({map: P.tex(lettersCanvas(Array.from({length: 18}, () => letterAt(r)), 512, 64, '#2a2030', '#f3ead0')), side: THREE.DoubleSide}), x, TOP + 0.045, z, off, false); p.rotation.x = -Math.PI / 2; p.rotation.z = (i % 3 - 1) * 0.35; });
  for (const x of [-2.0, 2.2]) mug(off, x, TOP + 0.04, -1.7, '#e9e3d2');
  for (let i = 0; i < 3; i++) { const cab = new THREE.Group(); cab.position.set(-4.4, 0, -1.5 + i * 1.0); off.add(cab); box(0.8, 1.5, 0.9, T('#5a6a72'), 0, 0.75, 0, cab);
    for (let k = 0; k < 3; k++) { box(0.02, 0.4, 0.78, T('#46555c'), 0.4, 0.3 + k * 0.45, 0, cab, false); cyl(0.04, 0.03, M.brass, 0.42, 0.3 + k * 0.45, 0, cab, 8).rotation.z = Math.PI / 2; } }
  {
    const [c, g] = P.canvas(512, 256); g.fillStyle = '#26382f'; g.fillRect(0, 0, 512, 256); g.strokeStyle = '#e8e8e0'; g.fillStyle = '#e8e8e0'; g.font = '44px "Lilita One"'; g.textAlign = 'left'; g.fillText('SAME INDICATOR?', 30, 70);
    g.font = '34px "Courier New", monospace'; g.fillText('KQXWJZ...', 30, 130); g.fillText('KQXWJM...', 30, 180); g.lineWidth = 4; g.beginPath(); g.moveTo(300, 150); g.quadraticCurveTo(380, 110, 470, 160); g.stroke();
    box(1.8, 1.1, 0.06, M.woodD, -2.3, 1.7, -2.93, off); e.add(new THREE.PlaneGeometry(1.7, 0.95), e.toon({map: P.tex(c)}), -2.3, 1.7, -2.89, off, false);
  }
  { const tw = new THREE.Group(); tw.position.set(3.6, 0, -0.3); off.add(tw); table(tw, 1.0, 0.7, 0, 0);
    box(0.5, 0.18, 0.34, M.metalD, 0, TOP + 0.13, 0, tw); box(0.4, 0.05, 0.22, T('#2a2a30'), 0, TOP + 0.25, 0.06, tw); box(0.44, 0.12, 0.02, T('#f3ead0'), 0, TOP + 0.33, -0.12, tw, false); }
  { const hl = new THREE.Group(); hl.position.set(0.2, 2.6, -1.95); off.add(hl); cyl(0.01, 0.7, M.dark, 0, 0.35, 0, hl, 4); e.add(new THREE.ConeGeometry(0.34, 0.3, 16, 1, true), T('#2f7a55', {side: THREE.DoubleSide}), 0, 0, 0, hl);
    e.add(new THREE.SphereGeometry(0.07, 10, 8), M.lit, 0, -0.06, 0, hl, false);
    skip(e.add(new THREE.PlaneGeometry(2.4, 2.4), new THREE.MeshBasicMaterial({map: P.tex(P.radial('255,214,120', 0.38)), transparent: true, depthWrite: false, fog: false}), 0.2, 1.9, -1.9, off, false)); }
  const smoke: THREE.Mesh[] = [];
  for (let i = 0; i < 6; i++) smoke.push(skip(e.add(new THREE.SphereGeometry(0.06, 8, 6), T('#dcdcdc', {transparent: true, opacity: 0.5}), 0, -50, 0, S, false)));
  cyl(0.07, 0.03, M.metalD, 1.7, TOP + 0.05, -1.6, off, 12);
  const pencilOff = new THREE.Group(); pencilOff.position.set(0.3, TOP + 0.06, -1.55); off.add(pencilOff); cyl(0.008, 0.2, T('#d4452f'), 0, 0, 0, pencilOff, 6).rotation.z = Math.PI / 2;
  const crate = new THREE.Group(); crate.visible = false; off.add(crate);
  box(1.0, 0.65, 0.7, crateWood, 0, 0.33, 0, crate); box(1.05, 0.05, 0.75, M.woodD, 0, 0.66, 0, crate); for (const x of [-0.45, 0.45]) box(0.06, 0.65, 0.72, M.woodD, x, 0.33, 0, crate);
  e.add(new THREE.PlaneGeometry(0.9, 0.3), signTex('UNBREAKABLE', {w: 768, h: 256, bg: '#e9dcc0', fg: '#1f2a44', border: '#1f2a44', aged: true}), 0, 0.36, 0.365, crate, false);
  for (let i = 0; i < 3; i++) reelGeo(crate, -0.3 + i * 0.3, 0.86, 0, 0.13);
  const nameTag = new THREE.Group(); S.add(nameTag); nameTag.visible = false;
  box(1.2, 0.34, 0.05, M.dark, 0, 0, -0.04, nameTag);
  e.add(new THREE.PlaneGeometry(1.14, 0.28), signTex('JOHN TILTMAN', {w: 1024, h: 256, bg: '#fffaf0', fg: '#2a2030', border: '#2a2030', aged: false}), 0, 0, 0, nameTag, false);

  // ============ THE STRIP DESK (macro), with the projector ============
  const dsk = group(O_DSK);
  room(dsk, e.texMat(P.plaster(51, 150, 30), 2, 2), e.texMat(P.planks(52), 3, 3, '#7a6250'));
  table(dsk, 5.4, 1.5, 0, -1.3, e.texMat(P.planks(53), 2, 1, '#8a6a4a'));
  box(5.2, 0.012, 1.3, T('#2d4a3a'), 0, TOP + 0.042, -1.3, dsk, false);       // green blotter
  const mkStrip = (letters: string[], z: number) => { const g = new THREE.Group(); g.position.set(0, TOP + 0.052, z); dsk.add(g);
    const m = e.add(new THREE.PlaneGeometry(STRIP_W, 0.22), stripTex(letters), 0, 0, 0, g, false); m.rotation.x = -Math.PI / 2; return g; };
  const stripA = mkStrip(STRIP_A, -1.15), stripB = mkStrip(STRIP_B, -1.5);
  const labelSame = board(dsk, 'SAME KEY TWICE', 0, TOP + 0.3, -1.33, 1.2, 0.3, {bg: '#f3ead0', fg: '#a83a2a', border: '#a83a2a', aged: false});
  labelSame.rotation.x = -0.9; labelSame.position.set(-2.3, TOP + 0.12, -1.3);
  // key tiles (24), guessed words, glows on the mismatching letters, the unrolling key ribbon, the machine sketch
  const tiles: THREE.Mesh[] = [];
  for (let i = 0; i < 24; i++) { const [c, g] = P.canvas(64, 64); g.fillStyle = '#9fd8ff'; g.fillRect(0, 0, 64, 64); g.strokeStyle = '#1f4a7a'; g.lineWidth = 5; g.strokeRect(2, 2, 60, 60); g.fillStyle = '#12306a'; g.font = 'bold 44px "Courier New", monospace'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(ALPHA[(i * 7 + 3) % 26], 32, 34);
    const t = e.add(new THREE.PlaneGeometry(CELL * 0.92, CELL * 0.92), new THREE.MeshToonMaterial({gradientMap: e.grad, map: P.tex(c), transparent: true, side: THREE.DoubleSide}), 0, -50, 0, S, false); t.rotation.x = -Math.PI / 2; tiles.push(t); }
  const guess: THREE.Mesh[] = [];
  for (const [i, wd] of ['MESSAGE', 'COMMAND', 'GENERAL'].entries()) { const [c, g] = P.canvas(512, 96); g.fillStyle = '#fff6b8'; g.fillRect(0, 0, 512, 96); g.strokeStyle = '#7a5a20'; g.lineWidth = 6; g.strokeRect(3, 3, 506, 90); g.fillStyle = '#3a2a10'; g.font = 'bold 66px "Lilita One"'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(wd, 256, 52);
    const m = e.add(new THREE.PlaneGeometry(0.6, 0.113), e.toon({map: P.tex(c), side: THREE.DoubleSide}), 0, -50, 0, S, false); m.rotation.x = -Math.PI / 2; guess.push(m); void i; }
  const glows: THREE.Mesh[] = [];
  for (let i = 0; i < NSTRIP; i++) if (MISMATCH[i]) for (const zz of [-1.15, -1.5]) { const gm = skip(e.add(new THREE.PlaneGeometry(CELL * 0.98, 0.2), new THREE.MeshBasicMaterial({color: '#ff7a3a', transparent: true, opacity: 0, depthWrite: false, fog: false}), -STRIP_W / 2 + (i + 0.5) * CELL, TOP + 0.062, zz, dsk, false)); gm.rotation.x = -Math.PI / 2; glows.push(gm); }
  const rgeo = new THREE.PlaneGeometry(4.2, 0.17); rgeo.translate(2.1, 0, 0);
  const rr = P.rng(333); const ribC = lettersCanvas(Array.from({length: 60}, () => letterAt(rr)), 3072, 128, '#12306a', '#bfe6ff');
  const ribbon = e.add(rgeo, e.toon({map: P.tex(ribC), side: THREE.DoubleSide}), -2.1, TOP + 0.07, -0.75, dsk, false); ribbon.rotation.x = -Math.PI / 2; ribbon.visible = false;
  const sk = (() => { const [c, g] = P.canvas(512, 512); g.fillStyle = '#e8f0f8'; g.fillRect(0, 0, 512, 512); g.strokeStyle = '#1f4a7a'; g.lineWidth = 5; g.fillStyle = '#1f4a7a';
    g.strokeRect(90, 150, 330, 190); for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(160 + i * 95, 245, 42, 0, 7); g.stroke(); g.beginPath(); g.arc(160 + i * 95, 245, 8, 0, 7); g.fill(); }
    for (let k = 0; k < 9; k++) g.strokeRect(120 + k * 34, 370, 26, 26); g.font = '34px "Lilita One"'; g.textAlign = 'center'; g.fillText('THE MACHINE?', 256, 110); g.lineWidth = 3; g.beginPath(); g.moveTo(90, 150); g.lineTo(50, 90); g.moveTo(420, 150); g.lineTo(460, 90); g.stroke(); return c; })();
  const sketch = e.add(new THREE.PlaneGeometry(1.6, 1.6), e.toon({map: P.tex(sk), transparent: true, side: THREE.DoubleSide}), 0, TOP + 0.06, -0.9, dsk, false); sketch.rotation.x = -Math.PI / 2; sketch.visible = false;
  // banker's lamp, pencil, eraser, ink, dust
  const bl = new THREE.Group(); bl.position.set(-2.0, TOP + 0.04, -1.85); dsk.add(bl);
  cyl(0.15, 0.04, M.brass, 0, 0.02, 0, bl); cyl(0.025, 0.45, M.brass, 0, 0.27, 0, bl, 8);
  const sh = e.add(new THREE.CylinderGeometry(0.16, 0.22, 0.2, 18, 1, true, 0, Math.PI * 1.1), T('#2f8a5a', {side: THREE.DoubleSide, emissive: '#1a5a38', emissiveIntensity: 0.4}), 0.05, 0.55, 0.08, bl); sh.rotation.z = 0.2; sh.rotation.x = 0.2;
  skip(e.add(new THREE.PlaneGeometry(3.2, 3.2), new THREE.MeshBasicMaterial({map: P.tex(P.radial('255,236,170', 0.4)), transparent: true, depthWrite: false, fog: false}), -1.6, TOP + 0.1, -1.2, dsk, false)).rotation.x = -Math.PI / 2;
  const pencil = new THREE.Group(); pencil.position.set(1.0, TOP + 0.08, -0.7); dsk.add(pencil);
  cyl(0.012, 0.32, T('#e0a82a'), 0, 0, 0, pencil, 6).rotation.z = Math.PI / 2; e.add(new THREE.ConeGeometry(0.012, 0.05, 6), T('#f0d8b0'), -0.18, 0, 0, pencil, false).rotation.z = Math.PI / 2; cyl(0.013, 0.02, T('#d4a0a0'), 0.17, 0, 0, pencil, 6).rotation.z = Math.PI / 2;
  box(0.09, 0.03, 0.05, T('#f4ecd8'), 1.5, TOP + 0.06, -0.55, dsk); cyl(0.05, 0.1, T('#1a2a4a', {transparent: true, opacity: 0.85}), 1.85, TOP + 0.09, -0.6, dsk, 12);
  const dust: THREE.Mesh[] = [];
  for (let i = 0; i < 16; i++) dust.push(skip(e.add(new THREE.SphereGeometry(0.012, 6, 4), new THREE.MeshBasicMaterial({color: '#fff6d0', transparent: true, opacity: 0.8, fog: false}), 0, -50, 0, S, false)));
  // shelf of files on the back wall and the projector table
  box(3.0, 0.06, 0.4, M.woodD, -1.2, 1.9, -2.8, dsk); for (let i = 0; i < 14; i++) box(0.1, 0.4 + (i % 3) * 0.05, 0.28, T(['#7a3f3f', '#3f5a7a', '#5a7a3f', '#7a6a3f'][i % 4]), -2.5 + i * 0.19, 2.15, -2.8, dsk, false);
  const projector = new THREE.Group(); projector.position.set(3.4, 0, -1.3); dsk.add(projector); table(projector, 1.2, 0.8, 0, 0);
  box(0.06, 0.8, 0.06, M.metalD, 0, 1.1, -0.32, projector);
  box(0.55, 0.3, 0.4, M.metalD, -0.2, TOP + 0.2, 0, projector); cyl(0.09, 0.3, M.metal, 0.15, TOP + 0.2, 0, projector, 14).rotation.z = Math.PI / 2;
  const mkSlide = (lines: string[], col: string) => { const [c, g] = P.canvas(512, 384); g.clearRect(0, 0, 512, 384); g.fillStyle = col; g.font = 'bold 46px "Courier New", monospace'; g.textAlign = 'left'; lines.forEach((l, i) => g.fillText(l, 24, 60 + i * 62)); g.strokeStyle = col; g.lineWidth = 5; g.strokeRect(4, 4, 504, 376); return c; };
  const sl1 = e.add(new THREE.PlaneGeometry(1.3, 0.975), new THREE.MeshBasicMaterial({map: P.tex(mkSlide(['KQXWJZMQ', 'PLRTNBVC', 'XJQWKMZD', 'TRNHQLPS', 'ZKQWXJMB'], '#0a2a8a')), transparent: true, side: THREE.DoubleSide, depthWrite: false, fog: false}), 0, 0, 0, dsk, false); sl1.userData.ndSkip = true;
  const sl2 = e.add(new THREE.PlaneGeometry(1.3, 0.975), new THREE.MeshBasicMaterial({map: P.tex(mkSlide(['WQJXKZQM', 'BVNTRLPC', 'DZMKWJQX', 'SPLQHNRT', 'BMJXWQKZ'], '#b04a00')), transparent: true, side: THREE.DoubleSide, depthWrite: false, fog: false}), 0, 0, 0, dsk, false); sl2.userData.ndSkip = true;
  const slc = (() => { const [c, g] = P.canvas(512, 384); g.clearRect(0, 0, 512, 384); g.fillStyle = 'rgba(255,255,230,.92)'; g.fillRect(16, 132, 480, 62); g.fillStyle = '#0a2a8a'; g.font = 'bold 50px "Courier New", monospace'; g.textAlign = 'center'; g.fillText('ATTACK AT DAWN', 256, 178); return c; })();
  const slideClear = e.add(new THREE.PlaneGeometry(1.3, 0.975), new THREE.MeshBasicMaterial({map: P.tex(slc), transparent: true, side: THREE.DoubleSide, depthWrite: false, fog: false, opacity: 0}), 0, 0, 0, dsk, false); slideClear.userData.ndSkip = true;
  const lightbox = e.add(new THREE.PlaneGeometry(1.5, 1.15), new THREE.MeshBasicMaterial({color: '#fffbe8', fog: false}), 0, 0, 0, dsk, false); lightbox.userData.ndSkip = false;
  const beam = skip(e.add(new THREE.ConeGeometry(0.7, 2.4, 20, 1, true), new THREE.MeshBasicMaterial({color: '#fff2b0', transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false, fog: false}), 0, 0, 0, dsk, false));
  // lightbox and the slides are parked by the story each frame (they live at the projector)
  const ring = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({color: ACCENT, depthTest: false, depthWrite: false, transparent: true, fog: false, side: THREE.DoubleSide}));
  ring.renderOrder = 50; ring.frustumCulled = false; ring.userData.ndSkip = true; ring.visible = false; S.add(ring);

  // ============ THE TAILOR'S LOFT (analogy) ============
  const tlr = group(O_TLR);
  room(tlr, e.texMat(P.clapboard(61, 172, 34, 62), 1.6, 1.2), M.wood, {x: -2.4, y: 1.8, w: 1.4, h: 1.5}, '#c8a878');
  const mkCloth = (txt: string, col: string, col2: string) => { const [c, g] = P.canvas(512, 512); g.fillStyle = col; g.fillRect(0, 0, 512, 512); g.strokeStyle = col2; g.lineWidth = 3; for (let i = -512; i < 512; i += 26) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 512, 512); g.stroke(); }
    g.fillStyle = '#1b1822'; g.font = 'bold 58px "Lilita One"'; g.textAlign = 'center'; txt.split('/').forEach((l, i) => g.fillText(l, 256, 200 + i * 80)); return c; };
  box(3.4, 0.08, 0.1, M.woodD, 0.3, 2.35, -2.2, tlr); box(0.1, 2.4, 0.1, M.woodD, -1.4, 1.2, -2.2, tlr); box(0.1, 2.4, 0.1, M.woodD, 2.0, 1.2, -2.2, tlr);
  const clothL = e.add(new THREE.PlaneGeometry(1.55, 1.7, 6, 6), e.toon({map: P.tex(mkCloth('I WAS/AT HOME', '#e8d0a0', '#d4b880')), side: THREE.DoubleSide}), -0.6, 1.4, -2.15, tlr, false);
  const clothR = e.add(new THREE.PlaneGeometry(1.55, 1.7, 6, 6), e.toon({map: P.tex(mkCloth('HOME IT/WAS I', '#b8d8d0', '#98c0b8')), side: THREE.DoubleSide}), 0.95, 1.4, -2.15, tlr, false);
  const stitches: THREE.Mesh[] = [];
  for (let i = 0; i < 12; i++) stitches.push(e.add(new THREE.BoxGeometry(0.085, 0.022, 0.012), T('#2a2030'), 0.17 + 0.03 * Math.sin(i * 0.9), 0.62 + i * 0.13, -2.12, tlr, false));
  for (const [x, z, c] of [[-3.6, -1.0, '#c86a4a'], [-3.9, 0.2, '#4a7ac8']] as [number, number, string][]) { const m = new THREE.Group(); m.position.set(x, 0, z); tlr.add(m); cyl(0.04, 1.5, M.woodD, 0, 0.75, 0, m, 8); cyl(0.2, 0.6, T(c), 0, 1.2, 0, m, 12); e.add(new THREE.SphereGeometry(0.1, 10, 8), T(c), 0, 1.6, 0, m, false); cyl(0.2, 0.05, M.woodD, 0, 0.03, 0, m, 12); }
  table(tlr, 2.0, 0.8, 2.9, -1.6); for (let i = 0; i < 8; i++) cyl(0.05, 0.1, T(['#c84a6a', '#4a9ac8', '#e8c23a', '#6ac84a'][i % 4]), 2.2 + i * 0.16, TOP + 0.09, -1.6 + (i % 2) * 0.15, tlr, 10);
  for (let i = 0; i < 5; i++) cyl(0.17, 0.7, T(['#c84a6a', '#4a9ac8', '#e8c23a', '#6ac84a', '#8a5ac8'][i]), 4.0 - (i % 2) * 0.05, 0.35 + Math.floor(i / 2) * 0.05, 0.3 + i * 0.36, tlr, 14).rotation.z = 1.5;
  board(tlr, 'TAILOR & SON', 2.9, 2.5, -2.9, 2.2, 0.5, {bg: '#2f5a6a', fg: '#ffe9a8', border: '#ffe9a8'});
  const needle = new THREE.Group(); needle.visible = false; S.add(needle); cyl(0.006, 0.22, T('#dfe6ea'), 0, 0, 0, needle, 6); e.add(new THREE.SphereGeometry(0.02, 6, 4), T('#2a2030'), 0, 0.12, 0, needle, false);

  // ============ shared FX ============
  const pipeSmoke: THREE.Mesh[] = [];
  for (let i = 0; i < 6; i++) pipeSmoke.push(skip(e.add(new THREE.SphereGeometry(0.05, 8, 6), T('#e8e8e8', {transparent: true, opacity: 0.5}), 0, -50, 0, S, false)));
  const pipe = new THREE.Group(); pipe.visible = false; S.add(pipe); cyl(0.012, 0.16, T('#4a2a1a'), 0, 0, 0, pipe, 6).rotation.z = 1.4; cyl(0.03, 0.06, T('#3a2010'), 0.08, 0.03, 0, pipe, 8);
  const sweat: THREE.Mesh[] = [];
  for (let i = 0; i < 3; i++) sweat.push(skip(e.add(new THREE.SphereGeometry(0.03, 8, 6), T('#bfe6ff', {emissive: '#6ab8e8', emissiveIntensity: 0.3}), 0, -50, 0, S, false)));

  const hat = new THREE.Group(); hat.visible = false; S.add(hat);
  e.add(new THREE.SphereGeometry(0.16, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), T('#4a3020'), 0, 0.02, 0, hat); cyl(0.26, 0.025, T('#4a3020'), 0, 0.0, 0, hat, 20);
  return {hat, tape1, tape2, tapeMats, keys, lamp, lampLight, hookBoard, noteSend, crate, clockSec, clockMin, needles, page, arcs, antenna, smoke, pencilOff, nameTag, datePlate, curtains,
    stripA, stripB, tiles, guess, ribbon, sketch, pencil, glows, ring, dust, labelSame,
    slide1: sl1, slide2: sl2, slideClear, beam, box: lightbox, projector, clothL, clothR, stitches, needle, pipeSmoke, pipe, sweat, reels};
}
