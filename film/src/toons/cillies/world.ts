// World for "cillies": four sets side by side on the x axis (the camera flies or wipes between them).
//   hut    x   0: Hut Six, clapboard, taped blackout windows, four paper desks, a key board on the back wall (x -5..5, z -3.7..7.5)
//   tent   x  40: the radio tent at the field outpost, night, lantern, desk with an Enigma
//   park   x  80: Bletchley lawn at sunrise, brick hut doors, bikes, a pond, the mansion (the analogy lives here)
//   wall   x 120: the hut's wall board, close up, and (x 128) the cut-open Enigma on its stage
import * as THREE from 'three';
import {ToonEngine} from '../../toon/engine';
import * as P from '../../toon/paint';
import {V3} from '../../toon/motion';

export const HUT: V3 = [0, 0, 0], TENT: V3 = [40, 0, 0], PARK: V3 = [80, 0, 0], WALL: V3 = [120, 0, 0], XRAY: V3 = [132, 0, 0];
export const TOP = 0.9;                         // desk top height
export const ACCENT = '#FF2A2A';
export const SLIP_KINDS = ['CIL', 'CC', 'QWE', 'AAA', 'MIX', 'CARD', 'HEART'] as const;
export type SlipKind = typeof SLIP_KINDS[number];

/** a paper slip: letters in cells; hi = cells with a warm highlight */
function slipCanvas(kind: SlipKind) {
  const cells = kind === 'CIL' ? ['C', 'I', 'L'] : kind === 'CC' ? ['C', 'I', 'L', 'C', 'I', 'L'] : kind === 'QWE' ? ['Q', 'W', 'E', 'R', 'T', 'Z'] :
    kind === 'AAA' ? ['A', 'A', 'A', 'K', 'T', 'M'] : kind === 'CARD' ? ['I', 'III', 'V', 'K', 'D', 'W'] : kind === 'HEART' ? ['♥'] : ['K', 'D', 'W', 'P', 'N', 'V'];
  const n = cells.length, [c, g] = P.canvas(n * 96 + 24, 160);
  g.fillStyle = kind === 'CARD' ? '#f1dc9a' : '#f6efd8'; g.fillRect(0, 0, c.width, 160);
  const r = P.rng(n * 7 + kind.length); g.fillStyle = 'rgba(90,70,40,.08)'; for (let i = 0; i < 14; i++) g.fillRect(r() * c.width, r() * 160, 30 + r() * 60, 3);
  g.strokeStyle = '#6b5a40'; g.lineWidth = 5; g.strokeRect(3, 3, c.width - 6, 154);
  g.fillStyle = '#2a2630'; g.textAlign = 'center'; g.textBaseline = 'middle';
  cells.forEach((ch, i) => {
    g.strokeStyle = 'rgba(107,90,64,.55)'; g.lineWidth = 3; g.strokeRect(12 + i * 96 + 4, 22, 88, 116);
    g.font = `${ch.length > 1 ? 56 : 92}px "Lilita One"`; g.fillStyle = kind === 'HEART' ? '#e0508a' : '#2a2630'; g.fillText(ch, 12 + i * 96 + 48, 84);
  });
  return c;
}
export const slipSize = (kind: SlipKind): [number, number] => { const n = kind === 'CIL' ? 3 : kind === 'HEART' ? 1 : 6; return [0.12 * n + 0.04, 0.2]; };

export function heartGeo(s = 1) {
  const sh = new THREE.Shape();
  sh.moveTo(0, -0.5); sh.bezierCurveTo(-0.15, -0.35, -0.6, -0.1, -0.5, 0.2); sh.bezierCurveTo(-0.45, 0.5, -0.1, 0.55, 0, 0.3);
  sh.bezierCurveTo(0.1, 0.55, 0.45, 0.5, 0.5, 0.2); sh.bezierCurveTo(0.6, -0.1, 0.15, -0.35, 0, -0.5);
  const g = new THREE.ExtrudeGeometry(sh, {depth: 0.18, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.04, bevelSegments: 2, curveSegments: 10});
  g.scale(s, s, s); g.translate(0, 0, -0.09 * s); return g;
}

export type World = {
  e: ToonEngine;
  slips: THREE.Mesh[]; hearts: THREE.Mesh[]; puffs: THREE.Mesh[]; sparks: THREE.Mesh[];
  slipMats: Record<SlipKind, THREE.Material[]>;
  // hut
  pendants: THREE.Group[]; clockHand: THREE.Object3D; steam: THREE.Mesh[]; trees: THREE.Mesh[]; sun: THREE.Mesh; sunGlow: THREE.Mesh; piles: THREE.Mesh[];
  trolley: THREE.Group; cups: THREE.Group[]; teaSteam: THREE.Mesh[]; hutBoard: THREE.Group; hutCard: THREE.Group; padlock: THREE.Group; shackle: THREE.Mesh;
  bigSlip: THREE.Group; glow1: THREE.Mesh; glow4: THREE.Mesh; ring: THREE.Mesh; typewriters: THREE.Group[]; hutFlies: THREE.Mesh[];
  // tent
  lantern: THREE.Mesh; lanternGlow: THREE.Mesh; moths: THREE.Group[]; lamps: THREE.Mesh[]; keys: THREE.Mesh[]; lampOn: THREE.Material; lampOff: THREE.Material;
  photoGlow: THREE.Mesh; note: THREE.Group; morse: THREE.Group; rotorsT: THREE.Mesh[]; pole: THREE.Mesh; tentFlies: THREE.Mesh[];
  // park
  bikes: THREE.Group[]; lockBike: THREE.Group; lockDials: THREE.Mesh[]; lockShackle: THREE.Mesh; birds: THREE.Group[]; ripples: THREE.Mesh[]; smoke: THREE.Mesh[];
  ball: THREE.Mesh; mug: THREE.Group; parkTable: THREE.Group;
  // wall + xray
  wallSlips: THREE.Mesh[]; wallHearts: THREE.Mesh[]; wallClock: THREE.Object3D; wallBoard: THREE.Group; rotors: THREE.Mesh[]; rotorRings: THREE.Mesh[]; dropCards: THREE.Group[]; wallPin: THREE.Group; wallFlutter: THREE.Mesh[];
  pipe: THREE.Group;
};

export function buildWorld(e: ToonEngine): World {
  const T = (c: string, extra: THREE.MeshToonMaterialParameters = {}) => e.toon({color: c, ...extra});
  const S = e.scene;
  const M = {
    floor: e.texMat(P.planks(41), 1, 1), wall: e.texMat(P.clapboard(42, 38, 30, 62), 1, 1), brick: e.texMat(P.brick(44, 12, 42, 50), 1, 1), plaster: e.texMat(P.plaster(43, 40, 84), 1, 1),
    beam: T('#6b4a32'), trim: T('#efe6d0'), dark: T('#2f2c38'), steel: T('#7f8e98'), tape: T('#1d1b22'), paper: T('#f4ecd6'), brass: T('#d9a93a'),
    table: e.texMat(P.planks(45), 1, 1), cork: T('#b88a58'), canvas: T('#a4a878'), canvas2: T('#8a9066'), cream: T('#f0e4c4'), pink: T('#e58aa6'), green: T('#4f9a5a'), blue: T('#4a8ac0'),
    cab: T('#6c7a86'), cable: T('#2a2630'),
  };
  const signMat = (text: string, o: Parameters<typeof P.sign>[1]) => e.toon({map: P.tex(P.sign(text, o)), side: THREE.DoubleSide});
  const board = (parent: THREE.Object3D, text: string, x: number, y: number, z: number, w: number, h: number, o: Parameters<typeof P.sign>[1] = {}) => {
    const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g);
    e.add(e.tbox(w + 0.1, h + 0.1, 0.06, 1), M.dark, 0, 0, 0, g);
    e.add(new THREE.PlaneGeometry(w, h), signMat(text, {w: Math.round((512 * w) / h / 2) * 2, h: 256, ...o}), 0, 0, 0.035, g, false);
    return g;
  };
  const grp = (p: V3) => { const g = new THREE.Group(); g.position.set(...p); S.add(g); return g; };
  const box = (w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number, parent: THREE.Object3D = S, cast = true) => e.add(new THREE.BoxGeometry(w, h, d), m, x, y, z, parent, cast);
  const cyl = (r: number, h: number, m: THREE.Material, x: number, y: number, z: number, parent: THREE.Object3D = S, seg = 14) => e.add(new THREE.CylinderGeometry(r, r, h, seg), m, x, y, z, parent);
  const ball = (r: number, m: THREE.Material, x: number, y: number, z: number, parent: THREE.Object3D = S, cast = true) => e.add(new THREE.SphereGeometry(r, 14, 10), m, x, y, z, parent, cast);
  const glowMat = (col: string, op = 0.2) => { const m = new THREE.MeshBasicMaterial({color: col, transparent: true, opacity: op, depthWrite: false}); return m; };
  const soft = (m: THREE.Mesh) => { m.userData.ndSkip = true; return m; };
  const rnd = P.rng(77);

  // ---- shared pools ----
  const slipMats = {} as Record<SlipKind, THREE.Material[]>;
  for (const k of SLIP_KINDS) { const m = e.toon({map: P.tex(slipCanvas(k))}), side = T('#e4d8b8'); slipMats[k] = [side, side, m, side, side, side]; }
  const faceZ = (m: THREE.Material[]) => [m[0], m[0], m[0], m[0], m[2], m[0]];
  const slips: THREE.Mesh[] = [];
  for (let i = 0; i < 30; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(1, 0.012, 1), slipMats.MIX); m.castShadow = true; m.visible = false; S.add(m); slips.push(m); }
  const hearts: THREE.Mesh[] = [];
  const heartG = heartGeo(0.3);
  for (let i = 0; i < 26; i++) { const m = new THREE.Mesh(heartG, T(['#e0508a', '#f27aa8', '#e8618f'][i % 3])); m.castShadow = true; m.visible = false; S.add(m); hearts.push(m); }
  const puffs: THREE.Mesh[] = [];
  for (let i = 0; i < 26; i++) { const m = soft(new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), new THREE.MeshBasicMaterial({color: '#ffffff', transparent: true, opacity: 0.6, depthWrite: false}))); m.visible = false; S.add(m); puffs.push(m); }
  const sparks: THREE.Mesh[] = [];
  for (let i = 0; i < 14; i++) { const m = soft(new THREE.Mesh(new THREE.OctahedronGeometry(0.05), new THREE.MeshBasicMaterial({color: '#fff2a0'}))); m.visible = false; S.add(m); sparks.push(m); }

  // =============== HUT ===============
  const H = grp(HUT);
  e.add(e.tbox(10.4, 0.2, 11.4, 2), M.floor, 0, -0.1, 1.95, H, false);
  e.add(e.tbox(10.4, 3.5, 0.2, 2), M.wall, 0, 1.7, -3.8, H, false);
  e.add(e.tbox(0.2, 3.5, 11.4, 2), M.wall, -5.1, 1.7, 1.95, H, false);
  e.add(e.tbox(0.2, 3.5, 11.4, 2), M.wall, 5.1, 1.7, 1.95, H, false);
  e.add(e.tbox(10.4, 3.5, 0.2, 2), M.wall, 0, 1.7, 7.6, H, false);
  e.add(e.tbox(10.4, 0.2, 11.4, 2), M.plaster, 0, 3.55, 1.95, H, false);
  for (const x of [-4, -2, 0, 2, 4]) box(0.22, 0.25, 11.2, M.beam, x, 3.4, 1.95, H, false);
  for (const z of [-2, 1, 4, 7]) box(10.2, 0.2, 0.2, M.beam, 0, 3.25, z, H, false);
  box(10.2, 0.18, 0.06, M.beam, 0, 0.09, -3.67, H, false);
  // door on the right wall + the HUT SIX sign
  box(0.14, 2.3, 1.2, T('#5c7a68'), 4.98, 1.15, 1.0, H); box(0.1, 0.9, 0.8, T('#4c6858'), 4.92, 1.5, 1.0, H); box(0.12, 0.08, 0.1, M.brass, 4.9, 1.05, 1.45, H, false);
  for (const z of [0.35, 1.65]) box(0.16, 2.4, 0.12, M.trim, 4.98, 1.2, z, H, false); box(0.16, 0.12, 1.5, M.trim, 4.98, 2.4, 1.0, H, false);
  const hutSign = board(H, 'HUT SIX', 4.9, 2.78, 1.0, 1.25, 0.42, {bg: '#e8dcb8', fg: '#23303a', border: '#23303a'}); hutSign.rotation.y = -Math.PI / 2;
  // windows: left one is dark, right one shows the sunrise
  const windowAt = (x: number) => {
    box(1.4, 1.6, 0.12, M.steel, x, 1.9, -3.66, H, false); box(1.2, 1.4, 0.05, T('#bfe0f4'), x, 1.9, -3.62, H, false);
    box(0.05, 1.4, 0.12, M.steel, x, 1.9, -3.58, H, false); box(1.2, 0.05, 0.12, M.steel, x, 1.9, -3.58, H, false);
    for (const rz of [0.78, -0.78]) { const t = box(1.8, 0.07, 0.03, M.tape, x, 1.9, -3.54, H, false); t.rotation.z = rz; }
    box(1.6, 0.08, 0.2, M.trim, x, 1.06, -3.58, H, false);
  };
  windowAt(-3.7); windowAt(3.7);
  // outside the right window: a sun that rises, a lawn and trees (they sway)
  const sunGlow = soft(new THREE.Mesh(new THREE.CircleGeometry(1.4, 24), glowMat('#ffe9a8', 0.5))); sunGlow.position.set(3.7, 1.0, -9.5); H.add(sunGlow);
  const sun = soft(new THREE.Mesh(new THREE.CircleGeometry(0.55, 24), new THREE.MeshBasicMaterial({color: '#fff1b8', fog: false}))); sun.position.set(3.7, 1.0, -9.4); H.add(sun);
  const lawn = e.add(new THREE.PlaneGeometry(60, 30), T('#7fb26a'), 0, -0.01, -22, H, false); lawn.rotation.x = -Math.PI / 2;
  const trees: THREE.Mesh[] = [];
  for (let i = 0; i < 8; i++) {
    const tg = new THREE.Group(); tg.position.set(-9 + i * 3.2, 0, -8 - (i % 2) * 3); H.add(tg);
    cyl(0.18, 2.4, T('#6b4a32'), 0, 1.2, 0, tg); const crown = e.add(new THREE.IcosahedronGeometry(1.5, 1), T(['#4f9a5a', '#5aa85e', '#3f8a52'][i % 3]), 0, 3.1, 0, tg);
    crown.userData.base = crown.position.clone(); trees.push(crown);
  }
  // the key board on the back wall, a clock, chalk columns
  const hutBoard = new THREE.Group(); hutBoard.position.set(0, 2.15, -3.62); H.add(hutBoard);
  e.add(e.tbox(3.5, 2.3, 0.08, 1), M.beam, 0, 0, 0, hutBoard, false);
  const chalk = (() => { const [c, g] = P.canvas(512, 320); g.fillStyle = '#5b4a38'; g.fillRect(0, 0, 512, 320); g.fillStyle = '#c9a070'; g.fillRect(14, 14, 484, 292);
    g.strokeStyle = 'rgba(250,246,230,.7)'; g.lineWidth = 3; for (let x = 0; x <= 6; x++) { g.beginPath(); g.moveTo(24 + x * 77, 24); g.lineTo(24 + x * 77, 296); g.stroke(); }
    g.fillStyle = 'rgba(40,30,20,.12)'; for (let i = 0; i < 40; i++) g.fillRect(rnd() * 500, rnd() * 300, 10 + rnd() * 40, 2); return c; })();
  e.add(new THREE.PlaneGeometry(3.3, 2.1), e.toon({map: P.tex(chalk)}), 0, 0, 0.05, hutBoard, false);
  board(H, 'KEYS: CIL', 0, 3.55 - 0.15, -3.6, 1.5, 0.4, {bg: '#e8dcb8', fg: '#23303a', border: '#23303a'}).position.y = 3.38;
  const hutCard = new THREE.Group(); hutCard.position.set(0, 2.15, -3.5); H.add(hutCard);
  e.add(new THREE.BoxGeometry(0.8, 0.5, 0.02), faceZ(slipMats.CARD), 0, 0, 0, hutCard); hutCard.visible = false;
  const clock = new THREE.Group(); clock.position.set(-2.1, 3.0, -3.64); H.add(clock);
  cyl(0.28, 0.06, M.cream, 0, 0, 0, clock, 24).rotation.x = Math.PI / 2; cyl(0.32, 0.04, M.beam, 0, 0, -0.02, clock, 24).rotation.x = Math.PI / 2;
  const clockHand = new THREE.Group(); clock.add(clockHand); box(0.02, 0.22, 0.02, M.dark, 0, 0.11, 0.05, clockHand, false);
  // four desks with slip piles, typewriters, index-card boxes, lamps
  const piles: THREE.Mesh[] = [], typewriters: THREE.Group[] = [];
  [-3.6, -1.2, 1.2, 3.6].forEach((x, i) => {
    box(2.0, 0.08, 0.9, M.table, x, TOP - 0.04, -2.2); for (const dx of [-0.9, 0.9]) for (const dz of [-0.35, 0.35]) box(0.08, 0.86, 0.08, M.beam, x + dx, 0.43, -2.2 + dz, H, false);
    const pile = box(0.4, 0.2, 0.3, M.paper, x - 0.7, TOP + 0.1, -2.4); pile.userData.rest = pile.position.clone(); piles.push(pile);
    const tw = new THREE.Group(); tw.position.set(x + 0.45, TOP, -2.1); H.add(tw); typewriters.push(tw);
    box(0.4, 0.14, 0.3, T('#3a3640'), 0, 0.07, 0, tw); box(0.34, 0.06, 0.1, T('#4a4650'), 0, 0.2, -0.08, tw); box(0.3, 0.012, 0.2, M.paper, 0, 0.28, -0.12, tw, false).rotation.x = -0.2;
    for (let k = 0; k < 6; k++) cyl(0.014, 0.02, M.cream, -0.14 + k * 0.056, 0.15, 0.08, tw, 6);
    box(0.28, 0.14, 0.2, T('#6b4a32'), x - 0.1, TOP + 0.07, -2.45); box(0.26, 0.02, 0.18, M.cream, x - 0.1, TOP + 0.15, -2.45, H, false);
    cyl(0.1, 0.03, M.dark, x + 0.7, TOP + 0.015, -2.5, H); const ln = box(0.02, 0.36, 0.02, M.dark, x + 0.7, TOP + 0.2, -2.5, H, false); ln.rotation.z = 0.2; ball(0.05, T('#fff3c8', {emissive: '#ffe08a', emissiveIntensity: 1}), x + 0.74, TOP + 0.38, -2.5, H, false);
  });
  // pendant bulbs (they sway)
  const pendants: THREE.Group[] = [];
  for (const [x, z] of [[-3, -1], [0, -1.2], [3, -1], [-2, 3], [2, 3.4]]) {
    const g = new THREE.Group(); g.position.set(x, 3.25, z); H.add(g);
    cyl(0.01, 0.9, M.dark, 0, -0.45, 0, g, 6); e.add(new THREE.ConeGeometry(0.34, 0.26, 16, 1, true), T('#4a6a58', {side: THREE.DoubleSide}), 0, -0.98, 0, g);
    ball(0.1, T('#fff3c8', {emissive: '#ffe08a', emissiveIntensity: 0.9}), 0, -1.05, 0, g, false); pendants.push(g);
  }
  // clutter: filing cabinets, crates, a coat stand, a shelf of ledgers, a radiator
  for (const [x, z] of [[-4.6, -3.0], [-4.6, -2.3], [4.5, -3.2]] as [number, number][]) { box(0.7, 1.3, 0.55, T('#5d6c78'), x, 0.65, z, H); for (let k = 0; k < 3; k++) box(0.6, 0.34, 0.03, T('#76868f'), x, 0.25 + k * 0.4, z + 0.29, H, false); }
  for (let i = 0; i < 4; i++) box(0.55, 0.35, 0.5, T(i % 2 ? '#a88457' : '#9a7648'), 3.9 + (i % 2) * 0.2, 0.18 + Math.floor(i / 2) * 0.36, 5.4 - (i % 2) * 0.05, H);
  box(1.8, 0.07, 0.4, M.beam, -4.7, 1.9, 0.5, H, false); for (let i = 0; i < 7; i++) box(0.18, 0.34, 0.26, T(['#6b4a32', '#4a6a58', '#8a5a3a', '#35506b'][i % 4]), -4.7, 2.1, -0.2 + i * 0.22, H, false);
  cyl(0.18, 1.0, T('#4a4650'), -4.5, 0.5, 4.2, H); cyl(0.07, 2.6, T('#3a3640'), -4.5, 2.3, 4.2, H);
  // tea trolley with a TEA 3D sign, pot, cups
  const trolley = new THREE.Group(); H.add(trolley);
  box(1.1, 0.06, 0.6, T('#7a5a3a'), 0, 0.85, 0, trolley); box(1.0, 0.06, 0.52, T('#7a5a3a'), 0, 0.35, 0, trolley);
  for (const [x, z] of [[-0.5, -0.25], [0.5, -0.25], [-0.5, 0.25], [0.5, 0.25]]) cyl(0.025, 0.85, M.steel, x, 0.43, z, trolley, 6);
  for (const x of [-0.45, 0.45]) { const w = cyl(0.14, 0.06, M.dark, x, 0.14, 0.3, trolley, 14); w.rotation.x = Math.PI / 2; }
  box(0.04, 0.5, 0.04, M.steel, -0.55, 1.1, 0.2, trolley);
  const pot = new THREE.Group(); pot.position.set(-0.15, 0.88, 0); trolley.add(pot); ball(0.13, T('#c8a56a'), 0, 0.13, 0, pot); cyl(0.05, 0.05, T('#c8a56a'), 0, 0.28, 0, pot); e.add(new THREE.CylinderGeometry(0.02, 0.04, 0.2, 8), T('#c8a56a'), 0.18, 0.18, 0, pot).rotation.z = -0.9;
  const trolSign = board(trolley, 'TEA 3D', 0, 0.6, 0.31, 0.85, 0.3, {bg: '#f4e3b5', fg: '#7a2f2a', border: '#7a2f2a'}); trolSign.scale.setScalar(0.9);
  const cups: THREE.Group[] = [], teaSteam: THREE.Mesh[] = [];
  for (let i = 0; i < 5; i++) {
    const c = new THREE.Group(); H.add(c); cyl(0.05, 0.08, M.cream, 0, 0.04, 0, c, 10); e.add(new THREE.TorusGeometry(0.03, 0.01, 6, 10), M.cream, 0.06, 0.04, 0, c, false); c.visible = false; cups.push(c);
  }
  for (let i = 0; i < 8; i++) { const m = soft(new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), new THREE.MeshBasicMaterial({color: '#ffffff', transparent: true, opacity: 0.5, depthWrite: false}))); m.visible = false; S.add(m); teaSteam.push(m); }
  const steam: THREE.Mesh[] = [];
  for (let i = 0; i < 6; i++) { const m = soft(new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), new THREE.MeshBasicMaterial({color: '#ffffff', transparent: true, opacity: 0.5, depthWrite: false}))); H.add(m); steam.push(m); }
  // the big trick slip (CIL CIL), highlight cells 1 and 4, the red ring, the padlock
  const bigSlip = new THREE.Group(); H.add(bigSlip);
  e.add(new THREE.BoxGeometry(1.2, 0.02, 0.4), slipMats.CC, 0, 0, 0, bigSlip);
  const glowCell = () => { const m = soft(new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.01, 0.34), new THREE.MeshBasicMaterial({color: '#fff08a', transparent: true, opacity: 0.0, depthWrite: false}))); bigSlip.add(m); return m; };
  const glow1 = glowCell(), glow4 = glowCell(); glow1.position.set(-0.5, 0.015, 0); glow4.position.set(0.1, 0.015, 0);
  bigSlip.visible = false;
  const ring = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({color: ACCENT})); ring.visible = false; S.add(ring);
  const padlock = new THREE.Group(); H.add(padlock); box(0.5, 0.4, 0.2, T('#d9a93a'), 0, 0, 0, padlock); cyl(0.05, 0.22, T('#f4d878'), 0, 0, 0.11, padlock, 8).rotation.x = Math.PI / 2;
  const shackle = e.add(new THREE.TorusGeometry(0.2, 0.05, 8, 16, Math.PI), M.steel, 0, 0.2, 0, padlock); padlock.visible = false;
  const pipe = new THREE.Group(); S.add(pipe); pipe.visible = false;
  box(0.26, 0.03, 0.03, T('#5a3a22'), -0.13, 0, 0, pipe, false); cyl(0.05, 0.1, T('#4a2e1a'), -0.27, 0.05, 0, pipe, 10);
  const hutFlies: THREE.Mesh[] = [];
  for (let i = 0; i < 6; i++) { const m = soft(new THREE.Mesh(new THREE.SphereGeometry(0.014, 6, 5), new THREE.MeshBasicMaterial({color: '#fff6d0'}))); H.add(m); hutFlies.push(m); }

  // =============== TENT (night) ===============
  const Tn = grp(TENT);
  const ground = e.add(new THREE.PlaneGeometry(60, 40), e.texMat(P.sidewalk(47), 6, 4, '#8a7a6a'), 0, -0.01, -6, Tn, false); ground.rotation.x = -Math.PI / 2;
  const tx = (x: number) => x;  // readability
  box(0.1, 3.2, 8, M.canvas, tx(-4), 1.6, 0.0, Tn, false); box(0.1, 3.2, 8, M.canvas, tx(4), 1.6, 0.0, Tn, false);
  box(3.0, 3.2, 0.1, M.canvas, -2.5, 1.6, -3.2, Tn, false); box(3.0, 3.2, 0.1, M.canvas, 2.5, 1.6, -3.2, Tn, false); box(2.2, 1.2, 0.1, M.canvas, 0, 2.6, -3.2, Tn, false);
  for (const sx of [-1, 1]) { const r = box(5.2, 0.1, 9, M.canvas2, sx * 2.0, 3.55, 0, Tn, false); r.rotation.z = -sx * 0.42; }
  for (const x of [-3.9, -1.5, 1.5, 3.9]) { const b = box(0.12, 0.12, 9, M.beam, x * 0.5, 3.9, 0, Tn, false); b.userData.keep = 1; }
  // doorway at the back: moonlit field, hills, trees, a moon, stars
  const hills = e.add(new THREE.PlaneGeometry(60, 12), T('#3a5a58'), 0, 1.5, -14, Tn, false);
  const moon = soft(new THREE.Mesh(new THREE.CircleGeometry(1.2, 24), new THREE.MeshBasicMaterial({color: '#f6f3dc', fog: false}))); moon.position.set(-6, 9, -30); Tn.add(moon); void hills;
  for (let i = 0; i < 24; i++) { const s = soft(new THREE.Mesh(new THREE.CircleGeometry(0.1 + rnd() * 0.12, 6), new THREE.MeshBasicMaterial({color: '#fffbe0', fog: false}))); s.position.set(-20 + rnd() * 40, 7 + rnd() * 8, -30); Tn.add(s); }
  for (let i = 0; i < 6; i++) { const g = new THREE.Group(); g.position.set(-8 + i * 3.4, 0, -9 - (i % 2) * 2); Tn.add(g); cyl(0.15, 2, T('#3a2a22'), 0, 1, 0, g, 6); e.add(new THREE.ConeGeometry(1.1, 3, 8), T('#2f6a52'), 0, 3, 0, g); }
  // the desk, crates, radio set, sacks, bunting
  const TT = 0.6;                                // the characters' heads sit at ~1.25 m: the tent desk is low so the Enigma never hides a face
  box(2.4, 0.08, 1.0, M.table, -0.6, TT - 0.04, -1.9, Tn); for (const dx of [-1.1, 1.1]) for (const dz of [-0.4, 0.4]) box(0.08, TT - 0.04, 0.08, M.beam, -0.6 + dx, (TT - 0.04) / 2, -1.9 + dz, Tn, false);
  for (let i = 0; i < 5; i++) box(0.6, 0.45, 0.5, T(i % 2 ? '#a88457' : '#9a7648'), 2.8 - (i % 3) * 0.1, 0.23 + Math.floor(i / 3) * 0.45, -2.4 + (i % 2) * 0.6, Tn);
  box(0.9, 0.5, 0.4, T('#4a5a48'), -3.0, 0.55, -2.4, Tn); cyl(0.1, 0.05, T('#d8d2c0'), -3.0, 0.83, -2.3, Tn).rotation.x = Math.PI / 2; box(1.0, 0.5, 0.5, T('#7a6a50'), -3.0, 0.25, -2.4, Tn);
  for (let i = 0; i < 3; i++) ball(0.35, T('#b8a888'), -3.3 + i * 0.6, 0.2, -0.4 + (i % 2) * 0.5, Tn).scale.set(1, 0.7, 0.9);
  for (let i = 0; i < 14; i++) { const f = box(0.3, 0.22, 0.02, T(['#f2c53a', '#e58aa6', '#4a8ac0', '#f4f0e6'][i % 4]), -3.8 + i * 0.58, 3.0 - 0.1 * Math.sin((i / 13) * Math.PI) - 0.4 * (i % 2 ? 0 : 0), 2.8, Tn, false); f.rotation.z = (i % 2 ? 1 : -1) * 0.2; }
  // the Enigma (big enough to read at 9:16), lampboard, keys, three rotors
  const enig = new THREE.Group(); enig.position.set(-0.6, TT, -1.8); enig.scale.setScalar(1.1); Tn.add(enig);
  box(0.82, 0.16, 0.56, T('#3a3640'), 0, 0.08, 0, enig); box(0.8, 0.2, 0.3, T('#2f2c36'), 0, 0.23, -0.14, enig).rotation.x = -0.1;
  const lampOn = T('#fff2a0', {emissive: '#ffe07a', emissiveIntensity: 1.3}), lampOff = T('#8a8470');
  const lamps: THREE.Mesh[] = [], keys: THREE.Mesh[] = [];
  ['QWERTZUIO', 'ASDFGHJK', 'PYXCVBNML'].forEach((row, ri) => row.split('').forEach((ch, ci) => {
    const x = (ci - (row.length - 1) / 2) * 0.078;
    const l = e.add(new THREE.CylinderGeometry(0.026, 0.026, 0.02, 12), lampOff, x, 0.255 + ri * 0.012, -0.03 + ri * 0.06, enig, false); l.userData.ch = ch; lamps.push(l);
    const k = e.add(new THREE.CylinderGeometry(0.03, 0.03, 0.03, 12), T('#d8d2c0'), x, 0.19, 0.12 + ri * 0.06, enig, false); k.userData.ch = ch; k.userData.y0 = 0.19; keys.push(k);
  }));
  const rotorsT: THREE.Mesh[] = [];
  for (let i = 0; i < 3; i++) { const r = e.add(new THREE.CylinderGeometry(0.075, 0.075, 0.05, 16), T(['#d8d2c0', '#b8c4cc', '#d8d2c0'][i]), -0.1 + i * 0.1, 0.36, -0.2, enig); r.rotation.x = Math.PI / 2; rotorsT.push(r); }
  board(Tn, 'UNBREAKABLE', -0.6, 2.7, -1.9, 2.2, 0.55, {bg: '#e8dcb8', fg: '#23303a', border: '#23303a'});
  for (const dx of [-1.0, 1.0]) cyl(0.012, 1.0, M.dark, -0.6 + dx, 3.2, -1.9, Tn, 5);
  // the hook sign: on a post by the desk
  cyl(0.04, 1.4, M.beam, -1.9, 0.7, -2.3, Tn, 6);
  const hook = board(Tn, 'RANDOM KEYS? NOPE', -1.9, 1.6, -2.24, 1.3, 0.52, {bg: '#f4e3b5', fg: '#7a2f2a', border: '#2a2030'}); hook.rotation.z = -0.05;
  // the pole with the photo, the lantern, the moths
  const pole = cyl(0.09, 3.6, M.beam, 2.5, 1.8, -1.5, Tn, 8);
  const photo = new THREE.Group(); photo.position.set(2.5, 1.55, -1.38); Tn.add(photo);
  const [pc, pg] = P.canvas(128, 160); pg.fillStyle = '#f4ecd6'; pg.fillRect(0, 0, 128, 160); pg.fillStyle = '#d8c4a0'; pg.fillRect(10, 10, 108, 118);
  pg.fillStyle = '#fbf6ea'; pg.beginPath(); pg.ellipse(64, 62, 30, 34, 0, 0, 7); pg.fill(); pg.fillStyle = '#6b4a32'; pg.beginPath(); pg.ellipse(64, 40, 34, 24, 0, Math.PI, 0); pg.fill();
  pg.fillStyle = '#e0508a'; pg.beginPath(); pg.ellipse(64, 86, 12, 5, 0, 0, 7); pg.fill(); pg.fillStyle = '#2a2630'; pg.fillRect(52, 56, 5, 8); pg.fillRect(72, 56, 5, 8); pg.fillStyle = '#e0508a'; pg.font = '30px "Lilita One"'; pg.fillText('♥', 50, 152);
  e.add(new THREE.BoxGeometry(0.34, 0.44, 0.02), [T('#3a2a22'), T('#3a2a22'), T('#3a2a22'), T('#3a2a22'), e.toon({map: P.tex(pc)}), T('#3a2a22')], 0, 0, 0, photo, false);
  const photoGlow = soft(new THREE.Mesh(new THREE.CircleGeometry(0.5, 20), glowMat('#ffd6e8', 0))); photoGlow.position.set(2.5, 1.55, -1.3); Tn.add(photoGlow);
  const lantern = ball(0.12, T('#fff3c8', {emissive: '#ffe08a', emissiveIntensity: 1.2}), 1.55, 2.62, -1.15, Tn, false);
  e.add(new THREE.CylinderGeometry(0.15, 0.15, 0.06, 10), M.dark, 1.55, 2.76, -1.15, Tn, false); e.add(new THREE.CylinderGeometry(0.14, 0.14, 0.05, 10), M.dark, 1.55, 2.48, -1.15, Tn, false);
  cyl(0.008, 0.9, M.dark, 1.55, 3.25, -1.15, Tn, 4);
  const lanternGlow = soft(new THREE.Mesh(new THREE.SphereGeometry(0.75, 14, 10), glowMat('#ffe6a0', 0.16))); lanternGlow.position.copy(lantern.position); Tn.add(lanternGlow);
  const moths: THREE.Group[] = [];
  for (let i = 0; i < 4; i++) { const g = new THREE.Group(); Tn.add(g); for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.CircleGeometry(0.05, 6), new THREE.MeshBasicMaterial({color: '#eae0c8', side: THREE.DoubleSide})); w.position.x = s * 0.04; w.userData.ndSkip = true; w.userData.wing = s; g.add(w); } moths.push(g); }
  const morse = new THREE.Group(); morse.position.set(0.3, TT, -1.2); Tn.add(morse); box(0.3, 0.05, 0.2, T('#3a3640'), 0, 0.025, 0, morse); const lever = box(0.22, 0.02, 0.04, M.brass, 0, 0.07, 0, morse, false); lever.name = 'lever'; ball(0.03, T('#2a2630'), 0.1, 0.1, 0, morse, false);
  box(0.4, 0.3, 0.3, T('#4a5a48'), 1.9, 1.2 + 0.25, -2.6, Tn);
  // the heart note: a paper with a pink heart, pops up beside the keys
  const note = new THREE.Group(); note.position.set(0.15, TT + 0.02, -1.15); Tn.add(note);
  box(0.5, 0.02, 0.36, M.paper, 0, 0, 0, note); const nh = new THREE.Mesh(heartGeo(0.3), T('#e0508a')); nh.position.set(0, 0.14, 0); note.add(nh); note.visible = false;
  const tentFlies: THREE.Mesh[] = [];
  for (let i = 0; i < 6; i++) { const m = soft(new THREE.Mesh(new THREE.SphereGeometry(0.014, 6, 5), new THREE.MeshBasicMaterial({color: '#fff6d0'}))); Tn.add(m); tentFlies.push(m); }

  // =============== PARK (sunrise) ===============
  const Pk = grp(PARK);
  const grass = e.add(new THREE.PlaneGeometry(80, 60), T('#7fb26a'), 0, -0.01, -10, Pk, false); grass.rotation.x = -Math.PI / 2;
  const pth = e.add(new THREE.PlaneGeometry(3, 40), T('#d8c8a0'), -1.2, 0.0, -2, Pk, false); pth.rotation.x = -Math.PI / 2; pth.rotation.z = 1.1;
  const pond = e.add(new THREE.CylinderGeometry(3.3, 3.3, 0.06, 28), T('#5aa8d8'), 5.5, 0.02, -2.6, Pk, false); e.add(new THREE.TorusGeometry(3.3, 0.14, 6, 28), T('#b8a888'), 5.5, 0.06, -2.6, Pk, false).rotation.x = Math.PI / 2; void pond;
  const ripples: THREE.Mesh[] = [];
  for (let i = 0; i < 3; i++) { const r = soft(new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 24), new THREE.MeshBasicMaterial({color: '#ffffff', transparent: true, opacity: 0.4, side: THREE.DoubleSide, depthWrite: false}))); r.rotation.x = -Math.PI / 2; r.position.set(5.5 + (i - 1) * 0.9, 0.07, -2.6 + (i - 1) * 0.5); Pk.add(r); ripples.push(r); }
  // the mansion and the brick huts with panelled doors
  e.add(e.tbox(14, 6, 3, 2), M.brick, -8, 3, -16, Pk); e.add(new THREE.ConeGeometry(8, 3, 4), T('#6a4a58'), -8, 7.5, -16, Pk).rotation.y = Math.PI / 4;
  for (let i = 0; i < 6; i++) for (const y of [2, 4.6]) box(0.9, 1.4, 0.1, T('#f2d890', {emissive: '#e8b860', emissiveIntensity: 0.4}), -13 + i * 2.1, y, -14.45, Pk, false);
  cyl(0.4, 2.5, M.brick, -4.5, 8.4, -16, Pk, 6);
  const smoke: THREE.Mesh[] = [];
  for (let i = 0; i < 8; i++) { const m = soft(new THREE.Mesh(new THREE.SphereGeometry(0.4, 8, 6), new THREE.MeshBasicMaterial({color: '#f0e8e0', transparent: true, opacity: 0.6, depthWrite: false}))); Pk.add(m); smoke.push(m); }
  for (const x of [-2.5, 1.5, 5.5]) { e.add(e.tbox(3, 2.8, 2.4, 2), M.brick, x, 1.4, -8.5, Pk); box(3.3, 0.2, 2.7, T('#5a4a58'), x, 2.9, -8.5, Pk, false); box(0.9, 2.1, 0.12, T('#5c7a68'), x, 1.05, -7.25, Pk, false); box(0.7, 0.6, 0.14, T('#4c6858'), x, 1.6, -7.24, Pk, false); }
  board(Pk, 'HUT SIX', 1.5, 2.55, -7.15, 1.2, 0.4, {bg: '#e8dcb8', fg: '#23303a', border: '#23303a'});
  // trees, bushes, flowers, a stone table for the ball and the mug
  for (let i = 0; i < 9; i++) { const g = new THREE.Group(); g.position.set(-16 + i * 4.5, 0, -11 - (i % 3) * 2); Pk.add(g); cyl(0.2, 2.6, T('#6b4a32'), 0, 1.3, 0, g, 8); e.add(new THREE.IcosahedronGeometry(1.6, 1), T(['#4f9a5a', '#5aa85e', '#7ab85a'][i % 3]), 0, 3.4, 0, g); }
  for (let i = 0; i < 30; i++) { const c = ['#f2c53a', '#e58aa6', '#f4f0e6', '#9a7ac8'][i % 4]; const fx = -9 + rnd() * 20, fz = -3 + rnd() * 9; cyl(0.01, 0.2, T('#4a8a4a'), fx, 0.1, fz, Pk, 4); ball(0.06, T(c), fx, 0.22, fz, Pk, false); }
  const parkTable = new THREE.Group(); parkTable.position.set(-0.4, 0, 0.6); Pk.add(parkTable);
  box(1.8, 0.1, 0.8, T('#b8b0a0'), 0, TOP - 0.05, 0, parkTable); for (const x of [-0.7, 0.7]) box(0.2, 0.85, 0.7, T('#a8a090'), x, 0.42, 0, parkTable, false);
  const pball = ball(0.16, T('#6aa8e8', {emissive: '#2a4a78', emissiveIntensity: 0.25}), -0.4, TOP + 0.16, 0, parkTable);
  const mug = new THREE.Group(); mug.position.set(0.45, TOP, 0); parkTable.add(mug); cyl(0.11, 0.2, T('#e8b830'), 0, 0.1, 0, mug, 14); e.add(new THREE.TorusGeometry(0.07, 0.025, 6, 12), T('#e8b830'), 0.13, 0.1, 0, mug);
  // bikes: one parked at a rack with the 1234 lock, two ride the path
  const makeBike = (col: string) => {
    const b = new THREE.Group(); Pk.add(b);
    for (const x of [-0.45, 0.45]) { const w = e.add(new THREE.TorusGeometry(0.33, 0.03, 6, 20), M.dark, x, 0.36, 0, b); w.userData.wheel = 1; for (let k = 0; k < 4; k++) { const sp = box(0.66, 0.01, 0.01, M.steel, x, 0.36, 0, b, false); sp.rotation.z = (k * Math.PI) / 4; sp.userData.wheel = 1; } }
    const fr = (a: V3, c: V3) => { const L = Math.hypot(c[0] - a[0], c[1] - a[1]), m = box(L, 0.04, 0.04, T(col), (a[0] + c[0]) / 2, (a[1] + c[1]) / 2, 0, b, false); m.rotation.z = Math.atan2(c[1] - a[1], c[0] - a[0]); };
    fr([-0.45, 0.36, 0], [0, 0.36, 0]); fr([0, 0.36, 0], [0.1, 0.72, 0]); fr([-0.45, 0.36, 0], [0.1, 0.72, 0]); fr([0.1, 0.72, 0], [0.38, 0.74, 0]); fr([0.38, 0.74, 0], [0.45, 0.36, 0]); fr([0, 0.36, 0], [0.38, 0.74, 0]);
    box(0.2, 0.05, 0.1, M.dark, -0.05, 0.78, 0, b, false); box(0.04, 0.04, 0.4, M.dark, 0.38, 0.8, 0, b, false);
    return b;
  };
  const bikes = [makeBike('#4a8ac0'), makeBike('#d8843a'), makeBike('#5aa86a')];
  const lockBike = makeBike('#e8b830'); lockBike.position.set(-2.9, 0, -1.2); lockBike.rotation.y = 0.5;
  for (const x of [-3.5, -3.2, -2.6, -2.3]) cyl(0.02, 0.5, M.steel, x, 0.25, -2.4, Pk, 5);   // bike rack
  box(1.4, 0.04, 0.04, M.steel, -2.9, 0.5, -2.4, Pk, false);
  const lockG = new THREE.Group(); lockG.position.set(0.2, 0.38, 0.06); lockBike.add(lockG);
  box(0.36, 0.2, 0.12, T('#3a3640'), 0, 0, 0, lockG);
  const lockDials: THREE.Mesh[] = [];
  const dialTex = (() => { const [c, g] = P.canvas(64, 320); g.fillStyle = '#f4ecd6'; g.fillRect(0, 0, 64, 320); g.fillStyle = '#2a2630'; g.font = '40px "Lilita One"'; g.textAlign = 'center'; g.textBaseline = 'middle'; for (let i = 0; i < 10; i++) g.fillText(String(i), 32, 16 + i * 32); return c; })();
  for (let i = 0; i < 4; i++) { const d = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.06, 14), [e.toon({map: P.tex(dialTex)}), T('#2a2630'), T('#2a2630')]); d.rotation.x = Math.PI / 2; d.position.set(-0.12 + i * 0.08, 0, 0.07); d.rotation.y = 0; d.castShadow = true; lockG.add(d); lockDials.push(d); }
  const lockShackle = e.add(new THREE.TorusGeometry(0.1, 0.025, 6, 12, Math.PI), M.steel, 0, 0.1, 0, lockG);
  const birds: THREE.Group[] = [];
  for (let i = 0; i < 5; i++) { const b = new THREE.Group(); b.position.set(-3 + i * 2.2, 0.18, 2.6 + (i % 2)); Pk.add(b); ball(0.12, T(['#8a6a4a', '#5a7aa8', '#d8843a'][i % 3]), 0, 0.12, 0, b, false); const hd = ball(0.07, T('#3a2a22'), 0.12, 0.22, 0, b, false); hd.name = 'head'; box(0.07, 0.02, 0.02, T('#f2c53a'), 0.2, 0.22, 0, b, false); birds.push(b); }

  // =============== WALL + CUTAWAY (stage) ===============
  const Wl = grp(WALL);
  e.add(e.tbox(30, 0.2, 14, 2), M.floor, 7, -0.1, 1, Wl, false); e.add(e.tbox(30, 5, 0.2, 2), M.wall, 7, 2.4, -4.6, Wl, false);
  e.add(e.tbox(0.2, 5, 14, 2), M.wall, -8, 2.4, 1, Wl, false); e.add(e.tbox(0.2, 5, 14, 2), M.wall, 22, 2.4, 1, Wl, false); e.add(e.tbox(30, 0.2, 14, 2), M.plaster, 7, 5, 1, Wl, false); e.add(e.tbox(30, 5, 0.2, 2), M.wall, 7, 2.4, 8.4, Wl, false);
  const wallBoard = new THREE.Group(); wallBoard.position.set(0, 2.45, -4.35); Wl.add(wallBoard);
  e.add(e.tbox(7.2, 3.9, 0.12, 1), M.beam, 0, 0, 0, wallBoard, false);
  const wcork = (() => { const [c, g] = P.canvas(512, 280); g.fillStyle = '#c9a070'; g.fillRect(0, 0, 512, 280); const r = P.rng(5); g.fillStyle = 'rgba(90,60,30,.15)'; for (let i = 0; i < 180; i++) g.fillRect(r() * 512, r() * 280, 3 + r() * 6, 2 + r() * 4);
    g.strokeStyle = 'rgba(250,246,230,.65)'; g.lineWidth = 3; for (let x = 1; x < 8; x++) { g.beginPath(); g.moveTo(x * 64, 10); g.lineTo(x * 64, 270); g.stroke(); } return c; })();
  e.add(new THREE.PlaneGeometry(7.0, 3.7), e.toon({map: P.tex(wcork)}), 0, 0, 0.07, wallBoard, false);
  board(Wl, 'KEYS: CIL', 0, 4.7, -4.35, 2.4, 0.6, {bg: '#e8dcb8', fg: '#23303a', border: '#23303a'});
  const wallSlips: THREE.Mesh[] = [], wallHearts: THREE.Mesh[] = [], wallFlutter: THREE.Mesh[] = [];
  const COLS = 9, ROWS = 5;
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const i = r * COLS + c, sm = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.5, 0.012), faceZ(slipMats.CIL));
    sm.position.set(-3.1 + c * 0.77 + (rnd() - 0.5) * 0.1, 2.45 - 1.55 + r * 0.7 + 0.1, -4.25); sm.rotation.z = (rnd() - 0.5) * 0.18; sm.visible = false; sm.userData.base = sm.rotation.z; Wl.add(sm); wallSlips.push(sm); sm.castShadow = true;
    if (i % 2 === 0) wallFlutter.push(sm);
    if (i % 3 === 1) { const h = new THREE.Mesh(heartG, T(['#e0508a', '#f27aa8'][i % 2])); h.position.set(sm.position.x + 0.2, sm.position.y + 0.17, -4.2); h.scale.setScalar(0.55); h.rotation.z = (rnd() - 0.5) * 0.3; h.visible = false; Wl.add(h); wallHearts.push(h); }
    for (const [dx, dy] of [[-0.25, 0.2]]) { const pin = ball(0.025, T(['#c8503a', '#4a8ac0', '#f2c53a'][i % 3]), sm.position.x + dx, sm.position.y + dy, -4.23, Wl, false); pin.visible = false; sm.userData.pin = pin; }
  }
  e.wire([WALL[0] - 3.2, 3.6, -4.2], [WALL[0] + 3.2, 3.9, -4.2], 0.35, 0.012, T('#3a5a8a'));
  const wallPin = new THREE.Group(); wallPin.position.set(2.8, 3.4, -4.2); Wl.add(wallPin); e.add(new THREE.BoxGeometry(0.62, 0.5, 0.02), faceZ(slipMats.CIL), 0, 0, 0, wallPin); wallPin.visible = false;
  const wClock = new THREE.Group(); wClock.position.set(-6.0, 3.8, -4.45); Wl.add(wClock);
  cyl(0.45, 0.06, M.cream, 0, 0, 0, wClock, 24).rotation.x = Math.PI / 2; cyl(0.5, 0.04, M.beam, 0, 0, -0.02, wClock, 24).rotation.x = Math.PI / 2;
  const wallClock = new THREE.Group(); wClock.add(wallClock); box(0.03, 0.36, 0.02, M.dark, 0, 0.18, 0.05, wallClock, false);
  for (const x of [-3, 3]) for (const dx of [0, 2]) { const g = new THREE.Group(); g.position.set(x + dx * 0.0, 4.4, 1 + dx * 0.4); Wl.add(g); cyl(0.01, 0.6, M.dark, 0, -0.2, 0, g, 6); ball(0.12, T('#fff3c8', {emissive: '#ffe08a', emissiveIntensity: 1}), 0, -0.55, 0, g, false); }
  box(2.6, 0.1, 1.0, M.table, -5.2, TOP - 0.05, -2.4, Wl); for (let i = 0; i < 6; i++) box(0.4, 0.014, 0.28, M.paper, -5.2 + (i % 3) * 0.3, TOP + 0.01 + i * 0.013, -2.4, Wl, false);
  // cutaway stage (x 12): a giant Enigma with three big rotors and a row of cards
  const Xs = new THREE.Group(); Xs.position.set(XRAY[0] - WALL[0], 0, 0); Wl.add(Xs);
  box(5.5, 0.12, 2.6, M.table, 0, TOP - 0.06, -1.2, Xs); for (const dx of [-2.5, 2.5]) for (const dz of [-0.4, 0.4]) box(0.12, 0.86, 0.12, M.beam, dx, 0.43, -1.2 + dz, Xs, false);
  box(2.9, 0.4, 1.3, T('#3a3640'), 0, TOP + 0.2, -1.5, Xs); box(2.8, 0.7, 0.2, T('#2f2c36'), 0, TOP + 0.75, -2.0, Xs);
  const rotors: THREE.Mesh[] = [], rotorRings: THREE.Mesh[] = [];
  const rotorTex = (hue: number) => { const [c, g] = P.canvas(256, 128); g.fillStyle = `hsl(${hue},45%,70%)`; g.fillRect(0, 0, 256, 128); g.fillStyle = '#2a2630'; g.font = '56px "Lilita One"'; g.textAlign = 'center'; g.textBaseline = 'middle'; for (let i = 0; i < 8; i++) g.fillText('ABCDEFGHJKLMNOPQRSTUVWXYZ'[i * 3], i * 32 + 16, 64); return c; };
  [0, 1, 2].forEach((i) => {
    const r = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.34, 28), [e.toon({map: P.tex(rotorTex(30 + i * 90))}), T('#cfc7b0'), T('#cfc7b0')]); r.rotation.z = Math.PI / 2; r.rotation.x = 0;
    r.position.set(-0.95 + i * 0.95, TOP + 1.25, -1.6); r.castShadow = true; Xs.add(r); rotors.push(r);
    const rg = e.add(new THREE.TorusGeometry(0.64, 0.035, 6, 28), M.brass, -0.95 + i * 0.95, TOP + 1.25, -1.6, Xs, false); rg.rotation.y = Math.PI / 2; rotorRings.push(rg);
  });
  for (let i = 0; i < 6; i++) e.wire([-1.3 + i * 0.5, TOP + 0.5, -1.0], [-1.3 + ((i * 2) % 6) * 0.5, TOP + 0.5, -1.0], 0.2, 0.02, T(['#4a8ac0', '#d8843a', '#5aa86a'][i % 3]), Xs);
  const dropCards: THREE.Group[] = [];
  for (let i = 0; i < 4; i++) { const g = new THREE.Group(); Xs.add(g); e.add(new THREE.BoxGeometry(0.66, 0.02, 0.44), slipMats.CARD, 0, 0, 0, g); g.visible = false; dropCards.push(g); }

  return {e, slips, hearts, puffs, sparks, slipMats, pendants, clockHand, steam, trees, sun, sunGlow, piles, trolley, cups, teaSteam, hutBoard, hutCard, padlock, shackle, bigSlip, glow1, glow4, ring, typewriters, hutFlies,
    lantern, lanternGlow, moths, lamps, keys, lampOn, lampOff, photoGlow, note, morse, rotorsT, pole, tentFlies,
    bikes, lockBike, lockDials, lockShackle, birds, ripples, smoke, ball: pball, mug, parkTable,
    wallSlips, wallHearts, wallClock, wallBoard, rotors, rotorRings, dropCards, wallPin, wallFlutter, pipe};
}
