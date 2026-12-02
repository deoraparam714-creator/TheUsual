"""Synthesise the narration with Kokoro-82M and write the film's master timing.

Two modes:

  Primary (defines the cut):
    python make_vo.py --voice af_heart --primary
    -> audio/vo/<voice>.wav, src/data/timing.json, captions/*.srt|vtt

  Fitted (any other voice, locked to the primary's timing so one picture serves all):
    python make_vo.py --voice am_michael
    -> audio/vo/<voice>.wav, each line placed at the primary's start time and
       sped up (never past 1.3x) only if it would overrun its slot.

Model files are not in the repo (92 MB). Point KOKORO_MODEL / KOKORO_VOICES at them;
see PRODUCTION_NOTES.md for where they came from and how to rebuild them.
"""

from __future__ import annotations

import argparse
import json
import os
import re
from pathlib import Path

import numpy as np
import soundfile as sf
from kokoro_onnx import Kokoro

ROOT = Path(__file__).resolve().parents[2]
NARRATION = ROOT / "src/data/narration.json"
TIMING = ROOT / "src/data/timing.json"
VO_DIR = ROOT / "audio/vo"
CAPTIONS = ROOT / "captions"
FPS = 30
SR = 24000

# Indian names and terms espeak gets wrong. Values are Kokoro (misaki-style) IPA.
OVERRIDES = {
    "en-us": {"Param": "pˈʌɹəm", "Deora": "dˈeɪoʊɹə", "Dubey": "dˈuːbeɪ", "lakh": "lˈɑːk", "FSSAI": "ˌɛf ˌɛs ˌɛs ˌeɪ ˈaɪ"},
    "en-gb": {"Param": "pˈʌɹəm", "Deora": "dˈeɪəʊɹə", "Dubey": "dˈuːbeɪ", "lakh": "lˈɑːk", "FSSAI": "ˌɛf ˌɛs ˌɛs ˌeɪ ˈaɪ"},
}


def phonemes_for(k: Kokoro, text: str, lang: str) -> str:
    """Phonemise, swapping in hand-written IPA for the override words."""
    table = OVERRIDES.get(lang, {})
    text = text.replace("’", "'")  # typographic apostrophes confuse the phonemiser
    out = k.tokenizer.phonemize(text, lang)
    for word, ipa in table.items():
        if word in text:
            auto = k.tokenizer.phonemize(word, lang).strip().rstrip(".")
            out = out.replace(auto, ipa)
    return out


def synth(k: Kokoro, text: str, voice: str, lang: str, speed: float) -> np.ndarray:
    ph = phonemes_for(k, text, lang)
    audio, sr = k.create(ph, voice=voice, speed=speed, lang=lang, is_phonemes=True)
    assert sr == SR, sr
    return audio.astype(np.float32)


def fade(a: np.ndarray, ms: float = 12) -> np.ndarray:
    n = min(len(a) // 2, int(SR * ms / 1000))
    if n:
        r = np.linspace(0, 1, n, dtype=np.float32)
        a[:n] *= r
        a[-n:] *= r[::-1]
    return a


def srt_time(t: float, sep: str = ",") -> str:
    ms = int(round(t * 1000))
    h, ms = divmod(ms, 3_600_000)
    m, ms = divmod(ms, 60_000)
    s, ms = divmod(ms, 1000)
    return f"{h:02}:{m:02}:{s:02}{sep}{ms:03}"


def wrap(text: str, width: int = 44) -> str:
    """Split a caption into at most two balanced lines."""
    if len(text) <= width:
        return text
    words, best = text.split(), None
    for i in range(1, len(words)):
        a, b = " ".join(words[:i]), " ".join(words[i:])
        score = max(len(a), len(b))
        if best is None or score < best[0]:
            best = (score, a, b)
    return f"{best[1]}\n{best[2]}"


def split_cues(ln: dict, limit: int = 84) -> list[tuple[float, float, str]]:
    """Long lines become two cues, split at the clause break nearest the middle, timed by length."""
    text, a, b = ln["text"], ln["start"], ln["end"]
    if len(text) <= limit:
        return [(a, b, text)]
    mid = len(text) / 2
    cuts = [i + 1 for i, ch in enumerate(text) if ch in ",:." and 0 < i < len(text) - 2]
    cut = min(cuts, key=lambda i: abs(i - mid)) if cuts else text.rfind(" ", 0, int(mid))
    first, second = text[:cut].strip(), text[cut:].strip()
    t = a + (b - a) * (len(first) / len(text))
    return [(a, t, first), (t, b, second)]


def write_captions(lines: list[dict]) -> None:
    CAPTIONS.mkdir(parents=True, exist_ok=True)
    cues = [c for ln in lines for c in split_cues(ln)]
    srt, vtt = [], ["WEBVTT", ""]
    for i, (a, b, text) in enumerate(cues, 1):
        nxt = cues[i][0] if i < len(cues) else b + 1.0
        b = min(b + 0.25, nxt - 0.05)
        body = wrap(text)
        srt += [str(i), f"{srt_time(a)} --> {srt_time(b)}", body, ""]
        vtt += [f"{srt_time(a, '.')} --> {srt_time(b, '.')}", body, ""]
    (CAPTIONS / "the-usual-pitch-film.en.srt").write_text("\n".join(srt), encoding="utf-8")
    (CAPTIONS / "the-usual-pitch-film.en.vtt").write_text("\n".join(vtt), encoding="utf-8")


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--voice", default="af_heart")
    ap.add_argument("--lang", default=None, help="en-us or en-gb (default from voice prefix)")
    ap.add_argument("--speed", type=float, default=0.94)
    ap.add_argument("--primary", action="store_true", help="this voice defines timing.json")
    ap.add_argument("--model", default=os.environ.get("KOKORO_MODEL"))
    ap.add_argument("--voices", default=os.environ.get("KOKORO_VOICES"))
    ap.add_argument("--captions-only", action="store_true", help="rewrite captions from timing.json and exit")
    args = ap.parse_args()
    if args.captions_only:
        write_captions(json.loads(TIMING.read_text(encoding="utf-8"))["lines"])
        return
    if not args.model or not args.voices:
        raise SystemExit("Set KOKORO_MODEL and KOKORO_VOICES (see PRODUCTION_NOTES.md).")
    lang = args.lang or ("en-gb" if args.voice[:1] == "b" else "en-us")

    k = Kokoro(args.model, args.voices)
    nar = json.loads(NARRATION.read_text(encoding="utf-8"))
    VO_DIR.mkdir(parents=True, exist_ok=True)

    if args.primary:
        clips, t = [], nar["openingSilence"]
        lines_out, scenes_out = [], []
        for si, sc in enumerate(nar["scenes"]):
            t += sc["leadIn"]
            first = t
            for ln in sc["lines"]:
                a = fade(synth(k, ln.get("say", ln["text"]), args.voice, lang, args.speed))
                dur = len(a) / SR
                clips.append((t, a))
                lines_out.append({"id": ln["id"], "scene": sc["id"], "start": round(t, 3),
                                  "end": round(t + dur, 3), "text": ln["text"]})
                print(f'{ln["id"]} {t:7.2f}s  {dur:5.2f}s  {ln["text"][:60]}')
                t += dur + ln["pause"]
            # A scene's picture starts 0.6 s before its first word (the opening scene at 0).
            scenes_out.append({"id": sc["id"], "title": sc["title"],
                               "start": 0.0 if si == 0 else round(first - 0.6, 3)})
        last_end = lines_out[-1]["end"]
        total = last_end + nar["endHold"]
        for i, s in enumerate(scenes_out):
            s["end"] = scenes_out[i + 1]["start"] if i + 1 < len(scenes_out) else round(total, 3)
        frames = int(np.ceil(total * FPS))
        timing = {"_about": "Generated by audio/scripts/make_vo.py from narration.json. Do not edit by hand.",
                  "fps": FPS, "primaryVoice": args.voice, "speed": args.speed,
                  "durationInFrames": frames, "seconds": round(frames / FPS, 3),
                  "scenes": scenes_out, "lines": lines_out}
        TIMING.write_text(json.dumps(timing, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        write_captions(lines_out)
    else:
        timing = json.loads(TIMING.read_text(encoding="utf-8"))
        frames = timing["durationInFrames"]
        say = {ln["id"]: ln.get("say", ln["text"]) for sc in nar["scenes"] for ln in sc["lines"]}
        slots = timing["lines"]
        clips = []
        for i, ln in enumerate(slots):
            # A line may run into the pause after it, but must finish 0.15 s before the next line.
            limit = (slots[i + 1]["start"] - 0.15 if i + 1 < len(slots) else ln["end"] + 1.0) - ln["start"]
            speed = args.speed
            a = synth(k, say[ln["id"]], args.voice, lang, speed)
            while len(a) / SR > limit and speed < 1.3:
                speed = min(1.3, speed * (len(a) / SR) / limit * 1.01)
                a = synth(k, say[ln["id"]], args.voice, lang, speed)
            clips.append((ln["start"], fade(a)))
            print(f'{ln["id"]} slot {limit:5.2f}s  got {len(a)/SR:5.2f}s  speed {speed:.2f}')

    track = np.zeros(int(np.ceil(frames / FPS * SR)) + SR, dtype=np.float32)
    for start, a in clips:
        i = int(round(start * SR))
        track[i:i + len(a)] += a[: max(0, len(track) - i)]
    track = track[: int(round(frames / FPS * SR))]
    peak = float(np.max(np.abs(track))) or 1.0
    track *= 0.89 / peak
    out = VO_DIR / f"{args.voice}.wav"
    sf.write(out, track, SR, subtype="PCM_16")
    print(f"wrote {out}  ({len(track)/SR:.2f}s, {frames} frames)")


if __name__ == "__main__":
    main()
