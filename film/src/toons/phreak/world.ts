// World for "phreak": a 1960s street corner at golden hour, the floating globe, the phone exchange vault
// under the booth (the "You see," cutaway dive), a police car, and a college dorm room for the twist.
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
/** the exchange vault under the booth: floor height and centre */
export const VAULT_Y = -7;
export const VAULT: V3 = [0, VAULT_Y, 0];
/** the cable duct in the sidewalk (in front of the booth) that leads down into the vault */
export const DUCT: V3 = [-0.25, 0, 1.4];
export const DUCT_R = 0.38;          // half the side of the square shaft
/** the dorm room, far down the street (its own little world) */
export const DORM: V3 = [-150, 0, -40];
/** Errata's accent red: ONLY the hand-drawn ring on the trick object uses it */
export const ACCENT = '#FF2A2A';

export type World = {
  notes: THREE.Group[]; tagGroup: THREE.Group; tagFront: THREE.Mesh; tagFree: THREE.Material; tagPrice: THREE.Material;
  hookTag: THREE.Group; plate: THREE.Mesh; plateFree: THREE.Material; platePrice: THREE.Material;
  birds: THREE.Group[]; coins: THREE.Mesh[]; steam: THREE.Mesh[]; flag: THREE.Mesh; spark: THREE.Group; marks: THREE.Group[];
  globe: THREE.Group; boothWire: THREE.CatmullRomCurve3; mainWire: THREE.CatmullRomCurve3;
  cerealLid: THREE.Object3D; boxWhistle: THREE.Group; dial: THREE.Object3D;
  nameTag: THREE.Group; nameFront: THREE.Mesh; nameA: THREE.Material; nameB: THREE.Material;
  ring: THREE.Mesh;
  // vault
  lamps: THREE.Mesh[]; lampOn: THREE.Material; lampOff: THREE.Material; barrier: THREE.Object3D; gateLamp: THREE.Mesh;
  gateGreen: THREE.Material; gateAmber: THREE.Material; freeSign: THREE.Group; needle: THREE.Object3D; plug: THREE.Group;
  horns: THREE.Object3D[];
  // street twist
  copCar: THREE.Group; copLights: THREE.Mesh[]; copBlue: THREE.Material; copDim: THREE.Material; magazine: THREE.Group; stamp: THREE.Group;
  // dorm
  blueBox: THREE.Group; boxParts: THREE.Object3D[]; priceCard: THREE.Group; bills: THREE.Mesh[]; apple: THREE.Group; dust: THREE.Mesh[];
  steveTags: THREE.Group[]; magazine2: THREE.Group; dormLamp: THREE.Mesh; trees: THREE.Mesh[]; curtains: THREE.Mesh[];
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
  const signTex = (text: string, o: Parameters<typeof P.sign>[1]) => e.toon({map: P.tex(P.sign(text, o)), side: THREE.DoubleSide});
  /** a sign board: dark frame + painted face, text auto-fitted */
  const signBoard = (parent: THREE.Object3D, text: string, x: number, y: number, z: number, w: number, h: number, o: Parameters<typeof P.sign>[1] = {}) => {
    const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g);
    e.add(e.tbox(w + 0.12, h + 0.12, 0.1, 1), M.trimDark, 0, 0, 0, g);
    const face = e.add(new THREE.PlaneGeometry(w, h), e.toon({map: P.tex(P.sign(text, {w: Math.round(512 * w / h * 0.5) * 2 || 512, h: 256, ...o}))}), 0, 0, 0.06, g, false);
    face.userData.ndSkip = false; return g;
  };

  // ---------- ground ----------
  const road = e.add(new THREE.PlaneGeometry(600, 60), M.road, 0, 0, 32.6, S, false); road.rotation.x = -Math.PI / 2;
  const lane = e.add(new THREE.PlaneGeometry(600, 0.14), T('#f2d36b'), 0, 0.005, 9.5, S, false); lane.rotation.x = -Math.PI / 2;
  // the near sidewalk, in four slabs around the cable-duct hole (the "You see," dive goes down it)
  const hx0 = DUCT[0] - DUCT_R, hx1 = DUCT[0] + DUCT_R, hz0 = DUCT[2] - DUCT_R, hz1 = DUCT[2] + DUCT_R, z0 = -1.6, z1 = 2.6;
  const slab = (xa: number, xb: number, za: number, zb: number) => e.add(e.tbox(xb - xa, SIDEWALK, zb - za, 2), M.walk, (xa + xb) / 2, SIDEWALK / 2, (za + zb) / 2, S, false);
  slab(-300, hx0, z0, z1); slab(hx1, 300, z0, z1); slab(hx0, hx1, z0, hz0); slab(hx0, hx1, hz1, z1);
  e.add(e.tbox(600, 0.2, 0.22, 1), T('#bdb3a6'), 0, 0.1, 2.66, S, false);
  e.add(e.tbox(600, SIDEWALK, 4.2, 2), M.walk, 0, SIDEWALK / 2, 21, S, false);    // far sidewalk
  const manhole = e.add(new THREE.CylinderGeometry(0.42, 0.42, 0.03, 24), T('#4a4650'), 6.5, 0.015, 6.2, S, false); manhole.receiveShadow = true;

  // ---------- buildings ----------
  const windowAt = (parent: THREE.Object3D, x: number, y: number, z: number, w = 1.1, h = 1.5, lit = false) => {
    e.add(e.tbox(w + 0.24, h + 0.24, 0.12, 1), M.trim, x, y, z, parent);
    e.add(new THREE.BoxGeometry(w, h, 0.06), lit ? M.glassLit : M.glass, x, y, z + 0.05, parent, false);
    e.add(new THREE.BoxGeometry(0.07, h, 0.08), M.trim, x, y, z + 0.08, parent, false);
    e.add(new THREE.BoxGeometry(w, 0.07, 0.08), M.trim, x, y + h * 0.1, z + 0.08, parent, false);
    e.add(e.tbox(w + 0.4, 0.12, 0.3, 1), M.trim, x, y - h / 2 - 0.16, z + 0.1, parent);
  };
  const building = (x0: number, x1: number, h: number, mat: THREE.Material, floors: number, lit = 0) => {
    const g = new THREE.Group(); g.position.set((x0 + x1) / 2, 0, -1.5 - 4); S.add(g);
    const w = x1 - x0;
    e.add(e.tbox(w, h, 8, 2), mat, 0, h / 2, 0, g);
    e.add(e.tbox(w + 0.5, 0.45, 8.5, 1), M.trim, 0, h + 0.2, 0.2, g);
    e.add(e.tbox(w + 0.2, 0.25, 8.2, 1), M.trimDark, 0, h - 0.25, 0.1, g);
    const cols = Math.max(1, Math.floor(w / 2.1));
    for (let fl = 1; fl < floors; fl++) for (let i = 0; i < cols; i++) windowAt(g, -w / 2 + (i + 0.5) * (w / cols), 1.0 + fl * 2.9, 4.02, 1.0, 1.5, ((i + fl + lit) % 3) === 0);
    return g;
  };
  const groc = building(-10, -3, 6.6, M.brick, 2);
  e.add(e.tbox(5.2, 2.4, 0.1, 1), M.trimDark, -0.6, 1.5, 4.02, groc);
  e.add(new THREE.BoxGeometry(4.8, 2.1, 0.06), M.glassLit, -0.6, 1.5, 4.08, groc, false);
  for (const xx of [-2.2, -0.6, 1.0]) e.add(new THREE.BoxGeometry(0.08, 2.1, 0.1), M.trimDark, xx, 1.5, 4.1, groc, false);
  e.add(e.tbox(1.1, 2.4, 0.14, 1), M.wood, 2.6, 1.35, 4.04, groc);
  const aw = e.add(new THREE.PlaneGeometry(6.6, 1.5), e.toon({map: P.tex(P.awning('#2f8f83', '#f6ecd4')), side: THREE.DoubleSide, alphaTest: 0.5}), 0, 3.05, 4.65, groc, true);
  aw.rotation.x = -0.75;
  signBoard(groc, 'FRESH GROCERIES', 0, 4.25, 4.08, 5.6, 0.9, {bg: '#f6e6b8', fg: '#2f6e64'});
  signBoard(groc, 'CEREAL 29¢', -0.6, 1.95, 4.14, 2.9, 0.9, {bg: '#fff7e0', fg: '#d3561e', sub: 'TOY INSIDE!', border: '#d3561e'});
  const fruitCols = ['#f39a2b', '#8cc63f', '#ffd23a', '#c8752e'];
  for (let i = 0; i < 4; i++) {
    const crate = new THREE.Group(); crate.position.set(-9 + i * 1.05, SIDEWALK, -0.85); S.add(crate);
    e.add(e.tbox(0.9, 0.5, 0.6, 1), M.wood, 0, 0.25, 0, crate);
    const r = P.rng(20 + i);
    for (let k = 0; k < 9; k++) e.add(new THREE.SphereGeometry(0.1, 10, 8), T(fruitCols[i]), -0.3 + (k % 3) * 0.3 + r() * 0.05, 0.56 + r() * 0.06, -0.2 + Math.floor(k / 3) * 0.2, crate);
  }
  const bank = building(-3, 3, 8.2, M.brick3, 3, 1);
  e.add(e.tbox(1.4, 2.5, 0.16, 1), M.wood, 0, 1.25, 4.04, bank);
  e.add(e.tbox(2.2, 0.3, 0.3, 1), M.trim, 0, 2.7, 4.1, bank);
  signBoard(bank, 'SAVINGS BANK', 0, 3.25, 4.1, 3.6, 0.6, {bg: '#e9dcc0', fg: '#3c3346'});
  for (const yy of [4.2, 7.1]) {
    e.add(e.tbox(3.2, 0.08, 1.0, 1), M.trimDark, 1.3, yy - 0.95, 4.5, bank);
    for (let k = 0; k < 9; k++) e.add(new THREE.BoxGeometry(0.04, 0.9, 0.04), M.trimDark, -0.25 + k * 0.4, yy - 0.5, 5.0, bank, false);
    e.add(new THREE.BoxGeometry(3.2, 0.05, 0.05), M.trimDark, 1.3, yy - 0.05, 5.0, bank, false);
  }
  const diner = building(3, 10.5, 5.2, M.mint, 2, 2);
  e.add(e.tbox(5.8, 2.2, 0.1, 1), M.trim, -0.6, 1.5, 4.02, diner);
  for (let i = 0; i < 4; i++) e.add(new THREE.BoxGeometry(1.25, 1.8, 0.06), M.glassLit, -2.5 + i * 1.32, 1.5, 4.08, diner, false);
  e.add(e.tbox(1.0, 2.3, 0.14, 1), T('#c84a3a'), 3.0, 1.2, 4.04, diner);
  e.add(e.tbox(7.6, 0.35, 0.5, 1), T('#e9b44c'), 0, 2.85, 4.2, diner);
  const eat = signBoard(diner, 'EAT', 0.5, 6.6, 3.0, 3.2, 1.6, {bg: '#2c3e74', fg: '#ffe9a8', glow: '#ffb84a', border: '#ffe9a8', aged: false});
  e.add(new THREE.BoxGeometry(0.1, 1.2, 0.1), M.trimDark, -1, -1.2, -0.1, eat); e.add(new THREE.BoxGeometry(0.1, 1.2, 0.1), M.trimDark, 1, -1.2, -0.1, eat);
  const far: [number, number, number, THREE.Material, number][] = [[-17, -10, 9.5, M.blue, 3], [10.5, 17, 7.2, M.brick2, 2], [17, 24, 11, M.cream, 4], [-24, -17, 6.5, M.brick, 2],
    [24, 32, 8.5, M.brick3, 3], [-32, -24, 10, M.mint, 3], [32, 42, 6, M.blue, 2], [-42, -32, 7.5, M.brick2, 2], [42, 55, 12, M.brick, 4], [-55, -42, 9, M.cream, 3]];
  for (const [a, b, h, m, fl] of far) building(a, b, h, m, fl, Math.round(a));
  const wt = new THREE.Group(); wt.position.set(-13.5, 9.5, -5); S.add(wt);
  for (const [dx, dz] of [[-0.8, -0.8], [0.8, -0.8], [-0.8, 0.8], [0.8, 0.8]]) e.add(new THREE.CylinderGeometry(0.07, 0.07, 2.2, 6), M.pole, dx, 1.1, dz, wt);
  e.add(new THREE.CylinderGeometry(1.25, 1.25, 2.2, 18), M.wood, 0, 3.2, 0, wt);
  e.add(new THREE.ConeGeometry(1.4, 0.9, 18), M.roof, 0, 4.75, 0, wt);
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
  // the rate plate over the door: 3 MIN $12.00, flips to $0.00 on "nobody bills him a cent"
  const plateG = new THREE.Group(); plateG.position.set(0, 2.12, 0.53); booth.add(plateG);
  e.add(e.tbox(1.02, 0.42, 0.08, 1), M.trimDark, 0, 0, 0, plateG);
  const platePrice = signTex('$12.00', {w: 768, h: 320, bg: '#fff5d8', fg: '#2a2030', sub: 'LONG DISTANCE · 3 MIN', border: '#2a2030'});
  const plateFree = signTex('$0.00', {w: 768, h: 320, bg: '#e6ffe8', fg: '#1f7a45', sub: 'LONG DISTANCE · 3 MIN', border: '#1f7a45', aged: false});
  const plate = e.add(new THREE.PlaneGeometry(0.96, 0.38), platePrice, 0, 0, 0.045, plateG, false);
  // the hook's stakes, readable on frame 0: a cardboard price tag hanging in the booth, "$12 → $0"
  const hookTag = new THREE.Group(); hookTag.position.set(-0.15, 1.91, 0.6); booth.add(hookTag);    // hangs from the plate's lower edge
  e.wire([0, 0.0, -0.02], [0, -0.03, 0], 0, 0.008, M.dark, hookTag);
  const [hc, hg] = P.canvas(640, 360);
  hg.fillStyle = '#f7e7c0'; hg.beginPath(); hg.roundRect(14, 14, 612, 332, 40); hg.fill(); hg.lineWidth = 14; hg.strokeStyle = '#2a2030'; hg.stroke();
  hg.fillStyle = '#2a2030'; hg.beginPath(); hg.arc(320, 52, 16, 0, 7); hg.fill();
  hg.textAlign = 'center'; hg.textBaseline = 'middle'; hg.font = '64px "Lilita One"'; hg.fillText('3 MIN CALL', 320, 118);
  hg.font = '150px "Lilita One"'; hg.fillText('$12', 170, 250);
  hg.lineWidth = 22; hg.strokeStyle = '#c8402e'; hg.beginPath(); hg.moveTo(62, 296); hg.lineTo(282, 200); hg.stroke();
  hg.fillStyle = '#2a2030'; hg.font = '130px "Lilita One"'; hg.fillText('→', 350, 240);
  hg.fillStyle = '#1e9e55'; hg.font = '170px "Lilita One"'; hg.fillText('$0', 490, 250);
  const ht = e.add(new THREE.PlaneGeometry(0.5, 0.28), e.toon({map: P.tex(hc), side: THREE.DoubleSide, transparent: true, alphaTest: 0.5}), 0, -0.17, 0, hookTag, false);
  ht.userData.ndSkip = false;
  // pay phone on the back wall: box, coin slot, dial, coin return, shelf, cereal box
  const phone = new THREE.Group(); phone.position.set(0.14, 1.2, -0.42); booth.add(phone);
  e.add(e.tbox(0.36, 0.56, 0.16, 1), T('#3d3a48'), 0, 0, 0, phone);
  const dial = e.add(new THREE.CylinderGeometry(0.1, 0.1, 0.03, 24), e.toon({map: P.tex(dialFace())}), 0, 0.03, 0.09, phone); dial.rotation.x = Math.PI / 2;
  e.add(new THREE.BoxGeometry(0.1, 0.02, 0.03), T('#111'), 0, 0.22, 0.085, phone, false);
  e.add(e.tbox(0.12, 0.06, 0.05, 1), T('#d8dde2'), 0, -0.21, 0.1, phone);
  e.add(e.tbox(0.7, 0.04, 0.26, 1), M.metal, 0, -0.44, 0.08, phone);
  const cereal = new THREE.Group(); cereal.position.set(0.2, -0.27, 0.12); cereal.rotation.y = 0.55; phone.add(cereal);
  const box = P.sign('CEREAL', {w: 256, h: 384, bg: '#f2a43a', fg: '#6a2a8c', sub: 'TOY WHISTLE!', border: '#6a2a8c', aged: false});
  e.add(new THREE.BoxGeometry(0.2, 0.3, 0.07), [T('#f2a43a'), T('#f2a43a'), T('#f2a43a'), T('#f2a43a'), e.toon({map: P.tex(box)}), T('#f2a43a')], 0, 0, 0, cereal);
  const cerealLid = new THREE.Group(); cerealLid.position.set(0, 0.15, -0.035); cereal.add(cerealLid);
  e.add(new THREE.BoxGeometry(0.2, 0.012, 0.07), T('#e8932a'), 0, 0, 0.035, cerealLid);
  const boxWhistle = whistle3D(e, T('#ffd23a'), T('#ffe98a')); boxWhistle.position.set(0, 0.1, 0); boxWhistle.scale.setScalar(0.8); cereal.add(boxWhistle);
  const cordPts = [new THREE.Vector3(-0.02, 1.0, -0.34), new THREE.Vector3(-0.3, 0.78, -0.15), new THREE.Vector3(-0.46, 0.95, 0.0), new THREE.Vector3(-0.44, 1.18, 0.04)];
  e.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(cordPts), 32, 0.018, 6), M.dark, 0, 0, 0, booth, false);
  // the phone line runs out of the booth into a cable duct in the sidewalk; the "You see," dive goes down it
  const hole = M.dark;
  e.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(-0.45, 1.0, -0.5), new THREE.Vector3(-0.5, 0.2, -0.45), new THREE.Vector3(-0.45, 0.17, 0.5),
    new THREE.Vector3(DUCT[0] - 0.05, 0.17, DUCT[2] - 0.45), new THREE.Vector3(DUCT[0], 0.16, DUCT[2] - 0.2)]), 40, 0.022, 6), hole, 0, 0, 0, S, false);
  // the duct: an open square shaft, dark inside, from the sidewalk down through the vault ceiling
  const ductMat = new THREE.MeshBasicMaterial({color: '#0d0a10', side: THREE.DoubleSide, fog: false});
  const dTop = SIDEWALK, dBot = VAULT_Y + 6.2, dH = dTop - dBot;
  for (const [dx, dz, ry] of [[0, -DUCT_R, 0], [0, DUCT_R, 0], [-DUCT_R, 0, Math.PI / 2], [DUCT_R, 0, Math.PI / 2]] as [number, number, number][]) {
    const wall = e.add(new THREE.PlaneGeometry(DUCT_R * 2, dH), ductMat, DUCT[0] + dx, dBot + dH / 2, DUCT[2] + dz, S, false); wall.rotation.y = ry;
  }
  for (const [dx, dz, w, d] of [[0, -DUCT_R, 2 * DUCT_R + 0.12, 0.06], [0, DUCT_R, 2 * DUCT_R + 0.12, 0.06], [-DUCT_R, 0, 0.06, 2 * DUCT_R], [DUCT_R, 0, 0.06, 2 * DUCT_R]] as [number, number, number, number][]) {
    e.add(e.tbox(w, 0.04, d, 1), M.metal, DUCT[0] + dx, SIDEWALK + 0.02, DUCT[2] + dz, S, false);                        // iron frame
  }
  void hole;

  // name label (pops above Draper on his name, gains the nickname on "Captain Crunch")
  const nameTag = new THREE.Group(); S.add(nameTag);
  e.add(e.tbox(1.12, 0.44, 0.06, 1), M.trimDark, 0, 0, -0.04, nameTag);
  const nameA = signTex('JOHN DRAPER', {w: 1024, h: 360, bg: '#fffaf0', fg: '#2a2030', border: '#2a2030', aged: false});
  const nameB = signTex('JOHN DRAPER', {w: 1024, h: 360, bg: '#fffaf0', fg: '#2a2030', border: '#2a2030', sub: '"CAPTAIN CRUNCH"', aged: false});
  const nameFront = e.add(new THREE.PlaneGeometry(1.06, 0.38), nameA, 0, 0, 0, nameTag, false);
  e.add(new THREE.ConeGeometry(0.07, 0.14, 4), M.trimDark, -0.45, -0.27, -0.04, nameTag, false).rotation.z = Math.PI - 0.5;

  // ---------- poles, wires, birds ----------
  const poles: number[] = []; for (let x = -88; x <= 160; x += 31) poles.push(x + POLE[0]);
  for (const x of poles) {
    e.add(new THREE.CylinderGeometry(0.13, 0.17, 9, 10), M.pole, x, 4.5, POLE[2], S);
    e.add(e.tbox(2.4, 0.13, 0.13, 1), M.pole, x, 8.1, POLE[2], S);
    for (const dz of [-0.9, 0, 0.9]) e.add(new THREE.CylinderGeometry(0.05, 0.06, 0.18, 8), T('#7fb7c9'), x, 8.25, POLE[2] + dz, S, false);
  }
  const wireMat = T('#28222e');
  for (let i = 0; i < poles.length - 1; i++) for (const dz of [-0.9, 0, 0.9]) e.wire([poles[i], WIRE_Y + 0.6, POLE[2] + dz], [poles[i + 1], WIRE_Y + 0.6, POLE[2] + dz], 0.55, 0.022, wireMat);
  // the long-distance trunk from the pole to the globe (the path the whistle's note takes)
  const trunk = e.wire([POLE[0], WIRE_Y + 0.6, POLE[2]], [GLOBE[0] - 9, GLOBE[1] - 2, GLOBE[2]], 2.5, 0.035, T('#3a3242'));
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
  const can = e.add(new THREE.CylinderGeometry(0.26, 0.23, 0.8, 14), T('#7d8a8f'), -2.9, SIDEWALK + 0.4, 1.9, S); can.castShadow = true;
  const car = new THREE.Group(); car.position.set(-7.5, 0, 4.4); S.add(car);
  carBody(e, car, T('#38a3a5'), M.glassLit);
  const flag = e.add(new THREE.PlaneGeometry(1.4, 0.9, 12, 6), e.toon({map: P.tex(P.sign('★', {w: 256, h: 160, bg: '#2f5fb0', fg: '#ffffff', border: '#f4ecd8', aged: false})), side: THREE.DoubleSide}), 0.8, 9.0, -1.0, S, true);
  flag.userData.base = (flag.geometry.attributes.position.array as Float32Array).slice();
  e.add(new THREE.CylinderGeometry(0.04, 0.04, 2.4, 8), M.trimDark, 0.05, 8.6, -1.0, S);
  const steamMat = new THREE.MeshToonMaterial({gradientMap: e.grad, color: '#f6efe8', transparent: true, opacity: 0.85});
  const steam: THREE.Mesh[] = []; for (let i = 0; i < 6; i++) steam.push(e.add(new THREE.SphereGeometry(0.28, 12, 10), steamMat.clone(), 6.5, 0.3, 6.2, S, false));
  // the police car (twist): parked at the kerb beside the booth, blue roof lights
  const pc = new THREE.Group(); pc.position.set(40, 0, 4.0); S.add(pc);
  carBody(e, pc, T('#f4f1ea'), M.glassLit, T('#24324f'));
  const copBlue = T('#5aa8ff', {emissive: '#2a7bff', emissiveIntensity: 1.1}), copDim = T('#2d4f8a');
  const copLights = [-0.35, 0.35].map((dz) => e.add(new THREE.BoxGeometry(0.28, 0.18, 0.28), copDim, -0.2, 1.6, dz, pc, false));
  e.add(e.tbox(0.3, 0.06, 0.95, 1), M.trimDark, -0.2, 1.5, 0, pc);
  const doorSign = e.add(new THREE.PlaneGeometry(1.2, 0.3), e.toon({map: P.tex(P.sign('POLICE', {w: 640, h: 160, bg: '#f4f1ea', fg: '#24324f', border: '', aged: false}))}), -0.1, 0.72, 0.92, pc, false);
  void doorSign;

  // ---------- FX pools (all real 3D, inked) ----------
  const noteCols = ['#fff3c4', '#7fe0d0', '#ffb45a', '#b89cff', '#9be36a', '#ffe14d'];
  const notes: THREE.Group[] = [];
  for (let i = 0; i < 18; i++) { const n = note3D(e, T(noteCols[i % noteCols.length], {emissive: noteCols[i % noteCols.length], emissiveIntensity: 0.25})); n.visible = false; S.add(n); notes.push(n); }
  const spark = new THREE.Group(); S.add(spark);
  for (let i = 0; i < 8; i++) { const c = e.add(new THREE.ConeGeometry(0.03, 0.22, 6), T('#fff2a0', {emissive: '#ffcc33', emissiveIntensity: 0.8}), 0, 0, 0, spark, false); c.rotation.z = (i / 8) * Math.PI * 2; c.translateY(0.16); }
  const marks: THREE.Group[] = [];
  for (let i = 0; i < 4; i++) { const m = new THREE.Group(); S.add(m); e.add(new THREE.CapsuleGeometry(0.05, 0.22, 4, 8), T('#ffcc33'), 0, 0.2, 0, m); e.add(new THREE.SphereGeometry(0.055, 10, 8), T('#ffcc33'), 0, -0.04, 0, m); marks.push(m); }
  const coinMat = T('#e8a23a', {emissive: '#7a4a00', emissiveIntensity: 0.35});
  const coins: THREE.Mesh[] = []; for (let i = 0; i < 30; i++) coins.push(e.add(new THREE.CylinderGeometry(0.06, 0.06, 0.016, 18), coinMat, 0, -50, 0, S, false));
  // the ONE red ring: a hand-drawn loop, rebuilt as it draws (story.ts sets its geometry)
  const ring = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({color: ACCENT, depthTest: false, depthWrite: false, transparent: true, fog: false, side: THREE.DoubleSide}));
  ring.renderOrder = 50; ring.frustumCulled = false; ring.userData.ndSkip = true; ring.visible = false; S.add(ring);

  // ---------- the globe: "overseas" ----------
  const globe = new THREE.Group(); globe.position.set(...GLOBE); S.add(globe);
  const gt = P.tex(P.globe(3)); e.add(new THREE.SphereGeometry(9, 48, 32), e.toon({map: gt, emissive: '#ffffff', emissiveMap: gt, emissiveIntensity: 0.45}), 0, 0, 0, globe).name = 'planet';
  const tiny = new THREE.Group(); tiny.position.set(-2.4, 8.7, 2.2); tiny.rotation.z = 0.28; globe.add(tiny);
  e.add(e.tbox(1.2, 2.6, 1.2, 1), T('#2f6fa8'), 0, 1.3, 0, tiny);
  e.add(e.tbox(1.3, 0.3, 1.3, 1), T('#24527e'), 0, 2.75, 0, tiny);
  const tagGroup = new THREE.Group(); tagGroup.position.set(-8.2, -1.5, 6.5); globe.add(tagGroup);
  e.wire([0, 3.2, 0], [0, 1.0, 0], 0, 0.02, wireMat, tagGroup);
  const tagPrice = signTex('$12.00', {w: 512, h: 256, bg: '#fff5d8', fg: '#2a2030', border: '#2a2030', sub: 'PER 3 MINUTES'});
  const tagFree = signTex('$0.00', {w: 512, h: 256, bg: '#e6ffe8', fg: '#1e9e55', border: '#1e9e55', sub: 'FREE CALL', aged: false});
  const tagFront = e.add(new THREE.PlaneGeometry(3.2, 1.6), tagPrice, 0, 0, 0, tagGroup);
  e.add(e.tbox(3.3, 1.7, 0.06, 1), M.trimDark, 0, 0, -0.05, tagGroup);

  // ---------- the exchange vault under the booth ("You see,") ----------
  const V = buildVault(e, T, M, signBoard);

  // ---------- the magazine + the TOLL FRAUD stamp (street twist) ----------
  const magazine = magazine3D(e, T); S.add(magazine);
  const stamp = new THREE.Group(); S.add(stamp);
  e.add(e.tbox(1.5, 0.5, 0.05, 1), T('#24324f'), 0, 0, -0.03, stamp);
  e.add(new THREE.PlaneGeometry(1.44, 0.44), signTex('TOLL FRAUD', {w: 900, h: 280, bg: '#fff5d8', fg: '#24324f', border: '#24324f', sub: 'ARRESTED 1972'}), 0, 0, 0.01, stamp, false);

  // ---------- the dorm room ----------
  const D = buildDorm(e, T, M, signBoard, signTex);

  void bw;
  return {
    notes, tagGroup, tagFront, tagFree, tagPrice, hookTag, plate, plateFree, platePrice, birds, coins, steam, flag, spark, marks, globe,
    boothWire: bw.userData.curve as THREE.CatmullRomCurve3, mainWire: trunk.userData.curve as THREE.CatmullRomCurve3,
    cerealLid, boxWhistle, dial, nameTag, nameFront, nameA, nameB, ring,
    ...V, copCar: pc, copLights, copBlue, copDim, magazine, stamp, ...D,
  };
}

type TFn = (c: string, extra?: THREE.MeshToonMaterialParameters) => THREE.MeshToonMaterial;
type SignBoardFn = (parent: THREE.Object3D, text: string, x: number, y: number, z: number, w: number, h: number, o?: Parameters<typeof P.sign>[1]) => THREE.Group;

function dialFace() {
  const [c, g] = P.canvas(256, 256);
  g.fillStyle = '#d8dde2'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 10; i++) { const a = -Math.PI * 0.35 + i * 0.5; g.fillStyle = '#2a2030'; g.beginPath(); g.arc(128 + Math.cos(a) * 86, 128 + Math.sin(a) * 86, 18, 0, 7); g.fill(); }
  g.fillStyle = '#f4ecd8'; g.beginPath(); g.arc(128, 128, 44, 0, 7); g.fill();
  return c;
}

function carBody(e: ToonEngine, car: THREE.Group, paint: THREE.Material, lit: THREE.Material, trimMat?: THREE.Material) {
  const T = (c: string) => e.toon({color: c});
  e.add(e.tbox(4.2, 0.62, 1.8, 2), paint, 0, 0.62, 0, car);
  e.add(e.tbox(2.2, 0.55, 1.6, 2), paint, -0.2, 1.2, 0, car);
  e.add(new THREE.BoxGeometry(2.0, 0.42, 1.64), T('#2c3c5c'), -0.2, 1.2, 0, car, false);
  e.add(e.tbox(4.3, 0.14, 1.86, 1), trimMat ?? T('#e8e6e0'), 0, 0.38, 0, car);
  if (trimMat) e.add(e.tbox(4.22, 0.22, 1.82, 1), trimMat, 0, 0.78, 0, car);
  for (const [dx, dz] of [[-1.35, -0.85], [1.35, -0.85], [-1.35, 0.85], [1.35, 0.85]]) e.add(new THREE.CylinderGeometry(0.33, 0.33, 0.24, 18), T('#26222c'), dx, 0.33, dz, car).rotation.x = Math.PI / 2;
  for (const dz of [-0.55, 0.55]) e.add(new THREE.SphereGeometry(0.12, 10, 8), lit, 2.1, 0.75, dz, car, false);
}

/** a toy whistle in 3D (body, mouthpiece, round chamber) */
function whistle3D(e: ToonEngine, body: THREE.Material, light: THREE.Material) {
  const g = new THREE.Group();
  e.add(new THREE.CapsuleGeometry(0.03, 0.09, 4, 10), body, 0, 0, 0, g, false).rotation.z = Math.PI / 2;
  e.add(new THREE.CylinderGeometry(0.036, 0.036, 0.05, 14), light, 0.055, 0, 0, g, false).rotation.x = Math.PI / 2;
  e.add(new THREE.BoxGeometry(0.03, 0.02, 0.04), body, -0.02, 0.03, 0, g, false);
  return g;
}

/** an eighth note in 3D (head, stem, flag), billboarded by the story */
function note3D(e: ToonEngine, mat: THREE.Material) {
  const g = new THREE.Group();
  const head = e.add(new THREE.SphereGeometry(0.09, 14, 10), mat, 0, 0, 0, g, false); head.scale.set(1.3, 0.92, 0.7); head.rotation.z = 0.45;
  e.add(new THREE.CylinderGeometry(0.02, 0.02, 0.34, 8), mat, 0.1, 0.17, 0, g, false);
  const flag = e.add(new THREE.BoxGeometry(0.15, 0.055, 0.035), mat, 0.16, 0.29, 0, g, false); flag.rotation.z = -0.75;
  return g;
}

/** the magazine that tells his story (cover: a whistle and a headline; not any real magazine) */
function magazine3D(e: ToonEngine, T: TFn) {
  const [c, g] = P.canvas(384, 512);
  g.fillStyle = '#2f6fa8'; g.fillRect(0, 0, 384, 512);
  g.fillStyle = '#ffe9a8'; g.fillRect(0, 0, 384, 96);
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#2a2030'; g.font = '64px "Lilita One"'; g.fillText('MONTHLY', 192, 52);
  g.fillStyle = '#ffffff'; g.font = '58px "Lilita One"'; g.fillText('THE WHISTLE', 192, 160); g.fillText('MAN', 192, 222);
  g.save(); g.translate(192, 360); g.rotate(-0.25);
  g.fillStyle = '#ffd23a'; g.beginPath(); g.roundRect(-110, -38, 190, 76, 34); g.fill(); g.lineWidth = 10; g.strokeStyle = '#1b1822'; g.stroke();
  g.beginPath(); g.arc(70, 0, 34, 0, 7); g.fillStyle = '#ffe98a'; g.fill(); g.stroke(); g.restore();
  g.fillStyle = '#ffe9a8'; g.font = '40px "Lilita One"'; g.fillText('FREE CALLS?!', 192, 470);
  const m = new THREE.Group();
  e.add(new THREE.BoxGeometry(0.3, 0.4, 0.02), [T('#f4ecd8'), T('#f4ecd8'), T('#f4ecd8'), T('#f4ecd8'), e.toon({map: P.tex(c)}), T('#2f6fa8')], 0, 0, 0, m, false);
  m.visible = false; return m;
}

function buildVault(e: ToonEngine, T: TFn, M: Record<string, THREE.Material>, signBoard: SignBoardFn) {
  const S = e.scene, y0 = VAULT_Y;
  const g = new THREE.Group(); g.position.set(0, y0, 0); S.add(g);
  const tile = e.texMat(P.plaster(41, 168, 78), 2, 2), floorMat = e.texMat(P.planks(42), 3, 3), conc = e.texMat(P.plaster(43, 30, 70), 2, 2);
  // shell: floor, back wall, side walls, ceiling slab (no shadows from the shell: the cutaway stays bright)
  e.add(e.tbox(11, 0.3, 12.4, 2), floorMat, 0, -0.15, 1.6, g, false);
  const back = e.add(e.tbox(11, 6.6, 0.3, 2), tile, 0, 3.3, -4.3, g, false); void back;
  for (const s of [-1, 1]) e.add(e.tbox(0.3, 6.6, 12.4, 2), tile, s * 5.5, 3.3, 1.6, g, false);
  {                                                                            // ceiling slab (under the sidewalk), holed for the duct
    const X0 = -5.8, X1 = 5.8, Z0 = -4.8, Z1 = 8.0, hx0 = DUCT[0] - DUCT_R, hx1 = DUCT[0] + DUCT_R, hz0 = DUCT[2] - DUCT_R, hz1 = DUCT[2] + DUCT_R;
    const piece = (xa: number, xb: number, za: number, zb: number) => e.add(e.tbox(xb - xa, 0.3, zb - za, 2), conc, (xa + xb) / 2, 6.55, (za + zb) / 2, g, false);
    piece(X0, hx0, Z0, Z1); piece(hx1, X1, Z0, Z1); piece(hx0, hx1, Z0, hz0); piece(hx0, hx1, hz1, Z1);
  }
  // dado rail and skirting
  e.add(e.tbox(10.9, 0.12, 0.08, 1), M.trimDark, 0, 1.1, -4.12, g); e.add(e.tbox(10.9, 0.22, 0.1, 1), M.trimDark, 0, 0.11, -4.1, g);
  // the long-distance tunnel through the back wall (more world: cables and lamps receding)
  const tun = new THREE.Group(); tun.position.set(1.6, 0, -4.3); g.add(tun);
  e.add(e.tbox(2.4, 0.25, 0.4, 1), M.trimDark, 0, 3.0, 0.1, tun);
  for (const s of [-1, 1]) e.add(e.tbox(0.25, 3.0, 0.4, 1), M.trimDark, s * 1.1, 1.5, 0.1, tun);
  e.add(e.tbox(2.0, 0.1, 14, 2), conc, 0, 0.0, -7, tun, false);
  e.add(e.tbox(2.0, 0.1, 14, 2), conc, 0, 2.9, -7, tun, false);
  for (const s of [-1, 1]) e.add(e.tbox(0.1, 3.0, 14, 2), e.texMat(P.brick(44, 24, 30, 48), 1, 1), s * 1.0, 1.5, -7, tun, false);
  for (let k = 0; k < 6; k++) {
    e.add(new THREE.SphereGeometry(0.12, 10, 8), T('#ffe2a0', {emissive: '#ffb84a', emissiveIntensity: 1}), 0, 2.6, -1 - k * 2.3, tun, false);
    for (const dy of [0.5, 0.8, 1.1]) e.add(new THREE.CylinderGeometry(0.04, 0.04, 2.3, 6), T(['#3a3242', '#2f5f8a', '#6a4a2a'][Math.round(dy * 10) % 3]), 0.82, dy, -1.2 - k * 2.3, tun, false).rotation.x = Math.PI / 2;
  }
  // rows of switch racks with blinking lamps (left and right), two singing horns
  const relay = (() => {
    const [c, gg] = P.canvas(256, 512);
    gg.fillStyle = '#4a5a70'; gg.fillRect(0, 0, 256, 512);
    for (let r = 0; r < 14; r++) { gg.fillStyle = '#39465a'; gg.fillRect(12, 18 + r * 35, 232, 26); for (let k = 0; k < 7; k++) { gg.fillStyle = '#c9d2d8'; gg.beginPath(); gg.arc(30 + k * 33, 31 + r * 35, 9, 0, 7); gg.fill(); } }
    return c;
  })();
  const rackMat = e.texMat(relay, 1, 1, '#ffffff');
  const lampOn = T('#fff1a8', {emissive: '#ffd23a', emissiveIntensity: 1.2}), lampOff = T('#5a5866');
  const lamps: THREE.Mesh[] = [];
  const horns: THREE.Object3D[] = [];
  const rack = (x: number, z: number, ry: number, horn: boolean) => {
    const r = new THREE.Group(); r.position.set(x, 0, z); r.rotation.y = ry; g.add(r);
    e.add(e.tbox(0.9, 2.7, 0.6, 1), M.trimDark, 0, 1.35, 0, r);
    e.add(new THREE.PlaneGeometry(0.78, 2.4), rackMat, 0, 1.4, 0.31, r, false);
    for (let k = 0; k < 4; k++) { const l = e.add(new THREE.SphereGeometry(0.045, 8, 6), lampOff, -0.27 + k * 0.18, 2.72, 0.3, r, false); lamps.push(l); }
    if (horn) {
      const h = new THREE.Group(); h.position.set(0, 2.95, 0.1); r.add(h);
      e.add(new THREE.CylinderGeometry(0.05, 0.05, 0.3, 8), M.trimDark, 0, 0.15, 0, h);
      const cone = e.add(new THREE.ConeGeometry(0.28, 0.5, 18, 1, true), T('#e9b44c', {side: THREE.DoubleSide}), 0, 0.45, 0.2, h); cone.rotation.x = -Math.PI / 2 - 0.3;
      horns.push(h);
    }
  };
  for (let i = 0; i < 4; i++) { rack(-4.9, -3.0 + i * 1.05, Math.PI / 2, i === 1); rack(4.9, -3.0 + i * 1.05, -Math.PI / 2, i === 2); }
  for (let i = 0; i < 3; i++) rack(-3.6 + i * 1.0, -3.8, 0, false);
  // cables over the racks (sagging, colourful)
  for (let i = 0; i < 5; i++) e.wire([-4.7, 3.0 + i * 0.12, -3.2 + i * 0.6], [4.7, 3.0 + i * 0.1, -3.4 + i * 0.7], 0.6 + i * 0.1, 0.035, T(['#2f5f8a', '#6a4a2a', '#2f7a5a', '#7a3f6a', '#3a3242'][i]), g);
  // pendant lamps
  for (const x of [-2.5, 2.5]) {
    e.add(new THREE.CylinderGeometry(0.015, 0.015, 1.4, 6), M.trimDark, x, 5.7, 0.4, g, false);
    e.add(new THREE.ConeGeometry(0.4, 0.3, 16, 1, true), T('#2f6e64', {side: THREE.DoubleSide}), x, 4.95, 0.4, g, false);
    e.add(new THREE.SphereGeometry(0.13, 10, 8), T('#fff4d0', {emissive: '#ffd27a', emissiveIntensity: 1}), x, 4.85, 0.4, g, false);
  }
  // THE GATE to the long-distance line: posts, a striped barrier arm, the 2600 sign, a lamp
  const gate = new THREE.Group(); gate.position.set(1.3, 0, -1.2); g.add(gate);
  e.add(e.tbox(0.3, 1.3, 0.3, 1), T('#e9b44c'), -0.9, 0.65, 0, gate);
  e.add(e.tbox(0.3, 1.0, 0.3, 1), T('#e9b44c'), 1.3, 0.5, 0, gate);
  const barrier = new THREE.Group(); barrier.position.set(-0.9, 1.15, 0.2); gate.add(barrier);
  const stripes = (() => { const [c, gg] = P.canvas(512, 64); for (let i = 0; i < 8; i++) { gg.fillStyle = i % 2 ? '#f4f1ea' : '#2f6fa8'; gg.fillRect(i * 64, 0, 64, 64); } return c; })();
  e.add(new THREE.BoxGeometry(2.3, 0.14, 0.08), e.toon({map: P.tex(stripes)}), 1.15, 0, 0, barrier);
  const gateGreen = T('#7dff9a', {emissive: '#2fd45a', emissiveIntensity: 1.2}), gateAmber = T('#ffc04a', {emissive: '#ff9a1a', emissiveIntensity: 0.9});
  const gateLamp = e.add(new THREE.SphereGeometry(0.16, 14, 10), gateAmber, -0.9, 1.45, 0, gate, false);
  signBoard(gate, 'TRUNK LINE', 0.2, 2.15, -0.3, 1.9, 0.42, {bg: '#f4ecd8', fg: '#2a2030', sub: 'LONG DISTANCE'});
  e.add(new THREE.BoxGeometry(0.07, 1.0, 0.07), M.trimDark, -0.6, 1.6, -0.3, gate); e.add(new THREE.BoxGeometry(0.07, 1.0, 0.07), M.trimDark, 1.0, 1.6, -0.3, gate);
  // the big 2600 Hz sign (lights up on "this line is free")
  const freeSign = new THREE.Group(); freeSign.position.set(-1.2, 4.1, -4.0); g.add(freeSign);
  signBoard(freeSign, '2600 Hz', 0, 0, 0, 2.6, 1.0, {bg: '#2c3e74', fg: '#ffe9a8', glow: '#ffb84a', border: '#ffe9a8', sub: '= THIS LINE IS FREE', aged: false});
  // the frequency meter on a stand (needle hits 2600 on "exactly")
  const meter = new THREE.Group(); meter.position.set(-2.6, 0, -2.4); meter.rotation.y = 0.35; g.add(meter);
  e.add(new THREE.CylinderGeometry(0.06, 0.08, 1.9, 8), M.trimDark, 0, 0.95, 0, meter);
  e.add(new THREE.CylinderGeometry(0.62, 0.62, 0.14, 32), M.trimDark, 0, 2.3, 0, meter).rotation.x = Math.PI / 2;
  const face = (() => {
    const [c, gg] = P.canvas(512, 512);
    gg.fillStyle = '#fdf6e4'; gg.beginPath(); gg.arc(256, 256, 250, 0, 7); gg.fill();
    gg.strokeStyle = '#2a2030'; gg.lineWidth = 8; gg.textAlign = 'center'; gg.textBaseline = 'middle';
    gg.fillStyle = 'rgba(47,212,90,.35)'; gg.beginPath(); gg.moveTo(256, 300); gg.arc(256, 300, 200, -Math.PI / 2 - 0.12, -Math.PI / 2 + 0.12); gg.fill();
    for (let i = 0; i <= 10; i++) { const a = Math.PI + i * Math.PI / 10; gg.beginPath(); gg.moveTo(256 + Math.cos(a) * 170, 300 + Math.sin(a) * 170); gg.lineTo(256 + Math.cos(a) * 205, 300 + Math.sin(a) * 205); gg.stroke(); }
    gg.fillStyle = '#2a2030'; gg.font = '54px "Lilita One"'; gg.fillText('2600', 256, 64); gg.font = '40px "Lilita One"'; gg.fillText('Hz', 256, 420);
    return c;
  })();
  e.add(new THREE.CircleGeometry(0.56, 40), e.toon({map: P.tex(face)}), 0, 2.3, 0.075, meter, false);
  const needle = new THREE.Group(); needle.position.set(0, 2.3 - 0.06, 0.09); meter.add(needle);
  e.add(new THREE.BoxGeometry(0.035, 0.42, 0.02), T('#2a2030'), 0, 0.21, 0, needle, false);
  e.add(new THREE.CylinderGeometry(0.05, 0.05, 0.03, 12), T('#2a2030'), 0, 0, 0, needle, false).rotation.x = Math.PI / 2;
  // the plug (the line, handed over): a fat phone plug on a cable
  const plug = new THREE.Group(); g.add(plug);
  e.add(new THREE.CylinderGeometry(0.07, 0.07, 0.26, 12), T('#2f2c38'), 0, 0, 0, plug, false).rotation.z = Math.PI / 2;
  e.add(new THREE.CylinderGeometry(0.03, 0.03, 0.2, 10), T('#d8dde2'), 0.22, 0, 0, plug, false).rotation.z = Math.PI / 2;
  e.add(new THREE.SphereGeometry(0.04, 10, 8), T('#d8dde2'), 0.33, 0, 0, plug, false);
  // crates and spools on the floor (clutter)
  e.add(new THREE.CylinderGeometry(0.5, 0.5, 0.3, 18), M.wood, 3.6, 0.5, 2.6, g).rotation.x = Math.PI / 2;
  e.add(new THREE.CylinderGeometry(0.25, 0.25, 0.32, 16), T('#2f5f8a'), 3.6, 0.5, 2.6, g).rotation.x = Math.PI / 2;
  e.add(e.tbox(0.8, 0.6, 0.6, 1), M.wood, -3.8, 0.3, 2.8, g); e.add(e.tbox(0.6, 0.45, 0.5, 1), M.wood, -3.7, 0.82, 2.7, g);
  signBoard(g, 'BELL EXCHANGE', -3.9, 4.6, -4.12, 2.2, 0.5, {bg: '#e9dcc0', fg: '#2f6e64'});
  return {lamps, lampOn, lampOff, barrier, gateLamp, gateGreen, gateAmber, freeSign, needle, plug, horns};
}

function buildDorm(e: ToonEngine, T: TFn, M: Record<string, THREE.Material>, signBoard: SignBoardFn, signTex: (t: string, o: Parameters<typeof P.sign>[1]) => THREE.Material) {
  const S = e.scene;
  const g = new THREE.Group(); g.position.set(...DORM); S.add(g);
  const paper = (() => { const [c, gg] = P.canvas(256, 256); gg.fillStyle = '#e9d6a8'; gg.fillRect(0, 0, 256, 256); for (let x = 0; x < 256; x += 32) { gg.fillStyle = '#d9b97e'; gg.fillRect(x + 12, 0, 8, 256); } return c; })();
  const wall = e.texMat(paper, 3, 2), floor = e.texMat(P.planks(51), 3, 3);
  e.add(e.tbox(8, 0.2, 10, 2), floor, 0, -0.1, 1.3, g, false);
  // back wall with a window cut-out (4 panels around the hole)
  const bz = -3.6, wx0 = -0.6, wx1 = 1.6, wy0 = 1.1, wy1 = 2.6, H = 3.4;
  e.add(e.tbox(4 + wx0, H, 0.2, 2), wall, (-4 + wx0) / 2, H / 2, bz, g, false);
  e.add(e.tbox(4 - wx1, H, 0.2, 2), wall, (4 + wx1) / 2, H / 2, bz, g, false);
  e.add(e.tbox(wx1 - wx0, wy0, 0.2, 2), wall, (wx0 + wx1) / 2, wy0 / 2, bz, g, false);
  e.add(e.tbox(wx1 - wx0, H - wy1, 0.2, 2), wall, (wx0 + wx1) / 2, (H + wy1) / 2, bz, g, false);
  e.add(e.tbox(wx1 - wx0 + 0.2, 0.12, 0.3, 1), M.trim, (wx0 + wx1) / 2, wy0 - 0.02, bz + 0.1, g);
  e.add(new THREE.BoxGeometry(0.06, wy1 - wy0, 0.06), M.trim, (wx0 + wx1) / 2, (wy0 + wy1) / 2, bz, g, false);
  e.add(new THREE.BoxGeometry(wx1 - wx0, 0.06, 0.06), M.trim, (wx0 + wx1) / 2, (wy0 + wy1) / 2, bz, g, false);
  for (const s of [-1, 1]) e.add(e.tbox(0.2, H, 10, 2), wall, s * 4, H / 2, 1.3, g, false);
  e.add(e.tbox(8.4, 0.2, 10.4, 2), M.trim, 0, H + 0.1, 1.3, g, false);
  // outside the window: a campus lawn, trees, a brick hall with a clock (more world)
  e.add(new THREE.PlaneGeometry(40, 30), T('#7fbf5a'), 0, 0.02, -18, g, false).rotation.x = -Math.PI / 2;
  const trees: THREE.Mesh[] = [], curtains: THREE.Mesh[] = [];
  for (let i = 0; i < 6; i++) {
    const tx = -6 + i * 2.6, tz = -6 - (i % 3) * 2.2;
    e.add(new THREE.CylinderGeometry(0.12, 0.16, 1.6, 8), M.pole, tx, 0.8, tz, g);
    const crown = e.add(new THREE.SphereGeometry(0.9 + (i % 2) * 0.3, 14, 10), T(['#4f9e4a', '#62b04f', '#3f8a46'][i % 3]), tx, 2.1, tz, g);
    crown.userData.base = crown.position.clone(); trees.push(crown);
  }
  // curtains either side of the window (they wave in the draught)
  const fabric = (() => { const [c, gg] = P.canvas(256, 256); for (let x = 0; x < 256; x += 32) { const gr = gg.createLinearGradient(x, 0, x + 32, 0); gr.addColorStop(0, '#2f6fb8'); gr.addColorStop(0.5, '#5a9be0'); gr.addColorStop(1, '#2f6fb8'); gg.fillStyle = gr; gg.fillRect(x, 0, 32, 256); } return c; })();
  const curtainMat = e.toon({map: P.tex(fabric, 1, 1), side: THREE.DoubleSide});
  for (const x of [wx0 - 0.3, wx1 + 0.3]) {
    const c = e.add(new THREE.PlaneGeometry(0.55, wy1 - wy0 + 0.7, 6, 10), curtainMat, x, (wy0 + wy1) / 2 + 0.1, bz + 0.16, g, false);
    c.userData.base = (c.geometry.attributes.position.array as Float32Array).slice(); curtains.push(c);
  }
  e.add(new THREE.CylinderGeometry(0.025, 0.025, wx1 - wx0 + 1.4, 8), M.trimDark, (wx0 + wx1) / 2, wy1 + 0.42, bz + 0.18, g, false).rotation.z = Math.PI / 2;
  const hall = new THREE.Group(); hall.position.set(1.5, 0, -16); g.add(hall);
  e.add(e.tbox(12, 6, 3, 2), M.brick2, 0, 3, 0, hall);
  e.add(e.tbox(3, 3, 3, 2), M.brick2, 0, 7.5, 0, hall);
  e.add(new THREE.CircleGeometry(0.8, 28), T('#fdf6e4'), 0, 7.6, 1.55, hall, false);
  for (let i = 0; i < 5; i++) e.add(new THREE.BoxGeometry(1, 1.6, 0.1), M.glassLit, -4.4 + i * 2.2, 3, 1.52, hall, false);
  // door on the right wall (the buyers queue in the hall outside)
  e.add(e.tbox(0.12, 2.3, 1.2, 1), M.trimDark, 3.92, 1.15, 1.6, g);
  e.add(new THREE.BoxGeometry(0.05, 2.2, 1.05), T('#2a2430'), 3.9, 1.1, 1.6, g, false);
  // bunk bed (left), desk (centre), shelf, posters, pennant, rug
  const bed = new THREE.Group(); bed.position.set(-3.0, 0, -2.4); g.add(bed);
  for (const [x, z] of [[-0.9, -0.5], [0.9, -0.5], [-0.9, 0.5], [0.9, 0.5]]) e.add(e.tbox(0.08, 2.6, 0.08, 1), M.wood, x, 1.3, z, bed);
  for (const y of [0.5, 1.8]) { e.add(e.tbox(1.9, 0.12, 1.05, 1), M.wood, 0, y, 0, bed); e.add(e.tbox(1.8, 0.2, 0.95, 1), T('#5b7fd0'), 0, y + 0.16, 0, bed); e.add(e.tbox(0.5, 0.15, 0.7, 1), T('#f4f1ea'), -0.6, y + 0.32, 0, bed); }
  const desk = new THREE.Group(); desk.position.set(0.5, 0, -2.6); g.add(desk);
  e.add(e.tbox(2.4, 0.08, 0.9, 1), M.wood, 0, 0.95, 0, desk);
  for (const [x, z] of [[-1.1, -0.38], [1.1, -0.38], [-1.1, 0.38], [1.1, 0.38]]) e.add(e.tbox(0.07, 0.95, 0.07, 1), M.wood, x, 0.47, z, desk);
  const dormLamp = e.add(new THREE.SphereGeometry(0.1, 10, 8), T('#fff4d0', {emissive: '#ffd27a', emissiveIntensity: 1}), -0.95, 1.5, -0.1, desk, false);
  e.add(new THREE.CylinderGeometry(0.02, 0.02, 0.5, 6), M.trimDark, -0.95, 1.22, -0.15, desk, false);
  e.add(new THREE.ConeGeometry(0.2, 0.18, 14, 1, true), T('#2f6e64', {side: THREE.DoubleSide}), -0.95, 1.58, -0.1, desk, false);
  e.add(e.tbox(0.4, 0.04, 0.3, 1), T('#3a3242'), 0.8, 1.01, 0.05, desk);                         // soldering mat
  e.add(new THREE.CylinderGeometry(0.015, 0.03, 0.3, 8), T('#c84a3a'), 0.85, 1.06, 0.05, desk, false).rotation.z = Math.PI / 2 - 0.2;
  for (let i = 0; i < 5; i++) e.add(new THREE.BoxGeometry(0.06, 0.25, 0.18), T(['#2f6fa8', '#e9b44c', '#7a4fc2', '#2f8f83', '#d96a4a'][i]), -0.4 + i * 0.07, 1.12, -0.3, desk, false);
  signBoard(g, 'ELECTRONICS CLUB', -1.9, 2.55, bz + 0.12, 1.5, 0.55, {bg: '#f4ecd8', fg: '#2f6fa8', sub: 'TUES 8PM'});
  const pen = e.add(new THREE.ConeGeometry(0.3, 1.5, 3), T('#2f6e64'), 2.6, 2.6, bz + 0.15, g, false); pen.rotation.z = Math.PI / 2; pen.scale.set(1, 1, 0.1);
  e.add(new THREE.CircleGeometry(1.2, 30), T('#c9763a'), 0.4, 0.01, -0.4, g, false).rotation.x = -Math.PI / 2;
  // the blue box: built from parts on the desk (case, keypad, lid) + its price card
  const blueBox = new THREE.Group(); blueBox.position.set(DORM[0] + 0.15, 1.0, DORM[2] - 2.5); S.add(blueBox);
  const caseM = e.add(e.tbox(0.42, 0.12, 0.3, 1), T('#2f6fd8'), 0, 0.06, 0, blueBox);
  const pad = new THREE.Group(); pad.position.set(0, 0.125, 0.02); blueBox.add(pad);
  for (let i = 0; i < 12; i++) e.add(e.tbox(0.06, 0.03, 0.05, 1), T('#f4f1ea'), -0.1 + (i % 4) * 0.068, 0, -0.07 + Math.floor(i / 4) * 0.07, pad);
  const lid = e.add(e.tbox(0.36, 0.02, 0.06, 1), T('#24324f'), 0, 0.13, -0.11, blueBox);
  const boxParts: THREE.Object3D[] = [caseM, pad, lid];
  const priceCard = new THREE.Group(); priceCard.position.set(DORM[0] + 1.05, 1.22, DORM[2] - 2.35); S.add(priceCard);
  e.add(e.tbox(0.5, 0.32, 0.03, 1), M.trimDark, 0, 0, -0.02, priceCard);
  e.add(new THREE.PlaneGeometry(0.46, 0.28), signTex('$150', {w: 512, h: 300, bg: '#fff5d8', fg: '#1e7a45', border: '#1e7a45', sub: 'EACH', aged: false}), 0, 0, 0.001, priceCard, false);
  const billTex = (() => { const [c, gg] = P.canvas(256, 128); gg.fillStyle = '#bfe0b0'; gg.fillRect(0, 0, 256, 128); gg.strokeStyle = '#2f6e4a'; gg.lineWidth = 8; gg.strokeRect(8, 8, 240, 112); gg.fillStyle = '#2f6e4a'; gg.beginPath(); gg.arc(128, 64, 30, 0, 7); gg.fill(); gg.font = '48px "Lilita One"'; gg.fillText('$', 20, 60); return c; })();
  const billMat = e.toon({map: P.tex(billTex), side: THREE.DoubleSide});
  const bills: THREE.Mesh[] = []; for (let i = 0; i < 8; i++) { const b = e.add(new THREE.PlaneGeometry(0.26, 0.13), billMat, 0, -50, 0, S, false); bills.push(b); }
  // the apple (generic fruit, NOT a logo): body, dimple, stem, leaf
  const apple = new THREE.Group(); S.add(apple);
  const ab = e.add(new THREE.SphereGeometry(0.3, 24, 18), T('#d9432b'), 0, 0.28, 0, apple); ab.scale.set(1.08, 0.95, 1.08);
  e.add(new THREE.SphereGeometry(0.07, 10, 8), T('#a8301f'), 0, 0.55, 0, apple, false);
  e.add(new THREE.CylinderGeometry(0.02, 0.025, 0.16, 6), T('#5a3a26'), 0.02, 0.62, 0, apple, false).rotation.z = -0.25;
  const leaf = e.add(new THREE.SphereGeometry(0.08, 10, 6), T('#4f9e4a'), 0.12, 0.64, 0, apple, false); leaf.scale.set(1.6, 0.5, 0.8); leaf.rotation.z = 0.5;
  e.add(new THREE.SphereGeometry(0.09, 10, 8), T('#f08a6a'), -0.12, 0.38, 0.24, apple, false).scale.set(1, 1.4, 0.4);   // shine
  apple.visible = false;
  const dustMat = new THREE.MeshToonMaterial({gradientMap: e.grad, color: '#f6efe8', transparent: true, opacity: 0.85});
  const dust: THREE.Mesh[] = []; for (let i = 0; i < 6; i++) dust.push(e.add(new THREE.SphereGeometry(0.12, 10, 8), dustMat.clone(), 0, -50, 0, S, false));
  // name labels for the two Steves
  const steveTags = ['STEVE W.', 'STEVE J.'].map((t) => {
    const n = new THREE.Group(); S.add(n);
    e.add(e.tbox(0.98, 0.36, 0.05, 1), M.trimDark, 0, 0, -0.035, n);
    e.add(new THREE.PlaneGeometry(0.92, 0.3), signTex(t, {w: 768, h: 250, bg: '#fffaf0', fg: '#2a2030', border: '#2a2030', aged: false}), 0, 0, 0, n, false);
    e.add(new THREE.ConeGeometry(0.06, 0.12, 4), M.trimDark, 0, -0.23, -0.035, n, false).rotation.z = Math.PI;
    n.visible = false; return n;
  });
  const magazine2 = magazine3D(e, T); S.add(magazine2);
  return {blueBox, boxParts, priceCard, bills, apple, dust, steveTags, magazine2, dormLamp, trees, curtains};
}
