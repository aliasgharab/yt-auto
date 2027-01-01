// World for "stuxnet": a cramped antivirus office (winter light), a control room with a wall of green dials,
// the long centrifuge hall, a night hallway seen on a security monitor, and an x-ray cutaway behind the dial wall.
// Sets stand far apart (the camera changes sets with the kit's foreground wipe); each is built in local coordinates.
import * as THREE from 'three';
import {ToonEngine} from '../../toon/engine';
import * as P from '../../toon/paint';
import {V3} from '../../toon/motion';

export const OFFICE: V3 = [0, 0, 0];
export const CONTROL: V3 = [60, 0, 0];
export const PLANT: V3 = [120, 0, 0];
export const HALL: V3 = [180, 0, 0];
/** the x-ray cutaway sits just behind the control room's dial wall (the dive flies through a dial) */
export const CUT: V3 = [60, 0, -13];
/** Errata's accent red: ONLY the hand-drawn ring on the trick object (the thumb drive) uses it */
export const ACCENT = '#FF2A2A';
export const COLS = 9, ROWS_DIAL = 3;

export type World = {
  scroll: THREE.Texture[]; rebootMon: THREE.Mesh; matCode: THREE.Material; matBoot: THREE.Material; matBoot2: THREE.Material;
  chair: THREE.Group; steam: THREE.Mesh[]; snow: THREE.Mesh[]; plug: THREE.Group;
  file: THREE.Group; stampGlow: THREE.Mesh; holeWin: THREE.Group; holes: THREE.Mesh[];
  worm: THREE.Mesh[]; strip: THREE.Group[]; siemens: THREE.Group; drive: THREE.Group; ring: THREE.Mesh; hookTag: THREE.Group;
  heroNeedle: THREE.Object3D; wallNeedles: THREE.Object3D[]; fan: THREE.Object3D; ctlLamps: THREE.Mesh[]; lampOn: THREE.Material; lampOff: THREE.Material;
  cyl: THREE.Group[]; cylCrack: THREE.Mesh[]; cylLamp: THREE.Mesh[]; chunks: THREE.Mesh[]; puff: THREE.Mesh[]; plantLamps: THREE.Mesh[];
  normalSign: THREE.Group; clockHand: THREE.Object3D; sack: THREE.Group; monitorFace: THREE.Mesh; cutDials: THREE.Object3D[]; cutDots: THREE.Mesh[]; cutWorm: THREE.Mesh[];
  clip: THREE.Group; laptopGlow: THREE.Mesh;
};

export function buildWorld(e: ToonEngine): World {
  const T = (c: string, extra: THREE.MeshToonMaterialParameters = {}) => e.toon({color: c, ...extra});
  const S = e.scene;
  const G = (o: V3) => { const g = new THREE.Group(); g.position.set(...o); S.add(g); return g; };
  const box = (p: THREE.Object3D, w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number, cast = true) => e.add(e.tbox(w, h, d, 1), m, x, y, z, p, cast);
  const cyl = (p: THREE.Object3D, rt: number, rb: number, h: number, m: THREE.Material, x: number, y: number, z: number, seg = 16) => e.add(new THREE.CylinderGeometry(rt, rb, h, seg), m, x, y, z, p);
  const signTex = (text: string, o: Parameters<typeof P.sign>[1]) => e.toon({map: P.tex(P.sign(text, o)), side: THREE.DoubleSide});
  /** a sign board: dark frame + painted face, text auto-fitted (in-world signs, TOON.md WORLD) */
  const board = (p: THREE.Object3D, text: string, x: number, y: number, z: number, w: number, h: number, o: Parameters<typeof P.sign>[1] = {}, glow = '') => {
    const g = new THREE.Group(); g.position.set(x, y, z); p.add(g);
    box(g, w + 0.1, h + 0.1, 0.08, frame, 0, 0, 0);
    const mat = e.toon({map: P.tex(P.sign(text, {w: Math.max(256, Math.round(512 * w / h * 0.5) * 2), h: 256, ...o})), ...(glow ? {emissive: glow, emissiveIntensity: 0.55} : {})});
    const face = e.add(new THREE.PlaneGeometry(w, h), mat, 0, 0, 0.045, g, false); face.userData.ndSkip = false;
    return g;
  };
  const M = {
    planks: e.texMat(P.planks(9), 3, 3), plaster: e.texMat(P.plaster(6, 150, 84), 2, 2), cream: e.texMat(P.plaster(7, 42, 86), 2, 2), slate: e.texMat(P.plaster(8, 215, 58), 2, 2),
    teal: e.texMat(P.plaster(10, 172, 60), 2, 2), conc: e.texMat(P.plaster(11, 220, 46), 3, 3), tile: e.texMat(P.sidewalk(12), 4, 4), brick: e.texMat(P.brick(13, 14, 38, 42), 1, 1),
  };
  const frame = T('#2a2a38'), metal = T('#9aa6b4'), metalD = T('#5d6675'), wood = T('#a9743f'), white = T('#f2f0ea'), yellow = T('#f2c230');
  const screenDark = T('#12141c'), glass = new THREE.MeshToonMaterial({gradientMap: e.grad, color: '#cfeaf6', transparent: true, opacity: 0.25});
  const lampOn = T('#6bff8c', {emissive: '#2bd65a', emissiveIntensity: 1.2}), lampOff = T('#2c4a36'), lampY = T('#ffd34a', {emissive: '#ffb81c', emissiveIntensity: 0.9});
  const lightMat = T('#fff6d8', {emissive: '#ffe9a8', emissiveIntensity: 1});
  const room = (g: THREE.Group, w: number, dBack: number, dFront: number, h: number, wall: THREE.Material, floor: THREE.Material, ceil: THREE.Material, holeBack = false) => {
    box(g, w, 0.2, dBack + dFront, floor, 0, -0.1, (dFront - dBack) / 2, false);
    if (!holeBack) box(g, w + 0.6, h + 0.3, 0.3, wall, 0, h / 2, -dBack - 0.15, false);
    for (const s of [-1, 1]) box(g, 0.3, h + 0.3, dBack + dFront + 0.3, wall, s * (w / 2 + 0.15), h / 2, (dFront - dBack) / 2, false);
    box(g, w + 0.6, 0.3, dBack + dFront + 0.6, ceil, 0, h + 0.15, (dFront - dBack) / 2, false);
    box(g, w + 0.6, h + 0.3, 0.3, wall, 0, h / 2, dFront + 0.15, false);
    box(g, w, 0.16, 0.06, frame, 0, 0.08, -dBack + 0.04, false);                    // skirting
  };
  const codeTex = (seed: number, hue: number) => {
    const [c, g] = P.canvas(256, 512), r = P.rng(seed);
    g.fillStyle = '#10141c'; g.fillRect(0, 0, 256, 512);
    for (let y = 8; y < 512; y += 16) { let x = 12 + Math.floor(r() * 3) * 14; for (let k = 0; k < 3 + Math.floor(r() * 3); k++) { const w = 20 + r() * 60; g.fillStyle = `hsl(${hue + r() * 50},70%,${55 + r() * 20}%)`; g.fillRect(x, y, w, 8); x += w + 8; if (x > 220) break; } }
    return c;
  };
  const scroll: THREE.Texture[] = [];
  const monitor = (p: THREE.Object3D, x: number, y: number, z: number, w: number, h: number, mat: THREE.Material, ry = 0) => {
    const m = new THREE.Group(); m.position.set(x, y, z); m.rotation.y = ry; p.add(m);
    box(m, w + 0.1, h + 0.1, 0.08, frame, 0, 0, 0); cyl(m, 0.04, 0.05, 0.25, metalD, 0, -h / 2 - 0.12, -0.03, 8); box(m, w * 0.5, 0.03, 0.2, metalD, 0, -h / 2 - 0.24, -0.02);
    const face = e.add(new THREE.PlaneGeometry(w, h), mat, 0, 0, 0.045, m, false); return face;
  };
  const codeMat = (seed: number, hue: number, rep = 0.5) => { const t = P.tex(codeTex(seed, hue), 1, rep); scroll.push(t); return e.toon({map: t, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: 0.5}); };
  const mug = (p: THREE.Object3D, x: number, y: number, z: number, col: string) => { cyl(p, 0.05, 0.045, 0.1, T(col), x, y + 0.05, z, 10); e.add(new THREE.TorusGeometry(0.035, 0.012, 6, 10), T(col), x + 0.06, y + 0.05, z, p, false); };
  const desk = (p: THREE.Object3D, x: number, z: number, w: number, d = 0.8) => {
    box(p, w, 0.07, d, wood, x, 0.75, z); for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(p, 0.07, 0.72, 0.07, metalD, x + sx * (w / 2 - 0.08), 0.36, z + sz * (d / 2 - 0.08));
  };
  const dialTex = (() => {
    const [c, g] = P.canvas(256, 256);
    g.fillStyle = '#f4f2ea'; g.beginPath(); g.arc(128, 128, 126, 0, 7); g.fill();
    g.lineWidth = 16; g.strokeStyle = '#3fbf62'; g.beginPath(); g.arc(128, 140, 92, Math.PI * 1.08, Math.PI * 1.55); g.stroke();
    g.strokeStyle = '#ffb81c'; g.beginPath(); g.arc(128, 140, 92, Math.PI * 1.55, Math.PI * 1.8); g.stroke();
    g.strokeStyle = '#2a2a38'; g.lineWidth = 5; for (let i = 0; i <= 10; i++) { const a = Math.PI * (1.05 + i * 0.09); g.beginPath(); g.moveTo(128 + Math.cos(a) * 112, 140 + Math.sin(a) * 112); g.lineTo(128 + Math.cos(a) * 128, 140 + Math.sin(a) * 128); g.stroke(); }
    return c;
  })();
  const dialMat = e.toon({map: P.tex(dialTex)});
  const dialAt = (p: THREE.Object3D, x: number, y: number, z: number, r: number) => {
    const g = new THREE.Group(); g.position.set(x, y, z); p.add(g);
    cyl(g, r * 1.12, r * 1.12, 0.08, frame, 0, 0, 0, 20).rotation.x = Math.PI / 2;
    const face = e.add(new THREE.CircleGeometry(r, 24), dialMat, 0, 0, 0.045, g, false); void face;
    const pivot = new THREE.Group(); pivot.position.set(0, -r * 0.1, 0.06); g.add(pivot);
    box(pivot, r * 0.07, r * 0.85, 0.02, T('#1b1822'), 0, r * 0.38, 0, false);
    return pivot;
  };

  // ======================= OFFICE =======================
  const O = G(OFFICE);
  room(O, 10, 4, 7, 3.6, M.plaster, M.planks, M.cream);
  // window with winter light (back wall), radiator under it, snow outside
  const wx = -0.9;
  box(O, 2.3, 1.7, 0.1, white, wx, 2.1, -3.93); e.add(new THREE.PlaneGeometry(2.0, 1.4), T('#e6f4ff', {emissive: '#cfe8ff', emissiveIntensity: 0.9}), wx, 2.1, -3.86, O, false);
  box(O, 0.07, 1.4, 0.06, white, wx, 2.1, -3.82, false); box(O, 2.0, 0.07, 0.06, white, wx, 2.1, -3.82, false); box(O, 2.5, 0.1, 0.3, white, wx, 1.32, -3.78);
  const snow: THREE.Mesh[] = []; for (let i = 0; i < 14; i++) snow.push(e.add(new THREE.SphereGeometry(0.04, 6, 5), T('#8fb8e6'), wx, 2, -3.84, O, false));
  box(O, 1.6, 0.6, 0.14, T('#dedad0'), wx, 0.5, -3.85);
  for (let i = 0; i < 9; i++) box(O, 0.04, 0.5, 0.05, T('#c9c4b6'), wx - 0.7 + i * 0.175, 0.5, -3.76, false);
  const steam: THREE.Mesh[] = []; const steamMat = new THREE.MeshToonMaterial({gradientMap: e.grad, color: '#ffffff', transparent: true, opacity: 0.7});
  for (let i = 0; i < 5; i++) steam.push(e.add(new THREE.SphereGeometry(0.11, 8, 6), steamMat.clone(), wx, 1.0, -3.6, O, false));
  board(O, 'ANTIVIRUS LAB', wx, 3.05, -3.88, 2.6, 0.5, {bg: '#2f6e7a', fg: '#fff3c9', border: '#fff3c9', sub: 'BELARUS'});
  // whiteboard with scribbles
  const wbCanvas = (() => {
    const [c, g] = P.canvas(512, 320), r = P.rng(5);
    g.fillStyle = '#f7f9fb'; g.fillRect(0, 0, 512, 320);
    g.lineWidth = 6; g.lineCap = 'round';
    ['#2a5fb0', '#2f9c5a', '#7a4fc2', '#e48a1c'].forEach((col, k) => { g.strokeStyle = col; g.beginPath(); let x = 30, y = 50 + k * 64; g.moveTo(x, y); for (let i = 0; i < 9; i++) { x += 40 + r() * 20; y += (r() - 0.5) * 40; g.lineTo(x, y); } g.stroke(); });
    g.fillStyle = '#2a2a38'; g.font = '54px "Lilita One"'; g.fillText('WHO?? WHY??', 70, 290);
    return c;
  })();
  box(O, 2.1, 1.4, 0.06, frame, -3.7, 1.9, -3.9); e.add(new THREE.PlaneGeometry(2.0, 1.3), e.toon({map: P.tex(wbCanvas)}), -3.7, 1.9, -3.86, O, false);
  // desks, monitors, code scrolling
  desk(O, 2.9, -2.6, 3.4); desk(O, -3.3, -2.6, 2.4); desk(O, 2.5, -1.45, 2.2, 0.8);
  const matCode = codeMat(21, 150), matBoot = signTex('REBOOTING', {w: 512, h: 320, bg: '#101a2c', fg: '#cfe6ff', border: '', aged: false, sub: '...'});
  const matBoot2 = signTex('BOOT', {w: 512, h: 320, bg: '#0b0d12', fg: '#7fd0ff', border: '', aged: false, sub: 'PLEASE WAIT'});
  monitor(O, 1.6, 1.38, -2.75, 0.9, 0.58, codeMat(22, 200)); monitor(O, 2.75, 1.38, -2.75, 0.9, 0.58, matCode, 0);
  const rebootMon = monitor(O, 3.9, 1.38, -2.75, 0.9, 0.58, matBoot);
  monitor(O, 2.75, 1.98, -2.8, 0.7, 0.44, codeMat(23, 30)); monitor(O, 1.6, 1.98, -2.8, 0.7, 0.44, codeMat(24, 260));
  monitor(O, -3.8, 1.2, -2.75, 0.8, 0.5, codeMat(25, 100)); monitor(O, -2.8, 1.2, -2.75, 0.8, 0.5, codeMat(26, 330));
  mug(O, 1.0, 0.785, -2.5, '#e48a1c'); mug(O, 4.6, 0.785, -2.4, '#2f9c9a'); mug(O, -2.2, 0.785, -2.4, '#d0d0d8'); mug(O, 3.4, 0.785, -2.2, '#7a4fc2');
  const noteCols = ['#ffe46b', '#ff8fb3', '#8be0a8', '#ffb45a', '#9bd0ff'];
  for (let i = 0; i < 16; i++) { const n = e.add(new THREE.PlaneGeometry(0.16, 0.16), T(noteCols[i % 5]), 1.2 + (i % 8) * 0.45 + ((i * 7) % 5) * 0.03, 1.7 + Math.floor(i / 8) * 0.55 + (i % 3) * 0.05, -2.93 + 0.0, O, false); n.rotation.z = ((i * 37) % 11 - 5) * 0.03; n.position.z = -3.4; }
  // the drive (thumb drive) and the stamp file that live on the researcher's desk
  const drive = new THREE.Group(); S.add(drive);
  box(drive, 0.14, 0.05, 0.03, T('#2d4a8a'), 0, 0, 0); box(drive, 0.06, 0.035, 0.022, T('#dfe3ea'), 0.095, 0, 0); box(drive, 0.05, 0.04, 0.034, T('#f2a33a'), -0.05, 0, 0, false);
  const file = new THREE.Group(); file.position.set(3.0, 0.82, -1.45); O.add(file);
  box(file, 0.5, 0.03, 0.36, T('#e9cf8a'), 0, 0, 0); box(file, 0.5, 0.012, 0.36, T('#f6e6b0'), 0, 0.022, 0.02, false);
  for (let i = 0; i < 4; i++) box(file, 0.3, 0.008, 0.015, T('#8a7a5a'), -0.05, 0.03, -0.1 + i * 0.07, false);
  const stampDisc = cyl(file, 0.085, 0.085, 0.015, T('#ffd34a', {emissive: '#ffb81c', emissiveIntensity: 0.5}), 0.14, 0.035, 0.04, 20);
  void stampDisc;
  const stampGlow = e.add(new THREE.SphereGeometry(0.16, 16, 10), new THREE.MeshBasicMaterial({color: '#ffe48a', transparent: true, opacity: 0.0, depthWrite: false, fog: false}), 0.14, 0.06, 0.04, file, false);
  stampGlow.userData.ndSkip = true;
  // chair (spins), plug post, cabinets
  const chair = new THREE.Group(); chair.position.set(0.1, 0, -0.9); O.add(chair);
  cyl(chair, 0.04, 0.04, 0.45, metalD, 0, 0.3, 0, 8); cyl(chair, 0.26, 0.26, 0.09, T('#ff9b3d'), 0, 0.55, 0, 16); box(chair, 0.46, 0.5, 0.08, T('#ff9b3d'), 0, 0.85, -0.22);
  for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; box(chair, 0.3, 0.04, 0.05, metalD, Math.cos(a) * 0.15, 0.07, Math.sin(a) * 0.15, false).rotation.y = -a; }
  const post = new THREE.Group(); post.position.set(-2.3, 0, 0.4); O.add(post);
  box(post, 0.26, 1.1, 0.26, T('#c9ccd4'), 0, 0.55, 0); box(post, 0.2, 0.22, 0.06, white, 0, 1.0, 0.16); cyl(post, 0.02, 0.02, 0.05, frame, -0.04, 1.0, 0.2, 6); cyl(post, 0.02, 0.02, 0.05, frame, 0.04, 1.0, 0.2, 6);
  const plug = new THREE.Group(); plug.position.set(0, 1.0, 0.22); post.add(plug);
  box(plug, 0.14, 0.18, 0.12, T('#2a2a38'), 0, 0, 0.05); cyl(plug, 0.015, 0.015, 0.08, metal, -0.04, 0, -0.02, 6).rotation.x = Math.PI / 2; cyl(plug, 0.015, 0.015, 0.08, metal, 0.04, 0, -0.02, 6).rotation.x = Math.PI / 2;
  e.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0.1), new THREE.Vector3(0.1, -0.5, 0.5), new THREE.Vector3(0.6, -0.9, 0.9), new THREE.Vector3(1.1, -1.0, 0.8)]), 24, 0.025, 6), T('#2a2a38'), 0, 0, 0, plug, false);
  box(O, 0.9, 1.6, 0.5, T('#7f8a9a'), 4.55, 0.8, -1.6); for (let i = 0; i < 4; i++) box(O, 0.8, 0.02, 0.02, frame, 4.55, 0.3 + i * 0.4, -1.33, false);
  e.add(new THREE.CylinderGeometry(0.3, 0.22, 0.4, 10), T('#c8683a'), -4.5, 0.2, 2.2, O); for (let i = 0; i < 6; i++) e.add(new THREE.SphereGeometry(0.2, 8, 6), T('#3fa05a'), -4.5 + Math.sin(i * 2.1) * 0.22, 0.6 + (i % 3) * 0.18, 2.2 + Math.cos(i * 2.1) * 0.22, O);
  e.add(new THREE.CylinderGeometry(0.22, 0.22, 0.05, 20), white, -2.0, 3.0, -3.8, O, false).rotation.x = Math.PI / 2;
  // the row of computers (the worm walks along it) and the grey SIEMENS box
  const stripDesk = new THREE.Group(); stripDesk.position.set(0, 0, 1.3); O.add(stripDesk);
  box(stripDesk, 7.4, 0.07, 0.7, T('#8a6a46'), 0.1, 0.42, 0); for (const sx of [-3.4, 3.6]) box(stripDesk, 0.08, 0.4, 0.6, metalD, sx, 0.2, 0);
  const strip: THREE.Group[] = [];
  for (let i = 0; i < 5; i++) {     // low laptops: their screens stay under the characters' faces (head centres are ~1.05-1.2 m)
    const c = new THREE.Group(); c.position.set(-2.9 + i * 1.25, 0.46, 0); stripDesk.add(c);
    const cc = T(['#b7bcc6', '#a8b4c8', '#c4c0d0', '#a8c4b8', '#c8b8a8'][i]);
    box(c, 0.6, 0.04, 0.4, cc, 0, 0, 0); box(c, 0.56, 0.3, 0.04, cc, 0, 0.17, -0.16);
    e.add(new THREE.PlaneGeometry(0.48, 0.24), screenDark.clone(), 0, 0.17, -0.135, c, false);
    e.add(new THREE.SphereGeometry(0.03, 8, 6), lampOn, 0.2, 0.05, 0.16, c, false);
    strip.push(c);
  }
  const siemens = new THREE.Group(); siemens.position.set(3.4, 0.46, 1.3); O.add(siemens);
  box(siemens, 0.8, 0.42, 0.5, T('#9ca3ae'), 0, 0.21, 0); box(siemens, 0.7, 0.1, 0.04, T('#7a8290'), 0, 0.26, 0.27, false);
  for (let i = 0; i < 5; i++) e.add(new THREE.SphereGeometry(0.03, 8, 6), i % 2 ? lampOn : lampY, -0.25 + i * 0.12, 0.36, 0.27, siemens, false);
  board(siemens, 'SIEMENS', 0, 0.12, 0.3, 0.6, 0.16, {bg: '#12b0a8', fg: '#ffffff', border: '#ffffff', aged: false}, '#0d7a74');
  const worm: THREE.Mesh[] = []; const wormMats = ['#4cc95a', '#3fb84e'];
  for (let i = 0; i < 9; i++) worm.push(e.add(new THREE.SphereGeometry(0.11 - i * 0.004, 12, 10), T(wormMats[i % 2]), 0, -50, 0, S));
  e.add(new THREE.SphereGeometry(0.03, 8, 6), white, 0.05, 0.04, 0.09, worm[0], false); e.add(new THREE.SphereGeometry(0.03, 8, 6), white, -0.05, 0.04, 0.09, worm[0], false);
  e.add(new THREE.SphereGeometry(0.015, 6, 5), frame, 0.05, 0.04, 0.12, worm[0], false); e.add(new THREE.SphereGeometry(0.015, 6, 5), frame, -0.05, 0.04, 0.12, worm[0], false);
  // the four holes (an OS window, floating)
  const holeWin = new THREE.Group(); holeWin.position.set(2.2, 2.15, -0.9); O.add(holeWin);
  box(holeWin, 1.5, 1.05, 0.06, T('#dfe6f2'), 0, 0, 0); box(holeWin, 1.5, 0.14, 0.08, T('#2f6fc2'), 0, 0.46, 0.01, false);
  const holes: THREE.Mesh[] = [];
  for (let i = 0; i < 4; i++) {
    const h = e.add(new THREE.CylinderGeometry(0.17, 0.17, 0.05, 20), T('#12101a'), -0.5 + i * 0.33, -0.08 + (i % 2) * 0.05, 0.05, holeWin, false); h.rotation.x = Math.PI / 2;
    e.add(new THREE.TorusGeometry(0.17, 0.025, 6, 20), T('#ff9b3d'), 0, 0.0, 0, h, false); holes.push(h);
  }
  const hookTag = new THREE.Group(); S.add(hookTag);             // filled below (lives in the control room)
  const ring = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({color: ACCENT, depthTest: false, depthWrite: false, transparent: true, fog: false, side: THREE.DoubleSide}));
  ring.renderOrder = 50; ring.frustumCulled = false; ring.userData.ndSkip = true; ring.visible = false; S.add(ring);

  // ======================= CONTROL ROOM =======================
  const C = G(CONTROL);
  room(C, 12, 4, 7, 4.3, M.teal, M.tile, M.slate, true);
  // back wall in pieces, with a window opening to the hall (x 3.9..5.7, y 1.4..3.1)
  box(C, 9.9, 4.6, 0.3, M.teal, -1.05, 2.15, -4.15, false); box(C, 0.5, 4.6, 0.3, M.teal, 5.95, 2.15, -4.15, false);
  box(C, 2.2, 1.4, 0.3, M.teal, 4.8, 0.7, -4.15, false); box(C, 2.2, 1.4, 0.3, M.teal, 4.8, 3.85, -4.15, false);
  box(C, 2.2, 0.08, 0.34, frame, 4.8, 1.4, -4.1, false); box(C, 2.2, 0.08, 0.34, frame, 4.8, 3.1, -4.1, false); box(C, 0.08, 1.7, 0.34, frame, 4.8, 2.25, -4.1, false);
  for (const sx of [-1, 1]) box(C, 0.08, 1.7, 0.34, frame, 4.8 + sx * 1.1, 2.25, -4.1, false);
  e.add(new THREE.PlaneGeometry(2.2, 1.7), glass, 4.8, 2.25, -4.0, C, false).userData.ndSkip = true;
  // the annex behind the window: floor, far wall and three centrifuges (they shake in the hook)
  box(C, 3.0, 0.2, 5.5, M.conc, 4.8, -0.1, -6.8, false); box(C, 3.6, 4.6, 0.3, M.slate, 4.8, 2.0, -9.7, false); box(C, 0.3, 4.6, 5.5, M.slate, 3.3, 2.0, -6.8, false); box(C, 0.3, 4.6, 5.5, M.slate, 6.3, 2.0, -6.8, false); box(C, 3.0, 0.3, 5.5, M.slate, 4.8, 4.2, -6.8, false);
  e.add(new THREE.SphereGeometry(0.16, 10, 8), lightMat, 4.8, 3.9, -5.5, C, false);
  // the dial wall (27 small dials, needles twitch) and the green status lamps
  const wallNeedles: THREE.Object3D[] = [];
  for (let r = 0; r < ROWS_DIAL; r++) for (let c = 0; c < COLS; c++) wallNeedles.push(dialAt(C, -5.0 + c * 0.62, 0.85 + r * 0.5, -3.95, 0.22));
  const ctlLamps: THREE.Mesh[] = []; for (let i = 0; i < 9; i++) ctlLamps.push(e.add(new THREE.SphereGeometry(0.06, 10, 8), lampOn, -5.0 + i * 0.62, 2.5, -3.95, C, false));
  board(C, 'NORMAL', -2.2, 3.35, -3.93, 4.4, 1.2, {bg: '#0d2a1a', fg: '#7dff9c', border: '#7dff9c', aged: false, font: 'Lilita One'}, '#1fbf5a');
  const heroNeedle = dialAt(C, 2.55, 2.0, -3.93, 0.6);
  board(C, '1064 HZ SAFE', 2.55, 1.15, -3.93, 1.5, 0.3, {bg: '#f4f2ea', fg: '#1d6a3a', border: '#1d6a3a', aged: false});
  // laptop desk (the hook): desk, laptop facing the lens, the tag, tea glasses, clipboards
  desk(C, -0.5, 1.2, 2.4, 0.95);
  const lap = new THREE.Group(); lap.position.set(-0.5, 0.79, 1.15); C.add(lap);
  box(lap, 0.62, 0.035, 0.42, T('#3a3f4c'), 0, 0, 0.0); box(lap, 0.62, 0.42, 0.03, T('#3a3f4c'), 0, 0.22, -0.2).rotation.x = -0.18;
  const laptopGlow = e.add(new THREE.PlaneGeometry(0.54, 0.34), T('#bfe9ff', {emissive: '#7fd0ff', emissiveIntensity: 0.9}), 0, 0.22, -0.18, lap, false); laptopGlow.rotation.x = -0.18; laptopGlow.position.z += 0.004 + 0.0;
  box(lap, 0.5, 0.01, 0.3, T('#262a34'), 0, 0.022, 0.03, false);
  box(C, 0.55, 0.22, 0.05, white, 0.55, 0.9, 1.5).rotation.x = 0.0;
  const tagB = board(C, '1 THUMB DRIVE', 0.3, 1.04, 1.5, 0.84, 0.34, {bg: '#fff3c4', fg: '#1b2a4a', border: '#1b2a4a', aged: false});
  tagB.rotation.y = -0.2; box(C, 0.04, 0.5, 0.04, metalD, 0.3, 0.79, 1.47, false);
  void hookTag;
  for (const [x, z] of [[-1.3, 1.0], [-1.55, 1.4]]) { cyl(C, 0.05, 0.04, 0.1, T('#ffb45a', {transparent: true, opacity: 0.85}), x, 0.84, z, 10); }
  for (let i = 0; i < 2; i++) box(C, 0.3, 0.02, 0.22, T(['#c8683a', '#2f6fa8'][i]), -1.0 + i * 0.3, 0.8, 1.55, false);
  for (const x of [-2.8, 1.6]) { const ch = new THREE.Group(); ch.position.set(x, 0, 1.0); C.add(ch); cyl(ch, 0.04, 0.04, 0.45, metalD, 0, 0.3, 0, 8); cyl(ch, 0.25, 0.25, 0.09, T('#3a5f9a'), 0, 0.55, 0, 14); box(ch, 0.44, 0.5, 0.08, T('#3a5f9a'), 0, 0.85, -0.2); }
  const fan = new THREE.Group(); fan.position.set(-1.0, 4.0, 1.5); C.add(fan);
  cyl(fan, 0.08, 0.08, 0.2, metalD, 0, 0.1, 0, 8); for (let i = 0; i < 4; i++) { const b = box(fan, 0.9, 0.02, 0.18, T('#c9a76a'), 0.5, 0, 0, false); b.position.set(Math.cos(i * 1.571) * 0.5, 0, Math.sin(i * 1.571) * 0.5); b.rotation.y = -i * 1.571; }
  e.add(new THREE.SphereGeometry(0.2, 10, 8), lightMat, 2.5, 4.05, 1.0, C, false);
  board(C, 'CONTROL ROOM', -4.4, 3.95, -3.9, 1.6, 0.3, {bg: '#223a4a', fg: '#dfe9f2', border: '#dfe9f2', aged: false});
  // the centrifuges (annex + plant) share one builder
  const cyls: THREE.Group[] = [], cylCrack: THREE.Mesh[] = [], cylLamp: THREE.Mesh[] = [];
  const bodyMat = T('#aab4c4'), bandMat = T('#7a8496'), topMat = T('#d2d8e2');
  const crackMat = T('#15121c');
  const centrifuge = (parent: THREE.Object3D, x: number, z: number) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); parent.add(g);
    cyl(g, 0.38, 0.42, 0.12, metalD, 0, 0.06, 0, 18); cyl(g, 0.3, 0.3, 2.3, bodyMat, 0, 1.25, 0, 18); cyl(g, 0.34, 0.34, 0.08, bandMat, 0, 0.6, 0, 18); cyl(g, 0.34, 0.34, 0.08, bandMat, 0, 1.4, 0, 18); cyl(g, 0.34, 0.34, 0.08, bandMat, 0, 2.2, 0, 18);
    e.add(new THREE.SphereGeometry(0.3, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), topMat, 0, 2.4, 0, g); cyl(g, 0.05, 0.05, 0.3, metalD, 0, 2.8, 0, 8);
    const lamp = e.add(new THREE.SphereGeometry(0.05, 8, 6), lampOn, 0.0, 1.0, 0.31, g, false);
    const crack = e.add(new THREE.BoxGeometry(0.06, 0.9, 0.04), crackMat, 0.02, 1.6, 0.3, g, false); crack.visible = false; crack.rotation.z = 0.25;
    cyls.push(g); cylCrack.push(crack); cylLamp.push(lamp); return g;
  };
  for (const x of [4.2, 4.85, 5.5]) centrifuge(C, x, -7.0 + (x === 4.85 ? 0.9 : 0));
  // ======================= PLANT =======================
  const Pl = G(PLANT);
  room(Pl, 14, 30, 7, 7, M.slate, M.conc, M.conc);
  const plantLamps: THREE.Mesh[] = [];
  const chunks: THREE.Mesh[] = [];
  const rowsZ = Array.from({length: 8}, (_, k) => -1 - k * 3.4);
  for (const z of rowsZ) for (const x of [-2.6, 2.6]) {
    centrifuge(Pl, x, z);
    plantLamps.push(e.add(new THREE.SphereGeometry(0.07, 8, 6), lampOn, x, 0.5, z + 0.95, Pl, false));
    box(Pl, 0.08, 0.5, 1.7, yellow, x > 0 ? x + 0.95 : x - 0.95, 0.35, z, false); // low yellow rails
  }
  for (let k = 0; k < 6; k++) { const ch = e.add(new THREE.BoxGeometry(0.3, 0.35, 0.25), bodyMat, 0, -50, 0, S); chunks.push(ch); }
  const puff: THREE.Mesh[] = []; const puffMat = new THREE.MeshToonMaterial({gradientMap: e.grad, color: '#e9e6f0', transparent: true, opacity: 0.85});
  for (let i = 0; i < 6; i++) puff.push(e.add(new THREE.SphereGeometry(0.35, 10, 8), puffMat.clone(), 0, -50, 0, S, false));
  for (let k = 0; k < 7; k++) for (const x of [-5.6, 5.6]) { box(Pl, 0.5, 7, 0.5, M.conc, x, 3.5, -1 - k * 4.2); }
  for (let k = 0; k < 9; k++) { box(Pl, 13.6, 0.16, 0.2, metalD, 0, 5.9, 2.2 - k * 3.6, false); e.add(new THREE.SphereGeometry(0.22, 10, 8), lightMat, 0, 5.6, 2.2 - k * 3.6 + 1.8, Pl, false); }
  for (const x of [-3.2, 0.0, 3.2]) e.add(new THREE.CylinderGeometry(0.14, 0.14, 36, 10), T(x === 0 ? '#3f7ab8' : '#c8683a'), x, 6.3, -12, Pl, false).rotation.x = Math.PI / 2;
  // catwalk on the left with yellow safety rails
  box(Pl, 1.8, 0.12, 34, metalD, -5.3, 1.4, -13); for (let k = 0; k < 18; k++) { box(Pl, 0.06, 1.0, 0.06, yellow, -4.45, 1.95, 2 - k * 2, false); box(Pl, 0.06, 1.0, 0.06, yellow, -6.1, 1.95, 2 - k * 2, false); }
  box(Pl, 0.07, 0.07, 34, yellow, -4.45, 2.4, -13, false); box(Pl, 0.07, 0.07, 34, yellow, -6.1, 2.4, -13, false);
  for (let k = 0; k < 5; k++) box(Pl, 6, 0.02, 0.2, yellow, 0, 0.01, -2 - k * 6, false);
  box(Pl, 0.9, 0.08, 0.9, wood, -0.4, 0.8, 3.3); for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(Pl, 0.06, 0.78, 0.06, metalD, -0.4 + sx * 0.38, 0.39, 3.3 + sz * 0.38, false);
  const lapP = new THREE.Group(); lapP.position.set(-0.4, 0.84, 3.3); Pl.add(lapP); box(lapP, 0.55, 0.03, 0.38, T('#3a3f4c'), 0, 0, 0); box(lapP, 0.55, 0.36, 0.03, T('#3a3f4c'), 0, 0.2, -0.18).rotation.x = -0.15;
  e.add(new THREE.PlaneGeometry(0.48, 0.3), T('#bfe9ff', {emissive: '#7fd0ff', emissiveIntensity: 0.9}), 0, 0.2, -0.16, lapP, false).rotation.x = -0.15;
  const normalSign = board(Pl, 'NORMAL', 3.6, 2.6, -0.2, 1.1, 0.5, {bg: '#0d2a1a', fg: '#7dff9c', border: '#7dff9c', aged: false}, '#1fbf5a'); normalSign.visible = false;
  board(Pl, 'NATANZ PLANT', 0, 4.6, -6.5, 3.2, 0.6, {bg: '#f2c230', fg: '#2a2a38', border: '#2a2a38', aged: false});
  // the clipboard the engineer drops
  const clip = new THREE.Group(); S.add(clip); box(clip, 0.26, 0.34, 0.025, T('#a9743f'), 0, 0, 0); box(clip, 0.2, 0.26, 0.012, white, 0, 0, 0.02, false);
  // ======================= HALL (the analogy) =======================
  const H = G(HALL);
  room(H, 10, 4, 7, 3.4, M.slate, M.tile, M.conc);
  box(H, 1.2, 2.5, 0.12, wood, 3.2, 1.25, -3.9); box(H, 1.4, 0.15, 0.2, frame, 3.2, 2.56, -3.85); e.add(new THREE.SphereGeometry(0.05, 8, 6), T('#ffd34a'), 2.8, 1.2, -3.8, H, false);
  const clockG = new THREE.Group(); clockG.position.set(3.2, 3.0, -3.85); H.add(clockG);
  cyl(clockG, 0.3, 0.3, 0.06, white, 0, 0, 0, 24).rotation.x = Math.PI / 2;
  const clockHand = new THREE.Group(); clockHand.position.z = 0.04; clockG.add(clockHand); box(clockHand, 0.02, 0.24, 0.02, frame, 0, 0.12, 0, false);
  box(clockG, 0.03, 0.16, 0.02, frame, 0, 0.0, 0.04, false).position.set(0.05, 0.07, 0.04);
  cyl(H, 0.2, 0.15, 0.4, T('#c8683a'), 4.3, 0.2, -2.6, 12); for (let i = 0; i < 7; i++) e.add(new THREE.SphereGeometry(0.2, 8, 6), T('#3fa05a'), 4.3 + Math.sin(i * 1.7) * 0.2, 0.7 + (i % 3) * 0.2, -2.6 + Math.cos(i * 1.7) * 0.15, H);
  desk(H, -2.6, -2.7, 2.4, 0.8);
  const monCanvas = (() => {
    const [c, g] = P.canvas(512, 320);
    g.fillStyle = '#1c2a3a'; g.fillRect(0, 0, 512, 320);
    g.fillStyle = '#2a3c52'; g.beginPath(); g.moveTo(0, 320); g.lineTo(180, 150); g.lineTo(332, 150); g.lineTo(512, 320); g.fill();
    g.fillStyle = '#121c28'; g.fillRect(180, 60, 152, 90); g.fillStyle = '#6a4a2a'; g.fillRect(226, 70, 60, 80);
    g.fillStyle = '#e9f0f8'; g.beginPath(); g.arc(256, 40, 22, 0, 7); g.fill(); g.strokeStyle = '#121c28'; g.lineWidth = 3; g.beginPath(); g.moveTo(256, 40); g.lineTo(256, 26); g.stroke();
    g.fillStyle = '#3fa05a'; g.beginPath(); g.arc(90, 200, 26, 0, 7); g.fill(); g.fillStyle = '#c8683a'; g.fillRect(78, 220, 24, 26);
    g.fillStyle = '#7fd0ff'; g.font = '26px "Lilita One"'; g.fillText('CAM 3', 16, 34); g.fillText('EMPTY', 392, 300);
    return c;
  })();
  const monitorFace = monitor(H, -2.6, 1.55, -2.85, 1.5, 0.94, e.toon({map: P.tex(monCanvas), emissive: '#ffffff', emissiveIntensity: 0.4}));
  e.add(new THREE.SphereGeometry(0.2, 10, 8), lightMat, 0, 3.1, 0.5, H, false);
  // the burglars' sack (LOOT): follows the second thief
  const sack = new THREE.Group(); S.add(sack);
  e.add(new THREE.SphereGeometry(0.3, 14, 10), T('#a9824a'), 0, 0.3, 0, sack).scale.set(1, 1.1, 0.9); e.add(new THREE.ConeGeometry(0.14, 0.2, 10), T('#a9824a'), 0, 0.68, 0, sack);
  const lootB = board(sack, 'LOOT', 0, 0.3, 0.27, 0.46, 0.2, {bg: '#f4e3b5', fg: '#3a2a20', border: '#3a2a20'}); lootB.scale.setScalar(1);
  // ======================= X-RAY CUTAWAY (behind the dial wall) =======================
  const X = G(CUT);
  box(X, 12, 0.3, 12, T('#0f2a3a'), 0, -0.15, -1, false); box(X, 12, 5, 0.3, T('#12364a'), 0, 2.5, -7, false); box(X, 0.3, 5, 12, T('#12364a'), -6, 2.5, -1, false); box(X, 0.3, 5, 12, T('#12364a'), 6, 2.5, -1, false); box(X, 12, 0.3, 12, T('#0f2a3a'), 0, 5.1, -1, false);
  const gridM = T('#2fd6c8', {emissive: '#18a89c', emissiveIntensity: 0.7});
  for (let i = -5; i <= 5; i++) { box(X, 0.05, 0.02, 11, gridM, i, 0.01, -1, false); box(X, 11, 0.02, 0.05, gridM, 0, 0.01, -1 + i, false); }
  e.add(new THREE.SphereGeometry(0.3, 10, 8), lightMat, 0, 4.6, -2, X, false);
  const cutDials: THREE.Object3D[] = [];
  for (let i = 0; i < 5; i++) cutDials.push(dialAt(X, -3.4 + i * 1.7, 2.1 + (i % 2) * 0.5, -6.8, 0.7));
  const cutDots: THREE.Mesh[] = []; for (let i = 0; i < 8; i++) cutDots.push(e.add(new THREE.SphereGeometry(0.09, 8, 6), lampY, 0, -50, 0, S, false));
  const cutWorm: THREE.Mesh[] = []; for (let i = 0; i < 9; i++) cutWorm.push(e.add(new THREE.SphereGeometry(0.34 - i * 0.012, 14, 10), T(wormMats[i % 2]), 0, -50, 0, S));
  e.add(new THREE.SphereGeometry(0.09, 8, 6), white, 0.14, 0.12, 0.3, cutWorm[0], false); e.add(new THREE.SphereGeometry(0.09, 8, 6), white, -0.14, 0.12, 0.3, cutWorm[0], false);
  e.add(new THREE.SphereGeometry(0.04, 6, 5), frame, 0.14, 0.12, 0.38, cutWorm[0], false); e.add(new THREE.SphereGeometry(0.04, 6, 5), frame, -0.14, 0.12, 0.38, cutWorm[0], false);
  for (const sx of [-1, 1]) { const reel = cyl(cutWorm[3], 0.2, 0.2, 0.06, T('#ffd34a'), sx * 0.22, 0.38, 0, 14); reel.rotation.x = Math.PI / 2; reel.name = 'reel'; }

  void hookTag;
  return {scroll, rebootMon, matCode, matBoot, matBoot2, chair, steam, snow, plug, file, stampGlow, holeWin, holes, worm, strip, siemens, drive, ring, hookTag,
    heroNeedle, wallNeedles, fan, ctlLamps, lampOn, lampOff, cyl: cyls, cylCrack, cylLamp, chunks, puff, plantLamps, normalSign, clockHand, sack, monitorFace,
    cutDials, cutDots, cutWorm, clip, laptopGlow};
}
