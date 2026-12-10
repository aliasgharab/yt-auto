import React from 'react';
import {AbsoluteFill} from 'remotion';
import {applyLook, C, LOOK} from '../../theme';
import {LOOKS} from '../../looks';
import {LookFx} from '../../components/LookFx';
import {Hero} from '../../components/Hero';
import {Glow, Marker} from '../../components/Primitives';

// The per-video thumbnail for the documentary films. The channel avatar and banner are toon art now:
// src/toons/brand/Brand.tsx. Render stills at frame 30 (markers are fully drawn by then).
export const CHANNEL = {name: 'ERRATA', tagline: 'Real people. Real tricks. One twist.'};

// Each exported component calls applyLook() first: children (and their LOOK fonts) are created
// by the caller before Frame itself renders.
const Frame: React.FC<{w: number; h: number; children: React.ReactNode}> = ({w, h, children}) => {
  return (
    <LookFx look="documentary">
      <AbsoluteFill style={{background: C.bgDark}}>
        <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} style={{position: 'absolute', inset: 0}}>
          {children}
        </svg>
      </AbsoluteFill>
    </LookFx>
  );
};

// A big shaded head on its own (avatar).
const Head: React.FC<{cx: number; cy: number; r: number; brow?: number}> = ({cx, cy, r, brow = 0.5}) => {
  const k = r / 62;
  const eye = (dx: number) => <circle cx={cx + dx * k} cy={cy - 6 * k} r={6.5 * k} fill={C.heroFace} />;
  const b = (dx: number, inner: 1 | -1) => {
    const x = cx + dx * k;
    const y = cy - 28 * k;
    return <path d={`M${x - 12 * k},${y + (inner < 0 ? -brow * 8 : brow * 3.5) * k} L${x + 12 * k},${y + (inner < 0 ? brow * 3.5 : -brow * 8) * k}`} stroke={C.heroFace} strokeWidth={5.5 * k} strokeLinecap="round" />;
  };
  return (
    <g>
      <defs>
        <radialGradient id="headShade" cx="0.38" cy="0.32" r="0.75">
          <stop offset="0" stopColor="#FFFFFF" />
          <stop offset="0.45" stopColor={C.hero} />
          <stop offset="1" stopColor="#5E5E62" />
        </radialGradient>
      </defs>
      <circle cx={cx} cy={cy} r={r} fill="url(#headShade)" />
      {eye(-14)}
      {eye(16)}
      {b(-14, 1)}
      {b(16, -1)}
      <path d={`M${cx - 12 * k},${cy + 30 * k} Q${cx + 2 * k},${cy + 24 * k} ${cx + 16 * k},${cy + 30 * k}`} stroke={C.heroFace} strokeWidth={5 * k} fill="none" strokeLinecap="round" />
    </g>
  );
};

// Per-video thumbnail: one big word circled in red, one short red line, the Hero looking at it.
export type ThumbProps = {word: string; line?: string; brow?: number; variant?: 'circle' | 'face' | 'stamp'};
// Three layouts for YouTube's thumbnail Test & Compare:
//   circle — the word circled in red, Hero looking at it (default)
//   face   — huge worried head on the left, red word + white line on the right
//   stamp  — the word on an evidence sheet with a red stamped line across it
export const Thumbnail: React.FC<ThumbProps> = ({word, line = '', brow = 0.6, variant = 'circle'}) => {
  applyLook(LOOKS.documentary);
  const w = word.toUpperCase();
  if (variant === 'face') {
    const size = Math.min(210, 600 / Math.max(1, w.length * 0.47));
    return (
      <Frame w={1280} h={720}>
        <Glow x={250} y={120} r={700} color={C.lamp} opacity={0.35} />
        <Head cx={330} cy={400} r={250} brow={brow + 0.2} />
        <text x={940} y={360} textAnchor="middle" fontFamily={LOOK.display} fontSize={size} fill={C.accent} letterSpacing={3}
          style={{filter: `drop-shadow(0 0 18px ${C.accent}88)`}}>
          {w}
        </text>
        {line ? (
          <text x={940} y={480} textAnchor="middle" fontFamily={LOOK.font} fontWeight={700} fontSize={58} fill={C.white} letterSpacing={3}>
            {line.toUpperCase()}
          </text>
        ) : null}
      </Frame>
    );
  }
  if (variant === 'stamp') {
    const size = Math.min(170, 560 / Math.max(1, w.length * 0.5));
    return (
      <Frame w={1280} h={720}>
        <Glow x={640} y={60} r={900} color={C.lamp} opacity={0.4} />
        <g transform="rotate(-3 560 380)">
          <rect x={170} y={110} width={780} height={520} fill="#CFCFD2" />
          <text x={220} y={190} fontFamily={LOOK.font} fontWeight={700} fontSize={36} fill="#3A3A3E" letterSpacing={4}>
            CASE FILE
          </text>
          <text x={560} y={400} textAnchor="middle" fontFamily={LOOK.mono} fontWeight={700} fontSize={size} fill="#1A1A1C">
            {w}
          </text>
          {line ? (
            <g transform="rotate(-8 560 520)">
              <rect x={260} y={470} width={600} height={100} fill="none" stroke={C.accent} strokeWidth={9} />
              <text x={560} y={542} textAnchor="middle" fontFamily={LOOK.display} fontSize={62} fill={C.accent} letterSpacing={4}>
                {line.toUpperCase()}
              </text>
            </g>
          ) : null}
        </g>
        <Hero x={1110} y={800} scale={1.3} pose="stand" facing={-1} brow={brow} mouth={-0.3} />
      </Frame>
    );
  }
  const size = Math.min(230, 640 / Math.max(1, w.length * 0.47));
  const textW = w.length * size * 0.47;
  const cx = 420;
  const cy = 330 - size * 0.38;
  return (
    <Frame w={1280} h={720}>
      <Glow x={1100} y={80} r={800} color={C.lamp} opacity={0.35} />
      <Hero x={1060} y={800} scale={1.5} pose="stand" facing={-1} brow={brow} mouth={-0.3} />
      <text x={cx} y={330} textAnchor="middle" fontFamily={LOOK.display} fontSize={size} fill={C.white} letterSpacing={3}>
        {w}
      </text>
      <Marker x={cx} y={cy} rx={textW * 0.6} ry={size * 0.75} from={0} seed={4} />
      {line ? (
        <text x={cx} y={540} textAnchor="middle" fontFamily={LOOK.font} fontWeight={700} fontSize={64} fill={C.accent} letterSpacing={3}>
          {line.toUpperCase()}
        </text>
      ) : null}
    </Frame>
  );
};
