"""Mix a narration track with the score, then mux with the picture.

    python audio/scripts/mix.py af_heart          -> audio/mix/af_heart.wav
    python audio/scripts/mix.py score-only        -> audio/mix/score-only.wav (for a live founder read)
    python audio/scripts/mix.py af_heart --mux out/visual-master.mp4 out/the-usual-pitch-film.mp4

The score is ducked under the voice with a sidechain compressor, then the mix is
normalised to -16 LUFS integrated, -1.5 dBTP (two-pass loudnorm). Stdlib + ffmpeg only.
"""

from __future__ import annotations

import json
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
def _audio(stem: str) -> Path:
    """Prefer the working WAV; fall back to the committed FLAC."""
    wav = ROOT / f"{stem}.wav"
    return wav if wav.exists() else ROOT / f"{stem}.flac"


SCORE = _audio("audio/score/score")
OUT = ROOT / "audio/mix"
TARGET = "I=-16:TP=-1.5:LRA=11"
MUSIC_GAIN_DB = -6.0


def run(args: list[str]) -> str:
    p = subprocess.run(args, capture_output=True, text=True)
    if p.returncode:
        sys.stderr.write(p.stderr)
        raise SystemExit(p.returncode)
    return p.stderr


def graph(voice: Path | None) -> tuple[list[str], str]:
    if voice is None:
        return ["-i", str(SCORE)], f"[0:a]volume={MUSIC_GAIN_DB + 3}dB[mix]"
    inputs = ["-i", str(voice), "-i", str(SCORE)]
    g = (
        "[0:a]aresample=48000,highpass=f=70,"
        "acompressor=threshold=-20dB:ratio=2.5:attack=8:release=120:makeup=2,"
        "pan=stereo|c0=c0|c1=c0,asplit=2[vo][key];"
        f"[1:a]aresample=48000,volume={MUSIC_GAIN_DB}dB[mus];"
        "[mus][key]sidechaincompress=threshold=0.02:ratio=4:attack=30:release=450:makeup=1[duck];"
        "[vo][duck]amix=inputs=2:duration=first:normalize=0[mix]"
    )
    return inputs, g


def main() -> None:
    args = sys.argv[1:]
    if not args:
        raise SystemExit(__doc__)
    name = args[0]
    voice = None if name == "score-only" else _audio(f"audio/vo/{name}")
    OUT.mkdir(parents=True, exist_ok=True)
    inputs, g = graph(voice)

    # Pass 1: measure.
    err = run(["ffmpeg", "-hide_banner", "-nostats", *inputs, "-filter_complex",
               f"{g};[mix]loudnorm={TARGET}:print_format=json[o]", "-map", "[o]", "-f", "null", "-"])
    m = json.loads(re.findall(r"\{[^{}]*\}", err)[-1])
    # Pass 2: apply, linear.
    ln = (f"loudnorm={TARGET}:measured_I={m['input_i']}:measured_TP={m['input_tp']}:"
          f"measured_LRA={m['input_lra']}:measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true")
    out = OUT / f"{name}.wav"
    run(["ffmpeg", "-hide_banner", "-y", *inputs, "-filter_complex", f"{g};[mix]{ln},aresample=48000[o]",
         "-map", "[o]", "-ac", "2", "-c:a", "pcm_s24le", str(out)])
    print(f"wrote {out}  (input {m['input_i']} LUFS -> -16 LUFS)")

    if "--mux" in args:
        i = args.index("--mux")
        video, dest = args[i + 1], args[i + 2]
        run(["ffmpeg", "-hide_banner", "-y", "-i", video, "-i", str(out), "-map", "0:v:0", "-map", "1:a:0",
             "-c:v", "copy", "-c:a", "aac", "-b:a", "256k", "-movflags", "+faststart", dest])
        print(f"wrote {dest}")


if __name__ == "__main__":
    main()
