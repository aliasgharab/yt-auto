// World for "passfolder": the attic den, the studio lobby, the open-plan office, the same office in the blackout,
// a server corridor (racks on one side, doors on the other) and the inside of a hard drive. Sets stand 80 m apart on x.
import * as THREE from 'three';
import {ToonEngine} from '../../toon/engine';
import * as P from '../../toon/paint';
import {V3} from '../../toon/motion';

export const ATT: V3 = [0, 0, 0], LOB: V3 = [80, 0, 0], OFF: V3 = [160, 0, 0], BLK: V3 = [240, 0, 0], COR: V3 = [320, 0, 0], DRV: V3 = [400, 0, 0];
/** Errata's accent red: ONLY the one hand-drawn ring on the folder uses it */
export const ACCENT = '#FF2A2A';
const SKULL_RED = '#d62a3a';
export const COUNTS = {office: 9, bird: 9, sheet: 4, file: 10, coin: 26, key: 4, paper: 14};

export type World = {
  folderAtt: THREE.Group; folderLid: THREE.Object3D; sheets: THREE.Mesh[]; cursor: THREE.Group; vault: THREE.Group; vaultGlow: THREE.Mesh; fan: THREE.Group;
  cursors: THREE.Mesh[]; attScreens: THREE.Mesh[]; files: THREE.Mesh[]; bag: THREE.Group; hookBanner: THREE.Group;
  posterRoll: THREE.Group; revolve: THREE.Group; letter: THREE.Group; coins: THREE.Mesh[]; bucket: THREE.Group;
  offScreens: THREE.Mesh[]; offRowOf: number[]; clockHand: THREE.Object3D; flicker: THREE.Mesh; lightOn: THREE.Material; lightOff: THREE.Material;
  scr: {code: THREE.Material; skull: THREE.Material; black: THREE.Material; skullBlack: THREE.Material};
  blkScreens: THREE.Mesh[]; papers: THREE.Mesh[]; lampGlow: THREE.Mesh; birds: THREE.Group[]; laptop: THREE.Group; poster: THREE.Group; map: THREE.Group; mapRing: THREE.Mesh;
  hero: THREE.Group; heroFolderLid: THREE.Object3D; skull: THREE.Group; skullGlow: THREE.Mesh;
  doors: THREE.Object3D[]; key: THREE.Group; keyGlow: THREE.Mesh; cheese: THREE.Group;
  page: THREE.Group; scribble: THREE.Mesh; pen: THREE.Group; platter: THREE.Object3D; ring: THREE.Mesh; wipeLines: THREE.Mesh[]; spark: THREE.Group; racks: THREE.Mesh[];
};

export function buildWorld(e: ToonEngine): World {
  const T = (c: string, extra: THREE.MeshToonMaterialParameters = {}) => e.toon({color: c, ...extra});
  const S = e.scene;
  const glow = (c: string, i = 0.7) => T(c, {emissive: c, emissiveIntensity: i});
  const box = (p: THREE.Object3D, w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number) => e.add(e.tbox(w, h, d, 1), m, x, y, z, p);
  const plane = (p: THREE.Object3D, w: number, h: number, m: THREE.Material, x: number, y: number, z: number, cast = false) => e.add(new THREE.PlaneGeometry(w, h), m, x, y, z, p, cast);
  const signMat = (text: string, o: Parameters<typeof P.sign>[1]) => e.toon({map: P.tex(P.sign(text, o)), side: THREE.DoubleSide});
  const board = (p: THREE.Object3D, text: string, x: number, y: number, z: number, w: number, h: number, o: Parameters<typeof P.sign>[1] = {}) => {
    const g = new THREE.Group(); g.position.set(x, y, z); p.add(g);
    box(g, w + 0.1, h + 0.1, 0.08, T('#2a2432'), 0, 0, 0);
    const face = plane(g, w, h, signMat(text, {w: Math.round((512 * w) / h / 2) * 2, h: 256, aged: false, ...o}), 0, 0, 0.05); face.userData.ndSkip = false; return g;
  };
  const group = (O: V3) => { const g = new THREE.Group(); g.position.set(...O); S.add(g); return g; };
  const M = {
    planks: e.texMat(P.planks(9), 1, 1), plaster: e.texMat(P.plaster(6, 40, 82), 1, 1), plasterBlue: e.texMat(P.plaster(7, 215, 74), 1, 1), brick: e.texMat(P.brick(2, 22, 36, 50), 1, 1),
    wood: T('#8a5a3a'), woodDark: T('#5a3a2a'), dark: T('#2a2432'), beige: T('#d9cdb0'), grey: T('#9aa3ad'), white: T('#f6f1e6'), metal: T('#aab4be'),
    yellow: T('#f2c23a'), green: T('#3f9a6a'), blue: T('#3f78c8'), orange: T('#ee8a3a'), pink: T('#e86aa0'), purple: T('#7a54c8'),
  };
  const marble = (() => {
    const [c, g] = P.canvas(256, 256);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.fillStyle = (i + j) % 2 ? '#efe9e0' : '#c9c2d4'; g.fillRect(i * 64, j * 64, 64, 64); }
    g.strokeStyle = 'rgba(90,80,110,.35)'; g.lineWidth = 2; const r = P.rng(5);
    for (let k = 0; k < 14; k++) { g.beginPath(); g.moveTo(r() * 256, r() * 256); g.lineTo(r() * 256, r() * 256); g.stroke(); }
    return e.toon({map: P.tex(c, 3, 3)});
  })();
  const carpet = (() => { const [c, g] = P.canvas(128, 128); g.fillStyle = '#6a7ea8'; g.fillRect(0, 0, 128, 128); const r = P.rng(8);
    for (let k = 0; k < 400; k++) { g.fillStyle = r() > 0.5 ? 'rgba(255,255,255,.07)' : 'rgba(0,0,40,.08)'; g.fillRect(r() * 128, r() * 128, 3, 3); } return e.toon({map: P.tex(c, 4, 4)}); })();

  // ---------- screens (canvas) ----------
  const screenCanvas = (kind: 'code' | 'skull' | 'skullBlack' | 'black' | 'desk') => {
    const [c, g] = P.canvas(320, 200);
    g.fillStyle = kind === 'code' ? '#10261c' : kind === 'desk' ? '#2f78c8' : kind === 'skull' ? '#3a0a12' : '#050506'; g.fillRect(0, 0, 320, 200);
    if (kind === 'code') { const r = P.rng(3); g.fillStyle = '#5be08a'; for (let i = 0; i < 9; i++) g.fillRect(14, 16 + i * 20, 40 + r() * 200, 8); }
    if (kind === 'desk') { g.fillStyle = 'rgba(255,255,255,.15)'; g.fillRect(0, 170, 320, 30); }
    if (kind === 'skull' || kind === 'skullBlack') {
      g.fillStyle = SKULL_RED; g.beginPath(); g.ellipse(160, 78, 50, 46, 0, 0, 7); g.fill(); g.fillRect(132, 108, 56, 30);
      g.fillStyle = kind === 'skull' ? '#3a0a12' : '#050506'; g.beginPath(); g.ellipse(140, 78, 13, 16, 0, 0, 7); g.ellipse(180, 78, 13, 16, 0, 0, 7); g.fill();
      g.beginPath(); g.moveTo(160, 92); g.lineTo(152, 108); g.lineTo(168, 108); g.fill(); for (let i = 0; i < 5; i++) g.fillRect(136 + i * 11, 124, 4, 14);
      g.fillStyle = SKULL_RED; g.font = '26px "Lilita One"'; g.textAlign = 'center'; g.fillText('GUARDIANS OF PEACE', 160, 176);
    }
    return c;
  };
  const scrM = (kind: Parameters<typeof screenCanvas>[0], i = 0.8) => { const t = P.tex(screenCanvas(kind)); return e.toon({map: t, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: i}); };
  const scr = {code: scrM('code'), skull: scrM('skull', 1), black: scrM('black', 0.2), skullBlack: scrM('skullBlack', 1)};
  const desk = scrM('desk');
  const monitor = (p: THREE.Object3D, x: number, y: number, z: number, mat: THREE.Material, s = 1, shell: THREE.Material = M.beige) => {
    box(p, 0.95 * s, 0.7 * s, 0.4 * s, shell, x, y, z); box(p, 0.3 * s, 0.25 * s, 0.3 * s, shell, x, y - 0.47 * s, z); box(p, 0.55 * s, 0.05 * s, 0.35 * s, shell, x, y - 0.6 * s, z);
    return plane(p, 0.84 * s, 0.56 * s, mat, x, y, z + 0.21 * s);
  };
  const folder3D = (p: THREE.Object3D, x: number, y: number, z: number, s = 1, label = true) => {
    const g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(s); p.add(g);
    box(g, 0.42, 0.3, 0.05, T('#f2c23a'), 0, 0, 0); box(g, 0.18, 0.05, 0.05, T('#e0a920'), -0.12, 0.17, 0);
    const lid = new THREE.Group(); lid.position.set(0, -0.15, 0.03); g.add(lid); box(lid, 0.42, 0.26, 0.03, T('#ffd85a'), 0, 0.13, 0.01);
    if (label) board(g, 'PASSWORD', 0, -0.27, 0.05, 0.56, 0.17, {bg: '#fff7da', fg: '#2a2432', border: '#2a2432'});
    return {g, lid};
  };
  const sheetMat = (() => { const [c, g] = P.canvas(128, 160); g.fillStyle = '#f4f8ee'; g.fillRect(0, 0, 128, 160); g.strokeStyle = '#3f9a6a'; g.lineWidth = 2;
    for (let i = 0; i < 9; i++) { g.beginPath(); g.moveTo(0, 8 + i * 18); g.lineTo(128, 8 + i * 18); g.stroke(); } for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(10 + i * 38, 0); g.lineTo(10 + i * 38, 160); g.stroke(); }
    g.fillStyle = '#2a2432'; g.font = '18px "Lilita One"'; for (let i = 0; i < 8; i++) g.fillText('****', 14, 22 + i * 18); return e.toon({map: P.tex(c), side: THREE.DoubleSide}); })();
  const skull3D = (s = 1) => {
    const g = new THREE.Group(), m = glow(SKULL_RED, 0.8), d = T('#14080c');
    e.add(new THREE.SphereGeometry(0.5 * s, 20, 16), m, 0, 0.1 * s, 0, g); box(g, 0.5 * s, 0.26 * s, 0.4 * s, m, 0, -0.4 * s, 0.05 * s);
    for (const x of [-0.19, 0.19]) e.add(new THREE.SphereGeometry(0.15 * s, 12, 10), d, x * s, 0.1 * s, 0.38 * s, g, false);
    e.add(new THREE.ConeGeometry(0.07 * s, 0.14 * s, 3), d, 0, -0.1 * s, 0.47 * s, g, false);
    for (let i = 0; i < 5; i++) box(g, 0.05 * s, 0.1 * s, 0.04 * s, d, (-0.18 + i * 0.09) * s, -0.42 * s, 0.26 * s);
    return g;
  };

  // ---------- ATTIC ----------
  const A = group(ATT);
  { const f = plane(A, 16, 16, M.planks, 0, 0, 2, false); f.rotation.x = -Math.PI / 2;
    box(A, 14, 7, 0.3, M.plasterBlue, 0, 3.5, -3.65); box(A, 0.3, 7, 12, M.plasterBlue, -5.8, 3.5, 2); box(A, 0.3, 7, 12, M.plasterBlue, 5.8, 3.5, 2);
    for (const sx of [-1, 1]) { const r = box(A, 7.6, 0.2, 12, M.woodDark, sx * 2.9, 5.3, 2); r.rotation.z = -sx * 0.46; }
    for (let i = 0; i < 4; i++) { for (const sx of [-1, 1]) { const b = box(A, 6.2, 0.22, 0.24, M.wood, sx * 2.8, 4.7, -3.3 + i * 3); b.rotation.z = -sx * 0.46; } box(A, 11.6, 0.2, 0.22, M.wood, 0, 3.4 + (i % 2) * 0.3, -3.3 + i * 3); }
    // round window with a night city
    const [c, g] = P.canvas(256, 256); g.fillStyle = '#1d2a78'; g.fillRect(0, 0, 256, 256); const r = P.rng(4);
    for (let i = 0; i < 16; i++) { const h = 50 + r() * 110, x = i * 17; g.fillStyle = '#2c3a8c'; g.fillRect(x, 256 - h, 16, h); g.fillStyle = '#ffd86a'; for (let k = 0; k < 6; k++) if (r() > 0.4) g.fillRect(x + 3 + (k % 2) * 7, 256 - h + 8 + Math.floor(k / 2) * 14, 4, 6); }
    g.fillStyle = '#fff6c8'; g.beginPath(); g.arc(200, 50, 18, 0, 7); g.fill();
    const wg = new THREE.Group(); wg.position.set(-3.9, 2.4, -3.45); A.add(wg);
    e.add(new THREE.TorusGeometry(0.9, 0.1, 10, 28), M.woodDark, 0, 0, 0.03, wg); e.add(new THREE.CircleGeometry(0.9, 28), e.toon({map: P.tex(c), emissive: '#ffffff', emissiveIntensity: 0.5, emissiveMap: P.tex(c)}), 0, 0, 0.02, wg, false);
    box(wg, 0.06, 1.8, 0.06, M.woodDark, 0, 0, 0.06); box(wg, 1.8, 0.06, 0.06, M.woodDark, 0, 0, 0.06); }
  // the plank desk with three glowing monitors (centre one carries the PASSWORD folder)
  box(A, 4.6, 0.1, 1.0, M.wood, 1.7, 0.9, -2.6); for (const x of [-0.4, 3.8]) box(A, 0.1, 0.9, 0.9, M.woodDark, x, 0.45, -2.6);
  const attScreens = [monitor(A, 0.5, 1.5, -2.9, scr.code), monitor(A, 1.7, 1.5, -2.9, desk), monitor(A, 2.9, 1.5, -2.9, scr.code)];
  const cursors = attScreens.map((s, i) => { const c = box(A, 0.07, 0.11, 0.02, glow('#5be08a', 1), s.position.x - 0.28 + (i === 1 ? 0.5 : 0), s.position.y - 0.18, s.position.z + 0.02); return c; });
  const fa = folder3D(A, 1.7, 1.55, -2.66, 1.0);
  const cursor = new THREE.Group(); A.add(cursor); { const c = e.add(new THREE.ConeGeometry(0.06, 0.16, 3), T('#ffffff'), 0, 0, 0, cursor, false); c.rotation.z = 0.4; }
  const sheets: THREE.Mesh[] = []; for (let i = 0; i < COUNTS.sheet; i++) { const s = plane(A, 0.36, 0.45, sheetMat, 0, -20, 0); sheets.push(s); }
  // vault door (round, swings open on its hinge); TOP SECRET stamped on its face
  const vault = new THREE.Group(); vault.position.set(-3.75, 1.75, -3.35); A.add(vault);
  const vaultGlow = plane(A, 1.7, 1.7, glow('#ffcf5a', 0.9), -2.75, 1.75, -3.47); vaultGlow.visible = false;
  e.add(new THREE.CylinderGeometry(1.12, 1.12, 0.22, 28), M.metal, -2.75, 1.75, -3.5, A).rotation.x = Math.PI / 2;
  const door = vault, X0 = 1.0;
  e.add(new THREE.CylinderGeometry(0.98, 0.98, 0.2, 28), T('#7f8a96'), X0, 0, 0, door).rotation.x = Math.PI / 2;
  e.add(new THREE.TorusGeometry(0.72, 0.06, 8, 24), T('#5f6a76'), X0, 0, 0.12, door);
  for (let i = 0; i < 4; i++) { const sp = box(door, 0.9, 0.07, 0.07, T('#5f6a76'), X0, 0, 0.16); sp.rotation.z = (i * Math.PI) / 4; }
  e.add(new THREE.SphereGeometry(0.14, 10, 8), T('#d8dde2'), X0, 0, 0.18, door);
  board(door, 'TOP SECRET', X0, 0.52, 0.14, 1.05, 0.28, {bg: '#e8e0cf', fg: '#b02838', border: '#b02838'});
  // hook banner: the stakes, readable on frame 0 (hangs from the beams over the desk)
  const hookBanner = new THREE.Group(); hookBanner.position.set(-1.0, 3.35, -2.7); A.add(hookBanner);
  box(hookBanner, 0.05, 0.9, 0.05, M.dark, -1.2, 0.65, 0); box(hookBanner, 0.05, 0.9, 0.05, M.dark, 1.2, 0.65, 0);
  board(hookBanner, 'FOLDER: PASSWORD', 0, 0, 0, 2.6, 0.9, {bg: '#fff7da', fg: '#2a2432', border: '#2a2432', sub: 'KEYS TO A WHOLE STUDIO'});
  // clutter: pizza boxes, cables, a tower of drinks, a ceiling fan
  for (let i = 0; i < 4; i++) { const b = box(A, 0.8, 0.07, 0.8, T('#e0b070'), -1.2 + i * 0.1, 0.05 + i * 0.07, -1.3); b.rotation.y = i * 0.35; }
  box(A, 0.8, 0.07, 0.8, T('#e0b070'), 4.3, 0.05, -2.0).rotation.y = 0.5;
  for (const [x0, z0, x1, z1] of [[0.5, -2.8, -0.3, -0.5], [2.9, -2.8, 4.5, -1.2], [1.7, -2.8, 2.2, -0.2]] as number[][]) e.wire([x0, 0.04, z0], [x1, 0.04, z1], 0.0, 0.03, T('#2f9a8a'), A);
  box(A, 0.5, 0.8, 0.5, M.grey, 4.6, 0.4, -3.0); box(A, 0.6, 0.5, 0.5, M.pink, -4.6, 0.25, -2.8);
  const fan = new THREE.Group(); fan.position.set(0.5, 3.9, 0.5); A.add(fan); e.add(new THREE.CylinderGeometry(0.02, 0.02, 0.6, 6), M.dark, 0, 0.35, 0, fan);
  e.add(new THREE.CylinderGeometry(0.16, 0.16, 0.18, 12), M.dark, 0, 0, 0, fan);
  for (let i = 0; i < 4; i++) { const b = box(fan, 1.0, 0.03, 0.22, M.wood, 0.6, 0, 0); b.parent?.remove(b); const p = new THREE.Group(); p.rotation.y = (i * Math.PI) / 2; fan.add(p); p.add(b); }
  const files: THREE.Mesh[] = []; for (let i = 0; i < COUNTS.file; i++) files.push(plane(A, 0.3, 0.38, sheetMat, 0, -20, 0));
  const bag = new THREE.Group(); bag.position.set(3.4, 0, -0.6); A.add(bag); e.add(new THREE.SphereGeometry(0.42, 14, 10), T('#3a3a52'), 0, 0.4, 0, bag).scale.set(1, 1.1, 0.85);
  box(bag, 0.3, 0.06, 0.16, T('#ffcf5a'), 0, 0.82, 0.3);

  // ---------- LOBBY ----------
  const L = group(LOB);
  { const f = plane(L, 16, 16, marble, 0, 0, 2); f.rotation.x = -Math.PI / 2;
    box(L, 16, 6, 0.3, M.plaster, 0, 3, -3.65); box(L, 0.3, 6, 12, M.plaster, -6, 3, 2); box(L, 0.3, 6, 12, M.plaster, 6, 3, 2); box(L, 14, 0.3, 0.1, M.dark, 0, 0.15, -3.45);
    box(L, 14, 0.5, 0.2, M.wood, 0, 5.2, -3.5); for (const x of [-4.5, 0, 4.5]) box(L, 0.5, 5, 0.3, M.white, x + 2, 2.5, -3.4); }
  // revolving door (left)
  const revolve = new THREE.Group(); revolve.position.set(-3.6, 1.2, -3.0); L.add(revolve);
  e.add(new THREE.CylinderGeometry(1.35, 1.35, 0.1, 24), T('#bfe3f2', {transparent: true, opacity: 0.35}), -3.6 + 0, 2.5, -3.0, L); box(L, 3.2, 0.2, 0.7, M.dark, -3.6, 2.6, -3.35);
  for (let i = 0; i < 3; i++) { const p = new THREE.Group(); p.rotation.y = (i * Math.PI * 2) / 3; revolve.add(p); box(p, 1.2, 2.2, 0.05, T('#bfe3f2', {transparent: true, opacity: 0.55}), 0.62, 0, 0); box(p, 0.07, 2.2, 0.07, M.metal, 1.2, 0, 0); }
  // reception desk, framed posters, gift shop with plush behind glass
  box(L, 3.0, 1.0, 0.9, M.wood, 2.2, 0.5, -2.2); box(L, 3.1, 0.1, 1.0, M.white, 2.2, 1.02, -2.2);
  const posterTex = (t: string, bg: string, fg: string) => signMat(t, {w: 256, h: 384, bg, fg, border: fg, sub: 'IN THEATERS', font: 'Lilita One'});
  const frames: [number, string, string, string][] = [[-1.3, 'THE INTERVIEW', '#2a3a7a', '#ffd23a'], [0.3, 'SPY BOTS', '#3f9a6a', '#ffffff'], [1.9, 'CAPTAIN COOKIE', '#e86aa0', '#2a2432']];
  for (const [x, t, bg, fg] of frames) { const fg2 = new THREE.Group(); fg2.position.set(x + 0.5, 2.5, -3.45); L.add(fg2); box(fg2, 1.1, 1.6, 0.08, M.dark, 0, 0, 0); plane(fg2, 0.96, 1.46, posterTex(t, bg, fg), 0, 0, 0.05); }
  const gs = new THREE.Group(); gs.position.set(5.0, 0, -3.1); L.add(gs); box(gs, 2.2, 0.1, 1.4, M.dark, 0, 2.5, 0.2); box(gs, 2.0, 1.1, 1.1, M.pink, 0, 0.55, -0.1);
  for (let i = 0; i < 6; i++) { const c = [M.yellow, M.blue, M.green, M.orange, M.purple, M.pink][i]; e.add(new THREE.SphereGeometry(0.17, 12, 10), c, -0.65 + (i % 3) * 0.65, 1.3 + Math.floor(i / 3) * 0.4, 0.3, gs); e.add(new THREE.SphereGeometry(0.07, 8, 6), c, -0.65 + (i % 3) * 0.65 - 0.1, 1.5 + Math.floor(i / 3) * 0.4, 0.3, gs); e.add(new THREE.SphereGeometry(0.07, 8, 6), c, -0.65 + (i % 3) * 0.65 + 0.1, 1.5 + Math.floor(i / 3) * 0.4, 0.3, gs); }
  const gl = plane(gs, 2.0, 1.6, T('#bfe3f2', {transparent: true, opacity: 0.22, side: THREE.DoubleSide}), 0, 1.4, 0.55); gl.userData.ndSkip = true;
  board(L, 'GIFT SHOP', 5.0, 3.15, -3.4, 2.4, 0.6, {bg: '#e86aa0', fg: '#ffffff', border: '#ffffff'});
  // the poster that unrolls (anchored at its top edge)
  const posterRoll = new THREE.Group(); posterRoll.position.set(-1.0, 3.4, -3.4); L.add(posterRoll);
  { const pm = new THREE.Group(); pm.position.set(0, -1.1, 0); posterRoll.add(pm); box(pm, 1.7, 2.3, 0.05, M.dark, 0, 0, 0); plane(pm, 1.56, 2.16, posterTex('THE INTERVIEW', '#2a3a7a', '#ffd23a'), 0, 0, 0.04); }
  e.add(new THREE.CylinderGeometry(0.07, 0.07, 1.9, 8), M.wood, 0, 0, 0.02, posterRoll).rotation.z = Math.PI / 2;
  const letter = new THREE.Group(); L.add(letter); box(letter, 0.46, 0.6, 0.02, T('#fff7e0'), 0, 0, 0); box(letter, 0.34, 0.06, 0.03, T('#b02838'), 0, 0.12, 0.01); for (let i = 0; i < 3; i++) box(letter, 0.3, 0.025, 0.03, T('#2a2432'), 0, -0.02 - i * 0.07, 0.01);
  const bucket = new THREE.Group(); bucket.position.set(-1.6, 0, 0.4); L.add(bucket);
  e.add(new THREE.CylinderGeometry(0.55, 0.42, 0.7, 18, 1, true), T('#4a78c8', {side: THREE.DoubleSide}), 0, 0.35, 0, bucket); e.add(new THREE.CylinderGeometry(0.42, 0.42, 0.04, 18), T('#2a3a7a'), 0, 0.03, 0, bucket);
  board(bucket, 'ONLINE', 0, 0.38, 0.5, 0.7, 0.26, {bg: '#ffffff', fg: '#2a3a7a', border: '#2a3a7a'});
  const coins: THREE.Mesh[] = []; for (let i = 0; i < COUNTS.coin; i++) coins.push(e.add(new THREE.CylinderGeometry(0.1, 0.1, 0.025, 16), glow('#f2b53a', 0.35), 0, -50, 0, S, false));
  e.add(new THREE.TorusGeometry(0.3, 0.05, 8, 14), T('#8a5a3a'), 4.4, 0.05, 0.6, L).rotation.x = Math.PI / 2;           // a floor plant ring
  e.add(new THREE.SphereGeometry(0.5, 12, 10), T('#3f9a6a'), 4.4, 0.8, 0.6, L); e.add(new THREE.CylinderGeometry(0.3, 0.22, 0.5, 12), T('#c8752e'), 4.4, 0.25, 0.6, L);

  // ---------- OFFICE + BLACKOUT (same room, two lights) ----------
  const officeSet = (O: V3, dark: boolean) => {
    const R = group(O), wall = dark ? T('#3a3a4c') : M.plaster, floor = dark ? T('#2a2c44') : carpet, shell = dark ? T('#6a6a7c') : M.beige;
    const f = plane(R, 16, 16, floor, 0, 0, 2); f.rotation.x = -Math.PI / 2;
    box(R, 16, 6, 0.3, wall, 0, 3, -3.65); box(R, 0.3, 6, 12, wall, -6, 3, 2); box(R, 0.3, 6, 12, wall, 6, 3, 2);
    const sky = glow(dark ? '#232850' : '#bfe3ff', dark ? 0.5 : 0.7); box(R, 2.6, 1.7, 0.1, M.dark, -4.0, 3.0, -3.45); plane(R, 2.4, 1.5, sky, -4.0, 3.0, -3.38); box(R, 0.06, 1.5, 0.06, M.dark, -4.0, 3.0, -3.35);
    const sc: THREE.Mesh[] = [], rows: number[] = [];
    const rowAt = (z: number, xs: number[], row: number) => xs.forEach((x) => {
      box(R, 1.5, 0.08, 0.8, dark ? T('#4a3a3a') : M.wood, x, 0.8, z); box(R, 0.08, 0.8, 0.7, M.dark, x - 0.7, 0.4, z); box(R, 0.08, 0.8, 0.7, M.dark, x + 0.7, 0.4, z);
      box(R, 1.5, 0.9, 0.08, dark ? T('#44445a') : T('#a8b4c8'), x, 1.25, z - 0.45);
      sc.push(monitor(R, x, 1.42, z, dark ? scr.skullBlack : scr.code, 0.9, shell)); rows.push(row);
    });
    rowAt(-2.8, [-1.8, 0, 1.8, 3.6], 0); rowAt(-1.6, [-2.4, -0.6, 1.2, 3.0], 1);
    let flicker: THREE.Mesh | null = null; const lightOn = glow('#fff6d8', 1.0), lightOff = T('#7a7a82');
    flicker = plane(R, 2.4, 0.9, dark ? lightOff : lightOn, 0, 4.8, 1.0); flicker.rotation.x = Math.PI / 2;
    box(R, 0.55, 0.55, 0.55, T('#7ab8e8', {transparent: true, opacity: 0.8}), 5.0, 0.95, -2.6); box(R, 0.7, 0.8, 0.7, M.white, 5.0, 0.4, -2.6);          // water cooler
    box(R, 0.8, 1.7, 0.6, M.grey, -5.0, 0.85, -2.6); for (let i = 0; i < 4; i++) box(R, 0.7, 0.02, 0.02, M.dark, -5.0, 0.4 + i * 0.4, -2.28);       // filing cabinet
    const [cc, cg] = P.canvas(128, 128); cg.fillStyle = '#fff'; cg.beginPath(); cg.arc(64, 64, 60, 0, 7); cg.fill(); cg.strokeStyle = '#2a2432'; cg.lineWidth = 6; cg.stroke();
    for (let i = 0; i < 12; i++) { const a = (i * Math.PI) / 6; cg.beginPath(); cg.moveTo(64 + Math.sin(a) * 50, 64 - Math.cos(a) * 50); cg.lineTo(64 + Math.sin(a) * 58, 64 - Math.cos(a) * 58); cg.stroke(); }
    const clock = new THREE.Group(); clock.position.set(1.6, 4.1, -3.45); R.add(clock); e.add(new THREE.CircleGeometry(0.5, 20), e.toon({map: P.tex(cc)}), 0, 0, 0.02, clock, false);
    const hand = new THREE.Group(); hand.position.z = 0.05; clock.add(hand); box(hand, 0.04, 0.4, 0.02, M.dark, 0, 0.18, 0); box(clock, 0.04, 0.26, 0.02, M.dark, 0.1, 0.05, 0.05).rotation.z = -0.6;
    return {R, sc, rows, clockHand: hand, flicker, lightOn, lightOff, shell};
  };
  const O1 = officeSet(OFF, false);
  const O2 = officeSet(BLK, true);
  // blackout extras: scattered papers, the lone desk lamp, the emails' laptop, the poster, the map, the hero monitor
  const papers: THREE.Mesh[] = [];
  for (let i = 0; i < COUNTS.paper; i++) { const p = plane(O2.R, 0.34, 0.44, T('#f4f4ec', {side: THREE.DoubleSide}), 0, 0, 0); p.position.set(-4 + (i * 1.37) % 8, 0.03, -1 + ((i * 0.83) % 4.5)); p.rotation.set(-Math.PI / 2, 0, i * 1.7); papers.push(p); }
  const lampG = new THREE.Group(); lampG.position.set(-0.6, 0.84, -1.6); O2.R.add(lampG); e.add(new THREE.CylinderGeometry(0.1, 0.14, 0.04, 10), M.dark, 0, 0, 0, lampG); box(lampG, 0.03, 0.4, 0.03, M.dark, 0, 0.2, 0);
  const lampShade = e.add(new THREE.ConeGeometry(0.17, 0.2, 12), T('#ffe08a'), 0.1, 0.45, 0, lampG); lampShade.rotation.z = -0.5;
  const lampGlow = plane(lampG, 0.9, 0.9, new THREE.MeshBasicMaterial({map: P.tex(P.radial('255,220,140', 0.7)), transparent: true, depthWrite: false, fog: false}), 0.2, 0.4, 0.2); lampGlow.userData.ndSkip = true;
  const laptop = new THREE.Group(); laptop.position.set(2.1, 0.84, -1.0); O2.R.add(laptop); box(O2.R, 0.9, 0.84, 0.6, M.dark, 2.1, 0.42, -1.0); box(laptop, 0.5, 0.03, 0.36, M.grey, 0, 0, 0); const lid = new THREE.Group(); lid.position.set(0, 0.02, -0.17); lid.rotation.x = -0.25; laptop.add(lid); box(lid, 0.5, 0.34, 0.025, M.grey, 0, 0.17, 0); plane(lid, 0.44, 0.28, scr.skullBlack, 0, 0.17, 0.02);
  const birds: THREE.Group[] = []; for (let i = 0; i < COUNTS.bird; i++) { const b = new THREE.Group(); b.visible = false; S.add(b); for (const s of [-1, 1]) { const w = new THREE.Group(); w.name = s < 0 ? 'wl' : 'wr'; b.add(w); const m = plane(w, 0.3, 0.26, T('#f8f8f0', {side: THREE.DoubleSide}), s * 0.15, 0, 0, false); m.rotation.x = -Math.PI / 2; } box(b, 0.1, 0.04, 0.3, T('#d8d8d0'), 0, 0, 0); birds.push(b); }
  const poster = new THREE.Group(); poster.position.set(-2.8, 2.6, -3.42); O2.R.add(poster); box(poster, 1.5, 2.1, 0.06, M.dark, 0, 0, 0); plane(poster, 1.36, 1.96, posterTex('THE INTERVIEW', '#2a3a7a', '#ffd23a'), 0, 0, 0.04);
  const map = new THREE.Group(); map.position.set(3.6, 2.7, -3.4); O2.R.add(map); box(map, 2.4, 1.7, 0.08, M.dark, 0, 0, 0);
  { const [c, g] = P.canvas(480, 320); g.fillStyle = '#bfe3ff'; g.fillRect(0, 0, 480, 320); g.fillStyle = '#7fbf6a'; const r = P.rng(12);
    for (const [x, y, s] of [[110, 120, 70], [300, 90, 80], [370, 200, 60], [210, 230, 50]]) { g.beginPath(); for (let a = 0; a < 6.28; a += 0.4) g.lineTo(x + Math.cos(a) * s * (0.7 + r() * 0.5) * 1.3, y + Math.sin(a) * s * (0.7 + r() * 0.5)); g.fill(); }
    g.fillStyle = '#2a2432'; g.font = '22px "Lilita One"'; for (const [t, x, y] of [['192.0.2.1', 40, 40], ['203.0.113.7', 300, 150], ['198.51.100.9', 150, 270]] as [string, number, number][]) { g.beginPath(); g.arc(x - 8, y - 6, 6, 0, 7); g.fill(); g.fillText(t, x + 62, y); }
    plane(map, 2.28, 1.52, e.toon({map: P.tex(c)}), 0, 0, 0.05); }
  const mapRing = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({color: '#2a55d8', depthTest: false, depthWrite: false, transparent: true, fog: false, side: THREE.DoubleSide}));
  mapRing.renderOrder = 40; mapRing.frustumCulled = false; mapRing.userData.ndSkip = true; mapRing.visible = false; S.add(mapRing);
  // the hero monitor of the ending: a big black screen, the open folder, the skull
  const hero = new THREE.Group(); hero.position.set(0, 0, -2.2); O2.R.add(hero);
  box(hero, 3.2, 0.9, 1.0, M.dark, 0, 0.45, 0); box(hero, 2.9, 1.9, 0.2, T('#6a6a7c'), 0, 1.9, -0.3); plane(hero, 2.7, 1.7, scr.black, 0, 1.9, -0.19);
  const hf = folder3D(hero, 0, 1.3, -0.1, 1.9, true); const skull = skull3D(0.9); skull.position.set(0, 1.7, -0.1); skull.visible = false; hero.add(skull);
  const skullGlow = plane(hero, 3.6, 3.6, new THREE.MeshBasicMaterial({map: P.tex(P.radial('214,42,58', 0.6)), transparent: true, depthWrite: false, fog: false}), 0, 1.9, 0.05); skullGlow.userData.ndSkip = true; skullGlow.visible = false;

  // ---------- CORRIDOR: racks (left), doors (right), a cheese wedge for the mouse ----------
  const C = group(COR);
  { const f = plane(C, 6, 30, T('#6a7a98'), 0, 0, -6); f.rotation.x = -Math.PI / 2; box(C, 0.3, 5, 30, T('#c0c8d8'), -3, 2.5, -6); box(C, 0.3, 5, 30, T('#c0c8d8'), 3, 2.5, -6); box(C, 6.3, 5, 0.3, T('#c0c8d8'), 0, 2.5, -21);
    const ce = plane(C, 6, 30, T('#8a96ac'), 0, 4.2, -6); ce.rotation.x = Math.PI / 2;
    for (let i = 0; i < 6; i++) box(C, 1.2, 0.1, 0.3, glow('#fff6d8', 0.9), 0, 4.1, 1.5 - i * 4); }
  const racks: THREE.Mesh[] = [];
  for (let i = 0; i < 7; i++) { const z = 3 - i * 2.8; box(C, 0.9, 3.2, 1.2, T('#3a4254'), -2.35, 1.6, z); for (let k = 0; k < 8; k++) { const l = box(C, 0.04, 0.12, 0.7, glow(k % 3 ? '#5be08a' : '#ffcf5a', 1), -1.89, 0.4 + k * 0.36, z); racks.push(l); } }
  board(C, 'SERVERS', -2.8, 3.7, 3.0, 1.3, 0.35, {bg: '#3f78c8', fg: '#ffffff', border: '#ffffff'});
  const cheese = new THREE.Group(); cheese.position.set(-1.3, 0, -2.4); C.add(cheese); { const w = e.add(new THREE.CylinderGeometry(0.4, 0.4, 0.3, 3), T('#ffd23a'), 0, 0.15, 0, cheese); w.rotation.y = 0.5; for (const [x, z] of [[0.08, 0.1], [-0.1, -0.05], [0.0, 0.2]]) e.add(new THREE.SphereGeometry(0.05, 8, 6), T('#d4a020'), x, 0.3, z, cheese, false); }
  const doors: THREE.Object3D[] = [];
  for (let i = 0; i < COUNTS.key; i++) {
    const z = 2.0 - i * 3.6, fr = new THREE.Group(); fr.position.set(2.82, 0, z); C.add(fr); box(fr, 0.1, 2.6, 1.5, T('#2a2432'), 0, 1.3, 0);
    plane(fr, 1.4, 2.4, glow('#ffe9a0', 0.9), 0.07, 1.2, 0).rotation.y = -Math.PI / 2; const dp = new THREE.Group(); dp.position.set(0, 0, 0.7); fr.add(dp); box(dp, 0.08, 2.4, 1.4, T(['#e86aa0', '#3f9a6a', '#ee8a3a', '#7a54c8'][i]), 0, 1.2, -0.7); box(dp, 0.1, 0.1, 0.1, T('#ffd23a'), -0.05, 1.1, -1.2); doors.push(dp);
    box(fr, 0.1, 0.4, 0.5, glow('#ffcf5a', 0.9), -0.02, 2.75, 0).visible = i === COUNTS.key - 1;
    if (i === COUNTS.key - 1) board(fr, 'SERVER ROOM', -0.1, 3.0, 0, 1.3, 0.34, {bg: '#2a2432', fg: '#ffd23a', border: '#ffd23a'}).rotation.y = -Math.PI / 2;
  }
  const key = new THREE.Group(); key.visible = false; S.add(key); const km = glow('#ffd23a', 0.9);
  e.add(new THREE.TorusGeometry(0.16, 0.05, 8, 16), km, 0, 0.25, 0, key); box(key, 0.07, 0.4, 0.05, km, 0, -0.1, 0); box(key, 0.16, 0.06, 0.05, km, 0.08, -0.22, 0); box(key, 0.12, 0.06, 0.05, km, 0.06, -0.12, 0);
  const keyGlow = plane(key, 1.1, 1.1, new THREE.MeshBasicMaterial({map: P.tex(P.radial('255,220,100', 0.7)), transparent: true, depthWrite: false, fog: false}), 0, 0.1, 0); keyGlow.userData.ndSkip = true;

  // ---------- INSIDE THE HARD DRIVE: a platter and a page ----------
  const D = group(DRV);
  { const f = plane(D, 30, 30, T('#2a3a5a'), 0, 0, 0); f.rotation.x = -Math.PI / 2; box(D, 12, 7, 0.3, T('#3a4a72'), 0, 3.5, -5); box(D, 0.3, 7, 14, T('#3a4a72'), -6, 3.5, 1); box(D, 0.3, 7, 14, T('#3a4a72'), 6, 3.5, 1); }
  const platter = new THREE.Group(); platter.position.set(0, 0.5, -1.5); D.add(platter);
  e.add(new THREE.CylinderGeometry(3.2, 3.2, 0.12, 40), T('#aab4be'), 0, 0, 0, platter); e.add(new THREE.CylinderGeometry(0.5, 0.5, 0.2, 16), T('#6a6a7c'), 0, 0.1, 0, platter);
  for (let i = 1; i < 5; i++) { const r = e.add(new THREE.TorusGeometry(0.8 + i * 0.5, 0.01, 4, 40), T('#8a96ac'), 0, 0.08, 0, platter, false); r.rotation.x = Math.PI / 2; }
  const page = new THREE.Group(); page.position.set(0, 1.3, 1.2); page.rotation.x = -0.35; D.add(page);
  box(page, 2.2, 2.9, 0.05, T('#fffbe8'), 0, 0, 0); for (let i = 0; i < 9; i++) box(page, 1.7 - (i % 3) * 0.2, 0.07, 0.06, T('#2a2432'), -0.1, 1.15 - i * 0.28, 0.02);
  board(page, 'PASSWORDS', 0, 1.0, 0.05, 1.5, 0.4, {bg: '#fff7da', fg: '#2a2432', border: '#2a2432'});
  const scribble = e.add(new THREE.PlaneGeometry(2.2, 2.9), new THREE.MeshBasicMaterial({color: '#fff', transparent: true, depthWrite: false, fog: false}), 0, 0, 0.04, page, false);
  { const [c, g] = P.canvas(220, 290); g.strokeStyle = '#0c0a10'; g.lineWidth = 16; g.lineCap = 'round'; g.beginPath(); for (let y = 0; y < 15; y++) { const yy = 10 + y * 19; g.moveTo(y % 2 ? 210 : 10, yy); g.lineTo(y % 2 ? 10 : 210, yy + 9); g.lineTo(y % 2 ? 210 : 10, yy + 18); } g.stroke();
    (scribble.material as THREE.MeshBasicMaterial).map = P.tex(c); (scribble.material as THREE.MeshBasicMaterial).needsUpdate = true; }
  const pen = new THREE.Group(); D.add(pen); { const b = box(pen, 0.2, 1.2, 0.2, T('#14101c'), 0, 0.6, 0); b.rotation.z = 0.3; e.add(new THREE.ConeGeometry(0.1, 0.3, 8), T('#14101c'), 0.18, -0.15, 0, pen).rotation.z = Math.PI + 0.3; for (const x of [-0.05, 0.1]) e.add(new THREE.SphereGeometry(0.04, 8, 6), T('#fff'), x, 0.85, 0.11, pen, false); }
  const wipeLines: THREE.Mesh[] = [];

  // the ONE red ring (rebuilt while it draws) and a few shared FX
  const ring = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({color: ACCENT, depthTest: false, depthWrite: false, transparent: true, fog: false, side: THREE.DoubleSide}));
  ring.renderOrder = 50; ring.frustumCulled = false; ring.userData.ndSkip = true; ring.visible = false; S.add(ring);
  const spark = new THREE.Group(); S.add(spark);
  for (let i = 0; i < 8; i++) { const c = e.add(new THREE.ConeGeometry(0.03, 0.22, 6), T('#fff2a0', {emissive: '#ffcc33', emissiveIntensity: 0.8}), 0, 0, 0, spark, false); c.rotation.z = (i / 8) * Math.PI * 2; c.translateY(0.16); }
  e.addClouds(10, 41);
  void hf;
  return {folderAtt: fa.g, folderLid: fa.lid, sheets, cursor, vault: door, vaultGlow, fan, cursors, attScreens, files, bag, hookBanner,
    posterRoll, revolve, letter, coins, bucket, offScreens: O1.sc, offRowOf: O1.rows, clockHand: O1.clockHand, flicker: O1.flicker, lightOn: O1.lightOn, lightOff: O1.lightOff, scr,
    blkScreens: O2.sc, papers, lampGlow, birds, laptop, poster, map, mapRing, hero, heroFolderLid: hf.lid, skull, skullGlow, doors, key, keyGlow, cheese,
    page, scribble, pen, platter, ring, wipeLines, spark, racks};
}
