// World for "debugdoor": the Morris worm (1988). Four little sets stand 40 m apart in one scene; the camera whips between them.
//   LAB (x=0)      1980s university computer lab: terminals, tape reel, cable trunks, server cabinet (SENDMAIL / DEBUG: ON)
//   NIGHT (x=-40)  a dim dorm room with one glowing terminal and rain on the window (the hook, and the "You see," dive)
//   MAP (x=40)     a control room with the United States on the wall; red dots spread, phones ring, terminals freeze
//   DRIVE (x=80)   the analogy: a drive-through lane, a speaker post, a yellow window and a cook
// Every set is local coordinates + its origin. The back wall is at z = -3.7, side walls at x = +-4.5, the front is open.
import * as THREE from 'three';
import {ToonEngine} from '../../toon/engine';
import * as P from '../../toon/paint';
import {V3} from '../../toon/motion';

export const ACCENT = '#FF2A2A';       // ONLY the hand-drawn ring on the TO: line uses it
export const LAB: V3 = [0, 0, 0], NIGHT: V3 = [-40, 0, 0], MAP: V3 = [40, 0, 0], DRIVE: V3 = [80, 0, 0];
export const ORIGINS = [NIGHT, LAB, MAP, DRIVE];
export const loc = (o: V3, x: number, y: number, z: number): V3 => [o[0] + x, o[1] + y, o[2] + z];
/** the big terminal in the night room (the hook, the TO: line and the ring) */
export const HERO_TERM = {x: 0, y: 0.95, z: -2.25, s: 1.6};
export const termScreen = (o: V3, t: {x: number; y: number; z: number; s: number}): V3 => [o[0] + t.x, t.y + 0.04 + 0.23 * t.s, t.z + 0.236 * t.s];
/** US map on the control-room wall (centre, width, height) */
export const MAPB = {x: 0, y: 2.0, z: -3.55, w: 4.6, h: 2.6};
export const CITIES: [number, number][] = [[0.88, 0.27], [0.85, 0.36], [0.8, 0.3], [0.9, 0.42], [0.82, 0.5], [0.74, 0.4], [0.7, 0.3], [0.78, 0.6], [0.66, 0.5], [0.62, 0.38],
  [0.58, 0.58], [0.55, 0.3], [0.5, 0.45], [0.48, 0.62], [0.44, 0.35], [0.4, 0.5], [0.36, 0.7], [0.34, 0.3], [0.3, 0.45], [0.26, 0.25], [0.22, 0.4], [0.18, 0.55], [0.14, 0.3],
  [0.1, 0.42], [0.2, 0.7], [0.7, 0.72], [0.52, 0.78], [0.3, 0.62], [0.62, 0.22], [0.46, 0.2]];

const mono = (g: CanvasRenderingContext2D, px: number) => { g.font = `bold ${px}px monospace`; g.textBaseline = 'top'; };
/** a terminal screen: green text lines, optional blinking cursor, optional header bar */
function screenTex(lines: string[], o: {col?: string; bg?: string; cursor?: boolean; head?: string; hl?: number} = {}) {
  const {col = '#7dff9a', bg = '#04140a', cursor = false, head, hl = -1} = o;
  const [c, g] = P.canvas(512, 384);
  g.fillStyle = bg; g.fillRect(0, 0, 512, 384);
  if (head) { g.fillStyle = col; g.fillRect(0, 0, 512, 40); g.fillStyle = bg; mono(g, 30); g.fillText(head, 16, 5); }
  mono(g, 38);
  let y = head ? 58 : 36, last = 0;
  lines.forEach((l, i) => {
    if (i === hl) { g.fillStyle = 'rgba(125,255,154,.22)'; g.fillRect(8, y - 4, 496, 50); }
    g.fillStyle = col; g.fillText(l, 20, y); last = g.measureText(l).width; y += 56;
  });
  if (cursor) { g.fillStyle = col; g.fillRect(24 + last, y - 56, 22, 40); }
  g.strokeStyle = 'rgba(0,0,0,.18)'; g.lineWidth = 2;
  for (let k = 0; k < 384; k += 6) { g.beginPath(); g.moveTo(0, k); g.lineTo(512, k); g.stroke(); }     // scan lines
  return c;
}
/** a two-line painted board (the hook, the court): big white-on-dark caps */
function board(lines: string[], w = 768, h = 512, bg = '#1c2a44', fg = '#fff3d0', accent = '#ffd23a') {
  const [c, g] = P.canvas(w, h);
  g.fillStyle = bg; g.fillRect(0, 0, w, h);
  g.strokeStyle = accent; g.lineWidth = 16; g.strokeRect(20, 20, w - 40, h - 40);
  g.textAlign = 'center'; g.textBaseline = 'middle';
  const n = lines.length, lh = (h - 100) / n;
  lines.forEach((l, i) => {
    let s = lh * 0.8; g.font = `${s}px "Lilita One"`;
    while (g.measureText(l).width > w - 110 && s > 10) { s -= 2; g.font = `${s}px "Lilita One"`; }
    g.fillStyle = i === n - 1 ? accent : fg; g.fillText(l, w / 2, 50 + lh * (i + 0.52));
  });
  return c;
}
const floppyTex = () => {
  const [c, g] = P.canvas(128, 128);
  g.fillStyle = '#2f4f8a'; g.fillRect(0, 0, 128, 128);
  g.fillStyle = '#c9ced6'; g.fillRect(30, 0, 66, 40);
  g.fillStyle = '#1b2236'; g.fillRect(70, 6, 14, 28);
  g.fillStyle = '#f4ecd8'; g.fillRect(14, 62, 100, 56);
  g.fillStyle = '#3a3a48'; g.font = 'bold 22px monospace'; g.textBaseline = 'top'; g.fillText('WORM.C', 22, 74); g.fillRect(22, 100, 70, 4);
  return c;
};

export function buildWorld(e: ToonEngine) {
  const T = (c: string, extra: THREE.MeshToonMaterialParameters = {}) => e.toon({color: c, ...extra});
  const glow = (c: string, i = 1) => T(c, {emissive: c, emissiveIntensity: i});
  const S = e.scene;
  const M = {
    wood: e.texMat(P.planks(9), 1, 1), woodD: e.texMat(P.planks(19), 2, 1), trim: T('#f4ecd8'), dark: T('#2f2c38'), metal: T('#9fb7c2'), beige: T('#d8cfb8'), beigeD: T('#b5ab94'),
    plaster: e.texMat(P.plaster(6, 40, 82), 3, 2), clap: e.texMat(P.clapboard(4, 40, 24, 74), 3, 2), brick: e.texMat(P.brick(1), 3, 2), asphalt: e.texMat(P.asphalt(8), 12, 3),
    glass: T('#2c3c5c'), pole: T('#7a5838'),
  };
  const box = (parent: THREE.Object3D, w: number, h: number, d: number, mat: THREE.Material, x: number, y: number, z: number, cast = true) => e.add(e.tbox(w, h, d, 1), mat, x, y, z, parent, cast);
  const plane = (parent: THREE.Object3D, w: number, h: number, mat: THREE.Material, x: number, y: number, z: number, ry = 0) => { const m = e.add(new THREE.PlaneGeometry(w, h), mat, x, y, z, parent, false); m.rotation.y = ry; return m; };
  /** sign board: dark frame + painted face, auto-fitted text */
  const signBoard = (parent: THREE.Object3D, text: string, x: number, y: number, z: number, w: number, h: number, o: Parameters<typeof P.sign>[1] = {}) => {
    const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g);
    box(g, w + 0.1, h + 0.1, 0.08, T('#2a2030'), 0, 0, 0);
    plane(g, w, h, e.toon({map: P.tex(P.sign(text, {w: Math.round(512 * w / h * 0.5) * 2 || 512, h: 256, ...o}))}), 0, 0, 0.05);
    return g;
  };
  const room = (o: V3, wall: THREE.Material, floor: THREE.Material, W = 9, ceil = 3.6) => {
    const g = new THREE.Group(); g.position.set(...o); S.add(g);
    box(g, W, 0.2, 11.4, floor, 0, -0.1, 1.9, false);
    box(g, W + 0.4, ceil, 0.2, wall, 0, ceil / 2, -3.7, false);
    for (const s of [-1, 1]) box(g, 0.2, ceil, 11.4, wall, s * (W / 2 + 0.1), ceil / 2, 1.9, false);
    box(g, W + 0.4, 0.2, 11.4, T('#e8e2d4'), 0, ceil + 0.1, 1.9, false);
    box(g, W, 0.1, 0.12, M.trim, 0, 0.06, -3.58, false);       // skirting
    return g;
  };
  /** a beige 1980s terminal (monitor + keyboard); returns the screen mesh */
  const terminal = (parent: THREE.Object3D, x: number, y: number, z: number, s: number, mat: THREE.Material, ry = 0) => {
    const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; g.scale.setScalar(s); parent.add(g);
    box(g, 0.5, 0.4, 0.42, M.beige, 0, 0.23, 0); box(g, 0.44, 0.34, 0.06, M.beigeD, 0, 0.23, 0.2);
    const scr = plane(g, 0.38, 0.285, mat, 0, 0.23, 0.236);
    box(g, 0.46, 0.035, 0.17, M.beige, 0, 0.02, 0.4); box(g, 0.4, 0.012, 0.1, M.dark, 0, 0.045, 0.4, false);
    e.add(new THREE.SphereGeometry(0.012, 6, 5), glow('#ffd23a', 1), 0.2, 0.08, 0.215, g, false);
    return scr;
  };
  const scrMat = (c: HTMLCanvasElement) => { const t = P.tex(c); return e.toon({map: t, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: 0.8}); };
  const stool = (parent: THREE.Object3D, x: number, z: number) => { e.add(new THREE.CylinderGeometry(0.2, 0.2, 0.06, 14), T('#3a3a48'), x, 0.6, z, parent); e.add(new THREE.CylinderGeometry(0.04, 0.05, 0.6, 8), M.metal, x, 0.3, z, parent, false); };
  const plant = (parent: THREE.Object3D, x: number, z: number, s = 1) => {
    e.add(new THREE.CylinderGeometry(0.2 * s, 0.15 * s, 0.35 * s, 10), T('#b5603a'), x, 0.18 * s, z, parent);
    for (let k = 0; k < 6; k++) { const l = e.add(new THREE.SphereGeometry(0.16 * s, 8, 6), T(['#4f9e4a', '#62b04f'][k % 2]), x + Math.cos(k) * 0.14 * s, 0.55 * s + (k % 3) * 0.12 * s, z + Math.sin(k) * 0.14 * s, parent); l.scale.set(0.7, 1.5, 0.7); }
  };
  const floppyGeo = new THREE.BoxGeometry(0.24, 0.014, 0.24);
  const floppyMat = e.toon({map: P.tex(floppyTex())});
  const floppy = (parent: THREE.Object3D) => e.add(floppyGeo, floppyMat, 0, -50, 0, parent, false);

  // ---------------- ground between the sets (what the whips fly over) ----------------
  const gnd = e.add(new THREE.PlaneGeometry(600, 120), T('#9aa88c'), 20, -0.02, 10, S, false); gnd.rotation.x = -Math.PI / 2;
  e.addClouds(10, 3);

  // =============================== LAB ===============================
  const lab = room(LAB, M.clap, M.wood);
  // window with clapboard trim, daylight and a view
  for (const [w, h, x, y] of [[1.7, 0.12, 1.2, 2.72], [1.7, 0.14, 1.2, 1.28], [0.12, 1.5, 0.4, 2.0], [0.12, 1.5, 2.0, 2.0]]) box(lab, w, h, 0.14, M.trim, x, y, -3.56);
  plane(lab, 1.5, 1.4, T('#bfe0ff', {emissive: '#9ccaf5', emissiveIntensity: 0.9}), 1.2, 2.0, -3.58);
  box(lab, 0.06, 1.4, 0.06, M.trim, 1.2, 2.0, -3.5, false); box(lab, 1.5, 0.06, 0.06, M.trim, 1.2, 2.0, -3.5, false);
  // corkboard of printouts
  const [cc, cg] = P.canvas(512, 320); cg.fillStyle = '#b8895a'; cg.fillRect(0, 0, 512, 320);
  const cr = P.rng(5); for (let i = 0; i < 9; i++) { cg.fillStyle = ['#f4ecd8', '#e8f0f4', '#fff2b8'][i % 3]; cg.fillRect(20 + (i % 5) * 96 + cr() * 8, 20 + Math.floor(i / 5) * 150 + cr() * 14, 80, 110); cg.fillStyle = '#6a6a74'; for (let k = 0; k < 7; k++) cg.fillRect(30 + (i % 5) * 96, 34 + Math.floor(i / 5) * 150 + k * 13, 60, 4); }
  box(lab, 2.0, 1.2, 0.08, T('#6a4a2a'), -2.5, 2.0, -3.58); plane(lab, 1.9, 1.1, e.toon({map: P.tex(cc)}), -2.5, 2.0, -3.53);
  signBoard(lab, 'NO FOOD IN LAB', -2.5, 3.0, -3.55, 1.5, 0.34, {bg: '#fff2b8', fg: '#2a2030', sub: 'THIS MEANS YOU'});
  // long desk with terminals and coffee stains
  box(lab, 5.2, 0.08, 0.95, M.woodD, -0.4, 0.95, -2.95);
  for (const x of [-2.9, 2.1]) box(lab, 0.08, 0.95, 0.85, M.woodD, x, 0.47, -2.95);
  for (let i = 0; i < 4; i++) { const st = e.add(new THREE.CircleGeometry(0.07, 14), T('#6a4a2a'), -2.2 + i * 1.2, 1.0, -2.6, lab, false); st.rotation.x = -Math.PI / 2; }
  const okTex = (k: number) => [screenTex(['> login:', '> mail', '> _'], {cursor: false}), screenTex(['> login:', '> mail', '> _'], {cursor: true})][k];
  const labOk = [0, 1].map((k) => scrMat(okTex(k)));
  const labDead = scrMat(screenTex(['SYSTEM', 'LOAD: 99.9', 'NO RESPONSE'], {col: '#ffb84a', bg: '#1a1004', head: 'HUNG'}));
  const labAsk = scrMat(screenTex(['ALREADY', 'INFECTED?', '', '> NO'], {col: '#7dff9a', cursor: false, head: 'REPLY'}));
  const labYes = scrMat(screenTex(['ALREADY', 'INFECTED?', '', '> YES'], {col: '#ffd23a', head: 'REPLY'}));
  const labScreens: THREE.Mesh[] = [];
  [-2.4, -1.4, -0.4].forEach((x, i) => labScreens.push(terminal(lab, x, 0.99, -2.85, 1.05, labOk[0], 0.18 - i * 0.1)));
  const askScreen = labScreens[2];
  // the frozen machine (the ending) sits on a front desk
  const fdesk = new THREE.Group(); fdesk.position.set(0.3, 0, 1.3); lab.add(fdesk);
  box(fdesk, 1.9, 0.08, 0.9, M.woodD, 0, 0.95, 0); for (const sx of [-0.85, 0.85]) box(fdesk, 0.08, 0.95, 0.8, M.woodD, sx, 0.47, 0);
  const frozenScreen = terminal(fdesk, 0, 0.99, -0.05, 1.15, labDead);
  const pileDesk: V3 = loc(LAB, 0.3, 1.0, 1.25);
  // second desk for the first pile (left)
  const pdesk = new THREE.Group(); pdesk.position.set(-2.9, 0, 1.2); lab.add(pdesk);
  box(pdesk, 1.4, 0.08, 0.8, M.woodD, 0, 0.95, 0); for (const sx of [-0.62, 0.62]) box(pdesk, 0.08, 0.95, 0.7, M.woodD, sx, 0.47, 0);
  const pileA: V3 = loc(LAB, -2.9, 1.0, 1.2);
  // tape reel unit (spinning reels) + cable trunks on the floor
  box(lab, 0.8, 1.7, 0.6, M.dark, 0.95, 0.85, -3.0); box(lab, 0.7, 0.5, 0.06, T('#3a4a6a'), 0.95, 1.35, -2.68);
  const reels: THREE.Group[] = [];
  for (const dx of [-0.19, 0.19]) {
    const r = new THREE.Group(); r.position.set(0.95 + dx, 1.35, -2.62); lab.add(r);
    const d = e.add(new THREE.CylinderGeometry(0.15, 0.15, 0.04, 20), T('#d8dde2'), 0, 0, 0, r, false); d.rotation.x = Math.PI / 2;
    for (let k = 0; k < 3; k++) { const sp = e.add(new THREE.BoxGeometry(0.26, 0.03, 0.05), T('#3a3a48'), 0, 0, 0.03, r, false); sp.rotation.z = (k * Math.PI) / 3; }
    reels.push(r);
  }
  const trunkCols = ['#2f5f8a', '#6a4a2a', '#2f7a5a', '#7a3f6a'];
  for (let i = 0; i < 4; i++) e.wire([3.0, 0.1, -2.0 + i * 0.15], [-3.4, 0.06, 0.2 + i * 0.5], 0.05, 0.05, T(trunkCols[i]), lab);
  // server cabinet: SENDMAIL label + the glowing DEBUG: ON sticker
  box(lab, 0.95, 2.1, 0.8, T('#6a7488'), 3.0, 1.05, -2.9);
  for (let k = 0; k < 5; k++) box(lab, 0.8, 0.05, 0.02, M.dark, 3.0, 0.4 + k * 0.28, -2.48, false);
  signBoard(lab, 'SENDMAIL', 3.0, 1.85, -2.45, 0.8, 0.26, {bg: '#f4ecd8', fg: '#2a2030', border: '#2a2030', aged: false});
  const sticker = plane(lab, 0.62, 0.26, e.toon({map: P.tex(P.sign('DEBUG: ON', {w: 512, h: 220, bg: '#ffec6a', fg: '#2a2030', border: '#2a2030', aged: false})), emissive: '#ffe14d', emissiveIntensity: 0.9}), 3.0, 1.3, -2.49);
  for (let k = 0; k < 3; k++) e.add(new THREE.SphereGeometry(0.03, 8, 6), glow(['#7dff9a', '#ffd23a', '#7dff9a'][k], 1), 2.7 + k * 0.08, 1.62, -2.48, lab, false);
  // clutter: shelves with binders, coffee machine, plants, cart, wastebasket, stack of paper
  box(lab, 0.9, 0.06, 0.3, M.woodD, -4.1, 1.9, -3.4); for (let k = 0; k < 6; k++) box(lab, 0.1, 0.35, 0.22, T(['#c84a3a', '#2f6fa8', '#e9b44c', '#2f8f83', '#7a4fc2', '#d96a4a'][k]), -4.35 + k * 0.14, 2.1, -3.4, false);
  plant(lab, -4.0, -1.0, 1.1); plant(lab, 4.0, 0.6, 0.9);
  box(lab, 0.6, 0.9, 0.5, T('#8a8f9a'), 4.0, 0.45, -1.6); e.add(new THREE.CylinderGeometry(0.1, 0.1, 0.2, 10), T('#f4f1ea'), 4.0, 1.0, -1.6, lab);
  for (let k = 0; k < 5; k++) box(lab, 0.5, 0.05, 0.4, T('#f4f1ea'), 3.6, 0.03 + k * 0.05, 1.8, false);
  stool(lab, -0.2, 0.2); stool(lab, 0.7, 2.0);
  // judge's bench (court beat only)
  const bench = new THREE.Group(); bench.position.set(-2.7, 0, -1.2); lab.add(bench); bench.visible = false;
  box(bench, 2.2, 1.1, 0.7, M.woodD, 0, 0.55, 0); box(bench, 2.4, 0.08, 0.9, T('#5a3a26'), 0, 1.14, 0);
  signBoard(bench, 'COURT IN SESSION', 0, 0.62, 0.38, 1.7, 0.4, {bg: '#e9dcc0', fg: '#2a2030'});
  const gavel = new THREE.Group(); gavel.position.set(-0.2, 1.22, 0.1); bench.add(gavel);
  const gh = e.add(new THREE.CylinderGeometry(0.03, 0.03, 0.34, 8), T('#7a5030'), 0, 0.1, 0, gavel, false); gh.rotation.z = Math.PI / 2;
  e.add(new THREE.CylinderGeometry(0.07, 0.07, 0.16, 10), T('#5a3a26'), 0.17, 0.1, 0, gavel, false);
  gavel.visible = false;
  const gavelBase: V3 = loc(LAB, -2.9, 1.22, -1.1);
  // broom for the community service
  const broom = new THREE.Group(); lab.add(broom); broom.visible = false;
  e.add(new THREE.CylinderGeometry(0.02, 0.02, 1.5, 6), T('#b58a50'), 0, 0.75, 0, broom, false);
  box(broom, 0.42, 0.14, 0.1, T('#e0c060'), 0, 0.05, 0, false);
  const dust: THREE.Mesh[] = []; for (let i = 0; i < 6; i++) dust.push(e.add(new THREE.SphereGeometry(0.09, 8, 6), T('#f6efe8', {transparent: true, opacity: 0.8}), 0, -50, 0, S, false));
  // the worm (green beads, a face) and its copies
  const wormMat = T('#7bd44a'), wormMat2 = T('#4f9e2a');
  const mkWorm = () => { const g = new THREE.Group(); S.add(g); const seg: THREE.Mesh[] = [];
    for (let k = 0; k < 6; k++) seg.push(e.add(new THREE.SphereGeometry(0.1 - k * 0.006, 12, 9), k % 2 ? wormMat2 : wormMat, 0, 0, 0, g));
    for (const sx of [-1, 1]) { e.add(new THREE.SphereGeometry(0.03, 8, 6), T('#fff'), sx * 0.04, 0.04, 0.085, seg[0], false); e.add(new THREE.SphereGeometry(0.014, 6, 5), T('#111'), sx * 0.04, 0.04, 0.11, seg[0], false); }
    g.visible = false; return {g, seg}; };
  const worms = [mkWorm(), mkWorm(), mkWorm(), mkWorm()];
  // floppy disks: a pool for the piles (L11 on the left desk, L14 over the frozen machine)
  const disks: THREE.Mesh[] = []; for (let i = 0; i < 100; i++) disks.push(floppy(S));
  const miniGlow = glow('#7dff9a', 0.9);
  // foreground parallax in the lab: a hanging lamp, a coat stand and a wheeled chair at the open edge
  const lamp = new THREE.Group(); lamp.position.set(2.4, 3.0, 3.6); lab.add(lamp);
  e.add(new THREE.CylinderGeometry(0.012, 0.012, 0.6, 6), M.dark, 0, 0.3, 0, lamp, false);
  e.add(new THREE.ConeGeometry(0.32, 0.26, 14, 1, true), T('#2f6e64', {side: THREE.DoubleSide}), 0, -0.05, 0, lamp, false);
  e.add(new THREE.SphereGeometry(0.1, 10, 8), glow('#fff4d0', 1), 0, -0.1, 0, lamp, false);
  const chair = new THREE.Group(); chair.position.set(-2.5, 0, 3.8); chair.rotation.y = 0.5; lab.add(chair);
  e.add(new THREE.CylinderGeometry(0.22, 0.22, 0.07, 14), T('#c84a3a'), 0, 0.5, 0, chair); box(chair, 0.4, 0.5, 0.06, T('#c84a3a'), 0, 0.85, -0.2); e.add(new THREE.CylinderGeometry(0.04, 0.04, 0.45, 8), M.metal, 0, 0.25, 0, chair, false);

  // =============================== NIGHT ===============================
  const night = room(NIGHT, e.texMat(P.plaster(7, 230, 38), 3, 2), M.wood);
  box(night, 2.6, 0.08, 1.0, M.woodD, 0, 0.95, -2.9); for (const sx of [-1.2, 1.2]) box(night, 0.08, 0.95, 0.9, M.woodD, sx, 0.47, -2.9);
  const nightSt = [
    screenTex(['TO: ', 'SUBJ: hello', 'BODY: hi'], {cursor: true, hl: 0}),
    screenTex(['TO: |/bin/sh', 'SUBJ: hello', 'BODY: hi'], {cursor: true, hl: 0}),
    screenTex(['TO: |/bin/sh', 'SUBJ: hello', 'SENDING...'], {cursor: false, hl: 0}),
    screenTex(['TO: |/bin/sh', 'ACCEPTED', 'RUNNING...'], {col: '#ffffff', cursor: true, hl: 0}),
  ].map(scrMat);
  const nightScreen = terminal(night, HERO_TERM.x, HERO_TERM.y + 0.04, HERO_TERM.z, HERO_TERM.s, nightSt[0]);
  const flashMat = new THREE.MeshBasicMaterial({color: '#e8ffe8', transparent: true, opacity: 0, fog: false, depthWrite: false});
  const flash = plane(night, 0.6, 0.45, flashMat, HERO_TERM.x, HERO_TERM.y + 0.04 + 0.23 * HERO_TERM.s, HERO_TERM.z + 0.236 * HERO_TERM.s + 0.012);
  const termLight = e.add(new THREE.SphereGeometry(0.5, 12, 8), new THREE.MeshBasicMaterial({color: '#7dff9a', transparent: true, opacity: 0.1, fog: false, depthWrite: false}), 0, 1.4, -1.6, night, false); termLight.userData.ndSkip = true;
  // the hook board and the stakes
  const hookBoard = new THREE.Group(); hookBoard.position.set(-0.05, 2.62, -3.56); night.add(hookBoard);
  box(hookBoard, 1.62, 1.04, 0.07, T('#2a2030'), 0, 0, 0); plane(hookBoard, 1.52, 0.94, e.toon({map: P.tex(board(['TYPE IT IN', 'THE TO: LINE']))}), 0, 0, 0.045);
  signBoard(night, '6,000 COMPUTERS', -1.55, 1.6, -3.56, 1.0, 0.34, {bg: '#e9dcc0', fg: '#2a2030', sub: 'OBEYING', aged: false});
  // rain window with streaks, a lit city beyond
  box(night, 1.9, 1.5, 0.14, M.trim, 2.7, 2.1, -3.58);
  const [wc, wg] = P.canvas(256, 256); const wgr = wg.createLinearGradient(0, 0, 0, 256); wgr.addColorStop(0, '#1d2a78'); wgr.addColorStop(1, '#5a78d8'); wg.fillStyle = wgr; wg.fillRect(0, 0, 256, 256);
  const wr = P.rng(9); for (let i = 0; i < 14; i++) { wg.fillStyle = ['#ffd27a', '#7fe0d0', '#fff3c4'][i % 3]; wg.fillRect(wr() * 230, 150 + wr() * 90, 10 + wr() * 14, 14 + wr() * 30); }
  plane(night, 1.7, 1.3, T('#ffffff', {map: P.tex(wc), emissive: '#ffffff', emissiveMap: P.tex(wc), emissiveIntensity: 0.55}), 2.7, 2.1, -3.5);
  const drops: THREE.Mesh[] = []; for (let i = 0; i < 16; i++) drops.push(e.add(new THREE.CapsuleGeometry(0.014, 0.1, 3, 5), T('#cfe6ff', {emissive: '#9ccaf5', emissiveIntensity: 0.6}), 0, -50, 0, night, false));
  // bed, cluttered desk bits, pizza box, floppies, poster
  box(night, 1.9, 0.5, 1.0, T('#5b7fd0'), -3.2, 0.3, -2.8); box(night, 0.6, 0.15, 0.4, T('#f4f1ea'), -3.6, 0.65, -2.8, false);
  box(night, 0.5, 0.06, 0.5, T('#e9b44c'), -0.9, 1.01, -2.6, false); box(night, 0.5, 0.05, 0.5, T('#f4ecd8'), -0.9, 1.07, -2.6, false);
  for (let i = 0; i < 4; i++) { const f = floppy(night); f.position.set(0.95 + i * 0.07, 1.0 + i * 0.015, -2.5 + (i % 2) * 0.1); f.rotation.y = i * 0.5; }
  signBoard(night, 'FINALS WEEK', -3.2, 2.3, -3.56, 1.3, 0.4, {bg: '#fff2b8', fg: '#2a2030', sub: 'CS 414'});
  plant(night, -4.0, 0.2, 1.0); stool(night, -0.9, -1.2);
  // mini glowing computers that fly out of the screen on "thousands of computers" (3D, blinking)
  const minis: THREE.Group[] = [];
  for (let i = 0; i < 32; i++) { const m = new THREE.Group(); S.add(m); box(m, 0.22, 0.18, 0.2, M.beige, 0, 0, 0, false); plane(m, 0.16, 0.12, miniGlow, 0, 0.01, 0.105); m.visible = false; minis.push(m); }
  // foreground: a desk lamp and the bed's post at the open edge
  const dl = new THREE.Group(); dl.position.set(2.3, 0, 3.6); night.add(dl);
  e.add(new THREE.CylinderGeometry(0.2, 0.25, 0.1, 12), M.dark, 0, 0.05, 0, dl); e.add(new THREE.CylinderGeometry(0.03, 0.03, 1.3, 8), M.dark, 0, 0.7, 0, dl, false);
  e.add(new THREE.ConeGeometry(0.28, 0.3, 14, 1, true), T('#e9b44c', {side: THREE.DoubleSide}), 0, 1.4, 0, dl, false); e.add(new THREE.SphereGeometry(0.1, 8, 6), glow('#fff4d0', 1), 0, 1.35, 0, dl, false);
  // the red ring (hand drawn, rebuilt while it draws; story.ts sets its geometry)
  const ring = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({color: ACCENT, depthTest: false, depthWrite: false, transparent: true, fog: false, side: THREE.DoubleSide}));
  ring.renderOrder = 50; ring.frustumCulled = false; ring.userData.ndSkip = true; ring.visible = false; S.add(ring);

  // =============================== MAP ===============================
  const map = room(MAP, M.brick, e.texMat(P.sidewalk(7), 3, 3), 9);
  const [mc, mg] = P.canvas(768, 432); mg.fillStyle = '#1d3a5a'; mg.fillRect(0, 0, 768, 432);
  mg.strokeStyle = 'rgba(255,255,255,.12)'; mg.lineWidth = 2; for (let x = 0; x < 768; x += 48) { mg.beginPath(); mg.moveTo(x, 0); mg.lineTo(x, 432); mg.stroke(); } for (let y = 0; y < 432; y += 48) { mg.beginPath(); mg.moveTo(0, y); mg.lineTo(768, y); mg.stroke(); }
  const us: [number, number][] = [[0.05, 0.28], [0.12, 0.1], [0.3, 0.08], [0.5, 0.1], [0.62, 0.07], [0.72, 0.1], [0.8, 0.05], [0.92, 0.12], [0.95, 0.28], [0.88, 0.4], [0.9, 0.55], [0.84, 0.8], [0.78, 0.7], [0.72, 0.52], [0.6, 0.55], [0.52, 0.65], [0.45, 0.85], [0.35, 0.62], [0.22, 0.6], [0.1, 0.5], [0.04, 0.4]];
  mg.beginPath(); us.forEach(([x, y], i) => (i ? mg.lineTo(x * 768, 40 + y * 380) : mg.moveTo(x * 768, 40 + y * 380))); mg.closePath();
  mg.fillStyle = '#e9dcc0'; mg.fill(); mg.lineWidth = 6; mg.strokeStyle = '#2a2030'; mg.stroke();
  box(map, MAPB.w + 0.2, MAPB.h + 0.2, 0.1, T('#2a2030'), MAPB.x, MAPB.y, MAPB.z); plane(map, MAPB.w, MAPB.h, e.toon({map: P.tex(mc), emissive: '#ffffff', emissiveMap: P.tex(mc), emissiveIntensity: 0.25}), MAPB.x, MAPB.y, MAPB.z + 0.06);
  signBoard(map, 'NETWORK STATUS', 0, 3.38, -3.5, 2.6, 0.4, {bg: '#2a2030', fg: '#ffe9a8', aged: false});
  const dots: THREE.Mesh[] = [];
  CITIES.forEach(([cx, cy], i) => dots.push(e.add(new THREE.SphereGeometry(0.075, 10, 8), glow('#e0452f', 0.9), MAPB.x + (cx - 0.5) * MAPB.w, MAPB.y + MAPB.h / 2 - (40 + cy * 380) / 432 * MAPB.h, MAPB.z + 0.16, map, false)));
  // phones on desks, filing cabinets, terminals (they freeze), rain window
  const phones: THREE.Group[] = [];
  for (let i = 0; i < 4; i++) { const d = new THREE.Group(); d.position.set(-3.4 + i * 1.5, 0.99, -2.6); map.add(d); box(d, 0.34, 0.12, 0.28, T(['#c84a3a', '#2f5fb0', '#e9b44c', '#2f8f83'][i]), 0, 0.06, 0); const h = box(d, 0.3, 0.05, 0.07, M.dark, 0, 0.16, 0, false); void h; phones.push(d); }
  box(map, 6.4, 0.08, 0.9, M.woodD, -0.3, 0.95, -2.7); for (const sx of [-3.4, 2.8]) box(map, 0.08, 0.95, 0.8, M.woodD, sx, 0.47, -2.7);
  const mapOk = [0, 1].map((k) => scrMat(screenTex(['NODE OK', 'LOAD: 0.4', '> _'], {cursor: k === 1, head: 'MON'})));
  const mapDead = scrMat(screenTex(['NODE DOWN', 'NO RESPONSE', ''], {col: '#ffb84a', bg: '#1a1004', head: 'MON'}));
  const mapScreens: THREE.Mesh[] = [];
  [-2.6, -1.3, 0.0, 1.3, 2.4].forEach((x, i) => mapScreens.push(terminal(map, x, 0.99, -2.55, 1.0, mapOk[0], 0.0 + (i - 2) * 0.05)));
  for (let i = 0; i < 3; i++) { box(map, 0.7, 1.7, 0.6, T('#7d8a8f'), -4.0 + (i === 0 ? 0 : 0), 0.85, -2.6 + i * 0.0 + 0, false).visible = false; }
  for (let i = 0; i < 3; i++) { box(map, 0.7, 1.5, 0.6, T('#7d8a8f'), 3.85, 0.75, -2.9 + i * 0.7); for (const k of [0.35, 0.8, 1.2]) box(map, 0.4, 0.05, 0.02, M.dark, 3.85 - 0.0, k, -2.9 + i * 0.7 + 0.31, false); }
  box(map, 1.7, 1.3, 0.14, M.trim, -3.7, 2.4, -3.58); plane(map, 1.5, 1.1, T('#6a82a8', {emissive: '#5a7098', emissiveIntensity: 0.6}), -3.7, 2.4, -3.5);
  const rain2: THREE.Mesh[] = []; for (let i = 0; i < 12; i++) rain2.push(e.add(new THREE.CapsuleGeometry(0.012, 0.09, 3, 5), T('#dfeeff', {emissive: '#9ccaf5', emissiveIntensity: 0.6}), 0, -50, 0, map, false));
  const mug = new THREE.Group(); S.add(mug); mug.visible = false;
  e.add(new THREE.CylinderGeometry(0.075, 0.07, 0.11, 12), T('#f4f1ea'), 0, 0, 0, mug, false); box(mug, 0.03, 0.07, 0.03, T('#f4f1ea'), 0.09, 0, 0, false);
  const coffee = e.add(new THREE.SphereGeometry(0.06, 8, 6), T('#4a2a18', {transparent: true, opacity: 0.9}), 0, -50, 0, S, false);
  plant(map, 4.0, 0.8, 1.0);
  const bell = new THREE.Group(); bell.position.set(-3.0, 3.1, 3.4); map.add(bell);
  e.add(new THREE.CylinderGeometry(0.012, 0.012, 0.5, 6), M.dark, 0, 0.25, 0, bell, false); e.add(new THREE.ConeGeometry(0.22, 0.2, 14, 1, true), T('#c9b04a', {side: THREE.DoubleSide}), 0, -0.05, 0, bell, false);
  e.add(new THREE.SphereGeometry(0.09, 8, 6), glow('#fff4d0', 1), 0, -0.08, 0, bell, false);
  const cab = new THREE.Group(); cab.position.set(3.4, 0, 3.7); map.add(cab); box(cab, 0.7, 1.4, 0.55, T('#7d8a8f'), 0, 0.7, 0); for (const k of [0.4, 0.9]) box(cab, 0.5, 0.05, 0.02, M.dark, 0, k, 0.29, false);
  const bubbles: THREE.Mesh[] = [];                                    // little "!" marks over frozen machines? they are phone-ring notes: pool of notes
  for (let i = 0; i < 8; i++) bubbles.push(e.add(new THREE.SphereGeometry(0.06, 8, 6), glow('#ffd23a', 0.8), 0, -50, 0, S, false));

  // =============================== DRIVE ===============================
  const dr = new THREE.Group(); dr.position.set(...DRIVE); S.add(dr);
  const grass = e.add(new THREE.PlaneGeometry(40, 30), T('#79b85a'), 0, 0.0, -2, dr, false); grass.rotation.x = -Math.PI / 2;
  box(dr, 40, 0.06, 4.2, M.asphalt, 0, 0.03, 4.4, false); box(dr, 40, 0.02, 0.1, T('#f2d36b'), 0, 0.07, 4.4, false);
  box(dr, 40, 0.12, 0.3, T('#bdb3a6'), 0, 0.06, 2.1, false); box(dr, 9, 0.06, 3.2, e.texMat(P.sidewalk(3), 2, 1), 0, 0.03, 0.4, false);
  // the hut with the yellow service window and the striped awning
  const hut = new THREE.Group(); hut.position.set(-0.4, 0, -0.9); dr.add(hut);
  box(hut, 3.8, 0.9, 0.2, T('#d96a4a'), 0, 0.45, 0.7); box(hut, 3.8, 0.55, 0.2, T('#d96a4a'), 0, 2.78, 0.7); box(hut, 1.0, 1.7, 0.2, T('#d96a4a'), -1.4, 1.65, 0.7); box(hut, 1.0, 1.7, 0.2, T('#d96a4a'), 1.4, 1.65, 0.7);
  box(hut, 3.8, 3.0, 0.2, T('#e9b44c'), 0, 1.5, -1.0, false); for (const s of [-1, 1]) box(hut, 0.2, 3.0, 1.9, T('#d96a4a'), s * 1.9, 1.5, -0.15);
  box(hut, 4.0, 0.15, 2.1, T('#6a4a2a'), 0, 3.0, -0.1);
  box(hut, 1.9, 0.08, 0.5, T('#ffd23a'), 0, 1.06, 0.82); for (const [w, h, x, y] of [[1.9, 0.08, 0, 2.5], [0.08, 1.5, -0.95, 1.7], [0.08, 1.5, 0.95, 1.7]]) box(hut, w, h, 0.12, T('#ffd23a'), x, y, 0.84);
  const aw = e.add(new THREE.PlaneGeometry(4.2, 1.1), e.toon({map: P.tex(P.awning('#d94a3a', '#f6ecd4')), side: THREE.DoubleSide, alphaTest: 0.5}), 0, 2.45, 1.3, hut, true); aw.rotation.x = -0.7;
  signBoard(hut, 'BURGER BOB', 0, 3.4, 0.5, 2.6, 0.55, {bg: '#ffd23a', fg: '#c84a3a'});
  box(hut, 1.7, 0.05, 0.6, T('#d8dde2'), 0, 0.98, -0.5, false); e.add(new THREE.CylinderGeometry(0.2, 0.2, 0.04, 14), T('#3a3a48'), -0.4, 1.02, -0.5, hut, false);
  const patty = e.add(new THREE.CylinderGeometry(0.11, 0.11, 0.04, 14), T('#7a4a2a'), 0, -50, 0, S, false);
  const bun = e.add(new THREE.SphereGeometry(0.13, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), T('#e0a050'), 0, -50, 0, S, false);
  // menu board, speaker post and its ORDER HERE sign
  const menu = new THREE.Group(); menu.position.set(3.4, 0, 1.0); dr.add(menu);
  box(menu, 0.12, 1.9, 0.12, T('#3a3a48'), 0, 0.95, 0); signBoard(menu, 'MENU', 0, 1.9, 0.1, 1.2, 0.34, {bg: '#2a2030', fg: '#ffe9a8', aged: false});
  box(menu, 1.4, 1.1, 0.1, T('#2a2030'), 0, 1.0, 0.1); plane(menu, 1.3, 1.0, e.toon({map: P.tex(board(['BURGER  $1', 'FRIES  $1', 'SHAKE  $1'], 512, 384, '#2a2030', '#ffe9a8', '#ffd23a'))}), 0, 1.0, 0.16);
  const post = new THREE.Group(); post.position.set(1.4, 0, 1.6); dr.add(post);
  box(post, 0.18, 1.5, 0.18, T('#8a8f9a'), 0, 0.75, 0); box(post, 0.55, 0.7, 0.22, T('#3a3a48'), 0, 1.45, 0.02);
  const grill = e.add(new THREE.CircleGeometry(0.2, 18), T('#1a1a22'), 0, 1.45, 0.14, post, false); void grill;
  for (let k = -2; k <= 2; k++) box(post, 0.3, 0.015, 0.02, T('#8a8f9a'), 0, 1.45 + k * 0.06, 0.15, false);
  signBoard(post, 'ORDER HERE', 0, 1.98, 0.08, 0.9, 0.3, {bg: '#ffd23a', fg: '#2a2030', border: '#2a2030', aged: false});
  // cars rolling along the lane, lamp posts, a skyline of little buildings (depth)
  const cars: THREE.Group[] = [];
  [['#38a3a5', 0], ['#d96a4a', 1], ['#7a4fc2', 2]].forEach(([c, i]) => {
    const car = new THREE.Group(); S.add(car);
    box(car, 3.6, 0.55, 1.6, T(c as string), 0, 0.55, 0); box(car, 1.9, 0.5, 1.4, T(c as string), -0.2, 1.05, 0); box(car, 1.7, 0.36, 1.44, M.glass, -0.2, 1.08, 0, false);
    for (const [dx, dz] of [[-1.15, -0.8], [1.15, -0.8], [-1.15, 0.8], [1.15, 0.8]]) e.add(new THREE.CylinderGeometry(0.28, 0.28, 0.2, 14), T('#26222c'), dx, 0.3, dz, car).rotation.x = Math.PI / 2;
    for (const dz of [-0.5, 0.5]) e.add(new THREE.SphereGeometry(0.1, 8, 6), glow('#fff4d0', 0.8), 1.8, 0.65, dz, car, false);
    void i; cars.push(car);
  });
  for (const x of [-8, 6]) { e.add(new THREE.CylinderGeometry(0.07, 0.1, 4.2, 8), M.dark, x, 2.1, -3.0, dr); e.add(new THREE.SphereGeometry(0.2, 8, 6), glow('#fff4d0', 0.8), x, 4.3, -3.0, dr, false); }
  [[-10, 5, 4, '#d96a4a'], [-4, 7, 5, '#2f6fa8'], [5, 6, 4.5, '#e9b44c'], [11, 8, 5, '#2f8f83'], [16, 5, 4, '#7a4fc2']].forEach(([x, h, w, c], i) => { box(dr, w as number, h as number, 3, T(c as string), x as number, (h as number) / 2, -9 - (i % 2) * 3); });
  const steam: THREE.Mesh[] = []; for (let i = 0; i < 5; i++) steam.push(e.add(new THREE.SphereGeometry(0.2, 10, 8), T('#f6efe8', {transparent: true, opacity: 0.8}), 0, -50, 0, S, false));
  const whisper: THREE.Mesh[] = []; for (let i = 0; i < 6; i++) whisper.push(e.add(new THREE.CapsuleGeometry(0.025, 0.12, 3, 6), T('#fff3c4', {emissive: '#ffe9a8', emissiveIntensity: 0.5}), 0, -50, 0, S, false));
  const bush = new THREE.Group(); bush.position.set(-2.8, 0, 3.4); dr.add(bush); for (let k = 0; k < 5; k++) e.add(new THREE.SphereGeometry(0.3, 8, 6), T(['#4f9e4a', '#62b04f'][k % 2]), k * 0.3 - 0.6, 0.3 + (k % 2) * 0.1, 0, bush);
  const cone = new THREE.Group(); cone.position.set(2.6, 0, 3.2); dr.add(cone); e.add(new THREE.ConeGeometry(0.2, 0.55, 12), T('#ff9a3a'), 0, 0.28, 0, cone); box(cone, 0.4, 0.05, 0.4, T('#3a3a48'), 0, 0.03, 0, false);

  return {
    labScreens, labOk, labDead, labAsk, labYes, askScreen, frozenScreen, reels, sticker, bench, gavel, gavelBase, broom, dust, worms, disks, pileA, pileDesk, lamp, chair,
    nightScreen, nightSt, flash, flashMat, termLight, hookBoard, drops, minis, ring, dl,
    dots, phones, mapScreens, mapOk, mapDead, rain2, mug, coffee, bell, bubbles,
    cars, steam, whisper, patty, bun, post, hut, cone,
  };
}
export type World = ReturnType<typeof buildWorld>;
