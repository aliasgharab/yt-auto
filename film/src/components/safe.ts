// Safe areas: every piece of text must sit inside these, so nothing is cut at a frame edge, hidden
// under the letterbox bars, or covered by the YouTube Shorts UI (title, description, buttons).
//
//   SAFE_WIDE  16:9 films (1920x1080): clear of the edges and of the letterbox bars (BAR = 54)
//   SAFE_TALL  9:16 Shorts (1080x1920): clear of the Shorts top bar and the bottom title/description/buttons

export type Margins = {left: number; right: number; top: number; bottom: number};
export type Box = {x: number; y: number; w: number; h: number};

export const SAFE_WIDE: Margins = {left: 96, right: 96, top: 64, bottom: 64};
export const SAFE_TALL: Margins = {left: 72, right: 72, top: 180, bottom: 360};

export const safeMargins = (width: number, height: number): Margins => (height > width ? SAFE_TALL : SAFE_WIDE);

// The whole safe rectangle of a frame.
export const safeRect = (width: number, height: number, m: Margins = safeMargins(width, height)): Box => ({
  x: m.left,
  y: m.top,
  w: width - m.left - m.right,
  h: height - m.top - m.bottom,
});

// Shrink a box to the safe area if it is bigger, then move it inside (keeps its size where possible).
export const clampBox = (b: Box, width: number, height: number, m: Margins = safeMargins(width, height)): Box => {
  const s = safeRect(width, height, m);
  const w = Math.min(b.w, s.w);
  const h = Math.min(b.h, s.h);
  const x = Math.min(Math.max(b.x, s.x), s.x + s.w - w);
  const y = Math.min(Math.max(b.y, s.y), s.y + s.h - h);
  return {x, y, w, h};
};

export const insideSafe = (b: Box, width: number, height: number, m: Margins = safeMargins(width, height)): boolean => {
  const s = safeRect(width, height, m);
  return b.x >= s.x && b.y >= s.y && b.x + b.w <= s.x + s.w && b.y + b.h <= s.y + s.h;
};

// Two boxes overlap (with an optional gap that must stay free between them).
export const overlaps = (a: Box, b: Box, gap = 0): boolean =>
  a.x < b.x + b.w + gap && b.x < a.x + a.w + gap && a.y < b.y + b.h + gap && b.y < a.y + a.h + gap;
