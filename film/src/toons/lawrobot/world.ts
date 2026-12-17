// World for "lawrobot": a cramped open office (interior light) and a narrow brick row-house street at night.
// Office: x -5..5, z -3.6..6, ceiling 3.4. Street: origin ST, facades along z = -1.6, sidewalk to z = 1.6, road beyond.
import * as THREE from 'three';
import {ToonEngine} from '../../toon/engine';
import * as P from '../../toon/paint';
import {V3} from '../../toon/motion';

export const ST: V3 = [100, 0, 0];
export const ACCENT = '#FF2A2A';
export const BOT_O: V3 = [-3.6, 1.45, -2.5];             // the chatbot screen in the office (rotY 0.28)
export const BOT_S: V3 = [ST[0] + 5.6, 1.45, 0.5];       // the public chat kiosk on the street (rotY -0.35)
export const LAPTOP: V3 = [0.95, 0.95, -2.35];
export const WINX = [-8, -4.8, -1.6, 1.6, 4.8, 8];       // house centres (street, relative to ST.x)
export const MAILX = [-7, -4, -1, 2, 5, 8];              // mailbox posts (relative)
export const DIARY_WIN: V3 = [ST[0] - 1.6 - 0.8, 1.55, -1.5];  // the window the diary gets taped to

const wrap = (g: CanvasRenderingContext2D, t: string, maxW: number) => {
  const out: string[] = []; let cur = '';
  for (const w of t.split(' ')) { const n = cur ? `${cur} ${w}` : w; if (g.measureText(n).width > maxW && cur) { out.push(cur); cur = w; } else cur = n; }
  out.push(cur); return out;
};
const rr = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
/** a chat page: header bar + bubbles (u = user, anything else = bot) */
function chatPage(title: string, rows: [string, string][], o: {w?: number; h?: number; head?: string; bg?: string; stamp?: string; tall?: number} = {}) {
  const {w = 512, h = 720, head = '#2f8f83', bg = '#fdfbf6'} = o;
  const [c, g] = P.canvas(w, o.tall ?? h);
  g.fillStyle = bg; g.fillRect(0, 0, w, c.height);
  g.fillStyle = head; g.fillRect(0, 0, w, 78); g.fillStyle = '#fff'; g.font = '40px "Lilita One"'; g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillText(title, 24, 40);
  let y = 100; g.font = '30px "Lilita One"';
  for (const [who, text] of rows) {
    const ls = wrap(g, text, w * 0.62), bh = ls.length * 36 + 22, bw = Math.min(w * 0.7, Math.max(...ls.map((l) => g.measureText(l).width)) + 36);
    const x = who === 'u' ? w - bw - 20 : 20;
    rr(g, x, y, bw, bh, 20); g.fillStyle = who === 'u' ? '#cfe6ff' : '#ece8f2'; g.fill(); g.lineWidth = 4; g.strokeStyle = '#1b1822'; g.stroke();
    g.fillStyle = '#1b1822'; ls.forEach((l, i) => g.fillText(l, x + 18, y + 28 + i * 36));
    y += bh + 16;
  }
  if (o.stamp) { g.save(); g.translate(w * 0.5, c.height * 0.55); g.rotate(-0.25); g.strokeStyle = '#2a4aa8'; g.fillStyle = '#2a4aa8'; g.lineWidth = 10; rr(g, -190, -52, 380, 104, 14); g.stroke(); g.font = '84px "Lilita One"'; g.textAlign = 'center'; g.fillText(o.stamp, 0, 6); g.restore(); }
  return c;
}
function paper(lines: string[], o: {w?: number; h?: number; title?: string; circle?: [number, number, number, number]; bg?: string; stamp?: string; big?: boolean} = {}) {
  const {w = 512, h = 680, bg = '#fffdf4'} = o, [c, g] = P.canvas(w, h);
  g.fillStyle = bg; g.fillRect(0, 0, w, h); g.strokeStyle = '#1b1822'; g.lineWidth = 8; g.strokeRect(4, 4, w - 8, h - 8);
  g.textBaseline = 'middle'; g.textAlign = 'center'; g.fillStyle = '#1b1822';
  let y = 70;
  if (o.title) { let s = 66; g.font = `${s}px "Lilita One"`; while (g.measureText(o.title).width > w - 70) { s -= 4; g.font = `${s}px "Lilita One"`; } g.fillText(o.title, w / 2, y); y += 80; }
  g.font = `${o.big ? 64 : 38}px "Lilita One"`;
  for (const l of lines) { g.fillStyle = '#1b1822'; g.fillText(l, w / 2, y); y += o.big ? 84 : 56; if (!o.big) { g.fillStyle = '#c9c4b8'; for (let k = 0; k < 2; k++) g.fillRect(50, y - 12 + k * 18, w - 100 - k * 80, 8); y += 34; } }
  if (o.circle) { const [cx, cy, rx, ry] = o.circle; g.strokeStyle = '#1d3a8a'; g.lineWidth = 9; g.beginPath(); g.ellipse(cx, cy, rx, ry, -0.08, 0.2, Math.PI * 2 + 0.5); g.stroke(); }
  if (o.stamp) { g.save(); g.translate(w / 2, h * 0.62); g.rotate(-0.28); g.strokeStyle = '#7a2f9a'; g.fillStyle = '#7a2f9a'; g.lineWidth = 12; rr(g, -200, -60, 400, 120, 12); g.stroke(); g.font = '92px "Lilita One"'; g.fillText(o.stamp, 0, 6); g.restore(); }
  return c;
}
function banner(lines: [string, string, number][], bg: string, w = 768, h = 384) {
  const [c, g] = P.canvas(w, h); g.fillStyle = bg; g.fillRect(0, 0, w, h); g.strokeStyle = '#1b1822'; g.lineWidth = 14; g.strokeRect(7, 7, w - 14, h - 14);
  g.textAlign = 'center'; g.textBaseline = 'middle'; let y = 0; const tot = lines.reduce((a, l) => a + l[2], 0); y = (h - tot) / 2;
  for (const [t, col, sz] of lines) { let s = sz; g.font = `${s}px "Lilita One"`; while (g.measureText(t).width > w - 60) { s -= 4; g.font = `${s}px "Lilita One"`; } g.fillStyle = col; g.fillText(t, w / 2, y + sz / 2); y += sz; }
  return c;
}
function carpet() {
  const [c, g] = P.canvas(256, 256), r = P.rng(5); g.fillStyle = '#6f7fa6'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 700; i++) { g.fillStyle = `hsla(225,${20 + r() * 15}%,${40 + r() * 25}%,.5)`; g.fillRect(r() * 256, r() * 256, 3, 3); }
  return c;
}
function skyline() {
  const [c, g] = P.canvas(512, 256), r = P.rng(9); const sg = g.createLinearGradient(0, 0, 0, 256); sg.addColorStop(0, '#8fc4ee'); sg.addColorStop(1, '#f6e4c8'); g.fillStyle = sg; g.fillRect(0, 0, 512, 256);
  for (let x = 0; x < 512; x += 46) { const h = 80 + r() * 120; g.fillStyle = `hsl(${220 + r() * 30},18%,${42 + r() * 14}%)`; g.fillRect(x, 256 - h, 44, h); g.fillStyle = '#ffe9a8'; for (let yy = 256 - h + 10; yy < 246; yy += 18) for (let xx = x + 6; xx < x + 38; xx += 12) if (r() > 0.45) g.fillRect(xx, yy, 6, 8); }
  return c;
}
function screenTex(kind: 'sheet' | 'code' | 'mail', seed: number) {
  const [c, g] = P.canvas(256, 160), r = P.rng(seed); g.fillStyle = kind === 'code' ? '#16202c' : '#eef3f8'; g.fillRect(0, 0, 256, 160);
  g.fillStyle = kind === 'code' ? '#3fd6a4' : '#5a86c8'; g.fillRect(0, 0, 256, 18);
  for (let i = 0; i < 9; i++) { g.fillStyle = kind === 'code' ? ['#3fd6a4', '#f0b93a', '#8ab6ff'][i % 3] : '#9aa6b8'; g.fillRect(14 + (i % 3) * 10, 30 + i * 14, 40 + r() * 150, 7); }
  return c;
}

export function buildWorld(e: ToonEngine) {
  const T = (c: string, extra: THREE.MeshToonMaterialParameters = {}) => e.toon({color: c, ...extra});
  const S = e.scene;
  const M = {
    wall: e.texMat(P.plaster(3, 42, 82), 3, 2), wall2: e.texMat(P.plaster(4, 200, 78), 3, 2), carpet: e.texMat(carpet(), 5, 5), wood: e.texMat(P.planks(9), 1, 1),
    brick: e.texMat(P.brick(1, 10, 46, 44), 1, 1), brick2: e.texMat(P.brick(2, 22, 40, 40), 1, 1), brick3: e.texMat(P.brick(3, 4, 36, 36), 1, 1),
    walk: e.texMat(P.sidewalk(7), 1, 1), road: e.texMat(P.asphalt(8), 40, 6), trim: T('#f4ecd8'), trimDark: T('#3c3346'), glass: T('#2c3c5c'),
    metal: T('#9fb7c2'), dark: T('#2f2c38'), pole: T('#5a4a3a'), ceil: T('#e8e2d4'),
  };
  const tmat = (c: HTMLCanvasElement, glow = 0) => e.toon({map: P.tex(c), side: THREE.DoubleSide, ...(glow ? {emissive: '#ffffff', emissiveMap: P.tex(c), emissiveIntensity: glow} : {})});
  const plane = (w: number, h: number, mat: THREE.Material, x: number, y: number, z: number, parent: THREE.Object3D = S) => { const m = e.add(new THREE.PlaneGeometry(w, h), mat, x, y, z, parent, false); return m; };
  const signBoard = (parent: THREE.Object3D, text: string, x: number, y: number, z: number, w: number, h: number, o: Parameters<typeof P.sign>[1] = {}) => {
    const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g);
    e.add(e.tbox(w + 0.08, h + 0.08, 0.06, 1), M.trimDark, 0, 0, 0, g);
    e.add(new THREE.PlaneGeometry(w, h), e.toon({map: P.tex(P.sign(text, {w: Math.max(256, Math.round(512 * w / h)), h: 512, ...o}))}), 0, 0, 0.034, g, false); return g;
  };

  // ======================= OFFICE =======================
  e.add(e.tbox(12, 0.2, 11, 2), M.carpet, 0, -0.1, 1, S, false);
  const bz = -3.6, wx0 = 2.0, wx1 = 4.0, wy0 = 1.2, wy1 = 2.8, H = 3.4;
  e.add(e.tbox(5 + wx0, H, 0.2, 2), M.wall, (-5 + wx0) / 2, H / 2, bz, S, false);
  e.add(e.tbox(5 - wx1, H, 0.2, 2), M.wall, (5 + wx1) / 2, H / 2, bz, S, false);
  e.add(e.tbox(wx1 - wx0, wy0, 0.2, 2), M.wall, (wx0 + wx1) / 2, wy0 / 2, bz, S, false);
  e.add(e.tbox(wx1 - wx0, H - wy1, 0.2, 2), M.wall, (wx0 + wx1) / 2, (H + wy1) / 2, bz, S, false);
  e.add(e.tbox(0.2, H, 11, 2), M.wall2, -5, H / 2, 1, S, false); e.add(e.tbox(0.2, H, 11, 2), M.wall2, 5, H / 2, 1, S, false);
  e.add(e.tbox(10.4, 0.2, 11, 2), M.ceil, 0, H + 0.1, 1, S, false);
  e.add(e.tbox(0.4, 0.12, 11, 1), M.trim, -4.9, 0.06, 1, S, false); e.add(e.tbox(0.4, 0.12, 11, 1), M.trim, 4.9, 0.06, 1, S, false); e.add(e.tbox(10, 0.12, 0.3, 1), M.trim, 0, 0.06, bz + 0.2, S, false);
  for (const x of [-2.5, 0, 2.5]) e.add(e.tbox(1.4, 0.05, 0.5, 1), T('#fffbe8', {emissive: '#fff4c8', emissiveIntensity: 0.9}), x, H - 0.03, -1, S, false);
  // window: skyline behind, trim, venetian blinds
  plane(wx1 - wx0 + 4, 3.4, tmat(skyline()), 3, 2.2, bz - 3.5);
  e.add(e.tbox(wx1 - wx0 + 0.3, 0.1, 0.34, 1), M.trim, (wx0 + wx1) / 2, wy0 - 0.02, bz + 0.08, S);
  e.add(new THREE.BoxGeometry(0.07, wy1 - wy0, 0.08), M.trim, (wx0 + wx1) / 2, (wy0 + wy1) / 2, bz, S, false);
  const slats: THREE.Mesh[] = [];
  for (let i = 0; i < 12; i++) slats.push(e.add(new THREE.BoxGeometry(wx1 - wx0 - 0.1, 0.07, 0.12), T(i % 2 ? '#e4dcc8' : '#d6ccb4'), (wx0 + wx1) / 2, wy1 - 0.08 - i * 0.125, bz + 0.2, S, false));
  e.add(new THREE.BoxGeometry(wx1 - wx0, 0.1, 0.14), M.trimDark, (wx0 + wx1) / 2, wy1 + 0.02, bz + 0.2, S, false);
  // the hook banner: PRIVATE CHATS ON GOOGLE, in the world, on the back wall above the searcher
  const hook = new THREE.Group(); hook.position.set(-0.55, 2.55, bz + 0.15); S.add(hook);
  e.add(e.tbox(2.1, 1.0, 0.08, 1), M.trimDark, 0, 0, 0, hook);
  e.add(new THREE.PlaneGeometry(2.0, 0.9), tmat(banner([['PRIVATE CHATS', '#1b1822', 118], ['ON GOOGLE', '#1b1822', 118], ['4,500 FOUND', '#2a4aa8', 78]], '#ffd23a', 768, 346)), 0, 0, 0.045, hook, false);
  for (const x of [-0.9, 0.9]) e.add(new THREE.CylinderGeometry(0.02, 0.02, 0.5, 6), M.metal, x, 0.7, 0, hook, false);
  // wall clock
  const clock = new THREE.Group(); clock.position.set(-2.1, 2.85, bz + 0.15); S.add(clock);
  e.add(new THREE.CylinderGeometry(0.34, 0.34, 0.07, 28), M.trimDark, 0, 0, 0, clock).rotation.x = Math.PI / 2;
  e.add(new THREE.CylinderGeometry(0.3, 0.3, 0.02, 28), T('#fdf6e4'), 0, 0, 0.04, clock, false).rotation.x = Math.PI / 2;
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; e.add(new THREE.BoxGeometry(0.025, 0.06, 0.01), M.dark, Math.sin(a) * 0.25, Math.cos(a) * 0.25, 0.055, clock, false).rotation.z = -a; }
  const hand = (len: number, w: number, col: string) => { const g = new THREE.Group(); clock.add(g); const m = e.add(new THREE.BoxGeometry(w, len, 0.012), T(col), 0, len / 2 - 0.02, 0.065, g, false); void m; return g; };
  const clockMin = hand(0.22, 0.03, '#2f2c38'), clockHour = hand(0.15, 0.04, '#2f2c38'), clockSec = hand(0.26, 0.012, '#2a4aa8');
  // desks (4) with monitors, keyboards, sticky notes, mugs
  const flick: THREE.MeshToonMaterial[] = [];
  const desk = (x: number, z: number, w = 2.2, monitors = true) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); S.add(g);
    e.add(e.tbox(w, 0.07, 0.9, 1), M.wood, 0, 0.95, 0, g);
    for (const s of [-1, 1]) e.add(e.tbox(0.06, 0.92, 0.85, 1), M.wood, s * (w / 2 - 0.05), 0.46, 0, g);
    e.add(e.tbox(w - 0.1, 0.6, 0.04, 1), M.wood, 0, 0.62, -0.4, g);
    if (monitors) {
      const cols: [string, number][] = [['sheet', 1], ['code', 2]];
      cols.forEach(([k, sd], i) => {
        const mx = -0.5 + i * 0.95, tx = P.tex(screenTex(k as 'sheet' | 'code', sd + x * 3));
        const mm = e.toon({map: tx, emissive: '#ffffff', emissiveMap: tx, emissiveIntensity: 0.5}); flick.push(mm);
        e.add(e.tbox(0.74, 0.5, 0.06, 1), M.dark, mx, 1.33, -0.25, g); plane(0.66, 0.42, mm, mx, 1.33, -0.215, g);
        e.add(new THREE.CylinderGeometry(0.04, 0.06, 0.2, 8), M.dark, mx, 1.07, -0.25, g, false);
      });
      e.add(e.tbox(0.5, 0.025, 0.18, 1), T('#d9d9e0'), 0.1, 1.0, 0.2, g, false);
    }
    const notes = ['#ffd84a', '#ff9ec4', '#8fe0a0', '#7ec8ff'];
    for (let i = 0; i < 5; i++) { const n = e.add(new THREE.BoxGeometry(0.12, 0.12, 0.005), T(notes[i % 4]), -0.9 + i * 0.4, 1.22 + (i % 2) * 0.2, -0.3, g, false); n.rotation.z = 0.15 * (i % 3 - 1); }
    e.add(new THREE.CylinderGeometry(0.05, 0.045, 0.1, 10), T(['#e85a4a', '#4a9ae8', '#e8b84a'][Math.abs(Math.round(x)) % 3]), 0.9, 1.04, 0.1, g);
    return g;
  };
  desk(0.2, -2.7, 2.2, false); desk(3.1, -3.0, 2.0); desk(-1.4, -3.05, 1.8);
  // dividers, plant, filing cabinets, shelf, cooler, poster, sticky wall
  for (let i = 0; i < 3; i++) { e.add(e.tbox(0.7, 1.0, 0.6, 1), T('#8a8f99'), -4.5, 0.5, 2.2 + i * 0.75, S); e.add(new THREE.BoxGeometry(0.02, 0.04, 0.5), M.dark, -4.14, 0.5, 2.2 + i * 0.75, S, false); }
  e.add(new THREE.CylinderGeometry(0.2, 0.15, 0.3, 10), T('#c9763a'), 4.3, 0.15, 0.2, S);
  for (let i = 0; i < 7; i++) { const l = e.add(new THREE.SphereGeometry(0.22, 8, 6), T(['#3f9a4a', '#4faa5a'][i % 2]), 4.3 + Math.sin(i * 2) * 0.22, 0.55 + (i % 3) * 0.2, 0.2 + Math.cos(i * 2.4) * 0.2, S); l.scale.set(0.7, 1.3, 0.5); l.rotation.z = Math.sin(i) * 0.5; }
  const shelf = new THREE.Group(); shelf.position.set(4.82, 0, -1.3); S.add(shelf);
  e.add(e.tbox(0.3, 2.2, 1.6, 1), M.wood, 0, 1.1, 0, shelf);
  for (let y = 0.5; y < 2.1; y += 0.5) for (let k = 0; k < 6; k++) e.add(new THREE.BoxGeometry(0.2, 0.34, 0.1), T(['#c84a4a', '#2f6fd8', '#e8b84a', '#3f9a4a', '#7a4fc2', '#e86aa0'][(k + Math.round(y * 2)) % 6]), -0.18, y + 0.19, -0.6 + k * 0.22, shelf, false);
  const cooler = new THREE.Group(); cooler.position.set(4.3, 0, -3.0); S.add(cooler);
  e.add(e.tbox(0.55, 1.0, 0.5, 1), T('#e8eef4'), 0, 0.5, 0, cooler); e.add(new THREE.CylinderGeometry(0.2, 0.2, 0.5, 16), T('#9ad4ff', {transparent: true, opacity: 0.8}), 0, 1.3, 0, cooler, false);
  e.add(new THREE.SphereGeometry(0.2, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), T('#9ad4ff', {transparent: true, opacity: 0.8}), 0, 1.55, 0, cooler, false);
  e.add(new THREE.BoxGeometry(0.08, 0.05, 0.08), T('#3a8ad8'), -0.1, 0.8, 0.28, cooler, false);
  const bubbles: THREE.Mesh[] = []; for (let i = 0; i < 5; i++) bubbles.push(e.add(new THREE.SphereGeometry(0.035, 8, 6), T('#e8f6ff'), 4.3, 1.1, -3.0, S, false));
  for (let i = 0; i < 14; i++) { const n = e.add(new THREE.BoxGeometry(0.14, 0.14, 0.005), T(['#ffd84a', '#ff9ec4', '#8fe0a0', '#7ec8ff'][i % 4]), -4.9 + 0.12, 1.5 + (i % 4) * 0.2, -0.1 + Math.floor(i / 4) * 0.2 - 2.3, S, false); n.rotation.set(0, Math.PI / 2, 0.2 * (i % 3 - 1)); }
  plane(0.9, 1.2, tmat(banner([['KEEP', '#fffdf4', 80], ['CALM', '#fffdf4', 80], ['& TYPE', '#fffdf4', 80]], '#2f6fa8', 384, 384)), -3.2, 2.45, bz + 0.12);
  // cubicle chairs
  for (const [x, z] of [[0.3, -3.35], [3.2, -3.6], [-1.3, -3.4]]) { e.add(e.tbox(0.5, 0.08, 0.5, 1), T('#3a4a6a'), x, 0.55, z); e.add(e.tbox(0.5, 0.6, 0.07, 1), T('#3a4a6a'), x, 0.9, z - 0.25); e.add(new THREE.CylinderGeometry(0.03, 0.03, 0.5, 6), M.dark, x, 0.27, z, S, false); }

  // ---- the laptop (searcher): screens swap by story ----
  const lap = new THREE.Group(); lap.position.set(...LAPTOP); S.add(lap);
  e.add(e.tbox(0.62, 0.035, 0.42, 1), T('#c8ccd6'), 0, 0.02, 0, lap);
  const scr = new THREE.Group(); scr.position.set(0, 0.04, -0.2); scr.rotation.x = -0.2; lap.add(scr);
  e.add(e.tbox(0.64, 0.42, 0.03, 1), T('#c8ccd6'), 0, 0.21, 0, scr);
  const mkScr = (c: HTMLCanvasElement) => tmat(c, 0.55);
  const searchBlank = (() => { const [c, g] = P.canvas(512, 330); g.fillStyle = '#f4f7fb'; g.fillRect(0, 0, 512, 330); g.fillStyle = '#4a86e8'; g.fillRect(0, 0, 512, 30); g.fillStyle = '#9aa6b8'; for (let i = 0; i < 4; i++) g.fillRect(60, 170 + i * 28, 392 - i * 40, 10); return c; })();
  const scrs = {
    blank: mkScr(searchBlank),
    chat: mkScr(chatPage('ROBOT CHAT', [['u', 'Write my cover letter?'], ['b', 'Sure! Dear hiring manager, I am a hard worker.'], ['u', 'Add a phone number.']], {w: 512, h: 330, tall: 330})),
    results: mkScr(chatPage('google.com/search', [['b', 'share/robot-chat: resume'], ['b', 'share/robot-chat: my cover letter'], ['b', 'share/robot-chat: my diary']], {w: 512, h: 330, tall: 330, head: '#4a86e8'})),
    breakup: tmat(chatPage('ROBOT CHAT', [['u', 'He left me. After six years.'], ['b', 'I am so sorry. Want to talk?'], ['u', 'He took the dog, too.'], ['b', 'That is awful.'], ['u', 'I just miss him.'], ['b', 'Here is a very sad poem.']], {w: 512, h: 330, tall: 330, head: '#a85a8a'}), 0.55),
    speech: mkScr(chatPage('ROBOT CHAT', [['u', 'Help me fire Dave. Nicely.'], ['b', 'Dave, the company is... restructuring you.'], ['u', 'Practice on me.']], {w: 512, h: 330, tall: 330, head: '#7a4fc2'})),
    plan: mkScr(chatPage('ROBOT CHAT', [['u', 'Plan our secret product launch.'], ['b', 'Step one: tell nobody.']], {w: 512, h: 330, tall: 330, head: '#d96a4a'})),
  };
  const lapScreen = plane(0.58, 0.37, scrs.blank, 0, 0.21, 0.02, scr);
  // the SEARCH bar: a 3D board that pops onto the laptop screen
  const searchBar = new THREE.Group(); searchBar.position.set(0, 0.2, 0.05); scr.add(searchBar); searchBar.visible = false;
  e.add(e.tbox(0.46, 0.09, 0.03, 1), T('#ffffff', {emissive: '#ffffff', emissiveIntensity: 0.4}), 0, 0, 0, searchBar);
  e.add(new THREE.PlaneGeometry(0.4, 0.07), e.toon({map: P.tex(P.sign('SEARCH', {w: 512, h: 96, bg: '#ffffff', fg: '#2a4aa8', border: '', aged: false}))}), 0, 0, 0.017, searchBar, false);
  // tall breakup scroll texture (used with offset)
  const scrollC = chatPage('ROBOT CHAT', Array.from({length: 18}, (_, i) => [i % 2 ? 'b' : 'u', ['He left me.', 'I am so sorry.', 'I cried all night.', 'Here is a hug.', 'Why me?', 'You deserve better.'][i % 6]] as [string, string]), {w: 512, h: 330, tall: 1600, head: '#a85a8a'});
  const scrollTex = P.tex(scrollC, 1, 330 / 1600); scrollTex.repeat.set(1, 330 / 1600);
  const scrollMat = e.toon({map: scrollTex, side: THREE.DoubleSide, emissive: '#ffffff', emissiveMap: scrollTex, emissiveIntensity: 0.55});
  const mats = {...scrs, scroll: scrollMat};

  // ---- the chatbot screen with SHARE and the tiny checkbox (built twice: office + street kiosk) ----
  const bot = (pos: V3, ry: number, bg = true) => {
    const g = new THREE.Group(); g.position.set(...pos); g.rotation.y = ry; S.add(g);
    e.add(e.tbox(2.0, 1.4, 0.12, 1), M.trimDark, 0, 0, 0, g);
    plane(1.84, 1.24, tmat(chatPage('ROBOT CHAT', [['u', 'Why do cats knock things off tables?'], ['b', 'Gravity needs a test subject. Cats volunteer.'], ['u', 'Ha! Hilarious.']], {w: 512, h: 340, tall: 340, head: '#2f8f83'}), 0.5), 0, 0, 0.065, g);
    e.add(new THREE.CylinderGeometry(0.06, 0.08, 0.8, 8), M.dark, 0, -1.1, -0.04, g); e.add(e.tbox(0.9, 0.06, 0.6, 1), M.dark, 0, -1.5, 0, g);
    const share = new THREE.Group(); share.position.set(0.2, -0.26, 0.1); g.add(share);
    const shareMat = T('#2fb5a0', {emissive: '#2fb5a0', emissiveIntensity: 0.25});
    e.add(e.tbox(0.84, 0.24, 0.1, 1), shareMat, 0, 0, 0, share);
    e.add(new THREE.PlaneGeometry(0.76, 0.18), e.toon({map: P.tex(P.sign('SHARE', {w: 512, h: 128, bg: '#2fb5a0', fg: '#ffffff', border: '', aged: false, font: 'Lilita One'})), emissive: '#2fb5a0', emissiveIntensity: 0.2}), 0, 0, 0.052, share, false);
    const box = new THREE.Group(); box.position.set(-0.6, -0.56, 0.08); g.add(box);
    e.add(e.tbox(0.15, 0.15, 0.04, 1), T('#fffdf4'), 0, 0, 0, box); e.add(new THREE.BoxGeometry(0.17, 0.17, 0.03), M.dark, 0, 0, -0.02, box, false);
    const tick = new THREE.Group(); tick.position.set(0, 0, 0.04); box.add(tick); tick.visible = false;
    const t1 = e.add(new THREE.BoxGeometry(0.07, 0.025, 0.02), T('#1f5f8f'), -0.03, -0.02, 0, tick, false); t1.rotation.z = -0.8;
    const t2 = e.add(new THREE.BoxGeometry(0.13, 0.025, 0.02), T('#1f5f8f'), 0.025, 0.01, 0, tick, false); t2.rotation.z = 0.9; void t2;
    const label = signBoard(g, 'MAKE DISCOVERABLE', 0.24, -0.56, 0.08, 1.0, 0.13, {bg: '#fffdf4', fg: '#2a2030', border: '#2a2030'});
    // the door on the screen (the owners unlock it themselves)
    const doorPivot = new THREE.Group(); doorPivot.position.set(1.08, -0.35, 0.1); g.add(doorPivot);
    e.add(e.tbox(0.5, 0.95, 0.06, 1), T('#8a5a3a'), 0.25, 0, 0, doorPivot); e.add(new THREE.SphereGeometry(0.035, 8, 6), T('#f0c03a'), 0.4, -0.05, 0.05, doorPivot, false);
    e.add(new THREE.PlaneGeometry(0.4, 0.4), e.toon({map: P.tex(P.sign('LOCKED', {w: 384, h: 384, bg: '#8a5a3a', fg: '#fff3d0', border: '', aged: false}))}), 0.25, 0.2, 0.034, doorPivot, false);
    const spill = e.add(new THREE.PlaneGeometry(0.46, 0.9), new THREE.MeshBasicMaterial({color: '#fff2c0'}), 1.33, -0.35, 0.07, g, false);
    e.add(e.tbox(0.58, 1.05, 0.04, 1), M.trimDark, 1.33, -0.35, 0.04, g, false).position.z = 0.03;
    void bg; void spill;
    return {g, share, shareMat, box, tick, label, doorPivot};
  };
  const botO = bot(BOT_O, 0.28), botS = bot(BOT_S, -0.35);

  // ---- flying / story pages ----
  const pageMats = [chatPage('CHAT', [['u', 'my resume?'], ['b', 'Here you go.']], {w: 320, h: 420, tall: 420}), chatPage('CHAT', [['u', 'help me quit'], ['b', 'Be brave.']], {w: 320, h: 420, tall: 420, head: '#a85a8a'}),
    chatPage('CHAT', [['u', 'my tax code'], ['b', 'Oops.']], {w: 320, h: 420, tall: 420, head: '#d96a4a'}), chatPage('CHAT', [['u', 'dear diary'], ['b', 'Hi.']], {w: 320, h: 420, tall: 420, head: '#7a4fc2'})].map((c) => tmat(c));
  const pages: THREE.Mesh[] = []; for (let i = 0; i < 40; i++) { const m = e.add(new THREE.PlaneGeometry(0.36, 0.48), pageMats[i % 4], 0, -60, 0, S, false); pages.push(m); }
  const mkSheet = (c: HTMLCanvasElement, w: number, h: number) => { const m = e.add(new THREE.PlaneGeometry(w, h), tmat(c), 0, -60, 0, S, false); return m; };
  const letter = mkSheet(paper(['Dear hiring manager,', 'I work very hard.', 'Call me: 555-0134'], {title: 'COVER LETTER', circle: [256, 332, 190, 36]}), 0.7, 0.93);
  const secret = mkSheet(paper(['Product plan:', 'make it round.', 'Tell no one.'], {title: 'PLAN X', stamp: 'SECRET'}), 0.7, 0.93);
  const complaint = mkSheet(paper(['Dear boss:', 'my thumb is tired.'], {title: 'COMPLAINT', big: false, stamp: 'FILED'}), 0.3, 0.4);
  const news = new THREE.Group(); S.add(news); news.visible = false;
  e.add(e.tbox(1.0, 0.7, 0.03, 1), T('#e8e2d0'), 0, 0, 0, news);
  e.add(new THREE.PlaneGeometry(0.94, 0.64), tmat(banner([['THE DAILY', '#1b1822', 48], ['CHATS LEAKED!', '#1b1822', 120], ['YOUR DIARY IS NEWS', '#2a4aa8', 52]], '#f1ead6', 768, 520)), 0, 0, 0.02, news, false);
  const tearBubble = mkSheet(chatPage('', [['u', 'He left me. :(']], {w: 320, h: 160, tall: 160, head: '#a85a8a'}), 0.6, 0.3);
  // ---- coffee spit, mug, question marks, hand + pan ----
  const brown = T('#7a4a2a');
  const drops: THREE.Mesh[] = []; for (let i = 0; i < 14; i++) drops.push(e.add(new THREE.SphereGeometry(0.045, 8, 6), brown, 0, -60, 0, S, false));
  const mug = new THREE.Group(); S.add(mug); mug.visible = false;
  e.add(new THREE.CylinderGeometry(0.1, 0.09, 0.2, 14), T('#fbf8f0'), 0, 0, 0, mug); e.add(new THREE.TorusGeometry(0.06, 0.018, 6, 10), T('#fbf8f0'), 0.11, 0, 0, mug, false);
  const shards: THREE.Mesh[] = []; for (let i = 0; i < 6; i++) shards.push(e.add(new THREE.BoxGeometry(0.07, 0.05, 0.015), T('#fbf8f0'), 0, -60, 0, S, false));
  const qmark = () => {
    const q = new THREE.Group(); S.add(q); q.visible = false; const m = T('#2a4aa8');
    const arc = e.add(new THREE.TorusGeometry(0.1, 0.03, 8, 14, Math.PI * 1.35), m, 0, 0.12, 0, q, false); arc.rotation.z = -0.25;
    e.add(new THREE.CylinderGeometry(0.03, 0.03, 0.09, 8), m, 0.02, -0.0, 0, q, false); e.add(new THREE.SphereGeometry(0.04, 8, 6), m, 0.02, -0.12, 0, q, false); return q;
  };
  const qmarks = [qmark(), qmark(), qmark()];
  const pan = new THREE.Group(); S.add(pan); pan.visible = false;
  e.add(new THREE.CylinderGeometry(0.34, 0.3, 0.07, 22), T('#3a3a44'), 0, 0, 0, pan); e.add(new THREE.BoxGeometry(0.55, 0.06, 0.08), T('#5a4a3a'), 0.55, 0.0, 0, pan, false);
  const panGlowMat = T('#ffb04a', {emissive: '#ffb04a', emissiveIntensity: 0.9});
  e.add(new THREE.CylinderGeometry(0.24, 0.24, 0.02, 20), panGlowMat, 0, 0.045, 0, pan, false);
  e.add(new THREE.PlaneGeometry(0.4, 0.12), e.toon({map: P.tex(P.sign('SHARE', {w: 512, h: 150, bg: '#ffb04a', fg: '#ffffff', border: '', aged: false})), emissive: '#ffb04a', emissiveIntensity: 0.3}), 0, 0.06, 0, pan, false).rotation.x = -Math.PI / 2;
  const glove = new THREE.Group(); S.add(glove); glove.visible = false;
  e.add(new THREE.SphereGeometry(0.2, 14, 10), T('#ffffff'), 0, 0, 0, glove); e.add(new THREE.CylinderGeometry(0.11, 0.13, 0.7, 12), T('#ffffff'), 0, 0.45, 0, glove);
  for (let i = 0; i < 3; i++) e.add(new THREE.SphereGeometry(0.07, 8, 6), T('#ffffff'), -0.12 + i * 0.12, -0.17, 0.05, glove, false);
  const steam: THREE.Mesh[] = []; const steamM = new THREE.MeshToonMaterial({gradientMap: e.grad, color: '#f6efe8', transparent: true, opacity: 0.8});
  for (let i = 0; i < 6; i++) steam.push(e.add(new THREE.SphereGeometry(0.1, 8, 6), steamM.clone(), 0, -60, 0, S, false));
  // phone books (big, held by two coworkers), tick stamp, "thumb" sparkle
  const mkBook = (col: string) => { const b = new THREE.Group(); S.add(b); b.visible = false; e.add(e.tbox(0.5, 0.62, 0.26, 1), T(col), 0, 0, 0, b);
    e.add(new THREE.PlaneGeometry(0.4, 0.2), e.toon({map: P.tex(P.sign('PHONE BOOK', {w: 512, h: 256, bg: '#f4d44a', fg: '#1b1822', border: '#1b1822', aged: false}))}), 0, 0.12, 0.135, b, false); return b; };
  const books = [mkBook('#c84a4a'), mkBook('#2f6fd8')];
  const tickStamp = new THREE.Group(); S.add(tickStamp); tickStamp.visible = false;
  { const m = T('#1f5f8f'); const a = e.add(new THREE.BoxGeometry(0.5, 0.14, 0.06), m, -0.28, -0.12, 0, tickStamp, false); a.rotation.z = -0.8; const b = e.add(new THREE.BoxGeometry(1.1, 0.14, 0.06), m, 0.18, 0.04, 0, tickStamp, false); b.rotation.z = 0.9; }
  const tape = e.add(new THREE.BoxGeometry(0.18, 0.06, 0.01), T('#f4e8a8', {transparent: true, opacity: 0.85}), 0, -60, 0, S, false);
  // the red ring: the ONE trick-object marker (drawn by story.ts)
  const ring = e.add(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({color: ACCENT, side: THREE.DoubleSide}), 0, 0, 0, S, false); ring.visible = false; ring.userData.ndSkip = true;

  // ======================= STREET (night) =======================
  const X = ST[0];
  e.add(e.tbox(60, 0.16, 3.4, 2), M.walk, X, 0.07, 0, S, false); e.add(new THREE.PlaneGeometry(60, 14), M.road, X, 0, 8.6, S, false).rotation.x = -Math.PI / 2;
  e.add(e.tbox(60, 0.2, 0.2, 1), T('#9a9288'), X, 0.1, 1.72, S, false);
  e.add(new THREE.PlaneGeometry(60, 0.14), T('#f2d36b'), X, 0.01, 8.2, S, false).rotation.x = -Math.PI / 2;
  const winGlass: THREE.Mesh[] = []; const litMat = T('#ffd79a', {emissive: '#e0902a', emissiveIntensity: 0.7}), darkMat = T('#34406a');
  const winSpots: V3[] = [];
  const brickFor = [M.brick, M.brick2, M.brick3, M.brick2, M.brick, M.brick3];
  WINX.forEach((wx, i) => {
    const hx = X + wx, g = new THREE.Group(); g.position.set(hx, 0, -1.7); S.add(g); const h = 5.6 + (i % 3) * 0.7;
    e.add(e.tbox(3.1, h, 0.6, 2), brickFor[i], 0, h / 2, 0, g);
    e.add(e.tbox(3.2, 0.2, 0.8, 1), M.trim, 0, h + 0.1, 0.1, g); e.add(e.tbox(3.0, 0.5, 0.7, 1), T('#4a3a50'), 0, h + 0.45, 0.05, g);
    for (const wy of [1.55, 3.55]) {
      const wxs = i === 3 ? [0.0] : [-0.8, 0.8];
      for (const dx of wxs) {
        e.add(e.tbox(0.95, 1.4, 0.12, 1), M.trim, dx, wy, 0.34, g); const pane = e.add(new THREE.PlaneGeometry(0.75, 1.2), darkMat.clone(), dx, wy, 0.405, g, false); winGlass.push(pane);
        e.add(new THREE.BoxGeometry(0.05, 1.2, 0.03), M.trim, dx, wy, 0.42, g, false); e.add(new THREE.BoxGeometry(0.75, 0.05, 0.03), M.trim, dx, wy, 0.42, g, false);
        e.add(e.tbox(1.1, 0.08, 0.3, 1), M.trim, dx, wy - 0.72, 0.42, g); winSpots.push([hx + dx, wy, -1.7 + 0.45]);
      }
    }
    if (i !== 3) { e.add(e.tbox(0.9, 1.9, 0.1, 1), T(['#3a5a8a', '#8a3a3a', '#3a7a5a', '#6a4a8a', '#8a6a3a'][i % 5]), 0.0, 0.95, 0.34, g); e.add(new THREE.SphereGeometry(0.05, 8, 6), T('#f0c03a'), 0.3, 0.95, 0.42, g, false); }
    for (let k = 0; k < 3; k++) e.add(e.tbox(0.3, 0.3, 0.3, 1), T('#6a5a4a'), -1.3 + k * 0.1, 0.15 + k * 0.3, 0.55, g, false);
  });
  // the bakery (house 0): awning + a lit shelf window with cake stands (chat pages on them)
  const bk = new THREE.Group(); bk.position.set(X + WINX[0], 0, -1.7); S.add(bk);
  const awn = e.add(new THREE.PlaneGeometry(3.0, 1.0), e.toon({map: P.tex(P.awning('#d9486a', '#f4ead2')), side: THREE.DoubleSide}), 0, 2.55, 0.9, bk, false); awn.rotation.x = -0.55;
  signBoard(bk, 'BAKERY', 0, 3.1, 0.62, 1.6, 0.4, {bg: '#f4d6a8', fg: '#8a3a2a'});
  e.add(e.tbox(2.4, 1.4, 0.1, 1), T('#ffe2a0', {emissive: '#e8a040', emissiveIntensity: 0.6}), 0, 1.35, 0.4, bk, false);
  const cakes: THREE.Mesh[] = [];
  for (let sh = 0; sh < 2; sh++) { e.add(e.tbox(2.3, 0.05, 0.4, 1), M.wood, 0, 0.95 + sh * 0.6, 0.62, bk, false);
    for (let k = 0; k < 4; k++) { const x = -0.85 + k * 0.57; e.add(new THREE.CylinderGeometry(0.2, 0.2, 0.025, 14), T('#f4ece0'), x, 1.0 + sh * 0.6, 0.64, bk, false); e.add(new THREE.CylinderGeometry(0.03, 0.05, 0.1, 8), T('#f4ece0'), x, 0.97 + sh * 0.6, 0.64, bk, false);
      const pg = e.add(new THREE.PlaneGeometry(0.28, 0.37), pageMats[(k + sh) % 4], x, 1.23 + sh * 0.6, 0.66, bk, false); pg.rotation.z = 0.06 * (k % 2 ? 1 : -1); cakes.push(pg); } }
  e.add(new THREE.PlaneGeometry(2.3, 1.3), new THREE.MeshBasicMaterial({color: '#cfe8ff', transparent: true, opacity: 0.18, depthWrite: false}), 0, 1.35, 0.78, bk, false).userData.ndSkip = true;
  // billboard on the house 4 roof (the sharer sees her own chat)
  const bb = new THREE.Group(); bb.position.set(X + WINX[4], 7.6, -1.2); S.add(bb);
  e.add(e.tbox(3.2, 2.2, 0.16, 1), M.trimDark, 0, 0, 0, bb); plane(3.0, 2.0, tmat(chatPage('MY ROBOT CHAT', [['u', 'Dear robot, my secret is...'], ['b', 'Go on.'], ['u', 'I cried at a cat video.']], {w: 600, h: 400, tall: 400, head: '#a85a8a'}), 0.4), 0, 0, 0.09, bb);
  for (const x of [-1.2, 1.2]) e.add(new THREE.CylinderGeometry(0.06, 0.06, 1.6, 6), M.metal, x, -1.7, -0.1, bb, false);
  // lampposts with warm glow + moths
  const lampMat = T('#fff2c8', {emissive: '#ffd27a', emissiveIntensity: 1}); const LAMPX = [-6.4, -0.8, 5.2, 10]; const moths: THREE.Mesh[] = [];
  const glowM = new THREE.MeshBasicMaterial({color: '#ffe2a0', transparent: true, opacity: 0.2, depthWrite: false});
  LAMPX.forEach((lx) => { const g = new THREE.Group(); g.position.set(X + lx, 0, 1.2); S.add(g);
    e.add(new THREE.CylinderGeometry(0.06, 0.1, 3.6, 8), M.dark, 0, 1.8, 0, g); e.add(new THREE.SphereGeometry(0.24, 12, 8), lampMat, 0, 3.75, 0, g, false); e.add(new THREE.ConeGeometry(0.34, 0.2, 10), M.dark, 0, 4.0, 0, g, false);
    const halo = e.add(new THREE.SphereGeometry(0.9, 12, 8), glowM, 0, 3.75, 0, g, false); halo.userData.ndSkip = true;
    for (let k = 0; k < 3; k++) moths.push(e.add(new THREE.SphereGeometry(0.035, 6, 5), T('#e8dcc0'), X + lx, 3.75, 1.2, S, false)); });
  // mailboxes on posts (MAIL) with flags
  const flags: THREE.Mesh[] = [];
  MAILX.forEach((mx) => { const g = new THREE.Group(); g.position.set(X + mx, 0, 0.9); S.add(g);
    e.add(new THREE.CylinderGeometry(0.05, 0.06, 1.1, 8), M.pole, 0, 0.55, 0, g); e.add(e.tbox(0.7, 0.4, 0.5, 1), T('#2f5fb0'), 0, 1.3, 0, g);
    e.add(new THREE.CylinderGeometry(0.25, 0.25, 0.5, 12, 1, false, 0, Math.PI), T('#2f5fb0'), 0, 1.5, 0, g).rotation.set(Math.PI / 2, 0, Math.PI / 2);
    e.add(new THREE.PlaneGeometry(0.5, 0.2), e.toon({map: P.tex(P.sign('MAIL', {w: 512, h: 200, bg: '#f4f0e0', fg: '#2f5fb0', border: '#1b1822', aged: false}))}), 0, 1.3, 0.255, g, false);
    const pv = new THREE.Group(); pv.position.set(0.36, 1.35, 0); g.add(pv); const fl = e.add(new THREE.BoxGeometry(0.05, 0.28, 0.03), T('#f0a030'), 0, 0.12, 0, pv, false); flags.push(fl); fl.userData.pv = pv; });
  // the corner shop's neighbour across the road + far row (depth), the moon
  for (let i = 0; i < 9; i++) { const h = 4 + (i % 4) * 1.4, g = new THREE.Group(); g.position.set(X - 18 + i * 4.6, 0, 16); S.add(g); e.add(e.tbox(4.2, h, 2, 2), [M.brick, M.brick2, M.brick3][i % 3], 0, h / 2, 0, g, false);
    for (let k = 0; k < Math.floor(h / 1.3); k++) for (const dx of [-1.1, 0, 1.1]) e.add(new THREE.PlaneGeometry(0.6, 0.7), (i + k + (dx > 0 ? 1 : 0)) % 3 ? litMat : darkMat, dx, 1.1 + k * 1.3, -1.02, g, false).rotation.y = Math.PI; }
  const moon = e.add(new THREE.SphereGeometry(3, 16, 12), new THREE.MeshBasicMaterial({color: '#fff6d8'}), X - 24, 34, -60, S, false); moon.userData.ndSkip = true;
  // diary pages in the windows (staged by the story) + the taped PRIVATE? diary
  const winPages: THREE.Mesh[] = []; for (let i = 0; i < winSpots.length * 2; i++) winPages.push(e.add(new THREE.PlaneGeometry(0.34, 0.46), pageMats[i % 4], 0, -60, 0, S, false));
  const diary = new THREE.Group(); S.add(diary); diary.visible = false;
  e.add(e.tbox(0.62, 0.8, 0.04, 1), T('#7a4fc2'), 0, 0, 0, diary); e.add(new THREE.PlaneGeometry(0.54, 0.7), e.toon({map: P.tex(P.sign('PRIVATE?', {w: 400, h: 520, bg: '#f4ecff', fg: '#4a2a7a', border: '#4a2a7a', aged: false, sub: 'DIARY'}))}), 0, 0, 0.025, diary, false);
  // giant search bar (the finale), beams, glow
  const giant = new THREE.Group(); giant.position.set(X, 8.6, -0.6); S.add(giant); giant.visible = false;
  const gMat = T('#ffffff', {emissive: '#ffffff', emissiveIntensity: 0.8});
  e.add(e.tbox(7.2, 1.3, 0.3, 1), gMat, 0, 0, 0, giant); for (const s of [-1, 1]) e.add(new THREE.CylinderGeometry(0.65, 0.65, 0.3, 20), gMat, s * 3.6, 0, 0, giant).rotation.x = Math.PI / 2;
  e.add(new THREE.PlaneGeometry(5.4, 0.9), e.toon({map: P.tex(P.sign('SEARCH', {w: 1024, h: 170, bg: '#ffffff', fg: '#2a4aa8', border: '', aged: false}))}), -0.5, 0, 0.17, giant, false);
  const mg = new THREE.Group(); mg.position.set(3.0, 0, 0.18); giant.add(mg); e.add(new THREE.TorusGeometry(0.28, 0.07, 8, 20), T('#2a4aa8'), -0.06, 0.06, 0, mg, false); e.add(new THREE.BoxGeometry(0.34, 0.09, 0.07), T('#2a4aa8'), 0.28, -0.3, 0, mg, false).rotation.z = 0.8;
  const beamM = new THREE.MeshBasicMaterial({color: '#fff2c8', transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide});
  const beams: THREE.Mesh[] = [];
  for (let i = 0; i < 6; i++) { const b = e.add(new THREE.ConeGeometry(1.2, 8.5, 14, 1, true), beamM.clone(), X + WINX[i], 4.4, -0.2, S, false); b.userData.ndSkip = true; b.visible = false; beams.push(b); }
  signBoard(S, 'TOTALLY PRIVATE', X + 8.7, 0.9, 1.4, 1.5, 0.32, {bg: '#f4ecff', fg: '#4a2a7a'});
  return {slats, flick, clockMin, clockHour, clockSec, bubbles, hook, lap, lapScreen, mats, searchBar, scrollTex, botO, botS, pages, letter, secret, complaint, news, tearBubble, drops,
    mug, shards, qmarks, pan, panGlowMat, glove, steam, books, tickStamp, tape, ring, winGlass, litMat, darkMat, winSpots, winPages, diary, giant, beams, flags, moths, moon, cakes, awn, LAMPX, glowM};
}
export type World = ReturnType<typeof buildWorld>;
