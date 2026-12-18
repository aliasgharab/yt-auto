// World for "purifierfree": a casino lobby with a glowing fish tank and a smart thermometer, the attacker's hideout,
// the casino's server room, a snowy box in Finland and an office corridor (the plumber analogy). Each set is its
// own little world far from the others; the camera whips between them.
import * as THREE from 'three';
import {ToonEngine} from '../../toon/engine';
import * as P from '../../toon/paint';
import {V3} from '../../toon/motion';

export const ACCENT = '#FF2A2A';                    // ONLY the one hand-drawn ring uses this red
export const HIDE: V3 = [-60, 0, -40];
export const DC: V3 = [60, 0, -40];
export const FIN: V3 = [130, 0, -40];
export const OFFICE: V3 = [0, 0, -100];
export const THERMO: V3 = [0.7, 1.5, -2.04];       // the smart thermometer on the tank glass
export const TANK: V3 = [-0.2, 0, -2.6];
export const VAULT: V3 = [-3.4, 0, -5.0];
export const DESK: V3 = [3.0, 0, -3.4];
export const LOBBY_BOX = {x0: -7.5, x1: 7.5, z0: -5.2, z1: 8.0, h: 4.4};
export const DC_BOX = {x0: -5, x1: 5, z0: -4, z1: 5.5, h: 4.2};
export const HIDE_BOX = {x0: -4, x1: 4, z0: -3.5, z1: 4.8, h: 3.4};
export const OFF_BOX = {x0: -9, x1: 9, z0: -4.6, z1: 3.6, h: 3.6};
const sh = (o: V3, x: number, y: number, z: number): V3 => [o[0] + x, o[1] + y, o[2] + z];
export const D = (x: number, y: number, z: number) => sh(DC, x, y, z);
export const H = (x: number, y: number, z: number) => sh(HIDE, x, y, z);
export const O = (x: number, y: number, z: number) => sh(OFFICE, x, y, z);
export const F = (x: number, y: number, z: number) => sh(FIN, x, y, z);
export const CABINET: V3 = D(0, 0, -3.5);
export const FINBOX: V3 = F(0, 0, 0);

export type World = {
  fish: THREE.Group[]; goldfish: THREE.Group; goldLids: THREE.Mesh[]; bubbles: THREE.Mesh[]; slotScreens: THREE.Mesh[]; slotMats: THREE.Material[];
  thermoDoor: THREE.Object3D; thermoLed: THREE.Mesh; ledGreen: THREE.Material; ledRed: THREE.Material; thermoGlow: THREE.Mesh; thermoInside: THREE.Mesh;
  glows: THREE.Mesh[]; dots: THREE.Mesh[]; ring: THREE.Mesh; placard: THREE.Group; chandeliers: THREE.Mesh[];
  cableA: THREE.Group; cableB: THREE.Group; cableCurve: THREE.CatmullRomCurve3; dcCurve: THREE.CatmullRomCurve3; finCurve: THREE.CatmullRomCurve3;
  beacon: THREE.Group; beam: THREE.Mesh; beaconGlow: THREE.Mesh; beaconMat: THREE.Material; beaconOff: THREE.Material;
  fans: THREE.Object3D[]; lamps: THREE.Mesh[]; lampOn: THREE.Material; lampOff: THREE.Material; lampRed: THREE.Material;
  zzz: THREE.Mesh[]; marks: THREE.Group[]; sparks: THREE.Group; chat: THREE.Group[];
  nightSign: THREE.Mesh; nightMats: THREE.Material[]; sizeSign: THREE.Group;
  screens: THREE.Mesh[]; snow: THREE.Mesh[]; finGlow: THREE.Mesh; guests: THREE.Group[]; hint: THREE.Group; tag: THREE.Group;
  cables2: THREE.Object3D[]; streams: THREE.Mesh[]; moth: THREE.Mesh[];
};

const GLASS = {transparent: true, opacity: 0.3, depthWrite: false};

export function buildWorld(e: ToonEngine): World {
  const T = (c: string, extra: THREE.MeshToonMaterialParameters = {}) => e.toon({color: c, ...extra});
  const S = e.scene;
  const M = {
    carpet: e.texMat(carpet(), 7, 7), planks: e.texMat(P.planks(3), 3, 3), plaster: e.texMat(P.plaster(4, 345, 80), 2, 2), cream: e.texMat(P.plaster(5, 40, 84), 2, 2),
    dcWall: e.texMat(P.plaster(6, 210, 74), 2, 2), brick: e.texMat(P.brick(7, 8, 40, 38), 1, 1), tile: e.texMat(tiles(), 5, 5), conc: e.texMat(P.plaster(8, 30, 64), 2, 2),
    brass: T('#d9a93a', {emissive: '#5a3c00', emissiveIntensity: 0.25}), dark: T('#2b2836'), steel: T('#aab4c0'), trim: T('#f4ecd8'), wood: e.texMat(P.planks(9), 1, 1),
    glass: T('#bfe3f2', GLASS), white: T('#f4f1ea'),
  };
  const box = (w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number, p: THREE.Object3D = S, cast = true) => e.add(e.tbox(w, h, d, 1.5), m, x, y, z, p, cast);
  const ndSkip = <A extends THREE.Object3D>(o: A) => { o.userData.ndSkip = true; return o; };
  const signTex = (text: string, o: Parameters<typeof P.sign>[1]) => e.toon({map: P.tex(P.sign(text, o)), side: THREE.DoubleSide});
  const signBoard = (parent: THREE.Object3D, text: string, x: number, y: number, z: number, w: number, h: number, o: Parameters<typeof P.sign>[1] = {}) => {
    const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g);
    e.add(e.tbox(w + 0.1, h + 0.1, 0.08, 1), M.dark, 0, 0, 0, g);
    e.add(new THREE.PlaneGeometry(w, h), e.toon({map: P.tex(P.sign(text, {w: Math.max(256, Math.round(512 * w / h * 0.5) * 2), h: 256, ...o}))}), 0, 0, 0.05, g, false);
    return g;
  };
  const room = (b: {x0: number; x1: number; z0: number; z1: number; h: number}, o: V3, wall: THREE.Material, floor: THREE.Material, ceil: THREE.Material) => {
    const w = b.x1 - b.x0, d = b.z1 - b.z0, cx = o[0] + (b.x0 + b.x1) / 2, cz = o[2] + (b.z0 + b.z1) / 2;
    box(w + 0.6, 0.3, d + 0.6, floor, cx, -0.15, cz, S, false);
    box(w + 0.6, 0.3, d + 0.6, ceil, cx, b.h + 0.15, cz, S, false);
    box(w + 0.6, b.h, 0.3, wall, cx, b.h / 2, o[2] + b.z0 - 0.15, S, false);
    box(w + 0.6, b.h, 0.3, wall, cx, b.h / 2, o[2] + b.z1 + 0.15, S, false);
    box(0.3, b.h, d, wall, o[0] + b.x0 - 0.15, b.h / 2, cz, S, false);
    box(0.3, b.h, d, wall, o[0] + b.x1 + 0.15, b.h / 2, cz, S, false);
    box(w, 0.12, 0.06, M.trim, cx, 1.0, o[2] + b.z0 + 0.04, S, false);
    box(w, 0.2, 0.08, M.dark, cx, 0.1, o[2] + b.z0 + 0.05, S, false);
  };
  const glows: THREE.Mesh[] = [];
  const glowMat = (rgb: string, a: number) => new THREE.MeshBasicMaterial({map: P.tex(P.radial(rgb, a)), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false});
  const glow = (rgb: string, a: number, size: number, x: number, y: number, z: number) => {
    const m = ndSkip(new THREE.Mesh(new THREE.PlaneGeometry(size, size), glowMat(rgb, a))); m.position.set(x, y, z); m.renderOrder = 6; S.add(m); glows.push(m); return m;
  };
  const windowPic = (x: number, y: number, z: number, w: number, h: number, ry: number, seed: number, night: boolean) => {
    const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; S.add(g);
    e.add(e.tbox(w + 0.3, h + 0.3, 0.12, 1), M.trim, 0, 0, 0, g);
    const m = new THREE.MeshBasicMaterial({map: P.tex(skyline(seed, night)), fog: false});
    e.add(new THREE.PlaneGeometry(w, h), m, 0, 0, 0.07, g, false);
    box(0.08, h, 0.1, M.trim, 0, 0, 0.1, g, false); box(w, 0.08, 0.1, M.trim, 0, 0, 0.1, g, false);
    return g;
  };
  const lampOn = T('#7dffa0', {emissive: '#3cff7a', emissiveIntensity: 1.1}), lampOff = T('#3a4452'), lampRed = T('#ffb04a', {emissive: '#ff8a1c', emissiveIntensity: 1});
  const lamps: THREE.Mesh[] = [];
  const fans: THREE.Object3D[] = [];
  const fanAt = (p: THREE.Object3D, x: number, y: number, z: number, r: number) => {
    const g = new THREE.Group(); g.position.set(x, y, z); p.add(g);
    e.add(new THREE.CylinderGeometry(r, r, 0.04, 20), M.dark, 0, 0, 0, g, false).rotation.x = Math.PI / 2;
    for (let i = 0; i < 4; i++) { const b = e.add(new THREE.BoxGeometry(r * 0.2, r * 0.8, 0.03), T('#7e8896'), 0, 0, 0.03, g, false); b.rotation.z = i * Math.PI / 2; b.translateY(r * 0.4); }
    fans.push(g); return g;
  };

  // =============================== LOBBY ===============================
  const LB = LOBBY_BOX;
  room(LB, [0, 0, 0], M.plaster, M.carpet, M.cream);
  for (const [x, z] of [[-5.6, -1], [5.6, -1], [-5.6, 3.2], [5.6, 3.2]]) {                         // brass pillars
    e.add(new THREE.CylinderGeometry(0.36, 0.4, LB.h, 16), M.cream, x, LB.h / 2, z, S);
    e.add(new THREE.CylinderGeometry(0.44, 0.44, 0.2, 16), M.brass, x, 0.1, z, S); e.add(new THREE.CylinderGeometry(0.44, 0.44, 0.2, 16), M.brass, x, LB.h - 0.1, z, S);
    e.add(new THREE.CylinderGeometry(0.4, 0.4, 0.14, 16), M.brass, x, 1.2, z, S, false);
  }
  const chandeliers: THREE.Mesh[] = [];
  for (const [x, z] of [[-3.5, 0.5], [0.5, -0.5], [4, 1], [-1, 4.5]]) {
    e.add(new THREE.CylinderGeometry(0.02, 0.02, 0.9, 6), M.dark, x, LB.h - 0.45, z, S, false);
    e.add(new THREE.TorusGeometry(0.5, 0.05, 8, 20), M.brass, x, LB.h - 0.95, z, S, false).rotation.x = Math.PI / 2;
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; chandeliers.push(e.add(new THREE.SphereGeometry(0.09, 10, 8), T('#fff2c0', {emissive: '#ffd27a', emissiveIntensity: 1.2}), x + Math.cos(a) * 0.5, LB.h - 0.9, z + Math.sin(a) * 0.5, S, false)); }
    glow('255,225,160', 0.5, 2.4, x, LB.h - 1.0, z);
  }
  // vault door (FIREWALL): a thick round steel door with a wheel, in a brass frame
  const vd = new THREE.Group(); vd.position.set(VAULT[0], 0, VAULT[2]); S.add(vd);
  box(3.6, 3.8, 0.4, M.brass, 0, 1.9, 0.1, vd); box(3.0, 3.3, 0.5, M.dark, 0, 1.75, 0.15, vd, false);
  e.add(new THREE.CylinderGeometry(1.35, 1.35, 0.5, 32), T('#9aa6b4'), 0, 1.75, 0.5, vd).rotation.x = Math.PI / 2;
  e.add(new THREE.CylinderGeometry(1.1, 1.1, 0.2, 32), T('#b9c4d0'), 0, 1.75, 0.8, vd, false).rotation.x = Math.PI / 2;
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; e.add(new THREE.SphereGeometry(0.07, 8, 6), M.brass, Math.cos(a) * 1.25, 1.75 + Math.sin(a) * 1.25, 0.8, vd, false); }
  const wheel = new THREE.Group(); wheel.position.set(0, 1.75, 1.0); vd.add(wheel);
  e.add(new THREE.TorusGeometry(0.42, 0.05, 8, 20), M.brass, 0, 0, 0, wheel, false);
  for (let i = 0; i < 3; i++) { const sp = e.add(new THREE.BoxGeometry(0.84, 0.06, 0.06), M.brass, 0, 0, 0, wheel, false); sp.rotation.z = i * Math.PI / 3; }
  fans.push(wheel);
  signBoard(vd, 'FIREWALL', 0, 3.0, 0.9, 2.3, 0.62, {bg: '#1f2430', fg: '#ffe3a0', border: '#ffe3a0', aged: false});
  // slot machines along the back wall and the left wall
  const slotScreens: THREE.Mesh[] = [], slotMats: THREE.Material[] = [];
  const cols = [['#e84a5f', '#ffd9e0'], ['#3a8fe8', '#d6ecff'], ['#9a58e8', '#ecdcff'], ['#f0a020', '#fff0c8'], ['#2ab88a', '#d2fff0']];
  const slot = (x: number, z: number, ry: number, k: number) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; S.add(g);
    box(0.9, 1.7, 0.7, T(cols[k % 5][0]), 0, 0.85, 0, g); box(1.0, 0.25, 0.8, M.dark, 0, 1.8, 0, g);
    const sm = T('#fff6c8', {emissive: '#ffd24a', emissiveIntensity: 0.9}); slotMats.push(sm);
    slotScreens.push(e.add(new THREE.PlaneGeometry(0.7, 0.5), sm, 0, 1.25, 0.36, g, false));
    box(0.8, 0.12, 0.3, M.dark, 0, 0.8, 0.4, g, false);
    e.add(new THREE.SphereGeometry(0.07, 8, 6), T('#e84a5f'), 0.55, 1.1, 0.1, g, false); box(0.04, 0.4, 0.04, M.steel, 0.5, 1.0, 0.1, g, false);
    for (let i = 0; i < 3; i++) e.add(new THREE.SphereGeometry(0.05, 8, 6), T(cols[(k + i) % 5][1], {emissive: cols[(k + i) % 5][0], emissiveIntensity: 0.8}), -0.25 + i * 0.25, 1.74, 0.41, g, false);
  };
  for (let i = 0; i < 4; i++) slot(4.6 + i * 1.15, -4.7, 0, i + 1);
  for (let i = 0; i < 3; i++) slot(-7.0, -2.2 + i * 1.35, Math.PI / 2, i);
  for (let i = 0; i < 3; i++) slot(7.0, 2.0 + i * 1.35, -Math.PI / 2, i + 2);
  // front desk (right of the tank)
  const dk = new THREE.Group(); dk.position.set(DESK[0], 0, DESK[2]); S.add(dk);
  box(3.0, 1.1, 0.9, T('#7a3f2a'), 0, 0.55, 0, dk); box(3.2, 0.12, 1.1, M.brass, 0, 1.12, 0, dk); box(2.8, 0.5, 0.06, M.brass, 0, 0.6, 0.48, dk, false);
  box(0.5, 0.35, 0.05, M.dark, -0.7, 1.35, -0.1, dk); box(0.1, 0.1, 0.1, M.dark, -0.7, 1.2, -0.1, dk, false);
  e.add(new THREE.SphereGeometry(0.1, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), M.brass, 0.7, 1.18, 0.1, dk, false);
  signBoard(dk, 'WELCOME', 0.4, 1.9, -0.3, 1.5, 0.4, {bg: '#2a1a22', fg: '#ffd27a', border: '#ffd27a', aged: false});
  const lbench = new THREE.Group(); lbench.position.set(1.9, 0, -0.55); S.add(lbench);
  box(1.7, 0.45, 0.5, T('#3a4a6a'), 0, 0.225, 0, lbench); box(1.8, 0.08, 0.56, M.brass, 0, 0.47, 0, lbench, false);
  // windows with the city (more world), the server-room door on the right wall, rope stanchions, plants
  windowPic(-7.42, 2.3, 2.5, 2.2, 1.9, Math.PI / 2, 1, true); windowPic(7.42, 2.3, 5.5, 2.2, 1.9, -Math.PI / 2, 2, true); windowPic(-1.4, 2.4, -5.08, 1.5, 1.6, 0, 3, true);
  box(1.5, 2.6, 0.2, M.dark, 7.45, 1.3, -0.7, S, false); signBoard(S, 'SERVER ROOM', 7.3, 2.95, -0.7, 1.4, 0.35, {bg: '#1f2430', fg: '#9ffcc0', border: '#9ffcc0', aged: false}).rotation.y = -Math.PI / 2;
  for (let i = 0; i < 6; i++) { const x = -2.4 + i * 1.0, z = 3.0; e.add(new THREE.CylinderGeometry(0.05, 0.1, 0.9, 8), M.brass, x, 0.45, z, S); e.add(new THREE.SphereGeometry(0.1, 10, 8), M.brass, x, 0.95, z, S); }
  e.wire([-2.4, 0.9, 3.0], [2.6, 0.9, 3.0], 0.3, 0.03, T('#c8303a'));
  const plant = (x: number, z: number, s: number) => { e.add(new THREE.CylinderGeometry(0.28 * s, 0.22 * s, 0.5 * s, 12), T('#c8754a'), x, 0.25 * s, z, S); for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2; e.add(new THREE.ConeGeometry(0.12 * s, 0.9 * s, 6), T('#3f9a55'), x + Math.cos(a) * 0.15 * s, 0.9 * s, z + Math.sin(a) * 0.15 * s, S, false).rotation.set(Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5); } };
  plant(-6.6, 5.2, 1.4); plant(6.6, 6.2, 1.6); plant(2.2, 5.4, 1.1); plant(-3.6, 6.4, 1.2);
  // ceiling security cameras (the "cameras" of the script) with blinking lamps
  for (const [x, z, ry] of [[-6.8, -4.6, 0.8], [6.8, -4.6, -0.8], [-6.8, 6.8, 2.4]] as [number, number, number][]) {
    const g = new THREE.Group(); g.position.set(x, LB.h - 0.35, z); g.rotation.y = ry; S.add(g);
    box(0.2, 0.2, 0.2, M.dark, 0, 0.2, 0, g, false); box(0.3, 0.22, 0.55, T('#d8dde4'), 0, 0, 0.25, g); e.add(new THREE.CylinderGeometry(0.08, 0.08, 0.05, 12), M.dark, 0, 0, 0.55, g, false).rotation.x = Math.PI / 2;
    lamps.push(e.add(new THREE.SphereGeometry(0.035, 8, 6), lampRed, 0.1, 0.12, 0.2, g, false));
  }
  // the tank: stand, water, glass, gravel, castle, plants, fish
  const tk = new THREE.Group(); tk.position.set(TANK[0], 0, TANK[2]); S.add(tk);
  box(2.7, 0.85, 1.2, T('#3a3446'), 0, 0.425, 0, tk); box(2.6, 0.06, 1.1, M.brass, 0, 0.88, 0, tk);
  e.add(e.tbox(2.4, 1.2, 1.0, 1), T('#4fb4e0', {transparent: true, opacity: 0.42, depthWrite: false, emissive: '#2a7fc0', emissiveIntensity: 0.6}), 0, 1.5, 0, tk, false).userData.ndSkip = true;
  for (const [x, z, w, d] of [[-1.2, 0, 0.05, 1.0], [1.2, 0, 0.05, 1.0], [0, -0.5, 2.4, 0.05], [0, 0.5, 2.4, 0.05]]) e.add(new THREE.BoxGeometry(w, 1.2, d), M.glass, x, 1.5, z, tk, false).userData.ndSkip = true;
  for (const [x, z] of [[-1.2, -0.5], [1.2, -0.5], [-1.2, 0.5], [1.2, 0.5]]) box(0.07, 1.26, 0.07, M.dark, x, 1.5, z, tk, false);
  box(2.5, 0.08, 1.1, M.dark, 0, 2.14, 0, tk); box(2.2, 0.03, 0.7, T('#fffbe0', {emissive: '#fff2b0', emissiveIntensity: 1}), 0, 2.09, 0, tk, false);
  box(2.3, 0.12, 0.9, T('#d8c49a'), 0, 0.97, 0, tk, false);
  for (let i = 0; i < 5; i++) e.add(new THREE.SphereGeometry(0.08 + (i % 2) * 0.03, 8, 6), T(['#e84a5f', '#3a8fe8', '#f0a020', '#9a58e8', '#2ab88a'][i]), -0.9 + i * 0.4, 1.06, 0.2 - (i % 3) * 0.2, tk, false);
  const castle = new THREE.Group(); castle.position.set(-0.7, 1.03, -0.15); tk.add(castle);
  box(0.4, 0.3, 0.3, T('#c9b79a'), 0, 0.15, 0, castle); for (const dx of [-0.17, 0.17]) { e.add(new THREE.CylinderGeometry(0.07, 0.07, 0.5, 8), T('#c9b79a'), dx, 0.25, 0, castle); e.add(new THREE.ConeGeometry(0.1, 0.18, 8), T('#e84a5f'), dx, 0.58, 0, castle, false); }
  for (let i = 0; i < 4; i++) e.add(new THREE.CylinderGeometry(0.015, 0.03, 0.6 + i * 0.1, 6), T('#3f9a55'), 0.5 + i * 0.15, 1.35, 0.2 - i * 0.12, tk, false).rotation.z = 0.15 * (i - 1.5);
  const fishMesh = (col: string, s: number) => {
    const g = new THREE.Group(); const b = e.add(new THREE.SphereGeometry(0.1 * s, 12, 10), T(col), 0, 0, 0, g, false); b.scale.set(1.5, 1, 0.6);
    const tl = e.add(new THREE.ConeGeometry(0.09 * s, 0.18 * s, 4), T(col), -0.17 * s, 0, 0, g, false); tl.rotation.z = Math.PI / 2; tl.scale.set(1, 1, 0.3); tl.name = 'tail';
    e.add(new THREE.SphereGeometry(0.025 * s, 6, 6), T('#ffffff'), 0.12 * s, 0.03 * s, 0.05 * s, g, false); e.add(new THREE.SphereGeometry(0.012 * s, 6, 6), T('#111'), 0.14 * s, 0.03 * s, 0.065 * s, g, false);
    e.add(new THREE.SphereGeometry(0.025 * s, 6, 6), T('#ffffff'), 0.12 * s, 0.03 * s, -0.05 * s, g, false); e.add(new THREE.SphereGeometry(0.012 * s, 6, 6), T('#111'), 0.14 * s, 0.03 * s, -0.065 * s, g, false);
    tk.add(g); return g;
  };
  const fish: THREE.Group[] = ['#4a8fe8', '#e84a8f', '#2ab88a', '#f0d040', '#9a58e8'].map((c, i) => fishMesh(c, 1 + (i % 3) * 0.2));
  const goldfish = fishMesh('#ff9a1f', 2.1);                                                          // the fat goldfish with the bow tie
  e.add(new THREE.ConeGeometry(0.055, 0.1, 4), T('#7a3fc8'), 0.06, -0.1, 0, goldfish, false).rotation.z = -Math.PI / 2 - 0.2;
  e.add(new THREE.ConeGeometry(0.055, 0.1, 4), T('#7a3fc8'), 0.06, -0.1, 0, goldfish, false).rotation.z = Math.PI / 2 + 0.2;
  e.add(new THREE.SphereGeometry(0.03, 8, 6), T('#5a2ca0'), 0.06, -0.1, 0, goldfish, false);
  const goldLids = [0.11 * 2.1, -0.11 * 2.1].map((zz, i) => e.add(new THREE.SphereGeometry(0.058, 8, 6, 0, Math.PI * 2, 0, Math.PI / 2), T('#cc7410'), 0.25, 0.063, zz * (i ? 0.5 : 0.5) * 1.0 + (i ? -0.0 : 0.0), goldfish, false));
  goldLids.forEach((l, i) => { l.position.set(0.26, 0.07, i ? -0.11 : 0.11); l.scale.set(1, 0.9, 1); });
  const bubbles: THREE.Mesh[] = []; const bubMat = T('#e8f8ff', {transparent: true, opacity: 0.7, depthWrite: false});
  for (let i = 0; i < 14; i++) { const b = e.add(new THREE.SphereGeometry(0.035, 8, 6), bubMat, 0, 1.2, 0, tk, false); b.userData.ndSkip = true; bubbles.push(b); }
  glow('140,215,255', 0.5, 4.2, TANK[0], 1.5, TANK[2] + 0.9);
  // the smart thermometer, clipped on the front glass: a slim stick, an LCD, a status LED, a hinged door panel
  const th = new THREE.Group(); th.position.set(...THERMO); S.add(th);
  box(0.16, 0.62, 0.05, T('#e8ecf2'), 0, 0, 0, th); box(0.1, 0.14, 0.02, T('#fff7c8', {emissive: '#ffd24a', emissiveIntensity: 0.9}), 0, 0.14, 0.03, th, false);
  e.add(new THREE.SphereGeometry(0.06, 10, 8), T('#8ad0ff'), 0, -0.34, 0, th, false); e.add(new THREE.CylinderGeometry(0.012, 0.012, 0.3, 6), T('#e8503a'), 0, -0.17, 0.03, th, false);
  const ledGreen = T('#7dffa0', {emissive: '#3cff7a', emissiveIntensity: 1.2}), ledRed = T('#ff6a4a', {emissive: '#ff4a2a', emissiveIntensity: 1.3});
  const thermoLed = e.add(new THREE.SphereGeometry(0.03, 10, 8), ledGreen, 0.04, 0.26, 0.04, th, false);
  const thermoInside = e.add(new THREE.PlaneGeometry(0.1, 0.2), T('#fff0a0', {emissive: '#ffe26a', emissiveIntensity: 1.4}), 0, -0.05, 0.03, th, false); thermoInside.visible = false;
  const thermoDoor = new THREE.Group(); thermoDoor.position.set(-0.05, -0.05, 0.04); th.add(thermoDoor);
  box(0.1, 0.2, 0.015, T('#cfd6e0'), 0.05, 0, 0, thermoDoor, false);
  const thermoGlow = glow('255,240,170', 0.9, 0.9, THERMO[0], THERMO[1], THERMO[2] + 0.12);
  const tag = new THREE.Group(); tag.position.set(THERMO[0] + 0.02, THERMO[1] - 0.75, THERMO[2] + 0.04); S.add(tag);
  e.wire([0, 0.42, 0], [0, 0.16, 0], 0, 0.006, M.dark, tag);
  signBoard(tag, 'SMART THERMOMETER', 0, 0, 0.0, 0.62, 0.22, {bg: '#fff7d0', fg: '#2a2030', border: '#2a2030', aged: false});
  // the hook placard: the headline, hanging over the tank where frame 0 and the Shorts feed can read it
  const placard = new THREE.Group(); placard.position.set(-0.2, 3.15, -2.25); S.add(placard);
  e.wire([-0.9, 0.55, 0], [-0.9, 1.3, 0], 0, 0.012, M.dark, placard); e.wire([0.9, 0.55, 0], [0.9, 1.3, 0], 0, 0.012, M.dark, placard);
  signBoard(placard, 'FORTRESS BEATEN', 0, 0.0, 0, 2.2, 1.0, {bg: '#fff3c4', fg: '#2a2030', sub: 'BY A FISH TANK', border: '#c8303a', aged: false});
  // the beacon (alarm light) over the vault door: red pulse at dawn
  const beacon = new THREE.Group(); beacon.position.set(VAULT[0], 4.0, VAULT[2] + 0.5); S.add(beacon);
  const beaconMat = T('#ff6a4a', {emissive: '#ff3a1c', emissiveIntensity: 1.3}), beaconOff = T('#8a4a40');
  e.add(new THREE.CylinderGeometry(0.2, 0.25, 0.1, 14), M.dark, 0, 0, 0, beacon, false);
  const dome = e.add(new THREE.SphereGeometry(0.2, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), beaconOff, 0, 0.05, 0, beacon, false);
  const beam = ndSkip(e.add(new THREE.ConeGeometry(0.7, 2.6, 16, 1, true), new THREE.MeshBasicMaterial({color: '#ff7a5a', transparent: true, opacity: 0.18, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, fog: false}), 0, 0.2, 1.3, beacon, false));
  beam.rotation.x = Math.PI / 2; beam.visible = false; (dome.userData as {beacon?: boolean}).beacon = true;
  const beaconGlow = glow('255,90,60', 0.8, 2.6, VAULT[0], 4.1, VAULT[2] + 0.7);

  // =============================== HIDEOUT ===============================
  room(HIDE_BOX, HIDE, M.brick, M.planks, M.conc);
  const hd = new THREE.Group(); hd.position.set(...HIDE); S.add(hd);
  box(3.4, 0.1, 1.2, M.wood, 0, 0.9, -2.5, hd); for (const x of [-1.6, 1.6]) box(0.1, 0.9, 1.1, M.dark, x, 0.45, -2.5, hd);
  const screens: THREE.Mesh[] = [];
  for (let i = 0; i < 3; i++) {
    const x = -1.1 + i * 1.1, g = new THREE.Group(); g.position.set(x, 0.95, -2.5); g.rotation.y = (1 - i) * 0.25; hd.add(g);
    box(0.7, 0.04, 0.5, T('#9aa2ae'), 0, 0.02, 0.12, g, false);
    const sm = new THREE.MeshBasicMaterial({map: P.tex(screenTex(i)), fog: false}); screens.push(e.add(new THREE.PlaneGeometry(0.64, 0.4), sm, 0, 0.27, -0.1, g, false));
    box(0.7, 0.46, 0.03, T('#2a2f3a'), 0, 0.27, -0.13, g, false); glow('130,200,255', 0.35, 1.5, HIDE[0] + x, 1.3, HIDE[2] - 2.2);
  }
  for (let i = 0; i < 3; i++) box(0.32, 0.18, 0.28, T(['#e8e0c8', '#f2a03a', '#d8d0b8'][i]), -1.5 + i * 0.25, 1.04 + (i % 2) * 0.16, -2.15 + (i % 2) * 0.2, hd, false);
  for (const [x, z] of [[-2.8, 0.4], [-2.4, 1.2], [3.0, -1.2]]) box(0.34, 0.2, 0.26, T('#e8e0c8'), x, 0.1, z, hd, false);
  e.add(new THREE.CylinderGeometry(0.2, 0.2, 0.3, 12), T('#f2a03a'), 3.0, 0.15, 1.0, hd);
  const mapT = new THREE.Group(); mapT.position.set(-2.4, 2.0, -3.4); hd.add(mapT);
  box(1.9, 1.3, 0.05, M.trim, 0, 0, 0, mapT, false); e.add(new THREE.PlaneGeometry(1.8, 1.2), e.toon({map: P.tex(P.globe(4))}), 0, 0, 0.03, mapT, false);
  for (const [x, y] of [[0.5, 0.3], [-0.2, -0.1]]) e.add(new THREE.SphereGeometry(0.05, 8, 6), T('#f0b020'), x, y, 0.08, mapT, false);
  windowPic(HIDE[0] + 3.9, 1.9, HIDE[2] + 0.5, 1.6, 1.4, -Math.PI / 2, 5, true);
  const hfan = new THREE.Group(); hfan.position.set(HIDE[0], 3.05, HIDE[2] + 0.5); S.add(hfan); e.add(new THREE.CylinderGeometry(0.02, 0.02, 0.3, 6), M.dark, 0, 0.2, 0, hfan, false);
  for (let i = 0; i < 4; i++) { const b = e.add(new THREE.BoxGeometry(0.9, 0.025, 0.2), T('#7a6a5a'), 0, 0, 0, hfan, false); b.rotation.y = i * Math.PI / 2; b.translateX(0.5); }
  fans.push(hfan);
  for (let i = 0; i < 4; i++) e.wire([HIDE[0] - 1.8 + i * 0.5, 0.9, HIDE[2] - 2.2], [HIDE[0] - 2.6 + i * 0.8, 0.02, HIDE[2] - 1.2 + i * 0.3], 0.1, 0.02, T(['#2f5f8a', '#c8303a', '#2f7a5a', '#e8c040'][i]));
  const hlamp = new THREE.Group(); hlamp.position.set(HIDE[0] + 3.0, 0, HIDE[2] - 2.6); S.add(hlamp);
  e.add(new THREE.CylinderGeometry(0.03, 0.03, 1.5, 6), M.dark, 0, 0.75, 0, hlamp); e.add(new THREE.ConeGeometry(0.3, 0.3, 14, 1, true), T('#ffe0a0', {emissive: '#ffb84a', emissiveIntensity: 0.9, side: THREE.DoubleSide}), 0, 1.55, 0, hlamp, false);
  glow('255,200,120', 0.45, 2.2, HIDE[0] + 3.0, 1.45, HIDE[2] - 2.5);

  // =============================== DATA CENTER ===============================
  const DB = DC_BOX; room(DB, DC, M.dcWall, M.tile, M.conc);
  const rackTex = e.texMat(rackFace(), 1, 1, '#ffffff');
  const rack = (x: number, z: number, ry: number) => {
    const g = new THREE.Group(); g.position.set(DC[0] + x, 0, DC[2] + z); g.rotation.y = ry; S.add(g);
    box(0.95, 2.5, 0.8, M.dark, 0, 1.25, 0, g); e.add(new THREE.PlaneGeometry(0.85, 2.3), rackTex, 0, 1.25, 0.41, g, false);
    for (let k = 0; k < 4; k++) lamps.push(e.add(new THREE.SphereGeometry(0.04, 8, 6), lampOff, -0.3 + k * 0.2, 2.42, 0.42, g, false));
    for (let k = 0; k < 3; k++) lamps.push(e.add(new THREE.SphereGeometry(0.04, 8, 6), lampOff, -0.3 + k * 0.2, 0.2, 0.42, g, false));
    fanAt(g, 0.25, 1.9, 0.42, 0.14); fanAt(g, -0.25, 1.9, 0.42, 0.14);
  };
  for (let i = 0; i < 5; i++) { rack(-4.3, -3 + i * 1.5, Math.PI / 2); rack(4.3, -3 + i * 1.5, -Math.PI / 2); }
  for (let i = 0; i < 3; i++) rack(-3 + i * 1.1, 5.0, Math.PI);
  const cab = new THREE.Group(); cab.position.set(...CABINET); S.add(cab);
  box(2.5, 2.7, 0.9, T('#6b5a2a'), 0, 1.35, 0, cab); box(2.3, 2.4, 0.06, T('#2a2432'), 0, 1.3, 0.48, cab, false); box(2.6, 0.12, 1.0, M.brass, 0, 2.75, 0, cab, false);
  for (let i = 0; i < 4; i++) box(1.0, 0.4, 0.04, M.brass, i % 2 ? 0.55 : -0.55, 0.6 + Math.floor(i / 2) * 0.8, 0.52, cab, false);
  box(0.12, 0.3, 0.1, M.brass, 0.0, 1.3, 0.54, cab, false);
  signBoard(cab, 'HIGH ROLLERS', 0, 2.2, 0.55, 1.9, 0.5, {bg: '#1f1a2a', fg: '#ffd27a', border: '#ffd27a', glow: '#ffb84a', aged: false});
  glow('255,200,110', 0.35, 3.4, CABINET[0], 1.6, CABINET[2] + 0.9);
  const gd = new THREE.Group(); gd.position.set(DC[0] + 3.4, 0, DC[2] - 3.9); S.add(gd);
  box(0.1, 2.6, 0.1, M.steel, -0.65, 1.3, 0, gd); box(0.1, 2.6, 0.1, M.steel, 0.65, 1.3, 0, gd); box(1.4, 0.1, 0.1, M.steel, 0, 2.6, 0, gd);
  ndSkip(e.add(new THREE.BoxGeometry(1.2, 2.5, 0.04), M.glass, 0, 1.25, 0, gd, false)); e.add(new THREE.PlaneGeometry(1.1, 2.4), new THREE.MeshBasicMaterial({map: P.tex(skyline(9, true)), fog: false}), 0, 1.25, -0.2, gd, false);
  signBoard(gd, 'STAFF ONLY', 0, 2.95, 0.05, 1.1, 0.26, {bg: '#c8303a', fg: '#ffffff', aged: false});
  for (let i = 0; i < 3; i++) { const c = e.wire([DC[0] - 4.9, 3.5 + i * 0.1, DC[2] - 3 + i * 1.6], [DC[0] + 4.9, 3.5 + i * 0.1, DC[2] - 3 + i * 1.2], 0.5, 0.04, T(['#2f5f8a', '#7a3f6a', '#2f7a5a'][i])); void c; }
  const bench = new THREE.Group(); bench.position.set(DC[0] - 2.6, 0, DC[2] + 2.8); S.add(bench);
  box(1.6, 0.45, 0.6, T('#3a4a6a'), 0, 0.22, 0.4, bench); box(1.6, 0.9, 0.12, T('#3a4a6a'), 0, 0.7, 0, bench, false); box(0.9, 0.1, 0.5, M.wood, 0, 0.75, -0.9, bench);
  const zzz: THREE.Mesh[] = [];
  for (let i = 0; i < 3; i++) { const zc = P.canvas(128, 128); zc[1].font = '110px "Lilita One"'; zc[1].textAlign = 'center'; zc[1].textBaseline = 'middle'; zc[1].lineWidth = 14; zc[1].strokeStyle = '#1b1822'; zc[1].strokeText('Z', 64, 70); zc[1].fillStyle = '#ffffff'; zc[1].fillText('Z', 64, 70);
    const z = ndSkip(new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.3), new THREE.MeshBasicMaterial({map: P.tex(zc[0]), transparent: true, alphaTest: 0.3, depthWrite: false, fog: false, side: THREE.DoubleSide}))); z.visible = false; S.add(z); zzz.push(z); }
  const nightMats = [0, 1, 2, 3].map((i) => signTex(['NIGHT 1', 'NIGHT 2', 'NIGHT 3', 'NIGHT 4'][i], {w: 512, h: 256, bg: '#1f1a2a', fg: '#ffd27a', border: '#ffd27a', aged: false}));
  const nightSign = e.add(new THREE.PlaneGeometry(1.5, 0.6), nightMats[0], DC[0], 3.35, DC[2] - 3.0, S, false);
  const sizeSign = new THREE.Group(); sizeSign.position.set(DC[0] + 2.4, 2.9, DC[2] - 2.4); S.add(sizeSign);
  signBoard(sizeSign, '10 GB', 0, 0, 0, 1.5, 0.7, {bg: '#fff3c4', fg: '#2a2030', border: '#c8303a', aged: false});
  const cables2: THREE.Object3D[] = [];

  // the cable from the thermometer to the server room (two halves, it snaps at "cuts the connection")
  const lobPts: V3[] = [[0.7, 1.5, -2.03], [0.82, 0.9, -2.0], [0.98, 0.12, -1.85], [2.4, 0.03, -1.6], [4.5, 0.03, -1.2], [6.2, 0.03, -0.9], [7.3, 0.2, -0.7]];
  const cableCurve = new THREE.CatmullRomCurve3(lobPts.map((p) => new THREE.Vector3(...p)));
  const part = (u0: number, u1: number) => {
    const g = new THREE.Group(); S.add(g); const pts: THREE.Vector3[] = []; for (let i = 0; i <= 14; i++) pts.push(cableCurve.getPointAt(u0 + (u1 - u0) * i / 14));
    e.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.028, 6), T('#2b2836'), 0, 0, 0, g, false); return g;
  };
  const cableA = part(0, 0.3), cableB = part(0.3, 1);
  const dcPts: V3[] = [D(-4.9, 0.25, 2.0), D(-3.4, 0.03, 1.6), D(-1.6, 0.03, 0.4), D(0, 0.03, -1.3), D(0, 0.25, -3.0)];
  const dcCurve = new THREE.CatmullRomCurve3(dcPts.map((p) => new THREE.Vector3(...p)));
  e.add(new THREE.TubeGeometry(dcCurve, 48, 0.03, 6), T('#2b2836'), 0, 0, 0, S, false);
  for (let i = 0; i < 6; i++) { const p = dcCurve.getPointAt(0.1 + i * 0.16); e.add(new THREE.SphereGeometry(0.05, 8, 6), T('#2fa39a'), p.x, p.y + 0.01, p.z, S, false); }
  for (let i = 0; i < 6; i++) { const p = cableCurve.getPointAt(0.35 + i * 0.1); e.add(new THREE.SphereGeometry(0.045, 8, 6), T('#2fa39a'), p.x, p.y + 0.01, p.z, S, false); }
  const finCurve = new THREE.CatmullRomCurve3([F(-14, 14, -10), F(-6, 8, -4), F(-2, 4, -1), F(0, 2.5, 0.1)].map((p) => new THREE.Vector3(...p)));

  // =============================== FINLAND ===============================
  e.add(new THREE.CylinderGeometry(60, 60, 0.4, 40), T('#e8f0fa'), FIN[0], -0.2, FIN[2], S, false);
  for (let i = 0; i < 14; i++) { const a = i * 2.4, r = 9 + (i % 5) * 4, x = FIN[0] + Math.cos(a) * r, z = FIN[2] - 6 + Math.sin(a) * r * 0.6 - 4;
    e.add(new THREE.CylinderGeometry(0.1, 0.14, 0.9, 6), T('#6a4a2a'), x, 0.45, z, S); for (let k = 0; k < 3; k++) e.add(new THREE.ConeGeometry(1.1 - k * 0.28, 1.5, 8), T(k % 2 ? '#2f7a5a' : '#2a6a4f'), x, 1.4 + k * 0.9, z, S); }
  for (let i = 0; i < 8; i++) e.add(new THREE.SphereGeometry(0.5 + (i % 3) * 0.2, 10, 8), T('#f4f8ff'), FIN[0] - 7 + i * 2.1, 0.1, FIN[2] + 4 + (i % 3) * 1.5, S).scale.set(1.4, 0.5, 1);
  const fb = new THREE.Group(); fb.position.set(...FINBOX); S.add(fb);
  box(1.6, 1.2, 1.2, T('#3a4a6a'), 0, 0.6, 0, fb); box(1.5, 1.1, 0.06, T('#2fd0c8', {emissive: '#2fd0c8', emissiveIntensity: 0.7}), 0, 0.6, 0.62, fb, false);
  signBoard(fb, 'FINLAND', 0, 1.65, 0.0, 1.5, 0.45, {bg: '#ffffff', fg: '#1f4fa8', border: '#1f4fa8', aged: false});
  for (let i = 0; i < 3; i++) e.add(new THREE.SphereGeometry(0.05, 8, 6), lampOn, -0.4 + i * 0.4, 1.28, 0.62, fb, false);
  const finGlow = glow('90,255,230', 0.5, 4.5, FIN[0], 0.9, FIN[2] + 0.8);
  e.add(new THREE.SphereGeometry(3, 20, 14), new THREE.MeshBasicMaterial({color: '#fff8e0', fog: false}), FIN[0] + 22, 30, FIN[2] - 40, S, false).userData.ndSkip = true;
  for (let i = 0; i < 5; i++) { const a = ndSkip(new THREE.Mesh(new THREE.PlaneGeometry(40, 10), new THREE.MeshBasicMaterial({color: ['#4af0a0', '#4ac8f0', '#a070f0'][i % 3], transparent: true, opacity: 0.16, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, side: THREE.DoubleSide}))); a.position.set(FIN[0] - 30 + i * 14, 24 + (i % 2) * 3, FIN[2] - 38); a.rotation.z = (i - 2) * 0.1; S.add(a); }
  const snow: THREE.Mesh[] = []; const snowMat = T('#ffffff');
  for (let i = 0; i < 40; i++) snow.push(ndSkip(e.add(new THREE.SphereGeometry(0.05, 6, 5), snowMat, 0, -50, 0, S, false)));
  const streams: THREE.Mesh[] = [];

  // =============================== OFFICE (the plumber's building) ===============================
  const OB = OFF_BOX; room(OB, OFFICE, M.cream, e.texMat(carpet(), 6, 2), M.conc);
  const offs = ['IT', 'SALES', 'PAYROLL', 'VAULT'];
  for (let i = 0; i < 4; i++) {
    const x = OFFICE[0] - 6.6 + i * 4.4, z = OFFICE[2] - 3.4, g = new THREE.Group(); g.position.set(x, 0, z); S.add(g);
    box(3.6, 0.06, 2.4, T(['#9fb7d8', '#d8c8a0', '#a8d0b0', '#d0a8c8'][i]), 0, 0.03, 0.2, g, false);
    box(1.6, 0.08, 0.8, M.wood, 0, 0.8, -0.6, g); box(0.08, 0.8, 0.7, M.dark, -0.7, 0.4, -0.6, g); box(0.08, 0.8, 0.7, M.dark, 0.7, 0.4, -0.6, g);
    box(0.6, 0.4, 0.05, T('#2a2f3a'), 0.2, 1.1, -0.8, g, false); e.add(new THREE.PlaneGeometry(0.54, 0.34), T('#9ff0ff', {emissive: '#5ad0ff', emissiveIntensity: 0.8}), 0.2, 1.1, -0.77, g, false);
    box(0.05, 2.2, 2.2, M.glass, 1.8, 1.1, 0.2, g, false).userData.ndSkip = true; box(0.06, 2.3, 0.06, M.steel, 1.8, 1.15, 1.3, g, false);
    signBoard(g, offs[i], 0, 2.7, -0.9, 1.2, 0.36, {bg: '#1f2430', fg: '#e8f0ff', border: '#e8f0ff', aged: false});
  }
  windowPic(OFFICE[0] - 8.9, 2.3, OFFICE[2], 2.2, 1.6, Math.PI / 2, 11, false); windowPic(OFFICE[0] + 8.9, 2.3, OFFICE[2], 2.2, 1.6, -Math.PI / 2, 12, false);
  for (const x of [-7.5, 0, 7.5]) { e.add(new THREE.CylinderGeometry(0.22, 0.18, 0.4, 10), T('#c8754a'), OFFICE[0] + x, 0.2, OFFICE[2] + 2.8); e.add(new THREE.SphereGeometry(0.32, 10, 8), T('#3f9a55'), OFFICE[0] + x, 0.7, OFFICE[2] + 2.8, S, false); }

  // =============================== FX pools (all real 3D) ===============================
  const dots: THREE.Mesh[] = [];
  for (let i = 0; i < 60; i++) { const big = i < 4; dots.push(ndSkip(e.add(new THREE.SphereGeometry(big ? 0.1 - i * 0.012 : 0.05, 10, 8), T(big ? '#ffb040' : '#5fffb0', {emissive: big ? '#ff8a1c' : '#2fe8a0', emissiveIntensity: 1}), 0, -50, 0, S, false))); }
  const marks: THREE.Group[] = [];
  for (let i = 0; i < 4; i++) { const m = new THREE.Group(); m.visible = false; S.add(m); e.add(new THREE.CapsuleGeometry(0.05, 0.22, 4, 8), T('#ffcc33'), 0, 0.2, 0, m); e.add(new THREE.SphereGeometry(0.055, 10, 8), T('#ffcc33'), 0, -0.04, 0, m); marks.push(m); }
  const sparks = new THREE.Group(); sparks.visible = false; S.add(sparks);
  for (let i = 0; i < 8; i++) { const c = e.add(new THREE.ConeGeometry(0.03, 0.22, 6), T('#fff2a0', {emissive: '#ffcc33', emissiveIntensity: 0.8}), 0, 0, 0, sparks, false); c.rotation.z = (i / 8) * Math.PI * 2; c.translateY(0.16); }
  const chat: THREE.Group[] = ['HI!', 'HELLO?', 'DATA?'].map((t) => { const g = new THREE.Group(); g.visible = false; S.add(g); signBoard(g, t, 0, 0, 0, 0.7, 0.3, {bg: '#ffffff', fg: '#2a2030', border: '#2a2030', aged: false}); return g; });
  const guests: THREE.Group[] = []; const moth: THREE.Mesh[] = [];
  for (let i = 0; i < 4; i++) moth.push(ndSkip(e.add(new THREE.SphereGeometry(0.03, 6, 5), T('#2a2430'), 0, -50, 0, S, false)));
  const hint = new THREE.Group(); S.add(hint);
  // the ONE red ring: a hand-drawn loop (story.ts rebuilds its geometry as it draws)
  const ring = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({color: ACCENT, depthTest: false, depthWrite: false, transparent: true, fog: false, side: THREE.DoubleSide}));
  ring.renderOrder = 50; ring.frustumCulled = false; ring.userData.ndSkip = true; ring.visible = false; S.add(ring);

  return {fish, goldfish, goldLids, bubbles, slotScreens, slotMats, thermoDoor, thermoLed, ledGreen, ledRed, thermoGlow, thermoInside, glows, dots, ring, placard, chandeliers,
    cableA, cableB, cableCurve, dcCurve, finCurve, beacon, beam, beaconGlow, beaconMat, beaconOff, fans, lamps, lampOn, lampOff, lampRed, zzz, marks, sparks, chat,
    nightSign, nightMats, sizeSign, screens, snow, finGlow, guests, hint, tag, cables2, streams, moth};
}

// ---------- painted textures ----------
function carpet() {
  const [c, g] = P.canvas(256, 256);
  g.fillStyle = '#7a1f3a'; g.fillRect(0, 0, 256, 256);
  g.strokeStyle = '#e8b84a'; g.lineWidth = 6;
  for (const [x, y] of [[128, 128], [0, 0], [256, 0], [0, 256], [256, 256]]) { g.beginPath(); g.moveTo(x, y - 90); g.lineTo(x + 90, y); g.lineTo(x, y + 90); g.lineTo(x - 90, y); g.closePath(); g.stroke(); }
  g.fillStyle = '#1f6a8a'; g.beginPath(); g.arc(128, 128, 26, 0, 7); g.fill(); g.strokeStyle = '#e8b84a'; g.lineWidth = 4; g.stroke();
  g.fillStyle = 'rgba(255,220,160,.18)'; for (const [x, y] of [[40, 128], [216, 128], [128, 40], [128, 216]]) { g.beginPath(); g.arc(x, y, 12, 0, 7); g.fill(); }
  return c;
}
function tiles() {
  const [c, g] = P.canvas(128, 128);
  g.fillStyle = '#c8d4e0'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#aebccb'; g.fillRect(0, 0, 64, 64); g.fillRect(64, 64, 64, 64);
  g.strokeStyle = '#8898aa'; g.lineWidth = 3; g.strokeRect(0, 0, 128, 128); return c;
}
function skyline(seed: number, night: boolean) {
  const [c, g] = P.canvas(256, 256), r = P.rng(seed * 7 + 3);
  const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, night ? '#1d2a78' : '#7fb0ee'); gr.addColorStop(1, night ? '#6a5ab8' : '#f4dcc0'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 9; i++) { const x = i * 30 - 6, h = 60 + r() * 120; g.fillStyle = night ? '#2a2850' : '#6a7aa0'; g.fillRect(x, 256 - h, 28, h);
    for (let k = 0; k < 14; k++) { g.fillStyle = night ? (r() > 0.4 ? '#ffd27a' : '#3a3a6a') : '#c8dcf4'; g.fillRect(x + 4 + (k % 3) * 8, 256 - h + 8 + Math.floor(k / 3) * 14, 5, 7); } }
  if (night) { g.fillStyle = '#fff8e0'; g.beginPath(); g.arc(200, 50, 16, 0, 7); g.fill(); }
  return c;
}
function rackFace() {
  const [c, g] = P.canvas(256, 512);
  g.fillStyle = '#4a5468'; g.fillRect(0, 0, 256, 512);
  for (let r = 0; r < 12; r++) { g.fillStyle = '#323a4a'; g.fillRect(12, 14 + r * 40, 232, 30); for (let k = 0; k < 6; k++) { g.fillStyle = '#c9d2d8'; g.fillRect(24 + k * 30, 22 + r * 40, 18, 12); } g.fillStyle = r % 3 ? '#3cff7a' : '#4a5468'; g.fillRect(210, 24 + r * 40, 12, 12); }
  return c;
}
function screenTex(i: number) {
  const [c, g] = P.canvas(256, 160);
  g.fillStyle = '#10182c'; g.fillRect(0, 0, 256, 160);
  if (i === 1) {                                      // the middle laptop shows the fish tank with the little thermometer
    g.fillStyle = '#2a7fc0'; g.fillRect(30, 20, 150, 90); g.fillStyle = '#ff9a1f'; g.beginPath(); g.ellipse(80, 66, 18, 10, 0, 0, 7); g.fill(); g.fillStyle = '#e8ecf2'; g.fillRect(150, 30, 10, 60);
    g.fillStyle = '#ffd24a'; g.fillRect(148, 36, 14, 10); g.fillStyle = '#9ffcc0'; g.font = '16px "Lilita One"'; g.fillText('TANK-CAM  22.4 C', 30, 135);
  } else { g.fillStyle = '#5fffb0'; for (let k = 0; k < 9; k++) g.fillRect(14, 14 + k * 15, 40 + ((k * 53 + i * 31) % 150), 7); }
  return c;
}
