import React from 'react';
import {Easing, interpolate, random, useCurrentFrame} from 'remotion';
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
const HOOD = '#4A4A50';
// A hood: drawn behind the head (call before the Hero) ...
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
// ... and its rim, drawn over the top of the head (call after the Hero).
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

// Bank staff wear a lanyard with an ID badge (draw after the Hero).
export const Lanyard: React.FC<{x: number; y: number; scale?: number; sit?: boolean}> = ({x, y, scale = 1, sit = false}) => {
  const cx = x + (sit ? 3 : 0) * scale;
  const top = y - (sit ? 196 : 260) * scale;
  const s = scale;
  return (
    <g>
      <path d={`M${cx - 6 * s},${top} L${cx + 4 * s},${top + 52 * s} L${cx + 14 * s},${top}`} stroke="#2E2E33" strokeWidth={3 * s} fill="none" />
      <rect x={cx - 8 * s} y={top + 50 * s} width={24 * s} height={30 * s} rx={3 * s} fill="#E8E8EA" stroke="#2E2E33" strokeWidth={2 * s} />
      <rect x={cx - 4 * s} y={top + 56 * s} width={10 * s} height={10 * s} fill="#8A8A90" />
    </g>
  );
};

// An open cloth bag held in a standing figure's front hand.
export const Bag: React.FC<{x: number; y: number; fill?: number}> = ({x, y, fill = 0}) => (
  <g>
    <path d={`M${x - 46},${y} Q${x - 60},${y + 120} ${x - 30},${y + 150} L${x + 50},${y + 150} Q${x + 80},${y + 120} ${x + 56},${y} Z`} fill="#4A4A50" stroke="#2A2A2E" strokeWidth={3} />
    <ellipse cx={x + 5} cy={y} rx={52} ry={12} fill="#1A1A1D" stroke="#5A5A60" strokeWidth={3} />
    {fill > 0
      ? Array.from({length: Math.round(fill * 6)}, (_, i) => (
          <rect key={i} x={x - 30 + (i % 3) * 22} y={y - 10 - Math.floor(i / 3) * 6} width={34} height={14} fill="#B9B9BC" transform={`rotate(${(i * 23) % 30 - 15} ${x - 13 + (i % 3) * 22} ${y - 3})`} />
        ))
      : null}
  </g>
);

// ---------------------------------------------------------------- the ATM on a night street
export const ATM_X = 1180; // left edge of the ATM housing
export const ATM_SLOT: Pt = [ATM_X + 120, FLOOR - 262]; // cash slot centre
export type Note = {t: number; dx: number}; // spawn frame, horizontal drift

// a falling banknote: out of the slot, fluttering down to the pavement
const FallingNote: React.FC<{n: Note; i: number; land?: number}> = ({n, i, land = FLOOR - 6}) => {
  const f = useCurrentFrame();
  const g = f - n.t;
  if (g < 0) return null;
  const out = interpolate(g, [0, 8], [0, 1], CL);
  const fall = interpolate(g, [8, 46], [0, 1], {...CL, easing: Easing.in(Easing.quad)});
  const x = ATM_SLOT[0] + n.dx * fall + Math.sin(g * 0.3 + i) * 14 * fall * (1 - fall) * 2;
  const y = ATM_SLOT[1] + 10 * out + (land - ATM_SLOT[1] - 10) * fall;
  const rot = fall >= 1 ? (i * 37) % 40 - 20 : Math.sin(g * 0.25 + i) * 50 * fall;
  const sq = fall >= 1 ? 0.35 : 1 - 0.5 * Math.abs(Math.sin(g * 0.2 + i)) * fall;
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot}) scale(1 ${sq})`}>
      <rect x={-26} y={-11} width={52} height={22} fill="#C4C4C8" stroke="#6A6A70" strokeWidth={1.5} />
      <circle cx={0} cy={0} r={6} fill="none" stroke="#7A7A80" strokeWidth={1.5} />
    </g>
  );
};

export const AtmStreet: React.FC<{notes?: Note[]; screen?: string; screenRed?: boolean; light?: number}> = ({notes = [], screen = 'WELCOME', screenRed = false, light = 1}) => {
  const t = useCurrentFrame();
  const flick = 0.95 + 0.05 * Math.sin(t * 0.31) * Math.sin(t * 0.07);
  const x = ATM_X;
  return (
    <g>
      <Ground floor={FLOOR} />
      {/* building wall: big stone blocks */}
      <rect x={0} y={60} width={1920} height={FLOOR - 60} fill="#141416" />
      {Array.from({length: 9}, (_, r) => (
        <line key={'r' + r} x1={0} x2={1920} y1={120 + r * 84} y2={120 + r * 84} stroke="#1C1C1F" strokeWidth={3} />
      ))}
      {Array.from({length: 9 * 8}, (_, k) => {
        const r = Math.floor(k / 8);
        const c = k % 8;
        const xx = c * 260 + (r % 2) * 130;
        return <line key={'c' + k} x1={xx} x2={xx} y1={120 + r * 84} y2={120 + (r + 1) * 84} stroke="#1C1C1F" strokeWidth={3} />;
      })}
      {/* dark shop window on the left */}
      <rect x={240} y={300} width={460} height={420} fill="#0C0C0E" stroke="#26262A" strokeWidth={4} />
      <line x1={470} x2={470} y1={300} y2={720} stroke="#2A2A2E" strokeWidth={6} />
      <text x={470} y={270} textAnchor="middle" fontFamily={LOOK.font} fontWeight={700} fontSize={40} fill="#3A3A40" letterSpacing={8}>
        BANK
      </text>
      {/* the ATM housing set into the wall */}
      <WRect x={x - 30} y={FLOOR - 560} w={300} h={560} fill="#2E2E33" seed={12} />
      <WRect x={x} y={FLOOR - 520} w={240} h={420} fill="#3E3E44" seed={13} />
      <rect x={x + 30} y={FLOOR - 490} width={180} height={130} rx={4} fill={C.screenBg} />
      <Glow x={x + 120} y={FLOOR - 425} r={260} color={screenRed ? C.accent : C.screen} opacity={(screenRed ? 0.5 : 0.35) * light * flick} />
      <text x={x + 120} y={FLOOR - 418} textAnchor="middle" fontFamily={LOOK.mono} fontWeight={700} fontSize={22} fill={screenRed ? C.accent : '#CFCFD4'}>
        {screen}
      </text>
      {/* keypad */}
      {Array.from({length: 12}, (_, k) => (
        <rect key={k} x={x + 70 + (k % 3) * 34} y={FLOOR - 340 + Math.floor(k / 3) * 18} width={26} height={12} rx={2} fill="#26262A" />
      ))}
      {/* cash slot */}
      <rect x={x + 60} y={FLOOR - 270} width={120} height={16} rx={3} fill="#0A0A0B" stroke="#55555A" strokeWidth={2} />
      {/* street light from the left */}
      <WLine pts={[[120, FLOOR], [120, 180], [200, 150]]} sw={8} seed={14} />
      <WRect x={185} y={140} w={70} h={18} fill="#3A3A40" seed={15} />
      <Cone x={220} y={158} topW={60} bottomW={700} h={FLOOR - 158} color={C.street} opacity={0.16 * flick} />
      <Glow x={220} y={160} r={260} color={C.street} opacity={0.8 * flick} />
      <Glow x={240} y={FLOOR} r={500} ry={60} color={C.street} opacity={0.25} />
      {notes.map((n, i) => (
        <FallingNote key={i} n={n} i={i} />
      ))}
    </g>
  );
};

// ---------------------------------------------------------------- ATM face, close-up
export const CARD_SLOT: Pt = [1340, 560];
export const KEYPAD: Pt = [960, 700];
export const AtmFace: React.FC<{eject?: number[]; screen?: string[]}> = ({eject = [], screen = ['PLEASE TAKE', 'YOUR CASH']}) => {
  const t = useCurrentFrame();
  return (
    <g>
      <Backdrop dark />
      <Glow x={960} y={330} r={900} ry={500} color={C.screen} opacity={0.25} />
      <WRect x={420} y={70} w={1080} h={1000} fill="#3A3A40" sw={3} seed={20} />
      {/* screen */}
      <rect x={600} y={140} width={720} height={330} rx={10} fill="#1C1C20" />
      <rect x={630} y={165} width={660} height={280} rx={6} fill={C.screenBg} />
      <Glow x={960} y={300} r={420} ry={200} color={C.screen} opacity={0.35 + 0.03 * Math.sin(t * 0.4)} />
      {screen.map((l, i) => (
        <text key={i} x={960} y={290 + i * 70 - (screen.length - 1) * 35} textAnchor="middle" fontFamily={LOOK.mono} fontWeight={700} fontSize={54} fill="#E4E4E8">
          {l}
        </text>
      ))}
      {/* card slot: empty */}
      <rect x={1260} y={530} width={160} height={60} rx={8} fill="#26262A" stroke="#6A6A70" strokeWidth={3} />
      <rect x={1280} y={554} width={120} height={12} rx={3} fill="#050506" />
      <text x={1340} y={622} textAnchor="middle" fontFamily={LOOK.font} fontWeight={700} fontSize={24} fill="#8A8A90" letterSpacing={3}>
        CARD
      </text>
      {/* keypad: nobody touches it */}
      <rect x={780} y={540} width={360} height={340} rx={12} fill="#2A2A2E" />
      {Array.from({length: 12}, (_, k) => {
        const lab = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#'][k];
        return (
          <g key={k}>
            <rect x={810 + (k % 3) * 104} y={565 + Math.floor(k / 3) * 78} width={92} height={62} rx={8} fill="#45454B" stroke="#5A5A60" strokeWidth={2} />
            <text x={856 + (k % 3) * 104} y={608 + Math.floor(k / 3) * 78} textAnchor="middle" fontFamily={LOOK.mono} fontWeight={700} fontSize={32} fill="#C8C8CC">
              {lab}
            </text>
          </g>
        );
      })}
      {/* cash slot (right, under the card slot): notes slide out and drop */}
      <text x={1340} y={700} textAnchor="middle" fontFamily={LOOK.font} fontWeight={700} fontSize={24} fill="#8A8A90" letterSpacing={3}>
        CASH
      </text>
      {eject.map((e, i) => {
        const g = t - e;
        if (g < 0 || g > 40) return null;
        const out = interpolate(g, [0, 14], [0, 1], EASE);
        const drop = interpolate(g, [18, 40], [0, 1], {...CL, easing: Easing.in(Easing.quad)});
        return (
          <g key={i} opacity={1 - drop}>
            <rect x={1250 + (i % 3) * 8} y={736 + 260 * drop} width={170} height={130 * out} fill="#C4C4C8" stroke="#6A6A70" strokeWidth={2} transform={`rotate(${drop * 20} 1335 740)`} />
            <circle cx={1335 + (i % 3) * 8} cy={736 + 65 * out + 260 * drop} r={22 * out} fill="none" stroke="#7A7A80" strokeWidth={2} />
          </g>
        );
      })}
      <rect x={1230} y={720} width={220} height={30} rx={6} fill="#0A0A0B" stroke="#6A6A70" strokeWidth={3} />
    </g>
  );
};

// ---------------------------------------------------------------- desks
// A desk with a monitor and a computer tower, for a seated figure at heroX (facing +x).
export const TOWER: (heroX: number) => Pt = (heroX) => [heroX + 520, FLOOR - 75];
export const Desk: React.FC<{heroX: number; lamp?: number; glow?: number; backdoor?: number; screenLight?: string; laptop?: boolean}> = ({
  heroX,
  lamp = 0,
  glow = 1,
  backdoor = 0,
  screenLight,
  laptop = false,
}) => {
  const t = useCurrentFrame();
  const dx = heroX + 104;
  const deskY = FLOOR - 150;
  const sl = screenLight ?? C.screen;
  const [tx, ty] = TOWER(heroX);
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
      {/* tower under the desk */}
      <WRect x={tx - 50} y={ty - 75} w={100} h={150} fill="#36363B" seed={37} />
      <circle cx={tx + 30} cy={ty - 55} r={5} fill={backdoor > 0 ? C.accent : '#8A8A90'} />
      {backdoor > 0 ? (
        <g>
          <Glow x={tx} y={ty} r={180} color={C.accent} opacity={0.7 * backdoor} />
          {/* a small door swinging open in the case, red light behind it */}
          <rect x={tx - 26} y={ty - 30} width={44} height={70} fill={C.accent} opacity={backdoor} />
          <path d={`M${tx - 26},${ty - 30} L${tx - 26 - 30 * backdoor},${ty - 24} L${tx - 26 - 30 * backdoor},${ty + 46} L${tx - 26},${ty + 40} Z`} fill="#4A4A50" stroke="#2A2A2E" strokeWidth={2} />
        </g>
      ) : (
        <rect x={tx - 26} y={ty - 30} width={44} height={70} fill="#2E2E33" stroke="#45454B" strokeWidth={2} />
      )}
      {laptop ? (
        <g>
          <WPoly pts={[[dx + 120, deskY - 4], [dx + 330, deskY - 4], [dx + 340, deskY], [dx + 110, deskY]]} fill="#6A6A70" seed={38} />
          <WPoly pts={[[dx + 300, deskY - 6], [dx + 330, deskY - 6], [dx + 380, deskY - 170], [dx + 350, deskY - 172]]} fill="#45454B" seed={39} />
          <Glow x={dx + 300} y={deskY - 90} r={260} color={sl} opacity={0.4 * glow} />
        </g>
      ) : (
        <g>
          {/* monitor, seen from the side-front */}
          <WRect x={dx + 270} y={deskY - 14} w={90} h={14} fill="#45454B" seed={40} />
          <WRect x={dx + 305} y={deskY - 70} w={20} h={60} fill="#45454B" seed={41} />
          <WPoly pts={[[dx + 200, deskY - 250], [dx + 430, deskY - 250], [dx + 430, deskY - 70], [dx + 200, deskY - 70]]} fill="#2A2A2E" seed={42} />
          <rect x={dx + 212} y={deskY - 238} width={206} height={156} fill={C.screenBg} />
          <rect x={dx + 212} y={deskY - 238} width={206} height={156} fill={sl} opacity={0.12 * glow} />
          <Glow x={dx + 315} y={deskY - 160} r={340} color={sl} opacity={0.4 * glow * (0.96 + 0.04 * Math.sin(t * 0.3))} />
          {/* keyboard */}
          <rect x={dx + 60} y={deskY - 8} width={150} height={8} rx={2} fill="#6A6A70" />
        </g>
      )}
      {/* mug */}
      <rect x={dx + 470} y={deskY - 40} width={30} height={40} rx={3} fill="#6A6A70" />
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
// Bank office at night, with a wall calendar.
export const Office: React.FC<{month?: number; children?: React.ReactNode}> = ({month, children}) => (
  <g>
    <Ground floor={FLOOR} />
    {/* window with blinds */}
    <rect x={220} y={200} width={420} height={380} fill="#0E0E10" stroke="#26262A" strokeWidth={4} />
    {Array.from({length: 11}, (_, i) => (
      <line key={i} x1={226} x2={634} y1={220 + i * 34} y2={220 + i * 34} stroke="#2A2A2E" strokeWidth={8} />
    ))}
    <Glow x={430} y={390} r={300} color={C.moon} opacity={0.12} />
    {month !== undefined ? <Calendar x={1560} y={240} month={month} /> : null}
    {children}
  </g>
);

const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
// wall calendar; a fractional month flips the page over
export const Calendar: React.FC<{x: number; y: number; month: number}> = ({x, y, month}) => {
  const m = Math.floor(month);
  const flip = month - m;
  const page = (k: number) => (
    <g>
      <rect x={x} y={y} width={220} height={250} fill="#C8C8CC" />
      <rect x={x} y={y} width={220} height={60} fill="#5A5A60" />
      <text x={x + 110} y={y + 45} textAnchor="middle" fontFamily={LOOK.display} fontSize={40} fill="#E8E8EA" letterSpacing={4}>
        {MONTHS[((k % 12) + 12) % 12]}
      </text>
      {Array.from({length: 28}, (_, i) => (
        <rect key={i} x={x + 18 + (i % 7) * 27} y={y + 80 + Math.floor(i / 7) * 40} width={18} height={18} fill="#9A9AA0" />
      ))}
    </g>
  );
  return (
    <g>
      <circle cx={x + 110} cy={y - 10} r={6} fill="#6A6A70" />
      {page(m + 1)}
      {flip < 0.98 ? <g transform={`translate(${x + 110} ${y}) scale(1 ${Math.cos(flip * Math.PI * 0.5)}) translate(${-x - 110} ${-y})`}>{page(m)}</g> : null}
    </g>
  );
};

// The gang's room: no windows, cold flat light from the screens.
export const GangRoom: React.FC<{children?: React.ReactNode}> = ({children}) => (
  <g>
    <Ground floor={FLOOR} />
    {Array.from({length: 8}, (_, i) => (
      <line key={i} x1={0} x2={1920} y1={140 + i * 90} y2={140 + i * 90} stroke="#111113" strokeWidth={4} />
    ))}
    {/* a bare bulb, switched off: the only light is the screens */}
    <line x1={960} x2={960} y1={54} y2={150} stroke="#2A2A2E" strokeWidth={3} />
    <circle cx={960} cy={160} r={14} fill="#26262A" />
    {children}
  </g>
);

// Bank vault hall: vault door, guard post, alarm bell, camera.
export const VaultHall: React.FC = () => {
  const t = useCurrentFrame();
  const vx = 1240;
  const vy = FLOOR - 330;
  return (
    <g>
      <Ground floor={FLOOR} />
      <rect x={0} y={60} width={1920} height={FLOOR - 60} fill="#121214" />
      {Array.from({length: 7}, (_, i) => (
        <rect key={i} x={120 + i * 270} y={60} width={40} height={FLOOR - 60} fill="#161618" />
      ))}
      <Glow x={vx} y={140} r={700} ry={400} color={C.lamp} opacity={0.22} />
      {/* vault door */}
      <circle cx={vx} cy={vy} r={300} fill="#2A2A2E" stroke="#45454B" strokeWidth={6} />
      <circle cx={vx} cy={vy} r={250} fill="#4A4A50" stroke="#5E5E64" strokeWidth={4} />
      <circle cx={vx} cy={vy} r={200} fill="none" stroke="#3A3A40" strokeWidth={4} />
      {Array.from({length: 16}, (_, i) => {
        const a = (i / 16) * Math.PI * 2;
        return <circle key={i} cx={vx + Math.cos(a) * 226} cy={vy + Math.sin(a) * 226} r={10} fill="#6A6A70" />;
      })}
      <circle cx={vx} cy={vy} r={60} fill="#5A5A60" stroke="#7A7A80" strokeWidth={4} />
      {[0, 1, 2].map((i) => {
        const a = (i / 3) * Math.PI * 2 + 0.3;
        return <line key={i} x1={vx} y1={vy} x2={vx + Math.cos(a) * 130} y2={vy + Math.sin(a) * 130} stroke="#8A8A90" strokeWidth={14} strokeLinecap="round" />;
      })}
      <rect x={vx + 270} y={vy - 60} width={40} height={120} rx={6} fill="#3A3A40" />
      {/* alarm bell on the wall */}
      <circle cx={420} cy={240} r={46} fill="#5A5A60" stroke="#7A7A80" strokeWidth={4} />
      <circle cx={420} cy={240} r={10} fill="#2A2A2E" />
      <rect x={406} y={282} width={28} height={30} fill="#3A3A40" />
      <text x={420} y={350} textAnchor="middle" fontFamily={LOOK.font} fontWeight={700} fontSize={22} fill="#6A6A70" letterSpacing={3}>
        ALARM
      </text>
      {/* camera */}
      <g transform={`rotate(${12 + Math.sin(t / 40) * 10} 820 150)`}>
        <rect x={800} y={130} width={110} height={44} rx={6} fill="#5A5A60" />
        <rect x={906} y={140} width={20} height={24} fill="#2A2A2E" />
      </g>
      <line x1={800} y1={150} x2={760} y2={110} stroke="#4A4A50" strokeWidth={6} />
    </g>
  );
};

// Spanish coastal street at dusk: low white houses, a palm, a police car.
export const Alicante: React.FC<{lights?: boolean}> = ({lights = true}) => {
  const t = useCurrentFrame();
  const blink = lights ? (Math.floor(t / 10) % 2 === 0 ? 1 : 0.25) : 0;
  return (
    <g>
      <Ground floor={FLOOR} />
      <Glow x={1600} y={300} r={900} ry={400} color={C.lamp} opacity={0.12} />
      {[[60, 360, 420], [500, 300, 480], [1360, 420, 380], [1760, 200, 460]].map(([x, w, h], i) => (
        <g key={i}>
          <WRect x={x} y={FLOOR - h} w={w} h={h} fill={i % 2 ? '#2E2E33' : '#26262B'} seed={60 + i} />
          {Array.from({length: Math.floor(w / 110)}, (_, k) => (
            <g key={k}>
              <rect x={x + 40 + k * 110} y={FLOOR - h + 70} width={50} height={80} fill={random(`a${i}${k}`) > 0.5 ? '#B8B4A8' : '#111113'} opacity={0.8} />
              <line x1={x + 30 + k * 110} x2={x + 100 + k * 110} y1={FLOOR - h + 160} y2={FLOOR - h + 160} stroke="#55555A" strokeWidth={4} />
            </g>
          ))}
        </g>
      ))}
      {/* palm */}
      <path d={`M1240,${FLOOR} Q1220,${FLOOR - 200} 1260,${FLOOR - 420}`} stroke="#3A3A40" strokeWidth={22} fill="none" />
      {[-150, -110, -60, -10, 30].map((a, i) => (
        <path key={i} d={`M1260,${FLOOR - 420} q${Math.cos((a * Math.PI) / 180) * 120},${Math.sin((a * Math.PI) / 180) * 80 - 20} ${Math.cos((a * Math.PI) / 180) * 200},${Math.sin((a * Math.PI) / 180) * 60 + 60}`} stroke="#34343A" strokeWidth={18} fill="none" strokeLinecap="round" />
      ))}
      {/* police car */}
      <g>
        <WPoly pts={[[1420, FLOOR - 40], [1440, FLOOR - 110], [1520, FLOOR - 120], [1570, FLOOR - 180], [1760, FLOOR - 180], [1820, FLOOR - 120], [1900, FLOOR - 110], [1910, FLOOR - 40]]} fill="#5E5E64" seed={70} />
        <rect x={1440} y={FLOOR - 100} width={460} height={20} fill="#C8C8CC" />
        <text x={1670} y={FLOOR - 84} textAnchor="middle" fontFamily={LOOK.font} fontWeight={700} fontSize={18} fill="#2A2A2E" letterSpacing={4}>
          POLICIA
        </text>
        <rect x={1630} y={FLOOR - 196} width={80} height={16} rx={4} fill="#E8E8EA" opacity={0.4 + 0.6 * blink} />
        <Glow x={1670} y={FLOOR - 190} r={200} color={C.white} opacity={0.5 * blink} />
        <circle cx={1500} cy={FLOOR - 34} r={34} fill="#1A1A1D" />
        <circle cx={1820} cy={FLOOR - 34} r={34} fill="#1A1A1D" />
      </g>
    </g>
  );
};

// ---------------------------------------------------------------- screens (close-ups)
export const SCREEN = {x: 260, y: 196, w: 1400, h: 684};
// A big monitor filling the frame. Children draw in frame coordinates.
export const Monitor: React.FC<{title?: string; children?: React.ReactNode; rec?: boolean}> = ({title = '', children}) => {
  const t = useCurrentFrame();
  return (
    <g>
      <Backdrop dark />
      <Glow x={960} y={520} r={1200} ry={700} color={C.screen} opacity={0.16 + 0.01 * Math.sin(t * 0.3)} />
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

// mouse pointer
export const Cursor: React.FC<{x: number; y: number; down?: boolean; scale?: number}> = ({x, y, down = false, scale = 1}) => (
  <g transform={`translate(${x} ${y}) scale(${scale * (down ? 0.9 : 1)})`}>
    <path d="M0,0 L0,44 L12,33 L21,52 L29,48 L20,30 L35,30 Z" fill="#F2F2F2" stroke="#111" strokeWidth={3} strokeLinejoin="round" />
  </g>
);

export const INBOX = [
  ['A. Petrova (Payments)', 'Re: updated transfer rules', '09:14'],
  ['IT Helpdesk', 'Password expiry reminder', '08:52'],
  ['M. Ivanov', 'Lunch on Friday?', 'Mon'],
  ['Branch Operations', 'Q3 cash schedule', 'Mon'],
  ['HR', 'Holiday calendar 2014', 'Fri'],
  ['Compliance', 'Training: phishing awareness', 'Thu'],
];
export const INBOX_ROW = (i: number) => 230 + i * 100; // top of row i
// Mail client inbox. `arrive` = local frame the new mail slides in (row 0).
export const Inbox: React.FC<{arrive?: number; select?: number}> = ({arrive = -100, select = 0}) => {
  const f = useCurrentFrame();
  const k = interpolate(f, [arrive, arrive + 18], [0, 1], EASE);
  return (
    <g>
      <rect x={260} y={196} width={300} height={684} fill="#141417" />
      {['Inbox', 'Sent', 'Drafts', 'Archive'].map((s, i) => (
        <text key={s} x={300} y={260 + i * 60} fontFamily={LOOK.mono} fontWeight={700} fontSize={30} fill={i === 0 ? '#E8E8EA' : '#6A6A70'}>
          {s}
        </text>
      ))}
      <svg x={560} y={196} width={1100} height={684} viewBox={`560 196 1100 684`}>
        {INBOX.map((r, i) => {
          const fresh = i === 0;
          const y = INBOX_ROW(i) + (fresh ? 0 : 100 * (1 - k)) - (fresh ? 0 : 0);
          const o = fresh ? k : 1;
          return (
            <g key={i} opacity={o} transform={fresh ? `translate(${(1 - k) * 60} 0)` : undefined}>
              {fresh ? <rect x={570} y={y} width={1080} height={92} fill="#26262B" opacity={0.6 + 0.4 * select} /> : null}
              {fresh ? <circle cx={596} cy={y + 46} r={8} fill="#E8E8EA" /> : null}
              <text x={620} y={y + 40} fontFamily={LOOK.mono} fontWeight={700} fontSize={30} fill={fresh ? '#F2F2F2' : '#8A8A90'}>
                {r[0]}
              </text>
              <text x={620} y={y + 78} fontFamily={LOOK.mono} fontWeight={fresh ? 700 : 400} fontSize={26} fill={fresh ? '#C8C8CC' : '#6A6A70'}>
                {r[1]}
              </text>
              <text x={1620} y={y + 40} textAnchor="end" fontFamily={LOOK.mono} fontSize={26} fill="#6A6A70">
                {r[2]}
              </text>
              <line x1={570} x2={1650} y1={y + 96} y2={y + 96} stroke="#222226" strokeWidth={2} />
            </g>
          );
        })}
      </svg>
    </g>
  );
};

export const FROM_ADDR = 'a.petrova@bank-payrnents.com';
export const FROM_XY: Pt = [470, 290]; // baseline of the From address
export const CHIP: Pt = [330, 720]; // top-left of the attachment chip
// The phishing email, opened.
export const EmailView: React.FC<{opened?: number; reveal?: number}> = ({opened = 0, reveal = 0}) => {
  const f = useCurrentFrame();
  const body = ['Hi,', 'The new transfer rules are attached.', 'Please read before Monday.', '', 'Anna, Payments'];
  return (
    <g>
      <text x={300} y={290} fontFamily={LOOK.mono} fontSize={34} fill="#7A7A80">
        From:
      </text>
      <text x={FROM_XY[0]} y={FROM_XY[1]} fontFamily={LOOK.mono} fontWeight={700} fontSize={34} fill="#E8E8EA">
        {FROM_ADDR}
      </text>
      <text x={300} y={350} fontFamily={LOOK.mono} fontSize={34} fill="#7A7A80">
        Subj:
      </text>
      <text x={470} y={350} fontFamily={LOOK.mono} fontWeight={700} fontSize={34} fill="#E8E8EA">
        Re: updated transfer rules
      </text>
      <line x1={300} x2={1620} y1={390} y2={390} stroke="#2A2A2E" strokeWidth={2} />
      {body.map((l, i) => (
        <text key={i} x={300} y={460 + i * 52} fontFamily={LOOK.mono} fontSize={34} fill="#B8B8BC">
          {l.slice(0, Math.max(0, Math.floor((f - reveal - i * 6) * 2.4)))}
        </text>
      ))}
      {/* attachment chip */}
      <rect x={CHIP[0]} y={CHIP[1]} width={420} height={92} rx={10} fill={opened > 0 ? '#3A3A40' : '#26262B'} stroke="#55555A" strokeWidth={2} />
      <rect x={CHIP[0] + 24} y={CHIP[1] + 18} width={44} height={56} rx={4} fill="#C8C8CC" />
      <path d={`M${CHIP[0] + 54},${CHIP[1] + 18} L${CHIP[0] + 68},${CHIP[1] + 32} L${CHIP[0] + 54},${CHIP[1] + 32} Z`} fill="#8A8A90" />
      <text x={CHIP[0] + 90} y={CHIP[1] + 44} fontFamily={LOOK.mono} fontWeight={700} fontSize={30} fill="#E8E8EA">
        Rules_2014.doc
      </text>
      <text x={CHIP[0] + 90} y={CHIP[1] + 76} fontFamily={LOOK.mono} fontSize={22} fill="#7A7A80">
        Word document, 214 KB
      </text>
    </g>
  );
};

// ---------------------------------------------------------------- the network, machine by machine
type NodeT = {x: number; y: number; label?: string; at: number}; // at = infection time (local frames); <0 = never
export const NetMap: React.FC<{nodes: NodeT[]; edges: [number, number][]}> = ({nodes, edges}) => {
  const f = useCurrentFrame();
  return (
    <g>
      <Backdrop dark />
      {Array.from({length: 25}, (_, i) => (
        <line key={'g' + i} x1={i * 80} x2={i * 80} y1={0} y2={1080} stroke="#FFFFFF" opacity={0.03} />
      ))}
      {edges.map(([a, b], i) => {
        const A = nodes[a];
        const B = nodes[b];
        const hit = B.at >= 0 && A.at >= 0 ? interpolate(f, [B.at - 14, B.at], [0, 1], EASE) : 0;
        return (
          <g key={i}>
            <line x1={A.x} y1={A.y} x2={B.x} y2={B.y} stroke="#3A3A40" strokeWidth={4} />
            {hit > 0.02 ? <line x1={A.x} y1={A.y} x2={A.x + (B.x - A.x) * hit} y2={A.y + (B.y - A.y) * hit} stroke={C.accent} strokeWidth={5} style={{filter: `drop-shadow(0 0 6px ${C.accent})`}} /> : null}
          </g>
        );
      })}
      {nodes.map((n, i) => {
        const inf = n.at >= 0 ? interpolate(f, [n.at, n.at + 8], [0, 1], CL) : 0;
        return (
          <g key={i}>
            {inf > 0 ? <Glow x={n.x} y={n.y} r={120} color={C.accent} opacity={0.5 * inf} /> : null}
            <rect x={n.x - 56} y={n.y - 40} width={112} height={74} rx={6} fill="#2A2A2E" stroke={inf > 0.5 ? C.accent : '#6A6A70'} strokeWidth={3} />
            <rect x={n.x - 46} y={n.y - 31} width={92} height={54} fill={inf > 0.5 ? '#3A1214' : '#141417'} />
            <rect x={n.x - 10} y={n.y + 34} width={20} height={14} fill="#4A4A50" />
            <rect x={n.x - 34} y={n.y + 46} width={68} height={6} fill="#4A4A50" />
            {n.label ? (
              <text x={n.x} y={n.y + 92} textAnchor="middle" fontFamily={LOOK.font} fontWeight={700} fontSize={30} fill={inf > 0.5 ? '#F2F2F2' : '#8A8A90'} letterSpacing={3}>
                {n.label}
              </text>
            ) : null}
          </g>
        );
      })}
    </g>
  );
};

// ---------------------------------------------------------------- remote view of a clerk's screen
// A tiny bank app with a cursor that moves on its own. Drawn inside (x,y,w,h).
export const MiniDesktop: React.FC<{x: number; y: number; w: number; h: number; seed?: number; rec?: boolean; label?: string}> = ({x, y, w, h, seed = 0, rec = true, label}) => {
  const f = useCurrentFrame() + seed * 53;
  const k = w / 400;
  const cx = x + w * (0.5 + 0.32 * Math.sin(f * 0.031 + seed) * Math.cos(f * 0.017));
  const cy = y + h * (0.55 + 0.28 * Math.sin(f * 0.023 + seed * 2));
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} fill="#131316" stroke="#3A3A40" strokeWidth={2} />
      <rect x={x} y={y} width={w} height={22 * k} fill="#1E1E22" />
      {Array.from({length: 4}, (_, i) => (
        <g key={i}>
          <rect x={x + 20 * k} y={y + (44 + i * 40) * k} width={110 * k} height={14 * k} fill="#4A4A50" />
          <rect x={x + 150 * k} y={y + (40 + i * 40) * k} width={(200 - ((i * 37 + seed * 11) % 60)) * k} height={22 * k} fill="#26262B" stroke="#4A4A50" strokeWidth={1.5} />
        </g>
      ))}
      <rect x={x + w - 120 * k} y={y + h - 46 * k} width={96 * k} height={30 * k} rx={4} fill="#5A5A60" />
      <Cursor x={cx} y={cy} scale={0.55 * k} />
      {rec ? (
        <g opacity={Math.floor(f / 20) % 2 === 0 ? 1 : 0.35}>
          <circle cx={x + 18 * k} cy={y + 11 * k} r={7 * k} fill={C.accent} />
          <text x={x + 32 * k} y={y + 17 * k} fontFamily={LOOK.mono} fontWeight={700} fontSize={16 * k} fill={C.accent}>
            REC
          </text>
        </g>
      ) : null}
      {label ? (
        <text x={x} y={y + h + 34} fontFamily={LOOK.font} fontWeight={700} fontSize={26} fill="#8A8A90" letterSpacing={3}>
          {label}
        </text>
      ) : null}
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
  children?: React.ReactNode;
}> = ({x = 560, y = 150, w = 800, h = 780, title, lines, reveal, tilt = -2, hand = false, size = 40, gap = 64, stamp, stampAt = 0, stampXY, children}) => {
  const t = useCurrentFrame();
  const [stx, sty] = stampXY ?? [x + w - 230, y + h - 110];
  return (
    <g>
      <Backdrop dark />
      <Glow x={x + w * 0.9} y={y - 40} r={1000} color={C.lamp} opacity={0.3} />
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

// A stamped case folder lying on a desk.
export const CaseFolder: React.FC<{name: number}> = ({name}) => {
  const word = 'CARBANAK';
  return (
    <g>
      <Backdrop dark />
      <Glow x={1300} y={100} r={1100} color={C.lamp} opacity={0.32} />
      <g transform="rotate(-3 960 560)">
        <rect x={440} y={170} width={1040} height={760} fill="#000" opacity={0.5} transform="translate(12 16)" />
        <path d="M440,210 L760,210 L800,170 L1060,170 L1100,210 L1480,210 L1480,930 L440,930 Z" fill="#8E8A80" stroke="#5A5850" strokeWidth={3} />
        <rect x={520} y={300} width={880} height={110} fill="#E2E0DA" />
        <text x={560} y={372} fontFamily={LOOK.mono} fontWeight={700} fontSize={44} fill="#2A2A2E">
          CASE FILE · 2014
        </text>
        <text x={560} y={490} fontFamily={LOOK.mono} fontWeight={700} fontSize={36} fill="#3A3A40">
          OPERATION NAME:
        </text>
        <text x={560} y={660} fontFamily={LOOK.display} fontSize={120} fill="#141416" letterSpacing={8}>
          {word.slice(0, Math.floor(name * word.length))}
        </text>
        <text x={560} y={760} fontFamily={LOOK.mono} fontWeight={700} fontSize={30} fill="#3A3A40">
          TARGET: BANKS · METHOD: MALWARE
        </text>
        <text x={560} y={810} fontFamily={LOOK.mono} fontWeight={700} fontSize={30} fill="#3A3A40">
          EXAMINED BY: KASPERSKY LAB
        </text>
      </g>
    </g>
  );
};
// where the name sits on the folder (for the marker; folder is rotated -3deg about 960,560)
export const FOLDER_NAME: Pt = [826, 612];

// ---------------------------------------------------------------- the world map (hand-traced, simplified)
const P = (lon: number, lat: number): Pt => [960 + lon * 4.8, 480 - lat * 5.0];
export const geo = P;
const LAND: [number, number][][] = [
  // North America
  [[-166, 68], [-156, 71], [-140, 70], [-128, 70], [-115, 68], [-95, 69], [-85, 70], [-80, 63], [-90, 58], [-94, 59], [-82, 52], [-78, 60], [-70, 60], [-64, 58], [-60, 54], [-56, 52], [-60, 47], [-66, 45], [-70, 43], [-71, 41], [-76, 38], [-76, 35], [-81, 31], [-80, 26], [-82, 26], [-84, 30], [-90, 30], [-97, 28], [-97, 22], [-92, 19], [-88, 21], [-87, 16], [-83, 15], [-83, 10], [-79, 9], [-80, 7], [-85, 11], [-92, 15], [-105, 20], [-110, 24], [-112, 30], [-117, 32], [-120, 35], [-124, 40], [-124, 46], [-125, 49], [-130, 54], [-135, 58], [-145, 60], [-152, 59], [-158, 57], [-165, 54], [-162, 58], [-166, 61]],
  // Greenland
  [[-73, 78], [-60, 82], [-30, 83], [-20, 80], [-20, 72], [-30, 68], [-42, 60], [-50, 64], [-55, 70], [-68, 76]],
  // South America
  [[-80, 8], [-72, 12], [-62, 11], [-52, 5], [-50, 0], [-44, -2], [-35, -6], [-35, -9], [-39, -15], [-40, -22], [-48, -26], [-53, -34], [-58, -38], [-62, -40], [-65, -45], [-68, -52], [-72, -54], [-75, -50], [-73, -40], [-71, -30], [-70, -18], [-76, -14], [-81, -6], [-80, -1], [-78, 2], [-78, 7]],
  // Eurasia
  [[-9, 43], [-9, 37], [-6, 36], [-2, 37], [3, 42], [8, 44], [12, 44], [16, 40], [18, 40], [16, 38], [13, 41], [12, 44], [14, 45], [19, 42], [23, 38], [26, 40], [29, 41], [36, 36], [35, 33], [35, 28], [39, 22], [43, 13], [45, 13], [52, 16], [57, 19], [59, 22], [56, 26], [51, 24], [48, 29], [52, 28], [57, 25], [62, 25], [67, 24], [72, 21], [73, 16], [77, 8], [80, 13], [80, 16], [87, 21], [92, 22], [94, 17], [98, 16], [98, 8], [100, 4], [104, 1], [103, 6], [101, 13], [105, 9], [106, 11], [109, 13], [108, 19], [111, 21], [117, 23], [120, 26], [122, 30], [121, 32], [119, 35], [122, 37], [118, 38], [120, 40], [122, 41], [125, 40], [129, 35], [129, 40], [133, 43], [140, 48], [141, 53], [137, 54], [140, 58], [150, 59], [156, 57], [162, 58], [163, 62], [178, 64], [180, 68], [170, 70], [160, 70], [150, 72], [140, 72], [130, 71], [113, 74], [105, 78], [98, 76], [80, 73], [70, 73], [66, 70], [60, 69], [52, 68], [44, 68], [40, 66], [34, 69], [28, 71], [20, 70], [14, 67], [10, 63], [5, 61], [5, 58], [8, 58], [11, 59], [12, 56], [10, 54], [8, 54], [5, 52], [2, 51], [-2, 48], [-5, 48], [-1, 46], [-2, 44]],
  // Britain, Ireland
  [[-5, 50], [1, 51], [2, 53], [0, 54], [-2, 56], [-2, 58], [-5, 59], [-6, 57], [-5, 55], [-3, 54], [-4, 52], [-5, 51]],
  [[-10, 52], [-6, 52], [-6, 55], [-8, 55], [-10, 54]],
  // Iceland
  [[-24, 65], [-18, 66], [-14, 65], [-17, 63], [-22, 64]],
  // Africa
  [[-17, 21], [-17, 15], [-15, 11], [-8, 4], [-2, 5], [5, 6], [9, 4], [9, -1], [12, -5], [13, -12], [12, -18], [15, -27], [18, -34], [20, -35], [26, -34], [32, -29], [35, -24], [35, -20], [40, -15], [40, -10], [39, -5], [42, 0], [48, 5], [51, 11], [44, 11], [43, 13], [39, 17], [35, 24], [33, 28], [32, 31], [29, 31], [20, 32], [20, 30], [12, 33], [10, 37], [3, 37], [-5, 36], [-10, 31], [-13, 27]],
  [[44, -25], [47, -25], [50, -15], [49, -12], [44, -17]],
  // Australia, Japan, islands
  [[114, -22], [114, -34], [118, -35], [124, -33], [131, -31], [138, -35], [141, -38], [148, -38], [150, -36], [153, -30], [153, -25], [146, -19], [142, -11], [141, -17], [136, -12], [130, -12], [126, -14], [122, -18]],
  [[130, 31], [132, 34], [136, 35], [140, 36], [141, 40], [141, 43], [145, 43], [142, 45], [140, 41], [139, 37], [135, 34], [131, 33]],
  [[95, 5], [98, 4], [106, -6], [102, -4]],
  [[109, 1], [117, 7], [119, 1], [116, -4], [110, -3]],
  [[131, -1], [141, -3], [150, -10], [141, -9], [134, -4]],
  [[172, -35], [178, -38], [175, -41], [167, -46], [170, -46], [174, -41]],
  [[120, 22], [122, 25], [121, 25]],
];

// ~100 banks in ~30 countries: [lon, lat, count]
const HITS: [number, number, number][] = [
  [37.6, 55.7, 12], [60, 56, 4], [83, 55, 3], [30.3, 59.9, 3], [30.5, 50.4, 6], [-74, 40.7, 6], [-87, 41.8, 3], [-118, 34, 2], [-95, 30, 2],
  [10, 51, 5], [116, 40, 3], [121, 31, 2], [114, 22.5, 2], [121.5, 25, 2], [25, 45, 3], [2, 47, 3], [-3.7, 40.4, 3], [10, 60, 2],
  [77, 28, 2], [72.8, 19, 2], [-1, 52, 3], [20, 52, 3], [73, 33, 2], [85, 27.7, 1], [-7, 33, 2], [-21.9, 64.1, 1], [-7.5, 53, 1],
  [14.4, 50, 2], [8, 47, 1], [-46, -23, 2], [25, 42.7, 2], [151, -33.8, 2], [5, 52.3, 2], [16, 48, 1], [18, 59.3, 1], [-79, 43.6, 2],
  [12.5, 41.9, 1], [27.5, 53.9, 1],
];
export const PINS: Pt[] = (() => {
  const out: [number, Pt][] = [];
  HITS.forEach(([lon, lat, n], c) => {
    for (let i = 0; i < n; i++) {
      const sp = 1.2 + n * 0.35;
      const p = P(lon + (random(`x${c}-${i}`) - 0.5) * sp * 2, lat + (random(`y${c}-${i}`) - 0.5) * sp);
      out.push([random(`o${c}-${i}`), p]);
    }
  });
  return out.sort((a, b) => a[0] - b[0]).map((o) => o[1]);
})();
// later attacks after the report (2015-2017)
export const LATER: Pt[] = [
  [37, 56], [44, 50], [28, 46], [26, 44], [21, 52], [14, 46], [-1, 41], [-74, 40], [45, 41], [69, 41], [31, 60], [106, 47], [24, 55], [52, 36], [-58, -34], [101, 3],
].map(([lon, lat]) => P(lon, lat));

export const WorldMap: React.FC<{pins?: number; later?: number; dim?: number; children?: React.ReactNode}> = ({pins = 0, later = 0, dim = 1, children}) => {
  const f = useCurrentFrame();
  const shown = Math.round(pins * PINS.length);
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
      <g opacity={dim}>
        {LAND.map((poly, i) => (
          <WPoly key={i} pts={poly.map(([lo, la]) => P(lo, la))} fill="#3A3A3F" stroke="#5A5A60" sw={2} seed={100 + i} />
        ))}
      </g>
      {PINS.slice(0, shown).map(([x, y], i) => {
        const g = Math.min(1, (pins * PINS.length - i) / 2);
        return (
          <g key={i} opacity={g}>
            <circle cx={x} cy={y} r={12} fill="none" stroke={C.accent} strokeWidth={2} opacity={0.55} />
            <circle cx={x} cy={y} r={6} fill={C.accent} />
          </g>
        );
      })}
      {LATER.slice(0, Math.round(later * LATER.length)).map(([x, y], i) => {
        const ph = ((f + i * 13) % 45) / 45;
        return (
          <g key={'l' + i}>
            <circle cx={x} cy={y} r={10 + ph * 30} fill="none" stroke={C.accent} strokeWidth={3} opacity={(1 - ph) * 0.8} />
            <circle cx={x} cy={y} r={7} fill="#F2F2F2" stroke={C.accent} strokeWidth={3} />
          </g>
        );
      })}
      {children}
    </g>
  );
};

// ---------------------------------------------------------------- money as data
// A stack of cash bricks; n = how many are in place (fractional = falling in).
export const CashStack: React.FC<{x: number; n: number; max?: number; label?: (i: number) => string}> = ({x, n, max = 10, label}) => (
  <g>
    {Array.from({length: max}, (_, i) => {
      const k = Math.max(0, Math.min(1, n - i));
      if (k <= 0) return null;
      const y = FLOOR - 70 - i * 70 - (1 - Easing.out(Easing.cubic)(k)) * 300;
      return (
        <g key={i} opacity={Math.min(1, k * 3)}>
          <rect x={x} y={y} width={300} height={64} rx={4} fill="#B4B4B8" stroke="#6A6A70" strokeWidth={2} />
          <rect x={x + 120} y={y} width={60} height={64} fill="#8A8A90" />
          {label ? (
            <text x={x + 330} y={y + 44} fontFamily={LOOK.mono} fontWeight={700} fontSize={28} fill="#7A7A80">
              {label(i)}
            </text>
          ) : null}
        </g>
      );
    })}
  </g>
);

// A bank building icon (columns and pediment).
export const BankIcon: React.FC<{x: number; y: number; s?: number}> = ({x, y, s = 1}) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M-150,-120 L0,-200 L150,-120 Z" fill="#6A6A70" />
    <rect x={-150} y={-118} width={300} height={20} fill="#5A5A60" />
    {[-110, -55, 0, 55, 110].map((cx) => (
      <rect key={cx} x={cx - 14} y={-94} width={28} height={170} fill="#7A7A80" />
    ))}
    <rect x={-170} y={78} width={340} height={26} fill="#5A5A60" />
  </g>
);

// Phone in a hand, close-up.
export const PhoneInHand: React.FC<{children?: React.ReactNode}> = ({children}) => (
  <g>
    <Backdrop dark />
    <Glow x={700} y={200} r={900} color={C.lamp} opacity={0.25} />
    {/* forearm and hand behind the phone (clay grey, round end, no fingers) */}
    <path d="M1480,1120 L1150,880" stroke={C.heroDark} strokeWidth={110} strokeLinecap="round" />
    <circle cx={1130} cy={860} r={100} fill={C.hero} />
    <rect x={720} y={180} width={420} height={800} rx={50} fill="#1A1A1D" stroke="#45454B" strokeWidth={4} />
    <rect x={745} y={240} width={370} height={680} rx={14} fill="#0F0F12" />
    <Glow x={930} y={560} r={500} color={C.screen} opacity={0.3} />
    {children}
  </g>
);

// Clock face for the routine montage.
export const WallClock: React.FC<{minutes: number}> = ({minutes}) => {
  const ma = (minutes / 60) * 360;
  const ha = (minutes / 720) * 360;
  return (
    <g>
      <circle cx={960} cy={540} r={300} fill="#1C1C20" stroke="#5A5A60" strokeWidth={6} />
      {Array.from({length: 12}, (_, i) => {
        const a = (i / 12) * Math.PI * 2;
        return <line key={i} x1={960 + Math.cos(a) * 250} y1={540 + Math.sin(a) * 250} x2={960 + Math.cos(a) * 278} y2={540 + Math.sin(a) * 278} stroke="#9A9AA0" strokeWidth={i % 3 === 0 ? 10 : 5} strokeLinecap="round" />;
      })}
      <line x1={960} y1={540} x2={960 + Math.sin((ha * Math.PI) / 180) * 150} y2={540 - Math.cos((ha * Math.PI) / 180) * 150} stroke={C.white} strokeWidth={16} strokeLinecap="round" />
      <line x1={960} y1={540} x2={960 + Math.sin((ma * Math.PI) / 180) * 230} y2={540 - Math.cos((ma * Math.PI) / 180) * 230} stroke={C.white} strokeWidth={9} strokeLinecap="round" />
      <circle cx={960} cy={540} r={14} fill={C.white} />
    </g>
  );
};
