// Topic thumbnails (src/yt_auto/thumbs.py): one frame of the video itself, cropped onto its subject,
// with a 1-3 word headline (one red accent word), an optional sub line, and a red ring or arrow on the
// key detail. film = 1280x720 documentary style (Anton); toon = 1080x1920 Shorts style (Lilita One).
import React from 'react';
import {AbsoluteFill, CalculateMetadataFunction, Img, staticFile} from 'remotion';
import {loadFont as anton} from '@remotion/google-fonts/Anton';
import {loadFont as lilita} from '@remotion/google-fonts/LilitaOne';

const ANTON = anton('normal', {weights: ['400'], subsets: ['latin']}).fontFamily;
const LILITA = lilita('normal', {weights: ['400'], subsets: ['latin']}).fontFamily;
const RED = '#FF2A2A';

export type ThumbSpec = {
  src: string; srcW: number; srcH: number; w: number; h: number; style: 'film' | 'toon';
  crop: {cx: number; cy: number; zoom: number};
  headline: string; accent?: string; sub?: string; place: 'top' | 'bottom' | 'left' | 'right';
  mark?: {x: number; y: number; r: number} | null; arrow?: {x: number; y: number} | null;
};

export const thumbMetadata: CalculateMetadataFunction<ThumbSpec> = ({props}) => ({width: props.w, height: props.h});

export const ThumbCompose: React.FC<ThumbSpec> = (p) => {
  const {w, h, srcW, srcH, crop} = p;
  // cover the frame, then zoom about the crop centre (clamped so the image always covers)
  const s = Math.max(w / srcW, h / srcH) * Math.max(1, crop.zoom);
  const iw = srcW * s, ih = srcH * s;
  const ox = Math.min(0, Math.max(w - iw, w / 2 - crop.cx * iw)), oy = Math.min(0, Math.max(h - ih, h / 2 - crop.cy * ih));
  const map = (x: number, y: number) => [ox + x * iw, oy + y * ih] as const;
  const film = p.style === 'film';
  const font = film ? ANTON : LILITA;
  const words = p.headline.trim().toUpperCase().split(/\s+/);
  const acc = (p.accent ?? '').trim().toUpperCase();
  const side = p.place === 'left' || p.place === 'right';
  const boxW = side ? w * 0.5 : w * 0.9;
  const longest = Math.max(...words.map((x) => x.length), 1);
  const lines = side || words.join(' ').length > 12 ? words : [words.join(' ')];
  const size = Math.min(film ? (side ? 170 : 150) : 230, (boxW / (Math.max(...lines.map((l) => l.length), longest) * (film ? 0.47 : 0.56))));
  const scrim = film
    ? {top: 'linear-gradient(#000c, #0000 55%)', bottom: 'linear-gradient(#0000 45%, #000c)', left: 'linear-gradient(90deg, #000d, #0000 60%)', right: 'linear-gradient(270deg, #000d, #0000 60%)'}[p.place]
    : {top: 'linear-gradient(#0008, #0000 40%)', bottom: 'linear-gradient(#0000 60%, #0008)', left: 'linear-gradient(90deg, #0008, #0000 60%)', right: 'linear-gradient(270deg, #0008, #0000 60%)'}[p.place];
  const pos: React.CSSProperties = {
    top: {top: h * (film ? 0.05 : 0.1), left: w * 0.05, right: w * 0.05, alignItems: 'center'},
    bottom: {bottom: h * (film ? 0.06 : 0.22), left: w * 0.05, right: w * 0.05, alignItems: 'center'},
    left: {top: 0, bottom: 0, left: w * 0.04, width: boxW, justifyContent: 'center', alignItems: 'flex-start'},
    right: {top: 0, bottom: 0, right: w * 0.04, width: boxW, justifyContent: 'center', alignItems: 'flex-end'},
  }[p.place];
  const mark = p.mark ? (() => { const [x, y] = map(p.mark.x, p.mark.y); return {x, y, r: Math.max(40, p.mark.r * iw)}; })() : null;
  const arrow = p.arrow ? map(p.arrow.x, p.arrow.y) : null;
  // arrow starts on the text side
  const from = arrow ? ({top: [arrow[0] - w * 0.12, h * 0.3], bottom: [arrow[0] - w * 0.12, h * 0.7], left: [w * 0.42, arrow[1] + h * 0.12], right: [w * 0.58, arrow[1] + h * 0.12]}[p.place] as [number, number]) : null;
  return (
    <AbsoluteFill style={{backgroundColor: '#000', overflow: 'hidden'}}>
      <Img src={staticFile(p.src)} style={{position: 'absolute', left: ox, top: oy, width: iw, height: ih, filter: film ? 'saturate(1.15) contrast(1.1) brightness(1.05)' : 'saturate(1.2) contrast(1.06)'}} />
      <AbsoluteFill style={{background: scrim}} />
      {film ? <AbsoluteFill style={{background: 'radial-gradient(ellipse at center, #0000 55%, #0009)'}} /> : null}
      <svg width={w} height={h} style={{position: 'absolute', inset: 0}}>
        <defs><filter id="g"><feGaussianBlur stdDeviation="6" /></filter></defs>
        {mark ? (
          <g>
            <ellipse cx={mark.x} cy={mark.y} rx={mark.r * 1.12} ry={mark.r} fill="none" stroke={RED} strokeWidth={film ? 16 : 22} opacity={0.6} filter="url(#g)" />
            <ellipse cx={mark.x} cy={mark.y} rx={mark.r * 1.12} ry={mark.r} fill="none" stroke={RED} strokeWidth={film ? 12 : 18}
              transform={`rotate(-8 ${mark.x} ${mark.y})`} />
          </g>
        ) : null}
        {arrow && from ? (() => {
          const [x1, y1] = from, [x2, y2] = arrow, a = Math.atan2(y2 - y1, x2 - x1), L = film ? 46 : 70, sw = film ? 18 : 26;
          const ex = x2 - Math.cos(a) * (mark ? mark.r * 1.15 : 20), ey = y2 - Math.sin(a) * (mark ? mark.r * 1.15 : 20);
          return (
            <g stroke="#120f16" strokeWidth={sw + 10} strokeLinecap="round" fill={RED}>
              <line x1={x1} y1={y1} x2={ex} y2={ey} />
              <line x1={x1} y1={y1} x2={ex} y2={ey} stroke={RED} strokeWidth={sw} />
              <polygon points={`${ex + Math.cos(a) * L * 0.6},${ey + Math.sin(a) * L * 0.6} ${ex + Math.cos(a + 2.5) * L},${ey + Math.sin(a + 2.5) * L} ${ex + Math.cos(a - 2.5) * L},${ey + Math.sin(a - 2.5) * L}`}
                strokeWidth={6} stroke="#120f16" />
            </g>
          );
        })() : null}
      </svg>
      <div style={{position: 'absolute', display: 'flex', flexDirection: 'column', gap: size * 0.05, ...pos}}>
        <div style={{transform: film ? 'none' : 'rotate(-3deg)', textAlign: side ? (p.place === 'left' ? 'left' : 'right') : 'center'}}>
          {lines.map((line, i) => (
            <div key={i} style={{fontFamily: font, fontSize: size, lineHeight: film ? 0.98 : 1.0, letterSpacing: film ? 2 : 1, whiteSpace: 'nowrap',
              WebkitTextStroke: `${film ? 10 : 22}px #120f16`, paintOrder: 'stroke fill', textShadow: film ? '0 6px 24px #000a' : '0 10px 0 #0006'}}>
              {line.split(' ').map((wd, k) => (
                <span key={k} style={{color: wd.replace(/[^A-Z0-9$%!?]/g, '') === acc.replace(/[^A-Z0-9$%!?]/g, '') ? RED : '#ffffff'}}>{k ? ' ' : ''}{wd}</span>
              ))}
            </div>
          ))}
        </div>
        {p.sub ? (
          <div style={{fontFamily: font, fontSize: size * 0.34, color: film ? '#ffd9a0' : '#ffffff', letterSpacing: 2, whiteSpace: 'nowrap',
            WebkitTextStroke: `${film ? 5 : 10}px #120f16`, paintOrder: 'stroke fill', textAlign: side ? (p.place === 'left' ? 'left' : 'right') : 'center'}}>
            {p.sub.toUpperCase()}
          </div>
        ) : null}
      </div>
    </AbsoluteFill>
  );
};

export const THUMB_DEFAULTS: ThumbSpec = {
  src: 'thumbs/example.png', srcW: 1080, srcH: 1920, w: 1080, h: 1920, style: 'toon', crop: {cx: 0.5, cy: 0.45, zoom: 1.2},
  headline: 'FREE CALLS', accent: 'FREE', sub: 'with a toy whistle', place: 'top', mark: null, arrow: null,
};
