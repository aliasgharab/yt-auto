import React, {useLayoutEffect, useState} from 'react';
import {continueRender, delayRender, Internals, useVideoConfig} from 'remotion';

// Layout probe: only active when a render sets the env variable LAYOUT_PROBE (scripts/probe.mjs does,
// with imageFormat 'none', so no screenshot is taken). In normal renders and in the Studio it renders
// nothing and does nothing.
//
// On every frame it waits until the frame is fully ready (every other delayRender handle cleared), then
// logs one line `__LP__{json}` to the browser console, which probe.mjs collects:
//   h  a hash of the visible DOM (frame fingerprint: equal hash = equal pixels, used to re-render only the
//      frames a repair changed), plus the media the frame uses (img/video srcs) and whether it has a canvas
//      (canvas pixels are not in the DOM, so such frames are never trusted as unchanged)
//   au what each <Audio> plays on this frame (markers from scripts/probe-media.mjs, probe bundles only):
//      the soundtrack's fingerprint, kept out of the frame hash
//   L  on sampled frames (LAYOUT_EVERY, default 12): the on-screen box of every visible piece of text
//      (FitText, HTML and raw SVG <text> alike, after every CSS/SVG transform such as a Cam push-in), the
//      area that clips it, its rendered font size and opacity, the boxes of faces (Hero's head) and media,
//      and whether something opaque is drawn over it. The checks themselves run in Python
//      (src/yt_auto/layout.py).
//
// Mounted once per composition (LookFx, ShortCut). Components can mark things for it:
//   data-face="hero|shadow"   a head (text must not sit on it)
//   data-fit / data-fit-overflow   a FitText box (overflow = even minFontSize does not fit)

type Win = Window & {
  remotion_delayRenderHandles?: number[];
  remotion_envVariables?: string;
};

const env = (): Record<string, string> => {
  try {
    const w = window as Win;
    return w.remotion_envVariables ? JSON.parse(w.remotion_envVariables) : {};
  } catch {
    return {};
  }
};

const PROBE = typeof window !== 'undefined' && env().LAYOUT_PROBE === '1';
const EVERY = Math.max(1, Number(typeof window !== 'undefined' ? env().LAYOUT_EVERY : 12) || 12);
const FIRST = Number(typeof window !== 'undefined' ? env().LAYOUT_FIRST : 0) || 0; // layout on FIRST + k * EVERY

// ---------------------------------------------------------------- fingerprint

// cyrb53: fast 53-bit string hash (public domain)
const hash = (s: string): string => {
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 2654435761);
    h2 = Math.imul(h2 ^ c, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (h2 >>> 0).toString(16).padStart(8, '0') + (h1 >>> 0).toString(16).padStart(8, '0');
};

const hiddenByStyle = (el: Element): boolean => {
  const st = (el as HTMLElement).style;
  if (!st) return false;
  return st.display === 'none' || st.opacity === '0';
};

// Serialise the visible DOM: tags, attributes and text, skipping subtrees hidden by inline styles
// (premounted sequences are display:none) and our own marker. Generated ids (React useId: their numbers
// depend on mount order, which differs between render tabs) are renamed by order of appearance.
const fingerprint = (root: Element) => {
  const out: string[] = [];
  const media: string[] = [];
  const audio: string[] = [];
  let canvas = 0;
  const walk = (n: Node) => {
    if (n.nodeType === 3) {
      const t = n.nodeValue ?? '';
      if (t.trim()) out.push('"', t);
      return;
    }
    if (n.nodeType !== 1) return;
    const el = n as Element;
    const au = el.getAttribute('data-audio');
    if (au !== null) {
      audio.push(au); // sound, not picture: kept out of the frame hash
      return;
    }
    const tag = el.tagName.toLowerCase();
    if (tag === 'script' || tag === 'noscript' || el.hasAttribute('data-layout-probe') || hiddenByStyle(el)) return;
    if (tag === 'canvas') canvas++;
    if (tag === 'img' || tag === 'video' || tag === 'image' || tag === 'source') {
      const src = el.getAttribute('src') || el.getAttribute('href') || el.getAttribute('xlink:href');
      if (src) media.push(src);
    }
    out.push('<', tag);
    for (const a of Array.from(el.attributes)) if (a.value !== '') out.push(' ', a.name, '=', a.value);
    out.push('>');
    el.childNodes.forEach(walk);
    out.push('</>');
  };
  walk(root);
  const s = out.join('');
  const ids = new Map<string, string>();
  for (const m of s.matchAll(/ id=([^ >]+)>?/g)) {
    const id = m[1].replace(/>$/, '');
    if (!ids.has(id)) ids.set(id, `@${ids.size}`);
  }
  // rename the ids where they are defined and where they are referenced: url(#id), href=#id
  const norm = s.replace(/( id=|url\(#|url\("#|href=#)([^ >)"]+)/g, (all, pre: string, id: string) => (ids.has(id) ? pre + ids.get(id) : all));
  return {h: hash(norm), media: Array.from(new Set(media)), audio, canvas, dump: env().LAYOUT_DUMP === '1' ? norm : undefined};
};

// ---------------------------------------------------------------- layout

type Box = [number, number, number, number]; // x, y, w, h (composition px)

const rnd = (v: number) => Math.round(v * 10) / 10;
const box = (r: DOMRect | {left: number; top: number; width: number; height: number}): Box => [rnd(r.left), rnd(r.top), rnd(r.width), rnd(r.height)];
const inter = (a: Box, b: Box): Box => {
  const x = Math.max(a[0], b[0]);
  const y = Math.max(a[1], b[1]);
  const w = Math.min(a[0] + a[2], b[0] + b[2]) - x;
  const h = Math.min(a[1] + a[3], b[1] + b[3]) - y;
  return w > 0 && h > 0 ? [x, y, w, h] : [x, y, 0, 0];
};

const alphaOf = (color: string): number => {
  if (!color || color === 'none' || color === 'transparent') return 0;
  const m = color.match(/rgba?\(([^)]+)\)/);
  if (!m) return 1; // url(#gradient), named colours...
  const p = m[1].split(/[ ,/]+/).filter(Boolean);
  return p.length >= 4 ? Number(p[3]) : 1;
};

// Opacity from this element up to the root (CSS opacity and the SVG opacity attribute are the same
// property), and whether anything on the way hides it.
const chain = (el: Element): {o: number; hidden: boolean; blend: boolean} => {
  let o = 1;
  let blend = false;
  for (let e: Element | null = el; e && e !== document.documentElement; e = e.parentElement) {
    const cs = getComputedStyle(e);
    if (cs.display === 'none') return {o: 0, hidden: true, blend};
    o *= Number(cs.opacity);
    if (cs.mixBlendMode && cs.mixBlendMode !== 'normal') blend = true;
  }
  return {o, hidden: getComputedStyle(el).visibility === 'hidden', blend};
};

// The visible area of an element: the frame, cut by every ancestor that clips (overflow other than
// visible; inline <svg> clips to its viewport by default).
const clipOf = (el: Element, W: number, H: number): Box => {
  let c: Box = [0, 0, W, H];
  for (let e: Element | null = el.parentElement; e && e !== document.body; e = e.parentElement) {
    const ov = getComputedStyle(e).overflow;
    if (ov && ov !== 'visible') c = inter(c, box(e.getBoundingClientRect()));
  }
  return c;
};

const describe = (el: Element): string => {
  const tag = el.tagName.toLowerCase();
  const fit = el.closest('[data-fit]');
  return fit ? 'FitText' : tag === 'text' || tag === 'tspan' || el.closest('svg') ? `svg <${tag}>` : `<${tag}>`;
};

// Font size on screen: the CSS font size times the element's scale (CSS scale of a Cam push-in, SVG
// viewBox and transforms).
const screenFontSize = (el: Element, cssSize: number): number => {
  if (el instanceof SVGGraphicsElement) {
    try {
      const bb = el.getBBox();
      const r = el.getBoundingClientRect();
      if (bb.height > 0) return (cssSize * r.height) / bb.height;
    } catch {
      return cssSize;
    }
  }
  const he = el as HTMLElement;
  if (he.offsetHeight > 0) return (cssSize * he.getBoundingClientRect().height) / he.offsetHeight;
  return cssSize;
};

const SHAPES = new Set(['rect', 'circle', 'ellipse', 'path', 'polygon', 'polyline', 'image', 'use']);

// Something opaque painted over the text: a later element in document order (paint order for SVG and
// for our absolutely positioned HTML), not the text itself, not one of its ancestors.
const opaqueOver = (text: Element, x: number, y: number): string | null => {
  for (const e of document.elementsFromPoint(x, y)) {
    if (e === text || e.contains(text) || text.contains(e)) return null; // reached the text (or its box)
    if (!(text.compareDocumentPosition(e) & Node.DOCUMENT_POSITION_FOLLOWING)) continue;
    const tag = e.tagName.toLowerCase();
    if (tag === 'text' || tag === 'tspan' || e.closest('[data-layout-probe]')) continue; // text-on-text is checked separately
    const er = e.getBoundingClientRect();
    if (er.width * er.height >= 0.8 * window.innerWidth * window.innerHeight) continue; // a fade/flash layer
    const ch = chain(e);
    if (ch.hidden || ch.blend || ch.o < 0.6) continue;
    const cs = getComputedStyle(e);
    let solid = false;
    if (e instanceof SVGElement) {
      if (SHAPES.has(tag)) solid = alphaOf(cs.fill) * Number(cs.fillOpacity || 1) >= 0.6;
    } else {
      solid = tag === 'img' || tag === 'video' || tag === 'canvas' || alphaOf(cs.backgroundColor) >= 0.6;
    }
    if (solid) return `${e instanceof SVGElement ? 'svg ' : ''}<${tag}>`;
  }
  return null;
};

type TextRec = {
  t: string; // text (trimmed, max 80 chars)
  k: string; // kind: FitText, <div>, svg <text>
  b: Box; // on-screen box (unclipped)
  c: Box; // the area that clips it (frame or container)
  fs: number; // font size on screen, px
  o: number; // opacity (with ancestors)
  i: number; // element index (document order)
  p: number; // index of the nearest ancestor that also holds text (-1: none)
  fit?: Box; // FitText box, if inside one
  fo?: 1; // FitText overflow: even minFontSize does not fit
  cov?: number; // share of sample points with something opaque drawn over it
  by?: string; // what covers it
};

// Glyph ink inside the font box: Range/SVG rects span the font's ascent..descent, but caps and digits
// only fill part of it, so two tightly stacked lines would "overlap" by their font boxes alone. Returns the
// share of the box height above and below the ink.
let ctx2d: CanvasRenderingContext2D | null = null;
const inkInsets = (cs: CSSStyleDeclaration, text: string): [number, number] => {
  try {
    ctx2d = ctx2d ?? document.createElement('canvas').getContext('2d');
    if (!ctx2d) return [0, 0];
    ctx2d.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    const m = ctx2d.measureText(cs.textTransform === 'uppercase' ? text.toUpperCase() : text);
    const fh = m.fontBoundingBoxAscent + m.fontBoundingBoxDescent;
    if (!(fh > 0)) return [0, 0];
    const top = (m.fontBoundingBoxAscent - m.actualBoundingBoxAscent) / fh;
    const bot = (m.fontBoundingBoxDescent - m.actualBoundingBoxDescent) / fh;
    return [Math.min(0.45, Math.max(0, top)), Math.min(0.45, Math.max(0, bot))];
  } catch {
    return [0, 0];
  }
};

const collect = (W: number, H: number) => {
  const texts: TextRec[] = [];
  const index = new Map<Element, number>();
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const byEl = new Map<Element, Text[]>();
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const el = n.parentElement;
    if (!el || !(n.nodeValue ?? '').trim()) continue;
    const tag = el.tagName.toLowerCase();
    if (tag === 'style' || tag === 'script' || tag === 'title' || el.closest('defs,[data-layout-probe]')) continue;
    if (!byEl.has(el)) byEl.set(el, []);
    byEl.get(el)!.push(n as Text);
  }
  for (const [el, nodes] of byEl) {
    const ch = chain(el);
    if (ch.hidden || ch.o < 0.05) continue;
    const cs = getComputedStyle(el);
    const ink = el instanceof SVGElement ? Math.max(alphaOf(cs.fill) * Number(cs.fillOpacity || 1), alphaOf(cs.stroke) * Number(cs.strokeOpacity || 1)) : alphaOf(cs.color);
    const o = ch.o * ink;
    if (o < 0.05) continue;
    let l = Infinity;
    let t = Infinity;
    let r = -Infinity;
    let b = -Infinity;
    const raw = nodes.map((x) => x.nodeValue ?? '').join(' ');
    const [it, ib] = inkInsets(cs, raw.trim());
    for (const tn of nodes) {
      const range = document.createRange();
      range.selectNodeContents(tn);
      for (const rc of Array.from(range.getClientRects())) {
        if (rc.width <= 0 || rc.height <= 0) continue;
        l = Math.min(l, rc.left);
        t = Math.min(t, rc.top + rc.height * it);
        r = Math.max(r, rc.right);
        b = Math.max(b, rc.bottom - rc.height * ib);
      }
    }
    if (!(r > l && b > t)) continue;
    const bx: Box = [rnd(l), rnd(t), rnd(r - l), rnd(b - t)];
    let p = -1;
    for (let a = el.parentElement; a; a = a.parentElement) {
      if (index.has(a)) {
        p = index.get(a)!;
        break;
      }
    }
    const rec: TextRec = {
      t: raw.replace(/\s+/g, ' ').trim().slice(0, 80),
      k: describe(el),
      b: bx,
      c: clipOf(el, W, H),
      fs: rnd(screenFontSize(el, parseFloat(cs.fontSize) || 0)),
      o: rnd(o),
      i: texts.length,
      p,
    };
    const fit = el.closest('[data-fit]');
    if (fit) {
      rec.fit = box(fit.getBoundingClientRect());
      if (fit.getAttribute('data-fit-overflow') === '1') rec.fo = 1;
    }
    index.set(el, rec.i);
    // covered: 3x3 sample points inside the visible part of the text
    const vis = inter(rec.b, rec.c);
    if (o >= 0.35 && vis[2] > 2 && vis[3] > 2) {
      let hit = 0;
      let by: string | null = null;
      const hadStyle = el.getAttribute('style'); // restored exactly afterwards (the fingerprint reads attributes)
      (el as HTMLElement).style.pointerEvents = el instanceof SVGElement ? 'bounding-box' : 'auto';
      for (const fx of [0.2, 0.5, 0.8]) {
        for (const fy of [0.25, 0.5, 0.75]) {
          const w = opaqueOver(el, vis[0] + vis[2] * fx, vis[1] + vis[3] * fy);
          if (w) {
            hit++;
            by = by ?? w;
          }
        }
      }
      if (hadStyle === null) el.removeAttribute('style');
      else el.setAttribute('style', hadStyle);
      if (hit) {
        rec.cov = rnd(hit / 9);
        rec.by = by ?? undefined;
      }
    }
    texts.push(rec);
  }
  const faces = Array.from(document.querySelectorAll('[data-face]'))
    .map((el) => ({kind: el.getAttribute('data-face') ?? 'face', b: box(el.getBoundingClientRect()), c: clipOf(el, W, H), o: rnd(chain(el).o)}))
    .filter((f) => f.o >= 0.3 && f.b[2] > 0);
  const media = Array.from(document.querySelectorAll('video,canvas,img'))
    .filter((el) => !el.closest('[data-layout-probe]'))
    .map((el) => ({k: el.tagName.toLowerCase(), b: box(el.getBoundingClientRect()), c: clipOf(el, W, H), o: rnd(chain(el).o)}))
    .filter((m) => m.o >= 0.3 && m.b[2] > 0 && m.b[3] > 0);
  return {texts, faces, media};
};

// ---------------------------------------------------------------- the component

const othersPending = (mine: number) => ((window as Win).remotion_delayRenderHandles ?? []).some((h) => h !== mine);

let owner = false; // one probe per page: the outermost mounted one (a nested LookFx must not log twice)

const ProbeOn: React.FC = () => {
  const [mine] = useState(() => (owner ? false : (owner = true)));
  useLayoutEffect(
    () => () => {
      if (mine) owner = false;
    },
    [mine],
  );
  return mine ? <ProbeFrame /> : null;
};

const ProbeFrame: React.FC = () => {
  const frame = Internals.useTimelinePosition(); // absolute frame, even inside a Sequence
  const {width, height} = useVideoConfig();
  useLayoutEffect(() => {
    const handle = delayRender(`layout probe ${frame}`, {timeoutInMilliseconds: 60000});
    let open = true;
    const finish = () => {
      if (open) {
        open = false;
        continueRender(handle);
      }
    };
    const start = Date.now();
    const run = () => {
      if (!open) return;
      // everything else on this frame (fonts, FitText measuring, media) must settle first
      if (othersPending(handle) && Date.now() - start < 55000) {
        setTimeout(run, 4);
        return;
      }
      {
        try {
          const fp = fingerprint(document.body);
          const rec: Record<string, unknown> = {f: frame, h: fp.h};
          if (fp.media.length) rec.m = fp.media;
          if (fp.audio.length) rec.au = fp.audio;
          if (fp.canvas) rec.cv = fp.canvas;
          if (fp.dump) rec.dump = fp.dump;
          if ((frame - FIRST) % EVERY === 0) rec.L = collect(width, height);
          console.log('__LP__' + JSON.stringify(rec));
        } catch (e) {
          console.log('__LP__' + JSON.stringify({f: frame, err: String(e)}));
        }
        finish();
      }
    };
    run();
    return finish;
  }, [frame, width, height]);
  return <div data-layout-probe="" style={{display: 'none'}} />;
};

export const LayoutProbe: React.FC = () => (PROBE ? <ProbeOn /> : null);
