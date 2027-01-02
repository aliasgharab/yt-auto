// World for "cuckooegg": Cliff Stoll and the 75-cent hacker. Four rooms, far apart (so the camera wipes between them):
// the day lab (0), the accounting office (40), the night lab (80) and the classroom "switches" room (120).
// Every room: x from -4.5 to 4.5, back wall at z = -2.6, open towards +z (the camera side), floor y = 0.
import * as THREE from 'three';
import {ToonEngine} from '../../toon/engine';
import * as P from '../../toon/paint';
import {V3} from '../../toon/motion';

export const LAB_O: V3 = [0, 0, 0], ACC_O: V3 = [40, 0, 0], NIGHT_O: V3 = [80, 0, 0], SW_O: V3 = [120, 0, 0];
/** Errata's accent red: ONLY the hand-drawn ring on the trick object uses it */
export const ACCENT = '#FF2A2A';
export const DESK_X = 1.2;                          // lab desk
export const NDESKS = 10;
export const deskX = (i: number) => SW_O[0] - 3.6 + i * 0.8;

export type World = {
  hookSign: THREE.Group; hookCoin: THREE.Mesh; bagLab: THREE.Group; labDust: THREE.Mesh[]; reels: THREE.Object3D[];
  loginMat: THREE.MeshBasicMaterial; loginTex: THREE.Texture; hackShadow: THREE.Mesh; folderStack: THREE.Object3D[]; folderLabel: THREE.Group;
  clockHand: THREE.Object3D; fan: THREE.Object3D; ledgerCoin: THREE.Mesh; ledger: THREE.Group;
  printers: {strip: THREE.Mesh; lamp: THREE.Mesh; sheet: THREE.Mesh}[]; modemLamps: THREE.Mesh[]; beeper: THREE.Mesh; beeperOn: THREE.Material; beeperOff: THREE.Material;
  bagNight: THREE.Group; bigStrip: THREE.Mesh; spill: THREE.Mesh; tangle: THREE.Group; glows: THREE.Mesh[]; lampGlow: THREE.Mesh;
  phones: THREE.Mesh[]; deskLamps: THREE.Mesh[]; lampOn: THREE.Material; lampOff: THREE.Material; notes: THREE.Mesh[]; bead: THREE.Mesh;
  board: {tex: THREE.CanvasTexture; draw: (p: number, germany: number) => void}; handFolder: THREE.Mesh; ring: THREE.Mesh; letter: THREE.Mesh;
  screens: THREE.Mesh[]; flash: THREE.Mesh;
};

export function buildWorld(e: ToonEngine): World {
  const T = (c: string, extra: THREE.MeshToonMaterialParameters = {}) => e.toon({color: c, ...extra});
  const S = e.scene;
  const M = {
    plasterLab: e.texMat(P.plaster(61, 42, 78), 1, 1), plasterAcc: e.texMat(P.plaster(62, 48, 82), 1, 1), plasterNight: e.texMat(P.plaster(63, 40, 70), 1, 1),
    plasterSw: e.texMat(P.plaster(64, 170, 80), 1, 1), floorLab: e.texMat(P.planks(65), 2, 2), floorAcc: e.texMat(P.planks(66), 2, 2),
    floorNight: e.texMat(P.planks(67), 2, 2), floorSw: e.texMat(P.planks(68), 2, 2), brick: e.texMat(P.brick(5, 30, 22, 50), 1, 1),
    beige: T('#d9cfb8'), beige2: T('#c4b99d'), dark: T('#2f2c38'), metal: T('#9fb0b8'), wood: e.texMat(P.planks(69), 1, 1), paper: T('#f7f3e8'),
    green: T('#7cd9a0', {emissive: '#3aa86a', emissiveIntensity: 0.5}), trim: T('#f4ecd8'), manila: T('#e8c987'), gold: T('#e8b73a', {emissive: '#7a5200', emissiveIntensity: 0.3}),
    chalk: T('#28433a'), red: T('#a8322a'), blue: T('#3b5fa8'), teal: T('#2f8f83'),
  };
  const signBoard = (parent: THREE.Object3D, text: string, x: number, y: number, z: number, w: number, h: number, o: Parameters<typeof P.sign>[1] = {}) => {
    const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g);
    e.add(e.tbox(w + 0.1, h + 0.1, 0.07, 1), M.dark, 0, 0, 0, g);
    e.add(new THREE.PlaneGeometry(w, h), e.toon({map: P.tex(P.sign(text, {w: Math.round(512 * w / h * 0.5) * 2 || 512, h: 256, ...o}))}), 0, 0, 0.04, g, false);
    return g;
  };
  const glows: THREE.Mesh[] = [];
  const glow = (col: string, a: number, size: number, x: number, y: number, z: number, parent: THREE.Object3D = S) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({map: P.tex(P.radial(col, a)), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false}));
    m.position.set(x, y, z); m.userData.ndSkip = true; m.renderOrder = 5; parent.add(m); glows.push(m); return m;
  };
  /** shell of a room: floor, back wall, side walls, ceiling. `doorway` cuts a hole (x0..x1) in the back wall */
  const room = (o: V3, wall: THREE.Material, floor: THREE.Material, h = 3.2, doorway?: [number, number, number]) => {
    const g = new THREE.Group(); g.position.set(...o); S.add(g);
    e.add(e.tbox(9.4, 0.2, 10, 2), floor, 0, -0.1, 2.4, g, false);
    if (doorway) {
      const [d0, d1, dh] = doorway;
      e.add(e.tbox(d0 + 4.7, h, 0.2, 2), wall, (-4.7 + d0) / 2, h / 2, -2.7, g, false);
      e.add(e.tbox(4.7 - d1, h, 0.2, 2), wall, (d1 + 4.7) / 2, h / 2, -2.7, g, false);
      e.add(e.tbox(d1 - d0, h - dh, 0.2, 2), wall, (d0 + d1) / 2, dh + (h - dh) / 2, -2.7, g, false);
    } else e.add(e.tbox(9.4, h, 0.2, 2), wall, 0, h / 2, -2.7, g, false);
    for (const s of [-1, 1]) e.add(e.tbox(0.2, h, 10, 2), wall, s * 4.6, h / 2, 2.4, g, false);
    e.add(e.tbox(9.4, 0.2, 10, 2), T('#e9e2d2'), 0, h + 0.1, 2.4, g, false);
    e.add(e.tbox(9.2, 0.14, 0.06, 1), M.trim, 0, 0.09, -2.55, g);            // skirting
    return g;
  };
  const screenTex = (lines: string[], col = '#7cf0a8', bg = '#04130c', w = 256, h = 192) => {
    const [c, g] = P.canvas(w, h); g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = col; g.font = '16px monospace';
    lines.forEach((l, i) => g.fillText(l, 10, 22 + i * 19)); return c;
  };
  const crt = (parent: THREE.Object3D, x: number, y: number, z: number, s: number, tex: THREE.Texture | null, ry = 0) => {
    const g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(s); g.rotation.y = ry; parent.add(g);
    e.add(e.tbox(0.5, 0.42, 0.4, 1), M.beige, 0, 0.21, 0, g);
    e.add(e.tbox(0.38, 0.22, 0.3, 1), M.beige2, 0, 0.5, -0.02, g);
    e.add(new THREE.BoxGeometry(0.4, 0.34, 0.1), M.beige, 0, 0.29, 0.2, g, false);
    const scr = e.add(new THREE.PlaneGeometry(0.34, 0.26), tex ? new THREE.MeshBasicMaterial({map: tex, fog: false}) : M.green, 0, 0.29, 0.252, g, false);
    e.add(e.tbox(0.46, 0.04, 0.14, 1), M.beige2, 0, 0.02, 0.3, g);
    return scr;
  };
  const desk = (parent: THREE.Object3D, x: number, z: number, w: number, d: number, h = 0.78, mat: THREE.Material = M.wood) => {
    e.add(e.tbox(w, 0.07, d, 1), mat, x, h, z, parent);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) e.add(new THREE.BoxGeometry(0.06, h, 0.06), M.dark, x + sx * (w / 2 - 0.05), h / 2, z + sz * (d / 2 - 0.05), parent);
    e.add(e.tbox(w - 0.1, 0.4, 0.04, 1), mat, x, h - 0.25, z - d / 2 + 0.05, parent);
  };
  const bag = (parent: THREE.Object3D, x: number, z: number, col: string) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); parent.add(g);
    const b = e.add(new THREE.CapsuleGeometry(0.3, 1.3, 6, 16), T(col), 0, 0.3, 0, g); b.rotation.z = Math.PI / 2;
    for (const i of [-2, 2]) e.add(new THREE.TorusGeometry(0.3, 0.018, 6, 20), T('#b8621f'), i * 0.28, 0.3, 0, g, false).rotation.y = Math.PI / 2;
    e.add(e.tbox(0.5, 0.14, 0.34, 1), T('#f4ecd8'), -0.72, 0.62, 0.0, g);
    return g;
  };
  const sheetTex = () => { const [c, g] = P.canvas(128, 128); g.fillStyle = '#f7f3e8'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#b9e0c8'; for (let y = 0; y < 128; y += 16) g.fillRect(0, y, 128, 8);
    g.fillStyle = '#7a8a84'; for (let y = 6; y < 128; y += 16) g.fillRect(4, y, 100 - (y * 7) % 50, 2); return c; };

  // ======================================================= LAB (day)
  const lab = room(LAB_O, M.plasterLab, M.floorLab);
  // window with hills (painted), sunbeams and dust
  const [wc, wg] = P.canvas(256, 256);
  const sk = wg.createLinearGradient(0, 0, 0, 256); sk.addColorStop(0, '#6fb0ee'); sk.addColorStop(1, '#d6ecff'); wg.fillStyle = sk; wg.fillRect(0, 0, 256, 256);
  wg.fillStyle = '#8fc070'; wg.beginPath(); wg.moveTo(0, 190); wg.quadraticCurveTo(70, 120, 140, 180); wg.quadraticCurveTo(200, 140, 256, 170); wg.lineTo(256, 256); wg.lineTo(0, 256); wg.fill();
  wg.fillStyle = '#5a9a58'; wg.beginPath(); wg.moveTo(0, 220); wg.quadraticCurveTo(90, 170, 170, 215); wg.quadraticCurveTo(220, 200, 256, 210); wg.lineTo(256, 256); wg.lineTo(0, 256); wg.fill();
  wg.fillStyle = '#fff'; wg.beginPath(); wg.ellipse(80, 60, 34, 12, 0, 0, 7); wg.ellipse(110, 52, 26, 10, 0, 0, 7); wg.fill();
  const win = new THREE.Group(); win.position.set(3.3, 1.9, -2.58); lab.add(win);
  e.add(e.tbox(1.7, 1.5, 0.08, 1), M.trim, 0, 0, 0, win);
  e.add(new THREE.PlaneGeometry(1.5, 1.3), new THREE.MeshBasicMaterial({map: P.tex(wc), fog: false}), 0, 0, 0.05, win, false);
  e.add(new THREE.BoxGeometry(0.06, 1.3, 0.08), M.trim, 0, 0, 0.07, win, false); e.add(new THREE.BoxGeometry(1.5, 0.06, 0.08), M.trim, 0, 0, 0.07, win, false);
  e.add(e.tbox(1.9, 0.1, 0.3, 1), M.trim, 0, -0.8, 0.12, win);
  for (let i = 0; i < 3; i++) {                                                   // sunbeams (soft, no outline)
    const b = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 3.6), new THREE.MeshBasicMaterial({color: '#fff6d0', transparent: true, opacity: 0.1, depthWrite: false, side: THREE.DoubleSide, fog: false}));
    b.position.set(3.0 - i * 0.6 - 0.8, 1.2, -1.3 + i * 0.4); b.rotation.set(0.3, 0.2, -0.55); b.userData.ndSkip = true; lab.add(b);
  }
  const labDust: THREE.Mesh[] = [];
  for (let i = 0; i < 16; i++) labDust.push(e.add(new THREE.SphereGeometry(0.015, 6, 5), new THREE.MeshBasicMaterial({color: '#fff6d0', transparent: true, opacity: 0.8, fog: false}), 0, 1, 0, lab, false));
  // the wall of green-screen monitors
  const [lc0] = [screenTex(['login: ops', 'login: ops', 'login: sysmgr', 'login: guest', 'login: ops', 'ACCT 75c.....', 'login: root', 'login: sysmgr'])];
  const [loginC, lg] = P.canvas(256, 512);
  lg.fillStyle = '#04130c'; lg.fillRect(0, 0, 256, 512); lg.font = '17px monospace'; const lr = P.rng(9);
  const names = ['ops', 'guest', 'sysmgr', 'field', 'svc', 'anon', 'hunter', 'root'];
  for (let i = 0; i < 24; i++) { lg.fillStyle = i % 7 === 3 ? '#ffe66b' : '#7cf0a8'; lg.fillText(`${String(1000 + Math.floor(lr() * 8999))} login ${names[Math.floor(lr() * 8)]} ${lr() > 0.5 ? 'ok' : '--'}`, 8, 20 + i * 21); }
  const loginTex = P.tex(loginC, 1, 0.4); const loginMat = new THREE.MeshBasicMaterial({map: loginTex, fog: false});
  const screens: THREE.Mesh[] = [];
  for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) {
    const big = r === 1 && c === 1, x = -4.0 + c * 0.66, y = 1.0 + r * 0.6;
    const mg = new THREE.Group(); mg.position.set(x, y, -2.42); lab.add(mg);
    e.add(e.tbox(0.58, 0.5, 0.3, 1), M.beige, 0, 0.25, 0, mg);
    const s = e.add(new THREE.PlaneGeometry(0.44, 0.34), big ? loginMat : new THREE.MeshBasicMaterial({map: (c + r) % 2 ? lc0 ? P.tex(lc0) : null : P.tex(screenTex(['ACCT 75c', 'run batch', '> _', 'tape 3', 'ok']) ), fog: false}), 0, 0.27, 0.16, mg, false);
    screens.push(s);
  }
  // the hacker's shadow on the big monitor: a dark hooded silhouette, fades in on "sneaking in"
  const hs = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.33), new THREE.MeshBasicMaterial({map: P.tex((() => { const [c, g] = P.canvas(128, 128); g.clearRect(0, 0, 128, 128); g.fillStyle = 'rgba(8,10,14,0.92)';
    g.beginPath(); g.arc(64, 46, 22, 0, 7); g.fill(); g.beginPath(); g.moveTo(22, 128); g.quadraticCurveTo(26, 70, 64, 66); g.quadraticCurveTo(102, 70, 106, 128); g.fill();
    g.fillStyle = '#ffe66b'; g.beginPath(); g.ellipse(56, 48, 4, 2.4, 0, 0, 7); g.ellipse(72, 48, 4, 2.4, 0, 0, 7); g.fill(); return c; })()), transparent: true, opacity: 0, fog: false, depthWrite: false}));
  hs.position.set(-4.0 + 0.66, 1.0 + 0.6 + 0.27, -2.42 + 0.17); hs.userData.ndSkip = true; lab.add(hs);
  // tape-reel cabinet, paper stacks, shelves, poster
  const cab = new THREE.Group(); cab.position.set(-0.7, 0, -2.2); lab.add(cab);
  e.add(e.tbox(0.9, 1.7, 0.6, 1), T('#a9b2b8'), 0, 0.85, 0, cab);
  const reels: THREE.Object3D[] = [];
  for (const dx of [-0.2, 0.2]) { const r = new THREE.Group(); r.position.set(dx, 1.35, 0.31); cab.add(r);
    e.add(new THREE.CylinderGeometry(0.17, 0.17, 0.04, 20), T('#2f2c38'), 0, 0, 0, r, false).rotation.x = Math.PI / 2;
    for (let k = 0; k < 3; k++) { const sp = e.add(new THREE.BoxGeometry(0.05, 0.3, 0.05), T('#e8b73a'), 0, 0, 0.03, r, false); sp.rotation.z = (k * Math.PI) / 3; }
    reels.push(r); }
  e.add(new THREE.BoxGeometry(0.7, 0.3, 0.05), T('#4a5a6a'), 0, 0.7, 0.31, cab, false);
  for (const [x, z] of [[2.9, -2.0], [-1.6, -1.9], [3.5, -1.2]] as [number, number][]) {
    const pm = e.texMat(sheetTex(), 1, 2); e.add(e.tbox(0.6, 0.6, 0.45, 1), pm, x, 0.3, z, lab); e.add(new THREE.BoxGeometry(0.5, 0.05, 0.4), M.paper, x, 0.63, z, lab, false);
  }
  e.add(new THREE.BoxGeometry(1.4, 0.05, 0.3), M.wood, -2.6, 2.4, -2.45, lab); e.add(e.tbox(0.3, 0.2, 0.2, 1), T('#c8563a'), -2.2, 2.52, -2.45, lab);
  const cupY = e.add(new THREE.CylinderGeometry(0.06, 0.05, 0.12, 10), T('#f2c23a'), 3.6, 0.84, -1.65, lab); void cupY;
  signBoard(lab, 'KEEP OUT · COMPUTING', -3.9, 2.9, -2.5, 1.5, 0.24, {bg: '#f2e6c0', fg: '#3a2f45'});
  // the desk with the terminal (the fake SDINET stack goes here)
  desk(lab, DESK_X, -1.8, 2.1, 0.9);
  crt(lab, 1.95, 0.815, -1.95, 1.15, null);
  e.add(e.tbox(0.5, 0.03, 0.16, 1), M.beige2, 0.8, 0.815, -1.35, lab);
  e.add(new THREE.CylinderGeometry(0.09, 0.09, 0.01, 16), M.gold, 0.4, 0.83, -1.5, lab, false);                  // a coin on the blotter (the hook's prop)
  const folderStack: THREE.Object3D[] = [];
  const fsg = new THREE.Group(); fsg.position.set(1.05, 0.82, -1.75); lab.add(fsg);
  for (let i = 0; i < 14; i++) { const s = e.add(e.tbox(0.62, 0.045, 0.44, 1), T(['#e8c987', '#dcb877', '#f0d59a'][i % 3]), 0.01 * Math.sin(i * 2), 0.0225 + i * 0.048, 0.01 * Math.cos(i * 1.7), fsg); s.rotation.y = 0.05 * Math.sin(i * 3); s.visible = false; folderStack.push(s); }
  const folderLabel = signBoard(fsg, 'SDINET FILES', 0, 0.3, 0.27, 0.56, 0.16, {bg: '#fff5d8', fg: '#a8322a', border: '#a8322a'}); folderLabel.visible = false;
  // the sleeping bag under the desk (tag: LAB NIGHT SHIFT), pillow, the hook coin
  const bagLab = bag(lab, 1.0, -0.95, '#3f6fb0'); bagLab.position.set(1.0, 0, -0.85);
  signBoard(bagLab, 'LAB NIGHT SHIFT', 0.55, 0.34, 0.34, 0.56, 0.17, {bg: '#fff5d8', fg: '#3a2f45'});
  const hookCoin = e.add(new THREE.CylinderGeometry(0.075, 0.075, 0.02, 20), M.gold, 0, -50, 0, lab, false); hookCoin.rotation.x = Math.PI / 2;
  const hookSign = signBoard(lab, '75 CENTS, ONE SPY', 1.2, 2.55, -2.5, 2.0, 0.42, {bg: '#fff5d8', fg: '#2a2030', border: '#2a2030'});
  e.add(new THREE.BoxGeometry(0.1, 0.1, 0.06), T('#e8b73a'), 0.95, 0.42, 0, hookSign, false);
  // a chair and a bin for life
  e.add(e.tbox(0.5, 0.06, 0.5, 1), M.blue, 2.6, 0.5, -0.8, lab); e.add(new THREE.BoxGeometry(0.5, 0.5, 0.05), M.blue, 2.6, 0.78, -1.05, lab); e.add(new THREE.CylinderGeometry(0.04, 0.04, 0.5, 6), M.dark, 2.6, 0.25, -0.8, lab);
  e.add(new THREE.CylinderGeometry(0.2, 0.17, 0.4, 12), M.metal, -3.9, 0.2, -1.4, lab);

  // ======================================================= ACCOUNTING (interior)
  const acc = room(ACC_O, M.plasterAcc, M.floorAcc, 3.2, [2.3, 3.7, 2.4]);
  const hall = e.add(new THREE.PlaneGeometry(1.4, 2.4), T('#6a6a80'), 3.0, 1.2, -3.6, acc, false);
  e.add(new THREE.BoxGeometry(1.4, 0.05, 1.5), T('#8a8a98'), 3.0, 0.02, -3.0, acc, false); void hall;
  for (const s of [-1, 1]) e.add(e.tbox(0.12, 2.5, 0.3, 1), M.trim, 3.0 + s * 0.75, 1.25, -2.6, acc);
  e.add(e.tbox(1.7, 0.14, 0.3, 1), M.trim, 3.0, 2.5, -2.6, acc);
  signBoard(acc, 'ACCOUNTING', 3.0, 2.8, -2.42, 1.3, 0.3, {bg: '#2f4a3a', fg: '#f4ecd8', border: '#f4ecd8'});
  for (let i = 0; i < 3; i++) { const fc = new THREE.Group(); fc.position.set(-3.7 + i * 0.85, 0, -2.2); acc.add(fc);
    e.add(e.tbox(0.75, 1.5, 0.55, 1), T('#7d8a8f'), 0, 0.75, 0, fc);
    for (let k = 0; k < 3; k++) { e.add(new THREE.BoxGeometry(0.66, 0.4, 0.04), T('#95a3a8'), 0, 0.3 + k * 0.45, 0.29, fc, false); e.add(new THREE.BoxGeometry(0.16, 0.04, 0.05), M.dark, 0, 0.36 + k * 0.45, 0.32, fc, false); } }
  const clock = new THREE.Group(); clock.position.set(-0.4, 2.6, -2.56); acc.add(clock);
  e.add(new THREE.CylinderGeometry(0.38, 0.38, 0.06, 28), T('#f7f3e8'), 0, 0, 0, clock).rotation.x = Math.PI / 2;
  e.add(new THREE.TorusGeometry(0.38, 0.03, 8, 28), M.dark, 0, 0, 0.02, clock, false);
  for (let k = 0; k < 12; k++) { const tk = e.add(new THREE.BoxGeometry(0.02, 0.06, 0.02), M.dark, Math.sin((k * Math.PI) / 6) * 0.31, Math.cos((k * Math.PI) / 6) * 0.31, 0.05, clock, false); tk.rotation.z = -(k * Math.PI) / 6; }
  e.add(new THREE.BoxGeometry(0.03, 0.2, 0.02), M.dark, 0, 0.1, 0.05, clock, false);
  const clockHand = new THREE.Group(); clockHand.position.z = 0.06; clock.add(clockHand);
  e.add(new THREE.BoxGeometry(0.02, 0.32, 0.02), T('#c8402e'), 0, 0.16, 0, clockHand, false);
  const fan = new THREE.Group(); fan.position.set(0.9, 3.0, -0.4); acc.add(fan);
  e.add(new THREE.CylinderGeometry(0.02, 0.02, 0.2, 6), M.dark, 0, 0.1, 0, fan); e.add(new THREE.CylinderGeometry(0.1, 0.1, 0.1, 12), M.dark, 0, -0.02, 0, fan);
  const rot = new THREE.Group(); rot.name = 'rotor'; fan.add(rot);
  for (let k = 0; k < 4; k++) { const bl = e.add(new THREE.BoxGeometry(0.7, 0.02, 0.16), T('#8a6a48'), 0.4, -0.05, 0, rot, false); bl.parent!.remove(bl); const pv = new THREE.Group(); pv.rotation.y = (k * Math.PI) / 2; pv.add(bl); rot.add(pv); }
  desk(acc, 0.8, -1.5, 2.2, 0.95, 0.78, T('#8a5a3a'));
  const ledger = new THREE.Group(); ledger.position.set(0.2, 0.92, -1.3); ledger.rotation.x = -0.55; acc.add(ledger);
  e.add(e.tbox(0.95, 0.66, 0.06, 1), T('#2f4a3a'), 0, 0, -0.03, ledger);
  e.add(new THREE.PlaneGeometry(0.9, 0.6), e.toon({map: P.tex((() => { const [c, g] = P.canvas(512, 340); g.fillStyle = '#f7f0d8'; g.fillRect(0, 0, 512, 340); g.strokeStyle = '#8fb0c8'; g.lineWidth = 2;
    for (let y = 30; y < 340; y += 28) { g.beginPath(); g.moveTo(10, y); g.lineTo(502, y); g.stroke(); } g.fillStyle = '#3a2f45'; g.font = '26px monospace'; for (let y = 1; y < 6; y++) g.fillText(`${(1000 + y * 137) % 999}.${(y * 37) % 99}   OK`, 24, 30 + y * 28);
    g.fillStyle = '#a8322a'; g.font = '60px "Lilita One"'; g.textAlign = 'center'; g.fillText('OFF BY $0.75', 256, 290); return c; })())}), 0, 0, 0.005, ledger, false);
  const ledgerCoin = e.add(new THREE.CylinderGeometry(0.09, 0.09, 0.02, 20), M.gold, 0.0, -0.05, 0.04, ledger, false); ledgerCoin.rotation.x = Math.PI / 2;
  e.add(e.tbox(0.3, 0.22, 0.12, 1), M.beige, -0.6, 0.93, -1.6, acc); e.add(new THREE.CylinderGeometry(0.06, 0.05, 0.12, 10), T('#c8563a'), -0.2, 0.86, -1.4, acc);
  e.add(e.tbox(0.7, 0.03, 0.5, 1), M.paper, 1.4, 0.83, -1.2, acc);
  e.add(new THREE.BoxGeometry(0.5, 0.05, 0.3), M.wood, 3.9, 0.9, -1.0, acc); e.add(new THREE.CylinderGeometry(0.2, 0.26, 0.6, 12), T('#4a8a5a'), 3.9, 0.3, -1.0, acc);

  // ======================================================= NIGHT LAB
  const nl = room(NIGHT_O, M.plasterNight, M.floorNight);
  desk(nl, 0, -1.9, 7.4, 0.95, 0.8, T('#6a5a48'));
  const printers: World['printers'] = [], modemLamps: THREE.Mesh[] = [];
  const lampDim = T('#3a5a48');
  for (let i = 0; i < 5; i++) {
    const x = -2.9 + i * 1.45, pg = new THREE.Group(); pg.position.set(x, 0.835, -1.95); nl.add(pg);
    e.add(e.tbox(0.85, 0.3, 0.55, 1), M.beige, 0, 0.15, 0, pg);
    e.add(e.tbox(0.7, 0.08, 0.3, 1), M.beige2, 0, 0.34, 0.05, pg);
    const sheet = e.add(new THREE.PlaneGeometry(0.55, 0.5), e.toon({map: P.tex(sheetTex()), side: THREE.DoubleSide}), 0, 0.6, -0.05, pg, false); sheet.rotation.x = -0.2;
    const lamp = e.add(new THREE.SphereGeometry(0.03, 8, 6), lampDim, 0.32, 0.2, 0.28, pg, false); modemLamps.push(lamp);
    const strip = e.add(new THREE.PlaneGeometry(0.5, 1), e.toon({map: P.tex(sheetTex(), 1, 4), side: THREE.DoubleSide}), 0, 0.3, 0.3, pg, false);
    strip.geometry.translate(0, -0.5, 0); strip.rotation.x = -0.1; strip.scale.y = 0.02; strip.position.set(0, 0.24, 0.31);
    printers.push({strip, lamp, sheet});
    // modem box with blinking lights beside each printer
    const mg = new THREE.Group(); mg.position.set(x + 0.72, 0.835, -1.9); nl.add(mg);
    e.add(e.tbox(0.4, 0.1, 0.28, 1), T('#3a3a44'), 0, 0.05, 0, mg);
    for (let k = 0; k < 4; k++) modemLamps.push(e.add(new THREE.SphereGeometry(0.014, 6, 5), lampDim, -0.12 + k * 0.08, 0.06, 0.142, mg, false));
    // phone cable: modem to the wall, draped
    e.wire([x + 0.72, 0.9, -1.78], [x + 0.95, 1.9 + 0.1 * (i % 3), -2.55], 0.3, 0.018, T(['#2f5f8a', '#a8322a', '#2f7a5a', '#7a3f6a', '#c89a2a'][i]), nl);
  }
  e.wire([-4.5, 0.9, -1.0], [4.5, 0.85, -0.9], 0.5, 0.02, T('#3a3242'), nl);
  const tangle = new THREE.Group(); tangle.position.set(0, 0, 0); nl.add(tangle);
  const tr = P.rng(21);
  for (let i = 0; i < 10; i++) { const a: V3 = [-1.2 + tr() * 2.4, 3.0 + tr() * 0.4, -1.5 + tr() * 0.3], b: V3 = [-1.2 + tr() * 2.4, 2.4 + tr() * 0.4, -1.4 + tr() * 0.3];
    e.wire(a, b, 0.5 + tr() * 0.6, 0.02, T(['#2f5f8a', '#a8322a', '#2f7a5a', '#7a3f6a', '#c89a2a', '#3a3242'][i % 6]), tangle); }
  const lamp = new THREE.Group(); lamp.position.set(3.75, 0.835, -1.55); nl.add(lamp);
  e.add(new THREE.CylinderGeometry(0.16, 0.18, 0.04, 14), M.dark, 0, 0.02, 0, lamp);
  e.add(new THREE.CylinderGeometry(0.015, 0.015, 0.5, 6), M.dark, 0, 0.27, 0, lamp);
  const arm = e.add(new THREE.CylinderGeometry(0.015, 0.015, 0.4, 6), M.dark, 0.16, 0.55, 0, lamp); arm.rotation.z = Math.PI / 2 - 0.3;
  e.add(new THREE.ConeGeometry(0.18, 0.2, 14, 1, true), T('#3a7a5a', {side: THREE.DoubleSide}), 0.34, 0.48, 0, lamp);
  e.add(new THREE.SphereGeometry(0.07, 10, 8), T('#fff0b8', {emissive: '#ffd67a', emissiveIntensity: 1.4}), 0.34, 0.42, 0, lamp, false);
  const lampGlow = glow('255,214,130', 0.85, 2.6, NIGHT_O[0] + 4.09, 1.35, -1.5);
  const bagNight = bag(nl, -2.6, 0.2, '#3f6fb0'); signBoard(bagNight, 'LAB NIGHT SHIFT', 0.55, 0.34, 0.34, 0.56, 0.17, {bg: '#fff5d8', fg: '#3a2f45'});
  const beeperOn = T('#ffe66b', {emissive: '#ffd21a', emissiveIntensity: 1.6}), beeperOff = T('#2b2b33');
  const beeper = e.add(e.tbox(0.16, 0.1, 0.05, 1) as THREE.BufferGeometry, beeperOff, 0, -50, 0, nl) ; beeper.scale.setScalar(1.6);
  // the empty chair with a hoodie over it, and the spilled paper
  const chair = new THREE.Group(); chair.position.set(1.9, 0, -0.5); nl.add(chair);
  e.add(e.tbox(0.55, 0.07, 0.55, 1), M.blue, 0, 0.5, 0, chair); e.add(e.tbox(0.55, 0.6, 0.06, 1), M.blue, 0, 0.82, -0.26, chair);
  e.add(new THREE.CylinderGeometry(0.04, 0.04, 0.5, 6), M.dark, 0, 0.25, 0, chair);
  e.add(e.tbox(0.6, 0.55, 0.1, 1), T('#2a2a35'), 0, 0.95, -0.2, chair);
  const spill = e.add(new THREE.PlaneGeometry(0.5, 1.4), e.toon({map: P.tex(sheetTex(), 1, 3), side: THREE.DoubleSide}), 0, 0, 0, nl, false); spill.geometry.translate(0, -0.7, 0); spill.visible = false;
  const bigStrip = e.add(new THREE.PlaneGeometry(0.5, 1), e.toon({map: P.tex(sheetTex(), 1, 8), side: THREE.DoubleSide}), 0, 0, 0, nl, false); bigStrip.geometry.translate(0, -0.5, 0); bigStrip.visible = false;
  e.add(new THREE.BoxGeometry(0.02, 0.02, 0.02), M.dark, 0, -50, 0, nl, false);
  signBoard(nl, 'DO NOT UNPLUG', -3.4, 2.5, -2.5, 1.2, 0.22, {bg: '#f2d36b', fg: '#3a2f45'});
  const moon = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.2), new THREE.MeshBasicMaterial({map: P.tex(wc), fog: false})); moon.position.set(3.2, 1.9, -2.58); nl.add(moon);
  e.add(e.tbox(1.4, 1.4, 0.06, 1), M.trim, 3.2, 1.9, -2.6, nl);
  glow('190,210,255', 0.5, 2.2, NIGHT_O[0] + 3.2, 1.9, -2.3);

  // ======================================================= SWITCHES (ten classroom desks)
  const sw = room(SW_O, M.plasterSw, M.floorSw);
  const lampOn = T('#fff1a8', {emissive: '#ffd23a', emissiveIntensity: 1.3}), lampOff = T('#5a5866');
  const phones: THREE.Mesh[] = [], deskLamps: THREE.Mesh[] = [];
  for (let i = 0; i < NDESKS; i++) {
    const x = -3.6 + i * 0.8;
    e.add(e.tbox(0.62, 0.05, 0.48, 1), T(i % 2 ? '#d9b37a' : '#e6c58e'), x, 0.72, -1.0, sw); e.add(e.tbox(0.58, 0.04, 0.44, 1), T('#b98a52'), x, 0.6, -1.0, sw);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) e.add(new THREE.BoxGeometry(0.04, 0.72, 0.04), M.dark, x + sx * 0.27, 0.36, -1.0 + sz * 0.2, sw, false);
    const ph = e.add(new THREE.BoxGeometry(0.2, 0.1, 0.16), T(['#c8402e', '#2f6fa8', '#2f8f83', '#e9b44c'][i % 4]), x - 0.08, 0.8, -1.0, sw); phones.push(ph);
    e.add(new THREE.BoxGeometry(0.24, 0.03, 0.04), T('#1b1822'), x - 0.08, 0.87, -1.0, sw, false);
    deskLamps.push(e.add(new THREE.SphereGeometry(0.05, 10, 8), lampOff, x + 0.18, 0.84, -1.1, sw, false));
    if (i < 9) e.wire([x + 0.02, 0.05, -0.85], [x + 0.8, 0.05, -0.85 + (i % 2 ? -0.25 : 0.25)], 0.0, 0.02, T('#3a3242'), sw);
    e.wire([x - 0.08, 0.76, -0.95], [x + 0.72, 0.76, -0.95], 0.12, 0.012, T('#2a2430'), sw);
  }
  const notes: THREE.Mesh[] = [];
  for (let i = 0; i < 4; i++) notes.push(e.add(new THREE.BoxGeometry(0.16, 0.012, 0.12), T('#fff8d0'), 0, -50, 0, sw, false));
  const bead = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), new THREE.MeshBasicMaterial({color: '#fff8a0', fog: false})); bead.userData.ndSkip = true; bead.visible = false; sw.add(bead);
  // the chalkboard map (redrawn as the trace crawls)
  const [bc, bg2] = P.canvas(768, 400); const boardTex = P.tex(bc) as THREE.CanvasTexture;
  const nodes: [number, number][] = Array.from({length: NDESKS}, (_, i) => [0.07 + i * 0.056, 0.82 - 0.03 * Math.sin(i * 1.3)]);
  const nodesAll: [number, number][] = [...nodes, [0.66, 0.62], [0.74, 0.5], [0.78, 0.42]];
  const germ: [number, number][] = [[0.7, 0.14], [0.8, 0.16], [0.88, 0.22], [0.9, 0.32], [0.95, 0.42], [0.92, 0.55], [0.9, 0.68], [0.84, 0.82], [0.76, 0.9], [0.68, 0.84], [0.66, 0.7], [0.62, 0.58], [0.64, 0.45], [0.66, 0.32], [0.68, 0.22]];
  const board = {tex: boardTex, draw: (p: number, gm: number) => {
    bg2.fillStyle = '#28433a'; bg2.fillRect(0, 0, 768, 400);
    bg2.strokeStyle = 'rgba(255,255,255,0.18)'; bg2.lineWidth = 3; bg2.fillStyle = `rgba(255,230,107,${0.15 + 0.5 * gm})`; bg2.beginPath();
    germ.forEach(([x, y], i) => (i ? bg2.lineTo(x * 768, y * 400) : bg2.moveTo(x * 768, y * 400))); bg2.closePath(); bg2.fill(); bg2.stroke();
    bg2.fillStyle = 'rgba(255,255,255,0.75)'; bg2.font = '34px "Lilita One"'; bg2.textAlign = 'center'; bg2.fillText('GERMANY', 0.78 * 768, 0.3 * 400);
    bg2.fillText('LAB', 0.07 * 768, 0.7 * 400);
    const total = nodesAll.length - 1, u = p * total;
    bg2.lineWidth = 7; bg2.lineCap = 'round'; bg2.strokeStyle = '#ffe66b'; bg2.beginPath();
    nodesAll.forEach(([x, y], i) => { if (i > u + 1e-6) return; const t = Math.min(1, u - (i - 1)); if (i === 0) bg2.moveTo(x * 768, y * 400); else { const [px, py] = nodesAll[i - 1]; bg2.lineTo((px + (x - px) * Math.max(0, t)) * 768, (py + (y - py) * Math.max(0, t)) * 400); } });
    bg2.stroke();
    nodesAll.forEach(([x, y], i) => { bg2.fillStyle = i <= u ? '#ffe66b' : 'rgba(255,255,255,0.5)'; bg2.beginPath(); bg2.arc(x * 768, y * 400, i <= u ? 10 : 7, 0, 7); bg2.fill(); });
    boardTex.needsUpdate = true;
  }};
  board.draw(0, 0);
  e.add(e.tbox(4.0, 2.1, 0.08, 1), T('#8a6a48'), 0, 2.0, -2.5, sw);
  e.add(new THREE.PlaneGeometry(3.84, 2.0), new THREE.MeshBasicMaterial({map: boardTex, fog: false}), 0, 2.0, -2.45, sw, false);
  signBoard(sw, 'CLASSROOM · 10 DESKS', -3.3, 2.95, -2.5, 1.4, 0.2, {bg: '#f2e6c0', fg: '#3a2f45'});
  // the hacker's desk and a folder that changes hands
  desk(sw, 3.7, -1.3, 1.4, 0.8, 0.78, T('#3a3a44'));
  crt(sw, 4.15, 0.815, -1.3, 1.1, null, -0.5);
  const handFolder = e.add(e.tbox(0.34, 0.04, 0.26, 1), M.manila, 0, -50, 0, sw); handFolder.visible = false;
  const ring = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({color: ACCENT, depthTest: false, depthWrite: false, transparent: true, fog: false, side: THREE.DoubleSide}));
  ring.renderOrder = 50; ring.frustumCulled = false; ring.userData.ndSkip = true; ring.visible = false; S.add(ring);
  const letter = e.add(e.tbox(0.3, 0.02, 0.2, 1), M.paper, 0, -50, 0, lab, false); letter.visible = false;
  const flash = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.01, 0.01), M.dark); void flash;
  return {hookSign, hookCoin, bagLab, labDust, reels, loginMat, loginTex, hackShadow: hs, folderStack, folderLabel, clockHand, fan, ledgerCoin, ledger, printers, modemLamps,
    beeper, beeperOn, beeperOff, bagNight, bigStrip, spill, tangle, glows, lampGlow, phones, deskLamps, lampOn, lampOff, notes, bead, board, handFolder, ring, letter, screens, flash};
}
