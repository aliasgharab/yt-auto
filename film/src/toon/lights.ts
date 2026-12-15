// Light presets (film/TOON.md WORLD). Warm key against violet-blue shade; bright overall (target ~0.64);
// shadows never black. Characters are unlit, so none of this touches their faces.
import {Light} from './engine';

export const LIGHTS: Record<string, Light> = {
  day: {sky: '#cfe3ff', ground: '#8a7fa8', hemi: 1.05, sun: '#fff4e0', sunI: 2.1, az: 70, el: 48,
    fog: '#cfe0f2', fogNear: 60, fogFar: 520, skyTop: '#4f8fe0', skyHor: '#c9def4', sat: 1.1, lift: '#06040c', vig: 0.18},
  golden: {sky: '#ffd9b0', ground: '#6f5f9a', hemi: 1.0, sun: '#ffc27e', sunI: 2.4, az: 125, el: 24,
    fog: '#f4c8a0', fogNear: 45, fogFar: 420, skyTop: '#6f97da', skyHor: '#ffcd94', sunDisc: '#fff0c8', sunSize: 0.012,
    sat: 1.12, gain: '#fff8f0', lift: '#0a0614', vig: 0.2},
  night: {sky: '#5a78d8', ground: '#2c2a66', hemi: 1.0, sun: '#b9d2ff', sunI: 1.2, az: 120, el: 40,
    fog: '#33449a', fogNear: 30, fogFar: 260, skyTop: '#1d2a78', skyHor: '#4a64c4', sat: 1.15, lift: '#0a0c24', vig: 0.24},
  interior: {sky: '#ffe7c4', ground: '#7a6a8c', hemi: 1.15, sun: '#ffd9a0', sunI: 1.6, az: 60, el: 55,
    fog: '#f0d8b8', fogNear: 30, fogFar: 200, skyTop: '#8fb6ee', skyHor: '#f6dcc0', sat: 1.08, lift: '#08060e', vig: 0.2},
  /** a lit stage / cutaway world: bright cool key, violet-blue backdrop haze (still readable, never a dark void) */
  stage: {sky: '#f0e8ff', ground: '#5a4a8c', hemi: 1.25, sun: '#fff2dc', sunI: 1.7, az: 50, el: 58,
    fog: '#6a5ab8', fogNear: 25, fogFar: 140, skyTop: '#2c2a78', skyHor: '#7a68c8', sat: 1.12, lift: '#0a0820', vig: 0.24},
};
