import React from 'react';
import {Audio} from '@remotion/media';
import {random, staticFile} from 'remotion';
import voice from '../../../public/voice/bnbbridge.json';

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

const CUES: Cue[] = [
  // cold open
  [0, 'night', 0.14, S(3)],
  [2, 'page', 0.2],
  [52, 'marker', MARK],
  [S(2), 'room_tone', 0.14, S(3) - S(2)],
  [lineAt(3) + 8, 'bb_coins', 0.3],
  [lineAt(3) + 34, 'bb_coins', 0.3],
  [lineAt(4) + 40, 'impact', 0.28],
  [S(5), 'night', 0.16, S(6) - S(5)],
  [S(5), 'trickle', 0.08, S(6) - S(5)],
  [S(6) + 4, 'bb_lock', 0.35],
  [lineAt(6) + 56, 'marker', MARK],
  ...[0, 1, 2, 3, 4, 5].map((k): Cue => [lineAt(7) + 6 + k * 8, 'type_tick', 0.35]),
  [lineAt(7) + 50, 'error_buzz', 0.12],
  [CH(7), 'whoosh', 0.14],
  // part I: the bridge
  ...[0, 1, 2, 3, 4, 5, 6, 7].map((k): Cue => [S(8) + 10 + k * 20, 'packet', 0.08]),
  [S(10), 'room_tone', 0.12, S(13) - S(10)],
  [lineAt(10) + 30, 'whoosh', 0.1],
  [lineAt(11) + 26, 'bb_coins', 0.25],
  [lineAt(11) + 54, 'bb_lock', 0.35],
  [lineAt(12) + 6, 'creak', 0.25],
  [lineAt(12) + 30, 'bb_coins', 0.28],
  [S(13), 'night', 0.14, S(15) - S(13)],
  [lineAt(14) + 4, 'switch_click', 0.3],
  [lineAt(14) + 24, 'page', 0.2],
  [S(15), 'page', 0.22],
  [S(15) + 34, 'marker', MARK],
  ...[0, 1, 2, 3].map((k): Cue => [lineAt(16) + 4 + k * 24, 'beep', 0.08]),
  [lineAt(17) + 28, 'glitch', 0.18],
  [lineAt(17) + 88, 'error_buzz', 0.16],
  [lineAt(18) + 10, 'success', 0.18],
  [CH(18), 'whoosh', 0.14],
  // part II: the forgery
  [S(19), 'room_tone', 0.12, S(21) - S(19)],
  [S(19) + 20, 'typing_slow', 0.22, 70],
  [lineAt(20) + 26, 'marker', MARK],
  [lineAt(20) + 40, 'mouse_click', 0.3],
  [lineAt(21) + 14, 'creak', 0.22],
  [lineAt(21) + 22, 'page', 0.2],
  [lineAt(22) + 34, 'marker', MARK],
  [lineAt(23) + 24, 'whoosh', 0.14],
  [lineAt(24) + 44, 'marker', MARK],
  [S(25), 'room_tone', 0.12, S(27) - S(25)],
  [S(25) + 18, 'marker', MARK],
  ...[0, 1, 2, 3].map((k): Cue => [lineAt(26) + 4 + k * 22, 'beep', 0.08]),
  [lineAt(26) + 76, 'beep', 0.14],
  [S(27), 'tape', 0.12, 60],
  [lineAt(27) + 30, 'success', 0.16],
  [lineAt(28) + 4, 'tape', 0.12, 66],
  [S(29), 'page', 0.2],
  [lineAt(29) + 30, 'marker', MARK],
  [S(30) + 4, 'creak', 0.3],
  [S(30) + 22, 'impact', 0.38],
  [S(30) + 22, 'bb_coins', 0.45],
  [S(31) + 8, 'bb_coins', 0.3],
  [CH(31), 'whoosh', 0.14],
  // part III: the freeze
  [S(32), 'data_stream', 0.1, S(34) - S(32)],
  [lineAt(33) - 2, 'packet', 0.16],
  [lineAt(33) + 24, 'packet', 0.16],
  [lineAt(33) + 56, 'packet', 0.16],
  [S(34), 'server_hum', 0.2, S(35) - S(34)],
  [lineAt(34) + 62, 'alarm_tone', 0.16],
  [lineAt(35) + 18, 'relay_stuck', 0.3],
  [lineAt(35) + 22, 'stamp', 0.4],
  [S(36), 'server_hum', 0.16, lineAt(36) + 50 - S(36)],
  ...Array.from({length: 12}, (_, i): Cue => [lineAt(36) + 44 + Math.floor(i * 3.6 + random(`c${i}`) * 3), 'switch_click', 0.12]),
  [lineAt(37) + 24, 'bb_lock', 0.3],
  [lineAt(38) + 36, 'whoosh', 0.16],
  [lineAt(38) + 84, 'marker', MARK],
  [S(39) + 10, 'typing_fast', 0.18, 46],
  [lineAt(40) + 34, 'stamp', 0.42],
  // the end
  [S(41), 'night', 0.18, TITLE_AT - S(41)],
  [lineAt(42) + 30, 'bb_lock', 0.25],
  [lineAt(42) + 52, 'marker', MARK],
];

export const BnbbridgeSound: React.FC = () => (
  <>
    <Audio name="Narration" src={staticFile('voice/bnbbridge.wav')} from={VOICE_AT} volume={1} />
    <Audio name="Score" src={sfx('bnbbridge_score')} volume={(f) => 0.6 * duck(f)} />
    {CUES.map(([from, name, volume, dur], i) => (
      <Audio key={i} name={name} src={sfx(name)} from={from} volume={volume} durationInFrames={dur} />
    ))}
  </>
);
