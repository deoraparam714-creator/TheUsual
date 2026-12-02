# the usual. — Investor pitch film (v2): production notes

**Source of truth:** pitch v6 (`../pitch/`), which takes v5’s positioning (“A clean lunch you can trust, every day”) with the corrections in `../pitch/NUMBER-AUDIT.md`. Film v1 (from the earlier deck: ₹179 rolls, 35g, ₹48 vs ₹18) is in git history, commit `bff248a`.
**Master:** 1920 × 1080, 30 fps, H.264 (CRF 16) + AAC 256 kbps, **2:55.4** (5,262 frames), −16 LUFS integrated, −1.5 dBTP.

## Deliverables

| File | What it is |
|---|---|
| `deliverables/the-usual-pitch-film.mp4` | **Primary film.** Synthetic narrator (Kokoro `af_heart`) + original score. |
| `the-usual-pitch-film_alt-voice-michael.mp4` | Same picture, alternative synthetic narrator (`am_michael`), fitted to the same timing. |
| `the-usual-pitch-film_score-only.mp4` | Picture + score: the guide for recording a founder voice-over. |
| `the-usual-pitch-film_visual-master-silent.mp4` | Clean picture, no audio. |
| `captions/the-usual-pitch-film.en.srt` / `.vtt` | Subtitles (42 cues, ≤ 44 characters a row). |
| `SCRIPT.md` | Recording script with start timecodes, on-screen copy and pronunciations. |

Only the primary MP4 is committed; the others rebuild in a minute from the committed stems (README).

## Story (11 scenes, 384 words)

| # | Scene | Carries |
|---|---|---|
| 1 | Hook | Lunch is eaten out five days a week; no lunch you can trust |
| 2 | Problem | Oily · unreliable · a black box → people compromise every workday |
| 3 | Why now | 10 lakh+ Bengaluru tech workers · 23M high-protein Swiggy orders · 84% concerned about food safety → “India’s lunch is next.” |
| 4 | Reveal | Logo out of that full stop; a clean lunch you can trust; from ₹219; ~30g protein (est.) |
| 5 | Clean standard | Six measurable rules, lit as spoken |
| 6 | How it works | WhatsApp by 9, lunch by 12:30; 8 bases → 5 mains + 3 dunks |
| 7 | Validation | 11 students, 9.0/10, labelled as a free tasting; next proof: 25 paid/day for 3 weeks, 30% reorder in 14 days |
| 8 | Economics | Waterfall ₹219 → ₹122 → ₹97; apps ₹67; blended ₹85; break-even 15/day |
| 9 | Market | 4,000 → 400 → 120 → ~30/day = 2× break-even; repeat; kiosks in year 2 |
| 10 | Capital + team | ₹27k to prove it; Param and Harsh |
| 11 | Close | “Lunch is the meal everyone eats outside, and nobody trusts.” → logo → “Same time tomorrow?” |

## Recommendation

Record Param or Harsh reading `SCRIPT.md` over the score-only cut. A real founder voice beats any synthetic narrator in front of a panel.

## Honest caveats

- **The narration is synthetic** (Kokoro-82M, open weights, Apache-2.0). It imitates no real person. I checked it by phonemes, timing and loudness, not by ear. **Listen before screening.** Forced pronunciations: Param (PUH-rum), Deora (DAY-oh-ra), Dubey (DOO-bay), lakh (laakh), FSSAI (letter by letter).
- **The score is original**, synthesised in Python with no samples. Voice sits ~18 dB over the music during speech; music dips under the voice by sidechain compression.
- **Word count** 384 against the 320–380 target; runtime 2:55, inside 150–180 s.
- **4K** not rendered: the deck photos are ~1120 × 1400 px. `--scale=2` makes a 4K file if one is required.

## Claims as shown on screen

| Claim | Treatment |
|---|---|
| ~30g protein | “~30g protein per roll*”, with “*Our estimate from ingredient labels. Grams go on the pack only after the lab test.” Narration: “by our estimate, before lab testing.” Never “high protein” for our food (FSSAI wording, Appendix C). |
| Tasting | “Free tasting dinner · 11 Mesa students · 22 November 2026”, then “A free dinner proves taste, not payment.” |
| Funnel | 4,000 tagged “Estimate · to verify”; 400 and 120 “Target”; ~30/day “Modeled”. |
| Unit economics | “Per order · our model”; cost to make labelled “founders’ costing, to confirm with suppliers”; app price shown (₹263). |
| ₹27k | The ₹22k pilot plus ₹5k for the first 100 customers, itemised. No fundraising ask (the deck has none). |
| Photos | “Concept photography. Real shoot after launch.” and “Concept: packaging and name stickers”. |
| Founders | Monograms (no portraits supplied); facts from deck slide 10 only. |
| China | Framed as a view: “We think India’s lunch is next.” (Appendix D: “our observation, not a statistic”). |

## Visual system

Brand Guidelines 1.0 palette and type (Bricolage Grotesque, Inter, Instrument Serif italic; bundled, OFL), the official vector logo, a lime full stop that travels (Lunch. → India’s lunch is next. → the logo → timeline pointer → the close), circle reveals that open from the previous scene’s focal point, and frame-accurate count-ups. Every animation is keyed to a narration line or word (`t.at`, `t.word`), so the picture re-times itself if the voice changes.

## Audio provenance

- TTS model: Kokoro-82M v1.0 q8 ONNX from npm `kokoro-q8-shards@1.0.0` (sha256 `fbae9257…1478`); voices from `kokoro-js@1.2.1`; runtime `kokoro-onnx` 0.6.1. Not committed (92 MB); README shows how to rebuild.
- Score: `audio/scripts/make_score.py`, seeded and deterministic.
- Remotion is free for individuals and companies of up to 3 people; check remotion.dev/license if that changes.
