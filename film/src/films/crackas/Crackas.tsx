import React from 'react';
import {AbsoluteFill, Easing, interpolate, Sequence, useCurrentFrame} from 'remotion';
import {applyLook, C, FLOOR, LOOK} from '../../theme';
import {LOOKS} from '../../looks';
import {LookFx} from '../../components/LookFx';
import {Hero} from '../../components/Hero';
import {Cam, Letterbox, Narrator, Stage} from '../../components/Hud';
import {Backdrop, Glow, Marker} from '../../components/Primitives';
import {TitleCard} from '../../components/TitleCard';
import voice from '../../../public/voice/crackas.json';
import {CrackasSound} from './Sound';
import {
  Arsenal,
  Bedroom,
  Board,
  Card,
  CARD_H,
  CARD_W,
  CaseFolder,
  CENTER,
  CENTER_H,
  CENTER_W,
  Court,
  Cursor,
  Desk,
  DockRail,
  Doc,
  Hallway,
  HelpDesk,
  HoodBack,
  HoodRim,
  INBOX_ROW_H,
  InboxList,
  Lobby,
  Monitor,
  monoW,
  PhoneInHand,
  Street,
  Tie,
  WallSign,
} from './props';

// ---------------------------------------------------------------- timing (all from the narration)
export const VOICE_AT = 20;
export const lineAt = (n: number) => voice.lines[n - 1].startFrame + VOICE_AT;
export const lineEnd = (n: number) => voice.lines[n - 1].endFrame + VOICE_AT;
export const TITLE_AT = Math.round(voice.duration * 30) + VOICE_AT + 20;
export const CRACKAS_DURATION = TITLE_AT + 360;

const EASE = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic)} as const;
const CL = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

type SP = {s: number; d: number};
const at = (n: number, s: number) => lineAt(n) - s;

// cast codes: Kane = light clay + grey hoodie, cold screen light;
// help-desk staff = mid clay + headset, warm overhead light; officials = dark clay + tie; police = caps.
const HELP = {fill: '#8E8E94', backFill: '#66666C'};
const OFFICIAL = {fill: '#7A7A80', backFill: '#5C5C62'};
const POLICE = {fill: '#9A9AA0', backFill: '#6E6E74'};

// ---------------------------------------------------------------- small shared pieces
const NameTag: React.FC<{x: number; y: number; text: string; from?: number; flip?: boolean; size?: number}> = ({x, y, text, from = 0, flip = false, size = 40}) => {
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

// Kane in his hoodie
const Kane: React.FC<{x: number; sit?: boolean; phone?: number; brow?: number; mouth?: number; browLift?: number; headTilt?: number; pose?: 'sit' | 'type' | 'stand' | 'walk'; runPhase?: number; hood?: boolean}> = ({
  x,
  sit = true,
  phone = 0,
  brow = 0,
  mouth = 0,
  browLift = 0,
  headTilt = 0,
  pose,
  runPhase = 0,
  hood = true,
}) => {
  const p = pose ?? (sit ? 'sit' : 'stand');
  const seated = p === 'sit' || p === 'type';
  return (
    <g>
      {hood ? <HoodBack x={x} y={FLOOR} sit={seated} /> : null}
      <Hero x={x} y={FLOOR} pose={p} phone={phone} brow={brow} mouth={mouth} browLift={browLift} headTilt={headTilt} runPhase={runPhase} typeSpeed={0.6} />
      {hood ? <HoodRim x={x} y={FLOOR} sit={seated} /> : null}
    </g>
  );
};

// A screen seen over someone's shoulder. Children draw in screen space (x 420..1780, y 130..860).
const OverShoulder: React.FC<{title: string; who: 'kane' | 'agent'; children?: React.ReactNode}> = ({title, who, children}) => {
  const f = useCurrentFrame();
  const light = who === 'kane' ? C.screen : C.lamp;
  return (
    <g>
      <Backdrop dark />
      <Glow x={1100} y={500} r={1100} ry={650} color={light} opacity={0.14 + 0.01 * Math.sin(f * 0.3)} />
      <rect x={400} y={110} width={1400} height={770} rx={18} fill="#1E1E22" stroke="#34343A" strokeWidth={3} />
      <rect x={420} y={130} width={1360} height={730} fill="#0F0F12" />
      <rect x={420} y={130} width={1360} height={54} fill="#1A1A1E" />
      <text x={456} y={167} fontFamily={LOOK.mono} fontWeight={700} fontSize={26} fill="#7A7A80">
        {title}
      </text>
      {children}
      {/* the viewer, from behind: shoulders, head, rim-lit by the screen */}
      <ellipse cx={260} cy={1180} rx={430} ry={300} fill={who === 'kane' ? '#2A2A2F' : '#2E2E33'} />
      {who === 'kane' ? <circle cx={300} cy={830} r={250} fill="#2A2A2F" /> : null}
      <circle cx={300} cy={850} r={210} fill="#3A3A3F" />
      <path d="M380,650 A210,210 0 0 1 505,820" stroke={light} strokeWidth={6} fill="none" opacity={0.5} />
      {who === 'kane' ? (
        <path d="M70,780 A250,250 0 0 1 520,700" stroke="#2A2A2F" strokeWidth={60} fill="none" strokeLinecap="round" />
      ) : (
        <g>
          <path d="M120,800 Q300,560 480,800" stroke="#1E1E22" strokeWidth={22} fill="none" strokeLinecap="round" />
          <ellipse cx={480} cy={850} rx={34} ry={56} fill="#1E1E22" />
          <path d="M480,900 Q560,960 640,930" stroke="#1E1E22" strokeWidth={10} fill="none" strokeLinecap="round" />
        </g>
      )}
    </g>
  );
};

// ---------------------------------------------------------------- cold open
const BRENNAN_MAIL = [
  ['Family', 'Dinner on Sunday?', '18:02'],
  ['Golf club', 'Saturday tee time', '16:40'],
  ['Bank', 'Your statement is ready', '11:15'],
  ['Me', 'Re: SF-86 draft', 'Tue'],
  ['Travel', 'Your trip itinerary', 'Mon'],
];
const STATUS = 'Last sign-in: new device · England';

const ColdInbox: React.FC<SP> = ({s, d}) => {
  const f = useCurrentFrame();
  const a = at(1, s);
  const sw = monoW(STATUS, 30);
  const o = interpolate(f, [a + 50, a + 60], [0, 1], CL);
  return (
    <Cam dur={d} push={[1, 1.1]} focus={[700, 150]}>
      <Stage>
        <Monitor title="MAIL · J. BRENNAN (PERSONAL)">
          <InboxList rows={BRENNAN_MAIL} reveal={4} />
          <g opacity={o}>
            <rect x={280} y={760} width={1360} height={80} fill="#18181C" />
            <text x={320} y={810} fontFamily={LOOK.mono} fontWeight={700} fontSize={30} fill="#E8E8EA">
              {STATUS}
            </text>
          </g>
          <Marker x={320 + sw / 2} y={800} rx={sw / 2 + 18} ry={34} from={a + 80} box seed={2} />
        </Monitor>
      </Stage>
    </Cam>
  );
};

const NoVirus: React.FC<SP> = ({s, d}) => {
  const f = useCurrentFrame();
  const a = at(2, s);
  const words: [string, number][] = [
    ['VIRUS', a + 2],
    ['EXPLOIT', a + 30],
    ['PHONE CALL', a + 56],
  ];
  const strike = (i: number, from: number) => {
    const k = interpolate(f, [from, from + 8], [0, 1], EASE);
    if (k < 0.02) return null;
    const y = 340 + i * 150 - 28;
    const w = monoW(words[i][0], 72) + 30;
    return <line x1={605} y1={y} x2={605 + w * k} y2={y - 6 * k} stroke={C.accent} strokeWidth={10} strokeLinecap="round" />;
  };
  const pw = monoW('PHONE CALL', 72);
  return (
    <Cam dur={d} push={[1, 1.06]} focus={[860, 560]}>
      <Stage>
        <Doc title="HOW THEY GOT IN" lines={words.map((w) => w[0])} reveal={words.map((w) => w[1])} size={72} gap={150} tilt={-1.5}>
          {strike(0, a + 18)}
          {strike(1, a + 46)}
          <Marker x={620 + pw / 2} y={340 + 300 - 24} rx={pw / 2 + 22} ry={52} from={a + 70} box seed={3} />
        </Doc>
      </Stage>
    </Cam>
  );
};

const Folder: React.FC<SP> = ({s, d}) => {
  const f = useCurrentFrame();
  const a = at(3, s);
  return (
    <Cam dur={d} push={[1, 1.07]} focus={[900, 600]}>
      <Stage>
        <CaseFolder word="CRACKAS WITH ATTITUDE" name={interpolate(f, [a + 30, a + 66], [0, 1], CL)} lines={['MEMBERS: TEENAGERS · UK AND USA', 'ACTIVE:  2015 TO 2016']} />
      </Stage>
    </Cam>
  );
};

const LobbyShot: React.FC<SP> = ({d}) => {
  const f = useCurrentFrame();
  const walk = interpolate(f, [0, d - 10], [0, 1], EASE);
  const x = interpolate(walk, [0, 1], [260, 800]);
  const DK = 1340; // the front desk
  return (
    <Cam dur={d} push={[1.05, 1.15]} focus={[960, 620]}>
      <Stage>
        <Lobby />
        <Hero x={DK} y={FLOOR} pose="stand" {...HELP} headphones brow={-0.2} mouth={0.5} facing={-1} />
        {/* the desk front covers the receptionist's legs */}
        <rect x={DK - 260} y={FLOOR - 170} width={520} height={170} fill="#3A3A40" />
        <rect x={DK - 280} y={FLOOR - 186} width={560} height={20} fill="#55555A" />
        <text x={DK} y={FLOOR - 70} textAnchor="middle" fontFamily={LOOK.font} fontWeight={700} fontSize={36} fill="#C8C8CC" letterSpacing={8}>
          FRONT DESK
        </text>
        <Kane x={x} pose="walk" runPhase={f * 0.14} sit={false} brow={-0.1} mouth={0.15} />
      </Stage>
    </Cam>
  );
};

// ---------------------------------------------------------------- the evidence board
const A: Card = {id: 'a', x: 330, y: 330, name: 'BRENNAN', role: 'CIA DIRECTOR', at: -100};
const B: Card = {id: 'b', x: 330, y: 770, name: 'JOHNSON', role: 'HOMELAND SEC.', at: -100};
const Cc: Card = {id: 'c', x: 1590, y: 330, name: 'GIULIANO', role: 'FBI DEPUTY', at: -100};
const D: Card = {id: 'd', x: 1590, y: 770, name: 'CLAPPER', role: 'SPY CHIEF', at: -100};
const F: Card = {id: 'f', x: 960, y: 800, name: 'FBI STAFF', role: '20,000 NAMES', at: -100, kind: 'grid'};

// Ken Burns pan + zoom: the frame centre travels from c0 to c1 while the scale goes s0 -> s1.
const Pan: React.FC<{dur: number; c0: [number, number]; c1: [number, number]; s0: number; s1: number; children: React.ReactNode}> = ({dur, c0, c1, s0, s1, children}) => {
  const f = useCurrentFrame();
  const k = interpolate(f, [0, dur], [0, 1], EASE);
  const sc = s0 + (s1 - s0) * k;
  const cx = c0[0] + (c1[0] - c0[0]) * k;
  const cy = c0[1] + (c1[1] - c0[1]) * k;
  return <AbsoluteFill style={{transformOrigin: '0px 0px', transform: `translate(${960 - cx * sc}px, ${540 - cy * sc}px) scale(${sc})`}}>{children}</AbsoluteFill>;
};

const BoardFirst: React.FC<SP> = ({s, d}) => {
  const a = at(5, s);
  return (
    <Pan dur={d} c0={[640, 470]} c1={[470, 390]} s0={1.25} s1={1.5}>
      <Stage>
        <Board cards={[{...A, at: a + 10}]} />
        <Marker x={A.x} y={A.y} rx={CARD_W / 2 + 14} ry={CARD_H / 2 + 14} from={a + 58} box seed={1} />
      </Stage>
    </Pan>
  );
};

const MONTHS = ['OCT', 'NOV', 'DEC', 'JAN', 'FEB'];
const BoardMonths: React.FC<SP> = ({s, d}) => {
  const f = useCurrentFrame();
  const a = at(28, s);
  const m = Math.min(4, Math.floor(interpolate(f, [6, d - 10], [0, 4.99], CL)));
  return (
    <Cam dur={d} push={[1, 1.05]} focus={[960, 500]}>
      <Stage>
        <Board cards={[A, {...B, at: a + 74}, {...Cc, at: a + 100}]} strings center={1} month={MONTHS[m]} />
      </Stage>
    </Cam>
  );
};

const BoardAll: React.FC<SP> = ({s, d}) => {
  const a = at(31, s);
  const cw = CENTER_W;
  const ch = CENTER_H;
  return (
    <Cam dur={d} push={[1, 1.1]} focus={[CENTER[0], 520]}>
      <Stage>
        <Board
          cards={[A, B, Cc, {...D, at: 6}, {...F, at: 22}]}
          strings
          center={1}
          centerLines={[
            ['· A HELP DESK', a + 112],
            ['· A SCRIPT', a + 150],
            ['· A VOICE THAT SOUNDED SURE', a + 186],
          ]}
        />
        <Marker x={CENTER[0]} y={CENTER[1]} rx={cw / 2 + 14} ry={ch / 2 + 14} from={a + 70} box seed={4} />
      </Stage>
    </Cam>
  );
};

// ---------------------------------------------------------------- the password
const Login: React.FC<SP> = ({s, d}) => {
  const f = useCurrentFrame();
  const a7 = at(7, s);
  const erase = Math.round(interpolate(f, [a7 + 10, a7 + 22], [12, 0], CL));
  const retype = Math.round(interpolate(f, [a7 + 26, a7 + 40], [0, 10], CL));
  const dots = f < a7 + 24 ? erase : retype;
  const note = interpolate(f, [a7 + 40, a7 + 48], [0, 1], CL);
  const msg = 'CHANGED BY: SUPPORT DESK';
  const mw = monoW(msg, 32);
  return (
    <Cam dur={d} push={[1, 1.08]} focus={[960, 620]}>
      <Stage>
        <Backdrop dark />
        <Glow x={960} y={500} r={900} ry={600} color={C.screen} opacity={0.18} />
        <rect x={640} y={170} width={640} height={720} rx={18} fill="#16161A" stroke="#3A3A40" strokeWidth={3} />
        {/* padlock */}
        <path d="M925,290 L925,262 A35,35 0 0 1 995,262 L995,290" stroke="#9A9AA0" strokeWidth={10} fill="none" />
        <rect x={905} y={288} width={110} height={84} rx={10} fill="#9A9AA0" />
        <text x={960} y={450} textAnchor="middle" fontFamily={LOOK.font} fontWeight={700} fontSize={40} fill="#E8E8EA" letterSpacing={6}>
          SIGN IN
        </text>
        <rect x={700} y={490} width={520} height={74} rx={8} fill="#0E0E11" stroke="#45454B" strokeWidth={2} />
        <text x={726} y={539} fontFamily={LOOK.mono} fontWeight={700} fontSize={30} fill="#C8C8CC">
          j.brennan
        </text>
        <rect x={700} y={590} width={520} height={74} rx={8} fill="#0E0E11" stroke="#45454B" strokeWidth={2} />
        <text x={726} y={642} fontFamily={LOOK.mono} fontWeight={700} fontSize={34} fill="#C8C8CC" letterSpacing={4}>
          {'●'.repeat(dots)}
        </text>
        <rect x={700} y={690} width={520} height={70} rx={8} fill="#3A3A40" />
        <text x={960} y={737} textAnchor="middle" fontFamily={LOOK.font} fontWeight={700} fontSize={32} fill="#E8E8EA" letterSpacing={4}>
          PASSWORD CHANGED
        </text>
        <g opacity={note}>
          <text x={960} y={830} textAnchor="middle" fontFamily={LOOK.mono} fontWeight={700} fontSize={32} fill="#E8E8EA">
            {msg}
          </text>
        </g>
        <Marker x={960} y={819} rx={mw / 2 + 16} ry={32} from={a7 + 52} box seed={5} />
      </Stage>
    </Cam>
  );
};

// ---------------------------------------------------------------- part I: the call
const StreetShot: React.FC<SP> = ({d}) => (
  <Cam dur={d} push={[1, 1.22]} focus={[995, 575]}>
    <Stage>
      <Street />
    </Stage>
  </Cam>
);

const KX = 760; // Kane's chair in the bedroom
const BedroomShot: React.FC<SP> = ({s, d}) => {
  const f = useCurrentFrame();
  const a10 = at(10, s);
  const ph = interpolate(f, [a10 + 4, a10 + 34], [0, 1], EASE);
  return (
    <Cam dur={d} push={[1.15, 1.3]} focus={[880, 640]}>
      <Stage>
        <Bedroom>
          <Desk heroX={KX} laptop />
          <Kane x={KX} phone={ph} brow={-0.15} mouth={0.05} />
        </Bedroom>
        <NameTag x={KX - 30} y={FLOOR - 340} text="KANE GAMBLE, 15" from={at(9, s) + 4} flip />
      </Stage>
    </Cam>
  );
};

const Notepad: React.FC<SP> = ({s, d}) => {
  const a = at(11, s);
  const pre = monoW('CARRIER: ', 48);
  const vw = monoW('VERIZON', 48);
  return (
    <Cam dur={d} push={[1, 1.08]} focus={[900, 460]}>
      <Stage>
        <Doc title="TARGET" lines={['NAME:    J. BRENNAN', '', 'MOBILE:  ??? ??? ????', '', 'CARRIER: VERIZON']} reveal={[0, 0, a + 14, 0, a + 50]} size={48} gap={70} hand={false} tilt={-2} />
        <g transform="rotate(-2 960 540)">
          <Marker x={620 + pre + vw / 2} y={340 + 4 * 70 - 17} rx={vw / 2 + 18} ry={38} from={a + 70} box seed={2} />
        </g>
      </Stage>
    </Cam>
  );
};

// two halves of one call: Kane (cold, left) and the help desk (warm, right)
const SplitCall: React.FC<SP> = ({s, d}) => {
  const f = useCurrentFrame();
  const a = at(12, s);
  const ring = interpolate(f, [a + 6, a + 20], [0, 1], EASE);
  const HX = 760; // worker's chair (mirrored)
  return (
    <Cam dur={d} push={[1, 1.04]} focus={[960, 600]}>
      <Stage>
        <svg x={0} y={0} width={960} height={1080} viewBox="450 160 800 900">
          <Bedroom window={false}>
            <Desk heroX={KX} laptop />
            <Kane x={KX} phone={1} brow={-0.2} mouth={0.1} />
          </Bedroom>
        </svg>
        <svg x={960} y={0} width={960} height={1080} viewBox="600 160 800 900">
          <HelpDesk>
            <g transform="translate(1920 0) scale(-1 1)">
              <Desk heroX={HX} phoneLed={0} />
              <Hero x={HX} y={FLOOR} pose="sit" headphones {...HELP} brow={-0.1} mouth={0.45} />
            </g>
          </HelpDesk>
        </svg>
        <line x1={960} x2={960} y1={54} y2={1026} stroke="#000" strokeWidth={10} />
        {/* the line between them */}
        <g opacity={ring}>
          {[0, 1, 2].map((i) => (
            <path key={i} d={`M${880 + i * 50},${560} q12,-14 24,0 t24,0`} stroke={C.white} strokeWidth={4} fill="none" opacity={0.4 + 0.6 * Math.abs(Math.sin(f * 0.12 + i))} />
          ))}
        </g>
        <NameTag x={360} y={430} text={'"A VERIZON TECHNICIAN"'} from={a + 40} size={34} />
        <NameTag x={1650} y={430} text="VERIZON HELP DESK" from={a + 14} size={34} flip />
      </Stage>
    </Cam>
  );
};

const HD = 700; // help-desk worker's chair
const HelpDeskShot: React.FC<SP> = ({d}) => (
  <Cam dur={d} push={[1.18, 1.32]} focus={[900, 620]}>
    <Stage>
      <HelpDesk>
        <WallSign x={1240} y={380} text="HOW CAN WE HELP?" />
        <Desk heroX={HD} />
        <Hero x={HD} y={FLOOR} pose="type" headphones {...HELP} brow={-0.25} browLift={4} mouth={0.6} typeSpeed={0.5} />
      </HelpDesk>
    </Stage>
  </Cam>
);

const FactsPad: React.FC<SP> = ({s, d}) => {
  const f = useCurrentFrame();
  const a = at(15, s);
  const secs = Math.floor(interpolate(f, [0, d], [12, 260], CL));
  const clock = `${String(Math.floor(secs / 60)).padStart(2, '0')}:${String(secs % 60).padStart(2, '0')}`;
  return (
    <Cam dur={d} push={[1, 1.07]} focus={[820, 520]}>
      <Stage>
        <Doc
          title="BRENNAN · VERIZON"
          lines={['ACCOUNT NO.', '  4471 0093 2281', 'PERSONAL EMAIL', '  ●●●●●●●@aol.com', 'BANK CARD, LAST 4', '  8817']}
          reveal={[a + 50, a + 56, a + 92, a + 98, a + 140, a + 150]}
          size={40}
          gap={70}
          tilt={1.5}
        >
          <text x={1300} y={240} textAnchor="end" fontFamily={LOOK.mono} fontWeight={700} fontSize={34} fill="#4A4A50">
            {`CALL ${clock}`}
          </text>
        </Doc>
      </Stage>
    </Cam>
  );
};

const FactCards: React.FC<SP> = ({s, d}) => {
  const f = useCurrentFrame();
  const a = at(16, s);
  const join = interpolate(f, [a + 50, a + 80], [0, 1], EASE);
  const facts: [string, string][] = [
    ['ACCOUNT NO.', '4471 0093 2281'],
    ['EMAIL', '●●●●●●●@aol.com'],
    ['CARD, LAST 4', '8817'],
  ];
  const cw = 440;
  return (
    <Cam dur={d} push={[1, 1.06]} focus={[960, 540]}>
      <Stage>
        <Backdrop dark />
        <Glow x={960} y={200} r={1000} color={C.lamp} opacity={0.25} />
        {facts.map(([k, v], i) => {
          const x0 = 140 + i * 600;
          const x1 = 300 + i * (cw + 20);
          const x = interpolate(join, [0, 1], [x0, x1]);
          const y = 380 + (i === 1 ? -40 : 30) * (1 - join);
          const o = interpolate(f, [4 + i * 6, 14 + i * 6], [0, 1], CL);
          return (
            <g key={k} opacity={o} transform={`rotate(${(i - 1) * 3 * (1 - join)} ${x + cw / 2} ${y + 130})`}>
              <rect x={x + 8} y={y + 10} width={cw} height={260} fill="#000" opacity={0.45} />
              <rect x={x} y={y} width={cw} height={260} fill="#CBCBCE" />
              <text x={x + 30} y={y + 70} fontFamily={LOOK.font} fontWeight={700} fontSize={36} fill="#3A3A40" letterSpacing={3}>
                {k}
              </text>
              <text x={x + 30} y={y + 150} fontFamily={LOOK.mono} fontWeight={700} fontSize={34} fill="#1E1E21">
                {v}
              </text>
              <text x={x + 30} y={y + 226} fontFamily={LOOK.font} fontWeight={700} fontSize={28} fill="#7A7A80" letterSpacing={6} opacity={1 - join}>
                HARMLESS
              </text>
            </g>
          );
        })}
        <Marker x={300 + (3 * cw + 40) / 2} y={510} rx={(3 * cw + 40) / 2 + 16} ry={146} from={a + 84} box seed={6} />
      </Stage>
    </Cam>
  );
};

const DialAOL: React.FC<SP> = ({d}) => {
  const f = useCurrentFrame();
  return (
    <Cam dur={d} push={[1, 1.05]} focus={[930, 520]}>
      <Stage>
        <PhoneInHand>
          <text x={930} y={330} textAnchor="middle" fontFamily={LOOK.font} fontWeight={700} fontSize={34} fill="#8A8A90" letterSpacing={6}>
            CALLING…
          </text>
          <text x={930} y={450} textAnchor="middle" fontFamily={LOOK.display} fontSize={76} fill="#F2F2F2" letterSpacing={2}>
            AOL
          </text>
          <text x={930} y={510} textAnchor="middle" fontFamily={LOOK.font} fontWeight={700} fontSize={36} fill="#C8C8CC" letterSpacing={4}>
            CUSTOMER SUPPORT
          </text>
          {[0, 1, 2].map((i) => {
            const g = ((f + i * 12) % 36) / 36;
            return <circle key={i} cx={930} cy={690} r={30 + g * 110} fill="none" stroke={C.white} strokeWidth={3} opacity={(1 - g) * 0.5} />;
          })}
          <circle cx={930} cy={690} r={34} fill="#9A9AA0" />
        </PhoneInHand>
      </Stage>
    </Cam>
  );
};

// the AOL agent's screen, over the shoulder
const Ticket: React.FC<SP> = ({s, d}) => {
  const f = useCurrentFrame();
  const a = at(18, s);
  const typed = (txt: string, from: number) => txt.slice(0, Math.max(0, Math.floor((f - from) * 1.2)));
  const name = 'John Brennan';
  const nx = 860;
  const nw = monoW(name, 40);
  return (
    <Cam dur={d} push={[1, 1.06]} focus={[1100, 420]}>
      <Stage>
        <OverShoulder title="AOL SUPPORT · TICKET 88214" who="agent">
          {[
            ['CALLER', typed(name, a + 14)],
            ['ISSUE', typed('Locked out of account', a + 62)],
            ['VERIFIED', f > a + 90 ? 'pending…' : ''],
          ].map(([k, v], i) => (
            <g key={k}>
              <text x={560} y={300 + i * 120} fontFamily={LOOK.mono} fontWeight={700} fontSize={32} fill="#7A7A80">
                {k}
              </text>
              <rect x={nx - 20} y={250 + i * 120} width={820} height={72} fill="#1A1A1E" stroke="#4A4A50" strokeWidth={2} />
              <text x={nx} y={300 + i * 120} fontFamily={LOOK.mono} fontWeight={700} fontSize={40} fill="#E8E8EA">
                {v}
              </text>
            </g>
          ))}
          <Marker x={nx + nw / 2} y={286} rx={nw / 2 + 20} ry={40} from={a + 34} box seed={2} />
        </OverShoulder>
      </Stage>
    </Cam>
  );
};

const QS: [string, string][] = [
  ['Last 4 digits of card?', '8817'],
  ['Email on file?', '●●●●@aol.com'],
  ['Account number?', '4471…'],
];
const Security: React.FC<SP> = ({s, d}) => {
  const f = useCurrentFrame();
  const a19 = at(19, s);
  const a20 = at(20, s);
  const click = a20 + 22;
  const mv = interpolate(f, [a20 - 10, click - 2], [0, 1], EASE);
  const down = f >= click && f < click + 5;
  const done = interpolate(f, [click + 4, click + 12], [0, 1], CL);
  const msg = 'PASSWORD RESET · SENT TO CALLER';
  const mw = monoW(msg, 32);
  return (
    <Cam dur={d} push={[1.12, 1.2]} focus={[900, 520]}>
      <Stage>
        <Monitor title="AOL SUPPORT · VERIFY CALLER" light={C.lamp}>
          {QS.map(([q, ans], i) => {
            const t0 = a19 + 6 + i * 16;
            return (
              <g key={q} opacity={interpolate(f, [t0, t0 + 6], [0, 1], CL)}>
                <text x={320} y={290 + i * 90} fontFamily={LOOK.mono} fontWeight={700} fontSize={34} fill="#9A9AA0">
                  {q}
                </text>
                <text x={980} y={290 + i * 90} fontFamily={LOOK.mono} fontWeight={700} fontSize={34} fill="#E8E8EA">
                  {ans}
                </text>
                {f > t0 + 8 ? <path d={`M1400,${276 + i * 90} l14,16 l28,-34`} stroke={C.white} strokeWidth={7} fill="none" strokeLinecap="round" strokeLinejoin="round" /> : null}
              </g>
            );
          })}
          <rect x={320} y={590 + (down ? 4 : 0)} width={420} height={96} rx={12} fill={down ? '#3A3A40' : '#5A5A60'} stroke="#8A8A90" strokeWidth={3} />
          <text x={530} y={652 + (down ? 4 : 0)} textAnchor="middle" fontFamily={LOOK.font} fontWeight={700} fontSize={40} fill="#F2F2F2" letterSpacing={4}>
            RESET PASSWORD
          </text>
          <g opacity={done}>
            <text x={320} y={790} fontFamily={LOOK.mono} fontWeight={700} fontSize={32} fill="#E8E8EA">
              {msg}
            </text>
          </g>
          <Marker x={320 + mw / 2} y={779} rx={mw / 2 + 18} ry={34} from={click + 16} box seed={3} />
          <Cursor x={interpolate(mv, [0, 1], [1300, 560])} y={interpolate(mv, [0, 1], [820, 640])} down={down} scale={1.3} />
        </Monitor>
      </Stage>
    </Cam>
  );
};

// the peak: the director's inbox on a teenager's screen. Slow push, then silence.
const KaneScreen: React.FC<SP> = ({d}) => (
  <Cam dur={d} push={[1, 1.16]} focus={[1000, 480]}>
    <Stage>
      <OverShoulder title="MAIL · J. BRENNAN (PERSONAL)" who="kane">
        <g transform="translate(140 20)">
          <InboxList rows={BRENNAN_MAIL} y0={200} reveal={10} />
        </g>
      </OverShoulder>
    </Stage>
  </Cam>
);

const PersonalMail: React.FC<SP> = ({s, d}) => {
  const f = useCurrentFrame();
  const a23 = at(23, s);
  const y = 230 + 3 * INBOX_ROW_H;
  return (
    <Cam dur={d} push={[1.15, 1.28]} focus={[960, y + 40]}>
      <Stage>
        <Monitor title="MAIL · J. BRENNAN (PERSONAL)">
          <InboxList rows={BRENNAN_MAIL} hi={f > a23 ? 3 : -1} attach={3} />
          <Marker x={960} y={y + 41} rx={692} ry={52} from={a23 + 6} box seed={4} />
        </Monitor>
      </Stage>
    </Cam>
  );
};

const SF86: React.FC<SP> = ({s, d}) => {
  const f = useCurrentFrame();
  const a = at(24, s);
  const page = Math.round(interpolate(f, [a + 30, a + 100], [1, 47], EASE));
  const tw = monoW('TOP SECRET', 44);
  return (
    <Cam dur={d} push={[1, 1.1]} focus={[860, 420]}>
      <Stage>
        <Backdrop dark />
        {[5, 4, 3, 2, 1].map((k) => (
          <rect key={k} x={560 + k * 10} y={150 + k * 8} width={800} height={780} fill={k % 2 ? '#B8B8BC' : '#C2C2C6'} transform={`rotate(${-2 + k * 0.6} 960 540)`} />
        ))}
        <Doc title="SF-86 · SECURITY CLEARANCE" lines={['QUESTIONNAIRE FOR', 'NATIONAL SECURITY', 'POSITIONS', '', 'LEVEL:  TOP SECRET', 'NAME:   J. BRENNAN']} reveal={[0, 6, 12, 14, a + 70, a + 80]} size={44} dark={false}>
          <text x={1300} y={880} textAnchor="end" fontFamily={LOOK.mono} fontWeight={700} fontSize={36} fill="#3A3A40">
            {`PAGE ${page} / 47`}
          </text>
          <Marker x={620 + monoW('LEVEL:  ', 44) + tw / 2} y={340 + 4 * 64 - 15} rx={tw / 2 + 18} ry={36} from={a + 96} box seed={5} />
        </Doc>
      </Stage>
    </Cam>
  );
};

const Fields: React.FC<SP> = ({s, d}) => {
  const f = useCurrentFrame();
  const a = at(25, s);
  const rows: [string, number, number[]][] = [
    ['RELATIVES · NAMES', a + 2, [240, 190, 170]],
    ['ADDRESSES', a + 30, [360, 260]],
    ['SOCIAL SECURITY NO.', a + 58, [120, 80, 160]],
  ];
  return (
    <Cam dur={d} push={[1.05, 1.15]} focus={[900, 560]}>
      <Stage>
        <Doc title="SECTION 18 · RELATIVES" lines={[]} tilt={-1}>
          {rows.map(([label, t0, bars], i) => {
            const y = 340 + i * 190;
            return (
              <g key={label} opacity={interpolate(f, [t0, t0 + 6], [0, 1], CL)}>
                <text x={620} y={y} fontFamily={LOOK.font} fontWeight={700} fontSize={34} fill="#4A4A50" letterSpacing={3}>
                  {label}
                </text>
                {bars.map((w, k) => {
                  const x0 = 620 + bars.slice(0, k).reduce((p, q) => p + q + 24, 0);
                  const kk = interpolate(f, [t0 + 4 + k * 4, t0 + 12 + k * 4], [0, 1], EASE);
                  return <rect key={k} x={x0} y={y + 30} width={w * kk} height={52} fill="#141416" />;
                })}
              </g>
            );
          })}
          <Marker x={960} y={340 + 2 * 190 + 22} rx={360} ry={74} from={a + 80} box seed={2} />
        </Doc>
      </Stage>
    </Cam>
  );
};

// the dump goes online, then Brennan's phone rings
const BX = 820;
const Gloat: React.FC<SP> = ({s, d}) => {
  const f = useCurrentFrame();
  const a = at(26, s);
  const cut = a + 58;
  if (f < cut) {
    return (
      <Cam dur={cut} push={[1.1, 1.18]} focus={[930, 520]}>
        <Stage>
          <PhoneInHand>
            <text x={775} y={300} fontFamily={LOOK.font} fontWeight={700} fontSize={34} fill="#C8C8CC" letterSpacing={3}>
              @CWA · POST
            </text>
            <text x={775} y={360} fontFamily={LOOK.mono} fontWeight={700} fontSize={26} fill="#E8E8EA">
              {'"look what we found"'.slice(0, Math.max(0, Math.floor(f * 1.5)))}
            </text>
            {[0, 1].map((i) => (
              <g key={i} opacity={interpolate(f, [14 + i * 8, 22 + i * 8], [0, 1], CL)}>
                <rect x={775 + i * 165} y={400} width={150} height={210} fill="#CBCBCE" />
                {Array.from({length: 7}, (_, k) => (
                  <rect key={k} x={787 + i * 165} y={418 + k * 26} width={k % 3 === 2 ? 70 : 124} height={10} fill={k % 4 === 1 ? '#141416' : '#8A8A90'} />
                ))}
              </g>
            ))}
            <text x={775} y={680} fontFamily={LOOK.mono} fontWeight={700} fontSize={26} fill="#9A9AA0" opacity={interpolate(f, [34, 42], [0, 1], CL)}>
              {`shared ${Math.round(interpolate(f, [34, cut], [12, 1204], CL)).toLocaleString('en-US')} times`}
            </text>
          </PhoneInHand>
        </Stage>
      </Cam>
    );
  }
  const g = f - cut;
  const ph = interpolate(g, [10, 30], [0, 1], EASE);
  return (
    <Cam dur={d - cut} push={[1.2, 1.3]} focus={[BX + 60, 560]}>
      <Stage>
        <g>
          <Backdrop />
          <rect x={0} y={FLOOR} width={1920} height={220} fill={C.bgFloor} />
          <line x1={0} x2={1920} y1={FLOOR} y2={FLOOR} stroke={C.floorLine} strokeWidth={2} />
          {/* a living room: lamp, curtained window, side table */}
          <rect x={1180} y={240} width={300} height={340} fill="#121214" stroke="#26262A" strokeWidth={6} />
          <path d="M1170,230 L1240,230 Q1230,420 1250,590 L1170,590 Z" fill="#232327" />
          <rect x={460} y={FLOOR - 300} width={8} height={300} fill="#3A3A40" />
          <path d={`M410,${FLOOR - 300} L520,${FLOOR - 300} L496,${FLOOR - 380} L434,${FLOOR - 380} Z`} fill="#3A3A40" />
          <Glow x={464} y={FLOOR - 330} r={300} color={C.lamp} opacity={0.6} />
        </g>
        <Hero x={BX} y={FLOOR} pose="stand" phone={ph} {...OFFICIAL} brow={-0.5 + 0.2 * (1 - ph)} browLift={4 * (1 - ph)} mouth={-0.45} />
        <Tie x={BX} y={FLOOR} />
        <NameTag x={BX + 40} y={FLOOR - 380} text="JOHN BRENNAN" from={4} />
        {g < 12 ? (
          <g>
            {[0, 1].map((i) => (
              <path key={i} d={`M${BX + 150 + i * 30},${FLOOR - 300} q20,40 0,80`} stroke={C.white} strokeWidth={4} fill="none" opacity={0.6} />
            ))}
          </g>
        ) : null}
      </Stage>
    </Cam>
  );
};

// ---------------------------------------------------------------- part II: the pattern
const CLX = 520;
const Clapper: React.FC<SP> = ({s, d}) => {
  const f = useCurrentFrame();
  const a = at(29, s);
  const swing = interpolate(f, [a + 70, a + 96], [0, 1], EASE);
  const phoneA: [number, number] = [CLX + 230, FLOOR - 170];
  const phoneB: [number, number] = [1330, FLOOR - 170];
  const src: [number, number] = [960, 300];
  const end: [number, number] = [phoneA[0] + (phoneB[0] - phoneA[0]) * swing, phoneA[1] + (phoneB[1] - phoneA[1]) * swing];
  const ringB = swing > 0.95;
  const Phone = ({x, y}: {x: number; y: number}) => (
    <g>
      <rect x={x - 60} y={y} width={120} height={14} fill="#55555A" />
      <rect x={x - 6} y={y + 14} width={12} height={FLOOR - y - 14} fill="#3A3A40" />
      <path d={`M${x - 40},${y} L${x + 40},${y} L${x + 34},${y - 30} L${x - 34},${y - 30} Z`} fill="#45454B" />
      <rect x={x - 44} y={y - 44} width={88} height={16} rx={8} fill="#2A2A2E" />
    </g>
  );
  return (
    <Cam dur={d} push={[1.08, 1.16]} focus={[960, 760]}>
      <Stage>
        <Backdrop />
        <rect x={0} y={FLOOR} width={1920} height={220} fill={C.bgFloor} />
        <line x1={0} x2={1920} y1={FLOOR} y2={FLOOR} stroke={C.floorLine} strokeWidth={2} />
        {/* left: Clapper's home */}
        <path d={`M140,${FLOOR} L140,${FLOOR - 420} L420,${FLOOR - 560} L860,${FLOOR - 420} L860,${FLOOR}`} fill="#1C1C20" stroke="#2E2E33" strokeWidth={4} />
        <Glow x={300} y={FLOOR - 300} r={260} color={C.lamp} opacity={0.35} />
        <Phone x={phoneA[0]} y={phoneA[1]} />
        <Hero x={CLX} y={FLOOR} pose="stand" {...OFFICIAL} brow={0.3} browLift={2} mouth={-0.2} seed={3} />
        <Tie x={CLX} y={FLOOR} />
        <NameTag x={CLX + 40} y={FLOOR - 390} text="JAMES CLAPPER" from={8} size={36} />
        {/* right: the protest group's office */}
        <rect x={1180} y={FLOOR - 460} width={620} height={460} fill="#1C1C20" stroke="#2E2E33" strokeWidth={4} />
        <rect x={1420} y={FLOOR - 420} width={350} height={90} fill="#2A2A2F" />
        <text x={1595} y={FLOOR - 360} textAnchor="middle" fontFamily={LOOK.font} fontWeight={700} fontSize={40} fill="#C8C8CC" letterSpacing={6}>
          PROTEST GROUP
        </text>
        <Phone x={phoneB[0]} y={phoneB[1]} />
        {ringB
          ? [0, 1].map((i) => (
              <path key={i} d={`M${phoneB[0] + 70 + i * 26},${phoneB[1] - 70} q18,34 0,68`} stroke={C.white} strokeWidth={4} fill="none" opacity={Math.abs(Math.sin(f * 0.3 + i))} />
            ))
          : null}
        {/* incoming calls from above, rerouted */}
        <text x={src[0] - 24} y={src[1] + 10} textAnchor="end" fontFamily={LOOK.font} fontWeight={700} fontSize={30} fill="#9A9AA0" letterSpacing={4}>
          CALLS TO HIS HOME
        </text>
        <path d={`M${src[0]},${src[1]} C${src[0]},${src[1] + 260} ${end[0]},${end[1] - 300} ${end[0]},${end[1] - 50}`} stroke={swing > 0.02 ? C.accent : '#C8C8CC'} strokeWidth={5} strokeDasharray="14 10" strokeDashoffset={-f * 2} fill="none" />
        <Marker x={phoneB[0]} y={phoneB[1] - 18} rx={100} ry={64} from={a + 104} seed={2} />
      </Stage>
    </Cam>
  );
};

const Portal: React.FC<SP> = ({s, d}) => {
  const f = useCurrentFrame();
  const a = at(30, s);
  const n = interpolate(f, [a + 40, a + 110], [0, 200], EASE);
  const count = Math.round(n * 100);
  return (
    <Cam dur={d} push={[1, 1.06]} focus={[960, 500]}>
      <Stage>
        <Backdrop dark />
        <Glow x={960} y={420} r={1100} ry={600} color={C.screen} opacity={0.12} />
        <rect x={200} y={180} width={1520} height={70} fill="#1A1A1E" stroke="#34343A" strokeWidth={2} />
        <text x={240} y={227} fontFamily={LOOK.mono} fontWeight={700} fontSize={30} fill="#9A9AA0">
          LAW ENFORCEMENT PORTAL · STAFF DIRECTORY
        </text>
        {Array.from({length: 200}, (_, i) => {
          const c = i % 25;
          const r = Math.floor(i / 25);
          const x = 290 + c * 56;
          const y = 310 + r * 60;
          const o = interpolate(n, [i, i + 1], [0, 1], CL);
          return (
            <g key={i} opacity={0.15 + 0.85 * o}>
              <circle cx={x} cy={y} r={12} fill={o > 0.5 ? '#C8C8CC' : '#3A3A40'} />
              <path d={`M${x - 16},${y + 34} Q${x},${y + 8} ${x + 16},${y + 34} Z`} fill={o > 0.5 ? '#9A9AA0' : '#2A2A2E'} />
            </g>
          );
        })}
        <text x={290} y={820} fontFamily={LOOK.font} fontWeight={700} fontSize={28} fill="#7A7A80" letterSpacing={4}>
          EACH FIGURE = 100 STAFF
        </text>
        <text x={290} y={930} fontFamily={LOOK.display} fontSize={96} fill={count >= 20000 ? C.accent : C.white} letterSpacing={3}>
          {`${count.toLocaleString('en-US')} NAMES`}
        </text>
        <Marker x={290 + 260} y={895} rx={290} ry={62} from={a + 114} box seed={3} />
      </Stage>
    </Cam>
  );
};

// ---------------------------------------------------------------- part III: the trail
const DX = 1180; // the bedroom door
const Door: React.FC<SP> = ({s, d}) => {
  const f = useCurrentFrame();
  const a = at(33, s);
  const walk = interpolate(f, [0, 60], [0, 1], EASE);
  const knock = a + 70;
  const gap = interpolate(f, [knock + 24, knock + 40], [1, 0], CL);
  return (
    <Cam dur={d} push={[1.08, 1.2]} focus={[1000, 600]}>
      <Stage>
        <Hallway gap={gap} />
        <Hero x={720 + 120 * walk} y={FLOOR} pose="walk" pose2="stand" mix={walk} runPhase={f * 0.14} cap {...POLICE} brow={-0.25} mouth={-0.1} seed={1} />
        <Hero x={900 + 120 * walk} y={FLOOR} pose="walk" pose2="stand" mix={walk} runPhase={f * 0.14 + 1} cap {...POLICE} brow={-0.3} mouth={-0.15} seed={2} />
        <NameTag x={DX + 120} y={FLOOR - 520} text="KANE'S ROOM" from={20} size={34} />
      </Stage>
    </Cam>
  );
};

const Arrested: React.FC<SP> = ({s, d}) => {
  const a = at(34, s);
  return (
    <Cam dur={d} push={[1, 1.08]} focus={[860, 120]}>
      <Stage>
        <Doc
          y={190}
          h={760}
          title="PRESS RELEASE · U.S. DOJ"
          lines={['Two men, 22 and 24, of', 'North Carolina, arrested', 'as members of', '"Crackas With Attitude".', '', 'Date: September 2016']}
          reveal={[0, 8, 16, 22, 30, 34]}
          size={40}
          gap={66}
          tilt={1}
          stamp="ARRESTED"
          stampAt={a + 50}
        />
      </Stage>
    </Cam>
  );
};

const Charges: React.FC<SP> = ({s, d}) => {
  const f = useCurrentFrame();
  const a = at(35, s);
  return (
    <Cam dur={d} push={[1, 1.07]} focus={[960, 120]}>
      <Stage>
        <Doc y={170} title="R v GAMBLE · CHARGES" lines={[]} tilt={-1.5}>
          {Array.from({length: 10}, (_, i) => {
            const col = Math.floor(i / 5);
            const row = i % 5;
            const t0 = a + 4 + i * 4;
            const x = 620 + col * 360;
            const y = 330 + row * 104;
            return (
              <g key={i} opacity={interpolate(f, [t0, t0 + 4], [0, 1], CL)}>
                <text x={x} y={y} fontFamily={LOOK.mono} fontWeight={700} fontSize={34} fill="#2A2A2E">
                  {`COUNT ${i + 1}`}
                </text>
                {f > a + 48 ? (
                  <text x={x + 200} y={y} fontFamily={LOOK.mono} fontWeight={700} fontSize={34} fill="#141416">
                    GUILTY
                  </text>
                ) : null}
              </g>
            );
          })}
          <text x={620} y={880} fontFamily={LOOK.display} fontSize={56} fill="#141416" letterSpacing={3} opacity={interpolate(f, [a + 50, a + 58], [0, 1], CL)}>
            10 OF 10: GUILTY PLEA
          </text>
        </Doc>
      </Stage>
    </Cam>
  );
};

const GX = 900;
const CourtShot: React.FC<SP> = ({d}) => (
  <Cam dur={d} push={[1.25, 1.4]} focus={[GX + 40, 560]}>
    <Stage>
      <Court />
      <Kane x={GX} sit={false} hood={false} brow={0.7} mouth={-0.35} headTilt={10} />
      <DockRail x={GX} />
      <NameTag x={GX + 50} y={FLOOR - 390} text="KANE GAMBLE, 18" from={10} size={36} />
    </Stage>
  </Cam>
);

// ---------------------------------------------------------------- the lesson
const ArsenalShot: React.FC<SP> = ({s, d}) => {
  const f = useCurrentFrame();
  const a = at(37, s);
  const items: [number, string][] = [
    [a + 34, 'SATELLITES'],
    [a + 58, 'FIREWALLS'],
    [a + 82, 'CODEBREAKERS'],
  ];
  return (
    <Cam dur={d} push={[1, 1.06]} focus={[960, 520]}>
      <Stage>
        <Backdrop dark />
        <Glow x={960} y={200} r={1100} color={C.moon} opacity={0.16} />
        <Arsenal show={items.map(([t0]) => interpolate(f, [t0 - 10, t0 + 4], [0, 1], EASE))} labels={items.map(([, l]) => l)} />
      </Stage>
    </Cam>
  );
};

const Kind: React.FC<SP> = ({d}) => (
  <Cam dur={d} push={[1.65, 1.85]} focus={[HD + 10, FLOOR - 250]}>
    <Stage>
      <HelpDesk light={0.7}>
        <Desk heroX={HD} phoneLed={0} />
        <Hero x={HD} y={FLOOR} pose="sit" headphones {...HELP} brow={0.25} browLift={3} mouth={0.55} headTilt={-4} />
      </HelpDesk>
    </Stage>
  </Cam>
);

// the last image: the help-desk phone, a line lit. Someone is calling.
const FinalPhone: React.FC<SP> = ({s, d}) => {
  const f = useCurrentFrame();
  const a = at(39, s);
  const blink = f > a + 40 ? (Math.floor((f - a - 40) / 15) % 2 === 0 ? 1 : 0.25) : 0;
  return (
    <Cam dur={d} push={[1, 1.14]} focus={[1240, 470]}>
      <Stage>
        <Backdrop dark />
        <Glow x={900} y={160} r={1000} color={C.lamp} opacity={0.3} />
        <rect x={0} y={760} width={1920} height={320} fill="#1E1E22" />
        {/* a desk phone, large */}
        <path d="M520,760 L1440,760 L1380,420 L580,420 Z" fill="#3A3A40" stroke="#55555A" strokeWidth={3} />
        <rect x={560} y={330} width={840} height={110} rx={55} fill="#2A2A2E" stroke="#4A4A50" strokeWidth={3} />
        {Array.from({length: 12}, (_, i) => (
          <rect key={i} x={680 + (i % 3) * 110} y={480 + Math.floor(i / 3) * 62} width={80} height={44} rx={8} fill="#55555A" />
        ))}
        <text x={1110} y={520} fontFamily={LOOK.mono} fontWeight={700} fontSize={30} fill="#9A9AA0">
          LINE 1
        </text>
        <text x={1110} y={590} fontFamily={LOOK.mono} fontWeight={700} fontSize={30} fill="#6A6A70">
          LINE 2
        </text>
        <circle cx={1290} cy={510} r={16} fill={blink > 0 ? C.accent : '#4A3234'} opacity={blink > 0 ? blink : 1} />
        {blink > 0 ? <Glow x={1290} y={510} r={110} color={C.accent} opacity={0.8 * blink} /> : null}
        <circle cx={1290} cy={580} r={16} fill="#3A3A40" />
        <Marker x={1290} y={510} rx={46} ry={46} from={a + 56} seed={3} />
      </Stage>
    </Cam>
  );
};

// ---------------------------------------------------------------- shot list: [film frame, scene]
const L = (n: number) => lineAt(n) - 6;
const CH = (n: number) => lineEnd(n) + 2; // chapter card in the pause after line n
const SHOTS: [number, React.FC<SP>][] = [
  [0, ColdInbox],
  [L(2), NoVirus],
  [L(3), Folder],
  [L(4), LobbyShot],
  [L(5), BoardFirst],
  [L(6), Login],
  [CH(7), chapter('PART I', 'THE CALL')],
  [lineAt(8) - 2, StreetShot],
  [L(9), BedroomShot],
  [L(11), Notepad],
  [L(12), SplitCall],
  [L(13), HelpDeskShot],
  [L(15), FactsPad],
  [L(16), FactCards],
  [L(17), DialAOL],
  [L(18), Ticket],
  [L(19), Security],
  [L(21), KaneScreen],
  [L(22), PersonalMail],
  [L(24), SF86],
  [L(25), Fields],
  [L(26), Gloat],
  [CH(26), chapter('PART II', 'AGAIN. AND AGAIN.')],
  [L(28), BoardMonths],
  [L(29), Clapper],
  [L(30), Portal],
  [L(31), BoardAll],
  [CH(31), chapter('PART III', 'THE TRAIL')],
  [L(33), Door],
  [L(34), Arrested],
  [L(35), Charges],
  [L(36), CourtShot],
  [L(37), ArsenalShot],
  [L(38), Kind],
  [L(39), FinalPhone],
];
export const SHOT_COUNT = SHOTS.length;
export const SHOT_STARTS = SHOTS.map((s) => s[0]);

const NARRATOR: [number, number, string][] = [
  [lineAt(1) + 6, lineEnd(1) + 10, 'Washington, D.C. · October 2015'],
  [lineAt(3), lineEnd(3) + 10, 'Crackas With Attitude · 2015 to 2016'],
  [lineAt(5), lineEnd(5), 'John Brennan · Director of the CIA'],
  [lineAt(8), lineEnd(8), 'Coalville, England · October 2015'],
  [lineAt(12), lineEnd(12), 'Verizon customer support'],
  [lineAt(28), lineEnd(28), 'October 2015 to February 2016'],
  [lineAt(29), lineEnd(29), 'James Clapper · Director of National Intelligence'],
  [lineAt(30), lineEnd(30), 'February 2016'],
  [lineAt(33), lineEnd(33), 'Coalville · February 2016'],
  [lineAt(34), lineEnd(34), 'North Carolina · September 2016'],
  [lineAt(35), lineEnd(35), 'Leicester Crown Court · October 2017'],
  [lineAt(36), lineEnd(36), 'April 2018'],
];

export const CrackasFilm: React.FC = () => (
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
      <TitleCard word="HELPFUL." line="Every system has a person in it." accentLine="Someone will call them." />
    </Sequence>
    <Narrator lines={NARRATOR} />
    <Letterbox />
    <CrackasSound />
  </AbsoluteFill>
);

export const FilmCrackas: React.FC = () => {
  applyLook(LOOKS.documentary);
  return (
    <LookFx look="documentary">
      <CrackasFilm />
    </LookFx>
  );
};
