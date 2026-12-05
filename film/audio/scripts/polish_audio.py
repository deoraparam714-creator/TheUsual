"""Soundtrack for the polished founders' film (src/polish/Polished.tsx).

    python audio/scripts/polish_audio.py <source.mp4>  ->  audio/mix/polish-mix.wav

- Dialogue: the founders' own audio, denoised (WeWork room tone), EQ'd and compressed, cut to the
  same edit decision list as the picture (src/data/polish.json), with short fades on every join.
- Music: an original bed under the dialogue (same key and tempo as the tail's track), ducked under
  speech, rising into the lime-dot hit; then the tail's own track (audio/score/ad-music.wav).
- SFX: synthesised whooshes on transitions, pops on name tags and the dot.
"""
from __future__ import annotations

import json
import subprocess
import sys
from pathlib import Path

import numpy as np
import soundfile as sf

ROOT = Path(__file__).resolve().parents[2]
SR = 48000
rng = np.random.default_rng(11)


def load_dialogue(src: str) -> np.ndarray:
    chain = ",".join([
        "highpass=f=85",
        "afftdn=nr=18:nf=-36:tn=1",
        "equalizer=f=220:t=q:w=1.0:g=-2",
        "equalizer=f=3200:t=q:w=1.2:g=3",
        "acompressor=threshold=-24dB:ratio=3:attack=6:release=90:makeup=3",
        "alimiter=limit=0.89",
    ])
    raw = subprocess.run(["ffmpeg", "-loglevel", "error", "-i", src, "-t", "34.2", "-ac", "1", "-ar", str(SR), "-af", chain, "-f", "f32le", "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.float32).astype(np.float64)


def env(n, a=0.005, d=0.3):
    t = np.arange(n) / SR
    return np.minimum(1, t / a) * np.exp(-t / d)


def hz(m):
    return 440 * 2 ** ((m - 69) / 12)


def pluck(m, d=0.5):
    n = int(d * 2.5 * SR)
    t = np.arange(n) / SR
    f = hz(m)
    return (np.sin(2 * np.pi * f * t) + 0.35 * np.sin(4 * np.pi * f * t) * np.exp(-t * 8)) * env(n, 0.004, d)


def pad(ms, d):
    n = int(d * SR)
    t = np.arange(n) / SR
    s = sum(np.sin(2 * np.pi * hz(m) * t * (1 + dt)) for m in ms for dt in (-0.003, 0.003))
    return s / (2 * len(ms)) * np.minimum(1, t / 0.8) * np.clip(np.minimum(1, (d - t) / 0.8), 0, 1)


def shaker():
    n = int(0.06 * SR)
    x = np.diff(np.concatenate([[0], rng.standard_normal(n)]))
    return x * env(n, 0.003, 0.018) * 0.25


def kick():
    n = int(0.35 * SR)
    t = np.arange(n) / SR
    return np.sin(2 * np.pi * np.cumsum(50 + 90 * np.exp(-t * 30)) / SR) * env(n, 0.002, 0.12)


def whoosh(d=0.42, up=True):
    n = int(d * SR)
    t = np.linspace(0, 1, n)
    x = rng.standard_normal(n)
    # sweep a one-pole low-pass cutoff for the "air" movement
    fc = (300 + 5000 * (t if up else 1 - t) ** 1.5) / SR
    y = np.zeros(n)
    acc = 0.0
    for i in range(n):
        acc += (x[i] - acc) * min(1.0, 2 * np.pi * fc[i])
        y[i] = acc
    shape = np.sin(np.pi * t) ** 2
    return y * shape / (np.abs(y).max() + 1e-9)


def pop():
    n = int(0.12 * SR)
    t = np.arange(n) / SR
    return np.sin(2 * np.pi * (900 - 500 * t / t[-1]) * t) * env(n, 0.001, 0.03)


def place(track, sig, t, g=1.0):
    i = int(round(t * SR))
    if i < 0:
        sig, i = sig[-i:], 0
    j = min(len(track), i + len(sig))
    track[i:j] += sig[: j - i] * g


def main(src: str) -> None:
    edl = json.loads((ROOT / "src/data/polish.json").read_text())
    fps = edl["fps"]
    lens = [round((s["out"] - s["in"]) * fps) for s in edl["segments"]]
    starts = [sum(lens[:i]) for i in range(len(lens))]
    cut = sum(lens) / fps
    total = (sum(lens) + 990 - edl["tailSkip"]) / fps
    N = int(np.ceil(total * SR))

    # Dialogue, frame-exact to the picture
    dia_src = load_dialogue(src)
    vo = np.zeros(N)
    fade = int(0.015 * SR)
    for s, st, ln in zip(edl["segments"], starts, lens):
        a = int(round(s["in"] * SR))
        n = int(round(ln / fps * SR))
        clip = dia_src[a : a + n].copy()
        clip[:fade] *= np.linspace(0, 1, fade)
        clip[-fade * 2 :] *= np.linspace(1, 0, fade * 2)
        place(vo, clip, st / fps)

    # Music bed under the dialogue: D major, 137 BPM, sparse, building
    beat = 60 / 137
    bed = np.zeros(N)
    chords = [[62, 66, 69, 73], [59, 62, 66, 69], [55, 59, 62, 66], [57, 61, 64, 66]]
    bar = 4 * beat
    nb = int(cut / bar) + 1
    for b in range(nb):
        t0 = b * bar
        c = chords[b % 4]
        place(bed, pad(c, bar + 0.6), t0, 0.16)
        for k, m in enumerate([c[0] + 12, c[2] + 12, c[1] + 24, c[2] + 12]):
            place(bed, pluck(m, 0.35), t0 + k * beat, 0.07 + 0.02 * (b > 3))
        if b >= 4:  # light shaker once the problem starts
            for k in range(8):
                tb = t0 + k * beat / 2
                if tb < cut - 1.6:
                    place(bed, shaker(), tb, 0.5 if k % 2 else 0.3)
    bed[int(cut * SR) :] = 0
    # riser into the dot
    n = int(1.6 * SR)
    tt = np.linspace(0, 1, n)
    place(bed, np.diff(np.concatenate([[0], rng.standard_normal(n)])) * tt**2.2 * 0.18, cut - 1.6)

    # Duck the bed under speech
    w = int(0.02 * SR)
    e = np.sqrt(np.convolve(vo**2, np.ones(w) / w, mode="same"))
    speaking = (e > 0.02).astype(float)
    k = int(0.25 * SR)
    speaking = np.convolve(speaking, np.ones(k) / k, mode="same").clip(0, 1)
    bed *= 1 - 0.72 * speaking

    # Tail track, from the frame the tail starts at
    tail, tsr = sf.read(ROOT / "audio/score/ad-music.wav")
    assert tsr == SR
    tail = tail.mean(1) if tail.ndim > 1 else tail
    skip = int(edl["tailSkip"] / fps * SR)
    music = bed.copy()
    place(music, tail[skip:] * 0.9, cut)
    place(music, kick(), cut, 0.6)

    # SFX
    sfx = np.zeros(N)
    for i, s in enumerate(edl["segments"][:-1]):
        tcut = starts[i + 1] / fps
        if s["exit"] in ("zoom", "whipL", "whipR"):
            place(sfx, whoosh(0.42, up=s["exit"] != "zoom"), tcut - 0.24, 0.16)
    for s, st in zip(edl["segments"], starts):
        if s.get("tag"):
            place(sfx, pop(), (st + 10) / fps, 0.12)
    place(sfx, pop(), (sum(lens) - 11) / fps, 0.2)

    mix = vo * 1.0 + music * 0.55 + sfx
    stereo = np.stack([mix, mix], 1)
    tmp = ROOT / "audio/mix/polish-premix.wav"
    out = ROOT / "audio/mix/polish-mix.wav"
    tmp.parent.mkdir(parents=True, exist_ok=True)
    sf.write(tmp, (stereo / (np.abs(stereo).max() / 0.9)).astype(np.float32), SR, subtype="FLOAT")
    # two-pass loudnorm to -14 LUFS (Instagram/YouTube), linear so the mix balance is untouched
    r = subprocess.run(["ffmpeg", "-hide_banner", "-i", str(tmp), "-af", "loudnorm=I=-14:TP=-1.0:LRA=11:print_format=json", "-f", "null", "-"], capture_output=True, text=True).stderr
    m = json.loads(r[r.rindex("{") :])
    ln = f"loudnorm=I=-14:TP=-1.0:LRA=11:measured_I={m['input_i']}:measured_TP={m['input_tp']}:measured_LRA={m['input_lra']}:measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true"
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(tmp), "-af", ln, "-ar", str(SR), str(out)], check=True)
    print(out, f"{total:.2f}s, cut at {cut:.2f}s")


if __name__ == "__main__":
    main(sys.argv[1])
