// World for "whammyloop": the neon Press Your Luck stage (the board of 18 squares, podiums, risers), Larson's cramped
// living room (VCR on a TV, the ice cream truck outside), the network control room, a little jukebox lounge
// (the "song" analogy) and the machine chamber behind the board (the x-ray dive: five loops).
// Stage: board on the back wall at z = -5.5, podiums at z ~ 0.4, camera looks toward -z.
import * as THREE from 'three';
import {ToonEngine} from '../../toon/engine';
import * as P from '../../toon/paint';
import {V3} from '../../toon/motion';

export const ACCENT = '#FF2A2A';                      // ONLY the hand-drawn ring uses it
export const HOME: V3 = [-100, 0, 0];
export const CTRL: V3 = [100, 0, 0];
export const JUKE: V3 = [0, 0, -100];
// the board: a ring of 18 squares on a 5 x 6 grid (index 0 = top-left, clockwise); square "four" = index 3, "eight" = index 7
export const COLS = 5, ROWS = 6, SQW = 0.7, SQH = 0.62;
export const BOARD: V3 = [0, 2.4, -5.5];
export const ringCell = (i: number): [number, number] => (i < 5 ? [i, 0] : i < 10 ? [4, i - 4] : i < 14 ? [13 - i, 5] : [0, 18 - i]);
export const sqPos = (i: number): V3 => { const [c, r] = ringCell(i); return [(c - 2) * SQW, BOARD[1] + (2.5 - r) * SQH, BOARD[2]]; };
export const WHAMMIES = [1, 5, 11, 16];
export const CHAMBER_Z = -13;                         // the machine chamber behind the board (x-ray dive target)
export const LEDGE: V3 = [1.4, BOARD[1] + 2.5 * SQH + SQH / 2 + 0.12, BOARD[2] + 0.15];   // where the Whammy sulks (top of square 5)

const SQ_TXT: [string, string?][] = [['$500'], ['WHAMMY'], ['$750'], ['$1000', '+ SPIN'], ['$400'], ['WHAMMY'], ['$250'], ['$1000', '+ SPIN'], ['$600'], ['$300'],
  ['$800'], ['WHAMMY'], ['$500'], ['$900'], ['$350'], ['$700'], ['WHAMMY'], ['$450']];
const SQ_BG = ['#f2c23a', '#2f9ec4', '#e0529c', '#4fb86a', '#f08a24', '#8a6ad8'];

export type World = {
  faces: THREE.Mesh[]; sqOn: THREE.Material[]; sqOff: THREE.Material[]; sqGreen: THREE.Material; sqGroups: THREE.Group[];
  bulbs: THREE.Mesh[]; bulbOn: THREE.Material; bulbOff: THREE.Material; beams: THREE.Mesh[]; curtains: THREE.Mesh[];
  buzzers: THREE.Mesh[]; banner: THREE.Group; whammy: THREE.Group; whammyMouth: THREE.Mesh; whammyCloud: THREE.Group; pile: THREE.Group;
  stack: THREE.Mesh[]; sweat: THREE.Mesh[]; notes: THREE.Group[]; ring: THREE.Mesh; boardMarquee: THREE.Mesh[]; stageLamps: THREE.Mesh[]; groups: Record<string, THREE.Object3D>;
  // home
  tvScreen: THREE.Mesh; tvMats: THREE.Material[]; reels: THREE.Object3D[]; counter: THREE.Mesh; counterMats: THREE.Material[]; cassette: THREE.Group;
  fan: THREE.Object3D; clockHand: THREE.Object3D; truckLamp: THREE.Mesh; moths: THREE.Mesh[]; tvDot: THREE.Mesh; cone: THREE.Group;
  // control room
  monitors: THREE.Mesh[]; monMats: THREE.Material[]; ctrlReels: THREE.Object3D[]; jog: THREE.Object3D; clip: THREE.Group; ctrlLamp: THREE.Mesh;
  // jukebox
  jukeBulbs: THREE.Mesh[]; vinyl: THREE.Object3D;
  // chamber
  loops: THREE.Mesh[]; loopCurves: THREE.CatmullRomCurve3[]; beads: THREE.Mesh[]; gears: THREE.Object3D[]; pegs: THREE.Mesh[];
};
type TFn = (c: string, extra?: THREE.MeshToonMaterialParameters) => THREE.MeshToonMaterial;

const checker = (a: string, b: string, n = 8, line = '') => {
  const [c, g] = P.canvas(512, 512), s = 512 / n;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { g.fillStyle = (x + y) % 2 ? a : b; g.fillRect(x * s, y * s, s, s); }
  if (line) { g.strokeStyle = line; g.lineWidth = 5; for (let i = 0; i <= n; i++) { g.beginPath(); g.moveTo(i * s, 0); g.lineTo(i * s, 512); g.moveTo(0, i * s); g.lineTo(512, i * s); g.stroke(); } }
  return c;
};
const sunburst = () => {
  const [c, g] = P.canvas(1024, 512), cx = 512, cy = (1 - BOARD[1] / 8) * 512;
  for (let i = 0; i < 28; i++) { g.fillStyle = i % 2 ? '#3a2a8a' : '#4a38a8'; g.beginPath(); g.moveTo(cx, cy); const a0 = (i / 28) * 6.2832, a1 = ((i + 1) / 28) * 6.2832; g.lineTo(cx + Math.cos(a0) * 1400, cy + Math.sin(a0) * 1400); g.lineTo(cx + Math.cos(a1) * 1400, cy + Math.sin(a1) * 1400); g.fill(); }
  const gr = g.createRadialGradient(cx, cy, 20, cx, cy, 420); gr.addColorStop(0, 'rgba(255,120,200,.45)'); gr.addColorStop(1, 'rgba(255,120,200,0)'); g.fillStyle = gr; g.fillRect(0, 0, 1024, 512);
  const r = P.rng(5); for (let i = 0; i < 40; i++) { g.fillStyle = 'rgba(255,240,180,.8)'; g.beginPath(); g.arc(r() * 1024, r() * 512, 2 + r() * 3, 0, 7); g.fill(); }
  return c;
};
const stripes = (a: string, b: string, n = 8) => { const [c, g] = P.canvas(256, 256); for (let i = 0; i < n; i++) { g.fillStyle = i % 2 ? a : b; g.fillRect(i * (256 / n), 0, 256 / n, 256); } return c; };
const screenTex = (kind: number) => {
  const [c, g] = P.canvas(256, 192), r = P.rng(kind * 9 + 3);
  g.fillStyle = ['#2f6fb8', '#7a4fc2', '#1f9a96', '#d98a2a'][kind % 4]; g.fillRect(0, 0, 256, 192);
  for (let i = 0; i < 9; i++) { g.fillStyle = `rgba(255,255,255,${0.15 + r() * 0.5})`; g.fillRect(r() * 220, r() * 160, 20 + r() * 80, 10 + r() * 40); }
  g.fillStyle = 'rgba(0,0,0,.2)'; for (let y = 0; y < 192; y += 6) g.fillRect(0, y, 256, 2);
  return c;
};

export function buildWorld(e: ToonEngine): World {
  const T: TFn = (c, extra = {}) => e.toon({color: c, ...extra});
  const SC = e.scene, S = new THREE.Group(); SC.add(S);
  const M = {
    wood: e.texMat(P.planks(9), 1, 1), trim: T('#f4ecd8'), dark: T('#2a2030'), metal: T('#9fb7c2'), glassLit: T('#ffd79a', {emissive: '#b8741c', emissiveIntensity: 0.6}),
    gold: T('#f2c23a', {emissive: '#7a5a00', emissiveIntensity: 0.3}), violet: T('#3a2a8a'), plaster: e.texMat(P.plaster(6, 40, 86), 2, 2),
  };
  const signTex = (text: string, o: Parameters<typeof P.sign>[1]) => e.toon({map: P.tex(P.sign(text, o)), side: THREE.DoubleSide});
  const signBoard = (parent: THREE.Object3D, text: string, x: number, y: number, z: number, w: number, h: number, o: Parameters<typeof P.sign>[1] = {}) => {
    const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g);
    e.add(e.tbox(w + 0.12, h + 0.12, 0.1, 1), M.dark, 0, 0, 0, g);
    e.add(new THREE.PlaneGeometry(w, h), e.toon({map: P.tex(P.sign(text, {w: Math.round(512 * w / h * 0.5) * 2 || 512, h: 256, ...o}))}), 0, 0, 0.06, g, false);
    return g;
  };
  const lamp = (c = '#fff4d0') => T(c, {emissive: c, emissiveIntensity: 1.0});
  const bulbOn = lamp('#fff1a8'), bulbOff = T('#6a5a8a');

  // =====================================================================================================  STAGE
  const floorM = e.texMat(checker('#3d2f78', '#52409a', 12, '#c9a53a'), 8, 8);
  e.add(e.tbox(16, 0.2, 20, 2), floorM, 0, -0.1, 2, S, false);
  e.add(e.tbox(16, 0.2, 20, 2), T('#2a2050'), 0, 8.1, 2, S, false);                                  // ceiling
  e.add(e.tbox(0.3, 8, 20, 2), T('#2c2268'), -7.8, 4, 2, S, false); e.add(e.tbox(0.3, 8, 20, 2), T('#2c2268'), 7.8, 4, 2, S, false);
  const back = e.add(new THREE.PlaneGeometry(16, 8), e.toon({map: P.tex(sunburst())}), 0, 4, -6.3, S, false); void back;
  for (const x of [-7, 7]) e.add(e.tbox(1.0, 8, 0.4, 1), T('#1c1640'), x, 4, -6.2, S, false);
  // truss over the stage with spotlights and beams
  e.add(e.tbox(15, 0.2, 0.2, 1), M.metal, 0, 6.6, -1, S); e.add(e.tbox(15, 0.2, 0.2, 1), M.metal, 0, 6.6, -4.5, S); e.add(e.tbox(15, 0.2, 0.2, 1), M.metal, 0, 6.6, 3.5, S);
  for (const x of [-7, -3.5, 0, 3.5, 7]) e.add(e.tbox(0.2, 0.2, 8.2, 1), M.metal, x, 6.6, -0.5, S);
  const beams: THREE.Mesh[] = [], stageLamps: THREE.Mesh[] = [];
  const beamMat = new THREE.MeshBasicMaterial({color: '#fff6c8', transparent: true, opacity: 0.11, depthWrite: false, side: THREE.DoubleSide, fog: false});
  [[-4.5, 3], [-1.5, 3], [1.5, 3], [4.5, 3], [-3, -1], [3, -1]].forEach(([x, z], i) => {
    const l = e.add(new THREE.CylinderGeometry(0.16, 0.22, 0.4, 10), M.dark, x, 6.3, z, S); l.rotation.x = 0.2;
    stageLamps.push(e.add(new THREE.SphereGeometry(0.14, 10, 8), lamp('#fff8e0'), x, 6.1, z + 0.08, S, false));
    const b = e.add(new THREE.ConeGeometry(1.1, 6.1, 18, 1, true), beamMat, x, 3.0, z, S, false); b.userData.ndSkip = true; b.userData.x = x; b.userData.i = i; beams.push(b);
  });
  // curtains (fluted drapes, they sway)
  const drape = (() => { const [c, g] = P.canvas(256, 256); for (let x = 0; x < 256; x += 32) { const gr = g.createLinearGradient(x, 0, x + 32, 0); gr.addColorStop(0, '#1f7a76'); gr.addColorStop(0.5, '#34b0a8'); gr.addColorStop(1, '#1f7a76'); g.fillStyle = gr; g.fillRect(x, 0, 32, 256); } g.fillStyle = '#f2c23a'; g.fillRect(0, 0, 256, 10); return c; })();
  const drapeMat = e.toon({map: P.tex(drape, 1, 1), side: THREE.DoubleSide});
  const curtains: THREE.Mesh[] = [];
  for (const x of [-6.2, -5.4, 6.2, 5.4]) { const c = e.add(new THREE.PlaneGeometry(0.85, 7.4, 6, 12), drapeMat, x, 3.9, -6.0, S, false); c.userData.base = (c.geometry.attributes.position.array as Float32Array).slice(); curtains.push(c); }
  // the board: frame, 18 squares, centre panel, marquee bulbs, top sign
  const board = new THREE.Group(); board.position.set(...BOARD); S.add(board);
  const bw = COLS * SQW + 0.3, bh = ROWS * SQH + 0.3;
  e.add(e.tbox(bw, bh, 0.24, 1), T('#1c1640'), 0, 0, -0.05, board);
  e.add(e.tbox(bw + 0.2, 0.16, 0.34, 1), M.gold, 0, bh / 2 + 0.05, 0, board); e.add(e.tbox(bw + 0.2, 0.16, 0.34, 1), M.gold, 0, -bh / 2 - 0.05, 0, board);
  for (const s of [-1, 1]) e.add(e.tbox(0.16, bh + 0.3, 0.34, 1), M.gold, s * (bw / 2 + 0.05), 0, 0, board);
  e.add(new THREE.PlaneGeometry((COLS - 2) * SQW - 0.1, (ROWS - 2) * SQH - 0.1), e.toon({map: P.tex(P.sign('$$$', {w: 512, h: 600, bg: '#24185a', fg: '#ffd23a', sub: 'BIG BUCKS', glow: '#ffb84a', aged: false}))}), 0, 0, 0.08, board, false);
  const faces: THREE.Mesh[] = [], sqOn: THREE.Material[] = [], sqOff: THREE.Material[] = [], sqGroups: THREE.Group[] = [];
  for (let i = 0; i < 18; i++) {
    const wh = WHAMMIES.includes(i), spin = SQ_TXT[i][1] !== undefined;
    const tx = P.tex(P.sign(SQ_TXT[i][0], {w: 256, h: 226, bg: wh ? '#7a2fa8' : SQ_BG[i % 6], fg: wh ? '#ffe14d' : '#2a2030', sub: wh ? '!!' : SQ_TXT[i][1], border: wh ? '#ffe14d' : '#2a2030', glow: wh ? '#ff9af0' : undefined, aged: false}));
    sqOn.push(e.toon({map: tx, emissive: '#ffffff', emissiveMap: tx, emissiveIntensity: 0.9}));
    sqOff.push(e.toon({map: tx, color: '#8d8aa8'}));
    void spin;
    const g = new THREE.Group(); const [px, py] = sqPos(i); g.position.set(px - BOARD[0], py - BOARD[1], 0.06); board.add(g); sqGroups.push(g);
    e.add(e.tbox(SQW - 0.02, SQH - 0.02, 0.1, 1), T('#1c1640'), 0, 0, 0, g);
    faces.push(e.add(new THREE.PlaneGeometry(SQW - 0.1, SQH - 0.1), sqOff[i], 0, 0, 0.055, g, false));
  }
  const sqGreen = e.toon({map: P.tex(P.sign('$1000', {w: 256, h: 226, bg: '#2fd45a', fg: '#0e3a1c', sub: '+ SPIN', border: '#0e3a1c', aged: false})), emissive: '#2fd45a', emissiveIntensity: 0.7});
  const bulbs: THREE.Mesh[] = [], nb = 76, perim = 2 * ((bw + 0.2) + (bh + 0.2));
  for (let k = 0; k < nb; k++) {
    let d = (k / nb) * perim; const W2 = bw + 0.2, H2 = bh + 0.2; let x: number, y: number;
    if (d < W2) { x = -W2 / 2 + d; y = H2 / 2; } else if ((d -= W2) < H2) { x = W2 / 2; y = H2 / 2 - d; } else if ((d -= H2) < W2) { x = W2 / 2 - d; y = -H2 / 2; } else { d -= W2; x = -W2 / 2; y = -H2 / 2 + d; }
    bulbs.push(e.add(new THREE.SphereGeometry(0.05, 8, 6), bulbOff, x, y, 0.2, board, false));
  }
  const boardMarquee: THREE.Mesh[] = [];
  signBoard(board, 'PRESS YOUR LUCK', 0, bh / 2 + 0.62, 0.05, 3.7, 0.72, {bg: '#24185a', fg: '#ffd23a', glow: '#ffb84a', border: '#ffd23a', aged: false});
  for (const s of [-1, 1]) for (let k = 0; k < 4; k++) boardMarquee.push(e.add(new THREE.SphereGeometry(0.06, 8, 6), bulbOff, s * (1.95 + k * 0.01), bh / 2 + 0.3 + k * 0.17, 0.12, board, false));
  // a ledge on the top of the board (the Whammy sulks here at the end)
  e.add(e.tbox(0.9, 0.08, 0.5, 1), M.gold, LEDGE[0] - BOARD[0], LEDGE[1] - BOARD[1] - 0.08, 0.1, board);
  // floor edge footlights and a stage lip
  e.add(e.tbox(15, 0.25, 0.4, 1), T('#1c1640'), 0, 0.12, 4.6, S);
  // podiums (contestants 1-3), buzzers, host station
  const buzzers: THREE.Mesh[] = [];
  const podium = (x: number, z: number, col: string, n: string) => {
    const g = new THREE.Group(); g.position.set(x, 0, z + 0.4); S.add(g);
    e.add(e.tbox(0.9, 0.62, 0.5, 1), T(col), 0, 0.31, 0, g);
    e.add(e.tbox(0.96, 0.06, 0.56, 1), M.gold, 0, 0.64, 0, g);
    e.add(new THREE.PlaneGeometry(0.4, 0.3), e.toon({map: P.tex(P.sign(n, {w: 256, h: 192, bg: '#fff5d8', fg: '#2a2030', border: '#2a2030', aged: false})), emissive: '#fff5d8', emissiveIntensity: 0.2}), 0, 0.33, 0.255, g, false);
    const base = e.add(new THREE.CylinderGeometry(0.1, 0.12, 0.05, 16), M.dark, 0.24, 0.69, 0.04, g);
    buzzers.push(e.add(new THREE.CylinderGeometry(0.075, 0.075, 0.06, 16), T('#ffb020', {emissive: '#ff9a1a', emissiveIntensity: 0.5}), 0.24, 0.73, 0.04, g)); void base;
    return g;
  };
  podium(-1.7, 0.15, '#2f9ec4', '1'); podium(0, 0.4 - 0.25, '#f08a24', '2'); podium(1.7, 0.15, '#4fb86a', '3');
  // audience risers either side: three steps each, rails and bulbs
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++) {
    e.add(e.tbox(1.0, 0.45 * (k + 1), 9, 1), T(['#5a4aa8', '#6a58c0', '#7a68d0'][k]), s * (4.9 + k * 0.95), 0.225 * (k + 1), 1.5, S);
    e.add(e.tbox(0.06, 0.5, 9, 1), M.gold, s * (4.4 + k * 0.95), 0.45 * (k + 1) + 0.25, 1.5, S);
    for (let j = 0; j < 6; j++) { e.add(e.tbox(0.5, 0.35, 0.4, 1), T(k % 2 ? '#d98a2a' : '#4f9e4a'), s * (5.15 + k * 0.95), 0.45 * (k + 1) + 0.17, -1.8 + j * 1.5, S); }
  }
  // the hook's banner, hung from the truss: PREDICT THE BOARD / the stakes
  const banner = new THREE.Group(); banner.position.set(0, 2.55, 0.1); S.add(banner);
  e.wire([-0.65, 0.35, 0], [-0.65, 3.9, -0.1], 0, 0.012, M.dark, banner); e.wire([0.65, 0.35, 0], [0.65, 3.9, -0.1], 0, 0.012, M.dark, banner);
  signBoard(banner, 'PREDICT THE BOARD', 0, 0, 0, 1.6, 0.55, {bg: '#fff5d8', fg: '#2a2030', border: '#7a2fa8', sub: 'WIN $110,000?', aged: false});
  // the cash bank (a pile that the Whammy eats), a stack beside Larson that grows, falling sweat drops
  const pile = new THREE.Group(); pile.position.set(2.6, 0.5, -3.6); S.add(pile);
  const billTex = (() => { const [c, g] = P.canvas(256, 128); g.fillStyle = '#bfe0b0'; g.fillRect(0, 0, 256, 128); g.strokeStyle = '#2f6e4a'; g.lineWidth = 8; g.strokeRect(8, 8, 240, 112); g.fillStyle = '#2f6e4a'; g.beginPath(); g.arc(128, 64, 30, 0, 7); g.fill(); g.font = '48px "Lilita One"'; g.fillText('$', 20, 60); return c; })();
  const billM = e.toon({map: P.tex(billTex)});
  e.add(e.tbox(1.0, 0.5, 0.7, 1), T('#24324f'), 0, 0.25, 0, pile).position.y = -0.0;
  for (let i = 0; i < 9; i++) { const b = e.add(e.tbox(0.36, 0.08, 0.18, 1), [T('#bfe0b0'), T('#bfe0b0'), billM, T('#bfe0b0'), T('#bfe0b0'), T('#bfe0b0')], -0.3 + (i % 3) * 0.3, 0.55 + Math.floor(i / 3) * 0.09, -0.1 + (i % 2) * 0.2, pile); b.rotation.y = (i % 4) * 0.4; }
  signBoard(pile, 'BANK', 0, 0.3, 0.38, 0.8, 0.28, {bg: '#fff5d8', fg: '#2f6e4a', aged: false});
  const stack: THREE.Mesh[] = [];
  for (let i = 0; i < 26; i++) stack.push(e.add(e.tbox(0.34, 0.09, 0.2, 1), [T('#f4f1ea'), T('#f4f1ea'), billM, T('#f4f1ea'), T('#f4f1ea'), T('#f4f1ea')], 0.98 + Math.floor(i / 13) * 0.4, 0.05 + (i % 13) * 0.095, 0.62, S, false));
  const sweatM = T('#9fdcff', {emissive: '#4aa8e8', emissiveIntensity: 0.4});
  const sweat: THREE.Mesh[] = []; for (let i = 0; i < 6; i++) { const s = e.add(new THREE.SphereGeometry(0.05, 8, 6), sweatM, 0, -50, 0, S, false); s.scale.set(1, 1.5, 1); sweat.push(s); }
  // the Whammy: a round purple 3D creature (pops out of a square, later sulks on the board's ledge under a rain cloud)
  const whammy = new THREE.Group(); whammy.visible = false; S.add(whammy);
  const wb = e.add(new THREE.SphereGeometry(0.3, 18, 14), T('#8a4fd0'), 0, 0.3, 0, whammy); wb.scale.set(1, 1.05, 0.95);
  e.add(new THREE.SphereGeometry(0.2, 14, 10), T('#c9a8f0'), 0, 0.22, 0.17, whammy).scale.set(1, 1.1, 0.5);
  for (const s of [-1, 1]) {
    e.add(new THREE.ConeGeometry(0.075, 0.24, 10), T('#ffd23a'), s * 0.17, 0.62, 0, whammy).rotation.z = -s * 0.4;
    e.add(new THREE.SphereGeometry(0.095, 12, 10), T('#ffffff'), s * 0.11, 0.38, 0.25, whammy, false);
    e.add(new THREE.SphereGeometry(0.045, 8, 6), T('#1b1822'), s * 0.11, 0.35, 0.33, whammy, false);
    e.add(new THREE.BoxGeometry(0.15, 0.04, 0.03), T('#1b1822'), s * 0.11, 0.5, 0.28, whammy, false).rotation.z = s * 0.45;
    e.add(new THREE.CapsuleGeometry(0.045, 0.16, 4, 8), T('#8a4fd0'), s * 0.31, 0.2, 0.05, whammy).rotation.z = s * 0.7;
    e.add(new THREE.SphereGeometry(0.075, 10, 8), T('#ffd23a'), s * 0.14, 0.02, 0.12, whammy).scale.set(1.3, 0.7, 1.6);
  }
  const whammyMouth = e.add(new THREE.SphereGeometry(0.1, 12, 8), T('#2a1030'), 0, 0.2, 0.28, whammy, false); whammyMouth.scale.set(1.3, 0.5, 0.5);
  const whammyCloud = new THREE.Group(); whammyCloud.position.set(0, 0.95, 0); whammy.add(whammyCloud);
  for (const [x, y, r] of [[-0.14, 0, 0.13], [0.0, 0.05, 0.17], [0.15, 0, 0.13]]) e.add(new THREE.SphereGeometry(r, 12, 8), T('#a9b4d0'), x, y, 0, whammyCloud, false);
  for (let k = 0; k < 4; k++) { const d = e.add(new THREE.SphereGeometry(0.025, 6, 6), sweatM, -0.12 + k * 0.08, -0.12, 0.05, whammyCloud, false); d.scale.set(1, 1.6, 1); d.userData.k = k; }
  // notes + the one red ring
  const noteCols = ['#fff3c4', '#7fe0d0', '#ffb45a', '#b89cff', '#9be36a', '#ffe14d'];
  const notes: THREE.Group[] = [];
  for (let i = 0; i < 18; i++) { const n = note3D(e, T(noteCols[i % 6], {emissive: noteCols[i % 6], emissiveIntensity: 0.25})); n.visible = false; SC.add(n); notes.push(n); }
  const ring = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({color: ACCENT, depthTest: false, depthWrite: false, transparent: true, fog: false, side: THREE.DoubleSide}));
  ring.renderOrder = 50; ring.frustumCulled = false; ring.userData.ndSkip = true; ring.visible = false; SC.add(ring);

  // =====================================================================================================  HOME (Larson's living room)
  const H = new THREE.Group(); H.position.set(...HOME); SC.add(H);
  const paper = (() => { const [c, g] = P.canvas(256, 256); g.fillStyle = '#e8c9a0'; g.fillRect(0, 0, 256, 256); for (let x = 0; x < 256; x += 64) { g.fillStyle = '#d9a86e'; g.fillRect(x + 22, 0, 14, 256); g.fillStyle = '#c8452e'; g.beginPath(); g.arc(x + 29, 128, 6, 0, 7); g.fill(); } return c; })();
  const wall = e.texMat(paper, 3, 2), floor = e.texMat(P.planks(51), 3, 3);
  const bz = -3, wx0 = 0.4, wx1 = 2.9, wy0 = 0.9, wy1 = 2.5, HH = 3.2;
  e.add(e.tbox(8, 0.2, 10, 2), floor, 0, -0.1, 1.3, H, false);
  e.add(e.tbox(3.4 + wx0, HH, 0.2, 2), wall, (-3.4 + wx0) / 2, HH / 2, bz, H, false);
  e.add(e.tbox(3.4 - wx1, HH, 0.2, 2), wall, (3.4 + wx1) / 2, HH / 2, bz, H, false);
  e.add(e.tbox(wx1 - wx0, wy0, 0.2, 2), wall, (wx0 + wx1) / 2, wy0 / 2, bz, H, false);
  e.add(e.tbox(wx1 - wx0, HH - wy1, 0.2, 2), wall, (wx0 + wx1) / 2, (HH + wy1) / 2, bz, H, false);
  for (const s of [-1, 1]) e.add(e.tbox(0.2, HH, 10, 2), wall, s * 3.5, HH / 2, 1.3, H, false);
  e.add(e.tbox(7.4, 0.2, 10, 2), M.trim, 0, HH + 0.1, 1.3, H, false);
  e.add(e.tbox(wx1 - wx0 + 0.3, 0.12, 0.3, 1), M.trim, (wx0 + wx1) / 2, wy0 - 0.02, bz + 0.12, H);
  e.add(new THREE.BoxGeometry(0.07, wy1 - wy0, 0.07), M.trim, (wx0 + wx1) / 2, (wy0 + wy1) / 2, bz, H, false);
  e.add(new THREE.BoxGeometry(wx1 - wx0, 0.07, 0.07), M.trim, (wx0 + wx1) / 2, (wy0 + wy1) / 2, bz, H, false);
  e.add(e.tbox(7, 0.25, 0.1, 1), T('#6a4a2a'), 0, 0.12, bz + 0.15, H);                                // skirting
  // outside the window: night street, a lamp, a moon, the ICE CREAM truck
  const ground = e.add(new THREE.PlaneGeometry(60, 30), T('#2c3050'), 0, 0.01, -18, H, false); ground.rotation.x = -Math.PI / 2;
  e.add(e.tbox(60, 0.2, 2.2, 1), T('#6a6a86'), 0, 0.1, -4.4, H, false);                              // pavement
  e.add(new THREE.SphereGeometry(1.2, 20, 14), T('#fff6d8', {emissive: '#fff6d8', emissiveIntensity: 1}), 8, 14, -40, H, false);
  const truck = new THREE.Group(); truck.position.set(1.65, 0, -8.6); H.add(truck);
  e.add(e.tbox(3.4, 1.7, 1.7, 1), T('#f4f1ea'), 0.3, 1.2, 0, truck); e.add(e.tbox(1.2, 1.1, 1.64, 1), T('#4aa3e0'), -1.8, 0.95, 0, truck);
  e.add(e.tbox(0.06, 0.9, 1.0, 1), T('#9fdcff', {emissive: '#6fb8e0', emissiveIntensity: 0.4}), -2.42, 1.15, 0, truck, false);
  e.add(e.tbox(3.4, 0.2, 1.74, 1), T('#e0529c'), 0.3, 0.55, 0, truck);
  e.add(e.tbox(1.6, 0.9, 0.06, 1), T('#1c2a48', {emissive: '#ffd27a', emissiveIntensity: 0.5}), 0.9, 1.35, 0.86, truck, false);       // serving hatch, lit
  signBoard(truck, 'ICE CREAM', -0.5, 1.7, 0.9, 1.5, 0.5, {bg: '#e0529c', fg: '#fff5d8', border: '#fff5d8', glow: '#ffb8e0', aged: false});
  for (const dx of [-1.7, 1.5]) for (const dz of [-0.85, 0.85]) e.add(new THREE.CylinderGeometry(0.4, 0.4, 0.22, 16), T('#26222c'), dx, 0.4, dz, truck).rotation.x = Math.PI / 2;
  const cone = new THREE.Group(); cone.position.set(0.3, 2.45, 0); truck.add(cone);
  e.add(new THREE.ConeGeometry(0.28, 0.8, 12), T('#d9a050'), 0, 0.3, 0, cone).rotation.x = Math.PI; e.add(new THREE.SphereGeometry(0.34, 14, 10), T('#f8c8e0'), 0, 0.85, 0, cone); e.add(new THREE.SphereGeometry(0.2, 12, 8), T('#fff5d8'), 0, 1.15, 0, cone);
  const truckLamp = e.add(new THREE.SphereGeometry(0.14, 10, 8), lamp('#ffe28a'), 3.2, 3.0, -5.0, H, false);
  e.add(new THREE.CylinderGeometry(0.06, 0.09, 3.2, 8), M.dark, 3.2, 1.6, -5.0, H); e.add(new THREE.BoxGeometry(0.5, 0.06, 0.06), M.dark, 3.0, 3.2, -5.0, H, false);
  // furniture: TV on a stand with the VCR on top, tape shelf, sofa, rug, fan, clock, calendar, tapes on the floor
  const stand = e.add(e.tbox(1.3, 0.5, 0.8, 1), T('#6a4a2a'), -0.9, 0.25, -2.2, H);
  e.add(e.tbox(1.1, 0.8, 0.75, 1), T('#4a3a30'), -0.9, 0.9, -2.2, H); void stand;
  const tvMats = [0, 1, 2, 3].map((k) => e.toon({map: P.tex(screenTex(k)), emissive: '#ffffff', emissiveMap: P.tex(screenTex(k)), emissiveIntensity: 0.7}));
  const tvScreen = e.add(new THREE.PlaneGeometry(0.88, 0.62), tvMats[0], -0.9, 0.92, -1.82, H, false);
  const tvDot = e.add(new THREE.SphereGeometry(0.05, 8, 6), lamp('#fff8c0'), -0.9, 0.92, -1.8, H, false);       // the board's light on the TV
  for (const dx of [-0.25, 0.25]) e.add(new THREE.CylinderGeometry(0.02, 0.02, 0.5, 6), M.dark, -0.9 + dx, 1.5, -2.2, H, false).rotation.z = dx * 3;
  e.add(e.tbox(0.7, 0.14, 0.5, 1), T('#3a3844'), -0.9, 1.37, -2.2, H);                                       // VCR on top of the TV
  const counterMats = [lamp('#9bff9b'), T('#2a3a2a')];
  const counter = e.add(new THREE.BoxGeometry(0.16, 0.05, 0.02), counterMats[0], -0.65, 1.38, -1.94, H, false);
  const cassette = new THREE.Group(); cassette.position.set(-1.0, 1.38, -1.93); H.add(cassette);
  e.add(new THREE.BoxGeometry(0.28, 0.09, 0.05), T('#24202c'), 0, 0, 0, cassette);
  e.add(new THREE.PlaneGeometry(0.2, 0.06), e.toon({map: P.tex(P.sign('TAPE 1984', {w: 384, h: 112, bg: '#fff5d8', fg: '#2a2030', border: '#2a2030', aged: false}))}), 0, 0, 0.027, cassette, false);
  const reels: THREE.Object3D[] = [];
  for (const dx of [-0.07, 0.07]) { const r = new THREE.Group(); r.position.set(dx, 0.0, 0.03); cassette.add(r); e.add(new THREE.CylinderGeometry(0.02, 0.02, 0.01, 10), T('#f4f1ea'), 0, 0, 0, r, false).rotation.x = Math.PI / 2; e.add(new THREE.BoxGeometry(0.03, 0.004, 0.004), M.dark, 0, 0, 0.007, r, false); reels.push(r); }
  // a big loose cassette on the stand's side table (rewinding): two fat spinning reels
  const side = new THREE.Group(); side.position.set(-2.4, 0, -1.8); H.add(side);
  e.add(e.tbox(0.7, 0.7, 0.6, 1), T('#6a4a2a'), 0, 0.35, 0, side);
  const bigTape = new THREE.Group(); bigTape.position.set(0, 0.78, 0.0); side.add(bigTape);
  e.add(e.tbox(0.6, 0.1, 0.36, 1), T('#24202c'), 0, 0, 0, bigTape);
  e.add(new THREE.PlaneGeometry(0.44, 0.2), e.toon({map: P.tex(P.sign('TAPE 1984', {w: 384, h: 180, bg: '#fff5d8', fg: '#2a2030', border: '#2a2030', sub: 'PYL', aged: false}))}), 0, 0.055, 0.0, bigTape, false).rotation.x = -Math.PI / 2;
  for (const dx of [-0.16, 0.16]) { const r = new THREE.Group(); r.position.set(dx, 0.056, -0.12); bigTape.add(r); e.add(new THREE.CylinderGeometry(0.06, 0.06, 0.012, 14), T('#f4f1ea'), 0, 0, 0, r, false); e.add(new THREE.BoxGeometry(0.1, 0.014, 0.02), M.dark, 0, 0, 0, r, false); reels.push(r); }
  // shelf of tapes on the left wall
  e.add(e.tbox(0.5, 0.08, 3.0, 1), T('#6a4a2a'), -3.2, 1.5, -0.5, H); e.add(e.tbox(0.5, 0.08, 3.0, 1), T('#6a4a2a'), -3.2, 2.2, -0.5, H);
  const tr = P.rng(14); const tapeCols = ['#24202c', '#2f6fb8', '#d98a2a', '#4f9e4a', '#7a4fc2'];
  for (let r = 0; r < 2; r++) for (let i = 0; i < 12; i++) e.add(e.tbox(0.3, 0.2 + tr() * 0.05, 0.1, 1), T(tapeCols[(i + r) % 5]), -3.2, 1.64 + r * 0.7, -1.8 + i * 0.25, H);
  signBoard(H, 'TAPES', -3.35, 2.75, -0.5, 1.4, 0.4, {bg: '#fff5d8', fg: '#2a2030', aged: false}).rotation.y = Math.PI / 2;
  const sofa = new THREE.Group(); sofa.position.set(1.6, 0, 1.6); H.add(sofa);
  e.add(e.tbox(2.2, 0.5, 0.9, 1), T('#4aa3a0'), 0, 0.25, 0, sofa); e.add(e.tbox(2.2, 0.7, 0.25, 1), T('#3d8f8c'), 0, 0.7, 0.35, sofa);
  for (const s of [-1, 1]) e.add(e.tbox(0.25, 0.65, 0.9, 1), T('#3d8f8c'), s * 1.1, 0.45, 0, sofa);
  e.add(new THREE.CircleGeometry(1.4, 28), T('#c9763a'), -0.2, 0.02, 0.2, H, false).rotation.x = -Math.PI / 2;
  const fan = new THREE.Group(); fan.position.set(0, HH - 0.15, -0.5); H.add(fan);
  e.add(new THREE.CylinderGeometry(0.1, 0.1, 0.12, 10), M.dark, 0, 0, 0, fan); for (let k = 0; k < 4; k++) { const bl = e.add(new THREE.BoxGeometry(0.9, 0.02, 0.18), T('#8a6a4a'), 0.5, 0, 0, fan, false); bl.rotation.y = k * Math.PI / 2; bl.position.set(Math.cos(k * Math.PI / 2) * 0.5, 0, -Math.sin(k * Math.PI / 2) * 0.5); }
  const clock = new THREE.Group(); clock.position.set(-1.9, 2.4, bz + 0.12); H.add(clock);
  e.add(new THREE.CylinderGeometry(0.28, 0.28, 0.06, 20), T('#fdf6e4'), 0, 0, 0, clock).rotation.x = Math.PI / 2;
  const clockHand = new THREE.Group(); clockHand.position.set(0, 0, 0.05); clock.add(clockHand); e.add(new THREE.BoxGeometry(0.02, 0.22, 0.01), M.dark, 0, 0.1, 0, clockHand, false);
  const cal = (() => { const [c, g] = P.canvas(256, 300); g.fillStyle = '#fff5d8'; g.fillRect(0, 0, 256, 300); g.fillStyle = '#3d8f8c'; g.fillRect(0, 0, 256, 60); g.fillStyle = '#fff'; g.font = '44px "Lilita One"'; g.fillText('MONTHS', 40, 46); g.strokeStyle = '#2a2030'; g.lineWidth = 3; for (let r = 0; r < 5; r++) for (let k = 0; k < 7; k++) { g.strokeRect(10 + k * 34, 80 + r * 40, 34, 40); if ((r * 7 + k) % 3 === 0) { g.beginPath(); g.moveTo(14 + k * 34, 84 + r * 40); g.lineTo(40 + k * 34, 114 + r * 40); g.moveTo(40 + k * 34, 84 + r * 40); g.lineTo(14 + k * 34, 114 + r * 40); g.stroke(); } } return c; })();
  e.add(new THREE.PlaneGeometry(0.8, 0.94), e.toon({map: P.tex(cal)}), 2.6, 1.9, 0, H, false).position.set(-0.4, 2.1, bz + 0.12);
  e.add(e.tbox(0.5, 0.35, 0.5, 1), T('#e0529c'), 3.0, 0.18, 0.5, H);                                       // clutter: an ice cream tub crate and cones
  e.add(new THREE.ConeGeometry(0.1, 0.3, 10), T('#d9a050'), 2.9, 0.5, 0.5, H); e.add(new THREE.SphereGeometry(0.11, 10, 8), T('#f8c8e0'), 2.9, 0.72, 0.5, H);
  e.add(e.tbox(0.9, 0.5, 0.9, 1), T('#8a6a4a'), -2.6, 0.25, 2.4, H);
  const moths: THREE.Mesh[] = []; for (let i = 0; i < 4; i++) moths.push(e.add(new THREE.SphereGeometry(0.03, 6, 6), T('#f4ecd8'), 0, 0, 0, H, false));

  // =====================================================================================================  CONTROL ROOM
  const C = new THREE.Group(); C.position.set(...CTRL); SC.add(C);
  const cwall = e.texMat(P.plaster(61, 200, 80), 2, 2), cfloor = e.texMat(checker('#8a8aa4', '#a4a4bc', 10), 4, 4);
  e.add(e.tbox(10, 0.2, 12, 2), cfloor, 0, -0.1, 1, C, false);
  e.add(e.tbox(10, 0.3, 0.3, 1), T('#2a2030'), 0, 0.15, -4.0, C);
  e.add(e.tbox(9, 4.2, 0.3, 2), cwall, 0, 2.1, -4.3, C, false);
  for (const s of [-1, 1]) e.add(e.tbox(0.3, 4.2, 12, 2), cwall, s * 4.6, 2.1, 1, C, false);
  e.add(e.tbox(9.5, 0.3, 12, 2), T('#d8d8e8'), 0, 4.3, 1, C, false);
  for (const x of [-2, 0, 2]) e.add(e.tbox(1.2, 0.08, 1.6, 1), lamp('#fff8e8'), x, 4.12, 0, C, false);
  const monMats = [0, 1, 2, 3].map((k) => e.toon({map: P.tex(screenTex(k + 1)), emissive: '#ffffff', emissiveMap: P.tex(screenTex(k + 1)), emissiveIntensity: 0.75}));
  const monitors: THREE.Mesh[] = [];
  for (let r = 0; r < 3; r++) for (let c = 0; c < 5; c++) {
    e.add(e.tbox(1.3, 0.95, 0.35, 1), T('#2a2a38'), -3.2 + c * 1.6, 1.0 + r * 1.1, -3.95, C);
    monitors.push(e.add(new THREE.PlaneGeometry(1.1, 0.75), monMats[(r + c) % 4], -3.2 + c * 1.6, 1.0 + r * 1.1, -3.76, C, false));
  }
  signBoard(C, 'STUDIO CONTROL', 0, 4.0, -4.1, 3.4, 0.45, {bg: '#24324f', fg: '#ffe9a8', border: '#ffe9a8', aged: false});
  const ctrlLamp = e.add(new THREE.SphereGeometry(0.16, 12, 8), lamp('#ffb020'), 3.6, 3.6, -4.0, C, false);
  signBoard(C, 'ON AIR', 3.6, 3.2, -4.0, 1.0, 0.35, {bg: '#2a2030', fg: '#ffb020', glow: '#ffb020', aged: false});
  // console desk with the rulebook and clipboards
  e.add(e.tbox(4.2, 0.1, 1.0, 1), T('#6a4a2a'), 0, 0.78, -0.9, C);
  e.add(e.tbox(4.0, 0.74, 0.9, 1), T('#4a3a5a'), 0, 0.37, -0.9, C);
  const book = new THREE.Group(); book.position.set(-1.2, 0.9, -0.85); book.rotation.y = 0.25; C.add(book);
  e.add(e.tbox(0.55, 0.14, 0.4, 1), T('#2f6fb8'), 0, 0, 0, book); e.add(new THREE.PlaneGeometry(0.4, 0.14), e.toon({map: P.tex(P.sign('RULEBOOK', {w: 400, h: 140, bg: '#fff5d8', fg: '#2f6fb8', border: '#2f6fb8', aged: false}))}), 0, 0.075, 0, book, false).rotation.x = -Math.PI / 2;
  for (const [x, z, ry] of [[0.2, -0.7, 0.3], [1.5, -1.0, -0.2]] as [number, number, number][]) { const cl = e.add(e.tbox(0.34, 0.03, 0.46, 1), T('#8a6a4a'), x, 0.85, z, C); cl.rotation.y = ry; const pg = e.add(e.tbox(0.3, 0.015, 0.4, 1), T('#fffdf4'), x, 0.875, z, C, false); pg.rotation.y = ry; }
  const jog = new THREE.Group(); jog.position.set(0.9, 0.86, -0.7); C.add(jog); e.add(new THREE.CylinderGeometry(0.18, 0.2, 0.08, 20), T('#d98a2a'), 0, 0, 0, jog); e.add(new THREE.BoxGeometry(0.2, 0.05, 0.04), M.dark, 0, 0.05, 0, jog, false);
  for (let i = 0; i < 12; i++) e.add(new THREE.CylinderGeometry(0.03, 0.03, 0.02, 8), lamp(['#9bff9b', '#ffe14d', '#9fdcff'][i % 3]), 1.7 + (i % 6) * 0.1, 0.84, -0.5 - Math.floor(i / 6) * 0.12, C, false);
  const clip = new THREE.Group(); clip.visible = true; clip.position.set(-2.4, 0.9, -0.4); C.add(clip);
  e.add(e.tbox(0.3, 0.03, 0.42, 1), T('#8a6a4a'), 0, 0, 0, clip); e.add(e.tbox(0.26, 0.015, 0.36, 1), T('#fffdf4'), 0, 0.02, 0, clip, false);
  // the big tape deck on the left (two reels)
  const deck = new THREE.Group(); deck.position.set(-3.4, 0, -2.6); C.add(deck);
  e.add(e.tbox(1.7, 1.9, 0.9, 1), T('#6a6a80'), 0, 0.95, 0, deck); e.add(e.tbox(1.5, 0.9, 0.06, 1), T('#2a2a38'), 0, 1.25, 0.46, deck);
  const ctrlReels: THREE.Object3D[] = [];
  for (const dx of [-0.38, 0.38]) { const r = new THREE.Group(); r.position.set(dx, 1.25, 0.52); deck.add(r); e.add(new THREE.CylinderGeometry(0.3, 0.3, 0.04, 20), T('#d8d8e8'), 0, 0, 0, r).rotation.x = Math.PI / 2; for (let k = 0; k < 3; k++) { const sp = e.add(new THREE.BoxGeometry(0.5, 0.05, 0.03), M.dark, 0, 0, 0.025, r, false); sp.rotation.z = k * Math.PI / 3; } ctrlReels.push(r); }
  e.add(new THREE.CylinderGeometry(0.02, 0.02, 0.5, 6), T('#2a2a38'), 0, 0.9, 0.5, deck, false).rotation.z = Math.PI / 2;
  signBoard(deck, 'TAPE 1984', 0, 2.15, 0.46, 1.2, 0.3, {bg: '#fff5d8', fg: '#2a2030', aged: false});
  const rack = e.add(e.tbox(0.7, 1.6, 0.6, 1), T('#4a3a5a'), 3.9, 0.8, -2.8, C); void rack;
  for (let i = 0; i < 6; i++) e.add(e.tbox(0.5, 0.18, 0.04, 1), T(tapeCols[i % 5]), 3.9, 0.3 + i * 0.22, -2.48, C);
  e.add(new THREE.CircleGeometry(0.4, 24), T('#fdf6e4'), -4.4, 3.2, -1, C, false).rotation.y = Math.PI / 2;

  // =====================================================================================================  JUKEBOX LOUNGE (the "song" analogy)
  const J = new THREE.Group(); J.position.set(...JUKE); SC.add(J);
  e.add(e.tbox(9, 0.2, 9, 2), e.texMat(checker('#f4f1ea', '#2a2030', 8), 3, 3), 0, -0.1, 0, J, false);
  e.add(e.tbox(9, 3.6, 0.3, 2), e.texMat(stripes('#2f9ec4', '#fff5d8', 12), 3, 1), 0, 1.8, -3.5, J, false);
  for (const s of [-1, 1]) e.add(e.tbox(0.3, 3.6, 9, 2), e.texMat(stripes('#e0529c', '#fff5d8', 12), 3, 1), s * 4.5, 1.8, 0, J, false);
  e.add(e.tbox(9.4, 0.3, 9.4, 2), T('#e8e0f0'), 0, 3.75, 0, J, false);
  const jb = new THREE.Group(); jb.position.set(0.9, 0, -2.7); J.add(jb);
  e.add(e.tbox(1.5, 2.0, 0.8, 1), T('#e0529c'), 0, 1.0, 0, jb);
  const arch = e.add(new THREE.CylinderGeometry(0.75, 0.75, 0.8, 24, 1, false, 0, Math.PI), T('#e0529c'), 0, 2.0, 0, jb); arch.rotation.x = Math.PI / 2; arch.rotation.z = -Math.PI / 2; arch.rotation.y = 0; arch.rotation.set(Math.PI / 2, Math.PI / 2, 0);
  e.add(new THREE.PlaneGeometry(1.1, 1.0), e.toon({map: P.tex(P.sign('HITS', {w: 400, h: 360, bg: '#24185a', fg: '#ffd23a', sub: 'PLAY ME', glow: '#ffb84a', aged: false}))}), 0, 1.35, 0.41, jb, false);
  const jukeBulbs: THREE.Mesh[] = [];
  for (let k = 0; k < 14; k++) { const a = Math.PI * (k / 13); jukeBulbs.push(e.add(new THREE.SphereGeometry(0.06, 8, 6), bulbOff, Math.cos(a) * 0.82, 2.0 + Math.sin(a) * 0.82, 0.42, jb, false)); }
  for (let k = 0; k < 6; k++) jukeBulbs.push(e.add(new THREE.SphereGeometry(0.06, 8, 6), bulbOff, -0.62, 0.3 + k * 0.28, 0.42, jb, false));
  for (let k = 0; k < 6; k++) jukeBulbs.push(e.add(new THREE.SphereGeometry(0.06, 8, 6), bulbOff, 0.62, 0.3 + k * 0.28, 0.42, jb, false));
  const vinyl = new THREE.Group(); vinyl.position.set(-1.8, 0.95, -2.4); J.add(vinyl);
  e.add(e.tbox(1.0, 0.5, 0.8, 1), T('#6a4a2a'), 0, -0.45, 0, vinyl);
  e.add(new THREE.CylinderGeometry(0.4, 0.4, 0.03, 28), T('#1b1822'), 0, 0.02, 0, vinyl); e.add(new THREE.CylinderGeometry(0.14, 0.14, 0.04, 20), T('#f2c23a'), 0, 0.03, 0, vinyl); e.add(new THREE.BoxGeometry(0.5, 0.02, 0.03), T('#6a6a86'), 0.15, 0.06, 0.1, vinyl, false);
  signBoard(J, 'HUM ALONG', -1.5, 2.8, -3.3, 1.6, 0.45, {bg: '#fff5d8', fg: '#7a2fa8', border: '#7a2fa8', aged: false});
  e.add(e.tbox(2.4, 0.5, 0.9, 1), T('#2f9ec4'), 3.0, 0.25, 1.2, J); e.add(e.tbox(2.4, 0.9, 0.2, 1), T('#2a8bb0'), 3.0, 0.8, 1.6, J);

  // =====================================================================================================  THE CHAMBER (behind the board): five loops
  const K = new THREE.Group(); K.position.set(0, 0, CHAMBER_Z); SC.add(K);
  const kwall = e.texMat(P.plaster(71, 230, 40), 2, 2);
  e.add(e.tbox(12, 0.2, 14, 2), e.texMat(checker('#1c2a48', '#24386a', 14, '#3a5aa8'), 6, 6), 0, -0.1, 0, K, false);
  e.add(e.tbox(12, 8, 0.3, 2), kwall, 0, 4, -6, K, false); e.add(e.tbox(12, 0.3, 14, 2), kwall, 0, 7.9, 0, K, false);
  for (const s of [-1, 1]) e.add(e.tbox(0.3, 8, 14, 2), kwall, s * 5.8, 4, 0, K, false);
  const pegs: THREE.Mesh[] = [], pegPos: THREE.Vector3[] = [];
  const pegMat = T('#fff1a8', {emissive: '#ffd23a', emissiveIntensity: 0.8});
  for (let i = 0; i < 18; i++) { const [c, r] = ringCell(i); const p = new THREE.Vector3((c - 2) * 1.3, 3.6 + (2.5 - r) * 1.0, -5.4); pegPos.push(p); pegs.push(e.add(new THREE.SphereGeometry(0.17, 12, 10), pegMat, p.x, p.y, p.z, K, false)); }
  e.add(e.tbox(7.6, 7.2, 0.12, 1), T('#1c1640'), 0, 3.6, -5.8, K);
  const loopCols = ['#7fe0d0', '#9be36a', '#ffe14d', '#b89cff', '#ffa94a'];
  const orders = [[0, 3, 6, 9, 12, 15], [1, 4, 8, 11, 14, 17, 2], [0, 5, 10, 15, 3, 8, 13], [2, 6, 10, 14, 17, 12, 7], [4, 9, 13, 16, 12, 6, 1, 0]];
  const loops: THREE.Mesh[] = [], loopCurves: THREE.CatmullRomCurve3[] = [], beads: THREE.Mesh[] = [];
  orders.forEach((ord, k) => {
    const pts = ord.map((i) => pegPos[i].clone().add(new THREE.Vector3(0, 0, 0.25 + k * 0.28)));
    const curve = new THREE.CatmullRomCurve3(pts, true, 'catmullrom', 0.5); loopCurves.push(curve);
    const m = e.add(new THREE.TubeGeometry(curve, 90, 0.055, 6, true), T(loopCols[k], {emissive: loopCols[k], emissiveIntensity: 0.5}), 0, 0, 0, K, false); m.visible = false; loops.push(m);
    const bd = e.add(new THREE.SphereGeometry(0.19, 12, 10), T('#ffffff', {emissive: '#ffffff', emissiveIntensity: 0.9}), 0, 0, 0, K, false); bd.visible = false; beads.push(bd);
  });
  const gears: THREE.Object3D[] = [];
  for (const [x, y, z, r, col] of [[-4.6, 1.6, -4.0, 0.9, '#d98a2a'], [-3.2, 0.9, -4.3, 0.55, '#7a4fc2'], [4.5, 2.2, -4.2, 1.1, '#2f9ec4'], [3.3, 1.0, -4.5, 0.6, '#4fb86a'], [-4.9, 5.6, -4.5, 0.7, '#e0529c']] as [number, number, number, number, string][]) {
    const g = new THREE.Group(); g.position.set(x, y, z); K.add(g); e.add(new THREE.CylinderGeometry(r, r, 0.25, 16), T(col), 0, 0, 0, g).rotation.x = Math.PI / 2;
    for (let k = 0; k < 10; k++) { const a = (k / 10) * 6.2832; const t = e.add(new THREE.BoxGeometry(r * 0.28, r * 0.28, 0.25), T(col), Math.cos(a) * r, Math.sin(a) * r, 0, g, false); t.rotation.z = a; }
    gears.push(g);
  }
  signBoard(K, 'JUST 5 LOOPS', 0, 7.1, -5.6, 3.0, 0.6, {bg: '#24185a', fg: '#ffd23a', border: '#ffd23a', glow: '#ffb84a', aged: false});
  for (let i = 0; i < 5; i++) e.wire([-5.5, 6.2, -5.0 + i * 0.4], [5.5, 6.0 - i * 0.1, -5.0 + i * 0.4], 0.8, 0.04, T(loopCols[i]), K);
  e.add(e.tbox(1.2, 1.6, 1.2, 1), T('#2a2a38'), 4.6, 0.8, 1.5, K); e.add(e.tbox(1.0, 1.0, 1.0, 1), T('#8a6a4a'), -4.5, 0.5, 2.0, K);

  void signTex;
  return {faces, sqOn, sqOff, sqGreen, sqGroups, bulbs, bulbOn, bulbOff, beams, curtains, buzzers, banner, whammy, whammyMouth, whammyCloud, pile, stack, sweat, notes, ring,
    boardMarquee, stageLamps, tvScreen, tvMats, reels, counter, counterMats, cassette, fan, clockHand, truckLamp, moths, tvDot, cone, monitors, monMats, ctrlReels, jog, clip, ctrlLamp,
    jukeBulbs, vinyl, loops, loopCurves, beads, gears, pegs, groups: {stage: S, home: H, ctrl: C, juke: J, chamber: K}};
}

function note3D(e: ToonEngine, mat: THREE.Material) {
  const g = new THREE.Group();
  const head = e.add(new THREE.SphereGeometry(0.09, 14, 10), mat, 0, 0, 0, g, false); head.scale.set(1.3, 0.92, 0.7); head.rotation.z = 0.45;
  e.add(new THREE.CylinderGeometry(0.02, 0.02, 0.34, 8), mat, 0.1, 0.17, 0, g, false);
  const flag = e.add(new THREE.BoxGeometry(0.15, 0.055, 0.035), mat, 0.16, 0.29, 0, g, false); flag.rotation.z = -0.75;
  return g;
}
