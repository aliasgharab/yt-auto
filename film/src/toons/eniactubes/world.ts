// World for "eniactubes": a long 1940s university lab hall (racks of glass tubes, windows, clock, fan, a chalkboard
// corner and a wall power box on the right) and, far off, the small diagram room with the giant cut-away tube.
// Hall: x -13..13, z -8..6, floor y = 0, camera side is +z. Glass room: origin GL, x -5..5, z -5..4.
import * as THREE from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {ToonEngine} from '../../toon/engine';
import * as P from '../../toon/paint';
import {V3} from '../../toon/motion';

export const GL: V3 = [300, 0, 0];                                   // the glass (diagram) room's origin
export const ACCENT = '#FF2A2A';                                     // the ONE red ring only
export const BOX_POS: V3 = [12.7, 0, -3.0];                          // wall power box (faces -x)
export const LADDER: V3 = [4.4, 0, -5.55];
export const RACKS: {x: number; z: number; ry: number}[] = [
  {x: -9.2, z: -6.7, ry: 0}, {x: -6.8, z: -6.7, ry: 0}, {x: -4.4, z: -6.7, ry: 0}, {x: 4.4, z: -6.7, ry: 0}, {x: 6.8, z: -6.7, ry: 0},
  {x: -12.2, z: -3.4, ry: Math.PI / 2}, {x: -12.2, z: -1.2, ry: Math.PI / 2}, {x: -12.2, z: 1.0, ry: Math.PI / 2},
];
export const HERO_TUBE: V3 = [4.4, 3.3, -6.4];                      // the big showcase tube on top of a rack
export const CHAND: V3 = [-1.0, 5.5, -2.6];
export const BENCH: V3 = [6.9, 0, -2.6];
export const CHALK: V3 = [9.2, 2.15, -7.85];
export const SCALE_G = 1;

export type World = ReturnType<typeof buildWorld>;
type TFn = (c: string, extra?: THREE.MeshToonMaterialParameters) => THREE.MeshToonMaterial;

export function buildWorld(e: ToonEngine) {
  const T: TFn = (c, extra = {}) => e.toon({color: c, ...extra});
  const S = e.scene;
  const M = {
    wall: e.texMat(P.plaster(61, 165, 72), 3, 2), floor: e.texMat(P.planks(62), 3, 3), ceil: e.texMat(P.plaster(63, 40, 80), 3, 3), wood: e.texMat(P.planks(64), 1, 1),
    trim: T('#f1e8d2'), dark: T('#2f3140'), steel: T('#5d7a96'), steelD: T('#3c4a5c'), brass: T('#d6a84a'), cable: T('#262531'),
    glass: T('#bfe3f2', {transparent: true, opacity: 0.3}), sky: T('#cfe6ff', {emissive: '#9ec6f0', emissiveIntensity: 0.9}),
  };
  const signTex = (text: string, o: Parameters<typeof P.sign>[1]) => e.toon({map: P.tex(P.sign(text, o)), side: THREE.DoubleSide});
  const signBoard = (parent: THREE.Object3D, text: string, x: number, y: number, z: number, w: number, h: number, o: Parameters<typeof P.sign>[1] = {}) => {
    const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g);
    e.add(e.tbox(w + 0.12, h + 0.12, 0.1, 1), M.dark, 0, 0, 0, g);
    const face = e.add(new THREE.PlaneGeometry(w, h), e.toon({map: P.tex(P.sign(text, {w: Math.round(512 * w / h * 0.5) * 2 || 512, h: 256, ...o}))}), 0, 0, 0.06, g, false);
    face.userData.ndSkip = false; return g;
  };
  const motes: THREE.Mesh[] = [];

  // ================= THE HALL =================
  // shell (no shadows from the shell)
  e.add(e.tbox(26, 0.3, 14.4, 2), M.floor, 0, -0.15, -1, S, false);
  e.add(e.tbox(26.6, 6.2, 0.3, 2), M.wall, 0, 3.0, -8.15, S, false);
  for (const s of [-1, 1]) e.add(e.tbox(0.3, 6.2, 14.4, 2), M.wall, s * 13.15, 3.0, -1, S, false);
  e.add(e.tbox(26.6, 0.3, 14.4, 2), M.ceil, 0, 6.05, -1, S, false);
  for (let i = -3; i <= 3; i++) e.add(e.tbox(0.3, 0.4, 14, 1), M.wood, i * 4, 5.75, -1, S, false);       // ceiling beams
  e.add(e.tbox(26, 0.18, 0.1, 1), M.trim, 0, 0.12, -7.95, S, false);                                          // skirting
  e.add(e.tbox(26, 0.08, 0.1, 1), M.trim, 0, 1.2, -7.95, S, false);                                          // dado rail
  // tall windows with trim and mullions, painted view outside
  const view = (() => {
    const [c, g] = P.canvas(256, 384);
    const gr = g.createLinearGradient(0, 0, 0, 384); gr.addColorStop(0, '#8fc4f4'); gr.addColorStop(1, '#f6e0c8'); g.fillStyle = gr; g.fillRect(0, 0, 256, 384);
    const r = P.rng(77); g.fillStyle = '#7c8fb4';
    for (let i = 0; i < 6; i++) { const w = 40 + r() * 40, h = 90 + r() * 130; g.fillRect(i * 44 - 8, 384 - h, w, h); }
    g.fillStyle = '#4f9e4a'; for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(20 + i * 56, 360, 36 + r() * 14, 0, 7); g.fill(); }
    return c;
  })();
  const viewMat = e.toon({map: P.tex(view), emissive: '#ffffff', emissiveMap: P.tex(view), emissiveIntensity: 0.5});
  const winX = [-10.4, -6.2, -2.0, 2.2, 6.4, 10.6];
  for (const x of winX) {
    e.add(e.tbox(1.9, 3.1, 0.14, 1), M.trim, x, 4.0, -7.95, S, false);
    e.add(new THREE.PlaneGeometry(1.5, 2.7), viewMat, x, 4.0, -7.86, S, false);
    e.add(new THREE.BoxGeometry(0.07, 2.7, 0.08), M.trim, x, 4.0, -7.82, S, false);
    e.add(new THREE.BoxGeometry(1.5, 0.07, 0.08), M.trim, x, 4.3, -7.82, S, false);
    e.add(e.tbox(2.2, 0.12, 0.35, 1), M.trim, x, 2.38, -7.78, S);
    e.add(e.tbox(2.1, 0.16, 0.2, 1), M.trim, x, 5.62, -7.85, S, false);
  }
  // sunbeams (flat, no outline) and drifting dust motes
  const beamMat = new THREE.MeshBasicMaterial({color: '#fff3d0', transparent: true, opacity: 0.1, depthWrite: false, side: THREE.DoubleSide, fog: false});
  for (const x of [-6.2, 2.2, 6.4]) {
    const b = e.add(new THREE.PlaneGeometry(1.5, 9), beamMat, x + 1.4, 2.4, -4.0, S, false); b.rotation.set(-0.5, 0, 0.32); b.userData.ndSkip = true;
  }
  const moteMat = T('#fff8e0', {emissive: '#fff8e0', emissiveIntensity: 0.8});
  for (let i = 0; i < 26; i++) { const m = e.add(new THREE.SphereGeometry(0.03, 6, 5), moteMat, 0, 2, -3, S, false); m.userData.ndSkip = true; motes.push(m); }
  // ceiling fan (slow)
  const fan = new THREE.Group(); fan.position.set(3.0, 5.2, 0.5); S.add(fan);
  e.add(new THREE.CylinderGeometry(0.03, 0.03, 0.9, 6), M.dark, 0, 0.45, 0, fan, false);
  e.add(new THREE.CylinderGeometry(0.2, 0.2, 0.18, 12), M.dark, 0, 0, 0, fan);
  const blades = new THREE.Group(); fan.add(blades);
  for (let i = 0; i < 4; i++) { const bl = e.add(e.tbox(1.5, 0.04, 0.3, 1), M.wood, 0.9, 0, 0, blades); bl.parent?.remove(bl); const pv = new THREE.Group(); pv.rotation.y = i * Math.PI / 2; pv.add(bl); blades.add(pv); }
  // wall clock (left wall) with a seconds hand
  const clock = new THREE.Group(); clock.position.set(-12.95, 4.5, -2.5); clock.rotation.y = Math.PI / 2; S.add(clock);
  e.add(new THREE.CylinderGeometry(0.62, 0.62, 0.12, 32), M.dark, 0, 0, 0, clock).rotation.x = Math.PI / 2;
  const clockFace = (() => { const [c, g] = P.canvas(256, 256); g.fillStyle = '#fdf6e4'; g.beginPath(); g.arc(128, 128, 126, 0, 7); g.fill(); g.fillStyle = '#2a2030';
    for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; g.beginPath(); g.arc(128 + Math.sin(a) * 104, 128 - Math.cos(a) * 104, i % 3 ? 5 : 9, 0, 7); g.fill(); } return c; })();
  e.add(new THREE.CircleGeometry(0.56, 32), e.toon({map: P.tex(clockFace)}), 0, 0, 0.07, clock, false);
  const hHand = new THREE.Group(), mHand = new THREE.Group(), sHand = new THREE.Group();
  for (const [h, len, w, col] of [[hHand, 0.26, 0.04, '#2a2030'], [mHand, 0.42, 0.03, '#2a2030'], [sHand, 0.46, 0.015, '#6a6a78']] as [THREE.Group, number, number, string][]) {
    h.position.z = 0.09; clock.add(h); e.add(new THREE.BoxGeometry(w, len, 0.02), T(col), 0, len / 2, 0, h, false);
  }

  // ---- racks of glass tubes (one merged tube mesh + one material per rack) ----
  const tubeGeo = (() => {
    const parts: THREE.BufferGeometry[] = [];
    for (let r = 0; r < 5; r++) for (let c = 0; c < 9; c++) {
      const x = -0.52 + c * 0.13, y = 0.52 + r * 0.46;
      const cyl = new THREE.CylinderGeometry(0.045, 0.045, 0.27, 8); cyl.translate(x, y + 0.135, 0.02); parts.push(cyl);
      const cap = new THREE.SphereGeometry(0.045, 8, 6); cap.scale(1, 1.3, 1); cap.translate(x, y + 0.27, 0.02); parts.push(cap);
    }
    return mergeGeometries(parts) as THREE.BufferGeometry;
  })();
  const rackTubeMats: THREE.MeshToonMaterial[] = [];
  const mkRack = (x: number, z: number, ry: number) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; S.add(g);
    for (const s of [-1, 1]) e.add(e.tbox(0.08, 2.9, 0.7, 1), M.steel, s * 0.62, 1.45, 0, g);
    for (let r = 0; r < 6; r++) e.add(e.tbox(1.3, 0.06, 0.66, 1), M.steelD, 0, 0.36 + r * 0.46, 0, g);
    e.add(e.tbox(1.3, 2.9, 0.05, 1), M.steelD, 0, 1.45, -0.34, g);
    const mat = T('#ffe0b0', {emissive: '#ff9a3a', emissiveIntensity: 0.2}); rackTubeMats.push(mat);
    e.add(tubeGeo, mat, 0, 0, 0, g, false);
    // cable bundles hanging down the side
    e.wire([0.6, 2.9, 0.2], [0.75, 0.2, 0.5], 0.15, 0.05, M.cable, g);
  };
  RACKS.forEach((r) => mkRack(r.x, r.z, r.ry));
  // the machine: a big cabinet with the brass plate, blinking panel lights and cables
  const machine = new THREE.Group(); machine.position.set(0, 0, -7.0); S.add(machine);
  e.add(e.tbox(4.4, 3.1, 1.1, 2), M.steel, 0, 1.55, 0, machine);
  e.add(e.tbox(4.6, 0.2, 1.3, 1), M.steelD, 0, 3.2, 0, machine);
  e.add(e.tbox(4.6, 0.3, 1.3, 1), M.steelD, 0, 0.15, 0, machine);
  for (let i = 0; i < 3; i++) e.add(e.tbox(1.2, 1.8, 0.08, 1), M.steelD, -1.4 + i * 1.4, 1.5, 0.58, machine);
  const panel: THREE.Mesh[] = [];
  const lampOn = T('#ffd36a', {emissive: '#ffb020', emissiveIntensity: 1.1}), lampOff = T('#5a5866');
  for (let r = 0; r < 4; r++) for (let c = 0; c < 12; c++) panel.push(e.add(new THREE.SphereGeometry(0.05, 8, 6), lampOff, -1.95 + c * 0.355, 0.65 + r * 0.3, 0.65, machine, false));
  const plate = signBoard(machine, 'ENIAC', 0, 2.62, 0.56, 1.8, 0.5, {bg: '#d6a84a', fg: '#3a2a10', border: '#3a2a10', aged: true});
  for (let i = 0; i < 4; i++) e.wire([-2.0 + i * 1.3, 3.2, 0.3], [-1.5 + i * 1.1, 0.3, 1.2], 0.25, 0.05, T(['#2f5f8a', '#7a3f6a', '#2f7a5a', '#d6a84a'][i]), machine);
  // floor cables
  for (let i = 0; i < 5; i++) e.wire([-9 + i * 4.2, 0.05, -5.5], [-7 + i * 4.4, 0.05, -1.5 + (i % 2)], 0.06, 0.06, T(['#2f5f8a', '#7a3f6a', '#2f7a5a', '#3a3242', '#8a5a2a'][i]), S);
  // the big showcase tube on top of the right rack (ladder target)
  const heroTube = new THREE.Group(); heroTube.position.set(...HERO_TUBE); S.add(heroTube);
  const heroGlass = T('#d9ecf6', {transparent: true, opacity: 0.32, side: THREE.DoubleSide});
  const heroGlow = T('#ffe9b0', {emissive: '#ff9a3a', emissiveIntensity: 0.9});
  e.add(new THREE.CylinderGeometry(0.13, 0.13, 0.5, 14), M.dark, 0, -0.4, 0, heroTube);
  const hg = e.add(new THREE.CylinderGeometry(0.2, 0.2, 0.7, 18), heroGlass, 0, 0.15, 0, heroTube, false); hg.userData.ndSkip = true;
  const hd = e.add(new THREE.SphereGeometry(0.2, 18, 12), heroGlass, 0, 0.5, 0, heroTube, false); hd.userData.ndSkip = true;
  const heroFil = e.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([0, 1, 2, 3, 4, 5, 6].map((i) => new THREE.Vector3((i % 2 ? 1 : -1) * 0.07, -0.05 + i * 0.1, 0))), 40, 0.018, 6), heroGlow, 0, 0, 0, heroTube, false);
  e.add(new THREE.CylinderGeometry(0.008, 0.008, 0.5, 6), M.dark, -0.1, 0.1, 0, heroTube, false); e.add(new THREE.CylinderGeometry(0.008, 0.008, 0.5, 6), M.dark, 0.1, 0.1, 0, heroTube, false);
  // a bursting flash for tube pops (spiky star) + glass shards (little pyramids)
  const popMat = T('#fff2a0', {emissive: '#ffcc33', emissiveIntensity: 1});
  const pop = new THREE.Group(); S.add(pop); pop.visible = false;
  for (let i = 0; i < 9; i++) { const c = e.add(new THREE.ConeGeometry(0.05, 0.4, 6), popMat, 0, 0, 0, pop, false); c.rotation.z = (i / 9) * Math.PI * 2; c.translateY(0.3); }
  const shardMat = T('#e8f4fa');
  const shards: THREE.Mesh[] = []; for (let i = 0; i < 12; i++) shards.push(e.add(new THREE.TetrahedronGeometry(0.05), shardMat, 0, -50, 0, S, false));
  // dead/new tube props for the tech
  const deadTube = new THREE.Group(); S.add(deadTube); deadTube.visible = false;
  e.add(new THREE.CylinderGeometry(0.06, 0.06, 0.3, 10), T('#9a948c'), 0, 0.1, 0, deadTube, false); e.add(new THREE.SphereGeometry(0.06, 10, 8), T('#9a948c'), 0, 0.25, 0, deadTube, false);
  e.add(new THREE.CylinderGeometry(0.05, 0.05, 0.12, 8), M.dark, 0, -0.1, 0, deadTube, false);
  // ladders (rolling), crates, chairs, bench with bulb, desk and chalkboard corner
  const ladder = (x: number, z: number, h: number, ry = 0) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; S.add(g);
    for (const s of [-1, 1]) e.add(e.tbox(0.07, h, 0.07, 1), M.wood, s * 0.3, h / 2, 0, g);
    for (let i = 1; i * 0.35 < h; i++) e.add(new THREE.CylinderGeometry(0.025, 0.025, 0.6, 6), M.wood, 0, i * 0.35, 0, g).rotation.z = Math.PI / 2;
    for (const s of [-1, 1]) e.add(new THREE.CylinderGeometry(0.05, 0.05, 0.04, 10), M.dark, s * 0.3, 0.03, 0, g, false).rotation.x = Math.PI / 2;
    return g;
  };
  ladder(LADDER[0], LADDER[2], 3.1); ladder(-9.5, -4.2, 2.6, 0.3);
  const crate = (x: number, y: number, z: number, ry = 0, w = 0.9) => {
    const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; S.add(g);
    e.add(e.tbox(w, 0.5, 0.6, 1), M.wood, 0, 0.25, 0, g);
    for (let i = 0; i < 5; i++) e.add(new THREE.SphereGeometry(0.1, 8, 6), T('#fff3d8', {emissive: '#ffd27a', emissiveIntensity: 0.3}), -w / 2 + 0.15 + i * (w - 0.3) / 4, 0.55, 0, g, false);
    return g;
  };
  crate(-2.9, 0, 1.0, 0.2); crate(-2.0, 0, 1.3, -0.2); crate(-2.5, 0.5, 1.1, 0.1); crate(9.8, 0, 1.2, 0.3); crate(-8.6, 0, -2.2, -0.2, 1.1); crate(10.8, 0, -5.8, 0.4);
  for (const [x, z, ry] of [[-7.5, -1.6, 0.4], [-6.1, -1.3, -0.2], [-4.8, -1.8, 0.1]] as [number, number, number][]) {        // empty chairs
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; S.add(g);
    e.add(e.tbox(0.5, 0.06, 0.5, 1), M.wood, 0, 0.5, 0, g); e.add(e.tbox(0.5, 0.5, 0.06, 1), M.wood, 0, 0.78, -0.22, g);
    for (const [dx, dz] of [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]]) e.add(e.tbox(0.05, 0.5, 0.05, 1), M.wood, dx, 0.25, dz, g);
  }
  // the bench with the bulb that pops
  const bench = new THREE.Group(); bench.position.set(...BENCH); S.add(bench);
  e.add(e.tbox(2.6, 0.1, 1.0, 1), M.wood, 0, 0.95, 0, bench);
  for (const [dx, dz] of [[-1.2, -0.4], [1.2, -0.4], [-1.2, 0.4], [1.2, 0.4]]) e.add(e.tbox(0.08, 0.95, 0.08, 1), M.wood, dx, 0.47, dz, bench);
  e.add(e.tbox(2.4, 0.06, 0.8, 1), M.steelD, 0, 0.35, 0, bench);
  const benchBulbMat = T('#fff2c8', {emissive: '#ffb84a', emissiveIntensity: 0.9});
  const benchBulb = new THREE.Group(); benchBulb.position.set(0, 1.0, 0); bench.add(benchBulb);
  e.add(new THREE.CylinderGeometry(0.1, 0.12, 0.1, 12), M.dark, 0, 0.05, 0, benchBulb);
  const bb = e.add(new THREE.SphereGeometry(0.18, 16, 12), benchBulbMat, 0, 0.27, 0, benchBulb, false); bb.scale.set(1, 1.15, 1);
  e.add(new THREE.CylinderGeometry(0.06, 0.06, 0.1, 8), benchBulbMat, 0, 0.12, 0, benchBulb, false);
  for (let i = 0; i < 4; i++) e.add(new THREE.SphereGeometry(0.05, 8, 6), T(['#2f6fa8', '#d96a4a', '#7a4fc2', '#2f8f83'][i]), -0.9 + i * 0.25, 1.05, 0.25, bench, false);
  e.add(new THREE.CylinderGeometry(0.03, 0.03, 0.4, 8), T('#c84a3a'), 0.8, 1.04, 0.1, bench, false).rotation.z = Math.PI / 2;
  // the sneer corner: desk, coffee, pendant lamp, chalkboard with the chandelier sketch
  const desk = new THREE.Group(); desk.position.set(9.2, 0, -6.6); S.add(desk);
  e.add(e.tbox(2.4, 0.08, 0.9, 1), M.wood, 0, 0.95, 0, desk);
  for (const [dx, dz] of [[-1.1, -0.38], [1.1, -0.38], [-1.1, 0.38], [1.1, 0.38]]) e.add(e.tbox(0.07, 0.95, 0.07, 1), M.wood, dx, 0.47, dz, desk);
  const cups: THREE.Group[] = [];
  for (const dx of [-0.7, 0.5]) { const c = new THREE.Group(); c.position.set(dx, 1.0, 0.05); desk.add(c); cups.push(c);
    e.add(new THREE.CylinderGeometry(0.1, 0.08, 0.14, 12), T('#f4ecd8'), 0, 0.07, 0, c); e.add(new THREE.CylinderGeometry(0.085, 0.085, 0.02, 12), T('#4a2c1c'), 0, 0.13, 0, c, false);
    e.add(new THREE.TorusGeometry(0.05, 0.015, 6, 10), T('#f4ecd8'), 0.12, 0.07, 0, c, false); }
  const steamMat = new THREE.MeshToonMaterial({gradientMap: e.grad, color: '#f6efe8', transparent: true, opacity: 0.7});
  const steam: THREE.Mesh[] = []; for (let i = 0; i < 6; i++) steam.push(e.add(new THREE.SphereGeometry(0.07, 8, 6), steamMat.clone(), 0, -50, 0, S, false));
  const pend = new THREE.Group(); pend.position.set(9.0, 5.7, -4.6); S.add(pend);
  e.add(new THREE.CylinderGeometry(0.012, 0.012, 1.8, 6), M.dark, 0, -0.9, 0, pend, false);
  e.add(new THREE.ConeGeometry(0.35, 0.3, 14, 1, true), T('#2f6e64', {side: THREE.DoubleSide}), 0, -1.9, 0, pend, false);
  e.add(new THREE.SphereGeometry(0.12, 10, 8), T('#fff4d0', {emissive: '#ffd27a', emissiveIntensity: 1}), 0, -1.95, 0, pend, false);
  const chalkTex = (() => {
    const [c, g] = P.canvas(768, 400); g.fillStyle = '#27453a'; g.fillRect(0, 0, 768, 400); g.strokeStyle = '#f4f1ea'; g.fillStyle = '#f4f1ea'; g.lineWidth = 5; g.lineCap = 'round';
    g.font = '64px "Lilita One"'; g.fillText('BET: 10 MIN', 30, 80); g.font = '44px "Lilita One"'; g.fillText('17,000 BULBS?!', 30, 150);
    g.beginPath(); g.moveTo(520, 40); g.lineTo(520, 110); g.stroke();                    // the chandelier sketch
    g.beginPath(); g.arc(520, 150, 60, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke();
    for (const dx of [-70, -35, 0, 35, 70]) { g.beginPath(); g.moveTo(520 + dx * 0.9, 150 + (60 - Math.abs(dx) * 0.4)); g.lineTo(520 + dx * 0.9, 200 + Math.abs(dx) * 0.1); g.stroke(); g.beginPath(); g.arc(520 + dx * 0.9, 212 + Math.abs(dx) * 0.1, 12, 0, 7); g.stroke(); }
    g.font = '36px "Lilita One"'; g.fillText('= CHANDELIER', 440, 330); g.beginPath(); g.moveTo(40, 220); g.lineTo(330, 340); g.moveTo(330, 220); g.lineTo(40, 340); g.stroke();
    return c; })();
  e.add(e.tbox(3.5, 2.0, 0.1, 1), M.wood, CHALK[0], CHALK[1], CHALK[2], S);
  e.add(new THREE.PlaneGeometry(3.3, 1.8), e.toon({map: P.tex(chalkTex)}), CHALK[0], CHALK[1], CHALK[2] + 0.06, S, false);
  e.add(e.tbox(3.4, 0.06, 0.18, 1), M.wood, CHALK[0], CHALK[1] - 1.05, CHALK[2] + 0.1, S);
  // ---- the wall power box (faces -x): switch lever, sliding guard, tag, banner ----
  const box = new THREE.Group(); box.position.set(BOX_POS[0], 0, BOX_POS[2]); box.rotation.y = -Math.PI / 2; S.add(box);
  e.add(e.tbox(1.1, 1.7, 0.35, 1), T('#6e7b88'), 0, 1.15, 0, box);
  e.add(e.tbox(0.9, 1.3, 0.05, 1), T('#4a5662'), 0, 1.15, 0.2, box);
  e.add(new THREE.CylinderGeometry(0.1, 0.1, 0.12, 14), M.dark, 0, 1.2, 0.25, box, false).rotation.x = Math.PI / 2;
  const lever = new THREE.Group(); lever.position.set(0, 1.2, 0.3); box.add(lever);
  e.add(new THREE.CylinderGeometry(0.03, 0.03, 0.5, 8), T('#c8cdd2'), 0, 0.25, 0, lever, false); e.add(new THREE.SphereGeometry(0.07, 10, 8), T('#e9b44c'), 0, 0.52, 0, lever, false);
  const guard = new THREE.Group(); guard.position.set(0, 1.2, 0.42); box.add(guard);
  const hazard = (() => { const [c, g] = P.canvas(256, 256); g.fillStyle = '#f2c23a'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#2a2030'; for (let i = -4; i < 8; i++) { g.beginPath(); g.moveTo(i * 48, 256); g.lineTo(i * 48 + 24, 256); g.lineTo(i * 48 + 24 + 256, 0); g.lineTo(i * 48 + 256, 0); g.fill(); } return c; })();
  e.add(e.tbox(0.86, 0.9, 0.05, 1), e.toon({map: P.tex(hazard)}), 0, 0.12, 0, guard);
  e.add(e.tbox(0.9, 0.06, 0.08, 1), M.dark, 0, 0.6, 0, guard);
  const tag = new THREE.Group(); tag.position.set(0.3, 1.95, 0.28); box.add(tag);
  e.add(new THREE.CylinderGeometry(0.01, 0.01, 0.25, 6), M.dark, 0, 0.0, 0, tag, false);
  const tagBoard = signBoard(tag, 'DO NOT SWITCH OFF', 0, -0.4, 0.02, 0.9, 0.55, {bg: '#fff5d8', fg: '#2a2030', border: '#2a2030', aged: true});
  tag.visible = false; void tagBoard;
  const banner = new THREE.Group(); banner.position.set(BOX_POS[0] - 0.02, 2.95, BOX_POS[2]); banner.rotation.y = -Math.PI / 2; S.add(banner);
  signBoard(banner, 'NEVER SWITCHED OFF', 0, 0, 0, 4.4, 1.15, {bg: '#fff0c0', fg: '#2a2030', border: '#2a2030', sub: '17,000 TUBES', aged: false});
  // the hand that reaches for the switch
  const hand = new THREE.Group(); S.add(hand);
  e.add(new THREE.CapsuleGeometry(0.1, 0.8, 4, 10), T('#3a6fcf'), 0, 0, -0.55, hand, false).rotation.x = Math.PI / 2;
  e.add(new THREE.SphereGeometry(0.115, 12, 10), T('#f1d9c4'), 0, 0, 0, hand, false);
  // chandelier gag: drops in over the racks on "chandelier"
  const chand = new THREE.Group(); S.add(chand); chand.visible = false;
  e.add(new THREE.CylinderGeometry(0.02, 0.02, 2.5, 6), M.dark, 0, 1.25, 0, chand, false);
  e.add(new THREE.TorusGeometry(0.9, 0.05, 8, 24), M.brass, 0, 0, 0, chand).rotation.x = Math.PI / 2;
  e.add(new THREE.TorusGeometry(0.5, 0.04, 8, 20), M.brass, 0, 0.3, 0, chand).rotation.x = Math.PI / 2;
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2;
    e.add(new THREE.SphereGeometry(0.13, 10, 8), T('#fff4d0', {emissive: '#ffd27a', emissiveIntensity: 1}), Math.cos(a) * 0.9, 0.2, Math.sin(a) * 0.9, chand, false);
    e.add(new THREE.CylinderGeometry(0.03, 0.03, 0.2, 6), M.brass, Math.cos(a) * 0.9, 0.05, Math.sin(a) * 0.9, chand, false); }
  // the stopwatch (billboarded by the story)
  const swFace = (cracked: boolean) => { const [c, g] = P.canvas(256, 256); g.fillStyle = '#fdf6e4'; g.beginPath(); g.arc(128, 128, 124, 0, 7); g.fill(); g.fillStyle = '#2a2030';
    for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; g.beginPath(); g.arc(128 + Math.sin(a) * 100, 128 - Math.cos(a) * 100, i % 3 ? 5 : 9, 0, 7); g.fill(); }
    g.font = '34px "Lilita One"'; g.textAlign = 'center'; g.fillText('10', 128, 70);
    if (cracked) { g.strokeStyle = '#2a2030'; g.lineWidth = 5; g.beginPath(); g.moveTo(60, 20); g.lineTo(110, 100); g.lineTo(90, 140); g.lineTo(170, 230); g.moveTo(110, 100); g.lineTo(200, 90); g.moveTo(90, 140); g.lineTo(30, 180); g.stroke(); }
    return c; };
  const swMatOk = e.toon({map: P.tex(swFace(false))}), swMatCrack = e.toon({map: P.tex(swFace(true))});
  const stopwatch = new THREE.Group(); S.add(stopwatch); stopwatch.visible = false;
  e.add(new THREE.CylinderGeometry(0.16, 0.16, 0.06, 24), T('#c8cdd2'), 0, 0, 0, stopwatch).rotation.x = Math.PI / 2;
  const swDial = e.add(new THREE.CircleGeometry(0.14, 24), swMatOk, 0, 0, 0.032, stopwatch, false);
  const swNeedle = new THREE.Group(); swNeedle.position.z = 0.04; stopwatch.add(swNeedle); e.add(new THREE.BoxGeometry(0.012, 0.12, 0.008), T('#2a2030'), 0, 0.06, 0, swNeedle, false);
  const swBtn = e.add(new THREE.CylinderGeometry(0.03, 0.03, 0.06, 8), T('#e9b44c'), 0, 0.19, 0, stopwatch, false);
  const tenPop = new THREE.Group(); S.add(tenPop); tenPop.visible = false;
  e.add(e.tbox(1.0, 0.4, 0.05, 1), M.dark, 0, 0, -0.04, tenPop);
  e.add(new THREE.PlaneGeometry(0.94, 0.34), signTex('10 MIN... PASSED', {w: 768, h: 260, bg: '#fff5d8', fg: '#2a2030', border: '#2a2030', aged: false}), 0, 0, 0, tenPop, false);
  // the spare-bulb crate carried by the second doubter (its own board)
  const carried = new THREE.Group(); S.add(carried); carried.visible = false;
  e.add(e.tbox(0.95, 0.5, 0.6, 1), M.wood, 0, 0, 0, carried);
  for (let i = 0; i < 6; i++) e.add(new THREE.SphereGeometry(0.1, 8, 6), T('#fff3d8', {emissive: '#ffd27a', emissiveIntensity: 0.4}), -0.35 + i * 0.14, 0.3, 0, carried, false);
  e.add(new THREE.PlaneGeometry(0.8, 0.3), signTex('SPARE BULBS', {w: 640, h: 240, bg: '#f4e3b5', fg: '#2a2030', border: '#2a2030'}), 0, 0, 0.31, carried, false);
  // the (empty) crate he stands on later
  const stand = new THREE.Group(); S.add(stand); stand.visible = false;
  e.add(e.tbox(1.0, 0.45, 0.8, 1), M.wood, 0, 0.225, 0, stand);
  // the tiny ".!" marks
  const marks: THREE.Group[] = [];
  for (let i = 0; i < 3; i++) { const m = new THREE.Group(); S.add(m); m.visible = false; e.add(new THREE.CapsuleGeometry(0.05, 0.22, 4, 8), T('#ffcc33'), 0, 0.2, 0, m); e.add(new THREE.SphereGeometry(0.055, 10, 8), T('#ffcc33'), 0, -0.04, 0, m); marks.push(m); }
  // pencil-dust chalk puffs by the board
  const dust: THREE.Mesh[] = []; for (let i = 0; i < 6; i++) dust.push(e.add(new THREE.SphereGeometry(0.05, 8, 6), steamMat.clone(), 0, -50, 0, S, false));
  // the one red ring
  const ring = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({color: ACCENT, depthTest: false, depthWrite: false, transparent: true, fog: false, side: THREE.DoubleSide}));
  ring.renderOrder = 50; ring.frustumCulled = false; ring.userData.ndSkip = true; ring.visible = false; S.add(ring);
  // a foreground wipe plank (parallax object close to the lens)
  const plank = new THREE.Group(); S.add(plank); plank.visible = false;
  e.add(e.tbox(3.0, 0.5, 0.12, 1), M.wood, 0, 0, 0, plank, false); e.add(e.tbox(3.0, 0.5, 0.12, 1), M.wood, 0, 0.6, 0, plank, false);

  // ================= THE GLASS ROOM =================
  const g = new THREE.Group(); g.position.set(...GL); S.add(g);
  const gwall = e.texMat(P.plaster(71, 250, 62), 3, 2), gfloor = e.texMat(P.planks(72), 3, 3);
  e.add(e.tbox(10.6, 0.3, 9.6, 2), gfloor, 0, -0.15, -0.4, g, false);
  e.add(e.tbox(10.6, 5.6, 0.3, 2), gwall, 0, 2.8, -5.0, g, false);
  for (const s of [-1, 1]) e.add(e.tbox(0.3, 5.6, 9.6, 2), gwall, s * 5.15, 2.8, -0.4, g, false);
  e.add(e.tbox(10.6, 0.3, 9.6, 2), M.ceil, 0, 5.75, -0.4, g, false);
  e.add(e.tbox(10.4, 0.16, 0.1, 1), M.trim, 0, 0.1, -4.82, g); e.add(e.tbox(10.4, 0.08, 0.1, 1), M.trim, 0, 1.15, -4.82, g);
  // round porthole window with a view (more world)
  e.add(new THREE.TorusGeometry(0.75, 0.1, 10, 28), M.brass, 3.3, 3.6, -4.82, g);
  e.add(new THREE.CircleGeometry(0.72, 28), viewMat, 3.3, 3.6, -4.84, g, false);
  // workbench with the giant cut-away tube
  e.add(e.tbox(5.6, 0.14, 1.5, 1), M.wood, 0, 0.98, -2.5, g);
  for (const dx of [-2.6, 2.6]) for (const dz of [-3.1, -1.9]) e.add(e.tbox(0.1, 0.95, 0.1, 1), M.wood, dx, 0.47, dz, g);
  const bigGlow = T('#ffe9b0', {emissive: '#ff9a3a', emissiveIntensity: 1}), bigGlass = T('#d9ecf6', {transparent: true, opacity: 0.28, side: THREE.DoubleSide});
  const TUBE_C: V3 = [GL[0] - 0.9, 2.0, GL[2] - 2.5];
  const bigTube = new THREE.Group(); bigTube.position.set(-0.9, 0, -2.5); g.add(bigTube);
  e.add(new THREE.CylinderGeometry(0.62, 0.7, 0.32, 24), M.dark, 0, 1.2, 0, bigTube);
  const cut = e.add(new THREE.CylinderGeometry(0.62, 0.62, 2.0, 28, 1, true, Math.PI / 4, Math.PI * 1.5), bigGlass, 0, 2.3, 0, bigTube, false); cut.userData.ndSkip = true;
  const dome = e.add(new THREE.SphereGeometry(0.62, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2), bigGlass, 0, 3.3, 0, bigTube, false); dome.userData.ndSkip = true;
  e.add(new THREE.TorusGeometry(0.62, 0.035, 8, 28, Math.PI * 1.5), M.dark, 0, 1.38, 0, bigTube, false).rotation.set(Math.PI / 2, 0, Math.PI / 4 * 0 + Math.PI / 2 * 0);
  for (const dx of [-0.28, 0.28]) e.add(new THREE.CylinderGeometry(0.018, 0.018, 1.3, 6), M.dark, dx, 2.0, 0, bigTube, false);
  const bigFil = e.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => new THREE.Vector3((i % 2 ? 1 : -1) * 0.28, 1.45 + i * 0.12, 0))), 60, 0.028, 6), bigGlow, 0, 0, 0, bigTube, false);
  signBoard(g, 'GIANT TUBE', -0.9, 4.55, -4.82, 2.2, 0.5, {bg: '#e9dcc0', fg: '#2f3a6e', sub: 'VERY MUCH NOT TO SCALE'});
  // the kettle (a character: eyes and brows) and the cold glass
  const kettle = new THREE.Group(); kettle.position.set(2.1, 1.05, -2.4); g.add(kettle);
  const kMat = T('#c8cdd2'), kPaint = T('#2f9bb8');
  e.add(new THREE.CylinderGeometry(0.4, 0.46, 0.55, 20), kPaint, 0, 0.3, 0, kettle);
  e.add(new THREE.SphereGeometry(0.4, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), kPaint, 0, 0.57, 0, kettle);
  e.add(new THREE.SphereGeometry(0.06, 8, 6), kMat, 0, 0.98, 0, kettle, false);
  const spout = e.add(new THREE.ConeGeometry(0.1, 0.5, 10), kPaint, -0.5, 0.52, 0, kettle, false); spout.rotation.z = Math.PI / 2 + 0.7;
  e.add(new THREE.TorusGeometry(0.28, 0.04, 8, 16, Math.PI), kMat, 0.35, 0.65, 0, kettle, false).rotation.z = -Math.PI / 2;
  for (const dx of [-0.14, 0.14]) { e.add(new THREE.SphereGeometry(0.1, 12, 10), T('#ffffff'), dx, 0.55, 0.37, kettle, false); e.add(new THREE.SphereGeometry(0.045, 8, 6), T('#1b1822'), dx, 0.55, 0.45, kettle, false);
    e.add(new THREE.BoxGeometry(0.2, 0.04, 0.04), T('#1b1822'), dx, 0.72, 0.4, kettle, false).rotation.z = dx > 0 ? 0.35 : -0.35; }
  const glassG = new THREE.Group(); glassG.position.set(0.55, 1.05, -1.9); g.add(glassG);
  const coldMat = T('#cfe9f6', {transparent: true, opacity: 0.45, side: THREE.DoubleSide});
  const coldGlass = e.add(new THREE.CylinderGeometry(0.24, 0.19, 0.5, 18, 1, true), coldMat, 0, 0.25, 0, glassG, false); coldGlass.userData.ndSkip = true;
  e.add(new THREE.CylinderGeometry(0.19, 0.19, 0.04, 18), coldMat, 0, 0.02, 0, glassG, false);
  const water = e.add(new THREE.CylinderGeometry(0.2, 0.18, 0.3, 14), T('#7fc8f0', {transparent: true, opacity: 0.8}), 0, 0.18, 0, glassG, false); water.scale.y = 0.01;
  const cracks: THREE.Mesh[] = [];
  for (const [rz, y, len] of [[0.5, 0.25, 0.4], [-0.6, 0.3, 0.35], [1.2, 0.15, 0.3], [0.1, 0.3, 0.45]] as [number, number, number][]) { const c = e.add(new THREE.BoxGeometry(0.02, len, 0.02), T('#1b1822'), Math.sin(rz) * 0.2, y, Math.cos(rz) * 0.2, glassG, false); c.rotation.z = rz * 0.5; c.visible = false; cracks.push(c); }
  const stream = e.add(new THREE.CylinderGeometry(0.03, 0.03, 1, 8), T('#7fc8f0', {transparent: true, opacity: 0.85}), 0, 0, 0, g, false); stream.visible = false;
  const kSteam: THREE.Mesh[] = []; for (let i = 0; i < 6; i++) kSteam.push(e.add(new THREE.SphereGeometry(0.11, 10, 8), steamMat.clone(), 0, -50, 0, g, false));
  // mini tubes on a shelf: the filaments that snap one after another
  e.add(e.tbox(5.2, 0.1, 0.6, 1), M.wood, 0.4, 3.0, -4.5, g); for (const dx of [-2.0, 2.8]) e.add(e.tbox(0.08, 0.5, 0.5, 1), M.wood, dx, 2.75, -4.5, g);
  const miniFil: THREE.Mesh[] = [], miniSpark: THREE.Group[] = [];
  const miniGlow = T('#ffe9b0', {emissive: '#ff9a3a', emissiveIntensity: 1});
  for (let i = 0; i < 8; i++) {
    const x = -1.7 + i * 0.6, m = new THREE.Group(); m.position.set(x, 3.05, -4.45); g.add(m);
    e.add(new THREE.CylinderGeometry(0.1, 0.1, 0.12, 10), M.dark, 0, 0.06, 0, m, false);
    const gl = e.add(new THREE.CylinderGeometry(0.14, 0.14, 0.5, 14), bigGlass, 0, 0.4, 0, m, false); gl.userData.ndSkip = true;
    const dm = e.add(new THREE.SphereGeometry(0.14, 14, 8), bigGlass, 0, 0.65, 0, m, false); dm.userData.ndSkip = true;
    const fl = e.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([0, 1, 2, 3, 4].map((k) => new THREE.Vector3((k % 2 ? 1 : -1) * 0.06, 0.2 + k * 0.1, 0))), 20, 0.014, 6), miniGlow, 0, 0, 0, m, false);
    miniFil.push(fl);
    const sp = new THREE.Group(); sp.position.set(0, 0.45, 0.1); m.add(sp); sp.visible = false;
    for (let k = 0; k < 6; k++) { const c = e.add(new THREE.ConeGeometry(0.02, 0.2, 5), popMat, 0, 0, 0, sp, false); c.rotation.z = k / 6 * Math.PI * 2; c.translateY(0.14); }
    miniSpark.push(sp);
  }
  // chalkboard: the lesson
  e.add(e.tbox(3.4, 1.7, 0.1, 1), M.wood, -3.2, 2.9, -4.82, g);
  e.add(new THREE.PlaneGeometry(3.2, 1.5), signTex('COLD START = CRACK', {w: 768, h: 360, bg: '#27453a', fg: '#f4f1ea', border: '#6b4a2a', aged: false}), -3.2, 2.9, -4.76, g, false);
  // clutter: crates, a stool, hanging lamp
  crateG(e, g, T, M, 4.2, 0, -3.4); crateG(e, g, T, M, -4.2, 0, -1.6);
  const lampG = new THREE.Group(); lampG.position.set(0, 5.7, -1.2); g.add(lampG);
  e.add(new THREE.CylinderGeometry(0.012, 0.012, 1.3, 6), M.dark, 0, -0.65, 0, lampG, false); e.add(new THREE.ConeGeometry(0.4, 0.3, 14, 1, true), T('#e9b44c', {side: THREE.DoubleSide}), 0, -1.4, 0, lampG, false);
  e.add(new THREE.SphereGeometry(0.12, 10, 8), T('#fff4d0', {emissive: '#ffd27a', emissiveIntensity: 1}), 0, -1.45, 0, lampG, false);

  return {
    rackTubeMats, panel, lampOn, lampOff, fan, blades, hHand, mHand, sHand, motes, heroTube, heroFil, heroGlow, hg, hd, pop, shards, deadTube, bb, benchBulb, benchBulbMat, bench,
    viewMat, cups, steam, pend, lever, guard, tag, banner, hand, chand, stopwatch, swDial, swMatOk, swMatCrack, swNeedle, swBtn, tenPop, carried, stand, marks, dust, ring, plank, plate,
    bigTube, bigFil, bigGlow, kettle, glassG, water, cracks, stream, kSteam, miniFil, miniSpark, lampG, TUBE_C, miniGlow, signBoard, coldGlass,
  };
}

function crateG(e: ToonEngine, g: THREE.Group, T: TFn, M: Record<string, THREE.Material>, x: number, y: number, z: number) {
  const c = new THREE.Group(); c.position.set(x, y, z); g.add(c);
  e.add(e.tbox(0.9, 0.55, 0.65, 1), M.wood, 0, 0.275, 0, c); e.add(e.tbox(0.7, 0.45, 0.55, 1), M.wood, 0.1, 0.8, 0, c);
  for (let i = 0; i < 3; i++) e.add(new THREE.SphereGeometry(0.09, 8, 6), T('#fff3d8', {emissive: '#ffd27a', emissiveIntensity: 0.3}), -0.25 + i * 0.25, 1.05, 0, c, false);
}
