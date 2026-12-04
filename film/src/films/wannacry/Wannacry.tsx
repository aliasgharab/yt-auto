import React from 'react';
import {AbsoluteFill, Easing, interpolate, random, Sequence, useCurrentFrame} from 'remotion';
import {applyLook, C, FLOOR, LOOK} from '../../theme';
import {LOOKS} from '../../looks';
import {LookFx} from '../../components/LookFx';
import {Hero} from '../../components/Hero';
import {Cam, Letterbox, Narrator, Stage} from '../../components/Hud';
import {Backdrop, Glow, Marker} from '../../components/Primitives';
import {TitleCard} from '../../components/TitleCard';
import {Pt} from '../../components/lib';
import voice from '../../../public/voice/wannacry.json';
import {WannacrySound} from './Sound';
import {
  Airport,
  Ambulance,
  Bedroom,
  Calendar,
  calCell,
  Desk,
  Doc,
  Folder,
  Phone,
  DOMAIN,
  DOMAIN_SHORT,
  FileList,
  geo,
  Hospital,
  INK,
  MapLabel,
  Monitor,
  monoW,
  OverShoulder,
  PCIcon,
  RANSOM_PRICE,
  RANSOM_TIMER,
  RansomWindow,
  Receipt,
  RECEIPT,
  RECEIPT_TOTAL_Y,
  ServerBox,
  Suitcase,
  TheatreBoard,
  Ward,
  WorldMap,
} from './props';

// ---------------------------------------------------------------- timing (all from the narration)
export const VOICE_AT = 20;
export const lineAt = (n: number) => voice.lines[n - 1].startFrame + VOICE_AT;
export const lineEnd = (n: number) => voice.lines[n - 1].endFrame + VOICE_AT;
export const TITLE_AT = Math.round(voice.duration * 30) + VOICE_AT + 20;
export const WANNACRY_DURATION = TITLE_AT + 360;

const EASE = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic)} as const;
const CL = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

type SP = {s: number; d: number};
const at = (n: number, s: number) => lineAt(n) - s;

// cast codes: Hutchins = the light "Hero" clay with headphones, warm lamp, his bedroom;
// hospital staff = mid clay under cold ceiling light; officers = dark clay with caps.
const STAFF = {fill: '#9A9AA0', backFill: '#6E6E74'};
const OFFICER = {fill: '#6E6E74', backFill: '#525258'};
const HX = 760;

// ---------------------------------------------------------------- small shared pieces
const NameTag: React.FC<{x: number; y: number; text: string; from?: number; flip?: boolean; size?: number}> = ({x, y, text, from = 0, flip = false, size = 38}) => {
  const f = useCurrentFrame();
  const o = interpolate(f, [from, from + 12], [0, 1], CL);
  const k = flip ? -1 : 1;
  return (
    <g opacity={o}>
      <path d={`M${x},${y} L${x + 60 * k},${y - 60} L${x + 100 * k},${y - 60}`} stroke={C.white} strokeWidth={2.5} fill="none" />
      <circle cx={x} cy={y} r={5} fill={C.white} />
      <text x={x + 110 * k} y={y - 50} textAnchor={flip ? 'end' : 'start'} fontFamily={LOOK.font} fontWeight={700} fontSize={size} fill={C.white} letterSpacing={3}>
        {text}
      </text>
    </g>
  );
};

const chapter = (part: string, title: string): React.FC<SP> => {
  const Chapter: React.FC<SP> = ({d}) => {
    const f = useCurrentFrame();
    const o = interpolate(f, [0, 6, d - 6, d], [0, 1, 1, 0], CL);
    return (
      <AbsoluteFill style={{background: C.bgDark, alignItems: 'center', justifyContent: 'center'}}>
        <div style={{opacity: o, textAlign: 'center', translate: `0px ${(1 - o) * 6}px`}}>
          <div style={{fontFamily: LOOK.font, fontWeight: 700, fontSize: 40, color: C.accent, letterSpacing: 10}}>{part}</div>
          <div style={{fontFamily: LOOK.display, fontSize: 120, color: C.white, letterSpacing: 4, marginTop: 10}}>{title}</div>
        </div>
      </AbsoluteFill>
    );
  };
  return Chapter;
};

const typed = (text: string, f: number, from: number, cps = 2.2) => text.slice(0, Math.max(0, Math.floor((f - from) * cps)));
const fmt = (n: number) => Math.round(n).toLocaleString('en-US');

const Cursor: React.FC<{p: Pt; down?: boolean}> = ({p, down}) => (
  <g transform={`translate(${p[0]} ${p[1]}) scale(${down ? 0.9 : 1})`}>
    <path d="M0,0 L0,44 L12,33 L21,52 L29,48 L20,30 L35,30 Z" fill="#F2F2F2" stroke="#111" strokeWidth={3} strokeLinejoin="round" />
  </g>
);

// ---------------------------------------------------------------- cold open
// The map at night: red dots appear, one country after another.
const WorldOpen: React.FC<SP> = ({d}) => {
  const f = useCurrentFrame();
  return (
    <Cam dur={d} push={[1.08, 1.16]} focus={[1000, 360]}>
      <Stage>
        <WorldMap dots={interpolate(f, [6, d], [0, 0.45], {...CL, easing: Easing.in(Easing.quad)})} />
      </Stage>
    </Cam>
  );
};

// An ordinary receipt. The cheapest thing in the film.
const ReceiptShot: React.FC<SP> = ({s, d}) => {
  const a = at(2, s);
  const ty = RECEIPT_TOTAL_Y;
  return (
    <Cam dur={d} push={[1, 1.08]} focus={[960, 560]}>
      <Stage>
        <Receipt />
        <g transform={`rotate(-2.5 ${RECEIPT.x + RECEIPT.w / 2} ${RECEIPT.y + RECEIPT.h / 2})`}>
          <Marker x={RECEIPT.x + RECEIPT.w / 2} y={ty} rx={RECEIPT.w / 2 - 18} ry={38} from={a + 70} box seed={4} />
        </g>
      </Stage>
    </Cam>
  );
};

const RansomName: React.FC<SP> = ({d}) => {
  const f = useCurrentFrame();
  const o = interpolate(f, [8, 18], [0, 1], CL);
  return (
    <>
      <Cam dur={d} push={[1.05, 1.15]} focus={[700, 300]}>
        <Stage>
          <RansomWindow lines={0.6} />
        </Stage>
      </Cam>
      <AbsoluteFill style={{background: 'rgba(0,0,0,0.72)'}} />
      <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', opacity: o}}>
        <div style={{fontFamily: LOOK.display, fontSize: 230, color: C.accent, letterSpacing: 8, lineHeight: 1, textShadow: '0 6px 30px rgba(0,0,0,0.8)', scale: String(interpolate(f, [8, d], [1, 1.04]))}}>
          WANNACRY
        </div>
      </AbsoluteFill>
    </>
  );
};

// The bedroom in Devon. Hutchins at his desk; on "didn't mean to", the brows go up.
const BedroomIntro: React.FC<SP> = ({s, d}) => {
  const f = useCurrentFrame();
  const a5 = at(5, s);
  const shrug = interpolate(f, [a5 + 6, a5 + 30], [0, 1], EASE);
  return (
    <Cam dur={d} push={[1.22, 1.38]} focus={[860, 560]}>
      <Stage>
        <Bedroom>
          <Desk heroX={HX} lamp={0.85} />
          <Hero x={HX} y={FLOOR} pose="sit" headphones brow={-0.15 + 0.45 * shrug} browLift={10 * shrug} mouth={0.1 - 0.15 * shrug} headTilt={-3 + 5 * shrug} />
          <NameTag x={HX + 40} y={FLOOR - 330} text="MARCUS HUTCHINS, 22" size={34} from={at(4, s) + 16} />
        </Bedroom>
      </Stage>
    </Cam>
  );
};

// ---------------------------------------------------------------- part I: the worm
const CalendarShot: React.FC<SP> = ({d}) => {
  const [cx, cy] = calCell(12, 0);
  return (
    <Cam dur={d} push={[1, 1.12]} focus={[cx, cy]}>
      <Stage>
        <Calendar month="MAY 2017" firstCol={0} days={31} hot={12} />
        <Marker x={cx} y={cy} rx={70} ry={56} from={22} seed={5} />
      </Stage>
    </Cam>
  );
};

const WardShot: React.FC<SP> = ({s, d}) => {
  const f = useCurrentFrame();
  const a = at(7, s);
  const r = [0, 1, 2].map((i) => interpolate(f, [a + 26 + i * 12, a + 32 + i * 12], [0, 1], CL));
  const react = interpolate(f, [a + 40, a + 70], [0, 1], EASE);
  return (
    <Cam dur={d} push={[1.05, 1.16]} focus={[1180, 560]}>
      <Stage>
        <Ward red={r} />
        <Hero x={1680} y={FLOOR} facing={-1} pose="stand" {...STAFF} brow={0.1 + 0.6 * react} browLift={10 * react} mouth={-0.4 * react} mouthOpen={react > 0.4 ? 0.25 : 0} headTilt={4 * react} seed={3} />
      </Stage>
    </Cam>
  );
};

const FilesShot: React.FC<SP> = ({d}) => (
  <Cam dur={d} push={[1.3, 1.38]} focus={[960, 520]}>
    <Stage>
      <Monitor title="\\WARD7-PC\SHARED">
        <FileList lockAt={[4, 9, 14, 19, 24, 29]} />
      </Monitor>
    </Stage>
  </Cam>
);

const RansomNote: React.FC<SP> = ({s, d}) => {
  const f = useCurrentFrame();
  const a9 = at(9, s);
  const a10 = at(10, s);
  const dbl = interpolate(f, [a10 + 56, a10 + 60], [0, 1], CL);
  const k = interpolate(f, [a10 - 10, a10 + 20], [0, 1], EASE);
  const fx = 1050 + (500 - 1050) * k;
  return (
    <Cam dur={d} push={[1.12, 1.24]} focus={[fx, 620]}>
      <Stage>
        <RansomWindow doubled={dbl} />
        <Marker x={RANSOM_PRICE[0]} y={RANSOM_PRICE[1] - 6} rx={98} ry={46} from={a9 + 44} to={a10 - 8} box seed={6} />
        <Marker x={RANSOM_TIMER[0]} y={RANSOM_TIMER[1] + 34} rx={186} ry={42} from={a10 + 26} box seed={7} />
      </Stage>
    </Cam>
  );
};

// Line 11 is a list: three quick close-ups.
const Divert: React.FC<{d: number}> = ({d}) => {
  const f = useCurrentFrame();
  const x = interpolate(f, [0, 24, 34, d], [400, 1000, 1120, 2300], {...CL, easing: Easing.inOut(Easing.sin)});
  return (
    <Cam dur={d} push={[1.1, 1.14]} focus={[1200, 760]}>
      <Stage>
        <Hospital divert={interpolate(f, [4, 8], [0, 1], CL)} />
        <Ambulance x={x} y={950} s={0.9} />
      </Stage>
    </Cam>
  );
};
const Theatre: React.FC<{d: number}> = ({d}) => (
  <Cam dur={d} push={[1, 1.06]} focus={[1200, 560]}>
    <Stage>
      <TheatreBoard cancelAt={[3, 9, 15, 21, 27]} />
    </Stage>
  </Cam>
);
const RECORD_ROWS = ['NHS NO.   NAME            WARD', '485 777 3456   A. PATEL    7', '943 476 5919   J. MORGAN   4', '401 023 2137   S. EVANS    7', '127 556 0981   R. HUGHES   2'];
const Records: React.FC<{d: number}> = ({d}) => {
  const f = useCurrentFrame();
  const dark = interpolate(f, [10, 34], [0, 1], CL);
  return (
    <Cam dur={d} push={[1, 1.06]} focus={[900, 500]}>
      <Stage>
        <Monitor title="PATIENT RECORDS · WARD 7" light={dark > 0.5 ? '#333' : undefined}>
          {RECORD_ROWS.map((l, i) => (
            <text key={i} x={320} y={290 + i * 70} fontFamily={LOOK.mono} fontWeight={700} fontSize={36} fill={i === 0 ? '#8A8A90' : '#D8D8DC'} opacity={1 - interpolate(f, [10 + i * 4, 16 + i * 4], [0, 1], CL)} style={{whiteSpace: 'pre'}}>
              {l}
            </text>
          ))}
          <text x={960} y={760} textAnchor="middle" fontFamily={LOOK.mono} fontWeight={700} fontSize={44} fill="#8A8A90" opacity={interpolate(f, [34, 40], [0, 1], CL)} letterSpacing={4}>
            SERVER NOT RESPONDING
          </text>
        </Monitor>
      </Stage>
    </Cam>
  );
};
const Fallout: React.FC<SP> = ({s, d}) => {
  const a = at(11, s);
  const c1 = a + 46;
  const c2 = a + 92;
  return (
    <>
      <Sequence from={0} durationInFrames={c1} layout="none">
        <Divert d={c1} />
      </Sequence>
      <Sequence from={c1} durationInFrames={c2 - c1} layout="none">
        <Theatre d={c2 - c1} />
      </Sequence>
      <Sequence from={c2} durationInFrames={d - c2} layout="none">
        <Records d={d - c2} />
      </Sequence>
    </>
  );
};

// Ransomware waits for one person. A worm walks on by itself.
const RING: Pt[] = Array.from({length: 8}, (_, i) => {
  const a = (i / 8) * Math.PI * 2 - Math.PI / 2;
  return [960 + Math.cos(a) * 520, 560 + Math.sin(a) * 300];
});
const WormIntro: React.FC<SP> = ({s, d}) => {
  const f = useCurrentFrame();
  const a13 = at(13, s);
  const hit = (i: number) => a13 + 4 + (i % 4) * 5 + Math.floor(i / 4) * 3;
  return (
    <Cam dur={d} push={[1, 1.08]} focus={[960, 560]}>
      <Stage>
        <Backdrop dark />
        <Glow x={960} y={560} r={1000} ry={560} color={C.screen} opacity={0.07} />
        {RING.map(([x, y], i) => {
          const u = interpolate(f, [hit(i), hit(i) + 10], [0, 1], CL);
          return (
            <g key={i}>
              <line x1={960} y1={560} x2={x} y2={y} stroke="#2E2E33" strokeWidth={3} />
              {u > 0.02 ? <line x1={960} y1={560} x2={960 + (x - 960) * u} y2={560 + (y - 560) * u} stroke={C.accent} strokeWidth={4} opacity={0.8} /> : null}
              <PCIcon x={x} y={y} s={0.8} state={f >= hit(i) + 10 ? 'red' : 'on'} />
            </g>
          );
        })}
        <PCIcon x={960} y={560} s={1.4} state={f >= 6 ? 'red' : 'on'} />
        <text x={960} y={190} textAnchor="middle" fontFamily={LOOK.font} fontWeight={700} fontSize={40} fill="#C8C8CC" letterSpacing={5}>
          {f < a13 ? 'RANSOMWARE: LOCKS ONE MACHINE' : 'A WORM: SPREADS BY ITSELF'}
        </text>
      </Stage>
    </Cam>
  );
};

const EternalBlue: React.FC<SP> = ({s, d}) => {
  const a = at(14, s);
  return (
    <Cam dur={d} push={[1, 1.1]} focus={[860, 560]}>
      <Stage>
        <Doc
          y={230}
          h={720}
          behind={<Folder x={520} y={250} w={880} h={720} tab="ETERNALBLUE" />}
          header="TOP SECRET // NOFORN"
          title="ETERNALBLUE"
          lines={['TYPE     REMOTE EXPLOIT', 'TARGET   WINDOWS FILE SHARING', '         (SMBv1)', 'OWNER    N.S.A.', 'STATUS   STOLEN, 2016']}
          reveal={[4, 14, 24, a + 30, a + 52]}
          gap={68}
          tilt={-1.5}
          stamp="LEAKED · APR 2017"
          stampAt={a + 118}
          stampXY={[1090, 860]}
          stampSize={46}
        />
      </Stage>
    </Cam>
  );
};

const NOCLICK = ['1. SOMEONE CLICKS A LINK', '2. SOMEONE OPENS AN EMAIL', '3. SOMEONE MAKES A MISTAKE'];
const NoClick: React.FC<SP> = ({s, d}) => {
  const f = useCurrentFrame();
  const a = at(15, s);
  const strikes = [a + 10, a + 34, a + 60];
  return (
    <Cam dur={d} push={[1, 1.06]} focus={[960, 500]}>
      <Stage>
        <Doc title="HOW RANSOMWARE GETS IN" lines={NOCLICK} reveal={[0, 0, 0]} size={42} gap={120} tilt={1}>
          {strikes.map((t0, i) => {
            const k = interpolate(f, [t0, t0 + 8], [0, 1], EASE);
            if (k < 0.02) return null;
            const y = 150 + 210 + i * 120 - 14;
            const w = monoW(NOCLICK[i], 42) + 20;
            return <line key={i} x1={610} y1={y} x2={610 + w * k} y2={y - 4 * k} stroke={C.accent} strokeWidth={10} strokeLinecap="round" style={{filter: `drop-shadow(0 0 6px ${C.accent})`}} />;
          })}
        </Doc>
      </Stage>
    </Cam>
  );
};

// a worm moving through a network on its own
const NODES: Pt[] = (() => {
  const out: Pt[] = [];
  for (let r = 0; r < 5; r++) for (let c = 0; c < 10; c++) out.push([230 + c * 162 + (random(`nx${r}-${c}`) - 0.5) * 60, 290 + r * 140 + (random(`ny${r}-${c}`) - 0.5) * 40]);
  return out;
})();
const EDGES: [number, number][] = (() => {
  const e: [number, number][] = [];
  for (let r = 0; r < 5; r++)
    for (let c = 0; c < 10; c++) {
      const i = r * 10 + c;
      if (c < 9 && random(`er${i}`) > 0.15) e.push([i, i + 1]);
      if (r < 4 && random(`ed${i}`) > 0.35) e.push([i, i + 10]);
    }
  return e;
})();
const HOPS: number[] = (() => {
  const dist = NODES.map(() => Infinity);
  const start = 20;
  dist[start] = 0;
  const q = [start];
  while (q.length) {
    const n = q.shift()!;
    for (const [a, b] of EDGES) {
      const m = a === n ? b : b === n ? a : -1;
      if (m >= 0 && dist[m] === Infinity) {
        dist[m] = dist[n] + 1;
        q.push(m);
      }
    }
  }
  return dist.map((v) => (v === Infinity ? 14 : v));
})();
const Spread: React.FC<SP> = ({s, d}) => {
  const f = useCurrentFrame();
  const t0 = at(16, s) + 4;
  const hop = 7;
  const hitAt = (i: number) => t0 + HOPS[i] * hop;
  return (
    <Cam dur={d} push={[1.1, 1.0]} focus={[400, 570]}>
      <Stage>
        <Backdrop dark />
        <Glow x={960} y={540} r={1100} ry={600} color={C.screen} opacity={0.08} />
        {EDGES.map(([i, j], k) => {
          const [x1, y1] = NODES[i];
          const [x2, y2] = NODES[j];
          const first = hitAt(i) <= hitAt(j) ? i : j;
          const u = interpolate(f, [hitAt(first), hitAt(first) + hop], [0, 1], CL);
          const [ax, ay] = NODES[first];
          const [bx, by] = first === i ? [x2, y2] : [x1, y1];
          return (
            <g key={k}>
              <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#3A3A40" strokeWidth={3} />
              {u > 0.02 ? <line x1={ax} y1={ay} x2={ax + (bx - ax) * u} y2={ay + (by - ay) * u} stroke={C.accent} strokeWidth={3} opacity={0.7} /> : null}
            </g>
          );
        })}
        {NODES.map(([x, y], i) => (
          <PCIcon key={i} x={x} y={y} s={0.5} state={f >= hitAt(i) ? 'red' : 'on'} />
        ))}
      </Stage>
    </Cam>
  );
};

const COUNTRIES: [string, Pt, number, number][] = [
  ['SPAIN', geo(-3.7, 40.4), -26, 34],
  ['RUSSIA', geo(45, 57), 30, 50],
  ['GERMANY', geo(10, 51), 18, -40],
  ['CHINA', geo(110, 35), 24, 40],
];
const Countries: React.FC<SP> = ({s, d}) => {
  const f = useCurrentFrame();
  const a = at(17, s);
  const k = interpolate(f, [0, d], [0.3, 0.62], CL);
  return (
    <Cam dur={d} push={[1.3, 1.38]} focus={[1200, 330]}>
      <Stage>
        <WorldMap dots={k}>
          {COUNTRIES.map(([name, p, dx, dy], i) => (
            <MapLabel key={name} p={p} text={name} dx={dx} dy={dy} o={interpolate(f, [a + 2 + i * 18, a + 10 + i * 18], [0, 1], CL)} />
          ))}
        </WorldMap>
      </Stage>
    </Cam>
  );
};

// ---------------------------------------------------------------- data: infections by the hour
const CH_X0 = 300;
const CH_X1 = 1640;
const CH_Y0 = 860; // baseline
const CH_H = 520;
const HOURS = Array.from({length: 15}, (_, i) => 7 + i); // 07:00 .. 21:00
const hx = (h: number) => CH_X0 + ((h - 7) / 14) * (CH_X1 - CH_X0);
// cumulative infections (thousands) through Friday: slow morning, explosive afternoon
const cum = (h: number) => 48 / (1 + Math.exp(-(h - 14.2) * 0.9));
const ChartFrame: React.FC<{title: string; ymax: string}> = ({title, ymax}) => (
  <g>
    <Backdrop dark />
    <Glow x={960} y={200} r={1100} color={C.lamp} opacity={0.14} />
    <text x={CH_X0} y={230} fontFamily={LOOK.font} fontWeight={700} fontSize={40} fill="#C8C8CC" letterSpacing={6}>
      {title}
    </text>
    <line x1={CH_X0} x2={CH_X1} y1={CH_Y0} y2={CH_Y0} stroke="#6A6A70" strokeWidth={3} />
    <line x1={CH_X0} x2={CH_X0} y1={CH_Y0} y2={CH_Y0 - CH_H} stroke="#6A6A70" strokeWidth={3} />
    {[0, 0.5, 1].map((v) => (
      <line key={v} x1={CH_X0} x2={CH_X1} y1={CH_Y0 - v * CH_H} y2={CH_Y0 - v * CH_H} stroke="#FFFFFF" strokeWidth={1} opacity={v ? 0.08 : 0} />
    ))}
    <text x={CH_X0 - 16} y={CH_Y0 - CH_H + 10} textAnchor="end" fontFamily={LOOK.mono} fontWeight={700} fontSize={24} fill="#8A8A90">
      {ymax}
    </text>
    <text x={CH_X0 - 16} y={CH_Y0 + 8} textAnchor="end" fontFamily={LOOK.mono} fontWeight={700} fontSize={24} fill="#8A8A90">
      0
    </text>
    {HOURS.filter((h) => h % 3 === 1).map((h) => (
      <text key={h} x={hx(h)} y={CH_Y0 + 44} textAnchor="middle" fontFamily={LOOK.mono} fontWeight={700} fontSize={26} fill="#8A8A90">
        {`${String(h).padStart(2, '0')}:00`}
      </text>
    ))}
  </g>
);

const Evening: React.FC<SP> = ({d}) => {
  const f = useCurrentFrame();
  const k = interpolate(f, [4, d - 24], [0, 1], EASE);
  const hEnd = 7 + 14 * k;
  const pts: Pt[] = Array.from({length: 61}, (_, i) => 7 + (i / 60) * (hEnd - 7)).map((h) => [hx(h), CH_Y0 - (cum(h) / 50) * CH_H]);
  const [ex, ey] = pts[pts.length - 1];
  return (
    <Cam dur={d} push={[1, 1.06]} focus={[1400, 400]}>
      <Stage>
        <ChartFrame title="COMPUTERS INFECTED · FRIDAY 12 MAY" ymax="50,000" />
        <path d={'M' + pts.map((p) => p.join(',')).join(' L')} stroke={C.accent} strokeWidth={6} fill="none" style={{filter: `drop-shadow(0 0 6px ${C.accent}88)`}} />
        <circle cx={ex} cy={ey} r={10} fill={C.accent} />
        <text x={ex - 20} y={ey - 30} textAnchor="end" fontFamily={LOOK.display} fontSize={56} fill={C.white} letterSpacing={2}>
          {fmt(cum(hEnd) * 1000)}
        </text>
      </Stage>
    </Cam>
  );
};

// ---------------------------------------------------------------- part II: the address
const Lunch: React.FC<SP> = ({d}) => {
  const f = useCurrentFrame();
  const stop = 64;
  const x = interpolate(f, [0, stop], [130, 560], {...CL, easing: Easing.out(Easing.sin)});
  const mix = interpolate(f, [stop - 14, stop + 10], [0, 1], EASE);
  return (
    <Cam dur={d} push={[1.12, 1.2]} focus={[700, 600]}>
      <Stage>
        <Bedroom day={1}>
          <Desk heroX={HX} glow={1} />
          <Hero x={x} y={FLOOR} pose="walk" pose2="stand" mix={mix} runPhase={f * 0.2} headphones brow={-0.1} mouth={0.15} />
        </Bedroom>
      </Stage>
    </Cam>
  );
};

const Profile: React.FC<SP> = ({d}) => {
  const f = useCurrentFrame();
  const POSTS = ['Tracking the Kelihos botnet', 'Reversing a banking trojan, part 2', 'How sinkholes work'];
  return (
    <Cam dur={d} push={[1, 1.08]} focus={[1100, 380]}>
      <Stage>
        <OverShoulder title="malwaretech.com" light={C.lamp}>
          {/* abstract avatar: no likeness */}
          <rect x={620} y={250} width={190} height={190} fill="#2A2A2F" />
          <text x={715} y={375} textAnchor="middle" fontFamily={LOOK.mono} fontWeight={700} fontSize={80} fill="#9A9AA0">
            {'{}'}
          </text>
          <text x={860} y={340} fontFamily={LOOK.display} fontSize={110} fill={C.white} letterSpacing={3}>
            {typed('MalwareTech', f, 6, 0.6)}
          </text>
          <text x={865} y={410} fontFamily={LOOK.font} fontWeight={700} fontSize={36} fill="#8A8A90" letterSpacing={4}>
            MALWARE RESEARCH · BLOG
          </text>
          <line x1={620} x2={1720} y1={490} y2={490} stroke="#3A3A40" strokeWidth={2} />
          {POSTS.map((p, i) => (
            <text key={p} x={620} y={570 + i * 70} fontFamily={LOOK.mono} fontWeight={700} fontSize={32} fill="#B8B8BE" opacity={interpolate(f, [20 + i * 6, 26 + i * 6], [0, 1], CL)}>
              {`> ${p}`}
            </text>
          ))}
        </OverShoulder>
      </Stage>
    </Cam>
  );
};

const Chat: React.FC<SP> = ({d}) => {
  const f = useCurrentFrame();
  const b1 = interpolate(f, [6, 12], [0, 1], CL);
  const b2 = interpolate(f, [28, 34], [0, 1], CL);
  const b3 = interpolate(f, [58, 64], [0, 1], CL);
  return (
    <Cam dur={d} push={[1, 1.08]} focus={[960, 520]}>
      <Stage>
        <Phone title="A FRIEND">
          <g opacity={b1} transform={`translate(0 ${(1 - b1) * 10})`}>
            <rect x={740} y={300} width={400} height={130} rx={24} fill="#2A2A2F" />
            <text x={766} y={352} fontFamily={LOOK.mono} fontWeight={700} fontSize={26} fill="#D8D8DC">
              got a sample of
            </text>
            <text x={766} y={396} fontFamily={LOOK.mono} fontWeight={700} fontSize={26} fill="#D8D8DC">
              the nhs one
            </text>
          </g>
          <g opacity={b2} transform={`translate(0 ${(1 - b2) * 10})`}>
            <rect x={740} y={460} width={420} height={170} rx={24} fill="#2A2A2F" />
            <path d="M770,494 L820,494 L838,512 L838,598 L770,598 Z" fill="#8A8A90" />
            <text x={858} y={540} fontFamily={LOOK.mono} fontWeight={700} fontSize={26} fill={C.white}>
              sample.zip
            </text>
            <text x={858} y={582} fontFamily={LOOK.mono} fontWeight={700} fontSize={22} fill="#8A8A90">
              3.4 MB
            </text>
          </g>
          <g opacity={b3} transform={`translate(0 ${(1 - b3) * 10})`}>
            <rect x={900} y={670} width={280} height={80} rx={24} fill="#55555A" />
            <text x={926} y={720} fontFamily={LOOK.mono} fontWeight={700} fontSize={26} fill={C.white}>
              on it. thx
            </text>
          </g>
        </Phone>
      </Stage>
    </Cam>
  );
};

const CODE: [string, string][] = [
  ['// the first thing the worm does', '#6A6A70'],
  ['url   = "http://www.' + DOMAIN + '"', '#D8D8DC'],
  ['reply = ask_internet(url)', '#D8D8DC'],
  ['', ''],
  ['if (reply)  exit()', '#B8B8BE'],
  ['else        attack_network()', '#B8B8BE'],
];
const Code: React.FC<SP> = ({s, d}) => {
  const f = useCurrentFrame();
  const a22 = at(22, s);
  const a23 = at(23, s);
  const size = 28;
  const q0 = 300 + monoW('url   = ', size);
  const qw = monoW('"http://www.' + DOMAIN + '"', size);
  return (
    <Cam dur={d} push={[1.04, 1.16]} focus={[q0 + qw / 2, 330]}>
      <Stage>
        <Monitor title="worm.exe · decompiled">
          {CODE.map(([l, col], i) => (
            <text key={i} x={300} y={270 + i * 64} fontFamily={LOOK.mono} fontWeight={700} fontSize={size} fill={col} style={{whiteSpace: 'pre'}}>
              {typed(l, f, (i < 3 ? a22 + 10 : a22 + 70) + i * 8, 3)}
            </text>
          ))}
          <Marker x={q0 + qw / 2} y={270 + 64 - 10} rx={qw / 2 + 16} ry={32} from={a23 + 26} box seed={8} />
        </Monitor>
      </Stage>
    </Cam>
  );
};

const Lookup: React.FC<SP> = ({s, d}) => {
  const f = useCurrentFrame();
  const a24 = at(24, s);
  const a25 = at(25, s);
  const click = a25 + 30;
  const done = f >= click + 3;
  const cur: Pt = [interpolate(f, [a25, click - 2], [1100, 1420], EASE), interpolate(f, [a25, click - 2], [800, 640], EASE)];
  return (
    <Cam dur={d} push={[1.24, 1.3]} focus={[960, 560]}>
      <Stage>
        <Monitor title="DOMAIN SEARCH">
          <rect x={320} y={250} width={1280} height={70} fill="#1A1A1E" stroke="#55555A" strokeWidth={2} />
          <text x={344} y={296} fontFamily={LOOK.mono} fontWeight={700} fontSize={28} fill={C.white}>
            {DOMAIN}
          </text>
          <text x={330} y={410} fontFamily={LOOK.font} fontWeight={700} fontSize={34} fill="#9A9AA0" letterSpacing={4}>
            OWNER
          </text>
          <text x={600} y={412} fontFamily={LOOK.display} fontSize={56} fill={C.white} letterSpacing={3} opacity={interpolate(f, [a24 - 2, a24 + 4], [0, 1], CL)}>
            {done ? 'MALWARETECH' : 'NOBODY · NOT REGISTERED'}
          </text>
          <text x={330} y={540} fontFamily={LOOK.font} fontWeight={700} fontSize={34} fill="#9A9AA0" letterSpacing={4}>
            PRICE
          </text>
          <text x={600} y={548} fontFamily={LOOK.display} fontSize={70} fill={C.white} letterSpacing={2}>
            $10.69
          </text>
          <rect x={1260} y={600} width={340} height={86} rx={10} fill={done ? '#55555A' : '#D8D8DC'} />
          <text x={1430} y={656} textAnchor="middle" fontFamily={LOOK.font} fontWeight={700} fontSize={38} fill={INK} letterSpacing={4}>
            {done ? 'BOUGHT' : 'BUY'}
          </text>
          <text x={330} y={780} fontFamily={LOOK.mono} fontWeight={700} fontSize={28} fill="#8A8A90" opacity={interpolate(f, [click + 16, click + 22], [0, 1], CL)}>
            {'> pointing it at my tracking server...'}
          </text>
          <Marker x={600 + 310} y={392} rx={334} ry={44} from={a24 + 12} to={click} box seed={9} />
          {f >= a25 - 4 ? <Cursor p={cur} down={f >= click && f < click + 4} /> : null}
        </Monitor>
      </Stage>
    </Cam>
  );
};

const LOG_IPS = Array.from({length: 40}, (_, i) => `${Math.floor(random(`ip${i}a`) * 220 + 20)}.${Math.floor(random(`ip${i}b`) * 255)}.${Math.floor(random(`ip${i}c`) * 255)}.${Math.floor(random(`ip${i}d`) * 255)}`);
const Sinkhole: React.FC<SP> = ({d}) => {
  const f = useCurrentFrame();
  const scroll = f * 0.9;
  const n = Math.floor(scroll);
  const count = Math.round(interpolate(f, [0, d], [1200, 9800], {...CL, easing: Easing.in(Easing.quad)}));
  return (
    <Cam dur={d} push={[1, 1.08]} focus={[1100, 400]}>
      <Stage>
        <OverShoulder title="TRACKING SERVER · LIVE" light={C.lamp}>
          <text x={460} y={250} fontFamily={LOOK.font} fontWeight={700} fontSize={30} fill="#9A9AA0" letterSpacing={4}>
            INFECTED MACHINES CALLING IN
          </text>
          <text x={1740} y={252} textAnchor="end" fontFamily={LOOK.display} fontSize={60} fill={C.white} letterSpacing={2}>
            {fmt(count)}
          </text>
          {Array.from({length: 9}, (_, i) => {
            const k = n + i;
            const y = 360 + i * 56 - (scroll % 1) * 56;
            return (
              <text key={k} x={620} y={y} fontFamily={LOOK.mono} fontWeight={700} fontSize={28} fill="#B8B8BE" opacity={i === 0 ? 1 - (scroll % 1) : 0.9}>
                {`15:0${3 + Math.floor(k / 400)}:${String(10 + (k % 50)).padStart(2, '0')}  ${LOG_IPS[k % 40].padEnd(16)}  GET /  ${DOMAIN_SHORT}`}
              </text>
            );
          })}
        </OverShoulder>
      </Stage>
    </Cam>
  );
};

// new infections per hour, rising and then falling to nothing after the domain went live
const perHour = (h: number) => (h < 15.05 ? 9000 * Math.exp(-((h - 14.6) ** 2) / 4.5) : 9000 * Math.exp(-((h - 14.6) ** 2) / 4.5) * Math.exp(-(h - 15.05) * 3.2));
const Quiet: React.FC<SP> = ({d}) => {
  const f = useCurrentFrame();
  const k = interpolate(f, [0, d - 14], [0.35, 1], EASE);
  const hEnd = 7 + 14 * k;
  const reg = hx(15.05);
  return (
    <Cam dur={d} push={[1, 1.05]} focus={[reg, 560]}>
      <Stage>
        <ChartFrame title="NEW INFECTIONS PER HOUR" ymax="10,000" />
        {Array.from({length: 28}, (_, i) => {
          const h = 7 + i * 0.5;
          if (h > hEnd) return null;
          const v = perHour(h + 0.25) / 10000;
          const w = ((CH_X1 - CH_X0) / 28) * 0.7;
          return <rect key={i} x={hx(h) + 4} y={CH_Y0 - v * CH_H} width={w} height={v * CH_H} fill={h + 0.25 < 15.05 ? C.accent : '#8A8A90'} opacity={0.9} />;
        })}
        {hEnd > 15.05 ? (
          <g opacity={interpolate(hEnd, [15.05, 15.6], [0, 1], CL)}>
            <line x1={reg} x2={reg} y1={CH_Y0} y2={CH_Y0 - CH_H - 20} stroke={C.white} strokeWidth={3} strokeDasharray="10 8" />
            <text x={reg + 16} y={CH_Y0 - CH_H + 10} fontFamily={LOOK.font} fontWeight={700} fontSize={30} fill={C.white} letterSpacing={3}>
              15:03 · DOMAIN REGISTERED
            </text>
          </g>
        ) : null}
      </Stage>
    </Cam>
  );
};

// how the kill switch worked: ask first; no answer = attack; an answer = stop
const PCX: Pt = [460, 520];
const SRV: Pt = [1460, 500];
const VICTIMS: Pt[] = [
  [280, 820],
  [560, 840],
  [820, 800],
];
const Packet: React.FC<{from: Pt; to: Pt; u: number; text: string; dark?: boolean}> = ({from, to, u, text, dark}) => {
  if (u <= 0 || u >= 1) return null;
  const x = from[0] + (to[0] - from[0]) * u;
  const y = from[1] + (to[1] - from[1]) * u - Math.sin(u * Math.PI) * 120;
  return (
    <g>
      <rect x={x - 46} y={y - 32} width={92} height={64} rx={14} fill={dark ? '#2A2A2F' : '#E8E8EA'} stroke="#8A8A90" strokeWidth={2} />
      <text x={x} y={y + 16} textAnchor="middle" fontFamily={LOOK.display} fontSize={44} fill={dark ? C.white : INK}>
        {text}
      </text>
    </g>
  );
};
const KillDiagram: React.FC<SP> = ({s, d}) => {
  const f = useCurrentFrame();
  const a28 = at(28, s);
  const a29 = at(29, s);
  const a30 = at(30, s);
  const a31 = at(31, s);
  const second = f >= a30 - 4; // the second run: someone answers now
  const ask = second ? interpolate(f, [a30 + 4, a30 + 30], [0, 1], EASE) : interpolate(f, [a28 + 12, a28 + 50], [0, 1], EASE);
  const reply = interpolate(f, [a30 + 32, a30 + 56], [0, 1], EASE);
  const noAnswer = !second && f >= a28 + 52 ? interpolate(f, [a28 + 52, a28 + 60], [0, 1], CL) : 0;
  const attack = !second && f >= a29 + 14;
  const on = second ? interpolate(f, [a30 - 4, a30 + 6], [0, 1], CL) : 0;
  const stopped = second ? interpolate(f, [a31 + 4, a31 + 12], [0, 1], CL) : 0;
  const reset = interpolate(f, [a30 - 4, a30 + 6], [1, 0], CL);
  return (
    <Cam dur={d} push={[1.12, 1.18]} focus={[960, 580]}>
      <Stage>
        <Backdrop dark />
        <Glow x={960} y={500} r={1000} ry={560} color={C.screen} opacity={0.06} />
        {/* the question's path */}
        <path d={`M${PCX[0]},${PCX[1]} Q${(PCX[0] + SRV[0]) / 2},${PCX[1] - 240} ${SRV[0]},${SRV[1]}`} stroke="#3A3A40" strokeWidth={3} strokeDasharray="12 10" fill="none" />
        <ServerBox x={SRV[0]} y={SRV[1]} on={on} label={DOMAIN_SHORT} />
        <text x={SRV[0]} y={SRV[1] + 244} textAnchor="middle" fontFamily={LOOK.font} fontWeight={700} fontSize={30} fill={on > 0.5 ? C.white : '#8A8A90'} letterSpacing={4}>
          {on > 0.5 ? 'ANSWERED BY MALWARETECH' : noAnswer > 0 ? 'NO ANSWER' : ''}
        </text>
        {/* victims, only in the first run */}
        {VICTIMS.map(([x, y], i) => {
          const u = attack ? interpolate(f, [a29 + 14 + i * 6, a29 + 26 + i * 6], [0, 1], CL) : 0;
          return (
            <g key={i} opacity={reset}>
              <line x1={PCX[0]} y1={PCX[1] + 60} x2={x} y2={y - 40} stroke="#2E2E33" strokeWidth={3} />
              {u > 0.02 ? <line x1={PCX[0]} y1={PCX[1] + 60} x2={PCX[0] + (x - PCX[0]) * u} y2={PCX[1] + 60 + (y - 40 - PCX[1] - 60) * u} stroke={C.accent} strokeWidth={4} /> : null}
              <PCIcon x={x} y={y} s={0.7} state={u >= 1 ? 'red' : 'on'} />
            </g>
          );
        })}
        <PCIcon x={PCX[0]} y={PCX[1]} s={1.5} state={attack ? 'red' : 'on'} />
        <text x={PCX[0]} y={PCX[1] - 120} textAnchor="middle" fontFamily={LOOK.font} fontWeight={700} fontSize={30} fill="#C8C8CC" letterSpacing={4}>
          {second ? 'NEXT INFECTION' : 'NEW INFECTION'}
        </text>
        <Packet from={PCX} to={SRV} u={ask} text="?" />
        {second ? <Packet from={SRV} to={PCX} u={reply} text="HI" dark /> : null}
        {stopped > 0 ? (
          <g opacity={stopped}>
            <rect x={PCX[0] - 130} y={PCX[1] + 110} width={260} height={70} rx={8} fill="none" stroke={C.white} strokeWidth={4} />
            <text x={PCX[0]} y={PCX[1] + 160} textAnchor="middle" fontFamily={LOOK.display} fontSize={48} fill={C.white} letterSpacing={6}>
              STOPS
            </text>
          </g>
        ) : null}
        <Marker x={SRV[0]} y={SRV[1]} rx={106} ry={148} from={a30 + 10} box seed={12} />
      </Stage>
    </Cam>
  );
};

// the emotional peak: a slow push to his face, then silence
const Peak: React.FC<SP> = ({s, d}) => {
  const f = useCurrentFrame();
  const a = at(32, s);
  const lift = interpolate(f, [a + 46, a + 76], [0, 1], EASE);
  const sc = interpolate(f, [0, d], [1.75, 2.25], EASE);
  return (
    <AbsoluteFill style={{scale: String(sc), transformOrigin: `${HX + 60}px ${FLOOR - 260}px`}}>
      <Stage>
        <Bedroom>
          <Desk heroX={HX} glow={1.4} lamp={0.4} />
          <Hero x={HX} y={FLOOR} pose="sit" headphones brow={-0.25 + 0.55 * lift} browLift={14 * lift} mouth={0.05 + 0.3 * lift} mouthOpen={lift > 0.2 && lift < 0.7 ? 0.25 : 0} headTilt={-4 + 4 * lift} />
        </Bedroom>
      </Stage>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------- part III: aftermath
const Variants: React.FC<SP> = ({s, d}) => {
  const a = at(34, s);
  return (
    <Cam dur={d} push={[1.16, 1.3]} focus={[900, 560]}>
      <Stage>
        <Doc
          y={200}
          h={740}
          title="NEW SAMPLES · 13 TO 15 MAY"
          lines={['COPY 1   KILL SWITCH: YES', 'COPY 2   KILL SWITCH: NEW ADDRESS', 'COPY 3   KILL SWITCH: NONE']}
          reveal={[0, a + 10, a + 34]}
          size={36}
          gap={110}
          tilt={-1}
          stamp="NO SWITCH"
          stampAt={a + 60}
          stampXY={[1060, 735]}
          stampSize={60}
        />
      </Stage>
    </Cam>
  );
};

const Patch: React.FC<SP> = ({d}) => {
  const f = useCurrentFrame();
  return (
    <Cam dur={d} push={[1, 1.06]} focus={[960, 520]}>
      <Stage>
        <Backdrop dark />
        <Glow x={960} y={300} r={1100} color={C.screen} opacity={0.08} />
        <text x={960} y={310} textAnchor="middle" fontFamily={LOOK.font} fontWeight={700} fontSize={40} fill="#C8C8CC" letterSpacing={6}>
          INSTALLING SECURITY UPDATE MS17-010
        </text>
        {[0, 1, 2, 3, 4].map((i) => {
          const x = 300 + i * 330;
          const k = interpolate(f, [6 + i * 6, 46 + i * 8], [0, 1], EASE);
          return (
            <g key={i}>
              <PCIcon x={x} y={520} s={1.5} state={k >= 1 ? 'lit' : 'on'} />
              <rect x={x - 110} y={680} width={220} height={22} rx={4} fill="#1A1A1E" stroke="#55555A" strokeWidth={2} />
              <rect x={x - 108} y={682} width={216 * k} height={18} rx={3} fill="#D8D8DC" />
              <text x={x} y={760} textAnchor="middle" fontFamily={LOOK.display} fontSize={40} fill={k >= 1 ? C.white : '#6A6A70'}>
                {k >= 1 ? 'PATCHED' : `${Math.round(k * 100)}%`}
              </text>
            </g>
          );
        })}
      </Stage>
    </Cam>
  );
};

const WorldCount: React.FC<SP> = ({s, d}) => {
  const f = useCurrentFrame();
  const a = at(36, s);
  const k = interpolate(f, [0, a + 110], [0.5, 1], {...CL, easing: Easing.out(Easing.quad)});
  const n = interpolate(f, [0, a + 110], [0, 1], {...CL, easing: Easing.out(Easing.quad)});
  return (
    <Cam dur={d} push={[1, 1.05]} focus={[1100, 420]}>
      <Stage>
        <WorldMap dots={k} />
        {/* fixed HUD slot, bottom left */}
        <rect x={70} y={770} width={600} height={170} rx={8} fill="#000" opacity={0.65} />
        <text x={100} y={836} fontFamily={LOOK.font} fontWeight={700} fontSize={32} fill="#9A9AA0" letterSpacing={4}>
          COMPUTERS
        </text>
        <text x={640} y={840} textAnchor="end" fontFamily={LOOK.display} fontSize={58} fill={C.white} letterSpacing={2}>
          {`≈ ${fmt(200000 * n)}`}
        </text>
        <text x={100} y={910} fontFamily={LOOK.font} fontWeight={700} fontSize={32} fill="#9A9AA0" letterSpacing={4}>
          COUNTRIES
        </text>
        <text x={640} y={914} textAnchor="end" fontFamily={LOOK.display} fontSize={58} fill={C.white} letterSpacing={2}>
          {fmt(150 * n)}
        </text>
      </Stage>
    </Cam>
  );
};

// what the ransom actually made: three bitcoin wallets, drawn as bars
const WALLETS: [string, number][] = [
  ['12t9YDPgwue...', 19.6],
  ['115p7UMMngo...', 17.4],
  ['13AM4VW2dhx...', 15.0],
];
const Ransom: React.FC<SP> = ({s, d}) => {
  const f = useCurrentFrame();
  const a = at(37, s);
  const px = 46;
  const tot = interpolate(f, [a + 50, a + 80], [0, 1], EASE);
  return (
    <Cam dur={d} push={[1, 1.05]} focus={[960, 600]}>
      <Stage>
        <Backdrop dark />
        <Glow x={960} y={200} r={1100} color={C.lamp} opacity={0.16} />
        <text x={200} y={240} fontFamily={LOOK.font} fontWeight={700} fontSize={40} fill="#C8C8CC" letterSpacing={6}>
          RANSOM PAID INTO THE THREE WALLETS
        </text>
        {WALLETS.map(([name, btc], i) => {
          const k = interpolate(f, [6 + i * 8, 26 + i * 8], [0, 1], EASE);
          const y = 320 + i * 110;
          return (
            <g key={name}>
              <text x={640} y={y + 42} textAnchor="end" fontFamily={LOOK.mono} fontWeight={700} fontSize={32} fill="#B8B8BE">
                {name}
              </text>
              <rect x={670} y={y} width={btc * px * k} height={60} fill="#BDBDC2" />
              <text x={690 + btc * px * k} y={y + 44} fontFamily={LOOK.display} fontSize={42} fill={C.white} opacity={k}>
                {`${btc.toFixed(1)} BTC`}
              </text>
            </g>
          );
        })}
        <line x1={200} x2={1720} y1={680} y2={680} stroke="#3A3A40" strokeWidth={2} />
        <text x={640} y={780} textAnchor="end" fontFamily={LOOK.font} fontWeight={700} fontSize={44} fill={C.white} letterSpacing={4}>
          TOTAL
        </text>
        <text x={670} y={786} fontFamily={LOOK.display} fontSize={90} fill={C.white} letterSpacing={2} opacity={tot}>
          {`≈ $${fmt(140000 * tot)}`}
        </text>
        <text x={670} y={870} fontFamily={LOOK.font} fontWeight={700} fontSize={32} fill="#8A8A90" letterSpacing={4} opacity={interpolate(f, [a + 96, a + 106], [0, 1], CL)}>
          THE COST OF STOPPING IT: $10.69
        </text>
        <Marker x={670 + monoW('≈ $140,000', 90) * 0.75 / 2} y={754} rx={monoW('≈ $140,000', 90) * 0.75 / 2 + 24} ry={60} from={a + 82} box seed={13} />
      </Stage>
    </Cam>
  );
};

const Arrest: React.FC<SP> = ({s, d}) => {
  const f = useCurrentFrame();
  const a = at(38, s);
  const walk = (x0: number, x1: number) => interpolate(f, [a + 20, a + 80], [x0, x1], EASE);
  const stop = interpolate(f, [a + 66, a + 84], [0, 1], EASE);
  const react = interpolate(f, [a + 70, a + 100], [0, 1], EASE);
  return (
    <Cam dur={d} push={[1.12, 1.25]} focus={[920, 620]}>
      <Stage>
        <Airport />
        <Suitcase x={620} />
        <Hero x={800} y={FLOOR} pose="stand" headphones brow={0.1 + 0.6 * react} browLift={12 * react} mouth={0.2 - 0.6 * react} headTilt={-2 + 6 * react} />
        <Hero x={walk(1500, 1020)} y={FLOOR} facing={-1} pose="walk" pose2="stand" mix={stop} runPhase={f * 0.2} cap {...OFFICER} brow={-0.3} mouth={-0.1} seed={2} />
        <Hero x={walk(1680, 1200)} y={FLOOR} facing={-1} pose="walk" pose2="stand" mix={stop} runPhase={f * 0.2 + 1.3} cap {...OFFICER} brow={-0.35} mouth={-0.1} seed={4} />
        <NameTag x={1236} y={FLOOR - 230} text="F.B.I." size={34} from={a + 86} />
        <NameTag x={790} y={FLOOR - 400} text="HUTCHINS" size={34} from={a + 6} flip />
      </Stage>
    </Cam>
  );
};

const Court: React.FC<SP> = ({s, d}) => {
  const a = at(39, s);
  const lines = ['UNITED STATES v. MARCUS HUTCHINS', 'EASTERN DISTRICT OF WISCONSIN', '', 'PLEA        GUILTY (2 COUNTS)', 'SENTENCE    TIME SERVED', '            ONE YEAR SUPERVISED RELEASE'];
  const size = 32;
  const y5 = 210 + 210 + 4 * 66;
  const w = monoW('SENTENCE    TIME SERVED', size);
  return (
    <Cam dur={d} push={[1, 1.08]} focus={[900, 600]}>
      <Stage>
        <Doc x={420} y={210} h={740} w={1080} title="JUDGMENT · 26 JULY 2019" lines={lines} reveal={[0, 4, 8, a - 4, a + 40, a + 50]} size={size} gap={66} tilt={-1}>
          <Marker x={480 + w / 2} y={y5 - 11} rx={w / 2 + 20} ry={34} from={a + 62} box seed={14} />
        </Doc>
      </Stage>
    </Cam>
  );
};

// a worm undone by one question: every red dot asks the same address, and the answer turns it grey
const UK = geo(-3, 51.2);
const ASKERS: Pt[] = [geo(116, 40), geo(37.6, 55.7), geo(77, 28), geo(-74, 40.7), geo(121, 31), geo(-46.6, -23.5), geo(30.5, 50.4), geo(106.8, -6.2), geo(51.4, 35.7), geo(-118, 34)];
const MapQuestion: React.FC<SP> = ({d}) => {
  const f = useCurrentFrame();
  const grey = interpolate(f, [30, d - 40], [0, 1], CL);
  return (
    <Cam dur={d} push={[1, 1.12]} focus={[UK[0], UK[1] + 60]}>
      <Stage>
        <WorldMap dots={1} dotsGrey={grey}>
          {ASKERS.map(([x, y], i) => {
            const ph = ((f + i * 11) % 60) / 60;
            const u = Math.min(1, ph * 1.4);
            const mx = (x + UK[0]) / 2;
            const my = Math.min(y, UK[1]) - 120;
            const bx = (1 - u) * (1 - u) * x + 2 * (1 - u) * u * mx + u * u * UK[0];
            const by = (1 - u) * (1 - u) * y + 2 * (1 - u) * u * my + u * u * UK[1];
            return (
              <g key={i} opacity={f > 10 ? 1 : 0}>
                <path d={`M${x},${y} Q${mx},${my} ${UK[0]},${UK[1]}`} stroke={C.white} strokeWidth={1.5} fill="none" opacity={0.15} />
                {u < 1 ? <circle cx={bx} cy={by} r={6} fill={C.white} opacity={0.9} /> : null}
              </g>
            );
          })}
          <Glow x={UK[0]} y={UK[1]} r={120} color={C.white} opacity={0.6} />
          <circle cx={UK[0]} cy={UK[1]} r={9} fill={C.white} />
          <text x={UK[0] - 24} y={UK[1] - 30} textAnchor="end" fontFamily={LOOK.font} fontWeight={700} fontSize={28} fill={C.white} letterSpacing={3} style={{paintOrder: 'stroke'}} stroke="#0C0D10" strokeWidth={6}>
            ONE ADDRESS
          </text>
        </WorldMap>
      </Stage>
    </Cam>
  );
};

const Ending: React.FC<SP> = ({d}) => {
  const f = useCurrentFrame();
  return (
    <Cam dur={d} push={[1.3, 1.5]} focus={[1250, 600]}>
      <Stage>
        <g transform="translate(1920 0) scale(-1 1)">
          <Bedroom>
            <Desk heroX={HX} lamp={0.9} />
          </Bedroom>
        </g>
        <Hero x={1920 - HX} y={FLOOR} facing={-1} pose="sit" headphones brow={-0.1} mouth={0.15} headTilt={2 + Math.sin(f / 50) * 1.5} />
      </Stage>
    </Cam>
  );
};

// ---------------------------------------------------------------- shot list: [film frame, scene]
const L = (n: number) => lineAt(n) - 6;
const CH = (n: number) => lineEnd(n) + 2; // chapter card in the pause after line n
const SHOTS: [number, React.FC<SP>][] = [
  [0, WorldOpen],
  [L(2), ReceiptShot],
  [L(3), RansomName],
  [L(4), BedroomIntro],
  [CH(5), chapter('PART I', 'THE WORM')],
  [lineAt(6) - 2, CalendarShot],
  [L(7), WardShot],
  [L(8), FilesShot],
  [L(9), RansomNote],
  [L(11), Fallout],
  [L(12), WormIntro],
  [L(14), EternalBlue],
  [L(15), NoClick],
  [L(16), Spread],
  [L(17), Countries],
  [L(18), Evening],
  [CH(18), chapter('PART II', 'THE ADDRESS')],
  [lineAt(19) - 2, Lunch],
  [L(20), Profile],
  [L(21), Chat],
  [L(22), Code],
  [L(24), Lookup],
  [L(26), Sinkhole],
  [L(27), Quiet],
  [L(28), KillDiagram],
  [L(32), Peak],
  [CH(32), chapter('PART III', 'AFTERMATH')],
  [lineAt(33) - 2, Variants],
  [L(35), Patch],
  [L(36), WorldCount],
  [L(37), Ransom],
  [L(38), Arrest],
  [L(39), Court],
  [L(40), MapQuestion],
  [L(41), Ending],
];
export const SHOT_COUNT = SHOTS.length;

const NARRATOR: [number, number, string][] = [
  [lineAt(2), lineEnd(2) + 8, 'May 2017'],
  [lineAt(4) + 4, lineEnd(5), 'Ilfracombe, Devon · England'],
  [lineAt(6), lineEnd(6) + 6, 'Friday 12 May 2017'],
  [lineAt(7), lineEnd(7) + 4, "NHS · Britain's public health service"],
  [lineAt(11), lineEnd(11), 'About 19,000 NHS appointments cancelled'],
  [lineAt(14) + 20, lineEnd(14) + 6, 'Leaked by the Shadow Brokers · April 2017'],
  [lineAt(16), lineEnd(16), 'Machine to machine, with no one involved'],
  [lineAt(19), lineEnd(19), 'Ilfracombe · Friday afternoon'],
  [lineAt(28), lineEnd(31), 'How the kill switch worked'],
  [lineAt(35), lineEnd(35), 'Microsoft even patched Windows XP'],
  [lineAt(38), lineEnd(38), 'August 2017 · Las Vegas'],
  [lineAt(39), lineEnd(39), 'Milwaukee, Wisconsin · July 2019'],
  [lineAt(41) + 100, TITLE_AT - 12, 'Hutchins still works in malware research'],
];

export const WannacryFilm: React.FC = () => (
  <AbsoluteFill style={{background: C.bg}}>
    {SHOTS.map(([s, Scene], i) => {
      const e = i + 1 < SHOTS.length ? SHOTS[i + 1][0] : TITLE_AT;
      return (
        <Sequence key={i} from={s} durationInFrames={e - s} name={`${i + 1}. ${Scene.name || 'Chapter'}`}>
          <Scene s={s} d={e - s} />
        </Sequence>
      );
    })}
    <Sequence from={TITLE_AT} durationInFrames={360} name="Title card">
      <TitleCard word="SWITCHED." line="Every system has a flaw." accentLine="Some of them save us." />
    </Sequence>
    <Narrator lines={NARRATOR} />
    <Letterbox />
    <WannacrySound />
  </AbsoluteFill>
);

export const FilmWannacry: React.FC = () => {
  applyLook(LOOKS.documentary);
  return (
    <LookFx look="documentary">
      <WannacryFilm />
    </LookFx>
  );
};
