# Pitch v5 → v6: number audit

Every figure in v5 (`the-usual-Pitch-v5.pdf`) was recomputed from v5’s own assumptions (Appendix B). Most of the arithmetic is right; the problems are in what some numbers are claimed to mean, and in one cost left out of the headline.

## What checks out

| v5 claim | Recomputed | Verdict |
|---|---|---|
| GST on ₹219 (5%, inclusive) ≈ ₹10 | ₹10.43 | ✓ |
| Wastage, offers, fees 8% = ₹17.5 | ₹17.52 | ✓ |
| Cost to make ₹69.5 = paneer 32 + roti 15 + packaging 10 + ghee 7.5 + masala 5 | ₹69.5 | ✓ |
| Pilot order keeps ₹122 | 219 − 10.43 − 69.5 − 17.52 = ₹121.55 | ✓ |
| Kitchen direct ₹97 (−₹25 delivery) | ₹96.55 | ✓ |
| App price ₹263 (20% above) | ₹262.8 | ✓ |
| App keeps ₹67 | 263 × (1 − 0.26 − 0.15 − 0.07) − 69.5 = ₹67.26 | ✓ (see sensitivity below) |
| Blended ₹85 (60/40) | 0.6 × 96.55 + 0.4 × 67.26 = ₹84.83 | ✓ |
| Break-even: home 2, cloud 15, +1 cook 24, +2 cooks 32 a day | 1.03 → 2, 14.7 → 15, 23.1 → 24, 31.4 → 32 (rounded up) | ✓ |
| ₹1.1 lakh/month profit at 85 a day | 85 × 24 × 84.83 − 64,000 = ₹1.09L | ✓ |
| ₹2.2 lakh/month at 150 a day, ₹8.5L sales | ₹2.24L profit; ₹8.52L sales | ✓ |
| Year-1 sales ≈ ₹36L (ramp 4 → 85 a day) | ₹35.6L (direct share falling 100% → 55%) | ✓ |
| Year-1 profit ≈ ₹8.4L | ₹8.39L, with the first cook from month 3 and the second from month 9 | ✓ |
| ~₹46k pilot profit | ₹78.8k contribution − ₹22k pilot − ₹6k home kitchen − ₹5k samples = ₹45.8k | ✓ |
| Pilot earned back in ~180 orders ≈ 7 days at 25/day | 22,000 ÷ 121.55 = 181 orders, 7.2 days | ✓ |
| CAC ~₹50 | ₹5,000 ÷ 100 | ✓ |
| 4,000 → 400 → 120 → ~30 a day | 120 × 1.5 a week ÷ 6 selling days = 30 | ✓ |
| “2× a kitchen’s break-even” | 30 vs 15 | ✓ |
| 10 kitchens at 150/day ≈ ₹10 cr sales, ₹2.7 cr profit | ₹10.2 cr, ₹2.69 cr | ✓ |
| India lunch spend ≈ ₹1.9 lakh cr | 5.1 cr × 250 × ₹150 = ₹1.91 lakh cr | ✓ arithmetic (but see below) |
| ~30g protein ≈ over half an adult’s daily need | ICMR-NIN 0.83 g/kg × 65 kg = 54g; 30/54 = 56% | ✓ |

## What was wrong, and what v6 does

| # | Issue in v5 | Why it matters | In v6 |
|---|---|---|---|
| 1 | **“₹22k to prove it” leaves out the ₹5k of tasting samples and referral credit** that the CAC slide spends. v5’s own ₹46k pilot profit already subtracts it. | The headline understates the cash needed by 23%. | “**₹27k to prove it**: a ₹22k pilot + ₹5k to win the first 100”. Earned back in ~220 pilot orders (about 9 days at 25 a day). |
| 2 | **“Home-style, ~30g, labelled, ₹219–249”** puts every main at ~30g, but the **Chipotle Salsa Bowl has no paneer** (chipotle rice, rajma, salsa). | It is probably well under 30g. A judge who reads the menu will catch it. | Protein is claimed for **paneer mains**; Appendix C lists the Chipotle Salsa Bowl as “under 30g, to test”. |
| 3 | “To guarantee 35g+: ~130g paneer instead of ~100g **(≈ +₹8)**” | At v5’s own ₹32 per 100g, +30g is **₹9.60**. | “about +₹10 a roll”. |
| 4 | Ghee Roast Bowl “**~32–35g**” protein | Its build (100g paneer ≈ 18.5g, 150g dal makhani ≈ 8–10g, jeera rice ≈ 4g) adds up to ~31–33g. 35g is not reachable as stated. | “~32g (est.)”. |
| 5 | Slide 3 says “10 lakh+ tech workers in Bengaluru, **eating lunch at work**” | The “eating lunch at work” part is an inference, not what CBRE measures. Many tech workers have subsidised cafeterias. | “10 lakh+ tech workers in Bengaluru (CBRE, 2025)”. |
| 6 | “84% of Indian consumers are **very concerned** about food safety” | v4 cited the same PwC stat as “84% **prioritise** food safety”. The wording drifted between versions. | The weaker claim both wordings support: “84% … are **concerned** about food safety”. **Check the exact wording in the PwC report.** |
| 7 | Appendix B claims “**one** money model” but uses two channel mixes | Break-even and kitchen profit use 60/40; the year-1 table lets direct fall to 55%. Only ~₹3k a month apart, but the slide says “one”. | Appendix B states both mixes, and which numbers use which. |
| 8 | App orders carry no wastage; direct orders carry 8% for wastage, offers and fees | App contribution is a little optimistic. | Sensitivity noted: with ~3% wastage on app orders, blended ≈ ₹82 and break-even ≈ 16 a day. The headline numbers are unchanged. |
| 9 | **India TAM ₹1.9 lakh cr** treats all 4.5 crore students as buying a ₹150 lunch, 250 days a year | Most students eat at home or a hostel mess, and colleges run fewer than 250 days. As a market size it is an upper bound at best. | Moved to the appendix as an “India-wide ceiling (gross)”. The main slide uses **Bengaluru: 10 lakh+ tech workers ≈ 25 crore workday lunches a year; one kitchen at 85 a day needs 0.01%**. |
| 10 | The cover **retypes the logo in Arial** | It breaks the brand rule “never retype the logo”. | The official vector logo (the one you sent) is used throughout. |

## Still to confirm (not changed, flagged)

- **AISHE 2023-24 “~4.5 crore”**: the latest AISHE I can confirm is 2021-22 (4.33 crore). Check that the 2023-24 figure is published before citing it.
- **Slide 2 quotes** (“If I eat out every day…”, etc.): the 15 Nov validation kit said no interviews had been recorded yet. If these come from later conversations, keep them; if they are paraphrases, label them that way. v6 labels them “What we heard from office-goers and students”.
- **Harsh’s café role**: v4 said “for 2 months”, v5 dropped it. v6 keeps v5’s wording on the slide; the film’s card says the same. Consider restoring the duration: it reads as more credible, not less.
- **Fat**: “Oily” is the headline problem, but 100g of full-fat paneer carries ~20–25g of fat, so the roll is ~35–40g of fat in total (about half its energy) even with ghee capped at 9g. Rule 3 measures only added fat. Expect a nutrition-minded judge to ask. Low-fat paneer, or wording rule 3 as “added fat”, closes the gap.
- **Price vs. spend**: the roll is ₹219 while the TAM assumes a ₹150 lunch and v4 put the ICP at ₹150–250. TOP sells a 30.5g tofu roll at ₹139. The deck’s answer (Lo! ₹279, EatFit ₹259–349, paid pre-orders as the test) is right; be ready to defend ₹219 out loud.
