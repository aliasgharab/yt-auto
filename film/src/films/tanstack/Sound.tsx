import React from 'react';
import {Audio} from '@remotion/media';
import {staticFile} from 'remotion';
import voice from '../../../public/voice/tanstack.json';

// All audio here is generated in code (scripts/make_sounds.py, scripts/make_voice.py).
const VOICE_AT = 20;
const lineAt = (n: number) => voice.lines[n - 1].startFrame + VOICE_AT;
const lineEnd = (n: number) => voice.lines[n - 1].endFrame + VOICE_AT;
const sfx = (name: string) => staticFile(`sfx/${name}.wav`);

type Cue = [number, string, number, number?];

// Music ducks ~10 dB under the narrator and swells back in the pauses.
const speaking = voice.lines.map((l) => [l.startFrame + VOICE_AT, l.endFrame + VOICE_AT] as const);
const duck = (f: number) => {
  let near = Infinity;
  for (const [a, b] of speaking) {
    if (f >= a && f <= b) return 0.32;
    near = Math.min(near, Math.abs(f - a), Math.abs(f - b));
  }
  return 0.32 + 0.68 * Math.min(1, near / 10);
};

const S = (n: number) => lineAt(n) - 6; // shot start
const CH = (n: number) => lineEnd(n) + 2; // chapter card
const MARK = 0.22; // marker pen squeak
const TITLE_AT = Math.round(voice.duration * 30) + VOICE_AT + 20;

// frame (in the Flow shot) where the item passes under the robot's stamper
const FLOW_HIT = S(12) + Math.round(((840 - (90 + 90 + 0.14 * 1520)) / (0.72 * 1520)) * (S(13) - S(12)));

const CUES: Cue[] = [
  // cold open
  [0, 'room_tone', 0.14, S(3)],
  [8, 'night', 0.1, S(3) - 8],
  [S(2) + 4, 'typing_slow', 0.22, 40],
  [lineAt(2) + 52, 'beep', 0.08],
  [lineAt(3) + 14, 'ts_hiss', 0.3],
  [lineAt(3) + 16, 'impact', 0.22],
  [S(4), 'page', 0.14],
  ...[0, 1, 2, 3, 4].map((i): Cue => [lineAt(4) + 8 + i * 10, 'ts_thud', 0.18]),
  ...[0, 1, 2, 3, 4, 5].map((i): Cue => [lineAt(5) + i * 12, 'tick', 0.12]),
  [S(6), 'night', 0.12, S(7) - S(6)],
  [lineAt(6) + 84, 'pop', 0.15],
  [S(7), 'room_tone', 0.12, S(8) - S(7)],
  [lineAt(7) + 82, 'success', 0.12],
  [S(8), 'server_hum', 0.08, CH(8) - S(8)],
  [lineAt(8) + 44, 'glitch', 0.14],
  [lineAt(8) + 84, 'marker', MARK],
  [CH(8), 'whoosh', 0.14],
  // part I: the robot
  [lineAt(10) - 4, 'switch_click', 0.35],
  [lineAt(10), 'ts_conveyor', 0.2, S(11) - lineAt(10)],
  [S(11) + 40, 'mouse_click', 0.35],
  [S(11) + 44, 'success', 0.12],
  [S(12), 'ts_conveyor', 0.22, S(13) - S(12)],
  [FLOW_HIT - 6, 'ts_stamp', 0.3],
  [lineAt(12) + 34, 'beep', 0.07],
  [lineAt(12) + 62, 'beep', 0.07],
  [lineAt(12) + 92, 'beep', 0.07],
  [S(13), 'room_tone', 0.14, S(14) - S(13)],
  [S(13) + 6, 'creak', 0.18],
  [S(14), 'server_hum', 0.1, S(15) - S(14)],
  [lineAt(14) + 14, 'switch_click', 0.3],
  [lineAt(14) + 58, 'switch_click', 0.3],
  [S(15), 'ts_conveyor', 0.14, CH(16) - S(15)],
  [lineAt(16) + 22, 'marker', MARK],
  [CH(16), 'whoosh', 0.14],
  // part II: the poison
  [S(17), 'room_tone', 0.14, S(18) - S(17)],
  [S(17) + 10, 'typing_slow', 0.16, 60],
  [S(18), 'ts_conveyor', 0.12, S(19) - S(18)],
  [S(19), 'page', 0.2],
  [lineAt(19) + 40, 'glitch', 0.16],
  [lineAt(19) + 74, 'marker', MARK],
  [S(20), 'ts_conveyor', 0.08, S(21) - S(20)],
  [lineAt(20) + 64, 'ts_stamp', 0.4],
  [lineAt(20) + 80, 'ts_hiss', 0.25],
  [S(21) + 4, 'creak', 0.16],
  [lineAt(21) + 66, 'marker', MARK],
  ...[0, 1, 2].map((i): Cue => [lineAt(22) + 6 + i * 34, 'beep', 0.1]),
  [S(23), 'creak', 0.2],
  [lineAt(23) + 22, 'ts_hiss', 0.22],
  [lineAt(23) + 40, 'marker', MARK],
  [S(24), 'typing_fast', 0.18, 26],
  [lineAt(24) + 30, 'error_buzz', 0.1],
  [S(25), 'data_stream', 0.08, S(27) - S(25)],
  [lineAt(26) + 2, 'beep', 0.12],
  [lineAt(26) + 40, 'beep', 0.12],
  [lineAt(26) + 80, 'beep', 0.12],
  ...[0, 1, 2, 3, 4].map((i): Cue => [lineAt(27) + 4 + i * 7, 'packet', 0.12]),
  [lineAt(28), 'shadow_swell', 0.18],
  ...[0, 1, 2, 3].map((i): Cue => [lineAt(28) + 20 + i * 16, 'packet', 0.08]),
  [CH(28), 'whoosh', 0.14],
  // part III: the cleanup
  [S(29), 'room_tone', 0.14, S(31) - S(29)],
  [lineAt(30) - 8, 'alarm_tone', 0.1],
  [lineAt(31) + 10, 'stamp', 0.3],
  ...[0, 1, 2, 3].map((i): Cue => [lineAt(31) + 50 + i * 8, 'stamp', 0.2]),
  [lineAt(31) + 96, 'pen', 0.25],
  [S(32), 'page', 0.2],
  [lineAt(32) + 80, 'marker', MARK],
  [S(33), 'room_tone', 0.12, S(35) - S(33)],
  ...[0, 1, 2, 3].map((i): Cue => [lineAt(34) + 6 + i * 20, 'pen', 0.15]),
  ...Array.from({length: 10}, (_, i): Cue => [lineAt(35) + 10 + i * 8, 'tick', 0.06]),
  [S(36), 'ts_conveyor', 0.1, S(37) - S(36)],
  [S(37), 'night', 0.14, S(38) - S(37)],
  // the end
  [S(38), 'ts_conveyor', 0.06, TITLE_AT - S(38)],
  [S(38), 'night', 0.14, TITLE_AT - S(38)],
  [lineAt(39) + 96, 'marker', MARK],
];

export const TanstackSound: React.FC = () => (
  <>
    <Audio name="Narration" src={staticFile('voice/tanstack.wav')} from={VOICE_AT} volume={1} />
    <Audio name="Score" src={sfx('tanstack_score')} volume={(f) => 0.6 * duck(f)} />
    {CUES.map(([from, name, volume, dur], i) => (
      <Audio key={i} name={name} src={sfx(name)} from={from} volume={volume} durationInFrames={dur} />
    ))}
  </>
);
