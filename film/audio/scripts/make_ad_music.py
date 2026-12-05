"""Original music bed for the 33 s "What's the usual?" ad (src/ad/UsualAd.tsx).

    python audio/scripts/make_ad_music.py  ->  audio/score/ad-music.wav

Synthesised from scratch (numpy): no samples, no licensing. 137 BPM, so one bar = 1.75 s and
the dish cards (3.5 s each) land on every second bar. Groove starts as the logo settles (3.5 s).
"""
from pathlib import Path

import numpy as np
import soundfile as sf

SR = 48000
DUR = 33.0
BPM = 137.0
BEAT = 60 / BPM
START = 3.5  # groove start (s), = Line scene
END_HIT = 27.0 + 18 / 30  # lime dot lands in the end card
OUT = Path(__file__).resolve().parents[2] / "audio/score/ad-music.wav"
rng = np.random.default_rng(7)
N = int(SR * DUR)
L = np.zeros(N)
R = np.zeros(N)


def add(sig, t, pan=0.0, gain=1.0):
    i = int(t * SR)
    if i >= N:
        return
    sig = sig[: N - i] * gain
    L[i : i + len(sig)] += sig * np.sqrt(0.5 * (1 - pan))
    R[i : i + len(sig)] += sig * np.sqrt(0.5 * (1 + pan))


def env(n, a=0.005, d=0.3):
    t = np.arange(n) / SR
    return np.minimum(1, t / a) * np.exp(-t / d)


def hz(m):
    return 440 * 2 ** ((m - 69) / 12)


def kick():
    n = int(0.35 * SR)
    t = np.arange(n) / SR
    f = 50 + 90 * np.exp(-t * 30)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * env(n, 0.002, 0.12)


def shaker():
    n = int(0.06 * SR)
    x = rng.standard_normal(n)
    x = np.diff(np.concatenate([[0], x]))  # crude high-pass
    return x * env(n, 0.003, 0.018) * 0.25


def clap():
    n = int(0.2 * SR)
    x = rng.standard_normal(n)
    e = sum(env(n, 0.001, 0.01) * (np.arange(n) >= int(k * 0.011 * SR)) for k in range(3)) + env(n, 0.002, 0.06)
    return np.diff(np.concatenate([[0], x])) * e * 0.35


def pluck(m, d=0.45):
    n = int(d * 2.2 * SR)
    t = np.arange(n) / SR
    f = hz(m)
    s = np.sin(2 * np.pi * f * t) + 0.4 * np.sin(2 * np.pi * 2 * f * t) * np.exp(-t * 9) + 0.15 * np.sin(2 * np.pi * 3 * f * t) * np.exp(-t * 14)
    return s * env(n, 0.004, d)


def bass(m, d):
    n = int(d * SR)
    t = np.arange(n) / SR
    f = hz(m)
    s = np.tanh(1.6 * (np.sin(2 * np.pi * f * t) + 0.3 * np.sin(2 * np.pi * 2 * f * t)))
    return s * np.minimum(1, t / 0.01) * np.minimum(1, (d - t) / 0.03).clip(0, 1)


def pad(ms, d):
    n = int(d * SR)
    t = np.arange(n) / SR
    s = sum(np.sin(2 * np.pi * hz(m) * t * (1 + dt)) for m in ms for dt in (-0.003, 0.003))
    return s / (2 * len(ms)) * np.minimum(1, t / 0.6) * np.minimum(1, (d - t) / 0.8).clip(0, 1)


# D major-ish loop: Dmaj7 – Bm7 – Gmaj7 – A6, one bar each
CHORDS = [[62, 66, 69, 73], [59, 62, 66, 69], [55, 59, 62, 66], [57, 61, 64, 66]]
ROOTS = [38, 35, 43, 45]
BAR = 4 * BEAT

# Intro: soft pop for the dot, swell into the logo
add(pluck(86, 0.25), 0.0, 0, 0.35)
add(pad([62, 66, 69, 74], 3.6), 0.0, 0, 0.18)
add(pluck(74, 0.6), 1.5, -0.2, 0.25)
add(pluck(81, 0.6), 2.1, 0.2, 0.22)

bars = int((END_HIT - START) / BAR) + 1
for b in range(bars):
    t0 = START + b * BAR
    c = b % 4
    for k in range(4):  # kick on 1 and 3, clap on 2 and 4
        tb = t0 + k * BEAT
        if tb >= END_HIT - 0.05:
            break
        if k in (0, 2):
            add(kick(), tb, 0, 0.8)
        else:
            add(clap(), tb, 0.1, 0.55 if b > 1 else 0.0)
    for k in range(8):
        tb = t0 + k * BEAT / 2
        if tb < END_HIT - 0.05:
            add(shaker(), tb, 0.35, 1.0 if k % 2 else 0.6)
    for k, (on, d) in enumerate([(0, 1.5), (1.5, 1.0), (2.5, 1.5)]):
        tb = t0 + on * BEAT
        if tb < END_HIT - 0.05:
            add(bass(ROOTS[c], d * BEAT * 0.9), tb, 0, 0.32)
    for k, on in enumerate([0, 0.75, 1.5, 2.5, 3.25]):  # syncopated chord plucks
        tb = t0 + on * BEAT
        if tb < END_HIT - 0.05:
            for j, m in enumerate(CHORDS[c]):
                add(pluck(m + 12, 0.22), tb, -0.3 + 0.2 * j, 0.09)
    add(pad(CHORDS[c], BAR + 0.4), t0, 0, 0.08)

# Riser into the end card, then the dot hit and a ringing chord
n = int(1.8 * SR)
t = np.arange(n) / SR
riser = rng.standard_normal(n) * (t / t[-1]) ** 2 * 0.12
add(np.diff(np.concatenate([[0], riser])), END_HIT - 1.8, 0, 1.0)
add(kick(), END_HIT, 0, 0.9)
add(pluck(86, 0.4), END_HIT, 0, 0.4)
for j, m in enumerate([62, 66, 69, 73, 78]):
    add(pluck(m + 12, 1.6), END_HIT + 0.02 * j, -0.4 + 0.2 * j, 0.12)
add(pad([50, 62, 66, 69, 73], DUR - END_HIT), END_HIT, 0, 0.2)

mix = np.stack([L, R], 1)
fade = int(0.8 * SR)
mix[-fade:] *= np.linspace(1, 0, fade)[:, None]
mix /= np.abs(mix).max() / 0.9
OUT.parent.mkdir(parents=True, exist_ok=True)
sf.write(OUT, mix.astype(np.float32), SR, subtype="PCM_24")
print(OUT, f"{DUR}s")
