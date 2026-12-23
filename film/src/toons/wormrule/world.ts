// World for "wormrule": the Morris worm (1988). Seven small real-looking rooms laid out far apart in one scene:
// the network hallway with the TRUST door (hook + ending), the Cornell lab, the university machine room, the
// cutaway INSIDE of a computer (the "You see," dive), a kitchen (the cookie analogy), a courtroom and a classroom.
// Rooms are open on the +z side (the camera sits there); each is its own little world with its own light preset.
import * as THREE from 'three';
import {ToonEngine} from '../../toon/engine';
import * as P from '../../toon/paint';
import {V3} from '../../toon/motion';

export const ACCENT = '#FF2A2A';                         // ONLY the hand-drawn ring on the die uses it
export const HALL: V3 = [0, 0, 0], LAB: V3 = [40, 0, 0], MACH: V3 = [80, 0, 0], INSIDE: V3 = [80, -30, 0], KITCHEN: V3 = [120, 0, 0], COURT: V3 = [160, 0, 0], CLASS: V3 = [200, 0, 0];
/** each room: origin, half width, z range, height (camera clamps to these) */
export const ROOMS: Record<string, {o: V3; hw: number; z0: number; z1: number; h: number}> = {
  hall: {o: HALL, hw: 2.1, z0: -10.9, z1: 5, h: 3.8}, lab: {o: LAB, hw: 4, z0: -4.5, z1: 4.5, h: 3.6}, mach: {o: MACH, hw: 5.5, z0: -5, z1: 5, h: 4.2},
  inside: {o: INSIDE, hw: 5, z0: -5, z1: 5, h: 7}, kitchen: {o: KITCHEN, hw: 3.5, z0: -3.5, z1: 3.5, h: 3}, court: {o: COURT, hw: 5, z0: -5, z1: 5, h: 5.5},
  class: {o: CLASS, hw: 4.5, z0: -4, z1: 4, h: 3.6},
};
export const WORMS = 34, SEGS = 6;

export type World = {
  // hall
  door: THREE.Group; doorLight: THREE.Mesh; flags: THREE.Group[]; hallScreens: THREE.Mesh[]; scrHappy: THREE.Material; scrShock: THREE.Material; plaque: THREE.Group;
  // worms (a pool: worm 0 is the hero worm with the die and the speech tag)
  worms: {g: THREE.Group; segs: THREE.Mesh[]; eyes: THREE.Group}[]; tag: THREE.Group; die: THREE.Group; ring: THREE.Mesh; fakeYes: THREE.Group; dieFace: THREE.Mesh; dieMats: THREE.Material[];
  // lab
  scrLogin: THREE.Material; scrMit: THREE.Material; labScreen: THREE.Mesh; cursors: THREE.Mesh[]; tube: THREE.Mesh; tubeOn: THREE.Material; tubeDim: THREE.Material;
  flakes: THREE.Mesh[]; hatch: THREE.Group; labFlyers: THREE.Mesh[];
  // machine room
  lamps: THREE.Mesh[]; lampGreen: THREE.Material; lampRed: THREE.Material; lampOff: THREE.Material; reels: THREE.Object3D[]; fans: THREE.Object3D[]; phones: {g: THREE.Group; rec: THREE.Object3D}[];
  clockHand: THREE.Object3D; consoleScr: THREE.Mesh; scrOk: THREE.Material; scrFrozen: THREE.Material; flyers: THREE.Mesh[]; burstCab: THREE.Group;
  // inside
  port: THREE.Group; leds: THREE.Mesh[]; ledOn: THREE.Material; ledOff: THREE.Material;
  // kitchen
  jarLid: THREE.Group; cookies: THREE.Mesh[]; heldCookie: THREE.Mesh; catTail: THREE.Group; catEyes: THREE.Mesh[]; drip: THREE.Mesh; cookieSign: THREE.Group;
  // court / class
  gavel: THREE.Group; scales: THREE.Group; motes: THREE.Mesh[]; courtFlag: THREE.Mesh; papers: THREE.Mesh[]; chalk: THREE.Group; chalkText: THREE.Mesh;
};

export function buildWorld(e: ToonEngine): World {
  const S = e.scene;
  const T = (c: string, extra: THREE.MeshToonMaterialParameters = {}) => e.toon({color: c, ...extra});
  const glow = (c: string, em: string, k = 1) => e.toon({color: c, emissive: em, emissiveIntensity: k});
  const M = {
    wood: e.texMat(P.planks(9), 1, 1), woodD: e.texMat(P.planks(19), 2, 2, '#b58a68'), brick: e.texMat(P.brick(3, 18, 30, 52), 1, 1), trim: T('#f4ecd8'), dark: T('#3c3346'), metal: T('#9fb7c2'),
    beige: T('#d8cdb0'), beige2: T('#c4b894'), grey: T('#9aa3ac'), greyD: T('#6d7680'), glass: T('#2c3c5c'),
  };
  const tex = (c: HTMLCanvasElement) => P.tex(c);
  const signTex = (text: string, o: Parameters<typeof P.sign>[1]) => e.toon({map: tex(P.sign(text, o)), side: THREE.DoubleSide});
  const signBoard = (parent: THREE.Object3D, text: string, x: number, y: number, z: number, w: number, h: number, o: Parameters<typeof P.sign>[1] = {}) => {
    const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g);
    e.add(e.tbox(w + 0.1, h + 0.1, 0.08, 1), M.dark, 0, 0, 0, g);
    const face = e.add(new THREE.PlaneGeometry(w, h), e.toon({map: tex(P.sign(text, {w: Math.round(256 * w / h) * 2 || 512, h: 256, ...o}))}), 0, 0, 0.045, g, false);
    face.userData.ndSkip = false; return g;
  };
  const checker = (a: string, b: string, n = 8) => { const [c, g] = P.canvas(512, 512); const s = 512 / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { g.fillStyle = (i + j) % 2 ? a : b; g.fillRect(i * s, j * s, s, s); } return c; };
  /** an open-fronted room centred on x/z=0 of its origin: floor, three walls, ceiling (shell never casts shadows) */
  const room = (o: V3, w: number, z0: number, z1: number, h: number, wall: THREE.Material, floor: THREE.Material, ceil: THREE.Material, skirt = true, ceilOn = true) => {
    const g = new THREE.Group(); g.position.set(...o); S.add(g);
    const d = z1 - z0, cz = (z0 + z1) / 2;
    e.add(e.tbox(w, 0.2, d, 2), floor, 0, -0.1, cz, g, false);
    e.add(e.tbox(w, h, 0.2, 2), wall, 0, h / 2, z0 - 0.1, g, false);
    for (const s of [-1, 1]) e.add(e.tbox(0.2, h, d, 2), wall, s * (w / 2 + 0.1), h / 2, cz, g, false);
    if (ceilOn) e.add(e.tbox(w + 0.4, 0.2, d + 0.2, 2), ceil, 0, h + 0.1, cz, g, false);
    if (skirt) { e.add(e.tbox(w, 0.16, 0.06, 1), M.dark, 0, 0.08, z0 + 0.03, g); for (const s of [-1, 1]) e.add(e.tbox(0.06, 0.16, d, 1), M.dark, s * (w / 2 - 0.03), 0.08, cz, g); }
    return g;
  };
  const paper = (parent: THREE.Object3D, x: number, y: number, z: number, col: string, ry = 0, w = 0.28, h = 0.36) => {
    const m = e.add(new THREE.BoxGeometry(w, h, 0.01), T(col), x, y, z, parent, false); m.rotation.y = ry; return m;
  };
  const mono = (lines: string[], opt: {bg?: string; fg?: string; big?: string; w?: number; h?: number} = {}) => {
    const [c, g] = P.canvas(opt.w ?? 512, opt.h ?? 384); g.fillStyle = opt.bg ?? '#0b1a10'; g.fillRect(0, 0, c.width, c.height);
    g.fillStyle = opt.fg ?? '#7dff9a'; g.font = '34px monospace'; lines.forEach((l, i) => g.fillText(l, 22, 52 + i * 46));
    if (opt.big) { g.font = 'bold 150px "Lilita One"'; g.textAlign = 'center'; g.fillText(opt.big, c.width / 2, c.height - 70); }
    return c;
  };
  const screenMat = (c: HTMLCanvasElement) => e.toon({map: tex(c), emissive: '#ffffff', emissiveMap: tex(c), emissiveIntensity: 0.9});
  const crt = (parent: THREE.Object3D, x: number, y: number, z: number, scr: THREE.Material, ry = 0, s = 1) => {
    const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; g.scale.setScalar(s); parent.add(g);
    e.add(e.tbox(0.62, 0.5, 0.5, 1), M.beige, 0, 0.25, 0, g); e.add(e.tbox(0.5, 0.1, 0.4, 1), M.beige2, 0, -0.04, 0.02, g);
    e.add(e.tbox(0.54, 0.42, 0.06, 1), M.beige2, 0, 0.27, 0.27, g);
    const sc = e.add(new THREE.PlaneGeometry(0.46, 0.34), scr, 0, 0.27, 0.31, g, false); sc.userData.ndSkip = false;
    e.add(e.tbox(0.5, 0.04, 0.18, 1), M.beige2, 0, -0.07, 0.42, g);
    return {g, sc};
  };

  // ---------- worms: a pool (worm 0 is the hero) ----------
  const wormMat = [T('#a8e04a'), T('#8ccf3a')], bellyMat = T('#d6f08a');
  const worms: World['worms'] = [];
  for (let i = 0; i < WORMS; i++) {
    const g = new THREE.Group(); g.visible = false; S.add(g);
    const segs: THREE.Mesh[] = [];
    for (let k = 0; k < SEGS; k++) { const r = 0.5 - k * 0.04; const m = e.add(new THREE.SphereGeometry(r, 14, 10), k === 0 ? wormMat[0] : k % 2 ? wormMat[1] : bellyMat, 0, 0, 0, g, false); segs.push(m); }
    const eyes = new THREE.Group(); segs[0].add(eyes);
    for (const s of [-1, 1]) { e.add(new THREE.SphereGeometry(0.17, 10, 8), T('#ffffff'), s * 0.22, 0.2, 0.37, eyes, false); e.add(new THREE.SphereGeometry(0.075, 8, 6), T('#1b1822'), s * 0.22, 0.2, 0.52, eyes, false); }
    worms.push({g, segs, eyes});
  }
  // the speech tag above the hero worm: ALREADY INFECTED?
  const tag = new THREE.Group(); tag.visible = false; S.add(tag);
  e.add(e.tbox(2.5, 0.8, 0.08, 1), M.dark, 0, 0, -0.03, tag);
  e.add(new THREE.PlaneGeometry(2.4, 0.7), signTex('ALREADY INFECTED?', {w: 1024, h: 300, bg: '#fffaf0', fg: '#2a2030', border: '#2a2030', aged: false}), 0, 0, 0.02, tag, false);
  e.add(new THREE.ConeGeometry(0.16, 0.34, 4), M.dark, -0.5, -0.5, -0.03, tag, false).rotation.z = Math.PI;
  // the die marked "1 IN 7" (a 3D cube; the front face carries the sign); the ONE red ring is drawn around it by story.ts
  const die = new THREE.Group(); die.visible = false; S.add(die);
  const dieFace = signTex('1 IN 7', {w: 256, h: 256, bg: '#fffaf0', fg: '#2a2030', border: '#2a2030', aged: false});
  const dieMats: THREE.Material[] = [T('#f4ecd8'), T('#f4ecd8'), T('#f4ecd8'), T('#f4ecd8'), dieFace, T('#f4ecd8')];
  const dieMesh = e.add(new THREE.BoxGeometry(0.62, 0.62, 0.62), dieMats, 0, 0, 0, die, false);
  const ring = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({color: ACCENT, depthTest: false, depthWrite: false, transparent: true, fog: false, side: THREE.DoubleSide}));
  ring.renderOrder = 50; ring.frustumCulled = false; ring.userData.ndSkip = true; ring.visible = false; S.add(ring);
  // the computer's fake "YES" sign (a liar's sign on a stick)
  const fakeYes = new THREE.Group(); fakeYes.visible = false; S.add(fakeYes);
  e.add(new THREE.CylinderGeometry(0.04, 0.04, 1.2, 8), M.dark, 0, -0.9, -0.05, fakeYes);
  e.add(e.tbox(1.3, 0.7, 0.08, 1), M.dark, 0, 0, -0.02, fakeYes);
  e.add(new THREE.PlaneGeometry(1.22, 0.62), signTex('YES', {w: 512, h: 256, bg: '#e8ffe0', fg: '#1e9e55', border: '#1e9e55', aged: false}), 0, 0, 0.03, fakeYes, false);

  // ---------- HALL: the network hallway, the TRUST door ----------
  const hall = room(HALL, 4.2, -10.9, 5, 3.8, e.texMat(P.plaster(61, 150, 72), 2, 2), e.texMat(checker('#d9d2c0', '#8a96a8', 10), 2, 8), e.texMat(P.plaster(62, 40, 90), 2, 2));
  // the back wall is pierced by the door frame: bright world beyond
  const doorLight = e.add(new THREE.PlaneGeometry(1.6, 2.5), new THREE.MeshBasicMaterial({color: '#fff2c0', fog: false}), 0, 1.25, -10.87, hall, false); doorLight.userData.ndSkip = true;
  e.add(e.tbox(1.4, 0.2, 0.3, 1), M.trim, 0, 2.62, -10.85, hall); for (const s of [-1, 1]) e.add(e.tbox(0.14, 2.6, 0.3, 1), M.trim, s * 0.78, 1.3, -10.85, hall);
  const door = new THREE.Group(); door.position.set(-0.7, 0, -10.8); hall.add(door);
  e.add(e.tbox(1.4, 2.5, 0.1, 1), M.wood, 0.7, 1.25, 0, door);
  for (const py of [0.75, 1.75]) e.add(e.tbox(1.0, 0.7, 0.04, 1), T('#b88a5a'), 0.7, py, 0.06, door);
  e.add(new THREE.SphereGeometry(0.06, 8, 6), T('#e8c34a'), 1.2, 1.2, 0.1, door, false);
  signBoard(door, 'TRUST', 0.7, 1.75, 0.1, 0.95, 0.4, {bg: '#fff3c4', fg: '#2a2030', border: '#2a2030'});
  // the rule, framed above the door: the hook's stakes in the world
  const plaque = new THREE.Group(); plaque.position.set(0, 3.2, -10.75); hall.add(plaque);
  e.add(e.tbox(3.3, 0.8, 0.1, 1), M.dark, 0, 0, 0, plaque);
  e.add(new THREE.PlaneGeometry(3.2, 0.7), signTex('TRUST EVERYONE RULE', {w: 1400, h: 300, bg: '#fff3c4', fg: '#2a2030', border: '#2a2030'}), 0, 0, 0.055, plaque, false);
  // a poster of the stakes on the side wall
  signBoard(hall, '6000 COMPUTERS ONLINE', -2.0, 2.2, -4.0, 1.5, 0.7, {bg: '#e6f3ff', fg: '#24527e', border: '#24527e', aged: false}).rotation.y = Math.PI / 2;
  // the row of computers (two per side per desk), each with a little waving flag; screens smile, then panic
  const scrHappy = screenMat(mono([':)'], {big: ':)', bg: '#0b1a10'})), scrShock = screenMat(mono(['!!'], {big: ':O', bg: '#241014', fg: '#ffb08a'}));
  const flags: THREE.Group[] = [], hallScreens: THREE.Mesh[] = [];
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) {
    const z = -1.2 - i * 2.2, x = s * 1.6;
    e.add(e.tbox(0.8, 0.06, 1.6, 1), M.wood, x, 0.78, z, hall); for (const dz of [-0.7, 0.7]) e.add(e.tbox(0.06, 0.78, 0.06, 1), M.metal, x + s * 0.3, 0.39, z + dz, hall);
    const c = crt(hall, x, 0.81, z, scrHappy, -s * Math.PI / 2, 1.15); hallScreens.push(c.sc);
    const f = new THREE.Group(); f.position.set(x + s * 0.12, 1.38, z - 0.1); hall.add(f);
    e.add(new THREE.CylinderGeometry(0.015, 0.015, 0.5, 6), M.dark, 0, 0.25, 0, f, false);
    e.add(new THREE.BoxGeometry(0.22, 0.14, 0.01), T(['#e8584a', '#2fa39a', '#f2b33d', '#7a4fc2'][i]), 0.11, 0.45, 0, f, false);
    flags.push(f);
    e.add(new THREE.CylinderGeometry(0.15, 0.17, 0.4, 10), M.greyD, x + s * 0.5, 0.2, z + 0.9, hall);                       // bins
    for (let k = 0; k < 3; k++) paper(hall, x + s * 0.2, 0.83 + 0.005 * k, z + 0.5 + k * 0.02, ['#fff7d0', '#cfe8ff', '#ffd6e0'][k], 0.3 * k - 0.3, 0.2, 0.28).rotation.x = -Math.PI / 2;
  }
  for (let i = 0; i < 4; i++) { e.add(e.tbox(0.7, 0.06, 0.5, 1), glow('#fff6d6', '#ffe9a8', 0.9), 0, 3.72, -1.2 - i * 2.4, hall, false); }
  e.add(new THREE.CylinderGeometry(0.03, 0.03, 15, 6), M.greyD, -1.9, 3.5, -3, hall, false).rotation.x = Math.PI / 2;      // cable tray
  for (let i = 0; i < 6; i++) e.wire([-1.9, 3.45, -1 - i * 1.8], [1.9, 3.5, -1.1 - i * 1.8], 0.25, 0.02, T(['#2f5f8a', '#7a3f6a', '#2f7a5a'][i % 3]), hall);

  // ---------- LAB: Cornell, a snowy night ----------
  const lab = room(LAB, 8, -4.5, 4.5, 3.6, e.texMat(P.plaster(71, 40, 80), 3, 2), M.woodD, e.texMat(P.plaster(72, 40, 88), 3, 3));
  const winTex = (() => {
    const [c, g] = P.canvas(512, 384), r = P.rng(5); const gr = g.createLinearGradient(0, 0, 0, 384); gr.addColorStop(0, '#1d2a78'); gr.addColorStop(1, '#6f86d8'); g.fillStyle = gr; g.fillRect(0, 0, 512, 384);
    g.fillStyle = '#eef4ff'; g.beginPath(); g.moveTo(0, 300); for (let x = 0; x <= 512; x += 32) g.lineTo(x, 290 + r() * 20); g.lineTo(512, 384); g.lineTo(0, 384); g.fill();
    for (let i = 0; i < 4; i++) { const x = 60 + i * 120, h = 90 + r() * 70; g.fillStyle = '#2a3366'; g.fillRect(x, 300 - h, 70, h); g.fillStyle = '#ffd98a'; for (let k = 0; k < 5; k++) g.fillRect(x + 8 + (k % 3) * 20, 300 - h + 12 + Math.floor(k / 3) * 26, 12, 16); g.fillStyle = '#e8eefc'; g.fillRect(x - 3, 300 - h - 8, 76, 10); }
    g.fillStyle = '#fff'; g.beginPath(); g.arc(440, 60, 26, 0, 7); g.fill(); return c;
  })();
  const winFrame = (parent: THREE.Object3D, x: number, y: number, z: number, w: number, h: number, mat: THREE.Material) => {
    e.add(new THREE.PlaneGeometry(w, h), mat, x, y, z + 0.02, parent, false).userData.ndSkip = false;
    for (const dy of [-1, 1]) e.add(e.tbox(w + 0.2, 0.1, 0.16, 1), M.trim, x, y + dy * (h / 2 + 0.05), z + 0.06, parent);
    for (const dx of [-1, 1]) e.add(e.tbox(0.1, h, 0.16, 1), M.trim, x + dx * (w / 2 + 0.05), y, z + 0.06, parent);
    e.add(e.tbox(0.07, h, 0.1, 1), M.trim, x, y, z + 0.08, parent); e.add(e.tbox(w, 0.07, 0.1, 1), M.trim, x, y, z + 0.08, parent); e.add(e.tbox(w + 0.4, 0.08, 0.3, 1), M.trim, x, y - h / 2 - 0.12, z + 0.14, parent);
  };
  const labWin = e.toon({map: tex(winTex), emissive: '#ffffff', emissiveMap: tex(winTex), emissiveIntensity: 0.8});
  winFrame(lab, 1.3, 2.4, -4.5, 1.5, 1.1, labWin);
  const scrLogin = screenMat(mono(['CORNELL VAX 11/750', 'LOGIN: rtm', 'PASSWORD: ********', '$ telnet _']));
  const scrMit = screenMat(mono(['CORNELL ...', 'TELNET: CONNECTED', '$ rsh mit-prep', '> RELEASING'], {big: 'MIT', fg: '#7dd0ff'}));
  const cursors: THREE.Mesh[] = []; let labScreenMesh!: THREE.Mesh;
  for (const [x, ry] of [[-1.7, 0], [0.1, 0]] as [number, number][]) {
    e.add(e.tbox(1.5, 0.06, 0.8, 1), M.wood, x, 0.8, -4.0, lab); for (const dx of [-0.7, 0.7]) e.add(e.tbox(0.06, 0.78, 0.7, 1), M.metal, x + dx, 0.39, -4.0, lab);
    const c = crt(lab, x, 0.83, -4.0, scrLogin, ry, 1.1); if (x < 0) labScreenMesh = c.sc;
    cursors.push(e.add(new THREE.BoxGeometry(0.035, 0.05, 0.01), T('#7dff9a', {emissive: '#7dff9a', emissiveIntensity: 1}), x - 0.15, 1.04, -3.67, lab, false));
    e.add(e.tbox(0.5, 0.03, 0.18, 1), M.beige2, x, 0.84, -3.62, lab);
    e.add(new THREE.CylinderGeometry(0.06, 0.05, 0.1, 10), T('#f4f1ea'), x + 0.55, 0.88, -3.7, lab); e.add(new THREE.CylinderGeometry(0.1, 0.1, 0.004, 12), T('#8a5a3a'), x + 0.62, 0.836, -3.5, lab, false);
  }
  // the mail machine with a secret hatch ("DEBUG")
  e.add(e.tbox(1.0, 1.5, 0.8, 1), M.grey, 3.0, 0.75, -4.0, lab); e.add(e.tbox(0.9, 0.12, 0.7, 1), M.greyD, 3.0, 1.56, -4.0, lab);
  signBoard(lab, 'MAIL', 3.0, 1.3, -3.58, 0.7, 0.22, {bg: '#fff7d0', fg: '#24527e', border: '#24527e'});
  e.add(e.tbox(0.36, 0.36, 0.05, 1), M.dark, 3.0, 0.62, -3.6, lab);
  const hatch = new THREE.Group(); hatch.position.set(2.82, 0.8, -3.56); lab.add(hatch);
  e.add(e.tbox(0.34, 0.34, 0.03, 1), T('#e9b44c'), 0.17, -0.18, 0, hatch);
  signBoard(lab, 'DEBUG', 3.0, 0.38, -3.58, 0.5, 0.14, {bg: '#e9b44c', fg: '#2a2030', border: '#2a2030', aged: false});
  for (let i = 0; i < 5; i++) e.add(new THREE.CylinderGeometry(0.015, 0.015, 0.35 + i * 0.05, 6), T('#2a2030'), 2.5 + i * 0.05, 0.5, -3.58, lab, false);
  // corkboard with flyers, cables, shelf, radiator, bin
  e.add(e.tbox(0.08, 1.2, 2.0, 1), T('#9a6a3a'), -3.9, 1.9, -1.5, lab); e.add(new THREE.BoxGeometry(0.02, 1.1, 1.9), T('#c89a5a'), -3.84, 1.9, -1.5, lab, false);
  const labFlyers: THREE.Mesh[] = []; ['#fff7d0', '#cfe8ff', '#ffd6e0', '#d6ffd0', '#fff7d0', '#ffe0b0'].forEach((c, i) => { const m = paper(lab, -3.8, 1.5 + (i % 2) * 0.5, -2.2 + i * 0.32, c, Math.PI / 2, 0.26, 0.34); m.rotation.z = 0.1 * (i % 3 - 1); labFlyers.push(m); });
  for (let i = 0; i < 4; i++) e.wire([-3.0 + i * 0.4, 0.03, -3.9], [2.2 + i * 0.1, 0.03, -2.2 + i * 0.3], 0.02, 0.035, T(['#2f5f8a', '#7a3f6a', '#2f7a5a', '#3a3242'][i]), lab);
  e.add(e.tbox(0.3, 0.9, 1.4, 1), T('#cfc6b0'), -3.7, 0.45, 2.2, lab); e.add(e.tbox(1.2, 0.05, 0.4, 1), M.wood, -3.2, 2.9, -4.3, lab);
  for (let i = 0; i < 4; i++) e.add(e.tbox(0.12, 0.3 + (i % 2) * 0.05, 0.25, 1), T(['#e8584a', '#2fa39a', '#f2b33d', '#7a4fc2'][i]), -3.6 + i * 0.25, 3.07, -4.3, lab);
  const flakes: THREE.Mesh[] = []; for (let i = 0; i < 28; i++) flakes.push(e.add(new THREE.SphereGeometry(0.025, 6, 5), T('#ffffff', {emissive: '#ffffff', emissiveIntensity: 0.6}), 0, 0, -4.4, lab, false));
  const tubeOn = glow('#fffbe8', '#fff6d0', 1.0), tubeDim = glow('#c8c4b0', '#8a8670', 0.35);
  const tube = e.add(new THREE.BoxGeometry(1.6, 0.06, 0.16), tubeOn, 0, 3.52, -1.0, lab, false); e.add(e.tbox(1.7, 0.05, 0.3, 1), M.greyD, 0, 3.57, -1.0, lab);
  e.add(new THREE.CylinderGeometry(0.01, 0.01, 0.3, 6), M.dark, 0, 3.7, -1.0, lab, false);

  // ---------- MACHINE ROOM: cabinets, tape reels, phones, a clock ----------
  const mach = room(MACH, 11, -5, 5, 4.2, e.texMat(P.plaster(81, 150, 74), 3, 2), e.texMat(P.plaster(82, 200, 60), 4, 4), e.texMat(P.plaster(83, 40, 85), 3, 3));
  const lampGreen = glow('#9be36a', '#4bd03a', 1.2), lampRed = glow('#ff5a3c', '#ff3a1c', 1.3), lampOff = T('#58606a');
  const lamps: THREE.Mesh[] = [], reels: THREE.Object3D[] = [], fans: THREE.Object3D[] = [];
  const faceTex = (() => { const [c, g] = P.canvas(256, 512); g.fillStyle = '#7a848e'; g.fillRect(0, 0, 256, 512); for (let r = 0; r < 12; r++) { g.fillStyle = '#5a636c'; g.fillRect(14, 20 + r * 40, 228, 28); g.fillStyle = '#c9d2d8'; for (let k = 0; k < 6; k++) g.fillRect(24 + k * 36, 26 + r * 40, 22, 6); } return c; })();
  const cabMat = e.texMat(faceTex, 1, 1);
  const cab = (parent: THREE.Object3D, x: number, z: number, ry: number, reel = false, fan = false) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; parent.add(g);
    e.add(e.tbox(1.0, 2.4, 0.8, 1), M.greyD, 0, 1.2, 0, g); e.add(new THREE.PlaneGeometry(0.88, 2.2), cabMat, 0, 1.2, 0.405, g, false);
    for (let r = 0; r < 2; r++) for (let k = 0; k < 4; k++) lamps.push(e.add(new THREE.SphereGeometry(0.04, 8, 6), lampOff, -0.3 + k * 0.2, 2.25 - r * 0.14, 0.43, g, false));
    if (reel) for (const dx of [-0.24, 0.24]) {
      const rl = new THREE.Group(); rl.position.set(dx, 1.65, 0.45); g.add(rl);
      e.add(new THREE.CylinderGeometry(0.2, 0.2, 0.05, 20), T('#e9e4d8'), 0, 0, 0, rl, false).rotation.x = Math.PI / 2;
      for (let s = 0; s < 3; s++) { const sp = e.add(new THREE.BoxGeometry(0.34, 0.05, 0.02), T('#3a3242'), 0, 0, 0.03, rl, false); sp.rotation.z = s * Math.PI / 3; }
      reels.push(rl);
    }
    if (fan) { const f = new THREE.Group(); f.position.set(0, 2.62, 0.1); g.add(f); e.add(new THREE.CylinderGeometry(0.34, 0.34, 0.12, 18), M.dark, 0, 0, 0, f, false);
      const bl = new THREE.Group(); bl.position.y = 0.07; f.add(bl); for (let s = 0; s < 4; s++) { const b = e.add(new THREE.BoxGeometry(0.5, 0.01, 0.1), T('#e9e4d8'), 0, 0, 0, bl, false); b.rotation.y = s * Math.PI / 4; } fans.push(bl); }
    return g;
  };
  for (let i = 0; i < 8; i++) cab(mach, -4.2 + i * 1.2, -4.45, 0, i === 2 || i === 5, i % 3 === 1);
  for (let i = 0; i < 4; i++) cab(mach, -5.0, -3.0 + i * 1.15, Math.PI / 2, i === 1, i === 2);
  const burstCab = cab(mach, 3.2, -1.2, -Math.PI / 4 * 0.5);
  e.add(new THREE.PlaneGeometry(1.2, 2.3), new THREE.MeshBasicMaterial({color: '#fff2c0', fog: false}), 5.4, 1.15, 3.0, mach, false).rotation.y = -Math.PI / 2;     // the doorway: bright corridor
  e.add(e.tbox(0.3, 2.5, 1.5, 1), M.trim, 5.4, 1.25, 3.0, mach, false);
  for (const [a, b, c2, d] of [[-5.3, -3.2, 5.3, -3.2], [-5.3, 1.7, 5.3, 1.7]]) { void a; void b; void c2; void d; }
  for (const z of [-2.3, 0.5]) { const t = e.add(new THREE.PlaneGeometry(10, 0.12), T('#f2d36b'), 0, 0.012, z, mach, false); t.rotation.x = -Math.PI / 2; }
  for (const x of [-2.0, 2.0]) { const t = e.add(new THREE.PlaneGeometry(0.12, 4.6), T('#f2d36b'), x, 0.012, -0.9, mach, false); t.rotation.x = -Math.PI / 2; }
  const phones: World['phones'] = [];
  for (let i = 0; i < 4; i++) {
    const g = new THREE.Group(); g.position.set(5.4, 1.5, -3.2 + i * 1.35); g.rotation.y = -Math.PI / 2; mach.add(g);
    e.add(e.tbox(0.3, 0.4, 0.12, 1), T(['#e0603a', '#2fa39a', '#f2b33d', '#7a4fc2'][i]), 0, 0, 0, g);
    e.add(new THREE.CylinderGeometry(0.07, 0.07, 0.02, 12), T('#d8dde2'), 0, -0.04, 0.07, g, false).rotation.x = Math.PI / 2;
    const rec = new THREE.Group(); rec.position.set(0, 0.22, 0.07); g.add(rec); e.add(new THREE.CapsuleGeometry(0.035, 0.22, 4, 8), T('#2a2030'), 0, 0, 0, rec, false).rotation.z = Math.PI / 2;
    phones.push({g, rec});
  }
  const clock = new THREE.Group(); clock.position.set(0, 3.5, -4.52); mach.add(clock);
  e.add(new THREE.CylinderGeometry(0.4, 0.4, 0.08, 24), T('#f4ecd8'), 0, 0, 0.04, clock).rotation.x = Math.PI / 2;
  for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; e.add(new THREE.BoxGeometry(0.03, 0.07, 0.01), M.dark, Math.sin(a) * 0.32, Math.cos(a) * 0.32, 0.1, clock, false); }
  const clockHand = new THREE.Group(); clockHand.position.z = 0.11; clock.add(clockHand); e.add(new THREE.BoxGeometry(0.025, 0.3, 0.01), T('#2a2030'), 0, 0.13, 0, clockHand, false);
  signBoard(mach, 'COMPUTER CENTER', -2.6, 3.45, -4.5, 2.4, 0.5, {bg: '#e6f3ff', fg: '#24527e', border: '#24527e'});
  // the admin console (the screen that freezes)
  e.add(e.tbox(1.5, 0.06, 0.8, 1), M.wood, 2.0, 0.8, 0.9, mach); for (const dx of [-0.7, 0.7]) e.add(e.tbox(0.06, 0.78, 0.7, 1), M.metal, 2.0 + dx, 0.39, 0.9, mach);
  const scrOk = screenMat(mono(['LOAD AVG 0.4', 'USERS 12', 'ALL QUIET', '$ _'])), scrFrozen = screenMat(mono(['LOAD AVG 99.9', 'USERS ???', 'NOT RESPONDING', '$ _ _ _'], {bg: '#10243a', fg: '#9fd8ff'}));
  const consoleScr = crt(mach, 2.0, 0.83, 0.9, scrOk, 0, 1.2).sc;
  e.add(new THREE.CylinderGeometry(0.05, 0.05, 0.1, 10), T('#f4f1ea'), 1.5, 0.88, 1.0, mach); e.add(e.tbox(0.5, 0.5, 0.5, 1), M.wood, 4.5, 0.25, -3.4, mach);   // crate
  const flyers: THREE.Mesh[] = []; for (let i = 0; i < 18; i++) flyers.push(paper(S, 0, -50, 0, ['#fff7d0', '#cfe8ff', '#ffd6e0', '#d6ffd0'][i % 4], 0, 0.3, 0.4));
  for (let i = 0; i < 3; i++) e.add(new THREE.CylinderGeometry(0.2, 0.2, 0.5, 12), M.greyD, -4.4 + i * 0.5, 0.25, 3.8, mach);

  // ---------- INSIDE a computer: circuit board world ----------
  const inside = room(INSIDE, 10, -5, 5, 7, e.texMat((() => { const [c, g] = P.canvas(256, 256); g.fillStyle = '#1f5a6a'; g.fillRect(0, 0, 256, 256); g.strokeStyle = '#2f8aa0'; g.lineWidth = 3; for (let i = 0; i < 9; i++) { g.beginPath(); g.moveTo(0, i * 30); g.lineTo(256, i * 30 + 20); g.stroke(); } return c; })(), 3, 3),
    e.texMat((() => { const [c, g] = P.canvas(512, 512), r = P.rng(9); g.fillStyle = '#2f8a5a'; g.fillRect(0, 0, 512, 512); g.strokeStyle = '#e9c34a'; g.lineWidth = 6; g.lineCap = 'round'; for (let i = 0; i < 26; i++) { let x = r() * 512, y = r() * 512; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 4; k++) { if (k % 2) x += (r() - 0.5) * 220; else y += (r() - 0.5) * 220; g.lineTo(x, y); } g.stroke(); g.fillStyle = '#e9c34a'; g.beginPath(); g.arc(x, y, 9, 0, 7); g.fill(); } return c; })(), 3, 3),
    e.texMat(P.plaster(91, 200, 40), 2, 2), false, false);
  const ledOn = glow('#9be36a', '#4bd03a', 1.3), ledOff = T('#35523a');
  const leds: THREE.Mesh[] = [];
  const chips: [number, number, number, number, string][] = [[-2.8, -3.0, 2.2, 1.4, '#3a3242'], [2.2, -3.4, 2.6, 1.6, '#2a2c4a'], [-3.4, 0.4, 1.6, 1.0, '#4a3a52'], [3.5, 0.8, 1.8, 1.2, '#3a3242'], [-1.0, 2.8, 2.0, 0.8, '#2a2c4a']];
  for (const [x, z, w, d, c] of chips) {
    e.add(e.tbox(w, 0.45, d, 1), T(c), x, 0.22, z, inside);
    for (let k = 0; k < 7; k++) for (const s of [-1, 1]) e.add(new THREE.BoxGeometry(0.1, 0.06, 0.2), T('#c9d2d8'), x - w / 2 + 0.2 + k * ((w - 0.4) / 6), 0.05, z + s * (d / 2 + 0.06), inside, false);
    leds.push(e.add(new THREE.SphereGeometry(0.07, 8, 6), ledOff, x + w / 2 - 0.2, 0.5, z + d / 2 - 0.2, inside, false));
  }
  for (let i = 0; i < 8; i++) { const cx = -4 + i * 1.1, cz = 1.5 + (i % 3) * 0.5 + (i > 4 ? 1.6 : 0); e.add(new THREE.CylinderGeometry(0.18, 0.18, 0.55, 12), T(['#2f6fa8', '#c8402e', '#e9b44c'][i % 3]), cx, 0.28, cz, inside); leds.push(e.add(new THREE.SphereGeometry(0.05, 8, 6), ledOff, cx, 0.6, cz, inside, false)); }
  const port = new THREE.Group(); port.position.set(0, 0, -4.7); inside.add(port);
  for (const s of [-1, 1]) e.add(e.tbox(0.25, 3.2, 0.5, 1), M.metal, s * 1.0, 1.6, 0, port); e.add(e.tbox(2.25, 0.3, 0.5, 1), M.metal, 0, 3.15, 0, port);
  e.add(e.tbox(1.75, 2.9, 0.12, 1), T('#4a5a70'), 0, 1.45, -0.1, port);
  e.add(new THREE.CylinderGeometry(0.08, 0.08, 0.1, 10), T('#e8c34a'), 0.6, 1.4, 0.0, port, false).rotation.x = Math.PI / 2;
  for (let i = 0; i < 6; i++) e.wire([-4.6 + i * 1.4, 0.2, -4.4], [-4.0 + i * 1.5, 0.12, 2.4], 0.3, 0.05, T(['#2f5f8a', '#7a3f6a', '#e9b44c', '#3a3242'][i % 4]), inside);
  e.add(new THREE.CylinderGeometry(0.02, 0.02, 6.0, 6), M.dark, -3.2, 3.9, -2.2, inside, false);

  // ---------- KITCHEN: the cookie jar at night ----------
  const kit = room(KITCHEN, 7, -3.5, 3.5, 3, e.texMat(P.plaster(101, 48, 78), 2, 2), e.texMat(checker('#f4ecd8', '#c8402e', 8), 3, 3), e.texMat(P.plaster(102, 48, 88), 2, 2));
  e.add(e.tbox(5.2, 0.55, 0.7, 1), T('#7a9fc2'), 0.3, 0.275, -3.1, kit); e.add(e.tbox(5.3, 0.06, 0.78, 1), T('#e8e1d2'), 0.3, 0.58, -3.1, kit);
  for (let i = 0; i < 5; i++) e.add(new THREE.BoxGeometry(0.03, 0.04, 0.03), M.dark, -1.9 + i * 1.0, 0.4, -2.74, kit, false);
  const jar = new THREE.Group(); jar.position.set(-0.4, 0.61, -3.0); kit.add(jar);
  e.add(new THREE.CylinderGeometry(0.22, 0.22, 0.4, 16), new THREE.MeshToonMaterial({gradientMap: e.grad, color: '#cfe9f4', transparent: true, opacity: 0.45}), 0, 0.2, 0, jar, false).userData.ndSkip = true;
  const cookies: THREE.Mesh[] = []; for (let i = 0; i < 9; i++) { const m = e.add(new THREE.CylinderGeometry(0.09, 0.09, 0.03, 12), T('#b8763a'), Math.cos(i * 2.1) * 0.1, 0.04 + Math.floor(i / 3) * 0.05, Math.sin(i * 2.1) * 0.1, jar, false); m.rotation.z = 0.15 * (i % 3 - 1); cookies.push(m); }
  const jarLid = new THREE.Group(); jarLid.position.set(0, 0.41, 0); jar.add(jarLid); e.add(new THREE.CylinderGeometry(0.2, 0.2, 0.05, 16), T('#e9b44c'), 0, 0.025, 0, jarLid); e.add(new THREE.SphereGeometry(0.05, 8, 6), T('#e9b44c'), 0, 0.07, 0, jarLid, false);
  const cookieSign = signBoard(jar, 'COOKIES', 0, 0.2, 0.23, 0.36, 0.16, {bg: '#fff7d0', fg: '#8a4a1a', border: '#8a4a1a', aged: false});
  const heldCookie = e.add(new THREE.CylinderGeometry(0.1, 0.1, 0.035, 14), T('#c8843a'), 0, -50, 0, S, false);
  for (let i = 0; i < 3; i++) e.add(new THREE.SphereGeometry(0.014, 6, 5), T('#4a2a14'), (i - 1) * 0.05, 0.02, (i % 2) * 0.04, heldCookie, false);
  const fr = new THREE.Group(); fr.position.set(-2.7, 0, -3.0); kit.add(fr); e.add(e.tbox(0.95, 1.95, 0.8, 1), T('#e8e1d2'), 0, 0.98, 0, fr); e.add(e.tbox(0.03, 0.7, 0.04, 1), M.metal, 0.38, 1.4, 0.42, fr);
  signBoard(fr, 'NO DESSERT', 0, 1.35, 0.42, 0.6, 0.3, {bg: '#fff3c4', fg: '#c8402e', border: '#c8402e', aged: false});
  for (let i = 0; i < 6; i++) e.add(new THREE.BoxGeometry(0.1, 0.1, 0.03), T(['#e8584a', '#2fa39a', '#f2b33d', '#7a4fc2', '#4a8adf', '#8cc63f'][i]), -0.28 + (i % 3) * 0.28, 0.9 + Math.floor(i / 3) * 0.45, 0.42, fr, false);
  const moonTex = (() => { const [c, g] = P.canvas(256, 384); const gr = g.createLinearGradient(0, 0, 0, 384); gr.addColorStop(0, '#1d2a78'); gr.addColorStop(1, '#4a64c4'); g.fillStyle = gr; g.fillRect(0, 0, 256, 384); g.fillStyle = '#fff6d0'; g.beginPath(); g.arc(170, 110, 44, 0, 7); g.fill(); g.fillStyle = '#2a3366'; g.beginPath(); g.moveTo(0, 384); for (let x = 0; x <= 256; x += 32) g.lineTo(x, 280 + ((x * 7) % 40)); g.lineTo(256, 384); g.fill(); for (let i = 0; i < 14; i++) { g.fillStyle = '#fff'; g.fillRect((i * 83) % 256, (i * 47) % 200, 3, 3); } return c; })();
  winFrame(kit, 1.5, 1.9, -3.5, 1.1, 1.3, e.toon({map: tex(moonTex), emissive: '#ffffff', emissiveMap: tex(moonTex), emissiveIntensity: 0.8}));
  e.add(new THREE.CylinderGeometry(0.02, 0.02, 0.3, 6), M.metal, 1.5, 0.8, -3.2, kit, false); e.add(new THREE.CylinderGeometry(0.2, 0.17, 0.12, 12), M.metal, 1.5, 0.64, -3.1, kit);
  const drip = e.add(new THREE.SphereGeometry(0.025, 8, 6), T('#9fd8ff'), 1.5, 0.74, -3.0, kit, false);
  const cat = new THREE.Group(); cat.position.set(-1.5, 2.25, -3.45); kit.add(cat);
  e.add(new THREE.CylinderGeometry(0.3, 0.3, 0.08, 20), T('#f0a23a'), 0, 0, 0, cat).rotation.x = Math.PI / 2;
  for (const s of [-1, 1]) e.add(new THREE.ConeGeometry(0.1, 0.18, 4), T('#f0a23a'), s * 0.2, 0.3, 0, cat, false);
  const catEyes: THREE.Mesh[] = []; for (const s of [-1, 1]) { e.add(new THREE.SphereGeometry(0.07, 10, 8), T('#ffffff'), s * 0.12, 0.06, 0.05, cat, false); catEyes.push(e.add(new THREE.SphereGeometry(0.035, 8, 6), T('#1b1822'), s * 0.12, 0.06, 0.1, cat, false)); }
  const catTail = new THREE.Group(); catTail.position.set(0, -0.28, 0.02); cat.add(catTail); e.add(new THREE.CylinderGeometry(0.02, 0.02, 0.5, 6), T('#f0a23a'), 0, -0.25, 0, catTail, false); e.add(new THREE.SphereGeometry(0.06, 8, 6), T('#f0a23a'), 0, -0.52, 0, catTail, false);
  e.add(e.tbox(0.7, 0.5, 0.5, 1), M.wood, 2.8, 0.25, 0.3, kit); e.add(new THREE.CylinderGeometry(0.2, 0.2, 0.1, 14), T('#f4f1ea'), 2.8, 0.57, 0.3, kit);   // stool and plate
  e.add(new THREE.CylinderGeometry(0.26, 0.2, 0.3, 12), T('#7a9fc2'), -3.0, 0.15, 1.8, kit);                        // bin

  // ---------- COURT: bench, scales, flag, bright windows ----------
  const court = room(COURT, 10, -5, 5, 5.5, e.texMat(P.planks(111), 3, 2), e.texMat(P.planks(112), 4, 4), e.texMat(P.plaster(113, 30, 70), 3, 3));
  e.add(e.tbox(4.6, 0.5, 1.8, 1), M.woodD, 0, 0.25, -3.9, court); e.add(e.tbox(4.8, 1.05, 0.3, 1), M.wood, 0, 0.525, -2.9, court); e.add(e.tbox(5.0, 0.1, 0.5, 1), T('#6a4a2a'), 0, 1.07, -2.85, court);
  e.add(e.tbox(1.6, 0.8, 0.2, 1), M.wood, -1.2, 0.4, -1.4, court); for (const s of [-1, 1]) e.add(e.tbox(0.15, 0.8, 1.0, 1), M.wood, -1.2 + s * 0.78, 0.4, -1.9, court);                   // witness stand
  e.add(e.tbox(0.6, 0.06, 0.2, 1), T('#6a4a2a'), -1.2, 0.82, -1.4, court);
  const gold = glow('#e8c34a', '#8a6a10', 0.3);
  const scales = new THREE.Group(); scales.position.set(-1.9, 1.12, -2.85); court.add(scales);
  e.add(new THREE.CylinderGeometry(0.04, 0.07, 0.5, 8), gold, 0, 0.25, 0, scales); const beam = new THREE.Group(); beam.position.y = 0.55; scales.add(beam);
  e.add(new THREE.BoxGeometry(0.9, 0.04, 0.04), gold, 0, 0, 0, beam); for (const s of [-1, 1]) { e.wire([s * 0.42, 0, 0], [s * 0.42, -0.35, 0], 0, 0.008, gold, beam); e.add(new THREE.CylinderGeometry(0.14, 0.03, 0.05, 12), gold, s * 0.42, -0.38, 0, beam); }
  scales.userData.beam = beam;
  const gavel = new THREE.Group(); gavel.position.set(0.5, 1.12, -2.85); court.add(gavel);
  e.add(new THREE.CylinderGeometry(0.1, 0.1, 0.05, 12), M.woodD, 0, 0.025, 0, gavel);
  const gh = new THREE.Group(); gh.position.set(0.0, 0.3, 0); gavel.add(gh); e.add(new THREE.BoxGeometry(0.22, 0.12, 0.12), T('#6a4a2a'), 0, 0.12, 0, gh); e.add(new THREE.CylinderGeometry(0.02, 0.02, 0.3, 6), T('#6a4a2a'), 0, -0.06, 0, gh, false);
  gavel.userData.head = gh;
  const flagPole = e.add(new THREE.CylinderGeometry(0.04, 0.04, 3.4, 8), gold, 3.0, 1.7, -4.4, court);
  const courtFlag = e.add(new THREE.PlaneGeometry(1.0, 0.7, 10, 5), e.toon({map: tex(P.sign('★ ★ ★', {w: 256, h: 180, bg: '#2f5fb0', fg: '#ffffff', border: '#f4ecd8', aged: false})), side: THREE.DoubleSide}), 3.55, 2.9, -4.4, court, true);
  courtFlag.userData.base = (courtFlag.geometry.attributes.position.array as Float32Array).slice(); void flagPole;
  const sunMat = new THREE.MeshBasicMaterial({color: '#fff6d0', transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide, fog: false});
  for (const s of [-1, 1]) for (const z of [-2.8, 0.4]) {
    e.add(new THREE.PlaneGeometry(1.1, 2.6), new THREE.MeshBasicMaterial({color: '#e8f4ff', fog: false}), s * 4.97, 2.8, z, court, false).rotation.y = -s * Math.PI / 2;
    for (const dy of [-1, 1]) e.add(e.tbox(0.12, 0.1, 1.3, 1), M.trim, s * 4.93, 2.8 + dy * 1.35, z, court, false);
    for (const dz of [-1, 1]) e.add(e.tbox(0.12, 2.7, 0.1, 1), M.trim, s * 4.93, 2.8, z + dz * 0.6, court, false);
    e.add(e.tbox(0.1, 2.6, 0.08, 1), M.trim, s * 4.93, 2.8, z, court, false);
    const beamM = e.add(new THREE.PlaneGeometry(1.0, 6.4), sunMat, s * 3.0, 1.6, z, court, false); beamM.rotation.set(0, -s * Math.PI / 2, 0.55 * s); beamM.userData.ndSkip = true;
  }
  const motes: THREE.Mesh[] = []; for (let i = 0; i < 26; i++) motes.push(e.add(new THREE.SphereGeometry(0.02, 6, 5), T('#fff6d0', {emissive: '#fff6d0', emissiveIntensity: 0.8}), 0, 0, 0, court, false));
  for (let r = 0; r < 2; r++) for (const s of [-1, 1]) e.add(e.tbox(3.6, 0.9, 0.5, 1), M.woodD, s * 2.6, 0.45, 1.6 + r * 1.6, court);
  e.add(e.tbox(1.4, 0.8, 0.7, 1), M.woodD, 2.6, 0.4, -2.0, court);                                                                          // clerk's desk
  const papers: THREE.Mesh[] = []; for (let i = 0; i < 5; i++) papers.push(paper(court, 2.4 + i * 0.1, 0.84 + i * 0.006, -2.0, '#fffaf0', 0.2 * i, 0.22, 0.3)); papers.forEach((p) => { p.rotation.x = -Math.PI / 2; });

  // ---------- CLASSROOM: the chalkboard, rows of desks, a snowy window ----------
  const cls = room(CLASS, 9, -4, 4, 3.6, e.texMat(P.plaster(121, 100, 78), 3, 2), M.woodD, e.texMat(P.plaster(122, 40, 88), 3, 3));
  e.add(e.tbox(4.4, 1.7, 0.1, 1), M.wood, 0, 1.95, -3.9, cls);
  const chalkTex = (() => { const [c, g] = P.canvas(1024, 400); g.fillStyle = '#23402f'; g.fillRect(0, 0, 1024, 400); g.fillStyle = '#eef4ff'; g.font = '110px "Lilita One"'; g.textAlign = 'center'; g.fillText('LESSON 1: TRUST?', 512, 190); g.font = '56px "Lilita One"'; g.fillStyle = '#d8e8ff'; g.fillText('(do not leave doors open)', 512, 290); return c; })();
  const chalkText = e.add(new THREE.PlaneGeometry(4.2, 1.6), e.toon({map: tex(chalkTex), emissive: '#ffffff', emissiveMap: tex(chalkTex), emissiveIntensity: 0.25}), 0, 1.95, -3.83, cls, false);
  e.add(e.tbox(4.4, 0.06, 0.25, 1), M.wood, 0, 1.05, -3.78, cls);
  for (let r = 0; r < 3; r++) for (let c2 = 0; c2 < 4; c2++) { e.add(e.tbox(0.9, 0.06, 0.6, 1), M.wood, -2.55 + c2 * 1.7, 0.75, -1.2 + r * 1.5, cls); for (const dx of [-0.4, 0.4]) e.add(e.tbox(0.05, 0.75, 0.05, 1), M.metal, -2.55 + c2 * 1.7 + dx, 0.37, -1.2 + r * 1.5, cls, false); }
  winFrame(cls, 3.0, 2.1, -4.0, 1.4, 1.2, e.toon({map: tex(winTex), emissive: '#ffffff', emissiveMap: tex(winTex), emissiveIntensity: 0.8}));
  e.add(e.tbox(0.7, 0.9, 0.5, 1), T('#cfc6b0'), -3.9, 0.45, 2.8, cls);
  const chalk = new THREE.Group(); chalk.position.set(0, -50, 0); S.add(chalk); e.add(new THREE.CylinderGeometry(0.02, 0.02, 0.13, 8), T('#ffffff'), 0, 0, 0, chalk, false);

  return {door, doorLight, flags, hallScreens, scrHappy, scrShock, plaque, worms, tag, die, ring, fakeYes, dieFace: dieMesh, dieMats,
    scrLogin, scrMit, labScreen: labScreenMesh, cursors, tube, tubeOn, tubeDim, flakes, hatch, labFlyers,
    lamps, lampGreen, lampRed, lampOff, reels, fans, phones, clockHand, consoleScr, scrOk, scrFrozen, flyers, burstCab,
    port, leds, ledOn, ledOff, jarLid, cookies, heldCookie, catTail, catEyes, drip, cookieSign,
    gavel, scales, motes, courtFlag, papers, chalk, chalkText};
}
