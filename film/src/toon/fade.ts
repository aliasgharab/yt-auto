// Fading badly framed characters out (film/TOON.md CHARACTERS: "Actors fade, never pop"). One shared version: until
// 2026-12-29 every Short had its own copy, and they strobed (solid / see-through on alternate frames) or left a
// character standing half-transparent for seconds.
import * as THREE from 'three';
import {Cam, clamp, E} from './motion';

export type HeadBox = {id: string; p: [number, number, number]; r: number; moving?: boolean};
export type Caption = (f: number) => string | null;
const W = 1080, H = 1920;
const pc = new THREE.PerspectiveCamera(40, W / H, 0.05, 2500);

/** Is this head framed badly: cut by a frame edge, under the caption, or wider than 58% of the frame? */
export const badlyFramed = (c: Cam, h: HeadBox, cap: string | null): boolean => {
  pc.position.set(...c.pos); pc.up.set(0, 1, 0); pc.lookAt(...c.look); pc.rotateZ((c.roll * Math.PI) / 180);
  pc.fov = c.fov; pc.updateProjectionMatrix(); pc.updateMatrixWorld();
  const v = new THREE.Vector3(...h.p).applyMatrix4(pc.matrixWorldInverse);
  if (v.z > -0.1) return true;                                              // at or behind the lens
  const k = H / 2 / Math.tan((c.fov * Math.PI) / 360) / -v.z, x = W / 2 + v.x * k, y = H / 2 - v.y * k, r = h.r * k;
  if (x + r < 0 || x - r > W || y + r < 0 || y - r > H) return false;       // off screen: nothing to hide
  if (2 * r > 0.58 * W) return true;
  const capW = cap ? Math.min(W - 144, cap.length * 54 + 40) : 0;
  if (cap && y + r * 0.85 > 1240 && y - r * 0.85 < 1362 && Math.abs(x - W / 2) < capW / 2 + r * 0.8) return true;
  return !h.moving && r > 40 && Math.max(r - x, x + r - W, r - y, y + r - H) > 0.12 * r;
};

export const FADE = 7;             // frames a fade takes
const BLIP = 6, REST = 24;         // shorter bad spells are left alone (toon_faces.mjs ignores them too: hiding them would blink); shorter good gaps between bad spells stay hidden

/** Bad frames -> alpha per frame. A character is either there or not: it only passes through half-transparent during
 *  one FADE, and never comes back for less than REST frames, so nothing flickers. */
export const fadeCurve = (bad: ArrayLike<number | boolean>): Float32Array => {
  const n = bad.length, hide = Uint8Array.from({length: n}, (_, i) => (bad[i] ? 1 : 0));
  const runs = (val: number, max: number, inner: boolean) => {
    for (let i = 0; i < n;) {
      let j = i; while (j < n && hide[j] === hide[i]) j++;
      if (hide[i] === val && j - i < max && (!inner || (i > 0 && j < n))) hide.fill(1 - val, i, j);
      i = j;
    }
  };
  runs(0, REST, true); runs(1, BLIP, false);
  const near = new Float32Array(n).fill(1e6);                               // frames to the nearest hidden frame
  for (let i = 0, d = 1e6; i < n; i++) { d = hide[i] ? 0 : d + 1; near[i] = d; }
  for (let i = n - 1, d = 1e6; i >= 0; i--) { d = hide[i] ? 0 : d + 1; near[i] = Math.min(near[i], d); }
  return near.map((d) => E.smooth(clamp(d / FADE)));
};

/** alpha(key, f) for every character, worked out once for the whole Short.
 *  `headsAt(f)` = every head of frame f BEFORE fading; the key is the id, plus '#2', '#3' for repeats of an id. */
export const makeFades = (duration: number, camAt: (f: number) => Cam, headsAt: (f: number) => HeadBox[], captionAt: Caption = () => null) => {
  let curves: Map<string, Float32Array> | null = null;
  return (key: string, f: number): number => {
    if (!curves) {
      const bad = new Map<string, Uint8Array>();
      for (let g = 0; g < duration; g++) {
        const c = camAt(g), cap = captionAt(g);
        headKeys(headsAt(g)).forEach(([k, h]) => { if (!bad.has(k)) bad.set(k, new Uint8Array(duration)); if (badlyFramed(c, h, cap)) (bad.get(k) as Uint8Array)[g] = 1; });
      }
      curves = new Map([...bad].map(([k, b]) => [k, fadeCurve(b)]));
    }
    return curves.get(key)?.[Math.max(0, Math.min(duration - 1, Math.round(f)))] ?? 1;
  };
};
export const headKeys = (hs: HeadBox[]): [string, HeadBox][] => {
  const seen: Record<string, number> = {};
  return hs.map((h) => { const n = (seen[h.id] = (seen[h.id] ?? 0) + 1); return [n > 1 ? `${h.id}#${n}` : h.id, h]; });
};
