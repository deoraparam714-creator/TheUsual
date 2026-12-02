"""Write SCRIPT.md (the recording-ready narration with start timecodes) from narration.json + timing.json.

    python3 scripts/script_md.py
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
nar = json.loads((ROOT / "src/data/narration.json").read_text(encoding="utf-8"))
tim = json.loads((ROOT / "src/data/timing.json").read_text(encoding="utf-8"))

ON_SCREEN = {
    "s01": "“Lunch.” → Mon–Fri: “What’s for lunch?” + tally → “Every day. / No lunch you can trust.”",
    "s02": "There’s no lunch you can trust, every day. Oily: sluggish by 4 pm · Unreliable: nothing nearby to count on · A black box: no idea what’s inside → “So people compromise, every single workday.” Who feels it: office-goers and students.",
    "s03": "10 lakh+ tech workers in Bengaluru (CBRE, 2025) · 23M high-protein Swiggy orders in 2025, led by Bengaluru · 84% of Indian consumers concerned about food safety (PwC, 2025) → “China’s cities trust eating out every day. / India’s lunch is next.”",
    "s04": "The lime full stop becomes the logo. “A clean lunch you can trust, every day.” Home-style vegetarian rolls and bowls. From ₹219 (Paneer Makhani Roll ₹219 · Ghee Roast Roll ₹219 · Ghee Roast Bowl ₹249) → “~30g protein per roll*”. *Our estimate from ingredient labels; grams go on the pack only after the lab test. Concept photography.",
    "s05": "Clean, defined: six rules we can measure. Each card lights as it is said. Measured against ICMR-NIN’s lunch plate: ~30g protein (est.) vs the 15–20g a lunch needs.",
    "s06": "Order by 9. Lunch by 12:30. Timeline 9:00 AM pre-orders close (WhatsApp, prepaid) → Cook → Label → 12:30 PM delivered → Reorder. 8 shared bases → 5 mains + 3 dunks: fast, consistent, kiosk-ready.",
    "s07": "Free tasting dinner · 11 Mesa students · 22 Nov 2026: 11 · 9.0/10 (range 8.6–9.4) · cold coffee 10/10 → “A free dinner proves taste, not payment.” Next proof → 25 paid orders a day, 3 weeks running → 30% reorder within 14 days.",
    "s08": "Waterfall per roll: ₹219 → −10 GST → −69.5 to make → −17.5 wastage, offers, fees → ₹122 pilot order → −25 delivery → ₹97 kitchen order. ₹67 Swiggy/Zomato (at ₹263) · ₹85 blended (60% direct) · 15 orders a day to break even on a ₹30k-a-month kitchen.",
    "s09": "One walkable catchment can fill a kitchen. 4,000 reachable [Estimate · to verify] → 400 try us (10%) [Target] → 120 regulars (30%) [Target] → ~30 orders a day [Modeled] = 2× break-even. “Then we repeat it, with office kiosks in year two.”",
    "s10": "₹27,000 to prove demand (lab tests 10,000 · recipe trials 7,000 · packaging 3,000 · contingency + FSSAI 2,000 · first 100 customers 5,000), earned back in ~220 pilot orders. Param Deora and Harsh Dubey cards. First hire: a full-time cook at 24 orders a day.",
    "s11": "“Lunch is the meal everyone eats outside, and nobody trusts.” → “We want to be the lunch you never think twice about.” → logo → “Same time tomorrow?” (hold ~4 s)",
}


def tc(s: float) -> str:
    m = int(s // 60)
    return f"{m:02d}:{s - 60 * m:05.2f}"


lines = {l["id"]: l for l in tim["lines"]}
scenes = {s["id"]: s for s in tim["scenes"]}
words = sum(len(l["text"].split()) for s in nar["scenes"] for l in s["lines"])
out = [
    "# the usual. — Narration script (recording-ready)",
    "",
    f"Film v2, from pitch v6. Runtime **{tc(tim['seconds'])}** at 30 fps · {words} words · timecodes are where each line **starts** in the cut.",
    "",
    "How to record a founder voice-over that drops straight into the film:",
    "",
    "1. Record in a quiet, soft-furnished room, mouth ~15 cm from the mic, 48 kHz WAV.",
    "2. Start each line at its timecode (play `deliverables/the-usual-pitch-film_score-only.mp4` in your headphones as a guide). A line can finish early but must not run into the next one.",
    "3. Bold lines are followed by a longer pause: let them land.",
    "4. Save as `audio/vo/founder.wav`, then run `python3 audio/scripts/mix.py founder --mux out/visual-master.mp4 deliverables/the-usual-pitch-film-founder.mp4`.",
    "",
    "Pronunciation: Param (PUH-rum), Deora (DAY-oh-ra), Dubey (DOO-bay), lakh (laakh), FSSAI (F-S-S-A-I), Mesa (MAY-sa), ₹ = rupees.",
    "",
]
for sc in nar["scenes"]:
    s = scenes[sc["id"]]
    out += [f"## {sc['id'][1:]} · {sc['title']}  `{tc(s['start'])}–{tc(s['end'])}`", "", "| Starts | Line |", "|---|---|"]
    for ln in sc["lines"]:
        text = ln["text"] if ln.get("pause", 0) < 0.9 else f"**{ln['text']}**"
        out.append(f"| {tc(lines[ln['id']]['start'])} | {text} |")
    out += ["", f"On screen: {ON_SCREEN[sc['id']]}", ""]
(ROOT / "SCRIPT.md").write_text("\n".join(out) + "\n", encoding="utf-8")
print(f"SCRIPT.md: {len(nar['scenes'])} scenes, {words} words, {tc(tim['seconds'])}")
