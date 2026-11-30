import React from 'react';
import {Easing, interpolate, useCurrentFrame} from 'remotion';
import {C, FLOOR, LOOK} from '../../theme';
import {Backdrop, Cone, Glow, Ground, WLine, WPoly, WRect} from '../../components/Primitives';
import {Pt} from '../../components/lib';

const CL = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const EASE = {...CL, easing: Easing.inOut(Easing.cubic)} as const;
const PAPER = '#CBCBCE';
const INK = '#1E1E21';

// approximate width of a mono string (JetBrains Mono advance ~0.6 em)
export const monoW = (s: string, size: number) => s.length * size * 0.6;

// ---------------------------------------------------------------- cast pieces
const HOOD = '#55555B';
// Kane's hoodie: drawn behind the head (call before the Hero) ...
export const HoodBack: React.FC<{x: number; y: number; scale?: number; sit?: boolean}> = ({x, y, scale = 1, sit = false}) => {
  const hx = x + (sit ? 4 : 0) * scale;
  const hy = y - (sit ? 251 : 315) * scale;
  return (
    <g>
      <circle cx={hx - 10 * scale} cy={hy + 2 * scale} r={82 * scale} fill={HOOD} />
      <path d={`M${hx - 70 * scale},${hy + 40 * scale} Q${hx - 60 * scale},${hy + 100 * scale} ${hx + 10 * scale},${hy + 92 * scale} L${hx + 30 * scale},${hy + 60 * scale} Z`} fill={HOOD} />
    </g>
  );
};
// ... and its rim over the top of the head (call after the Hero).
export const HoodRim: React.FC<{x: number; y: number; scale?: number; sit?: boolean}> = ({x, y, scale = 1, sit = false}) => {
  const hx = x + (sit ? 4 : 0) * scale;
  const hy = y - (sit ? 251 : 315) * scale;
  const r = 70 * scale;
  const a0 = (200 * Math.PI) / 180;
  const a1 = (318 * Math.PI) / 180;
  return (
    <path
      d={`M${hx + Math.cos(a0) * r},${hy + Math.sin(a0) * r} A${r},${r} 0 0 1 ${hx + Math.cos(a1) * r},${hy + Math.sin(a1) * r}`}
      stroke={HOOD}
      strokeWidth={22 * scale}
      fill="none"
      strokeLinecap="round"
    />
  );
};

// Officials wear a dark tie (draw after the Hero, standing pose).
export const Tie: React.FC<{x: number; y: number; scale?: number; facing?: 1 | -1}> = ({x, y, scale = 1, facing = 1}) => {
  const s = scale;
  const cx = x + 4 * s * facing;
  const top = y - 262 * s;
  return <path d={`M${cx - 7 * s},${top} L${cx + 7 * s},${top} L${cx + 9 * s},${top + 58 * s} L${cx},${top + 72 * s} L${cx - 9 * s},${top + 58 * s} Z`} fill="#2A2A2E" />;
};

// ---------------------------------------------------------------- desks
export const Desk: React.FC<{heroX: number; lamp?: number; glow?: number; laptop?: boolean; screenLight?: string; phoneLed?: number}> = ({
  heroX,
  lamp = 0,
  glow = 1,
  laptop = false,
  screenLight,
  phoneLed = 0,
}) => {
  const t = useCurrentFrame();
  const dx = heroX + 104;
  const deskY = FLOOR - 150;
  const sl = screenLight ?? C.screen;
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
      {laptop ? (
        <g>
          <WPoly pts={[[dx + 120, deskY - 4], [dx + 330, deskY - 4], [dx + 340, deskY], [dx + 110, deskY]]} fill="#6A6A70" seed={38} />
          <WPoly pts={[[dx + 300, deskY - 6], [dx + 330, deskY - 6], [dx + 380, deskY - 170], [dx + 350, deskY - 172]]} fill="#45454B" seed={39} />
          <Glow x={dx + 300} y={deskY - 90} r={300} color={sl} opacity={0.45 * glow * (0.96 + 0.04 * Math.sin(t * 0.3))} />
        </g>
      ) : (
        <g>
          <WRect x={dx + 270} y={deskY - 14} w={90} h={14} fill="#45454B" seed={40} />
          <WRect x={dx + 305} y={deskY - 70} w={20} h={60} fill="#45454B" seed={41} />
          <WPoly pts={[[dx + 200, deskY - 250], [dx + 430, deskY - 250], [dx + 430, deskY - 70], [dx + 200, deskY - 70]]} fill="#2A2A2E" seed={42} />
          <rect x={dx + 212} y={deskY - 238} width={206} height={156} fill={C.screenBg} />
          <rect x={dx + 212} y={deskY - 238} width={206} height={156} fill={sl} opacity={0.12 * glow} />
          <Glow x={dx + 315} y={deskY - 160} r={340} color={sl} opacity={0.35 * glow * (0.96 + 0.04 * Math.sin(t * 0.3))} />
          <rect x={dx + 60} y={deskY - 8} width={150} height={8} rx={2} fill="#6A6A70" />
          {/* desk phone with a line light */}
          <WPoly pts={[[dx + 450, deskY], [dx + 540, deskY], [dx + 530, deskY - 34], [dx + 460, deskY - 34]]} fill="#3A3A40" seed={46} />
          <rect x={dx + 456} y={deskY - 48} width={80} height={16} rx={8} fill="#2A2A2E" />
          <circle cx={dx + 520} cy={deskY - 20} r={6} fill={phoneLed > 0 ? C.accent : '#4A3234'} />
          {phoneLed > 0 ? <Glow x={dx + 520} y={deskY - 20} r={60} color={C.accent} opacity={phoneLed} /> : null}
        </g>
      )}
      {lamp > 0 ? (
        <g>
          <WRect x={dx + 500} y={deskY - 8} w={50} h={8} fill="#2A2A32" seed={43} />
          <WLine pts={[[dx + 525, deskY - 8], [dx + 500, deskY - 170], [dx + 440, deskY - 220]]} sw={5} seed={44} />
          <WPoly pts={[[dx + 400, deskY - 250], [dx + 460, deskY - 236], [dx + 446, deskY - 196], [dx + 386, deskY - 212]]} fill="#2A2A32" seed={45} />
          <Cone x={dx + 410} y={deskY - 206} topW={60} bottomW={380} h={206} color={C.lamp} opacity={0.25 * lamp} />
          <Glow x={dx + 415} y={deskY - 204} r={260} color={C.lamp} opacity={0.8 * lamp} />
          <Glow x={dx + 380} y={deskY} r={300} ry={44} color={C.lamp} opacity={0.45 * lamp} />
        </g>
      ) : null}
    </g>
  );
};

// ---------------------------------------------------------------- rooms
// Kane's bedroom: bed, posters, a window onto a street light. Cold screen light.
export const Bedroom: React.FC<{children?: React.ReactNode; window?: boolean}> = ({children, window = true}) => (
  <g>
    <Ground floor={FLOOR} />
    {window ? (
      <g>
        <rect x={250} y={230} width={300} height={300} fill="#0C0C0E" stroke="#2A2A2E" strokeWidth={6} />
        <Glow x={470} y={300} r={240} color={C.street} opacity={0.18} />
        <circle cx={470} cy={300} r={16} fill="#E8DCC4" opacity={0.85} />
        <line x1={400} x2={400} y1={230} y2={530} stroke="#2A2A2E" strokeWidth={6} />
        <line x1={250} x2={550} y1={380} y2={380} stroke="#2A2A2E" strokeWidth={6} />
        {/* curtain */}
        <path d="M236,220 L300,220 Q290,380 310,546 L236,546 Z" fill="#26262A" />
      </g>
    ) : null}
    {/* posters */}
    <rect x={640} y={250} width={150} height={210} fill="#2C2C31" stroke="#3A3A40" strokeWidth={3} />
    <circle cx={715} cy={330} r={42} fill="none" stroke="#4A4A50" strokeWidth={6} />
    <rect x={665} y={400} width={100} height={12} fill="#4A4A50" />
    <rect x={820} y={300} width={120} height={160} fill="#26262B" stroke="#3A3A40" strokeWidth={3} />
    <path d="M840,430 L880,340 L920,430" stroke="#4A4A50" strokeWidth={6} fill="none" />
    {/* bed along the left wall */}
    <WRect x={-20} y={FLOOR - 120} w={560} h={120} fill="#2E2E33" seed={60} />
    <WRect x={-20} y={FLOOR - 150} w={540} h={40} fill="#3E3E44" seed={61} />
    <WRect x={20} y={FLOOR - 186} w={150} h={44} fill="#55555A" seed={62} />
    {children}
  </g>
);

// The help desk: cubicle partition, a wall sign, warm overhead light.
export const HelpDesk: React.FC<{children?: React.ReactNode; light?: number}> = ({children, light = 1}) => (
  <g>
    <Ground floor={FLOOR} />
    {/* overhead lights */}
    {[480, 1440].map((x) => (
      <g key={x}>
        <rect x={x - 140} y={70} width={280} height={14} fill="#3A3A40" />
        <Cone x={x} y={84} topW={260} bottomW={700} h={560} color={C.lamp} opacity={0.08 * light} />
        <Glow x={x} y={84} r={300} ry={90} color={C.lamp} opacity={0.4 * light} />
      </g>
    ))}
    {/* partition */}
    <rect x={0} y={FLOOR - 330} width={1920} height={330} fill="#1C1C20" />
    <line x1={0} x2={1920} y1={FLOOR - 330} y2={FLOOR - 330} stroke="#3A3A40" strokeWidth={6} />
    {Array.from({length: 7}, (_, i) => (
      <line key={i} x1={140 + i * 280} x2={140 + i * 280} y1={FLOOR - 330} y2={FLOOR} stroke="#26262A" strokeWidth={4} />
    ))}
    {children}
  </g>
);

// A plain wall sign, drawn outside any mirrored group so the text reads.
export const WallSign: React.FC<{x: number; y: number; text: string; size?: number}> = ({x, y, text, size = 46}) => {
  const w = text.length * size * 0.62 + 80;
  return (
    <g>
      <rect x={x - w / 2} y={y - size - 20} width={w} height={size + 50} rx={8} fill="#2A2A2F" stroke="#45454B" strokeWidth={3} />
      <text x={x} y={y + 4} textAnchor="middle" fontFamily={LOOK.font} fontWeight={700} fontSize={size} fill="#C8C8CC" letterSpacing={4}>
        {text}
      </text>
    </g>
  );
};

// A quiet English street of terraced houses at night. One window is lit (screen blue).
export const Street: React.FC<{lit?: number}> = ({lit = 1}) => {
  const t = useCurrentFrame();
  const base = FLOOR;
  return (
    <g>
      <Ground floor={FLOOR} />
      <Glow x={1600} y={180} r={420} color={C.moon} opacity={0.22} />
      <circle cx={1600} cy={180} r={34} fill={C.moon} />
      {Array.from({length: 5}, (_, i) => {
        const x = 40 + i * 360;
        const key = i === 2;
        return (
          <g key={i}>
            <WRect x={x} y={base - 400} w={360} h={400} fill={i % 2 ? '#26262B' : '#2A2A2F'} seed={70 + i} />
            <WPoly pts={[[x - 10, base - 400], [x + 180, base - 500], [x + 370, base - 400]]} fill="#1E1E22" seed={80 + i} />
            <WRect x={x + 250} y={base - 560} w={44} h={90} fill="#1E1E22" seed={90 + i} />
            {/* door + windows */}
            <WRect x={x + 40} y={base - 160} w={70} h={160} fill="#141416" seed={100 + i} />
            <rect x={x + 160} y={base - 170} width={150} height={100} fill="#121214" />
            {key ? (
              <g>
                <rect x={x + 160} y={base - 340} width={150} height={110} fill={C.screen} opacity={0.55 * lit + 0.05 * Math.sin(t * 0.4) * lit} />
                <Glow x={x + 235} y={base - 285} r={190} color={C.screen} opacity={0.5 * lit} />
              </g>
            ) : (
              <rect x={x + 160} y={base - 340} width={150} height={110} fill="#121214" />
            )}
            <line x1={x + 235} x2={x + 235} y1={base - 340} y2={base - 230} stroke="#2A2A2E" strokeWidth={5} />
          </g>
        );
      })}
      {/* street light */}
      <WLine pts={[[1830, base], [1830, base - 470], [1770, base - 490]]} sw={8} seed={110} />
      <rect x={1740} y={base - 500} width={50} height={14} rx={4} fill="#3A3A40" />
      <Cone x={1765} y={base - 486} topW={40} bottomW={420} h={486} color={C.street} opacity={0.12} />
      <Glow x={1765} y={base - 486} r={160} color={C.street} opacity={0.6} />
    </g>
  );
};

// ---------------------------------------------------------------- screens (close-ups)
export const Monitor: React.FC<{title?: string; children?: React.ReactNode; light?: string}> = ({title = '', children, light}) => {
  const t = useCurrentFrame();
  return (
    <g>
      <Backdrop dark />
      <Glow x={960} y={520} r={1200} ry={700} color={light ?? C.screen} opacity={0.16 + 0.01 * Math.sin(t * 0.3)} />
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

export const Cursor: React.FC<{x: number; y: number; down?: boolean; scale?: number}> = ({x, y, down = false, scale = 1}) => (
  <g transform={`translate(${x} ${y}) scale(${scale * (down ? 0.9 : 1)})`}>
    <path d="M0,0 L0,44 L12,33 L21,52 L29,48 L20,30 L35,30 Z" fill="#F2F2F2" stroke="#111" strokeWidth={3} strokeLinejoin="round" />
  </g>
);

// An inbox list. rows: [from, subject, time]. y0 = top of the first row.
export const INBOX_ROW_H = 92;
export const InboxList: React.FC<{rows: string[][]; y0?: number; reveal?: number; hi?: number; attach?: number}> = ({rows, y0 = 230, reveal = -100, hi = -1, attach = -1}) => {
  const f = useCurrentFrame();
  return (
    <g>
      {rows.map(([from, subj, time], i) => {
        const y = y0 + i * INBOX_ROW_H;
        const o = interpolate(f, [reveal + i * 5, reveal + i * 5 + 8], [0, 1], CL);
        return (
          <g key={i} opacity={o}>
            <rect x={280} y={y} width={1360} height={INBOX_ROW_H - 10} fill={i === hi ? '#26262C' : '#15151A'} />
            <circle cx={318} cy={y + 41} r={8} fill={i < 2 ? '#9A9AA0' : '#3A3A40'} />
            <text x={350} y={y + 52} fontFamily={LOOK.mono} fontWeight={700} fontSize={30} fill="#D8D8DC">
              {from}
            </text>
            <text x={820} y={y + 52} fontFamily={LOOK.mono} fontSize={30} fill="#A8A8AE">
              {subj}
            </text>
            {i === attach ? <path d={`M1450,${y + 26} l0,30 a10,10 0 0 0 20,0 l0,-34 a6,6 0 0 0 -12,0 l0,30`} stroke="#C8C8CC" strokeWidth={4} fill="none" /> : null}
            <text x={1610} y={y + 52} textAnchor="end" fontFamily={LOOK.mono} fontSize={26} fill="#7A7A80">
              {time}
            </text>
          </g>
        );
      })}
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
  hand?: boolean;
  size?: number;
  gap?: number;
  stamp?: string;
  stampAt?: number;
  stampXY?: Pt;
  dark?: boolean;
  children?: React.ReactNode;
}> = ({x = 560, y = 150, w = 800, h = 780, title, lines, reveal, tilt = -2, hand = false, size = 40, gap = 64, stamp, stampAt = 0, stampXY, dark = true, children}) => {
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
            <text
              key={i}
              x={x + 60}
              y={y + (title ? 190 : 110) + i * gap}
              fontFamily={hand ? LOOK.font : LOOK.mono}
              fontWeight={hand ? 400 : 700}
              fontSize={size}
              fill={hand ? '#26263A' : '#2A2A2E'}
              letterSpacing={hand ? 1 : 0}
              style={{whiteSpace: 'pre'}}
            >
              {l.slice(0, n)}
            </text>
          );
        })}
        {stamp ? (
          <g transform={`rotate(-10 ${stx} ${sty})`} opacity={interpolate(t, [stampAt, stampAt + 4], [0, 1], CL)}>
            <rect x={stx - 190} y={sty - 52} width={380} height={96} fill="none" stroke={C.accent} strokeWidth={8} />
            <text x={stx} y={sty + 22} textAnchor="middle" fontFamily={LOOK.display} fontSize={66} fill={C.accent} letterSpacing={5}>
              {stamp}
            </text>
          </g>
        ) : null}
        {children}
      </g>
    </g>
  );
};

// A stamped case folder lying on a desk; the name types on.
export const CaseFolder: React.FC<{word: string; name: number; lines: string[]}> = ({word, name, lines}) => (
  <g>
    <Backdrop dark />
    <Glow x={1300} y={100} r={1100} color={C.lamp} opacity={0.32} />
    <g transform="rotate(-3 960 560)">
      <rect x={340} y={170} width={1240} height={760} fill="#000" opacity={0.5} transform="translate(12 16)" />
      <path d="M340,210 L660,210 L700,170 L960,170 L1000,210 L1580,210 L1580,930 L340,930 Z" fill="#8E8A80" stroke="#5A5850" strokeWidth={3} />
      <rect x={420} y={300} width={1080} height={110} fill="#E2E0DA" />
      <text x={460} y={372} fontFamily={LOOK.mono} fontWeight={700} fontSize={44} fill="#2A2A2E">
        CASE FILE · 2015
      </text>
      <text x={460} y={490} fontFamily={LOOK.mono} fontWeight={700} fontSize={36} fill="#3A3A40">
        GROUP NAME:
      </text>
      <text x={460} y={640} fontFamily={LOOK.display} fontSize={104} fill="#141416" letterSpacing={6}>
        {word.slice(0, Math.floor(name * word.length))}
      </text>
      {lines.map((l, i) => (
        <text key={i} x={460} y={750 + i * 50} fontFamily={LOOK.mono} fontWeight={700} fontSize={30} fill="#3A3A40">
          {l}
        </text>
      ))}
    </g>
  </g>
);

// ---------------------------------------------------------------- phone close-up
export const PhoneInHand: React.FC<{children?: React.ReactNode}> = ({children}) => (
  <g>
    <Backdrop dark />
    <Glow x={700} y={200} r={900} color={C.screen} opacity={0.18} />
    <path d="M1480,1120 L1150,880" stroke={C.heroDark} strokeWidth={110} strokeLinecap="round" />
    <circle cx={1130} cy={860} r={100} fill={C.hero} />
    <rect x={720} y={180} width={420} height={800} rx={50} fill="#1A1A1D" stroke="#45454B" strokeWidth={4} />
    <rect x={745} y={240} width={370} height={680} rx={14} fill="#0F0F12" />
    <Glow x={930} y={560} r={500} color={C.screen} opacity={0.3} />
    {children}
  </g>
);

// ---------------------------------------------------------------- the evidence board (recurring motif)
export const BOARD = {x: 110, y: 96, w: 1700, h: 890};
export const CENTER: Pt = [960, 470];
export const CENTER_W = 540;
export const CENTER_H = 290;
export type Card = {id: string; x: number; y: number; name: string; role: string; at: number; kind?: 'face' | 'grid'; month?: string};
export const CARD_W = 250;
export const CARD_H = 300;

const Pin: React.FC<{x: number; y: number}> = ({x, y}) => (
  <g>
    <circle cx={x + 2} cy={y + 3} r={10} fill="#000" opacity={0.5} />
    <circle cx={x} cy={y} r={10} fill="#D8D8DC" />
  </g>
);

// polaroid-style card with a drawn portrait (stick-figure head + shoulders), never a likeness
const CardView: React.FC<{c: Card; o: number; fill?: string}> = ({c, o}) => {
  const L = c.x - CARD_W / 2;
  const T = c.y - CARD_H / 2;
  const rot = ((c.x * 7 + c.y * 3) % 7) - 3;
  return (
    <g opacity={o} transform={`rotate(${rot} ${c.x} ${c.y}) translate(0 ${(1 - o) * -16})`}>
      <rect x={L + 8} y={T + 10} width={CARD_W} height={CARD_H} fill="#000" opacity={0.45} />
      <rect x={L} y={T} width={CARD_W} height={CARD_H} fill="#D2D2D5" />
      <rect x={L + 16} y={T + 16} width={CARD_W - 32} height={170} fill="#2A2A2F" />
      {c.kind === 'grid' ? (
        <g>
          {Array.from({length: 48}, (_, i) => (
            <circle key={i} cx={L + 38 + (i % 8) * 25} cy={T + 40 + Math.floor(i / 8) * 25} r={7} fill="#8A8A90" />
          ))}
        </g>
      ) : (
        <g>
          <path d={`M${c.x - 70},${T + 186} Q${c.x},${T + 120} ${c.x + 70},${T + 186} Z`} fill="#6A6A70" />
          <circle cx={c.x} cy={T + 92} r={44} fill="#9A9AA0" />
          <path d={`M${c.x - 8},${T + 186} L${c.x + 8},${T + 186} L${c.x + 10},${T + 150} L${c.x},${T + 140} L${c.x - 10},${T + 150} Z`} fill="#26262A" />
        </g>
      )}
      <text x={c.x} y={T + 236} textAnchor="middle" fontFamily={LOOK.display} fontSize={40} fill={INK} letterSpacing={2}>
        {c.name}
      </text>
      <text x={c.x} y={T + 274} textAnchor="middle" fontFamily={LOOK.font} fontWeight={700} fontSize={24} fill="#4A4A50" letterSpacing={3}>
        {c.role}
      </text>
      <Pin x={c.x} y={T + 6} />
    </g>
  );
};

// One red string, sagging slightly, drawn from a to b by progress k.
const String_: React.FC<{a: Pt; b: Pt; k: number}> = ({a, b, k}) => {
  if (k < 0.02) return null;
  const mid: Pt = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 40];
  return <path d={`M${a[0]},${a[1]} Q${mid[0]},${mid[1]} ${b[0]},${b[1]}`} stroke={C.accent} strokeWidth={4} fill="none" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - k} style={{filter: `drop-shadow(0 0 4px ${C.accent}99)`}} />;
};

export const Board: React.FC<{
  cards: Card[];
  strings?: boolean; // red string from each card's pin to the centre card
  center?: number; // 0..1 centre card opacity
  centerLines?: [string, number][]; // text lines on the centre card, with reveal frames
  month?: string;
}> = ({cards, strings = false, center = 0, centerLines = [], month}) => {
  const f = useCurrentFrame();
  const cw = CENTER_W;
  const ch = CENTER_H;
  const cx = CENTER[0] - cw / 2;
  const cy = CENTER[1] - ch / 2;
  return (
    <g>
      <Backdrop dark />
      <Glow x={960} y={120} r={1200} ry={700} color={C.lamp} opacity={0.22} />
      <rect x={BOARD.x} y={BOARD.y} width={BOARD.w} height={BOARD.h} fill="#1F1F22" stroke="#3A3A3E" strokeWidth={10} />
      {/* faint cork texture */}
      {Array.from({length: 60}, (_, i) => (
        <circle key={i} cx={BOARD.x + 40 + ((i * 271) % (BOARD.w - 80))} cy={BOARD.y + 30 + ((i * 157) % (BOARD.h - 60))} r={3} fill="#2A2A2E" />
      ))}
      {month ? (
        <g>
          <rect x={860} y={140} width={200} height={130} fill="#C8C8CC" />
          <rect x={860} y={140} width={200} height={36} fill="#5A5A60" />
          <text x={960} y={250} textAnchor="middle" fontFamily={LOOK.display} fontSize={64} fill={INK} letterSpacing={3}>
            {month}
          </text>
          <Pin x={960} y={146} />
        </g>
      ) : null}
      {strings
        ? cards.map((c) => (
            <String_ key={'s' + c.id} a={[c.x, c.y - CARD_H / 2 + 6]} b={[CENTER[0], cy + 8]} k={interpolate(f, [c.at + 10, c.at + 34], [0, 1], EASE)} />
          ))
        : null}
      {center > 0 ? (
        <g opacity={center}>
          <rect x={cx + 8} y={cy + 10} width={cw} height={ch} fill="#000" opacity={0.45} />
          <rect x={cx} y={cy} width={cw} height={ch} fill="#E2E2E4" />
          {/* phone icon */}
          <rect x={cx + 40} y={cy + 52} width={40} height={72} rx={8} fill="#2A2A2E" />
          <rect x={cx + 46} y={cy + 62} width={28} height={46} rx={2} fill="#8A8A90" />
          <text x={cx + 100} y={cy + 106} fontFamily={LOOK.display} fontSize={46} fill={INK} letterSpacing={2}>
            ONE PHONE CALL
          </text>
          {centerLines.map(([l, a], i) => (
            <text key={i} x={cx + 40} y={cy + 180 + i * 46} fontFamily={LOOK.font} fontWeight={700} fontSize={34} fill="#3A3A40" letterSpacing={2} opacity={interpolate(f, [a, a + 8], [0, 1], CL)}>
              {l}
            </text>
          ))}
          <Pin x={CENTER[0]} y={cy + 8} />
        </g>
      ) : null}
      {cards.map((c) => (
        <CardView key={c.id} c={c} o={interpolate(f, [c.at, c.at + 10], [0, 1], EASE)} />
      ))}
    </g>
  );
};

// ---------------------------------------------------------------- the American intelligence lobby
export const Lobby: React.FC = () => {
  const t = useCurrentFrame();
  return (
    <g>
      <Ground floor={FLOOR} />
      {/* columns */}
      {[120, 520, 1400, 1800].map((x, i) => (
        <g key={i}>
          <WRect x={x - 40} y={120} w={80} h={FLOOR - 120} fill="#1C1C20" seed={130 + i} />
        </g>
      ))}
      <rect x={0} y={100} width={1920} height={24} fill="#1A1A1E" />
      {/* the seal: a generic star in a ring (not any real emblem) */}
      <Glow x={960} y={280} r={340} color={C.moon} opacity={0.14} />
      <circle cx={960} cy={280} r={140} fill="#1E1E22" stroke="#6A6A70" strokeWidth={8} />
      <circle cx={960} cy={280} r={108} fill="none" stroke="#4A4A50" strokeWidth={3} />
      <path
        d={Array.from({length: 10}, (_, i) => {
          const a = -Math.PI / 2 + (i * Math.PI) / 5;
          const r = i % 2 ? 33 : 80;
          return `${i ? 'L' : 'M'}${960 + Math.cos(a) * r},${280 + Math.sin(a) * r}`;
        }).join(' ') + ' Z'}
        fill="#8A8A90"
      />
      <text x={960} y={466} textAnchor="middle" fontFamily={LOOK.font} fontWeight={700} fontSize={40} fill="#8A8A90" letterSpacing={12}>
        U.S. INTELLIGENCE
      </text>
      {/* big closed doors behind */}
      <WRect x={1500} y={FLOOR - 420} w={260} h={420} fill="#141416" seed={140} />
      <line x1={1630} x2={1630} y1={FLOOR - 420} y2={FLOOR} stroke="#2A2A2E" strokeWidth={4} />
      <Glow x={960} y={FLOOR - 200} r={300} ry={80} color={C.lamp} opacity={0.35 + 0.03 * Math.sin(t * 0.2)} />
    </g>
  );
};

// ---------------------------------------------------------------- the hall outside Kane's door
export const Hallway: React.FC<{gap?: number}> = ({gap = 1}) => (
  <g>
    <Ground floor={FLOOR} />
    {/* stairs banister left */}
    {Array.from({length: 8}, (_, i) => (
      <line key={i} x1={120 + i * 50} x2={120 + i * 50} y1={FLOOR - 220 + i * 6} y2={FLOOR} stroke="#2A2A2E" strokeWidth={8} />
    ))}
    <line x1={100} x2={520} y1={FLOOR - 230} y2={FLOOR - 180} stroke="#3A3A40" strokeWidth={14} />
    {/* the bedroom door, a line of cold screen light under it */}
    <WRect x={1180} y={FLOOR - 470} w={250} h={470} fill="#3A3A40" seed={150} />
    <WRect x={1210} y={FLOOR - 440} w={190} h={180} fill="#34343A" seed={151} />
    <WRect x={1210} y={FLOOR - 230} w={190} h={180} fill="#34343A" seed={152} />
    <circle cx={1400} cy={FLOOR - 230} r={10} fill="#8A8A90" />
    <rect x={1180} y={FLOOR - 6} width={250} height={6} fill={C.screen} opacity={0.8 * gap} />
    <Glow x={1305} y={FLOOR} r={260} ry={40} color={C.screen} opacity={0.6 * gap} />
    {/* a frame on the wall */}
    <rect x={720} y={300} width={170} height={130} fill="#26262B" stroke="#45454B" strokeWidth={4} />
    <Glow x={700} y={150} r={500} color={C.lamp} opacity={0.12} />
  </g>
);

// ---------------------------------------------------------------- the courtroom
export const Court: React.FC = () => (
  <g>
    <Ground floor={FLOOR} />
    {/* tall windows with cold daylight */}
    {[300, 1500].map((x, i) => (
      <g key={i}>
        <rect x={x - 90} y={140} width={180} height={420} fill="#1A1A1E" stroke="#2E2E33" strokeWidth={6} />
        <line x1={x} x2={x} y1={140} y2={560} stroke="#2E2E33" strokeWidth={6} />
        <Glow x={x} y={340} r={300} color={C.moon} opacity={0.18} />
        <Cone x={x} y={560} topW={180} bottomW={420} h={300} color={C.moon} opacity={0.05} />
      </g>
    ))}
    {/* panelled wall */}
    <rect x={0} y={FLOOR - 260} width={1920} height={260} fill="#1A1A1D" />
    {Array.from({length: 10}, (_, i) => (
      <rect key={i} x={30 + i * 192} y={FLOOR - 230} width={160} height={200} fill="none" stroke="#26262A" strokeWidth={4} />
    ))}
  </g>
);
// the dock rail in front of the defendant (draw after the Hero)
export const DockRail: React.FC<{x: number}> = ({x}) => (
  <g>
    <WRect x={x - 220} y={FLOOR - 190} w={440} h={16} fill="#4A4A50" seed={160} />
    {Array.from({length: 9}, (_, i) => (
      <rect key={i} x={x - 210 + i * 52} y={FLOOR - 176} width={10} height={176} fill="#3A3A40" />
    ))}
    <WRect x={x - 230} y={FLOOR - 60} w={460} h={60} fill="#2E2E33" seed={161} />
  </g>
);

// ---------------------------------------------------------------- the arsenal: satellite, firewall, codebreakers
export const Satellite: React.FC<{x: number; y: number; o?: number}> = ({x, y, o = 1}) => {
  const t = useCurrentFrame();
  const a = t * 0.01;
  return (
    <g opacity={o} transform={`translate(${x} ${y}) rotate(${-12 + Math.sin(a) * 3})`}>
      <ellipse cx={0} cy={60} rx={180} ry={40} fill="none" stroke="#3A3A40" strokeWidth={3} strokeDasharray="8 8" strokeDashoffset={-t} />
      <rect x={-40} y={-40} width={80} height={80} rx={8} fill="#6A6A70" stroke="#8A8A90" strokeWidth={3} />
      {[-1, 1].map((s) => (
        <g key={s}>
          <line x1={40 * s} x2={70 * s} y1={0} y2={0} stroke="#8A8A90" strokeWidth={6} />
          <rect x={s > 0 ? 70 : -190} y={-34} width={120} height={68} fill="#3A3A40" stroke="#8A8A90" strokeWidth={3} />
          {[0, 1, 2].map((k) => (
            <line key={k} x1={(s > 0 ? 70 : -190) + 30 + k * 30} x2={(s > 0 ? 70 : -190) + 30 + k * 30} y1={-34} y2={34} stroke="#55555A" strokeWidth={2} />
          ))}
        </g>
      ))}
      <path d="M0,40 L0,70 M-24,96 Q0,60 24,96" stroke="#8A8A90" strokeWidth={5} fill="none" />
    </g>
  );
};
export const Firewall: React.FC<{x: number; y: number; o?: number}> = ({x, y, o = 1}) => (
  <g opacity={o}>
    {Array.from({length: 6}, (_, r) =>
      Array.from({length: 5}, (_, c) => (
        <rect key={`${r}-${c}`} x={x - 160 + c * 64 + (r % 2 ? 32 : 0) - (r % 2 && c === 4 ? 32 : 0)} y={y - 110 + r * 38} width={r % 2 && c === 4 ? 32 : 60} height={34} fill="#55555A" stroke="#2A2A2E" strokeWidth={2} />
      )),
    )}
  </g>
);
export const Codebreakers: React.FC<{x: number; y: number; o?: number}> = ({x, y, o = 1}) => {
  const t = useCurrentFrame();
  return (
    <g opacity={o}>
      <rect x={x - 170} y={y - 120} width={340} height={230} rx={10} fill="#1E1E22" stroke="#55555A" strokeWidth={4} />
      {Array.from({length: 6}, (_, i) => (
        <text key={i} x={x - 145} y={y - 80 + i * 34} fontFamily={LOOK.mono} fontWeight={700} fontSize={24} fill="#8A8A90">
          {['7F 3A 9C E1', 'A0 4B 77 2D', 'C9 1E 58 F0', '3B 8D 06 AA', 'E4 72 1C 9B', '5D 0F B3 68'][(i + Math.floor(t / 12)) % 6]}
        </text>
      ))}
      <rect x={x - 40} y={y + 110} width={80} height={30} fill="#3A3A40" />
      <rect x={x - 100} y={y + 138} width={200} height={14} fill="#3A3A40" />
    </g>
  );
};

// the three defences in a row, each labelled underneath
export const Arsenal: React.FC<{show: number[]; labels: string[]}> = ({show, labels}) => {
  const xs = [420, 960, 1500];
  return (
    <g>
      <Satellite x={xs[0]} y={540} o={show[0]} />
      <Firewall x={xs[1]} y={550} o={show[1]} />
      <Codebreakers x={xs[2]} y={530} o={show[2]} />
      {labels.map((l, i) => (
        <text key={l} x={xs[i]} y={800} textAnchor="middle" fontFamily={LOOK.font} fontWeight={700} fontSize={44} fill="#C8C8CC" letterSpacing={6} opacity={show[i]}>
          {l}
        </text>
      ))}
    </g>
  );
};
