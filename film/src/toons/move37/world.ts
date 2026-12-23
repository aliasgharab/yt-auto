// World for "move37": a Seoul tournament hall (stage light), a quiet backstage corridor (interior), the simulation
// void with shelves of Go boards (night), and a hillside road with a famous highway and back streets (golden).
// Each set lives in its own corner of the scene; the story's camera flies between them.
import * as THREE from 'three';
import {ToonEngine} from '../../toon/engine';
import * as P from '../../toon/paint';
import {V3} from '../../toon/motion';

export const ACCENT = '#FF2A2A';
/** Go board: surface height, grid spacing, plane size */
export const BY = 0.76, SP = 1.5 / 18, GS = 1.62, SEG = 48;
export const bpos = (i: number, j: number): [number, number] => [(i - 9) * SP, (j - 9) * SP];
/** the black stone (move 37): fifth line from the right edge, far from the fight */
export const BLACK = {i: 14, j: 4};
export const CORR: V3 = [-40, 0, 0];
export const SIMC: V3 = [0, -60, 0];
export const ROADC: V3 = [50, 0, 0];
export const LANE_X = 52;                       // the back street's x on the road set

export type Stone = {i: number; j: number; c: 0 | 1; mesh: THREE.Mesh};
export type World = {
  boardGeo: THREE.PlaneGeometry; boardBase: Float32Array; stones: Stone[]; black: THREE.Group; blackStone: THREE.Mesh; tag: THREE.Group;
  glow: THREE.Mesh; threads: THREE.Mesh[]; odds: THREE.Group; white: THREE.Mesh; pens: THREE.Mesh[]; hat: THREE.Group;
  coffee: THREE.Mesh[]; puffs: THREE.Mesh[]; cams: THREE.Group[]; flash: THREE.Mesh[]; clock: {sec: THREE.Object3D; min: THREE.Object3D; hour: THREE.Object3D};
  panels: THREE.Group[]; curtains: THREE.Mesh[]; chair: THREE.Group; monitor: THREE.Mesh; swirl: THREE.Mesh[]; score: THREE.Mesh[]; cat: THREE.Group;
  // corridor
  fan: THREE.Object3D; vend: THREE.MeshToonMaterial; vendGlow: THREE.Mesh; plant: THREE.Group;
  // simulation
  sboards: {stones: THREE.Mesh[]; panel: THREE.Mesh}[]; simBlack: THREE.Mesh; ring: THREE.Mesh; simScreen: THREE.Group; simHero: THREE.Group;
  // road
  cars: THREE.Group[]; taxi: THREE.Group; laundry: THREE.Mesh[]; birds: THREE.Group[]; honks: THREE.Mesh[]; tally: THREE.Group; tallyA: THREE.Material; tallyB: THREE.Material; tallyFace: THREE.Mesh;
};

export function buildWorld(e: ToonEngine): World {
  const T = (c: string, extra: THREE.MeshToonMaterialParameters = {}) => e.toon({color: c, ...extra});
  const S = e.scene;
  const M = {
    wood: e.texMat(P.planks(9), 1, 1), brick: e.texMat(P.brick(1), 1, 1), brick2: e.texMat(P.brick(2, 28, 40, 58), 1, 1), brick3: e.texMat(P.brick(3, 18, 30, 52), 1, 1),
    plaster: e.texMat(P.plaster(4, 38, 84), 1, 1), plaster2: e.texMat(P.plaster(5, 12, 82), 1, 1), plaster3: e.texMat(P.plaster(6, 190, 80), 1, 1),
    road: e.texMat(P.asphalt(8), 30, 3), walk: e.texMat(P.sidewalk(7), 1, 1), roof: e.texMat(P.shingles(10), 2, 2),
    trim: T('#f4ecd8'), dark: T('#2f2c38'), metal: T('#9fb7c2'), glass: T('#2c3c5c'), glassLit: T('#ffd79a', {emissive: '#b8741c', emissiveIntensity: 0.6}),
    velvet: T('#7a2e58'), floor: e.texMat(P.planks(12), 6, 6, '#ffffff'),
  };
  const signTex = (text: string, o: Parameters<typeof P.sign>[1]) => e.toon({map: P.tex(P.sign(text, o)), side: THREE.DoubleSide});
  const signBoard = (parent: THREE.Object3D, text: string, x: number, y: number, z: number, w: number, h: number, o: Parameters<typeof P.sign>[1] = {}) => {
    const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g);
    e.add(e.tbox(w + 0.12, h + 0.12, 0.1, 1), M.dark, 0, 0, 0, g);
    e.add(new THREE.PlaneGeometry(w, h), e.toon({map: P.tex(P.sign(text, {w: Math.round(512 * w / h * 0.5) * 2 || 512, h: 256, ...o}))}), 0, 0, 0.06, g, false);
    return g;
  };
  const rnd = P.rng(37);

  // ====================================================================== HALL ======================================================================
  const floor = e.add(new THREE.PlaneGeometry(30, 22), M.floor, 2.5, 0, 0, S, false); floor.rotation.x = -Math.PI / 2;
  const wall = (w: number, h: number, x: number, y: number, z: number, ry: number, m: THREE.Material) => { const p = e.add(new THREE.PlaneGeometry(w, h), m, x, y, z, S, false); p.rotation.y = ry; return p; };
  const hallWall = T('#6a5a8c', {side: THREE.DoubleSide});
  wall(15, 8, 2.5, 4, -8, 0, T('#2a2448')); wall(16, 8, -5, 4, 0, Math.PI / 2, hallWall); wall(16, 8, 9.8, 4, 0, -Math.PI / 2, hallWall); wall(15, 8, 2.5, 4, 8.5, Math.PI, hallWall);
  const ceil = e.add(new THREE.PlaneGeometry(15, 17), T('#24203e', {side: THREE.DoubleSide}), 2.5, 7.8, 0, S, false); ceil.rotation.x = Math.PI / 2;
  for (const x of [-4.9, 9.7]) e.add(e.tbox(0.15, 0.3, 17, 1), M.trim, x, 0.15, 0, S, false);           // skirting
  for (let k = 0; k < 6; k++) e.add(e.tbox(0.3, 0.3, 17, 1), M.dark, -4 + k * 2.8, 7.6, 0, S, false);       // ceiling beams
  // the black screen with the big clock
  e.add(e.tbox(13, 5.6, 0.2, 1), M.dark, 2.5, 3.6, -7.85, S);
  e.add(new THREE.PlaneGeometry(12.4, 5.0), T('#0b0d18', {emissive: '#141a38', emissiveIntensity: 0.6}), 2.5, 3.6, -7.72, S, false);
  const clk = new THREE.Group(); clk.position.set(2.5, 3.7, -7.6); S.add(clk);
  const [cc, cg] = P.canvas(512, 512);
  cg.fillStyle = '#f6f1e4'; cg.beginPath(); cg.arc(256, 256, 250, 0, 7); cg.fill(); cg.lineWidth = 14; cg.strokeStyle = '#2a2030'; cg.stroke();
  for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6; cg.lineWidth = k % 3 ? 8 : 16; cg.beginPath(); cg.moveTo(256 + Math.sin(a) * 200, 256 - Math.cos(a) * 200); cg.lineTo(256 + Math.sin(a) * 232, 256 - Math.cos(a) * 232); cg.stroke(); }
  e.add(new THREE.CircleGeometry(1.3, 40), e.toon({map: P.tex(cc)}), 0, 0, 0.05, clk, false);
  e.add(new THREE.CylinderGeometry(1.36, 1.36, 0.14, 40), M.dark, 0, 0, -0.03, clk).rotation.x = Math.PI / 2;
  const hand = (len: number, w: number, col: string) => { const g = new THREE.Group(); g.position.z = 0.1; clk.add(g); e.add(new THREE.BoxGeometry(w, len, 0.04), T(col), 0, len / 2 - 0.1, 0, g, false); return g; };
  const clock = {hour: hand(0.7, 0.1, '#2a2030'), min: hand(1.0, 0.07, '#2a2030'), sec: hand(1.1, 0.035, '#3a6fd0')};
  // banner GAME TWO hangs over the board
  const banner = signBoard(S, 'GAME TWO', 0, 5.0, -2.2, 4.4, 1.0, {bg: '#1e2c66', fg: '#ffe9a8', border: '#ffe9a8', glow: '#ffb84a', aged: false});
  e.wire([-2, 5.6, -2.2], [-2, 7.8, -2.2], 0, 0.02, M.dark); e.wire([2, 5.6, -2.2], [2, 7.8, -2.2], 0, 0.02, M.dark); void banner;
  // the table, board, bowls, chairs
  e.add(e.tbox(4.6, 0.62, 1.5, 2), M.wood, 0, 0.31, 0, S);
  e.add(e.tbox(4.8, 0.06, 1.7, 2), T('#4a2f22'), 0, 0.64, 0, S);
  e.add(e.tbox(1.74, 0.12, 1.74, 2), T('#b88a48'), 0, 0.73, 0, S);
  const [bc, bg] = P.canvas(1024, 1024);
  bg.fillStyle = '#e0b060'; bg.fillRect(0, 0, 1024, 1024);
  const m0 = 1024 * (0.06 / GS), g0 = 1024 - 2 * m0;
  bg.strokeStyle = '#2a1f18'; bg.lineWidth = 4;
  for (let k = 0; k < 19; k++) { const p = m0 + (g0 * k) / 18; bg.beginPath(); bg.moveTo(m0, p); bg.lineTo(m0 + g0, p); bg.stroke(); bg.beginPath(); bg.moveTo(p, m0); bg.lineTo(p, m0 + g0); bg.stroke(); }
  bg.fillStyle = '#2a1f18'; for (const a of [3, 9, 15]) for (const b of [3, 9, 15]) { bg.beginPath(); bg.arc(m0 + (g0 * a) / 18, m0 + (g0 * b) / 18, 9, 0, 7); bg.fill(); }
  const boardGeo = new THREE.PlaneGeometry(GS, GS, SEG, SEG); boardGeo.rotateX(-Math.PI / 2);
  const boardBase = (boardGeo.attributes.position.array as Float32Array).slice();
  e.add(boardGeo, e.toon({map: P.tex(bc)}), 0, BY, 0, S, false);
  const stoneGeo = new THREE.SphereGeometry(0.036, 14, 10);
  const stoneMat = [T('#26242c'), T('#f4f1ea')];
  const mkStone = (c: 0 | 1, parent: THREE.Object3D = S) => { const m = e.add(stoneGeo, stoneMat[c], 0, 0, 0, parent); m.scale.set(1, 0.5, 1); return m; };
  const stones: Stone[] = [];
  const taken = new Set<string>([`${BLACK.i},${BLACK.j}`]);
  for (let k = 0; k < 34; k++) {
    let i = 0, j = 0, tries = 0;
    do { i = Math.max(1, Math.min(17, Math.round(8 + (rnd() - 0.5) * 9))); j = Math.max(1, Math.min(17, Math.round(12 + (rnd() - 0.5) * 8))); tries++; } while (taken.has(`${i},${j}`) && tries < 30);
    taken.add(`${i},${j}`);
    if (Math.abs(i - BLACK.i) < 3 && Math.abs(j - BLACK.j) < 3) continue;
    stones.push({i, j, c: (k % 2) as 0 | 1, mesh: mkStone((k % 2) as 0 | 1)});
  }
  // the black stone (move 37) with its tag
  const black = new THREE.Group(); S.add(black);
  const blackStone = mkStone(0, black);
  const tag = new THREE.Group(); tag.position.set(0.05, 0.3, 0.02); black.add(tag);
  e.add(new THREE.CylinderGeometry(0.008, 0.008, 0.3, 6), M.dark, -0.2, -0.13, 0, tag, false);
  e.add(e.tbox(0.54, 0.26, 0.03, 1), M.dark, 0, 0.1, -0.02, tag);
  e.add(new THREE.PlaneGeometry(0.5, 0.22), e.toon({map: P.tex(P.sign('MOVE 37', {w: 640, h: 280, bg: '#fff3c4', fg: '#2a2030', border: '#2a2030', aged: false})), side: THREE.DoubleSide}), 0, 0.1, 0.002, tag, false);
  const glow = new THREE.Mesh(new THREE.SphereGeometry(0.16, 20, 14), new THREE.MeshBasicMaterial({color: '#ff4a3a', transparent: true, opacity: 0, depthWrite: false, fog: false}));
  glow.userData.ndSkip = true; glow.visible = false; S.add(glow);
  const white = mkStone(1); white.visible = false;
  const threads: THREE.Mesh[] = [];
  for (let k = 0; k < 7; k++) { const t = e.add(new THREE.CylinderGeometry(0.008, 0.008, 1, 6), T('#fff0a0', {emissive: '#ffd23a', emissiveIntensity: 1}), 0, -50, 0, S, false); t.visible = false; threads.push(t); }
  const odds = new THREE.Group(); odds.visible = false; S.add(odds);
  e.add(e.tbox(0.74, 0.3, 0.04, 1), M.dark, 0, 0, -0.03, odds);
  e.add(new THREE.PlaneGeometry(0.7, 0.26), e.toon({map: P.tex(P.sign('1 IN 10,000', {w: 840, h: 300, bg: '#0e1a3a', fg: '#9fe8ff', border: '#9fe8ff', glow: '#4fd0ff', aged: false})), emissive: '#2a6a9a', emissiveIntensity: 0.4}), 0, 0, 0, odds, false);
  for (const [x, z] of [[1.25, 0.95], [-1.1, -0.95]]) { const b = e.add(new THREE.SphereGeometry(0.2, 16, 10, 0, 7, 0, Math.PI / 2), T('#3a2a22'), x, 0.68, z, S); b.scale.y = 0.7; b.rotation.x = Math.PI; b.position.y = 0.82;
    for (let k = 0; k < 9; k++) mkStone(x > 0 ? 0 : 1).position.set(x + (rnd() - 0.5) * 0.2, 0.66, z + (rnd() - 0.5) * 0.2); }
  // two chairs with tall backs (Lee on the left, the machine's side on the right)
  const mkChair = (x: number) => { const g = new THREE.Group(); g.position.set(x, 0, -0.05); S.add(g);
    e.add(e.tbox(0.7, 0.9, 0.12, 1), T('#3a2f5a'), x < 0 ? -0.55 : 0.55, 1.07, -0.6, g); e.add(e.tbox(0.12, 0.5, 0.7, 1), T('#3a2f5a'), x < 0 ? -0.5 : 0.5, 0.9, -0.2, g);
    e.add(e.tbox(0.9, 0.08, 0.8, 1), T('#4a3f6a'), 0, 0.66, 0.0, g); return g; };
  const chair = mkChair(-1.55); mkChair(1.55);
  // the commentary desk: mics, a monitor with the board image, keyboard, mugs; pens fall on line 1
  const desk = new THREE.Group(); desk.position.set(6.2, 0, -2.0); S.add(desk);
  e.add(e.tbox(3.6, 0.85, 1.1, 2), M.wood, 0, 0.425, 0, desk); e.add(e.tbox(3.8, 0.08, 1.3, 2), T('#4a2f22'), 0, 0.88, 0, desk);
  e.add(e.tbox(3.7, 0.5, 0.06, 1), T('#e8e1d0'), 0, 0.5, 0.58, desk);
  const monitor = e.add(new THREE.PlaneGeometry(0.9, 0.6), e.toon({map: P.tex(bc), emissive: '#cccccc', emissiveMap: P.tex(bc), emissiveIntensity: 0.25}), 0.0, 1.55, 0.3, desk, false);
  e.add(e.tbox(1.0, 0.7, 0.06, 1), M.dark, 0.0, 1.55, 0.25, desk); e.add(new THREE.CylinderGeometry(0.05, 0.08, 0.5, 8), M.dark, 0, 1.15, 0.25, desk);
  e.add(e.tbox(0.7, 0.03, 0.22, 1), T('#3a3848'), -0.9, 0.93, 0.35, desk);
  for (const x of [-1.2, 1.2]) { e.add(new THREE.CylinderGeometry(0.02, 0.02, 0.35, 8), M.dark, x, 1.08, 0.3, desk); e.add(new THREE.SphereGeometry(0.06, 10, 8), T('#222'), x, 1.28, 0.3, desk); }
  const pens: THREE.Mesh[] = [];
  for (let k = 0; k < 3; k++) pens.push(e.add(new THREE.CylinderGeometry(0.012, 0.012, 0.18, 6), T(['#2f6fd0', '#d03a3a', '#3aa655'][k]), 0, -50, 0, S, false));
  const hat = new THREE.Group(); hat.visible = false; S.add(hat);
  e.add(new THREE.ConeGeometry(0.22, 0.5, 14), T('#ffd23a'), 0, 0.25, 0, hat); e.add(new THREE.SphereGeometry(0.05, 8, 6), T('#e8584a'), 0, 0.52, 0, hat, false);
  e.add(new THREE.TorusGeometry(0.15, 0.025, 6, 20), T('#e8584a'), 0, 0.14, 0, hat, false).rotation.x = Math.PI / 2;
  const coffee: THREE.Mesh[] = []; for (let k = 0; k < 8; k++) coffee.push(e.add(new THREE.SphereGeometry(0.045, 8, 6), T('#6a3f22'), 0, -50, 0, S, false));
  const puffs: THREE.Mesh[] = []; for (let k = 0; k < 5; k++) puffs.push(e.add(new THREE.SphereGeometry(0.07, 10, 8), T('#ffffff'), 0, -50, 0, S, false));
  // cameras on tripods around the room (they swivel toward Lee on line 4), flash lamps
  const cams: THREE.Group[] = [], flash: THREE.Mesh[] = [];
  const TRI: [number, number][] = [[3.4, 3.6], [-1.8, 4.6], [1.0, 5.6], [4.6, 1.4], [-3.6, 5.4], [7.6, 3.4]];
  for (const [x, z] of TRI) {
    const g = new THREE.Group(); g.position.set(x, 0, z); S.add(g);
    for (let k = 0; k < 3; k++) { const a = k * 2.094; const leg = e.add(new THREE.CylinderGeometry(0.02, 0.025, 1.3, 6), M.dark, Math.cos(a) * 0.22, 0.62, Math.sin(a) * 0.22, g); leg.rotation.set(Math.sin(a) * 0.18, 0, -Math.cos(a) * 0.18); }
    const head = new THREE.Group(); head.position.y = 1.35; g.add(head);
    e.add(e.tbox(0.34, 0.26, 0.5, 1), T('#3a3848'), 0, 0, 0, head); e.add(new THREE.CylinderGeometry(0.1, 0.12, 0.28, 12), T('#22202a'), 0, 0, 0.36, head).rotation.x = Math.PI / 2;
    flash.push(e.add(new THREE.SphereGeometry(0.06, 8, 6), T('#fff6d0', {emissive: '#ffe8a0', emissiveIntensity: 0.2}), 0, 0.18, 0.1, head, false));
    cams.push(g); g.userData.head = head; g.userData.base = Math.atan2(-x, 8 - z) + Math.PI;
  }
  // audience risers
  e.add(e.tbox(2.8, 0.5, 1.4, 2), T('#4a3f6a'), -3.3, 0.25, 3.7, S); e.add(e.tbox(3.0, 0.5, 0.5, 2), T('#5a4f7a'), -3.3, 0.25, 2.6, S); e.add(e.tbox(3.0, 0.5, 0.5, 2), T('#5a4f7a'), -3.3, 0.75, 3.1, S);
  // the wall of old portraits (flips to a laptop screen on line 3)
  const panels: THREE.Group[] = [];
  const [pc, pg] = P.canvas(256, 320);
  const portrait = (k: number) => { pg.fillStyle = ['#d8c8a0', '#c8d8c0', '#d8b8a8'][k % 3]; pg.fillRect(0, 0, 256, 320); pg.fillStyle = '#2a2030'; pg.fillRect(0, 230, 256, 90);
    pg.fillStyle = '#f4e8d0'; pg.beginPath(); pg.ellipse(128, 130, 54, 66, 0, 0, 7); pg.fill(); pg.lineWidth = 8; pg.strokeStyle = '#2a2030'; pg.stroke();
    pg.fillStyle = '#2a2030'; pg.beginPath(); pg.ellipse(128, 70, 30, 22, 0, 0, 7); pg.fill(); pg.fillRect(112, 40, 32, 20);
    pg.lineWidth = 6; pg.beginPath(); pg.moveTo(100, 120); pg.lineTo(118, 124); pg.moveTo(138, 124); pg.lineTo(156, 120); pg.moveTo(112, 170); pg.lineTo(144, 170); pg.stroke();
    return P.tex((() => { const [c2, g2] = P.canvas(256, 320); g2.drawImage(pc, 0, 0); return c2; })()); };
  const [sc, sg] = P.canvas(256, 320); sg.fillStyle = '#0e1a3a'; sg.fillRect(0, 0, 256, 320); sg.strokeStyle = '#4fd0ff'; sg.lineWidth = 3;
  for (let k = 0; k < 9; k++) { sg.beginPath(); sg.moveTo(30 + k * 24, 60); sg.lineTo(30 + k * 24, 260); sg.moveTo(30, 60 + k * 25); sg.lineTo(222, 60 + k * 25); sg.stroke(); }
  sg.fillStyle = '#e8f6ff'; for (const [x, y] of [[78, 110], [126, 160], [174, 135]]) { sg.beginPath(); sg.arc(x, y, 9, 0, 7); sg.fill(); }
  const screenTex = P.tex(sc);
  for (let r = 0; r < 2; r++) for (let c = 0; c < 4; c++) {
    const g = new THREE.Group(); g.position.set(-3.6 + c * 1.5 + 0, 2.3 + r * 1.9, -7.55); S.add(g);
    e.add(e.tbox(1.2, 1.5, 0.08, 1), T('#5a4630'), 0, 0, 0, g);
    portrait((r * 4 + c)); e.add(new THREE.PlaneGeometry(1.06, 1.34), e.toon({map: portrait(r * 4 + c)}), 0, 0, 0.05, g, false);
    const back = e.add(new THREE.PlaneGeometry(1.06, 1.34), e.toon({map: screenTex, emissive: '#2a6a9a', emissiveIntensity: 0.5}), 0, 0, -0.05, g, false); back.rotation.y = Math.PI;
    panels.push(g);
  }
  // curtains + spotlights
  const curtains: THREE.Mesh[] = [];
  for (const x of [-4.2, 9.2]) { const c = e.add(new THREE.PlaneGeometry(1.6, 7, 10, 10), T('#7a2e58', {side: THREE.DoubleSide}), x, 3.8, -7.4, S, false); c.userData.base = (c.geometry.attributes.position.array as Float32Array).slice(); curtains.push(c); }
  for (const [x, z] of [[-1.5, -1.5], [1.5, -1.5], [0, 1.2], [6.2, -2.0], [-3.3, 3.2]]) {
    e.add(new THREE.CylinderGeometry(0.14, 0.2, 0.4, 10), M.dark, x, 7.5, z, S, false);
    const cone = e.add(new THREE.ConeGeometry(1.0, 7, 16, 1, true), new THREE.MeshBasicMaterial({color: '#fff2c4', transparent: true, opacity: 0.1, depthWrite: false, side: THREE.DoubleSide, fog: false}), x, 3.9, z, S, false);
    cone.rotation.x = Math.PI; cone.userData.ndSkip = true;
  }
  // the exit door in the left wall, posters, a plant, a water cooler
  e.add(e.tbox(0.12, 2.6, 1.5, 1), M.trim, -4.9, 1.3, -1.8, S); e.add(e.tbox(0.16, 2.4, 1.2, 1), T('#6a4a38'), -4.86, 1.2, -1.8, S);
  e.add(new THREE.SphereGeometry(0.06, 8, 6), T('#e9b44c'), -4.76, 1.15, -1.45, S, false);
  signBoard(S, 'SEOUL', -4.8, 3.3, -3.8, 1.4, 0.5, {bg: '#e8dcc0', fg: '#2a2030'}).rotation.y = Math.PI / 2;
  for (const [x, z] of [[8.8, 3.0], [-4.4, -4.5], [8.8, -5.5]]) { e.add(new THREE.CylinderGeometry(0.28, 0.2, 0.5, 10), T('#c8682e'), x, 0.25, z, S); for (let k = 0; k < 6; k++) e.add(new THREE.SphereGeometry(0.2, 8, 6), T('#2f8a4a'), x + Math.cos(k) * 0.2, 0.8 + (k % 3) * 0.2, z + Math.sin(k) * 0.2, S, false); }
  // swirl: tiny confetti-free "murmur" marks over the crowd (small 3D squiggle rings are banned: use little notes as spheres)
  const swirl: THREE.Mesh[] = []; for (let k = 0; k < 4; k++) swirl.push(e.add(new THREE.SphereGeometry(0.05, 8, 6), T('#fff3c4', {emissive: '#ffd23a', emissiveIntensity: 0.3}), 0, -50, 0, S, false));

  // the series tally (4 machine wins, 1 for Lee) and the sofa with a calm cat
  const score: THREE.Mesh[] = []; for (let k = 0; k < 5; k++) { const m = mkStone(k === 4 ? 1 : 0); m.scale.set(2, 1, 2); m.visible = false; score.push(m); }
  const sofa = new THREE.Group(); sofa.position.set(-3.6, 0, -5.4); S.add(sofa);
  e.add(e.tbox(2.0, 0.5, 0.9, 1), T('#4a8a8a'), 0, 0.25, 0, sofa); e.add(e.tbox(2.0, 0.7, 0.25, 1), T('#3a7a7a'), 0, 0.75, -0.35, sofa);
  for (const x of [-1.05, 1.05]) e.add(e.tbox(0.2, 0.6, 0.9, 1), T('#3a7a7a'), x, 0.4, 0, sofa);
  const cat = new THREE.Group(); cat.position.set(-3.5, 0.62, -5.35); S.add(cat);
  e.add(new THREE.SphereGeometry(0.22, 12, 10), T('#f2a45a'), 0, 0, 0, cat).scale.set(1.5, 0.8, 1);
  e.add(new THREE.SphereGeometry(0.13, 10, 8), T('#f2a45a'), 0.3, 0.06, 0.08, cat);
  for (const dz of [0.02, 0.14]) e.add(new THREE.ConeGeometry(0.04, 0.1, 4), T('#f2a45a'), 0.32, 0.2, dz, cat, false);
  e.add(new THREE.TorusGeometry(0.2, 0.04, 6, 14, 3.5), T('#d8843a'), -0.25, -0.05, 0.05, cat, false);

  // ====================================================================== CORRIDOR ======================================================================
  const cfloor = e.add(new THREE.PlaneGeometry(16, 6), e.texMat(P.planks(14), 5, 2), CORR[0], 0, 0, S, false); cfloor.rotation.x = -Math.PI / 2;
  const cwall = T('#c8b8a0', {side: THREE.DoubleSide});
  wall(16, 3.4, CORR[0], 1.7, -2.5, 0, cwall); wall(16, 3.4, CORR[0], 1.7, 2.5, Math.PI, T('#b8c8b8', {side: THREE.DoubleSide}));
  wall(6, 3.4, CORR[0] - 8, 1.7, 0, Math.PI / 2, cwall); wall(6, 3.4, CORR[0] + 8, 1.7, 0, Math.PI / 2, cwall);
  const cceil = e.add(new THREE.PlaneGeometry(16, 6), T('#e8e0d0', {side: THREE.DoubleSide}), CORR[0], 3.4, 0, S, false); cceil.rotation.x = Math.PI / 2;
  e.add(e.tbox(16, 0.9, 0.06, 1), T('#6a8a7a'), CORR[0], 0.45, -2.46, S, false);              // wainscot
  // window onto a city skyline
  const wx = CORR[0] - 2.8;
  e.add(e.tbox(3.6, 2.2, 0.2, 1), M.trim, wx, 1.9, -2.45, S); e.add(new THREE.PlaneGeometry(3.2, 1.8), T('#8fc4ee'), wx, 1.9, -2.38, S, false);
  for (const dx of [-0.8, 0.8]) e.add(new THREE.BoxGeometry(0.06, 1.8, 0.06), M.trim, wx + dx, 1.9, -2.34, S, false);
  for (let k = 0; k < 12; k++) { const h = 3 + rnd() * 10, w = 1.2 + rnd() * 1.6; e.add(e.tbox(w, h, 1.4, 2), [M.plaster, M.plaster2, M.plaster3, M.brick3][k % 4], wx - 7 + k * 1.2, h / 2 - 1.5, -4.2 - (k % 3) * 2, S, false); }
  const cb = new THREE.Group(); cb.position.set(wx, 0, -2.0); S.add(cb);       // bench under the window
  e.add(e.tbox(2.4, 0.1, 0.5, 1), M.wood, 0, 0.45, 0, cb); for (const x of [-1.0, 1.0]) e.add(e.tbox(0.1, 0.45, 0.4, 1), M.dark, x, 0.22, 0, cb);
  // vending machine
  const vendTex = (() => { const [c, g] = P.canvas(256, 400); g.fillStyle = '#e8f0ff'; g.fillRect(0, 0, 256, 400); const cols = ['#e8584a', '#2f8a4a', '#ffd23a', '#3a6fd0', '#f08a24'];
    for (let r = 0; r < 5; r++) for (let k = 0; k < 4; k++) { g.fillStyle = cols[(r + k) % 5]; g.beginPath(); g.roundRect(14 + k * 60, 20 + r * 66, 40, 52, 8); g.fill(); g.lineWidth = 3; g.strokeStyle = '#2a2030'; g.stroke(); } return P.tex(c); })();
  const vend = e.toon({map: vendTex, emissive: '#ffffff', emissiveMap: vendTex, emissiveIntensity: 0.6});
  const vm = new THREE.Group(); vm.position.set(CORR[0] + 3.4, 0, -2.0); S.add(vm);
  e.add(e.tbox(1.2, 2.2, 0.8, 1), T('#3a6fd0'), 0, 1.1, 0, vm); const vf = e.add(new THREE.PlaneGeometry(0.9, 1.4), vend, -0.08, 1.35, 0.41, vm, false); void vf;
  e.add(e.tbox(0.9, 0.3, 0.05, 1), T('#1e2c66'), -0.08, 0.35, 0.41, vm);
  const vendGlow = e.add(new THREE.PlaneGeometry(2.4, 3.4), new THREE.MeshBasicMaterial({color: '#cfe8ff', transparent: true, opacity: 0.12, depthWrite: false, fog: false}), CORR[0] + 3.3, 1.5, -1.5, S, false); vendGlow.userData.ndSkip = true;
  // door marked for players
  e.add(e.tbox(1.6, 2.7, 0.12, 1), M.trim, CORR[0] - 6.5, 1.35, -2.44, S); e.add(e.tbox(1.3, 2.5, 0.16, 1), T('#3a4a6a'), CORR[0] - 6.5, 1.25, -2.4, S);
  signBoard(S, 'PLAYERS ONLY', CORR[0] - 6.5, 2.2, -2.3, 1.15, 0.38, {bg: '#fff3c4', fg: '#2a2030', border: '#2a2030', aged: false});
  e.add(new THREE.SphereGeometry(0.06, 8, 6), T('#e9b44c'), CORR[0] - 6.0, 1.1, -2.28, S, false);
  // ceiling fan, lamps, plant, notice board
  const fan = new THREE.Group(); fan.position.set(CORR[0] - 0.6, 3.25, 0); S.add(fan);
  e.add(new THREE.CylinderGeometry(0.1, 0.1, 0.15, 10), M.dark, 0, 0, 0, fan);
  for (let k = 0; k < 4; k++) { const b = e.add(e.tbox(0.9, 0.03, 0.2, 1), T('#6a4a38'), Math.cos(k * Math.PI / 2) * 0.55, -0.05, Math.sin(k * Math.PI / 2) * 0.55, fan); b.rotation.y = -k * Math.PI / 2; }
  for (const x of [-5, 0, 5]) e.add(new THREE.SphereGeometry(0.2, 10, 8), T('#fff3c4', {emissive: '#ffe8a0', emissiveIntensity: 0.6}), CORR[0] + x + 1.5, 3.3, 0.8, S, false);
  const plant = new THREE.Group(); plant.position.set(CORR[0] + 6.2, 0, -1.8); S.add(plant);
  e.add(new THREE.CylinderGeometry(0.3, 0.22, 0.55, 12), T('#c8682e'), 0, 0.28, 0, plant); for (let k = 0; k < 8; k++) { const l = e.add(new THREE.SphereGeometry(0.22, 8, 6), T('#2f8a4a'), Math.cos(k) * 0.25, 0.9 + (k % 3) * 0.25, Math.sin(k) * 0.25, plant, false); l.scale.y = 1.4; }
  signBoard(S, 'NOTICES', CORR[0] - 0.4, 2.1, -2.38, 1.6, 0.6, {bg: '#e8dcc0', fg: '#2a2030', aged: true});

  // ====================================================================== SIMULATION ======================================================================
  const SM = (x: number, y: number, z: number): V3 => [SIMC[0] + x, SIMC[1] + y, SIMC[2] + z];
  const sfloor = e.add(new THREE.PlaneGeometry(60, 60), (() => { const [c, g] = P.canvas(512, 512); g.fillStyle = '#16204a'; g.fillRect(0, 0, 512, 512); g.strokeStyle = '#4f7aff'; g.lineWidth = 4; for (let k = 0; k <= 8; k++) { g.beginPath(); g.moveTo(k * 64, 0); g.lineTo(k * 64, 512); g.moveTo(0, k * 64); g.lineTo(512, k * 64); g.stroke(); } return e.toon({map: P.tex(c, 10, 10), emissive: '#2a3a8a', emissiveIntensity: 0.5}); })(), SIMC[0], SIMC[1], SIMC[2], S, false);
  sfloor.rotation.x = -Math.PI / 2;
  const sboards: World['sboards'] = [];
  const sbTex = (() => { const [c, g] = P.canvas(256, 256); g.fillStyle = '#0e1a3a'; g.fillRect(0, 0, 256, 256); g.strokeStyle = '#4fd0ff'; g.lineWidth = 2; for (let k = 0; k < 10; k++) { const p = 20 + k * 24; g.beginPath(); g.moveTo(20, p); g.lineTo(236, p); g.moveTo(p, 20); g.lineTo(p, 236); g.stroke(); } return P.tex(c); })();
  const panelCols = ['#2a6aff', '#2aa6c8', '#6a4aff', '#2ad0a0'];
  for (let layer = 0; layer < 2; layer++) for (let r = 0; r < 4; r++) for (let c = 0; c < 7; c++) {
    if (layer === 0 && r === 1 && c >= 2 && c <= 4) continue;                                    // room for the hero board
    const g = new THREE.Group(); g.position.set(...SM((c - 3) * 1.7 + (layer ? 0.85 : 0), 1.0 + r * 1.55, -7.5 - layer * 3)); S.add(g);
    e.add(e.tbox(1.3, 1.3, 0.08, 1), T('#2a2a4a'), 0, 0, 0, g);
    const panel = e.add(new THREE.PlaneGeometry(1.18, 1.18), e.toon({map: sbTex, color: panelCols[(c + r) % 4], emissive: panelCols[(c + r) % 4], emissiveMap: sbTex, emissiveIntensity: 0.6}), 0, 0, 0.045, g, false);
    const st: THREE.Mesh[] = [];
    for (let k = 0; k < 5; k++) { const m = e.add(new THREE.SphereGeometry(0.06, 8, 6), stoneMat[k % 2], (rnd() - 0.5) * 0.9, (rnd() - 0.5) * 0.9, 0.06, g, false); m.scale.z = 0.4; st.push(m); }
    sboards.push({stones: st, panel});
    e.add(e.tbox(1.5, 0.05, 0.5, 1), T('#3a3a6a'), 0, -0.7, 0.1, g, false);                      // the shelf
  }
  const simHero = new THREE.Group(); simHero.position.set(...SM(0, 3.2, -4.6)); S.add(simHero);
  e.add(e.tbox(3.5, 3.5, 0.14, 1), T('#2a2a4a'), 0, 0, 0, simHero);
  const heroPanel = e.add(new THREE.PlaneGeometry(3.3, 3.3), e.toon({map: sbTex, color: '#7ab0ff', emissive: '#4a8aff', emissiveMap: sbTex, emissiveIntensity: 0.7}), 0, 0, 0.075, simHero, false); void heroPanel;
  const sk = 3.3 / GS;
  for (let k = 0; k < 14; k++) { const s = stones[k % stones.length]; const [x, z] = bpos(s.i, s.j); const m = e.add(stoneGeo, stoneMat[s.c], x * sk, -z * sk + 0.2, 0.1, simHero, false); m.scale.set(sk, sk, sk * 0.5); }
  const simBlack = e.add(stoneGeo, stoneMat[0], bpos(BLACK.i, BLACK.j)[0] * sk, -bpos(BLACK.i, BLACK.j)[1] * sk, 0.12, simHero); simBlack.scale.set(sk * 1.4, sk * 1.4, sk * 0.7);
  const ring = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({color: ACCENT, depthTest: false, depthWrite: false, transparent: true, fog: false, side: THREE.DoubleSide}));
  ring.renderOrder = 50; ring.frustumCulled = false; ring.userData.ndSkip = true; ring.visible = false; S.add(ring);
  const simScreen = new THREE.Group(); simScreen.position.set(...SM(-4.4, 3.4, -3.8)); S.add(simScreen);
  e.add(e.tbox(3.2, 1.7, 0.14, 1), T('#2a2a4a'), 0, 0, 0, simScreen);
  e.add(new THREE.PlaneGeometry(3.0, 1.5), e.toon({map: P.tex(P.sign('1 IN 10,000', {w: 900, h: 450, bg: '#0e1a3a', fg: '#9fe8ff', border: '#4fd0ff', glow: '#4fd0ff', aged: false})), emissive: '#2a6aff', emissiveIntensity: 0.5}), 0, 0, 0.08, simScreen, false);
  for (let k = 0; k < 4; k++) e.add(new THREE.CylinderGeometry(0.03, 0.03, 4 + k, 6), T('#3a3a6a'), SIMC[0] + (k - 1.5) * 4, SIMC[1] + 2, SIMC[2] - 2, S, false);

  // ====================================================================== ROAD ======================================================================
  const ground = e.add(new THREE.PlaneGeometry(120, 70), T('#8a9a5a'), ROADC[0], -0.02, -10, S, false); ground.rotation.x = -Math.PI / 2;
  const hw = e.add(new THREE.PlaneGeometry(120, 11), M.road, ROADC[0], 0.01, 6.5, S, false); hw.rotation.x = -Math.PI / 2;
  for (let k = 1; k < 4; k++) for (let x = -58; x < 58; x += 4) { const d = e.add(new THREE.PlaneGeometry(2, 0.12), T('#f4f1e0'), ROADC[0] + x, 0.02, 1.0 + k * 2.75, S, false); d.rotation.x = -Math.PI / 2; }
  e.add(e.tbox(120, 0.2, 0.3, 1), T('#bdb3a6'), ROADC[0], 0.1, 0.9, S, false); e.add(e.tbox(120, 0.2, 0.3, 1), T('#bdb3a6'), ROADC[0], 0.1, 12.2, S, false);
  const lane = e.add(new THREE.PlaneGeometry(2.4, 18), e.texMat(P.brick(21, 30, 8, 50), 3, 9), LANE_X, 0.01, -8, S, false); lane.rotation.x = -Math.PI / 2;
  // gantry with the FAMOUS HIGHWAY sign
  for (const z of [1.3, 11.8]) e.add(new THREE.CylinderGeometry(0.14, 0.18, 6.5, 8), M.metal, ROADC[0] - 8, 3.25, z, S);
  e.add(e.tbox(0.2, 0.2, 10.8, 1), M.metal, ROADC[0] - 8, 6.4, 6.55, S);
  signBoard(S, 'FAMOUS HIGHWAY', ROADC[0] - 8, 5.3, 6.55, 6.4, 1.5, {bg: '#1e7a4a', fg: '#ffffff', border: '#ffffff', aged: false}).rotation.y = 0;
  // the back street: buildings either side, balconies, awnings, laundry
  const bld = (x0: number, x1: number, z0: number, z1: number, h: number, mat: THREE.Material, face: 'L' | 'R', seed: number) => {
    const g = new THREE.Group(); g.position.set(ROADC[0] + (x0 + x1) / 2, 0, (z0 + z1) / 2); S.add(g);
    const w = x1 - x0, d = z1 - z0;
    e.add(e.tbox(w, h, d, 2), mat, 0, h / 2, 0, g); e.add(e.tbox(w + 0.3, 0.3, d + 0.3, 1), M.trim, 0, h + 0.15, 0, g);
    e.add(new THREE.ConeGeometry(Math.max(w, d) * 0.75, 1.6, 4), M.roof, 0, h + 1.1, 0, g).rotation.y = Math.PI / 4;
    const fx = face === 'L' ? w / 2 + 0.03 : -w / 2 - 0.03, sg = face === 'L' ? 1 : -1;
    for (let fl = 0; fl < Math.floor(h / 2.6); fl++) for (let k = 0; k < Math.max(1, Math.floor(d / 2.6)); k++) {
      const zz = -d / 2 + (k + 0.5) * (d / Math.max(1, Math.floor(d / 2.6)));
      const wd = e.add(new THREE.BoxGeometry(0.1, 1.2, 0.9), (fl + k + seed) % 3 === 0 ? M.glassLit : M.glass, fx, 1.9 + fl * 2.6, zz, g, false); void wd;
      e.add(e.tbox(0.16, 1.4, 1.1, 1), M.trim, fx - sg * 0.02, 1.9 + fl * 2.6, zz, g, false);
      if (fl > 0 && (k + seed) % 2 === 0) { e.add(e.tbox(0.7, 0.08, 1.3, 1), M.dark, fx + sg * 0.35, 1.2 + fl * 2.6, zz, g); e.add(new THREE.BoxGeometry(0.05, 0.5, 1.3), M.dark, fx + sg * 0.68, 1.45 + fl * 2.6, zz, g, false); }
    }
    const awn = e.add(new THREE.PlaneGeometry(d * 0.7, 0.9), e.toon({map: P.tex(P.awning(['#e8584a', '#2f8f83', '#f2b33d'][seed % 3], '#f6ecd4')), side: THREE.DoubleSide, alphaTest: 0.5}), fx + sg * 0.45, 2.1, 0, g, true);
    awn.rotation.y = Math.PI / 2; awn.rotation.z = sg * 0.5; awn.rotation.order = 'YXZ';
    e.add(e.tbox(0.12, 2.2, 0.9, 1), T('#6a4a38'), fx + sg * 0.02, 1.1, -d / 4, g);
    return g;
  };
  bld(-13, -1.2 + 0.0, -14, -2, 7.5, M.brick, 'L', 1); bld(1.2, 14, -14, -2, 9, M.plaster, 'R', 2); bld(-13, -1.2, -2, 0.4, 5.2, M.plaster2, 'L', 3); bld(1.2, 14, -2, 0.4, 6.2, M.brick2, 'R', 4);
  bld(-26, -14, -22, -3, 11, M.plaster3, 'L', 5); bld(14, 28, -22, -3, 12, M.brick3, 'R', 6);
  for (let k = 0; k < 7; k++) { const h = 4 + (k % 3) * 2; const g = e.add(e.tbox(5, h, 5, 2), [M.plaster, M.brick, M.plaster2][k % 3], ROADC[0] - 24 + k * 8, h / 2, -26 - (k % 2) * 3 + 0, S); e.add(new THREE.ConeGeometry(4, 1.5, 4), M.roof, 0, h / 2 + 0.8, 0, g).rotation.y = Math.PI / 4; }
  for (let k = 0; k < 4; k++) e.add(new THREE.SphereGeometry(7 + k * 2, 14, 10), T(['#6a9a5a', '#5a8a4a', '#7aaa5a', '#4a7a4a'][k]), ROADC[0] - 30 + k * 22, -3, -42 - k * 4, S, false);
  for (const [x, z] of [[-1.0, -4.0], [1.0, -6.5], [-1.0, -9.0], [1.0, -2.6]]) { const b = e.add(new THREE.CylinderGeometry(0.3, 0.26, 0.7, 10), M.wood, LANE_X + x, 0.35, z, S); void b; }
  for (const [x, z] of [[-0.95, -7.5], [0.95, -3.2]]) { e.add(new THREE.CylinderGeometry(0.28, 0.22, 0.45, 10), T('#c8682e'), LANE_X + x, 0.23, z, S); for (let k = 0; k < 5; k++) e.add(new THREE.SphereGeometry(0.2, 8, 6), T('#2f8a4a'), LANE_X + x + Math.cos(k) * 0.2, 0.6 + (k % 2) * 0.2, z + Math.sin(k) * 0.2, S, false); }
  const laundry: THREE.Mesh[] = [];
  const cloth = ['#e8584a', '#ffd23a', '#3a6fd0', '#f4f1ea', '#2f8a4a', '#b47be0'];
  for (const [z, y] of [[-4.5, 5.2], [-8.5, 6.0], [-12, 4.8]]) {
    e.wire([LANE_X - 1.3, y, z], [LANE_X + 1.3, y, z], 0.2, 0.012, M.dark);
    for (let k = 0; k < 4; k++) { const c = e.add(new THREE.PlaneGeometry(0.5, 0.7, 4, 4), T(cloth[(k + Math.round(z)) % 6 < 0 ? 0 : (k + Math.abs(Math.round(z))) % 6], {side: THREE.DoubleSide}), LANE_X - 0.9 + k * 0.6, y - 0.4 - 0.02 * k, z, S, false); c.rotation.y = Math.PI / 2; c.userData.base = (c.geometry.attributes.position.array as Float32Array).slice(); laundry.push(c); }
  }
  const tally = new THREE.Group(); tally.position.set(LANE_X, 3.3, -5.4); S.add(tally);
  const tallyA = signTex('0 / 10', {w: 640, h: 300, bg: '#fff5d8', fg: '#2a2030', border: '#2a2030', sub: 'BACK STREET WINS', aged: false});
  const tallyB = signTex('9 / 10', {w: 640, h: 300, bg: '#e6ffe8', fg: '#1f7a45', border: '#1f7a45', sub: 'BACK STREET WINS', aged: false});
  e.add(e.tbox(1.6, 0.8, 0.06, 1), M.dark, 0, 0, -0.04, tally);
  const tallyFace = e.add(new THREE.PlaneGeometry(1.5, 0.7), tallyA, 0, 0, 0.01, tally, false);
  // cars (highway) + the taxi
  const carBody = (g: THREE.Group, paint: string, roof: boolean) => {
    e.add(e.tbox(3.4, 0.5, 1.5, 2), T(paint), 0, 0.5, 0, g); e.add(e.tbox(1.8, 0.32, 1.4, 2), T(paint), -0.2, 0.9, 0, g);
    if (roof) { for (const [dx, dz] of [[-1.0, -0.62], [0.6, -0.62], [-1.0, 0.62], [0.6, 0.62]]) e.add(new THREE.BoxGeometry(0.06, 0.7, 0.06), M.dark, dx, 1.3, dz, g, false); e.add(e.tbox(1.9, 0.08, 1.5, 1), T(paint), -0.2, 1.68, 0, g); }
    else e.add(new THREE.BoxGeometry(1.2, 0.5, 1.3), T('#2c3c5c'), -0.2, 1.2, 0, g, false);
    for (const [dx, dz] of [[-1.0, -0.78], [1.0, -0.78], [-1.0, 0.78], [1.0, 0.78]]) e.add(new THREE.CylinderGeometry(0.28, 0.28, 0.2, 14), T('#26222c'), dx, 0.28, dz, g).rotation.x = Math.PI / 2;
    for (const dz of [-0.5, 0.5]) e.add(new THREE.SphereGeometry(0.1, 8, 6), M.glassLit, 1.7, 0.6, dz, g, false);
  };
  const cars: THREE.Group[] = [];
  const carCols = ['#e8584a', '#3a6fd0', '#f4f1ea', '#7a4fc2', '#2f8a4a', '#f08a24', '#2aa6c8', '#c8c8d0', '#b8483a', '#3a3848'];
  for (let k = 0; k < 10; k++) { const g = new THREE.Group(); S.add(g); carBody(g, carCols[k], k === 1 || k === 2); cars.push(g); }
  const taxi = new THREE.Group(); S.add(taxi); carBody(taxi, '#ffd23a', true);
  e.add(e.tbox(0.7, 0.28, 0.4, 1), T('#fff6d0', {emissive: '#ffe8a0', emissiveIntensity: 0.4}), -0.2, 1.9, 0, taxi);
  e.add(new THREE.PlaneGeometry(0.62, 0.22), e.toon({map: P.tex(P.sign('TAXI', {w: 320, h: 120, bg: '#fff6d0', fg: '#2a2030', border: '', aged: false})), side: THREE.DoubleSide}), -0.2, 1.9, 0.205, taxi, false);
  const honks: THREE.Mesh[] = [];
  for (let k = 0; k < 6; k++) { const h = e.add(new THREE.OctahedronGeometry(0.22, 0), T('#ffe14d', {emissive: '#ffb800', emissiveIntensity: 0.5}), 0, -50, 0, S, false); h.scale.set(1, 1.3, 0.4); honks.push(h); }
  const birds: THREE.Group[] = [];
  for (let k = 0; k < 6; k++) { const b = new THREE.Group(); S.add(b); const bd = e.add(new THREE.SphereGeometry(0.12, 8, 6), T('#f4f1ea'), 0, 0, 0, b, false); bd.scale.set(1.4, 1, 1);
    for (const s of [-1, 1]) { const w = e.add(new THREE.BoxGeometry(0.04, 0.02, 0.28), T('#e8e4dc'), 0, 0.02, s * 0.16, b, false); w.name = s < 0 ? 'wL' : 'wR'; } birds.push(b); }
  e.addClouds(14, 31);

  return {boardGeo, boardBase, stones, black, blackStone, tag, glow, threads, odds, white, pens, hat, coffee, puffs, cams, flash, clock, panels, curtains, chair, monitor, swirl, score, cat,
    fan, vend, vendGlow, plant, sboards, simBlack, ring, simScreen, simHero, cars, taxi, laundry, birds, honks, tally, tallyA, tallyB, tallyFace};
}
