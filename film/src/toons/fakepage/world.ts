// World for "fakepage": Dan Kaminsky's DNS flaw as four toy sets far apart in one world.
//   lab (x = 0)  cluttered security lab   | desk (x = 100) the receptionist and her giant notebook (the analogy)
//   board (x = 200) glass boardroom       | net (x = -100) a toy server-room street with a bank at the end
import * as THREE from 'three';
import {ToonEngine} from '../../toon/engine';
import * as P from '../../toon/paint';
import {V3} from '../../toon/motion';

export const LAB: V3 = [0, 0, 0], DESK: V3 = [100, 0, 0], BOARD: V3 = [200, 0, 0], NET: V3 = [-100, 0, 0];
export const ACCENT = '#FF2A2A';
/** the notebook stands on the desk (desk set) and on a kiosk in the street (net set) */
export const NB_DESK: V3 = [DESK[0] - 1.0, 0.7, -2.6], NB_NET: V3 = [NET[0] - 3.2, 0.05, -2.4];
export const BANK: V3 = [NET[0] + 2.6, 0, -5.2];
export const BUTTON: V3 = [BOARD[0], 0.86, -1.0];
export const NB_W = 1.7, NB_H = 1.9;

type TFn = (c: string, extra?: THREE.MeshToonMaterialParameters) => THREE.MeshToonMaterial;
export type Notebook = {g: THREE.Group; cover: THREE.Group; page: THREE.Mesh; pageNew: THREE.Material; pageOld: THREE.Material; fake: THREE.Group};
export type World = {
  hookSign: THREE.Group; screen: THREE.Mesh; scrOk: THREE.Material; scrCrack: THREE.Material; scrFake: THREE.Material; crawl: THREE.Texture[];
  leds: THREE.Mesh[]; ledOn: THREE.Material; ledOff: THREE.Material; drops: THREE.Mesh[]; watch: THREE.Group; blinds: THREE.Mesh[];
  nbDesk: Notebook; sticky: THREE.Group; ring: THREE.Mesh; fan: THREE.Object3D; fluff: THREE.Mesh[]; racers: THREE.Mesh[]; pen: THREE.Group; bell: THREE.Object3D;
  clockHand: THREE.Object3D; button: THREE.Mesh; chairs: THREE.Object3D[]; patchBoard: THREE.Group; skyline: THREE.Mesh;
  nbNet: Notebook; packets: THREE.Mesh[]; door: THREE.Object3D; doorLight: THREE.Mesh; bills: THREE.Mesh[]; bankSign: THREE.Group; roomChair: THREE.Group;
  tag: THREE.Group; birds: THREE.Group[]; ticker: THREE.Mesh[]; steam: THREE.Mesh[]; sticks: THREE.Mesh[];
};

export function buildWorld(e: ToonEngine): World {
  const T: TFn = (c, extra = {}) => e.toon({color: c, ...extra});
  const S = e.scene;
  const M = {
    wood: e.texMat(P.planks(9), 1, 1), oak: e.texMat(P.planks(19), 2, 1, '#e0b48a'), brick: e.texMat(P.brick(3, 18, 30, 52), 1, 1), plaster: e.texMat(P.plaster(5, 205, 82), 2, 2),
    wall2: e.texMat(P.plaster(6, 40, 84), 2, 2), wall3: e.texMat(P.plaster(7, 165, 80), 2, 2), road: e.texMat(P.asphalt(8), 12, 3), walk: e.texMat(P.sidewalk(7), 1, 1),
    trim: T('#f4ecd8'), dark: T('#2f2c38'), metal: T('#9fb7c2'), glass: T('#8fb8d8', {transparent: true, opacity: 0.35}), gray: T('#5a5868'), light: T('#e9e4da'),
  };
  const box = (p: THREE.Object3D, w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number, cast = true) => e.add(e.tbox(w, h, d, 2), m, x, y, z, p, cast);
  const cyl = (p: THREE.Object3D, r: number, h: number, m: THREE.Material, x: number, y: number, z: number, seg = 14) => e.add(new THREE.CylinderGeometry(r, r, h, seg), m, x, y, z, p);
  const grp = (at: V3, p: THREE.Object3D = S) => { const g = new THREE.Group(); g.position.set(...at); p.add(g); return g; };
  const signTex = (text: string, o: Parameters<typeof P.sign>[1]) => e.toon({map: P.tex(P.sign(text, {w: 768, h: 256, ...o})), side: THREE.DoubleSide});
  const board = (p: THREE.Object3D, text: string, x: number, y: number, z: number, w: number, h: number, o: Parameters<typeof P.sign>[1] = {}) => {
    const g = grp([x, y, z], p);
    box(g, w + 0.12, h + 0.12, 0.1, M.dark, 0, 0, 0);
    e.add(new THREE.PlaneGeometry(w, h), signTex(text, {w: Math.round(512 * w / h / 2) * 2, h: 256, ...o}), 0, 0, 0.06, g, false);
    return g;
  };
  const room = (o: V3, w: number, d: number, h: number, wallM: THREE.Material, floorM: THREE.Material, zBack = -5.5) => {
    const g = grp(o);
    box(g, w, 0.3, d, floorM, 0, -0.15, zBack + d / 2, false);
    box(g, w, h, 0.3, wallM, 0, h / 2, zBack, false);
    for (const s of [-1, 1]) box(g, 0.3, h, d, wallM, s * w / 2, h / 2, zBack + d / 2, false);
    box(g, w - 0.3, 0.14, 0.12, M.trim, 0, 0.12, zBack + 0.2, false);
    return g;
  };

  // ============ LAB ============
  const lab = room(LAB, 14, 14, 5.6, M.wall3, M.wood, -5);
  const ledOn = T('#9cff9c', {emissive: '#2dd24a', emissiveIntensity: 1}), ledOff = T('#3a4a40');
  const leds: THREE.Mesh[] = [];
  box(lab, 9.8, 0.14, 1.1, M.oak, 0.2, 0.95, -4.3);                                   // long bench
  for (const x of [-4.4, 4.7]) box(lab, 0.14, 0.95, 1.0, M.oak, x, 0.47, -4.3);
  const crawl: THREE.Texture[] = [];
  const mkScreen = (cx: number, w: number, h: number, kind: 'crawl' | 'bank', big = false) => {
    const g = grp([cx, 1.05, -4.55], lab);
    box(g, w + 0.16, h + 0.16, 0.12, M.dark, 0, h / 2 + 0.3, 0);
    box(g, 0.2, 0.3, 0.14, M.dark, 0, 0.15, 0);
    let mat: THREE.Material;
    if (kind === 'crawl') {
      const [c, gg] = P.canvas(256, 512); gg.fillStyle = '#04140a'; gg.fillRect(0, 0, 256, 512); gg.font = '22px "Lilita One"';
      const r = P.rng(cx * 7 + 3);
      for (let i = 0; i < 20; i++) { gg.fillStyle = i % 5 ? '#39e66a' : '#b8ffcb'; gg.fillText(Array.from({length: 4 + Math.floor(r() * 5)}, () => (r() * 4096 | 0).toString(16)).join(' '), 10 + r() * 30, 22 + i * 25); }
      const t = P.tex(c, 1, 0.5); crawl.push(t); mat = e.toon({map: t, emissive: '#1a8a3a', emissiveMap: t, emissiveIntensity: 0.9});
    } else mat = T('#fff');
    const sc = e.add(new THREE.PlaneGeometry(w, h), mat, 0, h / 2 + 0.3, 0.07, g, false);
    void big; return {g, sc};
  };
  mkScreen(-2.9, 1.5, 0.95, 'crawl'); mkScreen(3.0, 1.5, 0.95, 'crawl');
  const mainScr = mkScreen(0.2, 2.1, 1.3, 'bank');
  const screenTex = (state: 0 | 1 | 2) => {
    const [c, g] = P.canvas(512, 320); g.fillStyle = state === 2 ? '#101a2c' : '#e9f2ff'; g.fillRect(0, 0, 512, 320);
    g.fillStyle = state === 2 ? '#1c2a44' : '#cfe0f5'; g.fillRect(0, 0, 512, 54);
    g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillStyle = state === 2 ? '#7fe0a0' : '#2a2030'; g.font = '34px "Lilita One"';
    g.fillText(state === 2 ? 'fake-7391.bank.com' : 'bank.com', 18, 28);
    const dx = 256, dy = 190;                                                       // the bank door
    g.fillStyle = '#d9c9a5'; g.fillRect(dx - 150, dy - 100, 300, 190); g.fillStyle = '#7a4f2a'; g.fillRect(dx - 52, dy - 78, 104, 168);
    g.fillStyle = '#e9b44c'; g.beginPath(); g.arc(dx + 30, dy + 10, 8, 0, 7); g.fill();
    g.fillStyle = '#f4ecd8'; for (const x of [-132, -96, 96, 132]) g.fillRect(dx + x - 9, dy - 96, 18, 186);
    if (state === 1) {                                                                // the crack
      g.strokeStyle = '#1b1822'; g.lineWidth = 7; g.beginPath(); g.moveTo(dx - 4, dy - 100); g.lineTo(dx + 12, dy - 40); g.lineTo(dx - 16, dy + 6); g.lineTo(dx + 14, dy + 52); g.lineTo(dx - 6, dy + 90); g.stroke();
      g.lineWidth = 4; g.beginPath(); g.moveTo(dx + 12, dy - 40); g.lineTo(dx + 70, dy - 52); g.moveTo(dx - 16, dy + 6); g.lineTo(dx - 76, dy - 6); g.stroke();
      g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(0, 0, 512, 320);
    }
    return e.toon({map: P.tex(c), emissive: '#8fb0d8', emissiveIntensity: 0.55});
  };
  const scrOk = screenTex(0), scrCrack = screenTex(1), scrFake = screenTex(2);
  mainScr.sc.material = scrOk;
  // hook: the stakes, printed as a big banner on the wall above the monitors
  const hookSign = grp([-1.3, 3.0, -4.82], lab); hookSign.scale.setScalar(0.78);
  {
    const [c, g] = P.canvas(1024, 400); g.fillStyle = '#fff3c9'; g.fillRect(0, 0, 1024, 400);
    g.lineWidth = 22; g.strokeStyle = '#2a2030'; g.strokeRect(14, 14, 996, 372);
    g.fillStyle = '#2a2030'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '190px "Lilita One"'; g.fillText('FAKE PAGE,', 512, 130);
    g.fillStyle = '#1e9e55'; g.fillText('REAL BANK', 512, 290);
    box(hookSign, 3.5, 1.4, 0.1, M.dark, 0, 0, 0);
    e.add(new THREE.PlaneGeometry(3.4, 1.33), e.toon({map: P.tex(c), emissive: '#fff3c9', emissiveIntensity: 0.18}), 0, 0, 0.06, hookSign, false);
  }
  board(lab, 'NO FAKES ALLOWED', -5.1, 3.0, -4.78, 2.4, 0.7, {bg: '#f7e7c0', fg: '#2a2030', border: '#c8402e'});
  // keyboard, mugs, pizza boxes, cables, fridge, whiteboard, blinds, posters
  for (const x of [-1.0, 0.2, 1.4]) { box(lab, 0.9, 0.05, 0.35, T('#46444f'), x, 1.05, -3.85, false); }
  for (let i = 0; i < 4; i++) { const b = box(lab, 1.0, 0.12, 1.0, T(i % 2 ? '#e8ded0' : '#d9c4a0'), 3.9 + (i % 2) * 0.1, 0.07 + i * 0.12, -0.9 + 0.1 * i, true); b.rotation.y = 0.2 * i; }
  for (let i = 0; i < 5; i++) e.wire([-4.5 + i * 0.4, 0.2, -4.5], [-3.5 + i * 0.6, 0.15, -2.6], 0.2, 0.05, T(['#2f5f8a', '#e9b44c', '#7a3f6a', '#2f7a5a', '#c8402e'][i]), lab);
  const fridge = grp([-6.0, 0, -4.1], lab); box(fridge, 1.2, 2.2, 1.1, T('#bfe3df'), 0, 1.1, 0); box(fridge, 0.06, 0.8, 0.08, M.metal, 0.5, 1.3, 0.58); board(fridge, 'SNACKS', 0, 1.9, 0.57, 0.9, 0.3, {bg: '#bfe3df', fg: '#2f6e64', border: ''});
  const wb = grp([-3.3, 2.6, -4.82], lab); box(wb, 3.0, 1.7, 0.08, M.light, 0, 0, 0);
  { const [c, g] = P.canvas(512, 280); g.fillStyle = '#fbfbf6'; g.fillRect(0, 0, 512, 280); g.strokeStyle = '#2f5fb0'; g.lineWidth = 6; g.beginPath(); g.moveTo(40, 220); g.bezierCurveTo(120, 60, 200, 260, 300, 100); g.stroke();
    g.fillStyle = '#c8402e'; g.font = '40px "Lilita One"'; g.fillText('? ? ?', 330, 80); g.fillStyle = '#2f5fb0'; g.fillText('DNS', 60, 60); g.strokeRect(40, 150, 120, 70);
    e.add(new THREE.PlaneGeometry(2.9, 1.6), e.toon({map: P.tex(c)}), 0, 0, 0.05, wb, false); }
  const blinds: THREE.Mesh[] = [];
  { const wg = grp([5.4, 2.8, -4.82], lab); box(wg, 2.2, 1.9, 0.1, M.trim, 0, 0, 0); e.add(new THREE.PlaneGeometry(2.0, 1.7), T('#a8cff0', {emissive: '#6ea8e0', emissiveIntensity: 0.5}), 0, 0, 0.07, wg, false);
    for (let i = 0; i < 9; i++) blinds.push(e.add(new THREE.BoxGeometry(2.0, 0.1, 0.05), T('#e9e2d0'), 0, 0.8 - i * 0.2, 0.12, wg, false)); }
  for (const [x, c, t] of [[6.8, '#c8402e', 'ROOT'], [-6.8, '#2f6fa8', 'PING']] as [number, string, string][]) { const p = board(lab, t, x, 2.6, -2.5, 1.2, 1.6, {bg: c, fg: '#fff', border: '#fff'}); p.rotation.y = x > 0 ? -Math.PI / 2 : Math.PI / 2; }
  for (let i = 0; i < 6; i++) { const r = e.add(new THREE.BoxGeometry(0.7, 1.6, 0.8), M.dark, -4.0 + i * 0.35 - 1.5, 0.8, -3.0, lab, true); r.position.x = 5.8; r.position.z = -2.5 + i * 0.9 - 1.5; r.scale.x = 0.5;
    for (let k = 0; k < 3; k++) leds.push(e.add(new THREE.SphereGeometry(0.05, 8, 6), ledOff, 5.58, 0.4 + k * 0.4, r.position.z + 0.1 - 0.0, lab, false)); }
  const drops: THREE.Mesh[] = []; for (let i = 0; i < 14; i++) drops.push(e.add(new THREE.SphereGeometry(0.05, 8, 6), T('#7a4a2a'), 0, -50, 0, S, false));
  const watch = grp([0, -50, 0]);                                                      // the wristwatch the size of a plate
  cyl(watch, 0.42, 0.1, T('#f4ecd8'), 0, 0, 0, 28).rotation.x = Math.PI / 2; e.add(new THREE.TorusGeometry(0.42, 0.06, 8, 28), T('#e9b44c'), 0, 0, 0, watch);
  box(watch, 0.05, 0.3, 0.04, T('#1b1822'), 0, 0.12, 0.08, false); box(watch, 0.22, 0.05, 0.04, T('#1b1822'), 0.1, 0, 0.08, false);
  box(watch, 0.7, 0.12, 0.05, T('#8a4a2a'), 0, 0.62, -0.02, false); box(watch, 0.7, 0.12, 0.05, T('#8a4a2a'), 0, -0.62, -0.02, false);
  const ticker: THREE.Mesh[] = [];                                                     // lit window panes of a skyline outside is on the board; here: a rolling stock line
  void ticker;

  // ============ DESK (the analogy) ============
  const dk = room(DESK, 14, 14, 5.6, M.wall2, M.wood, -6);
  box(dk, 4.6, 0.14, 1.2, M.oak, 0, 0.7, -2.6); box(dk, 4.4, 0.66, 1.0, M.oak, 0, 0.33, -2.6);
  board(dk, 'RECEPTION', 0, 0.35, -2.07, 2.2, 0.5, {bg: '#e9b44c', fg: '#4a2f1a', border: '#4a2f1a'});
  const lamp = grp([-2.0, 0.77, -2.8], dk); cyl(lamp, 0.22, 0.06, M.dark, 0, 0, 0); cyl(lamp, 0.03, 0.9, M.dark, 0, 0.45, 0); e.add(new THREE.ConeGeometry(0.3, 0.3, 14), T('#ffd23a', {emissive: '#ffb84a', emissiveIntensity: 0.9}), 0, 0.95, 0, lamp);
  const cup = grp([0.4, 0.77, -2.5], dk); cyl(cup, 0.12, 0.26, T('#7a4fc2'), 0, 0.13, 0); for (let i = 0; i < 4; i++) { const p = cyl(cup, 0.015, 0.4, T(['#e9b44c', '#2f6fa8', '#c8402e', '#2f7a5a'][i]), -0.04 + i * 0.03, 0.34, 0); p.rotation.z = (i - 1.5) * 0.15; }
  const bell = grp([0.9, 0.77, -2.3], dk); cyl(bell, 0.16, 0.05, M.dark, 0, 0, 0); e.add(new THREE.SphereGeometry(0.14, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), T('#e9b44c'), 0, 0.02, 0, bell);
  const plant = grp([2.0, 0.77, -2.8], dk); cyl(plant, 0.2, 0.3, T('#c8752e'), 0, 0.15, 0); for (let i = 0; i < 6; i++) { const l = e.add(new THREE.SphereGeometry(0.16, 10, 8), T('#3a9a5a'), Math.cos(i) * 0.18, 0.45 + (i % 3) * 0.12, Math.sin(i) * 0.18, plant); l.scale.set(0.6, 1.4, 0.6); l.rotation.z = Math.cos(i) * 0.5; }
  const fan = grp([1.6, 0.9, -2.2], dk); cyl(fan, 0.04, 0.4, M.dark, 0, -0.2, 0); const blades = grp([0, 0, 0.1], fan); for (let i = 0; i < 4; i++) { const b = e.add(new THREE.BoxGeometry(0.34, 0.07, 0.02), T('#8ec7e6'), 0, 0, 0, blades, false); b.rotation.z = i * Math.PI / 2; b.position.set(Math.cos(i * Math.PI / 2) * 0.17, Math.sin(i * Math.PI / 2) * 0.17, 0); b.rotation.z = i * Math.PI / 2; }
  fan.userData.blades = blades;
  const stick = ['#ffe14d', '#ff9ec4', '#9be36a', '#7fe0d0'], sticks: THREE.Mesh[] = [];
  for (let i = 0; i < 12; i++) { const s = e.add(new THREE.BoxGeometry(0.28, 0.28, 0.01), T(stick[i % 4]), 0, -50, 0, S, false); sticks.push(s); }
  const fluff = sticks.slice(0, 4);
  for (let i = 0; i < 14; i++) { const x = -5 + (i % 7) * 1.6, y = 1.3 + (i % 3) * 1.1; const s = e.add(new THREE.BoxGeometry(0.4, 0.4, 0.02), T(stick[i % 4]), x, y, -5.8, dk, false); s.rotation.z = Math.sin(i * 3) * 0.2; }   // wall of sticky notes
  const window2 = grp([4.4, 2.8, -5.8], dk); box(window2, 2.4, 2.0, 0.1, M.trim, 0, 0, 0); e.add(new THREE.PlaneGeometry(2.2, 1.8), T('#ffd9a8', {emissive: '#ffb878', emissiveIntensity: 0.6}), 0, 0, 0.07, window2, false);
  box(dk, 0.1, 1.9, 0.1, M.trim, 4.4, 2.8, -5.7, false);
  const notebook = (parent: THREE.Object3D, at: V3, label: boolean): Notebook => {
    const g = grp(at, parent);
    box(g, NB_W + 0.1, NB_H + 0.1, 0.08, T('#2f5f8a'), 0, NB_H / 2, -0.12);                       // back cover
    box(g, NB_W - 0.1, NB_H - 0.1, 0.16, T('#fff8e6'), 0, NB_H / 2, -0.02);                       // the pages
    const mk = (state: number) => {
      const [c, gg] = P.canvas(512, 600); gg.fillStyle = '#fffaf0'; gg.fillRect(0, 0, 512, 600);
      gg.strokeStyle = '#b8cde8'; gg.lineWidth = 3; for (let i = 0; i < 12; i++) { gg.beginPath(); gg.moveTo(20, 100 + i * 40); gg.lineTo(492, 100 + i * 40); gg.stroke(); }
      gg.fillStyle = '#2a2030'; gg.textAlign = 'left'; gg.font = '40px "Lilita One"'; gg.fillText('ADDRESSES', 30, 60);
      const rows = ['pizza.com  4.7.1.9', 'cats.com   8.8.2.3', 'maps.com   2.5.5.1', state ? 'bank.com   1.2.3.4' : ''];
      gg.font = '30px "Lilita One"'; rows.forEach((r, i) => { gg.fillText(r, 34, 130 + i * 40); });
      if (state === 2) { gg.fillStyle = '#c8402e'; gg.font = '30px "Lilita One"'; gg.fillText('bank.com   6.6.6.6 (me)', 34, 330); }
      return e.toon({map: P.tex(c), emissive: '#fff', emissiveIntensity: 0.1});
    };
    const pageOld = mk(1), pageNew = mk(0);
    const page = e.add(new THREE.PlaneGeometry(NB_W - 0.2, NB_H - 0.2), pageNew, 0, NB_H / 2, 0.07, g, false);
    for (let i = 0; i < 9; i++) e.add(new THREE.TorusGeometry(0.06, 0.015, 6, 12), M.metal, -NB_W / 2 - 0.02, 0.2 + i * 0.2, 0.06, g, false);
    const cover = grp([-NB_W / 2, 0, 0.1], g);                                                    // hinged on the left edge
    box(cover, NB_W + 0.1, NB_H + 0.1, 0.08, T('#e8584a'), NB_W / 2 + 0.05, NB_H / 2, 0);
    e.add(new THREE.PlaneGeometry(1.1, 0.9), signTex('ADDRESSES', {w: 512, h: 420, bg: '#fff3c9', fg: '#2a2030', border: '#2a2030', sub: 'KEEP OUT'}), NB_W / 2, NB_H * 0.55, 0.05, cover, false);
    if (label) { const p = board(g, 'DNS: PHONE BOOK', 0, NB_H + 0.45, 0.1, 1.9, 0.5, {bg: '#fff3c9', fg: '#2a2030', border: '#2a2030'}); void p; }
    const fake = grp([0, NB_H * 0.55, 0.12], g); box(fake, 0.62, 0.62, 0.02, T('#ffe14d'), 0, 0, 0, false);
    e.add(new THREE.PlaneGeometry(0.56, 0.56), signTex('BANK.COM', {w: 256, h: 256, bg: '#ffe14d', fg: '#2a2030', border: '', sub: '= ME', aged: false}), 0, 0, 0.012, fake, false); fake.visible = false;
    return {g, cover, page, pageNew, pageOld, fake};
  };
  const nbDesk = notebook(dk, [NB_DESK[0] - DESK[0], NB_DESK[1], NB_DESK[2]], true);
  const sticky = grp([0, -50, 0]);                                                      // SECRET NUMBER, held up by the clerk
  box(sticky, 0.8, 0.8, 0.03, T('#ffe14d'), 0, 0, 0, false); e.add(new THREE.PlaneGeometry(0.74, 0.74), signTex('SECRET NUMBER', {w: 400, h: 400, bg: '#ffe14d', fg: '#2a2030', border: '#2a2030', sub: '? ? ? ? ?', aged: false}), 0, 0, 0.02, sticky, false);
  const ring = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({color: ACCENT, depthTest: false, depthWrite: false, transparent: true, fog: false, side: THREE.DoubleSide}));
  ring.renderOrder = 50; ring.frustumCulled = false; ring.userData.ndSkip = true; ring.visible = false; S.add(ring);
  const racers: THREE.Mesh[] = []; for (let i = 0; i < 3; i++) racers.push(e.add(new THREE.BoxGeometry(0.34, 0.2, 0.2), T(['#2f6fa8', '#e9b44c', '#7a4fc2'][i]), 0, -50, 0, S, true));
  const pen = grp([0, -50, 0]); cyl(pen, 0.025, 0.4, T('#2f6fa8'), 0, 0, 0, 8).rotation.z = Math.PI / 2;
  const tag = grp([0, -50, 0]); void tag;

  // ============ BOARDROOM ============
  const br = room(BOARD, 14, 14, 5.6, M.wall2, e.texMat(P.planks(29), 3, 3, '#c8b8a8'), -5.5);
  for (const x of [-5.0, -3.2, -1.4, 0.4]) { const wnd = grp([x + 3, 2.9, -5.3], br); box(wnd, 1.5, 2.6, 0.1, M.trim, 0, 0, 0); void wnd; }
  const sky = e.add(new THREE.PlaneGeometry(7.2, 2.5), e.toon({map: P.tex((() => { const [c, g] = P.canvas(512, 180); const gr = g.createLinearGradient(0, 0, 0, 180); gr.addColorStop(0, '#6fa8e8'); gr.addColorStop(1, '#fbe0c0'); g.fillStyle = gr; g.fillRect(0, 0, 512, 180);
    const r = P.rng(5); for (let i = 0; i < 14; i++) { const w = 22 + r() * 30, h = 50 + r() * 100; g.fillStyle = `hsl(${210 + r() * 30},25%,${40 + r() * 20}%)`; g.fillRect(i * 38, 180 - h, w, h); g.fillStyle = '#ffe9a8'; for (let k = 0; k < 6; k++) g.fillRect(i * 38 + 5 + (k % 2) * 12, 180 - h + 8 + Math.floor(k / 2) * 16, 6, 8); } return c; })()), emissive: '#fff', emissiveIntensity: 0.1}), 3.0 - 0.0, 2.9, -5.33, br, false);
  const tbl = grp([0, 0, -1.0], br); box(tbl, 7.2, 0.16, 2.4, M.oak, 0, 0.86, 0); for (const x of [-3.2, 3.2]) box(tbl, 0.3, 0.8, 1.6, M.dark, x, 0.4, 0);
  const chairs: THREE.Object3D[] = [];
  for (let i = 0; i < 8; i++) { const c = grp(i < 4 ? [-3.0 + i * 2.0, 0, 1.0] : [i < 6 ? -4.6 : 4.6, 0, -1.0 + (i % 2) * 1.1], br); box(c, 0.8, 0.12, 0.8, T('#3a3a52'), 0, 0.55, 0); box(c, 0.8, 0.5, 0.1, T('#3a3a52'), 0, 0.95, 0.4); cyl(c, 0.05, 0.5, M.metal, 0, 0.27, 0); chairs.push(c); }
  for (const x of [-2.2, 1.0, 3.0]) { const lp = grp([x, 1.0, -0.2], br); box(lp, 0.6, 0.04, 0.42, M.gray, 0, 0, 0); const lid = box(lp, 0.6, 0.1, 0.04, M.gray, 0, 0.05, -0.2); lid.rotation.x = -0.2; }
  { const pj = grp([-0.9, 0.94, -1.0], br); cyl(pj, 0.12, 0.2, T('#a8d8f0', {transparent: true, opacity: 0.55}), 0, 0.2, 0); }
  const clock = grp([-5.2, 3.7, -5.3], br); cyl(clock, 0.5, 0.08, M.light, 0, 0, 0, 28).rotation.x = Math.PI / 2; const clockHand = grp([0, 0, 0.07], clock); box(clockHand, 0.05, 0.4, 0.03, M.dark, 0, 0.18, 0, false);
  const patchBoard = board(br, 'PATCH DAY', -2.6, 3.0, -5.25, 3.2, 0.95, {bg: '#fbfbf6', fg: '#2f5fb0', border: '#2f5fb0'});
  { const [c, g] = P.canvas(300, 120); g.strokeStyle = '#2f5fb0'; g.lineWidth = 5; g.beginPath(); g.moveTo(10, 90); g.lineTo(90, 30); g.lineTo(160, 80); g.lineTo(280, 20); g.stroke(); e.add(new THREE.PlaneGeometry(1.4, 0.55), e.toon({map: P.tex(c), transparent: true}), 0, -0.9, 0.07, patchBoard, false); }
  cyl(br, 0.42, 0.08, M.dark, 0, 0.94, -1.0, 20);
  const button = e.add(new THREE.SphereGeometry(0.34, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), T('#2fc96a', {emissive: '#1e9e55', emissiveIntensity: 0.5}), 0, 0.98, -1.0, br);
  const tvGroup = grp([5.6, 1.5, -2.5], br); box(tvGroup, 0.12, 1.8, 3.0, T('#e8584a'), 0, 0, 0); void tvGroup;

  // ============ NET: a toy server-room street ============
  const nt = grp(NET);
  const ground = e.add(new THREE.PlaneGeometry(60, 40), e.texMat(P.asphalt(31), 10, 8, '#6a6a86'), 0, 0, 0, nt, false); ground.rotation.x = -Math.PI / 2; ground.position.z = -3;
  box(nt, 40, 0.12, 3.2, M.walk, 0, 0.06, -2.4, false);                                // the pavement the cable road runs on
  for (let i = 0; i < 40; i++) box(nt, 0.9, 0.02, 0.1, T('#f2d36b'), -18 + i * 1.0, 0.13, 0.9, false);
  const rackMat = (() => { const [c, g] = P.canvas(128, 512); g.fillStyle = '#39465a'; g.fillRect(0, 0, 128, 512); const r = P.rng(4);
    for (let i = 0; i < 16; i++) { g.fillStyle = '#25303f'; g.fillRect(8, 12 + i * 31, 112, 22); for (let k = 0; k < 6; k++) { g.fillStyle = r() > 0.45 ? '#7fe0a0' : r() > 0.5 ? '#ffd23a' : '#4a5a70'; g.beginPath(); g.arc(22 + k * 18, 23 + i * 31, 5, 0, 7); g.fill(); } } return e.texMat(c, 1, 1); })();
  const racks: [number, number, number, number][] = [[-9, -6, 5, 1.8], [-6.5, -7.5, 7, 2.2], [-12, -5, 4, 1.6], [-3.5, -7.0, 6.5, 2.0], [7.0, -6.4, 6, 2.2], [9.8, -7.2, 8, 2.2], [12.5, -5.6, 4.5, 1.8], [-15, -7.5, 8, 2.2], [15.5, -7, 6.5, 2.0], [-1.0, -9.5, 9, 3.0], [4.5, -10, 7.5, 3.0]];
  for (const [x, z, h, w] of racks) { box(nt, w, h, 1.8, rackMat, x, h / 2, z); box(nt, w + 0.2, 0.25, 2.0, M.dark, x, h + 0.1, z); }
  for (let i = 0; i < 6; i++) e.wire([-14 + i * 5, 3.4, -7], [-12 + i * 5, 3.0, -4], 0.5, 0.04, T(['#2f5fb0', '#e9b44c', '#c8402e', '#2f7a5a', '#7a3f6a', '#38a3a5'][i]), nt);
  const packets: THREE.Mesh[] = []; const pc = ['#7fe0d0', '#ffb45a', '#b89cff', '#9be36a', '#ffe14d', '#ff9ec4'];
  for (let i = 0; i < 24; i++) packets.push(e.add(new THREE.BoxGeometry(0.34, 0.26, 0.4), T(pc[i % 6], {emissive: pc[i % 6], emissiveIntensity: 0.3}), 0, -50, 0, S, true));
  const bk = grp([BANK[0] - NET[0], 0, BANK[2]], nt);                                  // the bank: steps, columns, pediment, door
  box(bk, 6.0, 0.5, 3.0, M.light, 0, 0.25, 0.4); { const fm = e.texMat(P.plaster(51, 40, 82), 1, 1); box(bk, 1.7, 4.6, 2.4, fm, -1.75, 2.8, -0.2); box(bk, 1.7, 4.6, 2.4, fm, 1.75, 2.8, -0.2); box(bk, 1.8, 2.05, 2.4, fm, 0, 4.07, -0.2); } box(bk, 5.8, 0.5, 2.9, M.trim, 0, 5.3, 0.2);
  for (let i = 0; i < 5; i++) { if (i === 2) continue; cyl(bk, 0.22, 4.4, M.trim, -2.2 + i * 1.1, 2.75, 1.25, 12); box(bk, 0.6, 0.18, 0.6, M.trim, -2.2 + i * 1.1, 5.0, 1.25); }
  const tri = e.add(new THREE.ConeGeometry(3.1, 1.2, 3), M.light, 0, 6.1, 0.2, bk); tri.rotation.y = Math.PI / 2; tri.scale.set(1, 1, 0.45); tri.rotation.set(0, Math.PI / 2, 0); tri.scale.set(0.5, 1, 1);
  // inside: a lit empty room with one chair
  const inRoom = grp([0, 0, -0.9], bk); box(inRoom, 1.8, 0.05, 1.4, T('#e8d8b8'), 0, 0.55, 0, false); const roomL = e.add(new THREE.BoxGeometry(1.7, 2.7, 0.04), T('#fff3d0', {emissive: '#ffe2a0', emissiveIntensity: 0.7}), 0, 1.9, -0.7, inRoom, false);
  void roomL; const roomChair = grp([0, 0.58, -0.1], inRoom); box(roomChair, 0.55, 0.08, 0.55, T('#7a4fc2'), 0, 0.5, 0); box(roomChair, 0.55, 0.7, 0.08, T('#7a4fc2'), 0, 0.9, -0.25); for (const [x, z] of [[-0.22, -0.22], [0.22, -0.22], [-0.22, 0.22], [0.22, 0.22]]) box(roomChair, 0.06, 0.5, 0.06, M.dark, x, 0.25, z, false);
  const doorLight = e.add(new THREE.PlaneGeometry(1.4, 2.6), new THREE.MeshBasicMaterial({color: '#fff3d0', transparent: true, opacity: 0, depthWrite: false, fog: false}), 0, 1.85, 0.95, bk, false); doorLight.userData.ndSkip = true;
  box(bk, 1.8, 0.18, 0.3, M.dark, 0, 3.22, 0.95); for (const s of [-1, 1]) box(bk, 0.18, 2.7, 0.3, M.dark, s * 0.9, 1.85, 0.95);
  const door = grp([-0.7, 0.55, 1.0], bk); box(door, 1.4, 2.6, 0.12, T('#7a4f2a'), 0.7, 1.3, 0); box(door, 0.9, 1.0, 0.04, T('#6a4222'), 0.7, 1.7, 0.08, false); e.add(new THREE.SphereGeometry(0.07, 8, 6), T('#e9b44c'), 1.2, 1.3, 0.1, door, false);
  const bankSign = board(bk, 'BANK.COM', 0, 4.15, 1.12, 3.2, 0.9, {bg: '#fff3c9', fg: '#2f5f8a', border: '#2f5f8a'});
  for (let i = 0; i < 4; i++) { const s = grp([-1.2 + i * 0.8, 0.5, 1.9], bk); cyl(s, 0.28, 0.1, M.light, 0, 0, 0, 12); }
  const bills: THREE.Mesh[] = []; for (let i = 0; i < 16; i++) bills.push(e.add(new THREE.BoxGeometry(0.4, 0.02, 0.2), T('#8fd68f', {emissive: '#3a9a5a', emissiveIntensity: 0.3}), 0, -50, 0, S, false));
  const nbNet = notebook(nt, [NB_NET[0] - NET[0], NB_NET[1], NB_NET[2]], true);
  box(nt, 2.1, 0.1, 0.9, M.dark, NB_NET[0] - NET[0], 0.05, NB_NET[2]);
  const sp = grp([-6.0, 0, 0.6], nt); cyl(sp, 0.07, 3.2, M.dark, 0, 1.6, 0, 8); for (let i = 0; i < 3; i++) { const a = board(sp, ['BANK →', '← DNS', 'MAIL →'][i], (i % 2 ? -0.5 : 0.5), 3.0 - i * 0.55, 0.05, 1.3, 0.4, {bg: '#e9b44c', fg: '#2a2030', border: '#2a2030'}); void a; }
  const steam: THREE.Mesh[] = []; for (let i = 0; i < 4; i++) steam.push(e.add(new THREE.SphereGeometry(0.22, 10, 8), new THREE.MeshToonMaterial({gradientMap: e.grad, color: '#f6efe8', transparent: true, opacity: 0.6}), -8, 0.3, 1.5, nt, false));
  const birds: THREE.Group[] = [];
  e.addClouds(10, 41);
  return {hookSign, screen: mainScr.sc, scrOk, scrCrack, scrFake, crawl, leds, ledOn, ledOff, drops, watch, blinds, nbDesk, sticky, ring, fan, fluff, racers, pen, bell,
    clockHand, button, chairs, patchBoard, skyline: sky, nbNet, packets, door, doorLight, bills, bankSign, roomChair, tag, birds, ticker, steam, sticks};
}
