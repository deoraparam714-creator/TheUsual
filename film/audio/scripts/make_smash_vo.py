"""Temp read + timing for the 120-second Abhijit pitch (src/data/smash.json).

    KOKORO_MODEL=… KOKORO_VOICES=… python audio/scripts/make_smash_vo.py
    -> audio/vo/smash-temp.wav and src/data/smash-timing.json

A rehearsal guide only: synthetic stand-in voices for timing, not for the real video.
"""

from __future__ import annotations

import json
import os
import sys
from pathlib import Path

import numpy as np
import soundfile as sf
from kokoro_onnx import Kokoro

sys.path.insert(0, str(Path(__file__).resolve().parent))
from make_vo import SR, fade, synth  # noqa: E402

ROOT = Path(__file__).resolve().parents[2]
SCRIPT = ROOT / "src/data/smash.json"
TIMING = ROOT / "src/data/smash-timing.json"
OUT = ROOT / "audio/vo/smash-temp.wav"
FPS = 30
VOICES = {"PARAM": "am_michael", "HARSH": "am_puck", "EXTRA": "af_heart"}
OPEN, TAIL = 0.6, 0.4


def main() -> None:
    k = Kokoro(os.environ["KOKORO_MODEL"], os.environ["KOKORO_VOICES"])
    data = json.loads(SCRIPT.read_text(encoding="utf-8"))
    clips, beats, lines, t = [], [], [], OPEN
    for b in data["beats"]:
        start = t if not beats else t
        t += b.get("leadIn", 0.0)
        for ln in b["lines"]:
            say = ln.get("say", ln["text"])
            if ln["who"] == "BOTH":
                a1 = synth(k, say, VOICES["PARAM"], "en-us", 1.0)
                a2 = synth(k, say, VOICES["HARSH"], "en-us", 1.0)
                n = max(len(a1), len(a2))
                a = np.zeros(n, dtype=np.float32)
                a[: len(a1)] += 0.6 * a1
                a[: len(a2)] += 0.6 * a2
            else:
                a = synth(k, say, VOICES[ln["who"]], "en-us", 1.03 if ln["who"] == "HARSH" else 1.0)
            a = fade(a)
            dur = len(a) / SR
            clips.append((t, a))
            lines.append({"beat": b["id"], "who": ln["who"], "text": ln["text"], "start": round(t, 3), "end": round(t + dur, 3)})
            t += dur + ln["pause"]
        t += b.get("hold", 0.0)
        beats.append({"id": b["id"], "start": round(start, 3), "end": round(t, 3)})
    total = t + TAIL
    beats[-1]["end"] = round(total, 3)
    frames = int(np.ceil(total * FPS))
    track = np.zeros(int(frames / FPS * SR) + SR, dtype=np.float32)
    for s, a in clips:
        i = int(s * SR)
        track[i : i + len(a)] += a
    track = track[: int(frames / FPS * SR)]
    track *= 0.89 / (np.abs(track).max() or 1)
    sf.write(OUT, track, SR, subtype="PCM_16")
    TIMING.write_text(json.dumps({"fps": FPS, "durationInFrames": frames, "seconds": round(frames / FPS, 2), "beats": beats, "lines": lines}, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    words = sum(len(l["text"].split()) for l in lines)
    print(f"{frames / FPS:.1f}s, {len(lines)} lines, {words} words")
    for b in beats:
        print(b["id"], b["start"], b["end"])


if __name__ == "__main__":
    main()
