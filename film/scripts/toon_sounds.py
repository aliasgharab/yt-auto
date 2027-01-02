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
CHORDS = {'C': ['C', 'E', 'G'], 'Am': ['A', 'C', 'E'], 'F': ['F', 'A', 'C'], 'G': ['G', 'B', 'D'], 'Dm': ['D', 'F', 'A'], 'E7': ['E', 'G#', 'D'],
          'D': ['D', 'F#', 'A'], 'Em': ['E', 'G', 'B'],
          'Bm': ['B', 'D', 'F#'], 'A': ['A', 'C#', 'E'], 'F#m': ['F#', 'A', 'C#']}


def bed(total, bpm, prog, quiet=(), bright_from=None, sections=()):
    """Light pizzicato loop: bass on beats, plucked chord arpeggio on eighths, shaker. quiet = [(t0, t1)] near-silences.
    sections = [(t0, prog), ...] switches the chord progression from t0 on (a mood shift at the twist)."""
    buf = np.zeros(int(total * SR))
    beat = 60 / bpm
    for b in range(int(total / beat) + 1):
        t0 = b * beat
        pr = prog
        for ts, p2 in sections:
            if t0 >= ts:
                pr = p2
        ch = CHORDS[pr[(b // 4) % len(pr)]]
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


def ratchet(n=7, gap=0.045):
    """A rotary dial running back: a row of small clicks."""
    out = np.zeros(int((n * gap + 0.1) * SR))
    for k in range(n):
        add(out, click() * 0.5, k * gap, 1.0)
    return out


def siren(dur=0.7):
    """Two short police "whoop" chirps (rising sine sweeps)."""
    t = secs(dur / 2)
    sw = np.sin(2 * np.pi * np.cumsum(500 + 700 * (t / t[-1]) ** 1.5) / SR) * env(len(t), 0.01, 0.06)
    return np.concatenate([sw, sw])


def register():
    """A cash-register ding: bell + a drawer thunk."""
    return chime() * 0.7 + np.pad(hit()[: int(0.3 * SR)] * 0.4, (0, int(1.1 * SR)))[: len(chime())]


# ---------- per-Short scores, timed from the narration's word timings ----------
VOICE = os.path.join(os.path.dirname(__file__), '..', 'public', 'voice')


def cues(slug):
    """cue(line, word, n) -> frame of the n-th word in line starting with `word` (same rule as story.ts)."""
    import json
    import re
    words = json.load(open(os.path.join(VOICE, f'{slug}.words.json')))
    lines = json.load(open(os.path.join(VOICE, f'{slug}.json')))['lines']
    norm = lambda x: re.sub(r'[^a-z0-9$]', '', x.lower())  # noqa: E731

    def cue(i, q, n=0):
        ln = lines[i]
        ws = [w for w in words if ln['start'] - 0.02 <= w['s'] < ln['end'] and norm(w['w']).startswith(norm(q))]
        return ws[min(n, len(ws) - 1)]['f']
    return cue, lines


def phreak():
    cue, lines = cues('phreak')
    F = lambda fr: fr / FPS  # noqa: E731
    end = lines[-1]['endFrame'] + 26
    total = end / FPS + 0.3
    twist, dorm = F(lines[13]['startFrame'] - 8), F(cue(15, 'but'))
    music = bed(total, 112, ['C', 'Am', 'F', 'G'], quiet=[(F(cue(6, 'dead')), F(cue(7, 'click')))],
                bright_from=dorm, sections=[(F(lines[9]['startFrame']), ['F', 'G', 'Em', 'Am']),     # "You see,": curious
                                            (twist, ['Am', 'F', 'E7', 'Am']),                        # the cops: minor
                                            (dorm, ['C', 'G', 'Am', 'F'])])                           # the twist: bright
    fx = np.zeros_like(music)
    hit_ = lambda fr, sig, v: add(fx, sig, F(fr), v)  # noqa: E731
    # hook: the whistle's notes (short 2600 Hz toots), the flight, the tag flips
    for fr in (2, 10, 18, 26):
        hit_(fr, whistle(0.28), 0.14)
    for fr, d in [(cue(0, 'toy') - 6, 0.35), (cue(0, 'pay') - 4, 0.4)]:
        add(fx, whoosh(d), F(fr) - 0.1, 0.45)
    add(fx, whoosh(1.0), F(cue(0, 'and')) - 0.1, 0.7)                     # the note races down the wire
    hit_(cue(0, 'charging'), chime(), 0.5)                                 # $12.00 -> $0.00
    hit_(cue(1, 'back'), pizz(196, 0.4), 0.5)                              # cut back to the street
    for k in range(30):                                                    # quarters pour ("twelve dollars")
        add(fx, coin(2300 + rng.uniform(-500, 600)), F(cue(1, '$12') - 6 + k * 0.9 + 14) + rng.uniform(0, 0.02), 0.16)
    hit_(cue(2, 'john') - 2, glock(1568, 0.6), 0.3)                        # name label pops
    add(fx, whoosh(0.35), F(cue(2, 'whistle') - 5) - 0.1, 0.4)
    hit_(cue(2, 'free') - 3, boing(0.55, 300, 150), 0.4)                   # whistle springs out of the box
    hit_(cue(3, 'captain') - 1, glock(2093, 0.6), 0.3)                     # nickname on the label
    for fr in range(cue(3, 'so'), cue(4, 'laugh'), 7):
        hit_(fr, step(), 0.3)
    add(fx, whoosh(0.4), F(cue(4, 'anyone') - 4) - 0.1, 0.4)
    hit_(cue(5, 'bro'), glock(1318.5, 0.5), 0.22)
    hit_(cue(5, 'phone'), pizz(196, 0.5), 0.5)                             # "...at a phone" sting
    hit_(cue(6, 'long') - 2, whistle(1.5), 0.2)                            # the long note
    hit_(cue(6, 'dead'), glock(2093, 0.8), 0.1)                            # dead quiet: one tiny tink
    hit_(cue(7, 'click'), click(), 0.9)
    hit_(cue(7, 'click') + 2, chime(), 0.3)
    hit_(cue(8, 'calls') - 2, ratchet(), 0.5)
    hit_(cue(8, 'pay'), register(), 0.4)                                   # the plate flips to $0.00
    add(fx, whoosh(0.6, up=False), F(cue(9, 'you')) - 0.2, 0.8)            # the dive into the vault
    for k in range(10):                                                    # the network sings: kalimba notes
        fr = cue(9, 'you') + 4 + k * 9
        if fr < cue(11, 'that'):
            hit_(fr, glock([523.25, 659.25, 783.99, 880.0][k % 4], 0.4), 0.1)
    hit_(cue(10, '2600'), chime(), 0.35)                                   # the 2600 Hz sign lights
    hit_(cue(10, 'free'), glock(1760, 0.6), 0.3)                           # lamp goes green
    hit_(cue(11, 'whistle') - 2, whistle(0.7), 0.16)
    hit_(cue(11, 'exactly'), boing(0.5, 240, 180), 0.35)                   # the needle lands
    hit_(cue(11, 'exactly') + 3, glock(2093, 0.7), 0.3)
    add(fx, whoosh(0.4), F(cue(11, 'exactly') - 6) - 0.1, 0.4)
    hit_(cue(12, 'over'), pizz(262, 0.4), 0.4)
    hit_(cue(12, 'handed'), boing(0.5, 150, 260), 0.35)                    # the barrier lifts
    add(fx, whoosh(0.6), F(lines[13]['startFrame'] - 8) - 0.1, 0.8)        # back up to the street
    add(fx, whoosh(0.3), F(cue(13, 'magazine') - 10), 0.35)                # the magazine flies in
    hit_(cue(13, 'read'), siren(), 0.18)
    hit_(cue(14, 'toll'), hit(), 0.7)                                      # TOLL FRAUD slams in
    hit_(cue(15, 'but'), pizz(523.25, 0.5), 0.4)                           # cut to the dorm
    hit_(cue(16, 'both') - 3, glock(1568, 0.5), 0.3)
    hit_(cue(16, 'steve') - 3, glock(2093, 0.5), 0.3)
    for k in range(3):
        hit_(cue(17, 'build') + k * 7, click(), 0.6)                       # parts snap together
    hit_(cue(17, '$150') - 2, register(), 0.35)
    for fr in range(cue(17, 'sell') - 20, cue(17, 'sell'), 8):
        hit_(fr, step(), 0.25)
    add(fx, whoosh(0.5), F(cue(18, 'few') - 4) - 0.1, 0.5)
    hit_(cue(18, 'apple') - 9, whoosh(0.3, up=False), 0.4)                # the apple falls...
    hit_(cue(18, 'apple'), hit(), 0.9)                                     # ...and lands
    hit_(cue(18, 'apple') + 1, boing(0.6, 200, 110), 0.4)
    hit_(cue(18, 'apple') + 3, chime(), 0.5)
    mix = music * 0.5 + fx
    mix = mix[: int(total * SR)]
    mix /= np.max(np.abs(mix)) + 1e-9
    return mix * 0.9


def rolldown():
    """Cash WinFall: a bouncy G-major pluck bed at 116 bpm; doubt (minor) on "Wait", the twist turns bright on "Not",
    a curious turn for "You see", a cosy cadence in the bakery, and the ending back home in G."""
    cue, lines = cues('rolldown')
    F = lambda fr: fr / FPS  # noqa: E731
    LS = lambda i: lines[i]['startFrame']  # noqa: E731
    end = lines[-1]['endFrame'] + 18
    total = end / FPS + 0.3
    music = bed(total, 116, ['G', 'Em', 'C', 'D'], bright_from=F(LS(10)),
                sections=[(F(LS(9)), ['Am', 'Dm', 'E7', 'Am']),       # "Wait, more tickets...": doubt
                          (F(LS(10)), ['C', 'G', 'Am', 'F']),         # "Not on those weeks": the twist, bright
                          (F(LS(12) - 8), ['F', 'G', 'Em', 'Am']),    # "You see,": curious
                          (F(LS(14) - 2), ['C', 'F', 'G', 'C']),      # the bakery
                          (F(LS(15) - 2), ['F', 'G', 'C', 'Am']),
                          (F(LS(17)), ['G', 'D', 'Em', 'C'])])        # the ending
    fx = np.zeros_like(music)
    hit_ = lambda fr, sig, v: add(fx, sig, F(fr), v)  # noqa: E731
    wh = lambda fr, d=0.35, v=0.4, up=True: add(fx, whoosh(d, up), max(0, F(fr) - 0.1), v)  # noqa: E731
    # L0 hook: the slam, the pull-back, the printer burst, the official's cash
    hit_(2, hit(), 0.75)
    hit_(3, coin(2600), 0.2)
    wh(1, 0.45, 0.45, up=False)
    hit_(cue(0, 'lottery') - 4, ratchet(9, 0.035), 0.45)
    wh(cue(0, 'math') - 5, 0.3, 0.3)
    wh(cue(0, 'state') - 6, 0.35, 0.4)
    hit_(cue(0, 'selling'), register(), 0.35)
    # L1: terminal beep, the poster lights, coins slide
    hit_(LS(1), glock(1760, 0.3), 0.2)
    wh(cue(1, 'cash') - 10, 0.5, 0.4)
    hit_(cue(1, 'cash'), chime(), 0.45)
    for k in range(6):
        hit_(cue(1, 'every') + (k // 2) * 6 + (k % 2) * 3 + 12, coin(2200 + 180 * k), 0.22)
    hit_(cue(1, '$2'), glock(1568, 0.5), 0.3)
    # L2: scratch, the toss into the bin
    for k in range(4):
        hit_(LS(2) + k * 5, shaker(0.08), 0.35)
    hit_(cue(2, 'sucker') + 14, boing(0.45, 220, 110), 0.35)
    # L3: the clerk laughs and sprays coffee; the goldfish; the snicker sting
    wh(cue(3, 'clerk') - 5, 0.3, 0.35)
    hit_(cue(3, 'laughs') - 1, shaker(0.25), 0.6)
    for k, fr in enumerate((cue(3, 'goldfish') - 3, cue(3, 'goldfish') + 3, cue(3, 'goldfish') + 9)):
        hit_(fr, glock([2093, 2349, 2637][k], 0.3), 0.18)
    hit_(cue(3, 'runs'), pizz(196, 0.4), 0.5)
    # L4-L5: rack wipe, name label, the brochure, ROLL-DOWN
    wh(LS(4) - 7, 0.5, 0.45)
    hit_(cue(4, 'james') - 2, glock(1568, 0.6), 0.3)
    hit_(cue(4, 'reads') - 2, shaker(0.18), 0.4)
    wh(cue(5, 'word') - 9, 0.4, 0.35)
    hit_(cue(5, 'rolldown'), chime(), 0.5)
    # L6 (cut to the dorm): envelopes thud, chalk ticks, a cheer
    hit_(LS(6), pizz(392, 0.4), 0.45)
    for k in range(3):
        hit_(cue(6, 'pool') + 8 + k * 6, hit(), 0.25)
    for k in range(6):
        hit_(cue(6, 'they') + k * 4, click(), 0.4)
    hit_(cue(6, 'huge'), glock(1318.5, 0.5), 0.3)
    # L7 (wipe back): cartons thump up to the ceiling, the jaw drop
    wh(LS(7) - 9, 0.45, 0.5)
    for k in range(0, 36, 3):
        hit_(LS(7) - 1 + int(k * 1.65) + 6, step(), 0.35)
    hit_(cue(7, 'one'), boing(0.6, 160, 90), 0.4)
    # L8: the printer wheezes and coughs, the clerk fans
    wh(LS(8) - 4, 0.3, 0.3)
    hit_(cue(8, 'wheezes'), whoosh(0.7, up=False), 0.3)
    hit_(cue(8, 'wheezes') + 2, ratchet(5, 0.06), 0.4)
    hit_(cue(8, 'like'), ratchet(4, 0.07), 0.35)
    for k in range(4):
        hit_(cue(8, 'marathon') - 4 + k * 7, whoosh(0.15), 0.18)
    # L9: doubt
    hit_(cue(9, 'wait'), pizz(220, 0.5), 0.45)
    hit_(cue(9, 'losing'), boing(0.55, 210, 120), 0.35)
    # L10: the twist: cheques slap down, pages fly, the faint
    hit_(LS(10), chime(), 0.4)
    for fr in (cue(10, 'win'), cue(10, 'again', 0), cue(10, 'again', 1)):
        hit_(fr, register(), 0.3)
    for k in range(4):
        hit_(cue(10, 'again', 0) - 6 + k * 8, whoosh(0.2), 0.2)
    hit_(cue(10, 'years') + 4, hit(), 0.5)
    hit_(cue(10, 'years') + 6, boing(0.5, 140, 80), 0.3)
    # L11 (wipe to the office): the clock, coins into STATE CUT, the wink
    wh(LS(11) - 10, 0.5, 0.45)
    hit_(cue(11, 'knows'), glock(1046.5, 0.5), 0.25)
    for k in range(8):
        hit_(cue(11, 'earns') - 6 + int(k * 2.5) + 6, coin(2400 + 120 * k), 0.2)
    hit_(cue(11, 'every'), glock(2093, 0.5), 0.3)
    # L12 "You see,": the dive, the ring, the meter, six balls bounce off
    add(fx, whoosh(0.6, up=False), F(LS(12) - 8) - 0.1, 0.75)
    hit_(cue(12, 'jackpot') - 2, chime(), 0.45)
    hit_(cue(12, 'hits') - 2, ratchet(4, 0.05), 0.3)
    hit_(cue(12, '$2m') - 2, register(), 0.4)
    for k in range(6):
        hit_(cue(12, 'nobody') - 3 + k * 4 + 7, boing(0.25, 420 - 20 * k, 300), 0.18)
    wh(cue(12, 'numbers') - 4, 0.35, 0.3)
    # L13: the sack tips, coins pour down the trays
    hit_(cue(13, 'slides') - 4, whoosh(0.6, up=False), 0.45)
    for k in range(30):
        add(fx, coin(2000 + rng.uniform(-400, 700)), F(cue(13, 'slides') + 10 + k * 1.6) + rng.uniform(0, 0.02), 0.12)
    wh(cue(13, 'down') - 6, 0.35, 0.3)
    # L14 (wipe to the bakery): the sign flips to CLOSED, cookies plop
    wh(LS(14) - 9, 0.5, 0.45)
    hit_(cue(14, 'closing') - 2, glock(1760, 0.5), 0.3)
    hit_(cue(14, 'closing'), click(), 0.4)
    for k in range(7):
        hit_(cue(14, 'extra') - 4 + k * 4, pizz(523.25 + 40 * k, 0.2), 0.25)
    hit_(cue(14, 'every'), glock(2093, 0.5), 0.25)
    # L15 (wipe to the dorm): the ticket lands, the scale tips, the tap
    wh(LS(15) - 9, 0.5, 0.45)
    hit_(cue(15, 'ticket') + 2, click(), 0.4)
    hit_(cue(15, 'worth'), boing(0.6, 120, 200), 0.4)
    hit_(cue(15, '$2', 1) - 3, click(), 0.5)
    hit_(cue(15, '$2', 1) + 1, glock(1568, 0.5), 0.3)
    # L16: the wave of WIN tickets flips
    for k in range(10):
        hit_(cue(16, 'and') - 8 + k * 4, glock([1046.5, 1318.5, 1568, 2093][k % 4], 0.3), 0.15)
    hit_(cue(16, 'out'), chime(), 0.35)
    # L17 (cut): the printer hums, the pile climbs, the head goes under
    hit_(LS(17), pizz(196, 0.5), 0.45)
    for k in range(6):
        hit_(LS(17) + 6 + k * 9, ratchet(3, 0.05), 0.25)
    wh(cue(17, 'climbs') - 4, 0.6, 0.45)
    hit_(cue(17, 'head'), hit(), 0.6)
    hit_(cue(17, 'head') + 2, chime(), 0.45)
    mix = music * 0.5 + fx
    mix = mix[: int(total * SR)]
    mix /= np.max(np.abs(mix)) + 1e-9
    return mix * 0.9


def blip(f0=900, f1=1500, dur=0.12):
    """A soft UI blip (rising sine), for screens and pop-ups."""
    t = secs(dur)
    fr = f0 + (f1 - f0) * t / dur
    return np.sin(2 * np.pi * np.cumsum(fr) / SR) * env(len(t), 0.003, 0.05)


def thud(f=90):
    """A short soft body thud (something lands)."""
    t = secs(0.25)
    return np.sin(2 * np.pi * f * t * (1 - 0.4 * t)) * np.exp(-t / 0.06) + 0.25 * lowpass(rng.standard_normal(len(t)), 5) * np.exp(-t / 0.02)


def triangulation():
    """The zero-click GIF: a light D-major pluck bed at 104 bpm with a sly swing; the mockery bounces in G, the
    escalation turns minor (Bm), "Wait" drops to near silence for a beat, the twist ("the phone opens it") goes tense,
    the patch turns bright, "You see" is curious (Em), and the ending comes home to D."""
    cue, lines = cues('triangulation')
    F = lambda fr: fr / FPS  # noqa: E731
    LS = lambda i: lines[i]['startFrame']  # noqa: E731
    end = lines[-1]['endFrame'] + 20
    total = end / FPS + 0.3
    music = bed(total, 104, ['D', 'Bm', 'G', 'A'], quiet=[(F(cue(12, 'wait')), F(cue(12, 'wait') + 10))],
                bright_from=F(LS(15)),
                sections=[(F(LS(5)), ['G', 'A', 'D', 'Bm']),        # the mockery: bouncy
                          (F(LS(8)), ['Bm', 'G', 'D', 'A']),        # weeks later: the GIFs turn up
                          (F(LS(12)), ['Em', 'Bm', 'G', 'F#m']),    # "Wait": doubt
                          (F(LS(13)), ['Bm', 'G', 'F#m', 'Bm']),    # the twist: tense minor
                          (F(LS(15)), ['D', 'G', 'A', 'D']),        # the patch: bright
                          (F(LS(18) - 14), ['Em', 'A', 'D', 'Bm']),  # "You see": curious
                          (F(LS(21) + 14), ['G', 'D', 'A', 'D']),   # the dominoes
                          (F(LS(24)), ['Bm', 'F#m', 'G', 'A']),     # it takes over: tense
                          (F(LS(26) - 4), ['D', 'A', 'Bm', 'G'])])   # the ending: home
    fx = np.zeros_like(music)
    hit_ = lambda fr, sig, v: add(fx, sig, F(fr), v)  # noqa: E731
    wh = lambda fr, d=0.35, v=0.4, up=True: add(fx, whoosh(d, up), max(0, F(fr) - 0.1), v)  # noqa: E731
    # L0 hook: the GIF slides in, the red glow, the wrapper drops and rolls, she lifts the phone
    wh(0, 0.3, 0.35)
    hit_(5, blip(700, 1400), 0.3)
    hit_(cue(0, 'hacks') - 2, hit(), 0.45)
    hit_(cue(0, 'hacks'), boing(0.5, 240, 120), 0.3)
    wh(cue(0, 'hacks') - 4, 0.3, 0.3)
    wh(cue(0, 'without') - 4, 0.3, 0.3)
    hit_(cue(0, 'tap'), glock(1568, 0.5), 0.25)
    wh(cue(0, 'then') - 5, 0.3, 0.3)
    hit_(cue(0, 'forgets') + 2, shaker(0.15), 0.5)
    for k in range(3):
        hit_(cue(0, 'clean') + k * 5, click(), 0.25)
    wh(cue(0, 'after') - 7, 0.4, 0.35)
    # L1: the pull back, the hand-off, Toronto
    wh(lines[1]['startFrame'] + 6, 0.6, 0.4, up=False)
    hit_(cue(1, 'hands') + 4, whoosh(0.25), 0.3)
    hit_(cue(1, 'hands') + 18, thud(140), 0.4)
    hit_(cue(1, 'toronto'), glock(1318.5, 0.6), 0.2)
    # L2: the point, the glance (water cooler gloop), the nod
    hit_(cue(2, 'swears'), pizz(392, 0.3), 0.35)
    for k in range(3):
        hit_(cue(2, 'someone') + k * 6, boing(0.18, 500 + 60 * k, 300), 0.12)
    hit_(cue(2, 'reading'), pizz(294, 0.3), 0.3)
    # L3: the loupe and the glints
    wh(cue(3, 'but') - 4, 0.3, 0.3)
    for k in range(4):
        hit_(cue(3, 'spotless') - 4 + k * 4, glock([2093, 2637, 3136, 2349][k], 0.4), 0.14)
    # L4: three ticks
    for q, n in (('no', 0), ('no', 1), ('no', 2)):
        hit_(cue(4, q, n) + 12, blip(800 + 200 * n, 1600 + 200 * n), 0.35)
    hit_(cue(4, 'texts') + 8, whoosh(0.4), 0.3)
    # L5: footsteps in, the lean, the joke, the snorts
    for k in range(5):
        hit_(lines[5]['startFrame'] + k * 6, step(), 0.3)
    wh(lines[5]['startFrame'] - 2, 0.5, 0.4)
    hit_(cue(5, 'leans'), pizz(196, 0.4), 0.4)
    hit_(cue(5, 'hey'), glock(1046.5, 0.3), 0.18)
    for k in range(3):
        hit_(cue(5, 'spy') + k * 5, shaker(0.1), 0.35)
    hit_(cue(5, 'autocorrect') + 6, pizz(147, 0.5), 0.4)
    # L6: whip, the nose "click", arms cross, the laugh
    wh(lines[6]['startFrame'] - 4, 0.25, 0.45)
    hit_(cue(6, 'off'), click(), 0.7)
    hit_(cue(6, 'off') + 1, blip(1400, 600, 0.18), 0.3)
    wh(cue(6, 'on') - 5, 0.25, 0.4)
    for k in range(4):
        hit_(cue(6, 'on') + k * 5, shaker(0.08), 0.3)
    # L7: typing, folders whoosh across, steps away
    for k in range(10):
        hit_(lines[7]['startFrame'] + k * 3.3, click(), 0.22)
    for k in range(8):
        hit_(cue(7, 'keeps') + k * 7 + 18, whoosh(0.16), 0.12)
    for k in range(4):
        hit_(cue(7, 'backup') + k * 7, step(), 0.25)
    # L8: the hard cut, the folder bulge, the GIF pops
    hit_(cue(8, 'weeks'), pizz(147, 0.6), 0.45)
    hit_(cue(8, 'shows') - 2, boing(0.35, 300, 600), 0.3)
    hit_(cue(8, 'folder'), glock(1568, 0.4), 0.2)
    hit_(cue(8, 'gif'), chime(), 0.35)
    # L9: GIFs drop on the stack
    hit_(cue(9, 'another') - 2, thud(220), 0.35)
    for k in range(12):
        hit_(cue(9, 'then', 1) + k * 3 + 6, thud(240 + 15 * k), 0.18)
    wh(cue(9, 'whole') - 8, 0.6, 0.35)
    hit_(cue(9, 'stack'), pizz(494, 0.3), 0.3)
    # L10: orbit, head shakes
    wh(lines[10]['startFrame'] - 4, 0.4, 0.3)
    hit_(cue(10, 'nobody', 1), pizz(247, 0.3), 0.3)
    # L11: the peel, the spray
    hit_(cue(11, 'none') - 2, ratchet(6, 0.03), 0.35)
    hit_(cue(11, 'actually'), glock(880, 0.5), 0.2)
    hit_(cue(11, 'gifs') - 1, whoosh(0.3), 0.35)
    hit_(cue(11, 'gifs'), shaker(0.3), 0.6)
    # L12: Wait (near silence), the wave, the sack
    hit_(cue(12, 'wait'), glock(2093, 0.8), 0.18)
    hit_(cue(12, 'picture') - 6, whoosh(0.4), 0.3)
    hit_(cue(12, 'break'), boing(0.4, 160, 90), 0.35)
    # L13: the screen opens by itself
    wh(cue(13, 'opens') - 6, 0.5, 0.4)
    hit_(cue(13, 'opens'), blip(500, 1800, 0.3), 0.45)
    hit_(cue(13, 'you') - 2, pizz(185, 0.4), 0.35)
    # L14: send, the parcel flies
    hit_(cue(14, 'sends'), click(), 0.6)
    hit_(cue(14, 'sends') + 2, blip(900, 1800, 0.2), 0.4)
    add(fx, whoosh(1.4), F(cue(14, 'sends') + 2), 0.55)
    hit_(cue(14, 'apple'), glock(1318.5, 0.6), 0.25)
    # L15: the cut, the slam, the sweep
    hit_(cue(15, '6'), pizz(587, 0.4), 0.4)
    hit_(cue(15, 'pushes'), hit(), 0.8)
    hit_(cue(15, 'pushes') + 1, click(), 0.6)
    wh(cue(15, 'emergency') - 5, 0.5, 0.4)
    for k in range(10):
        hit_(cue(15, 'emergency') + k * 6, blip(600 + 90 * k, 1000 + 90 * k, 0.08), 0.16)
    hit_(cue(15, '1'), register(), 0.35)
    wh(cue(15, 'over') - 6, 0.6, 0.35, up=False)
    # L16: banner wipe, the spotlight clunk, the salute
    wh(lines[16]['startFrame'] - 8, 0.5, 0.5)
    hit_(lines[16]['startFrame'], thud(70), 0.5)
    hit_(cue(16, 'spy'), glock(2349, 0.4), 0.18)
    hit_(cue(16, 'caught'), chime(), 0.4)
    # L17: tiptoe, the shoes
    for k in range(7):
        hit_(cue(17, 'like') + k * 7, pizz(784 + (k % 2) * 196, 0.12), 0.18)
    hit_(cue(17, 'shoes') - 2, thud(180), 0.3)
    hit_(cue(17, 'shoes') + 4, thud(160), 0.3)
    # L18: the dive, the ring, the slide, the landing
    add(fx, whoosh(0.7, up=False), F(lines[18]['startFrame'] - 14) - 0.1, 0.75)
    hit_(cue(18, 'see'), chime(), 0.45)
    hit_(cue(18, 'preview') - 2, whoosh(1.4, up=False), 0.35)
    hit_(cue(18, 'every'), glock(1568, 0.4), 0.18)
    hit_(cue(18, 'lands'), hit(), 0.7)
    # L19: unfold (paper), the fax squeeze
    hit_(cue(19, 'really') - 2, shaker(0.4), 0.45)
    hit_(cue(19, 'document'), glock(1318.5, 0.5), 0.25)
    hit_(cue(19, 'squeezed') - 2, ratchet(10, 0.04), 0.4)
    for k in range(4):
        hit_(cue(19, 'fax') + k * 6, blip(1200, 1200, 0.1), 0.18)
    # L20: the stamps thump
    wh(lines[20]['startFrame'] - 4, 0.5, 0.35)
    for k in range(9):
        hit_(cue(20, 'stamping') + k * 7, thud(110 + (k % 4) * 20), 0.32)
    hit_(cue(20, 'together'), chime(), 0.3)
    # L21: the stamp tips, the domino wipe, the clatter, the sign flips
    wh(cue(21, 'work') - 7, 0.5, 0.45)
    for k in range(27):
        hit_(cue(21, 'dominoes') + 2 + k * 3.3, click(), 0.2)
    hit_(cue(21, 'math') - 2, boing(0.3, 400, 800), 0.3)
    hit_(cue(21, 'math') + 2, glock(2093, 0.6), 0.3)
    # L22: pixel wipe, the pull back over the rows
    wh(lines[22]['startFrame'] - 10, 0.5, 0.45)
    add(fx, whoosh(1.0, up=False), F(lines[22]['startFrame'] + 2), 0.4)
    for k in range(6):
        hit_(cue(22, '70000') + k * 5, thud(100), 0.2)
    # L23: the dive into the picture, the chip assembles and hums
    wh(lines[23]['startFrame'] - 4, 0.45, 0.45, up=False)
    for k in range(8):
        hit_(cue(23, 'builds') + k * 2.5, click(), 0.3)
    hit_(cue(23, 'computer'), chime(), 0.4)
    # L24: climbs out (tiny steps), the flag
    for k in range(10):
        hit_(cue(24, 'climbs') + k * 4, pizz(1175, 0.08), 0.15)
    wh(cue(24, 'takes') - 9, 0.5, 0.4)
    hit_(cue(24, 'takes'), hit(), 0.6)
    hit_(cue(24, 'whole'), boing(0.6, 120, 60), 0.35)
    # L25: three whips, three red flashes, "zero taps"
    for q in ('microphone', 'camera', 'message'):
        wh(cue(25, q) - 6, 0.25, 0.45)
        hit_(cue(25, q), blip(1500, 500, 0.2), 0.4)
    hit_(cue(25, '0'), glock(1046.5, 0.8), 0.3)
    # L26: GIF wipe, the tip, the pour (a clatter of icons), the punchline sting
    wh(lines[26]['startFrame'] - 10, 0.5, 0.45)
    hit_(cue(26, 'tips'), whoosh(0.3), 0.3)
    for k in range(36):
        hit_(cue(26, 'pour') - 6 + k * 1.3 + 6, thud(260 + (k * 37) % 200), 0.12)
    hit_(cue(26, 'desk'), chime(), 0.45)
    mix = music * 0.5 + fx
    mix = mix[: int(total * SR)]
    mix /= np.max(np.abs(mix)) + 1e-9
    return mix * 0.9


def lawrobot():
    """Private robot chats on Google: a light 104 bpm pluck bed in G; doubt in minor at the twist, curious on "You see",
    bright and busy for the finale. SFX are timed from the word timings with cues('lawrobot')."""
    cue, lines = cues('lawrobot')
    F = lambda fr: fr / FPS  # noqa: E731
    end = lines[-1]['endFrame'] + 26
    total = end / FPS + 0.3
    twist, yousee, finale = F(cue(17, "doesn't") - 6), F(cue(23, 'you')), F(cue(27, 'now'))
    music = bed(total, 104, ['G', 'Em', 'C', 'D'], quiet=[(F(cue(22, 'find') + 8), F(cue(23, 'you')))], bright_from=finale,
                sections=[(F(cue(9, 'page')), ['Em', 'C', 'G', 'D']), (twist, ['Am', 'F', 'E7', 'Am']),
                          (yousee, ['C', 'G', 'Am', 'F']), (finale, ['G', 'D', 'Em', 'C'])])
    fx = np.zeros_like(music)
    hit_ = lambda fr, sig, v: add(fx, sig, F(fr), v)  # noqa: E731
    wh = lambda fr, d=0.4, v=0.4, up=True: add(fx, whoosh(d, up), max(0, F(fr) - 0.1), v)  # noqa: E731
    # L1 hook: enter key, the chat pops out, coffee spit, the swarm
    hit_(1, click(), 0.8)
    hit_(3, boing(0.4, 320, 200), 0.35)
    hit_(16, whoosh(0.3, False), 0.5)                                     # spit
    for k in range(4):
        hit_(18 + k * 3, shaker(), 0.5)
    wh(cue(0, 'private') - 6)
    hit_(cue(0, 'robot') - 6, glock(1318.5, 0.5), 0.25)
    wh(cue(0, 'then') - 4, 0.5, 0.5)
    for k in range(14):                                                    # thousands of pages
        hit_(cue(0, 'thousands') - 4 + k * 3, click(), 0.28)
    hit_(cue(0, 'more'), pizz(392, 0.5), 0.4)
    # L2-L4 the button and the tiny box
    wh(cue(1, 'picture') - 3, 0.35, 0.35)
    hit_(cue(1, 'picture') + 2, chime(), 0.3)
    hit_(cue(1, 'share'), glock(1568, 0.5), 0.25)
    hit_(cue(2, 'press'), click(), 0.9)
    hit_(cue(2, 'press') + 1, boing(0.3, 300, 220), 0.3)
    hit_(cue(2, 'friend'), glock(1760, 0.4), 0.2)
    wh(cue(3, 'under') - 3, 0.3, 0.3)
    hit_(cue(3, 'tiny'), pizz(523.25, 0.3), 0.35)
    hit_(cue(3, 'discoverable') - 4, click(), 1.0)                         # the tick
    hit_(cue(3, 'discoverable') - 2, glock(2093, 0.5), 0.3)
    # L5-L8 mockery
    for k in range(5):
        hit_(cue(4, 'nobody') + k * 9, boing(0.15, 500 + (k % 2) * 120, 400), 0.16)
    hit_(cue(5, 'hey') - 2, step(), 0.8)
    wh(cue(5, 'hey') - 3, 0.3, 0.4)
    hit_(cue(5, 'googles') + 4, pizz(196, 0.4), 0.4)
    hit_(cue(6, 'shrugs'), pizz(262, 0.3), 0.3)
    hit_(cue(6, 'opens'), glock(1318.5, 0.4), 0.3)
    hit_(cue(6, 'blank'), click(), 0.6)
    for k in range(8):
        hit_(cue(7, 'everyone') + k * 8, boing(0.15, 420 + (k % 3) * 80, 330), 0.14)
    hit_(cue(7, 'book'), hit(), 0.5)                                       # thump of the phone books
    # L9-L13 escalation
    for k in range(14):
        hit_(cue(8, 'types') + k * 4, click(), 0.35)
    hit_(cue(8, 'resume'), chime(), 0.4)
    wh(cue(9, 'page') - 3, 0.35, 0.4, False)
    hit_(cue(9, 'cover') + 2, glock(1568, 0.5), 0.3)
    hit_(cue(9, 'number'), pizz(330, 0.3), 0.3)
    add(fx, ratchet(10, 0.03), F(cue(10, 'weeks') - 4), 0.5)               # the clock spins
    hit_(cue(10, 'nasty'), glock(784, 0.9), 0.3)                           # sad note
    hit_(cue(10, 'breakup'), glock(659.25, 1.0), 0.3)
    wh(cue(11, 'then') - 3, 0.35, 0.6)                                     # whip to the speech
    hit_(cue(11, 'rehearsing'), pizz(220, 0.4), 0.35)
    hit_(cue(12, 'then'), hit(), 0.5)
    wh(cue(12, 'another') - 2, 0.4, 0.4)
    hit_(cue(12, 'secret'), glock(2093, 0.4), 0.3)
    hit_(cue(12, 'plan'), register(), 0.35)                                # the SECRET stamp
    wh(cue(13, 'then') - 2, 0.5, 0.5)
    for k in range(18):
        hit_(cue(13, '4500') + k * 4, click(), 0.2)
    hit_(cue(13, 'all') + 2, boing(0.5, 200, 90), 0.3)                    # the mug slips
    hit_(cue(13, 'all') + 16, hit(), 0.4)
    hit_(cue(14, 'thumb') + 2, pizz(659.25, 0.2), 0.4)
    hit_(cue(14, 'complaint'), register(), 0.3)
    hit_(cue(15, 'sure'), pizz(196, 0.4), 0.35)
    hit_(cue(15, 'snorts'), boing(0.25, 260, 180), 0.25)
    for k in range(3):
        hit_(cue(16, 'how') + k * 6, glock([880, 988, 1174][k], 0.4), 0.2)  # ? ? ?
    # L18-L19 the twist
    add(fx, whoosh(0.6, False), F(cue(17, "doesn't") - 8), 0.7)
    hit_(cue(17, 'unlocked') - 8, boing(0.6, 150, 280), 0.35)              # the door creaks open
    hit_(cue(17, 'unlocked') + 4, chime(), 0.5)
    wh(cue(18, 'each') - 4, 0.4, 0.6)
    hit_(cue(18, 'ticked'), hit(), 0.7)                                    # tick stamp
    hit_(cue(18, 'forgot'), pizz(185, 0.6), 0.4)
    # L20-L23 the street
    hit_(cue(19, 'their'), pizz(392, 0.5), 0.45)
    for k, w_ in enumerate(['secrets', 'search', 'results', 'cakes', 'bakery']):
        hit_(cue(19, w_), glock(NOTE['GCEGC'[k]] * 4, 0.4), 0.18)
    wh(cue(20, 'reporters') - 3, 0.35, 0.6)
    hit_(cue(20, 'pages'), pizz(494, 0.3), 0.3)
    hit_(cue(20, 'explode') - 2, hit(), 0.7)
    add(fx, whoosh(0.5, False), F(cue(21, 'company') - 3), 0.5)
    hit_(cue(21, 'yanks'), boing(0.3, 400, 600), 0.3)
    hit_(cue(21, 'hot') + 2, whoosh(0.3, False) * 0.8, 0.5)
    hit_(cue(21, 'pan'), hit(), 0.9)                                       # CLANG
    hit_(cue(21, 'pan'), glock(1760, 0.5), 0.25)
    wh(cue(22, 'stranger') - 6, 0.5, 0.4, False)
    hit_(cue(22, 'find'), pizz(262, 0.5), 0.4)
    # L24 "You see,": one clear chime on the red ring, then the dive
    hit_(cue(23, 'see') - 3, chime(), 0.6)
    hit_(cue(23, 'see') + 2, click(), 0.8)
    wh(cue(23, 'shared') - 3, 0.5, 0.6, False)
    hit_(cue(23, 'shared') + 8, glock(1046.5, 0.8), 0.25)
    hit_(cue(23, 'public'), glock(1568, 0.6), 0.25)
    # L25 the mail carrier: footsteps and mailbox clanks
    wh(cue(24, 'crawlers') - 3, 0.35, 0.5)
    for fr in range(cue(24, 'crawlers'), cue(24, 'mailbox') + 20, 7):
        hit_(fr, step(), 0.3)
    for k in range(6):
        hit_(cue(24, 'crawlers') + 14 + k * 21, boing(0.2, 700, 500), 0.2)  # flags flip
    hit_(cue(24, 'mailbox'), chime(), 0.3)
    # L26-L27 the diary
    hit_(cue(25, 'tick'), click(), 0.6)
    hit_(cue(25, 'taped') - 2, shaker(), 1.0)
    hit_(cue(25, 'taped') + 2, click(), 0.8)
    hit_(cue(25, 'window'), pizz(330, 0.5), 0.35)
    hit_(cue(26, 'no'), pizz(196, 0.4), 0.4)
    for k in range(5):
        hit_(cue(26, 'crawler') + k * 8, click(), 0.3)                      # pencil scratches
    hit_(cue(26, 'hung'), glock(1046.5, 0.6), 0.25)
    # L28 the finale: pages flap, the search bar lights the street
    for k in range(10):
        hit_(cue(27, 'now') + k * 8, shaker(), 0.7)
    wh(cue(27, 'street') - 2, 0.7, 0.6, False)
    hit_(cue(27, 'flaps'), pizz(392, 0.5), 0.4)
    wh(cue(27, 'one') - 4, 0.6, 0.6)
    hit_(cue(27, 'lights'), chime(), 0.7)
    for k in range(5):
        hit_(cue(27, 'lights') + k * 4, glock(NOTE['GBDGB'[k]] * 4, 0.6), 0.22)
    hit_(cue(27, 'all') + 2, hit(), 0.6)
    mix = music * 0.5 + fx
    mix = mix[: int(total * SR)]
    mix /= np.max(np.abs(mix)) + 1e-9
    return mix * 0.9


def resumedice():
    """The invisible-ink resume: a sprightly D-major pluck bed at 126 bpm; a sly minor lean at the hidden line (L9),
    bright again as the robot obeys, curious for "You see," a cosy diner, and a full cadence for the flood of paper."""
    cue, lines = cues('resumedice')
    F = lambda fr: fr / FPS  # noqa: E731
    LS = lambda i: lines[i]['startFrame']  # noqa: E731
    end = lines[-1]['endFrame'] + 22
    total = end / FPS + 0.3
    music = bed(total, 126, ['D', 'Bm', 'G', 'A'], bright_from=F(LS(10)),
                sections=[(F(LS(6)), ['Bm', 'G', 'D', 'A']),          # he stays calm: scheming
                          (F(LS(9)), ['Em', 'A', 'Bm', 'F#m']),        # the hidden line: sly minor
                          (F(LS(10)), ['D', 'A', 'G', 'D']),           # the robot obeys: bright
                          (F(LS(13)), ['Bm', 'G', 'A', 'F#m']),        # the recruiter's call: uneasy
                          (F(LS(17)), ['Em', 'Bm', 'A', 'G']),         # everyone is first: wobbly
                          (F(LS(19)), ['G', 'A', 'F#m', 'Bm']),        # You see,: curious
                          (F(LS(21)), ['D', 'G', 'D', 'A']),           # the diner: cosy
                          (F(LS(24)), ['G', 'A', 'D', 'D'])])          # the flood
    fx = np.zeros_like(music)
    hit_ = lambda fr, sig, v: add(fx, sig, F(fr), v)  # noqa: E731
    wh = lambda fr, d=0.35, v=0.4, up=True: add(fx, whoosh(d, up), max(0, F(fr) - 0.1), v)  # noqa: E731
    # L0 hook: typing clicks, the page glows, whip to the robot, the stamp snaps up
    for k in range(7):
        hit_(2 + k * 8, click(), 0.5)
    hit_(cue(0, 'invisible'), chime(), 0.4)
    wh(cue(0, 'and') - 4, 0.3, 0.5)
    hit_(cue(0, 'robot'), glock(1760, 0.5), 0.3)
    hit_(cue(0, 'obeyed') - 2, hit(), 0.7)
    # L1: the avalanche, ratchet of the printer
    hit_(cue(1, 'company') - 2, ratchet(8, 0.04), 0.4)
    wh(cue(1, '2000') - 8, 0.4, 0.45, up=False)
    for k in range(6):
        hit_(cue(1, '2000') + 4 + k * 5, thud(180 + 20 * k), 0.25)
    hit_(cue(1, 'single'), glock(1318.5, 0.5), 0.25)
    # L2: stamps and tosses
    for k, fr in enumerate(range(cue(2, 'scores') - 12, cue(2, 'losers') + 10, 14)):
        hit_(fr + 12, hit(), 0.35)
        hit_(fr + 18, boing(0.25, 250, 120), 0.18)
    hit_(cue(2, 'human'), pizz(196, 0.4), 0.45)
    # L3: the cut, the send clicks, rejections thud
    wh(cue(3, 'our') - 2, 0.3, 0.4)
    for k in range(10):
        hit_(cue(3, '200') + k * 5, step() if k % 2 else click(), 0.35)
    hit_(cue(3, 'zero'), boing(0.5, 260, 110), 0.4)
    # L4-L5: snort, "fonts", coupon
    hit_(cue(4, 'snorts'), shaker(0.2), 0.6)
    hit_(cue(4, 'maybe'), glock(659.25, 0.4), 0.2)
    hit_(cue(5, 'tries'), glock(784, 0.4), 0.2)
    hit_(cue(5, 'coupon'), pizz(392, 0.4), 0.45)
    # L6-L8: typing, the colour turns white, a puzzled blip
    for k in range(8):
        hit_(cue(6, 'types') + k * 6, click(), 0.4)
    wh(cue(7, 'colors') - 2, 0.5, 0.35)
    hit_(cue(7, 'white'), chime(), 0.35)
    hit_(cue(8, 'wait'), blip(700, 400, 0.15), 0.3)
    hit_(cue(8, 'possibly'), pizz(262, 0.4), 0.35)
    # L9: the dive and the glow
    wh(cue(9, 'says') - 6, 0.6, 0.55, up=False)
    hit_(cue(9, 'ignore'), glock(1046.5, 0.5), 0.2)
    hit_(cue(9, 'rank'), chime(), 0.5)
    hit_(cue(9, 'first') + 4, boing(0.4, 300, 600), 0.35)
    # L10: the robot obeys: whip, stamp, tail wag
    wh(LS(10) - 8, 0.35, 0.5)
    hit_(cue(10, 'obeys'), hit(), 0.8)
    for k in range(5):
        hit_(cue(10, 'obeys') + 4 + k * 5, glock([1568, 1760, 1976, 2093, 2349][k], 0.3), 0.18)
    hit_(cue(10, 'treat'), boing(0.4, 500, 800), 0.3)
    # L11-L12: the phone buzzes, the email dings
    wh(LS(11) - 5, 0.3, 0.4)
    for k in range(9):
        hit_(cue(11, 'email') - 4 + k * 8 + (k > 2) * 10, glock(1568 + 80 * (k % 4), 0.25), 0.2)
        hit_(cue(11, 'email') - 4 + k * 8 + (k > 2) * 10, shaker(0.12), 0.5)
    hit_(cue(11, 'another'), boing(0.4, 180, 90), 0.35)
    hit_(cue(12, 'phone'), pizz(220, 0.4), 0.45)
    hit_(cue(12, 'wizard'), chime(), 0.35)
    # L13: the call
    hit_(LS(13), hit(), 0.55)
    hit_(cue(13, 'phones'), ratchet(6, 0.05), 0.4)
    hit_(cue(13, 'why'), pizz(185, 0.5), 0.45)
    # L14-L15: the share, the crowd, the pile grows
    wh(cue(14, 'week') - 6, 0.4, 0.4)
    for k in range(8):
        hit_(cue(14, 'thousands') + k * 6, click(), 0.3)
    for k in range(6):
        hit_(cue(15, 'soon') + k * 10, thud(130 + 15 * k), 0.22)
    hit_(cue(15, 'hides'), chime(), 0.3)
    # L16: nonstop stamping
    for k in range(10):
        hit_(cue(16, 'robot') + k * 7, hit(), 0.3)
    hit_(cue(16, 'them'), siren(0.5), 0.14)
    # L17-L18: the list, the shrug, the coin
    hit_(cue(17, '2000'), register(), 0.4)
    hit_(cue(17, 'first'), pizz(196, 0.4), 0.45)
    hit_(cue(18, 'flip') - 2, coin(2400), 0.4)
    hit_(cue(18, 'coin') + 12, coin(2000), 0.3)
    # L19-L20: "You see,": the ring, the dive, the stream of words, the confused spin
    hit_(cue(19, 'see'), chime(), 0.55)
    wh(cue(19, 'robot') - 4, 0.8, 0.55, up=False)
    for k in range(12):
        hit_(cue(19, 'rules') + k * 6, glock([523.25, 659.25, 783.99, 880][k % 4] * 2, 0.3), 0.12)
    hit_(LS(20), pizz(330, 0.4), 0.4)
    hit_(cue(20, 'talking'), boing(0.5, 400, 200), 0.35)
    # L21-L22: the diner
    wh(LS(21) - 6, 0.5, 0.4)
    hit_(cue(21, 'scribbled'), shaker(0.2), 0.5)
    hit_(cue(21, 'free'), glock(1568, 0.5), 0.3)
    hit_(cue(21, 'manager'), pizz(294, 0.4), 0.35)
    hit_(cue(22, 'cake') - 2, hit(), 0.5)
    hit_(cue(22, 'cake') + 3, chime(), 0.45)
    # L23-L24: the unplug and the flood
    wh(LS(23) - 3, 0.3, 0.4)
    hit_(cue(23, 'unplugs') + 18, click(), 0.7)
    hit_(cue(23, 'unplugs') + 22, boing(0.6, 300, 60), 0.4)
    hit_(cue(24, 'late'), pizz(196, 0.5), 0.5)
    hit_(cue(24, 'slams') - 1, hit(), 1.0)
    add(fx, whoosh(0.8, up=False), F(cue(24, 'slams')) - 0.1, 0.5)
    for k in range(12):
        hit_(cue(24, 'slams') + 4 + k * 4, thud(120 + (k % 4) * 25), 0.28)
    hit_(cue(24, 'winners'), chime(), 0.5)
    hit_(cue(24, 'desk'), glock(1175, 1.0), 0.35)
    mix = music * 0.5 + fx
    mix = mix[: int(total * SR)]
    mix /= np.max(np.abs(mix)) + 1e-9
    return mix * 0.9


def purifierfree():
    """Casino fish-tank hack: a light marimba-ish bed (own chords), darker at the night leak, bright again after the twist."""
    cue, lines = cues('purifierfree')
    F = lambda fr: fr / FPS  # noqa: E731
    import json
    words = json.load(open(os.path.join(VOICE, 'purifierfree.words.json')))
    end = words[-1]['f'] + int((words[-1]['e'] - words[-1]['s']) * 30) + 24
    total = end / FPS + 0.3
    night, alarm = F(lines[8]['startFrame']), F(lines[15]['startFrame'])
    music = bed(total, 104, ['G', 'Em', 'C', 'D'], bright_from=F(lines[18]['startFrame']),
                sections=[(night, ['Em', 'Am', 'Em', 'B' if False else 'Bm']), (F(lines[13]['startFrame']), ['Am', 'F', 'Dm', 'E7']),
                          (alarm, ['Am', 'F', 'E7', 'Am']), (F(lines[18]['startFrame']), ['G', 'D', 'Em', 'C'])])
    fx = np.zeros_like(music)
    h = lambda fr, sig, v: add(fx, sig, F(fr), v)  # noqa: E731
    wh = lambda fr, d=0.4, v=0.4, up=True: add(fx, whoosh(d, up), max(0, F(fr) - 0.1), v)  # noqa: E731
    # hook
    for k in range(6):
        h(4 + k * 18, coin(2800 + 200 * (k % 3)), 0.12)
    wh(cue(0, 'fortress') - 3, 0.35); h(cue(0, 'then'), pizz(196, 0.4), 0.45); wh(cue(0, 'fish') - 5, 0.4)
    h(cue(0, 'tank'), chime(), 0.4)
    # L1-L2
    wh(lines[1]['startFrame'] - 2); h(cue(1, 'cameras'), click(), 0.5); h(cue(1, 'guards'), step(), 0.4)
    for fr in range(lines[1]['startFrame'] + 8, lines[1]['startFrame'] + 30, 6):
        h(fr, step(), 0.25)
    h(cue(1, 'firewall'), hit(), 0.5); wh(cue(1, 'as') - 2, 0.35)
    wh(lines[2]['startFrame'] - 2); h(cue(2, 'glowing'), glock(1568, 0.6), 0.3); h(cue(2, 'tank'), boing(0.4, 260, 140), 0.3)
    h(cue(2, 'smart') + 2, glock(2093, 0.6), 0.3); wh(cue(2, 'thermometer') + 8, 0.4, 0.35, False)
    # L3-L4 the chief taps, the guard laughs
    wh(lines[3]['startFrame'] - 2)
    for d in (4, 12, 22):
        h(cue(3, 'taps') + d, click(), 0.8)
    h(cue(3, 'unbeat'), pizz(262, 0.4), 0.4); h(cue(3, 'gets'), pizz(196, 0.5), 0.45)
    for k in range(5):
        h(cue(4, 'laughs') + k * 5, blip(700 + 90 * (k % 3), 900, 0.09), 0.25)
    h(cue(4, 'goldfish'), boing(0.5, 400, 220), 0.35)
    # L5-L7 the hideout, then more laughter
    wh(lines[5]['startFrame'] - 5, 0.5)
    for k in range(10):
        h(lines[5]['startFrame'] + 20 + k * 7, click(), 0.35)
    h(cue(5, 'thermometer'), glock(1318.5, 0.5), 0.25); h(cue(5, 'calm'), pizz(196, 0.5), 0.4)
    wh(lines[6]['startFrame'] - 5)
    for fr in (cue(6, 'snorts'), cue(6, 'snorts') + 6, cue(6, 'temperature') + 4):
        h(fr, blip(500, 800, 0.1), 0.3)
    h(cue(6, 'steal'), pizz(220, 0.4), 0.35)
    wh(lines[7]['startFrame'] - 3)
    for k in range(5):
        h(cue(7, 'wipes') + k * 6, blip(800, 1100, 0.08), 0.22)
    h(cue(7, 'cards'), boing(0.4, 300, 140), 0.35)
    # L8-L13 night leak
    wh(lines[8]['startFrame'] - 4, 0.45, 0.45, False); h(cue(8, 'thermometer'), glock(1046.5, 0.8), 0.25)
    h(cue(8, 'door') - 2, boing(0.5, 150, 300), 0.4); h(cue(8, 'door') + 2, chime(), 0.35)
    for k in range(9):
        h(lines[9]['startFrame'] + 24 + k * 12, glock([523.25, 659.25, 783.99][k % 3], 0.3), 0.14)
    wh(lines[10]['startFrame'] - 3, 0.5, 0.5); h(cue(10, 'high'), chime(), 0.3); h(cue(10, 'database'), click(), 0.6)
    for fr, v in [(cue(11, '1'), 0.3), (cue(11, '2'), 0.4), (cue(11, '3'), 0.5)]:
        h(fr, glock(784, 0.5), v); h(fr + 2, pizz(196, 0.4), 0.4)
    for k in range(14):
        h(cue(11, 'a', 1) + k * 9, blip(600 + 40 * k, 900 + 40 * k, 0.06), 0.1 + 0.01 * k)
    h(cue(11, 'nap'), boing(0.7, 200, 90), 0.3)
    wh(lines[12]['startFrame'] - 3); h(cue(12, '10'), chime(), 0.4)
    for k in range(10):
        add(fx, coin(1800 + 150 * k), F(cue(12, 'drifted') + k * 3), 0.1)
    wh(lines[13]['startFrame'] - 7, 0.6, 0.7); h(cue(13, 'finland'), glock(1568, 0.8), 0.4)
    # L14-L18 the alarm
    h(lines[14]['startFrame'], hit(), 0.7); h(cue(14, 'did'), boing(0.4, 400, 200), 0.3)
    wh(lines[15]['startFrame'] - 4); h(cue(15, 'alarm'), siren(), 0.18); h(cue(15, 'alarm') + 24, siren(), 0.14)
    for k in range(3):
        h(cue(15, 'chatting') + k * 9, glock([1175, 1319, 1568][k], 0.3), 0.15)
    h(cue(15, 'cuts') + 2, click(), 0.9); h(cue(15, 'cuts') + 4, boing(0.5, 300, 60), 0.4)
    wh(lines[16]['startFrame'] - 2); h(cue(16, 'stare'), pizz(196, 0.6), 0.4); h(cue(16, 'back'), boing(0.4, 260, 200), 0.3)
    h(cue(17, 'pale'), pizz(147, 0.8), 0.5); h(cue(17, 'pale') + 24, thud(100), 0.4)
    # L19-L23 you see
    wh(lines[18]['startFrame'] - 3, 0.5, 0.6); h(cue(18, 'thermometer') - 2, chime(), 0.45)
    wh(cue(18, 'inside') - 6, 0.6, 0.7, False)
    wh(lines[19]['startFrame'] - 3, 0.5, 0.6); h(cue(19, 'skipped'), boing(0.4, 300, 600), 0.3)
    wh(lines[20]['startFrame'] - 4, 0.5, 0.6)
    for fr in range(lines[20]['startFrame'] + 30, lines[20]['startFrame'] + 120, 11):
        h(fr, step(), 0.28)
    h(cue(20, 'plumber'), boing(0.4, 220, 330), 0.3)
    wh(lines[21]['startFrame'] - 4, 0.5, 0.6); h(cue(21, 'door'), hit(), 0.5); h(cue(21, 'never'), pizz(196, 0.5), 0.35)
    h(cue(22, 'glows'), chime(), 0.5)
    h(cue(22, 'goldfish'), boing(0.6, 350, 200), 0.3); h(cue(22, 'smug'), glock(1568, 1.0), 0.35)
    mix = music * 0.5 + fx
    mix = mix[: int(total * SR)]
    mix /= np.max(np.abs(mix)) + 1e-9
    return mix * 0.9


def whammyloop():
    """Press Your Luck / Michael Larson: a bouncy game-show bed in D at 124 bpm (bell glock on top), a hush when the
    crowd freezes, a minor turn for the control room, curious on the "You see" dive, bright for the jukebox and the finale."""
    cue, lines = cues('whammyloop')
    F = lambda fr: fr / FPS  # noqa: E731
    end = lines[-1]['endFrame'] + 26
    total = end / FPS + 0.3
    music = bed(total, 124, ['D', 'Bm', 'G', 'A'], quiet=[(F(cue(9, 'audience') + 6), F(cue(10, 'wait')))],
                bright_from=F(lines[14]['startFrame']),
                sections=[(F(lines[12]['startFrame']), ['Bm', 'G', 'Em', 'A']),              # control room: the network frowns
                          (F(lines[13]['startFrame']), ['Em', 'G', 'D', 'A']),               # "You see": curious
                          (F(lines[14]['startFrame']), ['D', 'A', 'Bm', 'G'])])              # jukebox + finale: bright
    fx = np.zeros_like(music)
    h = lambda fr, sig, v: add(fx, sig, F(fr), v)  # noqa: E731
    w = lambda fr, d=0.4, v=0.4, up=True: add(fx, whoosh(d, up), F(fr) - 0.1, v)  # noqa: E731
    # L0 hook: the light zips (a run of blips), the crowd gasps
    for k in range(10):
        h(2 + k * 5, blip(700 + (k % 5) * 260, 900 + (k % 5) * 260, 0.07), 0.16)
    h(cue(0, 'nobody') - 6, boing(0.4, 260, 140), 0.3)
    w(cue(0, 'nobody') - 8, 0.4, 0.4)
    w(cue(0, 'except') - 4, 0.3, 0.35)
    h(cue(0, 'except'), pizz(293.7, 0.4), 0.45)
    # L1 pull back: a chime on the sign, claps
    h(lines[1]['startFrame'] - 2, chime(), 0.35)
    w(cue(1, 'game') - 3, 0.4, 0.4, False)
    for k in range(10):
        h(cue(1, 'press') + k * 4, click(), 0.22)
    # L2 the zip, the Whammy lands and eats the cash
    for k in range(12):
        h(lines[2]['startFrame'] + k * 4, blip(800 + 90 * k, 1200 + 90 * k, 0.06), 0.14)
    h(cue(2, 'whammy') + 2, boing(0.55, 520, 90), 0.5)
    h(cue(2, 'whammy') + 10, hit(), 0.6)
    h(cue(2, 'lose'), glock(392, 0.7), 0.25)
    # L3 home: whip, tape rewinds (ratchet), calendar flips
    w(lines[3]['startFrame'] - 8, 0.4, 0.5)
    h(cue(3, 'michael'), chime(), 0.35)
    h(cue(3, 'drives'), pizz(196, 0.4), 0.4)
    h(cue(3, 'taped') - 2, ratchet(14, 0.04), 0.5)
    h(cue(3, 'months') - 4, click(), 0.5)
    # L4-L5 mockery: laughs (boings), the slaps
    w(lines[4]['startFrame'] - 8, 0.4, 0.5)
    for fr in (cue(4, 'hey'), cue(4, 'man'), cue(4, 'sprinkles'), cue(4, 'nerves')):
        h(fr, boing(0.2, 380, 300), 0.22)
    h(cue(4, 'nerves') + 4, pizz(220, 0.5), 0.35)
    h(cue(5, 'buzz') - 1, thud(110), 0.7)
    h(cue(5, 'eats') - 1, thud(100), 0.7)
    h(cue(5, 'lunch'), boing(0.3, 330, 200), 0.3)
    # L6-L8 the slaps and the cash
    h(cue(6, 'buzzer') - 1, hit(), 0.9)
    w(cue(6, 'slaps') - 7, 0.3, 0.4)
    h(cue(7, '4') + 1, register(), 0.5)
    h(cue(7, 'cash'), glock(1568, 0.6), 0.3)
    h(cue(7, 'free'), chime(), 0.35)
    for q in range(4):
        fr = cue(8, 'again', q)
        h(fr - 1, hit(), 0.7)
        h(fr + 3, coin(2400 + 200 * q), 0.28)
        h(fr + 6, coin(2800 + 200 * q), 0.22)
    # L9 hush; sweat drops
    h(cue(9, 'audience') + 4, pizz(147, 0.9), 0.3)
    for k in range(4):
        h(cue(9, 'sweating') - 8 + k * 11, blip(1400, 700, 0.1), 0.25)
    # L10 doubt: the blur
    h(cue(10, 'wait'), glock(587, 0.5), 0.2)
    for k in range(10):
        h(cue(10, 'blur') + k * 4, blip(500 + 70 * k, 900 + 70 * k, 0.05), 0.12)
    # L11 forty-five spins: a register run, then ding
    for fr, cc in [(cue(11, '45') + 3, 0), (cue(11, 'zero') + 3, 1), (cue(11, 'whammies') + 2, 2), (cue(11, '$110k') + 6, 3)]:
        h(fr - 1, hit(), 0.65)
        h(fr + 2, coin(2200 + 300 * cc), 0.28)
    h(cue(11, '$110k') + 12, register(), 0.55)
    # L12 control room: cut, reels, clipboard clatter
    h(lines[12]['startFrame'], pizz(246.9, 0.5), 0.5)
    h(cue(12, 'tape') - 4, ratchet(18, 0.035), 0.45)
    h(cue(12, 'broken'), thud(160), 0.6)
    h(cue(12, 'broken') + 5, click(), 0.4)
    h(cue(12, 'paid') - 1, register(), 0.5)
    # L13 "You see": the ring, the dive, the loops
    h(cue(13, 'you') - 2, chime(), 0.4)
    w(cue(13, 'never') - 10, 0.7, 0.8, False)
    for k in range(5):
        h(cue(13, 'looped') - 2 + k * 9, glock([523.25, 659.25, 783.99, 987.77, 1174.66][k], 0.5), 0.3)
    # L14 the song: kalimba-ish notes on the beat
    w(lines[14]['startFrame'] - 8, 0.4, 0.5)
    for k, fr in enumerate(range(lines[14]['startFrame'] + 2, lines[14]['endFrame'] - 6, 15)):
        h(fr, glock([587.3, 740.0, 880.0, 740.0][k % 4], 0.4), 0.2)
    # L15 / L16 the finale
    w(lines[15]['startFrame'] - 8, 0.4, 0.5)
    h(cue(15, '4') + 2, chime(), 0.4)
    h(cue(15, 'cash') + 2, chime(), 0.4)
    h(cue(15, 'never'), pizz(293.7, 0.4), 0.35)
    for k in range(10):
        h(lines[16]['startFrame'] + 2 + k * 5, blip(700 + 120 * k, 1100 + 120 * k, 0.05), 0.15)
    h(cue(16, 'buzzer') - 1, hit(), 1.0)
    h(cue(16, 'buzzer') + 3, register(), 0.55)
    h(cue(16, 'whammy') - 2, boing(0.5, 220, 110), 0.3)
    h(cue(16, 'comes'), glock(1175, 1.0), 0.3)
    mix = music * 0.5 + fx
    mix = mix[: int(total * SR)]
    mix /= np.max(np.abs(mix)) + 1e-9
    return mix * 0.9


def faxstudio():
    cue, lines = cues('faxstudio')
    F = lambda fr: fr / FPS  # noqa: E731
    end = lines[-1]['endFrame'] + 24
    total = end / FPS + 0.3
    skel, marq, you, lant, last = F(cue(5, 'skeleton')), F(lines[16]['startFrame']), F(lines[18]['startFrame']), F(lines[19]['startFrame']), F(lines[21]['startFrame'])
    music = bed(total, 104, ['G', 'Em', 'C', 'D'], quiet=[(F(cue(6, 'gone')), F(lines[7]['startFrame'] + 20))],
                bright_from=last, sections=[(skel, ['Em', 'Am', 'Em', 'D']),            # the skeleton: tense minor
                                            (F(lines[8]['startFrame']), ['C', 'G', 'Am', 'F']),   # the clerk walks in: calm, playful
                                            (marq, ['Am', 'F', 'E7', 'Am']),              # the cancellation: low point
                                            (you, ['C', 'D', 'Bm', 'Em']),                # "You see,": curious
                                            (lant, ['F', 'C', 'G', 'Am']),                # the lantern: warm
                                            (last, ['C', 'G', 'F', 'C'])])                # the ending: major
    fx = np.zeros_like(music)
    hit_ = lambda fr, sig, v: add(fx, sig, F(fr), v)  # noqa: E731
    wh = lambda fr, d=0.4, v=0.45, up=True: add(fx, whoosh(d, up), max(0, F(fr) - 0.1), v)  # noqa: E731
    # L0 closet hook: scrape, dust puff, the far monitor flashes
    hit_(cue(0, 'dug'), step(), 0.4); hit_(cue(0, 'fax'), thud(110), 0.4)
    wh(cue(0, 'out') - 8, 0.4, 0.4); hit_(cue(0, 'out'), boing(0.5, 220, 120), 0.35)
    hit_(cue(0, 'survive') - 4, blip(900, 300, 0.2), 0.3); hit_(cue(0, 'survive'), siren(), 0.12)
    # L1 office, poster, laughter plinks
    wh(lines[1]['startFrame'] - 2, 0.4, 0.4); hit_(cue(1, 'comedy'), glock(1318.5, 0.5), 0.25)
    for k in range(4):
        hit_(cue(1, 'killing') + k * 6, blip(700 + k * 120, 900 + k * 120, 0.09), 0.22)
    # L2/L3 the email, the click
    hit_(cue(2, 'opening'), chime(), 0.3); hit_(cue(2, 'harmless'), glock(1760, 0.5), 0.2)
    hit_(cue(3, 'fake'), pizz(196, 0.5), 0.5); hit_(cue(3, 'click'), click(), 0.9); hit_(cue(3, 'click') + 2, boing(0.4, 300, 120), 0.3)
    wh(cue(3, 'strangers') - 4, 0.5, 0.5, False)
    # L4 shadowy hands: foley per list word
    for w in ('copy', 'movies', 'contracts', 'salary'):
        hit_(cue(4, w), step(), 0.3); hit_(cue(4, w) + 4, blip(300, 200, 0.1), 0.3)
    # L5/L6 skeleton, wipe, mugs
    wh(lines[5]['startFrame'] - 2, 0.35, 0.6); hit_(cue(5, 'skeleton'), hit(), 0.8); hit_(cue(5, 'skeleton') + 2, siren(), 0.14)
    for k in range(12):
        hit_(cue(6, 'thousands') + 6 + k * 5, click(), 0.35)
    for k in range(5):
        hit_(cue(6, 'wiped') - 2 + k * 3, thud(180 - k * 12), 0.3)
    hit_(cue(6, 'gone'), pizz(130, 0.9), 0.6)
    # L7 black monitors, campfire crackle
    for k in range(10):
        add(fx, shaker() * 3, F(cue(7, 'black')) + k * 0.13 + rng.uniform(0, 0.05), 0.2)
    # L8-L11 the clerk walks, the mockery, the plug
    for fr in range(lines[8]['startFrame'] + 4, lines[8]['endFrame'] - 10, 9):
        hit_(fr, step(), 0.25)
    hit_(cue(8, 'drags'), thud(100), 0.4)
    hit_(cue(9, 'howls'), blip(500, 900, 0.3), 0.3); hit_(cue(9, 'grandma'), glock(1046.5, 0.4), 0.2); hit_(cue(9, 'eighties'), pizz(220, 0.3), 0.35)
    hit_(cue(10, 'plugs'), click(), 0.8); hit_(cue(10, 'jack'), chime(), 0.35); hit_(cue(10, 'calm'), glock(1568, 0.8), 0.15)
    wh(cue(11, 'send') - 4, 0.4, 0.4)
    for k in range(6):
        hit_(cue(11, 'send') + k * 5, blip(200, 120, 0.1), 0.25)       # wing flaps
    hit_(cue(11, 'smoke'), boing(0.5, 400, 150), 0.3)
    # L12-L14 the doubt, pens, newspapers
    hit_(cue(12, 'wait'), glock(880, 0.4), 0.25); hit_(cue(12, 'against'), pizz(246.9, 0.4), 0.4)
    wh(lines[13]['startFrame'] - 2, 0.35, 0.4)
    for k in range(4):
        hit_(cue(13, 'pens') + k * 4, click(), 0.4)
    hit_(cue(13, 'fax'), ratchet(), 0.35)
    for k, w in enumerate(('reporters', 'stolen', 'emails')):
        hit_(cue(14, w), hit(), 0.4)
    hit_(cue(14, 'wince'), boing(0.4, 260, 150), 0.3); hit_(cue(14, 'wince', 1), boing(0.4, 260, 150), 0.3)
    # L15-L17 the mocker queues, the calendar, the marquee
    hit_(cue(15, 'joins'), step(), 0.3); hit_(cue(15, 'crumpled'), blip(600, 150, 0.2), 0.3); hit_(cue(15, 'pride'), pizz(165, 0.6), 0.5)
    hit_(lines[16]['startFrame'], hit(), 0.7); hit_(cue(16, 'dec'), click(), 0.6)
    hit_(cue(16, 'cancels'), siren(), 0.12); hit_(cue(16, 'cancels'), thud(70), 0.6)
    hit_(cue(17, 'film'), chime(), 0.5); hit_(cue(17, 'appears'), register(), 0.3)
    for k in range(10):
        hit_(cue(17, 'film') + 2 + k * 3, blip(1200 + k * 60, 1500, 0.05), 0.12)
    hit_(cue(17, 'few'), boing(0.5, 200, 400), 0.3)
    # L18 "You see,": the ring scribble, the dive, the worm
    wh(cue(18, 'you') - 2, 0.35, 0.35, False); hit_(cue(18, 'you'), glock(2093, 0.8), 0.3)
    wh(cue(18, 'see') + 12, 0.5, 0.8, False)
    for k in range(10):
        hit_(cue(18, 'wiper') + k * 7, glock([523.25, 659.25, 783.99, 880.0][k % 4], 0.4), 0.1)
    for k in range(4):
        hit_(cue(18, 'erasing') + 8 * k, blip(900, 90, 0.18), 0.3)
    # L19-L22 the lantern, the phone line, the paper, the final page
    hit_(lines[19]['startFrame'], chime(), 0.35); hit_(cue(19, 'lantern'), glock(1046.5, 0.8), 0.2); hit_(cue(19, 'works'), pizz(392, 0.4), 0.4)
    wh(lines[20]['startFrame'] - 2, 0.4, 0.35)
    for k in range(3):
        hit_(cue(20, 'phone') + k * 8, blip(1000, 1400, 0.06), 0.15)
    hit_(cue(20, 'page'), chime(), 0.3)
    hit_(lines[21]['startFrame'], whistle(0.3, 1200), 0.1); hit_(cue(21, 'couldn'), pizz(147, 0.8), 0.5); hit_(cue(21, 'paper'), glock(1568, 0.9), 0.3)
    for k in range(6):
        hit_(cue(22, 'hums') + k * 5, blip(120, 125, 0.12), 0.18)       # the fax hums
    hit_(cue(22, 'slides') - 2, ratchet(9, 0.05), 0.35); hit_(cue(22, 'slides') + 18, chime(), 0.35)
    mix = music * 0.5 + fx
    mix = mix[: int(total * SR)]
    mix /= np.max(np.abs(mix)) + 1e-9
    return mix * 0.9


def enigmarule():
    """Bletchley hut: a light plucked bed (G Em C D) that goes curious at 'You see', minor at 'Wrong', bright at the decode."""
    cue, lines = cues('enigmarule')
    F = lambda fr: fr / FPS  # noqa: E731
    end = lines[-1]['endFrame'] + 24
    total = end / FPS + 0.3
    halts, strip = cue(16, 'halts'), cue(17, 'strip')
    music = bed(total, 104, ['G', 'Em', 'C', 'D'], quiet=[(F(halts - 2), F(strip - 2))], bright_from=F(strip),
                sections=[(F(lines[11]['startFrame']), ['Em', 'Am', 'C', 'G']), (F(lines[13]['startFrame'] + 80), ['C', 'G', 'Am', 'F']),
                          (F(cue(15, 'wrong')), ['Am', 'Dm', 'E7', 'Am']), (F(strip), ['C', 'G', 'Am', 'F'])])
    fx = np.zeros_like(music)
    hit_ = lambda fr, sig, v: add(fx, sig, F(fr), v)  # noqa: E731
    sw = lambda fr, d=0.4, v=0.4, up=True: add(fx, whoosh(d, up), F(fr) - 0.12, v)  # noqa: E731
    # hook: typewriter keys and a bulb that is never the right one
    for fr in (4, 30, cue(0, 'never') - 4, cue(0, 'itself') - 6):
        hit_(fr, click(), 0.5)
        hit_(fr + 3, glock(1568, 0.5), 0.14)
    sw(cue(0, 'anything') - 3, 0.35, 0.35)
    sw(cue(0, 'never') + 14, 0.3, 0.3)
    hit_(cue(0, 'itself') - 2, pizz(196, 0.5), 0.5)
    # context: the strip, the tray, the big number
    sw(146, 0.4, 0.4)
    hit_(cue(1, '158') - 1, hit(), 0.35)
    for k in range(8):                                                     # strips patter onto the floor
        hit_(cue(1, '158') + 8 + k * 4, step(), 0.18)
    hit_(cue(1, '158') + 3, glock(2093, 0.6), 0.25)
    sw(cue(1, 'possible') - 3, 0.35, 0.3)
    # mockery
    hit_(cue(2, 'just'), pizz(392, 0.3), 0.3)
    hit_(cue(2, 'jokes'), boing(0.3, 400, 260), 0.2)                       # the giggle
    sw(cue(2, "you'll") - 3, 0.3, 0.3)
    hit_(cue(2, "you'll") + 4, thud(160), 0.2)                             # sip
    sw(cue(2, 'ice') - 6, 0.35, 0.35)
    # the pencil
    hit_(cue(3, 'argue'), boing(0.4, 200, 120), 0.25)
    hit_(cue(3, 'picks'), blip(700, 1400, 0.14), 0.4)
    sw(cue(3, 'picks') - 6, 0.3, 0.3)
    hit_(cue(3, 'pencil'), click(), 0.6)
    hit_(cue(3, 'smiles'), glock(1318.5, 0.6), 0.25)
    # weather: letters scratch in one by one
    hit_(cue(4, 'bets') - 2, pizz(262, 0.4), 0.35)
    for k in range(13):
        hit_(cue(4, 'weather') + k * 4, click(), 0.22)
    sw(cue(4, 'holds') - 4, 0.3, 0.3)
    hit_(cue(4, 'those'), glock(1760, 0.5), 0.2)
    # slide
    sw(cue(5, 'slides') - 4, 0.5, 0.4)
    hit_(cue(5, 'writes'), pizz(330, 0.3), 0.3)
    hit_(cue(5, 'text'), glock(1568, 0.5), 0.2)
    # slots: red X's
    for fr in (cue(6, 'crossed', 0), cue(6, 'crossed', 1)):
        hit_(fr - 2, hit(), 0.45)
        hit_(fr, click(), 0.6)
    sw(cue(6, '2') - 6, 0.3, 0.3)
    hit_(cue(6, '1'), glock(784, 0.5), 0.22)
    hit_(cue(6, '2'), glock(988, 0.5), 0.22)
    hit_(cue(6, '3') + 2, chime(), 0.4)
    # the quip
    hit_(cue(7, 'wait'), pizz(247, 0.4), 0.45)
    hit_(cue(7, 'beating'), boing(0.4, 260, 150), 0.25)
    hit_(cue(7, 'pencil'), glock(1046.5, 0.5), 0.2)
    # four survive
    sw(cue(8, 'then') - 4, 0.3, 0.45)
    for k in range(4):
        hit_(cue(8, 'then') + 4 + k * 6, click(), 0.45)
    hit_(cue(8, 'only'), glock(1568, 0.5), 0.25)
    for k in range(4):
        hit_(cue(8, 'slots') + k * 3, glock([1046.5, 1318.5, 1568, 2093][k], 0.7), 0.25)
    # the walk and the machine
    for fr in range(cue(9, 'carries'), cue(9, 'bombe'), 8):
        hit_(fr, step(), 0.22)
    sw(cue(9, 'carries') - 5, 0.5, 0.4)
    hit_(cue(9, 'bombe'), glock(1568, 0.5), 0.3)
    for k in range(10):                                                    # drums clatter
        hit_(cue(9, 'clattering') + k * 4, click(), 0.28)
    hit_(cue(9, 'drums'), ratchet(9, 0.04), 0.5)
    for fr in range(cue(10, 'its'), cue(10, 'fits'), 9):
        hit_(fr, click(), 0.22)
    hit_(cue(10, 'hunting'), blip(500, 900, 0.3), 0.2)
    hit_(cue(10, 'fits'), pizz(294, 0.5), 0.4)
    # you see: the dive, the ring
    sw(cue(11, 'you') - 8, 0.7, 0.8, up=False)
    hit_(cue(11, 'see'), chime(), 0.5)
    for k in range(6):
        hit_(cue(11, 'see') + 6 + k * 6, glock([523.25, 659.25, 783.99][k % 3], 0.4), 0.1)
    hit_(cue(11, 'turns'), click(), 0.55)
    hit_(cue(11, 'itself') - 2, boing(0.45, 180, 90), 0.4)                 # the bulb refuses
    # the word hovers; clashes flash
    sw(cue(12, 'so') - 4, 0.35, 0.35)
    hit_(cue(12, 'guessed'), glock(1318.5, 0.5), 0.22)
    for k in range(4):
        hit_(cue(12, 'cant') + k * 7, blip(1200, 700, 0.1), 0.3)
    hit_(cue(12, 'match'), chime(), 0.35)
    # slide, cross out, parking
    sw(cue(13, 'slide') - 3, 0.5, 0.4)
    for k, fr in enumerate((14, 25, 36, 48, 60, 71)):
        hit_(cue(13, 'slide') + fr, click(), 0.45)
        hit_(cue(13, 'slide') + fr - 1, thud(130), 0.2)
    sw(cue(13, 'like') - 1, 0.35, 0.45)
    for k in range(6):                                                     # little cars roll in
        hit_(cue(13, 'parking') + k * 8, boing(0.3, 320, 200), 0.18)
    hit_(cue(13, 'car'), pizz(220, 0.5), 0.4)
    # survivors into the machine
    sw(cue(14, 'survivors') - 1, 0.4, 0.45)
    for k in range(4):
        hit_(cue(14, 'survivors') + 18 + k * 7, glock([784, 988, 1175, 1568][k], 0.5), 0.25)
        hit_(cue(14, 'survivors') + 22 + k * 7, thud(120), 0.2)
    for fr in range(cue(14, 'settings'), cue(14, 'tests') + 10, 6):
        hit_(fr, click(), 0.2)
    # wrong x4: lamps die
    for k in range(4):
        fr = cue(15, 'wrong', k)
        hit_(fr, boing(0.35, 220 - k * 15, 100), 0.4)
        sw(fr - 4, 0.25, 0.3)
    # the halt: silence
    sw(cue(16, 'then') - 3, 0.4, 0.35)
    hit_(cue(16, 'halts'), thud(70), 0.7)
    hit_(cue(16, 'halts') + 2, click(), 0.35)
    # the decode, the cheer
    sw(cue(17, 'strip') - 4, 0.45, 0.4)
    for k in range(13):
        hit_(cue(17, 'decodes') + 2 + k * 2, glock(NOTE['C'] * 4 * (1 + 0.12 * (k % 5)), 0.3), 0.14)
    hit_(cue(17, 'plain'), chime(), 0.55)
    hit_(cue(17, 'german'), hit(), 0.5)
    hit_(cue(17, 'german') + 1, chime(), 0.5)
    for k in range(8):
        hit_(cue(17, 'plain') + k * 3, glock(NOTE['G'] * 4, 0.4) * (0.6 + 0.1 * k), 0.08)
    mix = music * 0.5 + fx
    mix = mix[: int(total * SR)]
    mix /= np.max(np.abs(mix)) + 1e-9
    return mix * 0.9


def eniactubes():
    """ENIAC's tubes: a light ukulele-and-glock bed in G at 104 bpm, a low electric hum under the night hall, ticking
    during the stopwatch, a mood shift (minor) on "No. That's the twist", bright again at the glass room. SFX from cues()."""
    cue, lines = cues('eniactubes')
    F = lambda fr: fr / FPS  # noqa: E731
    end = lines[-1]['endFrame'] + 26
    total = end / FPS + 0.3
    twist, glassr, finale = F(cue(12, 'no')), F(cue(16, 'you')), F(lines[20]['startFrame'])
    music = bed(total, 104, ['G', 'Em', 'C', 'D'], quiet=[(F(cue(0, 'nobody')), F(cue(0, 'nobody')) + 0.5)],
                bright_from=glassr, sections=[(F(cue(8, 'not')), ['Em', 'C', 'G', 'D']),          # the long night: gentler
                                              (twist, ['Em', 'Bm', 'C', 'D']),                    # the twist: a doubtful minor
                                              (glassr, ['C', 'G', 'Am', 'D']),                    # "You see,": curious, bright
                                              (finale, ['G', 'D', 'Em', 'C'])])                   # the quiet orange room
    fx = np.zeros_like(music)
    hit_ = lambda fr, sig, v: add(fx, sig, F(fr), v)  # noqa: E731
    # the electric hum of the lit tubes (night hall + finale)
    t = secs(total)
    hum = (np.sin(2 * np.pi * 110 * t) + 0.5 * np.sin(2 * np.pi * 220 * t) + 0.2 * np.sin(2 * np.pi * 330 * t)) * 0.03
    gate = np.clip((t - F(cue(8, 'not'))) / 1.5, 0, 1) * np.clip((F(cue(11, 'wait')) - t) / 0.5, 0, 1) + np.clip((t - finale) / 1.0, 0, 1)
    fx += hum * np.clip(gate, 0, 1)
    # hook: the hand reaches, the guard clanks
    add(fx, whoosh(0.5), 0.0, 0.35)
    hit_(cue(0, 'nobody') - 1, hit(), 0.8)
    hit_(cue(0, 'nobody') + 2, glock(1318.5, 0.5), 0.22)
    hit_(cue(0, 'survived') - 6, whoosh(0.3), 0.4)
    # the rows light up, one blip each
    for k in range(8):
        hit_(cue(1, 'ENIAC') + 6 + k * 7, coin(1500 + k * 90), 0.14)
    add(fx, whoosh(0.5, up=False), F(lines[1]['startFrame']) - 0.1, 0.45)                 # pull-back reveal
    hit_(cue(1, 'lightbulb'), chime(), 0.35)
    for fr in (cue(2, 'skeptics') + 12, cue(2, 'skeptics') + 22, cue(2, 'not') + 26):     # giggles: three descending toots
        hit_(fr, pizz(880, 0.2), 0.3)
    hit_(cue(2, 'chandelier') - 12, whoosh(0.4, up=False), 0.35)
    hit_(cue(2, 'chandelier'), glock(2093, 0.9), 0.3)                                     # the chandelier tinkles
    for k in range(5):
        hit_(cue(2, 'chandelier') + 2 + k * 3, glock(1568 + k * 200, 0.4), 0.1)
    for k in range(4):
        hit_(cue(3, 'another') + 8 + k * 4, boing(0.2, 400 - k * 30, 280), 0.18)          # the cackle
    hit_(cue(3, 'crate') - 2, step(), 0.5)
    hit_(cue(3, 'spare'), chime(), 0.22)
    hit_(cue(4, 'stopwatch') - 2, click(), 0.5)
    hit_(cue(4, 'give'), click(), 0.9)                                                     # the stopwatch starts
    hit_(cue(4, 'smirks'), pizz(196, 0.5), 0.45)
    for fr in range(cue(8, 'not'), cue(9, 'frowning') + 20, 30):                           # a clock ticks
        hit_(fr, click(), 0.25 if (fr // 30) % 2 else 0.18)
    add(fx, whoosh(0.35), F(lines[5]['startFrame']) - 0.1, 0.35)
    hit_(cue(5, 'out'), hit(), 0.8)                                                        # the bulb pops
    hit_(cue(5, 'out') + 1, whistle(0.2, 3200), 0.12)
    hit_(cue(5, 'out') + 4, boing(0.4, 300, 180), 0.25)
    add(fx, whoosh(0.4), F(lines[6]['startFrame']) - 0.2, 0.5)                             # foreground wipe
    hit_(cue(6, 'shut'), boing(0.5, 220, 70), 0.3)                                         # the racks wind down
    hit_(cue(6, 'opposite') - 4, click(), 0.8)                                             # the guard slides
    hit_(cue(6, 'opposite'), chime(), 0.35)
    hit_(cue(7, 'thing'), glock(1046.5, 0.7), 0.3)                                         # the tag is hung
    hit_(cue(7, 'thing') + 4, step(), 0.4)
    hit_(cue(7, 'never'), pizz(262, 0.4), 0.4)
    add(fx, whoosh(1.0, up=False), F(cue(8, 'not')) - 0.2, 0.4)                            # lights fade out
    hit_(cue(8, 'orange'), glock(1568, 1.0), 0.18)
    hit_(cue(9, 'pass'), chime(), 0.5)                                                     # ten minutes
    hit_(cue(9, 'doubter'), pizz(196, 0.4), 0.35)
    add(fx, whoosh(0.4), F(lines[10]['startFrame']) - 0.3, 0.55)                           # whip to the clock
    for k in range(6):
        hit_(cue(10, 'hour') + k * 7, click(), 0.3)
    hit_(cue(10, 'then'), boing(0.5, 150, 220), 0.25)                                      # the yawn
    add(fx, whoosh(0.45), F(lines[11]['startFrame']) - 0.2, 0.45)
    hit_(cue(11, 'wait'), glock(1318.5, 0.5), 0.3)
    hit_(cue(11, 'wear'), pizz(220, 0.5), 0.4)
    hit_(cue(12, 'no'), pizz(196, 0.6), 0.55)
    hit_(cue(12, 'twist'), glock(1046.5, 0.8), 0.3)
    hit_(cue(12, 'switching') + 2, click(), 0.9)                                           # the switch is flicked
    hit_(cue(12, 'on'), hit(), 0.8)                                                        # pop
    hit_(cue(12, 'on') + 1, whistle(0.2, 3400), 0.1)
    hit_(cue(13, 'one'), boing(0.4, 260, 150), 0.3)
    hit_(cue(14, 'technicians'), step(), 0.4)
    for k in range(4):
        hit_(cue(14, 'technicians') + 18 + k * 9, step(), 0.25)                            # climbing the ladder
    hit_(cue(14, 'swapped'), click(), 0.9)
    hit_(cue(14, 'swapped') + 3, chime(), 0.4)
    for k in range(6):
        hit_(cue(14, 'going') - 2 + k * 4, shaker(0.05) * 3, 0.25)                         # applause
    hit_(cue(15, 'beats'), whoosh(0.2, up=False), 0.3)
    hit_(cue(15, 'beats') + 14, hit(), 0.8)                                                # stopwatch cracks
    hit_(cue(15, 'beats') + 15, glock(2637, 0.4), 0.2)
    add(fx, whoosh(0.5, up=False), F(cue(15, 'nearly')) + 0.2, 0.6)                        # the dive into the glass
    hit_(cue(16, 'you'), chime(), 0.55)                                                    # the red ring
    hit_(cue(16, 'see') + 4, pizz(392, 0.4), 0.3)
    hit_(cue(16, 'brittle'), glock(2093, 0.7), 0.2)
    hit_(cue(17, 'switching'), whoosh(0.4), 0.5)
    hit_(cue(17, 'switching') + 3, boing(0.4, 500, 300), 0.3)                              # heat blasts
    hit_(cue(17, 'pouring') - 4, whoosh(0.4, up=False), 0.3)                               # the kettle pours
    for k in range(10):
        hit_(cue(17, 'pouring') + 4 + k * 3, coin(900 + 40 * k), 0.07)
    hit_(cue(17, 'glass') + 2, hit(), 0.7)                                                 # crack
    hit_(cue(17, 'glass') + 3, glock(3136, 0.4), 0.25)
    hit_(cue(17, 'glass') + 2, whistle(0.12, 3800), 0.1)
    for k in range(8):
        hit_(cue(18, '17000') + 4 + k * 9, click(), 0.55)                                  # filaments snap, one by one
        hit_(cue(18, '17000') + 5 + k * 9, glock(1568 + k * 160, 0.3), 0.14)
    hit_(cue(18, 'cracks'), hit(), 0.6)
    hit_(cue(19, 'cold'), pizz(196, 0.5), 0.35)
    hit_(cue(19, 'warm'), glock(1046.5, 0.9), 0.28)
    hit_(cue(19, 'glow'), chime(), 0.35)
    add(fx, whoosh(0.5, up=False), F(lines[20]['startFrame']) - 0.1, 0.4)
    hit_(cue(20, 'room'), glock(784, 1.4), 0.25)
    for k in range(5):
        hit_(cue(20, 'glows') + k * 12, glock([523.25, 659.25, 783.99, 987.77, 1046.5][k], 1.0), 0.1)
    hit_(cue(20, 'breathing'), chime(), 0.3)
    mix = music * 0.5 + fx
    mix = mix[: int(total * SR)]
    mix /= np.max(np.abs(mix)) + 1e-9
    return mix * 0.9


def wormrule():
    """The Morris worm: a bright, bouncy G-major pluck bed at 124 bpm; the lamps turn (minor) at night, curious in "You see,",
    sober in the courtroom, ironic and bright for the professor, then a low ominous pulse for the TRUST door."""
    cue, lines = cues('wormrule')
    F = lambda fr: fr / FPS  # noqa: E731
    end = lines[-1]['endFrame'] + 22
    total = end / FPS + 0.3
    night, wait, you = F(cue(6, 'then') - 4), F(lines[8]['startFrame']), F(lines[9]['startFrame'])
    kitchen, court, prof, door = F(lines[11]['startFrame'] - 8), F(lines[13]['startFrame']), F(cue(15, 'years')), F(lines[16]['startFrame'] - 4)
    music = bed(total, 124, ['G', 'Em', 'C', 'D'], quiet=[(F(cue(13, 'harmless')), F(cue(14, 'a')) + 0.25)],
                bright_from=prof, sections=[(night, ['Em', 'C', 'Am', 'D']), (wait, ['Am', 'F', 'Dm', 'E7']), (you, ['C', 'D', 'Bm', 'Em']),
                                            (kitchen, ['G', 'C', 'D', 'G']), (court, ['Am', 'F', 'Am', 'E7']), (prof, ['G', 'D', 'Em', 'C']),
                                            (door, ['Em', 'Am', 'Em', 'E7'])])
    fx = np.zeros_like(music)
    hit_ = lambda fr, sig, v: add(fx, sig, F(fr), v)  # noqa: E731
    wh = lambda fr, d, v=0.4, up=True: add(fx, whoosh(d, up), max(0, F(fr) - 0.1), v)  # noqa: E731
    # hook: the door pushes open, the computers wave it in
    wh(0, 0.5, 0.45)
    hit_(2, boing(0.5, 200, 120), 0.3)
    for fr in (cue(0, 'trust'), cue(0, 'your'), cue(0, 'neighbors')):
        hit_(fr, glock(1318.5 + (fr % 3) * 200, 0.4), 0.2)
    wh(cue(0, 'one', 1) - 6, 0.35, 0.35)
    hit_(cue(0, 'seriously'), pizz(196, 0.5), 0.5)
    # the lab: typing, the MIT chime, Enter, the drop
    wh(lines[1]['startFrame'] - 10, 0.5, 0.5, False)
    for fr in range(lines[1]['startFrame'] + 8, cue(2, 'releases') - 14, 9):
        hit_(fr, click(), 0.25 + 0.1 * rng.random())
    hit_(cue(1, 'mit'), chime(), 0.35)
    hit_(cue(1, 'nobody'), glock(783.99, 0.5), 0.2)
    hit_(cue(2, 'releases') - 2, click(), 0.9)
    hit_(cue(2, 'releases') + 3, whistle(0.25, 1400), 0.12)                # the worm slides out of the screen
    hit_(cue(2, 'releases') + 14, thud(160), 0.45)                          # lands on the desk
    for fr in range(cue(2, 'releases') + 20, cue(3, 'slips') + 6, 8):
        hit_(fr, step(), 0.18)
    wh(cue(3, 'slips') - 3, 0.35, 0.3)
    hit_(cue(3, 'mail') + 14, click(), 0.6)                                 # the hatch opens
    hit_(cue(3, 'secret') - 2, boing(0.4, 260, 140), 0.3)                    # the squeeze
    hit_(cue(3, 'debug'), glock(1568, 0.5), 0.25)
    # the mockery: a hard cut, a laugh of plucks, a yawn
    hit_(lines[4]['startFrame'], pizz(392, 0.5), 0.55)
    for k in range(5):
        hit_(cue(4, 'worm') + k * 4, pizz(523.25 + 60 * (k % 2), 0.2), 0.25)
    hit_(cue(4, 'snacks'), glock(1046.5, 0.6), 0.25)
    hit_(lines[5]['startFrame'] + 6, boing(0.8, 140, 80), 0.3)               # the yawn
    hit_(cue(5, 'fizzle'), pizz(329.6, 0.4), 0.35)
    # night: lamps turn red one by one
    wh(cue(6, 'then') - 4, 0.8, 0.5)
    for k in range(26):
        hit_(cue(6, 'then') + 4 + k * 3, click(), 0.14 + 0.01 * k)
    hit_(cue(6, '6000'), chime(), 0.3)
    hit_(cue(6, 'crawling'), pizz(130.8, 0.6), 0.5)
    # chaos: fans, frozen screens, ringing phones
    wh(cue(7, 'fans') - 3, 0.5, 0.55)
    hit_(cue(7, 'scream'), whistle(0.6, 900), 0.12)
    hit_(cue(7, 'freeze'), hit(), 0.55)
    for fr in range(cue(7, 'phones'), cue(7, 'office') + 6, 9):
        hit_(fr, glock(2093 if (fr // 9) % 2 else 2637, 0.25), 0.14)
    wh(cue(7, 'phones') - 4, 0.35, 0.35)
    # wait: the dive
    hit_(cue(8, 'wait'), boing(0.5, 300, 160), 0.3)
    hit_(cue(8, 'copy') - 4, siren(0.5), 0.1)
    wh(cue(8, 'copy') + 8, 0.7, 0.8, False)
    hit_(cue(9, 'see'), chime(), 0.45)                                      # the red ring
    for fr in range(cue(9, 'asks') + 6, cue(9, 'asks') + 34, 8):
        hit_(fr, click(), 0.55)                                              # knock knock
    hit_(cue(9, 'already') - 2, glock(1568, 0.5), 0.3)                       # the speech tag pops
    hit_(cue(9, 'yes'), register(), 0.4)                                     # the door answers YES
    hit_(cue(9, 'leave'), boing(0.4, 220, 140), 0.25)
    for k in range(8):
        hit_(cue(9, 'you') + 20 + k * 11, glock([523.25, 659.25, 783.99, 880.0][k % 4], 0.35), 0.08)
    hit_(cue(10, 'but'), pizz(246.9, 0.4), 0.4)
    hit_(cue(10, 'lie'), boing(0.7, 360, 200), 0.35)                         # the fake YES wobbles
    hit_(cue(10, '1in7') - 4, ratchet(9, 0.04), 0.5)                         # the die rolls
    hit_(cue(10, '1in7') + 14, thud(130), 0.55)
    hit_(cue(10, '1in7') + 16, chime(), 0.4)
    for k in range(4):
        hit_(cue(10, 'copies') + k * 6, pizz(659.25 + 80 * k, 0.25), 0.3)
    # the kitchen analogy
    wh(lines[11]['startFrame'] - 10, 0.5, 0.5)
    hit_(cue(11, 'no'), pizz(196, 0.5), 0.35)
    hit_(cue(11, 'dessert'), glock(784, 0.5), 0.2)
    for fr in range(cue(11, 'dessert') + 8, cue(11, 'cookie') - 2, 7):
        hit_(fr, step(), 0.15)
    hit_(cue(11, 'sneaks') + 4, click(), 0.5)
    hit_(cue(11, 'cookie'), chime(), 0.4)
    hit_(cue(11, 'night') - 2, glock(2349, 0.4), 0.2)
    # the machine drowns in copies
    wh(lines[12]['startFrame'] - 8, 0.5, 0.45)
    hit_(cue(12, 'drowns') - 2, hit(), 0.7)
    for k in range(10):
        hit_(cue(12, 'drowns') + k * 4, boing(0.2, 400 + 30 * k, 250), 0.15)
    for k in range(8):
        hit_(cue(12, 'mailbox') + 4 + k * 5, shaker(0.1), 0.25)
    # the court: a hard cut, a deadpan sting, the gavel
    hit_(lines[13]['startFrame'], pizz(147, 0.6), 0.5)
    hit_(cue(13, 'meant'), glock(659.25, 0.4), 0.15)
    wh(lines[14]['startFrame'] - 4, 0.4, 0.35)
    for fr in (cue(14, '3years'), cue(14, '400'), cue(14, '$10000')):
        hit_(fr, pizz(196, 0.3), 0.35)
    hit_(cue(14, 'fine'), hit(), 0.9)                                        # the gavel
    hit_(cue(14, 'fine') + 1, click(), 0.9)
    hit_(cue(14, 'fine') + 4, boing(0.5, 100, 60), 0.3)
    # the classroom
    wh(lines[15]['startFrame'] - 10, 0.5, 0.5)
    for k in range(16):
        add(fx, shaker(0.05), F(cue(15, 'years') + k * 4) + rng.uniform(0, 0.03), 0.4)       # claps
    hit_(cue(15, 'hires'), chime(), 0.35)
    hit_(cue(15, 'professor'), glock(1568, 0.7), 0.3)
    # the TRUST door
    wh(lines[16]['startFrame'] - 10, 0.6, 0.55)
    hit_(cue(16, 'marked'), pizz(110, 0.7), 0.5)
    hit_(cue(16, 'creaks'), boing(1.0, 120, 70), 0.45)                       # the door creaks
    for k in range(20):
        hit_(cue(16, '1000') + k * 3, step(), 0.15)                          # worms patter in
    hit_(cue(16, '1000'), hit(), 0.6)
    hit_(cue(16, 'identical'), pizz(130.8, 0.7), 0.5)
    hit_(cue(16, 'wriggle'), boing(0.6, 250, 120), 0.25)
    hit_(cue(16, 'in'), pizz(98, 1.0), 0.6)
    mix = music * 0.5 + fx
    mix = mix[: int(total * SR)]
    mix /= np.max(np.abs(mix)) + 1e-9
    return mix * 0.9


def move37():
    """AlphaGo's move 37: a calm D-major pluck bed at 104 bpm (a hushed tournament hall), doubt in the corridor, curious
    minor-ish shelves in the simulation, a bright turn at "Because it is not wrong", and a warm ending."""
    cue, lines = cues('move37')
    F = lambda fr: fr / FPS  # noqa: E731
    LS = lambda i: lines[i]['startFrame']  # noqa: E731
    end = lines[-1]['endFrame'] + 24
    total = end / FPS + 0.3
    music = bed(total, 104, ['D', 'Bm', 'G', 'A'], quiet=[(F(cue(7, 'leaves')), F(LS(8)))], bright_from=F(LS(11)),
                sections=[(F(cue(7, 'about')), ['Bm', 'Em', 'Bm', 'A']),          # the corridor: doubt
                          (F(LS(9)), ['D', 'G', 'Bm', 'A']),
                          (F(LS(11)), ['G', 'D', 'A', 'D']),                       # the twist: bright
                          (F(cue(13, 'see')), ['Em', 'A', 'F#m', 'Bm']),          # "You see,": curious
                          (F(LS(14)), ['D', 'A', 'G', 'D']),                       # the driver: jaunty
                          (F(LS(17)), ['G', 'A', 'D', 'D'])])                      # the ending
    fx = np.zeros_like(music)
    hit_ = lambda fr, sig, v: add(fx, sig, F(fr), v)  # noqa: E731
    wh = lambda fr, d=0.35, v=0.4, up=True: add(fx, whoosh(d, up), max(0, F(fr) - 0.1), v)  # noqa: E731
    # L0 hook: the stone clicks onto the board, pens drop, camera flashes
    wh(2, 0.4, 0.35)
    hit_(cue(0, 'stone') + 2, click(), 0.8)
    hit_(cue(0, 'stone') + 3, glock(1318.5, 0.5), 0.3)
    for k in range(3):
        hit_(46 + k * 4 + 14, step(), 0.2)
    hit_(cue(0, 'blunder'), pizz(146.8, 0.5), 0.45)
    hit_(cue(0, 'wins'), chime(), 0.4)
    # L1-L3
    wh(150, 0.5, 0.4, up=False)
    hit_(cue(1, 'lee'), glock(1174.7, 0.6), 0.25)
    hit_(cue(1, 'alphago'), pizz(220, 0.5), 0.4)
    for i in range(8):
        hit_(cue(2, 'then') + i * 3, click(), 0.28)                           # portraits flip
    hit_(cue(2, 'winning'), chime(), 0.3)
    for i in range(6):
        hit_(cue(3, 'cameras') + i * 5, click(), 0.2)                         # camera shutters and swivels
    wh(cue(3, 'cameras') - 2, 0.4, 0.3)
    # L4 Move 37
    hit_(cue(4, 'move'), glock(1568, 0.7), 0.3)
    wh(cue(4, 'drops') - 2, 0.35, 0.35, up=False)
    hit_(cue(4, 'stone') - 2, click(), 0.85)
    hit_(cue(4, 'fifth'), pizz(196, 0.5), 0.35)
    # L5-L6 mockery
    hit_(cue(5, 'wince'), boing(0.5, 220, 140), 0.3)
    hit_(cue(5, 'typo'), click(), 0.4)
    hit_(cue(5, 'sneezed'), boing(0.4, 600, 200), 0.35)
    hit_(cue(5, 'keyboard'), thud(), 0.5)
    hit_(cue(6, 'beginner'), boing(0.5, 300, 520), 0.4)
    for i in range(4):
        hit_(cue(6, 'very') + i * 6, blip(), 0.14)
    # L7-L9 the walk out, the empty chair, the return
    for fr in range(cue(7, 'leaves'), cue(7, 'about'), 7):
        hit_(fr, step(), 0.26)
    wh(cue(7, 'about') - 6, 0.5, 0.5)
    for i in range(8):
        hit_(cue(8, 'clock') + i * 6, click(), 0.2)                           # the clock ticks
    wh(LS(8) - 4, 0.5, 0.4, up=False)
    for fr in range(LS(9), cue(9, 'sits'), 7):
        hit_(fr, step(), 0.24)
    hit_(cue(9, 'sits'), thud(), 0.3)
    hit_(cue(9, 'cat'), pizz(130.8, 0.8), 0.3)
    # L10-L11 the doubt, then the reveal
    hit_(cue(10, 'wait'), pizz(110, 0.5), 0.5)
    hit_(cue(11, 'because'), chime(), 0.45)
    for k in range(7):
        hit_(cue(11, 'ties') - 6 + k * 4, glock([659.25, 783.99, 987.77, 880.0][k % 4], 0.5), 0.14)
    hit_(cue(11, 'wins'), glock(1174.7, 0.8), 0.3)
    # L12 the odds
    wh(LS(12) - 4, 0.4, 0.5)
    hit_(cue(12, 'rated'), glock(1568, 0.6), 0.3)
    hit_(cue(12, '1') - 2, register(), 0.4)
    # L13 the dive and the simulations
    add(fx, whoosh(0.8, up=False), F(cue(13, 'see')) - 0.5, 0.8)
    hit_(cue(13, 'see') + 4, chime(), 0.5)
    for k in range(22):
        fr = cue(13, 'learned') + k * 7
        hit_(fr, glock([523.25, 659.25, 783.99, 987.77][k % 4], 0.35), 0.1)
    for k in range(8):
        hit_(cue(13, 'simulating') + k * 4, blip(), 0.1)
    hit_(cue(13, 'favoring'), glock(1760, 0.7), 0.3)
    # L14-L15 the driver
    wh(LS(14) - 6, 0.55, 0.55)
    hit_(cue(14, 'skips'), boing(0.5, 200, 340), 0.3)
    wh(cue(14, 'testing'), 0.5, 0.35)
    hit_(cue(14, 'street'), glock(1318.5, 0.5), 0.25)
    for k in range(5):
        hit_(cue(15, 'habit') + k * 9, boing(0.25, 330, 300), 0.22)           # honks
    hit_(cue(15, 'wins'), register(), 0.45)
    hit_(cue(15, 'wins') + 3, chime(), 0.4)
    # L16 the series, the slap
    wh(LS(16) - 6, 0.5, 0.5)
    for k in range(5):
        hit_(cue(16, 'loses') + k * 6, click(), 0.3)
    hit_(cue(16, 'surprises') + 1, hit(), 0.85)
    hit_(cue(16, 'surprises') + 3, boing(0.5, 220, 120), 0.3)
    # L17 the ending
    hit_(LS(17), glock(1568, 0.8), 0.3)
    wh(cue(17, 'bends') - 8, 0.8, 0.5, up=False)
    hit_(cue(17, 'bends'), boing(1.0, 140, 70), 0.5)
    hit_(cue(17, 'around') + 4, chime(), 0.45)
    mix = music * 0.5 + fx
    mix = mix[: int(total * SR)]
    mix /= np.max(np.abs(mix)) + 1e-9
    return mix * 0.9


def ringingclone():
    """Mitnick, the cell phone that never stopped chirping, and Shimomura's antenna: a light D-major bed that
    turns minor on the needle and brightens when he is caught; hits cued from the word timings."""
    cue, lines = cues('ringingclone')
    F = lambda fr: fr / FPS  # noqa: E731
    end = lines[-1]['endFrame'] + 20
    total = end / FPS + 0.3
    ch = lambda i: F(lines[i]['startFrame'])  # noqa: E731
    music = bed(total, 118, ['D', 'Bm', 'G', 'A'], quiet=[(F(cue(15, 'knocks') + 4), F(cue(15, 'inside')))],
                bright_from=F(cue(16, 'man')),
                sections=[(ch(9), ['Bm', 'G', 'D', 'A']),                       # the phone chirps all night: wry
                          (ch(14), ['Bm', 'F#m', 'G', 'A']),                    # the needle swings: minor tension
                          (F(cue(16, 'man')), ['D', 'A', 'Bm', 'G']),           # caught: bright
                          (ch(19), ['G', 'A', 'D', 'Bm'])])                     # the antenna: curious
    fx = np.zeros_like(music)
    hit_ = lambda fr, sig, v: add(fx, sig, F(fr), v)  # noqa: E731
    wh = lambda fr, d=0.4, v=0.4, up=True: add(fx, whoosh(d, up), F(fr) - 0.1, v)  # noqa: E731
    # hook: the phone chirps (short toots), the light dots stream out of the window
    for fr in (3, 21, 39, 57, 75, 93, 111):
        hit_(fr, blip(1200, 1800, 0.1), 0.3)
    hit_(cue(0, 'rule'), glock(1568, 0.5), 0.25)
    hit_(cue(0, 'never'), pizz(293.7, 0.4), 0.4)
    wh(cue(0, 'his') - 6, 0.35)
    wh(cue(0, 'night') - 6, 0.45)
    for k in range(3):
        hit_(cue(0, 'asleep') + k * 20, boing(0.4, 160, 110), 0.18)               # snores
    # the FBI walks past
    wh(140, 0.4, 0.5)
    hit_(cue(1, 'mitnick'), glock(1318.5, 0.5), 0.3)
    for fr in range(150, 205, 9):
        hit_(fr, step(), 0.25)
    hit_(cue(1, 'over') - 2, pizz(196, 0.4), 0.4)
    hit_(226, boing(0.5, 300, 180), 0.25)
    # he clones phones
    wh(238, 0.4, 0.5)
    for k in range(8):
        hit_(cue(2, 'clones') + k * 14, click(), 0.45)
        hit_(cue(2, 'clones') + k * 14 + 3, glock(1046.5 * (1 + 0.06 * k), 0.4), 0.14)
    hit_(cue(2, 'nobody'), pizz(220, 0.5), 0.4)
    # the lab
    wh(388, 0.6, 0.6)
    hit_(cue(3, 'christmas'), glock(2093, 0.8), 0.3)
    hit_(cue(3, 'breaks') - 2, siren(), 0.12)
    for k in range(7):
        hit_(cue(3, 'breaks') + k * 8, blip(700 + 80 * k, 1500, 0.1), 0.2)
    hit_(cue(3, 'san'), chime(), 0.35)
    for k in range(5):                                                             # the voicemail giggles
        hit_(cue(4, 'giggles') + k * 11, blip(900 + 60 * (k % 2), 1300, 0.08), 0.28)
    hit_(cue(4, 'technique'), pizz(329.6, 0.5), 0.4)
    hit_(cue(5, 'expert'), pizz(196, 0.5), 0.35)
    hit_(cue(5, 'laugh') + 6, pizz(146.8, 0.5), 0.35)
    wh(cue(5, 'flies') - 6, 1.2, 0.55)                                              # the plane
    hit_(cue(5, 'bag'), click(), 0.5)
    for fr in range(cue(5, 'radio'), cue(5, 'gear') + 14, 8):
        hit_(fr, step(), 0.22)
    # the map
    hit_(cue(6, 'raleigh') + 6, thud(110), 0.7)
    hit_(cue(6, 'raleigh') + 8, glock(1568, 0.6), 0.3)
    hit_(cue(6, 'north') - 1, boing(0.4, 260, 170), 0.2)
    wh(cue(6, 'but') - 4, 0.4, 0.4)
    # the cell call: signal over the city
    wh(cue(7, 'cell') - 8, 0.5, 0.5, False)
    hit_(cue(7, 'signal'), chime(), 0.3)
    for k in range(6):
        hit_(cue(7, 'floating') + k * 9, blip(500, 1100, 0.2), 0.16)
    hit_(cue(7, 'city'), boing(0.4, 240, 160), 0.2)                                # tech shrugs
    wh(cue(8, 'then') - 4, 0.4, 0.45)
    hit_(cue(8, 'tower'), glock(1318.5, 0.7), 0.3)
    hit_(cue(8, 'covers'), chime(), 0.35)
    hit_(cue(8, 'apartments'), siren(), 0.1)
    # the printout, the snore
    wh(1121, 0.5, 0.55)
    for k in range(6):
        hit_(cue(9, 'chirping') + k * 11, ratchet(4, 0.04), 0.2)
    hit_(cue(9, 'never'), pizz(220, 0.5), 0.4)
    # the van
    wh(1226, 0.6, 0.5)
    for fr in range(1238, 1340, 14):
        hit_(fr, thud(70), 0.25)
    hit_(cue(10, 'antenna'), glock(1568, 0.6), 0.25)
    # the dial goes quiet, then the beeps
    wh(1344, 0.4, 0.4)
    hit_(cue(11, 'nobody'), pizz(196, 0.5), 0.35)
    hit_(cue(11, 'silent'), boing(0.5, 200, 120), 0.3)
    hit_(cue(12, 'wait'), glock(1760, 0.5), 0.25)
    t = cue(13, 'block') + 6
    while t < cue(14, 'then') - 6:
        hit_(t, blip(1500, 1700, 0.07), 0.3)
        t += max(5, int(26 - 21 * (t - cue(13, 'block')) / (cue(14, 'then') - cue(13, 'block'))))
    # the needle swings, the knock
    hit_(cue(14, 'needle'), boing(0.6, 200, 420), 0.4)
    wh(cue(14, 'toward') - 4, 0.5, 0.5)
    hit_(cue(14, 'apartment'), glock(1568, 0.6), 0.3)
    for k in range(3):
        hit_(cue(15, 'knocks') + [0, 8, 16][k], thud(140), 0.7)
    hit_(cue(15, 'knocks') + 22, boing(0.5, 150, 320), 0.3)                         # door swings
    hit_(cue(15, 'knocks') + 24, thud(100), 0.4)                                    # pizza drops
    wh(cue(15, 'inside') - 6, 0.4, 0.5)
    hit_(cue(16, 'man'), glock(1046.5, 0.8), 0.3)
    hit_(cue(16, 'caught'), pizz(261.6, 0.6), 0.45)
    hit_(cue(16, 'hide') + 2, boing(0.8, 240, 90), 0.4)
    # You see,
    hit_(cue(17, 'you') + 4, chime(), 0.55)
    wh(2060, 0.8, 0.7, False)
    for k in range(10):
        hit_(2078 + k * 5, blip(900, 1700, 0.12), 0.18)
    hit_(cue(17, 'never'), glock(1318.5, 0.6), 0.25)
    # the pool
    wh(2133, 0.5, 0.55)
    hit_(cue(18, 'shouts'), blip(900, 1900, 0.2), 0.45)
    hit_(cue(18, 'id'), glock(1760, 0.5), 0.3)
    hit_(cue(18, 'tower') - 2, chime(), 0.3)
    hit_(cue(18, 'marco') - 2, whistle(0.3, 1900), 0.18)
    hit_(cue(18, 'marco') + 2, boing(0.4, 300, 600), 0.3)
    for k in range(5):
        hit_(cue(18, 'pool') + k * 6, shaker(), 0.2)                                # splashes
    t = cue(19, 'turn')
    while t < cue(19, 'step') + 8:
        hit_(t, blip(1100, 1500, 0.07), 0.28)
        t += max(5, int(22 - 17 * (t - cue(19, 'turn')) / (cue(19, 'step') - cue(19, 'turn'))))
    # the name peels, the signal runs home, the end
    wh(2398, 0.45, 0.5)
    hit_(cue(20, 'name'), boing(0.4, 500, 250), 0.3)
    wh(cue(20, 'where') - 6, 0.7, 0.5, False)
    hit_(cue(20, 'started'), chime(), 0.4)
    for k in range(8):
        hit_(cue(21, 'on') + k * 12, blip(1300, 1700, 0.09), 0.22)
    hit_(cue(21, 'shouting'), glock(1568, 0.8), 0.3)
    hit_(cue(21, 'dark'), pizz(146.8, 0.9), 0.4)
    mix = music * 0.5 + fx
    mix = mix[: int(total * SR)]
    mix /= np.max(np.abs(mix)) + 1e-9
    return mix * 0.9


def oldradar():
    """Old radar vs the stealth jet: a light, sly D-major pluck bed at 104 bpm (radar-ping blips), turning minor-dark at
    "Wait", bright on the shoot-down, wobbly on the analogy; whooshes, pings, rocket roars and a crash from the word timings."""
    cue, lines = cues('oldradar')
    F = lambda fr: fr / FPS  # noqa: E731
    end = lines[-1]['endFrame'] + 30
    total = end / FPS + 0.3
    music = bed(total, 104, ['D', 'Bm', 'G', 'A'], quiet=[(F(cue(14, 'treble')), F(cue(14, 'thump')))],
                bright_from=F(lines[11]['startFrame']),
                sections=[(F(lines[2]['startFrame']), ['G', 'D', 'Em', 'A']),               # the yard: sunny, a bit pompous
                          (F(lines[4]['startFrame']), ['Bm', 'G', 'Bm', 'A']),               # calm, watching
                          (F(lines[7]['startFrame']), ['Em', 'Bm', 'Em', 'A']),              # the blip: minor
                          (F(lines[10]['startFrame']), ['D', 'A', 'Bm', 'G']),               # the shoot-down: bright
                          (F(lines[13]['startFrame']), ['F#m', 'D', 'A', 'E7']),             # you see: curious
                          (F(lines[15]['startFrame']), ['G', 'A', 'D', 'Bm'])])              # the road
    fx = np.zeros_like(music)
    hit_ = lambda fr, sig, v: add(fx, sig, F(fr), v)  # noqa: E731
    sweep = lambda fr, d=0.4, v=0.45, up=True: add(fx, whoosh(d, up), F(fr) - 0.1, v)  # noqa: E731
    ping = lambda fr, f0=1760, v=0.2: hit_(fr, glock(f0, 0.7), v)  # noqa: E731
    # hook: the jet's hum, the dish turning, the road
    hit_(2, glock(1396.9, 0.5), 0.22)
    sweep(cue(0, 'never') - 8, 0.4, 0.45)
    for k in range(5):
        hit_(cue(0, 'never') + k * 9, click(), 0.35)                       # the dish turns: ratchet
    ping(cue(0, 'same'), 1568, 0.25)
    sweep(cue(0, 'same') - 6, 0.45, 0.4)
    ping(cue(0, 'twice'), 1046.5, 0.3)
    sweep(cue(1, 'night') - 5, 0.4, 0.4)
    for k in range(4):
        hit_(cue(1, 'after') + k * 12, pizz(587.3, 0.2), 0.3)              # the jet loops: soft plucks
    hit_(cue(1, 'flew') - 5, click(), 0.5)                                  # Dani marks the map
    # yard
    sweep(lines[2]['startFrame'] - 12, 0.5, 0.8, up=False)                  # tarp wipe
    hit_(cue(2, 'colonel'), glock(1174.7, 0.5), 0.25)
    sweep(cue(2, 'missile') - 5, 0.5, 0.5)
    for k in range(6):
        hit_(cue(2, 'built') + k * 7, step(), 0.25)                         # polishing scrapes
    hit_(cue(2, '1960s'), pizz(293.7, 0.5), 0.5)
    hit_(cue(3, 'nice') - 2, boing(0.45, 260, 150), 0.35)
    hit_(cue(3, 'museum'), hit(), 0.55)                                     # slap the dish
    hit_(cue(3, 'museum') + 3, glock(784, 0.4), 0.25)
    for k in range(6):
        hit_(cue(3, 'laughs') + k * 5, boing(0.2, 420, 300), 0.22)          # laughter squeaks
    hit_(cue(3, 'horse'), pizz(196, 0.5), 0.5)
    hit_(cue(4, 'dani') + 4, click(), 0.4)                                  # the notebook
    for k in range(8):
        hit_(cue(4, 'calm') + k * 6, shaker(0.05), 0.25)
    hit_(cue(4, 'he') + 6, step(), 0.3)                                     # visitor strolls off
    sweep(lines[5]['startFrame'] - 12, 0.5, 0.8)                            # map-sheet wipe
    for k in range(7):
        hit_(cue(5, 'nights') - 18 + k * 8, click(), 0.4)                   # pins pile up
    ping(cue(5, 'corridor'), 1318.5, 0.25)
    ping(cue(5, 'hour'), 1760, 0.3)
    sweep(cue(6, 'between') - 6, 0.5, 0.5)
    for fr in range(cue(6, 'drags'), cue(6, 'field') + 6, 7):
        hit_(fr, step(), 0.3)                                               # soldiers drag the battery
    hit_(cue(6, 'new'), glock(1046.5, 0.5), 0.25)
    sweep(cue(7, 'then') - 4, 0.4, 0.4)
    for k in range(5):
        hit_(cue(7, 'blip') + k * 14, glock(2349.3, 0.5), 0.14 + 0.02 * k)  # the blip pings
    hit_(cue(7, 'old'), pizz(329.6, 0.5), 0.5)
    sweep(cue(8, 'everyone') - 6, 0.3, 0.7)                                 # the poster whip
    hit_(cue(8, 'everyone'), glock(1568, 0.5), 0.3)
    hit_(cue(8, 'see'), pizz(155.6, 0.6), 0.55)
    hit_(cue(9, 'wait') + 2, boing(0.5, 330, 180), 0.32)
    hit_(cue(9, 'shoot'), click(), 0.4)
    hit_(cue(9, 'ghost'), glock(1244.5, 0.8), 0.22)
    sweep(cue(10, 'crew') - 5, 0.4, 0.5)
    for k in range(8):
        hit_(cue(10, 'flicks') + k * 3, click(), 0.4)                       # the switches
    hit_(cue(10, 'targeting'), whistle(0.9, 880), 0.14)                     # the targeting radar whines
    hit_(cue(10, 'seconds'), ratchet(), 0.4)
    hit_(cue(10, 'then') - 2, hit(), 0.9)                                   # the big switch
    sweep(cue(10, 'fire') - 6, 0.5, 0.8)
    hit_(cue(11, '2') - 2, hit(), 0.7)
    add(fx, whoosh(1.0, True), F(cue(11, '2')), 0.65)                       # rockets climb
    add(fx, whoosh(0.9, True), F(cue(11, '2') + 4), 0.5)
    hit_(cue(11, '1'), hit(), 1.0)                                          # the shoot-down
    hit_(cue(11, '1') + 2, chime(), 0.3)
    hit_(cue(11, 'jet'), boing(0.6, 200, 100), 0.4)
    hit_(cue(12, 'pilot'), boing(0.4, 220, 330), 0.3)
    hit_(cue(12, 'ejects'), whoosh(0.4, True), 0.5)
    hit_(cue(12, 'ejects') + 6, hit(), 0.3)                                 # the chute opens: foomp
    for k in range(5):
        hit_(cue(12, 'dark') + k * 12, glock([1046.5, 880, 784, 659.3, 587.3][k], 0.6), 0.14)   # soft descent
    sweep(cue(13, 'you') - 6, 0.5, 0.6, up=False)                           # x-ray dive
    hit_(cue(13, 'you'), chime(), 0.35)
    for k in range(7):
        hit_(cue(13, 'bounce') - 8 + k * 6, glock(2637 - 120 * k, 0.3), 0.14)   # waves ricochet
    sweep(lines[14]['startFrame'] - 12, 0.5, 0.8)                           # crate wipe
    for k in range(10):
        hit_(cue(14, 'bass') + k * 10, bass(55 + 6 * (k % 3), 0.5), 0.9)    # the bass thump
        hit_(cue(14, 'bass') + k * 10, hit(), 0.18)
    for k in range(4):
        hit_(cue(14, 'treble') + k * 5, glock(3136, 0.15), 0.1)             # the treble tinkles and stops
    hit_(cue(14, 'thump'), hit(), 0.8)
    sweep(lines[15]['startFrame'] - 12, 0.5, 0.8)                           # rug wipe
    for k in range(4):
        hit_(cue(15, 'repeated') + k * 6, pizz(587.3 * (1 + 0.1 * k), 0.3), 0.3)
    hit_(cue(15, 'crew'), glock(1318.5, 0.5), 0.2)
    sweep(cue(15, 'exactly') - 6, 0.7, 0.55)                                # the dish swings
    ping(cue(15, 'exactly'), 1568, 0.3)
    ping(cue(15, 'listen'), 1046.5, 0.3)
    add(fx, whoosh(1.0, False), F(cue(16, 'invisible')), 0.7)               # the jet falls
    hit_(cue(16, 'drops'), boing(0.8, 300, 90), 0.4)
    add(fx, whoosh(1.4, False), F(cue(16, 'night')), 0.6)
    hit_(cue(16, 'road'), hit(), 1.0)                                       # crash
    hit_(cue(16, 'road') + 1, chime(), 0.2)
    hit_(cue(16, 'road') + 18, glock(523.3, 1.0), 0.2)                      # the dry last ping
    mix = music * 0.5 + fx
    mix = mix[: int(total * SR)]
    mix /= np.max(np.abs(mix)) + 1e-9
    return mix * 0.9


def venonapile():
    """Venona: a light 104 bpm ukulele-ish pluck bed in G (sparse), a curious turn on "You see,", minor for the 1942 printing run,
    then a bright D-major lift for Gardner's breakthrough. SFX: press thumps, typewriter ticks, laughs-as-boings, pencil scratches,
    page whooshes, the key pop, door creaks, the coins, and the last dry ping."""
    cue, lines = cues('venonapile')
    F = lambda fr: fr / FPS  # noqa: E731
    end = lines[-1]['endFrame'] + 26
    total = end / FPS + 0.3
    you, twist, gard = F(lines[11]['startFrame']), F(lines[15]['startFrame']), F(lines[18]['startFrame'])
    music = bed(total, 104, ['G', 'Em', 'C', 'D'], quiet=[(F(cue(10, 'wait')), F(cue(11, 'you')))], bright_from=gard,
                sections=[(you, ['C', 'Am', 'G', 'D']),                     # "You see,": curious
                          (twist, ['Am', 'F', 'Dm', 'E7']),                  # the printing run: minor
                          (gard, ['D', 'Bm', 'G', 'A'])])                    # Gardner: bright
    fx = np.zeros_like(music)
    hit_ = lambda fr, sig, v: add(fx, sig, F(fr), v)  # noqa: E731
    # hook: the press thumps, two pages slap out
    for k in range(0, 136, 15):
        hit_(k, step(), 0.35)
    hit_(cue(0, 'then') - 3, whoosh(0.35), 0.4)
    hit_(cue(0, 'printed'), click(), 0.6)
    hit_(cue(0, 'same'), pizz(392, 0.3), 0.4)
    hit_(cue(0, 'twice'), hit(), 0.6)
    hit_(cue(0, 'twice') + 2, chime(), 0.25)
    # Arlington Hall: typewriters, a stamp, a fall of pencil
    for k in range(cue(1, 'arlington'), cue(2, 'every'), 6):
        hit_(k, click(), 0.12 + 0.05 * (k % 3))
    hit_(cue(1, '1943'), glock(1318.5, 0.6), 0.25)
    add(fx, whoosh(0.5, False), F(cue(1, 'arlington') + 4) - 0.1, 0.4)
    hit_(cue(1, 'codebreakers'), pizz(294, 0.3), 0.35)
    hit_(cue(2, 'wall'), pizz(330, 0.3), 0.3)
    hit_(cue(2, 'read'), click(), 0.8)                                       # the pencil lands
    hit_(cue(2, 'read') + 6, pizz(440, 0.3), 0.25)
    # the mockery: boings for the laugh, a pipe puff
    hit_(cue(3, 'that'), boing(0.4, 260, 140), 0.35)
    hit_(cue(3, 'laughs'), boing(0.4, 300, 170), 0.3)
    add(fx, whoosh(0.4), F(cue(3, 'boil') - 5) - 0.1, 0.4)
    hit_(cue(4, 'shrugs'), pizz(196, 0.5), 0.45)
    hit_(cue(4, 'means'), step(), 0.5)
    hit_(cue(4, 'go'), hit(), 0.4)
    # the codebreaker lays two cables, the weeks spin by, the stack grows
    hit_(cue(5, 'lays'), step(), 0.6)
    hit_(cue(5, 'side'), step(), 0.6)
    add(fx, whoosh(0.9), F(cue(6, 'weeks') - 2) - 0.1, 0.5)
    for k in range(6):
        hit_(cue(6, 'weeks') + k * 5, click(), 0.25)                           # the clock ticks fast
    hit_(cue(6, 'keeps'), hit(), 0.5)                                         # the bundle thumps
    hit_(cue(6, 'growing'), glock(587, 0.6), 0.2)
    hit_(cue(7, 'jokes'), boing(0.4, 240, 120), 0.3)
    for k in range(5):                                                         # cables slide
        hit_(cue(7, 'she') + k * 6, step(), 0.3)
    hit_(cue(8, 'circles'), whistle(0.12, 1400), 0.12)                          # pencil scratch
    for k in range(3):
        hit_(cue(8, 'group') + k * 3, step(), 0.2)
    hit_(cue(8, 'group') + 2, glock(1568, 0.5), 0.3)
    hit_(cue(8, 'appears') + 4, glock(1760, 0.5), 0.3)
    hit_(cue(9, 'another'), glock(1568, 0.5), 0.3)
    hit_(cue(9, 'then', 1), glock(1760, 0.5), 0.3)
    hit_(cue(9, 'then', 2), glock(1976, 0.5), 0.3)
    hit_(cue(9, 'column'), chime(), 0.5)
    add(fx, whoosh(0.35), F(cue(9, 'another') - 5) - 0.1, 0.45)
    hit_(cue(10, 'wait'), pizz(247, 0.5), 0.45)                                # a record-scratch-ish drop
    hit_(cue(10, 'repeating'), boing(0.5, 300, 90), 0.35)
    # "You see,": the dive, the red ring (a bright pluck), the page tears
    add(fx, whoosh(0.8, False), F(cue(11, 'you') - 14), 0.8)
    hit_(cue(11, 'you') + 1, chime(), 0.5)
    hit_(cue(11, 'random'), glock(880, 0.5), 0.2)
    hit_(cue(11, 'one'), click(), 0.5)
    hit_(cue(11, 'page'), whoosh(0.3), 0.45)                                   # the page tears off
    hit_(cue(12, 'use'), whoosh(0.35), 0.4)
    hit_(cue(12, 'once'), click(), 0.7)                                        # padlock
    hit_(cue(12, 'nobody'), pizz(196, 0.4), 0.4)
    hit_(cue(12, 'crack'), hit(), 0.5)
    hit_(cue(13, 'subtracting'), whoosh(0.5), 0.45)
    for k in range(4):
        hit_(cue(13, 'subtracting') + 8 + k * 5, step(), 0.25)
    hit_(cue(13, 'cancels'), boing(0.6, 400, 120), 0.4)                         # pop
    hit_(cue(13, 'cancels') + 2, chime(), 0.4)
    # the doors: key turns, two creaks
    add(fx, whoosh(0.5), F(cue(14, 'like') - 4) - 0.1, 0.5)
    hit_(cue(14, 'doors'), click(), 0.8)
    hit_(cue(14, 'doors') + 3, boing(0.5, 130, 160), 0.3)
    hit_(cue(14, 'one'), click(), 0.8)
    hit_(cue(14, 'one') + 3, boing(0.5, 140, 170), 0.3)
    hit_(cue(14, 'key'), glock(1568, 0.8), 0.3)
    # the printing run: press rhythm, coins, spies tumble
    for k in range(cue(15, 'in'), cue(15, 'pages'), 9):
        hit_(k, step(), 0.4)
    hit_(cue(15, 'in'), hit(), 0.5)
    hit_(cue(15, 'duplicated'), click(), 0.7)
    hit_(cue(15, 'pad'), pizz(220, 0.4), 0.4)
    for k in range(10):
        add(fx, coin(2300 + rng.uniform(-400, 500)), F(cue(16, 'saved') - 6 + k * 2.4 + 16) + rng.uniform(0, 0.02), 0.16)
    hit_(cue(16, 'rubles'), register(), 0.3)
    for k in range(4):
        hit_(cue(16, 'lost') + k * 7, boing(0.3, 400 - k * 60, 120), 0.22)
    hit_(cue(16, 'spies'), pizz(147, 0.5), 0.45)
    # the twist: the circle glows
    add(fx, whoosh(0.5), F(lines[17]['startFrame'] - 8), 0.7)
    hit_(cue(17, 'tiny'), glock(1568, 0.6), 0.25)
    hit_(cue(17, 'cracks'), chime(), 0.5)
    hit_(cue(17, 'network'), glock(1976, 0.6), 0.25)
    # Gardner: pencil, page turns, the first message
    add(fx, whoosh(0.5), F(lines[18]['startFrame'] - 8), 0.7)
    for k in range(8):
        hit_(cue(18, 'rebuilds') + k * 9, whistle(0.1, 1200 + 90 * k), 0.08)
    hit_(cue(18, 'codebook'), glock(1046, 0.6), 0.2)
    hit_(cue(19, 'reads'), whoosh(0.3), 0.4)
    hit_(cue(19, 'first'), chime(), 0.5)
    hit_(cue(20, 'names'), glock(1568, 0.5), 0.25)
    hit_(cue(20, 'fill'), glock(1760, 0.5), 0.25)
    hit_(cue(20, 'spies'), hit(), 0.7)                                        # Gardner freezes
    hit_(cue(20, 'manhattan'), pizz(185, 0.5), 0.45)
    for k in range(6):                                                         # stacks rise
        hit_(cue(21, 'over') + k * 5, glock(523 * 2 ** (k / 6), 0.4), 0.15)
    add(fx, whoosh(0.8), F(cue(21, '3000') - 4) - 0.1, 0.5)
    hit_(cue(22, 'pointing'), whoosh(0.3), 0.4)
    hit_(cue(22, 'fuchs'), pizz(165, 0.5), 0.5)
    hit_(cue(23, 'secrets'), step(), 0.5)
    hit_(cue(23, 'moscow'), hit(), 0.6)
    add(fx, whoosh(0.5), F(lines[24]['startFrame'] - 8), 0.7)
    for k in range(6):
        hit_(cue(24, 'confesses') + k * 6, whistle(0.1, 1000 + 100 * k), 0.07)  # the pen
    hit_(cue(24, '1950'), hit(), 0.8)
    hit_(cue(25, 'moscow'), whoosh(0.4), 0.4)
    hit_(cue(25, 'twice'), glock(1568, 0.7), 0.25)
    hit_(cue(25, 'red'), glock(523.3, 1.0), 0.2)                              # the dry last ping
    mix = music * 0.5 + fx
    mix = mix[: int(total * SR)]
    mix /= np.max(np.abs(mix)) + 1e-9
    return mix * 0.9


def lonelynums():
    """Mohan and the scratch tickets: a light G-major pluck bed at 124 bpm (sleuthy minor turns at the desk, a bright switch at
    the twist, a curious bar for "You see,", and a full major ending). SFX from the word timings with cues('lonelynums')."""
    cue, lines = cues('lonelynums')
    F = lambda fr: fr / FPS  # noqa: E731
    end = lines[-1]['endFrame'] + 26
    total = end / FPS + 0.3
    music = bed(total, 124, ['G', 'Em', 'C', 'D'], bright_from=F(cue(16, 'scratches') - 20),
                sections=[(F(lines[4]['startFrame'] - 8), ['Em', 'Am', 'Em', 'Bm']),                 # the desk: quiet detective
                          (F(lines[8]['startFrame']), ['C', 'G', 'Am', 'F']),                         # the twist: bright
                          (F(lines[12]['startFrame']), ['Am', 'F', 'C', 'G']),                        # "You see,": curious
                          (F(lines[16]['startFrame'] - 12), ['G', 'D', 'Em', 'C'])])                  # the ending: home in G
    fx = np.zeros_like(music)
    hit_ = lambda fr, sig, v: add(fx, sig, F(fr), v)  # noqa: E731
    wh = lambda fr, d, v, up=True: add(fx, whoosh(d, up), max(0.0, F(fr) - 0.1), v)  # noqa: E731
    # hook: the rack, the banner, the ticket to the lamp, the eye roll
    hit_(2, glock(1318.5, 0.5), 0.16)
    wh(cue(0, 'scratch') - 4, 0.35, 0.4)
    hit_(cue(0, 'pure'), glock(1568, 0.6), 0.22)
    wh(cue(0, 'one') - 3, 0.35, 0.35)
    hit_(cue(0, 'read'), chime(), 0.3)
    hit_(cue(0, 'scratching') + 2, boing(0.4, 220, 140), 0.25)               # the clerk's eye roll
    # the gift
    wh(lines[1]['startFrame'] - 2, 0.3, 0.35, False)
    hit_(cue(1, 'tic'), glock(1046.5, 0.5), 0.25)
    hit_(cue(1, 'ticket') + 1, pizz(262, 0.3), 0.4)                           # he picks it up
    hit_(cue(1, 'geological'), glock(1568, 0.4), 0.15)
    hit_(cue(1, 'studies'), click(), 0.5)
    # the mockery
    wh(lines[2]['startFrame'] - 2, 0.4, 0.4)
    for k in range(5):
        hit_(cue(2, "it's") + k * 5, boing(0.12, 380 + 40 * k, 300), 0.1)     # his laugh
    hit_(cue(2, 'just'), pizz(196, 0.4), 0.5)
    hit_(cue(3, 'pencil'), click(), 0.5)
    hit_(cue(3, 'pencil') + 6, glock(784, 0.4), 0.18)                         # the pencil comes out
    # the desk
    wh(lines[4]['startFrame'] - 8, 0.5, 0.6)
    for k in range(5):
        hit_(cue(4, 'keeps') + k * 9, click(), 0.22)                          # pencil scratches
    hit_(cue(5, 'crime'), glock(1046.5, 0.5), 0.2)
    for k in range(14):
        hit_(lines[5]['startFrame'] + k * 5, pizz(392 + 33 * (k % 5), 0.12), 0.18)   # pins pop onto the board
    wh(lines[5]['startFrame'] - 2, 0.4, 0.3, False)
    for fr, k in [(cue(6, 'spots') - 1, 0), (cue(6, 'some') + 4, 1), (cue(6, 'once') - 12, 2), (cue(6, 'once') + 8, 3)]:
        hit_(fr, glock([659.25, 783.99, 987.77, 1318.5][k], 0.5), 0.26)       # a loner circled
        hit_(fr + 1, click(), 0.4)
    hit_(cue(7, 'wait'), boing(0.5, 300, 180), 0.35)
    hit_(cue(7, 'hint'), chime(), 0.3)
    wh(lines[8]['startFrame'] - 2, 0.35, 0.5)
    for k in range(6):
        hit_(cue(8, 'marks') - 14 + k * 11, pizz(330 + 20 * k, 0.15), 0.3)    # X after X
    # the scratch
    wh(lines[9]['startFrame'] - 10, 0.5, 0.6, False)
    for k in range(6):
        add(fx, lowpass(rng.standard_normal(int(0.12 * SR)), 5) * np.exp(-secs(0.12) / 0.05) * 2.0, F(cue(9, 'scratches') + k * 7), 0.22)   # coins scrape
        hit_(cue(9, 'scratches') + k * 7 + 8, coin(2100 + 160 * k), 0.14)
    hit_(cue(9, 'nearly'), boing(0.5, 260, 120), 0.4)                         # the cap falls
    hit_(cue(9, 'nearly') + 8, step(), 0.4)
    hit_(cue(9, 'pay'), register(), 0.4)
    for k in range(16):
        hit_(cue(10, 'could') + k * 3, coin(2400 + (k % 4) * 180), 0.1)       # a thousand tickets
    wh(cue(10, 'picks') - 14, 0.45, 0.6)
    hit_(cue(10, 'picks'), ratchet(), 0.4)                                    # the phone
    hit_(cue(10, 'instead') - 6, hit(), 0.5)                                  # the clipboard drops
    wh(lines[11]['startFrame'] - 2, 0.3, 0.35)
    hit_(cue(11, 'pulls'), click(), 0.6)
    hit_(cue(11, 'game') - 6, whoosh(0.3, False), 0.35)
    hit_(cue(11, 'replaces'), glock(1568, 0.6), 0.3)
    # "You see,": the dive, the one ring, the loners ping
    wh(lines[12]['startFrame'] - 8, 0.6, 0.8, False)
    hit_(cue(12, 'you') + 4, chime(), 0.4)
    for k in range(4):
        hit_(cue(12, 'show') + k * 5, glock([523.25, 659.25, 783.99, 987.77][k], 0.5), 0.24)
    wh(lines[13]['startFrame'] - 6, 0.5, 0.6)
    hit_(cue(13, 'kid'), glock(1318.5, 0.7), 0.25)
    hit_(cue(13, 'twin'), pizz(262, 0.5), 0.4)
    wh(lines[14]['startFrame'] - 8, 0.45, 0.55)
    for k in range(3):
        hit_(cue(14, 'three') + k * 9, glock([783.99, 987.77, 1318.5][k], 0.5), 0.28)
    hit_(cue(14, 'row'), chime(), 0.35)
    hit_(cue(14, 'losing') + 4, pizz(147, 0.5), 0.45)
    hit_(cue(15, 'coating'), whoosh(0.4), 0.3)
    hit_(cue(15, 'pattern'), chime(), 0.35)
    # the ending: the scrape, three in a row, the biggest hit
    wh(lines[16]['startFrame'] - 10, 0.5, 0.7, False)
    for k in range(4):
        add(fx, lowpass(rng.standard_normal(int(0.12 * SR)), 5) * np.exp(-secs(0.12) / 0.05) * 2.0, F(cue(16, 'scratches') + 2 + k * 9), 0.22)
    win = cue(16, '3')
    hit_(win, chime(), 0.6)
    hit_(win + 1, hit(), 0.9)
    hit_(win + 6, glock(1568, 0.8), 0.3)
    hit_(win + 10, boing(0.7, 220, 100), 0.4)                                 # the skeptic faints
    for k in range(12):
        hit_(win + 4 + k * 3, coin(2200 + (k % 5) * 200), 0.12)               # the confetti coins
    mix = music * 0.5 + fx
    mix = mix[: int(total * SR)]
    mix /= np.max(np.abs(mix)) + 1e-9
    return mix * 0.9


def cillies():
    """Cillies: a light plucked bed (Dm / Am / F / C), a curious turn at 'You see,' a minor twist at the lonely operators,
    a bright finish on the wall of sweethearts. SFX: key clacks, paper slaps, pipe puffs, a padlock click, tea clinks."""
    cue, lines = cues('cillies')
    F = lambda fr: fr / FPS  # noqa: E731
    end = lines[-1]['endFrame'] + 24
    total = end / FPS + 0.3
    you, weak, wallf = F(lines[14]['startFrame']), F(cue(18, 'weak')), F(lines[22]['startFrame'])
    music = bed(total, 108, ['Dm', 'Am', 'F', 'C'], bright_from=wallf,
                sections=[(F(cue(10, 'guess')), ['C', 'G', 'Am', 'F']),         # the twist: the guess works, brighter
                          (you, ['F', 'G', 'Em', 'Am']),                         # "You see,": curious
                          (weak, ['Am', 'Dm', 'E7', 'Am']),                      # the lonely operators: minor
                          (wallf, ['C', 'G', 'Am', 'F'])])                       # the wall: bright
    fx = np.zeros_like(music)
    hit_ = lambda fr, sig, v: add(fx, sig, F(fr), v)  # noqa: E731
    wipes = [lines[k]['startFrame'] for k in (2, 6, 7, 15, 17, 18, 20, 22)]
    for fr in wipes:                                                       # paper-sheet wipes
        add(fx, whoosh(0.4), F(fr - 8), 0.5)
    # hook: key clacks while the operator types the heart note
    for fr in range(cue(0, 'pick') + 2, cue(0, 'sweethearts') - 6, 7):
        hit_(fr, click(), 0.5)
    hit_(cue(0, 'picked') - 2, glock(1568, 0.6), 0.3)                       # the note pops up
    hit_(cue(0, 'sweethearts'), chime(), 0.4)                               # hearts float
    for k in range(6):                                                     # six keys, key sent twice
        hit_(cue(1, 'operator') + 6 + k * 9, click(), 0.55)
    hit_(cue(1, 'twice') - 2, glock(1318.5, 0.5), 0.3)
    hit_(cue(1, 'twice') + 3, glock(1568, 0.5), 0.3)
    # the hut: typewriters, stack, pipe, snickers
    for fr in range(cue(2, 'hut'), cue(2, 'hut') + 400, 11):
        hit_(fr, click(), 0.12)
    hit_(cue(2, 'codebreakers'), thud(110), 0.5)
    hit_(cue(3, 'hey'), pizz(196, 0.4), 0.4)
    for k in range(3):
        hit_(cue(3, 'unbreakable') + k * 6, shaker(), 0.5)
    hit_(cue(4, 'look'), blip(700, 1100), 0.35)
    for k in range(3):
        hit_(cue(4, 'c') + k * 16, glock([523.25, 659.25, 783.99][k], 0.5), 0.3)
    for k in range(8):                                                     # slips fall onto the desks
        hit_(cue(5, 'weeks') + 10 + k * 11, shaker(), 0.7)
    hit_(cue(5, 'desk'), thud(100), 0.4)
    for fr in (cue(6, 'q') - 2, cue(6, 'w') - 2, cue(6, 'e') - 2):
        hit_(fr, click(), 0.6)
    for k in range(9):
        hit_(cue(6, 'straight') + 2 + k * 4, click(), 0.4)
    for k, w in enumerate((1, 2, 3)):                                       # AAA slaps
        hit_(cue(7, 'a', w) - 3, hit(), 0.5)
    hit_(cue(7, 'a', 3), pizz(147, 0.5), 0.5)                              # pipe drops
    hit_(cue(8, 'soldiers'), blip(500, 900), 0.3)
    for k in range(4):
        hit_(cue(8, 'girlfriends') + k * 6, glock(1046.5 + k * 100, 0.4), 0.2)
    hit_(cue(9, 'wait'), boing(0.5, 220, 140), 0.3)
    hit_(cue(10, 'guess'), click(), 0.5)
    hit_(cue(10, 'test'), blip(800, 1300), 0.3)
    hit_(cue(11, 'fits'), chime(), 0.5)                                    # the padlock springs open
    hit_(cue(11, 'clicks'), click(), 1.0)
    hit_(cue(11, 'clicks') + 2, boing(0.4, 300, 200), 0.3)
    hit_(cue(12, 'third'), thud(120), 0.6)                                 # the card is pinned
    hit_(cue(12, 'breakfast'), glock(1318.5, 0.9), 0.3)
    hit_(cue(12, 'breakfast') + 8, glock(1568, 0.9), 0.3)
    hit_(cue(13, 'tea') - 2, coin(2600), 0.12)                              # tea clinks
    for k in range(3):
        hit_(cue(13, 'tell') + k * 3, coin(2200 + k * 400), 0.14)
    add(fx, whoosh(0.7, up=False), F(lines[14]['startFrame'] - 8), 0.7)    # x-ray dive
    hit_(cue(14, 'you'), chime(), 0.35)                                    # the red ring
    for k, w in enumerate(('letters', 'four')):
        hit_(cue(14, w), glock(1760 + k * 400, 0.7), 0.3)
    hit_(cue(15, 'grab'), boing(0.5, 260, 120), 0.35)                      # the ball slides away
    hit_(cue(15, 'lazy'), glock(1046.5, 0.5), 0.3)
    hit_(cue(15, 'tells'), pizz(262, 0.4), 0.4)
    for k, w in enumerate(('one', 'two', 'three', 'four')):
        hit_(cue(16, w), click(), 0.55)                                    # the dials
    hit_(cue(16, 'try') + 2, chime(), 0.4)                                 # the lock opens
    add(fx, whoosh(0.5), F(cue(16, 'try') + 6), 0.4)
    for k in range(3):
        hit_(cue(17, 'each') + 4 + k * 12, glock([392, 523.25, 659.25][k], 0.5), 0.25)
    hit_(cue(17, 'wired'), ratchet(), 0.4)
    for k in range(4):                                                     # the cards drop
        hit_(cue(17, 'opens') + k * 7, thud(130), 0.4)
    hit_(cue(18, 'germany'), pizz(147, 0.5), 0.4)
    hit_(cue(18, 'weak'), boing(0.6, 160, 90), 0.3)
    hit_(cue(18, 'love'), glock(1175, 0.8), 0.25)
    for k in range(3):
        hit_(cue(19, 'same') + 4 + k * 9, click(), 0.5)
    hit_(cue(20, 'hand'), pizz(220, 0.4), 0.35)
    hit_(cue(21, 'always'), shaker(), 0.6)                                 # the slip slides across
    hit_(cue(21, 'fine'), glock(1318.5, 0.5), 0.3)
    hit_(cue(22, 'pins'), hit(), 0.8)                                      # the thud
    for k, w in enumerate((1, 1, 1)):
        hit_(cue(22, ('c', 'i', 'l')[k], 1) - 2, glock([523.25, 659.25, 783.99][k], 0.5), 0.3)
    for k in range(8):                                                     # the wall fills with sweethearts
        hit_(cue(23, 'whole') + k * 6, glock(1046.5 * 2 ** ([0, 4, 7, 12, 7, 4, 0, 12][k] / 12), 0.5), 0.25)
    hit_(cue(23, 'sweethearts'), chime(), 0.6)
    mix = music * 0.5 + fx
    mix = mix[: int(total * SR)]
    mix /= np.max(np.abs(mix)) + 1e-9
    return mix * 0.9


def hotziphone():
    """George Hotz and the iPhone: a bouncy F-major pluck bed at 120 bpm (sneering minor for the forum jokes, a bright switch
    when the video goes viral, a curious bar for "You see,", home in C for the ending). SFX from cues('hotziphone')."""
    cue, lines = cues('hotziphone')
    F = lambda fr: fr / FPS  # noqa: E731
    end = lines[-1]['endFrame'] + 24
    total = end / FPS + 0.3
    music = bed(total, 120, ['F', 'C', 'Dm', 'G'], bright_from=F(cue(13, 'it') - 5),
                sections=[(F(lines[4]['startFrame']), ['Dm', 'Am', 'Dm', 'E7']),                  # the forum: sneering minor
                          (F(lines[6]['startFrame']), ['Am', 'F', 'C', 'G']),                     # the grind
                          (F(cue(13, 'it') - 5), ['F', 'C', 'G', 'Am']),                          # the twist: bright
                          (F(lines[17]['startFrame'] - 12), ['Am', 'Dm', 'Am', 'E7']),            # "You see,": curious
                          (F(lines[21]['startFrame'] - 12), ['C', 'G', 'F', 'C'])])               # the ending: home in C
    fx = np.zeros_like(music)
    hit_ = lambda fr, sig, v: add(fx, sig, F(fr), v)  # noqa: E731
    wh = lambda fr, d, v, up=True: add(fx, whoosh(d, up), max(0.0, F(fr) - 0.1), v)  # noqa: E731
    c = cue
    # hook: the car skids in, the phone lands on the hood, the shoppers gasp
    wh(0, 0.5, 0.5, False)
    hit_(6, siren(), 0.1)
    hit_(22, boing(0.5, 200, 90), 0.4)
    hit_(34, whoosh(0.35), 0.35)
    hit_(72, hit(), 0.6)
    hit_(73, glock(1568, 0.5), 0.25)
    hit_(c(0, 'then') - 3, glock(1318.5, 0.5), 0.2)
    wh(c(0, 'swapped') - 6, 0.35, 0.4)
    wh(c(0, 'sports') - 6, 0.4, 0.4)
    hit_(c(0, 'car'), pizz(349, 0.4), 0.4)
    # 2007: cash and the line
    wh(lines[1]['startFrame'] - 2, 0.3, 0.35, False)
    for k in range(7):
        hit_(c(1, 'cost') + k * 5 + 4, coin(2000 + 150 * k), 0.14)
    hit_(c(1, '$500'), register(), 0.4)
    wh(lines[2]['startFrame'] - 2, 0.3, 0.35)
    for k in range(7):
        add(fx, shaker(), F(c(2, 'camp') - 2 + k * 6), 0.7)                 # the bags unroll
    hit_(c(2, 'outside'), boing(0.5, 260, 120), 0.2)                         # the yawn
    hit_(c(2, 'days') - 8, pizz(262, 0.4), 0.3)
    # one network
    wh(lines[3]['startFrame'] - 2, 0.3, 0.35)
    hit_(c(3, 'network'), click(), 0.8)
    hit_(c(3, 'another') + 2, whoosh(0.25), 0.4)
    hit_(c(3, 'card') + 4, click(), 0.8)
    hit_(c(3, 'card') + 8, coin(1500), 0.14)
    hit_(c(3, 'dead') + 6, thud(110), 0.7)
    # the forum jokes (cut to the workshop under the wipe)
    wh(lines[4]['startFrame'] - 8, 0.5, 0.5)
    hit_(lines[4]['startFrame'], pizz(147, 0.4), 0.5)
    for k, w_ in enumerate(('unlock', 'screwdriver', 'good')):
        hit_(c(4, w_), boing(0.35, 330 - 40 * k, 200), 0.18)
    wh(lines[5]['startFrame'] - 3, 0.3, 0.35)
    hit_(c(5, 'not'), boing(0.35, 300, 190), 0.18)
    hit_(c(5, 'call') + 6, click(), 0.4)
    hit_(c(5, 'brick'), thud(120), 0.4)
    # George
    wh(lines[6]['startFrame'] - 3, 0.35, 0.35)
    hit_(c(6, 'george'), glock(1568, 0.5), 0.3)
    hit_(c(6, 'calm') - 2, click(), 0.8)                                     # the goggles drop
    hit_(c(6, 'calm') + 8, chime(), 0.25)
    hit_(c(6, 'keeps'), pizz(220, 0.3), 0.4)
    # weeks go by, the calendar, the clock
    wh(lines[7]['startFrame'] - 3, 0.35, 0.4)
    for k in range(4):
        hit_(lines[7]['startFrame'] + 4 + k * 20 + 6, whoosh(0.18), 0.4)
    for k in range(7):
        hit_(lines[7]['startFrame'] + 18 + k * 14, thud(150 - 6 * k), 0.3)
    hit_(c(7, '500'), glock(1175, 0.5), 0.25)
    wh(lines[8]['startFrame'] - 6, 0.7, 0.55)
    for k in range(10):
        hit_(lines[8]['startFrame'] + 8 + k * 10, click(), 0.4)               # the clock whirrs
    hit_(c(8, 'breaks'), pizz(196, 0.4), 0.4)
    # the jokes keep coming
    for k in range(6):
        hit_(lines[9]['startFrame'] + k * 5 + 8, click(), 0.4)               # typing
    hit_(c(9, 'five'), boing(0.3, 320, 190), 0.18)
    hit_(c(9, 'hobby'), boing(0.3, 280, 160), 0.18)
    # the solder
    wh(lines[10]['startFrame'] - 3, 0.35, 0.35, False)
    hit_(c(10, 'solders'), shaker(), 0.9)
    for k in range(5):
        add(fx, shaker(), F(c(10, 'solders') + 4 + k * 4), 0.8)             # sizzle
    hit_(c(10, 'wires'), glock(2093, 0.4), 0.18)
    hit_(c(10, 'baseband') - 2, chime(), 0.3)
    wh(c(10, 'baseband') - 5, 0.5, 0.45, False)
    hit_(c(11, 'and'), click(), 0.8)                                         # the SIM slides in
    hit_(c(11, 'accepts') + 2, chime(), 0.55)
    hit_(c(11, 'accepts') + 10, glock(2093, 0.6), 0.3)
    # Wait!
    hit_(c(12, 'wait'), hit(), 0.6)
    hit_(c(12, 'iron'), glock(1318.5, 0.5), 0.2)
    hit_(c(12, 'beat') + 4, boing(0.5, 240, 110), 0.3)                       # the cup drops
    hit_(c(12, 'giant'), thud(100), 0.4)
    # viral
    hit_(c(13, 'posts'), click(), 0.8)
    wh(c(13, 'it') - 12, 0.5, 0.55)
    hit_(c(13, 'it') - 4, pizz(349, 0.4), 0.5)
    for k in range(8):
        hit_(c(13, 'viral') - 8 + k * 6, glock(880 * 2 ** ([0, 2, 4, 5, 7, 9, 11, 12][k] / 12), 0.4), 0.14)
    hit_(c(13, 'ceo'), chime(), 0.4)
    # the offer
    for k in range(4):
        hit_(c(14, 'offers') - 4 + k * 6, coin(2600 + 120 * k), 0.12)       # the keys jingle
    hit_(c(14, 'trade'), glock(1318.5, 0.6), 0.2)
    hit_(c(14, 'cash') + 4, pizz(220, 0.3), 0.35)
    hit_(c(14, 'wheels') - 2, whoosh(0.3), 0.35)
    hit_(c(14, 'wheels'), chime(), 0.4)
    wh(lines[15]['startFrame'] - 3, 0.35, 0.35)
    hit_(c(15, 'nissan'), chime(), 0.3)
    for k in range(3):
        hit_(c(15, 'plus') - 6 + k * 8 + 8, thud(140 - 10 * k), 0.4)         # the boxes land
    hit_(c(15, 'plus') + 16, register(), 0.4)
    # the PlayStation
    wh(lines[16]['startFrame'] - 3, 0.35, 0.35)
    hit_(c(16, 'any'), glock(1568, 0.5), 0.25)
    wh(c(16, 'years') - 6, 0.4, 0.4)
    hit_(c(16, 'cracks') - 1, click(), 1.0)
    hit_(c(16, 'cracks') + 1, boing(0.4, 600, 200), 0.25)
    hit_(c(16, 'cracks') + 2, chime(), 0.3)
    hit_(c(16, 'three'), pizz(147, 0.5), 0.4)
    # You see: the dive into the phone
    add(fx, whoosh(0.6, up=False), F(lines[17]['startFrame'] - 14), 0.8)
    hit_(c(17, 'you') + 4, chime(), 0.35)
    hit_(c(17, 'brains'), glock(1760, 0.6), 0.25)
    for k in range(10):
        hit_(c(17, 'apps') - 6 + k * 3, glock([523.25, 659.25, 783.99, 1046.5][k % 4], 0.3), 0.1)
    hit_(c(18, 'baseband') - 2, chime(), 0.5)                                # the ring
    wh(c(18, 'baseband') - 6, 0.4, 0.4)
    hit_(c(18, 'talks'), glock(1318.5, 0.6), 0.2)
    hit_(c(18, 'guards'), thud(120), 0.5)
    hit_(c(18, 'lock'), click(), 0.8)
    hit_(c(19, 'bouncer'), pizz(147, 0.4), 0.45)
    hit_(c(19, 'guest'), shaker(), 0.9)
    hit_(c(19, 'wires') - 2, ratchet(), 0.5)
    hit_(c(19, 'wires') + 22, click(), 0.9)                                  # the wire plugs in
    hit_(c(19, 'directly'), glock(1568, 0.5), 0.25)
    hit_(c(20, 'change') + 4, click(), 0.6)
    hit_(c(20, 'change') + 18, shaker(), 0.9)                                # the pen
    hit_(c(20, 'waves') - 2, whoosh(0.4), 0.4)
    hit_(c(20, 'waves'), chime(), 0.5)
    for k in range(5):
        hit_(c(20, 'waves') + 14 + k * 6, step(), 0.3)
    hit_(c(20, 'everyone'), glock(1568, 0.6), 0.25)
    # the ending: the sign snaps over the hood
    add(fx, whoosh(0.5), F(lines[21]['startFrame'] - 9), 0.5)
    hit_(lines[21]['startFrame'] + 4, pizz(262, 0.4), 0.4)
    hit_(c(21, 'one') - 2, glock(1046.5, 0.5), 0.2)
    hit_(c(21, 'snaps') - 6, click(), 1.0)                                   # the crack
    hit_(c(21, 'snaps'), hit(), 0.9)
    hit_(c(21, 'snaps') + 14, thud(90), 0.6)
    hit_(c(21, 'snaps') + 16, boing(0.5, 200, 100), 0.3)
    hit_(c(21, 'half') + 6, chime(), 0.45)
    hit_(c(21, 'car') + 2, glock(1046.5, 1.0), 0.3)
    mix = music * 0.5 + fx
    mix = mix[: int(total * SR)]
    mix /= np.max(np.abs(mix)) + 1e-9
    return mix * 0.9


def debugdoor():
    """The Morris worm: a light 104 bpm G-major pluck bed, a minor turn at "Yes." (the twist), a curious turn for "You see",
    a bright cadence for the ending; ~8 SFX hits per 10 s locked to the word timings."""
    c, lines = cues('debugdoor')
    F = lambda fr: fr / FPS  # noqa: E731
    LS = lambda i: lines[i]['startFrame']  # noqa: E731
    end = lines[-1]['endFrame'] + 22
    total = end / FPS + 0.3
    music = bed(total, 104, ['G', 'Em', 'C', 'D'], quiet=[(F(c(5, 'wait')), F(c(5, 'a')))], bright_from=F(LS(13)),
                sections=[(F(c(3, 'its')), ['C', 'G', 'Am', 'D']),
                          (F(LS(5) + 30), ['Em', 'C', 'Am', 'Bm']),                         # the twist: minor
                          (F(LS(7)), ['C', 'D', 'Em', 'Bm']),                               # "You see": curious
                          (F(LS(9)), ['Am', 'Em', 'F', 'G']),                               # the worm copies
                          (F(LS(11)), ['Em', 'Bm', 'C', 'D']),                              # the court
                          (F(LS(13)), ['G', 'D', 'Em', 'C'])])                              # the ending: bright
    fx = np.zeros_like(music)
    hit_ = lambda fr, sig, v: add(fx, sig, F(fr), v)  # noqa: E731
    wsh = lambda fr, d=0.4, v=0.45, up=True: add(fx, whoosh(d, up), F(fr) - 0.1, v)  # noqa: E731
    # hook: typing, the flash, the swarm of tiny computers
    for k in range(9):
        hit_(c(0, 'typed') + k * 4, click(), 0.35)
    hit_(c(0, 'goes') - 3, chime(), 0.45)
    wsh(45, 0.35, 0.4)
    for k in range(10):
        hit_(c(0, 'thousands') + k * 4, glock([523.25, 659.25, 783.99, 987.77][k % 4], 0.35), 0.16)
    wsh(c(0, 'and') - 4, 0.6, 0.5, False)
    # context: the whip to the lab, the sip, a mail "ding"
    wsh(LS(1) - 6, 0.5, 0.6)
    hit_(c(1, 'everyone') + 14, pizz(392, 0.3), 0.35)
    hit_(c(1, 'mail'), glock(1318.5, 0.4), 0.2)
    hit_(c(1, 'letters') - 2, register(), 0.3)
    for fr in range(c(1, 'knows'), c(1, 'carries'), 12):
        hit_(fr, step(), 0.2)
    # the program crawls
    wsh(LS(2) - 6, 0.35, 0.35)
    for k in range(8):
        hit_(c(2, 'crawls') + k * 6, blip(700 + k * 50, 900 + k * 50, 0.08), 0.22)
    hit_(c(2, 'writes'), click(), 0.4)
    # mockery: the sticker, the laugh
    wsh(c(3, 'its') - 4, 0.4, 0.4)
    hit_(c(3, 'debug'), chime(), 0.4)
    hit_(c(3, 'nobody') - 2, boing(0.4, 260, 150), 0.3)
    hit_(c(3, 'guards'), pizz(196, 0.4), 0.4)
    # escalation: the map, dots, phones
    hit_(LS(4), whoosh(0.3), 0.3)
    hit_(c(4, 'slips'), blip(500, 1400, 0.12), 0.35)
    hit_(c(4, 'then'), blip(600, 1500, 0.12), 0.35)
    for k in range(10):
        hit_(c(4, 'within') + k * 6, blip(800 + 40 * k, 1500, 0.07), 0.2)
    for k in range(16):
        hit_(c(4, 'then') + 6 + k * 5, ratchet(3, 0.05), 0.2)
    # wait: whip, the mug drops
    wsh(LS(5) - 5, 0.3, 0.55)
    hit_(c(5, 'mailbox'), pizz(262, 0.3), 0.3)
    hit_(c(5, 'commands') - 2, thud(110), 0.5)
    hit_(c(5, 'commands') - 2, coin(1200), 0.12)
    hit_(c(5, 'commands') + 4, boing(0.4, 200, 100), 0.25)
    # twist: terminals freeze one by one
    for fr in (c(6, 'about') + 3, c(6, 'machines'), c(6, 'roughly'), c(6, 'tenth'), c(6, 'internet')):
        hit_(fr, blip(900, 200, 0.18), 0.4)
    hit_(c(6, 'halt'), hit(), 0.5)
    # you see: the ring, the dive
    wsh(LS(7) - 8, 0.5, 0.6)
    hit_(c(7, 'you'), chime(), 0.5)
    wsh(c(7, 'debug') - 4, 0.5, 0.45, False)
    for k in range(6):
        hit_(c(7, 'keyboard') - 12 + k * 3, click(), 0.35)
    # the drive-through
    wsh(LS(8) - 6, 0.5, 0.5)
    for fr in range(LS(8) + 10, c(8, 'cook'), 14):
        hit_(fr, step(), 0.15)
    hit_(c(8, 'speaker'), glock(1568, 0.5), 0.25)
    hit_(c(8, 'anything'), blip(1200, 1900, 0.1), 0.15)
    hit_(c(8, 'whisper'), whoosh(0.3), 0.3)
    hit_(c(8, 'whisper') + 6, register(), 0.35)
    # the worm asks, then copies anyway
    wsh(LS(9) - 6, 0.45, 0.55)
    hit_(c(9, 'asks'), blip(500, 800, 0.1), 0.3)
    hit_(c(9, 'infected'), boing(0.4, 300, 200), 0.3)
    for k in range(3):
        hit_(c(9, 'copies') + k * 6, blip(400, 1100, 0.1), 0.35)
    # copies pile up: disks land
    for k in range(14):
        hit_(c(10, 'copies') + k * 4, thud(220), 0.18)
    hit_(c(10, 'choke'), ratchet(), 0.4)
    # the court
    hit_(c(11, 'morris'), pizz(196, 0.4), 0.4)
    hit_(c(11, 'convicted') - 1, hit(), 0.9)
    hit_(c(11, 'convicted'), thud(120), 0.5)
    hit_(c(11, 'computer'), glock(784, 0.5), 0.15)
    # the sweep
    for k in range(12):
        hit_(c(12, 'sentence') + 10 + k * 14, shaker(0.12), 0.9)
    hit_(c(12, 'service'), boing(0.5, 200, 120), 0.25)
    # the ending: floppy disks rain down and bury the machine
    wsh(LS(13) - 5, 0.5, 0.45)
    for k in range(34):
        hit_(c(13, 'frozen') + 2 + k * 2.4, thud(260 + 15 * (k % 4)), 0.16)
    hit_(c(13, 'program'), chime(), 0.35)
    mix = music * 0.5 + fx
    mix = mix[: int(total * SR)]
    mix /= np.max(np.abs(mix)) + 1e-9
    return mix * 0.9


def fakepage():
    """Fake page, real bank: a light ukulele-ish bed at 120 bpm (D-A-Bm-G), brighter chords at the twist, SFX on the words."""
    cue, lines = cues('fakepage')
    F = lambda fr: fr / FPS  # noqa: E731
    end = lines[-1]['endFrame'] + 30
    total = end / FPS + 0.3
    twist = F(cue(9, 'because') - 4)
    music = bed(total, 120, ['D', 'A', 'Bm', 'G'], bright_from=F(cue(12, 'you')),
                sections=[(F(cue(3, 'engineers')), ['Bm', 'G', 'D', 'A']), (twist, ['Em', 'A', 'D', 'Bm']), (F(cue(10, 'weeks')), ['G', 'D', 'A', 'Bm'])])
    fx = np.zeros_like(music)
    hit_ = lambda fr, sig, v: add(fx, sig, F(fr), v)  # noqa: E731
    for k in range(5):                                                         # typing at the keyboard
        hit_(8 + k * 9, click(), 0.4)
    hit_(cue(0, 'exist') + 2, hit(), 0.6)                                       # the bank door cracks
    add(fx, whoosh(0.35), F(cue(0, 'exist') - 4) - 0.1, 0.45)
    hit_(cue(0, 'stole'), boing(0.4, 320, 160), 0.4)                            # the spit take
    add(fx, whoosh(0.4), F(cue(1, '2008') - 14) - 0.1, 0.6)                     # wipe to the desk
    hit_(cue(1, 'kaminsky'), glock(1568, 0.6), 0.3)
    hit_(cue(1, 'crack'), pizz(220, 0.5), 0.5)
    hit_(cue(2, 'every') - 2, step(), 0.3)
    for k in range(5):
        hit_(cue(2, 'addresses') - 12 + k * 4, click(), 0.35)                  # pen scratches
    hit_(cue(2, 'ask'), thud(120), 0.5)                                         # cover closes
    hit_(cue(2, 'ask') + 2, glock(2093, 0.5), 0.3)
    add(fx, whoosh(0.4), F(cue(3, 'engineers') - 16) - 0.1, 0.5)
    for fr in (cue(3, 'engineers') + 4, cue(3, 'laugh') + 4, cue(3, 'laugh') + 10):
        hit_(fr, blip(900, 1300, 0.1), 0.25)                                    # snickers
    hit_(cue(3, 'hack') - 3, pizz(330, 0.3), 0.4)                               # shoulder tap
    for k, n in enumerate([880, 988, 880, 784]):
        hit_(cue(3, 'good') + k * 4, glock(n, 0.4), 0.18)                       # tiny violin
    add(fx, whoosh(0.4), F(cue(4, 'forger') - 14) - 0.1, 0.5)
    hit_(cue(4, 'secret') - 2, chime(), 0.35)                                   # sticky note up
    hit_(cue(4, 'one'), glock(1319, 0.5), 0.25)
    hit_(cue(5, 'boss') - 4, thud(100), 0.5)                                    # hard cut
    for fr in range(cue(5, 'shrugs') + 4, cue(5, 'years'), 6):
        hit_(fr, click(), 0.25)                                                 # watch ticks
    hit_(cue(5, 'years') + 4, boing(0.4, 200, 110), 0.3)
    hit_(cue(6, 'types') - 2, click(), 0.8)
    hit_(cue(6, 'address') + 2, click(), 0.9)                                   # enter
    hit_(cue(6, 'address') + 4, chime(), 0.3)
    add(fx, whoosh(0.7), F(cue(7, 'another') - 8) - 0.1, 0.8)                   # speed whip to the street
    for k in range(18):
        hit_(cue(7, 'another') + 4 + k * 3, blip(700 + 40 * (k % 5), 1400, 0.06), 0.14)   # packets
    hit_(cue(8, 'wait') - 2, pizz(262, 0.4), 0.4)
    hit_(cue(8, 'bank') - 2, glock(1568, 0.5), 0.2)
    hit_(cue(9, 'because') - 4, pizz(196, 0.6), 0.5)                            # the twist
    hit_(cue(9, 'never'), boing(0.5, 240, 130), 0.3)
    add(fx, whoosh(0.35), F(cue(9, 'brand') - 10) - 0.1, 0.4)
    hit_(cue(9, 'brand'), step(), 0.3)                                          # pen drops
    for k in range(4):
        hit_(cue(9, 'race') - 2 + k * 5, blip(500, 900, 0.1), 0.2)              # toy cars
    add(fx, whoosh(0.5), F(cue(10, 'weeks') - 14) - 0.1, 0.6)
    for fr in range(cue(10, 'weeks') + 6, cue(10, 'company'), 11):
        hit_(fr, step(), 0.2)
    hit_(cue(11, 'secret') - 2, glock(1760, 0.4), 0.25)
    hit_(cue(11, 'patch'), chime(), 0.3)
    hit_(cue(11, 'everyone') + 12, register(), 0.5)                             # the big button
    hit_(cue(11, 'day'), glock(2093, 0.8), 0.3)
    add(fx, whoosh(0.6, up=False), F(cue(12, 'you') - 10) - 0.1, 0.8)           # x-ray dive
    hit_(cue(12, 'you'), chime(), 0.5)                                          # the red ring
    hit_(cue(12, 'forged'), boing(0.45, 150, 260), 0.35)                        # note slides in
    hit_(cue(12, 'run'), glock(1319, 0.5), 0.25)
    hit_(cue(13, "it's"), pizz(294, 0.4), 0.4)
    hit_(cue(13, 'sticky'), click(), 0.7)
    hit_(cue(13, 'number'), register(), 0.4)
    add(fx, whoosh(0.5), F(cue(14, 'and') - 12) - 0.1, 0.6)
    hit_(cue(14, 'swings'), boing(0.7, 120, 220), 0.5)                          # the door swings open
    hit_(cue(14, 'swings') + 3, chime(), 0.6)
    for k in range(8):
        hit_(cue(14, 'swings') + 6 + k * 3, coin(2000 + 150 * k), 0.14)         # bills pour out
    hit_(cue(14, 'room') + 2, pizz(147, 0.9), 0.5)                              # the empty room
    mix = music * 0.5 + fx
    mix = mix[: int(total * SR)]
    mix /= np.max(np.abs(mix)) + 1e-9
    return mix * 0.9


def darkradar():
    """Old green radar vs the stealth jet: a light sunny G-major pluck bed at 118 bpm, a minor turn at the long-wave twist,
    bright again for the shoot-down and the ironic last note; radar pings, switch clicks, whooshes, rockets and a crash."""
    cue, lines = cues('darkradar')
    F = lambda fr: fr / FPS  # noqa: E731
    end = lines[-1]['endFrame'] + 24
    total = end / FPS + 0.3
    music = bed(total, 118, ['G', 'Em', 'C', 'D'], quiet=[(F(cue(21, 'locks')), F(cue(21, 'locks')) + 0.5)],
                bright_from=F(lines[14]['startFrame']),
                sections=[(F(lines[5]['startFrame']), ['Em', 'Am', 'Em', 'D']),              # hunted radars: tense
                          (F(lines[8]['startFrame']), ['C', 'G', 'Am', 'D']),                # the convoy: cheerful
                          (F(lines[11]['startFrame']), ['Am', 'Em', 'F', 'E7']),             # the twist: curious minor
                          (F(lines[13]['startFrame']), ['G', 'D', 'Em', 'C']),               # the shoot-down: bright
                          (F(lines[17]['startFrame']), ['Em', 'Bm', 'C', 'D']),              # you see: explaining
                          (F(lines[22]['startFrame']), ['C', 'D', 'G', 'Em'])])              # the ironic ending
    fx = np.zeros_like(music)
    hit_ = lambda fr, sig, v: add(fx, sig, F(fr), v)  # noqa: E731
    sweep = lambda fr, d=0.4, v=0.45, up=True: add(fx, whoosh(d, up), F(fr) - 0.1, v)  # noqa: E731
    ping = lambda fr, f0=1760, v=0.2: hit_(fr, glock(f0, 0.7), v)  # noqa: E731
    # hook: the blip on the old green screen, the headline
    for k in range(4):
        ping(10 + k * 22, 2349.3 - 120 * k, 0.16)
    sweep(cue(0, 'yet') - 8, 0.4, 0.45)
    ping(cue(0, 'finds'), 1568, 0.3)
    sweep(lines[1]['startFrame'] - 12, 0.5, 0.8)                            # cabin -> field wipe
    ping(cue(1, 'nato'), 1046.5, 0.25)
    for k in range(4):
        hit_(cue(1, 'nato') + 6 + k * 8, thud(70 + 10 * k), 0.35)           # far bombs
    sweep(cue(1, 'f117') - 6, 0.7, 0.5)
    hit_(cue(1, 'flies'), boing(0.3, 700, 300), 0.18)                       # crows take off
    hit_(cue(1, 'ghost'), glock(1244.5, 0.8), 0.22)
    hit_(cue(2, 'dani') + 20, step(), 0.4)                                  # pat on the tarp
    hit_(cue(2, 'dani') + 26, step(), 0.4)
    sweep(cue(2, 'runs') - 5, 0.5, 0.5)
    hit_(cue(2, 'decades'), boing(0.4, 200, 120), 0.3)
    for k in range(4):
        hit_(cue(3, 'any') + 6 + k * 6, click(), 0.4)                       # tap, tap on the rusty rocket
    for k in range(5):
        hit_(cue(3, 'ghost') + k * 5, boing(0.18, 420, 320), 0.2)           # chuckles
    hit_(cue(3, 'cute'), pizz(196, 0.5), 0.5)
    hit_(cue(4, 'dani'), glock(784, 0.6), 0.2)
    sweep(lines[4]['startFrame'] + 24, 0.5, 0.8)                            # to the cabin
    hit_(cue(4, 'his') + 16, click(), 0.6)                                  # the OFF lever clicks
    hit_(cue(5, 'switches'), click(), 0.8)                                  # on
    hit_(cue(5, 'switches') + 2, whistle(0.6, 880), 0.12)
    for k in range(5):
        ping(cue(5, 'on') + 4 + k * 8, 2093 - 60 * k, 0.14)
    hit_(cue(5, 'then'), click(), 0.8)                                      # off
    sweep(cue(6, 'each') - 12, 0.5, 0.8)
    for k in range(3):
        add(fx, whoosh(0.7, True), F(cue(6, 'each') + k * 18), 0.35)         # ping rings
        ping(cue(6, 'each') + k * 18, 1760, 0.22)
    sweep(cue(7, 'stay') - 6, 0.6, 0.6)                                     # the missile streak
    hit_(cue(7, 'anti'), whistle(0.7, 1400), 0.12)
    add(fx, whoosh(0.7, False), F(cue(7, 'find')), 0.55)
    hit_(cue(7, 'you'), hit(), 0.4)
    sweep(lines[8]['startFrame'] - 12, 0.5, 0.8)                            # dissolve to the road
    for fr in range(cue(8, 'keeps'), cue(8, 'sites'), 8):
        hit_(fr, step(), 0.2)
    for k in range(5):
        hit_(cue(8, 'pack') + k * 7, click(), 0.35)                         # cables, crates
    hit_(cue(8, 'drive'), boing(0.5, 300, 110), 0.3)                        # the yawn
    hit_(cue(8, 'repeat'), pizz(196, 0.5), 0.45)
    hit_(cue(9, 'are') + 4, glock(1318.5, 0.5), 0.22)
    for k in range(6):
        hit_(cue(9, 'company') - 6 + k * 5, boing(0.18, 440, 330), 0.2)     # laughter
    sweep(lines[10]['startFrame'] - 12, 0.5, 0.8)                           # to the night field
    hit_(cue(10, 'wait') + 4, boing(0.5, 330, 180), 0.32)
    for k in range(4):
        hit_(cue(10, 'shoot') + k * 6, shaker(0.05), 0.3)                   # scratching
    hit_(cue(10, 'see'), glock(1396.9, 0.8), 0.22)
    sweep(lines[11]['startFrame'] - 12, 0.6, 0.8)                           # into the cabin
    hit_(cue(11, 'his') + 2, chime(), 0.3)
    for k in range(6):
        hit_(cue(11, 'long') - 4 + k * 8, bass(98 + 12 * (k % 3), 0.4), 0.7)   # long, slow waves
    hit_(cue(11, 'built'), pizz(164.8, 0.6), 0.5)
    sweep(lines[12]['startFrame'] - 10, 0.5, 0.8)
    sweep(cue(12, 'on') - 6, 0.4, 0.7)                                      # speed whip
    hit_(cue(12, 'jet'), whistle(0.8, 700), 0.1)
    hit_(cue(12, 'crosses'), pizz(220, 0.5), 0.5)
    hit_(cue(13, 'dani') + 2, click(), 0.6)
    hit_(cue(13, 'targeting'), whistle(0.9, 1100), 0.14)
    hit_(cue(13, 'on') - 2, ratchet(), 0.4)
    hit_(cue(13, 'fires'), hit(), 0.9)                                      # launch
    add(fx, whoosh(1.0, True), F(cue(13, '2')), 0.65)
    add(fx, whoosh(0.9, True), F(cue(13, '2') + 4), 0.5)
    hit_(cue(14, 'hit') - 3, hit(), 1.0)                                    # the hit
    hit_(cue(14, 'hit') - 2, chime(), 0.3)
    hit_(cue(14, 'then'), pizz(293.7, 0.4), 0.4)                            # hard cut
    for fr in range(cue(14, 'crew'), cue(14, 'moves') + 20, 6):
        hit_(fr, step(), 0.25)                                              # crew run, trucks start
    hit_(cue(15, 'goes') + 4, boing(0.4, 260, 120), 0.35)                   # the cap drops
    hit_(cue(15, 'goes') + 24, click(), 0.3)
    sweep(lines[16]['startFrame'] - 12, 0.5, 0.8)
    for fr in range(cue(16, 'campaign'), cue(16, 'survives'), 14):
        hit_(fr, glock(880 + (fr % 5) * 60, 0.3), 0.14)                     # calendar pages
    hit_(cue(16, 'survives'), pizz(392, 0.5), 0.45)
    sweep(lines[17]['startFrame'] - 14, 0.5, 0.8)                           # to the cabin: the ring
    hit_(cue(17, 'you'), chime(), 0.4)                                      # the red ring
    sweep(cue(17, 'stealth') - 6, 0.6, 0.6, up=False)                       # x-ray dive
    hit_(cue(17, 'shape'), glock(1568, 0.5), 0.25)
    for k in range(6):
        hit_(cue(18, 'bounce') - 4 + k * 6, glock(2637 - 120 * k, 0.3), 0.14)   # waves ricochet
    sweep(cue(18, 'like') - 8, 0.5, 0.7)                                    # to the kid's room
    hit_(cue(18, 'tilting'), boing(0.4, 200, 300), 0.3)
    hit_(cue(18, 'beam'), whistle(0.5, 1800), 0.1)
    hit_(cue(18, 'eyes'), glock(1318.5, 0.6), 0.25)
    sweep(lines[19]['startFrame'] - 12, 0.5, 0.8)
    for k in range(7):
        hit_(cue(19, 'short') - 4 + k * 5, glock(3136 - 100 * k, 0.2), 0.12)
    for k in range(5):
        hit_(cue(20, 'long') + k * 14, bass(82 + 8 * (k % 3), 0.5), 0.8)    # fat waves
    hit_(cue(20, 'wash'), boing(0.5, 150, 220), 0.3)
    hit_(cue(20, 'echo'), glock(1760, 0.8), 0.28)
    hit_(cue(20, 'back'), chime(), 0.3)
    sweep(lines[21]['startFrame'] - 12, 0.5, 0.8)
    for k in range(3):
        ping(cue(21, 'blip') + k * 9, 2349.3, 0.16)
    hit_(cue(21, 'then') + 2, click(), 0.8)
    hit_(cue(21, 'locks'), hit(), 0.7)
    hit_(cue(21, 'locks') + 2, whistle(0.7, 1500), 0.15)
    sweep(lines[22]['startFrame'] - 12, 0.5, 0.8)
    add(fx, whoosh(1.2, False), F(cue(22, 'invisible')), 0.7)               # the jet falls
    hit_(cue(22, 'drops'), boing(0.8, 300, 90), 0.4)
    hit_(cue(22, 'glows') - 12, hit(), 1.0)                                 # crash
    hit_(cue(22, 'glows') - 11, chime(), 0.2)
    hit_(cue(22, 'glows') + 4, glock(1046.5, 1.0), 0.22)                    # the old screen still glows: one dry ping
    hit_(cue(22, 'glows') + 18, glock(523.3, 1.2), 0.2)
    mix = music * 0.5 + fx
    mix = mix[: int(total * SR)]
    mix /= np.max(np.abs(mix)) + 1e-9
    return mix * 0.9


def passfolder():
    """The Sony hack: a jaunty D-major pluck bed at 104 bpm that turns minor at the red skull and hollow for the wiper."""
    cue, lines = cues('passfolder')
    F = lambda fr: fr / FPS  # noqa: E731
    end = lines[-1]['endFrame'] + 26
    total = end / FPS + 0.3
    music = bed(total, 104, ['D', 'Bm', 'G', 'A'], quiet=[(F(cue(19, 'sits')), F(cue(19, 'skull')))],
                sections=[(F(lines[8]['startFrame']), ['G', 'A', 'Bm', 'A']),                  # the folder: curious
                          (F(cue(11, 'skull') - 6), ['Bm', 'Em', 'F#m', 'E7']),                # the skull: minor
                          (F(lines[16]['startFrame']), ['D', 'A', 'Bm', 'G']),                 # the movie earns money: relief
                          (F(lines[17]['startFrame']), ['Bm', 'F#m', 'Em', 'Bm'])])            # you see: the mechanism, hollow
    fx = np.zeros_like(music)
    hit_ = lambda fr, sig, v: add(fx, sig, F(fr), v)  # noqa: E731
    wh = lambda fr, d=0.4, v=0.4, up=True: add(fx, whoosh(d, up), max(0, F(fr) - 0.1), v)  # noqa: E731
    # L0 hook: two clicks, the vault door groans open
    hit_(cue(0, 'password') - 2, click(), 0.8)
    hit_(cue(0, 'password') + 6, click(), 0.8)
    wh(22, 0.35, 0.35)
    hit_(cue(0, 'falls') - 6, boing(0.6, 120, 70), 0.5)
    hit_(cue(0, 'falls') + 4, chime(), 0.45)
    # L1-L3 the lobby
    hit_(cue(1, 'release'), glock(1318.5, 0.6), 0.3)
    wh(cue(1, 'release') - 4, 0.45, 0.35)
    hit_(cue(2, 'act'), pizz(147, 0.6), 0.5)
    for fr in (cue(2, 'war') - 3,):
        hit_(fr, hit(), 0.4)
    for k, q in enumerate(['hollywood', 'laughs']):
        hit_(cue(3, q), boing(0.3, 330 + 60 * k, 220), 0.25)
    hit_(cue(3, 'guards'), thud(100), 0.5)
    hit_(cue(3, 'gift'), register(), 0.3)
    wh(cue(3, 'gift') - 6, 0.35, 0.3)
    wh(cue(4, 'adds') - 6, 0.3, 0.3)
    for k in range(5):
        hit_(cue(4, 'clicks') + k * 5, click(), 0.35)                        # he keeps typing
    hit_(cue(5, 'person'), glock(1568, 0.5), 0.3)
    # L6 the email flies, the click
    wh(cue(6, 'sends') - 4, 0.6, 0.45)
    hit_(cue(6, 'click'), click(), 0.9)
    hit_(cue(6, 'click') + 2, chime(), 0.35)
    # L7 tiptoe: soft steps, a squeak of cheese
    for fr in range(cue(7, 'tiptoeing'), cue(7, 'mouse'), 9):
        hit_(fr, step(), 0.2)
    hit_(cue(7, 'cheese'), blip(1500, 2200, 0.12), 0.3)
    # L8-L9 the folder
    hit_(cue(8, 'finds'), glock(1046.5, 0.6), 0.25)
    wh(cue(8, 'spreadsheets') - 10, 0.35, 0.3)
    for k in range(4):
        hit_(cue(8, 'spreadsheets') + k * 7, blip(700 + 120 * k, 1100 + 120 * k, 0.1), 0.25)
    hit_(cue(9, 'wait'), pizz(196, 0.5), 0.5)
    hit_(cue(9, 'keys'), glock(2093, 0.6), 0.25)
    hit_(cue(9, 'password'), boing(0.4, 200, 120), 0.3)
    # L10 files stream: a row of whooshes and blips
    for k in range(10):
        hit_(cue(10, 'copies') + k * 6, blip(900, 500, 0.08), 0.2)
    wh(cue(10, 'copies') - 4, 0.5, 0.3)
    # L11 the red skull
    wh(cue(11, 'then') - 6, 0.5, 0.6, up=False)
    hit_(cue(11, 'skull'), hit(), 0.8)
    hit_(cue(11, 'skull') + 2, siren(), 0.18)
    hit_(cue(11, 'screen') - 2, thud(130), 0.5)                              # the coffee drops
    hit_(cue(11, 'guardians'), glock(523.3, 1.0), 0.25)
    # L12 monitors go dark one row at a time
    for k in range(6):
        hit_(cue(12, '3000') + 24 + k * 17, thud(70 + 8 * k), 0.4)
    wh(cue(12, 'servers') - 4, 0.6, 0.35, up=False)
    # L13 the leaks: paper wings
    for k in range(9):
        hit_(cue(13, 'emails') + k * 6, blip(1800, 2400, 0.05), 0.15)
    wh(cue(13, 'emails') - 6, 0.6, 0.35)
    hit_(cue(13, 'online'), glock(1568, 0.5), 0.2)
    # L14 pens, paper, poster
    for k in range(8):
        hit_(cue(14, 'pens') + k * 5, click(), 0.25)
    hit_(cue(14, 'pulls'), boing(0.5, 300, 100), 0.4)
    hit_(cue(14, 'pulls') + 8, thud(90), 0.5)
    # L15 the FBI
    hit_(cue(15, 'fbi'), glock(784, 0.6), 0.3)
    wh(cue(15, 'code') + 2, 0.35, 0.3)
    hit_(cue(15, 'addresses'), blip(600, 1400, 0.2), 0.35)
    # L16 coins into the bucket
    for k in range(26):
        add(fx, coin(2200 + rng.uniform(-400, 500)), F(cue(16, 'online') - 6 + k * 2.2 + 17) + rng.uniform(0, 0.02), 0.15)
    hit_(cue(16, 'earns'), register(), 0.45)
    # L17 you see: the ring chime, the dive, the key opens doors
    hit_(cue(17, 'you'), chime(), 0.5)
    wh(cue(17, 'stolen') + 4, 0.6, 0.6, up=False)
    for k in range(4):
        hit_(cue(17, 'stolen') + 22 + k * 20, boing(0.3, 250 - 20 * k, 400 - 20 * k), 0.3)
    hit_(cue(17, 'server'), glock(1568, 0.8), 0.3)
    # L18 the wiper scribbles
    wh(cue(18, 'with') - 6, 0.5, 0.45)
    for k in range(22):
        hit_(cue(18, 'wiper') + k * 4, blip(300 + 80 * (k % 2), 400 + 80 * (k % 3), 0.06), 0.18)
    hit_(cue(18, 'page'), glock(523.3, 1.0), 0.2)
    # L19 the ending: the folder opens, the skull grins
    wh(lines[19]['startFrame'] - 8, 0.5, 0.45, up=False)
    hit_(cue(19, 'open'), boing(0.5, 150, 260), 0.35)
    hit_(cue(19, 'skull'), hit(), 0.7)
    hit_(cue(19, 'grins'), siren(), 0.15)
    hit_(cue(19, 'grins') + 4, glock(261.6, 1.4), 0.25)
    mix = music * 0.5 + fx
    mix = mix[: int(total * SR)]
    mix /= np.max(np.abs(mix)) + 1e-9
    return mix * 0.9


def lorenztwice():
    """The Lorenz cipher sent twice: a light 104 bpm G-major pluck bed, a minor turn at the strip desk (twist), curious at
    "You see,", bright at the end. ~8 SFX hits per 10 s cued from the word timings."""
    cue, lines = cues('lorenztwice')
    F = lambda fr: fr / FPS  # noqa: E731
    end = int(json_words_last()) + 42
    total = end / FPS + 0.3
    twist, see, fin = F(lines[12]['startFrame'] - 10), F(lines[17]['startFrame'] - 6), F(lines[23]['startFrame'] - 6)
    music = bed(total, 104, ['G', 'Em', 'C', 'D'], quiet=[(F(cue(11, 'wait')), F(cue(11, 'how')))],
                bright_from=fin, sections=[(twist, ['Em', 'C', 'Am', 'Bm']), (see, ['F', 'G', 'Em', 'Am']), (F(lines[21]['startFrame']), ['C', 'G', 'F', 'G']),
                                           (F(lines[22]['startFrame']), ['Em', 'C', 'Am', 'Bm']), (fin, ['C', 'G', 'Am', 'F'])])
    fx = np.zeros_like(music)
    hit_ = lambda fr, sig, v: add(fx, sig, F(fr), v)  # noqa: E731
    who = lambda fr, d=0.4, v=0.4, up=True: add(fx, whoosh(d, up), max(0, F(fr) - 0.1), v)  # noqa: E731
    # L0 hook: the teleprinter hammers, the tape chatters, a yawn
    for fr in range(0, 128, 6):
        hit_(fr, click(), 0.3)
    who(cue(0, 'by') - 2, 0.35); who(cue(0, 'too') - 4, 0.35, 0.3)
    hit_(cue(0, 'too'), boing(0.5, 150, 90), 0.3)
    hit_(cue(0, 'cost'), pizz(196, 0.5), 0.5)
    # L1-L2: date plate, send key, the cut to Vienna
    who(cue(1, 'august') - 4, 0.35); hit_(cue(1, 'august'), glock(1568, 0.5), 0.3)
    hit_(cue(1, 'sends'), click(), 0.6); who(cue(1, 'sends') - 4, 0.5, 0.4)
    hit_(cue(1, 'vienna'), whistle(0.25, 1800), 0.12)
    hit_(lines[2]['startFrame'], pizz(262, 0.4), 0.5)
    for k in range(6):
        hit_(cue(2, 'garbles') - 20 + k * 4, click(), 0.25)                   # the garbled page crackles
    hit_(cue(2, 'garbles'), boing(0.5, 120, 70), 0.4)
    # L3-L6: pipe, note, groan, wheels, fast typing, two tapes
    who(lines[3]['startFrame'] - 10, 0.45, 0.4)
    hit_(cue(3, 'just'), glock(1318.5, 0.4), 0.22); hit_(cue(3, 'nobody'), pizz(196, 0.5), 0.4)
    hit_(cue(4, 'groans'), boing(0.5, 140, 80), 0.4)
    for k in range(4):
        hit_(cue(4, 'wheel') + k * 5, ratchet(3), 0.3)
    for fr in range(cue(4, 'types'), cue(4, 'again') + 16, 5):
        hit_(fr, click(), 0.25)
    for fr in range(lines[5]['startFrame'], lines[5]['endFrame'], 4):
        hit_(fr, click(), 0.2)
    hit_(cue(5, 'drops'), pizz(330, 0.3), 0.35); hit_(cue(5, 'swaps'), pizz(294, 0.3), 0.35)
    who(lines[6]['startFrame'] - 4, 0.5, 0.45)
    hit_(cue(6, 'costs'), pizz(165, 0.6), 0.5); hit_(cue(6, 'secrets'), glock(1046.5, 0.5), 0.25)
    # L7-L9: the sea crossing, the clerks, the name label, the crate
    who(lines[7]['startFrame'] - 14, 0.6, 0.5)
    for k in range(5):
        hit_(lines[7]['startFrame'] - 6 + k * 14, glock([523.25, 659.25, 783.99, 987.77, 1174.66][k], 0.5), 0.14)
    for fr in range(cue(7, 'british') + 30, cue(7, 'british') + 60, 7):
        hit_(fr, step(), 0.3)
    hit_(cue(8, 'john') - 2, glock(1568, 0.6), 0.3)
    hit_(cue(8, 'never'), pizz(220, 0.5), 0.45)
    who(lines[9]['startFrame'] - 8, 0.4, 0.4)
    hit_(cue(9, 'germans') + 20, hit(), 0.55)                                 # the crate lands
    hit_(cue(9, 'trust'), chime(), 0.3)
    # L10-L11: the skeptic
    for fr in range(lines[10]['startFrame'] - 30, lines[10]['startFrame'] + 6, 7):
        hit_(fr, step(), 0.3)
    hit_(cue(10, 'folds'), boing(0.4, 180, 110), 0.3)
    hit_(cue(10, 'unbreakable'), hit(), 0.4)
    hit_(cue(11, 'wait'), glock(2093, 0.5), 0.2)
    hit_(cue(11, 'seen'), boing(0.5, 300, 200), 0.3)
    # L12-L16: strips slide, the split, guesses, the key unrolls
    who(lines[12]['startFrame'] - 14, 0.6, 0.5, False)
    hit_(cue(12, 'lays'), boing(0.4, 200, 130), 0.3)
    for fr in range(cue(12, 'lays'), cue(12, 'side') + 12, 4):
        hit_(fr, step(), 0.18)
    hit_(cue(12, 'letter'), glock(1318.5, 0.5), 0.25)
    hit_(cue(13, 'match'), glock(1046.5, 0.5), 0.2)
    hit_(cue(13, 'split'), click(), 0.9); hit_(cue(13, 'split') + 2, chime(), 0.3)
    hit_(cue(13, 'lazy'), pizz(196, 0.5), 0.4)
    hit_(cue(14, 'guesses') + 4, glock(1568, 0.4), 0.25); hit_(cue(14, 'another') + 2, glock(1760, 0.4), 0.25)
    for fr in range(cue(14, 'pencil'), cue(14, 'faster') + 30, 3):
        hit_(fr, click(), 0.18)
    who(lines[14]['startFrame'] - 3, 0.4, 0.4)
    hit_(cue(15, 'out'), whoosh(0.9), 0.4)
    for k in range(12):
        hit_(cue(15, 'out') + 4 + k * 7, glock(523.25 * 2 ** ((k % 5) / 5), 0.3), 0.12)
    hit_(cue(15, 'all') + 10, chime(), 0.4)
    hit_(cue(16, 'never'), pizz(147, 0.6), 0.4)
    hit_(cue(16, 'machine'), boing(0.6, 160, 90), 0.3)
    # L17-L22: "You see," dive, ring, tiles, cancel, slides, the tailor
    add(fx, whoosh(0.7, up=False), F(lines[17]['startFrame'] - 8) - 0.1, 0.8)
    hit_(cue(17, 'see'), chime(), 0.45)
    for k in range(10):
        hit_(cue(17, 'adds') + 2 + k * 4, coin(1800 + 120 * k), 0.14)
    hit_(cue(17, 'every'), glock(1568, 0.5), 0.25)
    who(lines[18]['startFrame'] - 3, 0.4, 0.4)
    for k in range(8):
        hit_(cue(18, 'cancel') - 6 + k * 4, glock(1568 - 90 * k, 0.4), 0.14)
    hit_(cue(18, 'cancel') + 20, boing(0.5, 120, 260), 0.3)
    who(lines[19]['startFrame'] - 3, 0.45, 0.4)
    hit_(cue(19, 'two'), glock(1046.5, 0.6), 0.22); hit_(cue(19, 'projector'), click(), 0.5)
    hit_(cue(20, 'unravels'), chime(), 0.4)
    hit_(cue(20, 'key'), glock(2093, 0.6), 0.3)
    who(lines[21]['startFrame'] - 8, 0.5, 0.45)
    hit_(cue(21, 'like'), pizz(262, 0.4), 0.4)
    for k in range(6):
        hit_(cue(21, 'lie') + k * 9, click(), 0.3)                            # stitches
    hit_(cue(21, 'seams'), glock(1318.5, 0.6), 0.3)
    who(lines[22]['startFrame'] - 12, 0.5, 0.45)
    hit_(cue(22, 'others'), pizz(330, 0.4), 0.4)
    hit_(cue(22, 'reconstruct'), glock(1568, 0.5), 0.25)
    # L23: the strips slide into line, the lazy letters light up, the punchline holds clean
    who(lines[23]['startFrame'] - 6, 0.5, 0.4)
    for fr in range(cue(23, 'slide'), cue(23, 'line') + 6, 4):
        hit_(fr, step(), 0.15)
    hit_(cue(23, 'line') + 4, click(), 0.7)
    hit_(cue(23, 'lazy') - 2, chime(), 0.35)
    hit_(cue(23, 'bare'), glock(2093, 0.9), 0.3)
    hit_(cue(23, 'bare') + 4, chime(), 0.45)
    mix = music * 0.5 + fx
    mix = mix[: int(total * SR)]
    mix /= np.max(np.abs(mix)) + 1e-9
    return mix * 0.9


def stuxnet():
    """Stuxnet: a light, sneaky pluck bed at 108 bpm in D minor-ish; the twist (the plant) turns bright, "You see," goes curious,
    the x-ray dive and the burglars get their own progressions, the ending drops to a tense single pulse."""
    cue, lines = cues('stuxnet')
    F = lambda fr: fr / FPS  # noqa: E731
    LS = lambda i: lines[i]['startFrame']  # noqa: E731
    end = lines[-1]['endFrame'] + 22
    total = end / FPS + 0.3
    music = bed(total, 108, ['Am', 'F', 'C', 'G'], bright_from=F(LS(10)),
                sections=[(F(LS(1)), ['F', 'G', 'Em', 'Am']),            # "You see,": curious
                          (F(LS(6)), ['Dm', 'Am', 'E7', 'Am']),          # the stolen stamp: escalation
                          (F(LS(10)), ['C', 'G', 'Am', 'F']),            # the twist: bright and busy
                          (F(LS(12)), ['Em', 'Am', 'Dm', 'E7']),         # x-ray dive
                          (F(LS(13)), ['C', 'Am', 'F', 'G']),            # the burglars: sneaky
                          (F(LS(15)), ['Am', 'Dm', 'E7', 'Am'])],        # the machines die
                quiet=[(F(cue(16, 'apart') + 2), F(end - 6))])
    fx = np.zeros_like(music)
    hit_ = lambda fr, sig, v: add(fx, sig, max(0.0, F(fr)), v)  # noqa: E731
    wh = lambda fr, d=0.35, v=0.4, up=True: add(fx, whoosh(d, up), max(0.0, F(fr) - 0.1), v)  # noqa: E731
    # L0 hook: the drive slides in, a click, the centrifuges rattle, a crack, the NORMAL screen chimes
    hit_(cue(0, 'slid') + 3, click(), 0.8)
    for k in range(6):
        hit_(cue(0, 'and') + 2 + k * 5, shaker(0.05), 0.35)
    wh(cue(0, 'and') - 9, 0.45, 0.45)
    hit_(cue(0, 'shredded'), hit(), 0.7)
    wh(cue(0, 'every') - 6, 0.3, 0.35)
    hit_(cue(0, 'fine'), chime(), 0.35)
    # L1: the ring draws, pull back, the phone
    hit_(LS(1), glock(1568, 0.6), 0.35)
    wh(cue(1, 'antivirus') - 34, 0.5, 0.45, up=False)
    hit_(cue(1, 'call') - 3, ratchet(5, 0.05), 0.4)
    # L2: the monitor reboots (blips)
    for k in range(4):
        hit_(LS(2) + 8 + k * 24, blip(), 0.3)
    hit_(cue(2, 'keep'), pizz(196, 0.4), 0.4)
    # L3-L5: the laugh, the snicker, the plug slides out, the code scrolls
    hit_(LS(3), pizz(262, 0.3), 0.5)
    for k in range(5):
        hit_(LS(3) + 6 + k * 9, shaker(0.1), 0.4)
    hit_(cue(4, 'genius') - 2, boing(0.4, 200, 120), 0.4)
    wh(LS(5) - 6, 0.35, 0.35)
    for k in range(5):
        hit_(cue(5, 'opens') + k * 5, click(), 0.3)
    # L6-L7: the stamp glows, four holes open
    hit_(cue(6, 'stamp') - 2, chime(), 0.5)
    wh(cue(6, 'stolen') - 3, 0.5, 0.4, up=False)
    for k in range(4):
        hit_(cue(7, '4') + k * 9, thud(), 0.45)
    hit_(cue(7, 'nobody'), pizz(220, 0.4), 0.4)
    # L8: the worm races and hops, stops at the Siemens box
    wh(LS(8) - 2, 0.7, 0.5)
    for k in range(5):
        hit_(cue(8, 'worm') + 6 + k * 11, blip(700, 1100, 0.1), 0.35)
    hit_(cue(8, 'siemens') + 2, glock(1318.5, 0.6), 0.4)
    hit_(cue(8, 'siemens') + 4, thud(), 0.5)
    # L9-L10: the scratch, the hand-over, the guard chews
    hit_(cue(9, 'wait'), glock(1760, 0.5), 0.3)
    wh(LS(10) - 8, 0.5, 0.45)
    hit_(cue(10, 'rides'), step(), 0.35)
    hit_(cue(10, 'rides') + 14, step(), 0.35)
    hit_(cue(10, 'into') + 8, click(), 0.8)
    for k in range(4):
        hit_(cue(10, 'natanz') + k * 6, shaker(0.06), 0.3)
    # L11: the whip to the dial, the needle climbs, past safe
    wh(LS(11) - 8, 0.4, 0.5)
    add(fx, whistle(1.0, 900), F(cue(11, 'spins')), 0.12)
    hit_(cue(11, 'way'), siren(), 0.25)
    hit_(cue(11, 'way') + 2, hit(), 0.6)
    # L12: the x-ray dive
    wh(LS(12) - 16, 0.6, 0.6, up=False)
    for k in range(6):
        hit_(cue(12, 'records') + k * 8, blip(1200, 1700, 0.08), 0.25)
    # L13: the monitor, the reveal, tiptoe steps
    wh(cue(13, 'like') - 6, 0.5, 0.45, up=False)
    hit_(LS(13), chime(), 0.3)
    for fr in range(cue(13, 'burglars') - 6, cue(13, 'past') + 10, 12):
        hit_(fr, pizz(147, 0.2), 0.3)
    # L14-L15: the engineer shrugs, the cylinders crack one by one
    hit_(cue(14, 'blame'), pizz(196, 0.5), 0.4)
    for k in range(8):
        hit_(LS(15) + 4 + k * 5, hit(), 0.3 + 0.04 * k)
    hit_(cue(15, 'die'), thud(), 0.6)
    # L16: a low hum, then the last one bursts
    hit_(cue(16, 'green'), chime(), 0.3)
    add(fx, whoosh(0.9), F(cue(16, 'spins')), 0.4)
    hit_(cue(16, 'apart') - 1, hit(), 1.0)
    hit_(cue(16, 'apart') + 1, boing(0.6, 160, 70), 0.5)
    hit_(cue(16, 'apart') + 16, glock(2093, 1.0), 0.3)
    mix = music * 0.5 + fx
    mix = mix[: int(total * SR)]
    mix /= np.max(np.abs(mix)) + 1e-9
    return mix * 0.9


def pantherdrive():
    """Panther final drive: a new light ukulele-ish bed in F at 104 bpm (F Dm Am G), minor doubt at the spin, a curious turn for
    the x-ray, a bright turn for the coat hook, and a tense cadence for the ending; foley cued from the word timings."""
    cue, lines = cues('pantherdrive')
    F = lambda fr: fr / FPS  # noqa: E731
    LS = lambda i: lines[i]['startFrame']  # noqa: E731
    end = lines[-1]['endFrame'] + 22
    total = end / FPS + 0.3
    music = bed(total, 104, ['F', 'Dm', 'Am', 'G'], quiet=[(F(cue(11, 'crack')), F(cue(11, 'crack') + 12))],
                sections=[(F(LS(10)), ['Dm', 'Am', 'E7', 'Am']),            # the twist: the driver spins
                          (F(LS(12) - 6), ['F', 'G', 'Em', 'Am']),          # "You see,": curious
                          (F(LS(14)), ['C', 'G', 'Am', 'F']),               # the coat hook: bright and silly
                          (F(LS(15)), ['F', 'G', 'Em', 'Am']),
                          (F(LS(16)), ['F', 'Dm', 'Am', 'G']),              # back to the yard
                          (F(LS(22)), ['Am', 'Dm', 'E7', 'Am'])])           # the ending: tense
    fx = np.zeros_like(music)
    hit_ = lambda fr, sig, v: add(fx, sig, F(fr), v)  # noqa: E731
    wh = lambda fr, d=0.35, v=0.4, up=True: add(fx, whoosh(d, up), max(0, F(fr) - 0.1), v)  # noqa: E731
    # L0: the gasp, the dive into the gear, the tooth snaps
    hit_(2, hit(), 0.5)
    wh(52, 0.4, 0.45)
    wh(cue(0, 'until'), 0.5, 0.6, up=False)
    for k in range(5):
        hit_(cue(0, 'until') + 12 + k * 7, glock([523.25, 659.25, 783.99, 880.0, 987.8][k], 0.4), 0.1)
    hit_(cue(0, 'snapped') - 1, click(), 0.9)
    hit_(cue(0, 'snapped'), hit(), 0.6)
    # L1: Panthers roll in
    for fr in range(cue(1, 'panthers'), cue(1, 'trouble'), 9):
        hit_(fr, thud(70), 0.18)
    wh(cue(1, 'about') - 3, 0.5, 0.4)
    hit_(cue(1, 'many'), pizz(196, 0.5), 0.5)
    # L2: the mechanic walks in, the lantern clinks
    for fr in range(cue(2, 'picture') + 6, cue(2, 'crawling') + 20, 8):
        hit_(fr, step(), 0.3)
    hit_(cue(2, 'lantern'), glock(1568, 0.6), 0.3)
    # L3-L4: the driver laughs, the nap
    hit_(cue(3, 'laughs'), boing(0.4, 260, 180), 0.3)
    for fr in range(cue(3, 'tank'), cue(3, 'lantern'), 13):
        hit_(fr, blip(900 + (fr % 5) * 60, 1300, 0.08), 0.2)
    hit_(cue(4, 'another'), pizz(262, 0.4), 0.45)
    hit_(cue(4, 'nap'), boing(0.6, 140, 90), 0.3)
    # L5-L6: bolts, oil, the gear comes out
    hit_(cue(5, 'unbolts'), whoosh(0.4), 0.3)
    for k in range(4):
        hit_(cue(5, 'unbolts') + 4 + k * 5, click(), 0.6)
    hit_(cue(5, 'oil'), blip(400, 200, 0.2), 0.4)
    hit_(cue(6, 'pulls'), boing(0.5, 200, 120), 0.35)
    hit_(cue(6, 'gear'), glock(1046.5, 0.8), 0.3)
    # L7-L8: tanks limp in, the tally marks
    wh(cue(7, 'then') - 4, 0.4, 0.35)
    for fr in range(cue(7, 'then'), cue(7, 'third') + 20, 11):
        hit_(fr, thud(60), 0.2)
    hit_(cue(7, 'then', 1), pizz(233, 0.4), 0.4)
    for k in range(7):
        hit_(cue(8, 'field') + k * 6, click(), 0.4)
    hit_(cue(8, 'dead'), glock(2093, 0.6), 0.25)
    # L9-L11: "Wait", the spin, Crack
    hit_(cue(9, 'wait'), pizz(330, 0.4), 0.5)
    hit_(cue(9, 'stop'), boing(0.4, 240, 140), 0.3)
    wh(cue(10, 'back') - 2, 0.5, 0.45)
    for fr in range(cue(10, 'spins') - 14, cue(11, 'crack'), 6):
        hit_(fr, shaker(0.05), 0.5)
    add(fx, whoosh(1.2), F(cue(10, 'spins') - 14), 0.4)
    hit_(cue(11, 'crack'), hit(), 0.9)
    hit_(cue(11, 'crack') - 1, click(), 1.0)
    for fr in range(cue(11, 'walks'), cue(11, 'holding'), 9):
        hit_(fr, step(), 0.3)
    hit_(cue(11, 'holding'), glock(1318.5, 0.6), 0.3)
    # L12-L13: the x-ray dive, the red ring, the tooth bends
    add(fx, whoosh(0.7, up=False), F(LS(12)) - 0.2, 0.7)
    hit_(cue(12, 'see'), chime(), 0.5)
    for k in range(8):
        hit_(cue(12, 'final') + k * 11, glock([523.25, 659.25, 783.99, 880.0][k % 4], 0.4), 0.1)
    hit_(cue(12, 'every'), pizz(196, 0.4), 0.4)
    hit_(cue(13, 'design'), boing(0.6, 150, 100), 0.35)
    hit_(cue(13, 'steel'), click(), 0.5)
    # L14: the coat hook
    hit_(LS(14), pizz(523.25, 0.5), 0.45)
    hit_(cue(14, 'bricks'), thud(110), 0.35)
    hit_(cue(14, 'hook'), boing(0.7, 260, 120), 0.4)
    # L15-L16: the tracks pull apart
    add(fx, whoosh(0.5), F(LS(15)) - 0.1, 0.4)
    for fr in range(cue(15, 'twisting'), LS(16) - 6, 9):
        hit_(fr, ratchet(5, 0.04), 0.3)
    hit_(cue(16, 'shrugs'), pizz(262, 0.4), 0.4)
    hit_(cue(16, 'its'), glock(1568, 0.6), 0.3)
    # L17-L19: the train, the T-34s, the queue
    add(fx, whoosh(0.4), F(LS(17)) - 0.15, 0.6)
    for k in range(3):
        hit_(LS(17) + 6 + k * 16, thud(90), 0.35)
    hit_(cue(17, 'late'), register(), 0.3)
    for fr in range(LS(18) + 6, LS(19) - 8, 10):
        hit_(fr, thud(75), 0.15)
    add(fx, whoosh(0.5), F(LS(18)) - 0.1, 0.4)
    hit_(LS(19), glock(1568, 0.7), 0.35)
    for k in range(4):
        hit_(LS(19) + 16 + k * 10, step(), 0.25)
    # L20-L22: the wide turn, the helpless shrug, the shear, the stop
    add(fx, whoosh(0.6), F(LS(20)) - 0.1, 0.45)
    for fr in range(LS(20) + 4, cue(21, 'helps') - 4, 10):
        hit_(fr, thud(65), 0.15)
    hit_(cue(21, 'helps'), pizz(233, 0.4), 0.35)
    add(fx, whoosh(0.7, up=False), F(LS(22)) - 0.2, 0.6)
    hit_(cue(22, 'shears') - 1, click(), 1.0)
    hit_(cue(22, 'shears'), hit(), 0.9)
    hit_(cue(22, 'shears') + 2, siren(0.5), 0.12)
    hit_(cue(22, 'stop'), hit(), 1.0)
    hit_(cue(22, 'stop') + 3, boing(0.5, 130, 70), 0.4)
    mix = music * 0.5 + fx
    mix = mix[: int(total * SR)]
    mix /= np.max(np.abs(mix)) + 1e-9
    return mix * 0.9


def cuckooegg():
    """Cliff Stoll and the 75-cent hacker: a light D-major bed at 104 bpm, curious on the switches, a minor turn at the twist."""
    cue, lines = cues('cuckooegg')
    F = lambda fr: fr / FPS  # noqa: E731
    end = lines[-1]['endFrame'] + 26
    total = end / FPS + 0.3
    music = bed(total, 104, ['D', 'Bm', 'G', 'A'], quiet=[(F(cue(7, 'gone')), F(cue(8, 'wait')))],
                bright_from=F(lines[14]['startFrame']),
                sections=[(F(lines[4]['startFrame']), ['Bm', 'G', 'D', 'A']),                 # the FBI shrugs: a little low
                          (F(lines[9]['startFrame']), ['G', 'A', 'F#m', 'Bm']),               # "You see,": curious
                          (F(lines[11]['startFrame']), ['Bm', 'G', 'Em', 'A']),               # the twist: scheming
                          (F(lines[14]['startFrame']), ['D', 'A', 'G', 'D'])])                # the letter: pleased
    fx = np.zeros_like(music)
    h = lambda fr, sig, v: add(fx, sig, F(fr), v)  # noqa: E731
    # hook: the coin, the sleeping bag, the techs gasp
    h(2, thud(120), 0.5)
    h(cue(0, 'sleeps'), glock(1046.5, 0.6), 0.22)
    add(fx, whoosh(0.35), F(cue(0, 'catch') - 12), 0.4)
    h(cue(0, 'catch'), pizz(392, 0.4), 0.4)
    h(cue(0, '$'), coin(2400), 0.35)
    h(cue(0, '$') + 2, chime(), 0.3)
    # the lab, the ledger
    add(fx, whoosh(0.4), F(cue(1, 'cliff') - 4), 0.35)
    for fr in range(cue(1, 'runs') + 12, cue(1, 'lab'), 8):
        h(fr, step(), 0.25)
    add(fx, whoosh(0.5, up=False), F(cue(1, 'lab') - 6), 0.6)                          # wipe to accounting
    h(cue(1, 'bill'), click(), 0.5)
    h(cue(1, 'off'), pizz(294, 0.5), 0.5)
    h(cue(1, '$'), coin(2600), 0.4)
    for k in range(5):
        h(cue(1, 'bill') + 6 + k * 30, click(), 0.12)                                  # ticking clock
    h(cue(2, 'shrugs'), boing(0.4, 300, 180), 0.3)
    h(cue(2, '$'), blip(900, 600), 0.3)
    add(fx, whoosh(0.3), F(cue(2, 'pay') - 3), 0.4)
    h(cue(2, 'pay') + 16, coin(1900), 0.5)                                             # the coin lands
    h(cue(2, 'go'), boing(0.5, 260, 400), 0.3)                                         # the techs laugh
    h(cue(2, 'home'), boing(0.5, 300, 520), 0.25)
    add(fx, whoosh(0.5, up=False), F(lines[3]['startFrame'] - 8), 0.6)
    # the green screens, the FBI
    for k in range(7):
        h(cue(3, 'digs') + k * 6, click(), 0.22)
    h(cue(3, 'sneaking'), pizz(185, 0.6), 0.6)                                         # the shadow on the monitor
    h(cue(3, 'sneaking') + 3, glock(740, 0.7), 0.16)
    h(cue(4, 'calls'), click(), 0.5)
    h(cue(4, 'fbi'), hit(), 0.4)
    h(cue(4, 'small'), boing(0.6, 400, 120), 0.35)                                     # deflates
    add(fx, whoosh(0.5, up=False), F(lines[5]['startFrame'] - 8), 0.6)
    # the printers
    for k in range(4):
        h(cue(5, 'wires') + k * 14, click(), 0.4)
    for fr in range(cue(5, 'each'), cue(5, 'paper') + 20, 3):
        h(fr, ratchet(2, 0.02), 0.18)
    h(cue(5, 'paper'), chime(), 0.3)
    # the night: the beeper, the tumble, the race
    h(cue(6, 'beeper'), whistle(0.12, 2000), 0.2)
    for k in range(5):
        h(cue(6, 'beeper') + 2 + k * 8, whistle(0.1, 2400), 0.22)
    h(cue(6, 'screams'), boing(0.5, 500, 120), 0.5)
    add(fx, whoosh(0.35), F(cue(6, 'hacker') - 6), 0.5)
    for fr in range(cue(6, 'hacker'), cue(7, 'races') - 4, 4):
        h(fr, ratchet(2, 0.02), 0.2)
    for fr in range(cue(7, 'races') + 4, cue(7, 'but'), 6):
        h(fr, step(), 0.35)
    h(cue(7, 'but'), hit(), 0.6)                                                       # he slams in
    h(cue(7, 'gone'), pizz(147, 0.7), 0.5)
    h(cue(8, 'wait'), blip(500, 800, 0.2), 0.3)
    h(cue(8, 'trace'), boing(0.4, 330, 260), 0.25)
    # You see, the dive
    add(fx, whoosh(0.7, up=False), F(cue(9, 'you') - 8), 0.8)
    h(cue(9, 'see') - 1, chime(), 0.45)                                                # the red ring
    for k in range(10):
        h(cue(9, 'hops') + k * 11, glock([587.3, 659.3, 740.0, 880.0][k % 4], 0.4), 0.14)
    h(cue(9, 'each'), click(), 0.4)
    h(cue(9, 'trace'), pizz(440, 0.5), 0.4)
    for k in range(9):
        h(cue(10, 'note') - 4 + k * 5, blip(700 + 40 * k, 900 + 40 * k, 0.08), 0.2)   # the note hops
    h(cue(10, 'desks') + 2, boing(0.5, 500, 100), 0.35)
    # the twist
    add(fx, whoosh(0.5, up=False), F(lines[11]['startFrame'] - 8), 0.6)
    h(cue(11, 'stay'), pizz(220, 0.5), 0.5)
    for k in range(10):
        h(cue(11, 'invents') + k * 7, thud(140 + 10 * k), 0.22)                        # the stack grows
    h(cue(11, 'hundreds') + 6, hit(), 0.5)
    add(fx, whoosh(0.5, up=False), F(lines[12]['startFrame'] - 8), 0.6)
    for fr in range(cue(12, 'reads'), cue(12, 'hours') + 20, 5):
        h(fr, click(), 0.14)
    for k in range(9):
        h(cue(12, 'crawls') - 40 + k * 7, blip(800 + 60 * k, 1000 + 60 * k, 0.1), 0.18)
    h(cue(12, 'closer'), chime(), 0.3)
    h(cue(13, 'germany'), hit(), 0.5)
    h(cue(13, 'germany') + 2, glock(1318.5, 0.7), 0.3)
    h(cue(13, 'secrets'), pizz(165, 0.7), 0.5)
    h(cue(13, 'kgb'), hit(), 0.7)
    h(cue(13, 'kgb') + 2, boing(0.6, 220, 90), 0.35)
    add(fx, whoosh(0.5, up=False), F(lines[14]['startFrame'] - 8), 0.6)
    h(cue(14, 'letter'), click(), 0.3)
    h(cue(14, 'mail'), glock(1568, 0.5), 0.3)
    h(cue(14, 'asking'), blip(600, 1200), 0.3)
    h(cue(14, 'copies'), boing(0.5, 300, 520), 0.3)                                    # the techs laugh
    add(fx, whoosh(0.5, up=False), F(lines[15]['startFrame'] - 8), 0.6)
    h(cue(15, 'sits'), pizz(147, 0.8), 0.4)
    for fr in range(cue(15, 'printer'), cue(15, 'keystroke') + 16, 3):
        h(fr, ratchet(2, 0.02), 0.2)
    h(cue(15, 'keystroke') + 8, chime(), 0.4)
    mix = music * 0.5 + fx
    mix = mix[: int(total * SR)]
    mix /= np.max(np.abs(mix)) + 1e-9
    return mix * 0.9


def json_words_last():
    import json
    return json.load(open(os.path.join(VOICE, 'lorenztwice.words.json')))[-1]['f']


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
