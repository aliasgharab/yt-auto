// The channel's brand set: an old-town street at golden hour that opens onto a harbour at sunset.
// Used by the avatar and banner (Brand.tsx). The street runs along z (camera looks down -z); the road is
// x in [-ROAD, ROAD], sidewalks out to FACADE, shop fronts face the road. Shop signs nod to the story
// lanes (phones, lotteries, banks, game shows, casinos) without naming any real business.
import * as THREE from 'three';
import {ToonEngine} from '../../toon/engine';
import * as P from '../../toon/paint';

export const ROAD = 2.2;          // half-width of the road (m)
export const SIDEWALK = 0.15;
export const FACADE = 5;          // shop fronts stand at |x| = FACADE
export const END_Z = -30;         // the street opens onto the harbour here

export function buildSet(e: ToonEngine) {
  const S = e.scene;
  const T = (c: string, extra: THREE.MeshToonMaterialParameters = {}) => e.toon({color: c, ...extra});
  const M = {
    brick: e.texMat(P.brick(1), 1, 1), brick2: e.texMat(P.brick(2, 28, 40, 58), 1, 1), brick3: e.texMat(P.brick(3, 18, 30, 52), 1, 1),
    mint: e.texMat(P.clapboard(4, 160, 34, 70), 1, 1), blue: e.texMat(P.clapboard(5, 210, 26, 66), 1, 1), cream: e.texMat(P.clapboard(6, 42, 40, 80), 1, 1),
    walk: e.texMat(P.sidewalk(7), 1, 1), road: e.texMat(P.brick(8, 26, 16, 60), 3, 60), cross: e.texMat(P.asphalt(8), 60, 2), wood: e.texMat(P.planks(9), 1, 1),
    trim: T('#f4ecd8'), trimDark: T('#3c3346'), glass: T('#2c3c5c'), glassLit: T('#ffd79a', {emissive: '#b8741c', emissiveIntensity: 0.6}),
    metal: T('#9fb7c2'), pole: T('#7a5838'), roof: e.texMat(P.shingles(10), 2, 2),
  };
  const signMat = (text: string, o: Parameters<typeof P.sign>[1] = {}, w = 512, h = 256) =>
    e.toon({map: P.tex(P.sign(text, {w, h, ...o}))});

  // ---------- ground ----------
  const road = e.add(new THREE.PlaneGeometry(ROAD * 2 + 0.4, 120), M.road, 0, 0, -40, S, false); road.rotation.x = -Math.PI / 2;
  for (let z = -10.5; z > END_Z; z -= 3.2) e.add(new THREE.BoxGeometry(0.12, 0.012, 1.4), T('#f2d36b'), 0, 0.006, z, S, false);      // centre dashes
  for (let i = 0; i < 7; i++) e.add(new THREE.BoxGeometry(0.42, 0.014, 2.0), T('#f4efe4'), -1.8 + i * 0.6, 0.007, 4.2, S, false);  // crosswalk
  for (const s of [-1, 1]) {
    e.add(e.tbox(FACADE - ROAD, SIDEWALK, 60, 2), M.walk, s * (ROAD + FACADE) / 2, SIDEWALK / 2, -10, S, false);
    e.add(e.tbox(0.2, 0.2, 60, 1), T('#bdb3a6'), s * (ROAD + 0.1), 0.1, -10, S, false);                                      // kerb
  }
  const manhole = e.add(new THREE.CylinderGeometry(0.42, 0.42, 0.03, 24), T('#5a5058'), 0.9, 0.015, 7.6, S, false); manhole.receiveShadow = true;
  // the cross street and the harbour promenade at the end of the street
  const cross = e.add(new THREE.PlaneGeometry(240, 6), M.cross, 0, 0.002, END_Z - 3, S, false); cross.rotation.x = -Math.PI / 2;
  e.add(e.tbox(240, SIDEWALK, 4, 2), M.walk, 0, SIDEWALK / 2, END_Z - 8, S, false);
  for (let x = -60; x <= 60; x += 2.4) e.add(new THREE.CylinderGeometry(0.05, 0.05, 1.0, 6), M.trimDark, x, 0.65, END_Z - 9.6, S, false);
  for (const y of [0.75, 1.12]) e.add(new THREE.BoxGeometry(120, 0.06, 0.06), M.trimDark, 0, y, END_Z - 9.6, S, false);
  const water = e.add(new THREE.PlaneGeometry(1400, 700), T('#4f8fc8', {emissive: '#3a6fa8', emissiveIntensity: 0.25}), 0, -0.4, END_Z - 360, S, false);
  water.rotation.x = -Math.PI / 2;
  // sun glitter on the water: little bright dashes
  const glint = T('#fff1c8', {emissive: '#ffd27a', emissiveIntensity: 1.0}), rg = P.rng(77);
  for (let i = 0; i < 70; i++) { const d = 30 + rg() * 220; e.add(new THREE.BoxGeometry(0.6 + rg() * 1.6, 0.02, 0.12), glint, (rg() - 0.5) * d * 0.5 + 6, -0.38, END_Z - 10 - d, S, false); }
  // a far skyline across the water (fog turns it into soft violet-peach shapes)
  const sky = P.rng(91);
  for (let i = 0; i < 40; i++) {
    const x = -300 + i * 15 + sky() * 6, h = 6 + sky() * 16, w = 8 + sky() * 9, z = END_Z - 420 - sky() * 60;
    e.add(new THREE.BoxGeometry(w, h, 10), T(['#8a7fa8', '#7d86b0', '#9a84a0'][i % 3]), x, h / 2 - 0.4, z, S, false);
  }
  // a lighthouse on a breakwater, a sail boat: small things to find
  const lh = new THREE.Group(); lh.position.set(-22, -0.4, END_Z - 70); S.add(lh);
  e.add(e.tbox(14, 1.2, 3, 2), T('#9a8f86'), 6, 0.4, 0, lh);
  e.add(new THREE.CylinderGeometry(0.9, 1.3, 7, 16), T('#f4ecd8'), 0, 4.2, 0, lh);
  for (const y of [2.4, 5.0]) e.add(new THREE.CylinderGeometry(1.2 - y * 0.05, 1.25 - y * 0.05, 0.9, 16), T('#2f6fa8'), 0, y, 0, lh, false);
  e.add(new THREE.CylinderGeometry(0.7, 0.7, 1.0, 12), T('#fff1a8', {emissive: '#ffd23a', emissiveIntensity: 1}), 0, 8.2, 0, lh, false);
  e.add(new THREE.ConeGeometry(1.0, 1.0, 12), M.trimDark, 0, 9.2, 0, lh);
  const boat = new THREE.Group(); boat.position.set(16, -0.4, END_Z - 55); S.add(boat);
  e.add(e.tbox(4, 0.8, 1.4, 1), T('#f4ecd8'), 0, 0.4, 0, boat);
  e.add(new THREE.CylinderGeometry(0.06, 0.06, 5, 6), M.trimDark, 0, 3.2, 0, boat);
  const sail = new THREE.BufferGeometry(); sail.setAttribute('position', new THREE.Float32BufferAttribute([0.1, 1.2, 0, 0.1, 5.4, 0, 2.2, 1.2, 0], 3)); sail.computeVertexNormals();
  e.add(sail, T('#ffe9a8', {side: THREE.DoubleSide}), 0, 0, 0, boat);
  e.addClouds(18, 47, [600, 900], [60, 220]);

  // ---------- buildings (both sides, shop fronts facing the road) ----------
  const windowAt = (parent: THREE.Object3D, x: number, y: number, z: number, w = 1.0, h = 1.5, lit = false) => {
    e.add(e.tbox(w + 0.24, h + 0.24, 0.12, 1), M.trim, x, y, z, parent);
    e.add(new THREE.BoxGeometry(w, h, 0.06), lit ? M.glassLit : M.glass, x, y, z + 0.05, parent, false);
    e.add(new THREE.BoxGeometry(0.07, h, 0.08), M.trim, x, y, z + 0.08, parent, false);
    e.add(new THREE.BoxGeometry(w, 0.07, 0.08), M.trim, x, y + h * 0.1, z + 0.08, parent, false);
    e.add(e.tbox(w + 0.4, 0.12, 0.3, 1), M.trim, x, y - h / 2 - 0.16, z + 0.1, parent);
  };
  /** a building on side s (-1 left, +1 right) from z0 to z1; local +z is its front, local +x runs down the street */
  const building = (s: -1 | 1, z0: number, z1: number, h: number, mat: THREE.Material, floors: number, lit: number) => {
    const g = new THREE.Group(), w = Math.abs(z1 - z0), d = 8;
    g.position.set(s * (FACADE + d / 2), 0, (z0 + z1) / 2); g.rotation.y = -s * Math.PI / 2; S.add(g);
    e.add(e.tbox(w, h, d, 2), mat, 0, h / 2, 0, g);
    e.add(e.tbox(w + 0.4, 0.45, d + 0.5, 1), M.trim, 0, h + 0.2, 0.2, g);
    e.add(e.tbox(w + 0.2, 0.25, d + 0.2, 1), M.trimDark, 0, h - 0.25, 0.1, g);
    const cols = Math.max(1, Math.floor(w / 2.1));
    for (let fl = 1; fl < floors; fl++) for (let i = 0; i < cols; i++) windowAt(g, -w / 2 + (i + 0.5) * (w / cols), 1.0 + fl * 2.9, d / 2 + 0.02, 1.0, 1.5, ((i + fl + lit) % 3) === 0);
    return {g, w, d};
  };
  /** ground-floor shop front: lit window, door, optional awning */
  const shop = (b: {g: THREE.Group; w: number; d: number}, awn?: [string, string]) => {
    const z = b.d / 2 + 0.02, ww = Math.min(4.6, b.w - 2.4);
    e.add(e.tbox(ww + 0.3, 2.3, 0.1, 1), M.trimDark, -0.5, 1.45, z, b.g);
    e.add(new THREE.BoxGeometry(ww, 2.0, 0.06), M.glassLit, -0.5, 1.45, z + 0.06, b.g, false);
    for (let k = 1; k < 3; k++) e.add(new THREE.BoxGeometry(0.08, 2.0, 0.1), M.trimDark, -0.5 - ww / 2 + k * ww / 3, 1.45, z + 0.08, b.g, false);
    e.add(e.tbox(1.0, 2.3, 0.14, 1), M.wood, ww / 2 + 0.5, 1.3, z, b.g);
    if (awn) { const a = e.add(new THREE.PlaneGeometry(ww + 1, 1.4), e.toon({map: P.tex(P.awning(awn[0], awn[1])), side: THREE.DoubleSide, alphaTest: 0.5}), -0.5, 2.95, z + 0.6, b.g, true); a.rotation.x = -0.75; }
  };
  /** a blade sign sticking out of the facade, so it faces down the street (towards the camera) */
  const blade = (b: {g: THREE.Group; d: number}, x: number, y: number, text: string, o: Parameters<typeof P.sign>[1], w = 1.3, h = 0.8) => {
    const g = new THREE.Group(); g.position.set(x, y, b.d / 2 + 0.2 + w / 2); b.g.add(g);
    e.add(e.tbox(0.08, h + 0.12, w + 0.12, 1), M.trimDark, 0, 0, 0, g);
    const mat = signMat(text, o, Math.round(512 * w / h / 2) * 2, 256);
    for (const r of [-1, 1]) { const p = e.add(new THREE.PlaneGeometry(w, h), mat, r * 0.045, 0, 0, g, false); p.rotation.y = r * Math.PI / 2; }
    e.add(new THREE.BoxGeometry(0.05, 0.05, w * 0.9), M.trimDark, 0, h / 2 + 0.2, -0.05, g, false);
  };
  // left side, near -> far
  const L1 = building(-1, 16, 8.5, 9.5, M.blue, 3, 0); shop(L1, ['#2f8f83', '#f6ecd4']);
  const L2 = building(-1, 8.5, 1.5, 7.2, M.brick, 2, 1); shop(L2, ['#e9b44c', '#fff3d6']);
  const L3 = building(-1, 1.5, -6.5, 11, M.cream, 4, 2); shop(L3);
  blade(L3, 2.5, 3.4, 'LOTTERY', {bg: '#2c3e74', fg: '#ffe9a8', border: '#ffe9a8', glow: '#ffb84a', aged: false});
  const L4 = building(-1, -6.5, -14, 8.4, M.brick3, 3, 0); shop(L4, ['#7a4fc2', '#f4ecd8']);
  blade(L4, 0.75, 3.5, 'GAME SHOW', {bg: '#7a4fc2', fg: '#fff1c8', border: '#fff1c8', glow: '#ffd27a', aged: false}, 1.5, 0.75);
  const L5 = building(-1, -14, -22, 12.5, M.mint, 4, 1); shop(L5);
  blade(L5, 0.5, 3.4, 'BANK', {bg: '#e9dcc0', fg: '#3c3346', border: '#3c3346'}, 1.1, 0.7);
  const L6 = building(-1, -22, END_Z + 2, 9, M.brick2, 3, 2); void L6;
  // right side
  const R1 = building(1, 16, 9, 8.6, M.brick2, 3, 1); shop(R1, ['#2f6fa8', '#f4ecd8']);
  const R2 = building(1, 9, 2, 10.4, M.mint, 3, 0); shop(R2);
  const R3 = building(1, 2, -5, 7.4, M.brick, 2, 2); shop(R3, ['#f2a43a', '#fff3d6']);
  blade(R3, -1.5, 3.4, 'ARCADE', {bg: '#2f6e64', fg: '#fff7d8', border: '#9be36a', glow: '#9be36a', aged: false});
  const R4 = building(1, -5, -13, 12, M.blue, 4, 1); shop(R4);
  blade(R4, 1, 3.5, 'CASINO', {bg: '#f2b33d', fg: '#2a2030', border: '#2a2030', aged: false}, 1.3, 0.75);
  const R5 = building(1, -13, -21, 9.2, M.cream, 3, 0); shop(R5, ['#2f8f83', '#f6ecd4']);
  blade(R5, 1.5, 3.4, 'EAT', {bg: '#2c3e74', fg: '#ffe9a8', glow: '#ffb84a', border: '#ffe9a8', aged: false}, 1.0, 0.75);
  const R6 = building(1, -21, END_Z + 2, 11, M.brick3, 4, 2); void R6;
  // corner buildings along the cross street (frame the harbour view)
  for (const s of [-1, 1]) for (let k = 0; k < 6; k++) {
    const g = new THREE.Group(), w = 9, h = 7 + ((k * 5 + (s > 0 ? 3 : 0)) % 6);
    g.position.set(s * (FACADE + 4.5 + k * w), 0, END_Z - 1 + 4); S.add(g);
    e.add(e.tbox(w - 0.3, h, 8, 2), [M.brick, M.cream, M.mint, M.blue, M.brick2, M.brick3][(k + (s > 0 ? 2 : 0)) % 6], 0, h / 2, -4, g);
    e.add(e.tbox(w + 0.1, 0.4, 8.4, 1), M.trim, 0, h + 0.2, -4, g);
  }

  // ---------- street furniture ----------
  const poles = [-1, 1].flatMap((s) => [6, -18].map((z) => [s * (ROAD + 0.45), z] as [number, number]));
  for (const [x, z] of poles) {
    e.add(new THREE.CylinderGeometry(0.12, 0.16, 8.6, 10), M.pole, x, 4.3, z, S);
    e.add(e.tbox(0.13, 0.13, 1.8, 1), M.pole, x, 7.9, z, S);
  }
  const wireMat = T('#28222e');
  for (const s of [-1, 1]) {
    const xs = s * (ROAD + 0.45);
    for (const dz of [-0.7, 0.7]) e.wire([xs + dz * 0.3, 8.1, 6], [xs + dz * 0.3, 8.1, -18], 0.9, 0.02, wireMat);
  }
  e.wire([-(ROAD + 0.45), 7.9, -18], [ROAD + 0.45, 7.9, -18], 0.35, 0.02, wireMat);
  // birds on the left wire
  const birdCols = ['#4a5a8a', '#6b4a7a', '#3f6f7a', '#7a5a3a', '#4a5a8a'];
  for (let i = 0; i < 5; i++) {
    const t = 0.45 + i * 0.09, z = 6 - 24 * t, b = new THREE.Group(); b.position.set(-(ROAD + 0.45) - 0.21, 8.1 - 0.9 * 4 * t * (1 - t) + 0.12, z); b.rotation.y = i % 2 ? 0.4 : -2.6; S.add(b);
    const body = e.add(new THREE.SphereGeometry(0.13, 12, 10), T(birdCols[i]), 0, 0, 0, b); body.scale.set(1.3, 1, 1);
    e.add(new THREE.SphereGeometry(0.08, 10, 8), T(birdCols[i]), 0.12, 0.12, 0, b);
    e.add(new THREE.ConeGeometry(0.03, 0.08, 6), T('#f2b33d'), 0.21, 0.11, 0, b).rotation.z = -Math.PI / 2;
  }
  const lamp = (x: number, z: number, s: number) => {
    const g = new THREE.Group(); g.position.set(x, SIDEWALK, z); S.add(g);
    e.add(new THREE.CylinderGeometry(0.07, 0.11, 4.4, 10), M.trimDark, 0, 2.2, 0, g);
    e.add(new THREE.BoxGeometry(0.9, 0.06, 0.06), M.trimDark, -s * 0.4, 4.3, 0, g);
    e.add(new THREE.CylinderGeometry(0.22, 0.14, 0.4, 8), M.glassLit, -s * 0.85, 4.1, 0, g);
  };
  lamp(ROAD + 0.5, -10, 1); lamp(-(ROAD + 0.5), -14, -1); lamp(-(ROAD + 0.5), -25, -1);
  // phone booth (right sidewalk, behind the cast)
  const booth = new THREE.Group(); booth.position.set(3.9, SIDEWALK, -3.2); booth.rotation.y = -0.3; S.add(booth);
  for (const [x, z] of [[-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5], [0.5, 0.5]]) e.add(e.tbox(0.09, 2.3, 0.09, 1), M.metal, x, 1.15, z, booth);
  e.add(e.tbox(1.12, 0.1, 1.12, 1), M.metal, 0, 0.05, 0, booth); e.add(e.tbox(1.16, 0.14, 1.16, 1), M.metal, 0, 2.33, 0, booth);
  const glass = new THREE.MeshToonMaterial({gradientMap: e.grad, color: '#bfe3f2', transparent: true, opacity: 0.3});
  for (const [x, z, ry] of [[-0.5, 0, Math.PI / 2], [0.5, 0, Math.PI / 2], [0, -0.5, 0]] as [number, number, number][]) { const p = e.add(new THREE.PlaneGeometry(0.92, 1.7), glass, x, 1.25, z, booth, false); p.rotation.y = ry; p.userData.ndSkip = true; }
  const head = new THREE.Group(); head.position.set(0, 2.56, 0); booth.add(head);
  e.add(e.tbox(1.02, 0.32, 1.02, 1), T('#2f6fa8'), 0, 0, 0, head);
  const tel = signMat('TELEPHONE', {bg: '#2f6fa8', fg: '#ffffff', border: '#ffffff', glow: '#cfe6ff', aged: false}, 768, 192);
  for (const [z, ry] of [[0.52, 0], [-0.52, Math.PI]] as [number, number][]) { const p = e.add(new THREE.PlaneGeometry(0.94, 0.26), tel, 0, 0, z, head, false); p.rotation.y = ry; }
  e.add(e.tbox(0.36, 0.56, 0.16, 1), T('#3d3a48'), 0.1, 1.2, -0.4, booth);
  // hydrant, mailbox, bin, crates of fruit, a bench
  const hyd = new THREE.Group(); hyd.position.set(-2.75, SIDEWALK, 7.2); S.add(hyd);
  e.add(new THREE.CylinderGeometry(0.15, 0.17, 0.6, 12), T('#f2c23a'), 0, 0.3, 0, hyd);
  e.add(new THREE.SphereGeometry(0.15, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), T('#f2c23a'), 0, 0.6, 0, hyd);
  e.add(new THREE.CylinderGeometry(0.06, 0.06, 0.44, 8), T('#f2c23a'), 0, 0.38, 0, hyd).rotation.x = Math.PI / 2;
  const mail = new THREE.Group(); mail.position.set(3.0, SIDEWALK, 6.4); S.add(mail);
  e.add(e.tbox(0.5, 0.75, 0.45, 1), T('#2f5fb0'), 0, 0.75, 0, mail);
  e.add(new THREE.CylinderGeometry(0.25, 0.25, 0.45, 16, 1, false, 0, Math.PI), T('#2f5fb0'), 0, 1.12, 0, mail).rotation.set(Math.PI / 2, 0, Math.PI / 2);
  for (const [dx, dz] of [[-0.18, -0.15], [0.18, -0.15], [-0.18, 0.15], [0.18, 0.15]]) e.add(new THREE.BoxGeometry(0.05, 0.4, 0.05), T('#2f5fb0'), dx, 0.2, dz, mail, false);
  e.add(new THREE.CylinderGeometry(0.26, 0.23, 0.8, 14), T('#7d8a8f'), 4.4, SIDEWALK + 0.4, -15.5, S);
  const fruitCols = ['#f39a2b', '#8cc63f', '#ffd23a', '#c8752e'];
  for (let i = 0; i < 4; i++) {
    const crate = new THREE.Group(); crate.position.set(-4.4, SIDEWALK, 11.5 - i * 1.0); crate.rotation.y = Math.PI / 2; S.add(crate);
    e.add(e.tbox(0.9, 0.5, 0.6, 1), M.wood, 0, 0.25, 0, crate);
    const r = P.rng(20 + i);
    for (let k = 0; k < 9; k++) e.add(new THREE.SphereGeometry(0.1, 10, 8), T(fruitCols[i]), -0.3 + (k % 3) * 0.3 + r() * 0.05, 0.56 + r() * 0.06, -0.2 + Math.floor(k / 3) * 0.2, crate);
  }
  const bench = new THREE.Group(); bench.position.set(4.3, SIDEWALK, -8.5); bench.rotation.y = -Math.PI / 2; S.add(bench);
  e.add(e.tbox(1.8, 0.08, 0.5, 1), M.wood, 0, 0.45, 0, bench); e.add(e.tbox(1.8, 0.4, 0.06, 1), M.wood, 0, 0.75, -0.24, bench);
  for (const x of [-0.8, 0.8]) e.add(e.tbox(0.08, 0.45, 0.5, 1), M.trimDark, x, 0.22, 0, bench);
  // a parked car (right kerb, down the street)
  const car = new THREE.Group(); car.position.set(9, 0, END_Z - 4.2); S.add(car);
  e.add(e.tbox(4.2, 0.62, 1.8, 2), T('#38a3a5'), 0, 0.62, 0, car);
  e.add(e.tbox(2.2, 0.55, 1.6, 2), T('#38a3a5'), -0.2, 1.2, 0, car);
  e.add(new THREE.BoxGeometry(2.0, 0.42, 1.64), T('#2c3c5c'), -0.2, 1.2, 0, car, false);
  e.add(e.tbox(4.3, 0.14, 1.86, 1), T('#e8e6e0'), 0, 0.38, 0, car);
  for (const [dx, dz] of [[-1.35, -0.85], [1.35, -0.85], [-1.35, 0.85], [1.35, 0.85]]) e.add(new THREE.CylinderGeometry(0.33, 0.33, 0.24, 18), T('#26222c'), dx, 0.33, dz, car).rotation.x = Math.PI / 2;
  for (const dz of [-0.55, 0.55]) e.add(new THREE.SphereGeometry(0.12, 10, 8), M.glassLit, 2.1, 0.75, dz, car, false);
  // bunting across the street
  const flags = ['#f2b33d', '#2f8f83', '#7a4fc2', '#4ab3d9', '#9be36a'];
  const bz = -12, by = 5.6;
  for (let i = 0; i < 15; i++) {
    const t = (i + 0.5) / 15, x = -FACADE + 2 * FACADE * t, y = by - 0.9 * 4 * t * (1 - t);
    const f = e.add(new THREE.ConeGeometry(0.2, 0.42, 3), T(flags[i % flags.length], {side: THREE.DoubleSide}), x, y - 0.22, bz, S, false); f.rotation.z = Math.PI;
  }
  e.wire([-FACADE, by, bz], [FACADE, by, bz], 0.9, 0.015, wireMat);
}
