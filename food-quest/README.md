# Lunch, honestly.

A mobile-first **story game** that is really a research study: **9 questions, about 2 minutes**, on how students and office-goers in Bengaluru really do weekday lunch. It covers pain points, demographics, spending, ordering habits and preferences. Answers go to a private Supabase (PostgreSQL) database. At the end, people unlock a **lunch card** and see how their lunch compares with others like them.

## How the game works

- **One weekday, five chapters.** Full-screen chapter cards play between sections: *Morning* (8:30 AM), *The rewind* (last week), *Lunch hour* (1 PM), *After lunch* (2:30 PM) and *The wishlist* (7 PM). The sky colour, the sun's position and the buddy's mood change with the time of day. Each card moves on by itself after about 3 seconds; a tap, Continue, Enter or Escape skips it. Back skips chapter cards.
- **A lunchbox buddy** stands in for the player. It wears the player's role (a cap for students, an ID badge for office-goers, headphones for work-from-home) and their diet mark (veg, egg or non-veg), and its face reacts to answers.
- **Every question has its own graphic:**
  - an illustrated Bengaluru map with tappable pins;
  - a Monday–Friday plate tracker with stamps;
  - a live printed receipt for the last lunch;
  - a clock whose hands move to the chosen time;
  - lunch "villains" for the pain question;
  - a lunch box that fills up with the player's priorities;
  - a coin stack for the budget.
- **The header** shows an in-game clock and progress.
- **Sound** (off by default, toggle in the header) and light **haptics** on Android. Both are skipped when the phone asks for reduced motion, and so are the animations.
- **The ending:** confetti and a collectible **lunch card** that tilts under your finger. It shows a playful title from last week's lunches (for example *The Delivery Regular*), the buddy, the player's area, their week, their nemesis villain and their wishlist. The "You vs Bengaluru" comparison follows, then the share button ("Challenge a friend") and the opt-in.

**The story never changes the data.** Every villain name is shown next to the plain answer, all villains are equally dramatic so none sounds "right", and the stored codes are exactly the same as in the plain form. The story layer lives in `lib/story.ts` and the illustrations in `components/art.tsx`.

It is a **separate app** from the main website on purpose:
- Respondents never see the brand's name, menu or idea, so answers aren't biased.
- It deploys on its own to Vercel, from this `food-quest/` folder.

---

## The questions

| # | Screen | What you learn |
| --- | --- | --- |
| 1 | **You:** role, age, living situation (one screen) | Segment |
| 2 | **Where you are at lunchtime** (area chips) and diet | Demand by area |
| 3 | **Last week, Monday–Friday:** tap each day and tag where lunch came from | Real lunch mix, how often they buy, who you'd replace |
| 4 | **Last lunch that wasn't from home:** what, cost, how they got it | Actual price and channel |
| 5 | **Timing:** when they decide, how long they get | Pre-order vs on-demand, the speed promise |
| 6 | **How that lunch left them feeling** (up to 2) | Pain in their own experience |
| 7 | **One line: most annoying thing about weekday lunch** (optional, asked before any list) | Unprompted pain |
| 8 | **Which bothers you most** (pick 1) | Ranked pain |
| 9 | **What matters most** (up to 3) + **comfortable budget** slider | Preferences and price ceiling |

**Short path:** if all five lunches last week were home food or skipped, screens 4–8 are replaced by one question, *"What would make you buy lunch on a weekday?"*. That keeps non-buyers out of the pain and price numbers. The short path is 5 screens.

**End screen:**
- **"You vs Bengaluru" card:** compares the person with their role group in their area, or their role group, or everyone. It only uses totals from at least 30 answers. Before that, it says "You're one of the first N" (or "the very first").
- **Optional WhatsApp opt-in:** "Up for a 10-minute chat? We'll buy you lunch." It's stored in a **separate table** with no link to answers and only the date, never the time. It's hidden for under-18s.

---

## What's inside

| Part | Where |
| --- | --- |
| Questions, option codes, limits, paths (single source of truth) | `lib/questions.ts` |
| Server validation (Zod) and the exact database row | `lib/schema.ts` |
| Continue rules, short path, payload builder | `lib/answers.ts` |
| Submit API (validation, honeypot, rate limit, idempotent insert, comparison) | `app/api/submit/route.ts` |
| Opt-in API | `app/api/optin/route.ts` |
| Shared request checks / Supabase client (server-only) | `lib/server/` |
| The UI | `components/Quest.tsx` (flow), `Questions.tsx` (screens), `Screens.tsx` (intro, saving, lunch card, results), `Scene.tsx` (chapter cards), `Chrome.tsx`, `ui.tsx` |
| Story layer: chapters, in-game clock, villains, end-card titles | `lib/story.ts` |
| Illustrations: buddy, map, skyline, villains, clock, coins | `components/art.tsx` |
| Sound and haptics | `lib/client/sound.ts` |
| Tables, security and the comparison function | `supabase/migrations/20261204120000_lunch_study.sql` |
| Ready-made analysis queries | `supabase/analysis.sql` |
| Unit tests / API + database test | `tests/schema.test.ts` / `scripts/integration-test.mts` |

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

> Ran the earlier "Food Quest" version? Its `survey_responses` table isn't used any more. Delete it when you're ready with `drop table if exists survey_responses;`.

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
2. Answer everything and press **Finish**. You should see "Thank you. That's genuinely useful." and the comparison card.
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

Status from the build session on 4 Dec 2026, run on this code (57 Playwright checks across 4 runs).

| Area | Check | Status |
| --- | --- | --- |
| Full path | All 9 screens; auto-advance only when a screen first completes; none when revisiting | ✅ Playwright, iPhone 13 |
| Story | Chapter cards play in order, focus their title, move on by themselves, skip with Continue or Escape; short path skips the lunch and after-lunch chapters; lunch card shows the right title, villain and budget | ✅ |
| Short path | All-home week → 5 screens; "Nothing" replaces other picks; stored correctly | ✅ Playwright, Pixel 7 |
| Week tracker | Tap to tag, "Same every day", edit a day, live count | ✅ |
| Limits | 2 feelings, 3 priorities, 4th blocked with message; server rejects too many | ✅ UI + API |
| Required vs optional | Continue rules per screen; open answer can be skipped; budget must be set | ✅ |
| Back / refresh | Back keeps answers; refresh resumes; refresh after finishing shows result, no resubmit | ✅ |
| Database insert | Every field verified in the database for both paths | ✅ Local PostgreSQL 16 + PostgREST v16.6 with Supabase's roles. ⚠️ **Not yet run against your live Supabase project** (no credentials in the build environment). Do step 5 once after setup |
| Comparison card | "The very first" / "one of the first" before 30; area + role group with 30+; falls back to role group | ✅ |
| Opt-in | Normalised to +91, duplicates ignored, invalid explained, hidden for under-18, not linked | ✅ |
| Security | Anon key can't read tables or call the function (permission denied); secret key not in browser bundles | ✅ Tested locally |
| Failure handling | 500 shows retry and stores nothing; lost reply then retry gives exactly 1 row | ✅ |
| Spam | Honeypot not stored; cross-origin, non-JSON and oversized rejected; rate limit after 8 per 10 min | ✅ |
| Layout | No horizontal scroll at 320 and 390 px; desktop keyboard start, arrows + Space pick | ✅ |
| Unit tests | `npm test` | ✅ 17 passing |
| Integration test | `npm run test:integration` | ✅ 33 passing (local) |

Before going live:
- [ ] Run the migration on your Supabase project (step 2).
- [ ] Deploy to Vercel with the two env vars (step 7).
- [ ] Answer once on your phone with `?utm_source=test`, confirm the row in Table Editor, then delete it.
- [ ] Send it to 5 friends first, read their rows, and fix anything confusing before the big push.

---

## Limits to know

- **Rate limiting is per server instance** (in memory). It slows abuse but isn't a hard wall on Vercel. Duplicate protection doesn't depend on it.
- **Progress is saved per browser tab.** Closing the tab before Finish loses that attempt. Nothing partial is stored.
- **The comparison card is a snapshot** taken when someone finishes. It doesn't update later.
