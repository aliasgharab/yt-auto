// World for "darkradar": a farm field (day and night, the same ground), the cramped radar trailer interior (own area x=-300),
// a dusk dirt road with a convoy (x=+300) and a kid's room for the mirror analogy (x=-600).
// Every prop is real 3D with the ink outline; only the characters are 2D cards.
import * as THREE from 'three';
import {ToonEngine} from '../../toon/engine';
import * as P from '../../toon/paint';
import {V3} from '../../toon/motion';

export const ACCENT = '#FF2A2A';
export const CAB_X = -300, RD_X = 300, AN_X = -600;
export const CAB = (x: number, y: number, z: number): V3 => [CAB_X + x, y, z];
export const RD = (x: number, y: number, z: number): V3 => [RD_X + x, y, z];
export const AN = (x: number, y: number, z: number): V3 => [AN_X + x, y, z];
/** the radar screen in the cabin (centre) and its radius */
export const SCREEN: V3 = CAB(-0.6, 1.4, -2.0);
export const SCREEN_R = 0.62;
export const SWITCH: V3 = CAB(1.9, 1.25, -2.25);
/** the field: the radar trailer, its dish top, the launcher, the rusty rocket, the jet's parking spot in the sky */
export const FT: V3 = [4.5, 0, -2.5];
export const DISH_TOP: V3 = [4.5, 4.1, -2.0];
export const LAUNCH: V3 = [-5.2, 0, -2.6];
export const RUSTY: V3 = [-1.8, 0, -0.5];
export const JD: V3 = [8, 15, -12];
/** the analogy room */
export const MIRROR: V3 = AN(0, 0, 0.2);
export const TORCH: V3 = AN(-2.5, 0.95, 0.2);
export const KIDP: V3 = AN(0, 0, 2.6);

export type World = {
  crt: {g: CanvasRenderingContext2D; tex: THREE.CanvasTexture}; crt2: {g: CanvasRenderingContext2D; tex: THREE.CanvasTexture};
  truckPark: THREE.Group; cap: THREE.Group; clockMin: THREE.Group; clockHour: THREE.Group; cable: THREE.Group; lever: THREE.Group; switchSign: THREE.Mesh; swOff: THREE.Material; swOn: THREE.Material;
  headline: THREE.Group; tagCab: THREE.Group; tagField: THREE.Group; leds: THREE.Mesh[]; steam: THREE.Mesh[]; ring: THREE.Mesh;
  crows: THREE.Group[]; tarp: THREE.Group; rustyRocket: THREE.Group; truckMov: THREE.Group; stars: THREE.Mesh[]; moon: THREE.Mesh; glowPlane: THREE.Mesh; glowLight: THREE.PointLight;
  dishYaw: THREE.Group; bombs: THREE.Mesh[]; dust: THREE.Mesh[]; clouds: THREE.Mesh[]; grassTufts: THREE.Mesh[]; boomRails: THREE.Group;
  jet: THREE.Group; smoke: THREE.Mesh[]; flames: THREE.Mesh[]; blast: THREE.Group; rockets: THREE.Group[]; chute: THREE.Group; pingRings: THREE.Mesh[];
  thin: THREE.Mesh[]; fat: THREE.Mesh[]; echo: THREE.Mesh[]; antiMissile: THREE.Group;
  convoy: THREE.Group[]; birds: THREE.Group[]; roadDust: THREE.Mesh[]; calPage: THREE.Mesh; calFlip: THREE.Mesh; cal: {g: CanvasRenderingContext2D; tex: THREE.CanvasTexture}; boxes: THREE.Mesh[];
  mirror: THREE.Group; beams: THREE.Mesh[]; torchGlow: THREE.Mesh; flashes: THREE.Mesh[]; hay: THREE.Group[];
};

const hsl = (h: number, s: number, l: number, a = 1) => `hsla(${h},${s}%,${l}%,${a})`;
function dirtTex(seed: number, hue = 28, sat = 28, lig = 40) {
  const [c, g] = P.canvas(512, 512), r = P.rng(seed);
  g.fillStyle = hsl(hue, sat, lig); g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 260; i++) { g.fillStyle = hsl(hue + r() * 10 - 5, sat, lig - 8 + r() * 18, 0.35); g.beginPath(); g.ellipse(r() * 512, r() * 512, 3 + r() * 22, 2 + r() * 10, r() * 3, 0, 7); g.fill(); }
  for (let i = 0; i < 200; i++) { g.fillStyle = hsl(hue, sat - 8, lig + 14 + r() * 8, 0.6); g.fillRect(r() * 512, r() * 512, 2 + r() * 3, 2 + r() * 3); }
  return c;
}
function grassTex(seed: number, lig = 30) {
  const [c, g] = P.canvas(512, 512), r = P.rng(seed);
  g.fillStyle = hsl(100, 36, lig); g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 1000; i++) { g.strokeStyle = hsl(85 + r() * 40, 40, lig - 6 + r() * 20, 0.7); g.lineWidth = 2; const x = r() * 512, y = r() * 512; g.beginPath(); g.moveTo(x, y); g.lineTo(x + r() * 8 - 4, y - 8 - r() * 12); g.stroke(); }
  return c;
}
function rustTex(seed: number, base = 22) {
  const [c, g] = P.canvas(256, 256), r = P.rng(seed);
  g.fillStyle = hsl(base, 40, 38); g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 60; i++) { g.fillStyle = hsl(base - 8 + r() * 16, 50, 22 + r() * 26, 0.4); g.fillRect(r() * 256, r() * 256, 4 + r() * 40, 2 + r() * 8); }
  for (let y = 0; y < 256; y += 32) { g.fillStyle = 'rgba(30,18,10,.35)'; g.fillRect(0, y, 256, 3); }
  return c;
}
function tarpTex() {
  const [c, g] = P.canvas(256, 256), r = P.rng(7);
  g.fillStyle = '#5d7a3c'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 40; i++) { g.strokeStyle = `rgba(30,50,20,${0.2 + r() * 0.3})`; g.lineWidth = 3; g.beginPath(); const x = r() * 256, y = r() * 256; g.moveTo(x, y); g.lineTo(x + r() * 70 - 35, y + r() * 70 - 35); g.stroke(); }
  return c;
}
function latticeTex(col: string) {
  const [c, g] = P.canvas(256, 256);
  g.clearRect(0, 0, 256, 256); g.strokeStyle = col; g.lineWidth = 9;
  for (let i = 0; i <= 256; i += 32) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 256); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(256, i); g.stroke(); }
  return c;
}
function mapTex() {
  const [c, g] = P.canvas(384, 288), r = P.rng(9);
  g.fillStyle = '#e8d9ae'; g.fillRect(0, 0, 384, 288);
  for (let k = 0; k < 8; k++) { g.strokeStyle = hsl(30, 30, 55, 0.5); g.lineWidth = 2; g.beginPath(); const y0 = 24 + k * 34; g.moveTo(0, y0); for (let x = 0; x <= 384; x += 32) g.lineTo(x, y0 + Math.sin(x * 0.02 + k) * 12 + (r() - 0.5) * 6); g.stroke(); }
  g.strokeStyle = '#6d8fb0'; g.lineWidth = 7; g.beginPath(); g.moveTo(0, 220); g.bezierCurveTo(100, 170, 200, 250, 384, 160); g.stroke();
  g.fillStyle = '#4a4036'; g.font = '28px "Lilita One"'; g.fillText('SERBIA', 14, 36);
  return c;
}
function skyWindowTex() {
  const [c, g] = P.canvas(128, 128), gr = g.createLinearGradient(0, 0, 0, 128);
  gr.addColorStop(0, '#2a3a8a'); gr.addColorStop(1, '#f2a860'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  g.fillStyle = '#1f2a3a'; g.beginPath(); g.moveTo(0, 128); g.lineTo(0, 100); g.lineTo(30, 90); g.lineTo(60, 104); g.lineTo(100, 88); g.lineTo(128, 100); g.lineTo(128, 128); g.fill();
  return c;
}

export function buildWorld(e: ToonEngine): World {
  const T = (c: string, extra: THREE.MeshToonMaterialParameters = {}) => e.toon({color: c, ...extra});
  const S = e.scene;
  const basic = (c: string, o = 1, extra: THREE.MeshBasicMaterialParameters = {}) => new THREE.MeshBasicMaterial({color: c, transparent: o < 1, opacity: o, fog: false, ...extra});
  const M = {
    dirt: e.texMat(dirtTex(1), 40, 40), grass: e.texMat(grassTex(2), 26, 26), grass2: e.texMat(grassTex(12, 36), 18, 18), track: e.texMat(dirtTex(3, 30, 26, 52), 14, 1),
    rust: e.texMat(rustTex(4), 1, 1), rust2: e.texMat(rustTex(5, 12), 1, 1), olive: T('#5f6b3a'), olive2: T('#4a5530'), metal: T('#9aa6ae'), dark: T('#2c2a36'),
    wood: e.texMat(P.planks(9), 1, 1), plank2: e.texMat(P.planks(11), 3, 2), hay: T('#d8b04a'), post: T('#6a4a2e'), paper: T('#efe2bd'), tan: T('#a8946a'),
    tarp: e.texMat(tarpTex(), 1, 1), orange: T('#f08a24'), cream: T('#efe6cf'), teal: T('#3a8f8a'),
  };
  const signBoard = (parent: THREE.Object3D, text: string, x: number, y: number, z: number, w: number, h: number, o: Parameters<typeof P.sign>[1] = {}) => {
    const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g);
    e.add(e.tbox(w + 0.12, h + 0.12, 0.08, 1), M.dark, 0, 0, 0, g);
    const face = e.add(new THREE.PlaneGeometry(w, h), e.toon({map: P.tex(P.sign(text, {w: Math.round(512 * w / h * 0.5) * 2 || 512, h: 256, ...o}))}), 0, 0, 0.05, g, false);
    return {g, face};
  };
  const floor = (cx: number, cz: number, w: number, d: number, mat: THREE.Material, y = 0) => { const m = e.add(new THREE.PlaneGeometry(w, d), mat, cx, y, cz, S, false); m.rotation.x = -Math.PI / 2; return m; };
  const mkCrt = () => { const [c, g] = P.canvas(256, 256); const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; return {g, tex}; };
  const crt = mkCrt(), crt2 = mkCrt();
  const wheel = (parent: THREE.Object3D, x: number, y: number, z: number, r = 0.4) => { const w = e.add(new THREE.CylinderGeometry(r, r, 0.3, 14), M.dark, x, y, z, parent); w.rotation.x = Math.PI / 2; e.add(new THREE.CylinderGeometry(r * 0.45, r * 0.45, 0.32, 10), M.metal, x, y, z, parent, false).rotation.x = Math.PI / 2; };
  /** a radar trailer body (boxy, olive, round wheels, a hatch window); the sign goes on its +z side */
  const makeTrailer = (g: THREE.Group, rusty: boolean, sign: boolean) => {
    const mat = rusty ? M.rust2 : M.olive;
    e.add(e.tbox(5.0, 2.3, 2.3, 1), mat, 0, 1.45, 0, g); e.add(e.tbox(5.2, 0.2, 2.5, 1), M.olive2, 0, 2.7, 0, g); e.add(e.tbox(5.2, 0.3, 2.4, 1), M.dark, 0, 0.42, 0, g);
    for (const x of [-1.6, 1.6]) wheel(g, x, 0.4, 1.25);
    for (const x of [-1.6, 1.6]) wheel(g, x, 0.4, -1.25);
    e.add(e.tbox(0.12, 0.12, 1.4, 1), M.metal, -2.9, 0.5, 0, g, false);
    if (sign) signBoard(g, 'MOVING COMPANY?', 0.2, 1.55, 1.2, 3.1, 0.82, {bg: '#5f6b3a', fg: '#f4f0dc', border: '#f4f0dc', aged: true});
    return g;
  };

  // =============================== FIELD (day and night) ===============================
  floor(0, -20, 400, 200, M.grass, -0.02);
  floor(0, 3.6, 400, 3.4, M.track, 0.012);
  floor(0, -1.5, 30, 12, M.dirt, 0.006);
  floor(-10, -26, 60, 24, M.grass2, 0.0);
  for (let i = 0; i < 5; i++) { const h = e.add(new THREE.ConeGeometry(34 + i * 10, 9 + i * 3, 7), T(['#4a7a6a', '#3f6e60', '#56857a', '#3a6a58', '#4c7c70'][i]), -60 + i * 38, 4, -120 - i * 12, S, false); h.scale.set(1, 0.5, 0.4); }
  // hedgerows (rows of round bushes) and trees
  for (let i = 0; i < 20; i++) {
    const x = -40 + i * 4.2, z = -11 - (i % 2) * 0.6;
    e.add(new THREE.SphereGeometry(1.15 + (i % 3) * 0.2, 9, 7), T(['#3f7a3f', '#4a8a46', '#366d3a'][i % 3]), x, 0.9, z, S).scale.set(1.4, 0.85, 1);
  }
  for (let i = 0; i < 9; i++) {
    const x = -30 + i * 7.5 + (i % 3), z = -22 - (i % 3) * 6, h = 4 + (i % 4) * 0.8;
    e.add(new THREE.CylinderGeometry(0.2, 0.28, h * 0.5, 7), M.post, x, h * 0.25, z, S);
    e.add(new THREE.SphereGeometry(1.8, 9, 7), T(['#3a7a40', '#4a8c4a'][i % 2]), x, h * 0.7, z, S);
  }
  // hay: round bales and conical haystacks
  const hay: THREE.Group[] = [];
  for (const [x, z, ry] of [[-9.5, 0.5, 0.3], [-10.8, -0.6, -0.2], [11, 1.6, 0.5], [12.4, 0.6, 0.2], [-2, -8, 0.1]] as [number, number, number][]) {
    const g = new THREE.Group(); g.position.set(x, 0, z); S.add(g); hay.push(g);
    const b = e.add(new THREE.CylinderGeometry(0.62, 0.62, 1.15, 16), M.hay, 0, 0.62, 0, g); b.rotation.set(0, ry, Math.PI / 2);
  }
  for (const [x, z, k] of [[-12, -5, 1.2], [13.5, -6.5, 1.0], [-14.5, -3, 0.9]] as [number, number, number][]) {
    e.add(new THREE.ConeGeometry(1.6 * k, 2.6 * k, 12), M.hay, x, 1.3 * k, z, S);
    e.add(new THREE.CylinderGeometry(1.6 * k, 1.7 * k, 0.5 * k, 12), T('#c49a3a'), x, 0.25 * k, z, S);
  }
  // fence, barrels, cable reels
  for (let i = 0; i < 12; i++) { e.add(new THREE.BoxGeometry(0.12, 1.2, 0.12), M.post, -16 + i * 2.8, 0.6, -9.2, S); if (i) e.add(new THREE.BoxGeometry(2.8, 0.07, 0.05), M.post, -16 + i * 2.8 - 1.4, 0.95, -9.2, S, false); }
  for (const [x, z] of [[8.2, 0.6], [8.9, 0.9]]) e.add(new THREE.CylinderGeometry(0.34, 0.34, 0.9, 12), T('#3a6a8f'), x, 0.45, z, S);
  for (const [x, z, k] of [[1.6, 1.2, 1], [2.9, 0.4, 0.8], [-6.5, 1.8, 1.1]] as [number, number, number][]) {
    e.add(new THREE.CylinderGeometry(0.62 * k, 0.62 * k, 0.12, 16), M.wood, x, 0.62 * k, z, S).rotation.x = Math.PI / 2;
    e.add(new THREE.CylinderGeometry(0.62 * k, 0.62 * k, 0.12, 16), M.wood, x, 0.62 * k, z + 0.5, S).rotation.x = Math.PI / 2;
    e.add(new THREE.CylinderGeometry(0.46 * k, 0.46 * k, 0.5, 16), T('#2a2a30'), x, 0.62 * k, z + 0.25, S).rotation.x = Math.PI / 2;
  }
  // grass tufts (sway)
  const grassTufts: THREE.Mesh[] = [];
  { const r = P.rng(21); for (let i = 0; i < 26; i++) { const m = e.add(new THREE.ConeGeometry(0.16, 0.7, 5), T(['#5aa046', '#6cb24e', '#4a9040'][i % 3]), -12 + r() * 26, 0.3, -5 + r() * 12, S, false); m.userData.base = m.position.clone(); grassTufts.push(m); } }
  // SERBIA 1999 roadside sign + horizon "bomb" flashes (tiny, far)
  { const g = new THREE.Group(); g.position.set(-8.6, 0, 3.0); S.add(g);
    e.add(new THREE.BoxGeometry(0.14, 2.2, 0.14), M.post, -0.7, 1.1, 0, g); e.add(new THREE.BoxGeometry(0.14, 2.2, 0.14), M.post, 0.7, 1.1, 0, g);
    signBoard(g, 'SERBIA 1999', 0, 1.8, 0.1, 1.9, 0.62, {bg: '#e9dcb0', fg: '#3a2a18', border: '#6a4a2e'}); }
  const bombs: THREE.Mesh[] = [];
  for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(1.4, 8, 6), basic('#ffd070')); m.userData.ndSkip = true; m.position.set(-34 + i * 17, 2.2, -70); m.visible = false; S.add(m); bombs.push(m); }
  // the tarp-covered launcher on its trailer
  const boomRails = new THREE.Group(); boomRails.position.set(...LAUNCH); S.add(boomRails);
  e.add(e.tbox(3.4, 0.34, 1.9, 1), M.olive2, 0, 0.5, 0, boomRails);
  for (const x of [-1.2, 1.2]) for (const z of [-0.85, 0.85]) wheel(boomRails, x, 0.34, z, 0.34);
  e.add(e.tbox(1.3, 0.9, 1.3, 1), M.olive, -0.8, 1.15, 0, boomRails);
  const boom = new THREE.Group(); boom.position.set(-0.4, 1.5, 0); boom.rotation.z = 0.5; boomRails.add(boom);
  e.add(e.tbox(4.0, 0.16, 1.3, 1), M.olive, 1.6, 0, 0, boom);
  for (const z of [-0.6, 0.6]) e.add(e.tbox(4.0, 0.1, 0.1, 1), M.metal, 1.6, 0.12, z, boom);
  const missiles: THREE.Group[] = [];
  for (const z of [-0.32, 0.32]) {
    const m = new THREE.Group(); m.position.set(1.6, 0.32, z); boom.add(m); missiles.push(m);
    e.add(new THREE.CapsuleGeometry(0.15, 2.3, 4, 10), T('#e8e4d8'), 0, 0, 0, m).rotation.z = Math.PI / 2;
    e.add(new THREE.ConeGeometry(0.15, 0.4, 10), T('#5f6b3a'), 1.5, 0, 0, m, false).rotation.z = -Math.PI / 2;
  }
  boomRails.userData.missiles = missiles;
  const tarp = new THREE.Group(); tarp.position.set(...LAUNCH); S.add(tarp);
  { const t = e.add(new THREE.BoxGeometry(4.4, 1.7, 2.4, 6, 3, 4), M.tarp, 0.2, 1.6, 0, tarp); t.scale.set(1, 1, 1);
    const pa = t.geometry.attributes.position; for (let i = 0; i < pa.count; i++) pa.setY(i, pa.getY(i) + 0.1 * Math.sin(pa.getX(i) * 3 + pa.getZ(i) * 2));
    t.geometry.computeVertexNormals();
    for (const x of [-1.6, 0.4, 2.0]) e.add(new THREE.CylinderGeometry(0.06, 0.06, 2.5, 6), M.post, x, 1.6, 0, tarp, false).rotation.x = Math.PI / 2; }
  // the rusty old rocket on a cradle
  const rustyRocket = new THREE.Group(); rustyRocket.position.set(RUSTY[0], 0, RUSTY[2]); S.add(rustyRocket);
  e.add(e.tbox(0.2, 0.6, 0.9, 1), M.post, -0.8, 0.3, 0, rustyRocket); e.add(e.tbox(0.2, 0.6, 0.9, 1), M.post, 0.8, 0.3, 0, rustyRocket);
  e.add(new THREE.CapsuleGeometry(0.22, 2.6, 4, 12), M.rust, 0, 0.88, 0, rustyRocket).rotation.z = Math.PI / 2;
  e.add(new THREE.ConeGeometry(0.22, 0.5, 12), T('#8a5a34'), 1.7, 0.88, 0, rustyRocket, false).rotation.z = -Math.PI / 2;
  for (const a of [0, 1.57, 3.14, 4.71]) { const fin = e.add(new THREE.BoxGeometry(0.4, 0.05, 0.3), M.rust2, -1.2, 0.88, 0, rustyRocket, false); fin.rotation.x = a; fin.translateZ(0.25); }
  // the radar trailer (field), with its hatch window showing the old green screen
  const ftg = new THREE.Group(); ftg.position.set(...FT); S.add(ftg); makeTrailer(ftg, false, false);
  e.add(e.tbox(1.7, 1.5, 0.12, 1), M.dark, 0.2, 1.6, 1.16, ftg);
  e.add(new THREE.PlaneGeometry(1.35, 1.35), new THREE.MeshBasicMaterial({map: crt2.tex, fog: false}), 0.2, 1.6, 1.23, ftg, false);
  const tagField = new THREE.Group(); tagField.position.set(0.2, 2.4, 1.28); ftg.add(tagField);
  signBoard(tagField, 'OLD BUT GOLD', 0, 0, 0, 1.4, 0.4, {bg: '#f4e3b5', fg: '#2f3a20', border: '#6a4a2e'});
  const dishYaw = new THREE.Group(); dishYaw.position.set(0, 4.1, 0.5); ftg.add(dishYaw);
  e.add(new THREE.CylinderGeometry(0.2, 0.28, 1.2, 10), M.metal, 0, 3.3, 0.5, ftg);
  { const rim = 1.5, Rs = rim / Math.sin(0.9);
    const cap = e.add(new THREE.SphereGeometry(Rs, 28, 10, 0, Math.PI * 2, 0, 0.9), e.toon({map: P.tex(latticeTex('#b8c4cc'), 2, 2), side: THREE.DoubleSide, alphaTest: 0.5}), 0, 0, 0, dishYaw);
    cap.rotation.x = Math.PI / 2; cap.position.z = -Rs * 0.62;
    e.add(new THREE.TorusGeometry(rim, 0.06, 6, 28), M.metal, 0, 0, -Rs * 0.62 + Rs * Math.cos(0.9), dishYaw, false);
    e.add(new THREE.CylinderGeometry(0.08, 0.08, 1.2, 8), M.metal, 0, 0, 0.4, dishYaw, false).rotation.x = Math.PI / 2; }
  const glowPlane = new THREE.Mesh(new THREE.PlaneGeometry(6, 6), new THREE.MeshBasicMaterial({map: P.tex(P.radial('90,255,130', 0.7)), transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending}));
  glowPlane.position.set(FT[0] + 0.2, 1.6, FT[2] + 1.6); glowPlane.userData.ndSkip = true; glowPlane.visible = false; S.add(glowPlane);
  const glowLight = new THREE.PointLight('#6dff9a', 0, 14, 1.4); glowLight.position.set(FT[0] + 0.2, 1.6, FT[2] + 2.0); S.add(glowLight);
  // the parked truck (field) and the moving truck with a dust trail
  const truckAt = (parent: THREE.Object3D, col: string) => {
    e.add(e.tbox(4.0, 0.3, 2.0, 1), M.dark, 0, 0.7, 0, parent); e.add(e.tbox(1.7, 1.5, 2.0, 1), T(col), 1.1, 1.65, 0, parent); e.add(e.tbox(2.3, 0.7, 2.0, 1), M.wood, -1.2, 1.15, 0, parent);
    e.add(e.tbox(0.1, 0.8, 1.9, 1), M.dark, 2.0, 1.75, 0, parent, false); e.add(e.tbox(1.4, 0.7, 0.04, 1), T('#9ac4e0'), 1.1, 1.9, 1.02, parent, false);
    for (const x of [-1.4, 1.3]) for (const z of [-1.0, 1.0]) wheel(parent, x, 0.42, z, 0.44);
  };
  const truckPark = new THREE.Group(); truckPark.position.set(9.5, 0, -4.2); truckPark.rotation.y = 0.35; S.add(truckPark); truckAt(truckPark, '#d8b43a');
  const cap = new THREE.Group(); cap.visible = false; S.add(cap);
  e.add(new THREE.CylinderGeometry(0.17, 0.2, 0.12, 12), T('#2f6fd0'), 0, 0, 0, cap, false); e.add(new THREE.BoxGeometry(0.3, 0.03, 0.22), T('#2f6fd0'), 0.2, -0.05, 0, cap, false);
  const truckMov = new THREE.Group(); S.add(truckMov); truckAt(truckMov, '#3a8f8a');
  const dust: THREE.Mesh[] = [];
  for (let i = 0; i < 14; i++) { const m = e.add(new THREE.SphereGeometry(0.5, 8, 6), new THREE.MeshToonMaterial({gradientMap: e.grad, color: '#d8c49a', transparent: true, opacity: 0.6}), 0, -50, 0, S, false); m.visible = false; dust.push(m); }
  // crows
  const crows: THREE.Group[] = [];
  for (let i = 0; i < 7; i++) {
    const g = new THREE.Group(); S.add(g); crows.push(g);
    const body = e.add(new THREE.SphereGeometry(0.17, 8, 6), T('#1c1c24'), 0, 0, 0, g, false); body.scale.set(1.5, 0.8, 0.8);
    e.add(new THREE.SphereGeometry(0.1, 8, 6), T('#1c1c24'), 0.22, 0.07, 0, g, false);
    e.add(new THREE.ConeGeometry(0.04, 0.12, 5), T('#e9b44c'), 0.34, 0.06, 0, g, false).rotation.z = -Math.PI / 2;
    for (const s of [-1, 1]) { const w = new THREE.Group(); w.name = s < 0 ? 'wl' : 'wr'; g.add(w); const wm = e.add(new THREE.BoxGeometry(0.2, 0.02, 0.5), T('#26262e'), 0, 0, s * 0.25, w, false); void wm; }
  }
  // stars, moon, clouds (night extras are toggled by the story)
  const moon = new THREE.Mesh(new THREE.SphereGeometry(16, 20, 14), basic('#f6f0d6')); moon.position.set(-95, 120, -300); moon.userData.ndSkip = true; S.add(moon);
  const stars: THREE.Mesh[] = [];
  { const r = P.rng(31); for (let i = 0; i < 150; i++) { const a = r() * Math.PI * 2, el = 0.15 + r() * 1.3, d = 420; const s = new THREE.Mesh(new THREE.OctahedronGeometry(0.9 + r() * 1.3, 0), basic(r() < 0.2 ? '#ffe9b0' : '#ffffff'));
    s.position.set(Math.cos(a) * Math.cos(el) * d, Math.sin(el) * d, Math.sin(a) * Math.cos(el) * d - 60); s.userData.ndSkip = true; S.add(s); stars.push(s); } }
  e.addClouds(8, 41, [600, 900], [150, 260]);
  // the jet (black faceted wedge, nose +z) with an F-117 tail plate, a cockpit and a pilot seat
  const jet = new THREE.Group(); jet.visible = false; S.add(jet);
  { const v = {N: [0, 0, 3.2], Lw: [-3.2, 0, -1.4], Rw: [3.2, 0, -1.4], Lb: [-1.3, 0, -2.5], Rb: [1.3, 0, -2.5], U: [0, 0.7, -0.6], D: [0, -0.4, -0.6], Tl: [0, 0.15, -2.8]};
    const tris = [['N', 'Lw', 'U'], ['N', 'U', 'Rw'], ['Lw', 'Lb', 'U'], ['Rw', 'U', 'Rb'], ['Lb', 'Tl', 'U'], ['Tl', 'Rb', 'U'], ['N', 'D', 'Lw'], ['N', 'Rw', 'D'], ['Lw', 'D', 'Lb'], ['Rw', 'Rb', 'D'], ['Lb', 'D', 'Tl'], ['Tl', 'D', 'Rb']] as const;
    const pos: number[] = []; for (const t of tris) for (const k of t) pos.push(...(v as Record<string, number[]>)[k]);
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.computeVertexNormals();
    e.add(geo, e.toon({color: '#22252e', side: THREE.DoubleSide}), 0, 0, 0, jet);
    for (const s of [-1, 1]) { const fin = e.add(e.tbox(0.08, 1.0, 1.1, 1), T('#1a1c24'), s * 0.45, 0.95, -2.1, jet); fin.rotation.z = -s * 0.45;
      const face = e.add(new THREE.PlaneGeometry(0.95, 0.5), e.toon({map: P.tex(P.sign('F-117', {w: 256, h: 128, bg: '#1a1c24', fg: '#e8ecf4', border: '', aged: false})), side: THREE.DoubleSide}), s * 0.5, 0.95, -2.1, jet, false);
      face.rotation.y = Math.PI / 2; face.rotation.x = -s * 0.1; face.position.x = s * 0.5 + s * 0.045; void face; }
    e.add(new THREE.SphereGeometry(0.34, 10, 8), T('#7fb4d8', {emissive: '#2a5a88', emissiveIntensity: 0.5}), 0, 0.5, 0.9, jet, false); }
  const smoke: THREE.Mesh[] = [];
  for (let i = 0; i < 70; i++) { const m = e.add(new THREE.SphereGeometry(0.4, 10, 8), new THREE.MeshToonMaterial({gradientMap: e.grad, color: '#d8d8e0', transparent: true, opacity: 0.8}), 0, -50, 0, S, false); m.visible = false; smoke.push(m); }
  const flames: THREE.Mesh[] = [];
  for (let i = 0; i < 26; i++) { const m = e.add(new THREE.SphereGeometry(0.35, 8, 6), T(i % 2 ? '#ffb02e' : '#ff7a1c', {emissive: i % 2 ? '#ffb02e' : '#ff7a1c', emissiveIntensity: 0.9}), 0, -50, 0, S, false); m.visible = false; flames.push(m); }
  const blast = new THREE.Group(); blast.visible = false; S.add(blast);
  for (let i = 0; i < 10; i++) { const m = e.add(new THREE.SphereGeometry(1, 10, 8), T(['#fff2a0', '#ffb02e', '#ff7a1c'][i % 3], {emissive: ['#fff2a0', '#ffb02e', '#ff7a1c'][i % 3], emissiveIntensity: 1}), 0, 0, 0, blast, false); m.position.set(Math.cos(i * 2.1) * 0.9, Math.sin(i * 1.7) * 0.7, Math.sin(i * 2.9) * 0.6); m.scale.setScalar(0.7 + (i % 3) * 0.3); }
  const rockets: THREE.Group[] = [];
  for (let i = 0; i < 2; i++) {
    const m = new THREE.Group(); m.visible = false; S.add(m); rockets.push(m);
    e.add(new THREE.CapsuleGeometry(0.15, 2.3, 4, 10), T('#e8e4d8'), 0, 0, 0, m, false).rotation.z = Math.PI / 2;
    e.add(new THREE.ConeGeometry(0.15, 0.4, 10), T('#5f6b3a'), 1.5, 0, 0, m, false).rotation.z = -Math.PI / 2;
    e.add(new THREE.ConeGeometry(0.2, 1.1, 8), T('#ffb02e', {emissive: '#ff8a1c', emissiveIntensity: 1}), -1.7, 0, 0, m, false).rotation.z = Math.PI / 2;
  }
  const antiMissile = new THREE.Group(); antiMissile.visible = false; S.add(antiMissile);
  e.add(new THREE.CapsuleGeometry(0.2, 1.6, 4, 10), T('#c8ccd4'), 0, 0, 0, antiMissile, false).rotation.z = Math.PI / 2;
  e.add(new THREE.ConeGeometry(0.2, 0.5, 10), T('#d8c23a'), 1.15, 0, 0, antiMissile, false).rotation.z = -Math.PI / 2;
  e.add(new THREE.ConeGeometry(0.25, 1.0, 8), T('#ffb02e', {emissive: '#ff8a1c', emissiveIntensity: 1}), -1.3, 0, 0, antiMissile, false).rotation.z = Math.PI / 2;
  const chute = new THREE.Group(); chute.visible = false; S.add(chute);
  { const cp = e.add(new THREE.SphereGeometry(2.1, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), e.toon({map: P.tex((() => { const [c, g] = P.canvas(256, 64); for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#f4ecd8' : '#f08a24'; g.fillRect(i * 32, 0, 32, 64); } return c; })()), side: THREE.DoubleSide}), 0, 3.2, 0, chute); cp.scale.y = 0.75;
    for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; const l = e.add(new THREE.CylinderGeometry(0.012, 0.012, 3.3, 4), M.dark, 0, 1.62, 0, chute, false); l.position.set(Math.cos(a) * 1.0, 1.62, Math.sin(a) * 1.0); l.rotation.set(Math.sin(a) * 0.28, 0, -Math.cos(a) * 0.28); } }
  // radar waves: thin short ones, fat long ones, and the echoes that return
  const thin: THREE.Mesh[] = [], fat: THREE.Mesh[] = [], echo: THREE.Mesh[] = [];
  for (let i = 0; i < 40; i++) { const w = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.45, 3, 8), basic(i % 3 ? '#7fe0f0' : '#ffffff')); w.userData.ndSkip = true; w.visible = false; S.add(w); thin.push(w); }
  for (let i = 0; i < 9; i++) { const w = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.28, 8, 24), basic('#9affb8', 0.55, {depthWrite: false})); w.userData.ndSkip = true; w.visible = false; S.add(w); fat.push(w); }
  for (let i = 0; i < 6; i++) { const w = new THREE.Mesh(new THREE.TorusGeometry(1.2, 0.22, 8, 24), basic('#e8ffd0', 0.6, {depthWrite: false})); w.userData.ndSkip = true; w.visible = false; S.add(w); echo.push(w); }
  const pingRings: THREE.Mesh[] = [];
  for (let i = 0; i < 3; i++) { const w = new THREE.Mesh(new THREE.TorusGeometry(1, 0.05, 6, 40), basic('#d8fff0', 0.7, {depthWrite: false})); w.rotation.x = Math.PI / 2; w.userData.ndSkip = true; w.visible = false; S.add(w); pingRings.push(w); }

  // =============================== CABIN (interior, x = -300) ===============================
  const cab = new THREE.Group(); cab.position.set(CAB_X, 0, 0); S.add(cab);
  const wallMat = e.texMat((() => { const [c, g] = P.canvas(256, 256); g.fillStyle = '#b9c4a4'; g.fillRect(0, 0, 256, 256); for (let y = 0; y < 256; y += 42) { g.fillStyle = 'rgba(60,70,40,.25)'; g.fillRect(0, y, 256, 4); } const r = P.rng(5); for (let i = 0; i < 50; i++) { g.fillStyle = 'rgba(80,70,40,.08)'; g.fillRect(r() * 256, r() * 256, 30, 14); } return c; })(), 3, 1);
  e.add(e.tbox(7.4, 0.2, 5, 3), e.texMat(P.planks(14), 5, 3), 0, -0.1, 0, cab, false);
  e.add(e.tbox(7.4, 3.2, 0.2, 3), wallMat, 0, 1.6, -2.5, cab, false);
  e.add(e.tbox(0.2, 3.2, 5, 3), wallMat, -3.7, 1.6, 0, cab, false); e.add(e.tbox(0.2, 3.2, 5, 3), wallMat, 3.7, 1.6, 0, cab, false);
  e.add(e.tbox(7.4, 0.2, 5, 3), T('#8a9078'), 0, 3.3, 0, cab, false);
  e.add(e.tbox(7.4, 0.14, 0.1, 1), M.post, 0, 0.07, -2.4, cab, false);
  // the console with the big round green screen
  e.add(e.tbox(4.2, 0.9, 1.0, 1), M.olive2, -0.6, 0.45, -1.9, cab);
  e.add(e.tbox(1.7, 1.7, 0.5, 1), M.dark, -0.6, 1.4, -2.15, cab);
  e.add(new THREE.CircleGeometry(SCREEN_R, 40), new THREE.MeshBasicMaterial({map: crt.tex, fog: false}), -0.6, 1.4, -1.89, cab, false);
  e.add(new THREE.TorusGeometry(SCREEN_R + 0.03, 0.06, 8, 40), M.metal, -0.6, 1.4, -1.88, cab, false);
  const tagCab = new THREE.Group(); tagCab.position.set(-0.28, 1.0, -1.84); tagCab.rotation.z = 0.12; cab.add(tagCab);
  signBoard(tagCab, 'OLD BUT GOLD', 0, 0, 0, 0.78, 0.26, {bg: '#f4e3b5', fg: '#2f3a20', border: '#6a4a2e'});
  e.add(new THREE.BoxGeometry(0.22, 0.05, 0.02), T('#e8dcb0'), -0.28, 1.14, -1.83, cab, false);   // a strip of tape
  const leds: THREE.Mesh[] = [];
  for (let i = 0; i < 6; i++) { const l = e.add(new THREE.SphereGeometry(0.035, 8, 6), T(['#7ae88a', '#ffd23a', '#7ae88a', '#ffb02e', '#7ae88a', '#ffd23a'][i], {emissive: ['#7ae88a', '#ffd23a', '#7ae88a', '#ffb02e', '#7ae88a', '#ffd23a'][i], emissiveIntensity: 1}), -1.6 + i * 0.22, 0.98, -1.4, cab, false); leds.push(l); }
  for (let i = 0; i < 5; i++) e.add(new THREE.CylinderGeometry(0.05, 0.05, 0.06, 8), T(i % 2 ? '#e9b44c' : '#c8d0d8'), -1.6 + i * 0.25, 0.94, -1.55, cab, false);
  // coffee mugs with steam
  const steam: THREE.Mesh[] = [];
  for (const [x, z] of [[0.9, -1.55], [1.2, -1.7]] as [number, number][]) {
    e.add(new THREE.CylinderGeometry(0.09, 0.075, 0.14, 12), T(x < 1 ? '#e8dcc0' : '#3a6a8f'), x, 1.0, z, cab, false);
    for (let k = 0; k < 2; k++) { const s = e.add(new THREE.SphereGeometry(0.05, 6, 5), new THREE.MeshToonMaterial({gradientMap: e.grad, color: '#ffffff', transparent: true, opacity: 0.6}), x, 1.2, z, cab, false); steam.push(s); }
  }
  // the switch panel with the RADAR: OFF sign and a big toggle
  e.add(e.tbox(1.4, 1.1, 0.2, 1), M.dark, 1.9, 1.25, -2.38, cab);
  const lever = new THREE.Group(); lever.position.set(1.9, 1.0, -2.24); cab.add(lever);
  e.add(new THREE.CylinderGeometry(0.1, 0.1, 0.06, 12), M.metal, 0, 0, 0, lever, false).rotation.x = Math.PI / 2;
  { const arm = new THREE.Group(); arm.name = 'arm'; lever.add(arm); e.add(new THREE.CylinderGeometry(0.03, 0.03, 0.4, 8), M.metal, 0, 0.2, 0, arm, false); e.add(new THREE.SphereGeometry(0.08, 10, 8), T('#d8d8e0'), 0, 0.42, 0, arm, false); }
  const swOff = e.toon({map: P.tex(P.sign('RADAR: OFF', {w: 512, h: 160, bg: '#2a2a32', fg: '#e8e8f0', border: '#8a8a96', aged: false}))});
  const swOn = e.toon({map: P.tex(P.sign('RADAR: ON', {w: 512, h: 160, bg: '#1a5a2a', fg: '#c8ffd0', border: '#7ae88a', aged: false}))});
  const switchSign = e.add(new THREE.PlaneGeometry(1.2, 0.38), swOff, 1.9, 1.58, -2.27, cab, false);
  for (let i = 0; i < 3; i++) e.add(new THREE.BoxGeometry(0.16, 0.08, 0.06), T(['#7ae88a', '#ffd23a', '#c8d0d8'][i], {emissive: ['#7ae88a', '#ffd23a', '#000000'][i], emissiveIntensity: 0.6}), 1.45 + i * 0.22, 0.78, -2.26, cab, false);
  // taped maps, the wall clock, a window onto the dusk, a lamp, a swinging cable
  for (const [x, y, rz] of [[-2.7, 1.8, 0.05], [-2.1, 1.0, -0.08]] as [number, number, number][]) {
    const m = e.add(new THREE.PlaneGeometry(1.0, 0.75), e.toon({map: P.tex(mapTex())}), x, y, -2.38, cab, false); m.rotation.z = rz;
    e.add(new THREE.BoxGeometry(0.2, 0.05, 0.02), T('#e8dcb0'), x, y + 0.4, -2.37, cab, false);
  }
  e.add(new THREE.CylinderGeometry(0.38, 0.38, 0.06, 24), T('#f4ecd8'), 0.55, 2.65, -2.4, cab, false).rotation.x = Math.PI / 2;
  e.add(new THREE.TorusGeometry(0.38, 0.04, 8, 24), M.dark, 0.55, 2.65, -2.37, cab, false);
  const clockHour = new THREE.Group(); clockHour.position.set(0.55, 2.65, -2.34); cab.add(clockHour); e.add(new THREE.BoxGeometry(0.04, 0.2, 0.02), M.dark, 0, 0.1, 0, clockHour, false);
  const clockMin = new THREE.Group(); clockMin.position.set(0.55, 2.65, -2.33); cab.add(clockMin); e.add(new THREE.BoxGeometry(0.03, 0.3, 0.02), M.dark, 0, 0.15, 0, clockMin, false);
  e.add(e.tbox(1.3, 1.1, 0.1, 1), M.post, 3.1, 1.9, -2.42, cab, false);
  e.add(new THREE.PlaneGeometry(1.1, 0.9), new THREE.MeshBasicMaterial({map: P.tex(skyWindowTex()), fog: false}), 3.1, 1.9, -2.36, cab, false);
  e.add(new THREE.CylinderGeometry(0.04, 0.08, 1.3, 8), M.dark, -3.2, 0.65, -0.6, cab); e.add(new THREE.ConeGeometry(0.28, 0.4, 12, 1, true), T('#ffe2a0', {emissive: '#ffb84a', emissiveIntensity: 0.9, side: THREE.DoubleSide}), -3.2, 1.4, -0.6, cab, false);
  for (const [x, z, h] of [[-3.0, 1.4, 0.7], [3.1, 0.9, 0.9], [-2.9, 0.4, 0.55]] as [number, number, number][]) e.add(e.tbox(0.6, h, 0.6, 1), M.wood, x, h / 2, z, cab);   // crates
  const cable = new THREE.Group(); cable.position.set(1.0, 3.3, -0.8); cab.add(cable);
  e.add(new THREE.CylinderGeometry(0.03, 0.03, 1.1, 6), T('#2a2a30'), 0, -0.55, 0, cable, false); e.add(new THREE.SphereGeometry(0.11, 8, 6), T('#d8c23a'), 0, -1.15, 0, cable, false);
  // the hook headline, taped above the screen
  const headline = new THREE.Group(); headline.position.set(-0.6, 2.62, -2.38); cab.add(headline);
  { const [c, g] = P.canvas(768, 400);
    g.fillStyle = '#efe6cc'; g.fillRect(0, 0, 768, 400); g.strokeStyle = '#2a2a30'; g.lineWidth = 10; g.strokeRect(10, 10, 748, 380);
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#23232b'; g.font = '150px "Lilita One"'; g.fillText('INVISIBLE JET.', 384, 120);
    g.fillStyle = '#b3261e'; g.fillText('OLD RADAR.', 384, 280);
    e.add(e.tbox(1.74, 0.94, 0.05, 1), M.dark, 0, 0, 0, headline); e.add(new THREE.PlaneGeometry(1.66, 0.86), e.toon({map: P.tex(c)}), 0, 0, 0.03, headline, false); }
  // the ONE red ring (Errata accent), rebuilt as it draws
  const ring = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({color: ACCENT, depthTest: false, depthWrite: false, transparent: true, fog: false, side: THREE.DoubleSide}));
  ring.renderOrder = 50; ring.frustumCulled = false; ring.userData.ndSkip = true; ring.visible = false; S.add(ring);

  // =============================== ROAD (dusk, x = +300) ===============================
  floor(RD_X, -20, 400, 200, M.grass2, -0.02);
  floor(RD_X, 0, 400, 7, M.track, 0.012);
  for (let i = 0; i < 6; i++) { const h = e.add(new THREE.ConeGeometry(40 + i * 8, 12 + i * 3, 7), T(['#7a6a9a', '#6a5a8a', '#8a7aa8', '#605080', '#7a68a0', '#6c5c90'][i]), RD_X - 90 + i * 40, 5, -130 - i * 10, S, false); h.scale.set(1, 0.5, 0.4); }
  for (let i = 0; i < 12; i++) {
    const x = RD_X - 34 + i * 6.2, z = -6 - (i % 2) * 3;
    e.add(new THREE.CylinderGeometry(0.12, 0.14, 6.4, 7), M.post, x, 3.2, z, S); e.add(e.tbox(1.6, 0.1, 0.1, 1), M.post, x, 6.0, z, S, false);
    if (i) { e.wire([x - 6.2, 6.0, z + ((i - 1) % 2 ? 3 : 0) - 0.0], [x, 6.0, z], 0.5, 0.02, undefined, S); }
  }
  for (let i = 0; i < 8; i++) { const b = e.add(new THREE.CylinderGeometry(0.62, 0.62, 1.15, 16), M.hay, RD_X - 14 + i * 5.5, 0.62, 3.8 + (i % 2) * 0.7, S); b.rotation.set(0, 0.2 * i, Math.PI / 2); }
  // the farmhouse in the distance
  { const g = new THREE.Group(); g.position.set(RD_X + 26, 0, -22); g.scale.setScalar(1.7); S.add(g);
    e.add(e.tbox(5, 2.8, 3.4, 1), e.texMat(P.clapboard(3, 25, 40, 80), 1, 1), 0, 1.4, 0, g); e.add(new THREE.ConeGeometry(3.6, 1.8, 4), e.texMat(P.shingles(4, 10, 36), 2, 2), 0, 3.7, 0, g).rotation.y = Math.PI / 4;
    e.add(e.tbox(0.6, 1.6, 0.6, 1), e.texMat(P.brick(2), 1, 1), 1.6, 3.8, -0.4, g);
    e.add(e.tbox(0.9, 1.7, 0.1, 1), M.post, -0.8, 0.85, 1.7, g, false);
    for (const x of [0.7, 1.7]) e.add(e.tbox(0.7, 0.8, 0.08, 1), T('#ffd88a', {emissive: '#ffb84a', emissiveIntensity: 0.9}), x, 1.6, 1.71, g, false); }
  // the convoy: [truck, trailer, trailer(sign), truck, trailer], all facing +x; wheels roll
  const convoy: THREE.Group[] = [];
  for (let i = 0; i < 5; i++) {
    const g = new THREE.Group(); S.add(g); convoy.push(g);
    if (i === 0 || i === 3) truckAt(g, i === 0 ? '#c9843a' : '#3a8f8a'); else makeTrailer(g, i === 4, i === 2);
  }
  // an open cab door panel hides the driver's legs in the lead truck
  e.add(e.tbox(1.5, 0.9, 0.06, 1), M.dark, 1.1, 1.3, 1.05, convoy[0], false);
  e.add(e.tbox(1.4, 0.8, 0.1, 1), M.dark, 1.1, 1.2, 1.35, convoy[0], false);
  const boxes: THREE.Mesh[] = [];
  for (let i = 0; i < 6; i++) boxes.push(e.add(e.tbox(0.55, 0.45, 0.5, 1), i % 2 ? M.wood : T('#c49a3a'), RD_X, 0.25, 2, S));
  const birds: THREE.Group[] = [];
  for (let i = 0; i < 5; i++) { const g = new THREE.Group(); S.add(g); birds.push(g); e.add(new THREE.SphereGeometry(0.15, 8, 6), T('#2a2230'), 0, 0, 0, g, false).scale.set(1.5, 0.8, 0.8);
    for (const s of [-1, 1]) { const w = new THREE.Group(); w.name = s < 0 ? 'wl' : 'wr'; g.add(w); e.add(new THREE.BoxGeometry(0.2, 0.02, 0.45), T('#2a2230'), 0, 0, s * 0.22, w, false); } }
  const roadDust: THREE.Mesh[] = [];
  for (let i = 0; i < 16; i++) { const m = e.add(new THREE.SphereGeometry(0.6, 8, 6), new THREE.MeshToonMaterial({gradientMap: e.grad, color: '#e8c498', transparent: true, opacity: 0.5}), 0, -50, 0, S, false); m.visible = false; roadDust.push(m); }
  // the calendar post: a board whose page flips as the days pass
  const cal = mkCrt();
  const calG = new THREE.Group(); calG.position.set(RD_X + 2.0, 0, 3.2); S.add(calG);
  e.add(new THREE.BoxGeometry(0.16, 2.4, 0.16), M.post, -0.8, 1.2, 0, calG); e.add(new THREE.BoxGeometry(0.16, 2.4, 0.16), M.post, 0.8, 1.2, 0, calG);
  e.add(e.tbox(2.0, 1.6, 0.1, 1), M.dark, 0, 1.9, 0, calG);
  const calPage = e.add(new THREE.PlaneGeometry(1.8, 1.4), new THREE.MeshBasicMaterial({map: cal.tex, fog: false}), 0, 1.9, 0.06, calG, false);
  const calFlip = e.add(new THREE.PlaneGeometry(1.8, 1.4), new THREE.MeshBasicMaterial({map: cal.tex, fog: false, side: THREE.DoubleSide}), 0, 2.6, 0.08, calG, false);
  calFlip.geometry.translate(0, -0.7, 0); calFlip.position.set(0, 2.6, 0.08); calFlip.visible = false;
  calG.userData.is = 'cal';

  // =============================== ANALOGY ROOM (x = -600) ===============================
  const rm = new THREE.Group(); rm.position.set(AN_X, 0, 0); S.add(rm);
  e.add(e.tbox(8, 0.2, 7, 3), e.texMat(P.planks(17), 4, 3), 0, -0.1, 0.5, rm, false);
  e.add(e.tbox(8, 3.4, 0.2, 3), e.texMat(P.plaster(8, 200, 80), 3, 1), 0, 1.7, -3.1, rm, false);
  e.add(e.tbox(0.2, 3.4, 7, 3), e.texMat(P.plaster(9, 200, 80), 2, 1), -4, 1.7, 0.5, rm, false); e.add(e.tbox(0.2, 3.4, 7, 3), e.texMat(P.plaster(9, 200, 80), 2, 1), 4, 1.7, 0.5, rm, false);
  e.add(e.tbox(8, 0.2, 7, 3), T('#f0e8d8'), 0, 3.4, 0.5, rm, false);
  e.add(new THREE.CircleGeometry(1.7, 28), T('#e86aa0'), 0.3, 0.012, 1.4, rm, false).rotation.x = -Math.PI / 2;
  e.add(e.tbox(1.6, 1.3, 0.1, 1), M.post, 2.7, 2.0, -3.0, rm, false); e.add(new THREE.PlaneGeometry(1.4, 1.1), new THREE.MeshBasicMaterial({map: P.tex(skyWindowTex()), fog: false}), 2.7, 2.0, -2.94, rm, false);
  e.add(e.tbox(2.4, 1.8, 0.5, 1), M.wood, -2.6, 0.9, -2.8, rm);
  for (let i = 0; i < 12; i++) e.add(e.tbox(0.16, 0.5, 0.3, 1), T(['#d62f3a', '#2f6fd0', '#e9b44c', '#3fae6a', '#7a4fc2'][i % 5]), -3.2 + (i % 6) * 0.22 + (i > 5 ? 0.1 : 0), i > 5 ? 1.6 : 0.6, -2.55, rm, false);
  e.add(new THREE.CylinderGeometry(0.05, 0.1, 1.2, 8), M.dark, 3.4, 0.6, -1.4, rm); e.add(new THREE.ConeGeometry(0.3, 0.4, 12, 1, true), T('#ffe2a0', {emissive: '#ffb84a', emissiveIntensity: 0.9, side: THREE.DoubleSide}), 3.4, 1.35, -1.4, rm, false);
  for (const [x, z, c] of [[-3.2, -0.4, '#2f6fd0'], [-2.5, -1.2, '#e9b44c'], [3.0, 1.5, '#d62f3a']] as [number, number, string][]) e.add(e.tbox(0.5, 0.5, 0.5, 1), T(c), x, 0.25, z, rm);   // toy blocks
  // the standing mirror (rotates about y) and the flashlight on a stool
  const mirror = new THREE.Group(); mirror.position.set(...MIRROR); S.add(mirror);
  e.add(e.tbox(0.12, 1.9, 1.4, 1), M.post, 0, 0.95, 0, mirror); e.add(new THREE.BoxGeometry(0.04, 1.65, 1.15), T('#dff4ff', {emissive: '#9ad8f0', emissiveIntensity: 0.55}), -0.07, 0.95, 0, mirror, false);
  e.add(e.tbox(0.7, 0.14, 0.9, 1), M.post, 0, 0.07, 0, mirror, false);
  e.add(e.tbox(0.5, 0.5, 0.5, 1), M.wood, TORCH[0], 0.25, TORCH[2], S); e.add(new THREE.CylinderGeometry(0.13, 0.1, 0.55, 12), T('#d8c23a'), TORCH[0], 0.78, TORCH[2], S).rotation.z = Math.PI / 2;
  e.add(new THREE.CylinderGeometry(0.18, 0.13, 0.12, 12), T('#c8d0d8'), TORCH[0] + 0.3, 0.78, TORCH[2], S, false).rotation.z = Math.PI / 2;
  const torchGlow = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), basic('#fffbe0')); torchGlow.position.set(TORCH[0] + 0.38, 0.78, TORCH[2]); torchGlow.userData.ndSkip = true; S.add(torchGlow);
  const beams: THREE.Mesh[] = [];
  for (let i = 0; i < 2; i++) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 1, 12, 1, true), basic('#fff3b0', 0.4, {side: THREE.DoubleSide, depthWrite: false})); b.userData.ndSkip = true; S.add(b); beams.push(b); }
  const flashes: THREE.Mesh[] = [];
  for (let i = 0; i < 1; i++) { const f = new THREE.Mesh(new THREE.CircleGeometry(0.28, 20), basic('#fffbe0', 0.6, {depthWrite: false, side: THREE.DoubleSide})); f.userData.ndSkip = true; f.visible = false; S.add(f); flashes.push(f); }

  return {crt, crt2, clockMin, clockHour, cable, lever, switchSign, swOff, swOn, headline, tagCab, tagField, leds, steam, ring, crows, tarp, rustyRocket, truckMov, stars, moon, glowPlane, glowLight,
    dishYaw, bombs, dust, clouds: e.clouds, truckPark, cap, grassTufts, boomRails, jet, smoke, flames, blast, rockets, chute, pingRings, thin, fat, echo, antiMissile, convoy, birds, roadDust,
    calPage, calFlip, cal, boxes, mirror, beams, torchGlow, flashes, hay};
}
