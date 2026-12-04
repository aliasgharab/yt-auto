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
export const DOMAIN = 'iuqerfsodp9ifjaposdfjhgosurijfaewrwergwea.com';
export const DOMAIN_SHORT = 'iuqerfsodp9ifj...wergwea.com';

// ---------------------------------------------------------------- paper + stamp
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
  stampSize?: number;
  header?: string;
  behind?: React.ReactNode;
  children?: React.ReactNode;
}> = ({x = 560, y = 150, w = 800, h = 780, title, lines, reveal, tilt = -2, size = 40, gap = 64, stamp, stampAt = 0, stampXY, stampSize = 66, header, behind, children}) => {
  const t = useCurrentFrame();
  const [stx, sty] = stampXY ?? [x + w - 230, y + h - 110];
  return (
    <g>
      <Backdrop dark />
      <Glow x={x + w * 0.9} y={y - 40} r={1000} color={C.lamp} opacity={0.3} />
      {behind}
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
          const r0 = reveal ? reveal[i] ?? 0 : i * 10;
          const n = Math.max(0, Math.floor((t - r0) * 1.8));
          return (
            <text key={i} x={x + 60} y={y + (title ? 210 : 110) + i * gap} fontFamily={LOOK.mono} fontWeight={700} fontSize={size} fill="#2A2A2E" style={{whiteSpace: 'pre'}}>
              {l.slice(0, n)}
            </text>
          );
        })}
        {stamp ? <Stamp x={stx} y={sty} text={stamp} size={stampSize} o={interpolate(t, [stampAt, stampAt + 4], [0, 1], CL)} /> : null}
        {children}
      </g>
    </g>
  );
};

// ---------------------------------------------------------------- the receipt (cold open)
export const RECEIPT = {x: 660, y: 178, w: 600, h: 826};
export const RECEIPT_TOTAL_Y = RECEIPT.y + 720;
export const Receipt: React.FC<{show?: number}> = ({show = 1}) => {
  const t = useCurrentFrame();
  const {x, y, w, h} = RECEIPT;
  const rows: [string, string][] = [
    ['ORDER', '#0512-1503'],
    ['DATE', '12 MAY 2017'],
    ['TIME', '15:03 BST'],
    ['', ''],
    ['1 x DOMAIN NAME', '1 YEAR'],
    ['iuqerfsodp9ifjapo...', ''],
    ['...wergwea.com', '$10.69'],
    ['PRIVACY', '$0.00'],
  ];
  const zig = Array.from({length: 21}, (_, i) => `${x + w - (i * w) / 20},${y + h + (i % 2 ? 14 : 0)}`).join(' ');
  return (
    <g>
      <Backdrop dark />
      <Glow x={1250} y={80} r={1000} color={C.lamp} opacity={0.32} />
      <g transform={`rotate(-2.5 ${x + w / 2} ${y + h / 2})`} opacity={show}>
        <rect x={x + 12} y={y + 16} width={w} height={h} fill="#000" opacity={0.5} />
        <polygon points={`${x},${y} ${x + w},${y} ${zig}`} fill="#D4D4D6" />
        <text x={x + w / 2} y={y + 90} textAnchor="middle" fontFamily={LOOK.display} fontSize={56} fill={INK} letterSpacing={4}>
          RECEIPT
        </text>
        <text x={x + w / 2} y={y + 134} textAnchor="middle" fontFamily={LOOK.mono} fontWeight={700} fontSize={22} fill="#55555A" letterSpacing={2}>
          DOMAIN REGISTRAR · ONLINE ORDER
        </text>
        <line x1={x + 40} x2={x + w - 40} y1={y + 170} y2={y + 170} stroke="#55555A" strokeWidth={2} strokeDasharray="8 6" />
        {rows.map(([a, b], i) => {
          const o = interpolate(t, [4 + i * 4, 10 + i * 4], [0, 1], CL);
          return (
            <g key={i} opacity={o} fontFamily={LOOK.mono} fontWeight={700} fontSize={28} fill="#2A2A2E">
              <text x={x + 40} y={y + 230 + i * 52}>{a}</text>
              <text x={x + w - 40} y={y + 230 + i * 52} textAnchor="end">
                {b}
              </text>
            </g>
          );
        })}
        <line x1={x + 40} x2={x + w - 40} y1={y + 660} y2={y + 660} stroke="#55555A" strokeWidth={2} strokeDasharray="8 6" />
        <text x={x + 40} y={RECEIPT_TOTAL_Y + 16} fontFamily={LOOK.display} fontSize={50} fill={INK} letterSpacing={3}>
          TOTAL
        </text>
        <text x={x + w - 40} y={RECEIPT_TOTAL_Y + 16} textAnchor="end" fontFamily={LOOK.display} fontSize={64} fill={INK} letterSpacing={2}>
          $10.69
        </text>
        <text x={x + w / 2} y={y + 786} textAnchor="middle" fontFamily={LOOK.mono} fontWeight={700} fontSize={22} fill="#6A6A70" letterSpacing={2}>
          THANK YOU FOR YOUR ORDER
        </text>
        {/* faint barcode */}
        {Array.from({length: 30}, (_, i) => (
          <rect key={i} x={x + 150 + i * 10} y={y + 798} width={random(`bc${i}`) > 0.5 ? 5 : 2} height={20} fill="#55555A" opacity={0.7 + 0 * t} />
        ))}
      </g>
    </g>
  );
};

// ---------------------------------------------------------------- screens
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

// The ransom window (generic drawing of the note's layout). price: '$300' or '$600'.
export const RANSOM_PRICE: Pt = [1150, 640];
export const RANSOM_TIMER: Pt = [470, 560];
export const RansomWindow: React.FC<{price?: string; lines?: number; doubled?: number}> = ({price = '$300', lines = 1, doubled = 0}) => {
  const t = useCurrentFrame();
  const sec = 59 - (Math.floor(t / 30) % 60);
  const BODY = [
    "What happened to my computer?",
    'Your important files are encrypted.',
    'Many of your documents, photos, videos',
    'and databases are no longer accessible.',
    '',
    'Can I recover my files?',
    'Sure. But you have not so enough time.',
  ];
  return (
    <g>
      <Backdrop dark />
      <Glow x={960} y={520} r={1200} ry={700} color={C.accent} opacity={0.12 + 0.01 * Math.sin(t * 0.3)} />
      {/* window frame */}
      <rect x={210} y={110} width={1500} height={830} fill="#2A2A2E" stroke="#4A4A50" strokeWidth={3} />
      <rect x={210} y={110} width={1500} height={50} fill="#3A3A40" />
      <text x={240} y={145} fontFamily={LOOK.mono} fontWeight={700} fontSize={24} fill="#D8D8DC">
        Wana Decrypt0r 2.0
      </text>
      <rect x={230} y={175} width={1460} height={745} fill="#4A0C0E" />
      {/* left column: lock + timers */}
      <g>
        <rect x={270} y={200} width={400} height={250} fill="#3A0809" />
        <path d="M420,310 l0,-40 a50,50 0 0 1 100,0 l0,40" stroke="#E8E8EA" strokeWidth={16} fill="none" />
        <rect x={395} y={306} width={150} height={110} rx={10} fill="#E8E8EA" />
        <circle cx={470} cy={350} r={14} fill="#3A0809" />
        <rect x={464} y={356} width={12} height={34} fill="#3A0809" />
        <rect x={270} y={470} width={400} height={170} fill="#2A0607" stroke="#7A2A2C" strokeWidth={2} />
        <text x={470} y={510} textAnchor="middle" fontFamily={LOOK.mono} fontWeight={700} fontSize={22} fill="#E0B0B0">
          Payment will be raised on
        </text>
        <text x={470} y={546} textAnchor="middle" fontFamily={LOOK.mono} fontWeight={700} fontSize={22} fill="#E8E8EA">
          5/15/2017 16:25:02
        </text>
        <text x={RANSOM_TIMER[0]} y={RANSOM_TIMER[1] + 50} textAnchor="middle" fontFamily={LOOK.mono} fontWeight={700} fontSize={48} fill="#FFFFFF">
          {`02:23:59:${String(sec).padStart(2, '0')}`}
        </text>
        <rect x={270} y={660} width={400} height={170} fill="#2A0607" stroke="#7A2A2C" strokeWidth={2} />
        <text x={470} y={700} textAnchor="middle" fontFamily={LOOK.mono} fontWeight={700} fontSize={22} fill="#E0B0B0">
          Your files will be lost on
        </text>
        <text x={470} y={736} textAnchor="middle" fontFamily={LOOK.mono} fontWeight={700} fontSize={22} fill="#E8E8EA">
          5/19/2017 16:25:02
        </text>
        <text x={470} y={796} textAnchor="middle" fontFamily={LOOK.mono} fontWeight={700} fontSize={48} fill="#FFFFFF">
          {`06:23:59:${String(sec).padStart(2, '0')}`}
        </text>
      </g>
      {/* right column: the note */}
      <rect x={710} y={200} width={950} height={380} fill="#F0F0F0" />
      <text x={740} y={250} fontFamily={LOOK.mono} fontWeight={700} fontSize={30} fill="#111">
        Ooops, your files have been encrypted!
      </text>
      {BODY.map((l, i) => (
        <text key={i} x={740} y={300 + i * 38} fontFamily={LOOK.mono} fontWeight={700} fontSize={24} fill={i === 0 || i === 5 ? '#111' : '#444'} opacity={interpolate(t, [i * 3, i * 3 + 6], [0, lines], CL)}>
          {l}
        </text>
      ))}
      {/* payment box */}
      <rect x={710} y={600} width={950} height={130} fill="#2A0607" stroke="#7A2A2C" strokeWidth={2} />
      <text x={740} y={652} fontFamily={LOOK.mono} fontWeight={700} fontSize={26} fill="#E8E8EA">
        Send
      </text>
      <text x={RANSOM_PRICE[0]} y={RANSOM_PRICE[1] + 14} textAnchor="middle" fontFamily={LOOK.display} fontSize={doubled > 0.5 ? 64 : 58} fill="#FFFFFF" letterSpacing={2}>
        {doubled > 0.5 ? '$600' : price}
      </text>
      <text x={740} y={700} fontFamily={LOOK.mono} fontWeight={700} fontSize={26} fill="#E8E8EA">
        worth of bitcoin to this address:
      </text>
      <text x={1300} y={652} fontFamily={LOOK.mono} fontWeight={700} fontSize={26} fill="#E8E8EA">
        in bitcoin
      </text>
      <rect x={710} y={750} width={950} height={70} fill="#1A0405" />
      <text x={740} y={796} fontFamily={LOOK.mono} fontWeight={700} fontSize={28} fill="#E0B0B0">
        12t9YDPgwueZ9NyMgw519p7AA8isjr6SMw
      </text>
      {['Check Payment', 'Decrypt'].map((b, i) => (
        <g key={b}>
          <rect x={710 + i * 490} y={840} width={460} height={64} fill="#D8D8DC" />
          <text x={940 + i * 490} y={882} textAnchor="middle" fontFamily={LOOK.mono} fontWeight={700} fontSize={26} fill="#111">
            {b}
          </text>
        </g>
      ))}
    </g>
  );
};

// A phone held in a hand, close-up. Children draw in screen space (x 720..1200, y 200..960).
export const Phone: React.FC<{title: string; children?: React.ReactNode}> = ({title, children}) => {
  const t = useCurrentFrame();
  return (
    <g>
      <Backdrop dark />
      <Glow x={960} y={560} r={800} ry={600} color={C.screen} opacity={0.14 + 0.01 * Math.sin(t * 0.3)} />
      {/* the hand: a rounded clay mitten wrapping the bottom of the phone */}
      <path d="M640,1100 L660,760 Q670,700 720,700 L720,1100 Z" fill="#8E8E94" />
      <rect x={690} y={130} width={540} height={1000} rx={60} fill="#1E1E22" stroke="#3A3A40" strokeWidth={4} />
      <rect x={714} y={156} width={492} height={950} rx={40} fill="#0F0F12" />
      <rect x={714} y={156} width={492} height={90} rx={40} fill="#1A1A1E" />
      <rect x={714} y={206} width={492} height={40} fill="#1A1A1E" />
      <circle cx={770} cy={204} r={26} fill="#3A3A40" />
      <text x={812} y={214} fontFamily={LOOK.font} fontWeight={700} fontSize={30} fill="#C8C8CC" letterSpacing={3}>
        {title}
      </text>
      {children}
      <path d="M1250,1100 L1236,820 Q1230,780 1190,790 L1180,1100 Z" fill="#8E8E94" />
    </g>
  );
};

// a manila file folder behind a document (folder tab top-left)
export const Folder: React.FC<{x: number; y: number; w: number; h: number; tab: string}> = ({x, y, w, h, tab}) => (
  <g transform={`rotate(2 ${x + w / 2} ${y + h / 2})`}>
    <rect x={x + 12} y={y + 16} width={w} height={h} fill="#000" opacity={0.5} />
    <path d={`M${x},${y} L${x + 30},${y - 50} L${x + 330},${y - 50} L${x + 360},${y} L${x + w},${y} L${x + w},${y + h} L${x},${y + h} Z`} fill="#8E8A80" stroke="#5A5850" strokeWidth={2} />
    <text x={x + 180} y={y - 14} textAnchor="middle" fontFamily={LOOK.mono} fontWeight={700} fontSize={26} fill="#26262A">
      {tab}
    </text>
  </g>
);

// ---------------------------------------------------------------- a computer, front view (for diagrams)
export type PCState = 'dark' | 'on' | 'lit' | 'red';
export const PCIcon: React.FC<{x: number; y: number; s?: number; state?: PCState; o?: number}> = ({x, y, s = 1, state = 'on', o = 1}) => {
  const red = state === 'red';
  const scr = state === 'dark' ? '#141416' : red ? '#5A1214' : state === 'lit' ? '#C8C8CC' : '#3A3A40';
  return (
    <g opacity={o} transform={`translate(${x} ${y}) scale(${s})`}>
      {red ? <Glow x={0} y={-10} r={110} color={C.accent} opacity={0.55} /> : null}
      <rect x={-62} y={-52} width={124} height={86} rx={6} fill="#2A2A2E" stroke="#55555A" strokeWidth={3} />
      <rect x={-52} y={-42} width={104} height={64} fill={scr} />
      {state === 'on' ? <rect x={-40} y={-30} width={50} height={6} fill="#6A6A70" /> : null}
      {state === 'on' ? <rect x={-40} y={-16} width={70} height={6} fill="#55555A" /> : null}
      {red ? <rect x={-40} y={-26} width={80} height={8} fill={C.accent} opacity={0.9} /> : null}
      <rect x={-8} y={34} width={16} height={18} fill="#3A3A40" />
      <rect x={-34} y={50} width={68} height={8} rx={3} fill="#3A3A40" />
    </g>
  );
};

// ---------------------------------------------------------------- wall calendar
export const Calendar: React.FC<{month: string; firstCol: number; days: number; hot: number}> = ({month, firstCol, days, hot}) => {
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
        <text key={d} x={x0 + i * cw + cw / 2} y={y0 - 14} textAnchor="middle" fontFamily={LOOK.font} fontWeight={700} fontSize={24} fill={i === 4 ? INK : '#5A5A60'} letterSpacing={2}>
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
    </g>
  );
};
export const calCell = (day: number, firstCol: number): Pt => {
  const idx = day - 1 + firstCol;
  return [484 + (idx % 7) * 136 + 68, 360 + Math.floor(idx / 7) * 108 + 54];
};

// ---------------------------------------------------------------- desk + bedroom (Devon)
// a desk with a monitor; screen = 'blue' glow, 'white' (the kill switch moment)
export const Desk: React.FC<{heroX: number; glow?: number; lamp?: number; screenLight?: string}> = ({heroX, glow = 1, lamp = 0, screenLight}) => {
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
      <rect x={dx + 212} y={deskY - 238} width={206} height={156} fill={screenLight ?? C.screen} opacity={0.16 * glow} />
      {[0, 1, 2, 3, 4].map((i) => (
        <rect key={i} x={dx + 226} y={deskY - 222 + i * 22} width={60 + ((i * 47) % 110)} height={6} fill="#8A8A90" opacity={0.6 * glow} />
      ))}
      <Glow x={dx + 315} y={deskY - 160} r={340} color={screenLight ?? C.screen} opacity={0.35 * glow * (0.96 + 0.04 * Math.sin(t * 0.3))} />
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

// a small bedroom in Devon: window, door, posters, a server box humming on the floor
export const Bedroom: React.FC<{day?: number; children?: React.ReactNode}> = ({day = 0, children}) => (
  <g>
    <Ground floor={FLOOR} />
    {/* window: daylight (grey sky) or night (street light) */}
    <rect x={250} y={230} width={300} height={300} fill={day ? '#2A2A2E' : '#0C0C0E'} stroke="#2A2A2E" strokeWidth={6} />
    {day ? <Glow x={400} y={380} r={420} color={C.moon} opacity={0.35 * day} /> : null}
    {day ? null : <Glow x={470} y={300} r={240} color={C.street} opacity={0.18} />}
    {day ? null : <circle cx={470} cy={300} r={16} fill="#E8DCC4" opacity={0.85} />}
    <line x1={400} x2={400} y1={230} y2={530} stroke="#2A2A2E" strokeWidth={6} />
    <line x1={250} x2={550} y1={380} y2={380} stroke="#2A2A2E" strokeWidth={6} />
    <path d="M236,220 L300,220 Q290,380 310,546 L236,546 Z" fill="#26262A" />
    {/* door */}
    <rect x={40} y={FLOOR - 420} width={170} height={420} fill="#1A1A1D" stroke="#2E2E33" strokeWidth={5} />
    <circle cx={186} cy={FLOOR - 210} r={8} fill="#55555A" />
    {/* posters */}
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

// ---------------------------------------------------------------- hospital ward: nurse station, three screens
export const WARD_SCREENS: Pt[] = [
  [760, FLOOR - 290],
  [1060, FLOOR - 290],
  [1360, FLOOR - 290],
];
export const Ward: React.FC<{red: number[]}> = ({red}) => {
  const t = useCurrentFrame();
  const deskY = FLOOR - 150;
  return (
    <g>
      <Ground floor={FLOOR} />
      {/* cold ceiling strip lights */}
      {[420, 1060, 1700].map((x) => (
        <g key={x}>
          <rect x={x - 150} y={70} width={300} height={12} fill="#4A4A50" />
          <Cone x={x} y={82} topW={280} bottomW={640} h={500} color={C.moon} opacity={0.05} />
          <Glow x={x} y={82} r={260} ry={70} color={C.moon} opacity={0.35} />
        </g>
      ))}
      {/* wall: hand-rail, a ward sign, a curtain rail and a bed on the left */}
      <line x1={0} x2={1920} y1={FLOOR - 330} y2={FLOOR - 330} stroke="#2A2A2E" strokeWidth={8} />
      <rect x={880} y={290} width={360} height={74} fill="#3A3A40" />
      <text x={1060} y={342} textAnchor="middle" fontFamily={LOOK.font} fontWeight={700} fontSize={42} fill="#D8D8DC" letterSpacing={6}>
        WARD 7
      </text>
      <line x1={60} x2={460} y1={200} y2={200} stroke="#3A3A40" strokeWidth={6} />
      <path d="M70,200 Q90,480 70,720 L170,720 Q150,480 170,200 Z" fill="#2E2E33" />
      <rect x={200} y={FLOOR - 170} width={300} height={40} fill="#6A6A70" />
      <rect x={210} y={FLOOR - 200} width={90} height={34} rx={10} fill="#9A9AA0" />
      <line x1={220} x2={220} y1={FLOOR - 130} y2={FLOOR} stroke="#4A4A50" strokeWidth={8} />
      <line x1={480} x2={480} y1={FLOOR - 130} y2={FLOOR} stroke="#4A4A50" strokeWidth={8} />
      {/* nurse station counter */}
      <rect x={600} y={deskY} width={920} height={150} fill="#3A3A40" stroke="#4A4A50" strokeWidth={3} />
      <rect x={590} y={deskY - 12} width={940} height={14} fill="#55555A" />
      {WARD_SCREENS.map(([cx, cy], i) => {
        const r = red[i] ?? 0;
        return (
          <g key={i}>
            <rect x={cx - 10} y={cy + 70} width={20} height={deskY - cy - 82} fill="#45454B" />
            <rect x={cx - 120} y={cy - 80} width={240} height={160} fill="#2A2A2E" stroke="#4A4A50" strokeWidth={3} />
            <rect x={cx - 108} y={cy - 68} width={216} height={136} fill={C.screenBg} />
            <rect x={cx - 108} y={cy - 68} width={216} height={136} fill={C.screen} opacity={0.16 * (1 - r)} />
            {r < 0.5
              ? [0, 1, 2, 3].map((k) => <rect key={k} x={cx - 92} y={cy - 52 + k * 26} width={70 + ((k * 53 + i * 31) % 100)} height={8} fill="#8A8A90" opacity={0.6} />)
              : null}
            {r > 0 ? (
              <g opacity={r}>
                <rect x={cx - 108} y={cy - 68} width={216} height={136} fill="#5A0E10" />
                <rect x={cx - 92} y={cy - 50} width={44} height={50} fill="#2A0607" />
                <rect x={cx - 84} y={cy - 30} width={28} height={20} fill="#E8E8EA" />
                <path d={`M${cx - 78},${cy - 30} l0,-8 a8,8 0 0 1 16,0 l0,8`} stroke="#E8E8EA" strokeWidth={4} fill="none" />
                {[0, 1, 2].map((k) => (
                  <rect key={k} x={cx - 36} y={cy - 48 + k * 16} width={110 - k * 20} height={7} fill={k === 0 ? '#FFFFFF' : '#E0A0A0'} />
                ))}
                <rect x={cx - 92} y={cy + 20} width={180} height={12} fill="#E8E8EA" opacity={0.85} />
                <Glow x={cx} y={cy} r={240} color={C.accent} opacity={0.45 * r * (0.94 + 0.06 * Math.sin(t * 0.3 + i))} />
              </g>
            ) : (
              <Glow x={cx} y={cy} r={200} color={C.screen} opacity={0.2} />
            )}
          </g>
        );
      })}
    </g>
  );
};

// ---------------------------------------------------------------- a folder of files, renamed one by one
export const FILES = ['patient_records_2017.xlsx', 'xray_ward7_0412.dcm', 'theatre_list_may.docx', 'bloods_results.csv', 'discharge_letters.docx', 'pharmacy_orders.xlsx'];
export const FileList: React.FC<{lockAt: number[]}> = ({lockAt}) => {
  const t = useCurrentFrame();
  return (
    <g>
      {FILES.map((name, i) => {
        const y = 270 + i * 96;
        const locked = t >= lockAt[i];
        const k = interpolate(t, [lockAt[i], lockAt[i] + 5], [0, 1], CL);
        return (
          <g key={name}>
            <rect x={300} y={y - 46} width={1320} height={84} fill={locked ? '#1A1214' : '#16161A'} />
            {/* file icon */}
            <path d={`M330,${y - 34} L376,${y - 34} L394,${y - 16} L394,${y + 28} L330,${y + 28} Z`} fill={locked ? '#4A4A50' : '#9A9AA0'} />
            {locked ? (
              <g opacity={k}>
                <rect x={346} y={y - 4} width={32} height={24} fill="#E8E8EA" />
                <path d={`M352,${y - 4} l0,-8 a10,10 0 0 1 20,0 l0,8`} stroke="#E8E8EA" strokeWidth={4} fill="none" />
              </g>
            ) : null}
            <text x={420} y={y + 12} fontFamily={LOOK.mono} fontWeight={700} fontSize={34} fill={locked ? '#8A8A90' : '#D8D8DC'}>
              {name}
              {locked ? (
                <tspan fill={C.accent} opacity={k}>
                  .WNCRY
                </tspan>
              ) : null}
            </text>
            <text x={1590} y={y + 12} textAnchor="end" fontFamily={LOOK.mono} fontWeight={700} fontSize={28} fill="#6A6A70">
              {locked ? 'LOCKED' : `${(random(`fs${i}`) * 900 + 40).toFixed(0)} KB`}
            </text>
          </g>
        );
      })}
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
      <rect x={780} y={FLOOR - 210} width={540} height={28} fill="#3A3A40" />
      <rect x={800} y={FLOOR - 182} width={12} height={182} fill="#3A3A40" />
      <rect x={1288} y={FLOOR - 182} width={12} height={182} fill="#3A3A40" />
      <rect x={900} y={FLOOR - 170} width={300} height={170} fill="#D8D4C8" opacity={0.35} />
      <Glow x={1050} y={FLOOR - 90} r={320} color={C.lamp} opacity={0.45} />
      <rect x={870} y={FLOOR - 300} width={360} height={74} fill="#E8E8EA" />
      <text x={1050} y={FLOOR - 248} textAnchor="middle" fontFamily={LOOK.font} fontWeight={700} fontSize={44} fill={INK} letterSpacing={6}>
        EMERGENCY
      </text>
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

// ---------------------------------------------------------------- the operating theatre list (whiteboard)
export const THEATRE_ROWS: [string, string][] = [
  ['08:30', 'HIP REPLACEMENT'],
  ['10:00', 'CATARACT, LEFT EYE'],
  ['11:15', 'HERNIA REPAIR'],
  ['13:30', 'KNEE ARTHROSCOPY'],
  ['15:00', 'GALLBLADDER REMOVAL'],
];
export const TheatreBoard: React.FC<{cancelAt: number[]}> = ({cancelAt}) => {
  const t = useCurrentFrame();
  return (
    <g>
      <Backdrop dark />
      <Glow x={960} y={100} r={1100} color={C.moon} opacity={0.22} />
      <rect x={300} y={140} width={1320} height={800} fill="#3A3A40" />
      <rect x={320} y={160} width={1280} height={760} fill="#D8D8DA" />
      <text x={380} y={250} fontFamily={LOOK.font} fontWeight={700} fontSize={50} fill={INK} letterSpacing={4}>
        THEATRE LIST · FRIDAY 12 MAY
      </text>
      <line x1={380} x2={1540} y1={280} y2={280} stroke="#55555A" strokeWidth={3} />
      {THEATRE_ROWS.map(([time, op], i) => {
        const y = 370 + i * 110;
        const o = interpolate(t, [cancelAt[i], cancelAt[i] + 4], [0, 1], CL);
        return (
          <g key={i}>
            <text x={390} y={y} fontFamily={LOOK.mono} fontWeight={700} fontSize={44} fill="#3A3A40">
              {time}
            </text>
            <text x={600} y={y} fontFamily={LOOK.mono} fontWeight={700} fontSize={44} fill={o > 0.5 ? '#7A7A80' : '#2A2A2E'}>
              {op}
            </text>
            {o > 0 ? <Stamp x={1380} y={y - 14} text="CANCELLED" size={40} rot={-5} o={o} /> : null}
          </g>
        );
      })}
    </g>
  );
};

// ---------------------------------------------------------------- the server that answers (a sinkhole)
export const ServerBox: React.FC<{x: number; y: number; on: number; label?: string}> = ({x, y, on, label}) => {
  const t = useCurrentFrame();
  return (
    <g>
      {on > 0 ? <Glow x={x} y={y} r={260} color={C.white} opacity={0.5 * on} /> : null}
      <rect x={x - 90} y={y - 130} width={180} height={260} rx={8} fill="#26262B" stroke={on > 0.5 ? '#D8D8DC' : '#45454B'} strokeWidth={3} />
      {[0, 1, 2, 3, 4].map((i) => (
        <g key={i}>
          <rect x={x - 70} y={y - 110 + i * 46} width={140} height={32} fill="#1A1A1E" />
          <circle cx={x + 50} cy={y - 94 + i * 46} r={6} fill={on > 0.5 && (Math.floor(t / 5) + i) % 3 !== 0 ? '#F2F2F2' : '#3A3A40'} />
        </g>
      ))}
      {label ? (
        <text x={x} y={y + 200} textAnchor="middle" fontFamily={LOOK.mono} fontWeight={700} fontSize={26} fill={on > 0.5 ? C.white : '#7A7A80'}>
          {label}
        </text>
      ) : null}
    </g>
  );
};

// ---------------------------------------------------------------- airport, departures hall (Las Vegas)
export const Airport: React.FC = () => {
  const t = useCurrentFrame();
  const FL = [
    ['LONDON', 'BOARDING'],
    ['NEW YORK', 'ON TIME'],
    ['DENVER', 'ON TIME'],
    ['CHICAGO', 'DELAYED'],
  ];
  return (
    <g>
      <Ground floor={FLOOR} />
      {/* tall windows with the night runway */}
      {[0, 1, 2, 3, 4].map((i) => (
        <g key={i}>
          <rect x={60 + i * 250} y={140} width={230} height={FLOOR - 200} fill="#101013" stroke="#2A2A2E" strokeWidth={6} />
        </g>
      ))}
      {Array.from({length: 14}, (_, i) => (
        <circle key={i} cx={80 + i * 88} cy={FLOOR - 120} r={4} fill="#E8E4DA" opacity={0.5 + 0.3 * Math.sin(t / 12 + i)} />
      ))}
      {/* a plane on the apron */}
      <path d="M200,560 L760,540 Q820,540 840,560 Q820,580 760,580 L200,580 Z" fill="#2A2A2E" />
      <path d="M420,560 L560,470 L600,470 L520,560 Z" fill="#26262A" />
      <path d="M230,560 L200,500 L240,500 L290,560 Z" fill="#26262A" />
      {/* departures board */}
      <rect x={1250} y={250} width={450} height={220} fill="#0E0E10" stroke="#3A3A40" strokeWidth={4} />
      <text x={1275} y={292} fontFamily={LOOK.font} fontWeight={700} fontSize={26} fill="#D8D8DC" letterSpacing={4}>
        DEPARTURES · LAS VEGAS
      </text>
      {FL.map(([c, s], i) => (
        <g key={c} fontFamily={LOOK.mono} fontWeight={700} fontSize={22}>
          <text x={1275} y={336 + i * 36} fill="#C8C8CC">
            {c}
          </text>
          <text x={1675} y={336 + i * 36} textAnchor="end" fill="#8A8A90">
            {s}
          </text>
        </g>
      ))}
      <Glow x={1475} y={360} r={300} ry={160} color={C.screen} opacity={0.2} />
      {/* overhead lights */}
      {[500, 1100, 1650].map((x) => (
        <g key={x}>
          <rect x={x - 90} y={70} width={180} height={10} fill="#3A3A40" />
          <Cone x={x} y={80} topW={160} bottomW={560} h={780} color={C.lamp} opacity={0.06} />
          <Glow x={x} y={80} r={200} ry={60} color={C.lamp} opacity={0.4} />
        </g>
      ))}
    </g>
  );
};

// a rolling suitcase
export const Suitcase: React.FC<{x: number}> = ({x}) => (
  <g>
    <rect x={x} y={FLOOR - 150} width={100} height={140} rx={10} fill="#4A4A50" stroke="#2A2A2E" strokeWidth={3} />
    <path d={`M${x + 30},${FLOOR - 150} L${x + 30},${FLOOR - 200} L${x + 70},${FLOOR - 200} L${x + 70},${FLOOR - 150}`} stroke="#3A3A40" strokeWidth={6} fill="none" />
    <circle cx={x + 20} cy={FLOOR - 6} r={8} fill="#1A1A1D" />
    <circle cx={x + 80} cy={FLOOR - 6} r={8} fill="#1A1A1D" />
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

// WannaCry hits: [lon, lat, weight] -- clustered where most were reported
const HITS: [number, number, number][] = [
  [-1.5, 53, 5], [-3.7, 40.4, 3], [37.6, 55.7, 9], [10, 51, 3], [116, 40, 6], [44, 52, 5], [60, 56, 4], [83, 55, 3], [30.3, 59.9, 3], [30.5, 50.4, 5], [27.5, 53.9, 2], [-74, 40.7, 3], [-87, 41.8, 2], [-118, 34, 2], [-95, 30, 2], [-99, 19.4, 2],
  [2, 47, 3], [12.5, 41.9, 2], [21, 52, 2], [16, 48, 1], [121, 31, 5], [114, 22.5, 4], [104, 30.6, 3], [121.5, 25, 4],
  [77, 28, 5], [72.8, 19, 4], [80.2, 13, 3], [88.3, 22.5, 2], [106.8, -6.2, 3], [100.5, 13.7, 2], [106.6, 10.8, 3], [101.7, 3.1, 2], [120.9, 14.6, 2], [126.9, 37.5, 2], [139.7, 35.7, 2],
  [51.4, 35.7, 3], [46.7, 24.7, 2], [31.2, 30, 3], [3.4, 6.5, 1], [36.8, -1.3, 1], [28, -26.2, 1], [-46.6, -23.5, 3], [-58.4, -34.6, 2], [-77, -12, 1], [-74, 4.6, 1], [151, -33.8, 1], [67, 24.9, 2], [69, 41.3, 2], [44.5, 40.2, 1],
];
// dots ordered so Britain lights first, then the rest of the world in a shuffled order
export const MAP_DOTS: Pt[] = (() => {
  const out: [number, Pt][] = [];
  HITS.forEach(([lon, lat, n], c) => {
    for (let i = 0; i < n * 2; i++) {
      const sp = 1.4 + n * 0.5;
      const p = P(lon + (random(`mx${c}-${i}`) - 0.5) * sp * 2, lat + (random(`my${c}-${i}`) - 0.5) * sp);
      out.push([c === 0 ? -1 + random(`mo${c}-${i}`) * 0.5 : random(`mo${c}-${i}`), p]);
    }
  });
  return out.sort((a, b) => a[0] - b[0]).map((o) => o[1]);
})();

export const WorldMap: React.FC<{dots?: number; dotsGrey?: number; children?: React.ReactNode}> = ({dots = 0, dotsGrey = 0, children}) => {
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
      {children}
    </g>
  );
};

// a country label pinned beside a point on the map
export const MapLabel: React.FC<{p: Pt; text: string; o: number; dx?: number; dy?: number}> = ({p, text, o, dx = 22, dy = -18}) => {
  if (o <= 0) return null;
  return (
    <g opacity={o}>
      <line x1={p[0]} y1={p[1]} x2={p[0] + dx * 0.8} y2={p[1] + dy * 0.8} stroke={C.white} strokeWidth={2} />
      <text x={p[0] + dx} y={p[1] + dy} textAnchor={dx < 0 ? 'end' : 'start'} fontFamily={LOOK.font} fontWeight={700} fontSize={34} fill={C.white} letterSpacing={3} style={{paintOrder: 'stroke'}} stroke="#0C0D10" strokeWidth={6}>
        {text}
      </text>
    </g>
  );
};

export const EASE_ = EASE;
