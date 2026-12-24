// World for "faxstudio": a film studio's open-plan office (blue screens), the same office in a blackout
// (red skeleton screens), a dusty supply closet, a golden hallway with the fax queue, a cutaway behind the
// hallway wall (the "You see," x-ray dive: network lane vs phone lane) and a night street with a theatre marquee.
import * as THREE from 'three';
import {ToonEngine} from '../../toon/engine';
import * as P from '../../toon/paint';
import {V3} from '../../toon/motion';

export const ACCENT = '#FF2A2A';
export const O: V3 = [0, 0, 0];            // the office
export const CL: V3 = [60, 0, 0];          // the supply closet
export const HL: V3 = [-60, 0, 0];         // the hallway (back wall z = -3); the cutaway room lies behind it (z -3.1 .. -12)
export const MQ: V3 = [0, 0, 60];          // the night street with the marquee
export const SKULL_RED = '#e0343a';

export type Fax = {g: THREE.Group; paper: THREE.Mesh; led: THREE.Mesh; page: THREE.Mesh; base: Float32Array};
export type World = {
  screens: THREE.Mesh[]; mats: Record<'blue' | 'skull' | 'black' | 'oos' | 'fire', THREE.Material>; cursors: THREE.Mesh[]; farScreen: THREE.Mesh;
  laptop: THREE.Mesh; laptopTex: THREE.CanvasTexture; laptopCtx: CanvasRenderingContext2D;
  papers: THREE.Mesh[]; dust: THREE.Mesh[]; mugs: THREE.Group[]; folders: THREE.Mesh[]; hands: THREE.Group[]; bag: THREE.Group;
  sheet: THREE.Group; faxC: Fax; faxH: Fax; faxO: Fax; faxX: Fax; ring: THREE.Mesh; news: THREE.Mesh[]; plate: THREE.Mesh;
  worm: THREE.Mesh[]; disks: THREE.Mesh[]; diskOn: THREE.Material; diskOff: THREE.Material; netCurves: THREE.CatmullRomCurve3[]; phoneCurve: THREE.CatmullRomCurve3; phonePulse: THREE.Mesh[];
  bulbs: THREE.Mesh[]; bulbOn: THREE.Material; bulbOff: THREE.Material; marqueeFace: THREE.Mesh; marqLit: THREE.Material; marqDark: THREE.Material;
  calA: THREE.Group; calB: THREE.Group; lantern: THREE.Group; faxSign: THREE.Object3D; halo: THREE.Mesh; fl: THREE.Mesh[]; fans: THREE.Mesh[]; cooler: THREE.Mesh;
  boards: THREE.Mesh[]; hallLamps: THREE.Mesh[]; pens: THREE.Mesh[]; clock: THREE.Group; plants: THREE.Group[];
};

export function buildWorld(e: ToonEngine): World {
  const T = (c: string, extra: THREE.MeshToonMaterialParameters = {}) => e.toon({color: c, ...extra});
  const S = e.scene;
  const M = {
    wood: e.texMat(P.planks(9), 1, 1), carpet: e.texMat(P.plaster(61, 215, 52), 3, 3), wallO: e.texMat(P.plaster(62, 38, 84), 2, 2), wallH: e.texMat(P.plaster(63, 28, 80), 2, 2),
    wallC: e.texMat(P.plaster(64, 30, 66), 2, 2), brick: e.texMat(P.brick(65, 8, 40, 46), 1, 1), tile: e.texMat(P.sidewalk(66), 2, 2),
    trim: T('#f4ecd8'), dark: T('#2f2c38'), metal: T('#9fb7c2'), beige: T('#d9cdb0'), beige2: T('#bfb294'), glassLit: T('#ffe7b0', {emissive: '#e0a040', emissiveIntensity: 0.8}),
    desk: T('#b9885a'), part: T('#6f8fb8'), part2: T('#d6a542'), paper: new THREE.MeshToonMaterial({gradientMap: e.grad, color: '#fffdf6', side: THREE.DoubleSide}),
  };
  const box = (w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number, p: THREE.Object3D = S, t = 1) => e.add(e.tbox(w, h, d, t), m, x, y, z, p);
  const board = (parent: THREE.Object3D, text: string, x: number, y: number, z: number, w: number, h: number, o: Parameters<typeof P.sign>[1] = {}) => {
    const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g);
    e.add(e.tbox(w + 0.1, h + 0.1, 0.08, 1), M.dark, 0, 0, 0, g);
    e.add(new THREE.PlaneGeometry(w, h), e.toon({map: P.tex(P.sign(text, {w: Math.round(w / h * 256), h: 256, ...o}))}), 0, 0, 0.045, g, false);
    return g;
  };

  // ---------- screens ----------
  const blueTex = (() => {
    const [c, g] = P.canvas(256, 192); g.fillStyle = '#2f6fd0'; g.fillRect(0, 0, 256, 192); g.fillStyle = '#e8f1ff'; g.fillRect(10, 12, 236, 22);
    g.fillStyle = '#ffffff'; g.fillRect(14, 44, 150, 128); for (let i = 0; i < 6; i++) { g.fillStyle = i % 2 ? '#9fb7d8' : '#c9d6e8'; g.fillRect(24, 54 + i * 20, 110 - (i % 3) * 22, 10); }
    g.fillStyle = '#ffd34d'; g.fillRect(174, 44, 70, 52); g.fillStyle = '#7ad39a'; g.fillRect(174, 104, 70, 68); return c;
  })();
  const skullTex = (() => {
    const [c, g] = P.canvas(256, 192); g.fillStyle = '#1a0508'; g.fillRect(0, 0, 256, 192);
    g.strokeStyle = SKULL_RED; g.fillStyle = SKULL_RED; g.lineWidth = 7; g.lineCap = 'round';
    g.beginPath(); g.ellipse(128, 78, 52, 46, 0, 0, 7); g.fill(); g.fillRect(100, 112, 56, 28); g.fillStyle = '#1a0508';
    g.beginPath(); g.ellipse(108, 76, 13, 16, 0, 0, 7); g.ellipse(148, 76, 13, 16, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(128, 92); g.lineTo(120, 108); g.lineTo(136, 108); g.fill();
    for (const x of [112, 128, 144]) { g.beginPath(); g.moveTo(x, 118); g.lineTo(x, 138); g.stroke(); }
    g.strokeStyle = SKULL_RED; g.beginPath(); g.moveTo(40, 160); g.lineTo(216, 186); g.moveTo(216, 160); g.lineTo(40, 186); g.stroke(); return c;
  })();
  const fireTex = (() => { const [c, g] = P.canvas(256, 192); g.fillStyle = '#0c0a0c'; g.fillRect(0, 0, 256, 192); const gr = g.createRadialGradient(128, 190, 4, 128, 190, 150); gr.addColorStop(0, 'rgba(255,170,60,.9)'); gr.addColorStop(1, 'rgba(255,120,30,0)'); g.fillStyle = gr; g.fillRect(0, 0, 256, 192); return c; })();
  const mats = {
    blue: T('#ffffff', {map: P.tex(blueTex), emissive: '#4a8cf0', emissiveMap: P.tex(blueTex), emissiveIntensity: 0.9}),
    skull: T('#ffffff', {map: P.tex(skullTex), emissive: '#ff5050', emissiveMap: P.tex(skullTex), emissiveIntensity: 1.0}),
    black: T('#101014'), fire: T('#ffffff', {map: P.tex(fireTex), emissive: '#ff9a30', emissiveMap: P.tex(fireTex), emissiveIntensity: 0.9}),
    oos: T('#101014'),
  };
  const screens: THREE.Mesh[] = [], cursors: THREE.Mesh[] = [];
  const monitor = (p: THREE.Object3D, x: number, y: number, z: number, ry = 0, sc = 1) => {
    const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; g.scale.setScalar(sc); p.add(g);
    box(0.52, 0.36, 0.06, M.dark, 0, 0.27, 0, g, 1); box(0.1, 0.18, 0.08, M.dark, 0, 0.09, 0.0, g, 1); box(0.28, 0.03, 0.2, M.dark, 0, 0.015, 0.02, g, 1);
    const s = e.add(new THREE.PlaneGeometry(0.46, 0.3), mats.blue, 0, 0.27, 0.035, g, false); screens.push(s);
    const cur = e.add(new THREE.BoxGeometry(0.014, 0.04, 0.005), T('#ffffff', {emissive: '#ffffff', emissiveIntensity: 1}), 0.1, 0.2, 0.04, g, false); cursors.push(cur);
    return g;
  };

  // ---------- THE OFFICE ----------
  const oo = new THREE.Group(); oo.position.set(...O); S.add(oo);
  box(15, 0.2, 13, M.carpet, 0, -0.1, 2, oo, 2);
  box(15, 3.6, 0.2, M.wallO, 0, 1.8, -4.1, oo, 2);
  for (const s of [-1, 1]) box(0.2, 3.6, 13, M.wallO, s * 7.5, 1.8, 2, oo, 2);
  box(15.4, 0.2, 13.4, M.trim, 0, 3.7, 2, oo);                                               // ceiling slab
  for (let i = 0; i < 5; i++) e.add(new THREE.BoxGeometry(1.4, 0.05, 0.5), M.glassLit, -5 + i * 2.5, 3.6, 0.6, oo, false);   // ceiling lights
  // big windows on the back wall showing the studio lot
  for (const x of [-4.4, 4.6]) {
    box(2.6, 1.6, 0.08, M.trim, x, 2.2, -3.96, oo); e.add(new THREE.PlaneGeometry(2.4, 1.4), e.toon({color: '#9fd0f0', emissive: '#6fb0e8', emissiveIntensity: 0.5}), x, 2.2, -3.9, oo, false);
    e.add(new THREE.BoxGeometry(0.06, 1.4, 0.06), M.trim, x, 2.2, -3.88, oo, false);
  }
  // posters: THE INTERVIEW (the one that matters) plus extras
  const poster = (txt: string, sub: string, x: number, bg: string, fg: string) => board(oo, txt, x, 1.95, -3.95, 1.0, 1.5, {bg, fg, sub, border: fg, w: 400, h: 600});
  poster('THE INTERVIEW', 'A COMEDY', -2.3, '#f2c94c', '#2a2030'); poster('MOON HEIST', 'COMING SOON', -0.9, '#2f4f9a', '#ffe9a8'); poster('DINO DINER', 'IN CINEMAS', 0.5, '#7a4fc2', '#fff1c8');
  board(oo, 'THE INTERVIEW', 6.85, 2.0, 1.0, 1.0, 1.5, {bg: '#f2c94c', fg: '#2a2030', sub: 'A COMEDY', border: '#2a2030', w: 400, h: 600}).rotation.y = -Math.PI / 2;
  // cubicles: two rows of desks with partitions, monitors, cursors, mugs, plants
  for (let r = 0; r < 2; r++) for (let c = 0; c < 6; c++) {
    const x = -5.5 + c * 2.2, z = r === 0 ? -3.2 : -1.6;
    box(1.7, 0.07, 0.8, M.desk, x, 0.95, z, oo); box(0.07, 0.95, 0.7, M.desk, x - 0.8, 0.47, z, oo); box(0.07, 0.95, 0.7, M.desk, x + 0.8, 0.47, z, oo);
    box(0.06, 1.35, 0.9, c % 2 ? M.part : M.part2, x + 1.1, 1.05, z, oo);
    monitor(oo, x, 0.99, z - 0.1);
    box(0.4, 0.02, 0.14, T('#2a2730'), x, 1.0, z + 0.2, oo);
    e.add(new THREE.CylinderGeometry(0.05, 0.045, 0.1, 10), T(['#f2f2f2', '#d96a4a', '#2f8f83'][c % 3]), x + 0.5, 1.03, z + 0.1, oo);
    if (c % 2 === 0) { e.add(new THREE.CylinderGeometry(0.08, 0.06, 0.12, 10), T('#a8643a'), x - 0.6, 1.04, z, oo); e.add(new THREE.SphereGeometry(0.12, 10, 8), T('#4f9e4a'), x - 0.6, 1.2, z, oo); }
  }
  // the clicker's desk with the laptop (screen faces the camera), the analogy table, the coffee corner
  box(1.8, 0.07, 0.8, M.desk, 0.8, 0.95, 1.6, oo); box(0.07, 0.95, 0.7, M.desk, -0.05, 0.47, 1.6, oo); box(0.07, 0.95, 0.7, M.desk, 1.65, 0.47, 1.6, oo);
  const [lc, lg] = P.canvas(256, 192); const laptopTex = new THREE.CanvasTexture(lc); laptopTex.colorSpace = THREE.SRGBColorSpace;
  const lt = new THREE.Group(); lt.position.set(0.8, 0.99, 1.75); oo.add(lt);
  box(0.62, 0.03, 0.42, T('#cfcfd6'), 0, 0.015, 0, lt); const lid = new THREE.Group(); lid.position.set(0, 0.03, 0.2); lid.rotation.x = -0.25; lt.add(lid);
  box(0.64, 0.46, 0.03, T('#cfcfd6'), 0, 0.23, 0, lid);
  const laptop = e.add(new THREE.PlaneGeometry(0.58, 0.4), new THREE.MeshBasicMaterial({map: laptopTex}), 0, 0.23, 0.02, lid, false);
  lt.scale.setScalar(1.35);
  box(2.4, 0.07, 0.8, M.desk, -3.0, 0.95, 1.6, oo); box(0.07, 0.95, 0.7, M.desk, -4.15, 0.47, 1.6, oo); box(0.07, 0.95, 0.7, M.desk, -1.85, 0.47, 1.6, oo);
  const cooler = new THREE.Group(); cooler.position.set(5.6, 0, -3.3); oo.add(cooler);
  box(0.55, 1.0, 0.5, T('#e8eef4'), 0, 0.5, 0, cooler); e.add(new THREE.CylinderGeometry(0.22, 0.22, 0.6, 14), T('#8fd0f0', {transparent: true, opacity: 0.8}), 0, 1.3, 0, cooler);
  const coolerBubble = e.add(new THREE.SphereGeometry(0.06, 8, 6), T('#ffffff'), 0, 1.1, 0.05, cooler, false);
  // the supply closet door in the office too (SUPPLY CLOSET)
  box(1.1, 2.3, 0.1, T('#7a5a3a'), -6.2, 1.15, -3.95, oo); board(oo, 'SUPPLY CLOSET', -6.2, 2.55, -3.9, 1.3, 0.38, {bg: '#f4ecd8', fg: '#2a2030'});
  // foreground clutter near the lens: a tall plant, a chair, a rolling whiteboard
  const plants: THREE.Group[] = [];
  const plant = (p: THREE.Object3D, x: number, y: number, z: number) => {
    const g = new THREE.Group(); g.position.set(x, y, z); p.add(g);
    e.add(new THREE.CylinderGeometry(0.28, 0.22, 0.5, 12), T('#c8745a'), 0, 0.25, 0, g);
    for (let k = 0; k < 6; k++) { const l = e.add(new THREE.SphereGeometry(0.2, 8, 6), T(['#3f8a46', '#4f9e4a', '#62b04f'][k % 3]), Math.cos(k) * 0.2, 0.9 + (k % 3) * 0.22, Math.sin(k) * 0.2, g); l.scale.set(1, 2.1, 0.5); l.rotation.set(0.2 * Math.sin(k), k, 0.3 * Math.cos(k)); }
    plants.push(g); return g;
  };
  plant(oo, -6.4, 0, 4.2); plant(oo, 6.3, 0, 3.4); plant(oo, 2.9, 0, 6.2);
  for (const x of [-1.2, 3.4]) { box(0.6, 0.08, 0.6, T('#3a3a48'), x, 0.5, 4.4, oo); box(0.6, 0.6, 0.08, T('#3a3a48'), x, 0.85, 4.1, oo); e.add(new THREE.CylinderGeometry(0.04, 0.04, 0.5, 6), M.metal, x, 0.25, 4.4, oo); }
  const wb = new THREE.Group(); wb.position.set(4.2, 0, 1.0); wb.rotation.y = -0.3; oo.add(wb);
  e.add(e.tbox(0.06, 1.8, 0.06, 1), M.metal, -0.9, 0.9, 0, wb, false); e.add(e.tbox(0.06, 1.8, 0.06, 1), M.metal, 0.9, 0.9, 0, wb, false);
  const wbBoard = (txt: string[]) => { const [c, g] = P.canvas(512, 320); g.fillStyle = '#fbfbf4'; g.fillRect(0, 0, 512, 320); g.fillStyle = '#2a4aa0'; g.font = '44px "Lilita One"'; txt.forEach((t, i) => g.fillText(t, 24, 64 + i * 62)); g.strokeStyle = '#d04a3a'; g.lineWidth = 6; g.strokeRect(10, 10, 492, 300); return c; };
  e.add(new THREE.PlaneGeometry(1.7, 1.1), e.toon({map: P.tex(wbBoard(['NO EMAIL', 'NO CALENDAR', 'USE PAPER']))}), 0, 1.2, 0.04, wb, false);
  // the OUT OF ORDER sign taped to one monitor (revealed once the screens die)
  const oosSign = board(oo, 'OUT OF ORDER', -0.55 + 0, 1.18, -3.06, 0.5, 0.2, {bg: '#fff5b0', fg: '#2a2030', border: '#d96a4a'}); oosSign.rotation.z = 0.08; oosSign.scale.setScalar(1);
  oosSign.position.set(-5.5 + 2 * 2.2, 1.3, -3.18); oosSign.userData.oos = true;
  // the FAX HERE hand-drawn paper sign on a desk (in the hall too)
  const faxHere = board(oo, 'FAX HERE', -3.4, 1.12, 1.95, 0.7, 0.3, {bg: '#fffdf2', fg: '#2a2030', border: '#2a2030', aged: false}); faxHere.rotation.x = -0.35; const faxSign: THREE.Object3D = faxHere;

  // ---------- FX pools used everywhere ----------
  const papers: THREE.Mesh[] = []; for (let i = 0; i < 16; i++) papers.push(e.add(new THREE.PlaneGeometry(0.3, 0.4), M.paper, 0, -50, 0, S, false));
  const mugs: THREE.Group[] = []; for (let i = 0; i < 6; i++) {
    const m = new THREE.Group(); S.add(m); m.position.set(0, -50, 0);
    e.add(new THREE.CylinderGeometry(0.07, 0.06, 0.13, 12), T(['#fbf8f0', '#d96a4a', '#f2c94c'][i % 3]), 0, 0, 0, m, false);
    e.add(new THREE.TorusGeometry(0.045, 0.012, 6, 10), T('#fbf8f0'), 0.08, 0, 0, m, false); e.add(new THREE.CylinderGeometry(0.062, 0.062, 0.01, 12), T('#5a3a24'), 0, 0.06, 0, m, false); mugs.push(m);
  }
  const dust: THREE.Mesh[] = []; const dustMat = new THREE.MeshToonMaterial({gradientMap: e.grad, color: '#e8dfd0', transparent: true, opacity: 0.8});
  for (let i = 0; i < 16; i++) dust.push(e.add(new THREE.SphereGeometry(0.12, 10, 8), dustMat.clone(), 0, -50, 0, S, false));
  const folders: THREE.Mesh[] = []; for (let i = 0; i < 6; i++) folders.push(e.add(new THREE.BoxGeometry(0.3, 0.02, 0.38), T(['#f2c94c', '#6fa8dc', '#d96a4a'][i % 3]), 0, -50, 0, S, false));
  const hands: THREE.Group[] = []; for (const s of [-1, 1]) {
    const h = new THREE.Group(); S.add(h); h.position.set(0, -50, 0);
    e.add(new THREE.CapsuleGeometry(0.07, 0.6, 4, 10), T('#1d1b24'), 0, 0.3, 0, h, false); e.add(new THREE.SphereGeometry(0.1, 12, 10), T('#14121a'), 0, -0.05, 0, h, false); h.userData.s = s; hands.push(h);
  }
  const bag = new THREE.Group(); S.add(bag); bag.position.set(0, -50, 0);
  e.add(new THREE.CylinderGeometry(0.28, 0.32, 0.4, 14), T('#2a2832'), 0, 0.2, 0, bag); e.add(new THREE.TorusGeometry(0.2, 0.025, 6, 14, Math.PI), T('#14121a'), 0, 0.42, 0, bag, false);
  e.add(new THREE.SphereGeometry(0.06, 8, 6), T('#7ad39a'), 0.18, 0.4, 0.1, bag, false);
  const news: THREE.Mesh[] = [];
  ['EMAILS LEAKED', 'STUDIO HACKED', 'SALARIES EXPOSED', 'EXECS EMBARRASSED', 'MOVIE LEAKED'].forEach((t, i) => {
    news.push(e.add(new THREE.PlaneGeometry(0.62, 0.8), e.toon({map: P.tex(P.sign(t, {w: 310, h: 400, bg: '#efe8d4', fg: '#2a2030', border: '#2a2030', sub: 'EXTRA' + '!'.repeat(1 + i % 2), aged: true})), side: THREE.DoubleSide}), 0, -50, 0, S, false));
  });
  const ring = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({color: ACCENT, depthTest: false, depthWrite: false, transparent: true, fog: false, side: THREE.DoubleSide}));
  ring.renderOrder = 50; ring.frustumCulled = false; ring.userData.ndSkip = true; ring.visible = false; S.add(ring);
  const fl: THREE.Mesh[] = []; for (let i = 0; i < 10; i++) fl.push(e.add(new THREE.SphereGeometry(0.03, 6, 5), T('#fff3c4', {emissive: '#ffe08a', emissiveIntensity: 1}), 0, -50, 0, S, false));
  const fans: THREE.Mesh[] = [];

  // ---------- the fax machine (beige, the trick object) ----------
  const faxMaker = (): Fax => {
    const g = new THREE.Group(); S.add(g);
    box(0.55, 0.16, 0.4, M.beige, 0, 0.08, 0, g); box(0.55, 0.08, 0.3, M.beige2, 0, 0.2, -0.04, g);
    const panel = box(0.5, 0.05, 0.2, M.beige, 0, 0.27, 0.07, g); panel.rotation.x = -0.35;
    for (let i = 0; i < 12; i++) e.add(new THREE.BoxGeometry(0.035, 0.015, 0.03), T(i % 5 === 4 ? '#6fa8dc' : '#f4f1ea'), -0.2 + (i % 6) * 0.045, 0.3 + (i < 6 ? 0 : 0.01), 0.1 + (i < 6 ? 0 : 0.04), g, false);
    e.add(new THREE.BoxGeometry(0.14, 0.02, 0.06), T('#9fd0a0', {emissive: '#6fb070', emissiveIntensity: 0.6}), 0.17, 0.31, 0.06, g, false);
    const led = e.add(new THREE.SphereGeometry(0.016, 8, 6), T('#7dff9a', {emissive: '#2fd45a', emissiveIntensity: 1.2}), 0.23, 0.32, 0.14, g, false);
    const hs = box(0.1, 0.07, 0.36, M.beige2, -0.34, 0.3, 0.02, g); hs.rotation.z = 0.2;
    e.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(-0.3, 0.26, 0.15), new THREE.Vector3(-0.25, 0.1, 0.24), new THREE.Vector3(-0.1, 0.12, 0.22)]), 12, 0.01, 5), M.dark, 0, 0, 0, g, false);
    const tray = box(0.34, 0.01, 0.3, T('#fffdf6'), 0, 0.42, -0.12, g); tray.rotation.x = -0.9;
    const paper = e.add(new THREE.PlaneGeometry(0.3, 0.2), M.paper, 0, 0.22, 0.24, g, false); paper.rotation.x = -0.3; paper.visible = false;
    const page = e.add(new THREE.PlaneGeometry(0.3, 0.46, 1, 8), M.paper, 0, 0.18, 0.2, g, false); page.visible = false;
    return {g, paper, led, page, base: (page.geometry.attributes.position.array as Float32Array).slice()};
  };
  const faxC = faxMaker(), faxH = faxMaker(), faxO = faxMaker(), faxX = faxMaker();
  for (const f of [faxC, faxH, faxO, faxX]) f.g.scale.setScalar(1.7);
  faxO.g.position.set(-2.4, 0.99, 1.65); faxO.g.rotation.y = 0.15;

  // ---------- THE LANTERN (the analogy) on the analogy table ----------
  const lantern = new THREE.Group(); lantern.position.set(-3.5, 0.99, 1.65); S.add(lantern);
  e.add(new THREE.CylinderGeometry(0.2, 0.2, 0.06, 14), T('#3a3242'), 0, 0.03, 0, lantern);
  const lanBody = e.add(new THREE.CylinderGeometry(0.17, 0.2, 0.5, 14), T('#fff0c8', {emissive: '#ffcf70', emissiveIntensity: 1.1, transparent: true, opacity: 0.95}), 0, 0.31, 0, lantern);
  for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; e.add(new THREE.BoxGeometry(0.02, 0.5, 0.02), T('#3a3242'), Math.cos(a) * 0.19, 0.31, Math.sin(a) * 0.19, lantern, false); }
  e.add(new THREE.ConeGeometry(0.22, 0.12, 14), T('#3a3242'), 0, 0.62, 0, lantern); e.add(new THREE.TorusGeometry(0.12, 0.012, 6, 14, Math.PI), T('#3a3242'), 0, 0.7, 0, lantern, false);
  const lpage = e.add(new THREE.PlaneGeometry(0.2, 0.28), new THREE.MeshBasicMaterial({color: '#fffbea', side: THREE.DoubleSide}), 0, 0.31, 0, lantern, false); void lanBody; void lpage;
  const halo = new THREE.Mesh(new THREE.SphereGeometry(1.1, 18, 14), new THREE.MeshBasicMaterial({color: '#ffcf70', transparent: true, opacity: 0.2, depthWrite: false, fog: false})); halo.position.set(0, 0.32, 0); halo.userData.ndSkip = true; lantern.add(halo);
  lantern.visible = false;

  // ---------- THE SUPPLY CLOSET ----------
  const cc = new THREE.Group(); cc.position.set(...CL); S.add(cc);
  box(6.4, 0.2, 7, T('#7a6a58'), 0, -0.1, 0.8, cc, 2); box(6.4, 3.2, 0.2, M.wallC, 0, 1.6, -2.7, cc, 2);
  for (const s of [-1, 1]) box(0.2, 3.2, 7, M.wallC, s * 3.2, 1.6, 0.8, cc, 2);
  box(6.6, 0.2, 7.2, M.trim, 0, 3.3, 0.8, cc); box(6.4, 3.2, 0.2, M.wallC, 0, 1.6, 4.3, cc, 2);
  // shelves with boxes, cables, toner, paper reams
  for (const [sx, sz, ry] of [[-2.9, -0.2, Math.PI / 2], [2.9, 0.4, -Math.PI / 2], [-1.2, -2.5, 0], [1.6, -2.5, 0]] as [number, number, number][]) {
    const sh = new THREE.Group(); sh.position.set(sx, 0, sz); sh.rotation.y = ry; cc.add(sh);
    for (const x of [-0.8, 0.8]) box(0.06, 2.4, 0.5, M.metal, x, 1.2, 0, sh);
    for (let l = 0; l < 4; l++) {
      box(1.7, 0.05, 0.5, M.desk, 0, 0.35 + l * 0.65, 0, sh);
      for (let k = 0; k < 4; k++) { const b = box(0.28 + 0.08 * ((k + l) % 3), 0.22 + 0.06 * ((k * l) % 3), 0.34, T(['#c9a46a', '#b08a58', '#d8d0b8', '#8aa0b8'][(k + l) % 4]), -0.6 + k * 0.42, 0.5 + l * 0.65, 0, sh); b.rotation.y = 0.1 * (k - 1.5); }
      e.add(new THREE.TorusGeometry(0.1, 0.03, 6, 12), T(['#2f5f8a', '#d96a4a', '#3a3242'][l % 3]), 0.65, 0.45 + l * 0.65, 0.1, sh, false);
    }
  }
  const farMon = new THREE.Group(); farMon.position.set(-2.6, 2.32, -0.2); farMon.rotation.y = Math.PI / 2 - 0.2; cc.add(farMon);
  box(0.46, 0.36, 0.4, M.beige2, 0, 0.18, 0, farMon); const farScreen = e.add(new THREE.PlaneGeometry(0.34, 0.26), mats.black, 0, 0.19, 0.21, farMon, false);
  // the hook sign (stakes in the world) + the SUPPLY CLOSET door + a swinging bulb
  const hook = board(cc, 'FAX BEATS HACKERS', 1.35, 1.95, -2.55, 2.1, 0.9, {bg: '#fff1c0', fg: '#2a2030', border: '#2a2030', sub: '3,000 PCS WIPED', w: 1000, h: 400});
  hook.rotation.z = -0.03;
  box(1.0, 2.2, 0.1, T('#7a5a3a'), 2.3, 1.1, 4.15, cc); board(cc, 'SUPPLY CLOSET', 2.3, 2.5, 4.1, 1.4, 0.4, {bg: '#f4ecd8', fg: '#2a2030'});
  e.add(new THREE.CylinderGeometry(0.01, 0.01, 0.8, 5), M.dark, 0, 2.9, 0.4, cc, false); e.add(new THREE.SphereGeometry(0.1, 10, 8), T('#fff4d0', {emissive: '#ffd27a', emissiveIntensity: 1.2}), 0, 2.45, 0.4, cc, false);
  // the beam of light (dust floats in it)
  const beam = e.add(new THREE.CylinderGeometry(0.2, 1.1, 3.0, 16, 1, true), new THREE.MeshBasicMaterial({color: '#fff2c0', transparent: true, opacity: 0.12, depthWrite: false, side: THREE.DoubleSide, fog: false}), 0, 1.6, 0.4, cc, false); beam.userData.ndSkip = true;
  faxC.g.position.set(CL[0] + 0.3, 0.12, CL[2] + 0.2); box(1.4, 0.12, 0.9, T('#8a6a48'), 0.3, 0.06, 0.2, cc);
  const sheet = new THREE.Group(); S.add(sheet);
  const sh1 = e.add(new THREE.CylinderGeometry(0.62, 0.95, 0.75, 16, 4), T('#ece6d8'), 0, 0.38, 0, sheet); sh1.scale.z = 0.75;
  const sh2 = e.add(new THREE.SphereGeometry(0.62, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), T('#ece6d8'), 0, 0.72, 0, sheet); sh2.scale.set(1, 0.6, 0.75);
  sheet.position.set(CL[0] + 0.3, 0.12, CL[2] + 0.2);
  for (let k = 0; k < 6; k++) box(0.4, 0.3, 0.3, T('#c9a46a'), CL[0] - 1.8 + k * 0.1, 0.15 + (k % 3) * 0.3, CL[2] + 1.3 + (k % 2) * 0.4, S);
  // ---------- THE HALLWAY (queue at the fax) ----------
  const hh = new THREE.Group(); hh.position.set(...HL); S.add(hh);
  box(16, 0.2, 10, M.tile, -1.5, -0.1, 1.9, hh, 2);
  // back wall z = -3 with a hole for the jack panel (x 2.75..3.65, y 0.75..1.65)
  const wallZ = -3.0, hx0 = 2.75, hx1 = 3.65, hy0 = 0.75, hy1 = 1.65, W0 = -9.5, W1 = 6.5;
  box(hx0 - W0, 3.4, 0.2, M.wallH, (W0 + hx0) / 2, 1.7, wallZ, hh, 2); box(W1 - hx1, 3.4, 0.2, M.wallH, (hx1 + W1) / 2, 1.7, wallZ, hh, 2);
  box(hx1 - hx0, hy0, 0.2, M.wallH, (hx0 + hx1) / 2, hy0 / 2, wallZ, hh, 2); box(hx1 - hx0, 3.4 - hy1, 0.2, M.wallH, (hx0 + hx1) / 2, (hy1 + 3.4) / 2, wallZ, hh, 2);
  const plate = box(1.0, 1.0, 0.06, T('#efe8d4'), 3.2, 1.2, wallZ + 0.13, hh); e.add(new THREE.BoxGeometry(0.16, 0.12, 0.05), M.dark, 0, 0, 0.04, plate, false);
  for (const s of [-1, 1]) box(0.2, 3.4, 10, M.wallH, s === -1 ? W0 : W1, 1.7, 1.9, hh, 2);
  box(16.4, 0.2, 10.4, M.trim, -1.5, 3.5, 1.9, hh);
  const hallLamps: THREE.Mesh[] = []; for (let i = 0; i < 6; i++) hallLamps.push(e.add(new THREE.BoxGeometry(1.2, 0.05, 0.4), M.glassLit, -7 + i * 2.6, 3.4, 0.8, hh, false));
  // closet door at the left (the clerk walks out of it), whiteboards of schedules, the fax desk
  box(1.1, 2.3, 0.1, T('#7a5a3a'), -7.4, 1.15, wallZ + 0.1, hh); board(hh, 'SUPPLY CLOSET', -7.4, 2.55, wallZ + 0.15, 1.4, 0.4, {bg: '#f4ecd8', fg: '#2a2030'});
  const sched = (lines: string[], x: number) => {
    const [c, g] = P.canvas(512, 320); g.fillStyle = '#fbfbf4'; g.fillRect(0, 0, 512, 320); g.fillStyle = '#2a4aa0'; g.font = '40px "Lilita One"';
    lines.forEach((t, i) => { g.fillText(t, 24, 62 + i * 58); g.fillStyle = i % 2 ? '#2a4aa0' : '#d04a3a'; }); g.strokeStyle = '#9aa0b0'; g.lineWidth = 5; g.strokeRect(8, 8, 496, 304);
    const m = e.add(new THREE.PlaneGeometry(2.0, 1.25), e.toon({map: P.tex(c)}), x, 1.95, wallZ + 0.12, hh, false); box(2.1, 1.35, 0.04, M.metal, x, 1.95, wallZ + 0.1, hh); return m;
  };
  const boards = [sched(['MON: PAPER MEMO', 'TUE: PAPER MEMO', 'WED: CALL BOSS', 'THU: FAX HERE'], -4.9), sched(['FAX LIST', '1. PAYROLL', '2. CONTRACTS', '3. LUNCH ORDER'], -2.4)];
  box(2.0, 0.07, 0.9, M.desk, 1.6, 0.95, -2.3, hh); box(0.07, 0.95, 0.8, M.desk, 0.65, 0.47, -2.3, hh); box(0.07, 0.95, 0.8, M.desk, 2.55, 0.47, -2.3, hh);
  faxH.g.position.set(HL[0] + 1.6, 0.99, -2.35);
  const faxHere2 = board(hh, 'FAX HERE', 0.5, 1.1, -1.7, 0.7, 0.3, {bg: '#fffdf2', fg: '#2a2030', border: '#2a2030', aged: false}); faxHere2.rotation.x = -0.3; faxHere2.position.y = 1.0;
  // the phone cord from the fax to the wall jack (plate), a pen cup, paper stack, a clock
  const cordPts = [new THREE.Vector3(HL[0] + 1.9, 1.0, -2.55), new THREE.Vector3(HL[0] + 2.4, 0.8, -2.7), new THREE.Vector3(HL[0] + 3.0, 0.9, -2.8), new THREE.Vector3(HL[0] + 3.2, 1.15, -2.82)];
  e.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(cordPts), 24, 0.022, 6), T('#f2c94c'), 0, 0, 0, S, false);
  const pens: THREE.Mesh[] = []; for (let i = 0; i < 4; i++) pens.push(e.add(new THREE.CylinderGeometry(0.012, 0.012, 0.22, 6), T(['#2a4aa0', '#d04a3a', '#2a2030', '#2f8f83'][i]), HL[0] + 0.85 + i * 0.03, 1.1, -2.1, S, false));
  const clock = new THREE.Group(); clock.position.set(HL[0] + 5.4, 2.6, wallZ + 0.15); S.add(clock);
  e.add(new THREE.CylinderGeometry(0.4, 0.4, 0.06, 24), T('#fdf6e4'), 0, 0, 0, clock).rotation.x = Math.PI / 2; const hand = e.add(new THREE.BoxGeometry(0.03, 0.28, 0.02), M.dark, 0, 0.12, 0.05, clock, false); hand.name = 'hand';
  plant(hh, -8.6, 0, 3.8); plant(hh, 4.6, 0, 5.0); plant(hh, -2.0, 0, 6.6);
  // ---------- the cutaway behind the hallway wall (x-ray room, z -3.1 .. -12) ----------
  const xr = new THREE.Group(); xr.position.set(...HL); S.add(xr);
  const xwall = e.texMat(P.plaster(67, 230, 40), 2, 2);
  box(11, 0.2, 9.2, T('#2e3a5c'), 0, -0.1, -7.6, xr, 2); box(11, 4.4, 0.2, xwall, 0, 2.1, -12.1, xr, 2); for (const s of [-1, 1]) box(0.2, 4.4, 9.2, xwall, s * 5.6, 2.1, -7.6, xr, 2);
  box(11, 0.2, 9.2, T('#2e3a5c'), 0, 4.4, -7.6, xr, 2);
  box(11, 0.2, 0.3, T('#25304f'), 0, 4.3, -3.2, xr);
  const rack = (x: number, z: number) => { box(0.9, 2.8, 0.7, M.dark, x, 1.4, z, xr); for (let k = 0; k < 7; k++) { box(0.76, 0.2, 0.05, T('#4a5a78'), x, 0.5 + k * 0.33, z + 0.37, xr); e.add(new THREE.SphereGeometry(0.03, 6, 5), T('#7dff9a', {emissive: '#2fd45a', emissiveIntensity: 1}), x - 0.3, 0.5 + k * 0.33, z + 0.4, xr, false); } };
  rack(-4.0, -11.4); rack(-2.9, -11.4); rack(-1.8, -11.4);
  box(0.9, 0.9, 0.9, T('#3a4a6a'), 0.5, 0.45, -9.0, xr); const hubTop = e.add(new THREE.SphereGeometry(0.28, 14, 10), T('#8fd0f0', {emissive: '#4aa0e0', emissiveIntensity: 0.8}), 0.5, 1.1, -9.0, xr);
  void hubTop;
  const disks: THREE.Mesh[] = []; const diskOn = T('#8fd0f0', {emissive: '#4aa0e0', emissiveIntensity: 0.9}), diskOff = T('#1a1a22');
  const pcs = [[2.4, -10.0], [3.7, -8.2], [2.5, -6.4], [4.2, -10.2]] as [number, number][];
  pcs.forEach(([x, z], i) => { box(0.7, 0.8, 0.5, M.dark, x, 0.4, z, xr); e.add(new THREE.PlaneGeometry(0.5, 0.34), mats.blue, x, 1.15, z + 0.0, xr, false).position.y = 1.1; box(0.56, 0.4, 0.06, M.dark, x, 1.1, z - 0.04, xr);
    disks.push(e.add(new THREE.CylinderGeometry(0.16, 0.16, 0.04, 16), diskOn, x, 0.55, z + 0.26, xr, false)); disks[i].rotation.x = Math.PI / 2; });
  const netPts: V3[][] = [[[-3.9, 2.85, -11.0], [-2.5, 3.4, -10.3], [-0.6, 2.4, -9.6], [0.5, 1.4, -9.0]], [[0.5, 1.4, -9.0], [1.4, 1.9, -9.6], [2.0, 1.5, -10.0], [2.4, 1.2, -10.0]], [[0.5, 1.4, -9.0], [1.9, 2.2, -8.4], [3.0, 1.5, -8.2], [3.7, 1.1, -8.2]], [[0.5, 1.4, -9.0], [1.2, 1.9, -7.6], [2.0, 1.5, -6.6], [2.5, 1.1, -6.4]], [[3.7, 1.1, -8.2], [4.3, 1.6, -9.0], [4.4, 1.5, -9.8], [4.2, 1.1, -10.2]]];
  const netCurves = netPts.map((pts) => { const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(p[0] + HL[0], p[1], p[2]))); e.add(new THREE.TubeGeometry(c, 30, 0.035, 6), T('#4aa0e0'), 0, 0, 0, S, false); return c; });
  for (const c of netCurves) c.points.forEach((p) => p.x -= HL[0]);          // xr group offsets x: tubes are in world space, so keep curves world-space below
  for (const c of netCurves) c.points.forEach((p) => p.x += HL[0]);
  const worm: THREE.Mesh[] = []; for (let i = 0; i < 10; i++) worm.push(e.add(new THREE.SphereGeometry(0.1 - i * 0.005, 10, 8), T('#7dff9a', {emissive: '#2fd45a', emissiveIntensity: 1.4}), 0, -50, 0, S, false));
  // the phone lane: a calm yellow cord from the wall jack along the near wall to a fax of its own, with its own sign
  const phoneCurve = new THREE.CatmullRomCurve3([new THREE.Vector3(HL[0] + 3.2, 1.2, -3.2), new THREE.Vector3(HL[0] + 2.2, 0.55, -3.6), new THREE.Vector3(HL[0] + 0.0, 0.5, -3.8), new THREE.Vector3(HL[0] - 2.0, 0.55, -4.2), new THREE.Vector3(HL[0] - 3.4, 0.9, -4.6)]);
  e.add(new THREE.TubeGeometry(phoneCurve, 40, 0.045, 6), T('#f2c94c', {emissive: '#c8a020', emissiveIntensity: 0.45}), 0, 0, 0, S, false);
  const phonePulse: THREE.Mesh[] = []; for (let i = 0; i < 4; i++) phonePulse.push(e.add(new THREE.SphereGeometry(0.09, 10, 8), T('#fff3c4', {emissive: '#ffe08a', emissiveIntensity: 1.3}), 0, -50, 0, S, false));
  box(1.0, 0.8, 0.7, T('#8a6a48'), -3.5, 0.4, -4.9, xr); faxX.g.position.set(HL[0] - 3.5, 0.8, -4.9);
  board(xr, 'PHONE LINE', -2.0, 2.2, -4.0, 1.5, 0.4, {bg: '#fff1c0', fg: '#2a2030'}).rotation.y = 0.1;
  board(xr, 'NETWORK', 0.4, 3.1, -11.9, 1.8, 0.45, {bg: '#bfe0ff', fg: '#1c3a6a'});
  const cdisplay = board(xr, 'NO WORMS HERE', -3.4, 2.0, -5.7, 1.4, 0.35, {bg: '#e6ffe8', fg: '#1f7a45', border: '#1f7a45'}); cdisplay.rotation.y = 0.2;

  // ---------- THE NIGHT STREET WITH THE MARQUEE ----------
  const mm = new THREE.Group(); mm.position.set(...MQ); S.add(mm);
  box(40, 0.2, 30, T('#3b3f5c'), 0, -0.1, 0, mm, 2); box(30, 7.5, 1.2, M.brick, 0, 3.75, -5.2, mm, 2); box(30, 0.5, 1.6, M.trim, 0, 7.6, -5.2, mm);
  for (const x of [-9, -7, 7, 9]) { box(1.4, 2.4, 0.1, T('#2a2030'), x, 2.0, -4.55, mm); e.add(new THREE.PlaneGeometry(1.2, 2.0), T('#ffe7b0', {emissive: '#e0a040', emissiveIntensity: 0.7}), x, 2.0, -4.48, mm, false); }
  box(8.4, 0.3, 3.0, M.trim, 0, 4.0, -3.4, mm); box(7.6, 1.6, 0.2, T('#2a2030'), 0, 4.9, -2.0, mm);
  const marqLit = e.toon({map: P.tex(P.sign('THE INTERVIEW', {w: 1000, h: 200, bg: '#fff1c0', fg: '#c8302a', border: '#2a2030', sub: 'DEC 25 · COMEDY', aged: false})), emissive: '#ffe08a', emissiveIntensity: 0.55});
  const marqDark = e.toon({map: P.tex(P.sign('THE INTERVIEW', {w: 1000, h: 200, bg: '#4a4650', fg: '#6a6670', border: '#2a2030', sub: 'CANCELLED', aged: false})), color: '#9a96a0'});
  const marqueeFace = e.add(new THREE.PlaneGeometry(7.2, 1.45), marqLit, 0, 4.9, -1.88, mm, false);
  const bulbOn = T('#fff6c0', {emissive: '#ffd84a', emissiveIntensity: 1.6}), bulbOff = T('#4a4650'); const bulbs: THREE.Mesh[] = [];
  for (let i = 0; i < 20; i++) { bulbs.push(e.add(new THREE.SphereGeometry(0.09, 8, 6), bulbOn, -3.6 + i * 0.38, 4.12, -1.85, mm, false)); bulbs.push(e.add(new THREE.SphereGeometry(0.09, 8, 6), bulbOn, -3.6 + i * 0.38, 5.68, -1.85, mm, false)); }
  box(0.4, 4.0, 0.4, T('#2a2030'), -4.0, 2.0, -3.2, mm); box(0.4, 4.0, 0.4, T('#2a2030'), 4.0, 2.0, -3.2, mm);
  for (let i = 0; i < 3; i++) { const l = new THREE.Group(); l.position.set(-8 + i * 8, 0, 1.5); mm.add(l); e.add(new THREE.CylinderGeometry(0.06, 0.09, 4, 8), M.dark, 0, 2, 0, l); e.add(new THREE.SphereGeometry(0.22, 10, 8), M.glassLit, 0, 4.1, 0, l, false); }
  const calend = (n: string) => { const g = new THREE.Group(); mm.add(g); box(1.4, 1.7, 0.1, T('#f4f1ea'), 0, 0, 0, g); box(1.4, 0.4, 0.12, T('#c8302a'), 0, 0.65, 0.02, g); e.add(new THREE.PlaneGeometry(1.2, 1.0), e.toon({map: P.tex(P.sign(n, {w: 400, h: 330, bg: '#fffdf2', fg: '#2a2030', border: '', sub: 'DECEMBER', aged: false}))}), 0, -0.2, 0.07, g, false); return g; };
  const calA = calend('16'), calB = calend('17'); calA.position.set(-5.6, 2.4, -2.0); calB.position.copy(calA.position); calA.scale.setScalar(1.5); calB.scale.setScalar(1.5);
  void cooler; void coolerBubble; void fans;
  return {screens, mats, cursors, farScreen, laptop, laptopTex, laptopCtx: lg, papers, dust, mugs, folders, hands, bag, sheet, faxC, faxH, faxO, faxX, ring, news, plate,
    worm, disks, diskOn, diskOff, netCurves, phoneCurve, phonePulse, bulbs, bulbOn, bulbOff, marqueeFace, marqLit, marqDark, calA, calB, lantern, faxSign, halo, fl, fans, cooler: coolerBubble,
    boards, hallLamps, pens, clock, plants};
}
