import React from 'react';
import {Easing, interpolate, random, useCurrentFrame} from 'remotion';
import {C, FLOOR, LOOK} from '../../theme';
import {Backdrop, Cone, Glow, Ground, WLine, WRect} from '../../components/Primitives';
import {Pt} from '../../components/lib';

const CL = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const EASE = {...CL, easing: Easing.inOut(Easing.cubic)} as const;
export const PAPER = '#CBCBCE';
export const INK = '#1E1E21';
export const CLAY = '#BDBDC2';

// approximate width of a mono string (JetBrains Mono advance ~0.6 em)
export const monoW = (s: string, size: number) => s.length * size * 0.6;
const typed = (s: string, f: number, from: number, cps = 1.8) => s.slice(0, Math.max(0, Math.floor((f - from) * cps)));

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

// A sheet of paper on a dark desk, lit from the top right. Children draw in paper space.
export const Sheet: React.FC<{x?: number; y?: number; w?: number; h?: number; tilt?: number; header?: string; title?: string; children?: React.ReactNode}> = ({
  x = 460,
  y = 150,
  w = 1000,
  h = 800,
  tilt = -1.5,
  header,
  title,
  children,
}) => (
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
        <>
          <text x={x + 60} y={y + 110} fontFamily={LOOK.font} fontWeight={700} fontSize={46} fill={INK} letterSpacing={3}>
            {title}
          </text>
          <line x1={x + 60} x2={x + w - 60} y1={y + 136} y2={y + 136} stroke="#7A7A80" strokeWidth={2} />
        </>
      ) : null}
      {children}
    </g>
  </g>
);

// ---------------------------------------------------------------- screens
// A monitor seen front-on. Content area: x SCR.x+60 .. SCR.x+SCR.w-60, y SCR.y+80 ..
export const SCR = {x: 380, y: 200, w: 1420, h: 760};
export const Screen: React.FC<{title: string; viewer?: 'dev' | null; children?: React.ReactNode}> = ({title, viewer = null, children}) => {
  const f = useCurrentFrame();
  const {x, y, w, h} = SCR;
  return (
    <g>
      <Backdrop dark />
      <Glow x={x + w / 2} y={y + h / 2} r={1150} ry={650} color={C.screen} opacity={0.13 + 0.01 * Math.sin(f * 0.3)} />
      <rect x={x - 20} y={y - 20} width={w + 40} height={h + 40} rx={18} fill="#1E1E22" stroke="#34343A" strokeWidth={3} />
      <rect x={x} y={y} width={w} height={h} fill="#0F0F12" />
      <rect x={x} y={y} width={w} height={54} fill="#1A1A1E" />
      <text x={x + 36} y={y + 37} fontFamily={LOOK.mono} fontWeight={700} fontSize={26} fill="#7A7A80">
        {title}
      </text>
      {[0, 1, 2].map((i) => (
        <circle key={i} cx={x + w - 100 + i * 32} cy={y + 27} r={8} fill="#3A3A40" />
      ))}
      {children}
      {viewer === 'dev' ? <ViewerBack /> : null}
    </g>
  );
};

// a developer seen from behind, bottom-left, rim-lit by the screen (light clay, glasses arm)
const ViewerBack: React.FC = () => {
  const f = useCurrentFrame();
  const b = Math.sin(f / 40) * 3;
  return (
    <g>
      <defs>
        <radialGradient id="vb" cx="0.65" cy="0.3" r="0.8">
          <stop offset="0" stopColor="#D6D6DA" />
          <stop offset="1" stopColor="#6E6E74" />
        </radialGradient>
      </defs>
      <path d={`M-40,1080 Q-20,${900 + b} 200,${880 + b} Q420,${900 + b} 440,1080 Z`} fill="#55555A" />
      <rect x={185} y={790 + b} width={30} height={110} fill="#85858B" />
      <circle cx={200} cy={730 + b} r={140} fill="url(#vb)" />
      <ellipse cx={338} cy={744 + b} rx={12} ry={26} fill="#8A8A90" />
      <path d={`M240,${594 + b} Q330,${640 + b} 338,${730 + b}`} stroke={C.screen} strokeWidth={5} fill="none" opacity={0.5} />
    </g>
  );
};

// ---------------------------------------------------------------- package crate (side view)
// (x, y) = bottom centre.
export const Crate: React.FC<{x: number; y: number; w?: number; h?: number; label?: string; sub?: string; seal?: number; poison?: number}> = ({
  x,
  y,
  w = 220,
  h = 170,
  label,
  sub,
  seal = 0,
  poison = 0,
}) => {
  const f = useCurrentFrame();
  const L = x - w / 2;
  const T = y - h;
  const pw = w * 0.72;
  const fs = Math.min(h * 0.17, (pw - 20) / Math.max(4, (label ?? '').length * 0.6));
  return (
    <g>
      {poison > 0 ? <Glow x={x} y={T + 4} r={w * 0.9} ry={w * 0.45} color={C.accent} opacity={0.55 * poison * (0.85 + 0.15 * Math.sin(f / 5))} /> : null}
      <rect x={L} y={T} width={w} height={h} fill="#5E5E64" stroke="#2A2A2E" strokeWidth={3} />
      <rect x={L} y={T} width={w} height={h * 0.16} fill="#6A6A70" />
      <rect x={x - 10} y={T} width={20} height={h * 0.5} fill="#7A7A80" opacity={0.7} />
      {label ? (
        <g>
          <rect x={x - pw / 2} y={T + h * 0.38} width={pw} height={h * 0.44} fill="#D2D2D6" stroke="#8A8A90" strokeWidth={2} />
          {sub ? (
            <text x={x} y={T + h * 0.38 + h * 0.15} textAnchor="middle" fontFamily={LOOK.mono} fontWeight={700} fontSize={Math.max(12, fs * 0.5)} fill="#55555A">
              {sub}
            </text>
          ) : null}
          <text x={x} y={T + h * 0.38 + h * (sub ? 0.34 : 0.28)} textAnchor="middle" fontFamily={LOOK.font} fontWeight={700} fontSize={fs} fill={INK} letterSpacing={2}>
            {label}
          </text>
        </g>
      ) : null}
      {seal > 0 ? (
        <g opacity={seal}>
          <circle cx={L + w - 26} cy={T + h * 0.3} r={20} fill="#F2F2F2" stroke="#8A8A90" strokeWidth={2} />
          <path d={`M${L + w - 36},${T + h * 0.3} l7,8 l14,-15`} stroke={INK} strokeWidth={4} fill="none" strokeLinecap="round" />
        </g>
      ) : null}
      {poison > 0 ? (
        <g opacity={poison}>
          <line x1={L + 6} x2={L + w - 6} y1={T + 2} y2={T + 2} stroke={C.accent} strokeWidth={4} />
          <line x1={x} x2={x} y1={T} y2={T + h * 0.3} stroke={C.accent} strokeWidth={3} />
        </g>
      ) : null}
    </g>
  );
};

// a sheet of code riding the belt (side view, lying flat with a little tilt)
export const CodeSheet: React.FC<{x: number; y: number; slip?: number}> = ({x, y, slip = 0}) => (
  <g>
    <rect x={x - 70} y={y - 92} width={120} height={88} fill={PAPER} stroke="#7A7A80" strokeWidth={2} transform={`rotate(-4 ${x} ${y})`} />
    {[0, 1, 2, 3].map((i) => (
      <rect key={i} x={x - 58} y={y - 80 + i * 17} width={i % 2 ? 60 : 90} height={6} fill="#6A6A70" transform={`rotate(-4 ${x} ${y})`} />
    ))}
    {slip > 0 ? (
      <g opacity={slip}>
        <rect x={x + 6} y={y - 118} width={56} height={70} fill="#2A1416" stroke={C.accent} strokeWidth={3} transform={`rotate(9 ${x} ${y})`} />
        <rect x={x + 14} y={y - 104} width={36} height={5} fill={C.accent} transform={`rotate(9 ${x} ${y})`} />
        <rect x={x + 14} y={y - 92} width={26} height={5} fill={C.accent} transform={`rotate(9 ${x} ${y})`} />
      </g>
    ) : null}
  </g>
);

// ---------------------------------------------------------------- the robot (release workflow), hung from the ceiling
export const Robot: React.FC<{x: number; beltY: number; arm?: number; eye?: number; look?: number; s?: number; label?: boolean; top?: number}> = ({
  x,
  beltY,
  arm = 0,
  eye = 1,
  look = 0,
  s = 1,
  label = true,
  top = 170,
}) => {
  const f = useCurrentFrame();
  const blink = f % 150 > 144 ? 0.15 : 1;
  const rod = rodLen(beltY, arm, top);
  const ex = x + look * 26;
  return (
    <g transform={`translate(${x} ${beltY}) scale(${s}) translate(${-x} ${-beltY})`}>
      {/* mount */}
      <rect x={x - 18} y={0} width={36} height={top + 4} fill="#2E2E33" />
      <rect x={x - 80} y={top - 18} width={160} height={22} fill="#3A3A40" />
      {/* body */}
      <rect x={x - 150} y={top} width={300} height={190} rx={26} fill="#46464C" stroke="#6E6E74" strokeWidth={3} />
      <rect x={x - 118} y={top + 30} width={236} height={100} rx={50} fill="#1A1A1E" />
      {eye > 0 ? <Glow x={ex} y={top + 80} r={170} color={C.white} opacity={0.55 * eye * blink} /> : null}
      <ellipse cx={ex} cy={top + 80} rx={32} ry={32 * blink} fill={eye > 0 ? '#F4F4F6' : '#2A2A2E'} opacity={0.25 + 0.75 * eye} />
      {[0, 1, 2, 3].map((i) => (
        <rect key={i} x={x - 96 + i * 52} y={top + 150} width={36} height={8} rx={4} fill="#2A2A2E" />
      ))}
      {label ? (
        <text x={x} y={top + 182} textAnchor="middle" fontFamily={LOOK.mono} fontWeight={700} fontSize={18} fill="#9A9AA0" letterSpacing={3}>
          RELEASE BOT
        </text>
      ) : null}
      {/* arm: sleeve + rod + stamper */}
      <rect x={x - 26} y={top + 190} width={52} height={50} fill="#3A3A40" />
      <rect x={x - 12} y={top + 236} width={24} height={rod} fill="#8A8A90" />
      <rect x={x - 70} y={top + 236 + rod} width={140} height={26} rx={6} fill="#55555A" stroke="#7A7A80" strokeWidth={2} />
    </g>
  );
};
// arm rod length: at arm = 1 the stamper's face stops just above a crate on the belt
const rodLen = (beltY: number, arm: number, top: number) => {
  const max = beltY - 140 - (top + 236) - 26;
  return 10 + Math.max(0, max - 10) * arm;
};

// ---------------------------------------------------------------- conveyor belt
export const Belt: React.FC<{x0: number; x1: number; y: number; speed?: number; floor?: number; lit?: number}> = ({x0, x1, y, speed = 1, floor = FLOOR, lit = 0}) => {
  const f = useCurrentFrame();
  const n = Math.floor((x1 - x0) / 90);
  return (
    <g>
      {Array.from({length: Math.floor((x1 - x0) / 300) + 1}, (_, i) => (
        <rect key={'l' + i} x={x0 + 40 + i * 300} y={y + 34} width={14} height={floor - y - 34} fill="#2A2A2E" />
      ))}
      <rect x={x0} y={y} width={x1 - x0} height={34} rx={17} fill="#2E2E33" stroke="#55555A" strokeWidth={2} />
      <line x1={x0 + 14} x2={x1 - 14} y1={y + 2} y2={y + 2} stroke="#7A7A80" strokeWidth={3} strokeDasharray="26 14" strokeDashoffset={-f * 3 * speed} />
      {Array.from({length: n}, (_, i) => {
        const cx = x0 + 45 + i * 90;
        const a = f * 0.2 * speed + i;
        return (
          <g key={i}>
            <circle cx={cx} cy={y + 17} r={11} fill="#1E1E22" />
            <line x1={cx} y1={y + 17} x2={cx + Math.cos(a) * 9} y2={y + 17 + Math.sin(a) * 9} stroke="#6A6A70" strokeWidth={3} />
          </g>
        );
      })}
      {lit > 0 ? (
        <g>
          <rect x={x0 + 14} y={y - 30} width={(x1 - x0 - 28) * lit} height={34} fill={C.white} opacity={0.07} />
          <line x1={x0 + 14} x2={x0 + 14 + (x1 - x0 - 28) * lit} y1={y - 3} y2={y - 3} stroke={C.white} strokeWidth={7} opacity={0.95} style={{filter: `drop-shadow(0 0 10px ${C.white})`}} />
        </g>
      ) : null}
    </g>
  );
};

// ---------------------------------------------------------------- the pipeline (the film's motif): code -> robot -> npm
export const PIPE = {beltY: 650, x0: 90, x1: 1600, robotX: 840, door: 1640};
export const STATIONS: {x: number; label: string}[] = [
  {x: 470, label: 'BUILD'},
  {x: 1130, label: 'PACKAGE'},
  {x: 1420, label: 'SHIP'},
];
export const itemX = (u: number) => PIPE.x0 + 90 + u * (PIPE.door + 60 - PIPE.x0 - 90);

export const Pipeline: React.FC<{
  lights?: number;
  signs?: number[];
  item?: number; // 0..1 along the belt, <0 = none
  slip?: number;
  poison?: number;
  arm?: number;
  eye?: number;
  speed?: number;
  road?: number; // 0..1: the whole belt lights up white (the road)
  sign?: number;
  look?: number;
  children?: React.ReactNode;
}> = ({lights = 1, signs = [1, 1, 1], item = -1, slip = 0, poison = 0, arm = 0, eye = 1, speed = 1, road = 0, sign = 1, look = 0, children}) => {
  const {beltY, x0, x1, robotX, door} = PIPE;
  const ix = itemX(Math.max(0, item));
  const boxed = ix > robotX + 10;
  return (
    <g>
      <Ground floor={FLOOR} />
      {/* back wall panels */}
      {Array.from({length: 12}, (_, i) => (
        <line key={i} x1={i * 160 + 60} x2={i * 160 + 60} y1={60} y2={FLOOR} stroke="#141416" strokeWidth={3} />
      ))}
      {/* overhead lamps */}
      {STATIONS.map((s, i) => (
        <g key={'lamp' + i}>
          <line x1={s.x} x2={s.x} y1={40} y2={130} stroke="#2E2E33" strokeWidth={4} />
          <path d={`M${s.x - 50},160 L${s.x - 26},126 L${s.x + 26},126 L${s.x + 50},160 Z`} fill="#2A2A30" />
          {lights > 0 ? (
            <>
              <Cone x={s.x} y={158} topW={90} bottomW={420} h={beltY - 158} color={C.lamp} opacity={0.2 * lights} />
              <Glow x={s.x} y={164} r={200} color={C.lamp} opacity={0.55 * lights} />
            </>
          ) : null}
        </g>
      ))}
      {/* station signs behind the belt */}
      {STATIONS.map((s, i) => {
        const o = signs[i] ?? 0;
        return (
          <g key={'sg' + i}>
            <rect x={s.x - 4} y={528} width={8} height={beltY - 528} fill="#1E1E22" />
            <rect x={s.x - 100} y={470} width={200} height={58} rx={6} fill="#151518" stroke={o > 0.5 ? '#9A9AA0' : '#34343A'} strokeWidth={2} />
            {o > 0 ? <Glow x={s.x} y={499} r={160} ry={60} color={C.white} opacity={0.3 * o} /> : null}
            <text x={s.x} y={512} textAnchor="middle" fontFamily={LOOK.font} fontWeight={700} fontSize={38} letterSpacing={5} fill={o > 0.5 ? C.white : '#4A4A50'} opacity={0.4 + 0.6 * o}>
              {s.label}
            </text>
          </g>
        );
      })}
      {/* code comes in from the left */}
      <rect x={x0 - 20} y={beltY - 210} width={150} height={150} fill="#1E1E22" stroke="#3A3A40" strokeWidth={3} />
      <text x={x0 + 55} y={beltY - 120} textAnchor="middle" fontFamily={LOOK.font} fontWeight={700} fontSize={30} fill="#8A8A90" letterSpacing={3}>
        CODE
      </text>
      {/* npm warehouse on the right */}
      <rect x={door - 40} y={150} width={1920 - door + 60} height={FLOOR - 150} fill="#1E1E22" />
      <rect x={door} y={420} width={260} height={FLOOR - 420} fill="#060607" />
      {Array.from({length: 4}, (_, r) => (
        <g key={'sh' + r}>
          <rect x={door + 20} y={470 + r * 96} width={240} height={6} fill="#26262A" />
          {[0, 1, 2].map((c) => (
            <rect key={c} x={door + 40 + c * 72} y={430 + r * 96} width={56} height={40} fill="#2A2A2E" />
          ))}
        </g>
      ))}
      <text x={door + 130} y={330} textAnchor="middle" fontFamily={LOOK.display} fontSize={110} letterSpacing={8} fill={C.white} opacity={0.35 + 0.65 * sign}>
        NPM
      </text>
      <Glow x={door + 130} y={300} r={260} ry={110} color={C.white} opacity={0.22 * sign} />
      <text x={door + 130} y={386} textAnchor="middle" fontFamily={LOOK.font} fontWeight={700} fontSize={24} letterSpacing={4} fill="#8A8A90" opacity={sign}>
        THE WAREHOUSE
      </text>
      <Belt x0={x0} x1={x1} y={beltY} speed={speed} lit={road} />
      {/* the item */}
      {item >= 0 ? (
        boxed ? (
          <Crate x={ix} y={beltY} w={170} h={130} label="@tanstack" seal={interpolate(ix, [robotX + 10, robotX + 60], [0, 1], CL)} poison={poison} />
        ) : (
          <CodeSheet x={ix} y={beltY} slip={slip} />
        )
      ) : null}
      <Robot x={robotX} beltY={beltY} arm={arm} look={look} eye={eye * Math.max(lights, 0.25)} />
      {children}
    </g>
  );
};

// ---------------------------------------------------------------- the npm warehouse (interior)
export const Warehouse: React.FC<{slide?: number; poison?: number; seal?: number; bright?: number}> = ({slide = -1, poison = 0, seal = 1, bright = 1}) => {
  const f = useCurrentFrame();
  const rows = [250, 430, 610];
  return (
    <g>
      <Ground floor={FLOOR} />
      {[360, 960, 1560].map((x, i) => (
        <g key={'l' + i}>
          <Cone x={x} y={120} topW={80} bottomW={520} h={FLOOR - 120} color={C.lamp} opacity={0.12 * bright} />
          <Glow x={x} y={126} r={220} color={C.lamp} opacity={0.45 * bright} />
          <rect x={x - 40} y={108} width={80} height={14} fill="#2E2E33" />
        </g>
      ))}
      {/* shelving */}
      {[0, 1, 2].map((u) => {
        const X = 120 + u * 600;
        return (
          <g key={u}>
            <rect x={X} y={200} width={12} height={FLOOR - 200} fill="#2E2E33" />
            <rect x={X + 548} y={200} width={12} height={FLOOR - 200} fill="#2E2E33" />
            {rows.map((y, r) => (
              <g key={r}>
                <rect x={X} y={y + 120} width={560} height={10} fill="#34343A" />
                {[0, 1, 2, 3].map((c) => {
                  const h = 70 + Math.floor(random(`h${u}${r}${c}`) * 40);
                  return <rect key={c} x={X + 30 + c * 130} y={y + 120 - h} width={104} height={h} fill={random(`c${u}${r}${c}`) > 0.5 ? '#3A3A40' : '#46464C'} stroke="#26262A" strokeWidth={2} />;
                })}
              </g>
            ))}
          </g>
        );
      })}
      <text x={960} y={186} textAnchor="middle" fontFamily={LOOK.display} fontSize={64} letterSpacing={14} fill={C.white} opacity={0.85}>
        NPM REGISTRY
      </text>
      {/* the new crate slides in along the floor */}
      {slide >= 0 ? (
        <g>
          <rect x={0} y={FLOOR - 4} width={1920} height={4} fill="#000" opacity={0} />
          <Crate x={interpolate(slide, [0, 1], [-200, 960])} y={FLOOR - 2} w={280} h={210} label="@tanstack" sub={poison > 0 ? 'v1.121.3' : 'v1.121.0'} seal={seal} poison={poison * (0.9 + 0.1 * Math.sin(f / 7))} />
        </g>
      ) : null}
    </g>
  );
};
export const WH_CRATE = {x: 960, y: FLOOR - 2 - 105, w: 280, h: 210};

// ---------------------------------------------------------------- a shelf of tools (the TanStack family)
export const TOOLS = ['QUERY', 'ROUTER', 'TABLE', 'FORM', 'START'];
export const ToolShelf: React.FC<{show: number[]}> = ({show}) => (
  <g>
    <Backdrop dark />
    <Glow x={960} y={120} r={1100} ry={500} color={C.lamp} opacity={0.35} />
    <rect x={100} y={760} width={1720} height={22} fill="#3A3A40" />
    <rect x={100} y={782} width={1720} height={10} fill="#1E1E22" />
    {TOOLS.map((t, i) => {
      const o = show[i] ?? 0;
      return (
        <g key={t} opacity={o} transform={`translate(0 ${(1 - o) * -30})`}>
          <Crate x={300 + i * 330} y={760} w={280} h={230} label={t} sub="@tanstack" />
        </g>
      );
    })}
    <text x={960} y={300} textAnchor="middle" fontFamily={LOOK.display} fontSize={120} letterSpacing={10} fill={C.white}>
      TANSTACK
    </text>
    <text x={960} y={370} textAnchor="middle" fontFamily={LOOK.font} fontWeight={700} fontSize={36} letterSpacing={8} fill="#9A9AA0">
      FREE TOOLS FOR BUILDING WEBSITES
    </text>
  </g>
);

// ---------------------------------------------------------------- downloads per week, drawn as data
export const CHART = {x: 360, base: 860, w: 1200, top: 300, max: 16};
const WEEKS = [9.1, 9.6, 9.3, 10.2, 10.8, 10.4, 11.3, 11.9, 11.6, 12.4, 12.9, 13.6];
export const DownloadsChart: React.FC<{grow: number; total: number}> = ({grow, total}) => {
  const {x, base, w, top, max} = CHART;
  const bw = w / WEEKS.length;
  const yv = (v: number) => base - ((base - top) * v) / max;
  return (
    <g>
      <Backdrop dark />
      <Glow x={960} y={500} r={1100} ry={600} color={C.white} opacity={0.06} />
      {[5, 10, 15].map((v) => (
        <g key={v}>
          <line x1={x} x2={x + w} y1={yv(v)} y2={yv(v)} stroke="#2A2A2E" strokeWidth={2} />
          <text x={x - 20} y={yv(v) + 12} textAnchor="end" fontFamily={LOOK.mono} fontWeight={700} fontSize={30} fill="#6A6A70">
            {v}M
          </text>
        </g>
      ))}
      <line x1={x} x2={x + w} y1={base} y2={base} stroke="#6A6A70" strokeWidth={3} />
      {WEEKS.map((v, i) => {
        const g = interpolate(grow * WEEKS.length - i * 0.7, [0, 1.6], [0, 1], EASE);
        const h = (base - yv(v)) * g;
        return <rect key={i} x={x + i * bw + 14} y={base - h} width={bw - 28} height={h} fill={i === WEEKS.length - 1 ? '#E6E6EA' : '#8A8A90'} />;
      })}
      <text x={x} y={top - 70} fontFamily={LOOK.font} fontWeight={700} fontSize={40} letterSpacing={5} fill="#9A9AA0">
        DOWNLOADS PER WEEK
      </text>
      <text x={x + w} y={top - 60} textAnchor="end" fontFamily={LOOK.display} fontSize={96} letterSpacing={3} fill={C.white} opacity={total > 0 ? 1 : 0}>
        {Math.round(13_600_000 * total).toLocaleString('en-US')}
      </text>
      <text x={x + w / 2} y={base + 56} textAnchor="middle" fontFamily={LOOK.font} fontWeight={700} fontSize={30} letterSpacing={6} fill="#6A6A70">
        LAST 12 WEEKS · ONE LIBRARY
      </text>
    </g>
  );
};

// ---------------------------------------------------------------- the city: who uses them
export const Skyline: React.FC<{small: number; big: number}> = ({small, big}) => {
  const f = useCurrentFrame();
  const smallB = [[120, 170, 220], [320, 150, 170], [500, 190, 250], [720, 140, 200]] as const;
  const bigB = [[1000, 230, 560], [1260, 200, 680], [1490, 240, 500], [1760, 160, 420]] as const;
  const wins = (bx: number, bw: number, bh: number, k: number, lit: number) => {
    const cols = Math.floor((bw - 30) / 44);
    const rws = Math.floor((bh - 40) / 60);
    const out: React.ReactNode[] = [];
    for (let r = 0; r < rws; r++)
      for (let c = 0; c < cols; c++) {
        const on = random(`w${k}-${r}-${c}`) < lit * 1.1 - 0.05;
        out.push(<rect key={`${r}-${c}`} x={bx + 22 + c * 44} y={FLOOR - bh + 30 + r * 60} width={22} height={30} fill={on ? '#E9E5DA' : '#18181B'} opacity={on ? 0.85 + 0.1 * Math.sin(f / 13 + r + c) : 1} />);
      }
    return out;
  };
  return (
    <g>
      <Ground floor={FLOOR} />
      <Glow x={1500} y={200} r={420} color={C.moon} opacity={0.25} />
      <circle cx={1500} cy={200} r={36} fill={C.moon} />
      {smallB.map(([bx, bw, bh], i) => (
        <g key={'s' + i}>
          <rect x={bx} y={FLOOR - bh} width={bw} height={bh} fill="#26262B" />
          {wins(bx, bw, bh, i, small)}
        </g>
      ))}
      {bigB.map(([bx, bw, bh], i) => (
        <g key={'b' + i}>
          <rect x={bx} y={FLOOR - bh} width={bw} height={bh} fill="#222227" />
          {wins(bx, bw, bh, 10 + i, big)}
        </g>
      ))}
      <Glow x={500} y={FLOOR - 120} r={420} ry={160} color={C.lamp} opacity={0.25 * small} />
      <Glow x={1400} y={FLOOR - 260} r={600} ry={300} color={C.lamp} opacity={0.2 * big} />
      <text x={480} y={FLOOR + 80} textAnchor="middle" fontFamily={LOOK.font} fontWeight={700} fontSize={40} letterSpacing={8} fill={C.white} opacity={small}>
        STARTUPS
      </text>
      <text x={1380} y={FLOOR + 80} textAnchor="middle" fontFamily={LOOK.font} fontWeight={700} fontSize={40} letterSpacing={8} fill={C.white} opacity={big}>
        BIG COMPANIES
      </text>
    </g>
  );
};

export const PhoneClose: React.FC<{lit: number}> = ({lit}) => {
  const f = useCurrentFrame();
  const px = 760;
  const py = 150;
  const tile = (c: number, r: number) => [px + 50 + c * 110, py + 140 + r * 130] as const;
  const [hx, hy] = tile(1, 2);
  return (
    <g>
      <Backdrop dark />
      <Glow x={960} y={560} r={800} color={C.screen} opacity={0.14 + 0.08 * lit} />
      {/* hand */}
      <path d="M700,1080 Q690,820 760,760 L1170,780 Q1240,900 1230,1080 Z" fill="#85858B" />
      <rect x={px} y={py} width={400} height={820} rx={52} fill="#1A1A1E" stroke="#4A4A50" strokeWidth={4} />
      <rect x={px + 20} y={py + 26} width={360} height={768} rx={36} fill="#0E0E10" />
      <text x={px + 200} y={py + 90} textAnchor="middle" fontFamily={LOOK.font} fontWeight={700} fontSize={34} fill="#8A8A90">
        {`${10 + Math.floor(f / 900)}:4${Math.floor(f / 30) % 10 > 4 ? 2 : 1}`}
      </text>
      {Array.from({length: 15}, (_, k) => {
        const c = k % 3;
        const r = Math.floor(k / 3);
        const [tx, ty] = tile(c, r);
        const me = c === 1 && r === 2;
        return <rect key={k} x={tx} y={ty} width={80} height={80} rx={20} fill={me ? (lit > 0 ? '#E6E6EA' : '#3A3A40') : '#2E2E33'} opacity={me ? 0.4 + 0.6 * lit : 1} />;
      })}
      {lit > 0 ? <Glow x={hx + 40} y={hy + 40} r={160} color={C.white} opacity={0.6 * lit} /> : null}
      {/* thumb */}
      <path d="M1230,1080 Q1200,900 1120,860 Q1080,850 1090,890 Q1130,960 1140,1080 Z" fill="#9A9AA0" />
    </g>
  );
};

// ---------------------------------------------------------------- a wall screen with a pull request (maintainer shot)
export const ReviewWall: React.FC<{pub: number; ok: number}> = ({pub, ok}) => {
  const f = useCurrentFrame();
  const X = 700;
  const Y = 170;
  const W = 520;
  const H = 330;
  return (
    <g>
      <Ground floor={FLOOR} />
      <Glow x={X + W / 2} y={Y + H / 2} r={700} ry={420} color={C.screen} opacity={0.2 + 0.01 * Math.sin(f / 5)} />
      <rect x={X - 12} y={Y - 12} width={W + 24} height={H + 24} rx={10} fill="#1E1E22" />
      <rect x={X} y={Y} width={W} height={H} fill="#0F0F12" />
      <text x={X + 26} y={Y + 46} fontFamily={LOOK.mono} fontWeight={700} fontSize={24} fill="#9A9AA0">
        PULL REQUEST #2214
      </text>
      {[0, 1, 2, 3, 4].map((i) => (
        <g key={i}>
          <text x={X + 26} y={Y + 96 + i * 34} fontFamily={LOOK.mono} fontWeight={700} fontSize={22} fill={i % 2 ? '#6A6A70' : '#B0B0B6'}>
            {i % 2 ? '-' : '+'}
          </text>
          <rect x={X + 52} y={Y + 80 + i * 34} width={[300, 220, 360, 180, 260][i]} height={12} fill={i % 2 ? '#4A4A50' : '#8A8A90'} />
        </g>
      ))}
      {ok > 0 ? (
        <g opacity={ok}>
          <rect x={X + 26} y={Y + H - 70} width={280} height={50} rx={8} fill="none" stroke={C.white} strokeWidth={3} />
          <text x={X + 166} y={Y + H - 34} textAnchor="middle" fontFamily={LOOK.font} fontWeight={700} fontSize={30} letterSpacing={4} fill={C.white}>
            ✓ REVIEWED
          </text>
        </g>
      ) : null}
      {pub > 0 ? (
        <g opacity={pub}>
          <rect x={X + W - 190} y={Y + 18} width={164} height={40} rx={20} fill="none" stroke="#9A9AA0" strokeWidth={2} />
          <text x={X + W - 108} y={Y + 46} textAnchor="middle" fontFamily={LOOK.font} fontWeight={700} fontSize={24} letterSpacing={3} fill="#D0D0D4">
            PUBLIC
          </text>
        </g>
      ) : null}
    </g>
  );
};

// ---------------------------------------------------------------- npm versions list
export const VROWS = (n: number) => SCR.y + 220 + n * 78;
const OLD = [
  ['1.121.0', '3 days ago', 'the team'],
  ['1.120.9', '6 days ago', 'the team'],
  ['1.120.8', '1 week ago', 'the team'],
  ['1.120.7', '2 weeks ago', 'the team'],
];
const NEW = [
  ['1.121.3', 'just now', '—  nobody'],
  ['1.121.2', 'just now', '—  nobody'],
];
export const VCOL = [SCR.x + 90, SCR.x + 480, SCR.x + 900];
export const VersionList: React.FC<{newRows: number; strike?: number; removed?: number}> = ({newRows, strike = 0, removed = 0}) => {
  const rows = [...NEW.map((r, i) => ({r, isNew: true, o: Math.max(0, Math.min(1, newRows * 2 - i))})), ...OLD.map((r) => ({r, isNew: false, o: 1}))];
  let y = 0;
  return (
    <Screen title="npmjs.com/package/@tanstack/react-router · versions">
      {['VERSION', 'PUBLISHED', 'WRITTEN BY'].map((h, i) => (
        <text key={h} x={VCOL[i]} y={SCR.y + 140} fontFamily={LOOK.font} fontWeight={700} fontSize={32} letterSpacing={4} fill="#7A7A80">
          {h}
        </text>
      ))}
      <line x1={SCR.x + 60} x2={SCR.x + SCR.w - 60} y1={SCR.y + 164} y2={SCR.y + 164} stroke="#34343A" strokeWidth={2} />
      {rows.map(({r, isNew, o}, k) => {
        const yy = SCR.y + 220 + y * 78;
        y += o;
        if (o <= 0) return null;
        return (
          <g key={k} opacity={o}>
            {r.map((c, i) => (
              <text key={i} x={VCOL[i]} y={yy + 12} fontFamily={LOOK.mono} fontWeight={700} fontSize={38} fill={isNew ? C.white : '#9A9AA0'} style={{whiteSpace: 'pre'}}>
                {c}
              </text>
            ))}
            {isNew && strike > 0 ? <line x1={VCOL[0] - 20} x2={VCOL[0] - 20 + (VCOL[2] + monoW('—  nobody', 38) + 40 - VCOL[0]) * strike} y1={yy} y2={yy} stroke={C.accent} strokeWidth={6} strokeLinecap="round" /> : null}
          </g>
        );
      })}
      <Stamp x={SCR.x + SCR.w - 150} y={SCR.y + 262} text="REMOVED" o={removed} size={46} rot={-8} />
    </Screen>
  );
};

// ---------------------------------------------------------------- approve + merge close-up
export const ApproveScreen: React.FC<{cursor: number; click: number}> = ({cursor, click}) => {
  const bx = SCR.x + 860;
  const by = SCR.y + 560;
  const cx = interpolate(cursor, [0, 1], [SCR.x + 500, bx + 230]);
  const cy = interpolate(cursor, [0, 1], [SCR.y + 300, by + 54]);
  const down = click > 0 && click < 0.4;
  return (
    <Screen title="github.com · tanstack/router · pull request #2214">
      <text x={SCR.x + 80} y={SCR.y + 150} fontFamily={LOOK.font} fontWeight={700} fontSize={50} fill={C.white} letterSpacing={2}>
        fix: router cache on hydration
      </text>
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <g key={i}>
          <text x={SCR.x + 80} y={SCR.y + 240 + i * 46} fontFamily={LOOK.mono} fontWeight={700} fontSize={30} fill={i % 3 === 1 ? '#6A6A70' : '#B0B0B6'}>
            {i % 3 === 1 ? '-' : '+'}
          </text>
          <rect x={SCR.x + 120} y={SCR.y + 220 + i * 46} width={[520, 380, 610, 300, 460, 240][i]} height={14} fill={i % 3 === 1 ? '#3A3A40' : '#7A7A80'} />
        </g>
      ))}
      <rect x={bx} y={by} width={460} height={100} rx={12} fill={click > 0 ? '#E6E6EA' : '#1E1E22'} stroke={C.white} strokeWidth={3} />
      <text x={bx + 230} y={by + 64} textAnchor="middle" fontFamily={LOOK.font} fontWeight={700} fontSize={40} letterSpacing={3} fill={click > 0 ? INK : C.white}>
        {click > 0.5 ? '✓ MERGED' : 'APPROVE + MERGE'}
      </text>
      {click > 0 ? <Glow x={bx + 230} y={by + 50} r={300} ry={120} color={C.white} opacity={0.3 * Math.min(1, click * 2)} /> : null}
      <path
        d={`M${cx},${cy} l0,48 l13,-12 l10,22 l9,-4 l-10,-22 l18,-2 Z`}
        fill={C.white}
        stroke="#111"
        strokeWidth={2}
        transform={`translate(${cx} ${cy}) scale(${down ? 0.9 : 1.3}) translate(${-cx} ${-cy})`}
      />
    </Screen>
  );
};

// ---------------------------------------------------------------- the robot's control plate
export const RobotPanel: React.FC<{a: number; b: number}> = ({a, b}) => {
  const f = useCurrentFrame();
  const read = (x: number, y: number, label: string, o: number) => (
    <g>
      <text x={x} y={y - 30} fontFamily={LOOK.font} fontWeight={700} fontSize={40} letterSpacing={6} fill="#B0B0B6">
        {label}
      </text>
      <rect x={x} y={y} width={560} height={230} rx={12} fill="#0C0C0E" stroke="#55555A" strokeWidth={3} />
      <text x={x + 280} y={y + 186} textAnchor="middle" fontFamily={LOOK.mono} fontWeight={700} fontSize={180} fill={o > 0 ? C.white : '#2A2A2E'}>
        {o > 0 ? '0' : Math.floor(f / 3) % 2 ? '8' : '-'}
      </text>
      {o > 0 ? <Glow x={x + 280} y={y + 120} r={260} ry={130} color={C.white} opacity={0.18 * o} /> : null}
    </g>
  );
  return (
    <g>
      <Backdrop dark />
      <Glow x={960} y={200} r={1000} color={C.lamp} opacity={0.18} />
      <rect x={220} y={200} width={1480} height={720} rx={30} fill="#46464C" stroke="#6E6E74" strokeWidth={4} />
      {[[260, 240], [1660, 240], [260, 880], [1660, 880]].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={12} fill="#2E2E33" />
      ))}
      <text x={960} y={300} textAnchor="middle" fontFamily={LOOK.mono} fontWeight={700} fontSize={34} letterSpacing={10} fill="#9A9AA0">
        RELEASE BOT · STATUS
      </text>
      {read(320, 470, 'PASSWORDS STORED', a)}
      {read(1040, 470, 'HUMANS IN THE LOOP', b)}
      <rect x={320} y={790} width={1280} height={10} fill="#2E2E33" />
    </g>
  );
};

// ---------------------------------------------------------------- side-view desk (night)
export const DeskSet: React.FC<{heroX: number; cold?: boolean; screen?: 'code' | 'spike'; spike?: number; lamp?: boolean; window?: boolean; flipGraph?: boolean}> = ({
  heroX,
  cold = false,
  screen = 'code',
  spike = 0,
  lamp = true,
  window = true,
  flipGraph = false,
}) => {
  const t = useCurrentFrame();
  const dx = heroX + 104;
  const deskY = FLOOR - 150;
  const mx = dx + 210;
  const my = deskY - 250;
  const MW = 300;
  const MH = 190;
  return (
    <g>
      <Ground floor={FLOOR} />
      {window ? (
        cold ? (
          Array.from({length: 7}, (_, i) => <rect key={i} x={heroX - 520} y={240 + i * 34} width={300} height={10} fill={C.street} opacity={0.08} />)
        ) : (
          <g>
            <rect x={heroX - 560} y={230} width={240} height={280} fill="#0B0B0D" stroke="#26262A" strokeWidth={6} />
            <line x1={heroX - 440} x2={heroX - 440} y1={230} y2={510} stroke="#26262A" strokeWidth={6} />
            <Glow x={heroX - 470} y={320} r={200} color={C.moon} opacity={0.2} />
            <circle cx={heroX - 480} cy={310} r={24} fill={C.moon} opacity={0.85} />
          </g>
        )
      ) : null}
      {/* chair */}
      <WRect x={heroX - 60} y={FLOOR - 104} w={120} h={14} fill="#55555A" seed={30} />
      <WLine pts={[[heroX - 56, FLOOR - 104], [heroX - 64, FLOOR - 280]]} sw={7} seed={31} />
      <WLine pts={[[heroX, FLOOR - 90], [heroX, FLOOR - 20]]} sw={6} seed={32} />
      <WLine pts={[[heroX - 50, FLOOR - 4], [heroX + 50, FLOOR - 4]]} sw={6} seed={33} />
      {/* desk */}
      <WRect x={dx} y={deskY} w={600} h={18} fill="#5A5A60" seed={34} />
      <WLine pts={[[dx + 20, deskY + 18], [dx + 20, FLOOR]]} sw={6} seed={35} />
      <WLine pts={[[dx + 580, deskY + 18], [dx + 580, FLOOR]]} sw={6} seed={36} />
      {/* monitor, turned three-quarters toward us */}
      <rect x={mx + MW / 2 - 8} y={my + MH} width={16} height={deskY - my - MH} fill="#3A3A40" />
      <rect x={mx + MW / 2 - 60} y={deskY - 8} width={120} height={8} fill="#3A3A40" />
      <Glow x={mx + MW / 2} y={my + MH / 2} r={420} color={C.screen} opacity={(cold ? 0.4 : 0.3) * (0.96 + 0.04 * Math.sin(t * 0.3))} />
      <rect x={mx - 10} y={my - 10} width={MW + 20} height={MH + 20} rx={8} fill="#1E1E22" />
      <rect x={mx} y={my} width={MW} height={MH} fill="#0F0F12" />
      {screen === 'code'
        ? [0, 1, 2, 3, 4, 5].map((i) => <rect key={i} x={mx + 20 + (i % 3) * 14} y={my + 22 + i * 26} width={[180, 120, 210, 90, 160, 140][i]} height={9} fill="#7A7A80" opacity={0.8} />)
        : (
          <g>
            <line x1={mx + 16} x2={mx + MW - 16} y1={my + MH - 24} y2={my + MH - 24} stroke="#4A4A50" strokeWidth={2} />
            <path
              d={Array.from({length: 27}, (_, i) => {
                const xx = flipGraph ? mx + MW - 16 - i * 10.4 : mx + 16 + i * 10.4;
                const base = 8 + 6 * Math.abs(Math.sin(i * 1.7));
                const sp = i > 18 ? spike * (i > 21 ? 120 : 40 + (i - 18) * 25) : 0;
                return `${i ? 'L' : 'M'}${xx.toFixed(1)},${(my + MH - 24 - base - sp).toFixed(1)}`;
              }).join(' ')}
              stroke={spike > 0 ? C.accent : '#8A8A90'}
              strokeWidth={4}
              fill="none"
              strokeLinejoin="round"
            />
            {spike > 0 ? <Glow x={flipGraph ? mx + 50 : mx + MW - 50} y={my + 50} r={120} color={C.accent} opacity={0.5 * spike} /> : null}
          </g>
        )}
      {/* keyboard */}
      <rect x={dx + 60} y={deskY - 10} width={150} height={10} rx={3} fill="#6A6A70" />
      {/* mug */}
      <rect x={dx + 460} y={deskY - 46} width={34} height={46} rx={4} fill="#4A4A50" />
      {lamp ? (
        <g>
          <WRect x={dx + 520} y={deskY - 8} w={60} h={8} fill="#2A2A32" seed={25} />
          <WLine pts={[[dx + 550, deskY - 8], [dx + 520, deskY - 150], [dx + 470, deskY - 200]]} sw={5} seed={26} />
          <path d={`M${dx + 430},${deskY - 230} L${dx + 490},${deskY - 214} L${dx + 476},${deskY - 176} L${dx + 416},${deskY - 192} Z`} fill="#2A2A32" />
          <Cone x={dx + 440} y={deskY - 186} topW={60} bottomW={380} h={186} color={C.lamp} opacity={0.3} />
          <Glow x={dx + 445} y={deskY - 184} r={260} color={C.lamp} opacity={0.8} />
          <Glow x={dx + 400} y={deskY} r={300} ry={44} color={C.lamp} opacity={0.45} />
        </g>
      ) : null}
    </g>
  );
};

// ---------------------------------------------------------------- the robot's instructions (workflow file)
export const WF_STEPS = ['1  check out the code', '2  restore the build cache', '3  build', '4  run the tests', '5  publish to npm'];
export const WF_BAD = '2b run ./cache/setup.js';
export const WF_FIX = '2b wait for a human to approve';
export const WF = {x: 520, y: 170, size: 44, gap: 82, line0: 170 + 230};
export const Workflow: React.FC<{ins: number; strike?: number; fix?: number}> = ({ins, strike = 0, fix = 0}) => {
  return (
    <Sheet x={WF.x - 80} y={WF.y} w={1080} h={790} tilt={0} header="RELEASE.YML · THE ROBOT'S INSTRUCTIONS" title="ON EVERY MERGE, DO:">
      {WF_STEPS.map((s, i) => {
        const shift = i >= 2 ? (ins + Math.min(1, fix * 3)) * WF.gap : 0;
        return (
          <text key={i} x={WF.x} y={WF.line0 + i * WF.gap + shift} fontFamily={LOOK.mono} fontWeight={700} fontSize={WF.size} fill="#2A2A2E" style={{whiteSpace: 'pre'}}>
            {s}
          </text>
        );
      })}
      {ins > 0 ? (
        <g opacity={Math.min(1, ins * 1.5)}>
          <text x={WF.x + (1 - ins) * -40} y={WF.line0 + 2 * WF.gap} fontFamily={LOOK.mono} fontWeight={700} fontSize={WF.size} fill={fix > 0 ? '#7A2020' : C.accent} style={{whiteSpace: 'pre'}}>
            {WF_BAD}
          </text>
          {strike > 0 ? <line x1={WF.x - 10} x2={WF.x - 10 + (monoW(WF_BAD, WF.size) + 20) * strike} y1={WF.line0 + 2 * WF.gap - 15} y2={WF.line0 + 2 * WF.gap - 15} stroke={C.accent} strokeWidth={7} strokeLinecap="round" /> : null}
        </g>
      ) : null}
      {fix > 0 ? (
        <text x={WF.x} y={WF.line0 + 3 * WF.gap} fontFamily={LOOK.mono} fontWeight={700} fontSize={WF.size} fill={INK} style={{whiteSpace: 'pre'}}>
          {WF_FIX.slice(0, Math.floor(Math.max(0, fix * 1.4 - 0.3) * WF_FIX.length))}
        </text>
      ) : null}
    </Sheet>
  );
};

// ---------------------------------------------------------------- a package's public card ("verified")
export const PackageCard: React.FC<{checks: number[]}> = ({checks}) => {
  const rows: [string, string][] = [
    ['PUBLISHER', 'tanstack'],
    ['BUILT BY', 'the official workflow'],
    ['SIGNATURE', 'valid'],
  ];
  return (
    <Screen title="npmjs.com/package/@tanstack/react-router">
      <text x={SCR.x + 90} y={SCR.y + 160} fontFamily={LOOK.mono} fontWeight={700} fontSize={56} fill={C.white}>
        @tanstack/react-router
      </text>
      <text x={SCR.x + 90} y={SCR.y + 224} fontFamily={LOOK.mono} fontWeight={700} fontSize={36} fill="#8A8A90">
        1.121.3 · published just now
      </text>
      {rows.map(([k, v], i) => {
        const o = checks[i] ?? 0;
        const y = SCR.y + 340 + i * 120;
        return (
          <g key={k} opacity={0.25 + 0.75 * o}>
            <text x={SCR.x + 90} y={y} fontFamily={LOOK.font} fontWeight={700} fontSize={40} letterSpacing={4} fill="#9A9AA0">
              {k}
            </text>
            <text x={SCR.x + 480} y={y} fontFamily={LOOK.mono} fontWeight={700} fontSize={44} fill={C.white}>
              {v}
            </text>
            <g opacity={o}>
              <circle cx={SCR.x + 1210} cy={y - 14} r={34} fill="none" stroke={C.white} strokeWidth={4} />
              <path d={`M${SCR.x + 1192},${y - 14} l12,13 l22,-26`} stroke={C.white} strokeWidth={6} fill="none" strokeLinecap="round" />
            </g>
          </g>
        );
      })}
    </Screen>
  );
};

// ---------------------------------------------------------------- the crate, opened (cutaway)
export const FILES = ['index.js', 'router.js', 'package.json', 'README.md', 'types.d.ts'];
export const BAD_FILE: Pt = [1440, 760];
export const CrateOpen: React.FC<{bad: number}> = ({bad}) => {
  const f = useCurrentFrame();
  const file = (x: number, y: number, name: string, red = false) => (
    <g key={name}>
      <path d={`M${x - 46},${y - 62} L${x + 26},${y - 62} L${x + 46},${y - 42} L${x + 46},${y + 62} L${x - 46},${y + 62} Z`} fill={red ? '#2A1416' : PAPER} stroke={red ? C.accent : '#7A7A80'} strokeWidth={red ? 4 : 2} />
      {[0, 1, 2].map((i) => (
        <rect key={i} x={x - 30} y={y - 30 + i * 18} width={i === 2 ? 34 : 56} height={6} fill={red ? C.accent : '#7A7A80'} opacity={red ? 0.8 : 1} />
      ))}
      <text x={x} y={y + 102} textAnchor="middle" fontFamily={LOOK.mono} fontWeight={700} fontSize={28} fill={red ? C.accent : '#B0B0B6'}>
        {name}
      </text>
    </g>
  );
  return (
    <g>
      <Backdrop dark />
      <Glow x={960} y={160} r={1000} ry={520} color={C.lamp} opacity={0.3} />
      {/* back + sides of the crate, front cut away */}
      <rect x={340} y={330} width={1240} height={600} fill="#3A3A40" stroke="#26262A" strokeWidth={4} />
      <rect x={340} y={330} width={1240} height={60} fill="#4A4A50" />
      <path d="M340,330 L240,230 L1480,230 L1580,330 Z" fill="#55555A" stroke="#26262A" strokeWidth={4} />
      <path d="M340,330 L190,410 M1580,330 L1730,410" stroke="#55555A" strokeWidth={26} strokeLinecap="round" />
      <text x={960} y={290} textAnchor="middle" fontFamily={LOOK.font} fontWeight={700} fontSize={40} letterSpacing={6} fill="#1E1E22">
        @tanstack/react-router · 1.121.3
      </text>
      {FILES.map((n, i) => file(470 + i * 180, 560 + (i % 2) * 40, n))}
      {bad > 0 ? (
        <g opacity={bad}>
          <Glow x={BAD_FILE[0]} y={BAD_FILE[1] - 20} r={200} color={C.accent} opacity={0.35 * (0.85 + 0.15 * Math.sin(f / 6))} />
          {file(BAD_FILE[0], BAD_FILE[1] - 40, 'setup.js', true)}
        </g>
      ) : null}
      <rect x={340} y={900} width={1240} height={30} fill="#2E2E33" />
    </g>
  );
};

// ---------------------------------------------------------------- a terminal: lines typed on at given frames
export type TermLine = {text: string; at: number; red?: boolean; dim?: boolean; cps?: number};
export const TERM_X = SCR.x + 90;
export const termY = (i: number) => SCR.y + 150 + i * 70;
export const Terminal: React.FC<{lines: TermLine[]; viewer?: 'dev' | null; title?: string}> = ({lines, viewer = 'dev', title = 'terminal · ~/my-app'}) => {
  const f = useCurrentFrame();
  const shown = lines.filter((l) => f >= l.at);
  const last = shown[shown.length - 1];
  const lastLen = last ? typed(last.text, f, last.at, last.cps ?? 1.8).length : 0;
  return (
    <Screen title={title} viewer={viewer}>
      {lines.map((l, i) => (
        <text key={i} x={TERM_X} y={termY(i)} fontFamily={LOOK.mono} fontWeight={700} fontSize={40} fill={l.red ? C.accent : l.dim ? '#7A7A80' : '#D6D6DA'} style={{whiteSpace: 'pre'}}>
          {typed(l.text, f, l.at, l.cps ?? 1.8)}
        </text>
      ))}
      <rect x={TERM_X + monoW(last ? last.text.slice(0, lastLen) : '', 40) + 6} y={termY(Math.max(0, shown.length - 1)) - 32} width={22} height={40} fill={C.white} opacity={Math.floor(f / 15) % 2 ? 0.8 : 0} />
    </Screen>
  );
};

// ---------------------------------------------------------------- a laptop's files, scanned for secrets
export const TREE_ITEMS: {name: string; secret?: number}[] = [
  {name: '~/projects/shop-app/'},
  {name: '  src/'},
  {name: '  .env', secret: 2},
  {name: '~/.aws/credentials', secret: 0},
  {name: '~/.npmrc', secret: 1},
  {name: '~/.ssh/id_ed25519'},
  {name: '~/notes/passwords.txt', secret: 2},
  {name: '~/Downloads/'},
];
export const treeY = (i: number) => SCR.y + 140 + i * 74;
export const SECRET_TAGS = ['CLOUD KEY', 'ACCESS TOKEN', 'PASSWORD'];
export const SecretScan: React.FC<{scan: number; found: number[]}> = ({scan, found}) => {
  const n = TREE_ITEMS.length;
  const sy = treeY(0) + scan * (treeY(n - 1) - treeY(0));
  const count = TREE_ITEMS.filter((it) => it.secret !== undefined && (found[it.secret] ?? 0) > 0 && sy >= treeY(TREE_ITEMS.indexOf(it)) - 30).length;
  return (
    <Screen title="a developer's laptop · files">
      {scan > 0 && scan < 1.02 ? <rect x={SCR.x + 40} y={sy - 50} width={SCR.w - 80} height={66} fill={C.accent} opacity={0.12} /> : null}
      {TREE_ITEMS.map((it, i) => {
        const y = treeY(i);
        const hit = it.secret !== undefined && (found[it.secret] ?? 0) > 0 && sy >= y - 30;
        return (
          <g key={i}>
            <text x={SCR.x + 90} y={y} fontFamily={LOOK.mono} fontWeight={700} fontSize={40} fill={hit ? C.white : '#8A8A90'} style={{whiteSpace: 'pre'}}>
              {it.name}
            </text>
            {hit ? (
              <g>
                <text x={SCR.x + 900} y={y} fontFamily={LOOK.font} fontWeight={700} fontSize={36} letterSpacing={4} fill={C.accent}>
                  {SECRET_TAGS[it.secret ?? 0]}
                </text>
                <KeyGlyph x={SCR.x + 846} y={y - 14} s={0.9} />
              </g>
            ) : null}
          </g>
        );
      })}
      <text x={SCR.x + SCR.w - 70} y={SCR.y + SCR.h - 40} textAnchor="end" fontFamily={LOOK.display} fontSize={52} letterSpacing={3} fill={count > 0 ? C.accent : '#3A3A40'}>
        {`SECRETS FOUND: ${count}`}
      </text>
    </Screen>
  );
};

// ---------------------------------------------------------------- laptop -> attackers' server
export const Laptop: React.FC<{x: number; y: number; s?: number; red?: number}> = ({x, y, s = 1, red = 0}) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <Glow x={0} y={-90} r={220} color={C.screen} opacity={0.3} />
    <path d="M-150,0 L150,0 L170,20 L-170,20 Z" fill="#55555A" />
    <rect x={-130} y={-190} width={260} height={180} rx={10} fill="#2A2A2E" stroke="#6A6A70" strokeWidth={3} />
    <rect x={-116} y={-176} width={232} height={150} fill="#0F0F12" />
    {[0, 1, 2, 3].map((i) => (
      <rect key={i} x={-100} y={-160 + i * 30} width={[150, 100, 170, 80][i]} height={10} fill={i === 3 && red > 0 ? C.accent : '#7A7A80'} opacity={0.8} />
    ))}
  </g>
);
export const ServerBox: React.FC<{x: number; y: number; s?: number; glow?: number}> = ({x, y, s = 1, glow = 0}) => {
  const f = useCurrentFrame();
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {glow > 0 ? <Glow x={0} y={-150} r={260} color={C.accent} opacity={0.3 * glow} /> : null}
      <rect x={-110} y={-320} width={220} height={320} rx={8} fill="#1E1E22" stroke="#4A4A50" strokeWidth={3} />
      {[0, 1, 2, 3, 4].map((i) => (
        <g key={i}>
          <rect x={-90} y={-300 + i * 60} width={180} height={44} fill="#2A2A2E" />
          <circle cx={66} cy={-278 + i * 60} r={6} fill={glow > 0 && (Math.floor(f / 4) + i) % 3 === 0 ? C.accent : '#3A3A40'} />
        </g>
      ))}
    </g>
  );
};

// a small red key glyph
export const KeyGlyph: React.FC<{x: number; y: number; s?: number; o?: number}> = ({x, y, s = 1, o = 1}) => (
  <g transform={`translate(${x} ${y}) scale(${s})`} opacity={o}>
    <circle cx={-14} cy={0} r={12} fill="none" stroke={C.accent} strokeWidth={5} />
    <path d="M-2,0 L26,0 M18,0 L18,10 M10,0 L10,8" stroke={C.accent} strokeWidth={5} strokeLinecap="round" />
  </g>
);

// ---------------------------------------------------------------- spread: one key opens the next project
export const NET_NODES: {p: Pt; lvl: number; from: number}[] = (() => {
  const out: {p: Pt; lvl: number; from: number}[] = [{p: [960, 560], lvl: 0, from: -1}];
  const ring = (n: number, r: number, lvl: number, a0: number, parent: (i: number) => number) => {
    for (let i = 0; i < n; i++) {
      const a = a0 + (i / n) * Math.PI * 2;
      out.push({p: [960 + Math.cos(a) * r * 1.5, 560 + Math.sin(a) * r * 0.82], lvl, from: parent(i)});
    }
  };
  ring(5, 230, 1, -1.2, () => 0);
  ring(10, 420, 2, -1.3, (i) => 1 + Math.floor(i / 2));
  return out;
})();
export const Spread: React.FC<{g: number}> = ({g}) => {
  const f = useCurrentFrame();
  return (
    <g>
      <Backdrop dark />
      <Glow x={960} y={560} r={900} ry={500} color={C.accent} opacity={0.06 * g} />
      {NET_NODES.map((n, i) => {
        if (n.from < 0) return null;
        const k = Math.max(0, Math.min(1, g * 2.2 - (n.lvl - 1) * 1.1 - (i % 5) * 0.05));
        const a = NET_NODES[n.from].p;
        const b = n.p;
        return (
          <g key={'e' + i}>
            <line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke="#34343A" strokeWidth={3} />
            {k > 0.02 ? <line x1={a[0]} y1={a[1]} x2={a[0] + (b[0] - a[0]) * k} y2={a[1] + (b[1] - a[1]) * k} stroke={C.accent} strokeWidth={4} strokeDasharray="12 8" strokeDashoffset={-f} /> : null}
            {k > 0.02 && k < 1 ? <KeyGlyph x={a[0] + (b[0] - a[0]) * k} y={a[1] + (b[1] - a[1]) * k} s={0.9} /> : null}
          </g>
        );
      })}
      {NET_NODES.map((n, i) => {
        const k = n.lvl === 0 ? 1 : Math.max(0, Math.min(1, g * 2.2 - (n.lvl - 1) * 1.1 - (i % 5) * 0.05));
        const hot = k >= 1;
        const s = n.lvl === 0 ? 1.25 : n.lvl === 1 ? 0.9 : 0.7;
        return (
          <g key={'n' + i} transform={`translate(${n.p[0]} ${n.p[1]}) scale(${s})`}>
            <rect x={-44} y={-36} width={88} height={72} fill={hot ? '#2A1416' : '#2E2E33'} stroke={hot ? C.accent : '#55555A'} strokeWidth={4} />
            <rect x={-10} y={-36} width={20} height={30} fill={hot ? C.accent : '#4A4A50'} opacity={0.7} />
          </g>
        );
      })}
      <text x={960} y={560 + 92} textAnchor="middle" fontFamily={LOOK.font} fontWeight={700} fontSize={28} letterSpacing={4} fill={C.white}>
        FIRST VICTIM
      </text>
    </g>
  );
};

// ---------------------------------------------------------------- the postmortem board
export const PM_PAGES: {x: number; y: number; title: string}[] = [
  {x: 900, y: 260, title: '1 · A PULL REQUEST'},
  {x: 1290, y: 300, title: '2 · A POISONED CACHE'},
  {x: 940, y: 560, title: '3 · THE BUILD RAN IT'},
  {x: 1330, y: 590, title: '4 · PUBLISHED AS US'},
];
export const PostmortemBoard: React.FC<{pins: number[]}> = ({pins}) => (
  <g>
    <Ground floor={FLOOR} />
    <Glow x={1200} y={300} r={900} ry={500} color={C.lamp} opacity={0.3} />
    <rect x={760} y={150} width={1000} height={640} fill="#2A2A2E" stroke="#3A3A40" strokeWidth={6} />
    <text x={1260} y={215} textAnchor="middle" fontFamily={LOOK.display} fontSize={48} letterSpacing={12} fill="#D6D6DA">
      POSTMORTEM
    </text>
    {PM_PAGES.slice(1).map((p, i) => {
      const a = PM_PAGES[i];
      const o = Math.min(pins[i] ?? 0, pins[i + 1] ?? 0);
      return o > 0.02 ? (
        <line key={'s' + i} x1={a.x + 150} y1={a.y + 10} x2={a.x + 150 + (p.x - a.x) * o} y2={a.y + 10 + (p.y - a.y) * o} stroke={C.accent} strokeWidth={4} />
      ) : null;
    })}
    {PM_PAGES.map((p, i) => {
      const o = pins[i] ?? 0;
      return (
        <g key={i} opacity={o} transform={`rotate(${[-2, 1.5, 1, -1.5][i]} ${p.x + 140} ${p.y + 100}) translate(0 ${(1 - o) * -20})`}>
          <rect x={p.x} y={p.y} width={300} height={200} fill={PAPER} />
          <text x={p.x + 20} y={p.y + 44} fontFamily={LOOK.font} fontWeight={700} fontSize={26} fill={INK} letterSpacing={1}>
            {p.title}
          </text>
          {[0, 1, 2, 3].map((k) => (
            <rect key={k} x={p.x + 20} y={p.y + 70 + k * 28} width={[240, 200, 250, 150][k]} height={8} fill="#7A7A80" />
          ))}
          <circle cx={p.x + 150} cy={p.y + 10} r={9} fill="#D6D6DA" />
        </g>
      );
    })}
  </g>
);

// ---------------------------------------------------------------- a forum post, voted up
export const ForumPost: React.FC<{votes: number; comments: number}> = ({votes, comments}) => {
  const C1 = ['we use the exact same setup. checking ours now.', 'thank you for writing this up.', 'our release workflow does this too.'];
  return (
    <Screen title="a developer forum · front page">
      <path d={`M${SCR.x + 150},${SCR.y + 140} l46,56 l-28,0 l0,46 l-36,0 l0,-46 l-28,0 Z`} fill={C.white} />
      <text x={SCR.x + 150} y={SCR.y + 320} textAnchor="middle" fontFamily={LOOK.display} fontSize={64} fill={C.white}>
        {Math.round(votes).toLocaleString('en-US')}
      </text>
      <text x={SCR.x + 150} y={SCR.y + 362} textAnchor="middle" fontFamily={LOOK.font} fontWeight={700} fontSize={26} letterSpacing={4} fill="#8A8A90">
        VOTES
      </text>
      <text x={SCR.x + 300} y={SCR.y + 180} fontFamily={LOOK.font} fontWeight={700} fontSize={50} fill={C.white}>
        Postmortem: how our release pipeline
      </text>
      <text x={SCR.x + 300} y={SCR.y + 244} fontFamily={LOOK.font} fontWeight={700} fontSize={50} fill={C.white}>
        was turned against us
      </text>
      <text x={SCR.x + 300} y={SCR.y + 300} fontFamily={LOOK.mono} fontWeight={700} fontSize={28} fill="#8A8A90">
        tanstack.com · posted by the team
      </text>
      {C1.map((c, i) => (
        <g key={i} opacity={Math.max(0, Math.min(1, comments * 3 - i))}>
          <rect x={SCR.x + 300} y={SCR.y + 380 + i * 110} width={6} height={70} fill="#4A4A50" />
          <text x={SCR.x + 330} y={SCR.y + 428 + i * 110} fontFamily={LOOK.mono} fontWeight={700} fontSize={32} fill="#B0B0B6">
            {c}
          </text>
        </g>
      ))}
    </Screen>
  );
};

// ---------------------------------------------------------------- many identical pipelines
export const MiniPipe: React.FC<{x: number; y: number; name: string; red?: number}> = ({x, y, name}) => (
  <g>
    <rect x={x - 140} y={y} width={280} height={14} rx={7} fill="#3A3A40" />
    <rect x={x - 6} y={y - 170} width={12} height={40} fill="#2E2E33" />
    <rect x={x - 50} y={y - 140} width={100} height={64} rx={12} fill="#46464C" />
    <circle cx={x} cy={y - 110} r={11} fill="#F4F4F6" />
    <Glow x={x} y={y - 110} r={50} color={C.white} opacity={0.4} />
    <rect x={x - 4} y={y - 76} width={8} height={40} fill="#8A8A90" />
    <rect x={x + 60} y={y - 44} width={50} height={44} fill="#5E5E64" />
    <text x={x} y={y + 50} textAnchor="middle" fontFamily={LOOK.mono} fontWeight={700} fontSize={22} fill="#8A8A90">
      {name}
    </text>
  </g>
);
export const GRID_NAMES = ['shop', 'bank', 'blog', 'game', 'school', 'maps', 'chat', 'music', 'news', 'health', 'travel', 'photos', 'docs', 'jobs', 'tickets'];
export const gridXY = (i: number): Pt => [260 + (i % 5) * 350, 330 + Math.floor(i / 5) * 260];
export const RobotGrid: React.FC = () => (
  <g>
    <Backdrop dark />
    <Glow x={960} y={540} r={1100} ry={600} color={C.white} opacity={0.05} />
    {GRID_NAMES.map((n, i) => {
      const [x, y] = gridXY(i);
      return <MiniPipe key={n} x={x} y={y} name={n} />;
    })}
  </g>
);

// ---------------------------------------------------------------- the security advisory
export const ADV = {x: 380, y: 150, w: 1160, h: 790};
export const ADV_ACTION = 'ROTATE EVERY KEY. CHANGE EVERY PASSWORD.';
export const advActionY = ADV.y + 650;
export const Advisory: React.FC<{win: number; act: number}> = ({win, act}) => {
  const x0 = ADV.x + 90;
  const x1 = ADV.x + ADV.w - 90;
  const ty = ADV.y + 400;
  const wa = x0 + (x1 - x0) * 0.42;
  const wb = x0 + (x1 - x0) * 0.62;
  return (
    <Sheet x={ADV.x} y={ADV.y} w={ADV.w} h={ADV.h} tilt={0} header="GITHUB SECURITY ADVISORY · CRITICAL" title="MALICIOUS VERSIONS OF @TANSTACK">
      <text x={x0} y={ADV.y + 230} fontFamily={LOOK.mono} fontWeight={700} fontSize={32} fill="#2A2A2E">
        If you installed during this window:
      </text>
      <line x1={x0} x2={x1} y1={ty} y2={ty} stroke="#4A4A50" strokeWidth={4} />
      {[0, 1, 2, 3, 4, 5, 6].map((i) => (
        <line key={i} x1={x0 + ((x1 - x0) * i) / 6} x2={x0 + ((x1 - x0) * i) / 6} y1={ty - 12} y2={ty + 12} stroke="#4A4A50" strokeWidth={3} />
      ))}
      {win > 0 ? (
        <g>
          <rect x={wa} y={ty - 70} width={(wb - wa) * win} height={140} fill={C.accent} opacity={0.28} />
          <rect x={wa} y={ty - 70} width={(wb - wa) * win} height={140} fill="none" stroke={C.accent} strokeWidth={4} />
          <text x={(wa + wb) / 2} y={ty + 116} textAnchor="middle" fontFamily={LOOK.font} fontWeight={700} fontSize={30} letterSpacing={3} fill="#7A2020" opacity={win}>
            BAD VERSIONS LIVE
          </text>
        </g>
      ) : null}
      <text x={x0} y={ty + 40} fontFamily={LOOK.mono} fontWeight={700} fontSize={24} fill="#6A6A70">
        days before
      </text>
      <text x={x1} y={ty + 40} textAnchor="end" fontFamily={LOOK.mono} fontWeight={700} fontSize={24} fill="#6A6A70">
        after
      </text>
      <text x={x0} y={advActionY} fontFamily={LOOK.mono} fontWeight={700} fontSize={40} fill={INK} opacity={act}>
        {ADV_ACTION}
      </text>
    </Sheet>
  );
};

// ---------------------------------------------------------------- the token list, revoked
export const TokenList: React.FC<{rev: number}> = ({rev}) => {
  const toks = ['npm publish token', 'github release key', 'cache write key', 'cloud deploy key'];
  return (
    <Screen title="tanstack · secrets and tokens">
      {toks.map((t, i) => {
        const o = Math.max(0, Math.min(1, rev * 4 - i));
        const y = SCR.y + 170 + i * 130;
        return (
          <g key={t}>
            <text x={SCR.x + 100} y={y} fontFamily={LOOK.mono} fontWeight={700} fontSize={44} fill={o > 0 ? '#6A6A70' : C.white}>
              {t}
            </text>
            <text x={SCR.x + 100} y={y + 42} fontFamily={LOOK.mono} fontWeight={700} fontSize={26} fill="#55555A">
              {'••••••••••••••••••••'}
            </text>
            <Stamp x={SCR.x + 1080} y={y - 4} text="REVOKED" o={o} size={46} rot={-6} color={C.white} />
          </g>
        );
      })}
    </Screen>
  );
};
