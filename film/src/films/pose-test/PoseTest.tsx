import React from 'react';
import {AbsoluteFill} from 'remotion';
import {applyLook, C, FLOOR} from '../../theme';
import {LOOKS} from '../../looks';
import {LookFx} from '../../components/LookFx';
import {Hero} from '../../components/Hero';
import {Stage} from '../../components/Hud';
import {Ground} from '../../components/Primitives';

// Close-up check of the tricky poses: sit (on a chair at seat height 100), type (desk at 150), slump (floor).
export const PoseTest: React.FC = () => {
  applyLook(LOOKS.documentary);
  const chair = (x: number) => (
    <g>
      <rect x={x - 60} y={FLOOR - 104} width={120} height={14} fill={C.propLight} />
      <rect x={x - 62} y={FLOOR - 290} width={8} height={290} fill={C.propLight} />
      <rect x={x + 50} y={FLOOR - 90} width={6} height={90} fill={C.propLight} />
    </g>
  );
  return (
    <LookFx look="documentary">
      <AbsoluteFill style={{background: C.bg}}>
        <Stage>
          <Ground floor={FLOOR} />
          {chair(260)}
          <Hero x={260} y={FLOOR} pose="sit" />
          {chair(820)}
          <rect x={900} y={FLOOR - 150} width={300} height={20} fill={C.propLight} />
          <Hero x={820} y={FLOOR} pose="type" />
          <rect x={1340} y={FLOOR - 470} width={30} height={470} fill="#2C2C31" />
          <Hero x={1470} y={FLOOR} pose="slump" brow={1} mouth={-0.7} />
        </Stage>
      </AbsoluteFill>
    </LookFx>
  );
};

// The newer pieces: offer (holding a paper out), phone (hand to the ear), sleep (lying down, eyes closed).
export const PoseTest2: React.FC = () => {
  applyLook(LOOKS.documentary);
  return (
    <LookFx look="documentary">
      <AbsoluteFill style={{background: C.bg}}>
        <Stage>
          <Ground floor={FLOOR} />
          <Hero x={300} y={FLOOR} pose="offer" brow={0.1} mouth={0.1} />
          <rect x={300 + 104 - 4} y={FLOOR - 209 - 40} width={56} height={72} fill="#D8D8DC" stroke="#2A2A2E" strokeWidth={2} />
          <Hero x={900} y={FLOOR} pose="stand" phone={1} brow={-0.3} mouth={-0.2} />
          <g transform={`translate(1500 ${FLOOR - 60}) rotate(-90)`}>
            <Hero x={0} y={0} sleep brow={-0.1} mouth={0.1} headTilt={90} />
          </g>
          <rect x={1238} y={FLOOR - 60 - 62} width={288} height={74} rx={14} fill="#5C5C62" stroke="#2A2A2E" strokeWidth={2} />
        </Stage>
      </AbsoluteFill>
    </LookFx>
  );
};
