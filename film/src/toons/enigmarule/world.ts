// World for "enigmarule": Hut Six (the codebreakers' hut with its long paper table), the bombe room next door
// (reached through the hut's side door), and a small parking lot for the analogy.
// The "table_macro" set is the hut's own long table: the camera dives down onto it, so the move is continuous.
// Hut: x -5..5, z -3.6..7.5. Table at z -3.0..-2.0 (top 0.9). Bombe room: x 5.2..22, z -5..8. Parking lot at x = 60.
import * as THREE from 'three';
import {ToonEngine} from '../../toon/engine';
import * as P from '../../toon/paint';
import {V3} from '../../toon/motion';

export const TOP = 0.9;                       // table top height
export const CELL = 0.17;                     // one letter cell on the strips (m)
export const CIPHER_X0 = -0.9;              // left edge of the scrambled strip
export const CIPHER_Z = -2.62, GUESS_Z = -2.36, SLOT_Z = -2.12;
export const GUESS = 'WETTERBERICHT';
export const NCELL = 22, NSLOT = 10;
/** the slots: which survive (a guess at that offset never meets its own letter) */
export const ALIVE = [2, 4, 7, 8];
export const BOMBE_X = 14;
export const PARK: V3 = [60, 0, 0];
export const ACCENT = '#FF2A2A';
const X_RED = '#cf3b32';                      // pencil red for the X marks (never the accent)

/** the scrambled strip: random letters, built so an alive slot never matches itself and every dead slot has a clash */
export function makeCipher(): {letters: string[]; clash: Record<number, number[]>} {
  const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
  let s = 7; const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  const letters: string[] = Array.from({length: NCELL}, () => A[Math.floor(rnd() * 26)]);
  const ok = (j: number, ch: string) => ALIVE.every((o) => j - o < 0 || j - o >= GUESS.length || GUESS[j - o] !== ch);
  for (let j = 0; j < NCELL; j++) while (!ok(j, letters[j])) letters[j] = A[Math.floor(rnd() * 26)];
  const clash: Record<number, number[]> = {};
  for (let o = 0; o < NSLOT; o++) {
    if (ALIVE.includes(o)) continue;
    for (let k = 0; k < GUESS.length; k++) {                      // plant the first clash that does not break an alive slot
      const j = o + k; if (!ok(j, GUESS[k])) continue;
      const prev = letters[j]; letters[j] = GUESS[k];
      clash[o] = [k]; void prev; break;
    }
    if (!clash[o]) throw new Error('no clash for slot ' + o);
  }
  // recompute every clash (a planted letter can clash for neighbouring slots too)
  for (let o = 0; o < NSLOT; o++) { const c: number[] = []; for (let k = 0; k < GUESS.length; k++) if (letters[o + k] === GUESS[k]) c.push(k); clash[o] = c; }
  for (const o of ALIVE) if (clash[o].length) throw new Error('alive slot clashes ' + o);
  for (let o = 0; o < NSLOT; o++) if (!ALIVE.includes(o) && !clash[o].length) throw new Error('dead slot without clash ' + o);
  return {letters, clash};
}
export const CIPHER = makeCipher();

/** paint a strip of letter cells onto a canvas (64 px per cell). hi = cells with a warm highlight, clash = cells with a pencil-red letter */
export function drawStrip(c: HTMLCanvasElement, cells: string[], tint: string, hi: Set<number> = new Set(), clash: Set<number> = new Set()) {
  const g = c.getContext('2d') as CanvasRenderingContext2D;
  g.fillStyle = tint; g.fillRect(0, 0, c.width, 96);
  for (let i = 0; i < cells.length; i++) {
    if (hi.has(i)) { g.fillStyle = 'rgba(255,224,120,.6)'; g.fillRect(i * 64, 0, 64, 96); }
    g.strokeStyle = '#5a4a36'; g.lineWidth = 3; g.strokeRect(i * 64 + 1.5, 1.5, 61, 93);
    g.fillStyle = clash.has(i) ? '#cf3b32' : '#2a2630'; g.font = '58px "Lilita One"'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(cells[i], i * 64 + 32, 52);
  }
}

export type World = {
  e: ToonEngine;
  // hut
  pendants: THREE.Group[]; clockHand: THREE.Object3D; steam: THREE.Mesh[]; hangStrips: THREE.Mesh[]; trees: THREE.Mesh[]; motes: THREE.Mesh[];
  cipher: {canvas: HTMLCanvasElement; tex: THREE.CanvasTexture; mesh: THREE.Mesh}; guess: {canvas: HTMLCanvasElement; tex: THREE.CanvasTexture; mesh: THREE.Group};
  slotTiles: THREE.Mesh[]; xs: THREE.Group[]; glowTiles: THREE.Mesh[]; ring: THREE.Mesh; pencil: THREE.Group;
  lamps: THREE.Mesh[]; lampOn: THREE.Material; lampOff: THREE.Material; tag: THREE.Group; fall: THREE.Mesh[]; flashes: THREE.Mesh[];
  keyA: THREE.Mesh; chalk: THREE.Group; door: THREE.Group;
  // bombe room
  drums: THREE.Mesh[]; bulbs: THREE.Mesh[]; bulbOn: THREE.Material; bulbOff: THREE.Material; bulbRed: THREE.Material; printout: {canvas: HTMLCanvasElement; tex: THREE.CanvasTexture; mesh: THREE.Group};
  tiles: THREE.Group[]; confetti: THREE.Mesh[]; plate: THREE.Group; settingsBoard: THREE.Group; banner: THREE.Group; steamB: THREE.Mesh[];
  // parking lot
  cars: THREE.Group[]; carX: THREE.Group[]; parkLamp: THREE.Mesh; flag: THREE.Mesh;
};

export function buildWorld(e: ToonEngine): World {
  const T = (c: string, extra: THREE.MeshToonMaterialParameters = {}) => e.toon({color: c, ...extra});
  const S = e.scene;
  const M = {
    floor: e.texMat(P.planks(21), 1, 1), wall: e.texMat(P.clapboard(22, 32, 26, 66), 1, 1), wallB: e.texMat(P.plaster(23, 150, 74), 1, 1), brick: e.texMat(P.brick(24, 14, 34, 50), 1, 1),
    beam: T('#6b4a32'), trim: T('#efe6d0'), dark: T('#2f2c38'), steel: T('#7f8e98'), glass: T('#9cc4e0', {transparent: true, opacity: 0.55}), tape: T('#1d1b22'),
    paper: T('#f4ecd6'), paperB: T('#e9dfc2'), brass: T('#d9a93a'), table: e.texMat(P.planks(25), 1, 1), ink: T('#2a2630'),
    cab: T('#6c7a86'), cabDark: T('#46525e'), cable: T('#2a2630'), green: T('#3f7d58'), cream: T('#f0e4c4'), pink: T('#e58aa6'), yellow: T('#f2c53a'), red: T(X_RED),
    asphalt: e.texMat(P.asphalt(26), 6, 6), line: T('#f4f0e6'),
  };
  const signMat = (text: string, o: Parameters<typeof P.sign>[1]) => e.toon({map: P.tex(P.sign(text, o)), side: THREE.DoubleSide});
  const board = (parent: THREE.Object3D, text: string, x: number, y: number, z: number, w: number, h: number, o: Parameters<typeof P.sign>[1] = {}) => {
    const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g);
    e.add(e.tbox(w + 0.1, h + 0.1, 0.06, 1), M.dark, 0, 0, 0, g);
    e.add(new THREE.PlaneGeometry(w, h), signMat(text, {w: Math.round((512 * w) / h / 2) * 2, h: 256, ...o}), 0, 0, 0.035, g, false);
    return g;
  };
  const box = (w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number, parent: THREE.Object3D = S, cast = true) => e.add(new THREE.BoxGeometry(w, h, d), m, x, y, z, parent, cast);
  const cyl = (r: number, h: number, m: THREE.Material, x: number, y: number, z: number, parent: THREE.Object3D = S, seg = 14) => e.add(new THREE.CylinderGeometry(r, r, h, seg), m, x, y, z, parent);

  // =============== HUT ===============
  e.add(e.tbox(10.4, 0.2, 11.4, 2), M.floor, 0, -0.1, 1.95, S, false);
  e.add(e.tbox(10.4, 3.5, 0.2, 2), M.wall, 0, 1.7, -3.7, S, false);                                // back wall
  e.add(e.tbox(0.2, 3.5, 11.4, 2), M.wall, -5.1, 1.7, 1.95, S, false);                             // left wall
  e.add(e.tbox(10.4, 3.5, 0.2, 2), M.wall, 0, 1.7, 7.6, S, false);                                 // front wall (behind the camera)
  e.add(e.tbox(10.4, 0.2, 11.4, 2), M.wallB, 0, 3.55, 1.95, S, false);                             // ceiling
  // right wall with a doorway (z -3.45..-2.05, height 2.3) behind the table end: into the bombe room
  e.add(e.tbox(0.2, 3.5, 0.3, 2), M.wall, 5.1, 1.7, -3.6, S, false); e.add(e.tbox(0.2, 3.5, 9.65, 2), M.wall, 5.1, 1.7, 2.775, S, false);
  e.add(e.tbox(0.2, 1.2, 1.4, 2), M.wall, 5.1, 2.9, -2.75, S, false);
  for (const z of [-3.5, -2.0]) box(0.3, 2.3, 0.14, M.trim, 5.1, 1.15, z);
  box(0.3, 0.14, 1.64, M.trim, 5.1, 2.34, -2.75);
  const door = new THREE.Group(); door.position.set(4.95, 0, -2.05); door.rotation.y = Math.PI / 2; S.add(door);   // the open door leaf, hinged at z=-2.05, swung into the hut
  box(1.2, 2.2, 0.08, T('#5c7a68'), -0.6, 1.1, 0, door); box(0.8, 0.9, 0.1, T('#4c6858'), -0.6, 1.5, 0, door); box(0.1, 0.08, 0.12, M.brass, -1.05, 1.05, 0, door);
  const hutSign = board(S, 'HUT SIX', 4.96, 2.62, -2.75, 0.95, 0.34, {bg: '#e8dcb8', fg: '#23303a', border: '#23303a'}); hutSign.rotation.y = -Math.PI / 2;
  // ceiling beams
  for (const x of [-4, -2, 0, 2, 4]) box(0.22, 0.25, 11.2, M.beam, x, 3.4, 1.95, S, false);
  for (const z of [-2, 1, 4, 7]) box(10.2, 0.2, 0.2, M.beam, 0, 3.25, z, S, false);
  // baseboards and a stove-pipe radiator
  box(10.2, 0.18, 0.06, M.beam, 0, 0.09, -3.57, S, false); box(0.06, 0.18, 11.2, M.beam, -4.97, 0.09, 1.95, S, false);
  cyl(0.18, 1.0, T('#4a4650'), -4.5, 0.5, 4.2); cyl(0.07, 2.6, T('#3a3640'), -4.5, 2.3, 4.2); cyl(0.12, 0.1, T('#4a4650'), -4.5, 1.05, 4.2);
  // steel-framed windows with blackout tape: three on the back wall
  const windowAt = (x: number) => {
    box(1.3, 1.5, 0.12, M.steel, x, 1.9, -3.58, S, false);
    box(1.14, 1.34, 0.05, T('#bfe0f4'), x, 1.9, -3.54, S, false);
    box(0.05, 1.34, 0.12, M.steel, x, 1.9, -3.5, S, false); box(1.14, 0.05, 0.12, M.steel, x, 1.9, -3.5, S, false);
    for (const [dx, dy, rz] of [[0, 0, 0.78], [0, 0, -0.78]]) { const t = box(1.7, 0.07, 0.03, M.tape, x + dx, 1.9 + dy, -3.46, S, false); t.rotation.z = rz; }
    box(1.5, 0.08, 0.2, M.trim, x, 1.12, -3.5, S);
  };
  windowAt(-3.2); windowAt(-0.2); windowAt(2.7);
  // outside the windows: a lawn and swaying trees
  const lawn = e.add(new THREE.PlaneGeometry(40, 30), T('#7fb26a'), 0, -0.01, -19, S, false); lawn.rotation.x = -Math.PI / 2;
  const trees: THREE.Mesh[] = [];
  for (let i = 0; i < 6; i++) {
    const tg = new THREE.Group(); tg.position.set(-9 + i * 3.6, 0, -8 - (i % 2) * 3); S.add(tg);
    cyl(0.18, 2.4, T('#6b4a32'), 0, 1.2, 0, tg); const crown = e.add(new THREE.IcosahedronGeometry(1.6, 1), T(['#4f9a5a', '#5aa85e', '#3f8a52'][i % 3]), 0, 3.2, 0, tg);
    crown.userData.base = new THREE.Vector3(-9 + i * 3.6, 0, -8 - (i % 2) * 3); crown.userData.tg = tg; trees.push(crown);
  }
  // blackboard of grids + the sign (back wall, left of centre)
  const chalk = board(S, 'NO LETTER = ITSELF', -3.6, 2.75, -3.52, 2.0, 0.36, {bg: '#1f3a30', fg: '#f3f0e4', border: '#6b4a32', aged: true});
  const grid = (() => { const [c, g] = P.canvas(512, 256); g.fillStyle = '#1f3a30'; g.fillRect(0, 0, 512, 256); g.strokeStyle = 'rgba(243,240,228,.8)'; g.lineWidth = 3;
    for (let x = 0; x <= 8; x++) { g.beginPath(); g.moveTo(24 + x * 58, 24); g.lineTo(24 + x * 58, 232); g.stroke(); } for (let y = 0; y <= 4; y++) { g.beginPath(); g.moveTo(24, 24 + y * 52); g.lineTo(488, 24 + y * 52); g.stroke(); }
    g.fillStyle = '#f3f0e4'; g.font = '34px "Lilita One"'; g.textAlign = 'center'; g.textBaseline = 'middle'; const r = P.rng(5); for (let i = 0; i < 18; i++) g.fillText('ABCDEFGHJKLMNPRSTW'[Math.floor(r() * 18)], 53 + Math.floor(r() * 8) * 58, 50 + Math.floor(r() * 4) * 52); return c; })();
  e.add(e.tbox(2.4, 1.3, 0.06, 1), M.dark, -3.6, 1.95, -3.58, S, false); e.add(new THREE.PlaneGeometry(2.3, 1.15), e.toon({map: P.tex(grid)}), -3.6, 1.95, -3.54, S, false);
  box(2.4, 0.05, 0.12, M.beam, -3.6, 1.28, -3.5, S, false);
  // wall clock (the hand ticks) and a wall chart with the number
  const clock = new THREE.Group(); clock.position.set(1.25, 2.95, -3.55); S.add(clock);
  cyl(0.3, 0.06, M.cream, 0, 0, 0, clock, 24).rotation.x = Math.PI / 2; cyl(0.34, 0.04, M.beam, 0, 0, -0.02, clock, 24).rotation.x = Math.PI / 2;
  const clockHand = new THREE.Group(); clock.add(clockHand); box(0.02, 0.24, 0.02, M.dark, 0, 0.12, 0.05, clockHand, false);
  box(0.03, 0.16, 0.02, M.dark, 0.05, 0.05, 0.05, clock, false).rotation.z = -0.9;
  board(S, '158 QUINTILLION SETTINGS', 4.1, 2.35, -3.52, 1.45, 0.62, {bg: '#efe2bd', fg: '#2a2630', border: '#6b4a32', font: 'Lilita One'});
  board(S, 'WEATHER AT SIX', 4.1, 1.62, -3.52, 1.2, 0.3, {bg: '#d8e6ee', fg: '#2f4a60', border: '#2f4a60'});
  // pendant lamps (they sway: living environment)
  const pendants: THREE.Group[] = [];
  for (const [x, z] of [[-3, -1], [0, -1.2], [3, -1], [-2, 3], [2, 3.4]]) {
    const g = new THREE.Group(); g.position.set(x, 3.25, z); S.add(g);
    cyl(0.01, 0.9, M.dark, 0, -0.45, 0, g, 6); e.add(new THREE.ConeGeometry(0.34, 0.26, 16, 1, true), T('#4a6a58', {side: THREE.DoubleSide}), 0, -0.98, 0, g);
    e.add(new THREE.SphereGeometry(0.1, 12, 8), T('#fff3c8', {emissive: '#ffe08a', emissiveIntensity: 0.9}), 0, -1.05, 0, g, false); pendants.push(g);
  }
  // hanging strip line (foreground parallax): strips on a cord across the room near the camera
  const hangStrips: THREE.Mesh[] = [];
  e.wire([-4.8, 2.7, 3.9], [4.8, 2.6, 3.9], 0.25, 0.012, M.cable);
  for (let i = 0; i < 16; i++) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 0.55), T(i % 3 ? '#f4ecd6' : '#e8dcb8', {side: THREE.DoubleSide}));
    m.position.set(-4.4 + i * 0.58, 2.5 - 0.25 * Math.sin((i / 15) * Math.PI) * -0.0 - 0.07 * Math.sin((i / 15) * Math.PI), 3.9); m.userData.base = m.position.clone(); m.geometry.translate(0, -0.27, 0); m.castShadow = true; S.add(m); hangStrips.push(m);
  }
  // clutter: filing cabinets, crates, a coat stand, a bin, shelf of ledgers
  const cabinet = (x: number, z: number) => { box(0.7, 1.3, 0.55, T('#5d6c78'), x, 0.65, z); for (let k = 0; k < 3; k++) { box(0.6, 0.34, 0.03, T('#76868f'), x, 0.25 + k * 0.4, z + 0.29, S, false); box(0.16, 0.04, 0.04, M.brass, x, 0.28 + k * 0.4, z + 0.32, S, false); } };
  cabinet(-4.6, -3.0); cabinet(-4.6, -2.3); cabinet(4.5, -3.1);
  for (let i = 0; i < 4; i++) box(0.55, 0.35, 0.5, T(i % 2 ? '#a88457' : '#9a7648'), 3.9 + (i % 2) * 0.2, 0.18 + Math.floor(i / 2) * 0.36, 5.4 - (i % 2) * 0.05);
  box(1.8, 0.07, 0.4, M.beam, -4.7, 1.9, 0.5, S, false); for (let i = 0; i < 7; i++) box(0.18, 0.34, 0.26, T(['#6b4a32', '#4a6a58', '#8a3f3a', '#35506b'][i % 4]), -4.7, 2.1, -0.2 + i * 0.22, S, false);
  const coat = new THREE.Group(); coat.position.set(-3.9, 0, 5.3); S.add(coat); cyl(0.03, 1.9, M.dark, 0, 0.95, 0, coat, 6); cyl(0.25, 0.06, M.dark, 0, 0.03, 0, coat, 12);
  box(0.5, 0.8, 0.14, T('#44556a'), 0, 1.35, 0, coat); e.add(new THREE.SphereGeometry(0.2, 10, 8), T('#6b4a32'), 0.05, 1.94, 0, coat);
  // bicycle-less corridor beyond the door: the corridor floor and a lamp
  e.add(e.tbox(1.6, 0.2, 4, 2), M.floor, 5.9, -0.1, 0.65, S, false); box(0.2, 3.5, 4, M.wallB, 6.7, 1.7, 0.65, S, false);

  // ---- the long table (the "table_macro" set) ----
  box(7.2, 0.08, 1.1, M.table, 0, TOP - 0.04, -2.5);
  for (const x of [-3.4, 3.4]) for (const z of [-2.95, -2.05]) box(0.1, 0.86, 0.1, M.beam, x, 0.43, z);
  box(7.0, 0.1, 0.06, M.beam, 0, 0.62, -2.05, S, false);
  // the scrambled strip (22 cells of random letters; letters redrawn when they flip)
  const stripTex = (cells: string[], _w: number, tint: string) => { const [c] = P.canvas(cells.length * 64, 96); drawStrip(c, cells, tint); return c; };
  const cipherCanvas = stripTex(CIPHER.letters, NCELL, '#f1e6c4');
  const cipherTex = P.tex(cipherCanvas); cipherTex.repeat.set(1, 1);
  const cipherMesh = new THREE.Mesh(new THREE.BoxGeometry(NCELL * CELL, 0.012, 0.19), [T('#e9dfc2'), T('#e9dfc2'), e.toon({map: cipherTex}), T('#e9dfc2'), T('#e9dfc2'), T('#e9dfc2')]);
  cipherMesh.position.set(CIPHER_X0 + (NCELL * CELL) / 2, TOP + 0.006, CIPHER_Z); cipherMesh.receiveShadow = true; S.add(cipherMesh);
  // the guess strip: WETTERBERICHT (the label), a bit above the cipher strip so it can slide along it
  const gCells = GUESS.split('');
  const guessCanvas = stripTex(gCells, gCells.length, '#fff6d6');
  const guessTex = P.tex(guessCanvas);
  const guessG = new THREE.Group(); S.add(guessG);
  e.add(new THREE.BoxGeometry(gCells.length * CELL, 0.014, 0.19), [T('#fff1c0'), T('#fff1c0'), e.toon({map: guessTex}), T('#fff1c0'), T('#fff1c0'), T('#fff1c0')], 0, 0, 0, guessG);
  guessG.position.set(CIPHER_X0 + (gCells.length * CELL) / 2, TOP + 0.02, GUESS_Z);
  // slot row: ten numbered tiles (X marks go on them)
  const slotTiles: THREE.Mesh[] = [], xs: THREE.Group[] = [], glowTiles: THREE.Mesh[] = [];
  for (let o = 0; o < NSLOT; o++) {
    const sc = P.canvas(64, 64)[0]; const g2 = sc.getContext('2d') as CanvasRenderingContext2D; g2.fillStyle = '#e8dcb8'; g2.fillRect(0, 0, 64, 64); g2.strokeStyle = '#5a4a36'; g2.lineWidth = 4; g2.strokeRect(2, 2, 60, 60);
    g2.fillStyle = '#2a2630'; g2.font = '40px "Lilita One"'; g2.textAlign = 'center'; g2.textBaseline = 'middle'; g2.fillText(String(o + 1), 32, 34);
    const t = new THREE.Mesh(new THREE.BoxGeometry(CELL * 0.92, 0.018, 0.15), [T('#d8caa0'), T('#d8caa0'), e.toon({map: P.tex(sc)}), T('#d8caa0'), T('#d8caa0'), T('#d8caa0')]);
    t.position.set(CIPHER_X0 + o * CELL + CELL / 2, TOP + 0.01, SLOT_Z); t.receiveShadow = true; t.castShadow = true; S.add(t); slotTiles.push(t);
    const gl = new THREE.Mesh(new THREE.BoxGeometry(CELL * 0.98, 0.012, 0.17), T('#fff3a0', {emissive: '#ffd860', emissiveIntensity: 1.1, transparent: true, opacity: 0.9}));
    gl.position.set(t.position.x, TOP + 0.024, SLOT_Z); gl.visible = false; S.add(gl); glowTiles.push(gl);
    const x = new THREE.Group(); x.position.set(t.position.x, TOP + 0.035, SLOT_Z); S.add(x);
    for (const rz of [0.8, -0.8]) { const bar = box(0.22, 0.014, 0.036, M.red, 0, 0, 0, x, false); bar.rotation.y = rz; }
    x.visible = false; xs.push(x);
  }
  // the ONE red ring (accent), a hand-drawn loop around the guess strip, lying on the table
  const ring = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({color: ACCENT})); ring.visible = false; ring.userData.ndSkip = false; S.add(ring);
  // pencil (yellow, pink end), eraser, ruler
  const pencil = new THREE.Group(); S.add(pencil);
  const pb = cyl(0.016, 0.34, T('#f2c53a'), 0, 0, 0, pencil, 6); pb.rotation.z = Math.PI / 2;
  const pt = e.add(new THREE.ConeGeometry(0.016, 0.07, 6), T('#e6c9a0'), -0.205, 0, 0, pencil); pt.rotation.z = Math.PI / 2;
  const pl = e.add(new THREE.ConeGeometry(0.008, 0.025, 6), T('#2a2630'), -0.24, 0, 0, pencil, false); pl.rotation.z = Math.PI / 2;
  cyl(0.017, 0.04, T('#e58aa6'), 0.19, 0, 0, pencil, 6).rotation.z = Math.PI / 2;
  pencil.position.set(0.9, TOP + 0.03, -2.0); pencil.rotation.y = 0.3;
  box(0.12, 0.04, 0.06, M.pink, 1.4, TOP + 0.02, -2.15); box(0.04, 0.012, 0.04, M.paper, 1.4, TOP + 0.045, -2.15, S, false);
  const ruler = box(1.1, 0.01, 0.08, T('#e8c46a'), 1.0, TOP + 0.006, -2.82, S, false); ruler.rotation.y = 0.05; for (let i = 0; i < 22; i++) box(0.006, 0.004, 0.025, M.dark, 0.5 + i * 0.05, TOP + 0.013, -2.8, S, false);
  // the little Enigma lampboard (hook): lamp letters, lamps, keys
  const lampOn = T('#fff2a0', {emissive: '#ffe07a', emissiveIntensity: 1.2}), lampOff = T('#8a8470');
  const enigma = new THREE.Group(); enigma.position.set(-2.9, TOP, -2.5); enigma.rotation.y = 0.12; S.add(enigma);
  box(0.82, 0.16, 0.56, T('#3a3640'), 0, 0.08, 0, enigma); box(0.8, 0.2, 0.3, T('#2f2c36'), 0, 0.23, -0.14, enigma).rotation.x = -0.1;
  e.add(new THREE.PlaneGeometry(0.76, 0.2), T('#cfc7b0'), 0, 0.2, 0.09, enigma, false).rotation.x = -Math.PI / 2 + 0.25;
  const rows = ['QWERTZUIO', 'ASDFGHJK', 'PYXCVBNML'], lamps: THREE.Mesh[] = [], order: string[] = []; let keyA: THREE.Mesh | null = null;
  rows.forEach((row, ri) => row.split('').forEach((ch, ci) => {
    const x = (ci - (row.length - 1) / 2) * 0.078, z = 0.04 + ri * 0.075;
    const l = e.add(new THREE.CylinderGeometry(0.026, 0.026, 0.02, 12), lampOff, x, 0.25 + ri * 0.012, -0.03 + ri * 0.07 - 0.0, enigma, false); l.userData.ch = ch; lamps.push(l); order.push(ch);
    const k = e.add(new THREE.CylinderGeometry(0.03, 0.03, 0.03, 12), T('#d8d2c0'), x, 0.17, 0.17 + z * 0.9 + 0.12, enigma, false); k.position.y = 0.2 - ri * 0.01 + 0.0;
    k.position.set(x, 0.19, 0.13 + ri * 0.05); k.userData.ch = ch; if (ch === 'A') keyA = k;
  }));
  // the hook tag, standing on the table beside the lampboard
  const tag = board(S, 'NEVER ITSELF', -2.9, TOP + 0.66, -2.93, 0.84, 0.34, {bg: '#f4e3b5', fg: '#2a2030', border: '#2a2030'});
  box(0.05, 0.4, 0.05, M.dark, -3.2, TOP + 0.2, -2.95, S, false); box(0.05, 0.4, 0.05, M.dark, -2.6, TOP + 0.2, -2.95, S, false);
  // desk lamp with a warm cone of light, and dust motes inside it
  const lamp = new THREE.Group(); lamp.position.set(-1.35, TOP, -2.85); S.add(lamp);
  cyl(0.14, 0.04, M.dark, 0, 0.02, 0, lamp); const arm = box(0.03, 0.5, 0.03, M.dark, 0.05, 0.28, 0, lamp); arm.rotation.z = -0.25;
  e.add(new THREE.ConeGeometry(0.2, 0.22, 16, 1, true), T('#3f7d58', {side: THREE.DoubleSide}), 0.18, 0.56, 0.0, lamp).rotation.z = 0.2;
  e.add(new THREE.SphereGeometry(0.06, 10, 8), T('#fff3c8', {emissive: '#ffe08a', emissiveIntensity: 1}), 0.19, 0.5, 0, lamp, false);
  const cone = e.add(new THREE.ConeGeometry(0.62, 0.6, 20, 1, true), new THREE.MeshBasicMaterial({color: '#ffe9a8', transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide}), 0.2, 0.18, 0.02, lamp, false); cone.userData.ndSkip = true;
  const motes: THREE.Mesh[] = [];
  for (let i = 0; i < 14; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.012, 6, 5), new THREE.MeshBasicMaterial({color: '#fff6d0'})); m.userData.ndSkip = true; m.userData.i = i; S.add(m); motes.push(m); }
  // pencil jars, paper stacks, teapot with steam
  for (const x of [0.2, 2.4]) { cyl(0.06, 0.14, T('#6a8a9a'), x, TOP + 0.07, -2.9); for (let k = 0; k < 5; k++) { const p = cyl(0.007, 0.2, T(['#f2c53a', '#d8d2c0', '#4a8a5a'][k % 3]), x + (k - 2) * 0.016, TOP + 0.2, -2.9, S, 5); p.rotation.z = (k - 2) * 0.12; } }
  for (let k = 0; k < 6; k++) box(0.34, 0.012, 0.24, k % 2 ? M.paper : M.paperB, 3.2, TOP + 0.01 + k * 0.012, -2.25).rotation.y = 0.1 * k;
  for (let k = 0; k < 8; k++) box(0.3, 0.012, 0.22, k % 2 ? M.paper : M.paperB, -1.5, TOP + 0.01 + k * 0.012, -2.25).rotation.y = -0.06 * k;
  const pot = new THREE.Group(); pot.position.set(3.15, TOP, -2.7); S.add(pot);
  e.add(new THREE.SphereGeometry(0.15, 14, 10), T('#c8a56a'), 0, 0.15, 0, pot); e.add(new THREE.CylinderGeometry(0.02, 0.04, 0.2, 8), T('#c8a56a'), 0.2, 0.2, 0, pot).rotation.z = -0.9;
  cyl(0.06, 0.04, T('#c8a56a'), 0, 0.32, 0, pot); for (const x of [3.45, 3.15]) { cyl(0.05, 0.05, M.cream, x, TOP + 0.03, -2.4); }
  const steam: THREE.Mesh[] = [];
  for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), new THREE.MeshBasicMaterial({color: '#ffffff', transparent: true, opacity: 0.5, depthWrite: false})); m.userData.ndSkip = true; S.add(m); steam.push(m); }
  // strips that fall when the clerk drops her tray (18 loose strips)
  const fall: THREE.Mesh[] = [];
  for (let i = 0; i < 20; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.07), T(i % 2 ? '#f4ecd6' : '#fff6d6', {side: THREE.DoubleSide})); m.castShadow = true; m.visible = false; S.add(m); fall.push(m); }
  const flashes: THREE.Mesh[] = [];
  for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.05), new THREE.MeshBasicMaterial({color: '#fff2a0'})); m.userData.ndSkip = true; m.visible = false; S.add(m); flashes.push(m); }

  // =============== BOMBE ROOM ===============
  const bx0 = 5.2, bx1 = 22.2, bz0 = -5.2, bz1 = 8;
  e.add(e.tbox(bx1 - bx0, 0.2, bz1 - bz0, 2), e.texMat(P.planks(31), 1, 1), (bx0 + bx1) / 2, -0.1, (bz0 + bz1) / 2, S, false);
  e.add(e.tbox(bx1 - bx0, 4.6, 0.2, 2), M.brick, (bx0 + bx1) / 2, 2.2, bz0 - 0.1, S, false);                // back wall (with a doorway)
  e.add(e.tbox(0.2, 4.6, bz1 - bz0, 2), M.brick, bx1 + 0.1, 2.2, (bz0 + bz1) / 2, S, false);
  e.add(e.tbox(bx1 - bx0, 4.6, 0.2, 2), M.brick, (bx0 + bx1) / 2, 2.2, bz1 + 0.1, S, false);
  e.add(e.tbox(bx1 - bx0, 0.2, bz1 - bz0, 2), M.wallB, (bx0 + bx1) / 2, 4.5, (bz0 + bz1) / 2, S, false);
  e.add(e.tbox(0.2, 4.6, 1.6, 2), M.brick, 5.15, 2.2, -4.5, S, false);                                       // the hut's own right wall closes the rest of this side
  e.add(e.tbox(0.2, 4.6, 0.6, 2), M.brick, 5.15, 2.2, 7.8, S, false);
  e.add(e.tbox(0.2, 1.1, 1.4, 2), M.brick, 5.18, 4.05, -2.75, S, false);
  for (const x of [8, 12, 16, 20]) box(0.3, 0.3, bz1 - bz0, M.beam, x, 4.3, (bz0 + bz1) / 2, S, false);
  // the doorway at the back: a second hall with more cabinets
  const dw = BOMBE_X + 3.6;
  box(0.2, 2.7, 0.2, M.trim, dw - 0.7, 1.35, bz0 + 0.1, S, false); box(0.2, 2.7, 0.2, M.trim, dw + 0.7, 1.35, bz0 + 0.1, S, false); box(1.6, 0.2, 0.2, M.trim, dw, 2.75, bz0 + 0.1, S, false);
  for (let i = 0; i < 4; i++) { box(0.9, 2.3, 0.6, M.cab, dw - 1.4 + i * 0.95, 1.15, bz0 - 2.2); box(0.8, 0.5, 0.04, T(['#c85a4a', '#4a8ac0', '#d8a83a', '#5aa86a'][i]), dw - 1.4 + i * 0.95, 1.5, bz0 - 1.88, S, false); }
  e.add(e.tbox(8, 4, 0.2, 2), M.brick, dw, 2, bz0 - 4, S, false);
  // cabinets with colourful rotating drums
  const drumTex = (hue: number) => { const [c, g] = P.canvas(128, 128); g.fillStyle = `hsl(${hue},62%,56%)`; g.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 12; i++) { g.fillStyle = i % 2 ? `hsl(${hue},70%,38%)` : `hsl(${hue + 20},75%,72%)`; g.beginPath(); g.moveTo(64, 64); g.arc(64, 64, 62, (i / 12) * Math.PI * 2, ((i + 1) / 12) * Math.PI * 2); g.fill(); }
    g.fillStyle = '#2a2630'; g.beginPath(); g.arc(64, 64, 14, 0, 7); g.fill(); g.strokeStyle = '#2a2630'; g.lineWidth = 6; g.beginPath(); g.arc(64, 64, 60, 0, 7); g.stroke(); return c; };
  const hues = [10, 45, 95, 175, 215, 285], drumMats = hues.map((h) => [T('#3a3640'), e.toon({map: P.tex(drumTex(h))}), e.toon({map: P.tex(drumTex(h))})]);
  const drumGeo = new THREE.CylinderGeometry(0.15, 0.15, 0.1, 18); drumGeo.rotateX(Math.PI / 2);
  const drums: THREE.Mesh[] = [], bulbs: THREE.Mesh[] = [];
  const bulbOn = T('#fff2a0', {emissive: '#ffe07a', emissiveIntensity: 1.2}), bulbOff = T('#5a5648'), bulbRed = T('#ff8a6a', {emissive: '#e05a3a', emissiveIntensity: 0.8});
  const cabAt = (x: number, z: number, face: number, k: number) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = face > 0 ? 0 : Math.PI; S.add(g);
    box(1.5, 2.7, 0.8, M.cab, 0, 1.35, 0, g); box(1.56, 0.12, 0.86, M.cabDark, 0, 2.74, 0, g); box(1.56, 0.12, 0.86, M.cabDark, 0, 0.06, 0, g);
    box(1.34, 2.0, 0.04, M.cabDark, 0, 1.3, 0.42, g, false);
    for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) {
      const m = new THREE.Mesh(drumGeo, drumMats[(r + c + k) % 6]); m.position.set(-0.48 + c * 0.32, 0.52 + r * 0.42, 0.47); m.castShadow = true; m.userData.spin = (r + c) % 2 ? 1 : -1; g.add(m); drums.push(m);
      e.add(new THREE.BoxGeometry(0.3, 0.05, 0.04), M.brass, -0.48 + c * 0.32, 0.52 + r * 0.42 - 0.2, 0.45, g, false);
    }
    for (let c = 0; c < 4; c++) { const b = e.add(new THREE.SphereGeometry(0.05, 10, 8), bulbOn, -0.45 + c * 0.3, 2.42, 0.44, g, false); b.userData.col = c; bulbs.push(b); }
    e.add(new THREE.TorusGeometry(0.09, 0.015, 6, 14), M.brass, 0.5, 2.18, 0.44, g, false);
    return g;
  };
  for (let i = 0; i < 6; i++) cabAt(7.4 + i * 2.7, bz0 + 0.7, 1, i);
  for (let i = 0; i < 5; i++) cabAt(8.6 + i * 2.7, 6.2, -1, i + 2);
  // cable bundles on the floor and across the ceiling
  for (let i = 0; i < 7; i++) e.wire([7 + i * 2.4, 0.04, -3.4], [8 + i * 2.4, 0.04, 1.2], 0, 0.06, M.cable);
  for (let i = 0; i < 4; i++) e.wire([8 + i * 4, 4.1, bz0 + 0.5], [10 + i * 4, 4.1, 5.5], 0.5, 0.05, M.cable);
  // brass plate: BOMBE; chalk board of settings; a blackout window high on the wall
  const plate = board(S, 'BOMBE', 7.4 + 2.5 * 2.7 + 1.35, 3.25, bz0 + 0.18, 1.3, 0.4, {bg: '#d9a93a', fg: '#3a2a10', border: '#6b4a1a'});
  const settingsCanvas = (() => { const [c, g] = P.canvas(512, 256); g.fillStyle = '#243a34'; g.fillRect(0, 0, 512, 256); g.fillStyle = '#f3f0e4'; g.font = '30px "Lilita One"'; g.fillText('SETTINGS', 20, 40);
    const r = P.rng(9); for (let y = 0; y < 5; y++) { let s = ''; for (let k = 0; k < 6; k++) s += String.fromCharCode(65 + Math.floor(r() * 26)) + ' '; g.fillText(s, 20, 90 + y * 36); } return c; })();
  const settingsBoard = new THREE.Group(); settingsBoard.position.set(bx1 - 0.05, 1.9, 2.4); settingsBoard.rotation.y = -Math.PI / 2; S.add(settingsBoard);
  e.add(e.tbox(2.7, 1.5, 0.06, 1), M.beam, 0, 0, 0, settingsBoard, false); e.add(new THREE.PlaneGeometry(2.6, 1.3), e.toon({map: P.tex(settingsCanvas)}), 0, 0, 0.035, settingsBoard, false);
  // steam pipes + steam
  e.wire([bx1 - 0.3, 3.6, -4], [bx1 - 0.3, 3.6, 7], 0, 0.1, T('#8a8f96'));
  const steamB: THREE.Mesh[] = [];
  for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), new THREE.MeshBasicMaterial({color: '#ffffff', transparent: true, opacity: 0.4, depthWrite: false})); m.userData.ndSkip = true; S.add(m); steamB.push(m); }
  // the printout: a paper ribbon whose letters flip into German on "decodes"
  const poCanvas = stripTex(GUESS.split('').map(() => '?'), 13, '#f6f0dc');
  const poTex = P.tex(poCanvas);
  const printout = new THREE.Group(); printout.position.set(13.4, 2.95, -0.6); S.add(printout);
  e.add(new THREE.BoxGeometry(2.6, 0.34, 0.03), [T('#f6f0dc'), T('#f6f0dc'), T('#f6f0dc'), T('#f6f0dc'), e.toon({map: poTex}), T('#f6f0dc')], 0, 0, 0, printout);
  for (const sx of [-1.2, 1.2]) cyl(0.012, 1.4, M.dark, sx, 0.7, 0, printout, 6);
  printout.visible = false;
  // four survivor tiles that fly into the machine; confetti; a banner for the end
  const tiles: THREE.Group[] = [];
  ALIVE.forEach((o) => { const g = new THREE.Group(); S.add(g); const sc = P.canvas(64, 64)[0]; const g2 = sc.getContext('2d') as CanvasRenderingContext2D; g2.fillStyle = '#fff3a0'; g2.fillRect(0, 0, 64, 64); g2.strokeStyle = '#5a4a36'; g2.lineWidth = 5; g2.strokeRect(3, 3, 58, 58);
    g2.fillStyle = '#2a2630'; g2.font = '44px "Lilita One"'; g2.textAlign = 'center'; g2.textBaseline = 'middle'; g2.fillText(String(o + 1), 32, 35);
    e.add(new THREE.BoxGeometry(0.3, 0.3, 0.04), [T('#d8caa0'), T('#d8caa0'), T('#d8caa0'), T('#d8caa0'), e.toon({map: P.tex(sc), emissive: '#ffd860', emissiveIntensity: 0.5}), T('#d8caa0')], 0, 0, 0, g); g.visible = false; tiles.push(g); });
  const confetti: THREE.Mesh[] = [];
  const cols = ['#f2c53a', '#4a8ac0', '#5aa86a', '#e58aa6', '#f4f0e6', '#d8843a'];
  for (let i = 0; i < 46; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 0.18), T(cols[i % 6], {side: THREE.DoubleSide})); m.visible = false; m.castShadow = false; S.add(m); confetti.push(m); }
  const banner = board(S, 'PENCIL 1 : ICE AGE 0', 12.6, 3.62, -3.9, 3.0, 0.55, {bg: '#f4e3b5', fg: '#2a2030', border: '#2a2030'}); banner.visible = false;
  for (const sx of [11.2, 14.0]) cyl(0.01, 0.8, M.dark, sx, 4.05, -3.9, S, 6);

  // =============== PARKING LOT (the analogy) ===============
  const pk = new THREE.Group(); pk.position.set(...PARK); S.add(pk);
  const pg = e.add(new THREE.PlaneGeometry(20, 14), M.asphalt, 0, 0, -1, pk, false); pg.rotation.x = -Math.PI / 2;
  const walk = e.add(new THREE.PlaneGeometry(20, 3), T('#cfc6b8'), 0, 0.01, 3.4, pk, false); walk.rotation.x = -Math.PI / 2;
  for (let i = 0; i <= NSLOT; i++) { const l = e.add(new THREE.PlaneGeometry(0.1, 2.6), M.line, -6 + i * 1.2, 0.02, -1.6, pk, false); l.rotation.x = -Math.PI / 2; }
  for (let i = 0; i < NSLOT; i++) { const n = e.add(new THREE.PlaneGeometry(0.5, 0.5), signMat(String(i + 1), {w: 128, h: 128, bg: '#5d5a63', fg: '#f4f0e6', border: '', aged: false}), -5.4 + i * 1.2, 0.025, -0.2, pk, false); n.rotation.x = -Math.PI / 2; }
  // buildings behind + street lamp + hedge + fence
  e.add(e.tbox(24, 5.5, 0.4, 2), M.brick, 0, 2.75, -7, pk, false);
  for (let i = 0; i < 5; i++) { box(1.1, 1.3, 0.1, T('#2c3c5c'), -8 + i * 4, 3.2, -6.75, pk, false); box(1.4, 0.15, 0.2, M.trim, -8 + i * 4, 2.5, -6.7, pk, false); }
  box(24, 0.7, 0.8, T('#4f9a5a'), 0, 0.35, -6.2, pk);
  const parkLamp = e.add(new THREE.SphereGeometry(0.2, 12, 8), T('#fff3c8', {emissive: '#ffe08a', emissiveIntensity: 1}), 8.5, 3.9, -2, pk, false); cyl(0.05, 3.8, M.dark, 8.5, 1.9, -2, pk, 8);
  board(pk, 'LOT FULL', -7.5, 1.4, 3, 1.4, 0.45, {bg: '#2f5f9a', fg: '#fff6d6', border: '#fff6d6'});
  const flag = e.add(new THREE.PlaneGeometry(0.55, 0.36, 6, 1), T('#f08a24', {side: THREE.DoubleSide}), 6.2, 2.1, 3.3, pk, false); cyl(0.025, 2.2, M.dark, 5.9, 1.1, 3.3, pk, 6);
  flag.userData.base = Float32Array.from(flag.geometry.attributes.position.array as ArrayLike<number>);
  // toy cars (3D): one per dead slot
  const carCol = ['#d85a4a', '#4a8ac0', '#e8b83a', '#5aa86a', '#9a6ac8', '#f08a24', '#e58aa6', '#5ab8c0'];
  const cars: THREE.Group[] = [], carX: THREE.Group[] = [];
  for (let i = 0; i < NSLOT; i++) {
    const c = new THREE.Group(); c.position.set(-5.4 + i * 1.2, 0, -1.4); pk.add(c);
    box(0.95, 0.38, 0.46, T(carCol[i % 8]), 0, 0.3, 0, c); box(0.5, 0.3, 0.42, T(carCol[i % 8]), -0.02, 0.62, 0, c); box(0.46, 0.22, 0.43, T('#bfe0f4'), -0.02, 0.63, 0, c, false);
    for (const [x, z] of [[-0.3, 0.24], [0.3, 0.24], [-0.3, -0.24], [0.3, -0.24]]) cyl(0.11, 0.08, M.dark, x, 0.11, z, c, 10).rotation.x = Math.PI / 2;
    c.rotation.y = Math.PI / 2; c.visible = false; cars.push(c);
    const x = new THREE.Group(); x.position.set(-5.4 + i * 1.2, 1.15, -1.0); pk.add(x);
    for (const rz of [0.75, -0.75]) { const bar = box(0.7, 0.1, 0.05, M.red, 0, 0, 0, x, false); bar.rotation.z = rz; }
    x.visible = false; carX.push(x);
  }
  cyl(0.2, 0.3, T('#d8843a'), 7.5, 0.15, 4, pk); cyl(0.2, 0.3, T('#d8843a'), 8.1, 0.15, 4.2, pk);
  return {e, pendants, clockHand, steam, hangStrips, trees, motes, cipher: {canvas: cipherCanvas, tex: cipherTex, mesh: cipherMesh}, guess: {canvas: guessCanvas, tex: guessTex, mesh: guessG},
    slotTiles, xs, glowTiles, ring, pencil, lamps, lampOn, lampOff, tag, fall, flashes, keyA: keyA as unknown as THREE.Mesh, chalk, door,
    drums, bulbs, bulbOn, bulbOff, bulbRed, printout: {canvas: poCanvas, tex: poTex, mesh: printout}, tiles, confetti, plate, settingsBoard, banner, steamB,
    cars, carX, parkLamp, flag};
}
