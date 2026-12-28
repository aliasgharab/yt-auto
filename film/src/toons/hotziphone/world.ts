// World for "hotziphone": four little sets far apart in x (the camera flies between them under a foreground wipe).
//   SF  2007 phone store entrance (day): glass doors, brick, banners, a line of folding chairs and sleeping bags, lamp posts
//   BR  George's cluttered workshop (interior): bench, soldering iron, magnifying lamp, calendar, clock, laptop with a forum
//   OF  Certicell's glass office (golden): desk, window onto a parking lot with a blue 350Z, ceiling fan, blinds
//   CW  the macro circuit-board city inside the phone (night): two chips like buildings, a club door with a velvet rope
import * as THREE from 'three';
import {ToonEngine} from '../../toon/engine';
import * as P from '../../toon/paint';
import {V3} from '../../toon/motion';

export const SF: V3 = [0, 0, 0], BR: V3 = [200, 0, 0], OF: V3 = [400, 0, 0], CW: V3 = [600, 0, 0];
export const SIDEWALK = 0.15;
/** Errata's accent red: ONLY the hand-drawn ring on the baseband chip uses it */
export const ACCENT = '#FF2A2A';
export const add3 = (b: V3, x: number, y: number, z: number): V3 => [b[0] + x, b[1] + y, b[2] + z];

// key places (shared with story.ts)
export const CAR_STOP = -4.2, CAR_Z = 1.7, SIGN_X = -5.4, SIGN_Z = 0.25, SIGN_Y = 2.75;
export const TABLE: V3 = [3.4, SIDEWALK, 0.95];
export const BENCH_TOP = 0.82, DESK_TOP = 0.95;
export const LAPTOP: V3 = add3(BR, 1.5, BENCH_TOP, -3.0);
export const BOARD: V3 = add3(BR, -0.6, BENCH_TOP, -3.0);
export const OF_PHONE: V3 = add3(OF, 0.0, DESK_TOP, -3.2);
export const CHIP_B: V3 = add3(CW, 8, 0, -12), CHIP_A: V3 = add3(CW, -8, 0, -12);
export const DOOR: V3 = add3(CW, 9.6, 0, -8);

export const makeCanvas = P.canvas;

export function buildWorld(e: ToonEngine) {
  const S = e.scene;
  const T = (c: string, extra: THREE.MeshToonMaterialParameters = {}) => e.toon({color: c, ...extra});
  const glow = (c: string, k = 0.9) => T(c, {emissive: c, emissiveIntensity: k});
  const bx = (parent: THREE.Object3D, mat: THREE.Material, w: number, h: number, d: number, x: number, y: number, z: number, cast = true) => e.add(new THREE.BoxGeometry(w, h, d), mat, x, y, z, parent, cast);
  const cy = (parent: THREE.Object3D, mat: THREE.Material, r: number, h: number, x: number, y: number, z: number, seg = 14, cast = true) => e.add(new THREE.CylinderGeometry(r, r, h, seg), mat, x, y, z, parent, cast);
  const sp = (parent: THREE.Object3D, mat: THREE.Material, r: number, x: number, y: number, z: number, cast = true) => e.add(new THREE.SphereGeometry(r, 14, 10), mat, x, y, z, parent, cast);
  const grp = (x: number, y: number, z: number, parent: THREE.Object3D = S) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; };
  const M = {
    brick: e.texMat(P.brick(1), 1, 1), brick2: e.texMat(P.brick(2, 28, 40, 58), 1, 1), brick3: e.texMat(P.brick(3, 18, 30, 52), 1, 1),
    mint: e.texMat(P.clapboard(4, 160, 34, 70), 1, 1), blue: e.texMat(P.clapboard(5, 210, 26, 66), 1, 1), cream: e.texMat(P.clapboard(6, 42, 40, 80), 1, 1),
    walk: e.texMat(P.sidewalk(7), 1, 1), road: e.texMat(P.asphalt(8), 60, 6), wood: e.texMat(P.planks(9), 1, 1), plaster: e.texMat(P.plaster(11, 200, 80), 1, 1),
    plasterW: e.texMat(P.plaster(12, 40, 84), 1, 1), shingle: e.texMat(P.shingles(10), 2, 2),
    trim: T('#f4ecd8'), trimDark: T('#3c3346'), glass: T('#2c3c5c'), glassLit: T('#ffd79a', {emissive: '#b8741c', emissiveIntensity: 0.6}),
    metal: T('#9fb7c2'), dark: T('#2f2c38'), black: T('#18161c'), white: T('#f6f3ec'), paper: T('#fffaf0'),
  };
  const signMat = (text: string, o: Parameters<typeof P.sign>[1]) => e.toon({map: P.tex(P.sign(text, o)), side: THREE.DoubleSide});
  /** a sign board: dark frame + painted face, text auto-fitted (in-world signs, TOON.md WORLD) */
  const signBoard = (parent: THREE.Object3D, text: string, x: number, y: number, z: number, w: number, h: number, o: Parameters<typeof P.sign>[1] = {}) => {
    const g = grp(x, y, z, parent);
    bx(g, M.trimDark, w + 0.12, h + 0.12, 0.1, 0, 0, 0);
    e.add(new THREE.PlaneGeometry(w, h), e.toon({map: P.tex(P.sign(text, {w: Math.round(512 * w / h * 0.5) * 2 || 512, h: 256, ...o}))}), 0, 0, 0.06, g, false);
    return g;
  };
  const rng = P.rng(77);

  // ---------- parts reused across sets ----------
  const phoneScreens = (() => {
    const mk = (draw: (g: CanvasRenderingContext2D) => void) => { const [c, g] = P.canvas(256, 512); draw(g); return new THREE.MeshBasicMaterial({map: P.tex(c), fog: false}); };
    const lock = mk((g) => {
      g.fillStyle = '#16213a'; g.fillRect(0, 0, 256, 512);
      g.fillStyle = '#e8e8f0'; g.beginPath(); g.roundRect(78, 200, 100, 86, 14); g.fill();
      g.lineWidth = 16; g.strokeStyle = '#e8e8f0'; g.beginPath(); g.arc(128, 200, 38, Math.PI, 0); g.stroke();
      g.fillStyle = '#16213a'; g.beginPath(); g.arc(128, 240, 11, 0, 7); g.fill(); g.fillRect(123, 244, 10, 22);
      g.fillStyle = '#9fb0d8'; g.font = '34px "Lilita One"'; g.textAlign = 'center'; g.fillText('LOCKED', 128, 360); g.font = '24px "Lilita One"'; g.fillText('WRONG CARRIER', 128, 396);
    });
    const bars = mk((g) => {
      g.fillStyle = '#e8f6ff'; g.fillRect(0, 0, 256, 512);
      for (let i = 0; i < 5; i++) { g.fillStyle = '#2fbf6a'; g.fillRect(40 + i * 40, 250 - i * 26, 28, 60 + i * 26); }
      g.fillStyle = '#1b3a5c'; g.font = '40px "Lilita One"'; g.textAlign = 'center'; g.fillText('SIGNAL!', 128, 150); g.font = '26px "Lilita One"'; g.fillText('ANY CARRIER', 128, 400);
    });
    const apps = mk((g) => {
      g.fillStyle = '#1c2540'; g.fillRect(0, 0, 256, 512);
      const cols = ['#f0b93a', '#e8584a', '#4ab3d9', '#7cc47a', '#b44fd8', '#f08a24'];
      for (let r = 0; r < 5; r++) for (let c = 0; c < 4; c++) { g.fillStyle = cols[(r * 4 + c) % cols.length]; g.beginPath(); g.roundRect(18 + c * 58, 40 + r * 72, 46, 46, 11); g.fill(); }
    });
    return {lock, bars, apps};
  })();
  /** a flat, thin phone (front +z). scale 1 = 0.2 x 0.38 m */
  const makePhone = (scale = 1, parent: THREE.Object3D = S) => {
    const g = grp(0, 0, 0, parent); g.scale.setScalar(scale);
    bx(g, T('#c9ccd4'), 0.2, 0.38, 0.03, 0, 0, 0);
    const screen = e.add(new THREE.PlaneGeometry(0.17, 0.3), phoneScreens.lock, 0, 0.012, 0.0165, g, false);
    cy(g, T('#8a8d96'), 0.014, 0.004, 0, -0.165, 0.017, 12, false).rotation.x = Math.PI / 2;
    return {g, screen};
  };
  const makeCar = (parent: THREE.Object3D, body: string) => {
    const g = grp(0, 0, 0, parent), paint = T(body), glass = T('#26334f'), blk = T('#17151b');
    bx(g, paint, 4.3, 0.42, 1.8, 0, 0.5, 0);
    bx(g, paint, 1.5, 0.12, 1.7, 1.45, 0.78, 0);                    // the long hood
    const cabin = bx(g, glass, 1.9, 0.5, 1.5, -0.35, 0.95, 0); cabin.scale.set(1, 1, 1);
    bx(g, paint, 1.5, 0.08, 1.4, -0.4, 1.22, 0);                     // roof
    bx(g, paint, 0.5, 0.1, 1.7, -2.0, 0.84, 0);                      // spoiler lip
    for (const [x, z] of [[1.45, 0.92], [1.45, -0.92], [-1.4, 0.92], [-1.4, -0.92]]) {
      const w = cy(g, blk, 0.36, 0.26, x, 0.36, z); w.rotation.x = Math.PI / 2; const hub = cy(g, T('#d6d9e0'), 0.2, 0.28, x, 0.36, z, 10, false); hub.rotation.x = Math.PI / 2;
    }
    for (const z of [0.6, -0.6]) { sp(g, glow('#fff6c8', 0.9), 0.14, 2.12, 0.62, z, false); bx(g, glow('#d93a3a', 0.6), 0.06, 0.1, 0.3, -2.16, 0.62, z * 0.9, false); }
    bx(g, T('#0f2f78'), 3.4, 0.05, 0.02, 0, 0.5, 0.91, false); bx(g, T('#0f2f78'), 3.4, 0.05, 0.02, 0, 0.5, -0.91, false);
    return g;
  };
  const makeBird = (c: string) => {
    const b = new THREE.Group(), body = sp(b, T(c), 0.1, 0, 0.14, 0); body.scale.set(1.4, 1, 1);
    const hd = grp(0.13, 0.2, 0, b); hd.name = 'head'; sp(hd, T(c), 0.065, 0, 0, 0); e.add(new THREE.ConeGeometry(0.02, 0.06, 6), T('#f0b93a'), 0.07, 0, 0, hd, false).rotation.z = -Math.PI / 2;
    bx(b, T(c), 0.16, 0.03, 0.1, -0.15, 0.15, 0);
    return b;
  };
  const puffs = (n: number, col = '#f3f0ec') => Array.from({length: n}, () => { const m = e.add(new THREE.SphereGeometry(0.2, 10, 8), new THREE.MeshToonMaterial({gradientMap: e.grad, color: col, transparent: true, opacity: 0}), 0, -50, 0, S, false); m.userData.ndSkip = true; return m; });

  // =====================================================================================================
  // SF: the phone store, 2007
  // =====================================================================================================
  const road = e.add(new THREE.PlaneGeometry(400, 60), M.road, 0, 0, 32.6, S, false); road.rotation.x = -Math.PI / 2;
  const lane = e.add(new THREE.PlaneGeometry(400, 0.14), T('#f2d36b'), 0, 0.005, 9.5, S, false); lane.rotation.x = -Math.PI / 2;
  e.add(e.tbox(400, SIDEWALK, 4.6, 2), M.walk, 0, SIDEWALK / 2, 0.3, S, false);
  e.add(e.tbox(400, 0.2, 0.22, 1), T('#bdb3a6'), 0, 0.1, 2.7, S, false);
  e.add(e.tbox(400, SIDEWALK, 4.2, 2), M.walk, 0, SIDEWALK / 2, 21, S, false);
  const windowAt = (parent: THREE.Object3D, x: number, y: number, z: number, w = 1.1, h = 1.5, lit = false) => {
    bx(parent, M.trim, w + 0.24, h + 0.24, 0.12, x, y, z); bx(parent, lit ? M.glassLit : M.glass, w, h, 0.06, x, y, z + 0.05, false);
    bx(parent, M.trim, 0.07, h, 0.08, x, y, z + 0.08, false); bx(parent, M.trim, w, 0.07, 0.08, x, y + h * 0.1, z + 0.08, false); bx(parent, M.trim, w + 0.4, 0.12, 0.3, x, y - h / 2 - 0.16, z + 0.1);
  };
  const building = (x0: number, x1: number, h: number, mat: THREE.Material, floors: number, lit = 0, z0 = -2) => {
    const g = grp((x0 + x1) / 2, 0, z0 - 4); const w = x1 - x0;
    e.add(e.tbox(w, h, 8, 2), mat, 0, h / 2, 0, g);
    bx(g, M.trim, w + 0.5, 0.45, 8.5, 0, h + 0.2, 0.2); bx(g, M.trimDark, w + 0.2, 0.25, 8.2, 0, h - 0.25, 0.1);
    const cols = Math.max(1, Math.floor(w / 2.1));
    for (let fl = 1; fl < floors; fl++) for (let i = 0; i < cols; i++) windowAt(g, -w / 2 + (i + 0.5) * (w / cols), 1.0 + fl * 2.9, 4.02, 1.0, 1.5, ((i + fl + lit) % 3) === 0);
    return g;
  };
  // the phone store: brick, two display windows, glass doors, banners, a canopy
  const store = building(-7.5, 7.5, 6.4, M.brick3, 2, 1);
  bx(store, M.trimDark, 2.8, 2.9, 0.16, 0, 1.45, 4.04);
  bx(store, glow('#ffe7b0', 0.55), 2.5, 2.6, 0.06, 0, 1.4, 4.1, false);                       // the lit shop interior
  for (const s of [-1, 1]) { bx(store, T('#9fc6dc', {transparent: true, opacity: 0.45}), 1.18, 2.5, 0.05, s * 0.62, 1.36, 4.16, false); bx(store, M.metal, 0.06, 2.5, 0.07, s * 1.22, 1.36, 4.18, false); bx(store, M.metal, 0.05, 0.5, 0.07, s * 0.1, 1.3, 4.22, false); }
  bx(store, M.metal, 0.05, 2.5, 0.07, 0, 1.36, 4.2, false);
  bx(store, T('#e9b44c'), 3.4, 0.22, 0.7, 0, 3.0, 4.35);                                       // door canopy
  for (const s of [-1, 1]) {                                                                   // display windows with tiny phones inside
    bx(store, M.trim, 3.9, 2.3, 0.14, s * 4.6, 1.75, 4.02); bx(store, glow('#bfe0f4', 0.35), 3.6, 2.0, 0.06, s * 4.6, 1.75, 4.1, false);
    bx(store, M.trimDark, 0.07, 2.0, 0.08, s * 4.6, 1.75, 4.15, false); bx(store, M.trimDark, 3.6, 0.07, 0.08, s * 4.6, 1.75, 4.15, false);
    for (let k = 0; k < 6; k++) bx(store, T('#2f2c38'), 0.3, 0.55, 0.05, s * 4.6 - 1.3 + k * 0.52, 1.55 + (k % 2) * 0.08, 4.2, false);
  }
  const bannerStore = signBoard(store, 'iPHONE HERE', 0, 3.85, 4.12, 6.2, 1.0, {bg: '#12121a', fg: '#ffffff', border: '#9aa0b8', glow: '#cfe6ff', aged: false});
  void bannerStore;
  signBoard(store, 'ONE CARRIER ONLY', -4.6, 5.0, 4.12, 4.4, 0.8, {bg: '#1b2c58', fg: '#fff3c0', border: '#fff3c0', aged: false});
  signBoard(store, 'OPEN', 4.8, 5.0, 4.12, 1.6, 0.7, {bg: '#2f7a4a', fg: '#ffffff', border: '#ffffff', aged: false});
  const bannerFlag = e.add(new THREE.PlaneGeometry(1.0, 2.2, 1, 8), e.toon({map: P.tex(P.sign('NEW!', {w: 256, h: 512, bg: '#f0b93a', fg: '#1b1822', sub: '$599', border: '#1b1822'})), side: THREE.DoubleSide}), 7.0, 3.2, 4.4, store, false);
  bannerFlag.userData.base = Float32Array.from(bannerFlag.geometry.attributes.position.array);
  for (const [a, b, h, m, fl] of [[-17, -7.5, 8.5, M.blue, 3], [7.5, 17, 7.2, M.brick2, 2], [17, 25, 11, M.cream, 4], [-25, -17, 6.5, M.brick, 2], [25, 34, 8.5, M.mint, 3], [-34, -25, 10, M.brick3, 3],
    [34, 46, 6, M.blue, 2], [-46, -34, 7.5, M.brick2, 2], [46, 60, 12, M.brick, 4], [-60, -46, 9, M.cream, 3]] as [number, number, number, THREE.Material, number][]) building(a, b, h, m, fl, Math.round(a));
  for (let i = -8; i <= 8; i++) { const g = building(i * 8 - 4, i * 8 + 4, 5 + ((i * 7 + 13) % 6), [M.brick, M.cream, M.blue, M.brick2][(i + 8) % 4], 2, i, 24); g.position.z = 27.5; g.rotation.y = Math.PI; }
  e.addClouds(14, 31);
  // lamp posts
  const lamps: THREE.Mesh[] = [];
  for (const x of [-8.5, 9.5, 22]) {
    const g = grp(x, SIDEWALK, 2.1); cy(g, T('#2f4a3c'), 0.07, 4.4, 0, 2.2, 0); bx(g, T('#2f4a3c'), 0.1, 0.1, 0.8, 0, 4.35, -0.35);
    lamps.push(sp(g, glow('#fff0c0', 0.8), 0.22, 0, 4.3, -0.75, false)); cy(g, T('#2f4a3c'), 0.14, 0.2, 0, 0.1, 0);
  }
  // folding chairs and sleeping bags: the line (chairs are fixed, the bags unroll in the story)
  const bags: THREE.Group[] = [];
  const bagCols = ['#d9533d', '#3d7bd9', '#e9b44c', '#6ab07a', '#9b5fd0', '#e0794a'];
  for (let i = 0; i < 7; i++) {
    const x = 7.2 + i * 2.1, c = grp(x, SIDEWALK, -0.9);
    bx(c, T('#4a5a6c'), 0.5, 0.05, 0.5, 0, 0.45, 0); bx(c, T('#4a5a6c'), 0.5, 0.5, 0.05, 0, 0.72, -0.24);
    for (const [dx, dz] of [[-0.22, -0.22], [0.22, -0.22], [-0.22, 0.22], [0.22, 0.22]]) bx(c, M.metal, 0.04, 0.45, 0.04, dx, 0.22, dz, false);
    const bag = grp(x + 0.9, SIDEWALK, 1.55); bag.userData.i = i;
    bx(bag, T(bagCols[i % bagCols.length]), 1.7, 0.14, 0.72, 0, 0.07, 0); const roll = cy(bag, T(bagCols[i % bagCols.length]), 0.17, 0.74, 0.7, 0.17, 0, 12); roll.rotation.x = Math.PI / 2;
    bx(bag, T('#f4ecd8'), 0.4, 0.1, 0.5, -0.6, 0.18, 0, false);
    bags.push(bag);
  }
  // clutter on the pavement: bins, crates, a newspaper box, a bike rack, a banner pole
  for (const [x, z, c] of [[-9.5, 0.9, '#4a5a6c'], [12, -1.4, '#2f6e64'], [-12.5, 1.2, '#8a5a3a']] as [number, number, string][]) { cy(S, T(c), 0.32, 0.9, x, SIDEWALK + 0.45, z); cy(S, T('#2a2a30'), 0.34, 0.06, x, SIDEWALK + 0.92, z, 14, false); }
  for (let i = 0; i < 4; i++) bx(S, M.wood, 0.8, 0.5, 0.6, 9 + i * 0.1, SIDEWALK + 0.25 + i * 0.5, -1.5);
  bx(S, T('#d94a3a'), 0.6, 0.95, 0.5, -9.8, SIDEWALK + 0.48, -1.2);
  bx(S, M.paper, 0.5, 0.4, 0.04, -9.8, SIDEWALK + 0.7, -0.94, false);
  for (let i = 0; i < 4; i++) { const t = e.add(new THREE.TorusGeometry(0.28, 0.025, 6, 16, Math.PI), M.metal, -12 + i * 0.4, SIDEWALK, -1.3, S, false); t.rotation.z = 0; }
  // the sales table: register, a big demo phone, a PAY HERE sign
  const table = grp(TABLE[0], TABLE[1], TABLE[2]);
  bx(table, M.wood, 1.9, 0.08, 0.8, 0, 0.92, 0); for (const [dx, dz] of [[-0.85, -0.33], [0.85, -0.33], [-0.85, 0.33], [0.85, 0.33]]) bx(table, M.metal, 0.06, 0.9, 0.06, dx, 0.45, dz, false);
  bx(table, T('#d9d6cf'), 0.5, 0.25, 0.4, -0.5, 1.1, 0); bx(table, glow('#c9e6c0', 0.5), 0.3, 0.1, 0.02, -0.5, 1.2, 0.21, false);
  signBoard(table, 'PAY HERE', 0.55, 1.48, 0.1, 0.9, 0.4, {bg: '#fff3c0', fg: '#1b2c58', border: '#1b2c58'});
  const demo = makePhone(1.5, table); demo.g.position.set(0.05, 1.28, 0.14); demo.g.rotation.x = -0.35;
  const sim = grp(0, 0, 0, table); bx(sim, T('#d9b84a'), 0.08, 0.1, 0.01, 0, 0, 0);
  // cash: a fistful of bills
  const bills: THREE.Mesh[] = Array.from({length: 7}, (_, i) => { const m = e.add(new THREE.BoxGeometry(0.22, 0.01, 0.1), T(['#7cc47a', '#8ed08a', '#6ab07a'][i % 3]), 0, -50, 0, S, false); return m; });
  // the hook: the blue 350Z, the sign over it, the price tag, the phone that lands on the hood
  const carG = grp(CAR_STOP, SIDEWALK, CAR_Z); const car = makeCar(carG, '#2a6fe0'); car.rotation.y = Math.PI; carG.userData.base = carG.position.clone();
  const signG = grp(SIGN_X, 0, SIGN_Z);
  for (const dx of [-1.85, 1.85]) cy(signG, T('#6a6a74'), 0.07, SIGN_Y + 0.5, dx, SIGN_Y / 2 + SIDEWALK / 2, 0.06);
  const halfMat = (side: number) => e.toon({map: (() => { const t = P.tex(P.sign('ONE CARRIER ONLY', {w: 1024, h: 288, bg: '#fff3c0', fg: '#1b2c58', border: '#1b2c58'}), 0.5, 1); t.offset.x = side ? 0.5 : 0; return t; })(), side: THREE.DoubleSide});
  const halves = [0, 1].map((s) => { const h = grp((s ? 0.8 : -0.8), SIDEWALK + SIGN_Y, 0.04, signG); e.add(new THREE.PlaneGeometry(1.6, 0.9), halfMat(s), 0, 0, 0.05, h, false); bx(h, M.trimDark, 1.6, 0.96, 0.06, 0, 0, 0); return h; });
  const jag = bx(signG, T('#fff3c0'), 0.18, 1.0, 0.07, 0, SIDEWALK + SIGN_Y, 0.04, false); jag.visible = false;
  const tagC = P.canvas(512, 360); { const g = tagC[1]; g.fillStyle = '#fff7e0'; g.beginPath(); g.roundRect(14, 14, 484, 332, 36); g.fill(); g.lineWidth = 14; g.strokeStyle = '#1b2c58'; g.stroke();
    g.fillStyle = '#1b2c58'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '56px "Lilita One"'; g.fillText('iPHONE', 256, 90); g.font = '150px "Lilita One"'; g.fillText('$599', 256, 235); }
  const tag = grp(-0.4, SIDEWALK + SIGN_Y - 1.45, 0.14, signG);
  e.add(new THREE.PlaneGeometry(0.7, 0.5), e.toon({map: P.tex(tagC[0]), side: THREE.DoubleSide}), 0, 0, 0, tag, false);
  e.wire([-0.4, 0.92 + 0.0, 0.1], [-0.4, 1.44, 0.14], 0, 0.01, M.dark, signG);
  const landPhone = makePhone(1.2); landPhone.screen.material = phoneScreens.bars;
  const smoke = puffs(10);
  const pigeons = [0, 1, 2, 3].map((i) => { const b = makeBird(['#7a7a88', '#8a8a98', '#6a6a78', '#9a8a8a'][i]); b.position.set(-0.5 + i * 0.5, SIDEWALK, 2.2 - (i % 2) * 0.5); S.add(b); b.userData.y0 = b.position.y; return b; });
  const traffic = [makeCar(grp(0, 0, 6.2), '#d9a43a'), makeCar(grp(0, 0, 6.2), '#c8d0d8')]; traffic.forEach((c) => { c.parent?.scale.setScalar(1); });
  const trafficG = traffic.map((c) => c.parent as THREE.Group);
  const bunting = e.wire([-8, 4.6, 4.5], [8, 4.6, 4.5], 0.7, 0.012, M.dark);
  void bunting;

  // =====================================================================================================
  // BR: George's workshop
  // =====================================================================================================
  const room = (c: V3, x0: number, x1: number, z0: number, z1: number, h: number, wall: THREE.Material, floor: THREE.Material, back = true) => {
    const g = grp(c[0], c[1], c[2]);
    e.add(e.tbox(x1 - x0, 0.2, z1 - z0, 2), floor, (x0 + x1) / 2, -0.1, (z0 + z1) / 2, g, false);
    if (back) e.add(e.tbox(x1 - x0, h, 0.2, 2), wall, (x0 + x1) / 2, h / 2, z0 - 0.1, g, false);
    e.add(e.tbox(0.2, h, z1 - z0, 2), wall, x0 - 0.1, h / 2, (z0 + z1) / 2, g, false);
    e.add(e.tbox(0.2, h, z1 - z0, 2), wall, x1 + 0.1, h / 2, (z0 + z1) / 2, g, false);
    bx(g, M.trim, x1 - x0, 0.14, 0.12, (x0 + x1) / 2, 0.07, z0 + 0.02, false);                       // skirting
    const ceil = bx(g, T('#e8e2d6'), x1 - x0, 0.2, z1 - z0, (x0 + x1) / 2, h + 0.1, (z0 + z1) / 2, false); ceil.userData.ndSkip = true;
    return g;
  };
  const br = room(BR, -4.6, 4.6, -4.8, 5.5, 3.3, M.plaster, M.wood);
  // the window (right of the clock) with a little city behind it
  const win = grp(2.1, 1.9, -4.76, br); bx(win, M.trim, 1.9, 1.5, 0.12, 0, 0, 0); bx(win, glow('#8fb6ee', 0.7), 1.7, 1.3, 0.05, 0, 0, 0.04, false);
  bx(win, M.trim, 0.06, 1.3, 0.08, 0, 0, 0.08, false); bx(win, M.trim, 1.7, 0.06, 0.08, 0, 0, 0.08, false);
  for (let i = 0; i < 5; i++) bx(win, T(['#6a7aa8', '#8a6a98', '#5a8a98'][i % 3]), 0.3, 0.3 + (i % 3) * 0.16, 0.04, -0.7 + i * 0.35, -0.5 + (0.3 + (i % 3) * 0.16) / 2, 0.08, false);
  const cloudWin = sp(win, glow('#ffffff', 0.4), 0.14, -0.3, 0.3, 0.08, false); cloudWin.scale.set(2, 0.8, 0.2);
  // calendar with flipping pages
  const cal = grp(-3.7, 1.95, -4.7, br); bx(cal, M.paper, 0.9, 1.2, 0.04, 0, 0, 0); bx(cal, T('#c8452e'), 0.9, 0.2, 0.05, 0, 0.5, 0.01, false);
  const calPages: THREE.Group[] = [];
  for (let i = 0; i < 4; i++) {
    const [c, g] = P.canvas(256, 320); g.fillStyle = '#fffdf6'; g.fillRect(0, 0, 256, 320); g.fillStyle = '#c8452e'; g.fillRect(0, 0, 256, 64);
    g.fillStyle = '#fff'; g.font = '44px "Lilita One"'; g.textAlign = 'center'; g.fillText(['MAR', 'APR', 'MAY', 'JUN'][i], 128, 48);
    g.fillStyle = '#6a6a7a'; g.font = '30px "Lilita One"'; for (let r = 0; r < 4; r++) for (let k = 0; k < 7; k++) g.fillText(String(1 + r * 7 + k), 22 + k * 35, 112 + r * 52);
    const pg = grp(0, 0.6, 0.03 + i * 0.004, cal); e.add(new THREE.PlaneGeometry(0.84, 1.05), e.toon({map: P.tex(c), side: THREE.DoubleSide}), 0, -0.52, 0, pg, false); calPages.push(pg);
  }
  // the wall clock (spins fast on "five hundred hours equals twenty days")
  const clock = grp(-0.7, 2.55, -4.7, br);
  { const [c, g] = P.canvas(256, 256); g.fillStyle = '#fffaf0'; g.beginPath(); g.arc(128, 128, 120, 0, 7); g.fill(); g.lineWidth = 10; g.strokeStyle = '#2a2030'; g.stroke();
    for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6; g.beginPath(); g.moveTo(128 + Math.sin(a) * 96, 128 - Math.cos(a) * 96); g.lineTo(128 + Math.sin(a) * 112, 128 - Math.cos(a) * 112); g.lineWidth = 7; g.stroke(); }
    const face = e.add(new THREE.CircleGeometry(0.4, 28), e.toon({map: P.tex(c)}), 0, 0, 0.05, clock, false); face.rotation.z = 0; }
  cy(clock, T('#2a2030'), 0.43, 0.08, 0, 0, 0.0, 28).rotation.x = Math.PI / 2;
  const clockMin = grp(0, 0, 0.09, clock); bx(clockMin, T('#2a2030'), 0.035, 0.3, 0.02, 0, 0.15, 0, false);
  const clockHr = grp(0, 0, 0.1, clock); bx(clockHr, T('#2a2030'), 0.05, 0.2, 0.02, 0, 0.1, 0, false);
  // the workbench: board, soldering iron, magnifier lamp, fan, parts
  const bench = grp(BR[0], 0, BR[2]);
  bx(bench, M.wood, 4.9, 0.08, 1.2, -0.2, BENCH_TOP - 0.04, -3.1); for (const dx of [-2.5, 2.1]) for (const dz of [-3.6, -2.6]) bx(bench, M.metal, 0.07, BENCH_TOP - 0.08, 0.07, dx, (BENCH_TOP - 0.08) / 2, dz, false);
  bx(bench, T('#6a5a4a'), 4.9, 0.1, 0.04, -0.2, 0.45, -2.52, false);
  const pcb = grp(-0.6, BENCH_TOP, -3.0, bench);
  bx(pcb, T('#2f8f5a'), 0.7, 0.03, 0.5, 0, 0.015, 0); for (let i = 0; i < 6; i++) bx(pcb, T('#1b1822'), 0.08 + (i % 3) * 0.03, 0.03, 0.08, -0.25 + i * 0.1, 0.045, -0.12 + (i % 2) * 0.2, false);
  const chipTiny = bx(pcb, T('#2a2a32'), 0.14, 0.03, 0.14, 0.12, 0.05, 0.05); void chipTiny;
  for (let k = 0; k < 6; k++) bx(pcb, T('#d9a441'), 0.01, 0.006, 0.07, 0.07 + k * 0.02, 0.068, 0.05 + 0.1, false);
  bx(pcb, T('#d9a441'), 0.5, 0.006, 0.01, -0.1, 0.034, 0.18, false); bx(pcb, T('#d9a441'), 0.01, 0.006, 0.3, -0.3, 0.034, 0.0, false);
  const iron = grp(-0.1, BENCH_TOP + 0.04, -3.0, bench); iron.rotation.z = 0.0;
  const ironBody = grp(0, 0, 0, iron); ironBody.rotation.z = -0.9; ironBody.position.set(0.3, 0.2, 0);
  cy(ironBody, T('#c8452e'), 0.025, 0.34, 0, 0.17, 0, 10, false); cy(ironBody, M.metal, 0.008, 0.12, 0, -0.06, 0, 6, false);
  const ironTip = sp(ironBody, glow('#ffb347', 0.9), 0.014, 0, -0.13, 0, false);
  const lampArm = grp(-1.5, BENCH_TOP, -3.3, bench); cy(lampArm, M.dark, 0.1, 0.04, 0, 0.02, 0); bx(lampArm, M.dark, 0.03, 0.8, 0.03, 0, 0.4, 0, false);
  const lampHead = grp(0.35, 0.78, 0.0, lampArm); bx(lampArm, M.dark, 0.7, 0.03, 0.03, 0.17, 0.8, 0, false);
  const lens = e.add(new THREE.TorusGeometry(0.2, 0.025, 8, 20), T('#d9d6cf'), 0, 0, 0, lampHead, false); lens.rotation.x = Math.PI / 2; lens.position.y = -0.04;
  cy(lampHead, T('#cfeaf6', {transparent: true, opacity: 0.5}), 0.19, 0.01, 0, -0.04, 0, 20, false);
  const fan = grp(-2.2, BENCH_TOP + 0.3, -3.2, bench); cy(fan, M.dark, 0.05, 0.3, 0, -0.15, 0, 8, false);
  const blades = grp(0, 0, 0.08, fan); for (let i = 0; i < 3; i++) { const b = bx(blades, T('#6ab0d9'), 0.12, 0.3, 0.01, 0, 0.14, 0, false); b.rotation.z = 0; b.position.set(Math.sin(i * 2.09) * 0.14, Math.cos(i * 2.09) * 0.14, 0); b.rotation.z = -i * 2.09; }
  bx(fan, M.dark, 0.08, 0.08, 0.1, 0, 0, 0.0, false);
  for (let i = 0; i < 9; i++) bx(bench, T(['#d9a441', '#c8452e', '#4a7cb0'][i % 3]), 0.1 + (i % 3) * 0.04, 0.05, 0.08, 0.5 + (i % 4) * 0.18, BENCH_TOP + 0.03, -2.75 + (i % 3) * 0.1, false);
  for (let i = 0; i < 5; i++) { const w = e.wire([-1.8 + i * 0.3, BENCH_TOP + 0.02, -3.4], [-1.2 + i * 0.4, BENCH_TOP + 0.02, -2.7], 0.0, 0.008, T(['#d9a441', '#c8452e', '#4a7cb0', '#2fa36a', '#9b5fd0'][i]), bench); void w; }
  // the laptop with the forum and the NOT A TOY sticker
  const lap = grp(1.5, BENCH_TOP, -3.0, bench);
  bx(lap, T('#9a9aa8'), 0.8, 0.03, 0.55, 0, 0.015, 0); const lid = grp(0, 0.03, -0.26, lap); lid.rotation.x = -0.25;
  bx(lid, T('#7a7a88'), 0.8, 0.52, 0.03, 0, 0.26, 0);
  const forumC = P.canvas(512, 1024); { const g = forumC[1]; g.fillStyle = '#f4f1e8'; g.fillRect(0, 0, 512, 1024);
    for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#dfe8f5' : '#fdfbf4'; g.fillRect(0, i * 128, 512, 128); g.fillStyle = ['#3d7bd9', '#c8452e', '#2fa36a', '#9b5fd0'][i % 4]; g.fillRect(14, i * 128 + 14, 52, 52);
      g.fillStyle = '#2a2a3a'; g.font = '34px "Lilita One"'; g.fillText(['Unlock it? LOL', 'NOPE. Bricked.', 'Good luck, kid', 'It is a PHONE', 'Hobby? Get one', 'Call us when...', 'Screwdriver?!', 'Locked FOREVER'][i], 84, i * 128 + 48);
      g.fillStyle = '#9a9aa8'; g.fillRect(84, i * 128 + 68, 330 - (i % 3) * 60, 12); g.fillRect(84, i * 128 + 92, 260 + (i % 2) * 90, 12); } }
  const forumTex = P.tex(forumC[0], 1, 0.34);
  const lapScreen = e.add(new THREE.PlaneGeometry(0.72, 0.44), new THREE.MeshBasicMaterial({map: forumTex, fog: false}), 0, 0.27, 0.02, lid, false);
  const sticker = signBoard(lid, 'NOT A TOY', 0.25, -0.0, 0.0, 0.3, 0.1, {bg: '#ffe14d', fg: '#1b1822', border: '#1b1822', aged: false}); sticker.position.set(0.22, 0.03, 0.03); sticker.rotation.z = -0.1;
  sticker.visible = true;
  const bankOf = (labels: string[]) => labels.map((t) => { const [c, g] = P.canvas(512, 256); g.fillStyle = '#10131e'; g.fillRect(0, 0, 512, 256); g.fillStyle = '#7fd0ff'; g.font = '48px "Lilita One"'; g.textAlign = 'center'; g.fillText('VIEWS', 256, 66);
    g.fillStyle = '#ffffff'; g.font = '120px "Lilita One"'; g.fillText(t, 256, 200); return new THREE.MeshBasicMaterial({map: P.tex(c), fog: false}); });
  const counterMats = bankOf(['12', '340', '2,718', '19,402', '88,130', '416K', '1.2M']);
  // pizza boxes pile, trash, cables, crates, a poster, shelf of parts
  const pizza: THREE.Group[] = [];
  for (let i = 0; i < 7; i++) { const g = grp(-3.5 + (i % 2) * 0.12, 0.06 + i * 0.1, -2.2 + (i % 3) * 0.04, br); g.rotation.y = 0.15 * ((i % 3) - 1); bx(g, T('#e0b878'), 0.8, 0.09, 0.8, 0, 0, 0); bx(g, T('#c8452e'), 0.4, 0.095, 0.04, 0, 0, 0.2, false); g.visible = false; pizza.push(g); }
  for (let i = 0; i < 6; i++) { const c = cy(br, T(['#d94a3a', '#4a7cb0', '#9a9aa8'][i % 3]), 0.05, 0.12, 3.3 + rng() * 1.0, 0.06, -3.9 + rng() * 2, 10, false); c.rotation.z = rng() * 2; }
  for (let i = 0; i < 3; i++) bx(br, M.wood, 0.8, 0.55, 0.7, 3.9, 0.28 + i * 0.55, -4.2);
  const shelf = grp(3.7, 1.6, -4.7, br); bx(shelf, M.wood, 1.6, 0.06, 0.4, 0, 0, 0); bx(shelf, M.wood, 1.6, 0.06, 0.4, 0, 0.6, 0);
  for (let i = 0; i < 8; i++) bx(shelf, T(['#d9a441', '#4a7cb0', '#c8452e', '#2fa36a'][i % 4]), 0.18, 0.2 + (i % 3) * 0.05, 0.2, -0.65 + i * 0.18, 0.15, 0, false);
  { const [c, g] = P.canvas(256, 384); g.fillStyle = '#1c2a4a'; g.fillRect(0, 0, 256, 384); g.strokeStyle = '#7fd0ff'; g.lineWidth = 5;
    for (let k = 0; k < 8; k++) { g.beginPath(); g.moveTo(20, 40 + k * 40); g.lineTo(100 + (k % 3) * 40, 40 + k * 40); g.lineTo(100 + (k % 3) * 40, 80 + k * 30); g.stroke(); } g.fillStyle = '#ffe14d'; g.fillRect(150, 280, 90, 70);
    e.add(new THREE.PlaneGeometry(0.8, 1.2), e.toon({map: P.tex(c)}), -2.3, 2.0, -4.68, br, false); }
  const rug = e.add(new THREE.CircleGeometry(1.6, 24), T('#7a5aa8'), 0.5, 0.01, -0.6, br, false); rug.rotation.x = -Math.PI / 2;
  const smokeBR = puffs(8, '#dcdce0');
  const cupDrop = grp(0, -50, 0); cy(cupDrop, T('#fbf6ee'), 0.06, 0.14, 0, 0, 0, 10, false); cy(cupDrop, T('#8a5a3a'), 0.062, 0.05, 0, 0, 0, 10, false);
  const spark = grp(0, -50, 0); for (let i = 0; i < 8; i++) { const r = bx(spark, glow('#fff3a0', 1), 0.03, 0.34, 0.03, 0, 0, 0, false); r.rotation.z = i * Math.PI / 4; r.position.set(0, 0, 0); }
  // =====================================================================================================
  // OF: Certicell's office
  // =====================================================================================================
  const office = room(OF, -4.6, 4.6, -5.5, 4.5, 3.4, M.plasterW, e.texMat(P.planks(14), 3, 3, '#c8b8a0'), false);
  // window wall: a big glass opening onto the parking lot, mullions, blinds
  const wallL = bx(office, M.plasterW, 2.4, 3.4, 0.12, -3.3, 1.7, -5.4); wallL.userData.keep = true;
  bx(office, M.plasterW, 7.0, 0.5, 0.12, 1.0, 3.15, -5.4, false); bx(office, M.plasterW, 7.0, 0.5, 0.12, 1.0, 0.25, -5.4, false);
  for (let i = 0; i < 4; i++) bx(office, M.trimDark, 0.07, 2.4, 0.1, -2.1 + i * 2.2, 1.7, -5.38, false);
  bx(office, M.trimDark, 7.0, 0.07, 0.1, 1.0, 1.7, -5.38, false);
  const door = grp(-3.3, 1.1, -5.3, office); bx(door, M.trimDark, 1.3, 2.3, 0.1, 0, 0, 0); bx(door, glow('#cfe6ff', 0.4), 1.1, 2.1, 0.05, 0, 0, 0.04, false);
  const certi = signBoard(door, 'CERTICELL', 0, 0.45, 0.08, 0.95, 0.32, {bg: '#1b2c58', fg: '#ffffff', border: '#ffffff', aged: false}); void certi;
  const certiWall = signBoard(office, 'CERTICELL', -3.3, 2.95, -5.28, 1.8, 0.5, {bg: '#1b2c58', fg: '#ffffff', border: '#ffe14d', glow: '#bcd6ff', aged: false}); void certiWall;
  cy(door, M.metal, 0.03, 0.3, 0.5, 0, 0.1, 8, false).rotation.z = Math.PI / 2;
  const blinds = grp(1.0, 3.0, -5.2, office); const slats: THREE.Mesh[] = [];
  for (let i = 0; i < 9; i++) { const s = bx(blinds, T('#e8dcc4'), 6.4, 0.02, 0.22, 0, -i * 0.12, 0, false); slats.push(s); }
  // the lot outside: asphalt, lines, cars, a blue 350Z, trees, far buildings
  const lot = e.add(new THREE.PlaneGeometry(120, 90), M.road, OF[0], 0, OF[2] - 50, S, false); lot.rotation.x = -Math.PI / 2;
  for (let i = -5; i <= 5; i++) bx(S, T('#f2f2f2'), 0.12, 0.01, 3.2, OF[0] + i * 3.4, 0.01, OF[2] - 11, false);
  const lotCars: THREE.Group[] = [];
  const nissan = grp(OF[0] + 2.6, 0, OF[2] - 9.5); const z350 = makeCar(nissan, '#2a6fe0'); z350.rotation.y = -0.5;
  const glint = bx(nissan, glow('#ffffff', 1), 0.5, 0.04, 0.12, -0.9, 1.0, 0.5, false); glint.userData.ndSkip = true;
  [[-4.8, -9.5, '#c8452e'], [-0.6, -9.5, '#d9d6cf'], [6.2, -9.5, '#4a5a6c'], [-3.0, -14, '#e9b44c'], [3.4, -14.5, '#6ab07a'], [-7.5, -14, '#9b5fd0']].forEach(([x, z, c], i) => {
    const g = grp(OF[0] + (x as number), 0, OF[2] + (z as number)); makeCar(g, c as string).rotation.y = Math.PI / 2 + (i % 2) * 0.05; lotCars.push(g);
  });
  for (let i = -3; i <= 3; i++) { const t = grp(OF[0] + i * 7 + 1, 0, OF[2] - 24 - (i % 2) * 3); cy(t, T('#6a4a32'), 0.2, 2.0, 0, 1, 0, 8); sp(t, T(['#4a9a5a', '#5aaa6a', '#3f8a52'][(i + 3) % 3]), 1.5, 0, 3.0, 0); }
  for (let i = -4; i <= 4; i++) bx(S, [M.brick, M.cream, M.blue][(i + 4) % 3], 7, 6 + ((i * 5 + 11) % 6), 5, OF[0] + i * 8, 4, OF[2] - 42);
  // desk, monitor, phone, keys, iPhone boxes, plant, shelf, ceiling fan, rug
  const desk = grp(OF[0], 0, OF[2]);
  bx(desk, T('#7a5a42'), 3.0, 0.1, 1.3, 0.15, DESK_TOP - 0.05, -3.3); bx(desk, T('#5a3f2e'), 3.0, DESK_TOP - 0.1, 0.1, 0.15, (DESK_TOP - 0.1) / 2, -2.7); for (const dx of [-1.3, 1.6]) bx(desk, T('#5a3f2e'), 0.1, DESK_TOP - 0.1, 1.2, dx, (DESK_TOP - 0.1) / 2, -3.3, false);
  const monitor = grp(0.55, DESK_TOP, -3.45, desk); bx(monitor, M.dark, 0.9, 0.55, 0.06, 0, 0.45, 0); bx(monitor, M.dark, 0.12, 0.18, 0.08, 0, 0.09, 0, false); bx(monitor, M.dark, 0.4, 0.03, 0.2, 0, 0.015, 0, false);
  const monScreen = e.add(new THREE.PlaneGeometry(0.82, 0.47), counterMats[0], 0, 0.45, 0.035, monitor, false);
  bx(office, T('#d9d6cf'), 0.7, 0.95, 0.7, 3.0, 0.475, -2.0);                                  // a pedestal for the game console
  const ps3 = grp(OF[0] + 3.0, 0.95, OF[2] - 2.0); ps3.visible = false;
  const ps3A = bx(ps3, T('#1b1b22'), 0.25, 0.1, 0.4, -0.12, 0.05, 0); const ps3B = bx(ps3, T('#1b1b22'), 0.25, 0.1, 0.4, 0.12, 0.05, 0);
  bx(ps3, glow('#7fd0ff', 0.8), 0.04, 0.012, 0.3, 0, 0.1, 0, false);
  const iphoneBoxes: THREE.Group[] = [0, 1, 2].map((i) => { const g = grp(-0.9, DESK_TOP + 0.1 + i * 0.16, -3.3, desk); g.visible = false;
    bx(g, T('#f4f1ea'), 0.3, 0.14, 0.2, 0, 0, 0); bx(g, T('#1b1822'), 0.22, 0.02, 0.12, 0, 0.075, 0, false); return g; });
  const keysObj = grp(-0.1, DESK_TOP + 0.015, -3.0, desk); const ring = e.add(new THREE.TorusGeometry(0.035, 0.007, 6, 14), M.metal, 0, 0, 0, keysObj, false); ring.rotation.x = Math.PI / 2; bx(keysObj, M.dark, 0.05, 0.015, 0.09, 0.06, 0, 0, false);
  const deskPhone = makePhone(0.9, desk); deskPhone.g.position.set(0.0, DESK_TOP + 0.02, -3.1); deskPhone.g.rotation.x = -Math.PI / 2 + 0.02; deskPhone.screen.material = phoneScreens.bars;
  cy(office, T('#c8654a'), 0.22, 0.4, -3.8, 0.2, -4.0); for (let i = 0; i < 6; i++) { const l = e.add(new THREE.ConeGeometry(0.12, 0.8, 6), T('#4a9a5a'), -3.8 + Math.sin(i) * 0.18, 0.8, -4.0 + Math.cos(i) * 0.18, office, false); l.rotation.set(Math.cos(i) * 0.4, 0, -Math.sin(i) * 0.4); }
  const oshelf = grp(4.55, 1.5, -1.5, office); bx(oshelf, M.wood, 0.4, 0.06, 2.4, 0, 0, 0); bx(oshelf, M.wood, 0.4, 0.06, 2.4, 0, 0.7, 0);
  for (let i = 0; i < 9; i++) bx(oshelf, T(['#c8452e', '#4a7cb0', '#e9b44c', '#2fa36a'][i % 4]), 0.25, 0.3 + (i % 3) * 0.08, 0.2, 0, 0.18, -1.0 + i * 0.25, false);
  { const [c, g] = P.canvas(256, 192); g.fillStyle = '#f7f1e0'; g.fillRect(0, 0, 256, 192); g.fillStyle = '#4a7cb0'; g.fillRect(0, 100, 256, 92); g.fillStyle = '#e9b44c'; g.beginPath(); g.arc(180, 70, 28, 0, 7); g.fill();
    bx(office, M.trimDark, 1.5, 1.1, 0.06, 3.3, 2.1, -5.3, false); e.add(new THREE.PlaneGeometry(1.36, 0.96), e.toon({map: P.tex(c)}), 3.3, 2.1, -5.26, office, false); }
  const ofan = grp(0, 3.1, -1.0, office); cy(ofan, M.dark, 0.05, 0.3, 0, 0.1, 0, 8, false); cy(ofan, M.dark, 0.18, 0.1, 0, -0.05, 0, 14, false);
  const fanBlades = grp(0, -0.05, 0, ofan); for (let i = 0; i < 4; i++) { const g = grp(0, 0, 0, fanBlades); g.rotation.y = i * Math.PI / 2; bx(g, T('#a8783e'), 0.9, 0.025, 0.2, 0.7, 0, 0, false); }
  for (const x of [-2.2, 2.2]) { const l = grp(x, 3.4, -1.5, office); cy(l, M.dark, 0.01, 0.8, 0, -0.4, 0, 6, false); sp(l, glow('#ffe7b0', 0.9), 0.2, 0, -0.85, 0, false); }
  const orug = e.add(new THREE.CircleGeometry(2.0, 28), T('#5a4a8a'), OF[0] + 0.2, 0.012, OF[2] - 1.0, S, false); orug.rotation.x = -Math.PI / 2;
  // =====================================================================================================
  // CW: the circuit-board city
  // =====================================================================================================
  const pcbTex = (() => {
    const [c, g] = P.canvas(1024, 1024); g.fillStyle = '#1f6f4a'; g.fillRect(0, 0, 1024, 1024); const r = P.rng(5);
    g.strokeStyle = '#2d8a5e'; g.lineWidth = 3; for (let i = 0; i < 70; i++) { g.beginPath(); let x = r() * 1024, y = r() * 1024; g.moveTo(x, y); for (let k = 0; k < 4; k++) { if (k % 2) y += (r() - 0.5) * 300; else x += (r() - 0.5) * 300; g.lineTo(x, y); } g.stroke(); }
    g.fillStyle = '#d9a441'; for (let i = 0; i < 120; i++) { g.beginPath(); g.arc(r() * 1024, r() * 1024, 4 + r() * 3, 0, 7); g.fill(); }
    return P.tex(c, 5, 5);
  })();
  const cw = grp(CW[0], 0, CW[2]);
  e.add(new THREE.PlaneGeometry(260, 200), e.toon({map: pcbTex}), 0, 0, -50, cw, false).rotation.x = -Math.PI / 2;
  // copper traces = roads
  const traceMat = glow('#e0a640', 0.5);
  const traces: [number, number, number, number][] = [[-8, -6, -8, 12], [8, -6, 8, 12], [-8, 2, 8, 2], [-20, -8, -8, -8], [8, -8, 24, -8], [0, -6, 0, 14], [-14, 8, 14, 8], [-26, 2, -8, 2], [8, 2, 26, 2]];
  const roads: V3[][] = [];
  for (const [x0, z0, x1, z1] of traces) {
    const L = Math.hypot(x1 - x0, z1 - z0); const t = bx(cw, traceMat, x1 === x0 ? 0.7 : L, 0.08, z1 === z0 ? 0.7 : L, (x0 + x1) / 2, 0.04, (z0 + z1) / 2, false); t.receiveShadow = false;
    roads.push([[x0, 0.12, z0], [x1, 0.12, z1]]);
  }
  const pulses: THREE.Mesh[] = Array.from({length: 14}, (_, i) => sp(cw, glow(['#7fe0ff', '#fff3a0', '#9bff9b'][i % 3], 1), 0.16, 0, -50, 0, false));
  // chip A: the app brain, glowing icon facade; chip B: the baseband, with a tower
  const chipBody = (c: V3, w: number, h: number, d: number, col: string) => {
    const g = grp(c[0] - CW[0], 0, c[2] - CW[2], cw);
    bx(g, T(col), w, h, d, 0, h / 2, 0); bx(g, T('#3a3a46'), w + 0.3, 0.2, d + 0.3, 0, h + 0.1, 0, false);
    for (let i = 0; i < 12; i++) for (const z of [d / 2 + 0.3, -d / 2 - 0.3]) bx(g, M.metal, 0.3, 0.12, 0.7, -w / 2 + 0.5 + i * ((w - 1) / 11), 0.1, z, false);
    for (let i = 0; i < 8; i++) for (const x of [w / 2 + 0.3, -w / 2 - 0.3]) bx(g, M.metal, 0.7, 0.12, 0.3, x, 0.1, -d / 2 + 0.5 + i * ((d - 1) / 7), false);
    return g;
  };
  const chipA = chipBody(CHIP_A, 8, 4.6, 8, '#2a2f44');
  const iconCols = ['#f0b93a', '#e8584a', '#4ab3d9', '#7cc47a', '#b44fd8', '#f08a24'];
  const icons: THREE.Mesh[] = [];
  for (let r = 0; r < 4; r++) for (let c = 0; c < 5; c++) { const m = bx(chipA, T('#2a2f44', {emissive: iconCols[(r * 5 + c) % 6], emissiveIntensity: 0.0}), 1.0, 0.8, 0.1, -3.2 + c * 1.6, 0.9 + r * 0.95, 4.05, false); m.userData.col = iconCols[(r * 5 + c) % 6]; icons.push(m); }
  signBoard(chipA, 'APPS', 0, 4.0, 4.1, 2.2, 0.6, {bg: '#10131e', fg: '#7fd0ff', border: '#7fd0ff', glow: '#7fd0ff', aged: false}).position.y = 4.4;
  const chipB = chipBody(CHIP_B, 8, 4.6, 8, '#3a3340');
  signBoard(chipB, 'BASEBAND', -2.0, 3.6, 4.1, 3.2, 0.8, {bg: '#10131e', fg: '#ffe14d', border: '#ffe14d', glow: '#ffe14d', aged: false});
  bx(chipB, T('#12101a'), 1.8, 2.7, 0.2, 1.6, 1.45, 4.05); bx(chipB, glow('#ffd79a', 0.55), 1.5, 2.4, 0.06, 1.6, 1.4, 4.17, false);
  const clubSign = signBoard(chipB, 'ONE CARRIER ONLY', 1.6, 3.35, 4.2, 3.4, 0.7, {bg: '#10131e', fg: '#fff3c0', border: '#ff9ad8', glow: '#ff9ad8', aged: false}); void clubSign;
  const tower = grp(0.5, 4.8, 0, chipB); cy(tower, M.metal, 0.12, 3.0, 0, 1.5, 0, 8); for (let i = 0; i < 3; i++) { const r = e.add(new THREE.TorusGeometry(0.45 - i * 0.1, 0.04, 6, 16), M.metal, 0, 1.4 + i * 0.5, 0, tower, false); r.rotation.x = Math.PI / 2; }
  const towerLamp = sp(tower, glow('#ffe14d', 1), 0.18, 0, 3.1, 0, false);
  const beam = e.add(new THREE.ConeGeometry(2.6, 9, 20, 1, true), new THREE.MeshBasicMaterial({color: '#fff3b0', transparent: true, opacity: 0.18, fog: false, depthWrite: false, side: THREE.DoubleSide}), 0, 7.6, 0, tower, false);
  beam.userData.ndSkip = true; beam.visible = false;
  // velvet rope and stanchions at the club door, the crowd waits behind it
  const rope: THREE.Mesh[] = [];
  for (const dx of [-1.3, 1.3]) { const s = grp(DOOR[0] - CW[0] + dx, 0, DOOR[2] - CW[2] + 1.6, cw); cy(s, T('#d9a441'), 0.2, 0.1, 0, 0.05, 0); cy(s, T('#d9a441'), 0.05, 1.0, 0, 0.55, 0); sp(s, T('#d9a441'), 0.1, 0, 1.08, 0); }
  rope.push(e.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(DOOR[0] - CW[0] - 1.3, 1.08, DOOR[2] - CW[2] + 1.6), new THREE.Vector3(DOOR[0] - CW[0], 0.8, DOOR[2] - CW[2] + 1.6), new THREE.Vector3(DOOR[0] - CW[0] + 1.3, 1.08, DOOR[2] - CW[2] + 1.6)]), 20, 0.06, 8), T('#a8283c'), 0, 0, 0, cw, false));
  const guestC = ['LIST', 'CROSS', 'ANY'].map((k) => { const [c, g] = P.canvas(512, 640); g.fillStyle = '#c8a070'; g.fillRect(0, 0, 512, 640); g.fillStyle = '#fffdf6'; g.fillRect(30, 70, 452, 540);
    g.fillStyle = '#6a2f2f'; g.beginPath(); g.roundRect(170, 20, 172, 60, 12); g.fill(); g.fillStyle = '#1b1822'; g.font = '54px "Lilita One"'; g.textAlign = 'center'; g.fillText('GUEST LIST', 256, 150);
    for (let i = 0; i < 4; i++) { g.fillStyle = '#1b1822'; g.font = '46px "Lilita One"'; g.fillText(['CARRIER A', 'CARRIER A', 'CARRIER A', 'CARRIER A'][i], 256, 240 + i * 90);
      if (k === 'CROSS' && i === 1) { g.strokeStyle = '#1b1822'; g.lineWidth = 10; g.beginPath(); g.moveTo(90, 220 + i * 90); g.lineTo(430, 222 + i * 90); g.stroke(); }
      if (k === 'ANY') { g.fillStyle = '#fffdf6'; g.fillRect(40, 195 + i * 90, 432, 62); g.fillStyle = i === 1 ? '#2f7a4a' : '#1b1822'; g.font = i === 1 ? '56px "Lilita One"' : '46px "Lilita One"'; g.fillText(i === 1 ? 'ANY' : 'CARRIER A', 256, 240 + i * 90); if (i !== 1) { g.strokeStyle = '#1b1822'; g.lineWidth = 8; g.beginPath(); g.moveTo(90, 222 + i * 90); g.lineTo(430, 222 + i * 90); g.stroke(); } } }
    return e.toon({map: P.tex(c), side: THREE.DoubleSide}); });
  const guest = grp(DOOR[0] - CW[0] - 1.9, 1.2, DOOR[2] - CW[2] + 0.7, cw); bx(guest, T('#6a4a32'), 1.35, 1.7, 0.08, 0, 0, 0);
  const guestFace = e.add(new THREE.PlaneGeometry(1.2, 1.5), guestC[0], 0, 0, 0.05, guest, false); cy(guest, T('#6a4a32'), 0.05, 1.2, 0, -1.1, -0.1, 6, false);
  // little parts: capacitors, resistors, LEDs, vias around the city
  const leds: THREE.Mesh[] = [];
  for (let i = 0; i < 46; i++) {
    const x = (rng() - 0.5) * 70, z = -2 + (rng() - 0.5) * 40; if (Math.abs(x) < 12 && z < -4) continue;
    if (i % 3 === 0) cy(cw, T(['#2a5fa8', '#c8452e', '#d9a441'][i % 4 % 3]), 0.35, 0.7 + rng() * 0.8, x, 0.5, z, 10);
    else if (i % 3 === 1) bx(cw, T('#c8a070'), 0.8, 0.25, 0.3, x, 0.15, z, false);
    else leds.push(sp(cw, glow(['#7fe0ff', '#9bff9b', '#ffd23a', '#ff9ad8'][i % 4], 0.8), 0.18, x, 0.25, z, false));
  }
  const crowdStand: V3[] = [];
  for (let i = 0; i < 5; i++) crowdStand.push(add3(CW, DOOR[0] - CW[0] - 1.6 + (i % 3) * 1.5 - Math.floor(i / 3) * 0.7, 0, DOOR[2] - CW[2] + 2.9 + Math.floor(i / 3) * 1.3));
  const cover = grp(CW[0], 6.0, CW[2] - 6, S);                                  // the phone's back cover lifts away
  bx(cover, T('#d4d7de'), 70, 0.5, 52, 0, 0, 0, false); const coverLogo = sp(cover, T('#f4f6fa'), 3.5, 0, -0.4, 0, false); coverLogo.scale.set(1, 0.1, 1);
  const wireTube = (() => {
    const pts = [new THREE.Vector3(CW[0] + 11.6, 4.75, -8.1), new THREE.Vector3(CW[0] + 12.5, 3.9, -6.6), new THREE.Vector3(CW[0] + 12.2, 2.9, -6.4), new THREE.Vector3(CW[0] + 11.4, 2.3, -6.9)];
    const geo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.035, 6, false);
    const m = e.add(geo, glow('#e0a640', 0.5), 0, 0, 0, S, false); m.userData.total = geo.index ? geo.index.count : 0; return m; })();
  const ringMesh = e.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0), new THREE.Vector3(1, 0, 0), new THREE.Vector3(1, 1, 0)]), 4, 0.01, 4), new THREE.MeshBasicMaterial({color: ACCENT, fog: false}), 0, 0, 0, S, false);
  ringMesh.visible = false; ringMesh.userData.ndSkip = false;
  // =====================================================================================================
  // the wipe: a big painted panel that sweeps across the lens (foreground wipe), hiding every set change
  // =====================================================================================================
  const wipeMats = {
    store: e.toon({map: P.tex(P.sign('iPHONE', {w: 512, h: 512, bg: '#f0b93a', fg: '#1b1822', border: '#1b1822', aged: false})), side: THREE.DoubleSide}),
    screen: new THREE.MeshBasicMaterial({map: P.tex((() => { const [c, g] = P.canvas(512, 512); g.fillStyle = '#dff1ff'; g.fillRect(0, 0, 512, 512); g.fillStyle = '#4ab3d9'; for (let i = 0; i < 4; i++) for (let k = 0; k < 4; k++) { g.beginPath(); g.roundRect(30 + k * 120, 30 + i * 120, 90, 90, 20); g.fill(); } return c; })()), fog: false, side: THREE.DoubleSide}),
    paper: e.toon({map: P.tex(P.sign('POSTED!', {w: 512, h: 512, bg: '#fff7e0', fg: '#c8452e', border: '#1b1822'})), side: THREE.DoubleSide}),
  };
  const wipe = e.add(new THREE.PlaneGeometry(1.6, 1.4), wipeMats.store, 0, -50, 0, S, false); wipe.userData.ndSkip = false; wipe.renderOrder = 5;
  const nameTag = grp(0, -50, 0);
  bx(nameTag, M.trimDark, 1.5, 0.46, 0.06, 0, 0, -0.04);
  e.add(new THREE.PlaneGeometry(1.4, 0.38), signMat('GEORGE HOTZ', {w: 1024, h: 280, bg: '#fffaf0', fg: '#1b1822', border: '#1b1822', aged: false}), 0, 0, 0, nameTag, false);
  return {
    nameTag,
    lamps, bags, bills, car: carG, carBody: car, signHalves: halves, jag, tag, landPhone, smoke, pigeons, trafficG, bannerFlag, demo, sim, table, signG,
    forumTex, lapScreen, calPages, clockMin, clockHr, pizza, blades, ironTip, smokeBR, cupDrop, ps3, ps3A, ps3B, spark, counterMats, monScreen, window: win, cloudWin, lampHead,
    iphoneBoxes, keysObj, deskPhone, ofan: fanBlades, slats, nissan, glint, lotCars, monitor,
    icons, tower, beam, towerLamp, pulses, roads, leds, rope, guestFace, guestC, wireTube, ringMesh, cover, crowdStand, chipB, chipA,
    wipe, wipeMats, phoneScreens, makePhone, desk, bench, pcb,
  };
}
export type World = ReturnType<typeof buildWorld>;
