import React from 'react';
import {AbsoluteFill, Easing, interpolate, Sequence, useCurrentFrame} from 'remotion';
import {applyLook, C, FLOOR, LOOK} from '../../theme';
import {LOOKS} from '../../looks';
import {LookFx} from '../../components/LookFx';
import {Hero} from '../../components/Hero';
import {Cam, Letterbox, Narrator, Stage} from '../../components/Hud';
import {Glow, Ground, Marker} from '../../components/Primitives';
import {TitleCard} from '../../components/TitleCard';
import voice from '../../../public/voice/tanstack.json';
import {TanstackSound} from './Sound';
import {
  ADV,
  ADV_ACTION,
  advActionY,
  ApproveScreen,
  Advisory,
  BAD_FILE,
  Belt,
  CodeSheet,
  Crate,
  CrateOpen,
  DeskSet,
  DownloadsChart,
  ForumPost,
  KeyGlyph,
  Laptop,
  monoW,
  PackageCard,
  PhoneClose,
  PIPE,
  Pipeline,
  itemX,
  PostmortemBoard,
  ReviewWall,
  Robot,
  RobotGrid,
  RobotPanel,
  SecretScan,
  ServerBox,
  Skyline,
  Spread,
  Terminal,
  TokenList,
  ToolShelf,
  VCOL,
  VersionList,
  VROWS,
  Warehouse,
  WF,
  WF_BAD,
  WH_CRATE,
  Workflow,
} from './props';

// ---------------------------------------------------------------- timing (all from the narration)
export const VOICE_AT = 20;
export const lineAt = (n: number) => voice.lines[n - 1].startFrame + VOICE_AT;
export const lineEnd = (n: number) => voice.lines[n - 1].endFrame + VOICE_AT;
export const TITLE_AT = Math.round(voice.duration * 30) + VOICE_AT + 20;
export const TANSTACK_DURATION = TITLE_AT + 360;

const EASE = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic)} as const;
const CL = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

type SP = {s: number; d: number};
const at = (n: number, s: number) => lineAt(n) - s;

// cast codes: maintainers = light clay with glasses, warm lamp light;
// attackers = dark clay with a scarf, lit only by a cold screen;
// researchers = mid clay with headphones. The robot is a grey machine with one white eye.
const ATTACKER = {fill: '#4A4A50', backFill: '#36363B', cap: true, scarf: true};
const OTHER = {fill: '#8E8E94', backFill: '#6A6A70'};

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

// ---------------------------------------------------------------- cold open
const LateNight: React.FC<SP> = ({d}) => {
  const f = useCurrentFrame();
  return (
    <Cam dur={d} push={[1.15, 1.22]} focus={[900, 600]}>
      <Stage>
        <DeskSet heroX={760} />
        <Hero x={760} y={FLOOR} pose="sit" glasses brow={-0.1} mouth={0.2} headTilt={2 + Math.sin(f / 40)} />
      </Stage>
    </Cam>
  );
};

const InstallTrust: React.FC<SP> = ({s, d}) => {
  const a = at(2, s);
  return (
    <Cam dur={d} push={[1, 1.05]} focus={[1000, 420]}>
      <Stage>
        <Terminal
          lines={[
            {text: '$ npm install @tanstack/react-router', at: 4, cps: 1.6},
            {text: '+ @tanstack/react-router@1.121.0', at: a + 30, dim: true, cps: 4},
            {text: '  published by tanstack   ✓ trusted', at: a + 52, cps: 3},
            {text: 'added 1 package in 2s', at: a + 84, dim: true, cps: 4},
          ]}
        />
      </Stage>
    </Cam>
  );
};

const NotQuite: React.FC<SP> = ({s, d}) => {
  const f = useCurrentFrame();
  const a = at(3, s);
  return (
    <Cam dur={d} push={[1, 1.06]} focus={[960, 560]}>
      <Stage>
        <Ground floor={900} />
        <Glow x={960} y={150} r={900} ry={500} color={C.lamp} opacity={0.3} />
        <Crate x={960} y={900} w={680} h={500} label="@tanstack" sub="react-router" seal={1} poison={interpolate(f, [a + 14, a + 30], [0, 1], EASE)} />
      </Stage>
    </Cam>
  );
};

const Family: React.FC<SP> = ({s, d}) => {
  const f = useCurrentFrame();
  const a = at(4, s);
  return (
    <Cam dur={d} push={[1, 1.06]} focus={[960, 560]}>
      <Stage>
        <ToolShelf show={[0, 1, 2, 3, 4].map((i) => interpolate(f, [a + 6 + i * 10, a + 22 + i * 10], [0, 1], EASE))} />
      </Stage>
    </Cam>
  );
};

const Downloads: React.FC<SP> = ({s, d}) => {
  const f = useCurrentFrame();
  const a = at(5, s);
  return (
    <Cam dur={d} push={[1, 1.04]} focus={[960, 560]}>
      <Stage>
        <DownloadsChart grow={interpolate(f, [a, a + 70], [0, 1], CL)} total={interpolate(f, [a + 6, a + 76], [0, 1], EASE)} />
      </Stage>
    </Cam>
  );
};

const WhoUses: React.FC<SP> = ({s, d}) => {
  const f = useCurrentFrame();
  const a = at(6, s);
  const cut = a + 80;
  return (
    <>
      <Sequence durationInFrames={cut} layout="none">
        <Cam dur={cut} push={[1, 1.05]} focus={[960, 640]}>
          <Stage>
            <Skyline small={interpolate(f, [a, a + 26], [0, 1], EASE)} big={interpolate(f, [a + 38, a + 66], [0, 1], EASE)} />
          </Stage>
        </Cam>
      </Sequence>
      <Sequence from={cut} durationInFrames={d - cut} layout="none">
        <PhoneShot d={d - cut} />
      </Sequence>
    </>
  );
};
const PhoneShot: React.FC<{d: number}> = ({d}) => {
  const f = useCurrentFrame();
  return (
    <Cam dur={d} push={[1, 1.08]} focus={[960, 540]}>
      <Stage>
        <PhoneClose lit={interpolate(f, [14, 30], [0, 1], EASE)} />
      </Stage>
    </Cam>
  );
};

const Maintainers: React.FC<SP> = ({s, d}) => {
  const f = useCurrentFrame();
  const a = at(7, s);
  const ok = interpolate(f, [a + 82, a + 92], [0, 1], CL);
  return (
    <Cam dur={d} push={[1, 1.05]} focus={[960, 560]}>
      <Stage>
        <ReviewWall pub={interpolate(f, [a + 38, a + 48], [0, 1], CL)} ok={ok} />
        <Hero x={520} y={FLOOR} scale={1.2} pose="stand" glasses brow={-0.1} mouth={0.15} headTilt={-4} />
        <Hero x={1400} y={FLOOR} scale={1.2} pose="stand" facing={-1} {...OTHER} brow={0.05 - 0.15 * ok} mouth={0.1 + 0.3 * ok} headTilt={4} seed={2} />
        <NameTag x={500} y={FLOOR - 470} text="MAINTAINER" from={a + 4} flip size={34} />
        <NameTag x={1420} y={FLOOR - 470} text="REVIEWER" from={a + 60} size={34} />
      </Stage>
    </Cam>
  );
};

// marker box around the two new rows in the versions list
const NEW_BOX = (() => {
  const l = VCOL[0] - 24;
  const r = VCOL[2] + monoW('—  nobody', 38) + 24;
  const top = VROWS(0) + 12 - 34 - 10;
  const bot = VROWS(1) + 12 + 12;
  return {x: (l + r) / 2, y: (top + bot) / 2, rx: (r - l) / 2, ry: (bot - top) / 2};
})();

const NewVersions: React.FC<SP> = ({s, d}) => {
  const f = useCurrentFrame();
  const a = at(8, s);
  return (
    <Cam dur={d} push={[1, 1.06]} focus={[960, 440]}>
      <Stage>
        <VersionList newRows={interpolate(f, [a + 42, a + 64], [0, 1], CL)} />
        <Marker x={NEW_BOX.x} y={NEW_BOX.y} rx={NEW_BOX.rx} ry={NEW_BOX.ry} from={a + 84} box seed={4} />
      </Stage>
    </Cam>
  );
};

// ---------------------------------------------------------------- part I: the robot
const LightsOn: React.FC<SP> = ({s, d}) => {
  const f = useCurrentFrame();
  const a = at(10, s);
  const on = interpolate(f, [a - 4, a + 16], [0, 1], EASE);
  return (
    <Cam dur={d} push={[1, 1.05]} focus={[840, 520]}>
      <Stage>
        <Pipeline lights={on} eye={on} signs={[on, on, on]} item={0.04} speed={on} sign={on} />
      </Stage>
    </Cam>
  );
};

const Approve: React.FC<SP> = () => {
  const f = useCurrentFrame();
  return (
    <Stage>
      <ApproveScreen cursor={interpolate(f, [4, 30], [0, 1], EASE)} click={interpolate(f, [34, 46], [0, 1], CL)} />
    </Stage>
  );
};

const Flow: React.FC<SP> = ({s, d}) => {
  const f = useCurrentFrame();
  const a = at(12, s);
  const u = interpolate(f, [0, d], [0.14, 0.86]);
  const hit = (PIPE.robotX - itemX(0.14)) / (itemX(0.86) - itemX(0.14)) * d;
  const arm = interpolate(f, [hit - 12, hit - 2, hit + 6, hit + 18], [0, 1, 1, 0], EASE);
  return (
    <Cam dur={d} push={[1.12, 1.18]} focus={[960, 520]}>
      <Stage>
        <Pipeline
          signs={[interpolate(f, [a + 34, a + 42], [0, 1], CL), interpolate(f, [a + 62, a + 70], [0, 1], CL), interpolate(f, [a + 92, a + 100], [0, 1], CL)]}
          item={u}
          arm={arm}
        />
      </Stage>
    </Cam>
  );
};

const IntoWarehouse: React.FC<SP> = ({d}) => {
  const f = useCurrentFrame();
  return (
    <Cam dur={d} push={[1, 1.06]} focus={[960, 640]}>
      <Stage>
        <Warehouse slide={interpolate(f, [6, 66], [0, 1], EASE)} />
      </Stage>
    </Cam>
  );
};

const Panel: React.FC<SP> = ({s, d}) => {
  const f = useCurrentFrame();
  const a = at(14, s);
  return (
    <Cam dur={d} push={[1, 1.05]} focus={[960, 600]}>
      <Stage>
        <RobotPanel a={interpolate(f, [a + 14, a + 18], [0, 1], CL)} b={interpolate(f, [a + 58, a + 62], [0, 1], CL)} />
      </Stage>
    </Cam>
  );
};

const RobotClose: React.FC<SP> = ({s, d}) => {
  const f = useCurrentFrame();
  const a16 = at(16, s);
  return (
    <Cam dur={d} push={[1.15, 1.4]} focus={[960, 360]}>
      <Stage>
        <Ground floor={FLOOR} />
        <Glow x={960} y={120} r={700} ry={360} color={C.lamp} opacity={0.25} />
        <Belt x0={0} x1={1920} y={760} />
        {[0, 1, 2, 3].map((i) => {
          const x = ((f * 4 + i * 520) % 2080) - 80;
          return <Crate key={i} x={x} y={760} w={170} h={130} label="@tanstack" seal={1} />;
        })}
        <Robot x={960} beltY={760} look={Math.sin(f / 30) * 0.6} />
        <Marker x={960 + Math.sin((a16 + 20) / 30) * 0.6 * 26} y={250} rx={64} ry={64} from={a16 + 22} seed={3} />
      </Stage>
    </Cam>
  );
};

// ---------------------------------------------------------------- part II: the poison
const Attackers: React.FC<SP> = ({s, d}) => {
  const f = useCurrentFrame();
  return (
    <Cam dur={d} push={[1.2, 1.28]} focus={[900, 640]}>
      <Stage>
        <DeskSet heroX={760} cold lamp={false} />
        <Hero x={760} y={FLOOR} pose="sit" {...ATTACKER} brow={-0.35} mouth={-0.05} headTilt={2 + Math.sin(f / 40)} />
        <NameTag x={790} y={FLOOR - 400} text="THE ATTACKERS" from={at(17, s) + 10} size={34} />
      </Stage>
    </Cam>
  );
};

const TargetRobot: React.FC<SP> = ({d}) => {
  const f = useCurrentFrame();
  const look = interpolate(f, [10, 34], [0, -1], EASE);
  return (
    <Cam dur={d} push={[1.15, 1.22]} focus={[700, 480]}>
      <Stage>
        <Pipeline lights={0.55} item={0.3} speed={0.6} look={look} />
        <Hero x={330} y={FLOOR} scale={1.3} pose="stand" {...ATTACKER} brow={-0.4} mouth={0.1} headTilt={-8} />
      </Stage>
    </Cam>
  );
};

const BAD_BOX = {x: WF.x + monoW(WF_BAD, WF.size) / 2, y: WF.line0 + 2 * WF.gap - 12, rx: monoW(WF_BAD, WF.size) / 2 + 22, ry: 36};
const Inject: React.FC<SP> = ({s, d}) => {
  const f = useCurrentFrame();
  const a = at(19, s);
  return (
    <Cam dur={d} push={[1, 1.06]} focus={[820, 560]}>
      <Stage>
        <Workflow ins={interpolate(f, [a + 36, a + 64], [0, 1], EASE)} />
        <Marker x={BAD_BOX.x} y={BAD_BOX.y} rx={BAD_BOX.rx} ry={BAD_BOX.ry} from={a + 74} box seed={5} />
      </Stage>
    </Cam>
  );
};

const Obeys: React.FC<SP> = ({s, d}) => {
  const f = useCurrentFrame();
  const a = at(20, s);
  const hit = a + 78;
  const arm = interpolate(f, [hit - 14, hit, hit + 10, hit + 28], [0, 1, 1, 0], EASE);
  const scan = f < hit - 20 ? Math.sin(f / 9) * 0.5 : 0;
  const boxed = f >= hit;
  return (
    <Cam dur={d} push={[1.18, 1.28]} focus={[960, 560]}>
      <Stage>
        <Ground floor={FLOOR} />
        <Glow x={960} y={140} r={800} ry={400} color={C.lamp} opacity={0.25} />
        <Belt x0={100} x1={1820} y={760} speed={0} />
        {boxed ? <Crate x={960} y={760} w={190} h={140} label="@tanstack" seal={interpolate(f, [hit + 4, hit + 14], [0, 1], CL)} poison={interpolate(f, [hit, hit + 16], [0.3, 1], CL)} /> : <CodeSheet x={960} y={760} slip={1} />}
        <Robot x={960} beltY={760} arm={arm} look={scan} top={250} />
      </Stage>
    </Cam>
  );
};

const Published: React.FC<SP> = ({s, d}) => {
  const f = useCurrentFrame();
  const a = at(21, s);
  return (
    <Cam dur={d} push={[1, 1.08]} focus={[960, 700]}>
      <Stage>
        <Warehouse slide={interpolate(f, [4, 60], [0, 1], EASE)} poison={1} />
        <Marker x={WH_CRATE.x} y={WH_CRATE.y} rx={WH_CRATE.w / 2 + 16} ry={WH_CRATE.h / 2 + 16} from={a + 66} box seed={6} />
      </Stage>
    </Cam>
  );
};

const Verified: React.FC<SP> = ({s, d}) => {
  const f = useCurrentFrame();
  const a = at(22, s);
  return (
    <Cam dur={d} push={[1, 1.05]} focus={[960, 520]}>
      <Stage>
        <PackageCard checks={[a + 6, a + 40, a + 74].map((k) => interpolate(f, [k, k + 8], [0, 1], CL))} />
      </Stage>
    </Cam>
  );
};

const Hidden: React.FC<SP> = ({s, d}) => {
  const f = useCurrentFrame();
  const a = at(23, s);
  return (
    <Cam dur={d} push={[1, 1.08]} focus={[BAD_FILE[0], 620]}>
      <Stage>
        <CrateOpen bad={interpolate(f, [a + 22, a + 34], [0, 1], CL)} />
        <Marker x={BAD_FILE[0]} y={BAD_FILE[1] - 16} rx={98} ry={122} from={a + 40} seed={7} />
      </Stage>
    </Cam>
  );
};

const RunsOnInstall: React.FC<SP> = ({s, d}) => {
  const a = at(24, s);
  return (
    <Cam dur={d} push={[1, 1.05]} focus={[1000, 420]}>
      <Stage>
        <Terminal
          lines={[
            {text: '$ npm install @tanstack/react-router', at: 2, cps: 3},
            {text: '+ @tanstack/react-router@1.121.3', at: a + 4, dim: true, cps: 4},
            {text: '> postinstall: node setup.js', at: a + 30, red: true, cps: 3},
            {text: 'added 1 package in 2s', at: a + 58, dim: true, cps: 4},
          ]}
        />
      </Stage>
    </Cam>
  );
};

const Secrets: React.FC<SP> = ({s, d}) => {
  const f = useCurrentFrame();
  const a25 = at(25, s);
  const a26 = at(26, s);
  return (
    <Cam dur={d} push={[1, 1.05]} focus={[1000, 520]}>
      <Stage>
        <SecretScan scan={interpolate(f, [a25 + 8, a26 + 100], [0, 1], CL)} found={[a26 + 2, a26 + 40, a26 + 80].map((k) => (f >= k ? 1 : 0))} />
      </Stage>
    </Cam>
  );
};

const SentHome: React.FC<SP> = ({s, d}) => {
  const f = useCurrentFrame();
  const a = at(27, s);
  const p0 = [560, 470];
  const p1 = [1000, 200];
  const p2 = [1430, 400];
  const bez = (u: number) => [
    (1 - u) * (1 - u) * p0[0] + 2 * (1 - u) * u * p1[0] + u * u * p2[0],
    (1 - u) * (1 - u) * p0[1] + 2 * (1 - u) * u * p1[1] + u * u * p2[1],
  ];
  const path = `M${p0[0]},${p0[1]} Q${p1[0]},${p1[1]} ${p2[0]},${p2[1]}`;
  return (
    <Cam dur={d} push={[1, 1.05]} focus={[960, 560]}>
      <Stage>
        <Ground floor={FLOOR} />
        <Laptop x={560} y={760} s={1.3} red={1} />
        <ServerBox x={1430} y={FLOOR} s={1.15} glow={interpolate(f, [a + 30, a + 40], [0, 1], CL)} />
        <path d={path} stroke="#34343A" strokeWidth={3} fill="none" strokeDasharray="10 10" />
        {[0, 1, 2, 3, 4].map((i) => {
          const u = interpolate(f, [a + i * 7, a + 30 + i * 7], [0, 1], EASE);
          if (u <= 0.02 || u >= 0.98) return null;
          const [x, y] = bez(u);
          return <KeyGlyph key={i} x={x} y={y} s={1.4} />;
        })}
        <text x={560} y={FLOOR + 70} textAnchor="middle" fontFamily={LOOK.font} fontWeight={700} fontSize={34} letterSpacing={4} fill={C.white}>
          A DEVELOPER'S LAPTOP
        </text>
        <text x={1430} y={FLOOR + 70} textAnchor="middle" fontFamily={LOOK.font} fontWeight={700} fontSize={34} letterSpacing={4} fill={C.white}>
          THE ATTACKERS' SERVER
        </text>
      </Stage>
    </Cam>
  );
};

const NextProject: React.FC<SP> = ({s, d}) => {
  const f = useCurrentFrame();
  const a = at(28, s);
  return (
    <Cam dur={d} push={[1.05, 1]} focus={[960, 560]}>
      <Stage>
        <Spread g={interpolate(f, [a + 4, a + 80], [0, 1], CL)} />
      </Stage>
    </Cam>
  );
};

// ---------------------------------------------------------------- part III: the cleanup
const Spotted: React.FC<SP> = ({s, d}) => {
  const f = useCurrentFrame();
  const a30 = at(30, s);
  const spike = interpolate(f, [a30 - 10, a30 + 14], [0, 1], EASE);
  const look = interpolate(f, [a30 + 10, a30 + 30], [0, 1], EASE);
  return (
    <Cam dur={d} push={[1.25, 1.38]} focus={[1000, 560]}>
      <Stage>
        {/* mirrored set: we look from the other side of the room */}
        <g transform="translate(1920 0) scale(-1 1)">
          <DeskSet heroX={700} screen="spike" spike={spike} lamp={false} window={false} flipGraph />
          <Hero x={700} y={FLOOR} pose="sit" headphones {...OTHER} brow={0.1 + 0.25 * look} browLift={12 * look} mouth={-0.1} mouthOpen={0.35 * look} headTilt={-4 * look} />
        </g>
        <NameTag x={1200} y={FLOOR - 400} text="SECURITY RESEARCHERS" from={a30 + 16} size={30} flip />
      </Stage>
    </Cam>
  );
};

const Cleanup: React.FC<SP> = ({s, d}) => {
  const a = at(31, s);
  const c1 = a + 50;
  const c2 = a + 92;
  return (
    <>
      <Sequence durationInFrames={c1} layout="none">
        <CleanVersions a={a} d={c1} />
      </Sequence>
      <Sequence from={c1} durationInFrames={c2 - c1} layout="none">
        <CleanTokens d={c2 - c1} />
      </Sequence>
      <Sequence from={c2} durationInFrames={d - c2} layout="none">
        <CleanWorkflow d={d - c2} />
      </Sequence>
    </>
  );
};
const CleanVersions: React.FC<{a: number; d: number}> = ({a, d}) => {
  const f = useCurrentFrame();
  return (
    <Cam dur={d} push={[1.04, 1.08]} focus={[960, 440]}>
      <Stage>
        <VersionList newRows={1} strike={interpolate(f, [a + 6, a + 24], [0, 1], EASE)} removed={interpolate(f, [a + 26, a + 30], [0, 1], CL)} />
      </Stage>
    </Cam>
  );
};
const CleanTokens: React.FC<{d: number}> = ({d}) => {
  const f = useCurrentFrame();
  return (
    <Cam dur={d} push={[1, 1.04]} focus={[960, 500]}>
      <Stage>
        <TokenList rev={interpolate(f, [2, 34], [0, 1], CL)} />
      </Stage>
    </Cam>
  );
};
const CleanWorkflow: React.FC<{d: number}> = ({d}) => {
  const f = useCurrentFrame();
  return (
    <Cam dur={d} push={[1.04, 1.1]} focus={[820, 560]}>
      <Stage>
        <Workflow ins={1} strike={interpolate(f, [6, 22], [0, 1], EASE)} fix={interpolate(f, [24, 50], [0, 1], CL)} />
      </Stage>
    </Cam>
  );
};

const ACT_BOX = {x: ADV.x + 90 + monoW(ADV_ACTION, 40) / 2, y: advActionY - 14, rx: monoW(ADV_ACTION, 40) / 2 + 20, ry: 38};
const AdvisoryShot: React.FC<SP> = ({s, d}) => {
  const f = useCurrentFrame();
  const a = at(32, s);
  return (
    <Cam dur={d} push={[1, 1.06]} focus={[960, 560]}>
      <Stage>
        <Advisory win={interpolate(f, [a + 8, a + 40], [0, 1], EASE)} act={interpolate(f, [a + 56, a + 66], [0, 1], CL)} />
        <Marker x={ACT_BOX.x} y={ACT_BOX.y} rx={ACT_BOX.rx} ry={ACT_BOX.ry} from={a + 80} box seed={8} />
      </Stage>
    </Cam>
  );
};

const Postmortem: React.FC<SP> = ({s, d}) => {
  const f = useCurrentFrame();
  const a34 = at(34, s);
  const turn = interpolate(f, [at(33, s) + 10, at(33, s) + 40], [0, 1], EASE);
  return (
    <Cam dur={d} push={[1, 1.06]} focus={[900, 560]}>
      <Stage>
        <PostmortemBoard pins={[0, 1, 2, 3].map((i) => interpolate(f, [a34 + 4 + i * 20, a34 + 16 + i * 20], [0, 1], EASE))} />
        <Hero x={520} y={FLOOR} scale={1.22} pose="stand" glasses brow={0.25 - 0.3 * turn} mouth={-0.1 + 0.15 * turn} headTilt={-3} />
        <NameTag x={500} y={FLOOR - 480} text="THE TANSTACK TEAM" from={at(33, s) + 6} flip size={32} />
      </Stage>
    </Cam>
  );
};

const Upvotes: React.FC<SP> = ({s, d}) => {
  const f = useCurrentFrame();
  const a = at(35, s);
  return (
    <Cam dur={d} push={[1, 1.05]} focus={[700, 360]}>
      <Stage>
        <ForumPost votes={interpolate(f, [a + 8, a + 96], [0, 1124], {...CL, easing: Easing.out(Easing.cubic)})} comments={interpolate(f, [a + 50, a + 110], [0, 1], CL)} />
      </Stage>
    </Cam>
  );
};

const SameRobot: React.FC<SP> = ({d}) => {
  const f = useCurrentFrame();
  const sc = interpolate(f, [0, d - 20], [2.6, 1], {...CL, easing: Easing.inOut(Easing.quad)});
  return (
    <AbsoluteFill style={{scale: String(sc), transformOrigin: '960px 480px'}}>
      <Stage>
        <RobotGrid />
      </Stage>
    </AbsoluteFill>
  );
};

const BackToWork: React.FC<SP> = ({d}) => {
  const f = useCurrentFrame();
  return (
    <Cam dur={d} push={[1.45, 1.6]} focus={[840, 560]}>
      <Stage>
        <DeskSet heroX={760} window={false} />
        <Hero x={760} y={FLOOR} pose="sit" glasses brow={0.3} mouth={-0.05} headTilt={4 + Math.sin(f / 50)} />
      </Stage>
    </Cam>
  );
};

// The end: close on the sealed crate, then pull back to the whole road it travelled.
const Ending: React.FC<SP> = ({s, d}) => {
  const f = useCurrentFrame();
  const a39 = at(39, s);
  const u = 0.9;
  const cx = itemX(u);
  const pull = interpolate(f, [a39 - 10, a39 + 80], [0, 1], {...CL, easing: Easing.inOut(Easing.quad)});
  const sc = 2.4 - 1.4 * pull;
  const ox = cx + (960 - cx) * pull;
  const oy = 560 + (540 - 560) * pull;
  return (
    <AbsoluteFill style={{scale: String(sc), transformOrigin: `${ox}px ${oy}px`}}>
      <Stage>
        <Pipeline item={u} speed={0} lights={0.8} road={interpolate(f, [a39 + 30, a39 + 90], [0, 1], EASE)} />
        <Marker x={PIPE.robotX} y={265} rx={200} ry={140} from={a39 + 96} seed={9} />
      </Stage>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------- shot list: [film frame, scene]
const L = (n: number) => lineAt(n) - 6;
const CH = (n: number) => lineEnd(n) + 2; // chapter card in the pause after line n
const SHOTS: [number, React.FC<SP>][] = [
  [0, LateNight],
  [L(2), InstallTrust],
  [L(3), NotQuite],
  [L(4), Family],
  [L(5), Downloads],
  [L(6), WhoUses],
  [L(7), Maintainers],
  [L(8), NewVersions],
  [CH(8), chapter('PART I', 'THE ROBOT')],
  [L(9), LightsOn],
  [L(11), Approve],
  [L(12), Flow],
  [L(13), IntoWarehouse],
  [L(14), Panel],
  [L(15), RobotClose],
  [CH(16), chapter('PART II', 'THE POISON')],
  [L(17), Attackers],
  [L(18), TargetRobot],
  [L(19), Inject],
  [L(20), Obeys],
  [L(21), Published],
  [L(22), Verified],
  [L(23), Hidden],
  [L(24), RunsOnInstall],
  [L(25), Secrets],
  [L(27), SentHome],
  [L(28), NextProject],
  [CH(28), chapter('PART III', 'THE CLEANUP')],
  [L(29), Spotted],
  [L(31), Cleanup],
  [L(32), AdvisoryShot],
  [L(33), Postmortem],
  [L(35), Upvotes],
  [L(36), SameRobot],
  [L(37), BackToWork],
  [L(38), Ending],
];
export const SHOT_COUNT = SHOTS.length;

const NARRATOR: [number, number, string][] = [
  [lineAt(1) + 4, lineEnd(1) + 8, 'A comforting myth'],
  [lineAt(8), lineEnd(8), 'One day · new versions'],
  [lineAt(17), lineEnd(17), 'Location unknown'],
  [lineAt(25), lineEnd(26), "A developer's laptop · anywhere"],
  [lineAt(29), lineEnd(30), 'Within hours'],
  [lineAt(33), lineEnd(33) + 10, 'Published in full'],
  [lineAt(37), lineEnd(37), 'Back to work'],
];

export const TanstackFilm: React.FC = () => (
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
      <TitleCard word="POISONED." line="The code was fine. The road was not." accentLine="Check the pipeline." />
    </Sequence>
    <Narrator lines={NARRATOR} />
    <Letterbox />
    <TanstackSound />
  </AbsoluteFill>
);

export const FilmTanstack: React.FC = () => {
  applyLook(LOOKS.documentary);
  return (
    <LookFx look="documentary">
      <TanstackFilm />
    </LookFx>
  );
};
