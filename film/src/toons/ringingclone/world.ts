// World for "ringingclone": a Raleigh apartment complex at night (the apartment 202 is a real room behind the
// second-floor door), a cell tower, the phone company van, a San Diego computer lab (cutaway), a sunny pool
// (the analogy) and a chamber inside the phone (the "You see," dive).
// Street runs along x; the buildings face +z at z = -1; the walkway on the second floor is at y = 3.4.
import * as THREE from 'three';
import {ToonEngine} from '../../toon/engine';
import * as P from '../../toon/paint';
import {V3} from '../../toon/motion';

export const FY = 3.4;                                   // second-floor level (apartment 202 floor and walkway)
export const LAB: V3 = [-100, 0, 0];
export const POOL: V3 = [200, 0, 0];
export const CHIP: V3 = [0, -24, -3];
export const TOWER: V3 = [-34, 0, -14];
export const TOWER_TOP: V3 = [-34, 21, -14];
export const ACCENT = '#FF2A2A';                         // ONLY the single ring around the trick object uses it

export type World = {
  notes: THREE.Group[]; dots: THREE.Mesh[]; moths: THREE.Mesh[]; files: THREE.Mesh[]; zs: THREE.Mesh[]; bubbles: THREE.Group[];
  ring: THREE.Mesh; hookBoard: THREE.Group; noteSign: THREE.Group;
  nameShimo: THREE.Group; nameMit: THREE.Group;
  // apartment
  trickPhone: THREE.Group; trickGlow: THREE.Mesh; phonePile: THREE.Group[]; lamp: THREE.Mesh; lampMat: THREE.MeshToonMaterial; curtains: THREE.Mesh[];
  door: THREE.Group; doorGlow: THREE.Mesh; pizza: THREE.Group; nameTag: THREE.Group; newspaper: THREE.Group; logSheet: THREE.Mesh; logTex: THREE.Texture;
  // street
  van: THREE.Group; mast: THREE.Group; beacon: THREE.Mesh; beaconOn: THREE.Material; beaconOff: THREE.Material; beams: THREE.Mesh[];
  meter: THREE.Group; needle: THREE.Object3D; table: THREE.Group; lampGlows: THREE.Mesh[]; plane: THREE.Group; marker: THREE.Group; mapMarkOn: boolean;
  // lab
  screens: THREE.Mesh[]; screenTex: THREE.Texture; vmLight: THREE.Mesh; vmOn: THREE.Material; vmOff: THREE.Material; xmas: THREE.Mesh[]; xmasMats: THREE.Material[];
  routerLeds: THREE.Mesh[]; ledOn: THREE.Material; ledOff: THREE.Material;
  // pool
  water: THREE.Mesh; waterBase: Float32Array; poolPhone: THREE.Group; rings: THREE.Mesh[];
  // inside the phone
  chipSign: THREE.Group;
};

type TFn = (c: string, extra?: THREE.MeshToonMaterialParameters) => THREE.MeshToonMaterial;

export function buildWorld(e: ToonEngine): World {
  const T: TFn = (c, extra = {}) => e.toon({color: c, ...extra});
  const S = e.scene;
  const M = {
    brick: e.texMat(P.brick(1, 12, 40, 40), 1, 1), brick2: e.texMat(P.brick(2, 20, 30, 34), 1, 1), brick3: e.texMat(P.brick(3, 8, 36, 30), 1, 1),
    walk: e.texMat(P.sidewalk(7), 1, 1), road: e.texMat(P.asphalt(8), 40, 4), wood: e.texMat(P.planks(9), 1, 1), plaster: e.texMat(P.plaster(5, 40, 80), 2, 2),
    plaster2: e.texMat(P.plaster(6, 200, 70), 2, 2), plaster3: e.texMat(P.plaster(7, 20, 82), 2, 2),
    trim: T('#f4ecd8'), trimDark: T('#3c3346'), glass: T('#2c3c5c'), glassLit: T('#ffd79a', {emissive: '#b8741c', emissiveIntensity: 0.7}),
    metal: T('#9fb7c2'), dark: T('#2f2c38'), concrete: T('#a9a6b0'), beige: T('#d8cfb4'), beige2: T('#c4b998'),
  };
  const box = (w: number, h: number, d: number, mat: THREE.Material, x: number, y: number, z: number, parent: THREE.Object3D = S, cast = true) =>
    e.add(e.tbox(w, h, d, 2), mat, x, y, z, parent, cast);
  const sph = (r: number, mat: THREE.Material, x: number, y: number, z: number, parent: THREE.Object3D = S) => e.add(new THREE.SphereGeometry(r, 12, 9), mat, x, y, z, parent, false);
  const cyl = (rt: number, rb: number, h: number, mat: THREE.Material, x: number, y: number, z: number, parent: THREE.Object3D = S, seg = 12) =>
    e.add(new THREE.CylinderGeometry(rt, rb, h, seg), mat, x, y, z, parent);
  const signTex = (text: string, o: Parameters<typeof P.sign>[1]) => e.toon({map: P.tex(P.sign(text, o)), side: THREE.DoubleSide});
  /** a sign board: dark frame + painted face, text auto-fitted */
  const signBoard = (parent: THREE.Object3D, text: string, x: number, y: number, z: number, w: number, h: number, o: Parameters<typeof P.sign>[1] = {}) => {
    const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g);
    e.add(e.tbox(w + 0.1, h + 0.1, 0.06, 1), M.trimDark, 0, 0, 0, g);
    e.add(new THREE.PlaneGeometry(w, h), e.toon({map: P.tex(P.sign(text, {w: Math.round(512 * w / h * 0.5) * 2 || 512, h: 256, ...o}))}), 0, 0, 0.04, g, false);
    return g;
  };
  const glow = (c: string, i = 1.0) => T(c, {emissive: c, emissiveIntensity: i});
  const emitOn = glow('#fff1a8', 1.2);

  // ================= STREET (night) =================
  const ground = e.add(new THREE.PlaneGeometry(300, 900), e.texMat(P.plaster(30, 120, 30), 30, 90, '#9aa6a0'), 0, -0.02, 0, S, false); ground.rotation.x = -Math.PI / 2;
  const road = e.add(new THREE.PlaneGeometry(300, 9), M.road, 0, 0.01, 8.8, S, false); road.rotation.x = -Math.PI / 2;
  const lane = e.add(new THREE.PlaneGeometry(300, 0.14), T('#f2d36b'), 0, 0.02, 8.8, S, false); lane.rotation.x = -Math.PI / 2;
  box(300, 0.16, 5.2, M.walk, 0, 0.08, 2.1, S, false);                            // sidewalk / parking apron
  box(300, 0.2, 0.3, T('#bdb3a6'), 0, 0.1, 4.8, S, false);                         // kerb
  // two-storey brick buildings with outdoor walkways; the middle one holds apartment 202
  const body = (x0: number, x1: number, mat: THREE.Material, openMid = false) => {
    const w = x1 - x0, cx = (x0 + x1) / 2;
    box(w, FY, 6.2, mat, cx, FY / 2, -4.1);                                        // ground floor
    if (!openMid) box(w, 3.5, 6.2, mat, cx, FY + 1.75, -4.1);                       // second floor
    box(w + 0.6, 0.42, 6.8, M.trim, cx, FY + 3.7, -4.1);                           // roof slab + cornice
    box(w + 0.3, 0.2, 6.5, M.trimDark, cx, FY - 0.1, -3.9, S, false);
  };
  const windowAt = (x: number, y: number, z: number, w = 1.0, h = 1.4, lit = false, parent: THREE.Object3D = S) => {
    box(w + 0.24, h + 0.24, 0.12, M.trim, x, y, z, parent);
    e.add(new THREE.BoxGeometry(w, h, 0.06), lit ? M.glassLit : M.glass, x, y, z + 0.05, parent, false);
    e.add(new THREE.BoxGeometry(0.06, h, 0.08), M.trim, x, y, z + 0.08, parent, false);
    e.add(new THREE.BoxGeometry(w, 0.06, 0.08), M.trim, x, y + h * 0.1, z + 0.08, parent, false);
    box(w + 0.4, 0.1, 0.3, M.trim, x, y - h / 2 - 0.15, z + 0.1, parent);
  };
  const complexFront = (x0: number, x1: number, door: boolean[]) => {
    for (let i = 0; i < door.length; i++) {
      const x = x0 + (i + 0.5) * ((x1 - x0) / door.length);
      windowAt(x - 1.2, 1.7, -0.95, 1.0, 1.4, (i + Math.round(x0)) % 2 === 0);        // ground-floor windows
      box(0.95, 2.1, 0.12, M.wood, x + 1.0, 1.05, -0.96);
      windowAt(x - 1.2, FY + 1.8, -0.95, 1.0, 1.4, (i + Math.round(x1)) % 3 === 0);   // second-floor windows
      box(0.95, 2.2, 0.12, T(['#4a6a8a', '#8a4a3a', '#4a7a5a'][i % 3]), x + 1.0, FY + 1.1, -0.96);
    }
  };
  // building A (left), B (middle: apartment 202), C (right)
  body(-26, -9.5, M.brick); complexFront(-26, -9.5, [true, true, true, true]);
  body(-7, 7, M.brick2, true); body(9.5, 25, M.brick3); complexFront(9.5, 25, [true, true, true, true]);
  // B: second floor in pieces around the apartment's room (x -3.5..3.5), ground floor windows
  box(3.5, 3.5, 6.2, M.brick2, -5.25, FY + 1.75, -4.1); box(3.5, 3.5, 6.2, M.brick2, 5.25, FY + 1.75, -4.1);
  for (const x of [-4.8, -1.6, 1.6, 4.8]) { windowAt(x, 1.7, -0.95, 1.0, 1.4, x < 0); box(0.95, 2.1, 0.12, M.wood, x + 0.9, 1.05, -0.96); }
  windowAt(-5.25, FY + 1.8, -0.95, 1.0, 1.4, false); windowAt(5.25, FY + 1.8, -0.95, 1.0, 1.4, true);
  // walkway slab, railing, stairs (all three buildings), posts
  for (const [a, b] of [[-26, -9], [-7, 7], [9.5, 25]] as [number, number][]) {
    box(b - a, 0.22, 1.9, M.concrete, (a + b) / 2, FY - 0.11, -0.05);
    box(b - a, 0.07, 0.07, M.dark, (a + b) / 2, FY + 1.05, 0.85, S, false);
    for (let x = a + 0.3; x < b; x += 0.9) e.add(new THREE.BoxGeometry(0.05, 1.0, 0.05), M.dark, x, FY + 0.5, 0.85, S, false);
    for (const x of [a + 0.1, b - 0.1]) box(0.22, FY, 0.22, M.concrete, x, FY / 2, 0.8, S, false);
  }
  const stairs = (x: number) => { for (let i = 0; i < 10; i++) box(0.7, 0.34, 1.2, M.concrete, x + i * 0.35, FY - 0.17 - (9 - i) * 0.34 + 0.34 * 0, 1.55 - 0.0); for (let i = 0; i < 10; i++) box(0.6, FY - i * 0.34 - 0.0, 0.12, T('#8d8a94'), x + i * 0.35, (FY - i * 0.34) / 2 - 0.2, 1.0, S, false); };
  stairs(-9.2); stairs(7.2);
  // apartment 202: a real room behind the second-floor door
  const AP = new THREE.Group(); S.add(AP);
  const wallMat = M.plaster, floorMat = M.wood;
  box(7.6, 0.25, 5.9, floorMat, 0, FY - 0.12, -3.95, AP, false);
  box(7.2, 3.3, 0.3, wallMat, 0, FY + 1.65, -6.9, AP, false);                       // back wall
  for (const s of [-1, 1]) box(0.3, 3.3, 5.9, M.plaster2, s * 3.6, FY + 1.65, -3.95, AP, false);
  box(7.2, 0.3, 5.9, M.plaster3, 0, FY + 3.4, -3.95, AP, false);                      // ceiling
  box(7.0, 0.14, 0.1, M.trimDark, 0, FY + 0.07, -6.74, AP, false);
  // front wall around the door (x -2.4) and the window (x 1.3)
  box(0.65, 3.3, 0.3, wallMat, -3.275, FY + 1.65, -1.0, AP); box(2.1, 3.3, 0.3, wallMat, -0.9, FY + 1.65, -1.0, AP);
  box(1.0, 1.1, 0.3, wallMat, -2.45, FY + 2.75, -1.0, AP);                              // above the door
  box(1.15, 3.3, 0.3, wallMat, 3.025, FY + 1.65, -1.0, AP);
  box(2.3, 1.0, 0.3, wallMat, 1.3, FY + 0.5, -1.0, AP); box(2.3, 1.1, 0.3, wallMat, 1.3, FY + 2.75, -1.0, AP);
  for (const [x, w] of [[0.15, 0.1], [2.45, 0.1]]) box(w, 1.5, 0.12, M.trim, x, FY + 1.7, -0.88, AP, false);
  box(2.5, 0.08, 0.2, M.trim, 1.3, FY + 1.0, -0.82, AP, false);
  // the door (hinged at x = -2.95), sign APT 202 on it
  const door = new THREE.Group(); door.position.set(-2.95, FY, -0.98); AP.add(door);
  box(1.0, 2.2, 0.1, T('#8a4a3a'), 0.5, 1.1, 0, door); box(0.7, 0.9, 0.04, T('#7a3f30'), 0.5, 1.45, 0.07, door, false); box(0.7, 0.7, 0.04, T('#7a3f30'), 0.5, 0.55, 0.07, door, false);
  sph(0.05, T('#e9c46a'), 0.88, 1.05, 0.1, door);
  signBoard(door, 'APT 202', 0.5, 1.95, 0.1, 0.6, 0.22, {bg: '#f6e6b8', fg: '#2a2030'});
  const doorGlow = e.add(new THREE.PlaneGeometry(1.0, 2.2), new THREE.MeshBasicMaterial({color: '#ffe0a0', fog: false}), -2.45, FY + 1.1, -1.4, S, false); doorGlow.visible = false;
  // furniture: couch, side table with the glowing phone, desk with the pile of phones, laptop, pizza boxes, lamp, rug, shelf
  const rug = e.add(new THREE.PlaneGeometry(3.6, 2.4), e.texMat((() => { const [c, g] = P.canvas(128, 128); g.fillStyle = '#8a3a4a'; g.fillRect(0, 0, 128, 128); g.strokeStyle = '#e9c46a'; g.lineWidth = 8; g.strokeRect(10, 10, 108, 108); g.strokeStyle = '#4a6a8a'; g.strokeRect(26, 26, 76, 76); return c; })(), 1, 1), -0.8, FY + 0.02, -4.2, AP, false); rug.rotation.x = -Math.PI / 2;
  const couch = new THREE.Group(); couch.position.set(-1.0, FY, -5.5); AP.add(couch);
  box(2.3, 0.45, 0.95, T('#4a6a8a'), 0, 0.3, 0, couch); box(2.3, 0.7, 0.28, T('#3f5a76'), 0, 0.75, -0.4, couch); for (const s of [-1, 1]) box(0.26, 0.65, 0.95, T('#3f5a76'), s * 1.1, 0.45, 0, couch);
  box(0.9, 0.2, 0.65, T('#e9c46a'), -0.5, 0.65, 0.05, couch, false);
  const table = new THREE.Group(); table.position.set(0.55, FY, -4.3); AP.add(table);
  cyl(0.5, 0.5, 0.06, M.wood, 0, 0.72, 0, table, 20); cyl(0.05, 0.06, 0.7, M.dark, 0, 0.36, 0, table, 8); cyl(0.3, 0.32, 0.05, M.dark, 0, 0.03, 0, table, 14);
  const desk = new THREE.Group(); desk.position.set(2.25, FY, -5.9); AP.add(desk);
  box(2.2, 0.09, 1.0, M.wood, 0, 0.85, 0, desk); box(2.1, 0.8, 0.05, M.wood, 0, 0.45, 0.47, desk); for (const [x, z] of [[-1.0, -0.42], [1.0, -0.42], [-1.0, 0.42], [1.0, 0.42]]) box(0.08, 0.82, 0.08, M.dark, x, 0.41, z, desk, false);
  box(0.7, 0.04, 0.5, T('#c9ccd2'), 0.8, 0.92, 0.05, desk); box(0.7, 0.45, 0.04, T('#3a3a48'), 0.8, 1.16, -0.2, desk); e.add(new THREE.PlaneGeometry(0.62, 0.38), T('#7fe0d0', {emissive: '#2f9a8a', emissiveIntensity: 0.9}), 0.8, 1.17, -0.17, desk, false);
  for (let k = 0; k < 2; k++) box(0.45, 0.06, 0.45, T('#f2c14e'), 0.95, 0.92 + k * 0.07, 0.25, desk).rotation.y = 0.2 * k;
  const pile: THREE.Group[] = [];
  for (let k = 0; k < 8; k++) {
    const p = new THREE.Group(); p.position.set(-0.05 + (k % 4) * 0.16, 0.9 + Math.floor(k / 4) * 0.1, 0.0 + (k % 3) * 0.12 - 0.1); p.rotation.y = 0.5 * k; desk.add(p);
    box(0.14, 0.05, 0.26, T('#d9d6cf'), 0, 0, 0, p, false); e.add(new THREE.PlaneGeometry(0.1, 0.1), glow(k % 2 ? '#ffe98a' : '#9be3a0', 0.9), 0, 0.03, -0.04, p, false).rotation.x = -Math.PI / 2;
    cyl(0.012, 0.012, 0.16, T('#2f2c38'), 0.05, 0.09, 0.1, p, 5); pile.push(p);
  }
  // the trick object: a brick cell phone glowing on the side table
  const trickPhone = new THREE.Group(); trickPhone.position.set(0.55, FY + 0.78, -4.3); AP.add(trickPhone);
  box(0.16, 0.32, 0.07, T('#d9d6cf'), 0, 0.16, 0, trickPhone).rotation.z = 0.12;
  e.add(new THREE.PlaneGeometry(0.1, 0.12), glow('#ffe98a', 1.3), 0.0, 0.25, 0.04, trickPhone, false);
  cyl(0.012, 0.012, 0.16, T('#2f2c38'), -0.05, 0.4, 0, trickPhone, 6); sph(0.02, glow('#9be3a0', 1.2), 0.0, 0.1, 0.04, trickPhone);
  trickPhone.children.forEach((c) => { (c as THREE.Mesh).rotation.z = (c as THREE.Mesh).rotation.z || 0.12; });
  const trickGlow = e.add(new THREE.PlaneGeometry(1.0, 1.0), new THREE.MeshBasicMaterial({map: P.tex(P.radial('255,236,150', 0.8)), transparent: true, depthWrite: false, fog: false}), 0.55, FY + 0.96, -4.5, AP, false);
  trickGlow.userData.ndSkip = true; trickGlow.renderOrder = 4;
  // pizza boxes, cans, tangled wires, lamp, curtains, hook board, the NO PHONES TALK note
  for (let k = 0; k < 3; k++) box(0.55, 0.06, 0.55, T('#e9d8b0'), -2.9 + (k % 2) * 0.1, 0.06 + k * 0.07, -3.0 - k * 0.0, AP).rotation.y = 0.3 * k;
  for (let k = 0; k < 5; k++) cyl(0.05, 0.05, 0.12, T(['#d9d6cf', '#7fb0d0', '#e9a04a'][k % 3]), -1.2 + k * 0.22, FY + 0.06, -2.2 + (k % 2) * 0.2, AP, 8);
  for (let k = 0; k < 6; k++) e.wire([0.6 + k * 0.1, FY + 0.05, -6.3], [-0.6 - k * 0.15, FY + 0.03, -4.4 + k * 0.2], 0.05, 0.014, T(['#3a3242', '#2f5f8a', '#7a3f6a', '#6a4a2a', '#2f7a5a', '#3a3242'][k]), AP);
  const lampMat = T('#fff4d0', {emissive: '#ffd27a', emissiveIntensity: 1.0});
  cyl(0.03, 0.05, 1.6, M.dark, 3.1, FY + 0.8, -6.4, AP, 8); const lamp = e.add(new THREE.ConeGeometry(0.34, 0.4, 14, 1, true), lampMat, 3.1, FY + 1.75, -6.4, AP, false); (lamp.material as THREE.Material).side = THREE.DoubleSide;
  const curtains: THREE.Mesh[] = [];
  for (const s of [-1, 1]) {
    const c = e.add(new THREE.PlaneGeometry(0.4, 1.7, 8, 6), e.toon({color: '#c8553d', side: THREE.DoubleSide}), 1.3 + s * 1.2, FY + 1.65, -1.1, S, false);
    c.userData.base = (c.geometry.attributes.position.array as Float32Array).slice(); curtains.push(c);
  }
  const hookBoard = signBoard(AP, 'NEVER LET IT TALK', 0.7, FY + 2.7, -6.72, 2.5, 0.8, {bg: '#f6e6b8', fg: '#2a2030', border: '#2a2030', sub: 'RULE #1', aged: true});
  const noteSign = signBoard(AP, 'NO PHONES TALK', 2.85, FY + 1.75, -6.74, 1.15, 0.5, {bg: '#fff7a8', fg: '#2a2030', border: '', aged: true});
  signBoard(AP, 'WANTED', 3.5 - 0.2, FY + 1.7, -4.2, 0.9, 0.7, {bg: '#e8dcc0', fg: '#3c3346', sub: 'FBI', border: '#3c3346'}).rotation.y = -Math.PI / 2;
  const frame = signBoard(AP, '★', -3.45, FY + 1.7, -3.7, 0.7, 0.5, {bg: '#4a6a8a', fg: '#f4ecd8', border: '#f4ecd8', aged: false}); frame.rotation.y = Math.PI / 2;
  // a pizza slice (dropped on "drops the pizza"), a newspaper he hides behind
  const pizza = new THREE.Group(); AP.add(pizza); pizza.visible = false;
  const slice = e.add(new THREE.ConeGeometry(0.16, 0.04, 3), T('#f2c14e'), 0, 0, 0, pizza, false); slice.rotation.x = Math.PI / 2; slice.scale.set(1, 1.6, 1);
  sph(0.03, T('#b5483a'), 0.0, 0.03, 0.02, pizza); sph(0.03, T('#b5483a'), 0.05, 0.03, 0.12, pizza);
  const newspaper = new THREE.Group(); S.add(newspaper); newspaper.visible = false;
  e.add(e.tbox(0.95, 1.2, 0.03, 1), T('#e8e0cc'), 0, 0, 0, newspaper);
  e.add(new THREE.PlaneGeometry(0.9, 1.15), e.toon({map: P.tex((() => { const [c, g] = P.canvas(360, 460); g.fillStyle = '#ece4cf'; g.fillRect(0, 0, 360, 460); g.fillStyle = '#2a2030'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '60px "Lilita One"'; g.fillText('STILL', 180, 60); g.fillText('FREE?!', 180, 125); for (let r = 0; r < 14; r++) { g.fillRect(24, 190 + r * 19, r % 4 === 3 ? 170 : 312, 7); } g.fillStyle = '#9a9aa8'; g.fillRect(24, 190, 150, 90); return c; })())}), 0, 0, 0.02, newspaper, false);
  const nameTag = new THREE.Group(); nameTag.visible = false; S.add(nameTag);
  e.add(new THREE.PlaneGeometry(0.62, 0.3), signTex('JOE SMITH', {w: 512, h: 256, bg: '#fff7a8', fg: '#2a2030', border: '#2a2030', sub: 'NOT HIM'}), 0, 0, 0.02, nameTag, false);
  // the log printout that scrolls past the lens
  const [lc, lg] = P.canvas(256, 512); lg.fillStyle = '#f2efe6'; lg.fillRect(0, 0, 256, 512);
  lg.fillStyle = '#2a2030'; lg.font = '22px "Lilita One"'; lg.textAlign = 'left'; lg.textBaseline = 'middle';
  for (let r = 0; r < 14; r++) { lg.fillText(`${String(1 + (r * 2) % 24).padStart(2, '0')}:${r % 2 ? '00' : '30'}  ID PING`, 16, 22 + r * 36); lg.fillRect(16, 38 + r * 36, 224, 2); }
  lg.fillStyle = '#d9c6a0'; for (let r = 0; r < 14; r++) { lg.fillRect(0, 10 + r * 36, 8, 8); lg.fillRect(248, 10 + r * 36, 8, 8); }
  const logTex = P.tex(lc, 1, 1);
  const logSheet = e.add(new THREE.PlaneGeometry(1.6, 3.2), e.toon({map: logTex, side: THREE.DoubleSide, transparent: true}), 0, -50, 0, S, false); logSheet.userData.ndSkip = true; logSheet.renderOrder = 6;

  // street furniture: lamps (glow), trees, cars, van, tower, signs
  const lampGlows: THREE.Mesh[] = [];
  const streetLamp = (x: number, z: number) => {
    const g = new THREE.Group(); g.position.set(x, 0.16, z); S.add(g);
    cyl(0.07, 0.11, 5.4, M.dark, 0, 2.7, 0, g, 8); box(1.1, 0.07, 0.07, M.dark, 0.5, 5.4, 0, g, false);
    sph(0.26, T('#fff1b8', {emissive: '#ffd27a', emissiveIntensity: 1.3}), 1.0, 5.3, 0, g);
    const gl = e.add(new THREE.PlaneGeometry(4.5, 4.5), new THREE.MeshBasicMaterial({map: P.tex(P.radial('255,226,150', 0.5)), transparent: true, depthWrite: false, fog: false}), x + 1.0, 5.5, z + 0.3, S, false);
    gl.userData.ndSkip = true; gl.renderOrder = 4; lampGlows.push(gl);
  };
  for (const x of [-16, -4, 12, 22, -40, 34]) streetLamp(x, 4.4);
  const moths: THREE.Mesh[] = []; for (let i = 0; i < 10; i++) moths.push(sph(0.05, T('#f4ecd8', {emissive: '#f4ecd8', emissiveIntensity: 0.6}), 0, -50, 0));
  const treeAt = (x: number, z: number, h: number) => { cyl(0.12, 0.18, h, T('#6a4a3a'), x, h / 2, z, S, 8); for (const [dx, dy, r] of [[0, 0.1, 1.5], [0.8, -0.3, 1.1], [-0.8, -0.2, 1.2]]) sph(r, T('#2f7a5a'), x + dx, h + dy, z, S); };
  for (const [x, z, h] of [[-8.3, 2.6, 4], [8.2, 2.6, 4.4], [-30, 2.6, 3.6], [28, 2.8, 4.2], [-19, 3.0, 3.8]] as [number, number, number][]) treeAt(x, z, h);
  const car = (x: number, z: number, col: string, ry = 0) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; S.add(g);
    box(4.2, 0.62, 1.8, T(col), 0, 0.62, 0, g); box(2.2, 0.55, 1.6, T(col), -0.2, 1.2, 0, g); e.add(new THREE.BoxGeometry(2.0, 0.42, 1.64), M.glass, -0.2, 1.2, 0, g, false);
    for (const [dx, dz] of [[-1.35, -0.85], [1.35, -0.85], [-1.35, 0.85], [1.35, 0.85]]) cyl(0.33, 0.33, 0.24, T('#26222c'), dx, 0.33, dz, g, 16).rotation.x = Math.PI / 2;
    for (const dz of [-0.55, 0.55]) sph(0.12, M.glassLit, 2.1, 0.75, dz, g);
  };
  car(-12, 3.2, '#d9534f', 0.02); car(16, 3.0, '#4a90d9'); car(-20, 3.4, '#e9b44c', -0.02); car(26, 3.2, '#6b6bd9');
  // the cell tower (lattice mast, antennas, beacon) with a fenced base and its label
  const tw = new THREE.Group(); tw.position.set(...TOWER); S.add(tw);
  for (const [dx, dz] of [[-0.7, -0.7], [0.7, -0.7], [-0.7, 0.7], [0.7, 0.7]]) { const leg = cyl(0.07, 0.12, 21, M.metal, dx * 0.55, 10.5, dz * 0.55, tw, 6); leg.rotation.set(dz * 0.015, 0, -dx * 0.015); }
  for (let k = 1; k < 10; k++) { box(1.4 - k * 0.05, 0.06, 0.06, M.metal, 0, k * 2.1, 0.4, tw, false); box(1.4 - k * 0.05, 0.06, 0.06, M.metal, 0, k * 2.1, -0.4, tw, false); }
  for (const a of [0, 2.1, 4.2]) { const ant = box(0.4, 1.8, 0.12, T('#e8e6e0'), Math.cos(a) * 1.0, 20.2, Math.sin(a) * 1.0, tw); ant.rotation.y = -a; }
  const beaconOn = glow('#d6382c', 1.6), beaconOff = T('#5a2a2a');
  const beacon = sph(0.34, beaconOff, 0, 21.6, 0, tw);
  box(4.2, 0.9, 3.2, M.concrete, 0, 0.45, 0, tw); signBoard(tw, 'CELL TOWER', 0, 1.6, 1.7, 2.2, 0.55, {bg: '#f2c14e', fg: '#2a2030', sub: 'KEEP OUT', border: '#2a2030'});
  for (let i = -3; i <= 3; i++) e.add(new THREE.BoxGeometry(0.04, 1.0, 0.04), M.metal, i * 0.62, 0.9, 1.9, tw, false);
  const beams: THREE.Mesh[] = [];
  for (let k = 0; k < 3; k++) {
    const b = e.add(new THREE.ConeGeometry(14, 52, 18, 1, true), new THREE.MeshBasicMaterial({color: '#bfe0ff', transparent: true, opacity: 0.1, depthWrite: false, side: THREE.DoubleSide, fog: false}), TOWER_TOP[0] + 22, 8, TOWER_TOP[2] + 6 + k, S, false);
    b.rotation.z = Math.PI / 2 + 0.28; b.userData.ndSkip = true; b.visible = false; b.renderOrder = 3; beams.push(b);
  }
  signBoard(S, 'RALEIGH', 20, 2.7, 4.2, 1.9, 0.62, {bg: '#2f7a5a', fg: '#ffffff', border: '#ffffff', sub: 'POP. 150,000', aged: true});
  cyl(0.05, 0.05, 2.7, M.metal, 19.1, 1.35, 4.15, S, 6); cyl(0.05, 0.05, 2.7, M.metal, 20.9, 1.35, 4.15, S, 6);
  signBoard(S, 'OAKWOOD APARTMENTS', 0, FY + 4.4, -0.7, 5.2, 0.75, {bg: '#3c3346', fg: '#f6e6b8', border: '#f6e6b8', aged: false, glow: '#ffd27a'});
  // the phone company van (open cab, so the cards sit inside it), with the antenna mast
  const van = new THREE.Group(); S.add(van);
  box(2.9, 1.9, 1.9, T('#f4f1ea'), -1.2, 1.35, 0); box(2.6, 0.5, 1.9, T('#f4f1ea'), 1.6, 0.8, 0);                      // cargo box, hood
  box(0.12, 0.9, 1.9, T('#f4f1ea'), 0.35, 1.05, 0, van, false); box(0.2, 0.9, 0.7, T('#d9d6cf'), 0.6, 0.7, -0.4, van, false);
  for (const z of [-0.88, 0.88]) box(2.1, 0.5, 0.1, T('#f4f1ea'), 1.35, 0.95, z, van, false);                              // low cab doors
  for (const [x, z] of [[0.5, -0.88], [0.5, 0.88], [2.3, -0.88], [2.3, 0.88]]) box(0.09, 1.1, 0.09, M.dark, x, 1.55, z, van, false);
  box(1.95, 0.1, 1.95, T('#f4f1ea'), 1.4, 2.12, 0, van);
  box(2.88, 0.35, 0.05, T('#2f5fb0'), -1.2, 1.1, 0.96, van, false); signBoard(van, 'PHONE CO.', -1.2, 1.85, 0.97, 1.7, 0.4, {bg: '#2f5fb0', fg: '#ffffff', border: '', aged: false});
  for (const [x, z] of [[-1.8, -0.9], [-1.8, 0.9], [2.0, -0.9], [2.0, 0.9]]) cyl(0.42, 0.42, 0.3, T('#26222c'), x, 0.42, z, van, 16).rotation.x = Math.PI / 2;
  for (const dz of [-0.6, 0.6]) sph(0.14, M.glassLit, 2.95, 0.85, dz, van);
  const mast = new THREE.Group(); mast.position.set(1.4, 2.17, -0.55); van.add(mast);
  cyl(0.03, 0.04, 1.0, M.metal, 0, 0.5, 0, mast, 6); for (const [y, w] of [[1.0, 0.5], [0.8, 0.62], [0.6, 0.74], [0.4, 0.6]]) box(0.04, 0.04, w, T('#c9ccd2'), 0, y, 0, mast, false);
  van.position.set(-40, 0, 6.4);
  // folding table with the field meter (the dial), a log printout and a thermos
  const tbl = new THREE.Group(); tbl.position.set(6.5, 0, 5.1); S.add(tbl);
  box(1.6, 0.07, 0.9, T('#9fb0b8'), 0, 1.0, 0, tbl); for (const [x, z] of [[-0.7, -0.35], [0.7, -0.35], [-0.7, 0.35], [0.7, 0.35]]) box(0.06, 1.0, 0.06, M.dark, x, 0.5, z, tbl, false);
  const meter = new THREE.Group(); meter.position.set(0.0, 1.04, 0); tbl.add(meter);
  box(0.6, 0.4, 0.34, T('#4a5a4a'), 0, 0.2, 0, meter);
  e.add(new THREE.CircleGeometry(0.15, 28), e.toon({map: P.tex((() => { const [c, g] = P.canvas(256, 256); g.fillStyle = '#f4ecd8'; g.fillRect(0, 0, 256, 256); g.strokeStyle = '#2a2030'; g.lineWidth = 6; g.beginPath(); g.arc(128, 150, 96, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); for (let i = 0; i <= 10; i++) { const a = Math.PI * (1.1 + 0.08 * i); g.beginPath(); g.moveTo(128 + Math.cos(a) * 84, 150 + Math.sin(a) * 84); g.lineTo(128 + Math.cos(a) * 100, 150 + Math.sin(a) * 100); g.stroke(); } g.fillStyle = '#2a2030'; g.font = '34px "Lilita One"'; g.textAlign = 'center'; g.fillText('SIGNAL', 128, 220); return c; })())}), -0.1, 0.24, 0.18, meter, false);
  const needle = new THREE.Group(); needle.position.set(-0.1, 0.17, 0.2); meter.add(needle);
  box(0.012, 0.12, 0.01, T('#d6382c'), 0, 0.06, 0, needle, false);
  cyl(0.02, 0.02, 0.25, T('#c9ccd2'), 0.22, 0.52, 0, meter, 6);
  for (let k = 0; k < 3; k++) cyl(0.05, 0.05, 0.12, T('#e9a04a'), -0.55 + k * 0.1, 1.07, 0.2, tbl, 8);
  // an airplane that crosses the sky outside the lab window (and the street sky)
  const plane = new THREE.Group(); S.add(plane); plane.visible = false;
  const fus = cyl(0.55, 0.55, 5.6, T('#f4f1ea'), 0, 0, 0, plane, 14); fus.rotation.z = Math.PI / 2;
  const nose = e.add(new THREE.SphereGeometry(0.55, 14, 10), T('#f4f1ea'), 2.8, 0, 0, plane); nose.scale.set(1.2, 1, 1);
  box(1.4, 0.08, 6.4, T('#d9d6cf'), 0.2, -0.1, 0, plane); box(0.9, 0.08, 2.2, T('#d9d6cf'), -2.4, 0.2, 0, plane); box(0.9, 1.0, 0.08, T('#2f5fb0'), -2.5, 0.8, 0, plane);
  for (let k = 0; k < 6; k++) sph(0.1, M.glass, 1.6 - k * 0.55, 0.2, 0.5, plane);
  plane.scale.setScalar(1.6);
  // map pin (dropped on RALEIGH)
  const marker = new THREE.Group(); marker.visible = false; S.add(marker);
  cyl(0.012, 0.012, 0.22, T('#c9ccd2'), 0, 0.11, 0, marker, 6); sph(0.07, T('#f2a23a'), 0, 0.25, 0, marker);

  // ================= LAB (San Diego, day, cutaway room) =================
  const L = new THREE.Group(); L.position.set(...LAB); S.add(L);
  box(10.4, 0.25, 8.4, e.texMat(P.planks(12), 3, 3, '#c8c0b0'), 0, -0.12, 0, L, false);
  box(6.4, 4.0, 0.3, M.plaster3, -2.0, 2.0, -4.2, L, false); box(0.4, 4.0, 0.3, M.plaster3, 5.0, 2.0, -4.2, L, false);
  box(3.6, 1.4, 0.3, M.plaster3, 3.0, 0.7, -4.2, L, false); box(3.6, 0.6, 0.3, M.plaster3, 3.0, 3.7, -4.2, L, false);
  for (const s of [-1, 1]) box(0.3, 4.0, 8.4, M.plaster, s * 5.1, 2.0, 0, L, false);
  box(10.4, 0.3, 8.4, M.plaster, 0, 4.1, 0, L, false);
  box(10.2, 0.14, 0.1, M.trimDark, 0, 0.07, -4.0, L, false);
  // big window in the back wall: palm trees, ocean strip, blue sky
  box(3.6, 2.0, 0.1, M.trim, 3.0, 2.4, -4.0, L);
  box(0.08, 2.0, 0.1, M.trim, 3.0, 2.4, -3.9, L, false);                           // the window is open: sky, palms and the plane outside
  for (const [x, z, h] of [[6, -8, 5], [-1, -10, 6], [11, -7, 4.5]] as [number, number, number][]) { cyl(0.15, 0.22, h, T('#8a5a3a'), x, h / 2, z, L, 8); for (let k = 0; k < 6; k++) { const lf = e.add(new THREE.ConeGeometry(0.25, 2.6, 6), T('#2f9a5a'), x + Math.cos(k) * 1.0, h, z + Math.sin(k) * 1.0, L, false); lf.rotation.set(Math.sin(k) * 1.1, 0, -Math.cos(k) * 1.1); } }
  box(3.9, 0.1, 0.35, M.trim, 3.0, 1.35, -3.9, L);
  // desk rows with tower PCs and CRT monitors (scrolling green text)
  const [sc, sg] = P.canvas(256, 256); sg.fillStyle = '#04140a'; sg.fillRect(0, 0, 256, 256); sg.fillStyle = '#5aff8a'; sg.font = '16px "JetBrains Mono", monospace'; sg.textAlign = 'left';
  for (let r = 0; r < 16; r++) { sg.fillRect(8, 8 + r * 16, 40 + ((r * 53) % 170), 6); sg.fillRect(8 + 60 + ((r * 31) % 80), 8 + r * 16, 30, 6); }
  const screenTex = P.tex(sc, 1, 1); const screenMat = new THREE.MeshBasicMaterial({map: screenTex, fog: false});
  const screens: THREE.Mesh[] = [];
  const deskRow = (x: number, z: number, n: number, ry = 0) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; L.add(g);
    box(n * 1.5, 0.09, 1.0, M.wood, 0, 0.95, 0, g); for (let i = 0; i <= n; i++) box(0.08, 0.92, 0.9, M.dark, -n * 0.75 + i * 1.5, 0.46, 0, g, false);
    for (let i = 0; i < n; i++) {
      const cx = -n * 0.75 + 0.75 + i * 1.5;
      box(0.62, 0.55, 0.6, M.beige, cx, 1.28, -0.1, g); e.add(new THREE.PlaneGeometry(0.46, 0.38), screenMat, cx, 1.3, 0.21, g, false); screens.push(g.children[g.children.length - 1] as THREE.Mesh);
      box(0.5, 0.05, 0.2, M.beige2, cx, 1.0, 0.32, g); box(0.2, 0.62, 0.5, M.beige2, cx + 0.5 + (i % 2) * 0.0, 1.31 - 0.3, 0.1, g, false).scale.set(1, 0.4, 1);
      box(0.28, 0.7, 0.55, M.beige, cx + 0.55, 0.35, 0.0, g);                                                       // tower PC under the desk
      sph(0.022, i % 2 ? emitOn : glow('#9be3a0', 1.1), cx + 0.6, 0.55, 0.3, g);
    }
    return g;
  };
  deskRow(-2.4, -3.1, 3); deskRow(-1.6, -0.6, 3);
  for (let k = 0; k < 8; k++) e.wire([-3.6 + k * 0.5, 0.4, -3.1], [-2.2 + k * 0.3, 0.1, -1.4 + k * 0.1], 0.2 + 0.05 * k, 0.015, T(['#3a3242', '#2f5f8a', '#7a3f6a', '#6a4a2a', '#2f7a5a'][k % 5]), L);
  // router rack with blinking leds, shelf with Christmas lights, whiteboard, desk phone with VOICEMAIL
  const ledOn = glow('#9be3a0', 1.3), ledOff = T('#35523f'); const routerLeds: THREE.Mesh[] = [];
  const rack = new THREE.Group(); rack.position.set(-4.4, 0, -2.0); L.add(rack);
  box(0.9, 2.1, 0.8, M.dark, 0, 1.05, 0, rack); for (let r = 0; r < 6; r++) { box(0.78, 0.2, 0.05, T('#4a4856'), 0, 0.3 + r * 0.32, 0.4, rack, false); for (let k = 0; k < 5; k++) routerLeds.push(sph(0.02, ledOff, -0.3 + k * 0.14, 0.3 + r * 0.32, 0.43, rack)); }
  box(2.4, 0.07, 0.4, M.wood, 0.8, 2.3, -3.95, L); const xmas: THREE.Mesh[] = []; const xmasMats = ['#ff6a6a', '#6aff8a', '#6ab0ff', '#ffe96a'].map((c) => glow(c, 1.2));
  for (let k = 0; k < 14; k++) xmas.push(sph(0.06, xmasMats[k % 4], -0.35 + k * 0.17, 2.24 - 0.04 * Math.sin(k * 0.9), -3.7, L));
  e.wire([-0.4, 2.3, -3.72], [1.95, 2.3, -3.72], 0.1, 0.01, M.dark, L);
  for (let k = 0; k < 4; k++) box(0.2, 0.3, 0.2, T(['#c8553d', '#4a6a8a', '#e9c46a', '#7a4fc2'][k]), 0.1 + k * 0.5, 2.5, -3.9, L, false);
  const wb = signBoard(L, 'TRACE', 5.0 - 0.1, 2.1, 0.5, 2.4, 1.5, {bg: '#f4f4f0', fg: '#2f5fb0', border: '#9a9aa8', sub: '??? → ???', aged: false}); wb.rotation.y = -Math.PI / 2;
  const mapBoard = new THREE.Group(); mapBoard.position.set(4.95, 2.2, 2.4); mapBoard.rotation.y = -Math.PI / 2; L.add(mapBoard);
  box(2.0, 1.3, 0.08, M.trimDark, 0, 0, 0, mapBoard);
  e.add(new THREE.PlaneGeometry(1.9, 1.2), e.toon({map: P.tex((() => { const [c, g] = P.canvas(380, 240); g.fillStyle = '#cfe6f2'; g.fillRect(0, 0, 380, 240); g.fillStyle = '#e8dcb0'; g.beginPath(); g.moveTo(10, 60); g.lineTo(240, 40); g.lineTo(300, 50); g.quadraticCurveTo(350, 80, 340, 120); g.lineTo(300, 150); g.quadraticCurveTo(310, 200, 270, 210); g.lineTo(230, 160); g.lineTo(130, 190); g.lineTo(60, 180); g.closePath(); g.fill(); g.lineWidth = 4; g.strokeStyle = '#6a5a4a'; g.stroke(); g.fillStyle = '#2a2030'; g.font = '22px "Lilita One"'; g.textAlign = 'center'; g.fillText('RALEIGH', 292, 92); g.font = '16px "Lilita One"'; g.fillText('NORTH CAROLINA', 250, 128); g.font = '18px "Lilita One"'; g.fillText('SAN DIEGO', 52, 150); g.setLineDash([8, 6]); g.beginPath(); g.moveTo(50, 160); g.quadraticCurveTo(160, 40, 292, 100); g.stroke(); return c; })())}), 0, 0, 0.05, mapBoard, false);
  const dp = new THREE.Group(); dp.position.set(-2.9, 1.0, -2.9); L.add(dp);
  box(0.5, 0.12, 0.4, T('#e8e0cc'), 0, 0.06, 0, dp); box(0.32, 0.06, 0.1, T('#e8e0cc'), 0, 0.15, -0.05, dp); box(0.34, 0.3, 0.04, T('#3a3a48'), 0, 0.3, -0.18, dp);
  e.add(new THREE.PlaneGeometry(0.32, 0.22), e.toon({map: P.tex(P.sign('VOICEMAIL (1)', {w: 512, h: 256, bg: '#0b1f12', fg: '#7dff9a', border: '#7dff9a', aged: false, font: 'JetBrains Mono'}))}), 0, 0.3, -0.155, dp, false);
  const vmOn = glow('#d6382c', 1.6), vmOff = T('#5a2a2a'); const vmLight = sph(0.035, vmOff, 0.2, 0.15, 0.1, dp);
  for (const [x, z] of [[3.5, 1.8], [-3.6, 1.5], [0.8, 2.6]]) { box(0.5, 0.5, 0.5, T('#b88a5a'), x, 0.25, z, L); }
  for (let k = 0; k < 5; k++) cyl(0.04, 0.04, 0.1, T('#e9a04a'), -3.1 + k * 0.16, 1.05, -3.05, L, 8);
  const pot = cyl(0.3, 0.2, 0.4, T('#c8553d'), -4.5, 0.2, 2.8, L, 10); sph(0.45, T('#2f7a5a'), -4.5, 0.85, 2.8, L); void pot;
  const files: THREE.Mesh[] = []; for (let i = 0; i < 8; i++) files.push(e.add(new THREE.BoxGeometry(0.3, 0.4, 0.02), T('#f4ecd8', {emissive: '#f4ecd8', emissiveIntensity: 0.3}), 0, -50, 0, S, false));

  // ================= POOL (golden hour) =================
  const PL = new THREE.Group(); PL.position.set(...POOL); S.add(PL);
  const deck = e.texMat(P.sidewalk(21), 6, 6, '#f2e8d4');
  box(30, 0.2, 7.6, deck, 0, -0.1, 7.2, PL, false); box(30, 0.2, 5.0, deck, 0, -0.1, -7.0, PL, false); box(10.2, 0.2, 10.5, deck, -9.8, -0.1, 0, PL, false); box(10.2, 0.2, 10.5, deck, 9.8, -0.1, 0, PL, false);
  box(60, 0.2, 130, deck, -34.9, -0.14, 0, PL, false); box(60, 0.2, 130, deck, 34.9, -0.14, 0, PL, false);
  box(9.8, 0.2, 60, deck, 0, -0.14, -34, PL, false); box(9.8, 0.2, 60, deck, 0, -0.14, 37, PL, false);
  box(9.6, 0.3, 0.3, T('#7ec8e3'), 0, 0.0, 3.55, PL, false); box(9.6, 0.3, 0.3, T('#7ec8e3'), 0, 0.0, -3.55, PL, false);
  box(9.6, 1.4, 0.3, T('#3fa0c8'), 0, -0.9, -3.5, PL, false); box(9.6, 1.4, 0.3, T('#3fa0c8'), 0, -0.9, 3.5, PL, false);
  for (const s of [-1, 1]) box(0.3, 1.4, 7, T('#3fa0c8'), s * 4.8, -0.9, 0, PL, false);
  box(9.6, 0.1, 7, T('#7ec8e3'), 0, -1.55, 0, PL, false);
  const waterGeo = new THREE.PlaneGeometry(9.4, 6.8, 28, 20); waterGeo.rotateX(-Math.PI / 2);
  const water = e.add(waterGeo, new THREE.MeshBasicMaterial({color: '#46d0f4', fog: false, side: THREE.DoubleSide}), 0, -0.15, 0, PL, false);
  water.frustumCulled = false; const waterBase = (water.geometry.attributes.position.array as Float32Array).slice();
  for (const [t, x] of [['3 FT', -3.2], ['5 FT', 0], ['8 FT', 3.2]] as [string, number][]) signBoard(PL, t, x, 0.12, -3.38, 0.9, 0.24, {bg: '#fff7e0', fg: '#2f5fb0', border: '#2f5fb0', aged: false}).rotation.x = -0.15;
  const rings: THREE.Mesh[] = [];
  for (const [x, z, c] of [[-2.2, 1.6, '#ffd23a'], [2.4, -1.6, '#ff8fb0'], [0.8, 2.3, '#7ad07a']] as [number, number, string][]) { const r = e.add(new THREE.TorusGeometry(0.34, 0.12, 8, 18), T(c), x, -0.12, z, PL, false); r.rotation.x = Math.PI / 2; rings.push(r); }
  const chair = (x: number, z: number, c: string) => { const g = new THREE.Group(); g.position.set(x, 0, z); PL.add(g); box(0.8, 0.12, 1.8, T(c), 0, 0.4, 0, g); box(0.8, 0.12, 0.9, T(c), 0, 0.8, -0.8, g).rotation.x = 0.7; for (const [dx, dz] of [[-0.35, -0.8], [0.35, -0.8], [-0.35, 0.8], [0.35, 0.8]]) box(0.06, 0.4, 0.06, M.dark, dx, 0.2, dz, g, false); for (let k = 0; k < 5; k++) box(0.8, 0.125, 0.18, T('#ffffff'), 0, 0.405, -0.7 + k * 0.35, g, false); };
  chair(-8, 4.8, '#3fa0c8'); chair(-6.2, 4.8, '#ff8fb0'); chair(-4.4, 5.0, '#ffd23a'); chair(6.8, 4.9, '#7ad07a'); chair(8.6, 4.9, '#ff8fb0');
  const lg2 = new THREE.Group(); lg2.position.set(8.2, 0, -0.5); PL.add(lg2);
  box(0.9, 0.12, 0.9, T('#f4f1ea'), 0, 1.6, 0, lg2); for (const [dx, dz] of [[-0.4, -0.4], [0.4, -0.4], [-0.4, 0.4], [0.4, 0.4]]) box(0.07, 1.6, 0.07, T('#f4f1ea'), dx, 0.8, dz, lg2, false); box(0.9, 0.5, 0.1, T('#e8553d'), 0, 1.9, -0.45, lg2); box(1.5, 0.08, 1.5, T('#e8553d'), 0, 2.7, 0, lg2); cyl(0.04, 0.04, 1.1, M.dark, 0, 2.2, 0, lg2, 6);
  box(0.6, 0.06, 0.6, M.wood, 0, 0.7, 0.9, lg2, false);
  for (const [x, z] of [[-13, 6.5], [13.5, 7], [-14, -6], [14, -6.5]]) { cyl(0.18, 0.25, 4, T('#8a5a3a'), x, 2, z, PL, 8); for (let k = 0; k < 6; k++) { const lf = e.add(new THREE.ConeGeometry(0.22, 2.4, 6), T('#2f9a5a'), x + Math.cos(k) * 0.9, 4.2, z + Math.sin(k) * 0.9, PL, false); lf.rotation.set(Math.sin(k) * 1.1, 0, -Math.cos(k) * 1.1); } }
  box(34, 3.2, 0.4, M.plaster, 0, 1.6, -9.6, PL, false); box(34, 0.5, 0.5, M.trim, 0, 3.4, -9.6, PL, false);
  signBoard(PL, 'NO RUNNING', 4.0, 2.2, -9.35, 2.0, 0.6, {bg: '#2f7ab0', fg: '#ffffff', border: '#ffffff', aged: false});
  signBoard(PL, 'MARCO POLO POOL', -4.5, 2.4, -9.35, 3.6, 0.8, {bg: '#ffd23a', fg: '#2f5fb0', border: '#2f5fb0', aged: false});
  const poolPhone = new THREE.Group(); poolPhone.position.set(-6.2, 0.55, 4.7); PL.add(poolPhone);
  box(0.16, 0.32, 0.07, T('#d9d6cf'), 0, 0.16, 0, poolPhone); e.add(new THREE.PlaneGeometry(0.1, 0.12), glow('#ffe98a', 1.3), 0, 0.25, 0.04, poolPhone, false); cyl(0.012, 0.012, 0.16, T('#2f2c38'), -0.05, 0.4, 0, poolPhone, 6);
  // a small tower far behind the pool (where the phone's shout is heard)
  const mini = new THREE.Group(); mini.position.set(-14, 0, -14); PL.add(mini);
  cyl(0.12, 0.3, 9, M.metal, 0, 4.5, 0, mini, 6); box(1.2, 0.1, 0.1, M.metal, 0, 8.5, 0, mini, false); sph(0.2, beaconOff, 0, 9.1, 0, mini); signBoard(mini, 'CELL TOWER', 0, 1.2, 0.5, 1.6, 0.4, {bg: '#f2c14e', fg: '#2a2030', border: '#2a2030'});

  // ================= INSIDE THE PHONE (x-ray dive) =================
  const C = new THREE.Group(); C.position.set(...CHIP); S.add(C);
  box(9, 0.3, 7, T('#2f7a5a'), 0, -0.15, 0, C, false); for (const s of [-1, 1]) box(0.3, 3.4, 7, T('#1f4a3a'), s * 4.5, 1.7, 0, C, false); box(9, 3.4, 0.3, T('#265f4a'), 0, 1.7, -3.5, C, false); box(9.2, 0.3, 7.2, T('#1f4a3a'), 0, 3.5, 0, C, false);
  for (const [x, z, w, d] of [[-2.2, -1.0, 1.6, 1.6], [1.0, -1.6, 2.0, 1.2], [2.6, 0.8, 1.0, 1.0], [-0.6, 1.4, 1.2, 0.8]] as number[][]) { box(w, 0.3, d, T('#2a2a34'), x, 0.15, z, C); for (let k = 0; k < 6; k++) { box(0.08, 0.06, 0.2, T('#e9c46a'), x - w / 2 + 0.2 + k * (w / 6), 0.1, z + d / 2 + 0.1, C, false); box(0.08, 0.06, 0.2, T('#e9c46a'), x - w / 2 + 0.2 + k * (w / 6), 0.1, z - d / 2 - 0.1, C, false); } }
  for (let k = 0; k < 10; k++) box(5 - (k % 3), 0.04, 0.05, T('#e9a04a'), -0.5 + (k % 4) * 0.3, 0.02, -2.6 + k * 0.5, C, false);
  cyl(0.08, 0.08, 3.0, T('#c9ccd2'), 3.4, 1.5, -2.6, C, 8); for (const y of [1.0, 1.6, 2.2, 2.8]) box(0.9 - (y - 1.0) * 0.1, 0.07, 0.07, T('#c9ccd2'), 3.4, y, -2.6, C, false);
  const chipSign = signBoard(C, 'ID: 555-0102', 0, 2.3, -3.3, 2.8, 0.8, {bg: '#0b1f12', fg: '#7dff9a', border: '#7dff9a', aged: false, font: 'JetBrains Mono'});
  for (let i = 0; i < 4; i++) { const g2 = new THREE.PointLight('#ffe9a8', 0, 0); void g2; }
  e.addClouds(10, 77);

  // ================= FX pools =================
  const noteCols = ['#fff3c4', '#7fe0d0', '#ffb45a', '#b89cff', '#9be36a', '#ffe14d'];
  const notes: THREE.Group[] = [];
  for (let i = 0; i < 18; i++) {
    const m = T(noteCols[i % 6], {emissive: noteCols[i % 6], emissiveIntensity: 0.3}), n = new THREE.Group();
    const h = e.add(new THREE.SphereGeometry(0.09, 14, 10), m, 0, 0, 0, n, false); h.scale.set(1.3, 0.92, 0.7); h.rotation.z = 0.45;
    e.add(new THREE.CylinderGeometry(0.02, 0.02, 0.34, 8), m, 0.1, 0.17, 0, n, false); e.add(new THREE.BoxGeometry(0.15, 0.055, 0.035), m, 0.16, 0.29, 0, n, false).rotation.z = -0.75;
    n.visible = false; S.add(n); notes.push(n);
  }
  const dotMat = T('#bfe0ff', {emissive: '#bfe0ff', emissiveIntensity: 0.9}), dots: THREE.Mesh[] = [];
  for (let i = 0; i < 48; i++) dots.push(e.add(new THREE.SphereGeometry(0.1, 8, 6), dotMat, 0, -50, 0, S, false));
  const bubbles: THREE.Group[] = [];
  for (let i = 0; i < 3; i++) {
    const b = new THREE.Group(); S.add(b); b.visible = false;
    e.add(new THREE.PlaneGeometry(1.2, 0.8), e.toon({map: P.tex((() => { const [c, g] = P.canvas(300, 200); g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(150, 90, 138, 78, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(60, 140); g.lineTo(40, 195); g.lineTo(110, 150); g.fill(); g.lineWidth = 9; g.strokeStyle = '#1b1822'; g.beginPath(); g.ellipse(150, 90, 138, 78, 0, 0, 7); g.stroke(); g.fillStyle = '#1b1822'; g.font = '110px "Lilita One"'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(i === 2 ? 'MARCO!' : 'ID!', 150, 92); if (i === 2) { g.clearRect(0, 0, 0, 0); } return c; })()), transparent: true, alphaTest: 0.4, side: THREE.DoubleSide}), 0, 0, 0, b, false);
    bubbles.push(b);
  }
  const zs: THREE.Mesh[] = [];
  for (let i = 0; i < 3; i++) zs.push(e.add(new THREE.PlaneGeometry(0.4, 0.4), e.toon({map: P.tex((() => { const [c, g] = P.canvas(128, 128); g.fillStyle = '#f4ecd8'; g.font = '110px "Lilita One"'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.strokeStyle = '#1b1822'; g.lineWidth = 12; g.strokeText('Z', 64, 66); g.fillText('Z', 64, 66); return c; })()), transparent: true, alphaTest: 0.4, side: THREE.DoubleSide}), 0, -50, 0, S, false));
  const ring = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({color: ACCENT, depthTest: false, depthWrite: false, transparent: true, fog: false, side: THREE.DoubleSide}));
  ring.renderOrder = 50; ring.frustumCulled = false; ring.userData.ndSkip = true; ring.visible = false; S.add(ring);
  const mkName = (txt: string) => { const g = new THREE.Group(); S.add(g); g.visible = false; e.add(e.tbox(1.1, 0.4, 0.05, 1), M.trimDark, 0, 0, -0.04, g); e.add(new THREE.PlaneGeometry(1.04, 0.34), signTex(txt, {w: 1024, h: 340, bg: '#fffaf0', fg: '#2a2030', border: '#2a2030', aged: false}), 0, 0, 0, g, false); return g; };
  const nameShimo = mkName('SHIMOMURA'), nameMit = mkName('MITNICK');

  return {
    notes, dots, moths, files, zs, bubbles, ring, hookBoard, noteSign, nameShimo, nameMit,
    trickPhone, trickGlow, phonePile: pile, lamp, lampMat, curtains, door, doorGlow, pizza, nameTag, newspaper, logSheet, logTex,
    van, mast, beacon, beaconOn, beaconOff, beams, meter, needle, table: tbl, lampGlows, plane, marker, mapMarkOn: false,
    screens, screenTex, vmLight, vmOn, vmOff, xmas, xmasMats, routerLeds, ledOn, ledOff,
    water, waterBase, poolPhone, rings, chipSign,
  };
}
