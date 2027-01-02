// World for "pantherdrive": a Panther tank's final drive and the mechanic who found the weak tooth.
// Five sets stand far apart in one scene: the muddy repair yard (FIELD), the cramped space under the hull (UNDER),
// the open grassland front (FRONT), the inked cutaway of the final drive (XR) and the coat-hook analogy (HK).
import * as THREE from 'three';
import {ToonEngine} from '../../toon/engine';
import * as P from '../../toon/paint';
import {V3} from '../../toon/motion';

export const FIELD: V3 = [0, 0, 0];
export const UNDER: V3 = [-70, 0, -40];
export const FRONT: V3 = [70, 0, -30];
export const XR: V3 = [140, 0, 80];
export const HK: V3 = [-120, 0, 50];
/** Errata's accent red: ONLY the hand-drawn ring on the trick object (the sheared tooth) uses it */
export const ACCENT = '#FF2A2A';

/** the cutaway: big gear in the middle, a track sprocket on each side (all axes along z) */
export const GEAR_C: V3 = [XR[0], 3.4, XR[2]];
export const GEAR_R = 1.5, GEAR_TEETH = 18, SPR_DX = 3.3;
/** muzzle of a Panther in its own frame (x forward), turret top, hull deck */
export const MUZZLE_X = 4.9, TURRET_TOP = 2.3, DECK = 1.4;

export type TankParts = {g: THREE.Group; wheels: THREE.Object3D[]; turret: THREE.Group; puffAt: THREE.Object3D};
export type GearParts = {g: THREE.Group; teeth: THREE.Group[]};
export type World = {
  tankP1: TankParts; dead: TankParts[]; limp: TankParts[]; row: TankParts[]; t34: TankParts[]; dTank: TankParts; d2Tank: TankParts; frontBg: TankParts[];
  hookTag: THREE.Group; crows: THREE.Group[]; smoke: THREE.Mesh[]; steam: THREE.Mesh[][]; fieldLantern: THREE.Group; fieldGlow: THREE.Mesh;
  held: THREE.Group; heldGlow: THREE.Mesh; tally: THREE.Mesh[]; boardGlow: THREE.Mesh;
  train: THREE.Group; crates: THREE.Group[]; flag: THREE.Mesh;
  // underhull
  cover: THREE.Group; bolts: THREE.Mesh[]; drips: THREE.Mesh[]; underLantern: THREE.Group; underGlow: THREE.Mesh; brokenGear: GearParts; brokenHeld: THREE.Group;
  wedge: THREE.Group; oilSleeve: THREE.Mesh;
  // front
  dust: THREE.Mesh[]; tufts: THREE.Mesh[]; signFront: THREE.Group;
  // cutaway
  gear: GearParts; sprL: GearParts; sprR: GearParts; gearMat: THREE.MeshToonMaterial; beltL: THREE.Mesh[]; beltR: THREE.Mesh[]; arrows: THREE.Mesh[];
  flyTooth: THREE.Group; sparks: THREE.Mesh[]; ring: THREE.Mesh; crackLine: THREE.Mesh; xrGlow: THREE.Mesh;
  // analogy
  hookArm: THREE.Group; pack: THREE.Group; bricks: THREE.Mesh[]; squeak: THREE.Mesh[];
};

type TFn = (c: string, extra?: THREE.MeshToonMaterialParameters) => THREE.MeshToonMaterial;

// ---------- painted textures ----------
const mudTex = (seed: number, base: string, dark: string, light: string) => {
  const [c, g] = P.canvas(512, 512), r = P.rng(seed);
  g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 160; i++) { g.fillStyle = r() > 0.5 ? dark : light; g.globalAlpha = 0.18 + r() * 0.2; g.beginPath(); g.ellipse(r() * 512, r() * 512, 6 + r() * 40, 3 + r() * 16, r() * 3, 0, 7); g.fill(); }
  g.globalAlpha = 0.5; g.strokeStyle = dark; g.lineWidth = 6;
  for (let k = 0; k < 2; k++) { g.beginPath(); g.moveTo(0, 150 + k * 190); g.bezierCurveTo(170, 120 + k * 190, 340, 200 + k * 190, 512, 160 + k * 190); g.stroke(); }
  g.globalAlpha = 1; return c;
};
const grassTex = (seed: number) => {
  const [c, g] = P.canvas(512, 512), r = P.rng(seed);
  g.fillStyle = '#86ad4f'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 700; i++) { g.strokeStyle = `hsl(${85 + r() * 30},45%,${34 + r() * 22}%)`; g.lineWidth = 2; const x = r() * 512, y = r() * 512; g.beginPath(); g.moveTo(x, y); g.lineTo(x + r() * 8 - 4, y - 8 - r() * 10); g.stroke(); }
  return c;
};
const canvasTex = (t: string, o: Parameters<typeof P.sign>[1]) => P.tex(P.sign(t, o));

/** a soft additive-looking glow billboard (a big warm halo around a lamp); the story points it at the camera */
function glowSprite(e: ToonEngine, parent: THREE.Object3D, col: string, size: number, alpha = 0.85) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({map: P.tex(P.radial(col, alpha)), transparent: true, depthWrite: false, fog: false}));
  m.scale.setScalar(size); m.userData.ndSkip = true; m.renderOrder = 6; parent.add(m); void e; return m;
}

/** a gear in 3D: disc, hub and teeth. Each tooth hangs on a pivot at its root, so it can bend, snap or vanish. Axis along z. */
export function gear3D(e: ToonEngine, mat: THREE.Material, dark: THREE.Material, teeth: number, R: number, depth: number, phase = 0): GearParts {
  const g = new THREE.Group(), ts: THREE.Group[] = [], th = R * 0.2, tw = (2 * Math.PI * R / teeth) * 0.46;
  e.add(new THREE.CylinderGeometry(R, R, depth, 40), mat, 0, 0, 0, g).rotation.x = Math.PI / 2;
  e.add(new THREE.CylinderGeometry(R * 0.55, R * 0.55, depth * 1.15, 24), dark, 0, 0, 0, g, false).rotation.x = Math.PI / 2;
  e.add(new THREE.CylinderGeometry(R * 0.2, R * 0.2, depth * 1.4, 12), mat, 0, 0, 0, g, false).rotation.x = Math.PI / 2;
  for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2; e.add(new THREE.CylinderGeometry(R * 0.05, R * 0.05, depth * 1.3, 8), mat, Math.cos(a) * R * 0.38, Math.sin(a) * R * 0.38, 0, g, false).rotation.x = Math.PI / 2; }
  for (let i = 0; i < teeth; i++) {
    const a = phase + (i * Math.PI * 2) / teeth, piv = new THREE.Group();
    piv.position.set(Math.cos(a) * (R - 0.02), Math.sin(a) * (R - 0.02), 0); piv.rotation.z = a; g.add(piv);
    e.add(new THREE.BoxGeometry(th, tw, depth * 0.96), mat, th / 2, 0, 0, piv);
    ts.push(piv);
  }
  return {g, teeth: ts};
}

/** a Panther (or a smaller T-34 when t34): faces +x, soles at y = 0. Wheels are spun by the story. */
function tank(e: ToonEngine, T: TFn, o: {hull: string; camo: string; t34?: boolean; s?: number}): TankParts {
  const g = new THREE.Group(), s = o.s ?? 1, dark = T('#34343a'), hullM = T(o.hull), camoM = T(o.camo), steel = T('#5b5b62');
  const wheels: THREE.Object3D[] = [];
  for (const z of [-1.5, 1.5]) {
    e.add(e.tbox(6.5, 0.62, 0.62, 2), dark, 0, 0.72, z, g);                         // the track band
    e.add(e.tbox(6.5, 0.14, 0.7, 2), steel, 0, 1.04, z, g);                         // mudguard
    for (let i = 0; i < 6; i++) {
      const w = new THREE.Group(); w.position.set(-2.6 + i * 1.04, 0.5, z * 1.12); g.add(w);
      e.add(new THREE.CylinderGeometry(0.44, 0.44, 0.16, 20), T('#4b4b52'), 0, 0, 0, w).rotation.x = Math.PI / 2;
      e.add(new THREE.CylinderGeometry(0.16, 0.16, 0.2, 10), T('#a8a8ae'), 0, 0, 0, w, false).rotation.x = Math.PI / 2;
      e.add(new THREE.BoxGeometry(0.42, 0.07, 0.22), T('#a8a8ae'), 0, 0.3, 0, w, false);
      wheels.push(w);
    }
  }
  e.add(e.tbox(6.3, 0.8, 2.7, 2), hullM, 0, 1.0, 0, g);                             // lower hull
  const glacis = e.add(e.tbox(1.7, 0.16, 2.7, 2), hullM, 3.4, 1.3, 0, g); glacis.rotation.z = -0.5;
  e.add(e.tbox(2.0, 0.22, 2.3, 2), camoM, -2.3, 1.47, 0, g);                        // engine deck
  e.add(e.tbox(0.9, 0.3, 1.6, 2), T('#2b2b30'), -3.1, 1.2, 0, g);                   // exhaust box
  e.add(e.tbox(2.4, 0.07, 0.5, 2), camoM, 0.6, 1.44, 0.9, g, false);                // camo stripes
  e.add(e.tbox(1.6, 0.07, 0.5, 2), camoM, 1.6, 1.44, -0.8, g, false);
  const turret = new THREE.Group(); turret.position.set(o.t34 ? 0.3 : -0.2, DECK, 0); g.add(turret);
  if (o.t34) {
    e.add(new THREE.CylinderGeometry(1.0, 1.15, 0.7, 20), hullM, 0, 0.35, 0, turret);
    e.add(new THREE.SphereGeometry(1.0, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), hullM, 0, 0.7, 0, turret);
    e.add(new THREE.CylinderGeometry(0.08, 0.08, 2.6, 8), dark, 1.9, 0.62, 0, turret).rotation.z = Math.PI / 2;
  } else {
    e.add(e.tbox(2.7, 0.9, 2.1, 2), hullM, 0, 0.45, 0, turret);
    const slope = e.add(e.tbox(0.5, 0.92, 2.0, 2), hullM, 1.45, 0.45, 0, turret); slope.rotation.z = -0.35;
    e.add(e.tbox(1.4, 0.07, 0.6, 2), camoM, -0.2, 0.93, 0.5, turret, false);
    e.add(e.tbox(0.7, 0.07, 1.2, 2), camoM, 0.9, 0.93, -0.3, turret, false);
    e.add(new THREE.CylinderGeometry(0.42, 0.42, 0.7, 14), steel, 1.7, 0.5, 0, turret).rotation.x = Math.PI / 2;   // gun mantlet
    e.add(new THREE.CylinderGeometry(0.095, 0.11, 3.7, 10), dark, 3.4, 0.5, 0, turret).rotation.z = Math.PI / 2;    // the long barrel
    e.add(new THREE.CylinderGeometry(0.17, 0.17, 0.4, 10), dark, 5.05, 0.5, 0, turret).rotation.z = Math.PI / 2;    // muzzle brake
    e.add(new THREE.CylinderGeometry(0.34, 0.38, 0.28, 14), hullM, -0.7, 1.02, 0.5, turret);                        // cupola
    e.add(new THREE.CylinderGeometry(0.28, 0.28, 0.08, 14), dark, -0.7, 1.2, 0.5, turret, false);
  }
  g.scale.setScalar(s);
  const puffAt = new THREE.Object3D(); puffAt.position.set(-1.6, 1.8, 0); g.add(puffAt);
  return {g, wheels, turret, puffAt};
}

export function buildWorld(e: ToonEngine): World {
  const T: TFn = (c, extra = {}) => e.toon({color: c, ...extra});
  const S = e.scene;
  const wood = e.texMat(P.planks(9), 1, 1), woodDark = T('#6b4a2e'), ink = T('#3c3346'), metal = T('#9aa4ad');
  const signBoard = (parent: THREE.Object3D, text: string, x: number, y: number, z: number, w: number, h: number, o: Parameters<typeof P.sign>[1] = {}) => {
    const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g);
    e.add(e.tbox(w + 0.14, h + 0.14, 0.1, 1), ink, 0, 0, 0, g);
    const face = e.add(new THREE.PlaneGeometry(w, h), e.toon({map: canvasTex(text, {w: Math.round((512 * w) / h / 2) * 2 || 512, h: 256, ...o})}), 0, 0, 0.06, g, false);
    face.userData.ndSkip = false; return g;
  };
  const glowMat = T('#fff1c0', {emissive: '#ffd27a', emissiveIntensity: 1.1});
  const lantern = (parent: THREE.Object3D) => {      // a small storm lantern: frame, glass, handle
    const g = new THREE.Group(); parent.add(g);
    e.add(new THREE.CylinderGeometry(0.1, 0.13, 0.05, 10), ink, 0, 0, 0, g, false);
    e.add(new THREE.CylinderGeometry(0.11, 0.11, 0.26, 10), glowMat, 0, 0.16, 0, g, false);
    e.add(new THREE.ConeGeometry(0.14, 0.1, 10), ink, 0, 0.34, 0, g, false);
    const h = e.add(new THREE.TorusGeometry(0.1, 0.012, 6, 14, Math.PI), ink, 0, 0.38, 0, g, false); h.rotation.z = 0;
    return g;
  };

  // =========================================================== FIELD: the muddy repair yard at dusk
  const mud = e.texMat(mudTex(3, '#6a5238', '#3e2e1f', '#8a6c48'), 60, 60);
  const ground = e.add(new THREE.PlaneGeometry(400, 400), mud, 0, 0, 0, S, false); ground.rotation.x = -Math.PI / 2;
  const puddleM = T('#5f7894', {emissive: '#2a3c52', emissiveIntensity: 0.3});
  for (const [x, z, r] of [[-2, 2.6, 0.9], [4.5, 2.2, 1.2], [-7, 0.8, 0.8], [9.5, 3.2, 1.0], [0.5, -6, 1.3]]) { const p = e.add(new THREE.CircleGeometry(r, 18), puddleM, x, 0.012, z, S, false); p.rotation.x = -Math.PI / 2; p.scale.y = 0.6; }
  for (let i = 0; i < 26; i++) { const r = P.rng(i + 5); const b = e.add(new THREE.SphereGeometry(0.1 + r() * 0.1, 7, 5), T('#7d6a55'), -12 + r() * 30, 0.05, -5 + r() * 9, S); b.scale.y = 0.6; }
  // far treeline, low hills and a faded sun-haze backdrop (more world behind the yard)
  for (let i = 0; i < 28; i++) { const r = P.rng(i * 7 + 1); const x = -70 + i * 5.2 + r() * 2, z = -44 - r() * 10; e.add(new THREE.ConeGeometry(2 + r(), 7 + r() * 3, 7), T(i % 3 ? '#3f6a42' : '#2f5638'), x, 3.5, z, S); }
  for (const [x, z, s, c] of [[-40, -70, 40, '#7a8f5a'], [20, -80, 55, '#6f8852'], [70, -70, 38, '#84975f']] as [number, number, number, string][]) { const h = e.add(new THREE.SphereGeometry(s, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), T(c), x, -s * 0.55, z, S, false); h.scale.y = 0.35; }
  e.addClouds(12, 41);
  // stalled Panther P1 (the hook's huge tank) and the dead line
  const tankP1 = tank(e, T, {hull: '#b8a45c', camo: '#6d7a42'}); tankP1.g.position.set(3.2, 0, -3.4); S.add(tankP1.g);
  const dead: TankParts[] = [];
  for (const [x, z, ry, h, c] of [[-13, -14, 0.1, '#b8a45c', '#6d7a42'], [-4, -15, -0.15, '#a99a58', '#5f6b3a'], [6, -14, 0.2, '#b8a45c', '#7a5f3a'], [15, -13, -0.05, '#a99a58', '#6d7a42']] as [number, number, number, string, string][]) {
    const t = tank(e, T, {hull: h, camo: c}); t.g.position.set(x, 0, z); t.g.rotation.y = ry; S.add(t.g); dead.push(t);
  }
  const limp = [0, 1].map((i) => { const t = tank(e, T, {hull: i ? '#a99a58' : '#b8a45c', camo: i ? '#5f6b3a' : '#6d7a42'}); t.g.visible = false; S.add(t.g); return t; });
  const steamM = new THREE.MeshToonMaterial({gradientMap: e.grad, color: '#f2eee8', transparent: true, opacity: 0.8});
  const steam = limp.map(() => Array.from({length: 6}, () => e.add(new THREE.SphereGeometry(0.3, 10, 8), steamM.clone(), 0, -50, 0, S, false)));
  const row = [0, 1, 2, 3, 4].map((i) => { const t = tank(e, T, {hull: ['#b8a45c', '#a99a58', '#b8a45c', '#a99a58', '#b8a45c'][i], camo: '#6d7a42'}); t.g.visible = false; S.add(t.g); return t; });
  const t34 = [0, 1, 2, 3].map((i) => { const t = tank(e, T, {hull: '#5e7d45', camo: '#4a6637', t34: true, s: 0.78}); t.g.visible = false; S.add(t.g); void i; return t; });
  // tarp tent with the REPAIR YARD sign, workbench and tools
  const tent = new THREE.Group(); tent.position.set(-5.6, 0, -2.6); S.add(tent);
  const tarp = e.toon({color: '#c9b27a', side: THREE.DoubleSide});
  for (const sgn of [-1, 1]) { const t = e.add(new THREE.PlaneGeometry(5.2, 2.7), tarp, 0, 1.95, sgn * 1.0, tent); t.rotation.x = -sgn * 0.85; }
  for (const [x, z] of [[-2.5, -2], [2.5, -2], [-2.5, 2], [2.5, 2]]) e.add(new THREE.CylinderGeometry(0.06, 0.07, 1.1, 8), woodDark, x, 0.55, z, tent);
  for (const x of [-2.5, 2.5]) e.add(new THREE.CylinderGeometry(0.06, 0.07, 2.6, 8), woodDark, x, 1.3, 0, tent);
  e.add(new THREE.CylinderGeometry(0.06, 0.06, 5.4, 8), woodDark, 0, 2.6, 0, tent).rotation.z = Math.PI / 2;
  signBoard(tent, 'REPAIR YARD', 0, 3.25, 1.7, 3.0, 0.62, {bg: '#f2e2b0', fg: '#3a2a20', border: '#3a2a20'});
  e.add(e.tbox(2.2, 0.1, 0.8, 1), wood, -0.3, 0.95, -1.2, tent); for (const x of [-1.3, 0.7]) e.add(e.tbox(0.08, 0.95, 0.08, 1), woodDark, x, 0.47, -1.2, tent);
  for (let i = 0; i < 4; i++) e.add(new THREE.CylinderGeometry(0.025, 0.025, 0.5, 6), metal, -1.2 + i * 0.4, 1.03, -1.2 + (i % 2) * 0.2, tent, false).rotation.z = 1.2 + i * 0.3;
  // oil drums, crates, a fire drum with smoke
  const drumCols = ['#a8432b', '#3f6fa8', '#5e8a4a', '#a8432b', '#c9a23a'];
  for (let i = 0; i < 7; i++) { const x = -3.6 + (i % 4) * 0.74 + (i > 3 ? 0.35 : 0), z = -0.2 - Math.floor(i / 4) * 0.8; const d = e.add(new THREE.CylinderGeometry(0.34, 0.34, 0.95, 14), T(drumCols[i % 5]), x, 0.475, z, S); e.add(new THREE.TorusGeometry(0.34, 0.025, 6, 16), T('#2b2630'), x, 0.5, z, S, false).rotation.x = Math.PI / 2; void d; }
  for (const [x, z, s] of [[-1.3, -1.6, 0.8], [-0.5, -1.7, 0.6], [1.0, 2.4, 0.7], [-8.4, 1.4, 0.9], [-7.4, 1.6, 0.6], [12.6, 1.2, 0.8]] as [number, number, number][]) e.add(e.tbox(s, s, s, 1), wood, x, s / 2, z, S);
  const fire = e.add(new THREE.CylinderGeometry(0.34, 0.34, 0.95, 14), T('#4a4a52'), -2.8, 0.475, -1.7, S); void fire;
  e.add(new THREE.SphereGeometry(0.2, 10, 8), T('#ffb45a', {emissive: '#ff8a1a', emissiveIntensity: 1}), -2.8, 1.0, -1.7, S, false);
  const smokeMat = new THREE.MeshToonMaterial({gradientMap: e.grad, color: '#cfc8c0', transparent: true, opacity: 0.7});
  const smoke: THREE.Mesh[] = []; for (let i = 0; i < 8; i++) smoke.push(e.add(new THREE.SphereGeometry(0.3, 12, 10), smokeMat.clone(), -2.8, -50, -1.7, S, false));
  // lantern post with a hanging lantern, and the chalk board: SEVEN DEAD
  e.add(new THREE.CylinderGeometry(0.08, 0.1, 3.2, 8), woodDark, -1.5, 1.6, 1.0, S); e.add(e.tbox(1.2, 0.09, 0.09, 1), woodDark, -1.0, 3.15, 1.0, S);
  const fieldLantern = new THREE.Group(); fieldLantern.position.set(-0.55, 3.1, 1.0); S.add(fieldLantern);
  e.add(new THREE.CylinderGeometry(0.01, 0.01, 0.4, 5), ink, 0, -0.2, 0, fieldLantern, false);
  const fl = lantern(fieldLantern); fl.position.y = -0.85;
  const fieldGlow = glowSprite(e, S, '255,214,130', 2.6, 0.75);
  const board = new THREE.Group(); board.position.set(-3.6, 0, 0.9); S.add(board);
  for (const x of [-0.8, 0.8]) e.add(new THREE.CylinderGeometry(0.05, 0.06, 1.7, 8), woodDark, x, 0.85, -0.1, board);
  e.add(e.tbox(1.9, 1.15, 0.1, 1), T('#2f4a3a'), 0, 1.25, 0, board);
  e.add(new THREE.PlaneGeometry(1.7, 0.42), e.toon({map: canvasTex('SEVEN DEAD', {w: 768, h: 192, bg: '#2f4a3a', fg: '#f2f0e0', border: '', aged: false})}), 0, 1.62, 0.06, board, false);
  const tally: THREE.Mesh[] = [];
  for (let i = 0; i < 7; i++) {
    const x = -0.72 + i * 0.22 + (i > 3 ? 0.08 : 0);
    tally.push(e.add(new THREE.BoxGeometry(0.045, 0.34, 0.03), T('#f2f0e0'), x, 1.05, 0.07, board, false));
  }
  const boardGlow = glowSprite(e, S, '255,236,190', 2.2, 0.35); boardGlow.position.set(-3.6, 1.2, 1.5);
  // crows circling, a torn flag
  const crows: THREE.Group[] = [];
  for (let i = 0; i < 5; i++) {
    const b = new THREE.Group(); S.add(b);
    e.add(new THREE.SphereGeometry(0.16, 10, 8), T('#231f2a'), 0, 0, 0, b, false).scale.set(1.5, 0.8, 0.8);
    for (const sg of [-1, 1]) { const w = new THREE.Group(); w.name = sg < 0 ? 'wl' : 'wr'; b.add(w); e.add(new THREE.BoxGeometry(0.06, 0.02, 0.38), T('#231f2a'), 0, 0, sg * 0.19, w, false); }
    e.add(new THREE.ConeGeometry(0.04, 0.12, 5), T('#e8b43a'), 0.25, 0, 0, b, false).rotation.z = -Math.PI / 2;
    crows.push(b);
  }
  const flag = e.add(new THREE.PlaneGeometry(1.5, 0.9, 10, 6), e.toon({map: canvasTex('3', {w: 256, h: 160, bg: '#8a3a2a', fg: '#f2e2b0', border: '#f2e2b0', aged: false}), side: THREE.DoubleSide}), -7.4, 4.2, -2.0, S, true);
  flag.userData.base = (flag.geometry.attributes.position.array as Float32Array).slice();
  e.add(new THREE.CylinderGeometry(0.04, 0.05, 4.8, 8), woodDark, -8.2, 2.4, -2.0, S);
  // the train platform: NEW GEARS LATE
  const train = new THREE.Group(); train.position.set(0, 0, 0); S.add(train);
  e.add(e.tbox(8.0, 0.85, 3.0, 1), wood, 19, 0.425, -2.6, S);
  for (const x of [15.5, 22.5]) e.add(new THREE.CylinderGeometry(0.05, 0.05, 2.2, 6), woodDark, x, 1.95, -3.6, S);
  e.add(e.tbox(8.0, 0.08, 1.6, 1), T('#8a6a45'), 19, 3.0, -3.0, S);
  const crates: THREE.Group[] = [];
  for (let i = 0; i < 3; i++) {
    const c = new THREE.Group(); S.add(c); e.add(e.tbox(1.0, 0.8, 0.9, 1), wood, 0, 0.4, 0, c); e.add(e.tbox(1.05, 0.08, 0.95, 1), woodDark, 0, 0.8, 0, c, false);
    if (i === 0) signBoard(c, 'NEW GEARS LATE', 0, 0.42, 0.5, 0.9, 0.42, {bg: '#f2e2b0', fg: '#3a2a20', border: '#3a2a20', sub: 'HANDLE WITH CARE'});
    crates.push(c);
  }
  e.add(e.tbox(7.5, 0.3, 2.6, 1), T('#3a3a42'), 19, 1.1, -7.2, train);            // boxcar on the siding
  e.add(e.tbox(7.3, 2.0, 2.5, 1), T('#8a4a2e'), 19, 2.25, -7.2, train);
  e.add(e.tbox(1.6, 1.7, 0.1, 1), T('#4a2a1a'), 19, 2.2, -5.9, train);
  e.add(e.tbox(3.2, 2.2, 2.5, 1), T('#34343a'), 25.5, 1.9, -7.2, train);             // the locomotive cab
  e.add(new THREE.CylinderGeometry(0.22, 0.3, 1.0, 10), T('#34343a'), 27.0, 3.6, -7.2, train);
  for (let i = 0; i < 6; i++) e.add(new THREE.CylinderGeometry(0.42, 0.42, 0.2, 14), T('#2b2630'), 16.5 + i * 2.1, 0.6, -5.85, train).rotation.x = Math.PI / 2;
  // rail line
  for (let i = 0; i < 40; i++) e.add(new THREE.BoxGeometry(0.2, 0.08, 3.0), woodDark, 5 + i * 1.0, 0.04, -7.2, S, false);
  for (const z of [-6.4, -8.0]) e.add(new THREE.BoxGeometry(60, 0.1, 0.1), metal, 30, 0.1, z, S, false);

  // the hook's stakes, readable on frame 0: a tag hung on the gun muzzle ("45 TONS, ONE TOOTH")
  const hookTag = new THREE.Group(); hookTag.position.set(4.7, 1.95, -1.75); S.add(hookTag);       // a price board on two posts in front of the Panther
  for (const sx of [-0.55, 0.55]) e.add(new THREE.CylinderGeometry(0.05, 0.06, 1.6, 7), woodDark, sx, -1.15, -0.05, hookTag);
  signBoard(hookTag, '45 TONS,', 0, 0, 0, 1.4, 0.8, {bg: '#f7e7c0', fg: '#2a2030', border: '#2a2030', sub: 'ONE TOOTH'});

  // =========================================================== UNDER: a cramped space under the hull
  const U = new THREE.Group(); U.position.set(...UNDER); S.add(U);
  const uFloor = e.add(e.tbox(10, 0.3, 8, 2), e.texMat(mudTex(8, '#4a3a2a', '#2a2018', '#6a5238'), 1, 1), 0, -0.15, 0, U, false);
  void uFloor;
  e.add(e.tbox(10, 0.9, 7.2, 2), T('#5b5b62'), 0, 3.0, 0, U, false);                                   // the belly plate
  e.add(e.tbox(10, 0.3, 7.2, 2), T('#45454c'), 0, 2.45, 0, U, false);
  for (let i = 0; i < 5; i++) e.add(e.tbox(0.25, 0.3, 7.0, 1), T('#3a3a42'), -4 + i * 2, 2.25, 0, U);   // cross ribs
  for (const x of [-5, 5]) e.add(e.tbox(0.4, 2.8, 7.2, 2), T('#34343a'), x, 1.4, 0, U, false);          // track skirts either side
  e.add(e.tbox(10, 3.6, 0.3, 2), T('#6a6a72'), 0, 1.8, -3.5, U, false);                                  // the back bulkhead
  // gearbox on the back wall, its cover hinged open, the big final-drive gear inside
  const gb = new THREE.Group(); gb.position.set(0.4, 1.25, -3.2); U.add(gb);
  e.add(e.tbox(3.4, 1.9, 0.7, 1), T('#4b5560'), 0, 0, 0, gb);
  e.add(new THREE.CylinderGeometry(0.85, 0.85, 0.2, 24), T('#1d1a22'), 0, 0, 0.38, gb, false).rotation.x = Math.PI / 2;
  const coverG = new THREE.Group(); coverG.position.set(0, -0.85, 0.42); gb.add(coverG);     // hinged at its bottom edge: it drops forward onto the floor
  e.add(e.tbox(3.2, 1.7, 0.14, 1), T('#7d8790'), 0, 0.85, 0, coverG);
  const lbl = signBoard(coverG, 'FINAL DRIVE', 0, 1.4, 0.1, 2.3, 0.5, {bg: '#f2e2b0', fg: '#3a2a20', border: '#3a2a20'}); void lbl;
  const bolts: THREE.Mesh[] = [];
  for (const [x, y] of [[-1.5, 1.5], [1.5, 1.5], [-1.5, 0.2], [1.5, 0.2], [0, 0.15], [0, 0.85]] as [number, number][]) bolts.push(e.add(new THREE.CylinderGeometry(0.1, 0.1, 0.12, 6), T('#c9b24a'), x, y, 0.1, coverG, false));
  const brokenGear = gear3D(e, T('#d9a441'), T('#8a6a2a'), 16, 0.7, 0.22); brokenGear.g.visible = false; S.add(brokenGear.g);
  brokenGear.teeth[0].visible = false;
  const brokenHeld = brokenGear.g;
  const wedge = new THREE.Group(); wedge.visible = false; S.add(wedge);
  e.add(new THREE.BoxGeometry(0.26, 0.34, 0.12), T('#d9a441'), 0, 0, 0, wedge, false); e.add(new THREE.BoxGeometry(0.1, 0.2, 0.13), T('#8a6a2a'), 0, -0.2, 0, wedge, false);
  const oilSleeve = e.add(new THREE.SphereGeometry(0.16, 10, 8), T('#1d1a22'), 0, -50, 0, S, false); oilSleeve.scale.set(1.4, 0.5, 0.5);
  // wrenches on a cloth, oil puddles, big bolts, a hanging lantern
  e.add(new THREE.PlaneGeometry(1.8, 1.0), e.toon({color: '#c8b48a', side: THREE.DoubleSide}), 2.6, 0.03, -1.2, U, false).rotation.x = -Math.PI / 2;
  for (let i = 0; i < 5; i++) { const w = new THREE.Group(); w.position.set(1.95 + i * 0.3, 0.07, -1.2 + (i % 2) * 0.1); w.rotation.y = 0.3 * i; U.add(w); e.add(new THREE.BoxGeometry(0.55 + i * 0.05, 0.05, 0.09), metal, 0, 0, 0, w, false); e.add(new THREE.CylinderGeometry(0.1, 0.1, 0.05, 6), metal, 0.3 + i * 0.03, 0, 0, w, false); }
  for (const [x, z, r] of [[-1.6, -1.2, 0.7], [0.6, -2.4, 0.5], [-3.2, -0.4, 0.6]]) { const p = e.add(new THREE.CircleGeometry(r, 16), T('#15121a', {emissive: '#0a0810', emissiveIntensity: 0.5}), x, 0.02, z, U, false); p.rotation.x = -Math.PI / 2; p.scale.y = 0.6; }
  for (let i = 0; i < 6; i++) e.add(new THREE.CylinderGeometry(0.18, 0.18, 0.22, 6), T('#c9b24a'), -3.6 + (i % 3) * 0.5, 0.11, 1.6 + Math.floor(i / 3) * 0.6, U);
  for (const [x, z, w, h, d] of [[-3.6, -2.4, 1.0, 0.7, 0.8], [3.8, 1.2, 0.8, 0.6, 0.7]] as number[][]) e.add(e.tbox(w, h, d, 1), wood, x, h / 2, z, U);
  const underLantern = new THREE.Group(); underLantern.position.set(-1.6, 2.4, -1.0); U.add(underLantern);
  e.add(new THREE.CylinderGeometry(0.012, 0.012, 0.6, 5), ink, 0, -0.3, 0, underLantern, false);
  const ul = lantern(underLantern); ul.position.y = -0.95;
  const underGlow = glowSprite(e, S, '255,214,130', 3.2, 0.8);
  const drips: THREE.Mesh[] = []; for (let i = 0; i < 3; i++) drips.push(e.add(new THREE.SphereGeometry(0.06, 8, 6), T('#1d1a22'), 0, -50, 0, S, false));
  // the held lantern (mechanic's hand); story moves it
  const held = new THREE.Group(); S.add(held); const hl = lantern(held); hl.position.y = -0.2; hl.scale.setScalar(1.1);
  const heldGlow = glowSprite(e, S, '255,214,130', 2.0, 0.75);

  // =========================================================== FRONT: open grassland battle line
  const F = new THREE.Group(); F.position.set(...FRONT); S.add(F);
  e.add(new THREE.PlaneGeometry(300, 300), e.texMat(grassTex(5), 70, 70), 0, 0, 0, F, false).rotation.x = -Math.PI / 2;
  e.add(new THREE.PlaneGeometry(300, 4.2), e.texMat(mudTex(12, '#9a8058', '#6a5238', '#c0a070'), 40, 2), 0, 0.02, 0.2, F, false).rotation.x = -Math.PI / 2;
  for (let i = 0; i < 16; i++) { const r = P.rng(i * 3 + 2); const f = e.add(new THREE.ConeGeometry(2.5 + r(), 8 + r() * 3, 7), T(i % 2 ? '#3f6a42' : '#4d7a48'), -60 + i * 8 + r() * 3, 4, -38 - r() * 8, F); void f; }
  e.addClouds(10, 77);
  const frontBg = [0, 1, 2, 3, 4].map((i) => { const t = tank(e, T, {hull: i % 2 ? '#a99a58' : '#b8a45c', camo: '#6d7a42', s: 0.8}); t.g.position.set(-14 + i * 7.5, 0, -15 - (i % 2) * 2.5); t.g.rotation.y = 0.05 * i; F.add(t.g); return t; });
  const dTank = tank(e, T, {hull: '#b8a45c', camo: '#7a5f3a'}); F.add(dTank.g);
  const d2Tank = tank(e, T, {hull: '#a99a58', camo: '#6d7a42'}); d2Tank.g.visible = false; F.add(d2Tank.g);
  // broken fence, signpost (the ironic sign), a dusty track and tufts of grass
  for (let i = 0; i < 9; i++) { if (i === 3 || i === 4) continue; const post = e.add(new THREE.CylinderGeometry(0.07, 0.08, 1.2 + (i % 3) * 0.1, 7), woodDark, -12 + i * 1.4, 0.6, 3.6, F); post.rotation.z = (i % 4 - 1.5) * 0.08; }
  for (const [x, rz, y] of [[-10.6, 0.08, 0.9], [-8.6, -0.3, 0.55], [-5.2, 0.05, 0.75], [-2.9, -0.5, 0.35]] as number[][]) e.add(e.tbox(1.6, 0.1, 0.05, 1), wood, x, y, 3.65, F).rotation.z = rz;
  const sp = new THREE.Group(); sp.position.set(-2.6, 0, 1.3); F.add(sp);
  e.add(new THREE.CylinderGeometry(0.09, 0.11, 2.6, 8), woodDark, 0, 1.3, 0, sp);
  const signFront = signBoard(sp, 'BERLIN 1700 KM', 0, 2.3, 0.14, 1.7, 0.5, {bg: '#f2e2b0', fg: '#3a2a20', border: '#3a2a20', sub: 'NO PARKING'});
  const tufts: THREE.Mesh[] = [];
  for (let i = 0; i < 44; i++) { const r = P.rng(i * 11 + 3); const t = e.add(new THREE.ConeGeometry(0.06 + r() * 0.04, 0.5 + r() * 0.3, 5), T(['#5e8a3a', '#7aa247', '#4a7a36'][i % 3]), -14 + r() * 28, 0.25, -1.5 + r() * 7, F, false); t.userData.b = t.position.clone(); tufts.push(t); }
  const dustM = new THREE.MeshToonMaterial({gradientMap: e.grad, color: '#cdb68c', transparent: true, opacity: 0.7});
  const dust: THREE.Mesh[] = []; for (let i = 0; i < 14; i++) dust.push(e.add(new THREE.SphereGeometry(0.4, 10, 8), dustM.clone(), 0, -50, 0, S, false));

  // =========================================================== XR: inked cutaway of the final drive
  const X = new THREE.Group(); X.position.set(...XR); S.add(X);
  const plate = e.add(e.tbox(16, 9, 0.3, 2), T('#3a4666'), 0, 3.2, -1.0, X, false); void plate;
  e.add(e.tbox(16.6, 0.5, 1.2, 1), T('#6f7a8c'), 0, -1.35, 0, X); e.add(e.tbox(16.6, 0.5, 1.2, 1), T('#6f7a8c'), 0, 7.75, 0, X);
  for (const sx of [-8.2, 8.2]) e.add(e.tbox(0.5, 9, 1.2, 1), T('#6f7a8c'), sx, 3.2, 0, X);
  for (let i = 0; i < 6; i++) for (const sy of [-1.35, 7.75]) e.add(new THREE.CylinderGeometry(0.1, 0.1, 0.1, 8), T('#c9b24a'), -7 + i * 2.8, sy, 0.62, X, false).rotation.x = Math.PI / 2;
  for (const [x, y] of [[-6.2, 6.2], [6.2, 6.2], [-6.2, 0.5], [6.2, 0.5]]) e.add(new THREE.CylinderGeometry(0.16, 0.16, 0.18, 6), T('#c9b24a'), x, y, -0.78, X, false).rotation.x = Math.PI / 2;
  // housing and pipes behind the gears (brass and grey metal)
  e.add(new THREE.CylinderGeometry(2.6, 2.6, 0.3, 40), T('#4a5878'), 0, GEAR_C[1], -0.75, X, false).rotation.x = Math.PI / 2;
  for (const sx of [-1, 1]) e.add(new THREE.CylinderGeometry(2.3, 2.3, 0.3, 32), T('#4a5878'), sx * SPR_DX, GEAR_C[1], -0.75, X, false).rotation.x = Math.PI / 2;
  e.add(new THREE.CylinderGeometry(0.16, 0.16, 7, 8), T('#d9a441'), -4.8, 5.6, -0.6, X, false).rotation.z = Math.PI / 2;
  e.add(new THREE.CylinderGeometry(0.16, 0.16, 7, 8), T('#d9a441'), 4.8, 5.9, -0.6, X, false).rotation.z = Math.PI / 2;
  const gearMat = T('#d9a441', {emissive: '#ff8a1a', emissiveIntensity: 0});
  const gear = gear3D(e, gearMat, T('#8a6a2a'), GEAR_TEETH, GEAR_R, 0.7, 0); gear.g.position.set(0, GEAR_C[1], 0); X.add(gear.g);
  const sprMat = T('#9ea7b0'), sprDark = T('#646d78');
  const sprL = gear3D(e, sprMat, sprDark, GEAR_TEETH, GEAR_R, 0.7, Math.PI / GEAR_TEETH); sprL.g.position.set(-SPR_DX, GEAR_C[1], 0); X.add(sprL.g);
  const sprR = gear3D(e, sprMat, sprDark, GEAR_TEETH, GEAR_R, 0.7, Math.PI / GEAR_TEETH); sprR.g.position.set(SPR_DX, GEAR_C[1], 0); X.add(sprR.g);
  const linkMat = T('#7b858f'), links = (n: number) => Array.from({length: n}, () => e.add(new THREE.BoxGeometry(0.5, 0.22, 0.72), linkMat, 0, GEAR_C[1] - GEAR_R - 0.15, 0, X));
  const beltL = links(14), beltR = links(14);
  const arrowM = T('#fff2a0', {emissive: '#ffd23a', emissiveIntensity: 0.9});
  const arrows = [0, 1].map(() => { const a = e.add(new THREE.ConeGeometry(0.32, 0.9, 8), arrowM, 0, GEAR_C[1] - 2.7, 0.2, X, false); a.visible = false; return a; });
  const flyTooth = new THREE.Group(); flyTooth.visible = false; X.add(flyTooth);
  e.add(new THREE.BoxGeometry(GEAR_R * 0.2, (2 * Math.PI * GEAR_R / GEAR_TEETH) * 0.46, 0.67), gearMat, 0, 0, 0, flyTooth);
  const sparks: THREE.Mesh[] = []; for (let i = 0; i < 18; i++) sparks.push(e.add(new THREE.ConeGeometry(0.05, 0.3, 5), T('#fff2a0', {emissive: '#ffcc33', emissiveIntensity: 1}), 0, -50, 0, X, false));
  const crackLine = e.add(new THREE.BoxGeometry(0.05, 0.3, 0.05), T('#1d1a22'), 0, -50, 0, X, false);
  const xrGlow = glowSprite(e, S, '255,176,80', 4.5, 0.85); xrGlow.visible = false;
  const ring = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({color: ACCENT, depthTest: false, depthWrite: false, transparent: true, fog: false, side: THREE.DoubleSide}));
  ring.renderOrder = 50; ring.frustumCulled = false; ring.userData.ndSkip = true; ring.visible = false; S.add(ring);

  // =========================================================== HK: the coat-hook analogy (its own little set)
  const H = new THREE.Group(); H.position.set(...HK); S.add(H);
  e.add(e.tbox(14, 7, 0.3, 2), e.texMat(P.plaster(61, 200, 82), 2, 2), 0, 3.5, -2.2, H, false);
  e.add(e.tbox(14, 0.3, 8, 2), e.texMat(P.planks(62), 3, 3), 0, -0.15, 1.2, H, false);
  e.add(e.tbox(9, 0.3, 0.3, 1), wood, 0, 2.6, -2.0, H);                                      // the hook rail
  for (let i = 0; i < 4; i++) { const x = -3.6 + i * 2.4; if (i === 1) continue; e.add(new THREE.CylinderGeometry(0.06, 0.06, 0.5, 8), metal, x, 2.55, -1.75, H).rotation.x = Math.PI / 2; e.add(new THREE.SphereGeometry(0.13, 10, 8), metal, x, 2.55, -1.5, H); }
  e.add(new THREE.CylinderGeometry(0.55, 0.55, 0.08, 20), T('#c9763a'), -1.2, 2.4, -1.55, H, false).rotation.x = Math.PI / 2;
  const hookArm = new THREE.Group(); hookArm.position.set(-1.2, 2.55, -1.6); H.add(hookArm);       // bends down on "bricks"
  e.add(new THREE.CylinderGeometry(0.075, 0.075, 0.6, 8), metal, 0, 0, 0.3, hookArm).rotation.x = Math.PI / 2;
  const hookTip = e.add(new THREE.TorusGeometry(0.17, 0.05, 8, 14, Math.PI * 1.1), metal, 0, 0.17, 0.6, hookArm); hookTip.rotation.y = Math.PI / 2; hookTip.rotation.x = 0;
  const pack = new THREE.Group(); pack.position.set(0, -0.2, 0.6); hookArm.add(pack);
  e.add(e.tbox(1.3, 1.6, 0.7, 1), T('#3f7fb8'), 0, -1.0, 0.0, pack);
  e.add(e.tbox(1.3, 0.5, 0.74, 1), T('#2f6a9c'), 0, -0.45, 0, pack);
  e.add(e.tbox(0.9, 0.8, 0.12, 1), T('#e9b44c'), 0, -1.3, 0.38, pack);
  for (const sx of [-0.4, 0.4]) e.add(new THREE.CylinderGeometry(0.05, 0.05, 1.1, 6), T('#1d3a5a'), sx, 0.05, 0, pack, false);
  const brickM = e.texMat(P.brick(71, 8, 52, 46), 1, 1), bricks: THREE.Mesh[] = [];
  for (let i = 0; i < 7; i++) bricks.push(e.add(e.tbox(0.5, 0.24, 0.3, 1), brickM, -0.4 + (i % 3) * 0.42, -0.05 + Math.floor(i / 3) * 0.25, -0.05 + (i % 2) * 0.1, pack));
  const squeak: THREE.Mesh[] = []; for (let i = 0; i < 3; i++) squeak.push(e.add(new THREE.TorusGeometry(0.18 + i * 0.14, 0.02, 5, 14, Math.PI * 0.6), T('#fff2a0', {emissive: '#ffd23a', emissiveIntensity: 0.7}), 0, -50, 0, H, false));

  return {tankP1, dead, limp, row, t34, dTank, d2Tank, frontBg, hookTag, crows, smoke, steam, fieldLantern, fieldGlow, held, heldGlow, tally, boardGlow,
    train, crates, flag, cover: coverG, bolts, drips, underLantern, underGlow, brokenGear, brokenHeld, wedge, oilSleeve, dust, tufts, signFront,
    gear, sprL, sprR, gearMat, beltL, beltR, arrows, flyTooth, sparks, ring, crackLine, xrGlow, hookArm, pack, bricks, squeak};
}
