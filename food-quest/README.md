# Lunch, honestly.

A mobile-first research form that feels like tapping through Instagram stories: **13 quick questions, mostly one tap each, about 90 seconds**, on how students and office-goers in Bengaluru really do weekday lunch. It covers pain points, demographics, spending, ordering habits and preferences. Answers go to a private Supabase (PostgreSQL) database. At the end, people get a printed **lunch receipt** of their answers and see how their lunch compares with others like them.

It replaces the story-game and AI-chat versions (both are in git history).

## Why it's designed this way

People drop out of forms because they feel like work: long pages, typing, not knowing how much is left, and nothing in it for them. So:

- **One small question per screen, like stories.** Segmented bars at the top show exactly how much is left, and each segment fills as you answer. Each part of the form has its own soft background colour (about you → last week → your last lunch out → your wishlist), so you can feel yourself moving through it.
- **Tap, don't type.** Answers are big emoji "stickers", pills or rows. A single tap selects and **moves on by itself** about half a second later. Screens with two small questions move on once both are answered, and multi-picks move on when you reach the limit. A Next button appears whenever a screen is complete.
- **Revisiting never jumps ahead.** Go Back to change something and the form waits for you to tap Next.
- **Last week is a rhythm, not a grid.** Tap Monday's lunch, then Tuesday's, and so on. Each day's emoji drops into a week strip, there's a "Same every day" shortcut after Monday, and the form sums it up ("3 of 5 lunches from outside home. Let's talk about those.") before moving on.
- **Only one thing to write, and it's optional.** The open question ("most annoying thing about weekday lunch") has a **mic button** for voice typing where the browser supports it. The dish question offers tap-to-fill suggestions.
- **A reward worth screenshotting.** The answers "print" as a café-style receipt: your week in emoji, your last lunch and what it cost, your wishlist and the most you'd happily pay. Then come the "You vs Bengaluru" comparison, a share button and the optional WhatsApp invite.
- **Small delights, never in the way:** stickers pop and wiggle when picked, the bill screen looks like a paper bill and names the dish you just entered, optional sound (off by default) and light haptics on Android. Everything respects "reduce motion".
- **Keyboard-friendly on computers:** number keys pick options (with small key hints on each sticker), Enter continues and Backspace goes back. Each new question receives focus for screen readers.

It is a **separate app** from the main website on purpose:
- Respondents never see the brand's name, menu or idea, so answers aren't biased.
- It deploys on its own to Vercel, from this `food-quest/` folder.

---

## The screens

| # | Screen | Stored as |
| --- | --- | --- |
| 1 | What a weekday looks like (student, office, hybrid, WFH) | `role` |
| 2 | Age and who you live with | `age_group`, `living` |
| 3 | Area at lunchtime (or type another) | `area`, `area_other` |
| 4 | Diet | `diet` |
| 5 | **Last week, Monday–Friday:** where each lunch came from | `week`, `outside_lunches` |
| 6 | Your last lunch that wasn't from home: what it was | `last_dish` |
| 7 | The bill: what it cost and how you got it | `last_price`, `last_channel` |
| 8 | When you decide, and how long you get | `decide_when`, `time_available` |
| 9 | How it left you feeling (up to 2) | `felt` |
| 10 | **In your own words:** the most annoying thing (optional, asked before any list) | `annoyance` |
| 11 | Which bothers you most (pick 1) | `biggest_pain` |
| 12 | What matters most (up to 3, in order) | `priorities` |
| 13 | The most you'd happily pay (slider, shows "₹ ?" until touched) | `budget_max` |

**Short path:** if all five lunches last week were home food or skipped, screens 6–11 are replaced by one question, *"What would make you buy lunch on a weekday?"* (up to 2, stored as `buy_triggers`). That's 8 screens, and it keeps non-buyers out of the pain and price numbers.

**End screen:** confetti, the lunch receipt, the **"You vs Bengaluru" card** (compares the person with their role group in their area, or their role group, or everyone, using totals from at least 30 answers; before that it says "You're one of the first N"), a share button, and the **optional WhatsApp invite** ("Up for a 10-minute chat? We'll buy you lunch."), stored in a **separate table** with no link to answers and hidden for under-18s.

---

## What's inside

| Part | Where |
| --- | --- |
| Questions, option codes, limits (single source of truth) | `lib/questions.ts` |
| Screen order, short path, when a screen is complete, section colours | `lib/slides.ts` |
| Server validation (Zod) and the exact database row | `lib/schema.ts` |
| Payload builder (drops answers from the path not taken) | `lib/answers.ts` |
| Submit API (validation, honeypot, rate limit, idempotent insert, comparison) | `app/api/submit/route.ts` |
| Opt-in API | `app/api/optin/route.ts`, `lib/optin.ts` |
| Shared request checks / Supabase client (server-only) | `lib/server/` |
| The UI | `components/Form.tsx` (flow, story bars, keyboard, saving), `Slides.tsx` (every screen), `Screens.tsx` (cover, saving, error, receipt, comparison, opt-in) |
| Illustrations / sound and haptics | `components/art.tsx` / `lib/client/sound.ts` |
| Tables, security and the comparison function | `supabase/migrations/20261204120000_lunch_study.sql` |
| Ready-made analysis queries | `supabase/analysis.sql` |
| Unit tests / API + database test | `tests/schema.test.ts`, `tests/slides.test.ts` / `scripts/integration-test.mts` |

---

## Setup, step by step

### 1. Create a Supabase project
1. Go to [supabase.com](https://supabase.com) and click **New project**.
2. Name it (e.g. `lunch-study`), set a strong database password (save it in a password manager), and choose the **Mumbai (ap-south-1)** region.
3. Wait about 2 minutes for it to finish.

### 2. Create the tables (run the migration)
1. Open **SQL Editor**, then **New query**.
2. Copy everything from `supabase/migrations/20261204120000_lunch_study.sql`, paste it, and click **Run**.
3. "Success. No rows returned" means it worked. It's safe to run again.

Prefer the command line? From `food-quest/`: `npx supabase login`, then `npx supabase link --project-ref <your-ref>`, then `npx supabase db push`.

What it creates:
- **`lunch_responses`:** one row per finished survey.
- **`chat_optins`:** WhatsApp numbers, kept separate.
- **`lunch_stats()`:** returns aggregates only.

Security:
- **Row Level Security** is on with **no public policies**.
- Public table and function privileges are revoked.
- The public "anon" key can't read, write or call anything.
- Only the website's server, using the secret key, can.

> Ran the earlier "Food Quest" or AI-chat versions? Their `survey_responses` and `lunch_chats` tables aren't used any more. Delete them when you're ready with `drop table if exists survey_responses, lunch_chats;`.

### 3. Get your two keys
In **Project Settings**:
- **Project URL:** under *Data API* (or *API*), e.g. `https://abcd1234.supabase.co`. This is `SUPABASE_URL`.
- **Secret key:** under *API Keys*, the **`service_role`** key (Legacy tab) or a **secret key** (`sb_secret_…`). This is `SUPABASE_SERVICE_ROLE_KEY`.

> The secret key can read and write everything. Never put it in front-end code, a `NEXT_PUBLIC_` variable, a screenshot or a chat.

### 4. Run it on your computer (optional)
```bash
cd food-quest
npm install
cp .env.example .env.local      # paste your two values into .env.local
npm run dev                     # open http://localhost:3000
```

### 5. Test a submission
1. Open the site with a test tag: `…/?utm_source=test`
2. Answer everything and press **Finish**. You should see "Done! Thank you.", your lunch receipt and the comparison card.
3. In Supabase, open **Table Editor**, then `lunch_responses`. Your row is there with `source = test`.
4. Delete test rows later: `delete from lunch_responses where source = 'test';`

Automated check (inserts clearly-marked rows, verifies them, deletes them):
```bash
BASE_URL=http://localhost:3000 SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... npm run test:integration
```

### 6. View responses and export CSV
- **View:** Table Editor, then `lunch_responses`. Click a cell to read long answers such as `annoyance`.
- **CSV:** Table Editor, then **Export**, then **Export as CSV**. Or run any query from `supabase/analysis.sql` and export the results.
- **Arrays:** `week`, `felt`, `priorities` and `buy_triggers` export as `{a,b,c}`. In Google Sheets, `=SPLIT(SUBSTITUTE(SUBSTITUTE(A2,"{",""),"}",""),",")` splits them.

### 7. Deploy to Vercel
1. On [vercel.com](https://vercel.com), click **Add New**, then **Project**, and import this GitHub repository.
2. **Important:** set **Root Directory** to `food-quest`. Framework is Next.js (auto-detected).
3. Under **Environment Variables**, add `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`.
4. Click **Deploy**. Open the URL, answer once with `?utm_source=test`, and check the row appears in Supabase.
5. Optional: add a neutral custom domain (one that doesn't reveal the brand), and set `NEXT_PUBLIC_SITE_URL` to it so link previews use it.

### 8. Share it
Tag every link so you can see which channel works:
- `…/?utm_source=whatsapp&utm_campaign=college_groups`
- `…/?utm_source=instagram&utm_campaign=story_dec`
- `…/?utm_source=offline&utm_campaign=mesa_desk`: for handing a phone to people in person. After each person, tap "Someone else want to answer on this phone?".

Aim for roughly half students and half office-goers, and 150–300 usable answers before drawing conclusions.

---

## Data dictionary

One row per finished survey. Option **codes** are stored, not on-screen labels.

| Column | Values |
| --- | --- |
| `role` (`role_group` merges hybrid into office) | `student`, `office`, `hybrid`, `wfh`, `other` |
| `age_group` | `under_18`, `18_21`, `22_25`, `26_30`, `31_40`, `40_plus` |
| `living` | `family`, `pg`, `flatmates`, `alone` |
| `area` (+ `area_other`) | `koramangala`, `hsr`, `btm`, `bellandur_orr`, `whitefield`, `electronic_city`, `indiranagar`, `cbd`, `manyata_hebbal`, `jp_jayanagar`, `other` |
| `diet` | `veg`, `egg`, `nonveg`, `jain`, `vegan` |
| `week` (5 items, Mon→Fri) | `home`, `canteen`, `app`, `out`, `mess`, `skipped` |
| `outside_lunches` | 0–5: days not `home` or `skipped` |
| `short_path` | `true` when `outside_lunches = 0` |
| `last_dish` | Free text, e.g. "veg thali" |
| `last_price` | `under_100`, `100_150`, `150_200`, `200_250`, `250_300`, `300_plus`, `included`, `cant_remember` |
| `last_channel` | `app`, `walk`, `canteen`, `mess`, `group`, `other` |
| `decide_when` | `night_before`, `morning`, `hour_before`, `when_hungry` |
| `time_available` | `under_20`, `20_40`, `40_60`, `flexible` |
| `felt` (0–2) | `satisfied`, `heavy`, `still_hungry`, `overpaid`, `unhealthy`, `meh` |
| `annoyance` | Optional one-liner (up to 280 characters) |
| `biggest_pain` | `too_expensive`, `oily_heavy`, `small_portions`, `slow`, `same_options`, `not_proper`, `unhealthy`, `hygiene`, `inconsistent`, `nothing` |
| `buy_triggers` (short path, 1–2) | `cheap`, `taste`, `fast`, `healthy`, `busy`, `variety`, `none` |
| `priorities` (1–3) | `price`, `taste`, `filling`, `speed`, `light`, `healthy`, `protein`, `home_style`, `variety`, `hygiene`, `consistency` |
| `budget_max` | ₹60–400 (400 means "400+") |
| `completion_seconds`, `flagged_fast` | Flagged if under 25 s (15 s on the short path). Exclude these |
| `device_type`, `source`, `utm_medium`, `utm_campaign` | From the device and the link |
| `survey_version` | `2026-12-v2`. Bump it in `lib/questions.ts` whenever questions or codes change |

`chat_optins`: `whatsapp` (`+91XXXXXXXXXX`), `created_on` (date only).

Never stored with answers: names, phone numbers, emails, GPS, exact addresses or IP addresses.

---

## Research design notes

- **The problem is proved without naming it.** Nothing mentions a brand, a menu, "homely" or "protein" until the last screen's list. Query 10 in `analysis.sql` measures the homely-food gap from behaviour: felt heavy or sleepy, oily food, "nothing feels like a proper meal".
- **Behaviour before opinions.** Last week's actual lunches and the real price of one specific lunch come before any "what matters" question.
- **The open question comes before any list,** so people's own words aren't shaped by our options.
- **Order bias is reduced.** Options in feelings, pain, triggers and priorities are shuffled once per person. "Nothing really" and "Nothing, home food works" stay last. The order is kept on Back and refresh.
- **Anchoring:** the budget slider shows "₹ ?" until touched, and Finish stays off until it's set.
- **Known caveat:** "High protein" and "Home-style" appear in the priorities list, which makes them easier to pick. Check them against the open answers (query 12).

---

## How it handles failures

- **Success only after the database confirms the insert.**
- **No duplicates on retry:**
  - Every survey gets a random ID when it starts, and retries reuse it.
  - The database ignores a second insert with the same ID.
  - So "saved, but the reply was lost" followed by "Try again" still leaves exactly one row.
- **Answers are kept** in the browser tab until success:
  - Refreshing mid-way resumes on the same screen.
  - Offline, server error, too many tries and invalid answers each get their own retry message.
- **After finishing,** refreshing shows the result again and never resubmits.
- **The comparison is a bonus.** If it fails, the answers are still saved and the person still sees success.

---

## Test checklist

Status from the build session on 5 Dec 2026, run on this code.

| Area | Check | Status |
| --- | --- | --- |
| Full path | All 13 screens on iPhone 13; one tap moves on; two-part screens wait for both; multi-picks move on at the limit; every answer verified in the database row | ✅ Playwright |
| Short path | All-home week ("Same every day") → 8 screens; stored correctly with the buying questions empty | ✅ Playwright, Pixel 7 |
| Week | Day-by-day tagging, "Same every day", summary line, edit a day by tapping it | ✅ |
| Back / refresh | Back keeps answers and never auto-advances; refresh resumes on the same screen; refresh after finishing shows the thank-you, no resubmit | ✅ |
| "Other" area | Asks which area and waits for it | ✅ |
| Budget | Shows "₹ ?" and Finish stays off until the slider is touched | ✅ |
| Saving | "Printing your receipt" → thank-you, receipt, comparison; a server error shows a friendly retry, stores nothing, and the retry saves exactly one row | ✅ |
| Opt-in | Saved separately; hidden for under-18s | ✅ |
| Keyboard | Question focused on each screen; number keys pick; Enter continues; Backspace goes back | ✅ Desktop 1280 px |
| Layout | No horizontal scroll at 320 and 390 px | ✅ |
| Database insert | Local PostgreSQL 16 + PostgREST with Supabase's roles. ⚠️ **Not yet run against your live Supabase project** (no credentials in the build environment). Do step 5 once after setup | ✅ local |
| Security | Anon key can't read tables or call the function; secret key not in browser bundles; honeypot, cross-origin, non-JSON and oversized requests rejected; rate limit after 8 per 10 min | ✅ Tested locally |
| Unit tests | `npm test` | ✅ 21 passing |
| Integration test | `npm run test:integration` | ✅ all passing (local) |

Before going live:
- [ ] Run the migration on your Supabase project (step 2).
- [ ] Deploy to Vercel with the two env vars (step 7).
- [ ] Answer once on your phone with `?utm_source=test`, confirm the row in Table Editor, then delete it.
- [ ] Send it to 5 friends first, watch one of them do it if you can, and fix anything confusing before the big push.

---

## Limits to know

- **Rate limiting is per server instance** (in memory). It slows abuse but isn't a hard wall on Vercel. Duplicate protection doesn't depend on it.
- **Progress is saved per browser tab.** Closing the tab before Finish loses that attempt. Nothing partial is stored.
- **Voice typing** depends on the browser (Chrome on Android and computers, Safari on iPhone). Where it's missing, the mic button simply doesn't appear.
- **The comparison card is a snapshot** taken when someone finishes. It doesn't update later.
