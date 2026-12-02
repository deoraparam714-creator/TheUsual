"""Original score for the film, synthesised from scratch (no samples, no third-party audio).

Arc, keyed to src/data/timing.json:
  hook, problem, why now   sparse, low-passed pad in B minor; a single bell-like note on "Lunch."
  reveal + clean standard  the filter opens, the harmony lifts to G and D, an electric-piano figure enters
  how it works             gentle momentum: plucked arpeggio, soft pulse and sub (84 bpm)
  validation               pulse drops out (a calm, honest moment)
  economics + market       momentum returns
  capital + team           pad and piano only
  close                    G - Asus4 - A, resolving to D(add9) exactly on "The usual."

    python make_score.py        -> audio/score/score.wav (48 kHz stereo)
"""

from __future__ import annotations

import json
from pathlib import Path

import numpy as np
import soundfile as sf
from scipy.signal import butter, fftconvolve, sosfilt

ROOT = Path(__file__).resolve().parents[2]
TIMING = json.loads((ROOT / "src/data/timing.json").read_text(encoding="utf-8"))
OUT = ROOT / "audio/score/score.wav"
SR = 48000
BPM = 84
BEAT = 60 / BPM
RNG = np.random.default_rng(7)

DUR = TIMING["seconds"]
N = int(DUR * SR) + SR * 4
scene = {s["id"]: s for s in TIMING["scenes"]}
line = {l["id"]: l for l in TIMING["lines"]}

NOTE = {n: i for i, n in enumerate(["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"])}


def hz(name: str) -> float:
    pitch, octave = name[:-1], int(name[-1])
    return 440.0 * 2 ** ((NOTE[pitch] + 12 * (octave + 1) - 69) / 12)


def lp(x: np.ndarray, cutoff: float, order: int = 2) -> np.ndarray:
    return sosfilt(butter(order, cutoff, "low", fs=SR, output="sos"), x)


def hp(x: np.ndarray, cutoff: float, order: int = 2) -> np.ndarray:
    return sosfilt(butter(order, cutoff, "high", fs=SR, output="sos"), x)


def env_adsr(n: int, a: float, r: float) -> np.ndarray:
    e = np.ones(n, dtype=np.float32)
    na, nr = min(n, int(a * SR)), min(n, int(r * SR))
    if na:
        e[:na] = np.sin(np.linspace(0, np.pi / 2, na)) ** 2
    if nr:
        e[-nr:] *= np.cos(np.linspace(0, np.pi / 2, nr)) ** 2
    return e


L = np.zeros(N, dtype=np.float32)
R = np.zeros(N, dtype=np.float32)


def add(sig: np.ndarray, t: float, gain: float, pan: float = 0.0) -> None:
    i = int(t * SR)
    if i >= N:
        return
    sig = sig[: N - i]
    gl, gr = np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)
    L[i:i + len(sig)] += sig * gain * gl
    R[i:i + len(sig)] += sig * gain * gr


# ---------- instruments ----------

def pad_note(f: float, dur: float, bright: float) -> np.ndarray:
    """Warm pad: detuned soft-triangle voices, slow swell, low-passed."""
    n = int((dur + 2.5) * SR)
    t = np.arange(n) / SR
    out = np.zeros(n, dtype=np.float64)
    for cents in (-7, 0, 6):
        fd = f * 2 ** (cents / 1200)
        ph = RNG.uniform(0, 2 * np.pi)
        for k in (1, 2, 3, 5, 7):
            if fd * k > 5000:
                break
            amp = 1 / k ** 1.6
            out += amp * np.sin(2 * np.pi * fd * k * t + ph * k)
    vib = 1 + 0.15 * np.sin(2 * np.pi * 0.21 * t + RNG.uniform(0, 6))
    out = lp(out * vib, 500 + 2600 * bright)
    return (out * env_adsr(n, 1.8, 2.6) / 6).astype(np.float32)


def ep_note(f: float, length: float = 3.2) -> np.ndarray:
    """Electric-piano tone by 2-operator FM, with a faint tine."""
    n = int(length * SR)
    t = np.arange(n) / SR
    index = 0.25 + 2.2 * np.exp(-t * 5)
    mod = np.sin(2 * np.pi * f * t)
    body = np.sin(2 * np.pi * f * t + index * mod)
    tine = 0.12 * np.sin(2 * np.pi * f * 7.0 * t) * np.exp(-t * 18)
    amp = np.exp(-t * (1.1 + f / 900)) * (1 - np.exp(-t * 400))
    return lp((body + tine) * amp, 5200).astype(np.float32)


def pluck(f: float, length: float = 1.6, damp: float = 0.996) -> np.ndarray:
    """Karplus-Strong string, processed one delay-line block at a time."""
    n = int(length * SR)
    p = max(2, int(SR / f))
    buf = lp(RNG.uniform(-1, 1, p + 1), min(SR / 2 - 100, f * 6))
    out = np.zeros(n + p + 1, dtype=np.float64)
    out[: p + 1] = buf
    i = p + 1
    while i < len(out):
        # y[k] = damp * (y[k-p] + y[k-p-1]) / 2; every input of a p-long block is already known.
        j = min(i + p, len(out))
        out[i:j] = damp * 0.5 * (out[i - p:j - p] + out[i - p - 1:j - p - 1])
        i = j
    out = out[:n] * env_adsr(n, 0.004, 0.25)
    return lp(out, 3800).astype(np.float32)


def kick() -> np.ndarray:
    n = int(0.5 * SR)
    t = np.arange(n) / SR
    f = 46 + 50 * np.exp(-t * 28)
    ph = 2 * np.pi * np.cumsum(f) / SR
    return (np.sin(ph) * np.exp(-t * 8.5)).astype(np.float32)


def shaker() -> np.ndarray:
    n = int(0.07 * SR)
    t = np.arange(n) / SR
    return hp(RNG.normal(0, 1, n) * np.exp(-t * 70), 6500).astype(np.float32)


def swell(length: float) -> np.ndarray:
    """Soft filtered-noise rise that lands on a downbeat (used before reveals)."""
    n = int(length * SR)
    x = lp(hp(RNG.normal(0, 1, n), 300), 2400)
    e = (np.linspace(0, 1, n) ** 2.6)
    e[-int(0.06 * SR):] *= np.linspace(1, 0, int(0.06 * SR))
    return (x * e).astype(np.float32)


# ---------- harmony ----------
CH = {
    "Bm9":    ["B2", "F#3", "A3", "C#4", "D4"],
    "Gmaj7":  ["G2", "D3", "F#3", "B3", "D4"],
    "D/F#":   ["F#2", "D3", "A3", "D4", "E4"],
    "Em9":    ["E2", "B2", "G3", "D4", "F#4"],
    "Gmaj9":  ["G2", "D3", "B3", "F#4", "A4"],
    "Dadd9":  ["D2", "A2", "F#3", "E4", "A4"],
    "A/C#":   ["C#3", "A3", "E4", "B4"],
    "Bm7":    ["B2", "F#3", "A3", "D4", "F#4"],
    "Asus4":  ["A2", "E3", "A3", "D4", "E4"],
    "A":      ["A2", "E3", "A3", "C#4", "E4"],
    "Dfinal": ["D2", "A2", "D3", "F#3", "A3", "E4", "A4"],
}


def chords(seq: list[str], t0: float, t1: float, bright: float, gain: float) -> list[tuple[str, float, float]]:
    step = (t1 - t0) / len(seq)
    out = []
    for i, c in enumerate(seq):
        a = t0 + i * step
        for nname in CH[c]:
            g = gain * (0.55 if int(nname[-1]) <= 2 else 1.0)   # thinner bass voicing
            add(pad_note(hz(nname), step + 0.4, bright), a, g, pan=RNG.uniform(-0.35, 0.35))
        out.append((c, a, step))
    return out


def arp(chordlist, pattern, gain, instrument, every=0.5, octave_up=True, pan_w=0.4):
    for c, a, step in chordlist:
        notes = [n for n in CH[c] if int(n[-1]) >= 3]
        steps = int(round(step / (BEAT * every)))
        for s in range(steps):
            k = pattern[s % len(pattern)]
            nn = notes[k % len(notes)]
            f = hz(nn) * (2 if octave_up and int(nn[-1]) < 4 else 1)
            t = a + s * BEAT * every
            sig = instrument(f)
            add(sig, t, gain * (0.85 + 0.3 * RNG.random()), pan=pan_w * (1 if s % 2 else -1))


def pulse(t0: float, t1: float, gain_k: float, gain_s: float, roots: list[tuple[str, float, float]] | None = None) -> None:
    t = np.ceil(t0 / BEAT) * BEAT
    k, s = kick(), shaker()
    b = 0
    while t < t1 - 0.05:
        fade_in = min(1.0, (t - t0) / 3.0)
        fade_out = min(1.0, (t1 - t) / 2.0)
        g = fade_in * fade_out
        if b % 2 == 0:
            add(k, t, gain_k * g)
        add(s, t + BEAT / 2, gain_s * g * (1.0 if b % 2 else 0.7), pan=0.25)
        t += BEAT
        b += 1
    if roots:
        for c, a, step in roots:
            root = hz(CH[c][0]) / (2 if hz(CH[c][0]) > 80 else 1)
            n = int((step + 0.3) * SR)
            tt = np.arange(n) / SR
            sub = np.sin(2 * np.pi * root * tt) * env_adsr(n, 0.4, 0.6)
            add(sub.astype(np.float32), a, 0.10)


# ---------- arrangement ----------
s = scene
reveal = line["s04a"]["start"]
logo_final = line["s11c"]["start"]

# Hook, problem, why now: sparse and low, a little more weight as the evidence lands.
chords(["Bm9", "Gmaj7", "D/F#", "Em9"], 0.0, s["s03"]["start"], 0.08, 0.55)
chords(["Bm9", "Gmaj7", "Em9", "A"], s["s03"]["start"], reveal - 0.2, 0.16, 0.6)
add(ep_note(hz("F#5"), 5.0), 0.3, 0.16, pan=-0.1)   # first word: "Lunch."
add(ep_note(hz("B4"), 5.0), 0.33, 0.10, pan=0.1)
add(ep_note(hz("D5"), 4.0), line["s03d"]["start"] + 2.0, 0.10)  # "India's lunch is next."

# Brand reveal and the clean standard: lift.
add(swell(2.2), reveal - 2.2, 0.035)
rv = chords(["Gmaj9", "Dadd9", "A/C#", "Bm7"], reveal - 0.05, s["s05"]["start"], 0.42, 0.6)
add(ep_note(hz("A5"), 5.0), reveal - 0.02, 0.15, pan=0.15)
add(ep_note(hz("D5"), 5.0), reveal, 0.12, pan=-0.15)
arp(rv[1:], [0, 2, 3, 1, 2, 4, 3, 2], 0.06, lambda f: ep_note(f, 2.4), every=1.0)
cl = chords(["Gmaj9", "Dadd9", "Em9", "A"], s["s05"]["start"], s["s06"]["start"], 0.45, 0.55)
arp(cl, [0, 2, 1, 3], 0.07, lambda f: ep_note(f, 2.4), every=1.0)

# Business: momentum for how it works, calm for validation, momentum for economics and market.
biz1 = chords(["Dadd9", "A/C#", "Bm7", "Gmaj9"], s["s06"]["start"], s["s07"]["start"], 0.5, 0.5)
arp(biz1, [0, 1, 2, 3, 2, 1, 3, 4], 0.10, pluck)
pulse(s["s06"]["start"] + 0.8, s["s07"]["start"] + 0.3, 0.16, 0.012, biz1)

calm = chords(["Gmaj7", "D/F#", "Em9"], s["s07"]["start"], s["s08"]["start"], 0.3, 0.55)
arp(calm, [0, 2, 1, 3], 0.07, lambda f: ep_note(f, 3.0), every=2.0)

add(swell(1.6), s["s08"]["start"] - 1.6, 0.025)
biz2 = chords(["Dadd9", "A/C#", "Bm7", "Gmaj9"] * 2, s["s08"]["start"], s["s10"]["start"], 0.55, 0.5)
arp(biz2, [0, 1, 2, 3, 4, 3, 2, 1], 0.10, pluck)
pulse(s["s08"]["start"] + 0.2, s["s10"]["start"] + 0.2, 0.18, 0.014, biz2)

# Capital and team: pad and piano.
team = chords(["Gmaj9", "Dadd9", "Em9"], s["s10"]["start"], s["s11"]["start"], 0.35, 0.55)
arp(team, [0, 2, 3, 1], 0.08, lambda f: ep_note(f, 3.0), every=1.0)

# Close: resolve onto the logo.
close = chords(["Gmaj7", "Bm7", "Asus4", "A"], s["s11"]["start"], logo_final - 0.1, 0.3, 0.55)
arp(close[:2], [0, 2, 1, 3], 0.07, lambda f: ep_note(f, 3.0), every=2.0)
add(swell(1.8), logo_final - 1.8, 0.03)
for nname in CH["Dfinal"]:
    add(pad_note(hz(nname), DUR - logo_final + 1.0, 0.35), logo_final - 0.05, 0.5, pan=RNG.uniform(-0.3, 0.3))
for nname, d in (("D5", 0.0), ("A5", 0.06), ("F#5", 0.12)):
    add(ep_note(hz(nname), 6.0), logo_final + d, 0.12)

# ---------- reverb + master ----------
def ir(seconds: float, seed: int) -> np.ndarray:
    r = np.random.default_rng(seed)
    n = int(seconds * SR)
    t = np.arange(n) / SR
    tail = r.normal(0, 1, n) * np.exp(-t * 6.9 / seconds)
    tail = lp(tail, 5500)
    tail[: int(0.012 * SR)] = 0
    return (tail / np.sqrt(np.sum(tail ** 2))).astype(np.float32)


wetL = fftconvolve(L, ir(2.8, 1))[:N]
wetR = fftconvolve(R, ir(2.8, 2))[:N]
mixL = L * 0.78 + wetL * 0.42
mixR = R * 0.78 + wetR * 0.42
st = np.stack([mixL, mixR], axis=1)
# Keep the bed out of the voice's way: clean sub, a gentle low-shelf cut (-5 dB below ~160 Hz).
st = hp(st.T, 45, order=3).T
low = lp(st.T, 160).T
st = st - low * (1 - 10 ** (-5 / 20))
n_out = int(round(DUR * SR))
st = st[:n_out]

# Dynamic arc (dB): quiet open, build through the reveal into the business model,
# breathe for validation and the team, resolve on the logo.
arc = [
    (0.0, -9), (s["s02"]["start"], -7.5), (s["s03"]["start"], -6.5), (reveal - 1.5, -6.0), (reveal + 1.0, -3.5),
    (s["s05"]["start"], -3.0), (s["s06"]["start"] + 1.0, -2.0),
    (s["s07"]["start"] + 1.0, -5.0), (s["s08"]["start"] + 1.0, -1.0), (s["s09"]["start"], -0.5),
    (s["s10"]["start"] + 1.0, -5.0), (s["s11"]["start"] + 1.0, -4.5), (logo_final - 0.3, -3.5),
    (logo_final + 0.4, -0.5), (DUR, -1.0),
]
tt = np.arange(n_out) / SR
gain_db = np.interp(tt, [p[0] for p in arc], [p[1] for p in arc])
st *= (10 ** (gain_db / 20))[:, None]
fo = int(2.0 * SR)
st[-fo:] *= np.linspace(1, 0, fo)[:, None] ** 2
st *= 0.7 / np.max(np.abs(st))
OUT.parent.mkdir(parents=True, exist_ok=True)
sf.write(OUT, st.astype(np.float32), SR, subtype="PCM_24")
print(f"wrote {OUT} ({n_out / SR:.2f}s)")
