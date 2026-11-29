import React from 'react';
import {Audio} from '@remotion/media';
import {staticFile} from 'remotion';
import voice from '../../../public/voice/carbanak.json';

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
const MARK = 0.26; // marker pen squeak
const CH = (n: number) => lineEnd(n) + 2;

const CUES: Cue[] = [
  // cold open: a night street, the ATM paying out by itself
  [0, 'night', 0.18, S(5)],
  [lineAt(1) + 62, 'cash_dispense', 0.3],
  [lineAt(1) + 100, 'cash_dispense', 0.22],
  [S(2) + 8, 'cash_dispense', 0.3],
  [S(2) + 52, 'cash_dispense', 0.25],
  [lineAt(3) + 4, 'marker', MARK],
  [lineAt(3) + 50, 'marker', MARK],
  [S(2) + 160, 'cash_dispense', 0.22],
  [S(4) + 6, 'cash_dispense', 0.2],
  [S(4) + 50, 'cash_dispense', 0.16],
  // the investigators
  [S(5) + 10, 'typing_slow', 0.12, 80],
  [S(6) + 8, 'page', 0.3],
  [lineAt(6) + 82, 'marker', MARK],
  [S(7) + 30, 'data_stream', 0.08, S(8) - S(7) - 30],
  [S(8) + 30, 'page', 0.12],
  [S(8) + 56, 'page', 0.12],
  [S(8) + 82, 'page', 0.12],
  // part I: the email
  [CH(8), 'whoosh', 0.18],
  [lineAt(9) + 10, 'mail_ping', 0.3],
  [lineAt(10) + 62, 'marker', MARK],
  [lineAt(12) + 8, 'mouse_click', 0.5],
  [lineAt(12) + 30, 'glitch', 0.12],
  [lineAt(12) + 40, 'room_tone', 0.18, S(14) - lineAt(12) - 40],
  [lineAt(13) - 6, 'creak', 0.25],
  [lineAt(13) + 8, 'marker', MARK],
  [S(14) + 6, 'data_stream', 0.1, lineEnd(15) - S(14)],
  ...[24, 46, 64, 74, 90, 104, 112].map((k): Cue => [lineAt(14) + k, 'beep', 0.06]),
  [lineAt(15) + 26, 'beep', 0.1],
  [lineAt(15) + 36, 'marker', MARK],
  // part II: the watchers
  [CH(15), 'whoosh', 0.18],
  [lineAt(16) - 2, 'room_tone', 0.22, S(20) - lineAt(16) + 2],
  [lineAt(18), 'beep', 0.12],
  [lineAt(18) + 6, 'marker', MARK],
  ...[4, 14, 24, 34, 44, 54].map((k): Cue => [S(19) + k, 'tick', 0.12]),
  [S(20) + 22, 'mouse_click', 0.45],
  [S(20) + 40, 'typing_fast', 0.2, 38],
  ...Array.from({length: 8}, (_, i): Cue => [S(20) + 80 + i * 5, 'tick', 0.18]),
  [S(21) + 4, 'pen', 0.28, 110],
  [S(22) + 4, 'typing_slow', 0.12, 50],
  [lineAt(22) + 70, 'marker', MARK],
  // part III: the cash-out
  [CH(22), 'whoosh', 0.18],
  [lineAt(23), 'data_stream', 0.1, S(25) - lineAt(23)],
  [lineAt(24) + 50, 'beep', 0.1],
  [lineAt(26) + 92, 'typing_fast', 0.16, 16],
  [lineAt(26) + 96, 'marker', MARK],
  [lineAt(27) + 6, 'mouse_click', 0.4],
  [lineAt(27) + 14, 'whoosh', 0.14],
  [S(28), 'room_tone', 0.12, S(29) - S(28)],
  [S(29), 'night', 0.2, S(30) - S(29)],
  [S(30) + 4, 'typing_fast', 0.16, 40],
  [S(30) + 46, 'typing_fast', 0.16, 30],
  [lineAt(30) + 96, 'marker', MARK],
  [S(31), 'night', 0.16, S(32) - S(31)],
  ...[30, 42, 52, 66, 80].map((k): Cue => [lineAt(31) + k, 'cash_dispense', 0.2]),
  ...Array.from({length: 10}, (_, i): Cue => [S(32) + 4 + Math.round(i * 5.6), 'stamp', 0.12]),
  ...Array.from({length: 12}, (_, i): Cue => [S(33) + 4 + i * 6, 'tick', 0.1]),
  // part IV: the hunt
  [CH(33), 'whoosh', 0.18],
  [lineAt(34) + 8, 'page', 0.3],
  [lineAt(34) + 60, 'stamp', 0.45],
  ...Array.from({length: 6}, (_, i): Cue => [S(35) + 10 + i * 12, 'sonar', 0.06]),
  [S(36), 'siren_far', 0.16, S(37) - S(36)],
  ...Array.from({length: 5}, (_, i): Cue => [S(36) + 4 + i * 14, 'footstep', 0.14]),
  [lineAt(37) + 100, 'marker', MARK],
  [S(38), 'room_tone', 0.16, S(39) - S(38)],
  [S(39), 'mail_ping', 0.14],
  [lineAt(39) + 46, 'marker', MARK],
  [S(40), 'room_tone', 0.14, 130],
];

export const CarbanakSound: React.FC = () => (
  <>
    <Audio name="Narration" src={staticFile('voice/carbanak.wav')} from={VOICE_AT} volume={1} />
    <Audio name="Score" src={sfx('carbanak_score')} volume={(f) => 0.6 * duck(f)} />
    {CUES.map(([from, name, volume, dur], i) => (
      <Audio key={i} name={name} src={sfx(name)} from={from} volume={volume} durationInFrames={dur} />
    ))}
  </>
);
