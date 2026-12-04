import React from 'react';
import {Audio} from '@remotion/media';
import {staticFile} from 'remotion';
import voice from '../../../public/voice/wannacry.json';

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

const CUES: Cue[] = [
  // cold open
  [0, 'night', 0.16, S(4)],
  [S(2) + 2, 'page', 0.2],
  [lineAt(2) + 70, 'marker', MARK],
  [S(3), 'wc_lock', 0.3],
  [S(4), 'room_tone', 0.12, CH(5) - S(4)],
  [CH(5), 'whoosh', 0.14],
  // part I: the worm
  [lineAt(6) + 20, 'marker', MARK],
  [S(7), 'room_tone', 0.14, S(9) - S(7)],
  [lineAt(7) + 26, 'wc_lock', 0.22],
  [lineAt(7) + 38, 'wc_lock', 0.2],
  [lineAt(7) + 50, 'wc_lock', 0.24],
  ...[4, 9, 14, 19, 24, 29].map((t): Cue => [S(8) + t, 'type_tick', 0.25]),
  [lineAt(9) + 44, 'marker', MARK],
  [lineAt(10) + 26, 'marker', MARK],
  [lineAt(10) + 56, 'glitch', 0.14],
  [S(11), 'siren_far', 0.22, 50],
  ...[3, 9, 15, 21, 27].map((t): Cue => [lineAt(11) + 40 + t, 'stamp', 0.22]),
  [lineAt(11) + 98, 'error_buzz', 0.12],
  [lineAt(12) + 2, 'wc_lock', 0.22],
  [lineAt(13) + 4, 'packet', 0.2],
  [lineAt(13) + 14, 'packet', 0.16],
  [S(14) + 2, 'page', 0.22],
  [lineAt(14) + 118, 'stamp', 0.4],
  [S(15) + 2, 'page', 0.18],
  [lineAt(15) + 10, 'pen', 0.2, 10],
  [lineAt(15) + 34, 'pen', 0.2, 10],
  [lineAt(15) + 60, 'pen', 0.2, 10],
  [lineAt(16) + 4, 'data_stream', 0.1, S(18) - lineAt(16) - 4],
  [S(18), 'riser_short', 0.12],
  [CH(18), 'whoosh', 0.14],
  // part II: the address
  ...Array.from({length: 5}, (_, i): Cue => [lineAt(19) + 2 + i * 15, 'footstep', 0.14]),
  [S(19), 'room_tone', 0.12, S(20) - S(19)],
  [S(20), 'typing_slow', 0.12, 40],
  [S(21) + 6, 'mail_ping', 0.25],
  [S(21) + 28, 'mail_ping', 0.2],
  [S(22), 'typing_fast', 0.12, 60],
  [lineAt(23) + 26, 'marker', MARK],
  [lineAt(24) + 12, 'marker', MARK],
  [lineAt(25) + 30, 'mouse_click', 0.4],
  [S(26), 'server_hum', 0.18, S(28) - S(26)],
  [S(26), 'data_stream', 0.14, S(27) - S(26)],
  [lineAt(28) + 12, 'packet', 0.2],
  [lineAt(29) + 14, 'wc_lock', 0.2],
  [lineAt(30) + 4, 'switch_click', 0.3],
  [lineAt(30) + 6, 'server_hum', 0.12, 120],
  [lineAt(30) + 10, 'marker', MARK],
  [lineAt(30) + 32, 'packet', 0.2],
  [lineAt(31) + 4, 'beep', 0.12],
  [S(32), 'room_tone', 0.12, CH(32) - S(32)],
  [CH(32), 'whoosh', 0.12],
  // part III: aftermath
  [lineAt(33) - 2, 'page', 0.2],
  [lineAt(34) + 60, 'stamp', 0.4],
  [lineAt(35) + 46, 'success', 0.16],
  [lineAt(37) + 82, 'marker', MARK],
  [lineAt(38) + 20, 'footstep', 0.14],
  [lineAt(38) + 40, 'footstep', 0.14],
  [lineAt(38) + 60, 'footstep', 0.14],
  [lineAt(38) + 80, 'footstep', 0.12],
  [S(39) + 2, 'page', 0.2],
  [lineAt(39) + 62, 'marker', MARK],
  [S(41), 'night', 0.14, lineEnd(41) + 60 - S(41)],
];

export const WannacrySound: React.FC = () => (
  <>
    <Audio name="Narration" src={staticFile('voice/wannacry.wav')} from={VOICE_AT} volume={1} />
    <Audio name="Score" src={sfx('wannacry_score')} volume={(f) => 0.6 * duck(f)} />
    {CUES.map(([from, name, volume, dur], i) => (
      <Audio key={i} name={name} src={sfx(name)} from={from} volume={volume} durationInFrames={dur} />
    ))}
  </>
);
