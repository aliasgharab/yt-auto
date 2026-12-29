// Caption grouping, shared by the captions on screen and the code that keeps faces clear of them.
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

/** the caption shown at frame f, or null before the first word */
export const captionAt = (words: Word[]) => {
  const cs = chunks(words);
  return (f: number): string | null => { let t: string | null = null; for (const c of cs) { if (c.f0 > f) break; t = c.text; } return t && t.replace(/[.,!?]+$/g, ''); };
};
