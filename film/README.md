# the usual. — Investor pitch film

A 2:55 investor pitch film (v2, from pitch v6 in `../pitch/`), built as an editable motion-graphics project in **Remotion** (React + TypeScript), with an original score and a synthetic narration that can be swapped for the founders' own voice.

- **Watch:** `deliverables/the-usual-pitch-film.mp4`
- **Read first:** [`PRODUCTION_NOTES.md`](PRODUCTION_NOTES.md) (fact audit, deck inconsistencies, caveats) and [`SCRIPT.md`](SCRIPT.md) (recording script with timecodes)

## Layout

```
src/
  data/narration.json   the script: one source of truth for VO, captions and timing
  data/timing.json      generated: when every line starts (the picture is cut to this)
  brand/                tokens (colour, type, grid, easing), fonts, official logo vectors
  components/           Scene (transitions), Reveal/Words (masked type), Photo, Count, Dot, Tally, Captions
  scenes/               S01Hook … S11Close, one file per scene; handoff.ts shares positions across cuts
  PitchFilm.tsx         master timeline
audio/
  scripts/make_vo.py    narration (Kokoro TTS) + timing.json + captions
  scripts/make_score.py original score, keyed to timing.json
  scripts/mix.py        ducking, loudness (-16 LUFS), mux with picture
  vo/*.flac  score/score.flac   committed stems
public/                 fonts and images (from the deck; bowl and packaging from the website)
captions/               .srt and .vtt
```

## Common tasks

```bash
npm install
npm run studio                       # live preview (set the `audio` prop to "audio/mix/af_heart.wav" after mixing, to hear it)
npm run render                       # picture -> out/visual-master.mp4 (about 3 min on 4 cores)
python3 audio/scripts/mix.py af_heart --mux out/visual-master.mp4 deliverables/the-usual-pitch-film.mp4
python3 audio/scripts/mix.py am_michael --mux out/visual-master.mp4 deliverables/the-usual-pitch-film_alt-voice-michael.mp4
python3 audio/scripts/mix.py score-only --mux out/visual-master.mp4 deliverables/the-usual-pitch-film_score-only.mp4
node scripts/stills.mjs 30 900 2400  # review stills -> out/stills/
python3 scripts/script_md.py         # rewrite SCRIPT.md from narration + timing
```

If Remotion can't download its browser, point it at an installed Chrome headless shell with `--browser-executable=…` (or `REMOTION_BROWSER=…` for `stills.mjs`).

### Use the founders' voice

Record `SCRIPT.md` (start each line at its timecode; the score-only film is a good guide track), save it as `audio/vo/founder.wav`, then:

```bash
python3 audio/scripts/mix.py founder --mux out/visual-master.mp4 deliverables/the-usual-pitch-film-founder.mp4
```

### Change the words

Edit `src/data/narration.json`, then regenerate the narration, timing, captions and score (the picture re-times itself), and render:

```bash
pip install kokoro-onnx soundfile numpy scipy
export KOKORO_MODEL=/path/model_q8.onnx KOKORO_VOICES=/path/voices.npz
python3 audio/scripts/make_vo.py --voice af_heart --primary --speed 1.0
python3 audio/scripts/make_vo.py --voice am_michael --speed 1.0     # fitted to the same timing
python3 audio/scripts/make_score.py
```

Getting the model files (Apache-2.0):

```bash
npm pack kokoro-q8-shards@1.0.0 kokoro-js@1.2.1 && tar xzf kokoro-q8-shards-1.0.0.tgz && mkdir kjs && tar xzf kokoro-js-1.2.1.tgz -C kjs
cat package/kokoro-q8.part{0,1,2,3,4,5}.bin > model_q8.onnx   # sha256 fbae9257e1e05ffc727e951ef9b9c98418e6d79f1c9b6b13bd59f5c9028a1478
python3 -c "import numpy as np,os;d='kjs/package/voices';np.savez('voices.npz',**{f[:-4]:np.fromfile(f'{d}/{f}',np.float32).reshape(-1,1,256) for f in os.listdir(d) if f[:2] in('af','am','bf','bm')})"
```

Scene layouts reference narration lines by id (`t.at('s05b')`, `t.word('s08c', 'food cost')`), so animations follow the voice when the timing changes.
