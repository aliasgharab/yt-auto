// 1-2 word captions on word timings, hard swaps with an 88 -> 100% pop (film/TOON.md CAPTIONS).
import React from 'react';
import {useCurrentFrame} from 'remotion';
import {CAPTION_FONT} from './ToonCanvas';

export type Word = {w: string; s: number; e: number; f: number};

/** Group words into 1-2 word chunks: short words ride with their neighbour, long words go alone. */
export const chunks = (words: Word[]) => {
  const out: {text: string; f0: number}[] = [];
  for (let i = 0; i < words.length; i++) {
    const a = words[i].w.replace(/^"|"$/g, ''), b = words[i + 1]?.w.replace(/^"|"$/g, '');
    const endsSentence = /[.,!?]$/.test(a);
    if (b && !endsSentence && (a.length <= 4 || b.length <= 3) && (a + b).length <= 12) { out.push({text: `${a} ${b}`, f0: words[i].f}); i++; }
    else out.push({text: a, f0: words[i].f});
  }
  return out;
};

export const ToonCaptions: React.FC<{words: Word[]; accent?: string[]; y?: number}> = ({words, accent = [], y = 1300}) => {
  const f = useCurrentFrame();
  const cs = chunks(words);
  const i = cs.findIndex((c, k) => f >= c.f0 && (k === cs.length - 1 || f < cs[k + 1].f0));
  if (i < 0) return null;
  const c = cs[i], age = f - c.f0, pop = age < 4 ? 0.88 + 0.12 * (age / 4) : 1;
  const text = c.text.replace(/[.,!?]+$/g, '');
  const hot = accent.some((a) => text.toLowerCase().includes(a));
  return (
    <div style={{position: 'absolute', left: 72, right: 72, top: y - 80, height: 160, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
      <div style={{fontFamily: CAPTION_FONT, fontSize: 104, lineHeight: 1, color: hot ? '#FF2A2A' : '#ffffff', transform: `scale(${pop})`,
        WebkitTextStroke: '14px #120f16', paintOrder: 'stroke fill', textShadow: '0 8px 0 rgba(0,0,0,.35)', whiteSpace: 'nowrap', letterSpacing: 1}}>
        {text}
      </div>
    </div>
  );
};
