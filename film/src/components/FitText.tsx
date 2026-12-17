import React, {useLayoutEffect, useState} from 'react';
import {continueRender, delayRender} from 'remotion';

// Text that always fits its box: the font shrinks (never grows) until the text is no wider than `width`,
// uses at most `maxLines` lines and, when `height` is given, is no taller than it. Use it for every text
// that lives in a fixed box (tables, HUD panels, labels, cards, counters, captions, headlines), so a long
// word or number can never run off the frame or into the next element.
//
// Deterministic: the fitted size is measured once per (text, box, font) in the browser after the font
// has loaded (delayRender holds the frame until then) and cached, so it is identical on every frame and
// in every render tab. Long words are never broken: they shrink instead.

export type FitTextProps = {
  text: string;
  width: number; // box width, px
  height?: number; // box height, px (omit: only maxLines limits the height)
  maxLines?: number; // default 2
  fontSize: number; // preferred (largest) size, px
  minFontSize?: number; // default 40% of fontSize; if even this does not fit, this is used
  fontFamily: string;
  fontWeight?: number | string;
  lineHeight?: number; // multiplier, default 1.15
  letterSpacing?: number; // px at the preferred size (scales with the fitted size)
  uppercase?: boolean;
  align?: 'left' | 'center' | 'right';
  valign?: 'top' | 'center' | 'bottom'; // inside `height`, default top
  color?: string;
  style?: React.CSSProperties; // extra text styles (shadow, opacity, translate...)
  boxStyle?: React.CSSProperties; // positioning of the box (position, top, left...)
};

type Fit = {size: number; over: boolean}; // over: even minFontSize does not fit (text overflows its box)
const cache = new Map<string, Fit>();

const keyOf = (p: FitTextProps) =>
  JSON.stringify([
    p.text, p.width, p.height ?? null, p.maxLines ?? 2, p.fontSize, p.minFontSize ?? null, p.fontFamily,
    p.fontWeight ?? 400, p.lineHeight ?? 1.15, p.letterSpacing ?? 0, Boolean(p.uppercase),
  ]);

const fontSpec = (p: FitTextProps, size: number) => {
  const fam = /^["']|,/.test(p.fontFamily) ? p.fontFamily : `"${p.fontFamily}"`;
  return `${p.fontWeight ?? 400} ${size}px ${fam}`;
};

const fontsReady = (p: FitTextProps) => {
  try {
    return document.fonts.check(fontSpec(p, p.fontSize), p.text);
  } catch {
    return true;
  }
};

const measure = (p: FitTextProps): Fit => {
  const maxLines = p.maxLines ?? 2;
  const lh = p.lineHeight ?? 1.15;
  const min = p.minFontSize ?? Math.max(8, Math.round(p.fontSize * 0.4));
  const el = document.createElement('div');
  Object.assign(el.style, {
    position: 'absolute', left: '-100000px', top: '0', visibility: 'hidden', width: `${p.width}px`,
    fontFamily: p.fontFamily, fontWeight: String(p.fontWeight ?? 400), lineHeight: String(lh),
    whiteSpace: 'normal', wordBreak: 'normal', overflowWrap: 'normal', overflow: 'visible',
    textTransform: p.uppercase ? 'uppercase' : 'none',
  });
  el.textContent = p.text;
  document.body.appendChild(el);
  const fits = (s: number) => {
    el.style.fontSize = `${s}px`;
    el.style.letterSpacing = `${((p.letterSpacing ?? 0) * s) / p.fontSize}px`;
    const h = el.scrollHeight;
    const lines = Math.round(h / (s * lh));
    return el.scrollWidth <= p.width + 0.5 && lines <= maxLines && (p.height === undefined || h <= p.height + 0.5);
  };
  let size = p.fontSize;
  let over = false;
  if (!fits(size)) {
    let lo = min;
    let hi = p.fontSize;
    while (hi - lo > 0.5) {
      const mid = (lo + hi) / 2;
      if (fits(mid)) lo = mid;
      else hi = mid;
    }
    size = Math.floor(lo * 2) / 2;
    over = !fits(size);
  }
  el.remove();
  return {size, over};
};

const FitInner: React.FC<FitTextProps & {cacheKey: string}> = ({cacheKey, ...p}) => {
  const [st, setSt] = useState<{fit: Fit | null; handle: number | null}>(() => {
    let fit = cache.get(cacheKey) ?? null;
    if (fit === null && typeof document !== 'undefined' && fontsReady(p)) {
      fit = measure(p);
      cache.set(cacheKey, fit);
    }
    return {fit, handle: fit === null ? delayRender(`FitText: ${p.text.slice(0, 40)}`) : null};
  });

  useLayoutEffect(() => {
    if (st.handle === null) return;
    const handle = st.handle;
    let open = true;
    const finish = () => {
      if (!open) return;
      open = false;
      continueRender(handle);
    };
    document.fonts
      .load(fontSpec(p, p.fontSize), p.text)
      .catch(() => undefined)
      .then(() => document.fonts.ready)
      .then(() => {
        const fit = measure(p);
        cache.set(cacheKey, fit);
        setSt({fit, handle: null});
        finish();
      });
    return finish; // unmounted before measuring: never leave the frame blocked
    // measured once per key: FitText remounts this component when the key changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const size = st.fit?.size ?? p.fontSize;
  const justify = p.valign === 'center' ? 'center' : p.valign === 'bottom' ? 'flex-end' : 'flex-start';
  return (
    // data-fit marks the box for the layout probe (LayoutProbe.tsx); data-fit-overflow: the text is too long
    <div
      data-fit=""
      data-fit-overflow={st.fit?.over ? '1' : undefined}
      style={{
        width: p.width,
        height: p.height,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: justify,
        ...p.boxStyle,
      }}
    >
      <div
        style={{
          fontFamily: p.fontFamily,
          fontWeight: p.fontWeight ?? 400,
          fontSize: size,
          lineHeight: p.lineHeight ?? 1.15,
          letterSpacing: ((p.letterSpacing ?? 0) * size) / p.fontSize,
          textTransform: p.uppercase ? 'uppercase' : undefined,
          textAlign: p.align ?? 'left',
          color: p.color,
          whiteSpace: 'normal',
          wordBreak: 'normal',
          overflowWrap: 'normal',
          ...p.style,
          opacity: st.fit === null ? 0 : p.style?.opacity,
        }}
      >
        {p.text}
      </div>
    </div>
  );
};

export const FitText: React.FC<FitTextProps> = (p) => {
  const key = keyOf(p);
  return <FitInner key={key} cacheKey={key} {...p} />;
};
