import React from 'react';
import {Easing, interpolate, random, useCurrentFrame} from 'remotion';
import {blend, C, FLOOR, LOOK} from '../../theme';
import {Backdrop, Cone, Glow, Ground, WLine, WPoly, WRect} from '../../components/Primitives';
import {Pt} from '../../components/lib';

const CL = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const EASE = {...CL, easing: Easing.inOut(Easing.cubic)} as const;
export const PAPER = '#CBCBCE';
export const INK = '#1E1E21';
export const DIM = '#55555A';

// approximate width of a mono string (JetBrains Mono advance ~0.6 em)
export const monoW = (s: string, size: number) => s.length * size * 0.6;

// ---------------------------------------------------------------- paper + stamp
export const Stamp: React.FC<{x: number; y: number; text: string; o: number; size?: number; rot?: number; color?: string}> = ({x, y, text, o, size = 66, rot = -10, color}) => {
  if (o <= 0) return null;
  const w = text.length * size * 0.5 + 60;
  const s = 1 + 0.12 * (1 - o);
  const col = color ?? C.accent;
  return (
    <g transform={`rotate(${rot} ${x} ${y}) translate(${x} ${y}) scale(${s}) translate(${-x} ${-y})`} opacity={o}>
      <rect x={x - w / 2} y={y - size * 0.8} width={w} height={size * 1.46} fill="none" stroke={col} strokeWidth={size * 0.12} />
      <text x={x} y={y + size * 0.34} textAnchor="middle" fontFamily={LOOK.display} fontSize={size} fill={col} letterSpacing={size * 0.08}>
        {text}
      </text>
    </g>
  );
};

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
  header?: string;
  children?: React.ReactNode;
}> = ({x = 560, y = 150, w = 800, h = 780, title, lines, reveal, tilt = -2, size = 40, gap = 64, header, children}) => {
  const t = useCurrentFrame();
  return (
    <g>
      <Backdrop dark />
      <Glow x={x + w * 0.9} y={y - 40} r={1000} color={C.lamp} opacity={0.3} />
      <g transform={`rotate(${tilt} ${x + w / 2} ${y + h / 2})`}>
        <rect x={x + 10} y={y + 14} width={w} height={h} fill="#000" opacity={0.5} />
        <rect x={x} y={y} width={w} height={h} fill={PAPER} stroke="#8A8A90" strokeWidth={2} />
        {header ? (
          <text x={x + w / 2} y={y + 44} textAnchor="middle" fontFamily={LOOK.mono} fontWeight={700} fontSize={22} fill="#4A4A50" letterSpacing={3}>
            {header}
          </text>
        ) : null}
        {title ? (
          <text x={x + 60} y={y + 110} fontFamily={LOOK.font} fontWeight={700} fontSize={44} fill={INK} letterSpacing={3}>
            {title}
          </text>
        ) : null}
        {title ? <line x1={x + 60} x2={x + w - 60} y1={y + 136} y2={y + 136} stroke="#7A7A80" strokeWidth={2} /> : null}
        {lines.map((l, i) => {
          const r0 = reveal ? reveal[i] ?? 0 : i * 8;
          const n = Math.max(0, Math.floor((t - r0) * 1.8));
          return (
            <text key={i} x={x + 60} y={y + (title ? 210 : 110) + i * gap} fontFamily={LOOK.mono} fontWeight={700} fontSize={size} fill="#2A2A2E" style={{whiteSpace: 'pre'}}>
              {l.slice(0, n)}
            </text>
          );
        })}
        {children}
      </g>
    </g>
  );
};
// baseline of line i in a Doc with a title
export const docLineY = (y: number, i: number, gap = 64) => y + 210 + i * gap;

// ---------------------------------------------------------------- the night bridge (wide)
export const DECK = 760;
export const GATE_X = 960;
export const LOCK: Pt = [GATE_X, DECK - 62];

const BlockTower: React.FC<{x: number; label: string; n?: number}> = ({x, label, n = 3}) => (
  <g>
    {Array.from({length: n}, (_, i) => {
      const y = DECK - 130 - i * 130;
      return (
        <g key={i}>
          <rect x={x} y={y} width={180} height={110} rx={10} fill="#2E2E33" stroke="#4A4A50" strokeWidth={3} />
          <rect x={x + 20} y={y + 22} width={90} height={10} fill="#4A4A50" />
          <rect x={x + 20} y={y + 46} width={130} height={10} fill="#3E3E44" />
          <rect x={x + 20} y={y + 70} width={60} height={10} fill="#3E3E44" />
          {i > 0 ? <rect x={x + 80} y={y + 108} width={20} height={24} rx={6} fill="none" stroke="#6A6A70" strokeWidth={4} /> : null}
        </g>
      );
    })}
    <text x={x + 90} y={DECK - 130 - n * 130 + 90} textAnchor="middle" fontFamily={LOOK.font} fontWeight={700} fontSize={26} fill="#B0B0B6" letterSpacing={3}>
      {label}
    </text>
  </g>
);

export const BridgeNight: React.FC<{lockRed?: number; sign?: number; guard?: React.ReactNode}> = ({lockRed = 0, sign = 1, guard}) => {
  const t = useCurrentFrame();
  const water = Array.from({length: 14}, (_, i) => i);
  const cable = `M330,${DECK - 40} Q520,420 635,300 Q960,640 1285,300 Q1400,420 1590,${DECK - 40}`;
  return (
    <g>
      <Backdrop dark />
      <Glow x={1640} y={170} r={520} color={C.moon} opacity={0.3} />
      <circle cx={1640} cy={170} r={42} fill={C.moon} opacity={0.9} />
      {/* water */}
      <rect x={0} y={DECK + 110} width={1920} height={1080 - DECK - 110} fill="#0C0C0E" />
      {water.map((i) => {
        const y = DECK + 140 + i * 16;
        const x = (i * 263 + t * (0.4 + (i % 3) * 0.2)) % 1920;
        return <line key={i} x1={x} x2={x + 60 + (i % 4) * 30} y1={y} y2={y} stroke="#3A3A40" strokeWidth={2} opacity={0.6} />;
      })}
      <Glow x={1640} y={DECK + 220} r={180} ry={40} color={C.moon} opacity={0.15} />
      {/* banks */}
      <WPoly pts={[[0, DECK], [340, DECK], [400, 1080], [0, 1080]]} fill="#26262A" seed={11} />
      <WPoly pts={[[1580, DECK], [1920, DECK], [1920, 1080], [1520, 1080]]} fill="#26262A" seed={12} />
      <BlockTower x={120} label="BEACON CHAIN" />
      <BlockTower x={1620} label="SMART CHAIN" />
      {/* pylons, cables, hangers */}
      {[620, 1270].map((x) => (
        <rect key={x} x={x} y={290} width={30} height={DECK + 120 - 290} fill="#34343A" />
      ))}
      <path d={cable} stroke="#6A6A70" strokeWidth={5} fill="none" />
      {Array.from({length: 15}, (_, i) => {
        const x = 680 + i * 40;
        const u = (x - 635) / 650;
        const y = (1 - u) * (1 - u) * 300 + 2 * (1 - u) * u * 640 + u * u * 300;
        return <line key={i} x1={x} x2={x} y1={y} y2={DECK - 4} stroke="#4A4A50" strokeWidth={2} />;
      })}
      {/* deck and railing */}
      <rect x={330} y={DECK} width={1260} height={26} fill="#4A4A50" />
      <rect x={330} y={DECK + 26} width={1260} height={10} fill="#2A2A2E" />
      <line x1={330} x2={1590} y1={DECK - 46} y2={DECK - 46} stroke="#5A5A60" strokeWidth={4} />
      {Array.from({length: 22}, (_, i) => (
        <line key={i} x1={350 + i * 58} x2={350 + i * 58} y1={DECK - 46} y2={DECK} stroke="#45454B" strokeWidth={3} />
      ))}
      {/* lamps */}
      {[470, 800, 1120, 1450].map((x, i) => (
        <g key={x}>
          <rect x={x - 3} y={DECK - 170} width={6} height={170} fill="#3A3A40" />
          <rect x={x - 14} y={DECK - 178} width={28} height={10} fill="#4A4A50" />
          <Glow x={x} y={DECK - 166} r={150} color={C.street} opacity={0.6 + 0.04 * Math.sin(t / 7 + i)} />
          <Cone x={x} y={DECK - 168} topW={20} bottomW={160} h={168} color={C.street} opacity={0.12} />
        </g>
      ))}
      {/* the gate */}
      <rect x={GATE_X - 70} y={DECK - 260} width={16} height={260} fill="#3E3E44" />
      <rect x={GATE_X + 54} y={DECK - 260} width={16} height={260} fill="#3E3E44" />
      <g opacity={sign}>
        <rect x={GATE_X - 190} y={DECK - 330} width={380} height={74} fill="#1A1A1D" stroke="#5A5A60" strokeWidth={3} />
        <text x={GATE_X} y={DECK - 280} textAnchor="middle" fontFamily={LOOK.display} fontSize={40} fill={C.white} letterSpacing={4}>
          BNB CHAIN BRIDGE
        </text>
        <rect x={GATE_X - 150} y={DECK - 250} width={300} height={34} fill="#232327" />
        <text x={GATE_X} y={DECK - 225} textAnchor="middle" fontFamily={LOOK.font} fontWeight={700} fontSize={22} fill="#A0A0A6" letterSpacing={3}>
          OPERATED BY BINANCE
        </text>
      </g>
      <rect x={GATE_X - 56} y={DECK - 100} width={112} height={12} fill="#6A6A70" />
      <Padlock x={LOCK[0]} y={LOCK[1]} s={0.32} red={lockRed} />
      {guard}
    </g>
  );
};

// A padlock. (x, y) = centre of the body. red 0..1 lights it in the accent colour.
export const Padlock: React.FC<{x: number; y: number; s?: number; red?: number; engrave?: string; open?: number}> = ({x, y, s = 1, red = 0, engrave, open = 0}) => {
  const body = blend('#4A4A50', C.accent, red);
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {red > 0 ? <Glow x={0} y={0} r={260} color={C.accent} opacity={0.6 * red} /> : null}
      <path d={`M-110,${-120 - open * 60} L-110,${-210 - open * 60} A110,110 0 0 1 110,${-210 - open * 60} L110,${-120 + 0 * open}`} stroke="#8A8A90" strokeWidth={42} fill="none" strokeLinecap="round" />
      <rect x={-180} y={-150} width={360} height={290} rx={34} fill={body} stroke="#2A2A2E" strokeWidth={6} />
      <rect x={-160} y={-130} width={320} height={16} rx={8} fill="#FFFFFF" opacity={0.08} />
      <circle cx={0} cy={-10} r={30} fill="#141416" />
      <path d="M-14,0 L14,0 L22,70 L-22,70 Z" fill="#141416" />
      {engrave ? (
        <text x={0} y={110} textAnchor="middle" fontFamily={LOOK.mono} fontWeight={700} fontSize={34} fill="#9A9AA0">
          {engrave}
        </text>
      ) : null}
    </g>
  );
};

// ---------------------------------------------------------------- padlock close-up
export const PadlockClose: React.FC = () => {
  const t = useCurrentFrame();
  return (
    <g>
      <Backdrop dark />
      <Glow x={1300} y={120} r={1000} color={C.lamp} opacity={0.28} />
      {/* chain links behind */}
      {Array.from({length: 9}, (_, i) => (
        <ellipse key={i} cx={100 + i * 92} cy={330 + Math.sin(i + t * 0.02) * 2} rx={52} ry={26} fill="none" stroke="#4A4A50" strokeWidth={14} transform={`rotate(${i % 2 ? 0 : 0} 0 0)`} />
      ))}
      {Array.from({length: 9}, (_, i) => (
        <ellipse key={'r' + i} cx={1170 + i * 92} cy={330} rx={52} ry={26} fill="none" stroke="#4A4A50" strokeWidth={14} />
      ))}
      <Padlock x={960} y={560} s={1.35} engrave="verify(proof)" />
    </g>
  );
};
export const ENGRAVE: Pt = [960, 560 + 110 * 1.35 - 12];

// ---------------------------------------------------------------- the key, half checked
export const KEY_TEETH_TOP = [0, 1, 2, 3, 4, 5].map((i) => 900 + i * 110);
export const KeyClose: React.FC<{scan: number; warn: number}> = ({scan, warn}) => {
  const t = useCurrentFrame();
  const sx = 860 + scan * 700;
  const tooth = (x: number, h: number, up: boolean, i: number) => {
    const y0 = up ? 470 : 610;
    const y1 = up ? y0 - h : y0 + h;
    const checked = up && scan > 0 && sx > x + 40;
    return (
      <g key={(up ? 'u' : 'd') + i}>
        <rect x={x} y={Math.min(y0, y1)} width={80} height={h} fill={up ? '#8A8A90' : '#6A6A70'} stroke={!up && warn > 0 ? C.accent : '#2A2A2E'} strokeWidth={!up && warn > 0 ? 4 : 3} strokeDasharray={!up && warn > 0 ? '10 8' : undefined} strokeOpacity={!up ? Math.max(0.3, warn) : 1} />
        {checked ? (
          <path d={`M${x + 22},${y1 - 34} l14,16 l26,-34`} stroke={C.white} strokeWidth={7} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        ) : null}
      </g>
    );
  };
  const hTop = [70, 40, 90, 55, 80, 45];
  const hBot = [50, 85, 40, 75, 60, 90];
  return (
    <g>
      <Backdrop dark />
      <Glow x={960} y={200} r={1000} color={C.lamp} opacity={0.25} />
      {/* bow */}
      <circle cx={520} cy={540} r={190} fill="#7A7A80" stroke="#2A2A2E" strokeWidth={4} />
      <circle cx={520} cy={540} r={80} fill={C.bgDark} />
      {/* shaft */}
      <rect x={690} y={470} width={1000} height={140} rx={16} fill="#8A8A90" stroke="#2A2A2E" strokeWidth={4} />
      <rect x={700} y={530} width={980} height={18} fill="#6A6A70" />
      {KEY_TEETH_TOP.map((x, i) => tooth(x, hTop[i], true, i))}
      {KEY_TEETH_TOP.map((x, i) => tooth(x, hBot[i], false, i))}
      {/* the checker's light, only along the top */}
      {scan > 0 && scan < 1 ? (
        <g>
          <Glow x={sx} y={380} r={140} color={C.white} opacity={0.7} />
          <line x1={sx} x2={sx} y1={300} y2={470} stroke={C.white} strokeWidth={4} opacity={0.9} />
        </g>
      ) : null}
      <text x={1230} y={300} textAnchor="middle" fontFamily={LOOK.font} fontWeight={700} fontSize={40} fill={C.white} letterSpacing={4} opacity={interpolate(scan, [0.05, 0.2], [0, 1], CL)}>
        CHECKED
      </text>
      <text x={1230} y={800} textAnchor="middle" fontFamily={LOOK.font} fontWeight={700} fontSize={40} fill={C.accent} letterSpacing={4} opacity={warn * (0.9 + 0.1 * Math.sin(t / 5))}>
        NEVER CHECKED
      </text>
    </g>
  );
};

// ---------------------------------------------------------------- two chains of blocks
export const ChainRow: React.FC<{y: number; label: string; sub: string; subO: number; speed: number; haltAt?: number; base: number; glyph: 'trade' | 'apps'; stampO?: number}> = ({
  y,
  label,
  sub,
  subO,
  speed,
  haltAt,
  base,
  glyph,
  stampO = 0,
}) => {
  const t = useCurrentFrame();
  const tt = haltAt !== undefined ? Math.min(t, haltAt) : t;
  // ease to a stop over the last 20 frames before haltAt
  let travel = tt * speed;
  if (haltAt !== undefined && t > haltAt - 20) {
    const a = haltAt - 20;
    const u = Math.min(1, (t - a) / 20);
    travel = a * speed + speed * 20 * (u - (u * u) / 2);
  }
  const step = 250;
  const off = travel % step;
  const k0 = Math.floor(travel / step);
  const halted = haltAt !== undefined && t >= haltAt;
  return (
    <g>
      <line x1={460} x2={1920} y1={y + 60} y2={y + 60} stroke="#3A3A40" strokeWidth={4} />
      {Array.from({length: 8}, (_, i) => {
        const x = 480 + i * step - off;
        const n = base + k0 + i;
        const last = i === 3;
        return (
          <g key={n}>
            <rect x={x} y={y} width={180} height={120} rx={12} fill={halted && last ? '#2A1416' : '#2A2A2F'} stroke={halted && last ? C.accent : '#55555A'} strokeWidth={halted && last ? 4 : 3} />
            <text x={x + 90} y={y + 34} textAnchor="middle" fontFamily={LOOK.mono} fontWeight={700} fontSize={20} fill="#9A9AA0">
              {`#${n.toLocaleString('en-US')}`}
            </text>
            {glyph === 'trade' ? (
              <g stroke="#C8C8CC" strokeWidth={5} fill="none" strokeLinecap="round" strokeLinejoin="round">
                <path d={`M${x + 60},${y + 96} L${x + 60},${y + 56} M${x + 48},${y + 68} L${x + 60},${y + 54} L${x + 72},${y + 68}`} />
                <path d={`M${x + 120},${y + 54} L${x + 120},${y + 94} M${x + 108},${y + 82} L${x + 120},${y + 96} L${x + 132},${y + 82}`} />
              </g>
            ) : (
              <g fill="#C8C8CC">
                {[0, 1, 2].map((c) => [0, 1].map((r) => <rect key={`${c}${r}`} x={x + 52 + c * 28} y={y + 52 + r * 28} width={20} height={20} rx={4} />))}
              </g>
            )}
            <rect x={x + 180} y={y + 50} width={70} height={20} rx={8} fill="none" stroke="#6A6A70" strokeWidth={4} />
          </g>
        );
      })}
      {/* label plate (the rows slide behind it) */}
      <rect x={0} y={y - 40} width={470} height={200} fill={C.bgDark} />
      <line x1={470} x2={470} y1={y - 40} y2={y + 160} stroke="#2A2A2E" strokeWidth={3} />
      <text x={60} y={y + 46} fontFamily={LOOK.display} fontSize={50} fill={C.white} letterSpacing={3}>
        {label}
      </text>
      <text x={60} y={y + 100} fontFamily={LOOK.font} fontWeight={700} fontSize={36} fill="#A8A8AE" letterSpacing={5} opacity={subO}>
        {sub}
      </text>
      {stampO > 0 ? <Stamp x={480 + 3 * step - off + 90} y={y + 210} text="HALTED" size={60} rot={-6} o={stampO} /> : null}
    </g>
  );
};

// ---------------------------------------------------------------- vaults on both banks
export const Vault: React.FC<{x: number; open: number; label: string; coins?: number; lockO?: number; tag?: string; tagO?: number}> = ({x, open, label, coins = 0, lockO = 0, tag, tagO = 0}) => {
  const y = FLOOR - 380;
  const w = 320;
  const cx = x + w / 2;
  const cy = y + 200;
  return (
    <g>
      <rect x={x} y={y} width={w} height={380} fill="#3A3A40" stroke="#222226" strokeWidth={4} />
      <rect x={x + 10} y={y + 10} width={w - 20} height={30} fill="#45454B" />
      <text x={cx} y={y + 33} textAnchor="middle" fontFamily={LOOK.font} fontWeight={700} fontSize={24} fill="#C8C8CC" letterSpacing={3}>
        {label}
      </text>
      {/* inside */}
      <circle cx={cx} cy={cy} r={120} fill="#121214" />
      {open > 0 ? <Glow x={cx} y={cy} r={200} color={C.lamp} opacity={0.6 * open} /> : null}
      {Array.from({length: coins}, (_, i) => (
        <ellipse key={i} cx={cx - 40 + (i % 3) * 40} cy={cy + 80 - Math.floor(i / 3) * 14} rx={22} ry={8} fill="#B8B8BE" stroke="#5A5A60" strokeWidth={2} />
      ))}
      {/* the door swings open to the left (drawn as a narrowing ellipse) */}
      <g transform={`translate(${cx - 120 * open} ${cy}) scale(${1 - 0.82 * open} 1)`}>
        <circle cx={0} cy={0} r={120} fill="#55555A" stroke="#2A2A2E" strokeWidth={5} />
        <circle cx={0} cy={0} r={34} fill="none" stroke="#8A8A90" strokeWidth={8} />
        {[0, 1, 2, 3].map((i) => (
          <line key={i} x1={0} y1={0} x2={Math.cos((i * Math.PI) / 2 + 0.4) * 70} y2={Math.sin((i * Math.PI) / 2 + 0.4) * 70} stroke="#8A8A90" strokeWidth={8} strokeLinecap="round" />
        ))}
      </g>
      {lockO > 0 ? <Padlock x={cx} y={y + 330} s={0.16 * (0.9 + 0.1 * lockO)} /> : null}
      {tag ? (
        <text x={cx} y={y - 26} textAnchor="middle" fontFamily={LOOK.display} fontSize={44} fill={C.white} letterSpacing={4} opacity={tagO}>
          {tag}
        </text>
      ) : null}
    </g>
  );
};

export const Coin: React.FC<{x: number; y: number; s?: number}> = ({x, y, s = 1}) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <ellipse cx={0} cy={4} rx={24} ry={9} fill="#6A6A70" />
    <ellipse cx={0} cy={0} rx={24} ry={9} fill="#C8C8CE" stroke="#5A5A60" strokeWidth={2} />
  </g>
);

// cross-section: two banks, a truss bridge across the water between them
export const BridgeSection: React.FC<{pulse?: number}> = ({pulse = -1}) => (
  <g>
    <Ground floor={FLOOR} />
    <rect x={560} y={FLOOR + 1} width={800} height={1080 - FLOOR} fill="#0A0A0C" />
    {Array.from({length: 6}, (_, i) => (
      <line key={i} x1={600 + i * 120} x2={660 + i * 120} y1={FLOOR + 120 + (i % 2) * 30} y2={FLOOR + 120 + (i % 2) * 30} stroke="#2A2A30" strokeWidth={3} />
    ))}
    <rect x={560} y={FLOOR - 6} width={800} height={18} fill="#4A4A50" />
    {Array.from({length: 8}, (_, i) => (
      <path key={i} d={`M${560 + i * 100},${FLOOR + 12} L${610 + i * 100},${FLOOR + 70} L${660 + i * 100},${FLOOR + 12}`} stroke="#3A3A40" strokeWidth={5} fill="none" />
    ))}
    <line x1={560} x2={1360} y1={FLOOR + 70} y2={FLOOR + 70} stroke="#3A3A40" strokeWidth={5} />
    {pulse >= 0 && pulse <= 1 ? <Glow x={560 + pulse * 800} y={FLOOR} r={120} ry={40} color={C.white} opacity={0.7} /> : null}
  </g>
);

// ---------------------------------------------------------------- the gate, closer, with the checker's booth
export const GateClose: React.FC<{fog?: number; sign?: number; children?: React.ReactNode}> = ({fog = 1, sign = 0, children}) => {
  const t = useCurrentFrame();
  return (
    <g>
      <Ground floor={FLOOR} />
      {/* far bank: the first chain, lost in fog */}
      <g opacity={0.35}>
        {[0, 1, 2].map((i) => (
          <rect key={i} x={120} y={FLOOR - 150 - i * 130} width={170} height={110} rx={10} fill="#2E2E33" stroke="#4A4A50" strokeWidth={3} />
        ))}
      </g>
      {Array.from({length: 5}, (_, i) => (
        <ellipse key={i} cx={(160 + i * 140 + t * 0.6 * (i % 2 ? 1 : -1)) % 900} cy={FLOOR - 120 - i * 80} rx={340} ry={90} fill="#8A8A90" opacity={0.07 * fog} />
      ))}
      <rect x={0} y={200} width={560} height={FLOOR - 200} fill="#141416" opacity={0.55 * fog} />
      {/* railing */}
      <line x1={0} x2={1920} y1={FLOOR - 120} y2={FLOOR - 120} stroke="#3A3A40" strokeWidth={5} />
      {Array.from({length: 20}, (_, i) => (
        <line key={i} x1={20 + i * 100} x2={20 + i * 100} y1={FLOOR - 120} y2={FLOOR} stroke="#2E2E33" strokeWidth={4} />
      ))}
      {/* booth */}
      <rect x={1320} y={FLOOR - 470} width={420} height={470} fill="#2E2E33" stroke="#1E1E21" strokeWidth={4} />
      <rect x={1300} y={FLOOR - 500} width={460} height={40} fill="#3A3A40" />
      <rect x={1350} y={FLOOR - 420} width={360} height={190} fill="#18181B" />
      <Glow x={1530} y={FLOOR - 330} r={220} color={C.lamp} opacity={0.35} />
      {/* gate post + barrier */}
      <rect x={1240} y={FLOOR - 300} width={26} height={300} fill="#45454B" />
      <rect x={880} y={FLOOR - 230} width={370} height={16} fill="#8A8A90" />
      {Array.from({length: 5}, (_, i) => (
        <rect key={i} x={900 + i * 72} y={FLOOR - 230} width={34} height={16} fill="#3A3A40" />
      ))}
      {/* sign */}
      {sign > 0 ? (
        <g opacity={sign}>
          <rect x={1090} y={FLOOR - 430} width={200} height={90} fill="#E8E8EA" stroke="#2A2A2E" strokeWidth={4} transform={`translate(0 ${(1 - sign) * 20})`} />
          <text x={1190} y={FLOOR - 370} textAnchor="middle" fontFamily={LOOK.display} fontSize={50} fill={INK} letterSpacing={3}>
            PROOF?
          </text>
          <line x1={1253} x2={1253} y1={FLOOR - 340} y2={FLOOR - 300} stroke="#45454B" strokeWidth={6} />
        </g>
      ) : null}
      {children}
    </g>
  );
};

// ---------------------------------------------------------------- the proof tree (the film's motif)
type TNode = {id: string; x: number; y: number; hash: string; top?: string; side: 'path' | 'sib' | 'root' | 'fake'};
export const TREE: Record<string, TNode> = {
  R: {id: 'R', x: 960, y: 240, hash: 'e5d2a0f8', top: 'ROOT', side: 'root'},
  A: {id: 'A', x: 720, y: 420, hash: '9c41b7e2', side: 'path'},
  B: {id: 'B', x: 1200, y: 420, hash: '3f08d1aa', side: 'sib'},
  C: {id: 'C', x: 520, y: 600, hash: 'b7e2c044', side: 'path'},
  D: {id: 'D', x: 900, y: 600, hash: '71aa93fe', side: 'sib'},
  E: {id: 'E', x: 380, y: 790, hash: '7f3a91c2', top: 'DEPOSIT 0.01 BNB', side: 'path'},
  F: {id: 'F', x: 680, y: 790, hash: '04bd77e1', side: 'sib'},
  G: {id: 'G', x: 1330, y: 690, hash: 'SEND 1,000,000', top: 'EXTRA ENTRY', side: 'fake'},
};
const EDGES: [string, string][] = [
  ['R', 'A'],
  ['R', 'B'],
  ['A', 'C'],
  ['A', 'D'],
  ['C', 'E'],
  ['C', 'F'],
];
const LEVEL: Record<string, number> = {R: 0, A: 1, B: 1, C: 2, D: 2, E: 3, F: 3};
const PATH = ['E', 'C', 'A', 'R'];
export const NODE_W = 236;
export const NODE_H = 84;

const scramble = (s: string, k: number) => s.split('').map((c, i) => (random(`s${k}${i}`) > 0.5 ? '0123456789abcdef'[Math.floor(random(`h${k}${i}`) * 16)] : c)).join('');

const Fingerprint: React.FC<{x: number; y: number; color: string}> = ({x, y, color}) => (
  <g stroke={color} strokeWidth={2.5} fill="none" strokeLinecap="round">
    {[6, 11, 16].map((r) => (
      <path key={r} d={`M${x - r},${y + 4} A${r},${r + 3} 0 0 1 ${x + r},${y + 4}`} />
    ))}
    <line x1={x} y1={y - 2} x2={x} y2={y + 8} />
  </g>
);

export const ProofTree: React.FC<{
  build?: number; // 0..1, bottom-up
  tamper?: number; // 0..1, the mismatch climbs to the root
  fake?: number; // 0..1, the extra entry slides in under B
  scan?: number; // 0..1, the checker climbs the left side only
  ignore?: number; // 0..1, the right side fades out of attention
  match?: number; // 0..1, root seal reads MATCH
}> = ({build = 1, tamper = 0, fake = 0, scan = -1, ignore = 0, match = 0}) => {
  const t = useCurrentFrame();
  const shown = (id: string) => interpolate(build, [(3 - LEVEL[id]) * 0.25, (3 - LEVEL[id]) * 0.25 + 0.2], [0, 1], CL);
  const bad = (id: string) => {
    const i = PATH.indexOf(id);
    if (i < 0) return 0;
    return interpolate(tamper, [i * 0.3, i * 0.3 + 0.1], [0, 1], CL);
  };
  // scan position along the path E -> C -> A -> R
  const scanAt = (id: string) => {
    const i = PATH.indexOf(id);
    return i >= 0 && scan >= i / 3 - 0.001;
  };
  const sp = (() => {
    if (scan < 0 || scan > 1) return null;
    const u = scan * 3;
    const i = Math.min(2, Math.floor(u));
    const a = TREE[PATH[i]];
    const b = TREE[PATH[i + 1]];
    const k = u - i;
    return [a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k] as Pt;
  })();
  const node = (n: TNode) => {
    const o = n.side === 'fake' ? fake : shown(n.id);
    if (o <= 0) return null;
    const w = n.side === 'root' ? NODE_W + 40 : n.side === 'fake' ? NODE_W + 90 : NODE_W;
    const h = n.top ? NODE_H + 22 : NODE_H;
    const b = bad(n.id);
    const dimmed = (n.side === 'sib' || n.side === 'fake') && ignore > 0;
    const checked = scanAt(n.id);
    const red = b > 0.5 || n.side === 'fake';
    const stroke = red ? C.accent : checked ? C.white : '#6A6A70';
    const dx = n.side === 'fake' ? (1 - fake) * 260 : 0;
    const text = b > 0.5 ? scramble(n.hash, Math.floor(t / 3) + n.x) : n.hash;
    return (
      <g key={n.id} opacity={o * (dimmed ? 1 - 0.55 * ignore : 1)} transform={`translate(${dx} 0)`}>
        {checked ? <Glow x={n.x} y={n.y} r={170} ry={90} color={C.white} opacity={0.25} /> : null}
        <rect
          x={n.x - w / 2}
          y={n.y - h / 2}
          width={w}
          height={h}
          rx={10}
          fill={red ? '#241113' : '#1E1E22'}
          stroke={stroke}
          strokeWidth={red || checked ? 4 : 3}
          strokeDasharray={dimmed ? '12 9' : undefined}
        />
        {n.top ? (
          <text x={n.x} y={n.y - h / 2 + 28} textAnchor="middle" fontFamily={LOOK.font} fontWeight={700} fontSize={22} fill={red ? C.accent : '#A0A0A6'} letterSpacing={3}>
            {n.top}
          </text>
        ) : null}
        {n.side !== 'fake' ? <Fingerprint x={n.x - w / 2 + 30} y={n.y + (n.top ? 12 : 0)} color={red ? C.accent : '#8A8A90'} /> : null}
        <text
          x={n.side === 'fake' ? n.x : n.x + 22}
          y={n.y + (n.top ? 22 : 10)}
          textAnchor="middle"
          fontFamily={LOOK.mono}
          fontWeight={700}
          fontSize={n.side === 'fake' ? 28 : 30}
          fill={red ? C.accent : C.white}
        >
          {text}
        </text>
      </g>
    );
  };
  const edge = ([p, c]: [string, string]) => {
    const P = TREE[p];
    const K = TREE[c];
    const o = shown(p);
    if (o <= 0) return null;
    const y1 = K.y - (K.top ? NODE_H + 22 : NODE_H) / 2;
    const y0 = P.y + (P.top ? NODE_H + 22 : NODE_H) / 2;
    const isBad = bad(c) > 0.5 && bad(p) > 0.5;
    const dimmed = (K.side === 'sib') && ignore > 0;
    const lit = scanAt(p) && PATH.includes(c);
    return (
      <line
        key={p + c}
        x1={P.x}
        y1={y0}
        x2={K.x + (P.x - K.x) * (1 - o)}
        y2={y1 + (y0 - y1) * (1 - o)}
        stroke={isBad ? C.accent : lit ? C.white : '#5A5A60'}
        strokeWidth={isBad || lit ? 5 : 3}
        strokeDasharray={dimmed ? '10 10' : undefined}
        opacity={dimmed ? 1 - 0.55 * ignore : 1}
      />
    );
  };
  const R = TREE.R;
  const G = TREE.G;
  const B = TREE.B;
  const sealX = R.x + 260;
  return (
    <g>
      <Backdrop dark />
      <Glow x={960} y={300} r={1100} ry={700} color={C.screen} opacity={0.12} />
      {/* faint grid paper */}
      {Array.from({length: 25}, (_, i) => (
        <line key={'v' + i} x1={i * 80} x2={i * 80} y1={0} y2={1080} stroke="#FFFFFF" strokeWidth={1} opacity={0.035} />
      ))}
      {Array.from({length: 14}, (_, i) => (
        <line key={'h' + i} x1={0} x2={1920} y1={i * 80} y2={i * 80} stroke="#FFFFFF" strokeWidth={1} opacity={0.035} />
      ))}
      {EDGES.map(edge)}
      {fake > 0.05 ? (
        <path
          d={`M${B.x + 40},${B.y + NODE_H / 2} L${G.x + (1 - fake) * 260},${G.y - (NODE_H + 22) / 2}`}
          stroke={C.accent}
          strokeWidth={4}
          strokeDasharray="10 8"
          opacity={fake * (ignore > 0 ? 1 - 0.55 * ignore : 1)}
        />
      ) : null}
      {Object.values(TREE).map(node)}
      {sp ? (
        <g>
          <Glow x={sp[0]} y={sp[1]} r={120} color={C.white} opacity={0.9} />
          <circle cx={sp[0]} cy={sp[1]} r={12} fill={C.white} />
        </g>
      ) : null}
      {/* root seal: MATCH (white) or NO MATCH (red) */}
      {bad('R') > 0.5 ? (
        <text x={sealX} y={R.y + 16} fontFamily={LOOK.display} fontSize={46} fill={C.accent} letterSpacing={3}>
          ✕ NO MATCH
        </text>
      ) : match > 0 ? (
        <text x={sealX} y={R.y + 16} fontFamily={LOOK.display} fontSize={46} fill={C.white} letterSpacing={3} opacity={match}>
          ✓ MATCH
        </text>
      ) : null}
    </g>
  );
};

// ---------------------------------------------------------------- minted coins as data
export const CHART = {base: 860, top: 300, x1: 600, x2: 960, w: 220};
export const ESC_H = 0.35; // share of bar 2 that got away (~$100M of ~$570M across both bars)
export const MintChart: React.FC<{g1: number; g2: number; total?: number; usd?: number; frozen?: number; escape?: number; escO?: number}> = ({
  g1,
  g2,
  total = 0,
  usd = 0,
  frozen = 0,
  escape = 0,
  escO = 0,
}) => {
  const t = useCurrentFrame();
  const H = CHART.base - CHART.top;
  const red = '#C42222';
  const barFill = (k: number) => blend(red, '#4A4A50', k);
  const bar = (x: number, g: number, label: string, k: number, cut = 0) => {
    const h = H * g * (1 - cut);
    return (
      <g>
        <rect x={x} y={CHART.base - h} width={CHART.w} height={h} fill={barFill(k)} stroke={k > 0.5 ? '#6A6A70' : C.accent} strokeWidth={3} />
        <text x={x + CHART.w / 2} y={CHART.base + 52} textAnchor="middle" fontFamily={LOOK.font} fontWeight={700} fontSize={34} fill="#B0B0B6" letterSpacing={4}>
          {label}
        </text>
        {g > 0.05 && frozen < 0.5 ? (
          <text x={x + CHART.w / 2} y={CHART.base - h - 22} textAnchor="middle" fontFamily={LOOK.mono} fontWeight={700} fontSize={30} fill={C.white}>
            {`${Math.round(1_000_000 * g).toLocaleString('en-US')} BNB`}
          </text>
        ) : null}
      </g>
    );
  };
  const escY = CHART.base - H * g2;
  const escH = H * ESC_H;
  const escX = CHART.x2 + escape * 560;
  return (
    <g>
      <Backdrop dark />
      <Glow x={900} y={300} r={900} ry={600} color={C.lamp} opacity={0.12} />
      {/* axis */}
      <line x1={520} x2={1260} y1={CHART.base} y2={CHART.base} stroke="#6A6A70" strokeWidth={3} />
      <line x1={520} x2={520} y1={CHART.base} y2={CHART.top - 30} stroke="#6A6A70" strokeWidth={3} />
      {[0, 0.5, 1].map((k) => (
        <g key={k}>
          <line x1={508} x2={520} y1={CHART.base - H * k} y2={CHART.base - H * k} stroke="#6A6A70" strokeWidth={3} />
          <text x={496} y={CHART.base - H * k + 10} textAnchor="end" fontFamily={LOOK.mono} fontWeight={700} fontSize={26} fill="#8A8A90">
            {k === 0 ? '0' : k === 0.5 ? '500K' : '1M'}
          </text>
          {k > 0 ? <line x1={520} x2={1260} y1={CHART.base - H * k} y2={CHART.base - H * k} stroke="#FFFFFF" strokeWidth={1} opacity={0.06} /> : null}
        </g>
      ))}
      {bar(CHART.x1, g1, 'MINT 1', frozen)}
      {bar(CHART.x2, g2, 'MINT 2', frozen, escO > 0 ? ESC_H : 0)}
      {/* totals, beside the bars */}
      {total > 0 && frozen < 1 ? (
        <g opacity={total * (1 - frozen)}>
          <path d={`M1250,${CHART.top} L1270,${CHART.top} L1270,${CHART.base} L1250,${CHART.base}`} stroke={C.white} strokeWidth={3} fill="none" />
          <text x={1300} y={CHART.top + 210} fontFamily={LOOK.font} fontWeight={700} fontSize={34} fill="#A0A0A6" letterSpacing={4}>
            CONJURED
          </text>
          <text x={1300} y={CHART.top + 300} fontFamily={LOOK.display} fontSize={88} fill={C.white} letterSpacing={2}>
            {`${Math.round(2_000_000 * Math.min(1, (g1 + g2) / 2)).toLocaleString('en-US')}`}
          </text>
          <text x={1300} y={CHART.top + 346} fontFamily={LOOK.font} fontWeight={700} fontSize={34} fill="#A0A0A6" letterSpacing={4}>
            BNB
          </text>
          <text x={1300} y={CHART.top + 440} fontFamily={LOOK.display} fontSize={76} fill={C.accent} letterSpacing={2} opacity={usd}>
            ≈ $570,000,000
          </text>
        </g>
      ) : null}
      {/* frozen: a white padlock + label on the trapped bars */}
      {frozen > 0 ? (
        <g opacity={frozen}>
          <Padlock x={CHART.x1 + CHART.w / 2} y={CHART.base - 200} s={0.22} />
          <Padlock x={CHART.x2 + CHART.w / 2} y={CHART.base - 200} s={0.22} />
          <path d={`M1250,${CHART.base - H * (1 - ESC_H)} L1270,${CHART.base - H * (1 - ESC_H)} L1270,${CHART.base} L1250,${CHART.base}`} stroke={C.white} strokeWidth={3} fill="none" />
          <text x={1300} y={CHART.base - H * (1 - ESC_H) * 0.5 + 20 + 0 * t} fontFamily={LOOK.display} fontSize={60} fill={C.white} letterSpacing={6}>
            TRAPPED
          </text>
        </g>
      ) : null}
      {/* the slice that got away */}
      {escO > 0 ? (
        <g opacity={escO}>
          <rect x={escX} y={escY} width={CHART.w} height={escH} fill={red} stroke={C.accent} strokeWidth={4} />
          <text x={escX + CHART.w / 2} y={escY - 58} textAnchor="middle" fontFamily={LOOK.display} fontSize={48} fill={C.accent} letterSpacing={2} opacity={interpolate(escape, [0.6, 1], [0, 1], CL)}>
            ≈ $100M GOT OUT
          </text>
        </g>
      ) : null}
    </g>
  );
};
export const escBox = (escape: number) => ({x: CHART.x2 + escape * 560, y: CHART.top, w: CHART.w, h: (CHART.base - CHART.top) * ESC_H});

// ---------------------------------------------------------------- screens
export const Monitor: React.FC<{title?: string; children?: React.ReactNode}> = ({title = '', children}) => {
  const t = useCurrentFrame();
  return (
    <g>
      <Backdrop dark />
      <Glow x={960} y={520} r={1200} ry={700} color={C.screen} opacity={0.14 + 0.01 * Math.sin(t * 0.3)} />
      <rect x={220} y={100} width={1480} height={820} rx={24} fill="#1E1E22" stroke="#34343A" strokeWidth={3} />
      <rect x={260} y={140} width={1400} height={740} rx={6} fill="#0F0F12" />
      <rect x={260} y={140} width={1400} height={56} fill="#1A1A1E" />
      <text x={300} y={178} fontFamily={LOOK.mono} fontWeight={700} fontSize={26} fill="#7A7A80">
        {title}
      </text>
      {[0, 1, 2].map((i) => (
        <circle key={i} cx={1560 + i * 32} cy={168} r={8} fill="#3A3A40" />
      ))}
      {children}
      <rect x={880} y={920} width={160} height={70} fill="#1E1E22" />
    </g>
  );
};

export const CODE = [
  'func verifyProof(proof Proof, root Hash) bool {',
  '  h := hash(proof.Leaf)',
  '  for _, node := range proof.Path {',
  '    if node.Left != nil {',
  '      h = hash(node.Left, h)',
  '    }',
  '    // node.Right is never looked at',
  '  }',
  '  return h == root',
  '}',
];
export const CODE_X = 380;
export const codeY = (i: number) => 270 + i * 58;
export const CodeView: React.FC<{typed?: number; fix?: number}> = ({typed = 999, fix = 0}) => {
  const t = useCurrentFrame();
  let left = typed;
  return (
    <Monitor title="iavl/proof.go">
      {CODE.map((l, i) => {
        const n = Math.max(0, Math.min(l.length, left));
        left -= l.length;
        const flaw = i === 6;
        const show = flaw && fix > 0 ? '    // both sides now checked' : l;
        return (
          <g key={i}>
            <text x={CODE_X - 70} y={codeY(i)} textAnchor="end" fontFamily={LOOK.mono} fontWeight={700} fontSize={28} fill="#4A4A50">
              {i + 1}
            </text>
            <text x={CODE_X} y={codeY(i)} fontFamily={LOOK.mono} fontWeight={700} fontSize={34} fill={flaw ? (fix > 0 ? C.white : '#B8B8BE') : '#D0D0D4'} style={{whiteSpace: 'pre'}} opacity={flaw && fix > 0 ? fix : 1}>
              {show.slice(0, flaw && fix > 0 ? show.length : n)}
            </text>
          </g>
        );
      })}
      {fix > 0 ? (
        <g>
          {/* the old line struck out in red, the fix typed in under it */}
          <line x1={CODE_X + 110} x2={CODE_X + 110 + (monoW(CODE[4].trim(), 34) + 10) * Math.min(1, fix * 2)} y1={codeY(4) - 11} y2={codeY(4) - 11} stroke={C.accent} strokeWidth={6} strokeLinecap="round" />
          <text x={CODE_X + 110 + monoW(CODE[4].trim(), 34) + 40} y={codeY(4)} fontFamily={LOOK.mono} fontWeight={700} fontSize={34} fill={C.white} style={{whiteSpace: 'pre'}}>
            {'hash(node.Left, node.Right, h)'.slice(0, Math.max(0, Math.floor((fix - 0.45) * 70)))}
          </text>
        </g>
      ) : null}
      <rect x={CODE_X + 4 + monoW(CODE[Math.min(CODE.length - 1, 9)], 34)} y={codeY(9) - 28} width={18} height={34} fill={C.white} opacity={Math.floor(t / 15) % 2 ? 0.8 : 0} />
    </Monitor>
  );
};

// A screen seen over the attacker's shoulder (hooded). Children draw in screen space (x 420..1780, y 130..860).
export const OverShoulder: React.FC<{title: string; children?: React.ReactNode}> = ({title, children}) => {
  const f = useCurrentFrame();
  const l = C.screen;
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
      {/* the viewer from behind: a hood, rim-lit by the screen */}
      <ellipse cx={260} cy={1180} rx={440} ry={310} fill="#232327" />
      <path d="M90,1000 Q80,640 300,620 Q520,640 510,1000 Z" fill="#2A2A2F" />
      <path d="M330,622 Q500,650 512,900" stroke={l} strokeWidth={6} fill="none" opacity={0.45} />
    </g>
  );
};

// ---------------------------------------------------------------- the attacker's desk (side view)
export const AttackerDesk: React.FC<{heroX: number}> = ({heroX}) => {
  const t = useCurrentFrame();
  const dx = heroX + 104;
  const deskY = FLOOR - 150;
  return (
    <g>
      <Ground floor={FLOOR} />
      {/* blinds: thin slits of street light */}
      {Array.from({length: 7}, (_, i) => (
        <rect key={i} x={260} y={240 + i * 34} width={300} height={10} fill={C.street} opacity={0.08} />
      ))}
      <WRect x={heroX - 60} y={FLOOR - 104} w={120} h={14} fill="#55555A" seed={30} />
      <WLine pts={[[heroX - 56, FLOOR - 104], [heroX - 64, FLOOR - 280]]} sw={7} seed={31} />
      <WLine pts={[[heroX, FLOOR - 90], [heroX, FLOOR - 20]]} sw={6} seed={32} />
      <WLine pts={[[heroX - 50, FLOOR - 4], [heroX + 50, FLOOR - 4]]} sw={6} seed={33} />
      <WRect x={dx} y={deskY} w={560} h={18} fill="#5A5A60" seed={34} />
      <WLine pts={[[dx + 20, deskY + 18], [dx + 20, FLOOR]]} sw={6} seed={35} />
      <WLine pts={[[dx + 540, deskY + 18], [dx + 540, FLOOR]]} sw={6} seed={36} />
      {/* laptop, screen toward him */}
      <rect x={dx + 120} y={deskY - 8} width={240} height={8} fill="#6A6A70" />
      <path d={`M${dx + 350},${deskY - 8} L${dx + 400},${deskY - 190}`} stroke="#6A6A70" strokeWidth={12} strokeLinecap="round" />
      <Glow x={dx + 330} y={deskY - 100} r={380} color={C.screen} opacity={0.45 * (0.96 + 0.04 * Math.sin(t * 0.3))} />
      <Cone x={dx + 250} y={deskY - 190} topW={40} bottomW={10} h={1} color={C.screen} opacity={0} />
      {/* a printed receipt on the desk */}
      <rect x={dx + 420} y={deskY - 4} width={90} height={4} fill="#D0D0D4" />
    </g>
  );
};

// ---------------------------------------------------------------- the archive drawer
export const ArchiveDrawer: React.FC<{rise: number}> = ({rise}) => {
  const tabs = ['2018', '2019', '2020', '2021', '2022'];
  const cy = 640 - rise * 470;
  return (
    <g>
      <Backdrop dark />
      <Glow x={960} y={120} r={1000} color={C.lamp} opacity={0.3} />
      {/* index cards + dividers inside the drawer */}
      {tabs.map((tb, i) => {
        const x = 380 + i * 240;
        return (
          <g key={tb}>
            <rect x={x} y={560} width={200} height={200} fill="#9A9AA0" />
            <rect x={x + 40} y={520} width={120} height={44} rx={6} fill="#B8B8BE" />
            <text x={x + 100} y={553} textAnchor="middle" fontFamily={LOOK.mono} fontWeight={700} fontSize={28} fill={INK}>
              {tb}
            </text>
          </g>
        );
      })}
      {/* the card being pulled out from 2020 */}
      <g>
        <rect x={610} y={cy + 12} width={700} height={460} fill="#000" opacity={0.45} />
        <rect x={600} y={cy} width={700} height={460} fill={PAPER} stroke="#8A8A90" strokeWidth={2} />
        <text x={640} y={cy + 70} fontFamily={LOOK.font} fontWeight={700} fontSize={40} fill={INK} letterSpacing={3}>
          WITHDRAWAL · BEACON → SMART
        </text>
        <line x1={640} x2={1260} y1={cy + 96} y2={cy + 96} stroke="#7A7A80" strokeWidth={2} />
        {['DATE    AUG 2020', 'BLOCK   110,217,401', 'PROOF   e5d2·9c41·b7e2', 'STATUS  GENUINE'].map((l, i) => (
          <text key={i} x={640} y={cy + 170 + i * 66} fontFamily={LOOK.mono} fontWeight={700} fontSize={36} fill="#2A2A2E" style={{whiteSpace: 'pre'}}>
            {l}
          </text>
        ))}
      </g>
      {/* drawer front */}
      <rect x={300} y={700} width={1320} height={320} fill="#3A3A40" stroke="#222226" strokeWidth={4} />
      <rect x={860} y={800} width={200} height={50} rx={10} fill="#55555A" />
      <rect x={880} y={740} width={160} height={40} fill="#D0D0D4" />
      <text x={960} y={769} textAnchor="middle" fontFamily={LOOK.mono} fontWeight={700} fontSize={22} fill={INK}>
        RECEIPTS
      </text>
    </g>
  );
};
export const archiveCardY = (rise: number) => 640 - rise * 470;

// ---------------------------------------------------------------- validator hall + switches
export const ValidatorHall: React.FC<{alarm: number}> = ({alarm}) => {
  const t = useCurrentFrame();
  return (
    <g>
      <Ground floor={FLOOR} />
      <Glow x={960} y={90} r={900} ry={300} color={C.lamp} opacity={0.18} />
      {[0, 1, 2, 3, 4, 5].map((i) => {
        const x = 120 + i * 290;
        return (
          <g key={i}>
            <rect x={x} y={FLOOR - 560} width={200} height={560} fill="#26262B" stroke="#3A3A40" strokeWidth={3} />
            {Array.from({length: 10}, (_, r) => (
              <g key={r}>
                <rect x={x + 16} y={FLOOR - 540 + r * 52} width={168} height={40} fill="#1C1C20" stroke="#34343A" strokeWidth={2} />
                {[0, 1, 2].map((c) => (
                  <circle key={c} cx={x + 140 + c * 14} cy={FLOOR - 520 + r * 52} r={4} fill={C.white} opacity={random(`v${i}${r}${c}${Math.floor((t + i * 7 + r * 3) / 9)}`) > 0.4 ? 0.85 : 0.15} />
                ))}
              </g>
            ))}
          </g>
        );
      })}
      {/* alarm beacon on the wall */}
      <rect x={940} y={150} width={40} height={20} fill="#3A3A40" />
      <path d="M940,150 Q960,110 980,150 Z" fill={alarm > 0 ? C.accent : '#3A2224'} />
      {alarm > 0 ? <Glow x={960} y={140} r={420} color={C.accent} opacity={alarm * (0.45 + 0.35 * Math.max(0, Math.sin(t * 0.25)))} /> : null}
    </g>
  );
};

export const SWITCHES = 32;
export const switchXY = (i: number): Pt => [420 + (i % 8) * 154, 400 + Math.floor(i / 8) * 146];
export const SwitchPanel: React.FC<{offAt: (i: number) => number}> = ({offAt}) => {
  const t = useCurrentFrame();
  const online = Array.from({length: SWITCHES}, (_, i) => t < offAt(i)).filter(Boolean).length;
  return (
    <g>
      <Backdrop dark />
      <Glow x={960} y={140} r={900} ry={500} color={C.lamp} opacity={0.2} />
      <rect x={300} y={180} width={1320} height={810} rx={18} fill="#2A2A2F" stroke="#3A3A40" strokeWidth={4} />
      <text x={360} y={266}fontFamily={LOOK.font} fontWeight={700} fontSize={40} fill="#B0B0B6" letterSpacing={4}>
        VALIDATORS ONLINE
      </text>
      <text x={1560} y={272} textAnchor="end" fontFamily={LOOK.display} fontSize={72} fill={online === 0 ? C.accent : C.white} letterSpacing={2}>
        {online}
      </text>
      <line x1={360} x2={1560} y1={296} y2={296}stroke="#45454B" strokeWidth={3} />
      {Array.from({length: SWITCHES}, (_, i) => {
        const [x, y] = switchXY(i);
        const k = interpolate(t, [offAt(i), offAt(i) + 6], [0, 1], EASE);
        return (
          <g key={i}>
            <circle cx={x} cy={y - 20} r={9} fill={C.white} opacity={0.9 * (1 - k) + 0.08} />
            {k < 1 ? <Glow x={x} y={y - 20} r={40} color={C.white} opacity={0.5 * (1 - k)} /> : null}
            <rect x={x - 26} y={y} width={52} height={70} rx={8} fill="#18181B" stroke="#45454B" strokeWidth={2} />
            <rect x={x - 9} y={y + 8 + k * 30} width={18} height={24} rx={5} fill="#B8B8BE" />
            <text x={x} y={y + 104} textAnchor="middle" fontFamily={LOOK.mono} fontWeight={700} fontSize={18} fill="#7A7A80">
              {`V${String(i + 1).padStart(2, '0')}`}
            </text>
          </g>
        );
      })}
    </g>
  );
};

// ---------------------------------------------------------------- money moving: the attacker's wallet and where it went
export const HUB: Pt = [960, 560];
export const FLOW_NODES: {p: Pt; label: string; group: number}[] = [
  {p: [1360, 260], label: 'SWAPPED', group: 0},
  {p: [1400, 450], label: 'BORROWED AGAINST', group: 1},
  {p: [1380, 660], label: 'BRIDGE → ETHEREUM', group: 2},
  {p: [1260, 850], label: 'BRIDGE → FANTOM', group: 2},
  {p: [560, 300], label: 'BRIDGE → AVALANCHE', group: 2},
  {p: [540, 830], label: 'BRIDGE → POLYGON', group: 2},
];
export const FlowNet: React.FC<{show: number[]}> = ({show}) => {
  const t = useCurrentFrame();
  return (
    <g>
      <Backdrop dark />
      {Array.from({length: 25}, (_, i) => (
        <line key={'v' + i} x1={i * 80} x2={i * 80} y1={0} y2={1080} stroke="#FFFFFF" strokeWidth={1} opacity={0.03} />
      ))}
      {FLOW_NODES.map((n, i) => {
        const o = show[n.group] ?? 0;
        if (o <= 0) return null;
        const [x, y] = n.p;
        const ex = HUB[0] + (x - HUB[0]) * o;
        const ey = HUB[1] + (y - HUB[1]) * o;
        const left = x < HUB[0];
        return (
          <g key={i}>
            <line x1={HUB[0]} y1={HUB[1]} x2={ex} y2={ey} stroke="#6A6A70" strokeWidth={3} strokeDasharray="12 8" strokeDashoffset={-t * 1.5} />
            {o >= 1
              ? [0, 1, 2].map((k) => {
                  const u = ((t * 0.02 + k / 3 + i * 0.13) % 1);
                  return <circle key={k} cx={HUB[0] + (x - HUB[0]) * u} cy={HUB[1] + (y - HUB[1]) * u} r={9} fill={C.accent} opacity={Math.sin(u * Math.PI)} />;
                })
              : null}
            <g opacity={interpolate(o, [0.7, 1], [0, 1], CL)}>
              <circle cx={x} cy={y} r={34} fill="#232327" stroke="#8A8A90" strokeWidth={3} />
              <text x={left ? x - 54 : x + 54} y={y + 12} textAnchor={left ? 'end' : 'start'} fontFamily={LOOK.font} fontWeight={700} fontSize={32} fill={C.white} letterSpacing={3}>
                {n.label}
              </text>
            </g>
          </g>
        );
      })}
      {/* the wallet */}
      <Glow x={HUB[0]} y={HUB[1]} r={220} color={C.accent} opacity={0.4 + 0.1 * Math.sin(t / 8)} />
      <rect x={HUB[0] - 120} y={HUB[1] - 70} width={240} height={140} rx={16} fill="#241113" stroke={C.accent} strokeWidth={4} />
      <text x={HUB[0]} y={HUB[1] - 12} textAnchor="middle" fontFamily={LOOK.font} fontWeight={700} fontSize={28} fill={C.accent} letterSpacing={3}>
        ATTACKER
      </text>
      <text x={HUB[0]} y={HUB[1] + 34} textAnchor="middle" fontFamily={LOOK.mono} fontWeight={700} fontSize={28} fill={C.white}>
        0x489a…9bec
      </text>
    </g>
  );
};

// ---------------------------------------------------------------- an ID card for nobody
export const IdCard: React.FC<{stampO: number}> = ({stampO}) => (
  <g>
    <Backdrop dark />
    <Glow x={1300} y={100} r={1000} color={C.lamp} opacity={0.3} />
    <g transform="rotate(-3 960 540)">
      <rect x={430} y={250} width={1060} height={600} rx={26} fill="#000" opacity={0.5} transform="translate(12 14)" />
      <rect x={430} y={250} width={1060} height={600} rx={26} fill={PAPER} stroke="#8A8A90" strokeWidth={3} />
      <rect x={430} y={250} width={1060} height={90} rx={26} fill="#9A9AA0" />
      <rect x={430} y={310} width={1060} height={30} fill="#9A9AA0" />
      <text x={490} y={310} fontFamily={LOOK.font} fontWeight={700} fontSize={40} fill={INK} letterSpacing={5}>
        SUBJECT FILE
      </text>
      {/* blank photo */}
      <rect x={490} y={390} width={300} height={380} fill="#B0B0B6" stroke="#7A7A80" strokeWidth={3} />
      <circle cx={640} cy={530} r={80} fill="#8A8A90" />
      <path d="M520,770 Q640,600 760,770 Z" fill="#8A8A90" />
      <text x={640} y={562} textAnchor="middle" fontFamily={LOOK.display} fontSize={110} fill="#B0B0B6">
        ?
      </text>
      {['NAME     —', 'WALLET   0x489a…9bec', 'TAKEN    2,000,000 BNB', 'FOUND    NEVER'].map((l, i) => (
        <text key={i} x={840} y={440 + i * 80} fontFamily={LOOK.mono} fontWeight={700} fontSize={36} fill="#2A2A2E" style={{whiteSpace: 'pre'}}>
          {l}
        </text>
      ))}
      <Stamp x={1180} y={760} text="UNNAMED" o={stampO} size={64} rot={-8} />
    </g>
  </g>
);

// ---------------------------------------------------------------- the registration form (relayer sign-up)
export const RegForm: React.FC<{f: number; from: number; depositAt: number}> = ({f, from, depositAt}) => {
  const rows: [string, string][] = [
    ['ACCOUNT', '0x489a8756…f79bec'],
    ['ROLE', 'RELAYER'],
    ['DEPOSIT', '100 BNB'],
  ];
  const ok = f > depositAt + 40;
  return (
    <g>
      <text x={500} y={270} fontFamily={LOOK.font} fontWeight={700} fontSize={48} fill={C.white} letterSpacing={4}>
        REGISTER AS A RELAYER
      </text>
      <text x={500} y={320} fontFamily={LOOK.font} fontWeight={700} fontSize={28} fill="#8A8A90" letterSpacing={3}>
        CARRIES MESSAGES ACROSS THE BRIDGE
      </text>
      {rows.map(([k, v], i) => {
        const y = 420 + i * 110;
        const start = from + i * 24;
        return (
          <g key={k}>
            <text x={500} y={y + 46} fontFamily={LOOK.font} fontWeight={700} fontSize={34} fill="#A0A0A6" letterSpacing={4}>
              {k}
            </text>
            <rect x={760} y={y} width={820} height={70} rx={6} fill="#18181B" stroke="#45454B" strokeWidth={2} />
            <text x={784} y={y + 48} fontFamily={LOOK.mono} fontWeight={700} fontSize={36} fill={C.white}>
              {v.slice(0, Math.max(0, Math.floor((f - start) * 1.2)))}
            </text>
          </g>
        );
      })}
      <rect x={760} y={760} width={300} height={70} rx={8} fill={ok ? '#D8D8DC' : '#2A2A2F'} stroke="#6A6A70" strokeWidth={2} />
      <text x={910} y={808} textAnchor="middle" fontFamily={LOOK.font} fontWeight={700} fontSize={34} fill={ok ? INK : '#A0A0A6'} letterSpacing={4}>
        {ok ? 'REGISTERED ✓' : 'REGISTER'}
      </text>
    </g>
  );
};
export const REG_DEPOSIT_Y = 420 + 2 * 110 + 35;
