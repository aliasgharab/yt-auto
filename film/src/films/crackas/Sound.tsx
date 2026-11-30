import React from 'react';
import {Audio} from '@remotion/media';
import {staticFile} from 'remotion';
import voice from '../../../public/voice/crackas.json';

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
const CH = (n: number) => lineEnd(n) + 2;
const MARK = 0.26; // marker pen squeak

const CUES: Cue[] = [
  // cold open
  [0, 'room_tone', 0.14, S(2)],
  [lineAt(1) + 50, 'mail_ping', 0.18],
  [lineAt(1) + 80, 'marker', MARK],
  [S(2) + 2, 'page', 0.25],
  [lineAt(2) + 18, 'marker', 0.2],
  [lineAt(2) + 46, 'marker', 0.2],
  [lineAt(2) + 70, 'marker', MARK],
  [S(3) + 4, 'page', 0.25],
  [lineAt(3) + 30, 'typing_fast', 0.14, 36],
  ...Array.from({length: 6}, (_, i): Cue => [S(4) + 6 + i * 22, 'footstep', 0.13]),
  [S(5) + lineAt(5) - S(5) + 10, 'tick', 0.2],
  [lineAt(5) + 58, 'marker', MARK],
  [S(6), 'room_tone', 0.1, CH(7) - S(6)],
  [lineAt(7) + 10, 'typing_fast', 0.14, 12],
  [lineAt(7) + 26, 'typing_fast', 0.14, 14],
  [lineAt(7) + 52, 'marker', MARK],
  // part I: the call
  [CH(7), 'whoosh', 0.16],
  [lineAt(8) - 2, 'night', 0.2, S(9) - lineAt(8) + 2],
  [S(9), 'room_tone', 0.12, S(11) - S(9)],
  [lineAt(10) + 34, 'phone_dial', 0.22],
  [S(11) + 4, 'pen', 0.22, 90],
  [lineAt(11) + 70, 'marker', MARK],
  [lineAt(12) + 6, 'phone_ring', 0.2],
  [S(13), 'room_tone', 0.16, S(15) - S(13)],
  [S(13) + 10, 'typing_slow', 0.1, 90],
  [lineAt(15) + 50, 'pen', 0.2, 30],
  [lineAt(15) + 92, 'pen', 0.2, 30],
  [lineAt(15) + 140, 'pen', 0.2, 30],
  [S(16) + 4, 'page', 0.2],
  [lineAt(16) + 50, 'whoosh', 0.1],
  [lineAt(16) + 84, 'marker', MARK],
  [S(17) + 2, 'phone_dial', 0.22],
  [S(17) + 30, 'phone_ring', 0.16],
  [S(18), 'room_tone', 0.14, S(21) - S(18)],
  [lineAt(18) + 14, 'typing_fast', 0.16, 20],
  [lineAt(18) + 34, 'marker', MARK],
  [lineAt(18) + 62, 'typing_fast', 0.16, 26],
  ...[0, 1, 2].map((i): Cue => [lineAt(19) + 14 + i * 16, 'beep', 0.1]),
  [lineAt(20) + 22, 'mouse_click', 0.45],
  [lineAt(20) + 26, 'mail_ping', 0.16],
  [lineAt(20) + 38, 'marker', MARK],
  [S(21), 'night', 0.1, S(22) - S(21)],
  [lineAt(23) + 6, 'marker', MARK],
  ...Array.from({length: 7}, (_, i): Cue => [lineAt(24) + 30 + i * 10, 'page', 0.12]),
  [lineAt(24) + 96, 'marker', MARK],
  [lineAt(25) + 2, 'stamp', 0.18],
  [lineAt(25) + 30, 'stamp', 0.18],
  [lineAt(25) + 58, 'stamp', 0.18],
  [lineAt(25) + 80, 'marker', MARK],
  [S(26) + 4, 'typing_fast', 0.14, 20],
  [lineAt(26) + 58, 'phone_ring', 0.22],
  // part II: the pattern
  [CH(26), 'whoosh', 0.16],
  ...[30, 56, 82, 108].map((k): Cue => [S(28) + k, 'page', 0.1]),
  [lineAt(28) + 74, 'tick', 0.2],
  [lineAt(28) + 100, 'tick', 0.2],
  [lineAt(29) + 70, 'whoosh', 0.14],
  [lineAt(29) + 98, 'phone_ring', 0.2],
  [lineAt(29) + 104, 'marker', MARK],
  [lineAt(30) + 40, 'data_stream', 0.1, 74],
  [lineAt(30) + 114, 'marker', MARK],
  [S(31) + 6, 'tick', 0.16],
  [S(31) + 22, 'tick', 0.16],
  [lineAt(31) + 70, 'marker', MARK],
  [lineAt(31) + 112, 'pen', 0.16, 20],
  [lineAt(31) + 150, 'pen', 0.16, 20],
  [lineAt(31) + 186, 'pen', 0.16, 26],
  // part III: the trail
  [CH(31), 'whoosh', 0.16],
  ...Array.from({length: 6}, (_, i): Cue => [S(33) + 4 + i * 11, 'footstep', 0.15]),
  [lineAt(33) + 70, 'knock', 0.45],
  [S(34) + 4, 'page', 0.25],
  [lineAt(34) + 50, 'stamp', 0.4],
  ...Array.from({length: 10}, (_, i): Cue => [lineAt(35) + 4 + i * 4, 'tick', 0.1]),
  [lineAt(35) + 50, 'stamp', 0.3],
  [S(36), 'room_tone', 0.12, S(37) - S(36)],
  // the lesson
  ...[34, 58, 82].map((k): Cue => [lineAt(37) + k - 8, 'whoosh', 0.08]),
  [S(38), 'room_tone', 0.14, S(39) - S(38)],
  [S(39), 'room_tone', 0.12, 160],
  [lineAt(39) + 40, 'phone_ring', 0.14],
  [lineAt(39) + 56, 'marker', MARK],
];

export const CrackasSound: React.FC = () => (
  <>
    <Audio name="Narration" src={staticFile('voice/crackas.wav')} from={VOICE_AT} volume={1} />
    <Audio name="Score" src={sfx('crackas_score')} volume={(f) => 0.6 * duck(f)} />
    {CUES.map(([from, name, volume, dur], i) => (
      <Audio key={i} name={name} src={sfx(name)} from={from} volume={volume} durationInFrames={dur} />
    ))}
  </>
);
