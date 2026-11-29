import React from 'react';
import {AbsoluteFill, Easing, interpolate, Sequence, useCurrentFrame} from 'remotion';
import {applyLook, C, FLOOR, LOOK} from '../../theme';
import {LOOKS} from '../../looks';
import {LookFx} from '../../components/LookFx';
import {Hero} from '../../components/Hero';
import {Cam, Letterbox, Narrator, Stage} from '../../components/Hud';
import {Backdrop, Glow, Marker} from '../../components/Primitives';
import {TitleCard} from '../../components/TitleCard';
import voice from '../../../public/voice/carbanak.json';
import {CarbanakSound} from './Sound';
import {
  Alicante,
  ATM_SLOT,
  AtmFace,
  AtmStreet,
  Bag,
  BankIcon,
  CARD_SLOT,
  CaseFolder,
  CashStack,
  CHIP,
  Cursor,
  Desk,
  Doc,
  EmailView,
  FROM_ADDR,
  FROM_XY,
  GangRoom,
  geo,
  HoodBack,
  HoodRim,
  Inbox,
  KEYPAD,
  Lanyard,
  MiniDesktop,
  Monitor,
  monoW,
  NetMap,
  Note,
  Office,
  PhoneInHand,
  TOWER,
  VaultHall,
  WallClock,
  WorldMap,
} from './props';

// ---------------------------------------------------------------- timing (all from the narration)
export const VOICE_AT = 20;
export const lineAt = (n: number) => voice.lines[n - 1].startFrame + VOICE_AT;
export const lineEnd = (n: number) => voice.lines[n - 1].endFrame + VOICE_AT;
export const TITLE_AT = Math.round(voice.duration * 30) + VOICE_AT + 20;
export const CARBANAK_DURATION = TITLE_AT + 360;

const EASE = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic)} as const;
const CL = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

type SP = {s: number; d: number};
const at = (n: number, s: number) => lineAt(n) - s;

// cast codes: bank staff = light clay + lanyard, warm lamp; the gang = dark clay + hoods, cold screen light;
// police = caps; the investigator (our Hero) = glasses.
const GANG = {fill: '#66666C', backFill: '#48484E'};
const MULE = {fill: '#8E8E94', backFill: '#66666C'};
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

// notes already lying on the pavement (spawned long ago)
const ON_GROUND: Note[] = [-200, -190, -170, -160, -150].map((t, i) => ({t, dx: [-40, 30, -90, 60, -10][i]}));

// ---------------------------------------------------------------- cold open
const AtmNight: React.FC<SP> = ({s, d}) => {
  const a = at(1, s);
  const notes: Note[] = [a + 62, a + 84, a + 93, a + 112].map((t, i) => ({t, dx: [-30, 40, -80, 10][i]}));
  return (
    <Cam dur={d} push={[1, 1.08]} focus={[1240, 560]}>
      <Stage>
        <AtmStreet notes={notes} screen="DISPENSING" />
      </Stage>
    </Cam>
  );
};

const AtmClose: React.FC<SP> = ({s, d}) => {
  const a = at(3, s);
  return (
    <Cam dur={d} push={[1, 1.06]} focus={[960, 600]}>
      <Stage>
        <AtmFace eject={[8, 52, a + 90, a + 120, d - 30]} screen={['DISPENSING', 'CASH']} />
        <Marker x={CARD_SLOT[0]} y={CARD_SLOT[1] + 16} rx={112} ry={66} from={a + 4} to={a + 46} seed={2} />
        <Marker x={KEYPAD[0]} y={KEYPAD[1] + 10} rx={226} ry={214} from={a + 50} to={a + 104} seed={5} />
      </Stage>
    </Cam>
  );
};

const MX = 1170; // the mule, standing at the ATM
const Mule: React.FC<SP> = ({d}) => {
  const notes: Note[] = [...ON_GROUND, ...[6, 28, 50, 66].map((t) => ({t, dx: -64}))];
  const landed = (f: number) => [6, 28, 50, 66].filter((t) => f > t + 46).length;
  const f = useCurrentFrame();
  return (
    <Cam dur={d} push={[1.05, 1.14]} focus={[1180, 600]}>
      <Stage>
        <AtmStreet notes={notes.slice(0, 5)} screen="DISPENSING" />
        <Hero x={MX} y={FLOOR} pose="stand" cap {...MULE} brow={-0.2} mouth={-0.1} headTilt={6} />
        <Bag x={MX + 50} y={FLOOR - 150} fill={landed(f) / 4} />
        {/* the new notes fall into the bag, drawn over it */}
        <g>
          {notes.slice(5).map((n, i) => {
            const g = f - n.t;
            if (g < 0 || g > 46) return null;
            const k = interpolate(g, [8, 46], [0, 1], {...CL, easing: Easing.in(Easing.quad)});
            const x = ATM_SLOT[0] + n.dx * k;
            const y = ATM_SLOT[1] + 10 + (FLOOR - 160 - ATM_SLOT[1] - 10) * k;
            return <rect key={i} x={x - 26} y={y - 11} width={52} height={22} fill="#C4C4C8" stroke="#6A6A70" strokeWidth={1.5} transform={`rotate(${Math.sin(g * 0.3 + i) * 40} ${x} ${y})`} />;
          })}
        </g>
        <NameTag x={MX - 40} y={FLOOR - 380} text="MONEY MULE" from={10} flip />
      </Stage>
    </Cam>
  );
};

// the investigators: mirrored set, he faces left toward the laptop
const IX = 1240;
const Investigator: React.FC<SP> = ({d}) => (
  <Cam dur={d} push={[1.12, 1.22]} focus={[1000, 600]}>
    <Stage>
      <Office />
      <g transform="translate(1920 0) scale(-1 1)">
        <Desk heroX={1920 - IX} lamp={1} laptop />
        <Hero x={1920 - IX} y={FLOOR} pose="sit" glasses brow={0.1} browLift={3} mouth={-0.05} headTilt={4} />
      </g>
      <NameTag x={IX + 20} y={FLOOR - 330} text="KASPERSKY LAB" from={18} />
    </Stage>
  </Cam>
);

const Folder: React.FC<SP> = ({s, d}) => {
  const f = useCurrentFrame();
  const a = at(6, s);
  return (
    <Cam dur={d} push={[1, 1.08]} focus={[820, 590]}>
      <Stage>
        <CaseFolder name={interpolate(f, [a + 46, a + 76], [0, 1], CL)} />
        <g transform="rotate(-3 960 560)">
          <Marker x={826} y={612} rx={300} ry={74} from={a + 82} box seed={4} />
        </g>
      </Stage>
    </Cam>
  );
};

const KIEV = geo(30.5, 50.4);
const MoneyCounter: React.FC<{from: number; to: number}> = ({from, to}) => {
  const f = useCurrentFrame();
  const k = interpolate(f, [from, to], [0, 1], EASE);
  const v = Math.round(k * 1000) * 1_000_000;
  const o = interpolate(f, [from - 10, from], [0, 1], CL);
  return (
    <div style={{position: 'absolute', left: 110, bottom: 110, opacity: o}}>
      <div style={{fontFamily: LOOK.font, fontWeight: 700, fontSize: 34, color: '#9A9AA0', letterSpacing: 6}}>TAKEN, UP TO</div>
      <div style={{fontFamily: LOOK.display, fontSize: 96, color: C.accent, letterSpacing: 3, lineHeight: 1.1}}>${v.toLocaleString('en-US')}</div>
      <div style={{width: 620, height: 12, background: '#26262A', marginTop: 10}}>
        <div style={{width: 620 * k, height: 12, background: C.accent}} />
      </div>
    </div>
  );
};

const MapMoney: React.FC<SP> = ({s, d}) => {
  const f = useCurrentFrame();
  const a = at(7, s);
  return (
    <>
      <Cam dur={d} push={[1.6, 1.0]} focus={KIEV}>
        <Stage>
          <WorldMap pins={interpolate(f, [a + 20, d - 10], [0.01, 0.4], CL)} />
        </Stage>
      </Cam>
      <MoneyCounter from={a + 40} to={d - 30} />
    </>
  );
};

const OfficeNight: React.FC<SP> = ({d}) => {
  const f = useCurrentFrame();
  const m = interpolate(f, [8, d - 8], [0, 4.99], CL);
  const k = Math.floor(m);
  const flip = Math.max(0, Math.min(1, (m - k - 0.55) / 0.45));
  return (
    <Cam dur={d} push={[1, 1.05]} focus={[1200, 520]}>
      <Stage>
        <Office month={2 + k + flip}>
          <Desk heroX={600} glow={0.8} />
          <text x={1018} y={FLOOR - 300} textAnchor="middle" fontFamily={LOOK.mono} fontWeight={700} fontSize={22} fill="#CFCFD4">
            ALL OK
          </text>
        </Office>
      </Stage>
    </Cam>
  );
};

// ---------------------------------------------------------------- part I: the email
const InboxShot: React.FC<SP> = ({d}) => (
  <Cam dur={d} push={[1, 1.05]} focus={[1000, 300]}>
    <Stage>
      <Monitor title="MAIL · PAYMENTS DEPARTMENT">
        <Inbox arrive={12} />
      </Monitor>
    </Stage>
  </Cam>
);

const fromW = monoW(FROM_ADDR, 34);
const EmailOpen: React.FC<SP> = ({s, d}) => (
  <Cam dur={d} push={[1, 1.1]} focus={[760, 300]}>
    <Stage>
      <Monitor title="Re: updated transfer rules">
        <EmailView />
        <Marker x={FROM_XY[0] + fromW / 2} y={FROM_XY[1] - 10} rx={fromW / 2 + 18} ry={34} from={at(10, s) + 62} box seed={3} />
      </Monitor>
    </Stage>
  </Cam>
);

const Attachment: React.FC<SP> = ({s, d}) => {
  const f = useCurrentFrame();
  const click = at(12, s) + 8;
  const mv = interpolate(f, [4, click - 6], [0, 1], EASE);
  const cx = interpolate(mv, [0, 1], [1100, CHIP[0] + 200]);
  const cy = interpolate(mv, [0, 1], [560, CHIP[1] + 50]);
  const down = f >= click && f < click + 5;
  const win = interpolate(f, [click + 4, click + 12], [0, 1], EASE);
  const worm = interpolate(f, [click + 10, click + 26], [0, 1], EASE);
  return (
    <Cam dur={d} push={[1.45, 1.55]} focus={[CHIP[0] + 210, CHIP[1] + 46]}>
      <Stage>
        <Monitor title="Re: updated transfer rules">
          <EmailView opened={f >= click ? 1 : 0} reveal={-200} />
          {win > 0 ? (
            <g opacity={win} transform={`translate(0 ${(1 - win) * 20})`}>
              <rect x={640} y={430} width={460} height={290} fill="#D6D6D8" stroke="#55555A" strokeWidth={3} />
              <rect x={640} y={430} width={460} height={40} fill="#45454B" />
              <text x={660} y={458} fontFamily={LOOK.mono} fontWeight={700} fontSize={22} fill="#E8E8EA">
                Rules_2014.doc
              </text>
              {[0, 1, 2, 3, 4].map((i) => (
                <rect key={i} x={670} y={500 + i * 38} width={i === 0 ? 260 : 380 - (i % 2) * 70} height={14} fill="#9A9AA0" />
              ))}
            </g>
          ) : null}
          {worm > 0.02 ? (
            <g>
              <path d={`M${1060},720 C1060,${760} 1120,${780} 1120,${720 + 160 * worm}`} stroke={C.accent} strokeWidth={8} fill="none" strokeLinecap="round" style={{filter: `drop-shadow(0 0 8px ${C.accent})`}} />
              <text x={1146} y={850} fontFamily={LOOK.font} fontWeight={700} fontSize={30} fill={C.accent} letterSpacing={3} opacity={interpolate(worm, [0.6, 1], [0, 1], CL)}>
                HIDDEN PROGRAM
              </text>
            </g>
          ) : null}
          <Cursor x={cx} y={cy} down={down} />
        </Monitor>
      </Stage>
    </Cam>
  );
};

const CX = 640; // the clerk's desk
const ClerkBackdoor: React.FC<SP> = ({s, d}) => {
  const f = useCurrentFrame();
  const a = at(13, s);
  const door = interpolate(f, [a - 6, a + 10], [0, 1], EASE);
  const [tx, ty] = TOWER(CX);
  return (
    <Cam dur={d} push={[1.08, 1.16]} focus={[980, 640]}>
      <Stage>
        <Office />
        <Desk heroX={CX} lamp={1} backdoor={door} />
        <Hero x={CX} y={FLOOR} pose="sit" brow={-0.1} mouth={0.15} headTilt={-3} />
        <Lanyard x={CX} y={FLOOR} sit />
        <NameTag x={CX - 30} y={FLOOR - 330} text="BANK CLERK" from={8} flip />
        <Marker x={tx - 12} y={ty} rx={92} ry={108} from={a + 8} seed={6} />
      </Stage>
    </Cam>
  );
};

const Network: React.FC<SP> = ({s, d}) => {
  const a = at(14, s);
  const b = at(15, s);
  const nodes = [
    {x: 240, y: 640, label: 'CLERK', at: 2},
    {x: 500, y: 440, at: a + 24},
    {x: 500, y: 820, at: a + 64},
    {x: 780, y: 640, label: 'FILE SERVER', at: a + 46},
    {x: 780, y: 300, at: a + 90},
    {x: 1060, y: 520, label: 'ADMIN', at: a + 74},
    {x: 1060, y: 840, at: -1},
    {x: 1340, y: 300, at: a + 104},
    {x: 1340, y: 680, label: 'SERVER', at: a + 112},
    {x: 1640, y: 460, label: 'PAYMENTS', at: b + 26},
    {x: 1640, y: 820, label: 'ATM CONTROL', at: b + 48},
    {x: 1060, y: 240, at: -1},
  ];
  const edges: [number, number][] = [[0, 1], [1, 3], [3, 2], [3, 4], [3, 5], [4, 7], [5, 7], [5, 8], [5, 6], [6, 8], [7, 9], [8, 9], [8, 10], [11, 4], [11, 7]];
  return (
    <Cam dur={d} push={[1, 1.05]} focus={[1640, 480]}>
      <Stage>
        <NetMap nodes={nodes} edges={edges} />
        <Marker x={1640} y={492} rx={112} ry={104} from={b + 36} seed={1} />
      </Stage>
    </Cam>
  );
};

// ---------------------------------------------------------------- part II: the watchers
const GangAt: React.FC<{x0: number; brow?: number; seed?: number}> = ({x0, brow = -0.2, seed = 0}) => (
  <g transform={`translate(${x0} ${FLOOR}) scale(0.9) translate(0 ${-FLOOR})`}>
    <Desk heroX={0} glow={1.2} />
    <HoodBack x={0} y={FLOOR} sit />
    <Hero x={0} y={FLOOR} pose="sit" {...GANG} brow={brow} mouth={0} seed={seed} />
    <HoodRim x={0} y={FLOOR} sit />
  </g>
);

const GangShot: React.FC<SP> = ({d}) => (
  <Cam dur={d} push={[1, 1.12]} focus={[1240, 600]}>
    <Stage>
      <GangRoom>
        <GangAt x0={300} brow={-0.1} seed={1} />
        <GangAt x0={1080} brow={-0.3} seed={2} />
      </GangRoom>
      <NameTag x={1070} y={FLOOR - 320} text="THE GANG" from={16} flip />
    </Stage>
  </Cam>
);

const Watched: React.FC<SP> = ({s, d}) => (
  <Cam dur={d} push={[1, 1.1]} focus={[420, 280]}>
    <Stage>
      <Monitor title="REMOTE VIEW · BANK 07 · CLERK-PC-14">
        <MiniDesktop x={300} y={230} w={1320} h={620} seed={3} />
      </Monitor>
      <Marker x={418} y={266} rx={116} ry={50} from={at(18, s) + 6} seed={2} />
    </Stage>
  </Cam>
);

const FEEDS = ['BANK 03 · CLERK', 'BANK 03 · ADMIN', 'BANK 07 · CASHIER', 'BANK 11 · ADMIN', 'BANK 14 · CLERK', 'BANK 14 · PAYMENTS'];
const FeedGrid: React.FC<SP> = ({d}) => {
  const f = useCurrentFrame();
  return (
    <Cam dur={d} push={[1, 1.05]} focus={[960, 540]}>
      <Stage>
        <Backdrop dark />
        <Glow x={960} y={500} r={1100} ry={600} color={C.screen} opacity={0.12} />
        {FEEDS.map((l, i) => {
          const o = interpolate(f, [4 + i * 10, 12 + i * 10], [0, 1], CL);
          return (
            <g key={i} opacity={o}>
              <MiniDesktop x={210 + (i % 3) * 520} y={190 + Math.floor(i / 3) * 380} w={460} h={250} seed={i * 7} label={l} />
            </g>
          );
        })}
      </Stage>
    </Cam>
  );
};

const ApproveClick: React.FC<{d: number}> = ({d}) => {
  const f = useCurrentFrame();
  const click = 22;
  const mv = interpolate(f, [0, click - 2], [0, 1], EASE);
  const down = f >= click && f < click + 6;
  return (
    <Cam dur={d} push={[1, 1.04]} focus={[960, 560]}>
      <Stage>
        <Monitor title="PAYMENTS · PENDING (3)">
          <text x={960} y={400} textAnchor="middle" fontFamily={LOOK.mono} fontWeight={700} fontSize={40} fill="#B8B8BC">
            Transfer #20931 · 12,400.00 USD
          </text>
          <rect x={760} y={480 + (down ? 4 : 0)} width={400} height={130} rx={14} fill={down ? '#3A3A40' : '#5A5A60'} stroke="#8A8A90" strokeWidth={3} />
          <text x={960} y={566 + (down ? 4 : 0)} textAnchor="middle" fontFamily={LOOK.display} fontSize={68} fill="#F2F2F2" letterSpacing={4}>
            APPROVE
          </text>
          <Cursor x={interpolate(mv, [0, 1], [1400, 1010])} y={interpolate(mv, [0, 1], [800, 560])} down={down} scale={1.4} />
        </Monitor>
      </Stage>
    </Cam>
  );
};

const FormFill: React.FC<{d: number}> = ({d}) => {
  const f = useCurrentFrame();
  const fields: [string, string][] = [
    ['FROM', '40817-2231'],
    ['TO', '40702-1190'],
    ['AMOUNT', '12,400.00 USD'],
    ['REASON', 'Supplier invoice 0412'],
  ];
  return (
    <Cam dur={d} push={[1, 1.04]} focus={[900, 500]}>
      <Stage>
        <Monitor title="TRANSFER FORM">
          {fields.map(([k, v], i) => (
            <g key={k}>
              <text x={340} y={330 + i * 120} fontFamily={LOOK.mono} fontWeight={700} fontSize={34} fill="#7A7A80">
                {k}
              </text>
              <rect x={640} y={286 + i * 120} width={860} height={64} fill="#1A1A1E" stroke="#4A4A50" strokeWidth={2} />
              <text x={664} y={330 + i * 120} fontFamily={LOOK.mono} fontWeight={700} fontSize={34} fill="#E8E8EA">
                {v.slice(0, Math.max(0, Math.floor((f - i * 8) * 1.4)))}
              </text>
            </g>
          ))}
        </Monitor>
      </Stage>
    </Cam>
  );
};

const Routine: React.FC<{d: number}> = ({d}) => {
  const f = useCurrentFrame();
  return (
    <Stage>
      <Backdrop dark />
      <Glow x={960} y={300} r={900} color={C.lamp} opacity={0.2} />
      <WallClock minutes={interpolate(f, [0, d], [540, 1050], EASE)} />
    </Stage>
  );
};

const Montage: React.FC<SP> = ({d}) => {
  const len = Math.ceil(d / 3);
  const shots = [ApproveClick, FormFill, Routine];
  return (
    <>
      {shots.map((Shot, i) => (
        <Sequence key={i} from={i * len} durationInFrames={len} layout="none">
          <AbsoluteFill>
            <Shot d={len} />
          </AbsoluteFill>
        </Sequence>
      ))}
    </>
  );
};

const Tally: React.FC<{x: number; y: number; n: number}> = ({x, y, n}) => (
  <g stroke="#26263A" strokeWidth={5} strokeLinecap="round">
    {Array.from({length: Math.floor(n)}, (_, i) => {
      const grp = Math.floor(i / 5);
      const k = i % 5;
      const gx = x + grp * 130;
      if (k === 4) return <line key={i} x1={gx - 10} y1={y + 56} x2={gx + 104} y2={y + 6} />;
      return <line key={i} x1={gx + k * 24} y1={y} x2={gx + k * 24 + 4} y2={y + 64} />;
    })}
  </g>
);

const Notebook: React.FC<SP> = ({d}) => {
  const f = useCurrentFrame();
  return (
    <Cam dur={d} push={[1, 1.08]} focus={[900, 640]}>
      <Stage>
        <Doc
          title="BANK 14 · HOW IT WORKS"
          lines={['Transfers need two approvals', 'Big payments go out at 11:00', 'ATM cash counted on Fridays', 'Admin logs in at 08:40', '', 'Weeks watched:']}
          reveal={[0, 10, 20, 30, 40, 44]}
          hand
          size={42}
          tilt={-2}
          y={200}
          h={740}
        >
          <Tally x={640} y={790} n={interpolate(f, [50, d - 10], [0, 16], CL)} />
        </Doc>
      </Stage>
    </Cam>
  );
};

const TX: string[][] = [
  ['09:12', '40817-2231', '40702-1190', '12,400.00', 'OK'],
  ['09:30', '40817-0457', '40702-8812', '3,150.00', 'OK'],
  ['10:05', '40817-7781', '30101-0042', '48,000.00', 'OK'],
  ['10:41', '40817-3390', '40702-5514', '7,200.00', 'OK'],
  ['11:00', '40817-0001', '40702-6620', '250,000.00', 'OK'],
  ['11:18', '40817-9020', '40702-1873', '1,980.00', 'OK'],
  ['11:52', '40817-4410', '30101-0042', '22,750.00', 'OK'],
];
const COLS = [300, 440, 720, 1000, 1420];
const TxLog: React.FC<SP> = ({s, d}) => {
  const f = useCurrentFrame();
  const mark = at(22, s) + 70;
  return (
    <Cam dur={d} push={[1, 1.06]} focus={[880, 600]}>
      <Stage>
        <Monitor title="TRANSACTION LOG · 14 MAY 2014">
          {['TIME', 'FROM', 'TO', 'AMOUNT', 'STATUS'].map((h, i) => (
            <text key={h} x={COLS[i]} y={260} fontFamily={LOOK.mono} fontWeight={700} fontSize={26} fill="#6A6A70" letterSpacing={2}>
              {h}
            </text>
          ))}
          {TX.map((row, r) => (
            <g key={r} opacity={interpolate(f, [4 + r * 6, 10 + r * 6], [0, 1], CL)}>
              {row.map((c, i) => (
                <text key={i} x={COLS[i]} y={330 + r * 70} fontFamily={LOOK.mono} fontWeight={700} fontSize={30} fill="#C8C8CC">
                  {c}
                </text>
              ))}
            </g>
          ))}
          <Marker x={880} y={600} rx={598} ry={34} from={mark} box seed={2} />
          <text x={1520} y={610} fontFamily={LOOK.font} fontWeight={700} fontSize={30} fill={C.accent} letterSpacing={3} opacity={interpolate(f, [mark + 10, mark + 18], [0, 1], CL)}>
            GANG
          </text>
        </Monitor>
      </Stage>
    </Cam>
  );
};

// ---------------------------------------------------------------- part III: the cash-out
const ACCTS = [260, 500, 740];
const MoneyFlow: React.FC<SP> = ({s, d}) => {
  const f = useCurrentFrame();
  const gang = interpolate(f, [at(24, s) + 50, at(24, s) + 62], [0, 1], CL);
  const src: [number, number] = [600, 540];
  return (
    <Cam dur={d} push={[1, 1.05]} focus={[960, 540]}>
      <Stage>
        <Backdrop dark />
        <Glow x={960} y={300} r={1100} color={C.lamp} opacity={0.15} />
        <BankIcon x={400} y={560} s={1.1} />
        <text x={400} y={720} textAnchor="middle" fontFamily={LOOK.font} fontWeight={700} fontSize={40} fill="#C8C8CC" letterSpacing={6}>
          THE BANK
        </text>
        {ACCTS.map((y, i) => {
          const to: [number, number] = [1300, y + 75];
          const c: [number, number] = [(src[0] + to[0]) / 2, (src[1] + to[1]) / 2 - 60];
          return (
            <g key={i}>
              <path d={`M${src[0]},${src[1]} Q${c[0]},${c[1]} ${to[0]},${to[1]}`} stroke="#3A3A40" strokeWidth={3} strokeDasharray="10 10" fill="none" />
              {Array.from({length: 4}, (_, k) => {
                const u = (((f - 8) * 0.012 + k * 0.25 + i * 0.08) % 1 + 1) % 1;
                if (f < 8 + k * 14) return null;
                const x = (1 - u) * (1 - u) * src[0] + 2 * (1 - u) * u * c[0] + u * u * to[0];
                const yy = (1 - u) * (1 - u) * src[1] + 2 * (1 - u) * u * c[1] + u * u * to[1];
                return <rect key={k} x={x - 22} y={yy - 10} width={44} height={20} fill="#C4C4C8" stroke="#6A6A70" strokeWidth={1.5} opacity={Math.min(1, u * 8, (1 - u) * 8)} />;
              })}
              <rect x={1300} y={y} width={420} height={150} rx={10} fill="#1C1C20" stroke={gang > 0.5 ? C.accent : '#5A5A60'} strokeWidth={gang > 0.5 ? 5 : 3} />
              <text x={1330} y={y + 60} fontFamily={LOOK.mono} fontWeight={700} fontSize={32} fill="#E8E8EA">
                {`ACCOUNT ${['4471-0091', '6620-3318', '8812-5507'][i]}`}
              </text>
              <text x={1330} y={y + 112} fontFamily={LOOK.mono} fontSize={26} fill={gang > 0.5 ? C.accent : '#7A7A80'}>
                {gang > 0.5 ? 'CONTROLLED BY THE GANG' : 'HOLDER: ---'}
              </text>
            </g>
          );
        })}
      </Stage>
    </Cam>
  );
};

const money = (v: number) => '$' + v.toLocaleString('en-US', {minimumFractionDigits: 2, maximumFractionDigits: 2});
const Balance: React.FC<SP> = ({s, d}) => {
  const f = useCurrentFrame();
  const raise = at(26, s) + 92;
  const out = at(27, s) + 6;
  const up = interpolate(f, [raise, raise + 16], [0, 1], EASE);
  const down = interpolate(f, [out + 14, out + 40], [0, 1], EASE);
  const v = Math.round((1000 + 9000 * up - 9000 * down) / 10) * 10;
  const red = f >= raise && f < out + 44;
  const row = interpolate(f, [out, out + 10], [0, 1], EASE);
  return (
    <Cam dur={d} push={[1, 1.07]} focus={[700, 520]}>
      <Stage>
        <Monitor title="CORE BANKING · ACCOUNT 40817-4471">
          <text x={320} y={290} fontFamily={LOOK.mono} fontSize={32} fill="#7A7A80">
            HOLDER
          </text>
          <text x={560} y={290} fontFamily={LOOK.mono} fontWeight={700} fontSize={32} fill="#C8C8CC">
            I. KOVALENKO
          </text>
          <text x={320} y={350} fontFamily={LOOK.mono} fontSize={32} fill="#7A7A80">
            TYPE
          </text>
          <text x={560} y={350} fontFamily={LOOK.mono} fontWeight={700} fontSize={32} fill="#C8C8CC">
            CURRENT ACCOUNT
          </text>
          <text x={320} y={420} fontFamily={LOOK.mono} fontSize={32} fill="#7A7A80">
            BALANCE
          </text>
          <text x={320} y={600} fontFamily={LOOK.display} fontSize={160} fill={red ? C.accent : '#F2F2F2'} letterSpacing={4}>
            {money(v)}
          </text>
          <Marker x={674} y={532} rx={396} ry={90} from={raise + 4} to={out + 40} box seed={1} />
          <g opacity={row} transform={`translate(${(1 - row) * 40} 0)`}>
            <rect x={320} y={700} width={1280} height={90} fill="#1A1A1E" stroke="#4A4A50" strokeWidth={2} />
            <text x={350} y={758} fontFamily={LOOK.mono} fontWeight={700} fontSize={34} fill="#E8E8EA">
              OUT   -9,000.00   to 40702-6620
            </text>
          </g>
        </Monitor>
      </Stage>
    </Cam>
  );
};

const Phone: React.FC<SP> = ({d}) => (
  <Cam dur={d} push={[1, 1.08]} focus={[930, 500]}>
    <Stage>
      <PhoneInHand>
        <text x={930} y={310} textAnchor="middle" fontFamily={LOOK.font} fontWeight={700} fontSize={36} fill="#8A8A90" letterSpacing={6}>
          MY BANK
        </text>
        <text x={930} y={420} textAnchor="middle" fontFamily={LOOK.mono} fontSize={28} fill="#9A9AA0">
          Current account
        </text>
        <text x={930} y={530} textAnchor="middle" fontFamily={LOOK.display} fontSize={96} fill="#F2F2F2">
          $1,000.00
        </text>
        <text x={930} y={620} textAnchor="middle" fontFamily={LOOK.mono} fontSize={26} fill="#7A7A80">
          No new activity
        </text>
      </PhoneInHand>
    </Stage>
  </Cam>
);

const AtmAgain: React.FC<SP> = ({d}) => (
  <Cam dur={d} push={[1.25, 1.35]} focus={[1300, 440]}>
    <Stage>
      <AtmStreet screen="WELCOME" />
    </Stage>
  </Cam>
);

const TERM: [string, number][] = [
  ['> connect ATM KV-0447', 4],
  ['  connected. cassettes: 40 x 100', 26],
  ['> dispense 40 --at 03:14', 46],
  ['  scheduled: 03:14:00', 88],
];
const Terminal: React.FC<SP> = ({s, d}) => {
  const f = useCurrentFrame();
  const pre = monoW('> dispense 40 --at ', 40);
  return (
    <Cam dur={d} push={[1, 1.08]} focus={[836, 620]}>
      <Stage>
        <Monitor title="ops@atm-control: ~">
          <rect x={260} y={196} width={1400} height={684} fill="#08080A" />
          {TERM.map(([l, r], i) => (
            <text key={i} x={320} y={280 + i * 60} fontFamily={LOOK.mono} fontWeight={700} fontSize={40} fill={i % 2 ? '#8A8A90' : '#E8E8EA'} style={{whiteSpace: 'pre'}}>
              {l.slice(0, Math.max(0, Math.floor((f - r) * 1.5)))}
            </text>
          ))}
          <Marker x={320 + pre + monoW('03:14', 40) / 2} y={388} rx={monoW('03:14', 40) / 2 + 18} ry={34} from={at(30, s) + 96} box seed={4} />
        </Monitor>
      </Stage>
    </Cam>
  );
};

const MuleClose: React.FC<SP> = ({s, d}) => {
  const f = useCurrentFrame();
  const a = at(31, s);
  const drops = [a + 30, a + 42, a + 52, a + 66, a + 80];
  const landed = drops.filter((t) => f > t + 40).length;
  return (
    <Cam dur={d} push={[1.45, 1.55]} focus={[1240, 600]}>
      <Stage>
        <AtmStreet screen="03:14" screenRed light={1.2} />
        <Hero x={MX} y={FLOOR} pose="stand" cap {...MULE} brow={0.1} browLift={2} mouth={0} headTilt={-4} />
        <Bag x={MX + 50} y={FLOOR - 150} fill={landed / 5} />
        {drops.map((t, i) => {
          const g = f - t;
          if (g < 0 || g > 40) return null;
          const k = interpolate(g, [6, 40], [0, 1], {...CL, easing: Easing.in(Easing.quad)});
          const x = ATM_SLOT[0] - 70 * k;
          const y = ATM_SLOT[1] + 10 + (FLOOR - 160 - ATM_SLOT[1] - 10) * k;
          return <rect key={i} x={x - 26} y={y - 11} width={52} height={22} fill="#C4C4C8" stroke="#6A6A70" strokeWidth={1.5} transform={`rotate(${Math.sin(g * 0.3 + i) * 40} ${x} ${y})`} />;
        })}
      </Stage>
    </Cam>
  );
};

const PerBank: React.FC<SP> = ({d}) => {
  const f = useCurrentFrame();
  const n = interpolate(f, [4, 60], [0, 10], EASE);
  const o = interpolate(f, [50, 62], [0, 1], CL);
  return (
    <Cam dur={d} push={[1, 1.05]} focus={[900, 500]}>
      <Stage>
        <Backdrop />
        <Glow x={700} y={100} r={900} color={C.lamp} opacity={0.25} />
        <rect x={0} y={FLOOR} width={1920} height={220} fill={C.bgFloor} />
        <line x1={0} x2={1920} y1={FLOOR} y2={FLOOR} stroke={C.floorLine} strokeWidth={2} />
        <CashStack x={520} n={n} label={(i) => (i % 3 === 2 || i === 9 ? `$${i + 1}M` : '')} />
        <g opacity={o}>
          <text x={1000} y={430} fontFamily={LOOK.display} fontSize={140} fill={C.accent} letterSpacing={4}>
            $10,000,000
          </text>
          <text x={1006} y={510} fontFamily={LOOK.font} fontWeight={700} fontSize={52} fill={C.white} letterSpacing={8}>
            PER BANK, AT MOST
          </text>
        </g>
      </Stage>
    </Cam>
  );
};

const Count: React.FC<{label: string; to: number; from: number; dur: number}> = ({label, to, from, dur}) => {
  const f = useCurrentFrame();
  const v = Math.round(interpolate(f, [from, from + dur], [0, to], EASE));
  return (
    <div style={{marginRight: 80}}>
      <div style={{fontFamily: LOOK.display, fontSize: 110, color: C.white, lineHeight: 1}}>~{v}</div>
      <div style={{fontFamily: LOOK.font, fontWeight: 700, fontSize: 34, color: '#9A9AA0', letterSpacing: 6}}>{label}</div>
    </div>
  );
};

const MapAll: React.FC<SP> = ({s, d}) => {
  const f = useCurrentFrame();
  const a = at(33, s);
  return (
    <>
      <Cam dur={d} push={[1, 1.06]} focus={[1000, 400]}>
        <Stage>
          <WorldMap pins={interpolate(f, [0, a + 70], [0.4, 1], EASE)} />
        </Stage>
      </Cam>
      <div style={{position: 'absolute', left: 110, bottom: 100, display: 'flex'}}>
        <Count label="BANKS" to={100} from={a} dur={40} />
        <Count label="COUNTRIES" to={30} from={a + 36} dur={30} />
      </div>
    </>
  );
};

// ---------------------------------------------------------------- part IV: the hunt
const Report: React.FC<SP> = ({d}) => (
  <Cam dur={d} push={[1, 1.07]} focus={[800, 420]}>
    <Stage>
      <Doc
        title="KASPERSKY LAB · REPORT"
        lines={['CARBANAK APT:', 'THE GREAT BANK ROBBERY', '', 'Published:  February 2015', 'Banks hit:  ~100', 'Countries:  ~30', 'Losses:     up to $1bn']}
        reveal={[0, 8, 16, 18, 26, 32, 38]}
        size={38}
        gap={58}
        tilt={1.5}
        y={200}
        h={740}
        stamp="PUBLISHED"
        stampAt={62}
      />
    </Stage>
  </Cam>
);

const EUROPE = geo(25, 50);
const MapLater: React.FC<SP> = ({d}) => {
  const f = useCurrentFrame();
  return (
    <>
      <Cam dur={d} push={[1.3, 1.45]} focus={EUROPE}>
        <Stage>
          <WorldMap pins={1} later={interpolate(f, [6, d - 16], [0, 1], CL)} />
        </Stage>
      </Cam>
      {/* legend in the fixed bottom-left HUD slot */}
      <div style={{position: 'absolute', left: 110, bottom: 110, display: 'flex', alignItems: 'center', gap: 18, opacity: interpolate(f, [14, 24], [0, 1], CL)}}>
        <svg width={40} height={40} viewBox="0 0 40 40">
          <circle cx={20} cy={20} r={10} fill="#F2F2F2" stroke={C.accent} strokeWidth={4} />
        </svg>
        <div style={{fontFamily: LOOK.font, fontWeight: 700, fontSize: 36, color: C.white, letterSpacing: 5}}>ATTACKS AFTER THE REPORT</div>
      </div>
    </>
  );
};

const LX = 880; // the leader, between two officers
const Arrest: React.FC<SP> = ({d}) => {
  const f = useCurrentFrame();
  const walk = interpolate(f, [0, 70], [0, 1], EASE);
  return (
    <Cam dur={d} push={[1.05, 1.16]} focus={[880, 560]}>
      <Stage>
        <Alicante />
        <Hero x={LX - 230 + 30 * walk} y={FLOOR} pose="walk" pose2="stand" mix={walk} runPhase={f * 0.14} cap {...POLICE} brow={-0.3} mouth={-0.1} seed={1} />
        <HoodBack x={LX} y={FLOOR} />
        <Hero x={LX} y={FLOOR} pose="stand" {...GANG} brow={0.6} mouth={-0.35} headTilt={10} />
        <HoodRim x={LX} y={FLOOR} />
        <Hero x={LX + 230 - 30 * walk} y={FLOOR} facing={-1} pose="walk" pose2="stand" mix={walk} runPhase={f * 0.14 + 1} cap {...POLICE} brow={-0.3} mouth={-0.1} seed={2} />
        <NameTag x={LX + 10} y={FLOOR - 400} text="ALLEGED LEADER" from={40} />
      </Stage>
    </Cam>
  );
};

const ALICANTE = geo(-0.5, 38.3);
const SOURCES: [string, [number, number], number][] = [
  ['EUROPOL', geo(4.3, 52.1), -1],
  ['FBI', geo(-77, 38.9), 1],
  ['ROMANIA', geo(26.1, 44.4), 1],
  ['BELARUS', geo(27.6, 53.9), 1],
  ['TAIWAN', geo(121.5, 25), 1],
];
const MapCoop: React.FC<SP> = ({s, d}) => {
  const f = useCurrentFrame();
  const a = at(37, s);
  return (
    <Cam dur={d} push={[1.15, 1.3]} focus={[880, 300]}>
      <Stage>
        <WorldMap pins={0} dim={0.8} />
        {SOURCES.map(([name, p, side], i) => {
          const k = interpolate(f, [a + 10 + i * 12, a + 40 + i * 12], [0, 1], EASE);
          const mid: [number, number] = [(p[0] + ALICANTE[0]) / 2, Math.min(p[1], ALICANTE[1]) - 80 - Math.abs(p[0] - ALICANTE[0]) * 0.15];
          return (
            <g key={name} opacity={interpolate(f, [a + i * 12, a + 8 + i * 12], [0, 1], CL)}>
              <circle cx={p[0]} cy={p[1]} r={9} fill={C.white} />
              <text x={p[0] + 18 * side} y={p[1] - 16} textAnchor={side > 0 ? 'start' : 'end'} fontFamily={LOOK.font} fontWeight={700} fontSize={30} fill={C.white} letterSpacing={3}>
                {name}
              </text>
              {k > 0.02 ? (
                <path d={`M${p[0]},${p[1]} Q${mid[0]},${mid[1]} ${ALICANTE[0]},${ALICANTE[1]}`} stroke={C.white} strokeWidth={3} fill="none" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - k} opacity={0.8} />
              ) : null}
            </g>
          );
        })}
        <Glow x={ALICANTE[0]} y={ALICANTE[1]} r={90} color={C.accent} opacity={0.8} />
        <circle cx={ALICANTE[0]} cy={ALICANTE[1]} r={10} fill={C.accent} />
        <text x={ALICANTE[0] - 18} y={ALICANTE[1] + 50} textAnchor="end" fontFamily={LOOK.font} fontWeight={700} fontSize={30} fill={C.accent} letterSpacing={3}>
          ALICANTE
        </text>
        <Marker x={ALICANTE[0]} y={ALICANTE[1]} rx={40} ry={40} from={a + 100} seed={2} />
      </Stage>
    </Cam>
  );
};

const Vault: React.FC<SP> = ({d}) => (
  <Cam dur={d} push={[1, 1.08]} focus={[1100, 520]}>
    <Stage>
      <VaultHall />
      <Hero x={640} y={FLOOR} pose="stand" cap {...POLICE} brow={-0.2} mouth={-0.05} />
    </Stage>
  </Cam>
);

const OneEmail: React.FC<SP> = ({s, d}) => (
  <Cam dur={d} push={[1.2, 1.35]} focus={[1100, 300]}>
    <Stage>
      <Monitor title="MAIL · PAYMENTS DEPARTMENT">
        <Inbox select={1} />
        <Marker x={1108} y={276} rx={544} ry={58} from={at(39, s) + 46} box seed={3} />
      </Monitor>
    </Stage>
  </Cam>
);

const Final: React.FC<SP> = ({d}) => (
  <Cam dur={d} push={[1.4, 1.7]} focus={[800, 560]}>
    <Stage>
      <Office />
      <Desk heroX={CX} lamp={1} />
      <Hero x={CX} y={FLOOR} pose="sit" brow={0.15} mouth={0.05} headTilt={-2} />
      <Lanyard x={CX} y={FLOOR} sit />
    </Stage>
  </Cam>
);

// ---------------------------------------------------------------- shot list: [film frame, scene]
const L = (n: number) => lineAt(n) - 6;
const CH = (n: number) => lineEnd(n) + 2; // chapter card in the pause after line n
const SHOTS: [number, React.FC<SP>][] = [
  [0, AtmNight],
  [L(2), AtmClose],
  [L(4), Mule],
  [L(5), Investigator],
  [L(6), Folder],
  [L(7), MapMoney],
  [L(8), OfficeNight],
  [CH(8), chapter('PART I', 'THE EMAIL')],
  [lineAt(9) - 2, InboxShot],
  [L(10), EmailOpen],
  [L(11), Attachment],
  [lineAt(12) + 40, ClerkBackdoor],
  [L(14), Network],
  [CH(15), chapter('PART II', 'THE WATCHERS')],
  [lineAt(16) - 2, GangShot],
  [L(18), Watched],
  [L(19), FeedGrid],
  [L(20), Montage],
  [L(21), Notebook],
  [L(22), TxLog],
  [CH(22), chapter('PART III', 'THE CASH-OUT')],
  [lineAt(23) - 2, MoneyFlow],
  [L(25), Balance],
  [L(28), Phone],
  [L(29), AtmAgain],
  [L(30), Terminal],
  [L(31), MuleClose],
  [L(32), PerBank],
  [L(33), MapAll],
  [CH(33), chapter('PART IV', 'THE HUNT')],
  [lineAt(34) - 2, Report],
  [L(35), MapLater],
  [L(36), Arrest],
  [L(37), MapCoop],
  [L(38), Vault],
  [L(39), OneEmail],
  [L(40), Final],
];
export const SHOT_COUNT = SHOTS.length;
export const SHOT_STARTS = SHOTS.map((s) => s[0]);

const NARRATOR: [number, number, string][] = [
  [lineAt(1) + 6, lineEnd(1) + 10, 'Kiev, Ukraine · 2013'],
  [lineAt(3), lineEnd(3), 'No card. No PIN.'],
  [lineAt(5), lineEnd(5), 'Kaspersky Lab, Moscow'],
  [lineAt(7), lineEnd(7), 'Over two years · 2013 to 2015'],
  [lineAt(8), lineEnd(8), 'Months pass. No alarm.'],
  [lineAt(12) + 44, lineEnd(13) + 6, 'A bank office, 2013'],
  [lineAt(16), lineEnd(16), 'The gang · location unknown'],
  [lineAt(21), lineEnd(21), 'Two to four months per bank'],
  [lineAt(31), lineEnd(31), 'Kiev · 3:14 AM'],
  [lineAt(34), lineEnd(34), 'February 2015'],
  [lineAt(35), lineEnd(35), '2015 to 2018'],
  [lineAt(36), lineEnd(36), 'Alicante, Spain · March 2018'],
  [lineAt(37), lineEnd(37), 'A joint operation'],
];

export const CarbanakFilm: React.FC = () => (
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
      <TitleCard word="CLICKED." line="Every vault has a human door." accentLine="Someone always holds the key." />
    </Sequence>
    <Narrator lines={NARRATOR} />
    <Letterbox />
    <CarbanakSound />
  </AbsoluteFill>
);

export const FilmCarbanak: React.FC = () => {
  applyLook(LOOKS.documentary);
  return (
    <LookFx look="documentary">
      <CarbanakFilm />
    </LookFx>
  );
};
