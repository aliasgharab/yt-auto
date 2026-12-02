import React from 'react';
import {Audio} from '@remotion/media';
import {staticFile} from 'remotion';
import voice from '../../../public/voice/shadowbrokers.json';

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
const MARK = 0.24; // marker pen squeak

const CUES: Cue[] = [
  // cold open
  [0, 'night', 0.2, S(2)],
  [S(2), 'room_tone', 0.12, S(5) - S(2)],
  [S(2) + 4, 'typing_fast', 0.12, 90],
  [lineAt(3) + 30, 'typing_slow', 0.14, 26],
  [lineAt(3) + 58, 'marker', MARK],
  [S(4) + 2, 'impact', 0.22],
  [S(5) + 2, 'page', 0.25],
  [lineAt(5) + 74, 'stamp', 0.4],
  [lineAt(7) + 14, 'whoosh', 0.1],
  [lineAt(8) - 6, 'tick', 0.25],
  [lineAt(8) + 14, 'marker', MARK],
  [S(9) + 2, 'page', 0.2],
  [lineAt(9) + 52, 'marker', 0.2],
  [lineAt(9) + 80, 'stamp', 0.4],
  // part I: the weapons
  [CH(9), 'whoosh', 0.16],
  [lineAt(10) + 16, 'page', 0.14],
  [lineAt(10) + 66, 'marker', MARK],
  [lineAt(11) + 8, 'page', 0.14],
  [S(12), 'room_tone', 0.12, S(13) - S(12)],
  [lineAt(12) + 40, 'data_stream', 0.08, 20],
  [lineAt(12) + 76, 'typing_fast', 0.14, 22],
  [lineAt(12) + 110, 'beep', 0.12],
  [lineAt(12) + 118, 'marker', MARK],
  [S(13) + 4, 'page', 0.22],
  [lineAt(13) + 8, 'pen', 0.1, 80],
  [lineAt(14) + 40, 'marker', MARK],
  [lineAt(14) + 56, 'pen', 0.18, 26],
  [S(15), 'room_tone', 0.16, S(16) - S(15)],
  ...Array.from({length: 4}, (_, i): Cue => [S(15) + 12 + i * 18, 'tick', 0.1]),
  [S(16), 'room_tone', 0.12, S(18) - S(16)],
  [lineAt(17) + 24, 'stamp', 0.3],
  [lineAt(17) + 44, 'stamp', 0.3],
  [S(18) + 4, 'page', 0.25],
  // part II: EternalBlue
  [CH(18), 'whoosh', 0.16],
  [lineAt(19) + 64, 'riser_short', 0.2],
  [lineAt(19) + 104, 'impact', 0.2],
  [S(20) + 2, 'page', 0.2],
  [lineAt(20) + 40, 'marker', MARK],
  [S(21), 'room_tone', 0.12, S(23) - S(21)],
  ...[6, 30, 58, 80].map((k): Cue => [S(21) + 6 + k, 'packet', 0.12]),
  [lineAt(22) + 6, 'packet', 0.2],
  [lineAt(22) + 36, 'marker', MARK],
  [lineAt(22) + 78, 'mouse_click', 0.3],
  [lineAt(22) + 96, 'glitch', 0.14],
  [lineAt(22) + 100, 'beep', 0.12],
  [lineAt(23) + 14, 'marker', 0.2],
  [lineAt(23) + 42, 'marker', 0.2],
  [lineAt(23) + 72, 'marker', 0.2],
  [S(24) + 2, 'page', 0.22],
  [lineAt(24) + 20, 'pen', 0.18, 20],
  [lineAt(24) + 56, 'marker', MARK],
  ...Array.from({length: 7}, (_, i): Cue => [S(25) + 4 + i * 4, 'tick', 0.08]),
  // part III: WannaCry
  [CH(25), 'whoosh', 0.16],
  [S(26), 'room_tone', 0.16, S(27) - S(26)],
  [S(26) + 6, 'typing_slow', 0.1, 70],
  [lineAt(26) + 84, 'error_buzz', 0.16],
  [lineAt(26) + 86, 'impact', 0.2],
  ...Array.from({length: 12}, (_, i): Cue => [lineAt(27) + 8 + i * 7, 'packet', 0.07]),
  [S(28), 'data_stream', 0.08, S(29) - S(28)],
  [S(29), 'night', 0.16, S(30) - S(29)],
  [S(29) + 6, 'siren_far', 0.24],
  [S(30), 'room_tone', 0.14, lineAt(31) - S(30)],
  [S(30) + 10, 'typing_fast', 0.14, 40],
  [lineAt(30) + 80, 'typing_fast', 0.12, 16],
  [lineAt(30) + 90, 'mouse_click', 0.4],
  [lineAt(30) + 104, 'marker', MARK],
  [lineAt(31) - 4, 'impact', 0.3],
  [lineAt(32) + 20, 'sonar', 0.2],
  [S(33), 'glitch', 0.18],
  [S(33) + 2, 'error_buzz', 0.12],
  [S(34), 'disk_grind', 0.3, 58],
  [lineAt(34) + 56, 'stamp', 0.35],
  [S(35), 'water_rush', 0.08, S(36) - S(35)],
  [lineAt(35) + 10, 'ship_horn', 0.22],
  [lineAt(36) + 26, 'riser_short', 0.16],
  [lineAt(36) + 66, 'impact', 0.24],
  // the end
  [S(37) + 8, 'page', 0.14],
  [lineAt(38) + 28, 'stamp', 0.35],
  [S(39), 'room_tone', 0.16, S(40) - S(39)],
  [S(39), 'disk_grind', 0.06, 80],
  [lineAt(39) + 70, 'marker', MARK],
  [S(40), 'night', 0.18, 170],
];

export const ShadowbrokersSound: React.FC = () => (
  <>
    <Audio name="Narration" src={staticFile('voice/shadowbrokers.wav')} from={VOICE_AT} volume={1} />
    <Audio name="Score" src={sfx('shadowbrokers_score')} volume={(f) => 0.6 * duck(f)} />
    {CUES.map(([from, name, volume, dur], i) => (
      <Audio key={i} name={name} src={sfx(name)} from={from} volume={volume} durationInFrames={dur} />
    ))}
  </>
);
