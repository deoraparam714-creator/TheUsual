# the usual. — Investor pitch film: production notes

**Source of truth:** `the-usual-Pitch.pdf` (MSL Round, December 2026; 15 numbered slides on 14 pages, slide 04 is missing).
**Master:** 1920 × 1080, 30 fps, H.264 (CRF 16) + AAC 256 kbps, **2:58.83** (5,365 frames), −16 LUFS integrated, −1.5 dBTP.

## Deliverables

| File | What it is |
|---|---|
| `deliverables/the-usual-pitch-film.mp4` | **Primary film.** Synthetic narrator (Kokoro `af_heart`) + original score. |
| `the-usual-pitch-film_alt-voice-michael.mp4` | Same picture, alternative synthetic narrator (`am_michael`), fitted to the same timing. |
| `the-usual-pitch-film_score-only.mp4` | Picture + score, no narration: a guide for recording the founders' own voice-over. |
| `the-usual-pitch-film_visual-master-silent.mp4` | Clean picture, no audio. |
| `captions/the-usual-pitch-film.en.srt` / `.vtt` | Subtitles (47 cues, ≤ 44 characters a row), timed to the narration. |
| `SCRIPT.md` | Recording-ready script with start timecodes, on-screen copy and pronunciations. |

Only the primary MP4 is committed. The others rebuild in a minute from the committed stems (see README).

## Recommendation

The film is built to carry the founders' own voice. For the MSL panel, **record Param or Harsh reading `SCRIPT.md` over the score-only version** and run `audio/scripts/mix.py founder --mux ...`. A real founder voice is more credible than any synthetic narrator, and the brief itself prefers it.

## Honest caveats

- **The narration is synthetic** (Kokoro-82M, an open-weights text-to-speech model, Apache-2.0). It does not imitate either founder or any real person. I could not listen to the output. I checked it by phoneme inspection, line timing and loudness, not by ear, so **listen to it before screening**. Kokoro's published quality grades put `af_heart` well above its male voices, which is why it is the primary narrator. `am_michael` is the alternative. A third voice (`bm_george`) was dropped because it had to be sped up to 1.26× to fit.
- **The score is original**, synthesised from scratch in Python (pad, FM electric piano, Karplus-Strong plucks, soft pulse; no samples or third-party audio), so there is no licensing question. It was checked by spectrogram and level analysis, not by ear. Voice-to-music ratio during speech is 18.4 dB; music dips under the voice by sidechain compression.
- **Name pronunciation** is forced with phonemes: Param (PUH-rum), Deora (DAY-oh-ra), Dubey (DOO-bay). Check these with the founders.
- **Script length** is 392 words, slightly over the brief's 320–380 target, but the runtime (2:58.8) is inside 150–180 s.
- **4K:** not rendered. The deck's photographs are only ~1120 × 1400 px, so a 4K master would upscale them. Run `npx remotion render ... --scale=2` if a 4K container is required.

## How each brief requirement is handled

| Requirement | Treatment in the film |
|---|---|
| 35g protein is calculated, lab test pending | "~35g protein target*" plus the breakdown, with "*Calculated from ingredient labels. Laboratory verification pending." on screen. Narration: "by our calculation, pending lab verification." |
| Tasting was free, 11 guests | Labelled "Free tasting dinner · 11 Mesa students · 22 November 2026". Followed by "A free dinner proves taste, not payment." and "Next proof → Paid demand → Repeat behaviour". |
| 4,000 is an estimate | Tag: "Estimate · to verify". 400 and 120 are tagged "Target", ~30/day is tagged "Modeled". |
| ₹48 vs ₹18 is modeled contribution | Eyebrow "The economics · modeled"; subhead "Modeled order-level contribution, per ₹100 of sales"; footnote "not net profit: before kitchen rent, staff and founder pay". The aggregator bar is labelled "menu priced ~20% higher". Both bars are drawn to scale. |
| ₹24,500 cr is industry context | "Industry context, not our addressable market. Source: Research & Markets via IBEF (2024–30)." It then shrinks to a context line, and the bottom-up funnel takes over. |
| ₹22,000 is the pilot budget | "Pilot budget · one-time", with the deck's breakdown. No fundraising ask appears anywhere (the deck contains none). |
| Expansion is proposed | "Proposed milestones · each one earned, not assumed". Later stages are drawn with dashed outlines. ~₹1 lakh set-up and ~₹30k/month are marked "(estimates)". |
| Product images are concept imagery | "Concept photography. Real shoot after launch." (the deck's own wording) and "Concept: branded packaging and name stickers". |
| No invented founders | No portraits were supplied, so the founders appear as PD/HD monograms, as in the deck. All credentials are quoted from slide 11. |
| No uniqueness/moat claims | The deck's "Nobody sells…" headline and "moat" language are not used. Advantages are framed as what pre-orders "should enable". |

## Number audit (every figure on screen → deck)

| Figure | Deck source |
|---|---|
| 18–30, ₹150–250 a meal, lunch out 5 days a week | Slide 02 (ICP) |
| Junk: hungry by 4 pm · Diet: ₹300+ · Tiffins: a kitchen you can't see | Slide 02 |
| From ₹179; ₹179–219; Makhani Dunk ₹189; Ghee Roast Roll ₹179; Ghee Roast Bowl ₹219 | Slides 01, 03, 06 (menu) |
| Paneer ~130 g ≈ 24g, protein-atta roti ≈ 9g, dal makhani dip ≈ 3g | Slide 06 |
| Paneer, protein atta, ghee, dal, rice; ingredients on the envelope | Slides 03, 06 |
| Pre-orders close 9 am (WhatsApp), lunch by 12:30, door-to-door / one Mesa drop-off, name sticker, tally card 5th main free, Usual Pass | Slide 06 |
| ₹24,500 cr by 2030, ~17% a year | Slide 05, Appendix C |
| 4,000 → 400 (10%) → 120 (30%) → ~30/day (1.5 a week each) | Slide 05, Appendix C. ×1.5 ÷ 6 selling days = 30, consistent with 24 selling days a month (slide 12) |
| 11 guests, 9.0/10 (range 8.6–9.4), 10/10 cold coffee at ₹99, 22 Nov 2026 | Slide 07, Appendix C |
| Direct: food 35, packaging 4, GST 5, wastage/offers/fees 8, keep 48; avg order ₹251 | Slide 08 (sums to 100 ✓) |
| Aggregator: commission 26, offers 15, GST & fees 7, food 29, packaging 5, keep 18; priced ~20% higher; from month 3 | Slide 08 (sums to 100 ✓; food 35 ÷ 1.2 ≈ 29 ✓) |
| Usual Pass 5 mains a week paid up front; office group orders; add-ons | Slide 08 |
| ₹22,000: lab tests 10,000, recipe trials 7,000, packaging 3,000, contingency 1,500, FSSAI 500 | Slide 12, Appendix B (sums to 22,000 ✓) |
| Gate: 25 paid/day × 3 weeks, 30% reorder in 14 days, 4+/5, 35g+ lab-verified, food cost ≤ 35% | Slide 12, Appendix A |
| Home kitchen → cloud kitchen (month 3+, ~₹1L, ~₹30k/mo) → 2nd delivery area (months 6–12) → 2nd kitchen (year 2) → café | Slides 12–14, Appendix A–B |
| Founders' roles and backgrounds; first hire at 23+ orders/day | Slide 11 |

## Inconsistencies found in the deck (not reconciled in the film)

1. **Slide 04 is missing.** Page numbering jumps from 03 to 05.
2. **"35g+ in every roll" vs the breakdown.** Slide 06's 24 + 9 + 3 = 36g includes the dal makhani dip, which only the Makhani Dunk comes with. A Ghee Roast Roll without the dip works out at ~33g. The film says "~35g … target" and shows the breakdown honestly. The website (`lib/site.ts`) also states 80–100 g paneer per roll, while the deck says ~130 g. Align these before any lab test or label.
3. **Scale check, slide 05.** "150 orders a day ≈ ₹11L sales a month" doesn't follow from the deck's own inputs: 150 × 24 selling days × ₹251 = ₹9.0L, and still only ₹9.8L with 40% app orders priced 20% higher. ₹11L needs about 30 selling days. Not used in the film.
4. **Revenue bases differ.** "~30 orders/day ≈ ₹1.8L a month" (slide 05) uses the direct ₹251 order only. "85 a day ≈ ₹5.6L" (slide 12) only works with blended direct + app pricing (~₹271). Not used in the film.
5. **Home-kitchen break-even.** "1 order a day" on ₹3k/month: 3,000 ÷ (24 × ₹120) = 1.04, which strictly rounds up to 2. Minor; not used.
6. **Add-on attach rate.** Slide 08 states "40% add a drink or fries (avg ₹124)" as a fact, but the company is pre-launch, so it must be an assumption. The film lists add-ons without the number.
7. **"~₹48 of every ₹100 goes to commission, offers and GST" (slide 10)** is arithmetically right (26 + 15 + 7), but it shares the number 48 with the direct channel's ₹48 kept, which invites confusion. The film uses only the slide 08 framing.
8. **₹24,500 cr labelled TAM.** Slide 05 calls a national cloud-kitchen projection the TAM. Per the brief, the film presents it as industry context only.
9. **Earlier drafts conflict.** Older deck versions (own-app ordering, a café at month 3, a ₹6.5 lakh ask, a 30–35 person waitlist) conflict with this PDF. The film follows the PDF only: WhatsApp pre-orders, no ask, and no waitlist figure (slide 07's "waitlist of 200" is a weeks 0–2 target).
10. **No bowl photograph in the deck.** The Ghee Roast Bowl image is the brand's own concept shot from the website (`public/images/bowl-ghee-roast.jpg`), labelled as concept photography with the others.

## Visual system

- **Colour:** Milk #F5F1EA and Espresso #1C1A17 backgrounds; Toast #E8D7BD for warmth; Usual Lime #C5DC00 only as the full stop, ticks, the kept-share bars and the traveling dot. Lime is never used as text on milk.
- **Type:** Brand Guidelines 1.0 faces, bundled locally under the SIL Open Font License: Bricolage Grotesque (display), Instrument Serif Italic (one accent per composition; it has no ₹ glyph, so it never carries a price), and Inter (labels and qualifiers, never below 19 px at 1080p). The PDF itself was exported with Arial/Georgia fallbacks.
- **Logo:** the official vector artwork extracted from the brand guidelines (`src/brand/logo-paths.ts`, shared with the website). It is never retyped or redrawn. Its lime dot is a separate circle, so it can lead the animation.
- **Motifs that travel:** the lime full stop ("Lunch." → "the everyday meal." → match-cut into the logo → timeline pointer → path pointer → final logo), circle reveals that open from the previous scene's lime element, and the brand tally (S01, echoed in S10).
- **Motion:** custom cubic-bézier easing only (no linear moves, no bounce). Masked line and word reveals, frame-accurate count-ups, data bars that grow in proportion, and slow push-ins on photographs (cover-cropped, never distorted).

## Audio provenance

- **TTS model:** Kokoro-82M v1.0, q8 ONNX (Apache-2.0), from the npm package `kokoro-q8-shards@1.0.0` (sha256 of the joined file `fbae9257…1478`, matching its stated hash). Voice vectors come from `kokoro-js@1.2.1` (Apache-2.0). Runtime: `kokoro-onnx` 0.6.1 + onnxruntime. Model files are not committed (92 MB). To rebuild them: join `kokoro-q8.part0–5.bin`, then convert the voices with the snippet in the README.
- **Score:** `audio/scripts/make_score.py`, deterministic (seeded), original.
- **Remotion** is free for individuals and companies of up to 3 people. Check remotion.dev/license if the company grows past that.
