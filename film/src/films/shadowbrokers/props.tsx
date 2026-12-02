import React from 'react';
import {Easing, interpolate, random, useCurrentFrame} from 'remotion';
import {C, FLOOR, LOOK} from '../../theme';
import {Backdrop, Cone, Glow, Ground, WLine, WPoly, WRect} from '../../components/Primitives';
import {Pt} from '../../components/lib';

const CL = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const EASE = {...CL, easing: Easing.inOut(Easing.cubic)} as const;
export const PAPER = '#CBCBCE';
export const INK = '#1E1E21';

// approximate width of a mono string (JetBrains Mono advance ~0.6 em)
export const monoW = (s: string, size: number) => s.length * size * 0.6;

// ---------------------------------------------------------------- the agency headquarters at night (generic, no real emblem)
export const HQ: React.FC<{lit?: number}> = ({lit = 1}) => {
  const t = useCurrentFrame();
  const bx = 520;
  const bw = 880;
  const top = 300;
  return (
    <g>
      <Ground floor={FLOOR} />
      <Glow x={1640} y={200} r={460} color={C.moon} opacity={0.25} />
      <circle cx={1640} cy={200} r={38} fill={C.moon} />
      {/* main block: dark glass */}
      <rect x={bx} y={top} width={bw} height={FLOOR - top} fill="#121214" stroke="#2A2A2E" strokeWidth={3} />
      {Array.from({length: 22}, (_, i) => (
        <line key={'v' + i} x1={bx + 40 + i * 40} x2={bx + 40 + i * 40} y1={top} y2={FLOOR} stroke="#1E1E22" strokeWidth={2} />
      ))}
      {Array.from({length: 15}, (_, i) => (
        <line key={'h' + i} x1={bx} x2={bx + bw} y1={top + 36 + i * 36} y2={top + 36 + i * 36} stroke="#1E1E22" strokeWidth={2} />
      ))}
      {/* a few lit windows */}
      {Array.from({length: 22 * 15}, (_, k) => {
        const on = random(`hq${k}`) < 0.05 * lit;
        if (!on) return null;
        const c = k % 22;
        const r = Math.floor(k / 22);
        return <rect key={k} x={bx + c * 40 + 4} y={top + r * 36 + 4} width={32} height={28} fill="#D8D4C8" opacity={0.55 + 0.05 * Math.sin(t / 20 + k)} />;
      })}
      {/* moon reflection band on the glass */}
      <polygon points={`${bx + 520},${top} ${bx + 640},${top} ${bx + 380},${FLOOR} ${bx + 260},${FLOOR}`} fill="#FFFFFF" opacity={0.035} />
      {/* annex with radomes */}
      <rect x={1400} y={640} width={420} height={FLOOR - 640} fill="#1A1A1D" stroke="#2A2A2E" strokeWidth={3} />
      {Array.from({length: 6}, (_, i) => (
        <rect key={i} x={1430 + i * 64} y={700} width={40} height={26} fill={i % 3 === 1 ? '#CFCBC0' : '#111113'} opacity={i % 3 === 1 ? 0.5 * lit : 1} />
      ))}
      {[
        [1520, 590, 44],
        [1680, 578, 56],
      ].map(([x, y, r], i) => (
        <g key={i}>
          <rect x={x - 10} y={y + r - 8} width={20} height={640 - y - r + 8} fill="#2A2A2E" />
          <circle cx={x} cy={y} r={r} fill="#6A6A70" />
          <circle cx={x - r * 0.3} cy={y - r * 0.3} r={r * 0.45} fill="#8A8A90" opacity={0.5} />
        </g>
      ))}
      {/* low wing on the left */}
      <rect x={140} y={700} width={380} height={FLOOR - 700} fill="#18181B" stroke="#2A2A2E" strokeWidth={3} />
      {Array.from({length: 5}, (_, i) => (
        <rect key={i} x={170 + i * 70} y={740} width={44} height={30} fill="#111113" />
      ))}
      {/* street lamp */}
      <WLine pts={[[90, FLOOR + 60], [90, 470], [150, 450]]} sw={8} seed={2} />
      <rect x={130} y={442} width={50} height={14} rx={4} fill="#3A3A40" />
      <Cone x={155} y={456} topW={40} bottomW={460} h={480} color={C.street} opacity={0.1} />
      <Glow x={155} y={456} r={170} color={C.street} opacity={0.55} />
      {/* fence in the foreground */}
      <line x1={0} x2={1920} y1={850} y2={850} stroke="#3A3A3F" strokeWidth={3} />
      <line x1={0} x2={1920} y1={900} y2={900} stroke="#3A3A3F" strokeWidth={3} />
      {Array.from({length: 17}, (_, i) => (
        <rect key={i} x={20 + i * 120} y={820} width={10} height={160} fill="#2E2E33" />
      ))}
      <path d={Array.from({length: 97}, (_, i) => `${i ? 'L' : 'M'}${i * 20},${812 + (i % 2 ? -8 : 8)}`).join(' ')} stroke="#3A3A3F" strokeWidth={2} fill="none" />
    </g>
  );
};

// ---------------------------------------------------------------- screens (close-ups)
export const Monitor: React.FC<{title?: string; children?: React.ReactNode; light?: string; bg?: string}> = ({title = '', children, light, bg = '#0F0F12'}) => {
  const t = useCurrentFrame();
  return (
    <g>
      <Backdrop dark />
      <Glow x={960} y={520} r={1200} ry={700} color={light ?? C.screen} opacity={0.16 + 0.01 * Math.sin(t * 0.3)} />
      <rect x={220} y={100} width={1480} height={820} rx={24} fill="#1E1E22" stroke="#34343A" strokeWidth={3} />
      <rect x={260} y={140} width={1400} height={740} rx={6} fill={bg} />
      {title ? (
        <g>
          <rect x={260} y={140} width={1400} height={56} fill="#1A1A1E" />
          <text x={300} y={178} fontFamily={LOOK.mono} fontWeight={700} fontSize={26} fill="#7A7A80">
            {title}
          </text>
          {[0, 1, 2].map((i) => (
            <circle key={i} cx={1560 + i * 32} cy={168} r={8} fill="#3A3A40" />
          ))}
        </g>
      ) : null}
      {children}
      <rect x={880} y={920} width={160} height={70} fill="#1E1E22" />
    </g>
  );
};

// A screen seen over someone's shoulder. Children draw in screen space (x 420..1780, y 130..860).
export const OverShoulder: React.FC<{title: string; children?: React.ReactNode; light?: string}> = ({title, children, light}) => {
  const f = useCurrentFrame();
  const l = light ?? C.screen;
  return (
    <g>
      <Backdrop dark />
      <Glow x={1100} y={500} r={1100} ry={650} color={l} opacity={0.14 + 0.01 * Math.sin(f * 0.3)} />
      <rect x={400} y={110} width={1400} height={770} rx={18} fill="#1E1E22" stroke="#34343A" strokeWidth={3} />
      <rect x={420} y={130} width={1360} height={730} fill="#0F0F12" />
      <rect x={420} y={130} width={1360} height={54} fill="#1A1A1E" />
      <text x={456} y={167} fontFamily={LOOK.mono} fontWeight={700} fontSize={26} fill="#7A7A80">
        {title}
      </text>
      {children}
      {/* the viewer, from behind: shoulders, head, rim-lit by the screen, headphones */}
      <ellipse cx={260} cy={1180} rx={430} ry={300} fill="#2E2E33" />
      <circle cx={300} cy={850} r={210} fill="#3A3A3F" />
      <path d="M380,650 A210,210 0 0 1 505,820" stroke={l} strokeWidth={6} fill="none" opacity={0.5} />
      <path d="M120,800 Q300,560 480,800" stroke="#1E1E22" strokeWidth={22} fill="none" strokeLinecap="round" />
      <ellipse cx={480} cy={850} rx={34} ry={56} fill="#1E1E22" />
    </g>
  );
};

// ---------------------------------------------------------------- evidence paper
export const Doc: React.FC<{
  x?: number;
  y?: number;
  w?: number;
  h?: number;
  title?: string;
  lines: string[];
  reveal?: number[];
  tilt?: number;
  size?: number;
  gap?: number;
  stamp?: string;
  stampAt?: number;
  stampXY?: Pt;
  dark?: boolean;
  children?: React.ReactNode;
}> = ({x = 560, y = 150, w = 800, h = 780, title, lines, reveal, tilt = -2, size = 40, gap = 64, stamp, stampAt = 0, stampXY, dark = true, children}) => {
  const t = useCurrentFrame();
  const [stx, sty] = stampXY ?? [x + w - 230, y + h - 110];
  return (
    <g>
      {dark ? <Backdrop dark /> : null}
      {dark ? <Glow x={x + w * 0.9} y={y - 40} r={1000} color={C.lamp} opacity={0.3} /> : null}
      <g transform={`rotate(${tilt} ${x + w / 2} ${y + h / 2})`}>
        <rect x={x + 10} y={y + 14} width={w} height={h} fill="#000" opacity={0.5} />
        <rect x={x} y={y} width={w} height={h} fill={PAPER} stroke="#8A8A90" strokeWidth={2} />
        {title ? (
          <text x={x + 60} y={y + 90} fontFamily={LOOK.font} fontWeight={700} fontSize={44} fill={INK} letterSpacing={3}>
            {title}
          </text>
        ) : null}
        {title ? <line x1={x + 60} x2={x + w - 60} y1={y + 116} y2={y + 116} stroke="#7A7A80" strokeWidth={2} /> : null}
        {lines.map((l, i) => {
          const r0 = reveal ? reveal[i] ?? 0 : i * 10;
          const n = Math.max(0, Math.floor((t - r0) * 1.8));
          return (
            <text key={i} x={x + 60} y={y + (title ? 190 : 110) + i * gap} fontFamily={LOOK.mono} fontWeight={700} fontSize={size} fill="#2A2A2E" style={{whiteSpace: 'pre'}}>
              {l.slice(0, n)}
            </text>
          );
        })}
        {stamp ? <Stamp x={stx} y={sty} text={stamp} o={interpolate(t, [stampAt, stampAt + 4], [0, 1], CL)} /> : null}
        {children}
      </g>
    </g>
  );
};

export const Stamp: React.FC<{x: number; y: number; text: string; o: number; size?: number; rot?: number}> = ({x, y, text, o, size = 66, rot = -10}) => {
  if (o <= 0) return null;
  const w = text.length * size * 0.5 + 60;
  const s = 1 + 0.15 * (1 - o);
  return (
    <g transform={`rotate(${rot} ${x} ${y}) translate(${x} ${y}) scale(${s}) translate(${-x} ${-y})`} opacity={o}>
      <rect x={x - w / 2} y={y - size * 0.8} width={w} height={size * 1.46} fill="none" stroke={C.accent} strokeWidth={size * 0.12} />
      <text x={x} y={y + size * 0.34} textAnchor="middle" fontFamily={LOOK.display} fontSize={size} fill={C.accent} letterSpacing={size * 0.08}>
        {text}
      </text>
    </g>
  );
};

// ---------------------------------------------------------------- the evidence board (recurring motif)
export const BOARD = {x: 110, y: 96, w: 1700, h: 890};
export const CARD_W = 250;
export const CARD_H = 300;
export type Icon = 'hood' | 'group' | 'building' | 'code' | 'lock' | 'disk';
export type Card = {id: string; x: number; y: number; name: string; role: string; at: number; icon: Icon; stamp?: string; stampAt?: number; dim?: number};

const Pin: React.FC<{x: number; y: number}> = ({x, y}) => (
  <g>
    <circle cx={x + 2} cy={y + 3} r={10} fill="#000" opacity={0.5} />
    <circle cx={x} cy={y} r={10} fill="#D8D8DC" />
  </g>
);

const CardIcon: React.FC<{icon: Icon; cx: number; cy: number}> = ({icon, cx, cy}) => {
  const ink = '#9A9AA0';
  if (icon === 'hood')
    return (
      <g>
        <path d={`M${cx - 70},${cy + 80} Q${cx},${cy + 10} ${cx + 70},${cy + 80} Z`} fill="#55555A" />
        <circle cx={cx} cy={cy - 10} r={48} fill="#55555A" />
        <circle cx={cx} cy={cy - 4} r={32} fill="#161618" />
        <text x={cx} y={cy + 10} textAnchor="middle" fontFamily={LOOK.display} fontSize={40} fill={ink}>
          ?
        </text>
      </g>
    );
  if (icon === 'group')
    return (
      <g>
        {[-52, 52, 0].map((dx, i) => (
          <g key={i} opacity={i === 2 ? 1 : 0.7}>
            <path d={`M${cx + dx - 40},${cy + 80} Q${cx + dx},${cy + 30} ${cx + dx + 40},${cy + 80} Z`} fill={i === 2 ? '#7A7A80' : '#5A5A60'} />
            <circle cx={cx + dx} cy={cy + (i === 2 ? 0 : -6)} r={28} fill={i === 2 ? '#9A9AA0' : '#6A6A70'} />
          </g>
        ))}
      </g>
    );
  if (icon === 'building')
    return (
      <g>
        <rect x={cx - 70} y={cy - 40} width={140} height={120} fill="#55555A" />
        {Array.from({length: 12}, (_, i) => (
          <rect key={i} x={cx - 58 + (i % 4) * 32} y={cy - 28 + Math.floor(i / 4) * 34} width={20} height={20} fill="#2A2A2E" />
        ))}
        <circle cx={cx + 50} cy={cy - 58} r={20} fill="#7A7A80" />
      </g>
    );
  if (icon === 'code')
    return (
      <text x={cx} y={cy + 30} textAnchor="middle" fontFamily={LOOK.mono} fontWeight={700} fontSize={64} fill={ink}>
        {'</>'}
      </text>
    );
  if (icon === 'lock')
    return (
      <g>
        <path d={`M${cx - 30},${cy - 10} L${cx - 30},${cy - 36} A30,30 0 0 1 ${cx + 30},${cy - 36} L${cx + 30},${cy - 10}`} stroke={ink} strokeWidth={10} fill="none" />
        <rect x={cx - 50} y={cy - 12} width={100} height={84} rx={8} fill={ink} />
        <circle cx={cx} cy={cy + 26} r={10} fill="#2A2A2F" />
      </g>
    );
  return (
    <g>
      <circle cx={cx} cy={cy + 10} r={66} fill="#55555A" />
      <circle cx={cx} cy={cy + 10} r={14} fill="#2A2A2F" />
      <path d={`M${cx - 20},${cy - 56} L${cx + 6},${cy - 10} L${cx - 14},${cy + 20} L${cx + 14},${cy + 76}`} stroke="#2A2A2F" strokeWidth={8} fill="none" />
    </g>
  );
};

const CardView: React.FC<{c: Card; o: number}> = ({c, o}) => {
  const f = useCurrentFrame();
  const L = c.x - CARD_W / 2;
  const T = c.y - CARD_H / 2;
  const rot = ((c.x * 7 + c.y * 3) % 5) - 2;
  return (
    <g opacity={o} transform={`rotate(${rot} ${c.x} ${c.y}) translate(0 ${(1 - o) * -16})`}>
      <rect x={L + 8} y={T + 10} width={CARD_W} height={CARD_H} fill="#000" opacity={0.45} />
      <rect x={L} y={T} width={CARD_W} height={CARD_H} fill="#D2D2D5" />
      <rect x={L + 16} y={T + 16} width={CARD_W - 32} height={170} fill="#2A2A2F" />
      <CardIcon icon={c.icon} cx={c.x} cy={T + 100} />
      <text x={c.x} y={T + 236} textAnchor="middle" fontFamily={LOOK.display} fontSize={c.name.length > 11 ? 30 : 38} fill={INK} letterSpacing={2}>
        {c.name}
      </text>
      <text x={c.x} y={T + 274} textAnchor="middle" fontFamily={LOOK.font} fontWeight={700} fontSize={22} fill="#4A4A50" letterSpacing={2}>
        {c.role}
      </text>
      {c.dim ? <rect x={L} y={T} width={CARD_W} height={CARD_H} fill="#000" opacity={0.45 * c.dim} /> : null}
      {c.stamp ? <Stamp x={c.x} y={c.y + 10} text={c.stamp} o={interpolate(f, [c.stampAt ?? 0, (c.stampAt ?? 0) + 4], [0, 1], CL)} size={34} rot={-14} /> : null}
      <Pin x={c.x} y={T + 6} />
    </g>
  );
};

// One red string between two cards, drawn by progress k. Horizontal-ish links go pin to pin;
// vertical links go from the upper card's bottom edge to the lower card's pin.
const String_: React.FC<{a: Card; b: Card; k: number}> = ({a, b, k}) => {
  if (k < 0.02) return null;
  const vertical = Math.abs(b.y - a.y) > Math.abs(b.x - a.x);
  let p: Pt;
  let q: Pt;
  if (vertical) {
    const [u, l] = a.y < b.y ? [a, b] : [b, a];
    p = [u.x, u.y + CARD_H / 2 - 6];
    q = [l.x, l.y - CARD_H / 2 + 6];
    if (a.y > b.y) [p, q] = [q, p];
  } else {
    p = [a.x, a.y - CARD_H / 2 + 6];
    q = [b.x, b.y - CARD_H / 2 + 6];
  }
  const mid: Pt = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2 + (vertical ? 0 : 22)];
  return (
    <path
      d={`M${p[0]},${p[1]} Q${mid[0]},${mid[1]} ${q[0]},${q[1]}`}
      stroke={C.accent}
      strokeWidth={4}
      fill="none"
      pathLength={1}
      strokeDasharray={1}
      strokeDashoffset={1 - k}
      style={{filter: `drop-shadow(0 0 4px ${C.accent}99)`}}
    />
  );
};

export const Board: React.FC<{cards: Card[]; links: [string, string, number][]; children?: React.ReactNode}> = ({cards, links, children}) => {
  const f = useCurrentFrame();
  const byId = (id: string) => cards.find((c) => c.id === id)!;
  return (
    <g>
      <Backdrop dark />
      <Glow x={960} y={120} r={1200} ry={700} color={C.lamp} opacity={0.22} />
      <rect x={BOARD.x} y={BOARD.y} width={BOARD.w} height={BOARD.h} fill="#1F1F22" stroke="#3A3A3E" strokeWidth={10} />
      {Array.from({length: 60}, (_, i) => (
        <circle key={i} cx={BOARD.x + 40 + ((i * 271) % (BOARD.w - 80))} cy={BOARD.y + 30 + ((i * 157) % (BOARD.h - 60))} r={3} fill="#2A2A2E" />
      ))}
      {cards.map((c) => (
        <CardView key={c.id} c={c} o={interpolate(f, [c.at, c.at + 10], [0, 1], EASE)} />
      ))}
      {links.map(([a, b, at]) => (
        <String_ key={a + b} a={byId(a)} b={byId(b)} k={interpolate(f, [at, at + 24], [0, 1], EASE)} />
      ))}
      {children}
    </g>
  );
};

// ---------------------------------------------------------------- the leak hunt: an office with a wall board
export const Tie: React.FC<{x: number; y: number; scale?: number}> = ({x, y, scale = 1}) => {
  const s = scale;
  const cx = x + 4 * s;
  const top = y - 262 * s;
  return <path d={`M${cx - 7 * s},${top} L${cx + 7 * s},${top} L${cx + 9 * s},${top + 58 * s} L${cx},${top + 72 * s} L${cx - 9 * s},${top + 58 * s} Z`} fill="#2A2A2E" />;
};

export const HuntRoom: React.FC<{strings?: number}> = ({strings = 1}) => {
  const t = useCurrentFrame();
  const flick = 0.95 + 0.05 * Math.sin(t * 0.37) * Math.sin(t * 0.11);
  return (
    <g>
      <Ground floor={FLOOR} />
      {/* wall board */}
      <rect x={980} y={250} width={720} height={380} fill="#1F1F22" stroke="#3A3A3E" strokeWidth={8} />
      {[
        [1080, 330],
        [1600, 330],
        [1080, 540],
        [1600, 540],
      ].map(([x, y], i) => (
        <g key={i}>
          <rect x={x - 45} y={y - 55} width={90} height={110} fill="#C8C8CC" />
          <rect x={x - 35} y={y - 45} width={70} height={60} fill="#3A3A40" />
          <circle cx={x} cy={y - 22} r={14} fill="#7A7A80" />
        </g>
      ))}
      <rect x={1240} y={360} width={200} height={140} fill="#E2E2E4" />
      <text x={1340} y={450} textAnchor="middle" fontFamily={LOOK.display} fontSize={56} fill={INK} letterSpacing={3}>
        WHO?
      </text>
      {[
        [1080, 280],
        [1600, 280],
        [1080, 490],
        [1600, 490],
      ].map(([x, y], i) => {
        const k = Math.max(0, Math.min(1, strings * 4 - i));
        if (k < 0.02) return null;
        return <path key={i} d={`M${x},${y} Q${(x + 1340) / 2},${(y + 366) / 2 + 20} 1340,366`} stroke={C.accent} strokeWidth={3} fill="none" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - k} />;
      })}
      {/* filing cabinet, a drawer pulled out */}
      <WRect x={1740} y={FLOOR - 330} w={150} h={330} fill="#3A3A40" seed={3} />
      {[0, 1, 2].map((i) => (
        <rect key={i} x={1760} y={FLOOR - 310 + i * 106} width={110} height={90} fill="none" stroke="#55555A" strokeWidth={3} />
      ))}
      <WRect x={1700} y={FLOOR - 205} w={60} h={84} fill="#4A4A50" seed={4} />
      {/* hanging lamp */}
      <line x1={1340} x2={1340} y1={0} y2={120} stroke="#3A3A40" strokeWidth={4} />
      <path d="M1290,150 L1390,150 L1370,118 L1310,118 Z" fill="#2A2A32" />
      <Cone x={1340} y={150} topW={90} bottomW={900} h={710} color={C.lamp} opacity={0.12 * flick} />
      <Glow x={1340} y={150} r={240} color={C.lamp} opacity={0.7 * flick} />
      <Glow x={1100} y={FLOOR} r={600} ry={60} color={C.lamp} opacity={0.3} />
    </g>
  );
};

// a stack of document boxes (front faces), w x h boxes
export const Boxes: React.FC<{x: number; cols: number; rows: number; label?: string}> = ({x, cols, rows, label}) => (
  <g>
    {Array.from({length: cols * rows}, (_, k) => {
      const c = k % cols;
      const r = Math.floor(k / cols);
      const bx = x + c * 132 + (r % 2) * 18;
      const by = FLOOR - 96 - r * 96;
      return (
        <g key={k}>
          <rect x={bx} y={by} width={126} height={92} fill="#6E6A62" stroke="#4A4740" strokeWidth={2} />
          <rect x={bx + 38} y={by + 30} width={50} height={22} fill="#D8D4C8" opacity={0.8} />
        </g>
      );
    })}
    {label ? (
      <text x={x + 20} y={FLOOR - 40} fontFamily={LOOK.font} fontWeight={700} fontSize={22} fill="#2A2824" letterSpacing={2}>
        {label}
      </text>
    ) : null}
  </g>
);

// ---------------------------------------------------------------- a filing drawer seen from above, folder tabs standing up
export const FileDrawer: React.FC<{lift: number; tabs: string[]; hot: number}> = ({lift, tabs, hot}) => (
  <g>
    <Backdrop dark />
    <Glow x={1300} y={100} r={1100} color={C.lamp} opacity={0.3} />
    <rect x={360} y={260} width={1200} height={760} fill="#2A2A2E" stroke="#3E3E44" strokeWidth={4} />
    {[...tabs.keys()].filter((i) => i !== hot).concat([hot]).map((i) => {
      const tab = tabs[i];
      const y = 330 + i * 110 - (i === hot ? lift * 230 : 0);
      const tx = i === hot ? 440 : 440 + ((i * 260) % 780);
      return (
        <g key={tab}>
          {i === hot ? <rect x={410} y={y + 44} width={1120} height={150} fill="#000" opacity={0.45 * lift} /> : null}
          <rect x={400} y={y + 30} width={1120} height={130} fill={i === hot ? '#B8B4A8' : '#8E8A80'} stroke="#5A5850" strokeWidth={2} />
          <path d={`M${tx},${y + 30} L${tx + 20},${y - 14} L${tx + 300},${y - 14} L${tx + 320},${y + 30} Z`} fill={i === hot ? '#C8C4B8' : '#9E9A90'} stroke="#5A5850" strokeWidth={2} />
          <text x={tx + 160} y={y + 22} textAnchor="middle" fontFamily={LOOK.mono} fontWeight={700} fontSize={30} fill="#26262A">
            {tab}
          </text>
          {i === hot ? (
            <text x={460} y={y + 110} fontFamily={LOOK.mono} fontWeight={700} fontSize={30} fill="#3A3A40" opacity={lift}>
              EXPLOITS · NOT YET RELEASED
            </text>
          ) : null}
        </g>
      );
    })}
    {/* front edge of the drawer */}
    <rect x={340} y={940} width={1240} height={140} fill="#34343A" stroke="#45454B" strokeWidth={3} />
  </g>
);

// ---------------------------------------------------------------- a computer, front view (for diagrams)
export type PCState = 'dark' | 'on' | 'lit' | 'red' | 'shell';
export const PCIcon: React.FC<{x: number; y: number; s?: number; state?: PCState; o?: number}> = ({x, y, s = 1, state = 'on', o = 1}) => {
  const red = state === 'red';
  const scr = state === 'dark' ? '#141416' : red ? '#5A1214' : state === 'shell' ? '#0A0A0C' : state === 'lit' ? '#C8C8CC' : '#3A3A40';
  return (
    <g opacity={o} transform={`translate(${x} ${y}) scale(${s})`}>
      {red ? <Glow x={0} y={-10} r={110} color={C.accent} opacity={0.55} /> : null}
      <rect x={-62} y={-52} width={124} height={86} rx={6} fill="#2A2A2E" stroke="#55555A" strokeWidth={3} />
      <rect x={-52} y={-42} width={104} height={64} fill={scr} />
      {state === 'on' ? <rect x={-40} y={-30} width={50} height={6} fill="#6A6A70" /> : null}
      {state === 'on' ? <rect x={-40} y={-16} width={70} height={6} fill="#55555A" /> : null}
      {red ? <rect x={-40} y={-26} width={80} height={8} fill={C.accent} opacity={0.9} /> : null}
      {state === 'shell' ? <rect x={-44} y={-34} width={10} height={14} fill={C.white} /> : null}
      <rect x={-8} y={34} width={16} height={18} fill="#3A3A40" />
      <rect x={-34} y={50} width={68} height={8} rx={3} fill="#3A3A40" />
    </g>
  );
};

// a small folder icon (for files moving between computers)
export const FolderIcon: React.FC<{x: number; y: number; s?: number; o?: number}> = ({x, y, s = 1, o = 1}) => (
  <g opacity={o} transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M-26,-16 L-10,-16 L-4,-10 L26,-10 L26,18 L-26,18 Z" fill="#C8C4B8" stroke="#6A675E" strokeWidth={2} />
  </g>
);

// ---------------------------------------------------------------- a wall calendar
export const Calendar: React.FC<{month: string; firstCol: number; days: number; hot: number; note?: number}> = ({month, firstCol, days, hot, note = 0}) => {
  const x0 = 484;
  const y0 = 360;
  const cw = 136;
  const ch = 108;
  return (
    <g>
      <Backdrop dark />
      <Glow x={1200} y={120} r={1100} color={C.lamp} opacity={0.28} />
      <rect x={470} y={190} width={1000} height={780} fill="#000" opacity={0.5} transform="translate(12 14)" />
      <rect x={470} y={190} width={1000} height={780} fill={PAPER} />
      <rect x={470} y={190} width={1000} height={110} fill="#3A3A40" />
      <text x={970} y={268} textAnchor="middle" fontFamily={LOOK.display} fontSize={64} fill={C.white} letterSpacing={6}>
        {month}
      </text>
      {['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'].map((d, i) => (
        <text key={d} x={x0 + i * cw + cw / 2} y={y0 - 14} textAnchor="middle" fontFamily={LOOK.font} fontWeight={700} fontSize={24} fill="#5A5A60" letterSpacing={2}>
          {d}
        </text>
      ))}
      {Array.from({length: days}, (_, d) => {
        const idx = d + firstCol;
        const c = idx % 7;
        const r = Math.floor(idx / 7);
        return (
          <g key={d}>
            <rect x={x0 + c * cw} y={y0 + r * ch} width={cw} height={ch} fill="none" stroke="#9A9AA0" strokeWidth={1.5} />
            <text x={x0 + c * cw + 14} y={y0 + r * ch + 38} fontFamily={LOOK.mono} fontWeight={700} fontSize={30} fill={d + 1 === hot ? INK : '#55555A'}>
              {d + 1}
            </text>
          </g>
        );
      })}
      {note > 0 ? (
        <g opacity={note}>
          {(() => {
            const idx = hot - 1 + firstCol;
            const nx = x0 + (idx % 7) * cw + 16;
            const ny = y0 + Math.floor(idx / 7) * ch + 50;
            return (
              <g>
                <text x={nx} y={ny + 22} fontFamily={LOOK.mono} fontWeight={700} fontSize={19} fill={INK}>
                  MS17-010
                </text>
                <text x={nx} y={ny + 46} fontFamily={LOOK.mono} fontWeight={700} fontSize={19} fill="#3A3A40">
                  PATCH
                </text>
              </g>
            );
          })()}
        </g>
      ) : null}
    </g>
  );
};
export const calCell = (day: number, firstCol: number): Pt => {
  const idx = day - 1 + firstCol;
  return [484 + (idx % 7) * 136 + 68, 360 + Math.floor(idx / 7) * 108 + 54];
};

// ---------------------------------------------------------------- desks and rooms
// a desk with a monitor; red = 0..1 turns the screen to a ransom note
export const Desk: React.FC<{heroX: number; red?: number; glow?: number; lamp?: number}> = ({heroX, red = 0, glow = 1, lamp = 0}) => {
  const t = useCurrentFrame();
  const dx = heroX + 104;
  const deskY = FLOOR - 150;
  return (
    <g>
      {/* chair */}
      <WRect x={heroX - 60} y={FLOOR - 104} w={120} h={14} fill="#55555A" seed={30} />
      <WLine pts={[[heroX - 56, FLOOR - 104], [heroX - 64, FLOOR - 280]]} sw={7} seed={31} />
      <WLine pts={[[heroX, FLOOR - 90], [heroX, FLOOR - 20]]} sw={6} seed={32} />
      <WLine pts={[[heroX - 50, FLOOR - 4], [heroX + 50, FLOOR - 4]]} sw={6} seed={33} />
      {/* desk */}
      <WRect x={dx} y={deskY} w={560} h={18} fill="#5A5A60" seed={34} />
      <WLine pts={[[dx + 20, deskY + 18], [dx + 20, FLOOR]]} sw={6} seed={35} />
      <WLine pts={[[dx + 540, deskY + 18], [dx + 540, FLOOR]]} sw={6} seed={36} />
      {/* monitor */}
      <WRect x={dx + 270} y={deskY - 14} w={90} h={14} fill="#45454B" seed={40} />
      <WRect x={dx + 305} y={deskY - 70} w={20} h={60} fill="#45454B" seed={41} />
      <rect x={dx + 200} y={deskY - 250} width={230} height={180} fill="#2A2A2E" stroke="#45454B" strokeWidth={2} />
      <rect x={dx + 212} y={deskY - 238} width={206} height={156} fill={C.screenBg} />
      <rect x={dx + 212} y={deskY - 238} width={206} height={156} fill={C.screen} opacity={0.14 * glow * (1 - red)} />
      {red > 0 ? (
        <g opacity={red}>
          <rect x={dx + 212} y={deskY - 238} width={206} height={156} fill="#6A1012" />
          <rect x={dx + 226} y={deskY - 224} width={50} height={56} fill="#2A0607" />
          <path d={`M${dx + 240},${deskY - 196} l0,-8 a11,11 0 0 1 22,0 l0,8`} stroke="#E8E8EA" strokeWidth={4} fill="none" />
          <rect x={dx + 236} y={deskY - 198} width={30} height={22} fill="#E8E8EA" />
          {[0, 1, 2, 3, 4].map((i) => (
            <rect key={i} x={dx + 290} y={deskY - 222 + i * 14} width={i === 0 ? 110 : 80 + ((i * 17) % 40)} height={6} fill={i === 0 ? '#FFFFFF' : '#E0A0A0'} opacity={0.85} />
          ))}
          <rect x={dx + 226} y={deskY - 150} width={70} height={16} fill="#E8E8EA" opacity={0.9} />
          <text x={dx + 300} y={deskY - 104} fontFamily={LOOK.mono} fontWeight={700} fontSize={20} fill="#FFFFFF">
            {`02:23:${String(59 - (Math.floor(t / 30) % 60)).padStart(2, '0')}`}
          </text>
        </g>
      ) : null}
      <Glow x={dx + 315} y={deskY - 160} r={340} color={red > 0.5 ? C.accent : C.screen} opacity={(red > 0.5 ? 0.5 * red : 0.35 * glow) * (0.96 + 0.04 * Math.sin(t * 0.3))} />
      <rect x={dx + 60} y={deskY - 8} width={150} height={8} rx={2} fill="#6A6A70" />
      {/* mug */}
      <rect x={dx + 470} y={deskY - 40} width={30} height={40} fill="#4A4A50" />
      {lamp > 0 ? (
        <g>
          <WRect x={dx + 500} y={deskY - 8} w={50} h={8} fill="#2A2A32" seed={43} />
          <WLine pts={[[dx + 525, deskY - 8], [dx + 500, deskY - 170], [dx + 440, deskY - 220]]} sw={5} seed={44} />
          <WPoly pts={[[dx + 400, deskY - 250], [dx + 460, deskY - 236], [dx + 446, deskY - 196], [dx + 386, deskY - 212]]} fill="#2A2A32" seed={45} />
          <Cone x={dx + 410} y={deskY - 206} topW={60} bottomW={380} h={206} color={C.lamp} opacity={0.25 * lamp} />
          <Glow x={dx + 415} y={deskY - 204} r={260} color={C.lamp} opacity={0.8 * lamp} />
        </g>
      ) : null}
    </g>
  );
};
export const deskScreen = (heroX: number): Pt => [heroX + 104 + 315, FLOOR - 150 - 160];

// open-plan office: partition, overhead lights, a window with daylight
export const Office: React.FC<{children?: React.ReactNode}> = ({children}) => (
  <g>
    <Ground floor={FLOOR} />
    {[0, 1, 2].map((i) => (
      <g key={i}>
        <rect x={180 + i * 560} y={200} width={300} height={260} fill="#16161A" stroke="#2A2A2E" strokeWidth={6} />
        <line x1={330 + i * 560} x2={330 + i * 560} y1={200} y2={460} stroke="#2A2A2E" strokeWidth={5} />
        <Glow x={330 + i * 560} y={330} r={260} color={C.moon} opacity={0.12} />
      </g>
    ))}
    {[480, 1440].map((x) => (
      <g key={x}>
        <rect x={x - 140} y={70} width={280} height={14} fill="#3A3A40" />
        <Cone x={x} y={84} topW={260} bottomW={700} h={560} color={C.lamp} opacity={0.06} />
        <Glow x={x} y={84} r={300} ry={90} color={C.lamp} opacity={0.35} />
      </g>
    ))}
    {children}
  </g>
);

// a bedroom at night: window with a street light, posters
export const Bedroom: React.FC<{children?: React.ReactNode}> = ({children}) => (
  <g>
    <Ground floor={FLOOR} />
    <rect x={250} y={230} width={300} height={300} fill="#0C0C0E" stroke="#2A2A2E" strokeWidth={6} />
    <Glow x={470} y={300} r={240} color={C.street} opacity={0.18} />
    <circle cx={470} cy={300} r={16} fill="#E8DCC4" opacity={0.85} />
    <line x1={400} x2={400} y1={230} y2={530} stroke="#2A2A2E" strokeWidth={6} />
    <line x1={250} x2={550} y1={380} y2={380} stroke="#2A2A2E" strokeWidth={6} />
    <path d="M236,220 L300,220 Q290,380 310,546 L236,546 Z" fill="#26262A" />
    <rect x={1500} y={260} width={150} height={210} fill="#2C2C31" stroke="#3A3A40" strokeWidth={3} />
    <text x={1575} y={380} textAnchor="middle" fontFamily={LOOK.mono} fontWeight={700} fontSize={40} fill="#4A4A50">
      {'{ }'}
    </text>
    {/* a server box humming on the floor */}
    <rect x={1640} y={FLOOR - 220} width={110} height={220} fill="#26262B" stroke="#3A3A40" strokeWidth={3} />
    {[0, 1, 2, 3].map((i) => (
      <rect key={i} x={1660} y={FLOOR - 200 + i * 26} width={70} height={10} fill="#3A3A40" />
    ))}
    {children}
  </g>
);

// ---------------------------------------------------------------- world map (hand-traced, simplified)
const P = (lon: number, lat: number): Pt => [960 + lon * 4.8, 480 - lat * 5.0];
export const geo = P;
const LAND: [number, number][][] = [
  [[-166, 68], [-156, 71], [-140, 70], [-128, 70], [-115, 68], [-95, 69], [-85, 70], [-80, 63], [-90, 58], [-94, 59], [-82, 52], [-78, 60], [-70, 60], [-64, 58], [-60, 54], [-56, 52], [-60, 47], [-66, 45], [-70, 43], [-71, 41], [-76, 38], [-76, 35], [-81, 31], [-80, 26], [-82, 26], [-84, 30], [-90, 30], [-97, 28], [-97, 22], [-92, 19], [-88, 21], [-87, 16], [-83, 15], [-83, 10], [-79, 9], [-80, 7], [-85, 11], [-92, 15], [-105, 20], [-110, 24], [-112, 30], [-117, 32], [-120, 35], [-124, 40], [-124, 46], [-125, 49], [-130, 54], [-135, 58], [-145, 60], [-152, 59], [-158, 57], [-165, 54], [-162, 58], [-166, 61]],
  [[-73, 78], [-60, 82], [-30, 83], [-20, 80], [-20, 72], [-30, 68], [-42, 60], [-50, 64], [-55, 70], [-68, 76]],
  [[-80, 8], [-72, 12], [-62, 11], [-52, 5], [-50, 0], [-44, -2], [-35, -6], [-35, -9], [-39, -15], [-40, -22], [-48, -26], [-53, -34], [-58, -38], [-62, -40], [-65, -45], [-68, -52], [-72, -54], [-75, -50], [-73, -40], [-71, -30], [-70, -18], [-76, -14], [-81, -6], [-80, -1], [-78, 2], [-78, 7]],
  [[-9, 43], [-9, 37], [-6, 36], [-2, 37], [3, 42], [8, 44], [12, 44], [16, 40], [18, 40], [16, 38], [13, 41], [12, 44], [14, 45], [19, 42], [23, 38], [26, 40], [29, 41], [36, 36], [35, 33], [35, 28], [39, 22], [43, 13], [45, 13], [52, 16], [57, 19], [59, 22], [56, 26], [51, 24], [48, 29], [52, 28], [57, 25], [62, 25], [67, 24], [72, 21], [73, 16], [77, 8], [80, 13], [80, 16], [87, 21], [92, 22], [94, 17], [98, 16], [98, 8], [100, 4], [104, 1], [103, 6], [101, 13], [105, 9], [106, 11], [109, 13], [108, 19], [111, 21], [117, 23], [120, 26], [122, 30], [121, 32], [119, 35], [122, 37], [118, 38], [120, 40], [122, 41], [125, 40], [129, 35], [129, 40], [133, 43], [140, 48], [141, 53], [137, 54], [140, 58], [150, 59], [156, 57], [162, 58], [163, 62], [178, 64], [180, 68], [170, 70], [160, 70], [150, 72], [140, 72], [130, 71], [113, 74], [105, 78], [98, 76], [80, 73], [70, 73], [66, 70], [60, 69], [52, 68], [44, 68], [40, 66], [34, 69], [28, 71], [20, 70], [14, 67], [10, 63], [5, 61], [5, 58], [8, 58], [11, 59], [12, 56], [10, 54], [8, 54], [5, 52], [2, 51], [-2, 48], [-5, 48], [-1, 46], [-2, 44]],
  [[-5, 50], [1, 51], [2, 53], [0, 54], [-2, 56], [-2, 58], [-5, 59], [-6, 57], [-5, 55], [-3, 54], [-4, 52], [-5, 51]],
  [[-10, 52], [-6, 52], [-6, 55], [-8, 55], [-10, 54]],
  [[-24, 65], [-18, 66], [-14, 65], [-17, 63], [-22, 64]],
  [[-17, 21], [-17, 15], [-15, 11], [-8, 4], [-2, 5], [5, 6], [9, 4], [9, -1], [12, -5], [13, -12], [12, -18], [15, -27], [18, -34], [20, -35], [26, -34], [32, -29], [35, -24], [35, -20], [40, -15], [40, -10], [39, -5], [42, 0], [48, 5], [51, 11], [44, 11], [43, 13], [39, 17], [35, 24], [33, 28], [32, 31], [29, 31], [20, 32], [20, 30], [12, 33], [10, 37], [3, 37], [-5, 36], [-10, 31], [-13, 27]],
  [[44, -25], [47, -25], [50, -15], [49, -12], [44, -17]],
  [[114, -22], [114, -34], [118, -35], [124, -33], [131, -31], [138, -35], [141, -38], [148, -38], [150, -36], [153, -30], [153, -25], [146, -19], [142, -11], [141, -17], [136, -12], [130, -12], [126, -14], [122, -18]],
  [[130, 31], [132, 34], [136, 35], [140, 36], [141, 40], [141, 43], [145, 43], [142, 45], [140, 41], [139, 37], [135, 34], [131, 33]],
  [[95, 5], [98, 4], [106, -6], [102, -4]],
  [[109, 1], [117, 7], [119, 1], [116, -4], [110, -3]],
  [[131, -1], [141, -3], [150, -10], [141, -9], [134, -4]],
  [[172, -35], [178, -38], [175, -41], [167, -46], [170, -46], [174, -41]],
];
const UKRAINE: [number, number][] = [
  [22.1, 48.4], [22.6, 49.5], [24, 50.4], [23.6, 51.5], [25.5, 51.9], [27.5, 51.6], [30.6, 51.3], [32.2, 52.1], [34.4, 51.7], [35.4, 50.6], [37.4, 50.4], [38.2, 49.9], [40.1, 49.6],
  [39.7, 48.8], [38.8, 47.8], [38.2, 47.1], [35.1, 46.3], [36.5, 45.3], [35.0, 44.5], [33.4, 44.6], [32.5, 45.4], [33.6, 46.1], [32.0, 46.6], [30.8, 46.5], [29.6, 45.4], [28.2, 45.5], [28.7, 46.4],
  [28.0, 47.7], [26.6, 48.2], [24.9, 47.7], [23.2, 48.1],
];
export const UKRAINE_C: Pt = P(31.2, 48.8);

// WannaCry hits: [lon, lat, weight] -- clustered where most were reported
const HITS: [number, number, number][] = [
  [37.6, 55.7, 9], [44, 52, 5], [60, 56, 4], [83, 55, 3], [30.3, 59.9, 3], [30.5, 50.4, 5], [27.5, 53.9, 2], [-74, 40.7, 3], [-87, 41.8, 2], [-118, 34, 2], [-95, 30, 2], [-99, 19.4, 2],
  [10, 51, 3], [2, 47, 3], [-3.7, 40.4, 3], [-1.5, 53, 5], [12.5, 41.9, 2], [21, 52, 2], [16, 48, 1], [116, 40, 6], [121, 31, 5], [114, 22.5, 4], [104, 30.6, 3], [121.5, 25, 4],
  [77, 28, 5], [72.8, 19, 4], [80.2, 13, 3], [88.3, 22.5, 2], [106.8, -6.2, 3], [100.5, 13.7, 2], [106.6, 10.8, 3], [101.7, 3.1, 2], [120.9, 14.6, 2], [126.9, 37.5, 2], [139.7, 35.7, 2],
  [51.4, 35.7, 3], [46.7, 24.7, 2], [31.2, 30, 3], [3.4, 6.5, 1], [36.8, -1.3, 1], [28, -26.2, 1], [-46.6, -23.5, 3], [-58.4, -34.6, 2], [-77, -12, 1], [-74, 4.6, 1], [151, -33.8, 1], [67, 24.9, 2], [69, 41.3, 2], [44.5, 40.2, 1],
];
export const MAP_DOTS: Pt[] = (() => {
  const out: [number, Pt][] = [];
  HITS.forEach(([lon, lat, n], c) => {
    for (let i = 0; i < n * 2; i++) {
      const sp = 1.4 + n * 0.5;
      const p = P(lon + (random(`mx${c}-${i}`) - 0.5) * sp * 2, lat + (random(`my${c}-${i}`) - 0.5) * sp);
      out.push([random(`mo${c}-${i}`), p]);
    }
  });
  return out.sort((a, b) => a[0] - b[0]).map((o) => o[1]);
})();

export const WorldMap: React.FC<{dots?: number; dotsGrey?: number; ukraine?: number; children?: React.ReactNode}> = ({dots = 0, dotsGrey = 0, ukraine = 0, children}) => {
  const f = useCurrentFrame();
  const shown = Math.round(dots * MAP_DOTS.length);
  return (
    <g>
      <rect x={0} y={0} width={1920} height={1080} fill="#0C0D10" />
      {Array.from({length: 13}, (_, i) => {
        const [x] = P(-180 + i * 30, 0);
        return <line key={'m' + i} x1={x} x2={x} y1={40} y2={1040} stroke="#FFFFFF" strokeWidth={1} opacity={0.045} />;
      })}
      {Array.from({length: 7}, (_, i) => {
        const [, y] = P(0, 90 - i * 30);
        return <line key={'p' + i} x1={0} x2={1920} y1={y} y2={y} stroke="#FFFFFF" strokeWidth={1} opacity={0.045} />;
      })}
      {LAND.map((poly, i) => (
        <WPoly key={i} pts={poly.map(([lo, la]) => P(lo, la))} fill="#3A3A3F" stroke="#5A5A60" sw={2} seed={100 + i} />
      ))}
      {ukraine > 0 ? (
        <g>
          <polygon points={UKRAINE.map(([lo, la]) => P(lo, la).join(',')).join(' ')} fill="#8A8A90" opacity={ukraine * 0.9} stroke="#D8D8DC" strokeWidth={0.8} />
        </g>
      ) : null}
      {MAP_DOTS.slice(0, shown).map(([x, y], i) => {
        const g = Math.min(1, (dots * MAP_DOTS.length - i) / 2);
        const grey = dotsGrey;
        return (
          <g key={i} opacity={g}>
            <circle cx={x} cy={y} r={11} fill="none" stroke={grey > 0.5 ? '#6A6A70' : C.accent} strokeWidth={2} opacity={0.5 * (1 - grey)} />
            <circle cx={x} cy={y} r={5.5} fill={grey > 0.5 ? '#6A6A70' : C.accent} opacity={1 - grey * 0.5} />
          </g>
        );
      })}
      {f >= 0 ? children : null}
    </g>
  );
};

// ---------------------------------------------------------------- hospital at night, an ambulance turned away
export const Hospital: React.FC<{divert: number}> = ({divert}) => {
  const t = useCurrentFrame();
  const blink = divert > 0 ? 0.75 + 0.25 * Math.sin(t * 0.25) : 0;
  return (
    <g>
      <Ground floor={FLOOR} />
      <Glow x={300} y={170} r={380} color={C.moon} opacity={0.2} />
      <circle cx={300} cy={170} r={30} fill={C.moon} />
      <rect x={520} y={300} width={1300} height={FLOOR - 300} fill="#1C1C20" stroke="#2A2A2E" strokeWidth={3} />
      {Array.from({length: 4 * 10}, (_, k) => {
        const c = k % 10;
        const r = Math.floor(k / 10);
        const on = random(`hw${k}`) > 0.35;
        return <rect key={k} x={570 + c * 124} y={340 + r * 90} width={70} height={50} fill={on ? '#CFCBC0' : '#121214'} opacity={on ? 0.55 : 1} />;
      })}
      {/* entrance canopy */}
      <rect x={780} y={FLOOR - 210} width={540} height={28} fill="#3A3A40" />
      <rect x={800} y={FLOOR - 182} width={12} height={182} fill="#3A3A40" />
      <rect x={1288} y={FLOOR - 182} width={12} height={182} fill="#3A3A40" />
      <rect x={900} y={FLOOR - 170} width={300} height={170} fill="#D8D4C8" opacity={0.35} />
      <Glow x={1050} y={FLOOR - 90} r={320} color={C.lamp} opacity={0.45} />
      {/* sign over the doors */}
      <rect x={870} y={FLOOR - 300} width={360} height={74} fill="#E8E8EA" />
      <text x={1050} y={FLOOR - 248} textAnchor="middle" fontFamily={LOOK.font} fontWeight={700} fontSize={44} fill={INK} letterSpacing={6}>
        EMERGENCY
      </text>
      {/* LED board beside the doors */}
      <rect x={1360} y={FLOOR - 190} width={300} height={96} rx={6} fill="#0E0E10" stroke="#3A3A40" strokeWidth={4} />
      <rect x={1500} y={FLOOR - 94} width={12} height={94} fill="#3A3A40" />
      {divert > 0 ? (
        <g opacity={divert * blink}>
          <Glow x={1510} y={FLOOR - 142} r={180} ry={90} color={C.accent} opacity={0.5} />
          <text x={1510} y={FLOOR - 124} textAnchor="middle" fontFamily={LOOK.mono} fontWeight={700} fontSize={44} fill={C.accent} letterSpacing={4}>
            DIVERTED
          </text>
        </g>
      ) : null}
    </g>
  );
};

export const Ambulance: React.FC<{x: number; y: number; s?: number}> = ({x, y, s = 1}) => {
  const t = useCurrentFrame();
  const on = Math.floor(t / 6) % 2 === 0;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <Glow x={-60} y={-60} r={420} ry={140} color={C.white} opacity={on ? 0.22 : 0.1} />
      <path d="M-250,0 L-250,-200 L90,-200 L90,-150 L170,-150 L230,-80 L230,0 Z" fill="#B8B8BE" stroke="#6A6A70" strokeWidth={3} />
      <path d="M100,-140 L165,-140 L210,-86 L100,-86 Z" fill="#1A1A1E" />
      <rect x={-230} y={-120} width={300} height={22} fill="#6A6A70" />
      <rect x={-110} y={-182} width={36} height={100} fill="#6A6A70" />
      <rect x={-142} y={-150} width={100} height={36} fill="#6A6A70" />
      <rect x={-40} y={-222} width={100} height={22} rx={6} fill={on ? '#F2F2F2' : '#55555A'} />
      {on ? <Glow x={10} y={-212} r={140} color={C.white} opacity={0.7} /> : null}
      {[-160, 140].map((wx) => (
        <g key={wx}>
          <circle cx={wx} cy={0} r={46} fill="#141416" />
          <circle cx={wx} cy={0} r={20} fill="#55555A" />
        </g>
      ))}
      <Glow x={240} y={-50} r={120} color={C.lamp} opacity={0.6} />
    </g>
  );
};

// ---------------------------------------------------------------- a hard disk, top view
export const Disk: React.FC<{wipe: number; arm: number}> = ({wipe, arm}) => {
  const cx = 860;
  const cy = 560;
  const rings = 7;
  const seg = 36;
  return (
    <g>
      <Backdrop dark />
      <Glow x={900} y={200} r={1100} color={C.lamp} opacity={0.22} />
      <rect x={430} y={130} width={1060} height={880} rx={30} fill="#3A3A40" stroke="#55555A" strokeWidth={4} />
      <circle cx={cx} cy={cy} r={390} fill="#55555A" />
      {Array.from({length: rings * seg}, (_, k) => {
        const r = Math.floor(k / seg);
        const s = k % seg;
        const r0 = 120 + r * 38;
        const r1 = r0 + 32;
        const a0 = (s / seg) * Math.PI * 2;
        const a1 = ((s + 0.86) / seg) * Math.PI * 2;
        const order = (s / seg + r * 0.02) % 1; // the sweep reaches this block at wipe = order
        const gone = wipe > order;
        const pt = (rr: number, a: number) => `${cx + Math.cos(a) * rr},${cy + Math.sin(a) * rr}`;
        const used = random(`blk${k}`) > 0.25;
        return (
          <path
            key={k}
            d={`M${pt(r0, a0)} L${pt(r1, a0)} A${r1},${r1} 0 0 1 ${pt(r1, a1)} L${pt(r0, a1)} A${r0},${r0} 0 0 0 ${pt(r0, a0)} Z`}
            fill={gone ? '#141416' : used ? '#B8B8BE' : '#7A7A80'}
          />
        );
      })}
      <circle cx={cx} cy={cy} r={100} fill="#6A6A70" />
      <circle cx={cx} cy={cy} r={40} fill="#3A3A40" />
      {/* actuator arm */}
      <g transform={`rotate(${arm} 1330 330)`}>
        <circle cx={1330} cy={330} r={56} fill="#2A2A2E" stroke="#6A6A70" strokeWidth={3} />
        <path d="M1330,330 L1010,540 L1000,528 L1316,312 Z" fill="#8A8A90" />
        <rect x={990} y={524} width={30} height={22} fill="#C8C8CC" transform="rotate(-33 1005 535)" />
      </g>
      {/* label sticker */}
      <rect x={1150} y={760} width={300} height={200} fill={PAPER} />
      <text x={1176} y={812} fontFamily={LOOK.mono} fontWeight={700} fontSize={28} fill={INK}>
        DISK 0
      </text>
      <text x={1176} y={852} fontFamily={LOOK.mono} fontWeight={700} fontSize={22} fill="#4A4A50">
        MASTER FILE TABLE
      </text>
      <text x={1176} y={884} fontFamily={LOOK.mono} fontWeight={700} fontSize={22} fill="#4A4A50">
        500 GB
      </text>
    </g>
  );
};

// ---------------------------------------------------------------- the port and the factory (one long set)
export const PortSet: React.FC<{lights?: number}> = ({lights = 1}) => {
  const t = useCurrentFrame();
  const sea = 800;
  const wave = Array.from({length: 49}, (_, i) => `${i === 0 ? 'M' : 'L'}${i * 26},${sea + Math.sin(i * 0.7 + t * 0.06) * 4}`).join(' ');
  return (
    <g>
      <Backdrop />
      <Glow x={1700} y={170} r={420} color={C.moon} opacity={0.2} />
      <circle cx={1700} cy={170} r={30} fill={C.moon} />
      {/* container ship */}
      <path d="M60,700 L1120,700 L1060,830 L120,830 Z" fill="#45454B" stroke="#6A6A70" strokeWidth={3} />
      <text x={590} y={782} textAnchor="middle" fontFamily={LOOK.display} fontSize={74} fill="#D8D8DC" letterSpacing={18}>
        MAERSK
      </text>
      {Array.from({length: 4 * 12}, (_, k) => {
        const c = k % 12;
        const r = Math.floor(k / 12);
        if (r === 3 && (c < 2 || c > 9)) return null;
        const shade = ['#5A5A60', '#4A4A50', '#6A6A70', '#55555A'][(c * 3 + r * 5) % 4];
        return <rect key={k} x={140 + c * 72} y={640 - r * 58} width={68} height={56} fill={shade} stroke="#2A2A2E" strokeWidth={2} />;
      })}
      <rect x={1000} y={520} width={90} height={180} fill="#3A3A40" />
      <rect x={1010} y={540} width={70} height={30} fill="#CFCBC0" opacity={0.4 * lights} />
      {/* gantry crane, stopped */}
      <rect x={1150} y={300} width={22} height={560} fill="#3A3A40" />
      <rect x={1240} y={300} width={22} height={560} fill="#3A3A40" />
      <rect x={300} y={280} width={1000} height={26} fill="#4A4A50" />
      <line x1={700} x2={700} y1={306} y2={420} stroke="#6A6A70" strokeWidth={4} />
      <rect x={662} y={420} width={76} height={50} fill="#55555A" stroke="#2A2A2E" strokeWidth={2} />
      {/* sea */}
      <path d={wave + ' L1272,1080 L0,1080 Z'} fill="#0F1013" />
      <path d={wave} stroke="#3A3A40" strokeWidth={3} fill="none" />
      {/* quay */}
      <rect x={1270} y={FLOOR - 60} width={650} height={280} fill="#141416" />
      <line x1={1270} x2={1920} y1={FLOOR - 60} y2={FLOOR - 60} stroke={C.floorLine} strokeWidth={2} />
      {/* the factory */}
      <rect x={1380} y={430} width={500} height={370} fill="#26262B" stroke="#3A3A40" strokeWidth={3} />
      <path d="M1380,430 L1480,370 L1480,430 L1580,370 L1580,430 L1680,370 L1680,430 L1780,370 L1780,430 L1880,370 L1880,430 Z" fill="#2E2E33" />
      <rect x={1800} y={250} width={40} height={180} fill="#2E2E33" />
      {Array.from({length: 6}, (_, i) => (
        <rect key={i} x={1410 + i * 78} y={560} width={50} height={40} fill="#111113" />
      ))}
      <rect x={1480} y={470} width={300} height={66} fill="#D8D8DC" />
      <text x={1630} y={520} textAnchor="middle" fontFamily={LOOK.display} fontSize={50} fill={INK} letterSpacing={10}>
        MERCK
      </text>
      <rect x={1590} y={680} width={90} height={120} fill="#141416" />
    </g>
  );
};

// ---------------------------------------------------------------- the forgotten machine in a back room
export const BackRoom: React.FC<{led: number}> = ({led}) => {
  const t = useCurrentFrame();
  return (
    <g>
      <Ground floor={FLOOR} />
      {/* shelves with boxes */}
      {[300, 520].map((y) => (
        <g key={y}>
          <rect x={120} y={y} width={560} height={14} fill="#3A3A40" />
          {[0, 1, 2].map((i) => (
            <rect key={i} x={150 + i * 170} y={y - 110} width={150} height={110} fill="#2E2E33" stroke="#3A3A40" strokeWidth={2} />
          ))}
        </g>
      ))}
      {/* a bare bulb */}
      <line x1={1560} x2={1560} y1={0} y2={200} stroke="#3A3A40" strokeWidth={3} />
      <circle cx={1560} cy={212} r={16} fill="#E8E4DA" />
      <Glow x={1560} y={212} r={460} color={C.lamp} opacity={0.5 + 0.04 * Math.sin(t * 0.21)} />
      <Cone x={1560} y={226} topW={40} bottomW={1300} h={634} color={C.lamp} opacity={0.08} />
      <Glow x={1100} y={440} r={600} ry={400} color={C.lamp} opacity={0.15} />
      {/* table */}
      <rect x={780} y={FLOOR - 230} width={720} height={20} fill="#4A4A50" />
      <rect x={800} y={FLOOR - 210} width={14} height={210} fill="#3A3A40" />
      <rect x={1466} y={FLOOR - 210} width={14} height={210} fill="#3A3A40" />
      {/* old CRT monitor */}
      <path d="M830,330 L1170,330 L1170,610 L830,610 Z" fill="#8A877E" stroke="#5A5850" strokeWidth={3} />
      <path d={`M900,610 L1100,610 L1060,${FLOOR - 230} L940,${FLOOR - 230} Z`} fill="#7A776E" />
      <rect x={860} y={360} width={280} height={210} rx={14} fill="#1A1C1E" />
      <Glow x={1000} y={465} r={220} color={C.screen} opacity={0.25} />
      <rect x={900} y={400} width={200} height={130} fill="#26292C" />
      <text x={1000} y={450} textAnchor="middle" fontFamily={LOOK.mono} fontWeight={700} fontSize={20} fill="#AEB2B6">
        LOG ON
      </text>
      <rect x={930} y={470} width={140} height={20} fill="#3A3E42" />
      <rect x={930} y={500} width={140} height={20} fill="#3A3E42" />
      {/* sticky note */}
      <g transform="rotate(4 1150 360)">
        <rect x={1100} y={330} width={130} height={110} fill="#D8D4B8" />
        <text x={1112} y={368} fontFamily={LOOK.font} fontWeight={700} fontSize={22} fill="#2A2A2E">
          DO NOT
        </text>
        <text x={1112} y={396} fontFamily={LOOK.font} fontWeight={700} fontSize={22} fill="#2A2A2E">
          TURN OFF
        </text>
      </g>
      {/* beige tower */}
      <rect x={1240} y={FLOOR - 560} width={200} height={330} fill="#8A877E" stroke="#5A5850" strokeWidth={3} />
      <rect x={1262} y={FLOOR - 530} width={156} height={30} fill="#6E6B62" />
      <rect x={1262} y={FLOOR - 486} width={156} height={30} fill="#6E6B62" />
      <circle cx={1340} cy={FLOOR - 400} r={14} fill="#5A5850" />
      {/* network port with link LED */}
      <rect x={1300} y={FLOOR - 320} width={80} height={56} fill="#2A2A2E" />
      <rect x={1316} y={FLOOR - 306} width={48} height={34} fill="#0E0E10" />
      <circle cx={1394} cy={FLOOR - 292} r={8} fill={led > 0.5 ? C.accent : '#4A2A2C'} />
      {led > 0.5 ? <Glow x={1394} y={FLOOR - 292} r={70} color={C.accent} opacity={0.8} /> : null}
      {/* cable runs off to the wall */}
      <path d={`M1340,${FLOOR - 272} Q1360,${FLOOR - 120} 1600,${FLOOR - 160} T1880,${FLOOR - 400}`} stroke="#4A4A50" strokeWidth={10} fill="none" />
      {/* dust on the desk */}
      {Array.from({length: 30}, (_, i) => (
        <circle key={i} cx={800 + random(`d${i}`) * 680} cy={FLOOR - 232 - random(`e${i}`) * 3} r={1.5} fill="#8A8A90" opacity={0.4} />
      ))}
    </g>
  );
};
export const BACK_LED: Pt = [1394, FLOOR - 292];
