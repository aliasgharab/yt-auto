import React from 'react';
import {AbsoluteFill, Easing, interpolate, random, useCurrentFrame} from 'remotion';
import {Sequence} from 'remotion';
import {applyLook, C, FLOOR, LOOK} from '../../theme';
import {LOOKS} from '../../looks';
import {LookFx} from '../../components/LookFx';
import {Hero} from '../../components/Hero';
import {Cam, Flash, Letterbox, Narrator, Stage} from '../../components/Hud';
import {Backdrop, Glow, Ground, Marker} from '../../components/Primitives';
import {TitleCard} from '../../components/TitleCard';
import voice from '../../../public/voice/bnbbridge.json';
import {BnbbridgeSound} from './Sound';
import {
  ArchiveDrawer,
  archiveCardY,
  AttackerDesk,
  BridgeNight,
  BridgeSection,
  ChainRow,
  CODE,
  CODE_X,
  Coin,
  codeY,
  CodeView,
  DECK,
  Doc,
  docLineY,
  ENGRAVE,
  escBox,
  FlowNet,
  GATE_X,
  GateClose,
  HUB,
  IdCard,
  INK,
  KeyClose,
  LOCK,
  MintChart,
  monoW,
  NODE_H,
  NODE_W,
  OverShoulder,
  PadlockClose,
  PAPER,
  ProofTree,
  REG_DEPOSIT_Y,
  RegForm,
  SwitchPanel,
  TREE,
  ValidatorHall,
  Vault,
} from './props';

// ---------------------------------------------------------------- timing (all from the narration)
export const VOICE_AT = 20;
export const lineAt = (n: number) => voice.lines[n - 1].startFrame + VOICE_AT;
export const lineEnd = (n: number) => voice.lines[n - 1].endFrame + VOICE_AT;
export const TITLE_AT = Math.round(voice.duration * 30) + VOICE_AT + 20;
export const BNBBRIDGE_DURATION = TITLE_AT + 360;

const EASE = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic)} as const;
const CL = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

type SP = {s: number; d: number};
const at = (n: number, s: number) => lineAt(n) - s;

// cast codes: the user = light clay, warm light; the bridge's checker = mid clay with a cap,
// under the booth lamp; the attacker = dark clay with a scarf, lit only by a cold screen;
// validator operators = mid-dark clay with headsets.
const GUARD = {fill: '#9A9AA0', backFill: '#6E6E74'};
const ATTACKER = {fill: '#5E5E64', backFill: '#46464C'};
const OPER = {fill: '#86868C', backFill: '#626268'};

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

// a sheet of paper held in a hand (side view), centred on the hand
const HeldPaper: React.FC<{x: number; y: number; o?: number; slip?: number}> = ({x, y, o = 1, slip = 0}) => (
  <g opacity={o}>
    {slip > 0 ? <rect x={x - 46} y={y - 30} width={44} height={56} fill="#2A1416" stroke={C.accent} strokeWidth={3} opacity={slip} /> : null}
    <rect x={x - 30} y={y - 50} width={62} height={82} fill={PAPER} stroke="#7A7A80" strokeWidth={2} />
    {[0, 1, 2, 3].map((i) => (
      <rect key={i} x={x - 20} y={y - 38 + i * 16} width={i === 3 ? 26 : 42} height={5} fill="#6A6A70" />
    ))}
  </g>
);

// ---------------------------------------------------------------- cold open
const ReceiptOpen: React.FC<SP> = ({d}) => (
  <Cam dur={d} push={[1, 1.08]} focus={[860, 400]}>
    <Stage>
      <Doc
        title="WITHDRAWAL RECEIPT"
        header="BNB BEACON CHAIN · CROSS-CHAIN TRANSFER"
        lines={['DATE     AUG 2020', 'BLOCK    110,217,401', 'FROM     BEACON CHAIN', 'TO       SMART CHAIN', 'AMOUNT   0.01 BNB', 'PROOF    e5d2·9c41·b7e2']}
        reveal={[0, 4, 8, 12, 16, 20]}
      >
        <Marker x={620 + monoW('DATE     AUG 2020', 40) / 2} y={docLineY(150, 0) - 13} rx={monoW('DATE     AUG 2020', 40) / 2 + 16} ry={34} from={52} box seed={4} />
      </Doc>
    </Stage>
  </Cam>
);

const HX = 760;
const AttackerShot: React.FC<SP> = ({d}) => {
  const f = useCurrentFrame();
  return (
    <Cam dur={d} push={[1.2, 1.28]} focus={[900, 640]}>
      <Stage>
        <AttackerDesk heroX={HX} />
        <Hero x={HX} y={FLOOR} pose="sit" scarf {...ATTACKER} brow={-0.35} mouth={-0.05} headTilt={2 + Math.sin(f / 40)} />
        <NameTag x={HX + 30} y={FLOOR - 400} text="UNKNOWN ATTACKER" from={16} size={34} />
      </Stage>
    </Cam>
  );
};

const Minted: React.FC<SP> = ({s, d}) => {
  const f = useCurrentFrame();
  const a = at(3, s);
  return (
    <Cam dur={d} push={[1, 1.06]} focus={[900, 560]}>
      <Stage>
        <MintChart
          g1={interpolate(f, [a + 8, a + 50], [0, 1], EASE)}
          g2={interpolate(f, [a + 34, a + 76], [0, 1], EASE)}
          total={interpolate(f, [a + 8, a + 20], [0, 1], CL)}
          usd={interpolate(f, [at(4, s) + 40, at(4, s) + 52], [0, 1], CL)}
        />
      </Stage>
    </Cam>
  );
};

const BridgeWide: React.FC<SP> = ({d}) => {
  const f = useCurrentFrame();
  return (
    <Cam dur={d} push={[1, 1.08]} focus={[960, 560]}>
      <Stage>
        <BridgeNight sign={interpolate(f, [16, 34], [0, 1], CL)} guard={<Hero x={GATE_X + 215} y={DECK} scale={0.55} pose="stand" cap facing={-1} {...GUARD} brow={-0.1} />} />
      </Stage>
    </Cam>
  );
};

const PadlockShot: React.FC<SP> = ({s, d}) => {
  const w = monoW('verify(proof)', 34 * 1.35);
  return (
    <Cam dur={d} push={[1, 1.1]} focus={[960, 640]}>
      <Stage>
        <PadlockClose />
        <Marker x={ENGRAVE[0]} y={ENGRAVE[1] - 4} rx={w / 2 + 16} ry={32} from={at(6, s) + 56} box seed={2} />
      </Stage>
    </Cam>
  );
};

const HalfKey: React.FC<SP> = ({s, d}) => {
  const f = useCurrentFrame();
  const a = at(7, s);
  return (
    <Cam dur={d} push={[1, 1.05]} focus={[1100, 540]}>
      <Stage>
        <KeyClose scan={interpolate(f, [a, a + 48], [0, 1], EASE)} warn={interpolate(f, [a + 50, a + 62], [0, 1], CL)} />
      </Stage>
    </Cam>
  );
};

// ---------------------------------------------------------------- part I: the bridge
const TwoChains: React.FC<SP> = ({s, d}) => {
  const f = useCurrentFrame();
  const a = at(9, s);
  return (
    <Cam dur={d} push={[1, 1.04]} focus={[960, 540]}>
      <Stage>
        <Backdrop dark />
        <Glow x={1200} y={540} r={1000} ry={600} color={C.screen} opacity={0.08} />
        <ChainRow y={300} label="BEACON CHAIN" sub="FOR TRADING" subO={interpolate(f, [a, a + 10], [0, 1], CL)} speed={2} base={279_400_120} glyph="trade" />
        <ChainRow y={660} label="SMART CHAIN" sub="FOR APPS" subO={interpolate(f, [a + 34, a + 44], [0, 1], CL)} speed={2.6} base={21_955_810} glyph="apps" />
      </Stage>
    </Cam>
  );
};

const LockRelease: React.FC<SP> = ({s, d}) => {
  const f = useCurrentFrame();
  const a11 = at(11, s);
  const a12 = at(12, s);
  const offer = interpolate(f, [a11 - 10, a11 + 22], [0, 1], EASE);
  const into = interpolate(f, [a11 + 26, a11 + 52], [0, 1], EASE);
  const leftOpen = 1 - interpolate(f, [a11 + 54, a11 + 72], [0, 1], EASE);
  const rightOpen = interpolate(f, [a12 + 6, a12 + 30], [0, 1], EASE);
  const out = interpolate(f, [a12 + 26, a12 + 56], [0, 1], EASE);
  const hand: [number, number] = [600 - (46 + 58 * offer), FLOOR - (153 + 56 * offer)];
  const door: [number, number] = [300, FLOOR - 180];
  const pulse = interpolate(f, [at(10, s) + 30, at(10, s) + 80], [0, 1], CL);
  const cx = hand[0] + (door[0] - hand[0]) * into;
  const cy = hand[1] + (door[1] - hand[1]) * into;
  return (
    <Cam dur={d} push={[1.12, 1.18]} focus={[960, 780]}>
      <Stage>
        <BridgeSection pulse={pulse > 0 && pulse < 1 ? pulse : -1} />
        <Vault x={140} open={leftOpen} label="BEACON CHAIN" lockO={1 - leftOpen > 0.9 ? 1 : 0} tag="LOCKED" tagO={interpolate(f, [a11 + 70, a11 + 80], [0, 1], CL)} coins={1 - leftOpen > 0.5 ? 0 : 0} />
        <Vault x={1460} open={rightOpen} label="SMART CHAIN" coins={out < 0.2 ? 6 : 0} tag="RELEASED" tagO={interpolate(f, [a12 + 40, a12 + 50], [0, 1], CL)} />
        {/* the user's coins, handed into the left vault */}
        {into < 1
          ? [0, 1, 2].map((i) => <Coin key={i} x={cx} y={cy - i * 10} s={0.9} />)
          : null}
        {/* coins slide out of the right vault onto the far bank */}
        {out > 0
          ? [0, 1, 2, 3, 4, 5].map((i) => (
              <Coin key={'o' + i} x={1620 + (i % 3) * 44 * out - 44 * out} y={FLOOR - 180 + (172 - Math.floor(i / 3) * 18) * out} s={0.9} />
            ))
          : null}
        <Hero x={600} y={FLOOR} pose="stand" pose2="offer" mix={offer * (1 - interpolate(f, [a11 + 60, a11 + 90], [0, 1], EASE))} facing={-1} brow={-0.05} mouth={0.15} />
      </Stage>
    </Cam>
  );
};

const GateProof: React.FC<SP> = ({s, d}) => {
  const f = useCurrentFrame();
  const a13 = at(13, s);
  const a14 = at(14, s);
  const m = interpolate(f, [a14 + 20, a14 + 50], [0, 1], EASE);
  const px = 700 + 46 + 58 * m;
  const py = FLOOR - (153 + 56 * m);
  return (
    <Cam dur={d} push={[1.15, 1.24]} focus={[1000, 620]}>
      <Stage>
        <GateClose sign={interpolate(f, [a14 + 4, a14 + 16], [0, 1], EASE)} />
        <Hero x={1420} y={FLOOR} pose="stand" cap facing={-1} {...GUARD} brow={interpolate(f, [a13 + 20, a13 + 40], [0, 0.45], EASE)} browLift={interpolate(f, [a13 + 20, a13 + 40], [0, 6], EASE)} mouth={-0.1} />
        <Hero x={700} y={FLOOR} pose="stand" pose2="offer" mix={m} brow={0.1} mouth={0.1} />
        <HeldPaper x={px} y={py} o={interpolate(f, [a14 + 20, a14 + 30], [0, 1], CL)} />
        <NameTag x={1430} y={FLOOR - 396} text="THE BRIDGE'S CHECKER" from={a13 + 10} size={30} flip />
      </Stage>
    </Cam>
  );
};

const ProofPaper: React.FC<SP> = ({d}) => {
  const root = 'ROOT  e5d2a0f8';
  return (
    <Cam dur={d} push={[1.04, 1.12]} focus={[800, 480]}>
      <Stage>
        <Doc
          title="PROOF OF DEPOSIT"
          header="MERKLE PROOF · BNB BEACON CHAIN"
          lines={['LEAF  deposit 0.01 BNB', 'HASH  7f3a91c2', '  ↳   b7e2c044', '  ↳   9c41b7e2', root]}
          reveal={[0, 3, 6, 9, 12]}
          tilt={1.5}
        >
          <Marker x={620 + monoW(root, 40) / 2} y={docLineY(150, 4) - 13} rx={monoW(root, 40) / 2 + 16} ry={34} from={34} box seed={6} />
        </Doc>
      </Stage>
    </Cam>
  );
};

const TreeBuild: React.FC<SP> = ({s, d}) => {
  const f = useCurrentFrame();
  return (
    <Cam dur={d} push={[1, 1.05]} focus={[760, 520]}>
      <Stage>
        <ProofTree build={interpolate(f, [at(16, s), at(16, s) + 96], [0, 1], CL)} />
      </Stage>
    </Cam>
  );
};

const TreeTamper: React.FC<SP> = ({s, d}) => {
  const f = useCurrentFrame();
  const a17 = at(17, s);
  const a18 = at(18, s);
  const reset = interpolate(f, [a18 - 8, a18 + 10], [0, 1], CL);
  const tamper = reset >= 1 ? 0 : interpolate(f, [a17 + 28, a17 + 92], [0, 1], CL);
  const scale = interpolate(f, [0, a17 + 30, a17 + 100], [1.55, 1.55, 1.0], EASE);
  return (
    <AbsoluteFill style={{scale: String(scale), transformOrigin: '420px 760px'}}>
      <Stage>
        <ProofTree tamper={tamper} match={interpolate(f, [a18 + 10, a18 + 22], [0, 1], CL)} />
      </Stage>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------- part II: the forgery
const Register: React.FC<SP> = ({s, d}) => {
  const f = useCurrentFrame();
  const dep = at(20, s);
  return (
    <Cam dur={d} push={[1, 1.06]} focus={[1100, 520]}>
      <Stage>
        <OverShoulder title="relayer-hub · register">
          <RegForm f={f} from={20} depositAt={dep} />
          <Marker x={1170} y={REG_DEPOSIT_Y} rx={424} ry={50} from={dep + 26} box seed={3} />
        </OverShoulder>
      </Stage>
    </Cam>
  );
};

const Archive: React.FC<SP> = ({s, d}) => {
  const f = useCurrentFrame();
  const rise = interpolate(f, [at(21, s) + 20, at(21, s) + 70], [0, 1], EASE);
  const cy = archiveCardY(rise);
  const w = monoW('DATE    AUG 2020', 36);
  return (
    <Cam dur={d} push={[1, 1.08]} focus={[960, 380]}>
      <Stage>
        <ArchiveDrawer rise={rise} />
        <Marker x={640 + w / 2} y={cy + 170 - 12} rx={w / 2 + 16} ry={32} from={at(22, s) + 34} box seed={5} />
      </Stage>
    </Cam>
  );
};

const FakeLeaf: React.FC<SP> = ({s, d}) => {
  const f = useCurrentFrame();
  const G = TREE.G;
  return (
    <Cam dur={d} push={[1.1, 1.2]} focus={[1300, 500]}>
      <Stage>
        <ProofTree fake={interpolate(f, [at(23, s) + 24, at(23, s) + 62], [0, 1], EASE)} />
        <Marker x={G.x} y={G.y} rx={(NODE_W + 90) / 2 + 14} ry={(NODE_H + 22) / 2 + 14} from={at(24, s) + 44} box seed={7} />
      </Stage>
    </Cam>
  );
};

const CodeFlaw: React.FC<SP> = ({d}) => {
  const w = monoW(CODE[6], 34);
  const top = codeY(3) - 30;
  const bot = codeY(6) + 12;
  return (
    <Cam dur={d} push={[1, 1.05]} focus={[760, 520]}>
      <Stage>
        <CodeView />
        <Marker x={CODE_X + w / 2} y={(top + bot) / 2} rx={w / 2 + 16} ry={(bot - top) / 2 + 10} from={18} box seed={8} />
      </Stage>
    </Cam>
  );
};

const OneSide: React.FC<SP> = ({s, d}) => {
  const f = useCurrentFrame();
  const a = at(26, s);
  return (
    <Cam dur={d} push={[1.22, 1.3]} focus={[900, 320]}>
      <Stage>
        <ProofTree
          fake={1}
          scan={interpolate(f, [a + 4, a + 70], [0, 1], CL)}
          ignore={interpolate(f, [a + 56, a + 84], [0, 1], EASE)}
          match={interpolate(f, [a + 76, a + 88], [0, 1], CL)}
        />
      </Stage>
    </Cam>
  );
};

const GuardMatch: React.FC<SP> = ({s, d}) => {
  const f = useCurrentFrame();
  const a27 = at(27, s);
  const a28 = at(28, s);
  // the proof rides along the counter's rail; the extra slip is clipped behind it
  const x = interpolate(f, [0, a27 + 26, a28 + 4, d - 2], [-80, 820, 820, 2080], EASE);
  const ok = interpolate(f, [a27 + 30, a27 + 40], [0, 1], CL);
  const counterY = FLOOR - 190;
  const t = f;
  return (
    <Cam dur={d} push={[1, 1.06]} focus={[960, 520]}>
      <Stage>
        <Ground floor={FLOOR} />
        <rect x={360} y={120} width={1200} height={FLOOR - 120} fill="#202024" />
        <rect x={420} y={250} width={1080} height={FLOOR - 250} fill="#161618" />
        <Glow x={960} y={260} r={620} ry={420} color={C.lamp} opacity={0.35 + 0.02 * Math.sin(t / 9)} />
        {/* the root display on the booth wall */}
        <rect x={700} y={140} width={520} height={92} rx={8} fill="#111113" stroke="#45454B" strokeWidth={3} />
        <text x={960} y={202} textAnchor="middle" fontFamily={LOOK.mono} fontWeight={700} fontSize={40} fill={ok > 0 ? C.white : '#5A5A60'}>
          {ok > 0 ? 'ROOT e5d2a0f8 ✓' : 'ROOT ········'}
        </text>
        {ok > 0 ? <Glow x={960} y={186} r={300} ry={90} color={C.white} opacity={0.25 * ok} /> : null}
        <Hero x={1010} y={FLOOR} scale={1.45} pose="stand" cap facing={-1} {...GUARD} brow={-0.15 + 0.2 * ok} mouth={0.35 * ok} headTilt={-6 + 8 * ok} />
        {/* counter (hides his legs) and the rail */}
        <rect x={0} y={counterY} width={1920} height={1080 - counterY} fill="#34343A" />
        <rect x={0} y={FLOOR} width={1920} height={1080 - FLOOR} fill="#000" opacity={0.25} />
        <rect x={0} y={counterY} width={1920} height={10} fill="#4A4A50" />
        <line x1={0} x2={1920} y1={counterY - 4} y2={counterY - 4} stroke="#6A6A70" strokeWidth={4} />
        {/* the proof (upright in a clip), the extra slip trailing behind it */}
        <g transform={`translate(${x} ${counterY - 4})`}>
          <rect x={-150} y={-120} width={90} height={116} fill="#2A1416" stroke={C.accent} strokeWidth={4} />
          <rect x={-136} y={-98} width={60} height={6} fill={C.accent} opacity={0.7} />
          <rect x={-136} y={-80} width={44} height={6} fill={C.accent} opacity={0.7} />
          <line x1={-60} x2={-40} y1={-60} y2={-60} stroke="#8A8A90" strokeWidth={4} />
          <rect x={-40} y={-210} width={160} height={206} fill={PAPER} stroke="#7A7A80" strokeWidth={2} />
          <text x={40} y={-170} textAnchor="middle" fontFamily={LOOK.font} fontWeight={700} fontSize={22} fill={INK} letterSpacing={2}>
            PROOF
          </text>
          {[0, 1, 2, 3, 4].map((i) => (
            <rect key={i} x={-22} y={-150 + i * 26} width={i % 2 ? 90 : 124} height={7} fill="#6A6A70" />
          ))}
          <rect x={20} y={-4} width={40} height={10} fill="#8A8A90" />
        </g>
      </Stage>
    </Cam>
  );
};

const FakeOrder: React.FC<SP> = ({s, d}) => {
  const l0 = 'SEND     1,000,000 BNB';
  return (
    <Cam dur={d} push={[1, 1.1]} focus={[860, 520]}>
      <Stage>
        <Doc x={510} y={240} w={900} h={560} title="EXTRA ENTRY" header="HIDDEN INSIDE THE PROOF" lines={[l0, 'TO       0x489a…9bec', 'FROM     BRIDGE HUB']} reveal={[2, 10, 18]} tilt={-1.5}>
          <Marker x={570 + monoW(l0, 40) / 2} y={docLineY(240, 0) - 13} rx={monoW(l0, 40) / 2 + 16} ry={34} from={at(29, s) + 30} box seed={9} />
        </Doc>
      </Stage>
    </Cam>
  );
};

const Agreed: React.FC<SP> = ({d}) => {
  const f = useCurrentFrame();
  const open = interpolate(f, [4, 22], [0, 1], EASE);
  const cx = 960;
  const cy = 665;
  return (
    <>
      <Cam dur={d} push={[1.05, 1.12]} focus={[960, 520]}>
        <Stage>
          <Ground floor={FLOOR + 120} />
          <g transform={`translate(960 ${FLOOR + 120}) scale(1.75) translate(-1620 ${-FLOOR})`}>
            <Vault x={1460} open={open} label="SMART CHAIN" />
          </g>
          {/* coins pour out */}
          {Array.from({length: 40}, (_, i) => {
            const g = f - 22 - i * 0.7;
            if (g < 0) return null;
            const vx = 4 + random(`vx${i}`) * 16;
            const vy = -6 + random(`vy${i}`) * 8;
            const px = cx + vx * g;
            const py = Math.min(FLOOR + 110, cy + vy * g + 0.6 * g * g);
            return <Coin key={i} x={px} y={py} s={1.3} />;
          })}
        </Stage>
      </Cam>
      <Flash at={[22]} />
    </>
  );
};

const Again: React.FC<SP> = ({d}) => {
  const f = useCurrentFrame();
  return (
    <Cam dur={d} push={[1.2, 1.26]} focus={[1000, 560]}>
      <Stage>
        <MintChart g1={1} g2={interpolate(f, [8, 48], [0, 1], EASE)} total={1} />
      </Stage>
    </Cam>
  );
};

// ---------------------------------------------------------------- part III: the freeze
const MoneyMoves: React.FC<SP> = ({s, d}) => {
  const f = useCurrentFrame();
  const a = at(33, s);
  const g = (k: number) => interpolate(f, [a + k, a + k + 20], [0, 1], EASE);
  return (
    <Cam dur={d} push={[1, 1.06]} focus={HUB}>
      <Stage>
        <FlowNet show={[g(-2), g(24), g(56)]} />
      </Stage>
    </Cam>
  );
};

const Validators: React.FC<SP> = ({s, d}) => {
  const f = useCurrentFrame();
  const alarm = interpolate(f, [at(34, s) + 62, at(34, s) + 70], [0, 1], CL);
  const look = interpolate(f, [at(34, s) + 70, at(34, s) + 90], [0, 1], EASE);
  return (
    <Cam dur={d} push={[1.06, 1.16]} focus={[960, 560]}>
      <Stage>
        <ValidatorHall alarm={alarm} />
        <Hero x={470} y={FLOOR} pose="stand" headphones {...OPER} brow={0.1 + 0.4 * look} browLift={8 * look} headTilt={-10 * look} seed={1} />
        <Hero x={1000} y={FLOOR} pose="stand" headphones facing={-1} {...OPER} brow={0.1 + 0.5 * look} browLift={10 * look} headTilt={8 * look} seed={2} />
        <Hero x={1480} y={FLOOR} pose="stand" headphones facing={-1} {...OPER} brow={0.2 + 0.4 * look} browLift={6 * look} headTilt={6 * look} seed={3} />
        <NameTag x={1020} y={FLOOR - 410} text="VALIDATORS" from={10} size={34} />
      </Stage>
    </Cam>
  );
};

const ChainHalt: React.FC<SP> = ({s, d}) => {
  const f = useCurrentFrame();
  const halt = at(35, s) + 18;
  return (
    <Cam dur={d} push={[1.12, 1.16]} focus={[300, 540]}>
      <Stage>
        <Backdrop dark />
        <ChainRow y={480} label="SMART CHAIN" sub="STOPPED" subO={interpolate(f, [halt, halt + 8], [0, 1], CL)} speed={3} haltAt={halt} base={21_955_920} glyph="apps" stampO={interpolate(f, [halt + 4, halt + 8], [0, 1], CL)} />
      </Stage>
    </Cam>
  );
};

const Switches: React.FC<SP> = ({s, d}) => {
  const a = at(36, s);
  return (
    <Cam dur={d} push={[1, 1.06]} focus={[960, 200]}>
      <Stage>
        <SwitchPanel offAt={(i) => a + 44 + Math.floor(i * 1.4 + random(`sw${i}`) * 6)} />
      </Stage>
    </Cam>
  );
};

const Trapped: React.FC<SP> = ({s, d}) => {
  const f = useCurrentFrame();
  const frozen = interpolate(f, [at(37, s) + 24, at(37, s) + 54], [0, 1], EASE);
  const escape = interpolate(f, [at(38, s) + 36, at(38, s) + 80], [0, 1], EASE);
  const b = escBox(1);
  return (
    <Cam dur={d} push={[1, 1.05]} focus={[1100, 560]}>
      <Stage>
        <MintChart g1={1} g2={1} frozen={frozen} escape={escape} escO={frozen > 0 ? 1 : 0} />
        <Marker x={b.x + b.w / 2} y={b.y + b.h / 2} rx={b.w / 2 + 16} ry={b.h / 2 + 16} from={at(38, s) + 84} box seed={10} />
      </Stage>
    </Cam>
  );
};

const Patched: React.FC<SP> = ({d}) => {
  const f = useCurrentFrame();
  return (
    <Cam dur={d} push={[1.22, 1.28]} focus={[800, 500]}>
      <Stage>
        <CodeView fix={interpolate(f, [8, 62], [0, 1], CL)} />
      </Stage>
    </Cam>
  );
};

const Unnamed: React.FC<SP> = ({s, d}) => {
  const f = useCurrentFrame();
  return (
    <Cam dur={d} push={[1, 1.08]} focus={[960, 540]}>
      <Stage>
        <IdCard stampO={interpolate(f, [at(40, s) + 34, at(40, s) + 38], [0, 1], CL)} />
      </Stage>
    </Cam>
  );
};

// The end: the bridge at night, the checker alone at his gate. A slow push to the lock.
const Ending: React.FC<SP> = ({s, d}) => {
  const f = useCurrentFrame();
  const a42 = at(42, s);
  const push = interpolate(f, [0, d], [1, 1.75], {...CL, easing: Easing.inOut(Easing.quad)});
  const red = interpolate(f, [a42 + 30, a42 + 50], [0, 1], EASE);
  return (
    <AbsoluteFill style={{scale: String(push), transformOrigin: `${LOCK[0]}px ${LOCK[1] - 40}px`}}>
      <Stage>
        <BridgeNight lockRed={red} guard={<Hero x={GATE_X + 215} y={DECK} scale={0.6} pose="stand" cap facing={-1} {...GUARD} brow={0.55} mouth={-0.3} headTilt={-4 + Math.sin(f / 60)} />} />
        <Marker x={LOCK[0]} y={LOCK[1] - 24} rx={92} ry={110} from={a42 + 52} seed={11} />
      </Stage>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------- shot list: [film frame, scene]
const L = (n: number) => lineAt(n) - 6;
const CH = (n: number) => lineEnd(n) + 2; // chapter card in the pause after line n
const SHOTS: [number, React.FC<SP>][] = [
  [0, ReceiptOpen],
  [L(2), AttackerShot],
  [L(3), Minted],
  [L(5), BridgeWide],
  [L(6), PadlockShot],
  [L(7), HalfKey],
  [CH(7), chapter('PART I', 'THE BRIDGE')],
  [L(8), TwoChains],
  [L(10), LockRelease],
  [L(13), GateProof],
  [L(15), ProofPaper],
  [L(16), TreeBuild],
  [L(17), TreeTamper],
  [CH(18), chapter('PART II', 'THE FORGERY')],
  [L(19), Register],
  [L(21), Archive],
  [L(23), FakeLeaf],
  [L(25), CodeFlaw],
  [L(26), OneSide],
  [L(27), GuardMatch],
  [L(29), FakeOrder],
  [L(30), Agreed],
  [L(31), Again],
  [CH(31), chapter('PART III', 'THE FREEZE')],
  [L(32), MoneyMoves],
  [L(34), Validators],
  [L(35), ChainHalt],
  [L(36), Switches],
  [L(37), Trapped],
  [L(39), Patched],
  [L(40), Unnamed],
  [L(41), Ending],
];
export const SHOT_COUNT = SHOTS.length;

const NARRATOR: [number, number, string][] = [
  [lineAt(2), lineEnd(2) + 8, 'October 2022'],
  [lineAt(5) + 4, lineEnd(5) + 6, 'BNB Chain · Binance'],
  [lineAt(8), lineEnd(8) + 4, 'Two chains · one company'],
  [lineAt(10), lineEnd(10), 'The bridge'],
  [lineAt(16), lineEnd(16), 'A Merkle proof · fingerprints sealing fingerprints'],
  [lineAt(19), lineEnd(19) + 6, '6 October 2022 · BNB Smart Chain'],
  [lineAt(30), lineEnd(30) + 6, '1,000,000 BNB · released'],
  [lineAt(32), lineEnd(32) + 4, '6 October · within hours'],
  [lineAt(36), lineEnd(36), 'BNB Smart Chain halted'],
  [lineEnd(41) + 6, TITLE_AT - 10, 'The chain restarted the next day'],
];

export const BnbbridgeFilm: React.FC = () => (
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
      <TitleCard word="FORGED." line="Every proof trusts its checker." accentLine="Check the checker." />
    </Sequence>
    <Narrator lines={NARRATOR} />
    <Letterbox />
    <BnbbridgeSound />
  </AbsoluteFill>
);

export const FilmBnbbridge: React.FC = () => {
  applyLook(LOOKS.documentary);
  return (
    <LookFx look="documentary">
      <BnbbridgeFilm />
    </LookFx>
  );
};
