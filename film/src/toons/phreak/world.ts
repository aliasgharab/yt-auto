// World for the "phreak" test Short: a 1960s street corner at golden hour, plus the floating globe.
// Street runs along x; shop fronts face +z at z = -1.5; the booth stands on the sidewalk at x = 0.
import * as THREE from 'three';
import {ToonEngine} from '../../toon/engine';
import * as P from '../../toon/paint';
import {V3} from '../../toon/motion';

export const SIDEWALK = 0.15;
export const BOOTH: V3 = [0, SIDEWALK, 0.4];
export const POLE: V3 = [2.6, 0, 2.3];
export const WIRE_Y = 7.7;
export const GLOBE: V3 = [128, 24, 4];

export type World = {
  rings: THREE.Mesh[]; tagFront: THREE.Mesh; tagGroup: THREE.Group; birds: THREE.Group[]; coins: THREE.Mesh[];
  steam: THREE.Mesh[]; flag: THREE.Mesh; spark: THREE.Group; marks: THREE.Group[]; stack: THREE.Group; globe: THREE.Group;
  tagFree: THREE.Material; tagPrice: THREE.Material; boothWire: THREE.CatmullRomCurve3; mainWire: THREE.CatmullRomCurve3;
};

export function buildWorld(e: ToonEngine): World {
  const T = (c: string, extra: THREE.MeshToonMaterialParameters = {}) => e.toon({color: c, ...extra});
  const M = {
    brick: e.texMat(P.brick(1), 1, 1), brick2: e.texMat(P.brick(2, 28, 40, 58), 1, 1), brick3: e.texMat(P.brick(3, 18, 30, 52), 1, 1),
    mint: e.texMat(P.clapboard(4, 160, 34, 70), 1, 1), blue: e.texMat(P.clapboard(5, 210, 26, 66), 1, 1), cream: e.texMat(P.clapboard(6, 42, 40, 80), 1, 1),
    walk: e.texMat(P.sidewalk(7), 1, 1), road: e.texMat(P.asphalt(8), 60, 6), wood: e.texMat(P.planks(9), 1, 1),
    trim: T('#f4ecd8'), trimDark: T('#3c3346'), glass: T('#2c3c5c'), glassLit: T('#ffd79a', {emissive: '#b8741c', emissiveIntensity: 0.6}),
    metal: T('#9fb7c2'), dark: T('#2f2c38'), pole: T('#7a5838'), roof: e.texMat(P.shingles(10), 2, 2),
  };
  const S = e.scene;
  // ---------- ground ----------
  const road = e.add(new THREE.PlaneGeometry(600, 60), M.road, 0, 0, 32.6, S, false); road.rotation.x = -Math.PI / 2;
  const lane = e.add(new THREE.PlaneGeometry(600, 0.14), T('#f2d36b'), 0, 0.005, 9.5, S, false); lane.rotation.x = -Math.PI / 2;
  e.add(e.tbox(600, SIDEWALK, 4.2, 2), M.walk, 0, SIDEWALK / 2, 0.5, S, false);
  e.add(e.tbox(600, 0.2, 0.22, 1), T('#bdb3a6'), 0, 0.1, 2.66, S, false);
  e.add(e.tbox(600, SIDEWALK, 4.2, 2), M.walk, 0, SIDEWALK / 2, 21, S, false);    // far sidewalk
  const manhole = e.add(new THREE.CylinderGeometry(0.42, 0.42, 0.03, 24), T('#4a4650'), 6.5, 0.015, 6.2, S, false); manhole.receiveShadow = true;

  // ---------- buildings (real architecture: trims, mullions, cornices, signs) ----------
  const windowAt = (parent: THREE.Object3D, x: number, y: number, z: number, w = 1.1, h = 1.5, lit = false) => {
    e.add(e.tbox(w + 0.24, h + 0.24, 0.12, 1), M.trim, x, y, z, parent);
    e.add(new THREE.BoxGeometry(w, h, 0.06), lit ? M.glassLit : M.glass, x, y, z + 0.05, parent, false);
    e.add(new THREE.BoxGeometry(0.07, h, 0.08), M.trim, x, y, z + 0.08, parent, false);
    e.add(new THREE.BoxGeometry(w, 0.07, 0.08), M.trim, x, y + h * 0.1, z + 0.08, parent, false);
    e.add(e.tbox(w + 0.4, 0.12, 0.3, 1), M.trim, x, y - h / 2 - 0.16, z + 0.1, parent);        // sill
  };
  const signBoard = (parent: THREE.Object3D, text: string, x: number, y: number, z: number, w: number, h: number, o: Parameters<typeof P.sign>[1] = {}) => {
    const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g);
    e.add(e.tbox(w + 0.12, h + 0.12, 0.1, 1), M.trimDark, 0, 0, 0, g);
    const face = e.add(new THREE.PlaneGeometry(w, h), e.toon({map: P.tex(P.sign(text, {w: Math.round(512 * w / h * 0.5) * 2 || 512, h: 256, ...o}))}), 0, 0, 0.06, g, false);
    face.userData.ndSkip = false; return g;
  };
  const building = (x0: number, x1: number, h: number, mat: THREE.Material, floors: number, lit = 0) => {
    const g = new THREE.Group(); g.position.set((x0 + x1) / 2, 0, -1.5 - 4); S.add(g);
    const w = x1 - x0;
    e.add(e.tbox(w, h, 8, 2), mat, 0, h / 2, 0, g);
    e.add(e.tbox(w + 0.5, 0.45, 8.5, 1), M.trim, 0, h + 0.2, 0.2, g);                  // cornice
    e.add(e.tbox(w + 0.2, 0.25, 8.2, 1), M.trimDark, 0, h - 0.25, 0.1, g);
    const cols = Math.max(1, Math.floor(w / 2.1));
    for (let fl = 1; fl < floors; fl++) for (let i = 0; i < cols; i++) {
      windowAt(g, -w / 2 + (i + 0.5) * (w / cols), 1.0 + fl * 2.9, 4.02, 1.0, 1.5, ((i + fl + lit) % 3) === 0);
    }
    return g;
  };
  // grocery (left of the booth)
  const groc = building(-10, -3, 6.6, M.brick, 2);
  e.add(e.tbox(5.2, 2.4, 0.1, 1), M.trimDark, -0.6, 1.5, 4.02, groc);
  e.add(new THREE.BoxGeometry(4.8, 2.1, 0.06), M.glassLit, -0.6, 1.5, 4.08, groc, false);
  for (const xx of [-2.2, -0.6, 1.0]) e.add(new THREE.BoxGeometry(0.08, 2.1, 0.1), M.trimDark, xx, 1.5, 4.1, groc, false);
  e.add(e.tbox(1.1, 2.4, 0.14, 1), M.wood, 2.6, 1.35, 4.04, groc);                            // door
  const aw = e.add(new THREE.PlaneGeometry(6.6, 1.5), e.toon({map: P.tex(P.awning('#2f8f83', '#f6ecd4')), side: THREE.DoubleSide, alphaTest: 0.5}), 0, 3.05, 4.65, groc, true);
  aw.rotation.x = -0.75;
  signBoard(groc, 'FRESH GROCERIES', 0, 4.25, 4.08, 5.6, 0.9, {bg: '#f6e6b8', fg: '#2f6e64'});
  signBoard(groc, 'WHOLE WEEK OF FOOD', -0.6, 1.95, 4.14, 2.9, 0.9, {bg: '#fff7e0', fg: '#d3561e', sub: 'ONLY $9!', border: '#d3561e'});
  // crates of fruit under the awning
  const fruitCols = ['#f39a2b', '#8cc63f', '#ffd23a', '#c8402e'];
  for (let i = 0; i < 4; i++) {
    const cx = -9 + i * 1.05, crate = new THREE.Group(); crate.position.set(cx, SIDEWALK, -0.85); S.add(crate);
    e.add(e.tbox(0.9, 0.5, 0.6, 1), M.wood, 0, 0.25, 0, crate);
    const r = P.rng(20 + i);
    for (let k = 0; k < 9; k++) e.add(new THREE.SphereGeometry(0.1, 10, 8), T(fruitCols[i]), -0.3 + (k % 3) * 0.3 + r() * 0.05, 0.56 + r() * 0.06, -0.2 + Math.floor(k / 3) * 0.2, crate);
  }
  // narrow bank behind the booth, with a fire escape
  const bank = building(-3, 3, 8.2, M.brick3, 3, 1);
  e.add(e.tbox(1.4, 2.5, 0.16, 1), M.wood, 0, 1.25, 4.04, bank);
  e.add(e.tbox(2.2, 0.3, 0.3, 1), M.trim, 0, 2.7, 4.1, bank);
  signBoard(bank, 'SAVINGS BANK', 0, 3.25, 4.1, 3.6, 0.6, {bg: '#e9dcc0', fg: '#3c3346'});
  for (const yy of [4.2, 7.1]) {
    e.add(e.tbox(3.2, 0.08, 1.0, 1), M.trimDark, 1.3, yy - 0.95, 4.5, bank);
    for (let k = 0; k < 9; k++) e.add(new THREE.BoxGeometry(0.04, 0.9, 0.04), M.trimDark, -0.25 + k * 0.4, yy - 0.5, 5.0, bank, false);
    e.add(new THREE.BoxGeometry(3.2, 0.05, 0.05), M.trimDark, 1.3, yy - 0.05, 5.0, bank, false);
  }
  // diner (right), with a rooftop EAT sign
  const diner = building(3, 10.5, 5.2, M.mint, 2, 2);
  e.add(e.tbox(5.8, 2.2, 0.1, 1), M.trim, -0.6, 1.5, 4.02, diner);
  for (let i = 0; i < 4; i++) e.add(new THREE.BoxGeometry(1.25, 1.8, 0.06), M.glassLit, -2.5 + i * 1.32, 1.5, 4.08, diner, false);
  e.add(e.tbox(1.0, 2.3, 0.14, 1), T('#c84a3a'), 3.0, 1.2, 4.04, diner);
  e.add(e.tbox(7.6, 0.35, 0.5, 1), T('#e9b44c'), 0, 2.85, 4.2, diner);
  const eat = signBoard(diner, 'EAT', 0.5, 6.6, 3.0, 3.2, 1.6, {bg: '#2c3e74', fg: '#ffe9a8', glow: '#ffb84a', border: '#ffe9a8', aged: false});
  e.add(new THREE.BoxGeometry(0.1, 1.2, 0.1), M.trimDark, -1, -1.2, -0.1, eat); e.add(new THREE.BoxGeometry(0.1, 1.2, 0.1), M.trimDark, 1, -1.2, -0.1, eat);
  // more of the street (layered, fogged)
  const far: [number, number, number, THREE.Material, number][] = [[-17, -10, 9.5, M.blue, 3], [10.5, 17, 7.2, M.brick2, 2], [17, 24, 11, M.cream, 4], [-24, -17, 6.5, M.brick, 2],
    [24, 32, 8.5, M.brick3, 3], [-32, -24, 10, M.mint, 3], [32, 42, 6, M.blue, 2], [-42, -32, 7.5, M.brick2, 2], [42, 55, 12, M.brick, 4], [-55, -42, 9, M.cream, 3]];
  for (const [a, b, h, m, fl] of far) building(a, b, h, m, fl, Math.round(a));
  // water tower on the left building
  const wt = new THREE.Group(); wt.position.set(-13.5, 9.5, -5); S.add(wt);
  for (const [dx, dz] of [[-0.8, -0.8], [0.8, -0.8], [-0.8, 0.8], [0.8, 0.8]]) e.add(new THREE.CylinderGeometry(0.07, 0.07, 2.2, 6), M.pole, dx, 1.1, dz, wt);
  e.add(new THREE.CylinderGeometry(1.25, 1.25, 2.2, 18), M.wood, 0, 3.2, 0, wt);
  e.add(new THREE.ConeGeometry(1.4, 0.9, 18), M.roof, 0, 4.75, 0, wt);
  // across the street (seen in reverse and wide shots)
  for (let i = -6; i <= 6; i++) { const h = 5 + ((i * 7 + 13) % 6); const g = building(i * 8 - 4, i * 8 + 4, h, [M.brick, M.cream, M.blue, M.brick2][(i + 6) % 4], 2, i); g.position.z = 27.5; g.rotation.y = Math.PI; }
  e.addClouds(16, 31);

  // ---------- the phone booth ----------
  const booth = new THREE.Group(); booth.position.set(...BOOTH); S.add(booth);
  for (const [x, z] of [[-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5], [0.5, 0.5]]) e.add(e.tbox(0.09, 2.3, 0.09, 1), M.metal, x, 1.15, z, booth);
  e.add(e.tbox(1.12, 0.1, 1.12, 1), M.metal, 0, 0.05, 0, booth);
  e.add(e.tbox(1.16, 0.14, 1.16, 1), M.metal, 0, 2.33, 0, booth);
  const glassMat = new THREE.MeshToonMaterial({gradientMap: e.grad, color: '#bfe3f2', transparent: true, opacity: 0.28});
  for (const [x, z, ry] of [[-0.5, 0, Math.PI / 2], [0.5, 0, Math.PI / 2], [0, -0.5, 0]] as [number, number, number][]) {
    const pane = e.add(new THREE.PlaneGeometry(0.92, 1.7), glassMat, x, 1.25, z, booth, false); pane.rotation.y = ry; pane.userData.ndSkip = true;
    const bar = e.add(new THREE.BoxGeometry(0.94, 0.05, 0.05), M.metal, x, 1.25, z, booth, false); bar.rotation.y = ry;
  }
  const head = new THREE.Group(); head.position.set(0, 2.56, 0); booth.add(head);
  e.add(e.tbox(1.02, 0.32, 1.02, 1), T('#2f6fa8'), 0, 0, 0, head);
  const tel = P.tex(P.sign('TELEPHONE', {w: 768, h: 192, bg: '#2f6fa8', fg: '#ffffff', border: '#ffffff', glow: '#cfe6ff', aged: false}));
  for (const [z, ry] of [[0.52, 0], [-0.52, Math.PI]] as [number, number][]) { const p = e.add(new THREE.PlaneGeometry(0.94, 0.26), e.toon({map: tel, emissive: '#3a5f88', emissiveIntensity: 0.35}), 0, 0, z, head, false); p.rotation.y = ry; }
  // price plate above the door (the "You see," fact)
  signBoard(booth, 'LONG DISTANCE', 0, 2.12, 0.53, 0.9, 0.3, {bg: '#fff5d8', fg: '#2a2030', sub: '3 MIN  $12.00', border: '#2a2030'});
  // pay phone on the back wall: box, coin slot, dial, coin return, shelf, cereal box
  const phone = new THREE.Group(); phone.position.set(0, 1.2, -0.42); booth.add(phone);
  e.add(e.tbox(0.36, 0.56, 0.16, 1), T('#3d3a48'), 0, 0, 0, phone);
  e.add(new THREE.CylinderGeometry(0.1, 0.1, 0.03, 24), T('#d8dde2'), 0, 0.03, 0.09, phone).rotation.x = Math.PI / 2;
  e.add(new THREE.BoxGeometry(0.1, 0.02, 0.03), T('#111'), 0, 0.22, 0.085, phone, false);
  e.add(e.tbox(0.12, 0.06, 0.05, 1), T('#d8dde2'), 0, -0.21, 0.1, phone);
  e.add(e.tbox(0.7, 0.04, 0.26, 1), M.metal, 0, -0.44, 0.08, phone);
  const cereal = new THREE.Group(); cereal.position.set(0.22, -0.27, 0.1); cereal.rotation.y = -0.35; phone.add(cereal);
  const box = P.sign('STAR CRUNCH', {w: 256, h: 384, bg: '#f2a43a', fg: '#6a2a8c', sub: 'FREE WHISTLE!', border: '#6a2a8c', aged: false});
  e.add(new THREE.BoxGeometry(0.2, 0.3, 0.07), [T('#f2a43a'), T('#f2a43a'), T('#f2a43a'), T('#f2a43a'), e.toon({map: P.tex(box)}), T('#f2a43a')], 0, 0, 0, cereal);
  // the cord from the phone to the hero's ear
  const cordPts = [new THREE.Vector3(-0.16, 1.0, -0.34), new THREE.Vector3(-0.24, 0.78, -0.15), new THREE.Vector3(-0.31, 0.95, 0.0), new THREE.Vector3(-0.28, 1.18, 0.04)];
  e.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(cordPts), 32, 0.018, 6), M.dark, 0, 0, 0, booth, false);

  // ---------- poles, wires, birds ----------
  const poles: number[] = []; for (let x = -88; x <= 160; x += 31) poles.push(x + POLE[0]);
  for (const x of poles) {
    e.add(new THREE.CylinderGeometry(0.13, 0.17, 9, 10), M.pole, x, 4.5, POLE[2], S);
    e.add(e.tbox(2.4, 0.13, 0.13, 1), M.pole, x, 8.1, POLE[2], S);
    for (const dz of [-0.9, 0, 0.9]) e.add(new THREE.CylinderGeometry(0.05, 0.06, 0.18, 8), T('#7fb7c9'), x, 8.25, POLE[2] + dz, S, false);
  }
  const wireMat = T('#28222e');
  let mainWire: THREE.CatmullRomCurve3 | null = null;
  for (let i = 0; i < poles.length - 1; i++) for (const dz of [-0.9, 0, 0.9]) {
    const w = e.wire([poles[i], WIRE_Y + 0.6, POLE[2] + dz], [poles[i + 1], WIRE_Y + 0.6, POLE[2] + dz], 0.55, 0.022, wireMat);
    if (dz === 0 && poles[i] < POLE[0] + 1 && poles[i + 1] > POLE[0] + 1) mainWire = w.userData.curve;
  }
  // long straight "trunk line" from the pole to the globe (the path the whistle note takes)
  const trunk = e.wire([POLE[0], WIRE_Y + 0.6, POLE[2]], [GLOBE[0] - 9, GLOBE[1] - 2, GLOBE[2]], 2.5, 0.03, T('#ffcf5a', {emissive: '#5a3a00', emissiveIntensity: 0.3}));
  mainWire = trunk.userData.curve as THREE.CatmullRomCurve3;
  const bw = e.wire([BOOTH[0], 2.75, BOOTH[2]], [POLE[0], WIRE_Y + 0.4, POLE[2]], 0.5, 0.02, wireMat);
  const birds: THREE.Group[] = [];
  const birdCols = ['#4a5a8a', '#6b4a7a', '#3f6f7a', '#7a5a3a', '#4a5a8a', '#5a4a6a'];
  for (let i = 0; i < 6; i++) {
    const b = new THREE.Group(); const x = POLE[0] + 3 + i * 1.3 + (i % 2) * 0.3; b.position.set(x, WIRE_Y + 0.6 - 0.55 * 4 * ((x - POLE[0]) / 31) * (1 - (x - POLE[0]) / 31) + 0.12, POLE[2] - 0.9 + (i % 2) * 1.8); S.add(b);
    const body = e.add(new THREE.SphereGeometry(0.13, 12, 10), T(birdCols[i]), 0, 0, 0, b); body.scale.set(1.3, 1, 1);
    const hd = new THREE.Group(); hd.position.set(0.12, 0.12, 0); b.add(hd); hd.name = 'head';
    e.add(new THREE.SphereGeometry(0.08, 10, 8), T(birdCols[i]), 0, 0, 0, hd);
    e.add(new THREE.ConeGeometry(0.03, 0.08, 6), T('#f2b33d'), 0.09, -0.01, 0, hd).rotation.z = -Math.PI / 2;
    e.add(new THREE.SphereGeometry(0.018, 6, 6), T('#111'), 0.05, 0.03, 0.06, hd, false);
    birds.push(b);
  }

  // ---------- street furniture ----------
  const lamp = new THREE.Group(); lamp.position.set(-4.2, SIDEWALK, 2.25); S.add(lamp);
  e.add(new THREE.CylinderGeometry(0.07, 0.11, 4.4, 10), M.trimDark, 0, 2.2, 0, lamp);
  e.add(new THREE.BoxGeometry(0.06, 0.06, 0.9), M.trimDark, 0, 4.3, -0.4, lamp);
  e.add(new THREE.CylinderGeometry(0.22, 0.14, 0.4, 8), M.glassLit, 0, 4.1, -0.85, lamp);
  const hyd = new THREE.Group(); hyd.position.set(4.4, SIDEWALK, 2.0); S.add(hyd);
  e.add(new THREE.CylinderGeometry(0.15, 0.17, 0.6, 12), T('#f2c23a'), 0, 0.3, 0, hyd);
  e.add(new THREE.SphereGeometry(0.15, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), T('#f2c23a'), 0, 0.6, 0, hyd);
  e.add(new THREE.CylinderGeometry(0.06, 0.06, 0.44, 8), T('#f2c23a'), 0, 0.38, 0, hyd).rotation.z = Math.PI / 2;
  const mail = new THREE.Group(); mail.position.set(-2.1, SIDEWALK, 1.9); S.add(mail);
  e.add(e.tbox(0.5, 0.75, 0.45, 1), T('#2f5fb0'), 0, 0.75, 0, mail);
  e.add(new THREE.CylinderGeometry(0.25, 0.25, 0.45, 16, 1, false, 0, Math.PI), T('#2f5fb0'), 0, 1.12, 0, mail).rotation.set(Math.PI / 2, 0, Math.PI / 2);
  for (const [dx, dz] of [[-0.18, -0.15], [0.18, -0.15], [-0.18, 0.15], [0.18, 0.15]]) e.add(new THREE.BoxGeometry(0.05, 0.4, 0.05), T('#2f5fb0'), dx, 0.2, dz, mail, false);
  const can = e.add(new THREE.CylinderGeometry(0.26, 0.23, 0.8, 14), T('#7d8a8f'), 1.55, SIDEWALK + 0.4, 1.9, S); can.castShadow = true;
  // parked car
  const car = new THREE.Group(); car.position.set(-7.5, 0, 4.4); S.add(car);
  e.add(e.tbox(4.2, 0.62, 1.8, 2), T('#38a3a5'), 0, 0.62, 0, car);
  e.add(e.tbox(2.2, 0.55, 1.6, 2), T('#38a3a5'), -0.2, 1.2, 0, car);
  e.add(new THREE.BoxGeometry(2.0, 0.42, 1.64), T('#2c3c5c'), -0.2, 1.2, 0, car, false);
  e.add(e.tbox(4.3, 0.14, 1.86, 1), T('#e8e6e0'), 0, 0.38, 0, car);
  for (const [dx, dz] of [[-1.35, -0.85], [1.35, -0.85], [-1.35, 0.85], [1.35, 0.85]]) e.add(new THREE.CylinderGeometry(0.33, 0.33, 0.24, 18), T('#26222c'), dx, 0.33, dz, car).rotation.x = Math.PI / 2;
  for (const dz of [-0.55, 0.55]) e.add(new THREE.SphereGeometry(0.12, 10, 8), M.glassLit, 2.1, 0.75, dz, car, false);
  // flag on the bank
  const flag = e.add(new THREE.PlaneGeometry(1.4, 0.9, 12, 6), e.toon({map: P.tex(P.sign('★', {w: 256, h: 160, bg: '#2f5fb0', fg: '#ffffff', border: '#f4ecd8', aged: false})), side: THREE.DoubleSide}), 0.8, 9.0, -1.0, S, true);
  flag.userData.base = (flag.geometry.attributes.position.array as Float32Array).slice();
  e.add(new THREE.CylinderGeometry(0.04, 0.04, 2.4, 8), M.trimDark, 0.05, 8.6, -1.0, S);
  // steam puffs from the manhole (3D, inked)
  const steamMat = new THREE.MeshToonMaterial({gradientMap: e.grad, color: '#f6efe8', transparent: true, opacity: 0.85});
  const steam: THREE.Mesh[] = []; for (let i = 0; i < 6; i++) steam.push(e.add(new THREE.SphereGeometry(0.28, 12, 10), steamMat.clone(), 6.5, 0.3, 6.2, S, false));

  // ---------- grocer's towering cart ----------
  const stack = new THREE.Group(); stack.position.set(-5.6, SIDEWALK, 0.7); S.add(stack);
  e.add(e.tbox(1.0, 0.55, 0.65, 1), T('#c9d2d8'), 0, 0.55, 0, stack);
  for (const [dx, dz] of [[-0.4, -0.25], [0.4, -0.25], [-0.4, 0.25], [0.4, 0.25]]) e.add(new THREE.SphereGeometry(0.07, 8, 6), T('#26222c'), dx, 0.07, dz, stack);
  e.add(new THREE.BoxGeometry(0.05, 0.05, 0.7), T('#c9d2d8'), 0.62, 0.95, 0, stack, false);
  const goods = ['#f39a2b', '#ffd23a', '#e9e3d0', '#8cc63f', '#d36a3a', '#6f8fd8', '#f2c4a0'];
  for (let i = 0; i < 9; i++) { const bx = e.add(e.tbox(0.5 - (i % 3) * 0.06, 0.32, 0.4, 1), T(goods[i % goods.length]), ((i * 37) % 5 - 2) * 0.05, 0.98 + i * 0.32, 0, stack); bx.rotation.y = (i % 3 - 1) * 0.25; bx.name = 'good'; }

  // ---------- FX pools (all real 3D, inked) ----------
  const ringMat = T('#ffe066', {emissive: '#ffb000', emissiveIntensity: 0.55});
  const rings: THREE.Mesh[] = []; for (let i = 0; i < 10; i++) { const r = e.add(new THREE.TorusGeometry(0.16, 0.035, 10, 32), ringMat, 0, -50, 0, S, false); rings.push(r); }
  const spark = new THREE.Group(); S.add(spark);
  for (let i = 0; i < 8; i++) { const c = e.add(new THREE.ConeGeometry(0.03, 0.22, 6), T('#fff2a0', {emissive: '#ffcc33', emissiveIntensity: 0.8}), 0, 0, 0, spark, false); c.rotation.z = (i / 8) * Math.PI * 2; c.translateY(0.16); }
  const marks: THREE.Group[] = [];
  for (let i = 0; i < 3; i++) { const m = new THREE.Group(); S.add(m); e.add(new THREE.CapsuleGeometry(0.05, 0.22, 4, 8), T('#ffcc33'), 0, 0.2, 0, m); e.add(new THREE.SphereGeometry(0.055, 10, 8), T('#ffcc33'), 0, -0.04, 0, m); marks.push(m); }
  const coinMat = T('#e8a23a', {emissive: '#7a4a00', emissiveIntensity: 0.35});
  const coins: THREE.Mesh[] = []; for (let i = 0; i < 30; i++) coins.push(e.add(new THREE.CylinderGeometry(0.085, 0.085, 0.02, 18), coinMat, 0, -50, 0, S, false));

  // ---------- the globe: "the other side of the world" ----------
  const globe = new THREE.Group(); globe.position.set(...GLOBE); S.add(globe);
  const gt = P.tex(P.globe(3)); e.add(new THREE.SphereGeometry(9, 48, 32), e.toon({map: gt, emissive: '#ffffff', emissiveMap: gt, emissiveIntensity: 0.45}), 0, 0, 0, globe).name = 'planet';
  const tiny = new THREE.Group(); tiny.position.set(-2.4, 8.7, 2.2); tiny.rotation.z = 0.28; globe.add(tiny);
  e.add(e.tbox(1.2, 2.6, 1.2, 1), T('#2f6fa8'), 0, 1.3, 0, tiny);
  const tagGroup = new THREE.Group(); tagGroup.position.set(-8.2, -1.5, 6.5); globe.add(tagGroup);
  e.wire([0, 3.2, 0], [0, 1.0, 0], 0, 0.02, wireMat, tagGroup);
  const tagPrice = e.toon({map: P.tex(P.sign('$12.00', {w: 512, h: 256, bg: '#fff5d8', fg: '#2a2030', border: '#2a2030'})), side: THREE.DoubleSide});
  const tagFree = e.toon({map: P.tex(P.sign('FREE', {w: 512, h: 256, bg: '#fff5d8', fg: '#FF2A2A', border: '#FF2A2A'})), side: THREE.DoubleSide});
  const tagFront = e.add(new THREE.PlaneGeometry(3.2, 1.6), tagPrice, 0, 0, 0, tagGroup);
  e.add(e.tbox(3.3, 1.7, 0.06, 1), M.trimDark, 0, 0, -0.05, tagGroup);

  void bw; void mainWire;
  return {rings, tagFront, tagGroup, birds, coins, steam, flag, spark, marks, stack, globe, tagFree, tagPrice,
    boothWire: bw.userData.curve as THREE.CatmullRomCurve3, mainWire: trunk.userData.curve as THREE.CatmullRomCurve3};
}
