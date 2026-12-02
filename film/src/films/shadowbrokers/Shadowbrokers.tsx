import React from 'react';
import {AbsoluteFill, Easing, interpolate, random, Sequence, useCurrentFrame} from 'remotion';
import {applyLook, C, FLOOR, LOOK} from '../../theme';
import {LOOKS} from '../../looks';
import {LookFx} from '../../components/LookFx';
import {Hero} from '../../components/Hero';
import {Cam, Letterbox, Narrator, Stage} from '../../components/Hud';
import {Backdrop, Glow, Ground, Marker} from '../../components/Primitives';
import {TitleCard} from '../../components/TitleCard';
import {Pt} from '../../components/lib';
import voice from '../../../public/voice/shadowbrokers.json';
import {ShadowbrokersSound} from './Sound';
import {
  Ambulance,
  BACK_LED,
  BackRoom,
  Bedroom,
  Board,
  Boxes,
  Calendar,
  calCell,
  Card,
  CARD_H,
  CARD_W,
  Desk,
  deskScreen,
  Disk,
  Doc,
  FileDrawer,
  FolderIcon,
  HQ,
  Hospital,
  HuntRoom,
  INK,
  Monitor,
  monoW,
  Office,
  OverShoulder,
  PAPER,
  PCIcon,
  PCState,
  PortSet,
  Stamp,
  Tie,
  UKRAINE_C,
  WorldMap,
} from './props';

// ---------------------------------------------------------------- timing (all from the narration)
export const VOICE_AT = 20;
export const lineAt = (n: number) => voice.lines[n - 1].startFrame + VOICE_AT;
export const lineEnd = (n: number) => voice.lines[n - 1].endFrame + VOICE_AT;
export const TITLE_AT = Math.round(voice.duration * 30) + VOICE_AT + 20;
export const SHADOWBROKERS_DURATION = TITLE_AT + 360;

const EASE = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic)} as const;
const CL = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

type SP = {s: number; d: number};
const at = (n: number, s: number) => lineAt(n) - s;

// cast codes: agency people = dark clay + tie, cold overhead light; ordinary people = mid clay;
// the researcher who stops the worm = the light "Hero" clay, warm lamp.
const OFFICIAL = {fill: '#7A7A80', backFill: '#5C5C62'};
const PUBLIC = {fill: '#9A9AA0', backFill: '#6E6E74'};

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

// a paper evidence tag tied to a person by a thin line; it can take a stamp
const EvidenceTag: React.FC<{px: number; py: number; x: number; y: number; name: string; sub: string; from: number; stampAt?: number}> = ({px, py, x, y, name, sub, from, stampAt}) => {
  const f = useCurrentFrame();
  const o = interpolate(f, [from, from + 12], [0, 1], CL);
  const w = 330;
  const h = 180;
  return (
    <g opacity={o}>
      <line x1={px} y1={py} x2={x + w / 2} y2={y + h} stroke={C.white} strokeWidth={2.5} />
      <circle cx={px} cy={py} r={5} fill={C.white} />
      <rect x={x + 6} y={y + 8} width={w} height={h} fill="#000" opacity={0.45} />
      <rect x={x} y={y} width={w} height={h} fill={PAPER} />
      <text x={x + 20} y={y + 50} fontFamily={LOOK.display} fontSize={36} fill={INK} letterSpacing={2}>
        {name}
      </text>
      <text x={x + 20} y={y + 88} fontFamily={LOOK.font} fontWeight={700} fontSize={24} fill="#4A4A50" letterSpacing={2}>
        {sub}
      </text>
      {stampAt !== undefined ? <Stamp x={x + w / 2} y={y + 138} text="NOT PROVEN" size={30} rot={-4} o={interpolate(f, [stampAt, stampAt + 4], [0, 1], CL)} /> : null}
    </g>
  );
};

const chapter = (part: string, title: string): React.FC<SP> => {
  const Chapter: React.FC<SP> = ({d}) => {
    const f = useCurrentFrame();
    const o = interpolate(f, [0, 8, d - 8, d], [0, 1, 1, 0], CL);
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

// zoom/pan between two framings over [t0, t1]: the frame centre goes c0 -> c1, scale s0 -> s1
const Zoom: React.FC<{t0: number; t1: number; c0: Pt; c1: Pt; s0: number; s1: number; children: React.ReactNode}> = ({t0, t1, c0, c1, s0, s1, children}) => {
  const f = useCurrentFrame();
  const k = interpolate(f, [t0, t1], [0, 1], EASE);
  const sc = s0 + (s1 - s0) * k;
  const cx = c0[0] + (c1[0] - c0[0]) * k;
  const cy = c0[1] + (c1[1] - c0[1]) * k;
  return <AbsoluteFill style={{transformOrigin: '0px 0px', transform: `translate(${960 - cx * sc}px, ${540 - cy * sc}px) scale(${sc})`}}>{children}</AbsoluteFill>;
};

const typed = (text: string, f: number, from: number, cps = 2.2) => text.slice(0, Math.max(0, Math.floor((f - from) * cps)));

// ---------------------------------------------------------------- cold open
const HQShot: React.FC<SP> = ({d}) => (
  <Cam dur={d} push={[1, 1.08]} focus={[960, 560]}>
    <Stage>
      <HQ />
    </Stage>
  </Cam>
);

const POST = [
  '!!! Attention government sponsors of',
  '    cyber warfare and those who profit from it !!!',
  '',
  'We follow Equation Group traffic.',
  'We hack Equation Group.',
  'We find many many Equation Group cyber weapons.',
  'We auction best files to highest bidder.',
];
const SIG = '- theshadowbrokers';

const Post: React.FC<SP> = ({s, d}) => {
  const f = useCurrentFrame();
  const a3 = at(3, s);
  const sw = monoW(SIG, 40);
  return (
    <Cam dur={d} push={[1, 1.1]} focus={[560, 720]}>
      <Stage>
        <Monitor title="PASTE SITE · NEW POST · 13 AUG 2016">
          {POST.map((l, i) => (
            <text key={i} x={300} y={270 + i * 56} fontFamily={LOOK.mono} fontWeight={700} fontSize={30} fill={i < 2 ? C.white : '#B8B8BE'} style={{whiteSpace: 'pre'}}>
              {typed(l, f, 4 + i * 14, 3)}
            </text>
          ))}
          <text x={300} y={760} fontFamily={LOOK.mono} fontWeight={700} fontSize={40} fill={C.white}>
            {typed(SIG, f, a3 + 30, 1.2)}
          </text>
          <Marker x={300 + sw / 2} y={746} rx={sw / 2 + 20} ry={36} from={a3 + 58} box seed={2} />
        </Monitor>
      </Stage>
    </Cam>
  );
};

const NameDrop: React.FC<SP> = ({d}) => {
  const f = useCurrentFrame();
  const o = interpolate(f, [0, 8], [0, 1], CL);
  const sc = interpolate(f, [0, d], [1, 1.04]);
  return (
    <AbsoluteFill style={{background: C.bgDark, alignItems: 'center', justifyContent: 'center'}}>
      <Stage>
        <Glow x={960} y={540} r={900} ry={500} color={C.screen} opacity={0.1} />
      </Stage>
      <div style={{opacity: o, scale: String(sc), textAlign: 'center'}}>
        <div style={{fontFamily: LOOK.display, fontSize: 170, color: C.white, letterSpacing: 6, lineHeight: 1, textShadow: '0 6px 30px rgba(0,0,0,0.8)'}}>THE SHADOW BROKERS</div>
      </div>
    </AbsoluteFill>
  );
};

const Files: React.FC<SP> = ({s, d}) => (
  <Cam dur={d} push={[1, 1.07]} focus={[900, 560]}>
    <Stage>
      <Doc
        title="EQGRP-AUCTION-FILE"
        lines={['EPICBANANA', 'EXTRABACON', 'BENIGNCERTAIN', 'ELIGIBLEBACHELOR', 'BANANAGLEE', 'FEEDTROUGH']}
        reveal={[2, 8, 14, 20, 26, 32]}
        gap={70}
        tilt={-1.5}
        stamp="STOLEN"
        stampAt={at(5, s) + 74}
      />
    </Stage>
  </Cam>
);

const Auction: React.FC<SP> = ({s, d}) => {
  const f = useCurrentFrame();
  const a7 = at(7, s);
  const a8 = at(8, s);
  const ask = interpolate(f, [a7 + 14, a7 + 54], [0, 1], EASE);
  const bid = interpolate(f, [a8 - 8, a8 + 6], [0, 1], EASE);
  const base = 880;
  const askH = 450 * ask;
  return (
    <Cam dur={d} push={[1, 1.05]} focus={[960, 600]}>
      <Stage>
        <Backdrop dark />
        <Glow x={960} y={200} r={1100} color={C.lamp} opacity={0.18} />
        <text x={480} y={250} fontFamily={LOOK.font} fontWeight={700} fontSize={44} fill="#C8C8CC" letterSpacing={6} opacity={interpolate(f, [4, 14], [0, 1], CL)}>
          THE AUCTION · HIGHEST BIDDER WINS
        </text>
        <line x1={480} x2={1440} y1={base} y2={base} stroke="#8A8A90" strokeWidth={3} />
        {/* asking price */}
        <rect x={600} y={base - askH} width={260} height={askH} fill="#D8D8DC" />
        <text x={730} y={base - askH - 24} textAnchor="middle" fontFamily={LOOK.display} fontSize={60} fill={C.white} letterSpacing={2} opacity={ask}>
          1,000,000 BTC
        </text>
        <text x={730} y={base + 56} textAnchor="middle" fontFamily={LOOK.font} fontWeight={700} fontSize={34} fill="#9A9AA0" letterSpacing={4}>
          ASKING PRICE
        </text>
        {/* bids received */}
        <rect x={1060} y={base - 3 * bid} width={260} height={3 * bid} fill="#D8D8DC" />
        <text x={1190} y={base - 26} textAnchor="middle" fontFamily={LOOK.display} fontSize={48} fill={C.white} letterSpacing={2} opacity={bid}>
          ≈ 2 BTC
        </text>
        <text x={1190} y={base + 56} textAnchor="middle" fontFamily={LOOK.font} fontWeight={700} fontSize={34} fill="#9A9AA0" letterSpacing={4}>
          BIDS RECEIVED
        </text>
        <Marker x={1190} y={850} rx={146} ry={56} from={a8 + 14} seed={4} />
      </Stage>
    </Cam>
  );
};

const Free: React.FC<SP> = ({s, d}) => {
  const f = useCurrentFrame();
  const a9 = at(9, s);
  const sway = Math.sin(f / 18) * 1.2;
  const strike = interpolate(f, [a9 + 52, a9 + 62], [0, 1], EASE);
  return (
    <Cam dur={d} push={[1, 1.08]} focus={[1240, 560]}>
      <Stage>
        <Backdrop dark />
        <Glow x={1300} y={100} r={1100} color={C.lamp} opacity={0.3} />
        {/* the archive folder */}
        <g transform="rotate(-3 700 600)">
          <rect x={232} y={322} width={800} height={560} fill="#000" opacity={0.5} />
          <path d="M220,350 L440,350 L470,310 L680,310 L710,350 L1020,350 L1020,870 L220,870 Z" fill="#8E8A80" stroke="#5A5850" strokeWidth={3} />
          <rect x={280} y={430} width={680} height={90} fill="#E2E0DA" />
          <text x={310} y={490} fontFamily={LOOK.mono} fontWeight={700} fontSize={36} fill="#2A2A2E">
            EQGRP-AUCTION-FILE
          </text>
          <text x={310} y={600} fontFamily={LOOK.mono} fontWeight={700} fontSize={28} fill="#3A3A40">
            TOOLS: CYBER WEAPONS
          </text>
          <text x={310} y={650} fontFamily={LOOK.mono} fontWeight={700} fontSize={28} fill="#3A3A40">
            FROM: EQUATION GROUP
          </text>
        </g>
        {/* string from the folder to the price tag */}
        <path d={`M1010,420 Q1080,${470 + sway * 4} 1150,450`} stroke="#B8B4A8" strokeWidth={4} fill="none" />
        <g transform={`rotate(${-6 + sway} 1150 450)`}>
          <path d="M1150,450 L1210,390 L1680,390 L1680,690 L1210,690 Z" fill={PAPER} stroke="#8A8A90" strokeWidth={2} />
          <circle cx={1200} cy={540} r={14} fill="#2A2A2E" />
          <text x={1260} y={470} fontFamily={LOOK.font} fontWeight={700} fontSize={32} fill="#4A4A50" letterSpacing={6}>
            PRICE
          </text>
          <text x={1260} y={560} fontFamily={LOOK.display} fontSize={64} fill={INK} letterSpacing={2}>
            1,000,000 BTC
          </text>
          {strike > 0.02 ? <line x1={1250} y1={540} x2={1250 + 400 * strike} y2={536 - 8 * strike} stroke={C.accent} strokeWidth={10} strokeLinecap="round" /> : null}
          <Stamp x={1450} y={640} text="FREE" size={52} rot={-8} o={interpolate(f, [a9 + 80, a9 + 84], [0, 1], CL)} />
        </g>
      </Stage>
    </Cam>
  );
};

// ---------------------------------------------------------------- the evidence board (recurring motif)
const SB: Card = {id: 'sb', x: 960, y: 330, name: 'SHADOW BROKERS', role: 'THE SELLERS', icon: 'hood', at: -100};
const EQ: Card = {id: 'eq', x: 380, y: 330, name: 'EQUATION GROUP', role: 'NAMED BY KASPERSKY', icon: 'group', at: -100};
const NSA: Card = {id: 'nsa', x: 380, y: 770, name: 'N.S.A.', role: 'ELITE HACKING UNIT', icon: 'building', at: -100};
const EB: Card = {id: 'eb', x: 960, y: 770, name: 'ETERNALBLUE', role: 'WINDOWS EXPLOIT', icon: 'code', at: -100};
const WC: Card = {id: 'wc', x: 1540, y: 330, name: 'WANNACRY', role: 'MAY 2017', icon: 'lock', at: -100};
const NP: Card = {id: 'np', x: 1540, y: 770, name: 'NOTPETYA', role: 'JUNE 2017', icon: 'disk', at: -100};

const BoardOne: React.FC<SP> = ({s, d}) => {
  const a10 = at(10, s);
  const a11 = at(11, s);
  return (
    <Zoom t0={0} t1={d} c0={[670, 360]} c1={[640, 540]} s0={1.3} s1={1.12}>
      <Stage>
        <Board
          cards={[{...SB, at: 0}, {...EQ, at: a10 + 16}, {...NSA, at: a11 + 8}]}
          links={[
            ['eq', 'sb', a10 + 36],
            ['nsa', 'eq', a11 + 30],
          ]}
        >
          <Marker x={EQ.x} y={EQ.y} rx={CARD_W / 2 + 14} ry={CARD_H / 2 + 14} from={a10 + 66} box seed={1} />
        </Board>
      </Stage>
    </Zoom>
  );
};

const TERM: [string, number][] = [
  ['$ ls Firewall/EXPLOITS/', 4],
  ['EGREGIOUSBLUNDER   ELIGIBLEBACHELOR', 40],
  ['EPICBANANA         EXTRABACON', 46],
  ['ESCALATEPLOWMAN    BANANAGLEE', 52],
  ['', 0],
  ['$ ./extrabacon exec -t 10.1.1.1', 76],
  ['[*] sending payload ...', 96],
  ['[+] success. firewall open.', 110],
];
const Terminal: React.FC<SP> = ({s, d}) => {
  const f = useCurrentFrame();
  const a = at(12, s);
  const last = TERM[7][0];
  const lw = monoW(last, 30);
  return (
    <Cam dur={d} push={[1, 1.06]} focus={[1100, 520]}>
      <Stage>
        <OverShoulder title="terminal · eqgrp-free-file">
          {TERM.map(([l, t0], i) => (
            <text key={i} x={540} y={250 + i * 52} fontFamily={LOOK.mono} fontWeight={700} fontSize={30} fill={i === 7 ? C.white : i === 0 || i === 5 ? '#D8D8DC' : '#9A9AA0'} style={{whiteSpace: 'pre'}}>
              {i === 0 || i === 5 ? typed(l, f, a + t0, 1.6) : f >= a + t0 ? l : ''}
            </text>
          ))}
          <Marker x={540 + lw / 2} y={250 + 7 * 52 - 10} rx={lw / 2 + 18} ry={32} from={a + 118} box seed={5} />
        </OverShoulder>
      </Stage>
    </Cam>
  );
};

const BrokenEnglish: React.FC<SP> = ({s, d}) => {
  const f = useCurrentFrame();
  const a14 = at(14, s);
  // "many many" sits at the end of line 2 (y = 150 + 190 + 62)
  const mx = 620 + 8 * 34 * 0.6;
  const mw = 9 * 34 * 0.6;
  return (
    <Cam dur={d} push={[1, 1.12]} focus={[860, 420]}>
      <Stage>
        <Doc
          title="MESSAGE · THE SHADOW BROKERS"
          lines={['We hack Equation Group.', 'We find many many', 'Equation Group cyber weapons.', 'You see pictures.', 'We give you some files free.', 'You see. This is good proof no?', '', '- theshadowbrokers']}
          reveal={[4, 14, 24, 34, 44, 54, 0, 64]}
          size={34}
          gap={62}
          tilt={-1.5}
        >
          <Marker x={mx + mw / 2 + 4} y={392} rx={mw / 2 + 10} ry={30} from={a14 + 40} box seed={6} />
          <text x={1020} y={414} fontFamily={LOOK.font} fontWeight={700} fontSize={48} fill={C.accent} transform="rotate(-6 1100 400)" opacity={interpolate(f, [a14 + 56, a14 + 64], [0, 1], CL)}>
            AN ACT?
          </text>
        </Doc>
      </Stage>
    </Cam>
  );
};

const Hunt: React.FC<SP> = ({d}) => {
  const f = useCurrentFrame();
  return (
    <Cam dur={d} push={[1.04, 1.1]} focus={[1000, 560]}>
      <Stage>
        <HuntRoom strings={interpolate(f, [10, 80], [0, 1], CL)} />
        <Hero x={640} y={FLOOR} pose="stand" {...OFFICIAL} brow={-0.35} mouth={-0.2} headTilt={-4} seed={1} />
        <Tie x={640} y={FLOOR} />
        <Hero x={860} y={FLOOR} pose="stand" {...OFFICIAL} brow={-0.2} mouth={-0.3} headTilt={-8} seed={2} />
        <Tie x={860} y={FLOOR} />
        <NameTag x={600} y={FLOOR - 390} text="N.S.A. INVESTIGATORS" flip size={30} from={14} />
      </Stage>
    </Cam>
  );
};

const Contractors: React.FC<SP> = ({s, d}) => {
  const a16 = at(16, s);
  const a17 = at(17, s);
  return (
    <Cam dur={d} push={[1, 1.05]} focus={[960, 600]}>
      <Stage>
        <Ground floor={FLOOR} />
        {/* left: a garage full of boxes */}
        <Glow x={480} y={120} r={700} color={C.lamp} opacity={0.18} />
        <Boxes x={470} cols={3} rows={3} />
        <Hero x={300} y={FLOOR} pose="stand" {...PUBLIC} brow={0.4} mouth={-0.25} headTilt={4} seed={3} />
        <EvidenceTag px={330} py={FLOOR - 400} x={120} y={170} name="HAROLD T. MARTIN" sub="ARRESTED · 2016" from={a16 + 6} stampAt={a17 + 24} />
        {/* right: a room, files taken home */}
        <Glow x={1500} y={120} r={700} color={C.lamp} opacity={0.18} />
        <Boxes x={990} cols={1} rows={2} />
        <Desk heroX={1250} />
        <Hero x={1250} y={FLOOR} pose="sit" {...PUBLIC} brow={0.45} mouth={-0.3} headTilt={6} seed={4} />
        <EvidenceTag px={1240} py={FLOOR - 330} x={1130} y={170} name="NGHIA PHO" sub="CHARGED · 2017" from={a16 + 50} stampAt={a17 + 44} />
        {/* the split */}
        <rect x={955} y={0} width={10} height={1080} fill="#000" />
      </Stage>
    </Cam>
  );
};

const Drawer: React.FC<SP> = ({d}) => {
  const f = useCurrentFrame();
  const lift = interpolate(f, [4, 30], [0, 1], EASE);
  return (
    <Cam dur={d} push={[1, 1.12]} focus={[860, 560]}>
      <Stage>
        <FileDrawer lift={lift} tabs={['FIREWALL', 'LINUX', 'SWIFT', 'ODDJOB', 'WINDOWS', 'SOLARIS']} hot={4} />
        <Glow x={860} y={520} r={300} color={C.lamp} opacity={0.35 * lift} />
      </Stage>
    </Cam>
  );
};

// ---------------------------------------------------------------- part II: EternalBlue
const DUMPS: [string, number][] = [
  ['AUG 2016', 130],
  ['OCT 2016', 60],
  ['JAN 2017', 80],
  ['APR 8', 100],
  ['APR 14', 560],
];
const Dumps: React.FC<SP> = ({s, d}) => {
  const f = useCurrentFrame();
  const a = at(19, s);
  const base = 880;
  return (
    <Cam dur={d} push={[1, 1.05]} focus={[1100, 600]}>
      <Stage>
        <Backdrop dark />
        <Glow x={1300} y={200} r={1100} color={C.lamp} opacity={0.18} />
        <text x={300} y={260} fontFamily={LOOK.font} fontWeight={700} fontSize={40} fill="#C8C8CC" letterSpacing={6}>
          FILES RELEASED, BY DUMP
        </text>
        <line x1={300} x2={1780} y1={base} y2={base} stroke="#8A8A90" strokeWidth={3} />
        {DUMPS.map(([label, h], i) => {
          const last = i === DUMPS.length - 1;
          const k = last ? interpolate(f, [a + 64, a + 104], [0, 1], EASE) : interpolate(f, [6 + i * 10, 18 + i * 10], [0, 1], EASE);
          const x = 360 + i * 300;
          return (
            <g key={label}>
              <rect x={x} y={base - h * k} width={160} height={h * k} fill={last ? C.accent : '#BDBDC2'} />
              <text x={x + 80} y={base + 54} textAnchor="middle" fontFamily={LOOK.font} fontWeight={700} fontSize={32} fill="#9A9AA0" letterSpacing={3}>
                {label}
              </text>
              {last ? (
                <text x={x + 160} y={base - h * k - 30} textAnchor="end" fontFamily={LOOK.display} fontSize={42} fill={C.white} letterSpacing={2} opacity={interpolate(f, [a + 96, a + 106], [0, 1], CL)}>
                  LOST IN TRANSLATION
                </text>
              ) : null}
            </g>
          );
        })}
      </Stage>
    </Cam>
  );
};

const EXPLOITS = ['ESTEEMAUDIT', 'ETERNALROMANCE', 'EDUCATEDSCHOLAR', 'EMERALDTHREAD', 'ETERNALCHAMPION', 'ETERNALBLUE'];
const EternalList: React.FC<SP> = ({s, d}) => {
  const a = at(20, s);
  const w = monoW('ETERNALBLUE', 40);
  return (
    <Cam dur={d} push={[1.04, 1.18]} focus={[760, 690]}>
      <Stage>
        <Doc title="windows / exploits" lines={EXPLOITS} reveal={[0, 3, 6, 9, 12, 15]} gap={70} tilt={-1}>
          <Marker x={620 + w / 2} y={676} rx={w / 2 + 20} ry={36} from={a + 40} box seed={7} />
        </Doc>
      </Stage>
    </Cam>
  );
};

const NET: Pt[] = [
  [520, 380],
  [1400, 380],
  [520, 790],
  [1400, 790],
];
const SW: Pt = [960, 585];
const Smb: React.FC<SP> = ({d}) => {
  const f = useCurrentFrame();
  const trips: [number, number, number][] = [
    [0, 3, 6],
    [2, 1, 30],
    [1, 2, 58],
    [3, 0, 80],
  ];
  return (
    <Cam dur={d} push={[1, 1.05]} focus={[960, 585]}>
      <Stage>
        <Backdrop dark />
        <Glow x={960} y={540} r={1000} ry={600} color={C.screen} opacity={0.12} />
        {NET.map(([x, y], i) => (
          <line key={i} x1={x} y1={y + 70} x2={SW[0] + (x < 960 ? -80 : 80)} y2={SW[1]} stroke="#55555A" strokeWidth={5} />
        ))}
        <rect x={SW[0] - 130} y={SW[1] - 36} width={260} height={72} rx={8} fill="#2A2A2E" stroke="#6A6A70" strokeWidth={3} />
        {Array.from({length: 6}, (_, i) => (
          <rect key={i} x={SW[0] - 100 + i * 34} y={SW[1] - 10} width={24} height={20} fill="#141416" />
        ))}
        <text x={SW[0]} y={SW[1] + 80} textAnchor="middle" fontFamily={LOOK.mono} fontWeight={700} fontSize={26} fill="#8A8A90">
          PORT 445
        </text>
        {NET.map(([x, y], i) => (
          <PCIcon key={i} x={x} y={y} s={1.5} state="on" />
        ))}
        {trips.map(([from, to, t0], i) => {
          const u = interpolate(f, [t0, t0 + 40], [0, 1], EASE);
          if (u <= 0 || u >= 1) return null;
          const A: Pt = [NET[from][0], NET[from][1] + 70];
          const B: Pt = [NET[to][0], NET[to][1] + 70];
          const p: Pt = u < 0.5 ? [A[0] + (SW[0] - A[0]) * u * 2, A[1] + (SW[1] - A[1]) * u * 2] : [SW[0] + (B[0] - SW[0]) * (u - 0.5) * 2, SW[1] + (B[1] - SW[1]) * (u - 0.5) * 2];
          return <FolderIcon key={i} x={p[0]} y={p[1]} s={1.3} o={Math.min(1, u * 8, (1 - u) * 8)} />;
        })}
        <text x={960} y={190} textAnchor="middle" fontFamily={LOOK.font} fontWeight={700} fontSize={44} fill="#C8C8CC" letterSpacing={6} opacity={interpolate(f, [8, 18], [0, 1], CL)}>
          WINDOWS FILE SHARING (SMB)
        </text>
      </Stage>
    </Cam>
  );
};

// cable from the left edge into the tower's network port
const cableAt = (u: number): Pt => {
  if (u < 0.6) return [u / 0.6 * 420, 800];
  const v = (u - 0.6) / 0.4;
  const p0: Pt = [420, 800];
  const p1: Pt = [610, 800];
  const p2: Pt = [610, 660];
  return [(1 - v) * (1 - v) * p0[0] + 2 * (1 - v) * v * p1[0] + v * v * p2[0], (1 - v) * (1 - v) * p0[1] + 2 * (1 - v) * v * p1[1] + v * v * p2[1]];
};
const Packet: React.FC<SP> = ({s, d}) => {
  const f = useCurrentFrame();
  const a = at(22, s);
  const arrive = a + 78;
  const u = interpolate(f, [a + 6, arrive], [0, 1], EASE);
  const [px, py] = cableAt(u);
  const open = interpolate(f, [a + 98, a + 106], [0, 1], CL);
  const shackle = interpolate(f, [a + 92, a + 102], [0, 1], EASE);
  return (
    <Cam dur={d} push={[1, 1.08]} focus={[900, 560]}>
      <Stage>
        <Backdrop />
        <Glow x={1120} y={420} r={800} ry={500} color={open > 0.5 ? C.white : C.screen} opacity={0.18} />
        {/* desk */}
        <rect x={300} y={700} width={1400} height={22} fill="#4A4A50" />
        {/* cable */}
        <path d="M0,800 L420,800 Q610,800 610,660" stroke="#3A3A40" strokeWidth={12} fill="none" />
        {/* tower */}
        <rect x={520} y={380} width={180} height={320} fill="#2E2E33" stroke="#55555A" strokeWidth={3} />
        <rect x={540} y={410} width={140} height={22} fill="#1E1E22" />
        <circle cx={610} cy={480} r={12} fill="#55555A" />
        <rect x={582} y={630} width={56} height={40} fill="#141416" stroke="#55555A" strokeWidth={2} />
        {/* monitor */}
        <rect x={800} y={210} width={640} height={420} rx={14} fill="#1E1E22" stroke="#45454B" strokeWidth={3} />
        <rect x={830} y={240} width={580} height={360} fill="#0E0E10" />
        <rect x={1090} y={630} width={60} height={50} fill="#3A3A40" />
        <rect x={1020} y={680} width={200} height={20} fill="#3A3A40" />
        {/* lock screen */}
        <g opacity={1 - open}>
          <path d={`M1090,${380 - shackle * 26} l0,-30 a30,30 0 0 1 60,0 l0,${30 + shackle * 0}`} stroke="#9A9AA0" strokeWidth={10} fill="none" />
          <rect x={1070} y={378} width={100} height={78} rx={8} fill="#9A9AA0" />
          <rect x={1000} y={490} width={240} height={40} fill="#1E1E22" stroke="#55555A" strokeWidth={2} />
          <text x={1120} y={560} textAnchor="middle" fontFamily={LOOK.mono} fontWeight={700} fontSize={22} fill="#7A7A80">
            PASSWORD
          </text>
        </g>
        {/* open shell */}
        <g opacity={open}>
          <text x={860} y={300} fontFamily={LOOK.mono} fontWeight={700} fontSize={26} fill="#D8D8DC">
            C:\Windows\system32&gt;
          </text>
          <text x={860} y={344} fontFamily={LOOK.mono} fontWeight={700} fontSize={26} fill={C.accent}>
            ACCESS: SYSTEM
          </text>
          {Math.floor(f / 10) % 2 === 0 ? <rect x={860} y={366} width={16} height={26} fill={C.white} /> : null}
        </g>
        {/* the packet: a block with notches cut "in the right shape" */}
        {u > 0 && u < 1 ? (
          <g transform={`translate(${px} ${py})`}>
            <Glow x={0} y={0} r={90} color={C.white} opacity={0.4} />
            <path d="M-44,-24 L-14,-24 L-14,-12 L-2,-12 L-2,-24 L44,-24 L44,24 L20,24 L20,12 L8,12 L8,24 L-44,24 Z" fill="#E8E8EA" />
          </g>
        ) : null}
        <Marker x={px} y={py} rx={66} ry={48} from={a + 36} to={arrive - 4} seed={8} />
      </Stage>
    </Cam>
  );
};

const NoNoNo: React.FC<SP> = ({s, d}) => {
  const f = useCurrentFrame();
  const a = at(23, s);
  const xs = [480, 960, 1440];
  const cuts = [a + 14, a + 42, a + 72];
  const labels = ['PASSWORD', 'CLICK', 'WARNING'];
  return (
    <Cam dur={d} push={[1, 1.04]} focus={[960, 540]}>
      <Stage>
        <Backdrop dark />
        <Glow x={960} y={300} r={1100} color={C.lamp} opacity={0.16} />
        {xs.map((x, i) => {
          const o = interpolate(f, [cuts[i] - 14, cuts[i] - 6], [0, 1], CL);
          const k = interpolate(f, [cuts[i], cuts[i] + 10], [0, 1], EASE);
          return (
            <g key={i} opacity={o}>
              <rect x={x - 190} y={330} width={380} height={420} rx={14} fill="#1C1C20" stroke="#3A3A40" strokeWidth={3} />
              {i === 0 ? (
                <g>
                  <rect x={x - 130} y={470} width={260} height={56} rx={6} fill="#0E0E10" stroke="#6A6A70" strokeWidth={3} />
                  {[0, 1, 2, 3, 4].map((j) => (
                    <circle key={j} cx={x - 90 + j * 44} cy={498} r={9} fill="#9A9AA0" />
                  ))}
                </g>
              ) : i === 1 ? (
                <g transform={`translate(${x - 26} ${440}) scale(2.2)`}>
                  <path d="M0,0 L0,44 L12,33 L21,52 L29,48 L20,30 L35,30 Z" fill="#D8D8DC" stroke="#111" strokeWidth={2} strokeLinejoin="round" />
                </g>
              ) : (
                <g>
                  <path d={`M${x},${430} L${x + 80},${570} L${x - 80},${570} Z`} fill="none" stroke="#D8D8DC" strokeWidth={10} strokeLinejoin="round" />
                  <rect x={x - 6} y={475} width={12} height={52} fill="#D8D8DC" />
                  <circle cx={x} cy={548} r={7} fill="#D8D8DC" />
                </g>
              )}
              <text x={x} y={690} textAnchor="middle" fontFamily={LOOK.font} fontWeight={700} fontSize={44} fill="#C8C8CC" letterSpacing={6}>
                {labels[i]}
              </text>
              {k > 0.02 ? (
                <g stroke={C.accent} strokeWidth={12} strokeLinecap="round">
                  <line x1={x - 120} y1={400} x2={x - 120 + 240 * Math.min(1, k * 2)} y2={400 + 200 * Math.min(1, k * 2)} />
                  {k > 0.5 ? <line x1={x + 120} y1={400} x2={x + 120 - 240 * (k - 0.5) * 2} y2={400 + 200 * (k - 0.5) * 2} /> : null}
                </g>
              ) : null}
            </g>
          );
        })}
      </Stage>
    </Cam>
  );
};

const Patch: React.FC<SP> = ({s, d}) => {
  const f = useCurrentFrame();
  const a = at(24, s);
  const [cx, cy] = calCell(14, 2);
  return (
    <Cam dur={d} push={[1, 1.12]} focus={[cx, cy]}>
      <Stage>
        <Calendar month="MARCH 2017" firstCol={2} days={31} hot={14} note={interpolate(f, [a + 20, a + 30], [0, 1], CL)} />
        <Marker x={cx} y={cy} rx={80} ry={66} from={a + 56} seed={9} />
      </Stage>
    </Cam>
  );
};

const Unpatched: React.FC<SP> = ({d}) => {
  const f = useCurrentFrame();
  const cols = 14;
  const rows = 6;
  const shown = interpolate(f, [2, 30], [0, cols * rows], CL);
  const patched = (k: number) => random(`pt${k}`) < 0.22;
  const done = f > 34;
  return (
    <Cam dur={d} push={[1, 1.05]} focus={[960, 540]}>
      <Stage>
        <Backdrop dark />
        <Glow x={960} y={200} r={1100} color={C.lamp} opacity={0.14} />
        {Array.from({length: cols * rows}, (_, k) => {
          if (k >= shown) return null;
          const c = k % cols;
          const r = Math.floor(k / cols);
          const st: PCState = done && patched(k) ? 'lit' : 'dark';
          return <PCIcon key={k} x={250 + c * 109} y={240 + r * 104} s={0.62} state={st} />;
        })}
        <g opacity={interpolate(f, [36, 46], [0, 1], CL)} fontFamily={LOOK.font} fontWeight={700} fontSize={34} letterSpacing={4}>
          <rect x={420} y={884} width={34} height={26} fill="#C8C8CC" />
          <text x={470} y={908} fill="#C8C8CC">
            UPDATED
          </text>
          <rect x={900} y={884} width={34} height={26} fill="#141416" stroke="#55555A" strokeWidth={2} />
          <text x={950} y={908} fill={C.white}>
            NEVER UPDATED: MILLIONS
          </text>
        </g>
      </Stage>
    </Cam>
  );
};

// ---------------------------------------------------------------- part III: WannaCry
const WX = 700;
const Worker: React.FC<SP> = ({s, d}) => {
  const f = useCurrentFrame();
  const a = at(26, s);
  const red = interpolate(f, [a + 84, a + 92], [0, 1], CL);
  const react = interpolate(f, [a + 92, a + 116], [0, 1], EASE);
  return (
    <Cam dur={d} push={[1.15, 1.35]} focus={deskScreen(WX)}>
      <Stage>
        <Office>
          <Desk heroX={WX} red={red} />
          <Hero x={WX} y={FLOOR} pose="sit" {...PUBLIC} brow={0.1 + 0.5 * react} browLift={8 * react} mouth={0.2 - 0.6 * react} mouthOpen={react > 0.3 ? 0.3 : 0} headTilt={-2} />
        </Office>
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
  const a = at(27, s);
  const t0 = a + 8;
  const hop = 7;
  const hitAt = (i: number) => t0 + HOPS[i] * hop;
  return (
    <Cam dur={d} push={[1, 1.06]} focus={[400, 570]}>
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

const fmt = (n: number) => Math.round(n).toLocaleString('en-US');
const World: React.FC<SP> = ({s, d}) => {
  const f = useCurrentFrame();
  const a = at(28, s);
  const k = interpolate(f, [0, a + 90], [0.04, 1], {...CL, easing: Easing.out(Easing.quad)});
  return (
    <Cam dur={d} push={[1, 1.05]} focus={[1100, 420]}>
      <Stage>
        <WorldMap dots={k} />
        {/* fixed HUD slot, bottom left */}
        <rect x={70} y={820} width={560} height={160} rx={8} fill="#000" opacity={0.6} />
        <text x={100} y={884} fontFamily={LOOK.font} fontWeight={700} fontSize={30} fill="#9A9AA0" letterSpacing={4}>
          COMPUTERS HIT
        </text>
        <text x={600} y={886} textAnchor="end" fontFamily={LOOK.display} fontSize={52} fill={C.white} letterSpacing={2}>
          {fmt(200000 * k)}
        </text>
        <text x={100} y={950} fontFamily={LOOK.font} fontWeight={700} fontSize={30} fill="#9A9AA0" letterSpacing={4}>
          COUNTRIES
        </text>
        <text x={600} y={952} textAnchor="end" fontFamily={LOOK.display} fontSize={52} fill={C.white} letterSpacing={2}>
          {fmt(150 * k)}
        </text>
      </Stage>
    </Cam>
  );
};

const Divert: React.FC<SP> = ({s, d}) => {
  const f = useCurrentFrame();
  const a = at(29, s);
  // the ambulance slows at the entrance, then drives on past it
  const x = interpolate(f, [0, 40, 66, d], [-300, 900, 1160, 2300], {...CL, easing: Easing.inOut(Easing.sin)});
  return (
    <Cam dur={d} push={[1, 1.05]} focus={[1100, 700]}>
      <Stage>
        <Hospital divert={interpolate(f, [a + 20, a + 26], [0, 1], CL)} />
        <Ambulance x={x} y={950} s={0.9} />
      </Stage>
    </Cam>
  );
};

const HX = 760;
const Researcher: React.FC<SP> = ({d}) => (
  <Cam dur={d} push={[1.2, 1.3]} focus={[900, 560]}>
    <Stage>
      <Bedroom>
        <Desk heroX={HX} lamp={0.8} />
        <Hero x={HX} y={FLOOR} pose="sit" brow={-0.2} browLift={2} mouth={0.05} headTilt={-3} />
        <NameTag x={HX + 50} y={FLOOR - 380} text="MARCUS HUTCHINS, 22" size={36} from={8} />
      </Bedroom>
    </Stage>
  </Cam>
);

const DOMAIN = 'iuqerfsodp9ifjaposdfjhgosurijfaewrwergwea.com';
const KillSwitch: React.FC<SP> = ({d}) => {
  const f = useCurrentFrame();
  const click = 30;
  const done = f >= click + 4;
  const cur: Pt = [interpolate(f, [6, click - 4], [1100, 1460], EASE), interpolate(f, [6, click - 4], [780, 590], EASE)];
  const chart = interpolate(f, [click + 6, d - 6], [0, 1], CL);
  const pts = Array.from({length: 41}, (_, i) => {
    const u = i / 40;
    const v = u < 0.55 ? Math.pow(u / 0.55, 1.6) : Math.max(0, 1 - (u - 0.55) * 6);
    return [960 + u * 760, 820 - v * 130] as Pt;
  }).slice(0, Math.max(2, Math.round(chart * 41)));
  return (
    <Cam dur={d} push={[1, 1.06]} focus={[900, 520]}>
      <Stage>
        <OverShoulder title="REGISTER A DOMAIN" light={C.lamp}>
          <text x={540} y={250} fontFamily={LOOK.font} fontWeight={700} fontSize={30} fill="#9A9AA0" letterSpacing={4}>
            DOMAIN
          </text>
          <rect x={530} y={270} width={1200} height={66} fill="#1A1A1E" stroke="#55555A" strokeWidth={2} />
          <text x={550} y={314} fontFamily={LOOK.mono} fontWeight={700} fontSize={26} fill={C.white}>
            {DOMAIN}
          </text>
          <text x={540} y={410} fontFamily={LOOK.font} fontWeight={700} fontSize={30} fill="#9A9AA0" letterSpacing={4}>
            {done ? 'STATUS: REGISTERED' : 'STATUS: AVAILABLE'}
          </text>
          <text x={540} y={490} fontFamily={LOOK.font} fontWeight={700} fontSize={30} fill="#9A9AA0" letterSpacing={4}>
            PRICE
          </text>
          <text x={560} y={590} fontFamily={LOOK.display} fontSize={86} fill={C.white} letterSpacing={2}>
            $10.69
          </text>
          <rect x={1300} y={540} width={340} height={80} rx={10} fill={done ? '#55555A' : '#D8D8DC'} />
          <text x={1470} y={593} textAnchor="middle" fontFamily={LOOK.font} fontWeight={700} fontSize={36} fill={INK} letterSpacing={4}>
            {done ? 'DONE' : 'REGISTER'}
          </text>
          {/* new infections per hour */}
          {chart > 0 ? (
            <g>
              <text x={960} y={672} fontFamily={LOOK.font} fontWeight={700} fontSize={24} fill="#9A9AA0" letterSpacing={3}>
                NEW INFECTIONS
              </text>
              <line x1={960} x2={1720} y1={822} y2={822} stroke="#55555A" strokeWidth={2} />
              <path d={'M' + pts.map((p) => p.join(',')).join(' L')} stroke={C.white} strokeWidth={4} fill="none" />
            </g>
          ) : null}
          <Marker x={680} y={562} rx={138} ry={52} from={44} box seed={10} />
          <g transform={`translate(${cur[0]} ${cur[1]}) scale(${f >= click && f < click + 4 ? 0.9 : 1})`}>
            <path d="M0,0 L0,44 L12,33 L21,52 L29,48 L20,30 L35,30 Z" fill="#F2F2F2" stroke="#111" strokeWidth={3} strokeLinejoin="round" />
          </g>
        </OverShoulder>
      </Stage>
    </Cam>
  );
};

const Ukraine: React.FC<SP> = ({s, d}) => {
  const f = useCurrentFrame();
  const a31 = at(31, s);
  const a32 = at(32, s);
  const grey = interpolate(f, [a31, a31 + 36], [0, 1], CL);
  const hl = interpolate(f, [a32, a32 + 20], [0, 1], CL);
  const [ux, uy] = UKRAINE_C;
  return (
    <Zoom t0={a32 - 8} t1={a32 + 46} c0={[960, 500]} c1={[ux, uy + 20]} s0={1} s1={3}>
      <Stage>
        <WorldMap dots={1} dotsGrey={grey} ukraine={hl}>
          {f > a32 + 20
            ? [0, 1, 2].map((i) => {
                const ph = ((f - a32 - 20 + i * 15) % 45) / 45;
                return <circle key={i} cx={ux} cy={uy} r={6 + ph * 40} fill="none" stroke={C.accent} strokeWidth={2} opacity={(1 - ph) * 0.9} />;
              })
            : null}
          {f > a32 + 20 ? <circle cx={ux} cy={uy} r={4} fill={C.accent} /> : null}
          <text x={ux + 26} y={uy + 40} fontFamily={LOOK.display} fontSize={22} fill={C.accent} letterSpacing={1.5} opacity={interpolate(f, [a32 + 76, a32 + 84], [0, 1], CL)}>
            NOTPETYA
          </text>
        </WorldMap>
      </Stage>
    </Zoom>
  );
};

const NOTE = [
  'If you see this text, then your files are no longer',
  'accessible. You might have been looking for a way',
  'to recover your files. Do not waste your time.',
  '',
  'Send $300 worth of Bitcoin to the address below.',
  '',
  'Your personal installation key:',
];
const NotPetya: React.FC<SP> = ({d}) => {
  const f = useCurrentFrame();
  const key = Array.from({length: 36}, (_, i) => 'ABCDEFGHJKLMNPQRSTUVWXYZ0123456789'[Math.floor(random(`k${i}`) * 34)]).join('');
  return (
    <Cam dur={d} push={[1, 1.06]} focus={[760, 300]}>
      <Stage>
        <Monitor bg="#060607" light={C.accent}>
          <text x={300} y={250} fontFamily={LOOK.mono} fontWeight={700} fontSize={36} fill={C.accent}>
            {typed('Ooops, your important files are encrypted.', f, 0, 3)}
          </text>
          {NOTE.map((l, i) => (
            <text key={i} x={300} y={330 + i * 50} fontFamily={LOOK.mono} fontWeight={700} fontSize={28} fill="#C8C8CC" opacity={interpolate(f, [8 + i * 3, 12 + i * 3], [0, 1], CL)}>
              {l}
            </text>
          ))}
          <text x={300} y={700} fontFamily={LOOK.mono} fontWeight={700} fontSize={28} fill="#D8D8DC" opacity={interpolate(f, [30, 34], [0, 1], CL)}>
            {key}
          </text>
          {Math.floor(f / 10) % 2 === 0 ? <rect x={300} y={740} width={16} height={28} fill="#C8C8CC" /> : null}
        </Monitor>
      </Stage>
    </Cam>
  );
};

const Wipe: React.FC<SP> = ({s, d}) => {
  const f = useCurrentFrame();
  const a = at(34, s);
  const wipe = interpolate(f, [a, a + 52], [0, 1], CL);
  const arm = Math.sin(f * 0.9) * 6 + interpolate(wipe, [0, 1], [0, 8]);
  return (
    <Cam dur={d} push={[1, 1.06]} focus={[900, 560]}>
      <Stage>
        <Disk wipe={wipe} arm={arm} />
        <Stamp x={1300} y={918} text="NO WAY BACK" size={34} rot={-6} o={interpolate(f, [a + 56, a + 60], [0, 1], CL)} />
      </Stage>
    </Cam>
  );
};

const Port: React.FC<SP> = ({s, d}) => {
  const a = at(35, s);
  return (
    <Zoom t0={a + 36} t1={a + 100} c0={[740, 580]} c1={[1180, 580]} s0={1.3} s1={1.3}>
      <Stage>
        <PortSet />
        {/* screens on the bridge and in the plant: the infection's red */}
        <rect x={1010} y={540} width={70} height={30} fill={C.accent} opacity={0.75} />
        <Glow x={1045} y={555} r={70} color={C.accent} opacity={0.5} />
        <rect x={1644} y={560} width={50} height={40} fill={C.accent} opacity={0.75} />
        <Glow x={1669} y={580} r={60} color={C.accent} opacity={0.5} />
      </Stage>
    </Zoom>
  );
};

const COSTS: [string, number][] = [
  ['MERCK', 870],
  ['FEDEX (TNT)', 400],
  ['MAERSK', 300],
  ['MONDELEZ', 188],
];
const Damage: React.FC<SP> = ({s, d}) => {
  const f = useCurrentFrame();
  const a = at(36, s);
  const px = 1200 / 10000;
  const total = interpolate(f, [a + 26, a + 66], [0, 1], EASE);
  return (
    <Cam dur={d} push={[1, 1.04]} focus={[960, 560]}>
      <Stage>
        <Backdrop dark />
        <Glow x={960} y={200} r={1100} color={C.lamp} opacity={0.16} />
        <text x={180} y={250} fontFamily={LOOK.font} fontWeight={700} fontSize={40} fill="#C8C8CC" letterSpacing={6}>
          NOTPETYA · ESTIMATED COST, US DOLLARS
        </text>
        {COSTS.map(([name, m], i) => {
          const k = interpolate(f, [4 + i * 6, 16 + i * 6], [0, 1], EASE);
          const y = 330 + i * 86;
          return (
            <g key={name} opacity={Math.min(1, k * 2)}>
              <text x={530} y={y + 40} textAnchor="end" fontFamily={LOOK.font} fontWeight={700} fontSize={36} fill="#C8C8CC" letterSpacing={3}>
                {name}
              </text>
              <rect x={560} y={y} width={m * px * k} height={54} fill="#BDBDC2" />
              <text x={560 + m * px + 20} y={y + 42} fontFamily={LOOK.display} fontSize={40} fill={C.white}>
                {`$${m}M`}
              </text>
            </g>
          );
        })}
        <text x={530} y={810} textAnchor="end" fontFamily={LOOK.font} fontWeight={700} fontSize={40} fill={C.white} letterSpacing={3}>
          TOTAL
        </text>
        <rect x={560} y={760} width={1200 * total} height={74} fill={C.accent} />
        <text x={560} y={730} fontFamily={LOOK.display} fontSize={60} fill={C.white} letterSpacing={2} opacity={interpolate(f, [a + 50, a + 60], [0, 1], CL)}>
          ≈ $10,000,000,000
        </text>
      </Stage>
    </Cam>
  );
};

// ---------------------------------------------------------------- the end
const BoardEnd: React.FC<SP> = ({s, d}) => {
  const f = useCurrentFrame();
  const a37 = at(37, s);
  const a38 = at(38, s);
  const dim = interpolate(f, [a37 + 30, a37 + 70], [0, 1], EASE);
  return (
    <Cam dur={d} push={[1, 1.2]} focus={[SB.x, SB.y + 40]}>
      <Stage>
        <Board
          cards={[EQ, NSA, {...SB, dim, stamp: 'UNKNOWN', stampAt: a38 + 28}, {...EB, at: 2}, {...WC, at: 12}, {...NP, at: 22}]}
          links={[
            ['nsa', 'eq', -100],
            ['eq', 'sb', -100],
            ['sb', 'eb', 8],
            ['eb', 'wc', 22],
            ['eb', 'np', 32],
          ]}
        />
      </Stage>
    </Cam>
  );
};

const OldMachine: React.FC<SP> = ({s, d}) => {
  const f = useCurrentFrame();
  const a = at(39, s);
  // the link light flickers with traffic, never steady
  const led = random(`led${Math.floor(f / 4)}`) > 0.45 ? 1 : 0;
  return (
    <Cam dur={d} push={[1, 1.16]} focus={[1200, 560]}>
      <Stage>
        <BackRoom led={led} />
        <Marker x={BACK_LED[0]} y={BACK_LED[1]} rx={40} ry={40} from={a + 70} seed={11} />
      </Stage>
    </Cam>
  );
};

// the headquarters again, closer; its windows go dark one by one
const HQEnd: React.FC<SP> = ({d}) => {
  const f = useCurrentFrame();
  return (
    <Cam dur={d} push={[1.15, 1.3]} focus={[900, 560]}>
      <Stage>
        <HQ lit={interpolate(f, [10, d - 20], [0.8, 0.1], CL)} />
      </Stage>
    </Cam>
  );
};

// ---------------------------------------------------------------- shot list: [film frame, scene]
const L = (n: number) => lineAt(n) - 6;
const CH = (n: number) => lineEnd(n) + 2; // chapter card in the pause after line n
const SHOTS: [number, React.FC<SP>][] = [
  [0, HQShot],
  [L(2), Post],
  [L(4), NameDrop],
  [L(5), Files],
  [L(6), Auction],
  [L(9), Free],
  [CH(9), chapter('PART I', 'THE WEAPONS')],
  [lineAt(10) - 2, BoardOne],
  [L(12), Terminal],
  [L(13), BrokenEnglish],
  [L(15), Hunt],
  [L(16), Contractors],
  [L(18), Drawer],
  [CH(18), chapter('PART II', 'ETERNALBLUE')],
  [lineAt(19) - 2, Dumps],
  [L(20), EternalList],
  [L(21), Smb],
  [L(22), Packet],
  [L(23), NoNoNo],
  [L(24), Patch],
  [L(25), Unpatched],
  [CH(25), chapter('PART III', 'WANNACRY')],
  [lineAt(26) - 2, Worker],
  [L(27), Spread],
  [L(28), World],
  [L(29), Divert],
  [L(30), Researcher],
  [lineAt(30) + 60, KillSwitch],
  [L(31), Ukraine],
  [L(33), NotPetya],
  [L(34), Wipe],
  [L(35), Port],
  [L(36), Damage],
  [L(37), BoardEnd],
  [L(39), OldMachine],
  [L(40), HQEnd],
];
export const SHOT_COUNT = SHOTS.length;
export const SHOT_STARTS = SHOTS.map((s) => s[0]);

const NARRATOR: [number, number, string][] = [
  [lineAt(1) + 6, lineEnd(1) + 10, 'Fort Meade, Maryland · N.S.A. headquarters'],
  [lineAt(2), lineEnd(2) + 8, 'August 13, 2016'],
  [lineAt(7), lineEnd(7) + 6, 'Then worth about half a billion dollars'],
  [lineAt(10) + 18, lineEnd(10) + 6, 'Named by Kaspersky Lab, 2015'],
  [lineAt(15), lineEnd(15), 'Fort Meade · 2016 to 2017'],
  [lineAt(19), lineEnd(19), 'April 14, 2017'],
  [lineAt(26), lineEnd(26), 'May 12, 2017 · a Friday'],
  [lineAt(27), lineEnd(27), 'A worm: it copies itself onward'],
  [lineAt(29), lineEnd(29), 'NHS England · 19,000 appointments cancelled'],
  [lineAt(30), lineAt(30) + 58, 'Ilfracombe, England · the same day'],
  [lineAt(32), lineEnd(32), 'June 27, 2017 · Ukraine'],
  [lineAt(35), lineEnd(35), 'Maersk · 45,000 PCs rebuilt'],
  [lineAt(37), lineEnd(37), 'Last post · autumn 2017'],
  [lineAt(39), lineEnd(39), 'EternalBlue · still used in attacks today'],
];

export const ShadowbrokersFilm: React.FC = () => (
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
      <TitleCard word="LEAKED." line="Every secret weapon is a flaw someone else can find." accentLine="Patch it." />
    </Sequence>
    <Narrator lines={NARRATOR} />
    <Letterbox />
    <ShadowbrokersSound />
  </AbsoluteFill>
);

export const FilmShadowbrokers: React.FC = () => {
  applyLook(LOOKS.documentary);
  return (
    <LookFx look="documentary">
      <ShadowbrokersFilm />
    </LookFx>
  );
};
