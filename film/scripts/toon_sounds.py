"""Code-made music bed + SFX for toon Shorts (film/TOON.md SOUND): no stock audio, no Content ID risk.

    python3 scripts/toon_sounds.py phreak        # writes public/sfx/phreak_bed.wav (music + SFX, one track)

A light pizzicato bed (~20 dB under the voice once mixed) and ~8 SFX hits per 10 s, placed on frames
(30 fps). Each Short gets its own cue table in CUES; the bed's chords and mood shifts are per Short too.
"""
import os
import sys
import wave

import numpy as np

SR = 48000
FPS = 30
OUT = os.path.join(os.path.dirname(__file__), '..', 'public', 'sfx')
rng = np.random.default_rng(11)


def secs(d):
    return np.arange(int(d * SR)) / SR


def env(n, a=0.004, r=0.05):
    e = np.ones(n)
    na, nr = max(1, int(a * SR)), max(1, int(r * SR))
    e[:na] = np.linspace(0, 1, na)
    e[-nr:] *= np.linspace(1, 0, nr)
    return e


def lowpass(x, k):
    return np.convolve(x, np.ones(k) / k, 'same')


def add(buf, sig, t0, vol=1.0):
    i = int(t0 * SR)
    if i >= len(buf):
        return
    j = min(len(buf), i + len(sig))
    buf[i:j] += sig[: j - i] * vol


def reverb(x, length=1.2, decay=0.5, mix=0.2):
    t = secs(length)
    ir = rng.standard_normal(len(t)) * np.exp(-t / (length * decay / 3))
    wet = np.fft.irfft(np.fft.rfft(x, len(x) + len(ir)) * np.fft.rfft(ir, len(x) + len(ir)))[: len(x)]
    return x * (1 - mix) + wet / (np.max(np.abs(wet)) + 1e-9) * np.max(np.abs(x)) * mix


# ---------- instruments ----------
def pizz(f, dur=0.35):
    t = secs(dur)
    s = sum(np.sin(2 * np.pi * f * n * t) * np.exp(-t * (9 + n * 5)) / n ** 1.2 for n in range(1, 6))
    return s * env(len(t), 0.002, 0.03)


def glock(f, dur=1.2):
    t = secs(dur)
    s = sum(a * np.sin(2 * np.pi * f * p * t) * np.exp(-t * d) for p, a, d in [(1, 1, 3), (2.76, 0.4, 6), (5.4, 0.2, 9)])
    return s * env(len(t), 0.001, 0.1)


def bass(f, dur=0.4):
    t = secs(dur)
    return sum(np.sin(2 * np.pi * f * n * t) * np.exp(-t * (4 + n * 3)) / n for n in range(1, 4)) * env(len(t), 0.004, 0.05)


def shaker(dur=0.06):
    t = secs(dur)
    n = rng.standard_normal(len(t))
    return (n - lowpass(n, 6)) * np.exp(-t / 0.018)


# ---------- SFX ----------
def whoosh(dur=0.45, up=True):
    t = secs(dur)
    n = rng.standard_normal(len(t))
    k = np.linspace(40, 6, len(t)).astype(int) if up else np.linspace(6, 40, len(t)).astype(int)
    out = np.zeros(len(t))
    for i in range(0, len(t), 512):        # time-varying lowpass: a sweep
        seg = n[i:i + 512]
        out[i:i + 512] = lowpass(seg, int(k[i]))
    return out * np.sin(np.pi * t / dur) ** 1.5 * 3


def whistle(dur=0.5, f=2600):
    t = secs(dur)
    vib = 1 + 0.006 * np.sin(2 * np.pi * 6 * t)
    s = np.sin(2 * np.pi * np.cumsum(f * vib) / SR) + 0.25 * rng.standard_normal(len(t)) * 0.15
    return s * env(len(t), 0.02, 0.06)


def chime():
    n = int(1.4 * SR)
    third = np.zeros(n)
    g3 = glock(2093, 1.2)
    third[int(0.08 * SR):int(0.08 * SR) + len(g3)] = g3[: n - int(0.08 * SR)]
    return glock(1046.5, 1.4) + 0.7 * glock(1568, 1.4) + 0.5 * third


def boing(dur=0.6, f0=180, f1=90):
    t = secs(dur)
    f = f1 + (f0 - f1) * np.exp(-t * 4) * (1 + 0.35 * np.sin(2 * np.pi * 14 * t))
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 4)


def step():
    t = secs(0.07)
    return lowpass(rng.standard_normal(len(t)), 8) * np.exp(-t / 0.012) * 3


def click():
    t = secs(0.05)
    return (np.sin(2 * np.pi * 1800 * t) * np.exp(-t / 0.004) + rng.standard_normal(len(t)) * np.exp(-t / 0.002)) * 1.2


def coin(f):
    t = secs(0.5)
    return sum(a * np.sin(2 * np.pi * f * p * t) * np.exp(-t * d) for p, a, d in [(1, 1, 9), (2.4, 0.6, 14), (3.9, 0.3, 18)])


def hit():
    t = secs(0.8)
    fr = 50 + 70 * np.exp(-t / 0.05)
    return np.sin(2 * np.pi * np.cumsum(fr) / SR) * np.exp(-t / 0.25) + 0.3 * lowpass(rng.standard_normal(len(t)), 3) * np.exp(-t / 0.05)


# ---------- the bed ----------
NOTE = {n: 440 * 2 ** ((i - 9) / 12) for i, n in enumerate('C C# D D# E F F# G G# A A# B'.split())}
CHORDS = {'C': ['C', 'E', 'G'], 'Am': ['A', 'C', 'E'], 'F': ['F', 'A', 'C'], 'G': ['G', 'B', 'D'], 'Dm': ['D', 'F', 'A'], 'E7': ['E', 'G#', 'D']}


def bed(total, bpm, prog, quiet=(), bright_from=None):
    """Light pizzicato loop: bass on beats, plucked chord arpeggio on eighths, shaker. quiet = [(t0, t1)] near-silences."""
    buf = np.zeros(int(total * SR))
    beat = 60 / bpm
    for b in range(int(total / beat) + 1):
        t0 = b * beat
        ch = CHORDS[prog[(b // 4) % len(prog)]]
        bright = bright_from is not None and t0 >= bright_from
        add(buf, bass(NOTE[ch[0]] / 4, beat * 0.9), t0, 0.55)
        for e in range(2):
            n = ch[(b * 2 + e) % 3]
            add(buf, pizz(NOTE[n] * (2 if (b + e) % 4 == 3 else 1)), t0 + e * beat / 2, 0.32)
        if bright and b % 2 == 0:
            add(buf, glock(NOTE[ch[(b // 2) % 3]] * 4, 0.6), t0, 0.12)
        add(buf, shaker(), t0 + beat / 2, 0.08)
        if b % 2:
            add(buf, shaker(), t0, 0.05)
    for a, b in quiet:            # duck to near silence (the "dead quiet" beat)
        i, j = int(a * SR), int(b * SR)
        ramp = np.ones(j - i) * 0.05
        ramp[: int(0.04 * SR)] = np.linspace(1, 0.05, int(0.04 * SR))
        ramp[-int(0.15 * SR):] = np.linspace(0.05, 1, int(0.15 * SR))
        buf[i:j] *= ramp
    return reverb(buf, 1.0, 0.5, 0.18)


def phreak():
    total = 648 / FPS + 0.3
    music = bed(total, 112, ['C', 'Am', 'F', 'G'], quiet=[(473 / FPS, 529 / FPS)], bright_from=548 / FPS)
    fx = np.zeros_like(music)
    F = lambda fr: fr / FPS  # noqa: E731
    for fr, d in [(6, 0.35), (20, 0.3), (36, 0.45), (55, 0.4)]:
        add(fx, whistle(d), F(fr), 0.16)
    add(fx, whistle(1.2), F(415), 0.22)
    for fr in (16, 48, 218, 292, 345, 430, 464, 516, 560, 622):
        add(fx, whoosh(0.4), F(fr) - 0.15, 0.5)
    add(fx, whoosh(1.4), F(98), 0.7)                       # the note races down the wire
    add(fx, chime(), F(141), 0.55)                         # FREE
    add(fx, boing(), F(240), 0.45)
    add(fx, boing(0.5, 220, 120), F(252), 0.4)             # the groceries wobble
    for fr in range(262, 322, 7):
        add(fx, step(), F(fr), 0.35)
    add(fx, glock(1318.5, 0.5), F(334), 0.25)              # "Bro"
    add(fx, pizz(196, 0.5), F(386), 0.5)                   # "dial tone" sting
    add(fx, glock(2093, 0.8), F(473), 0.12)                # dead quiet: one tiny tink
    add(fx, click(), F(529), 0.9)
    add(fx, chime(), F(531), 0.35)
    for k in range(26):                                    # coins
        add(fx, coin(2400 + rng.uniform(-500, 600)), F(615) + k * 0.025 + rng.uniform(0, 0.02), 0.22)
    add(fx, hit(), F(617), 0.6)
    mix = music * 0.5 + fx
    mix /= np.max(np.abs(mix)) + 1e-9
    return mix * 0.9


def save(name, x):
    os.makedirs(OUT, exist_ok=True)
    y = (np.clip(x, -1, 1) * 32767).astype(np.int16)
    with wave.open(os.path.join(OUT, f'{name}.wav'), 'wb') as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(y.tobytes())


if __name__ == '__main__':
    for name in sys.argv[1:] or ['phreak']:
        save(f'{name}_bed', globals()[name]())
        print('wrote', f'public/sfx/{name}_bed.wav')
