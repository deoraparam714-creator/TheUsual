# the usual. — Investor pitch (v6)

The MSL investor deck: v5’s positioning and section order (“A clean lunch you can trust, every day”), rebuilt with about half the words, real whitespace, the official logo, and corrected numbers.

- **The deck (editable, presentable, exports PDF and PPTX):** https://claude.ai/artifact/2srEqVcin44TPr1SJaeEkV — private until shared from its Share menu.
- **PDF:** `the-usual-pitch-v6.pdf` (a local render of the same slides, with real fonts and photos).
- **What changed in the numbers, and why:** [`NUMBER-AUDIT.md`](NUMBER-AUDIT.md).
- **The film made from it:** `../film/deliverables/the-usual-pitch-film.mp4`.

## Structure (12 slides + close + 5 appendix)

| # | Question (MSL order, kept from v5) | Slide |
|---|---|---|
| 1 | — | Cover: A clean lunch you can trust, every day |
| 2 | What is the problem? | There’s no lunch you can trust, every day |
| 3 | Is the problem real? Why now? | India already eats lunch out. No one owns trust yet. |
| 4 | Our solution | Clean, defined: six rules we can measure |
| 5 | How it works | Order by 9. Lunch by 12:30. (+ the pilot menu) |
| 6 | Do people want it? | 11 tasters scored us 9.0/10. Next: will they pay? |
| 7 | Will they pay? What does it cost? | ₹219 a roll, ₹69.5 to make, ₹122 kept |
| 8 | Who else? Why us? | Home-style, labelled, ~30g protein, for ₹219 |
| 9 | How do we get customers? | Pre-order lunch drops find product-market fit. The kitchen scales it. |
| 10 | Can we deliver? | A family food-business operator and a café & Zomato marketer |
| 11 | How big? How it makes money | One catchment can fill a kitchen |
| 12 | Milestones | ₹27k to prove it. 15 a day to break even. |
| 13 | — | Same time tomorrow? |
| A–E | Appendix | Costs · One money model · Nutrition & claims · Sources · Menu & shared bases |

## Design system

Brand Guidelines 1.0: Milk `#F5F1EA` and Espresso `#1C1A17` grounds, Toast `#E8D7BD` for warmth, Usual Lime `#C5DC00` only as an accent (never as text on milk). Bricolage Grotesque for headlines, Inter for text, Instrument Serif italic for one accent line. The logo is the official vector artwork (`deck/assets/logo-*.svg`), never retyped. Photos are concept photography and are labelled as such.

## Files

```
deck/project/   the Slides deck’s own files (deck.json, deck.css, one HTML file per slide)
deck/assets/    logos and photos, uploaded to the deck
scripts/        assemble.py + render.cjs: a local PDF/PNG render of the deck
```

Edit the deck in the claude.ai editor (your co-founder can edit too once it is shared). The files here are a snapshot for version control. To re-render the PDF after copying edited files back here: `python3 scripts/assemble.py && node scripts/render.cjs "$PWD/build/deck.html" "$PWD/the-usual-pitch-v6.pdf" "$PWD/build"`.
