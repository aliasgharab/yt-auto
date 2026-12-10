// Channel art for Errata in the toon style: the avatar (800x800) and the banner (2560x1440).
// Both are stills of the brand set (set.ts) at golden hour, with our own cast as 2D cards and the
// channel's ONE red hand-drawn ring (#FF2A2A) drawn over the frame. Render with --gl=swangle (CPU).
import React from 'react';
import {AbsoluteFill} from 'remotion';
import {Actor, EngineOpts, Light} from '../../toon/engine';
import {drawToon, Expr, INK, Outfit, Pose, poseKey} from '../../toon/cast';
import {CAPTION_FONT, ToonCanvas, ToonShort} from '../../toon/ToonCanvas';
import {LIGHTS} from '../../toon/lights';
import {V3} from '../../toon/motion';
import {buildSet, SIDEWALK} from './set';

export const ACCENT = '#FF2A2A';
export const TAGLINE = 'Real people. Real tricks. One twist.';

// ---------- cast (our own characters, not anyone real) ----------
const CAST: Record<string, Outfit> = {
  // every hat sits on the crown so the brows always show (film/TOON.md CHARACTERS)
  host: {shirt: '#2fa39a', pants: '#30406b', hat: 'capBack', hatCol: '#f2b33d', hatLift: 0.14},
  shock: {shirt: '#7a4fc2', pants: '#5c5a66', hair: 'curly', hairCol: '#c8752e', size: 'teen'},
  kid: {shirt: '#e86aa0', pants: '#3a3a48', hair: 'curly', hairCol: '#2d2018', size: 'kid'},
  whistler: {shirt: '#4ab3d9', shirt2: '#ffffff', pattern: 'stripes', pants: '#6b4a7a', hat: 'capBack', hatCol: '#2f5fb0', hatLift: 0.14},
  grocer: {shirt: '#8ec7e6', shirt2: '#fbf6ea', pattern: 'apron', pants: '#4a4152', hair: 'curly', hairCol: '#8a8590', moustache: true, size: 'big'},
};
const card = (id: string, p: V3, pose: Pose, extra: Partial<Actor> = {}): Actor => {
  const ps: Pose = {blink: 0, ...pose};
  return {key: poseKey(id, ps), draw: (g) => drawToon(g, CAST[id], ps), x: p[0], y: p[1], z: p[2], ...extra};
};

/** A hand-drawn marker loop: one turn plus a short overshoot that spirals just outside the start. */
export const ringPath = (cx: number, cy: number, rx: number, ry: number, seed = 1, tilt = -0.05) => {
  const n = 120, a0 = 2.25 + seed * 0.13, span = Math.PI * 2 * 1.07, pts: string[] = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n, a = a0 - span * u, w = 0.985 + 0.03 * Math.sin(a * 3 + seed) + 0.045 * u;
    const x = Math.cos(a) * rx * w, y = Math.sin(a) * ry * w;
    pts.push(`${(cx + x * Math.cos(tilt) - y * Math.sin(tilt)).toFixed(1)},${(cy + x * Math.sin(tilt) + y * Math.cos(tilt)).toFixed(1)}`);
  }
  return `M${pts.join(' L')}`;
};
/** The ring as drawn on channel art: a soft drop shadow, a thin ink edge, then the red stroke. */
export const Ring: React.FC<{cx: number; cy: number; rx: number; ry: number; w: number; seed?: number}> = ({cx, cy, rx, ry, w, seed = 1}) => {
  const d = ringPath(cx, cy, rx, ry, seed);
  return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} stroke="rgba(20,12,24,.28)" strokeWidth={w + w * 0.5} transform={`translate(0 ${w * 0.45})`} />
      <path d={d} stroke={INK} strokeWidth={w + Math.max(5, w * 0.42)} />
      <path d={d} stroke={ACCENT} strokeWidth={w} />
    </g>
  );
};

// ---------- the avatar ----------
// One white face with clear brows, big enough to read in YouTube's ~98 px circle, inside the red ring,
// against the warm sunset at the end of the street (heavy depth of field turns the set into soft colour).
const AVATAR_LIGHT: Light = {...LIGHTS.golden, az: -90, el: 7, skyTop: '#f2a27a', skyHor: '#ffd49a', fog: '#f6c79c', fogNear: 20, fogFar: 260,
  sunDisc: '#fff0c8', sunSize: 0.0035, sat: 1.1, vig: 0.12};
type AvatarProps = {expr?: Expr; who?: string; look?: number; arms?: 'hang' | 'cross' | 'hip'};
const avatarShort = ({expr = 'sly', who = 'host', look = 0, arms = 'hip'}: AvatarProps): ToonShort => ({
  build: (e) => { buildSet(e); return () => undefined; },
  frame: () => ({
    cam: {pos: [0, 1.17, 5.93], look: [0, 1.1, 0], fov: 25, roll: 0},
    light: AVATAR_LIGHT, dof: {focus: 1.93, cinf: 26, near: 1}, shadowAt: [0, 0, 0],
    actors: [card(who, [0, 0, 4], {expr, look, armL: arms, armR: arms, headTilt: -3}, {blob: false})],
  }),
});
const AVATAR_OPTS: EngineOpts = {cardScale: 2};
export const ToonAvatar: React.FC<AvatarProps> = (props) => {
  const short = React.useMemo(() => avatarShort(props), [props]);
  return (
    <AbsoluteFill style={{backgroundColor: '#ffd49a'}}>
      <ToonCanvas short={short} width={800} height={800} opts={AVATAR_OPTS} />
      <svg width={800} height={800} viewBox="0 0 800 800" style={{position: 'absolute', inset: 0}}>
        <Ring cx={400} cy={396} rx={322} ry={312} w={26} seed={2} />
      </svg>
    </AbsoluteFill>
  );
};

// ---------- the banner ----------
// 2560x1440. YouTube shows the full frame on TVs, a 2560x423 strip on desktop and only the centre
// 1546x423 (x 507-2053, y 508-932) on phones: the title, ring, tagline and two of the cast live there.
const BANNER_LIGHT: Light = {...LIGHTS.golden, az: -82, el: 11, hemi: 1.2, sunSize: 0.0012, fogNear: 40, fogFar: 420, shadowExt: 40, vig: 0.14};
const BANNER: ToonShort = {
  build: (e) => { buildSet(e); return () => undefined; },
  frame: () => ({
    cam: {pos: [0, 0.95, 10.25], look: [0, 0.4, -30], fov: 30, roll: 0},
    light: BANNER_LIGHT, dof: {focus: 10.25, cinf: 3.5, near: 1}, shadowAt: [0, 0, -6],
    actors: [
      card('host', [-2.6, SIDEWALK, 0], {expr: 'sly', look: 0.5, armL: 'hip', armR: 'point', headTilt: -4}),
      card('shock', [2.45, SIDEWALK, 1.0], {expr: 'shock', look: -0.4, armL: 'up', armR: 'up', headTilt: 5}),
      card('kid', [-3.7, SIDEWALK, 1.25], {expr: 'laugh', look: 0.4, armL: 'wave', armR: 'hip'}),
      card('whistler', [3.7, SIDEWALK, 1.0], {expr: 'whistle', look: -0.3, armL: 'hip', armR: 'hang', props: ['whistle']}),
      card('grocer', [-4.3, SIDEWALK, -2.75], {expr: 'grin', look: 0.3, armL: 'hip', armR: 'hold', props: ['coin'], propHand: 'R'}),
    ],
  }),
};
const BANNER_OPTS: EngineOpts = {cardScale: 1.25};
export const ToonBanner: React.FC = () => (
  <AbsoluteFill style={{backgroundColor: '#ffcd94'}}>
    <ToonCanvas short={BANNER} width={2560} height={1440} opts={BANNER_OPTS} />
    <svg width={2560} height={1440} viewBox="0 0 2560 1440" style={{position: 'absolute', inset: 0}}>
      <text x={1280} y={752} textAnchor="middle" fontFamily={CAPTION_FONT} fontSize={212} letterSpacing={6}
        fill="rgba(20,12,24,.3)" stroke="rgba(20,12,24,.3)" strokeWidth={30} strokeLinejoin="round" transform="translate(0 10)">ERRATA</text>
      <text x={1280} y={752} textAnchor="middle" fontFamily={CAPTION_FONT} fontSize={212} letterSpacing={6}
        fill="#ffffff" stroke={INK} strokeWidth={30} strokeLinejoin="round" paintOrder="stroke">ERRATA</text>
      <Ring cx={1280} cy={676} rx={485} ry={140} w={20} seed={1} />
      <text x={1280} y={906} textAnchor="middle" fontFamily={CAPTION_FONT} fontSize={66} letterSpacing={1.5}
        fill="#ffffff" stroke={INK} strokeWidth={14} strokeLinejoin="round" paintOrder="stroke">{TAGLINE}</text>
    </svg>
  </AbsoluteFill>
);
