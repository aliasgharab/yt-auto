// World for "purifierfree": a casino lobby with a smart fish tank, a far-away attic, the casino network corridor
// and a little house with a cat flap. Four sets, each in its own corner of one scene (the camera whips between them).
import * as THREE from 'three';
import {ToonEngine} from '../../toon/engine';
import * as P from '../../toon/paint';
import {V3} from '../../toon/motion';

export const LOBBY: V3 = [0, 0, 0];
export const ATTIC: V3 = [-150, 0, -40];
export const NET: V3 = [150, 0, -40];
export const HOUSE: V3 = [0, 0, -150];
export const TANK: V3 = [-1, 0, -2.2];
/** thermometer centre in the lobby (world) */
export const THERM: V3 = [TANK[0] + 1.0, 1.62, TANK[2] + 0.3];
/** Errata's accent red: ONLY the hand-drawn ring on the trick object uses it */
export const ACCENT = '#FF2A2A';
export const ALARM = '#D93636';

export type World = {
  fish: THREE.Group[]; bubbles: THREE.Mesh[]; lamps: THREE.Mesh[]; lampOn: THREE.Material; lampOff: THREE.Material;
  wifi: THREE.Mesh[]; listCard: THREE.Group; hookSign: THREE.Group; thermCase: THREE.Mesh; cutaway: THREE.Group; ring: THREE.Mesh;
  vaultGleam: THREE.Mesh; chandelier: THREE.Group; secMon: THREE.Mesh; secOk: THREE.Material; secAlert: THREE.Material; tankLabel: THREE.Group;
  packets: THREE.Mesh[]; rain: THREE.Mesh[]; curtains: THREE.Mesh[]; screens: THREE.Mesh[]; dot: THREE.Mesh; folder: THREE.Group;
  barFill: THREE.Mesh; barGroup: THREE.Group; scroll: THREE.Group; cash: THREE.Group;
  leds: THREE.Mesh[]; ledOn: THREE.Material; ledOff: THREE.Material; netCams: THREE.Group[]; doors: THREE.Group[]; robot: THREE.Group; scan: THREE.Mesh;
  alertMon: THREE.Mesh; alertOn: THREE.Material; alertOff: THREE.Material; finland: THREE.Group; pines: THREE.Group[];
  flap: THREE.Group; leaves: THREE.Mesh[]; houseGroup: THREE.Group; lock: THREE.Group; houseSigns: THREE.Group[];
  therm: THREE.Group; castle: THREE.Group; torches: THREE.Mesh[]; shark: THREE.Group; cup: THREE.Group;
};

function carpet() {
  const [c, g] = P.canvas(512, 512), r = P.rng(42);
  g.fillStyle = '#6a2a5e'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 36; i++) {
    const x = r() * 512, y = r() * 512, R = 30 + r() * 40;
    g.strokeStyle = ['#d9a441', '#2a9d8f', '#e9c46a', '#b5446e'][i % 4]; g.lineWidth = 6; g.globalAlpha = 0.75;
    g.beginPath(); for (let a = 0; a < 9; a += 0.2) { const rr = R * (0.2 + a / 9); g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.stroke();
  }
  g.globalAlpha = 1; return c;
}
function marble() {
  const [c, g] = P.canvas(256, 256), r = P.rng(7);
  g.fillStyle = '#efeaf2'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 9; i++) { g.strokeStyle = 'rgba(120,110,150,.35)'; g.lineWidth = 1 + r() * 2.5; g.beginPath(); let x = r() * 256, y = 0; g.moveTo(x, y); while (y < 256) { x += r() * 30 - 15; y += 20 + r() * 20; g.lineTo(x, y); } g.stroke(); }
  return c;
}
function stripes(a: string, b: string) {
  const [c, g] = P.canvas(256, 256); g.fillStyle = a; g.fillRect(0, 0, 256, 256); g.fillStyle = b;
  for (let x = 0; x < 256; x += 64) g.fillRect(x, 0, 28, 256); return c;
}
function skyline(seed: number) {
  const [c, g] = P.canvas(512, 256), r = P.rng(seed);
  const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#2a2f78'); gr.addColorStop(1, '#7a68c8'); g.fillStyle = gr; g.fillRect(0, 0, 512, 256);
  for (let x = 0; x < 512; x += 48) { const h = 70 + r() * 130; g.fillStyle = '#1c1a40'; g.fillRect(x, 256 - h, 44, h);
    for (let k = 0; k < 14; k++) { g.fillStyle = r() > 0.35 ? '#ffd98a' : '#4a4a80'; g.fillRect(x + 6 + (k % 3) * 12, 256 - h + 8 + Math.floor(k / 3) * 22, 7, 11); } }
  return c;
}
function listFace(title: string) {
  const [c, g] = P.canvas(384, 512);
  g.fillStyle = '#e8fbff'; g.fillRect(0, 0, 384, 512); g.strokeStyle = '#1b6a8a'; g.lineWidth = 14; g.strokeRect(7, 7, 370, 498);
  g.fillStyle = '#1b6a8a'; g.fillRect(14, 14, 356, 76); g.fillStyle = '#ffffff'; g.font = '46px "Lilita One"'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(title, 192, 54);
  const names = ['MR. DIAMOND', 'LUCKY LUCY', 'BIG TONY', 'COUNT CASH', 'MADAM ACE', 'SIR RICHES', 'DUKE DICE'];
  g.textAlign = 'left'; g.font = '30px "Lilita One"';
  names.forEach((n, i) => { g.fillStyle = '#1b3a4a'; g.fillText(n, 28, 130 + i * 52); g.fillStyle = '#1e8a5a'; g.textAlign = 'right'; g.fillText(`$${(9 - i) * 410}K`, 356, 130 + i * 52); g.textAlign = 'left'; });
  return c;
}
function screenFace(kind: 'term' | 'devices' | 'folder') {
  const [c, g] = P.canvas(512, 320);
  g.fillStyle = kind === 'devices' ? '#0e2a3a' : '#101a2a'; g.fillRect(0, 0, 512, 320);
  g.font = '22px "JetBrains Mono", monospace'; g.fillStyle = '#7fe8ff'; g.textBaseline = 'top';
  if (kind === 'devices') {
    g.fillText('ONLINE DEVICES', 20, 14); g.fillStyle = '#4a8aa8';
    ['printer  192.168.0.7', 'camera   192.168.0.9', 'tv       192.168.0.12', 'fridge   192.168.0.15', 'tank     192.168.0.23'].forEach((t, i) => g.fillText(t, 20, 60 + i * 46));
  } else if (kind === 'term') { g.fillStyle = '#40d98a'; for (let i = 0; i < 9; i++) g.fillText('> ' + '01101001 0110 1101'.slice(0, 8 + (i * 5) % 10), 20, 14 + i * 33); }
  else { g.fillStyle = '#2a4a6a'; for (let i = 0; i < 4; i++) g.fillRect(24 + i * 120, 220, 96, 70); }
  return c;
}
function ledRow(text: string) {
  const [c, g] = P.canvas(512, 256); g.fillStyle = '#16182a'; g.fillRect(0, 0, 512, 256);
  g.fillStyle = ALARM; g.fillRect(14, 14, 484, 228); g.fillStyle = '#ffffff'; g.font = '110px "Lilita One"'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 256, 120);
  g.font = '34px "Lilita One"'; g.fillText('DATA LEAVING THE TANK', 256, 205); return c;
}

export function buildWorld(e: ToonEngine): World {
  const T = (c: string, extra: THREE.MeshToonMaterialParameters = {}) => e.toon({color: c, ...extra});
  const Em = (c: string, i = 1) => e.toon({color: c, emissive: c, emissiveIntensity: i});
  const S = e.scene;
  const grp = (p: V3, parent: THREE.Object3D = S) => { const g = new THREE.Group(); g.position.set(...p); parent.add(g); return g; };
  const box = (parent: THREE.Object3D, w: number, h: number, d: number, mat: THREE.Material, x: number, y: number, z: number, cast = true) =>
    e.add(e.tbox(w, h, d, 2), mat, x, y, z, parent, cast);
  const cyl = (parent: THREE.Object3D, rt: number, rb: number, h: number, mat: THREE.Material, x: number, y: number, z: number, seg = 14) =>
    e.add(new THREE.CylinderGeometry(rt, rb, h, seg), mat, x, y, z, parent);
  const sph = (parent: THREE.Object3D, r: number, mat: THREE.Material, x: number, y: number, z: number) => e.add(new THREE.SphereGeometry(r, 14, 10), mat, x, y, z, parent);
  const M = {
    gold: T('#e0aa3e'), brass: T('#d9a73c'), dark: T('#2c2838'), steel: T('#a9b5c4'), steelD: T('#6d7a8c'), white: T('#f4f1ea'), wood: e.texMat(P.planks(3), 1, 1),
    carpet: e.texMat(carpet(), 4, 4), marble: e.texMat(marble(), 1, 1), wall: e.texMat(stripes('#7a2e3e', '#8e3a4c'), 3, 1.5), plaster: e.texMat(P.plaster(5, 40, 84), 2, 2),
    glass: new THREE.MeshToonMaterial({gradientMap: e.grad, color: '#9fd8f0', transparent: true, opacity: 0.22, depthWrite: false}),
    water: new THREE.MeshToonMaterial({gradientMap: e.grad, color: '#5cc0e8', transparent: true, opacity: 0.3, depthWrite: false}),
    cyan: Em('#7fe8ff', 0.9), green: Em('#4be08a', 0.8), cream: T('#fff4d8'),
  };
  const lampOn = Em('#ffe27a', 1.1), lampOff = T('#6a5a3a'), ledOn = Em('#46f08a', 1), ledOff = T('#1c3a2a');
  const signBoard = (parent: THREE.Object3D, text: string, x: number, y: number, z: number, w: number, h: number, o: Parameters<typeof P.sign>[1] = {}, ry = 0) => {
    const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; parent.add(g);
    e.add(e.tbox(w + 0.1, h + 0.1, 0.08, 1), M.dark, 0, 0, 0, g);
    const face = e.add(new THREE.PlaneGeometry(w, h), e.toon({map: P.tex(P.sign(text, {w: Math.round(512 * w / h * 0.5) * 2 || 512, h: 256, ...o}))}), 0, 0, 0.045, g, false);
    face.userData.ndSkip = false; return g;
  };
  // the ground between the sets (the camera whips across it)
  const gnd = e.add(new THREE.PlaneGeometry(1600, 1600), T('#4a4470'), 0, -0.06, -60, S, false); gnd.rotation.x = -Math.PI / 2;
  e.addClouds(10, 17);
  const lamps: THREE.Mesh[] = [], leds: THREE.Mesh[] = [];

  // =============================== LOBBY ===============================
  const L = grp(LOBBY);
  const fl = e.add(new THREE.PlaneGeometry(20, 16), M.carpet, 0, 0, -1, L, false); fl.rotation.x = -Math.PI / 2;
  for (const [x, z, w, d, ry] of [[0, -6.6, 20, 0.3, 0], [-9.1, -1, 0.3, 16, 0], [9.1, -1, 0.3, 16, 0]] as number[][]) box(L, w, 6, d, M.wall, x, 3, z).rotation.y = ry;
  box(L, 20, 0.2, 16, T('#f1e2c0'), 0, 6.1, -1, false);
  for (const x of [-9, 9]) box(L, 0.3, 0.3, 16, M.gold, x * 0.995, 5.7, -1, false);
  box(L, 20, 0.3, 0.3, M.gold, 0, 5.7, -6.45, false);
  box(L, 20, 0.35, 0.3, M.gold, 0, 0.18, -6.45, false);
  // window on the left wall: city night beyond
  box(L, 0.1, 2.6, 4.2, M.dark, -9.0, 3.0, 2.5);
  const win = e.add(new THREE.PlaneGeometry(4.0, 2.4), e.toon({map: P.tex(skyline(3)), emissive: '#ffffff', emissiveIntensity: 0.35}), -8.95, 3.0, 2.5, L, false); win.rotation.y = Math.PI / 2;
  // slot machines along both walls
  const slot = (x: number, z: number, ry: number, col: string) => {
    const g = grp([x, 0, z], L); g.rotation.y = ry;
    box(g, 0.85, 1.5, 0.7, T(col), 0, 0.75, 0); box(g, 0.74, 0.5, 0.06, Em('#aef0ff', 0.55), 0, 1.15, 0.37, false);
    box(g, 0.9, 0.26, 0.76, M.gold, 0, 1.64, 0); box(g, 0.8, 0.12, 0.3, T('#3a3040'), 0, 0.72, 0.4);
    for (const dx of [-0.25, 0, 0.25]) { const l = box(g, 0.14, 0.1, 0.06, lampOn, dx, 1.64, 0.4, false); lamps.push(l); }
    cyl(g, 0.04, 0.04, 0.8, M.steel, 0.5, 1.1, 0.0, 8).rotation.z = 0.0; sph(g, 0.1, T('#d33a3a'), 0.5, 1.55, 0);
    return g;
  };
  const SC = ['#c0392b', '#2e86c1', '#8e44ad', '#27ae60', '#d4ac0d', '#e67e22'];
  for (let i = 0; i < 6; i++) slot(8.4, -4.8 + i * 1.7, -Math.PI / 2, SC[i % 6]);
  for (let i = 0; i < 5; i++) slot(-8.4, -4.2 + i * 1.7 - (i > 2 ? 0 : 0), Math.PI / 2, SC[(i + 2) % 6]);
  for (let i = 0; i < 4; i++) slot(-3.4 + i * 1.7, -6.1, 0, SC[(i + 4) % 6]);
  // cashier cage: brass bars, counter, sign
  const cage = grp([-6.3, 0, -5.4], L);
  box(cage, 4.4, 1.1, 1.0, T('#6a4a30'), 0, 0.55, 0.3); box(cage, 4.6, 0.12, 1.2, M.gold, 0, 1.12, 0.3);
  for (let i = 0; i <= 14; i++) cyl(cage, 0.035, 0.035, 1.9, M.brass, -2.1 + i * 0.3, 2.1, 0.7, 8);
  box(cage, 4.6, 0.1, 0.1, M.brass, 0, 3.05, 0.7, false); box(cage, 4.6, 0.1, 0.1, M.brass, 0, 1.2, 0.7, false);
  signBoard(cage, 'CASHIER', 0, 3.6, 0.7, 2.4, 0.6, {bg: '#2c2a40', fg: '#ffd96a', border: '#d9a73c', aged: false});
  for (let k = 0; k < 5; k++) { box(cage, 0.5, 0.18, 0.4, T(k % 2 ? '#e8e0d0' : '#2fa36b'), -1.4 + k * 0.7, 1.27, 0.2, false); }
  // vault door + lobby chandelier
  const vaultDoor = (parent: THREE.Object3D, x: number, y: number, z: number, r: number, label = 'VAULT') => {
    const g = grp([x, y, z], parent);
    box(g, r * 2.5, r * 2.5, 0.3, M.steelD, 0, 0, -0.05);
    const door = e.add(new THREE.CylinderGeometry(r, r, 0.4, 28), M.steel, 0, 0, 0.1, g); door.rotation.x = Math.PI / 2;
    e.add(new THREE.TorusGeometry(r, 0.08, 8, 28), M.gold, 0, 0, 0.32, g);
    for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; sph(g, 0.09, M.gold, Math.cos(a) * r * 0.82, Math.sin(a) * r * 0.82, 0.32); }
    const wheel = grp([0, 0, 0.36], g); e.add(new THREE.TorusGeometry(r * 0.32, 0.05, 6, 20), M.gold, 0, 0, 0, wheel);
    for (let k = 0; k < 4; k++) { const sp = box(wheel, r * 0.64, 0.07, 0.07, M.gold, 0, 0, 0, false); sp.rotation.z = k * Math.PI / 4; }
    sph(g, 0.14, M.gold, 0, 0, 0.4);
    signBoard(g, label, 0, r * 1.5, 0.1, r * 1.9, r * 0.55, {bg: '#1e2234', fg: '#ffd96a', border: '#d9a73c', aged: false});
    const gl = e.add(new THREE.PlaneGeometry(0.22, r * 1.7), new THREE.MeshBasicMaterial({color: '#ffffff', transparent: true, opacity: 0.55, depthWrite: false}), 0, 0, 0.55, g, false);
    gl.rotation.z = 0.5; gl.userData.ndSkip = true; return gl;
  };
  const vaultGleam = vaultDoor(L, 5.3, 2.0, -6.2, 1.5);
  // pillars, plants, stanchions (foreground clutter for the orbits)
  for (const [x, z] of [[-5, 2.8], [5, 2.8], [-3.5, 0.2], [3.8, -0.4]]) { cyl(L, 0.38, 0.45, 6, M.marble, x, 3, z, 16); cyl(L, 0.5, 0.5, 0.3, M.gold, x, 0.15, z, 16); cyl(L, 0.5, 0.5, 0.3, M.gold, x, 5.85, z, 16); }
  for (const [x, z] of [[-7.6, 4.4], [7.6, 4.4], [-1.2, 4.8], [3.2, 3.2], [-7.7, -2.4]]) {
    cyl(L, 0.32, 0.24, 0.5, T('#c0603a'), x, 0.25, z, 12);
    for (let k = 0; k < 5; k++) { const lf = e.add(new THREE.ConeGeometry(0.12, 0.9, 5), T('#2fa36b'), x + Math.sin(k * 1.9) * 0.18, 0.95, z + Math.cos(k * 1.9) * 0.18, L); lf.rotation.z = Math.sin(k * 1.9) * 0.4; lf.rotation.x = Math.cos(k * 1.9) * 0.4; }
  }
  for (let i = 0; i < 7; i++) { const x = -4.5 + i * 1.5, z = 3.6; cyl(L, 0.05, 0.05, 0.9, M.brass, x, 0.45, z, 6); sph(L, 0.09, M.brass, x, 0.92, z); if (i) { const ro = box(L, 1.5, 0.06, 0.06, T('#a02840'), x - 0.75, 0.85, z, false); ro.position.y = 0.82; } }
  // roulette table (more clutter)
  box(L, 2.2, 0.8, 1.2, T('#1f6a45'), 4.6, 0.4, 1.4); cyl(L, 0.45, 0.45, 0.06, T('#3a2a22'), 4.6, 0.84, 1.4, 20);
  for (let k = 0; k < 6; k++) cyl(L, 0.1, 0.1, 0.04 + 0.04 * (k % 3), T(['#d33a3a', '#2e86c1', '#ffffff'][k % 3]), 3.9 + k * 0.1, 0.84, 1.8 + (k % 2) * 0.1, 10);
  // the chandelier above the tank
  const chand = grp([TANK[0], 5.0, TANK[2] + 0.5], L);
  for (const [r, y] of [[1.0, 0], [0.6, 0.35]]) e.add(new THREE.TorusGeometry(r, 0.05, 6, 24), M.gold, 0, y, 0, chand).rotation.x = Math.PI / 2;
  for (let k = 0; k < 10; k++) { const a = k * Math.PI / 5; sph(chand, 0.09, Em('#fff1b0', 1.1), Math.cos(a), -0.1, Math.sin(a)); }
  cyl(chand, 0.02, 0.02, 1.2, M.dark, 0, 0.7, 0, 6);
  // SECURITY desk monitor near the vault (shows OK, flashes the alert on "spots")
  const secOk = Em('#46c98a', 0.7), secAlert = Em(ALARM, 1.2);
  const desk = grp([1.0, 0, -4.8], L); box(desk, 2.0, 0.9, 0.9, T('#4a3a50'), 0, 0.45, 0); box(desk, 2.2, 0.1, 1.0, M.gold, 0, 0.95, 0);
  const secMon = box(desk, 0.9, 0.62, 0.06, secOk, 0, 1.5, 0.1, false); box(desk, 1.0, 0.72, 0.1, M.dark, 0, 1.5, 0.02, false); cyl(desk, 0.05, 0.05, 0.3, M.dark, 0, 1.1, 0.05, 6);
  signBoard(desk, 'SECURITY', 0, 2.2, 0.0, 1.5, 0.4, {bg: '#1e2234', fg: '#9fe0ff', border: '#9fe0ff', aged: false});

  // ---- the aquarium ----
  const tk = grp(TANK, L);
  box(tk, 3.0, 0.9, 1.3, M.marble, 0, 0.45, 0); box(tk, 3.2, 0.1, 1.45, M.gold, 0, 0.92, 0);
  const tankLabel = signBoard(tk, 'SMART TANK', 0, 0.45, 0.68, 2.2, 0.62, {bg: '#e8fbff', fg: '#1b6a8a', border: '#1b6a8a', sub: 'ALL SYSTEMS NORMAL', aged: false});
  box(tk, 2.8, 1.2, 1.1, M.water, 0, 1.55, 0, false).userData.ndSkip = true;
  const gl2 = box(tk, 2.84, 1.24, 1.14, M.glass, 0, 1.55, 0, false); gl2.userData.ndSkip = true;
  for (const [x, y, z, w, h, d] of [[-1.42, 1.55, 0.57, 0.06, 1.3, 0.06], [1.42, 1.55, 0.57, 0.06, 1.3, 0.06], [-1.42, 1.55, -0.57, 0.06, 1.3, 0.06], [1.42, 1.55, -0.57, 0.06, 1.3, 0.06],
    [0, 2.17, 0.57, 2.9, 0.06, 0.06], [0, 2.17, -0.57, 2.9, 0.06, 0.06], [0, 0.97, 0.57, 2.9, 0.06, 0.06]]) box(tk, w, h, d, M.dark, x, y, z, false);
  box(tk, 2.8, 0.08, 1.08, T('#d8c8a0'), 0, 1.0, 0, false);
  for (let k = 0; k < 6; k++) { const pl = e.add(new THREE.ConeGeometry(0.1, 0.5 + (k % 3) * 0.15, 5), T(['#2fa36b', '#39c07a', '#1f8a55'][k % 3]), -1.1 + k * 0.38 + (k > 2 ? 1.0 : 0), 1.25, -0.3 + (k % 2) * 0.2, tk); pl.rotation.z = 0.15 * (k - 3) * 0.3; }
  const tcastle = grp([-0.7, 1.05, -0.2], tk); box(tcastle, 0.5, 0.4, 0.4, T('#b8a5c8'), 0, 0.2, 0); for (const dx of [-0.25, 0.25]) cyl(tcastle, 0.1, 0.1, 0.6, T('#b8a5c8'), dx, 0.3, 0, 8);
  const bubbles: THREE.Mesh[] = []; for (let k = 0; k < 10; k++) { const b = sph(tk, 0.045, new THREE.MeshToonMaterial({color: '#ffffff', transparent: true, opacity: 0.7, gradientMap: e.grad}), 0, 1.2, 0); bubbles.push(b); }
  // fish: goldfish, 5 of them (fish[0] is the "star")
  const fish: THREE.Group[] = [];
  for (let k = 0; k < 5; k++) {
    const f = grp([0, 1.5, 0], tk), col = ['#ff9a1f', '#ffb347', '#ff7a2f', '#ffc14a', '#f08a2a'][k], s = k === 0 ? 1.45 : 1;
    f.scale.setScalar(s);
    const body = sph(f, 0.17, T(col), 0, 0, 0); body.scale.set(1.5, 1, 0.7);
    const tail = e.add(new THREE.ConeGeometry(0.15, 0.3, 4), T(col), -0.3, 0, 0, f); tail.rotation.z = Math.PI / 2; tail.scale.z = 0.3; tail.name = 'tail';
    const fin = e.add(new THREE.ConeGeometry(0.07, 0.16, 3), T(col), 0, 0.17, 0, f); fin.scale.z = 0.3;
    for (const sz of [-1, 1]) { sph(f, 0.065, T('#ffffff'), 0.17, 0.05, sz * 0.1); sph(f, 0.034, T('#15121c'), 0.22, 0.05, sz * 0.105); }
    fish.push(f);
  }
  // the thermometer: a pill with a screen, clipped to the rim
  const th = grp([1.0, 1.62 - 0, 0.3], tk);
  const thermCase = box(th, 0.16, 0.74, 0.1, T('#f4f6fa'), 0, 0, 0);
  box(th, 0.1, 0.22, 0.04, Em('#7ff0a8', 0.9), 0, 0.14, 0.07, false); box(th, 0.06, 0.4, 0.04, T('#5aa8d8'), 0, -0.14, 0.06, false); sph(th, 0.07, T('#5aa8d8'), 0, -0.4, 0.04);
  box(th, 0.22, 0.05, 0.18, M.dark, 0, 0.5, -0.02); box(th, 0.1, 0.5, 0.05, M.dark, 0, 0.3, -0.07, false);
  const wifi: THREE.Mesh[] = [];
  for (let k = 0; k < 3; k++) { const w = e.add(new THREE.TorusGeometry(0.16 + k * 0.12, 0.018, 6, 18, Math.PI * 0.7), new THREE.MeshBasicMaterial({color: '#9fe8ff', transparent: true, opacity: 0, depthWrite: false}), 0, 0.72, 0.05, th, false); w.rotation.z = Math.PI * 0.15; w.userData.ndSkip = true; wifi.push(w); }
  // the x-ray insides: a chip, pins, traces, no lock
  const cutaway = grp([0, 0, 0.06], th); cutaway.visible = false;
  box(cutaway, 0.15, 0.7, 0.03, new THREE.MeshToonMaterial({gradientMap: e.grad, color: '#2a4a9a', transparent: true, opacity: 0.95}), 0, 0, 0, false);
  box(cutaway, 0.1, 0.12, 0.05, M.dark, 0, 0.2, 0.03, false);
  for (let k = 0; k < 4; k++) for (const sx of [-1, 1]) box(cutaway, 0.035, 0.014, 0.02, M.gold, sx * 0.065, 0.15 + k * 0.03, 0.03, false);
  for (let k = 0; k < 6; k++) box(cutaway, 0.1, 0.01, 0.01, Em('#7fe8ff', 1), 0, -0.1 - k * 0.045, 0.03, false);
  const lock = grp([0.0, -0.05, 0.05], cutaway); box(lock, 0.06, 0.05, 0.03, M.gold, 0, 0, 0, false); e.add(new THREE.TorusGeometry(0.025, 0.01, 6, 10, Math.PI), M.gold, 0.02, 0.035, 0, lock).rotation.z = 0.3;
  // the data list that slides out of the thermometer (frame 0)
  const listCard = grp([0, 0, 0], tk); listCard.visible = false;
  e.add(new THREE.PlaneGeometry(0.62, 0.82), new THREE.MeshBasicMaterial({map: P.tex(listFace('HIGH ROLLERS')), side: THREE.DoubleSide}), 0, 0, 0, listCard, false).userData.ndSkip = false;
  e.add(new THREE.PlaneGeometry(0.72, 0.92), new THREE.MeshBasicMaterial({color: '#7fe8ff', transparent: true, opacity: 0.35, depthWrite: false, side: THREE.DoubleSide}), 0, 0, -0.01, listCard, false).userData.ndSkip = true;
  // hook sign: a lit marquee hung over the tank, readable on frame 0
  const hookSign = grp([TANK[0], 3.55, TANK[2] + 0.3], L);
  const hb = signBoard(hookSign, 'FISH TANK HACK', 0, 0, 0, 2.7, 0.8, {bg: '#1e2234', fg: '#fff2a8', glow: '#ffd24a', border: '#ffd24a', aged: false});
  for (let k = 0; k < 14; k++) sph(hb, 0.04, lampOn, -1.3 + k * 0.2, 0.46, 0.05);
  for (const sx of [-1.2, 1.2]) cyl(hookSign, 0.012, 0.012, 1.8, M.dark, sx, 1.1, 0, 5);
  // a crowd of chips on the roulette-side table
  for (let k = 0; k < 8; k++) cyl(L, 0.12, 0.12, 0.05, T(['#d33a3a', '#2e86c1', '#2fa36b'][k % 3]), 6.4, 0.58 + k * 0.05, 3.2, 12);

  // =============================== ATTIC ===============================
  const A = grp(ATTIC);
  const af = e.add(new THREE.PlaneGeometry(8, 8), M.wood, 0, 0, 0, A, false); af.rotation.x = -Math.PI / 2;
  box(A, 8, 3.4, 0.2, M.plaster, 0, 1.7, -3.3); box(A, 0.2, 3.4, 7, M.plaster, -4, 1.7, 0); box(A, 0.2, 3.4, 7, M.plaster, 4, 1.7, 0); box(A, 8, 0.2, 7, T('#d8d0e0'), 0, 3.4, 0, false);
  // window with city lights + rain
  box(A, 2.0, 1.6, 0.1, M.dark, 2.4, 1.9, -3.15); const aw = e.add(new THREE.PlaneGeometry(1.8, 1.4), e.toon({map: P.tex(skyline(9)), emissive: '#ffffff', emissiveIntensity: 0.4}), 2.4, 1.9, -3.07, A, false); aw.userData.ndSkip = false;
  box(A, 0.06, 1.4, 0.06, M.dark, 2.4, 1.9, -3.04, false); box(A, 1.8, 0.06, 0.06, M.dark, 2.4, 1.9, -3.04, false);
  const rain: THREE.Mesh[] = []; for (let k = 0; k < 26; k++) { const r2 = box(A, 0.02, 0.2, 0.01, new THREE.MeshBasicMaterial({color: '#bfe6ff'}), 1.6 + (k % 9) * 0.1, 2.5, -3.0, false); r2.userData.ndSkip = true; rain.push(r2); }
  const curtains: THREE.Mesh[] = [];
  for (const sx of [-1, 1]) { const cg = new THREE.PlaneGeometry(0.7, 2.2, 6, 8); const c2 = e.add(cg, e.toon({color: '#c44a6a', side: THREE.DoubleSide}), 2.4 + sx * 1.15, 1.9, -3.0, A, false); c2.userData.base = (cg.attributes.position.array as Float32Array).slice(); curtains.push(c2); }
  // desk + two glowing laptops + clutter
  const desk2 = grp([-0.8, 0, -2.6], A);
  box(desk2, 3.6, 0.1, 1.0, T('#7a5a3a'), 0, 0.99, 0); for (const sx of [-1.7, 1.7]) box(desk2, 0.1, 0.95, 0.9, T('#5a4228'), sx, 0.5, 0);
  const screens: THREE.Mesh[] = [];
  const lap = (x: number, kind: 'term' | 'devices' | 'folder') => {
    const g = grp([x, 1.04, 0.0], desk2); box(g, 1.0, 0.04, 0.7, M.steelD, 0, 0.02, 0.1);
    const lid = grp([0, 0.04, -0.2], g); lid.rotation.x = -0.18; box(lid, 1.04, 0.72, 0.04, M.dark, 0, 0.38, -0.03);
    const sc = e.add(new THREE.PlaneGeometry(0.94, 0.62), new THREE.MeshBasicMaterial({map: P.tex(screenFace(kind))}), 0, 0.38, 0.0, lid, false); sc.userData.ndSkip = false; screens.push(sc);
    return g;
  };
  lap(-1.0, 'devices'); lap(0.5, 'term');
  const dot = sph(desk2, 0.05, new THREE.MeshBasicMaterial({color: '#fff3a8'}), -1.12, 1.3, -0.1); dot.userData.ndSkip = true;
  for (let k = 0; k < 4; k++) { const bx = grp([1.35 + (k % 2) * 0.1, 1.04, -0.1 + k * 0.1], desk2); box(bx, 0.3, 0.2, 0.2, T('#f4f0e6'), 0, 0.1 + (k > 1 ? 0.2 : 0), 0); box(bx, 0.32, 0.03, 0.22, T('#d33a3a'), 0, 0.2 + (k > 1 ? 0.2 : 0), 0, false); }
  cyl(desk2, 0.11, 0.09, 0.2, T('#f0f0f0'), 0.1, 1.14, 0.35, 12);
  cyl(desk2, 0.04, 0.04, 0.5, M.dark, 1.6, 1.3, -0.3, 6); sph(desk2, 0.18, Em('#ffe9b0', 1), 1.6, 1.62, -0.2);
  box(A, 1.2, 0.3, 0.8, T('#5a7aa8'), -3.2, 0.15, -2.2); box(A, 1.2, 0.5, 0.2, T('#6a8ab8'), -3.2, 0.5, -2.6);   // a couch corner
  box(A, 0.7, 0.8, 0.6, T('#a8704a'), 3.3, 0.4, -2.5); for (let k = 0; k < 4; k++) box(A, 0.4, 0.06, 0.3, T(['#d33a3a', '#2e86c1', '#e8c14a', '#2fa36b'][k]), 3.3, 0.84 + k * 0.06, -2.5, false);
  // the HIGH ROLLERS folder (a 3D board floating in front of the second laptop)
  const folder = grp([-0.3, 1.95, -2.0], A); folder.visible = false;
  box(folder, 1.3, 0.9, 0.05, T('#e8b84a'), 0, 0, 0); box(folder, 0.5, 0.14, 0.05, T('#e8b84a'), -0.4, 0.5, 0);
  const fp = e.add(new THREE.PlaneGeometry(1.1, 0.5), e.toon({map: P.tex(P.sign('HIGH ROLLERS', {w: 640, h: 300, bg: '#fff1c8', fg: '#7a4a10', border: '#7a4a10', aged: false})), side: THREE.DoubleSide}), 0, -0.05, 0.04, folder, false); fp.userData.ndSkip = false;
  // progress bar over the desk
  const barGroup = grp([-0.8, 2.55, -3.0], A); barGroup.visible = false;
  box(barGroup, 3.0, 0.5, 0.08, M.dark, 0, 0, 0); box(barGroup, 2.7, 0.22, 0.04, T('#1c2a3a'), 0, -0.04, 0.05, false);
  const barFill = box(barGroup, 2.7, 0.2, 0.05, Em('#46f08a', 0.9), 0, -0.04, 0.08, false);
  signBoard(barGroup, 'COPYING 10 GB', 0, 0.42, 0.0, 2.2, 0.36, {bg: '#1e2234', fg: '#9fffcf', border: '#9fffcf', aged: false});
  // the unrolling list scroll + the cash pile that vanishes
  const scroll = grp([-0.8, 2.3, -1.6], A); scroll.visible = false;
  const sf = e.add(new THREE.PlaneGeometry(0.9, 1.7), new THREE.MeshBasicMaterial({map: P.tex(listFace('RICHEST GAMBLERS')), side: THREE.DoubleSide}), 0, -0.85, 0, scroll, false); sf.userData.ndSkip = false; sf.name = 'face';
  cyl(scroll, 0.06, 0.06, 1.0, T('#c8a060'), 0, 0, 0, 8).rotation.z = Math.PI / 2;
  const cash = grp([1.0, 1.04, -2.3], A);
  for (let k = 0; k < 4; k++) box(cash, 0.32, 0.08, 0.16, T('#5ac47a'), 0, 0.04 + k * 0.08, 0.0, false);
  for (let k = 0; k < 6; k++) cyl(cash, 0.09, 0.09, 0.04, T(['#d33a3a', '#2e86c1'][k % 2]), 0.4, 0.02 + k * 0.045, 0.05, 10);

  // =============================== NETWORK ===============================
  const N = grp(NET);
  const nf = e.add(new THREE.PlaneGeometry(60, 7), T('#3a3656'), 0, 0, 0, N, false); nf.rotation.x = -Math.PI / 2;
  box(N, 60, 4.2, 0.3, T('#4a4670'), 0, 2.1, -3.2); box(N, 60, 0.2, 7, T('#2a2848'), 0, 4.2, 0, false);
  for (let k = 0; k < 12; k++) box(N, 2.0, 0.08, 0.5, Em('#cfe6ff', 0.9), -22 + k * 4, 4.08, 0, false);
  box(N, 60, 0.3, 0.3, M.steelD, 0, 0.15, -3.0, false); box(N, 60, 0.12, 0.12, M.steelD, 0, 3.6, -2.9, false);
  const doors: THREE.Group[] = [], labels = ['SLOTS', 'CAMERAS', 'CASHIER', 'TANK', 'GUESTS', 'ACCOUNTS'];
  labels.forEach((t, i) => {
    const x = -12 + i * 4.0;
    box(N, 1.7, 2.7, 0.12, T('#1f1d36'), x, 1.35, -3.0, false);                     // the frame / room behind
    for (let k = 0; k < 3; k++) { box(N, 0.5, 0.9, 0.3, T('#2a2a40'), x - 0.45 + k * 0.45, 1.6, -3.1, false); for (let q = 0; q < 3; q++) { const l = box(N, 0.07, 0.05, 0.05, ledOn, x - 0.45 + k * 0.45 + 0.1, 1.2 + q * 0.3, -2.92, false); leds.push(l); } }
    const hinge = grp([x - 0.8, 0, -2.92], N); box(hinge, 1.6, 2.6, 0.1, T('#7a8aa8'), 0.8, 1.3, 0); sph(hinge, 0.07, M.gold, 1.4, 1.3, 0.08);
    signBoard(hinge, t, 0.8, 2.0, 0.08, 1.3, 0.3, {bg: '#1e2234', fg: '#9fe0ff', border: '#9fe0ff', aged: false});
    doors.push(hinge);
    box(N, 1.9, 0.5, 0.2, T('#252540'), x, 3.1, -2.9, false);
    for (let q = 0; q < 3; q++) { const l = box(N, 0.08, 0.06, 0.05, ledOn, x - 0.5 + q * 0.5, 3.1, -2.78, false); leds.push(l); }
  });
  // big vault door on the back wall, wall monitor with the red alert
  vaultDoor(N, 16.0, 1.9, -2.9, 1.5);
  const alertOn = new THREE.MeshBasicMaterial({map: P.tex(ledRow('ALERT'))}), alertOff = new THREE.MeshBasicMaterial({color: '#202a44'});
  box(N, 3.0, 1.9, 0.12, M.dark, -17.5, 2.3, -2.9); const alertMon = e.add(new THREE.PlaneGeometry(2.8, 1.7), alertOff, -17.5, 2.3, -2.82, N, false); alertMon.userData.ndSkip = false;
  const netCams: THREE.Group[] = [];
  for (const x of [-8, -1, 6, 12]) { const cg = grp([x, 3.7, 1.6], N); cyl(cg, 0.03, 0.03, 0.5, M.dark, 0, 0.2, 0, 6); const hd = grp([0, 0, 0], cg); box(hd, 0.3, 0.2, 0.5, T('#e8e8f0'), 0, 0, 0.1); sph(hd, 0.09, T('#15121c'), 0, 0, 0.38); netCams.push(hd); }
  // cables on the floor
  for (const [z, col] of [[-0.9, '#2fb8c8'], [-0.1, '#e8b84a'], [0.7, '#c46aa8']] as [number, string][]) e.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({length: 40}, (_, i) => new THREE.Vector3(-26 + i * 1.3, 0.07, z + 0.12 * Math.sin(i * 0.8)))), 80, 0.07, 6, false), T(col), 0, 0, 0, N, false);
  for (let k = 0; k < 4; k++) box(N, 0.7, 0.5, 0.6, T('#4a4a68'), -14 + k * 9.5, 0.25, 1.9);          // crates by the wall
  // the Finland corner past the corridor: snow, pines, one lone computer
  const fin = grp([34, 0, 0], N); const sn = e.add(new THREE.PlaneGeometry(24, 18), T('#eef4ff'), 0, 0.02, 0, fin, false); sn.rotation.x = -Math.PI / 2;
  const pines: THREE.Group[] = [];
  for (let k = 0; k < 9; k++) { const p = grp([-6 + (k % 3) * 5 + (k > 5 ? 1 : 0), 0, -6 + Math.floor(k / 3) * 5], fin); cyl(p, 0.14, 0.18, 0.7, T('#6a4a30'), 0, 0.35, 0, 6); for (let q = 0; q < 3; q++) e.add(new THREE.ConeGeometry(1.1 - q * 0.28, 1.5, 7), T('#2f8a5a'), 0, 1.2 + q * 0.75, 0, p); pines.push(p); }
  box(fin, 1.4, 0.9, 1.0, T('#7a8aa8'), 0, 0.45, 2.0); const fm = box(fin, 1.6, 1.1, 0.12, M.dark, 0, 1.6, 2.0); const fs = e.add(new THREE.PlaneGeometry(1.4, 0.9), new THREE.MeshBasicMaterial({map: P.tex(screenFace('term'))}), 0, 1.6, 2.08, fin, false); fs.userData.ndSkip = false; void fm;
  signBoard(fin, 'FINLAND', 0, 2.8, 2.0, 2.0, 0.55, {bg: '#ffffff', fg: '#1f3f9a', border: '#1f3f9a', aged: false});
  // the AI: a friendly robot head with a scanning beam
  const robot = grp([-6, 1.9, -0.6], N);
  sph(robot, 0.55, T('#e8eaf2'), 0, 0, 0); box(robot, 0.8, 0.28, 0.2, Em('#7fe8ff', 1), 0, 0.03, 0.45, false);
  for (const sx of [-1, 1]) { cyl(robot, 0.12, 0.12, 0.12, T('#8a94b0'), sx * 0.58, 0, 0, 10).rotation.z = Math.PI / 2; }
  cyl(robot, 0.025, 0.025, 0.35, M.dark, 0, 0.72, 0, 6); sph(robot, 0.07, Em('#ffe27a', 1), 0, 0.92, 0);
  const scan = e.add(new THREE.ConeGeometry(0.9, 3.2, 14, 1, true), new THREE.MeshBasicMaterial({color: '#9fe8ff', transparent: true, opacity: 0.18, depthWrite: false, side: THREE.DoubleSide}), 0, -1.6, 0.4, robot, false); scan.userData.ndSkip = true;
  // data packets (shared pool: corridor flow, the pour at the end)
  const packets: THREE.Mesh[] = []; const pm = Em('#7fe8ff', 1.0), pm2 = Em('#ffe27a', 1.0);
  for (let k = 0; k < 70; k++) { const p = e.add(new THREE.BoxGeometry(0.16, 0.16, 0.16), k % 4 === 0 ? pm2 : pm, 0, -50, 0, S, false); p.visible = false; p.userData.ndSkip = false; packets.push(p); }

  // =============================== HOUSE ===============================
  const H = grp(HOUSE); const houseGroup = grp([0, 0, 0], H);
  const lawn = e.add(new THREE.PlaneGeometry(40, 30), T('#6cc46a'), 0, 0, 2, H, false); lawn.rotation.x = -Math.PI / 2;
  const path = e.add(new THREE.PlaneGeometry(1.4, 7), T('#d8c8a8'), -0.8, 0.01, 6.5, H, false); path.rotation.x = -Math.PI / 2;
  box(houseGroup, 6.0, 3.2, 4.4, e.texMat(P.clapboard(11, 30, 40, 78), 1, 1), 0, 1.6, 0);
  for (const sx of [-1, 1]) { const rf = box(houseGroup, 3.9, 0.22, 5.0, e.texMat(P.shingles(12, 8, 34), 1.5, 1.5), sx * 1.7, 3.9, 0); rf.rotation.z = -sx * 0.62; }
  box(houseGroup, 0.7, 1.4, 0.7, T('#a85a46'), 1.9, 4.2, -0.8);
  box(houseGroup, 1.2, 2.2, 0.12, T('#8a5a3a'), -1.0, 1.1, 2.26); box(houseGroup, 1.5, 0.3, 0.7, T('#c8b8a0'), -1.0, 0.15, 2.7);
  sph(houseGroup, 0.08, M.brass, -0.6, 1.1, 2.36);
  const lk = grp([-1.0, 1.4, 2.4], houseGroup); box(lk, 0.34, 0.26, 0.12, M.gold, 0, 0, 0); e.add(new THREE.TorusGeometry(0.1, 0.035, 6, 12, Math.PI), M.gold, 0, 0.14, 0, lk);
  const houseSigns: THREE.Group[] = [signBoard(houseGroup, 'FIREWALL', -1.0, 2.55, 2.4, 1.4, 0.4, {bg: '#d9d4e6', fg: '#3a2e5c', border: '#3a2e5c', aged: false})];
  for (const [x, y] of [[1.6, 1.8], [-3.0, 1.8]]) { box(houseGroup, 1.3, 1.3, 0.1, T('#f4ecd8'), x, y, 2.24); box(houseGroup, 1.05, 1.05, 0.06, Em('#ffe9a8', 0.5), x, y, 2.3, false); box(houseGroup, 0.06, 1.05, 0.08, T('#f4ecd8'), x, y, 2.33, false); box(houseGroup, 1.05, 0.06, 0.08, T('#f4ecd8'), x, y, 2.33, false); }
  // the cat flap: a small hinged door low in the wall + its sign
  box(houseGroup, 0.7, 0.62, 0.1, T('#5a3a28'), 0.6, 0.38, 2.24);
  const flap = grp([0.6, 0.64, 2.32], houseGroup); box(flap, 0.5, 0.5, 0.04, T('#c89a60'), 0, -0.26, 0, false);
  houseSigns.push(signBoard(houseGroup, 'CAT FLAP', 0.6, 1.0, 2.34, 1.0, 0.3, {bg: '#fff1c8', fg: '#7a4a10', border: '#7a4a10', aged: false}));
  for (let i = 0; i < 14; i++) { const x = -5 + i * 0.8; const pk = box(H, 0.28, 1.0, 0.06, T('#ffffff'), x, 0.5, 8.4); e.add(new THREE.ConeGeometry(0.14, 0.2, 4), T('#ffffff'), x, 1.1, 8.4, H).rotation.y = 0.78; void pk; }
  box(H, 11, 0.08, 0.06, T('#f0f0f0'), 0, 0.75, 8.4, false);
  cyl(H, 0.28, 0.4, 3.2, T('#7a5a3a'), 6, 1.6, 0, 8); for (const [dx, dy, r] of [[0, 4.0, 1.6], [-1.0, 3.4, 1.2], [1.0, 3.5, 1.2]]) sph(H, r, T('#3f9a55'), 6 + dx, dy, 0);
  for (let k = 0; k < 10; k++) { const fx = -4 + (k % 5) * 0.5 + (k > 4 ? 5 : 0); for (const [c, dz] of [['#e0508a', 0], ['#ffd24a', 0.2]] as [string, number][]) sph(H, 0.1, T(c), fx, 0.2, 3.4 + dz + Math.floor(k / 5) * 0.2); cyl(H, 0.02, 0.02, 0.2, T('#2f8a5a'), fx, 0.1, 3.4, 5); }
  box(H, 0.9, 0.5, 0.5, T('#4a6ab8'), 3.6, 0.9, 6.5); cyl(H, 0.05, 0.05, 0.9, M.dark, 3.6, 0.45, 6.5, 6);       // mailbox
  const leaves: THREE.Mesh[] = []; for (let k = 0; k < 16; k++) leaves.push(e.add(new THREE.CircleGeometry(0.09, 5), new THREE.MeshToonMaterial({gradientMap: e.grad, color: ['#e8a03a', '#d8643a', '#c8b03a'][k % 3], side: THREE.DoubleSide}), 0, -50, 0, H, false));
  houseGroup.scale.setScalar(0.001);

  // the firewall: a thick crenellated castle wall that rises in the lobby ("thick as a castle wall"), torches on top
  const castle = grp([5.3, 0, -3.3], L); castle.scale.setScalar(0.001);
  const stone = e.texMat(P.brick(21, 220, 6, 55), 3, 1);
  box(castle, 6.2, 1.5, 0.9, stone, 0, 0.75, 0);
  for (let k = 0; k < 7; k++) box(castle, 0.55, 0.4, 0.9, stone, -2.7 + k * 0.9, 1.7, 0);
  const torches: THREE.Mesh[] = [];
  for (const sx of [-2.7, 2.7]) { cyl(castle, 0.05, 0.05, 0.5, M.dark, sx, 2.2, 0.2, 6); torches.push(e.add(new THREE.ConeGeometry(0.16, 0.45, 6), Em('#ffb02e', 1.2), sx, 2.6, 0.2, castle, false)); }
  signBoard(castle, 'FIREWALL', 0, 0.8, 0.5, 2.6, 0.6, {bg: '#e8e0d0', fg: '#3a2e5c', border: '#3a2e5c', aged: false});
  // a toy shark that cruises through the tank for the guest's joke
  const shark = grp([0, 1.6, 0], tk); shark.visible = false;
  const sb = sph(shark, 0.2, T('#8a98b0'), 0, 0, 0); sb.scale.set(2.0, 0.8, 0.8);
  e.add(new THREE.ConeGeometry(0.12, 0.3, 4), T('#8a98b0'), 0, 0.22, 0, shark); e.add(new THREE.ConeGeometry(0.1, 0.3, 4), T('#8a98b0'), -0.45, 0, 0, shark).rotation.z = Math.PI / 2;
  for (const sz of [-1, 1]) sph(shark, 0.035, T('#15121c'), 0.3, 0.05, sz * 0.12);
  // the guard's coffee cup (falls on "spots")
  const cupM = grp([0, -50, 0], S); cyl(cupM, 0.07, 0.055, 0.13, T('#fbf6ee'), 0, 0, 0, 10); cyl(cupM, 0.075, 0.075, 0.03, T('#4a3a44'), 0, 0.08, 0, 10);
  const ring = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({color: ACCENT, depthTest: false, depthWrite: false, transparent: true, fog: false, side: THREE.DoubleSide}));
  ring.renderOrder = 50; ring.frustumCulled = false; ring.userData.ndSkip = true; ring.visible = false; S.add(ring);

  return {fish, bubbles, lamps, lampOn, lampOff, wifi, listCard, hookSign, thermCase, cutaway, ring, vaultGleam, chandelier: chand, secMon, secOk, secAlert, tankLabel,
    packets, rain, curtains, screens, dot, folder, barFill, barGroup, scroll, cash, leds, ledOn, ledOff, netCams, doors, robot, scan, alertMon, alertOn, alertOff,
    finland: fin, pines, flap, leaves, houseGroup, lock, houseSigns, therm: th, castle, torches, shark, cup: cupM};
}
