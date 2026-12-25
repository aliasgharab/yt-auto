// World for "oldradar": one night field with a long-wave radar dish, a 1960s missile launcher and a glowing road in the
// sky; a dusty military yard by day (own area, x = -300); a thin-walled flat for the bass analogy (own area, x = +300).
// Every prop is real 3D with the ink outline; only the characters are 2D cards.
import * as THREE from 'three';
import {ToonEngine} from '../../toon/engine';
import * as P from '../../toon/paint';
import {V3} from '../../toon/motion';

export const ACCENT = '#FF2A2A';
export const YARD_X = -300, FLAT_X = 300;
/** the old dish on its trailer (field); the dish pivot sits above it */
export const DISH_P: V3 = [-1.5, 0, -3.5];
export const DISH_C: V3 = [-1.5, 4.05, -2.5];
export const DISH_R = 2.0;
export const LAUNCH_R0: V3 = [-8, 0, -3];
export const NEWF: V3 = [9, 0, 3.2];
export const CONSOLE: V3 = [3.4, 0, -1.2];
export const MAPT: V3 = [-5.2, 0, 1.0];
export const BILL: V3 = [2.4, 0, 1.8];
export const SIGN_NF: V3 = [-2.0, 0, 4.9];
/** the glowing road in the sky: the jet's one road, and the burning jet's way down */
export const ROAD = new THREE.CatmullRomCurve3([[-70, 22, -34], [-38, 27, -30], [-6, 30, -26], [22, 27, -22], [48, 20, -16], [66, 10, -12], [78, 0.8, -8]].map((p) => new THREE.Vector3(...p)));
// yard
export const YD = (x: number, y: number, z: number): V3 => [YARD_X + x, y, z];
export const FL = (x: number, y: number, z: number): V3 => [FLAT_X + x, y, z];

export type World = {
  jet: THREE.Group; roadGlow: THREE.Mesh; searchlights: THREE.Mesh[]; clouds: THREE.Mesh[]; fireflies: THREE.Mesh[]; dust: THREE.Mesh[];
  dishYaw: THREE.Group; dishYard: THREE.Group; dishTag: THREE.Group; launcher: THREE.Group; boom: THREE.Group; missiles: THREE.Group[];
  yardLauncher: THREE.Group; crt: {g: CanvasRenderingContext2D; tex: THREE.CanvasTexture}; crtYard: {g: CanvasRenderingContext2D; tex: THREE.CanvasTexture};
  pins: THREE.Mesh[]; pencil: THREE.Mesh; pinsYard: THREE.Mesh[]; net: THREE.Mesh; flags: THREE.Mesh[]; smoke: THREE.Mesh[]; flames: THREE.Mesh[];
  blast: THREE.Group; waves: THREE.Mesh[]; notes: THREE.Group[]; chute: THREE.Group; photos: THREE.Group[]; boomboxCones: THREE.Mesh[]; boombox: THREE.Group;
  ring: THREE.Mesh; wipes: THREE.Group[]; hookBill: THREE.Group; binos: THREE.Group; notebook: THREE.Group; poster: THREE.Group; ping: THREE.Mesh;
  yardPeople: THREE.Group[]; sweep: THREE.Mesh; stars: THREE.Mesh[]; windows: THREE.Mesh[]; rockets: THREE.Group[]; lever: THREE.Group; poster2: THREE.Group;
};

const hsl = (h: number, s: number, l: number, a = 1) => `hsla(${h},${s}%,${l}%,${a})`;
function dirtTex(seed: number, hue = 28, sat = 28, lig = 34) {
  const [c, g] = P.canvas(512, 512), r = P.rng(seed);
  g.fillStyle = hsl(hue, sat, lig); g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 260; i++) { g.fillStyle = hsl(hue + r() * 10 - 5, sat, lig - 8 + r() * 18, 0.35); g.beginPath(); g.ellipse(r() * 512, r() * 512, 3 + r() * 22, 2 + r() * 10, r() * 3, 0, 7); g.fill(); }
  for (let i = 0; i < 200; i++) { g.fillStyle = hsl(hue, sat - 8, lig + 14 + r() * 8, 0.6); g.fillRect(r() * 512, r() * 512, 2 + r() * 3, 2 + r() * 3); }
  return c;
}
function grassTex(seed: number) {
  const [c, g] = P.canvas(512, 512), r = P.rng(seed);
  g.fillStyle = hsl(105, 30, 26); g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 900; i++) { g.strokeStyle = hsl(95 + r() * 40, 36, 24 + r() * 20, 0.7); g.lineWidth = 2; const x = r() * 512, y = r() * 512; g.beginPath(); g.moveTo(x, y); g.lineTo(x + r() * 8 - 4, y - 8 - r() * 12); g.stroke(); }
  return c;
}
function rustTex(seed: number, base = 22) {
  const [c, g] = P.canvas(256, 256), r = P.rng(seed);
  g.fillStyle = hsl(base, 36, 40); g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 60; i++) { g.fillStyle = hsl(base - 8 + r() * 16, 50, 24 + r() * 26, 0.4); g.fillRect(r() * 256, r() * 256, 4 + r() * 40, 2 + r() * 8); }
  for (let y = 0; y < 256; y += 32) { g.fillStyle = 'rgba(30,18,10,.35)'; g.fillRect(0, y, 256, 3); }
  return c;
}
function camoTex() {
  const [c, g] = P.canvas(256, 256), r = P.rng(77);
  g.clearRect(0, 0, 256, 256);
  const cols = ['#4a5d34', '#6b7a3c', '#3a4a2c', '#8a7a4a'];
  for (let i = 0; i < 90; i++) { g.fillStyle = cols[i % 4]; g.beginPath(); g.ellipse(r() * 256, r() * 256, 14 + r() * 26, 8 + r() * 14, r() * 3, 0, 7); g.fill(); }
  g.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 70; i++) { g.beginPath(); g.ellipse(r() * 256, r() * 256, 4 + r() * 8, 3 + r() * 6, r() * 3, 0, 7); g.fill(); }
  g.globalCompositeOperation = 'source-over';
  return c;
}
function latticeTex(col: string) {
  const [c, g] = P.canvas(256, 256);
  g.clearRect(0, 0, 256, 256); g.strokeStyle = col; g.lineWidth = 9;
  for (let i = 0; i <= 256; i += 32) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 256); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(256, i); g.stroke(); }
  return c;
}
function windowsTex() {
  const [c, g] = P.canvas(128, 128), r = P.rng(5);
  g.fillStyle = '#2a2a48'; g.fillRect(0, 0, 128, 128);
  for (let y = 8; y < 120; y += 20) for (let x = 8; x < 120; x += 20) { g.fillStyle = r() < 0.55 ? '#ffd88a' : '#3a3a60'; g.fillRect(x, y, 11, 13); }
  return c;
}
function mapTex(w = 512, h = 384) {
  const [c, g] = P.canvas(w, h), r = P.rng(9);
  g.fillStyle = '#e8d9ae'; g.fillRect(0, 0, w, h);
  for (let k = 0; k < 9; k++) { g.strokeStyle = hsl(30, 30, 55, 0.5); g.lineWidth = 2; g.beginPath(); const y0 = 30 + k * 40; g.moveTo(0, y0); for (let x = 0; x <= w; x += 32) g.lineTo(x, y0 + Math.sin(x * 0.02 + k) * 14 + (r() - 0.5) * 6); g.stroke(); }
  g.strokeStyle = '#6d8fb0'; g.lineWidth = 8; g.beginPath(); g.moveTo(0, 300); g.bezierCurveTo(140, 240, 260, 340, w, 230); g.stroke();
  g.fillStyle = '#4a4036'; g.font = '30px "Lilita One"'; g.fillText('SECTOR 3', 18, 40);
  return c;
}

export function buildWorld(e: ToonEngine): World {
  const T = (c: string, extra: THREE.MeshToonMaterialParameters = {}) => e.toon({color: c, ...extra});
  const S = e.scene;
  const basic = (c: string, o = 1, extra: THREE.MeshBasicMaterialParameters = {}) => new THREE.MeshBasicMaterial({color: c, transparent: o < 1, opacity: o, fog: false, ...extra});
  const M = {
    dirt: e.texMat(dirtTex(1), 40, 40), grass: e.texMat(grassTex(2), 24, 24), road: e.texMat(dirtTex(3, 30, 22, 44), 12, 1),
    rust: e.texMat(rustTex(4), 1, 1), rust2: e.texMat(rustTex(5, 12), 1, 1), olive: T('#5f6b3a'), olive2: T('#4a5530'), metal: T('#9aa6ae'), dark: T('#2c2a36'),
    wood: e.texMat(P.planks(9), 1, 1), plank2: e.texMat(P.planks(11), 2, 2), hay: T('#d8b04a'), post: T('#6a4a2e'), gravel: e.texMat(dirtTex(21, 36, 18, 56), 40, 40),
    paper: T('#efe2bd'), tan: T('#a8946a'),
  };
  const signTex = (text: string, o: Parameters<typeof P.sign>[1]) => e.toon({map: P.tex(P.sign(text, o)), side: THREE.DoubleSide});
  const signBoard = (parent: THREE.Object3D, text: string, x: number, y: number, z: number, w: number, h: number, o: Parameters<typeof P.sign>[1] = {}) => {
    const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g);
    e.add(e.tbox(w + 0.12, h + 0.12, 0.1, 1), M.dark, 0, 0, 0, g);
    const face = e.add(new THREE.PlaneGeometry(w, h), e.toon({map: P.tex(P.sign(text, {w: Math.round(512 * w / h * 0.5) * 2 || 512, h: 256, ...o}))}), 0, 0, 0.06, g, false);
    face.userData.ndSkip = false; return g;
  };
  const floor = (cx: number, cz: number, w: number, d: number, mat: THREE.Material, y = 0) => { const m = e.add(new THREE.PlaneGeometry(w, d), mat, cx, y, cz, S, false); m.rotation.x = -Math.PI / 2; return m; };

  // =============================== FIELD (night) ===============================
  floor(0, -20, 400, 200, M.grass, -0.02);
  floor(0, 3.2, 400, 3.4, M.road, 0.012);                                         // the dirt road, along x
  floor(-3, -1, 34, 14, M.dirt, 0.006);                                             // trodden battery ground
  for (let i = 0; i < 5; i++) { const h = e.add(new THREE.ConeGeometry(34 + i * 10, 9 + i * 3, 7), T(['#243a4a', '#1f3344', '#2a4352', '#1c2f40', '#26404f'][i]), -60 + i * 38, 4, -120 - i * 12, S, false); h.scale.set(1, 0.5, 0.4); }
  // trees
  for (let i = 0; i < 16; i++) {
    const x = -48 + i * 6.4 + (i % 3) * 1.4, z = -12 - (i % 4) * 5, h = 3.5 + (i % 5) * 0.8;
    e.add(new THREE.CylinderGeometry(0.18, 0.26, h * 0.5, 7), M.post, x, h * 0.25, z, S);
    e.add(new THREE.ConeGeometry(1.5, h, 8), T(['#2d4a36', '#355a3d', '#27432f'][i % 3]), x, h * 0.75, z, S);
    e.add(new THREE.ConeGeometry(1.1, h * 0.7, 8), T('#3a6a45'), x, h * 1.05, z, S);
  }
  // town far behind (lit windows) + moon + stars
  const winMat = e.texMat(windowsTex(), 1, 2);
  const windows: THREE.Mesh[] = [];
  for (let i = 0; i < 14; i++) { const w = 4 + (i % 4) * 1.4, h = 3 + (i % 5) * 1.8; windows.push(e.add(e.tbox(w, h, 4, 3), winMat, -34 + i * 5.4, h / 2, -88 - (i % 3) * 5, S, false)); }
  e.add(e.tbox(1.2, 11, 1.2, 1), T('#9aa6ae'), 21, 5.5, -86, S, false);
  e.add(new THREE.ConeGeometry(2.6, 3.4, 4), T('#6e4a5e'), 21, 12.6, -86, S, false);
  const moon = new THREE.Mesh(new THREE.SphereGeometry(16, 20, 14), basic('#f6f0d6')); moon.position.set(-95, 120, -300); moon.userData.ndSkip = true; S.add(moon);
  const stars: THREE.Mesh[] = [];
  { const r = P.rng(31); for (let i = 0; i < 150; i++) { const a = r() * Math.PI * 2, el = 0.15 + r() * 1.3, d = 420; const s = new THREE.Mesh(new THREE.OctahedronGeometry(0.9 + r() * 1.3, 0), basic(r() < 0.2 ? '#ffe9b0' : '#ffffff'));
    s.position.set(Math.cos(a) * Math.cos(el) * d, Math.sin(el) * d, Math.sin(a) * Math.cos(el) * d - 60); s.userData.ndSkip = true; S.add(s); stars.push(s); } }
  e.addClouds(10, 41, [600, 900], [150, 260]);
  // searchlight beams from the town
  const searchlights: THREE.Mesh[] = [];
  for (let i = 0; i < 3; i++) {
    const b = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 6.5, 140, 14, 1, true), basic('#fff6c8', 0.13, {side: THREE.DoubleSide, depthWrite: false}));
    b.userData.ndSkip = true; b.position.set(-20 + i * 22, 70, -86); S.add(b); searchlights.push(b);
    e.add(new THREE.CylinderGeometry(1.1, 1.5, 1.2, 10), T('#4a4856'), -20 + i * 22, 0.6, -86, S, false);
  }
  // the glowing road in the sky
  const roadTube = new THREE.Mesh(new THREE.TubeGeometry(ROAD, 220, 0.34, 8, false), basic('#fff6c8')); roadTube.userData.ndSkip = true; S.add(roadTube);
  const roadGlow = new THREE.Mesh(new THREE.TubeGeometry(ROAD, 220, 1.6, 10, false), basic('#ffe9a0', 0.2, {depthWrite: false})); roadGlow.userData.ndSkip = true; S.add(roadGlow);
  for (let i = 0; i < 40; i++) { const p = ROAD.getPointAt(i / 39); const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.7, 0), basic('#fffbe0')); m.position.copy(p); m.userData.ndSkip = true; S.add(m); }   // road studs
  // hay bales
  for (const [x, z, ry] of [[-13, -1, 0.3], [-14.4, -1.6, -0.2], [-13.6, 0.5, 0.1], [11, -4, 0.5], [12.4, -3.2, 0.2], [6.6, -7, -0.3], [-4, -7.5, 0.4], [14, 1, 0.2]] as [number, number, number][]) {
    const b = e.add(new THREE.CylinderGeometry(0.62, 0.62, 1.15, 16), M.hay, x, 0.62, z, S); b.rotation.set(0, ry, Math.PI / 2);
    for (const dx of [-0.25, 0.25]) { const rb = e.add(new THREE.CylinderGeometry(0.635, 0.635, 0.05, 16), M.dark, x, 0.62, z, S, false); rb.rotation.set(0, ry, Math.PI / 2); rb.translateY(dx * 2); }
  }
  // barrels, fence, tyres
  for (const [x, z] of [[7.5, -1.5], [8.2, -1.2], [-10.5, 1.8]]) e.add(new THREE.CylinderGeometry(0.34, 0.34, 0.9, 12), T('#3f6f52'), x, 0.45, z, S);
  for (let i = 0; i < 12; i++) { e.add(new THREE.BoxGeometry(0.14, 1.3, 0.14), M.post, -16 + i * 2.8, 0.65, -9.5, S); if (i) e.add(new THREE.BoxGeometry(2.8, 0.08, 0.06), M.post, -16 + i * 2.8 - 1.4, 1.0, -9.5, S, false); }
  // camouflage net over the launcher rails
  const net = e.add(new THREE.PlaneGeometry(10, 6, 14, 8), e.toon({map: P.tex(camoTex()), side: THREE.DoubleSide, alphaTest: 0.5}), LAUNCH_R0[0], 3.4, -3.6, S, true);
  net.rotation.x = -Math.PI / 2 + 0.12;
  for (const [dx, dz] of [[-4.6, -2.8], [4.6, -2.8], [-4.6, 2.8], [4.6, 2.8]]) e.add(new THREE.CylinderGeometry(0.07, 0.07, 3.5, 6), M.post, LAUNCH_R0[0] + dx, 1.75, -3.6 + dz * 0.85, S);
  // rails
  for (const dz of [-0.55, 0.55]) e.add(e.tbox(7, 0.12, 0.14, 1), M.rust, LAUNCH_R0[0], 0.06, LAUNCH_R0[2] + dz, S);
  for (let i = 0; i < 9; i++) e.add(e.tbox(0.18, 0.08, 1.5, 1), M.post, LAUNCH_R0[0] - 3.2 + i * 0.8, 0.03, LAUNCH_R0[2], S, false);
  // ----- the old missile launcher (a builder, used in the field and in the yard) -----
  const makeLauncher = (rusty: boolean) => {
    const g = new THREE.Group(); S.add(g);
    const mat = rusty ? M.rust : M.olive, mat2 = rusty ? M.rust2 : M.olive2;
    e.add(e.tbox(2.8, 0.34, 1.7, 1), mat2, 0, 0.36, 0, g);
    for (const x of [-1.0, 1.0]) for (const z of [-0.65, 0.65]) e.add(new THREE.CylinderGeometry(0.2, 0.2, 0.22, 12), M.dark, x, 0.2, z, g).rotation.x = Math.PI / 2;
    e.add(e.tbox(1.2, 0.8, 1.2, 1), mat, -0.5, 0.95, 0, g);
    const boom = new THREE.Group(); boom.position.set(-0.3, 1.35, 0); boom.rotation.z = 0.62; g.add(boom);
    e.add(e.tbox(3.8, 0.16, 1.3, 1), mat, 1.4, 0, 0, boom);
    for (const z of [-0.6, 0.6]) e.add(e.tbox(3.8, 0.1, 0.1, 1), M.metal, 1.4, 0.12, z, boom);
    const missiles: THREE.Group[] = [];
    for (const z of [-0.32, 0.32]) {
      const m = new THREE.Group(); m.position.set(1.5, 0.32, z); boom.add(m); missiles.push(m);
      e.add(new THREE.CapsuleGeometry(0.15, 2.3, 4, 10), T('#e8e4d8'), 0, 0, 0, m).rotation.z = Math.PI / 2;
      e.add(new THREE.ConeGeometry(0.15, 0.4, 10), T('#5f6b3a'), 1.5, 0, 0, m, false).rotation.z = -Math.PI / 2;
      for (const a of [0, 1.57, 3.14, 4.71]) { const fin = e.add(new THREE.BoxGeometry(0.4, 0.04, 0.3), T('#5f6b3a'), -1.0, 0, 0, m, false); fin.rotation.x = a; fin.translateZ(0.2); }
    }
    return {g, boom, missiles};
  };
  const LA = makeLauncher(true); LA.g.position.set(...LAUNCH_R0);
  const LY = makeLauncher(true); LY.g.position.set(YARD_X - 5, 0, -2.6);
  // ----- a long-wave radar dish (a builder, used in the field and in the yard) -----
  const makeDish = (yardy: boolean, pos: V3, k: number) => {
    const root = new THREE.Group(); root.position.set(...pos); S.add(root);
    const body = e.add(e.tbox(5.6, 1.0, 2.2, 1), yardy ? M.rust2 : M.olive, 0, 1.0, 0, root);
    for (const x of [-2, 2]) for (const z of [-0.8, 0.8]) e.add(new THREE.CylinderGeometry(0.3, 0.3, 0.26, 14), M.dark, x, 0.3, z, root).rotation.x = Math.PI / 2;
    e.add(e.tbox(5.4, 0.12, 0.12, 1), M.metal, 0, 0.45, 1.0, root);
    e.add(new THREE.CylinderGeometry(0.2, 0.28, 2.4 * k, 10), M.metal, 0, 1.5 + 1.2 * k, 0.9, root);
    e.add(e.tbox(0.7 * k, 0.5 * k, 0.5, 1), M.dark, 0, 2.7 * k + 0.6, 0.9, root);
    const yaw = new THREE.Group(); yaw.position.set(0, 3.15 * k + 0.9, 1.0); root.add(yaw);
    const rim = DISH_R * k, Rs = rim / Math.sin(0.9);
    const cap = e.add(new THREE.SphereGeometry(Rs, 28, 10, 0, Math.PI * 2, 0, 0.9), e.toon({map: P.tex(latticeTex(yardy ? '#b4764a' : '#b8c4cc'), 2, 2), side: THREE.DoubleSide, alphaTest: 0.5}), 0, 0, 0, yaw);
    cap.rotation.x = Math.PI / 2; cap.position.z = -Rs * 0.62;
    const rimRing = e.add(new THREE.TorusGeometry(rim, 0.07, 6, 28), yardy ? M.rust : M.metal, 0, 0, 0, yaw, false); rimRing.position.z = -Rs * 0.62 + Rs * Math.cos(0.9);
    e.add(new THREE.CylinderGeometry(0.1, 0.1, 1.5 * k, 8), M.metal, 0, 0, 0.5 * k, yaw, false).rotation.x = Math.PI / 2;
    e.add(new THREE.SphereGeometry(0.2, 10, 8), T('#d8dde2'), 0, 0, 1.3 * k, yaw, false);
    for (const a of [0.8, 2.4, 3.9, 5.5]) { const s = e.add(new THREE.CylinderGeometry(0.03, 0.03, rim * 1.2, 5), M.metal, Math.cos(a) * rim * 0.45, Math.sin(a) * rim * 0.45, 0.35 * k, yaw, false); s.lookAt(new THREE.Vector3(0, 0, 1.3 * k)); s.rotateX(Math.PI / 2); }
    void body; return {root, yaw};
  };
  const DF = makeDish(false, DISH_P, 1);
  signBoard(DF.root, 'BATTERY 3', 0, 1.15, 1.17, 2.6, 0.62, {bg: '#f2e6c0', fg: '#2a2f1c', border: '#2a2f1c'});
  const DYD = makeDish(true, YD(3.2, 0, -2.6), 0.85);
  // MUSEUM PIECE? tag hanging off the yard dish (a card on a string)
  const dishTag = new THREE.Group(); dishTag.position.set(1.7, 1.55, 1.25); DYD.root.add(dishTag);
  e.wire([0, 0.3, 0], [0, 0.0, 0], 0, 0.012, M.dark, dishTag);
  signBoard(dishTag, 'MUSEUM PIECE?', 0, -0.32, 0, 1.3, 0.52, {bg: '#f4e3b5', fg: '#2f3a20', border: '#6a4a2e'});
  // the same tag, hung on the field dish for the ironic last frame
  const fieldTag = new THREE.Group(); fieldTag.position.set(1.9, 1.5, 1.25); DF.root.add(fieldTag);
  e.wire([0, 0.3, 0], [0, 0, 0], 0, 0.012, M.dark, fieldTag);
  signBoard(fieldTag, 'MUSEUM PIECE?', 0, -0.32, 0, 1.3, 0.52, {bg: '#f4e3b5', fg: '#2f3a20', border: '#6a4a2e'});
  // ----- console with a green radar screen (field) -----
  const mkCrt = () => { const [c, g] = P.canvas(256, 256); const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; return {g, tex}; };
  const crt = mkCrt(), crtYard = mkCrt();
  const consoleG = new THREE.Group(); consoleG.position.set(...CONSOLE); S.add(consoleG);
  e.add(e.tbox(1.9, 1.15, 0.9, 1), M.olive2, 0, 0.58, 0, consoleG);
  e.add(e.tbox(1.7, 0.7, 0.2, 1), M.dark, 0, 1.5, -0.1, consoleG);
  e.add(new THREE.PlaneGeometry(1.3, 0.95), new THREE.MeshBasicMaterial({map: crt.tex, fog: false}), 0, 1.5, 0.02, consoleG, false);
  for (let i = 0; i < 6; i++) e.add(new THREE.CylinderGeometry(0.06, 0.06, 0.06, 8), T(i % 2 ? '#e9b44c' : '#c8d0d8'), -0.7 + i * 0.28, 1.0, 0.46, consoleG, false).rotation.x = Math.PI / 2;
  const sweep = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 0.1), basic('#000000', 0)); sweep.visible = false; S.add(sweep);
  const ping = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), basic('#9cff9c')); ping.visible = false; ping.userData.ndSkip = true; S.add(ping);
  // ----- the map table (field, under a lantern) -----
  const mapG = new THREE.Group(); mapG.position.set(...MAPT); S.add(mapG);
  e.add(e.tbox(1.9, 0.1, 1.3, 1), M.wood, 0, 0.95, 0, mapG);
  for (const [x, z] of [[-0.85, -0.55], [0.85, -0.55], [-0.85, 0.55], [0.85, 0.55]]) e.add(new THREE.BoxGeometry(0.1, 0.95, 0.1), M.post, x, 0.47, z, mapG);
  e.add(new THREE.PlaneGeometry(1.7, 1.15), e.toon({map: P.tex(mapTex()), side: THREE.DoubleSide}), 0, 1.012, 0, mapG, false).rotation.x = -Math.PI / 2;
  const pencil = e.add(new THREE.BoxGeometry(1, 0.012, 0.03), T('#3a3a44'), 0, 1.02, 0, mapG, false); pencil.visible = false;
  const pins: THREE.Mesh[] = [];
  for (let i = 0; i < 14; i++) { const pm = e.add(new THREE.ConeGeometry(0.035, 0.13, 8), T(['#3a8fd8', '#f2c23a', '#3fae6a', '#b45fd8'][i % 4]), 0, 1.09, 0, mapG, false); pm.rotation.x = Math.PI; pm.visible = false; pins.push(pm); }
  e.add(new THREE.CylinderGeometry(0.09, 0.09, 0.22, 10), T('#ffd38a', {emissive: '#ffb04a', emissiveIntensity: 1.2}), 0.62, 1.1, -0.35, mapG, false);   // a lantern lamp on the table
  mapG.userData.lantern = true;
  // ----- the road sign: NEW FIELD -----
  const sg = new THREE.Group(); sg.position.set(...SIGN_NF); S.add(sg);
  e.add(new THREE.BoxGeometry(0.14, 2.1, 0.14), M.post, -0.8, 1.05, 0, sg); e.add(new THREE.BoxGeometry(0.14, 2.1, 0.14), M.post, 0.8, 1.05, 0, sg);
  signBoard(sg, 'NEW FIELD', 0, 1.6, 0.1, 1.9, 0.7, {bg: '#e9dcb0', fg: '#3a2a18', border: '#6a4a2e'});
  e.add(new THREE.ConeGeometry(0.28, 0.5, 3), T('#e9dcb0'), 1.25, 1.6, 0.05, sg, false).rotation.z = -Math.PI / 2;
  // ----- the hook board: SAME ROAD. SHOT DOWN. -----
  const hook = new THREE.Group(); hook.position.set(...BILL); S.add(hook);
  e.add(new THREE.BoxGeometry(0.16, 1.6, 0.16), M.post, -1.45, 0.8, 0, hook); e.add(new THREE.BoxGeometry(0.16, 1.6, 0.16), M.post, 1.45, 0.8, 0, hook);
  { const [c, g] = P.canvas(768, 320);
    g.fillStyle = '#f2e6c0'; g.fillRect(0, 0, 768, 320); g.strokeStyle = '#2a2f1c'; g.lineWidth = 16; g.strokeRect(14, 14, 740, 292);
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#2a2f1c'; g.font = '128px "Lilita One"'; g.fillText('SAME ROAD.', 384, 100);
    g.fillStyle = '#b3261e'; g.font = '128px "Lilita One"'; g.fillText('SHOT DOWN.', 384, 224);
    e.add(e.tbox(3.2, 1.4, 0.12, 1), M.dark, 0, 1.55, 0, hook);
    e.add(new THREE.PlaneGeometry(3.1, 1.3), e.toon({map: P.tex(c)}), 0, 1.55, 0.07, hook, false); }
  // ----- the flat black jet (a faceted wedge, nose +z) -----
  const jet = new THREE.Group(); jet.visible = false; S.add(jet);
  { const v = {N: [0, 0, 3.2], Lw: [-3.2, 0, -1.4], Rw: [3.2, 0, -1.4], Lb: [-1.3, 0, -2.5], Rb: [1.3, 0, -2.5], U: [0, 0.7, -0.6], D: [0, -0.4, -0.6], Tl: [0, 0.15, -2.8]};
    const tris = [['N', 'Lw', 'U'], ['N', 'U', 'Rw'], ['Lw', 'Lb', 'U'], ['Rw', 'U', 'Rb'], ['Lb', 'Tl', 'U'], ['Tl', 'Rb', 'U'], ['N', 'D', 'Lw'], ['N', 'Rw', 'D'], ['Lw', 'D', 'Lb'], ['Rw', 'Rb', 'D'], ['Lb', 'D', 'Tl'], ['Tl', 'D', 'Rb']] as const;
    const pos: number[] = []; for (const t of tris) for (const k of t) pos.push(...(v as Record<string, number[]>)[k]);
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.computeVertexNormals();
    const body = e.add(geo, e.toon({color: '#3a3f55', side: THREE.DoubleSide}), 0, 0, 0, jet);
    void body;
    e.add(new THREE.SphereGeometry(0.34, 10, 8), T('#7fb4d8', {emissive: '#2a5a88', emissiveIntensity: 0.5}), 0, 0.5, 0.9, jet, false); }
  // ----- yard (day) -----
  floor(YARD_X, -10, 120, 60, M.gravel, -0.02);
  floor(YARD_X, 4, 120, 24, M.dirt, 0.006);
  for (let i = 0; i < 14; i++) { e.add(new THREE.BoxGeometry(0.16, 1.7, 0.1), M.wood, YARD_X - 18 + i * 2.2, 0.85, -9, S); }
  e.add(e.tbox(31, 0.12, 0.08, 1), M.wood, YARD_X - 3.2, 1.45, -8.95, S); e.add(e.tbox(31, 0.12, 0.08, 1), M.wood, YARD_X - 3.2, 0.5, -8.95, S);
  for (const [x, z, k] of [[-12, -7, 1], [-8.5, -7.4, 1.2], [8, -6.8, 1]] as [number, number, number][]) {
    e.add(e.tbox(5.4 * k, 2.3, 2.3, 1), M.rust, YARD_X + x, 1.4, z, S);
    e.add(e.tbox(5.6 * k, 0.2, 2.5, 1), M.rust2, YARD_X + x, 2.62, z, S);
    for (const dx of [-1.8, 1.8]) e.add(new THREE.CylinderGeometry(0.34, 0.34, 0.3, 12), M.dark, YARD_X + x + dx * k, 0.34, z + 1.2, S, false).rotation.x = Math.PI / 2;
  }
  // command trailer with an open door: a green screen and a pencil-marked map inside
  const cmd = new THREE.Group(); cmd.position.set(YARD_X + 7.4, 0, -4.2); S.add(cmd);
  e.add(e.tbox(5.2, 2.6, 0.2, 1), M.olive, 0, 1.6, -1.1, cmd); e.add(e.tbox(5.2, 0.2, 2.4, 1), M.olive2, 0, 2.95, 0, cmd); e.add(e.tbox(5.2, 0.3, 2.4, 1), M.olive2, 0, 0.5, 0, cmd);
  for (const x of [-2.5, 2.5]) e.add(e.tbox(0.2, 2.6, 2.4, 1), M.olive, x, 1.8, 0, cmd);
  e.add(e.tbox(1.5, 2.1, 0.12, 1), M.dark, 0.6, 1.65, 1.22, cmd);                           // open door frame (dark)
  e.add(new THREE.PlaneGeometry(1.2, 0.9), new THREE.MeshBasicMaterial({map: crtYard.tex, fog: false}), 0.0, 1.8, -0.98, cmd, false);
  e.add(new THREE.PlaneGeometry(1.3, 1.0), e.toon({map: P.tex(mapTex())}), -1.5, 1.8, -0.98, cmd, false);
  for (let i = 0; i < 4; i++) e.add(new THREE.BoxGeometry(0.1, 1.5, 0.1), M.metal, 1.9 + i * 0.0, 1.0, 1.2 - i * 0.01, cmd, false).visible = false;
  signBoard(cmd, 'COMMAND', -1.3, 2.55, 1.22, 1.9, 0.42, {bg: '#e9dcb0', fg: '#3a2a18', border: '#6a4a2e'});
  const yp = new THREE.Group(); yp.position.set(YARD_X - 1.6, 0, -8.5); S.add(yp);
  const poster = new THREE.Group(); poster.position.set(0, 1.9, 0.12); yp.add(poster);
  { const [c, g] = P.canvas(384, 512);
    g.fillStyle = '#e3d6b0'; g.fillRect(0, 0, 384, 512); g.strokeStyle = '#4a3a2a'; g.lineWidth = 10; g.strokeRect(8, 8, 368, 496);
    g.fillStyle = '#2b3140'; g.beginPath(); g.moveTo(192, 120); g.lineTo(330, 300); g.lineTo(250, 340); g.lineTo(192, 310); g.lineTo(134, 340); g.lineTo(54, 300); g.closePath(); g.fill();
    g.fillStyle = '#4a3a2a'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '58px "Lilita One"'; g.fillText('STEALTH ONLY', 192, 410); g.font = '30px "Lilita One"'; g.fillText('RADAR CANNOT SEE', 192, 462);
    for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(120,90,50,${0.04 + (i % 3) * 0.03})`; g.fillRect((i * 53) % 384, (i * 97) % 512, 30, 6); }
    e.add(e.tbox(1.3, 1.7, 0.06, 1), M.dark, 0, 0, 0, poster); e.add(new THREE.PlaneGeometry(1.2, 1.6), e.toon({map: P.tex(c)}), 0, 0, 0.04, poster, false); }
  e.add(e.tbox(1.7, 2.8, 0.12, 1), M.wood, -1.6 + YARD_X, 1.5, -8.6, S).visible = false;
  // crates, flags, barrels
  for (const [x, z, k] of [[-1, -5, 1], [-0.1, -5.2, 0.8], [0.6, -4.9, 1.1], [-9, -3.5, 1], [-9.9, -3.2, 0.9], [11, -2, 1]] as [number, number, number][]) e.add(e.tbox(0.95 * k, 0.8 * k, 0.9 * k, 1), M.olive2, YARD_X + x, 0.4 * k, z, S);
  const flags: THREE.Mesh[] = [];
  for (const x of [-14, 13]) {
    e.add(new THREE.CylinderGeometry(0.06, 0.07, 6.5, 8), M.metal, YARD_X + x, 3.25, -3, S);
    const fl = e.add(new THREE.PlaneGeometry(2.2, 1.3, 12, 6), e.toon({map: P.tex(P.sign(x < 0 ? '★' : '✦', {w: 256, h: 160, bg: x < 0 ? '#2f5fb0' : '#e9b44c', fg: '#ffffff', border: '#f4ecd8', aged: false})), side: THREE.DoubleSide}), YARD_X + x + 1.15, 5.9, -3, S, true);
    fl.userData.base = (fl.geometry.attributes.position.array as Float32Array).slice(); flags.push(fl);
  }
  // the yard's own map table with pins (day, L4-L5)
  const pinsYard: THREE.Mesh[] = [];
  { const g = new THREE.Group(); g.position.set(YARD_X + 0.4, 0, 0.4); S.add(g);
    e.add(e.tbox(1.7, 0.1, 1.2, 1), M.wood, 0, 0.95, 0, g);
    for (const [x, z] of [[-0.75, -0.5], [0.75, -0.5], [-0.75, 0.5], [0.75, 0.5]]) e.add(new THREE.BoxGeometry(0.1, 0.95, 0.1), M.post, x, 0.47, z, g);
    e.add(new THREE.PlaneGeometry(1.5, 1.05), e.toon({map: P.tex(mapTex())}), 0, 1.012, 0, g, false).rotation.x = -Math.PI / 2;
    pinsYard.push(e.add(new THREE.SphereGeometry(0.05, 8, 6), T('#f2c23a'), 0.2, 1.05, 0.1, g, false)); }
  const yardPeople: THREE.Group[] = [];
  // ======================== FLAT (interior, x = +300) ========================
  const fm = e.texMat(P.planks(14), 6, 2), fw = e.texMat((() => { const [c, g] = P.canvas(256, 256); g.fillStyle = '#e8d2a8'; g.fillRect(0, 0, 256, 256); for (let x = 0; x < 256; x += 32) { g.fillStyle = 'rgba(190,120,80,.25)'; g.fillRect(x, 0, 14, 256); } for (let i = 0; i < 40; i++) { g.fillStyle = 'rgba(120,90,60,.08)'; g.fillRect((i * 71) % 256, (i * 37) % 256, 30, 20); } return c; })(), 4, 1);
  const flat = new THREE.Group(); flat.position.set(FLAT_X, 0, 0); S.add(flat);
  e.add(e.tbox(12, 0.2, 8, 3), fm, 0, -0.1, 0, flat, false);
  e.add(e.tbox(12, 3.2, 0.2, 3), fw, 0, 1.6, -3.9, flat, false);
  e.add(e.tbox(0.2, 3.2, 8, 3), fw, -6, 1.6, 0, flat, false); e.add(e.tbox(0.2, 3.2, 8, 3), fw, 6, 1.6, 0, flat, false);
  e.add(e.tbox(12, 0.2, 8, 3), T('#d8cdb8'), 0, 3.2, 0, flat, false);
  e.add(e.tbox(12, 0.14, 0.1, 1), M.post, 0, 0.08, -3.8, flat, false);
  // the thin partition wall (x = 0): paper-thin, with rattling frames on the hallway side
  e.add(e.tbox(0.12, 3.1, 7.8, 3), fw, 0, 1.55, 0, flat, true);
  e.add(e.tbox(0.18, 0.16, 7.8, 1), M.post, 0, 0.08, 0, flat, false);
  const photoCols = ['#8fb6ee', '#f2c23a', '#e9a0b8', '#9be36a', '#b89cff', '#ffb45a'];
  const photos: THREE.Group[] = [];
  for (let i = 0; i < 6; i++) {
    const p = new THREE.Group(); p.position.set(0.1, 1.5 + (i % 2) * 0.7, -2.7 + i * 1.05); flat.add(p); photos.push(p);
    e.add(e.tbox(0.06, 0.62, 0.5, 1), M.post, 0, 0, 0, p);
    const [c, g] = P.canvas(128, 160); g.fillStyle = photoCols[i]; g.fillRect(0, 0, 128, 160); g.fillStyle = '#4a4036'; g.beginPath(); g.arc(64, 70, 26, 0, 7); g.fill(); g.fillRect(34, 100, 60, 60);
    const ph = e.add(new THREE.PlaneGeometry(0.42, 0.52), e.toon({map: P.tex(c)}), 0.04, 0, 0, p, false); ph.rotation.y = Math.PI / 2;
  }
  // sofa, window, lamp, rug
  const sofa = new THREE.Group(); sofa.position.set(3.5, 0, -2.6); flat.add(sofa);
  e.add(e.tbox(2.6, 0.5, 1.0, 1), T('#c0623a'), 0, 0.3, 0, sofa); e.add(e.tbox(2.6, 0.9, 0.3, 1), T('#a84f2e'), 0, 0.8, -0.4, sofa);
  for (const x of [-1.3, 1.3]) e.add(e.tbox(0.3, 0.7, 1.0, 1), T('#a84f2e'), x, 0.5, 0, sofa);
  e.add(new THREE.PlaneGeometry(2.6, 1.9), T('#4a6fa8'), 3.5, 0.015, -1.2, flat, false).rotation.x = -Math.PI / 2;
  const win = e.add(e.tbox(1.6, 1.4, 0.1, 1), T('#ffd8a0', {emissive: '#e9a04a', emissiveIntensity: 0.8}), 3.5, 2.0, -3.78, flat, false); void win;
  e.add(new THREE.CylinderGeometry(0.04, 0.08, 1.7, 8), M.dark, 5.2, 0.85, -0.6, flat); e.add(new THREE.ConeGeometry(0.3, 0.4, 12, 1, true), T('#ffe2a0', {emissive: '#ffb84a', emissiveIntensity: 0.9, side: THREE.DoubleSide}), 5.2, 1.85, -0.6, flat, false);
  // the boombox (left of the wall)
  const boombox = new THREE.Group(); boombox.position.set(-2.1, 0.0, -1.2); flat.add(boombox);
  e.add(e.tbox(1.3, 0.1, 1.1, 1), M.wood, 0, 0.62, 0, boombox);
  for (const [x, z] of [[-0.55, -0.45], [0.55, -0.45], [-0.55, 0.45], [0.55, 0.45]]) e.add(new THREE.BoxGeometry(0.08, 0.6, 0.08), M.post, x, 0.3, z, boombox);
  const bb = new THREE.Group(); bb.position.set(0, 0.95, 0); boombox.add(bb);
  e.add(e.tbox(1.1, 0.55, 0.38, 1), T('#3a3d4a'), 0, 0, 0, bb);
  e.add(new THREE.TorusGeometry(0.36, 0.035, 6, 14, Math.PI), T('#c8d0d8'), 0, 0.27, 0, bb);
  const boomboxCones: THREE.Mesh[] = [];
  for (const x of [-0.3, 0.3]) {
    e.add(new THREE.CylinderGeometry(0.2, 0.2, 0.04, 20), T('#c8ccd4'), x, 0, 0.2, bb, false).rotation.x = Math.PI / 2;
    const cone = e.add(new THREE.SphereGeometry(0.13, 14, 10), T('#2a2c36'), x, 0, 0.23, bb, false); cone.scale.z = 0.5; boomboxCones.push(cone);
  }
  e.add(new THREE.BoxGeometry(0.34, 0.11, 0.04), T('#e9b44c'), 0, 0.14, 0.2, bb, false);
  // ======================== FX pools ========================
  const waves: THREE.Mesh[] = [];
  for (let i = 0; i < 42; i++) { const w = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.45, 3, 8), basic(i % 3 ? '#7fe0f0' : '#ffffff')); w.userData.ndSkip = true; w.visible = false; S.add(w); waves.push(w); }
  const notes: THREE.Group[] = [];
  const noteCols = ['#b89cff', '#7fe0d0', '#ffb45a', '#9be36a'];
  for (let i = 0; i < 16; i++) {
    const g = new THREE.Group(); const mat = T(noteCols[i % 4], {emissive: noteCols[i % 4], emissiveIntensity: 0.3});
    const head = e.add(new THREE.SphereGeometry(0.1, 12, 10), mat, 0, 0, 0, g, false); head.scale.set(1.3, 0.92, 0.7);
    e.add(new THREE.CylinderGeometry(0.022, 0.022, 0.36, 8), mat, 0.11, 0.18, 0, g, false);
    e.add(new THREE.BoxGeometry(0.16, 0.06, 0.04), mat, 0.18, 0.32, 0, g, false).rotation.z = -0.75;
    g.visible = false; S.add(g); notes.push(g);
  }
  const smoke: THREE.Mesh[] = [];
  for (let i = 0; i < 70; i++) { const m = e.add(new THREE.SphereGeometry(0.4, 10, 8), new THREE.MeshToonMaterial({gradientMap: e.grad, color: '#d8d8e0', transparent: true, opacity: 0.8}), 0, -50, 0, S, false); m.visible = false; smoke.push(m); }
  const flames: THREE.Mesh[] = [];
  for (let i = 0; i < 26; i++) { const m = e.add(new THREE.SphereGeometry(0.35, 8, 6), T(i % 2 ? '#ffb02e' : '#ff7a1c', {emissive: i % 2 ? '#ffb02e' : '#ff7a1c', emissiveIntensity: 0.9}), 0, -50, 0, S, false); m.visible = false; flames.push(m); }
  const blast = new THREE.Group(); blast.visible = false; S.add(blast);
  for (let i = 0; i < 10; i++) { const m = e.add(new THREE.SphereGeometry(1, 10, 8), T(['#fff2a0', '#ffb02e', '#ff7a1c'][i % 3], {emissive: ['#fff2a0', '#ffb02e', '#ff7a1c'][i % 3], emissiveIntensity: 1}), 0, 0, 0, blast, false); m.position.set(Math.cos(i * 2.1) * 0.9, Math.sin(i * 1.7) * 0.7, Math.sin(i * 2.9) * 0.6); m.scale.setScalar(0.7 + (i % 3) * 0.3); }
  const fireflies: THREE.Mesh[] = [];
  { const r = P.rng(88); for (let i = 0; i < 18; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 5), basic('#f6ff9a')); m.userData.ndSkip = true; m.userData.base = new THREE.Vector3((r() - 0.5) * 16, 0.4 + r() * 1.5, -5 + r() * 12); S.add(m); fireflies.push(m); } }
  const dust: THREE.Mesh[] = [];
  { const r = P.rng(99); for (let i = 0; i < 16; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 5), new THREE.MeshBasicMaterial({color: '#cdbb94', transparent: true, opacity: 0.5, fog: false})); m.userData.ndSkip = true; m.userData.base = new THREE.Vector3((r() - 0.5) * 14, 0.3 + r() * 2.2, -4 + r() * 10); S.add(m); dust.push(m); } }
  const clouds: THREE.Mesh[] = [];
  for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(22, 12), new THREE.MeshBasicMaterial({color: '#05081a', transparent: true, opacity: 0.22, depthWrite: false, fog: false})); m.rotation.x = -Math.PI / 2; m.position.set(-30 + i * 22, 0.04, -4 + (i % 2) * 6); m.userData.ndSkip = true; S.add(m); clouds.push(m); }
  // parachute
  const chute = new THREE.Group(); chute.visible = false; S.add(chute);
  { const cp = e.add(new THREE.SphereGeometry(2.1, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), e.toon({map: P.tex((() => { const [c, g] = P.canvas(256, 64); for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#f4ecd8' : '#f08a24'; g.fillRect(i * 32, 0, 32, 64); } return c; })()), side: THREE.DoubleSide}), 0, 3.2, 0, chute); cp.scale.y = 0.75;
    for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; const l = e.add(new THREE.CylinderGeometry(0.012, 0.012, 3.3, 4), M.dark, Math.cos(a) * 1.05, 1.6, Math.sin(a) * 1.05, chute, false); l.lookAt(0, 3.2, 0); l.rotateX(Math.PI / 2); l.position.set(Math.cos(a) * 1.0, 1.62, Math.sin(a) * 1.0); l.rotation.set(Math.sin(a) * 0.28, 0, -Math.cos(a) * 0.28); } }
  // binoculars + notebook (held in 3D at the hand)
  const binos = new THREE.Group(); binos.visible = false; S.add(binos);
  for (const x of [-0.09, 0.09]) e.add(new THREE.CylinderGeometry(0.07, 0.08, 0.3, 10), T('#2f3138'), x, 0, 0, binos, false).rotation.x = Math.PI / 2;
  const notebook = new THREE.Group(); notebook.visible = false; S.add(notebook);
  e.add(e.tbox(0.34, 0.46, 0.05, 1), T('#e9dcb0'), 0, 0, 0, notebook, false); e.add(new THREE.BoxGeometry(0.02, 0.46, 0.06), T('#3a2a18'), -0.17, 0, 0, notebook, false);
  // the ONE red ring (Errata accent), rebuilt as it draws
  const ring = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({color: ACCENT, depthTest: false, depthWrite: false, transparent: true, fog: false, side: THREE.DoubleSide}));
  ring.renderOrder = 50; ring.frustumCulled = false; ring.userData.ndSkip = true; ring.visible = false; S.add(ring);
  // foreground wipes (a tarp, a map sheet, a crate lid, a rug): big 3D panels the story slides past the lens
  const wipes: THREE.Group[] = [];
  const wipeMats = [e.toon({map: P.tex(camoTex()), side: THREE.DoubleSide, color: '#8a9a6a'}), e.toon({map: P.tex(mapTex()), side: THREE.DoubleSide}), M.wood, T('#7a4fc2', {side: THREE.DoubleSide})];
  wipeMats.forEach((mm, i) => {
    const g = new THREE.Group(); g.visible = false; S.add(g);
    const m = e.add(new THREE.PlaneGeometry(2.6, 5.2), i === 0 ? e.toon({color: '#5f6b3a', side: THREE.DoubleSide}) : mm, 0, 0, 0, g, false); m.userData.ndSkip = false;
    e.add(e.tbox(2.7, 0.12, 0.1, 1), M.post, 0, 2.6, 0, g, false); e.add(e.tbox(2.7, 0.12, 0.1, 1), M.post, 0, -2.6, 0, g, false);
    wipes.push(g);
  });
  // two flying rockets (the boom's missiles are hidden once these leave)
  const rockets: THREE.Group[] = [];
  for (let i = 0; i < 2; i++) {
    const m = new THREE.Group(); m.visible = false; S.add(m); rockets.push(m);
    e.add(new THREE.CapsuleGeometry(0.15, 2.3, 4, 10), T('#e8e4d8'), 0, 0, 0, m, false).rotation.z = Math.PI / 2;
    e.add(new THREE.ConeGeometry(0.15, 0.4, 10), T('#5f6b3a'), 1.5, 0, 0, m, false).rotation.z = -Math.PI / 2;
    e.add(new THREE.ConeGeometry(0.2, 1.1, 8), T('#ffb02e', {emissive: '#ff8a1c', emissiveIntensity: 1}), -1.7, 0, 0, m, false).rotation.z = Math.PI / 2;
  }
  // the big switch on the console (a lever in a box; NOT the accent red)
  const lever = new THREE.Group(); lever.position.set(1.15, 1.18, 0.0); consoleG.add(lever);
  e.add(e.tbox(0.34, 0.14, 0.3, 1), M.dark, 0, -0.02, 0.4, lever, false);
  const leverArm = new THREE.Group(); leverArm.position.set(0, 0.04, 0.4); lever.add(leverArm);
  e.add(new THREE.CylinderGeometry(0.035, 0.035, 0.42, 8), M.metal, 0, 0.21, 0, leverArm, false);
  e.add(new THREE.SphereGeometry(0.1, 12, 10), T('#d62f3a'), 0, 0.44, 0, leverArm, false);
  // a second STEALTH ONLY poster on two posts by the console (night field)
  const poster2 = new THREE.Group(); poster2.position.set(6.6, 1.55, -0.6); S.add(poster2);
  { const pc = poster.clone(); pc.position.set(0, 0, 0.05); pc.scale.setScalar(1.25); poster2.add(pc);
    e.add(new THREE.BoxGeometry(0.1, 2.0, 0.1), M.post, -0.9, -0.55, 0, poster2); e.add(new THREE.BoxGeometry(0.1, 2.0, 0.1), M.post, 0.9, -0.55, 0, poster2); }
  void signTex; void yardPeople;
  return {jet, roadGlow, searchlights, clouds, fireflies, dust, dishYaw: DF.yaw, dishYard: DYD.yaw, dishTag, launcher: LA.g, boom: LA.boom, missiles: LA.missiles, yardLauncher: LY.g,
    crt, crtYard, pins, pencil, pinsYard, net, flags, smoke, flames, blast, waves, notes, chute, photos, boomboxCones, boombox, ring, wipes, hookBill: hook, binos, notebook, poster,
    ping, yardPeople, sweep, stars, windows, rockets, lever: leverArm, poster2};
}
