# The Food Quest

A mobile-first, game-style research experience: **11 questions, 3 levels, about 3 minutes**, about how Bengaluru eats, chooses and spends on everyday meals. Answers are saved to a private Supabase (PostgreSQL) database.

It is a **separate app** from the main website on purpose:
- Respondents never see the brand's name, domain, fonts or metadata, so answers aren't biased by the product idea.
- It deploys on its own to Vercel, from this `food-quest/` folder.

---

## What's inside

| Part | Where |
| --- | --- |
| Questions, option codes, levels, XP rules (single source of truth) | `lib/questions.ts` |
| Server validation (Zod) and the exact database row | `lib/schema.ts` |
| Continue-button rules and the payload builder | `lib/answers.ts` |
| Submit API (validation, honeypot, rate limit, idempotent insert) | `app/api/submit/route.ts` |
| Supabase client (server-only) | `lib/server/supabase.ts` |
| The game UI | `components/Quest.tsx`, `Questions.tsx`, `Screens.tsx`, `Chrome.tsx` |
| Database table and security | `supabase/migrations/20261204000000_create_survey_responses.sql` |
| Ready-made analysis queries | `supabase/analysis.sql` |
| Unit tests / API + database test | `tests/schema.test.ts` / `scripts/integration-test.mts` |

---

## Setup, step by step

### 1. Create a Supabase project
1. Go to [supabase.com](https://supabase.com), sign in, and click **New project**.
2. Pick a name (e.g. `food-quest`), set a strong database password (save it in a password manager), and choose the **Mumbai (ap-south-1)** region, which is closest to Bengaluru.
3. Wait about 2 minutes for it to finish setting up.

### 2. Create the table (run the migration)
1. In your project, open **SQL Editor**, then **New query**.
2. Open `supabase/migrations/20261204000000_create_survey_responses.sql` from this folder, copy everything, paste it in, and click **Run**.
3. You should see "Success. No rows returned". It's safe to run again.

Prefer the command line? From `food-quest/`: `npx supabase login`, then `npx supabase link --project-ref <your-ref>`, then `npx supabase db push`.

What it sets up:
- **The table:** `survey_responses`.
- **Row Level Security** turned **on**, with **no public policies**. The public "anon" key can neither read nor write.
- **Grants:** public table privileges revoked as a second lock.
- **Inserts:** only the website's server can add rows, using the secret key.

### 3. Get your two keys
In Supabase, go to **Project Settings**:
- **Project URL:** under *Data API* (or *API*), e.g. `https://abcd1234.supabase.co`. This is `SUPABASE_URL`.
- **Secret key:** under *API Keys*, the **`service_role`** key (legacy tab) or a **secret key** (`sb_secret_…`). This is `SUPABASE_SERVICE_ROLE_KEY`.

> The secret key can read and write everything. Never put it in front-end code, a `NEXT_PUBLIC_` variable, a screenshot or a chat. This app only uses it on the server.

### 4. Run it on your computer (optional)
```bash
cd food-quest
npm install
cp .env.example .env.local      # then paste your two values into .env.local
npm run dev                     # open http://localhost:3000
```

### 5. Test a submission
1. Open the site with a test tag: `http://localhost:3000/?utm_source=test`
2. Play to the end and press **Finish quest**. You should see the "Your answers are in" card.
3. In Supabase, open **Table Editor**, then `survey_responses`. Your row is there, with `source = test`.
4. To remove test rows later, run `delete from survey_responses where source = 'test';` in the SQL Editor.

Automated check (inserts a few clearly-marked rows, verifies them, then deletes them):
```bash
BASE_URL=http://localhost:3000 SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... npm run test:integration
```

### 6. View responses
**Table Editor**, then `survey_responses`. Each row is one completed quest. Click a cell to read long answers such as `recent_experience`.

### 7. Export to CSV
- **Quickest:** in Table Editor, open `survey_responses`, then **Export**, then **Export as CSV**.
- **Filtered:** in SQL Editor, run any query (for example from `supabase/analysis.sql`), then **Export**, then **CSV** on the results.

Array columns (`meal_sources`, `meal_priorities`) export as `{a,b,c}`. In Google Sheets, `=SPLIT(SUBSTITUTE(SUBSTITUTE(A2,"{",""),"}",""),",")` splits them.

### 8. Deploy to Vercel
1. Push this repository to GitHub (already done if you're reading this there).
2. On [vercel.com](https://vercel.com), click **Add New**, then **Project**, and import the repository.
3. **Important:** set **Root Directory** to `food-quest`. Framework: Next.js (auto-detected). Leave build settings as they are.
4. Under **Environment Variables**, add `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` (all environments).
5. Click **Deploy**. Then open the URL, play once with `?utm_source=test`, and check the row appears in Supabase.
6. Optional: add a neutral custom domain under **Settings**, then **Domains**, and set `NEXT_PUBLIC_SITE_URL` to it so link previews use it. Pick one that doesn't reveal the brand.

### 9. Share it
Add a campaign tag to every link so you can see which channel brings finishers:
- `https://your-quest.vercel.app/?utm_source=whatsapp&utm_campaign=college_groups`
- `…/?utm_source=instagram&utm_campaign=story_dec`
- `…/?utm_source=offline&utm_campaign=mesa_desk`, for handing a phone to people in person. After each person finishes, tap "Someone else want to play on this phone?".

---

## Data dictionary

One row per completed quest. Option **codes** are stored (stable for analysis), not the on-screen labels.

| Column | Question | Values |
| --- | --- | --- |
| `age_group` | Q1 | `under_18`, `18_21`, `22_25`, `26_30`, `31_40`, `above_40` |
| `occupation` (+ `occupation_other`) | Q2 | `college_student`, `working_professional`, `freelancer`, `entrepreneur`, `other` |
| `neighbourhood` | Q3 | Free text (suggested areas or typed) |
| `living_situation` (+ `_other`) | Q4 | `with_family`, `pg_hostel`, `shared_apartment`, `alone`, `other` |
| `dietary_preference` (+ `_other`) | Q5 | `pure_veg`, `veg_eggs`, `non_veg`, `vegan`, `no_fixed`, `other` |
| `meal_sources` (array) | Q6 | `home_cooked`, `pg_mess`, `canteen`, `tiffin`, `restaurant_qsr`, `delivery_apps`, `street_food`, `skip_irregular` |
| `purchase_frequency` | Q7 | `0`, `1_2`, `3_4`, `5_6`, `daily` |
| `recall_skipped` | Q8 | `true` only if Q7 = `0` and they had no meal to recall |
| `latest_meal_description` | Q8-A | Free text, e.g. "paneer roll" |
| `latest_meal_source` (+ `_other`) | Q8-B | `restaurant_qsr`, `delivery_apps`, `street_vendor`, `canteen`, `tiffin`, `pg_mess`, `other` |
| `latest_meal_price` | Q8-C | `below_100`, `100_149`, `150_199`, `200_249`, `250_plus`, `free_included`, `cannot_remember` |
| `meal_priorities` (array, 1–3) | Q9 | `affordable`, `taste`, `portion`, `convenience`, `hygiene`, `nutrition`, `protein`, `homely`, `variety`, `consistency`, `offers` |
| `biggest_frustration` | Q10 | `too_expensive`, `small_portions`, `oily_heavy`, `hard_nutritious`, `hard_protein`, `not_homely`, `inconsistent`, `hygiene`, `little_variety`, `slow_delivery`, `no_problem`, `something_else` |
| `frustration_other_text` | Q10 | Only when `something_else` |
| `recent_experience` | Q11 | Optional story (up to 2,000 characters) |
| `completion_duration_seconds` | | Seconds from Start to Finish |
| `flagged_fast` | | `true` if finished in under 40 s (consider excluding these) |
| `device_type` | | `mobile`, `tablet`, `desktop` |
| `source`, `utm_medium`, `utm_campaign` | | From the link (`utm_source`, `source` or `ref`) |
| `survey_version` | | `2026-12-v1`. Bump it in `lib/questions.ts` whenever you change questions or codes |

Never stored: names, phone numbers, emails, GPS, exact addresses or IP addresses.

---

## Research design notes

- **No hints about the product.** Nothing on the site mentions a menu, protein products or a brand. The privacy page says honestly that an early-stage food startup runs it, without naming it or the idea.
- **Order bias reduced:** options in Q6, Q9 and Q10 are shuffled once per respondent. "Skip meals", "No major problem" and "Something else" always stay last. The order is kept when going Back or refreshing.
- **Real behaviour over opinions:** Q7 asks about the last 7 days and Q8 about one specific recent meal and its actual price, not "what would you pay".
- **No judgement:** XP is identical for every answer, so no option is "better". The weekly visual shows plates, not scores. Copy says "no right or wrong week".
- **Q11 nudge without pressure:** if someone tries to finish with an empty story, they see one gentle nudge, then "Finish anyway". The example is hidden behind "Need an example?" and is deliberately about a different situation, to avoid putting words in people's mouths.
- **Quality flags:** `flagged_fast` marks speed-runners. The honeypot silently drops bots.
- **Known caveat:** the priorities and frustrations lists include `protein` and `homely` alongside many others. They sit in shuffled lists, but remember that an option being on the list makes it easier to pick. Lean on Q11 stories and `something_else` texts to check what people raise unprompted.

---

## How it handles failures

- **Saved only after the database confirms.** The success screen appears only after the database confirms the insert.
- **No duplicates on retry:**
  - Every quest gets a random ID when it starts, and retries reuse it.
  - The database ignores a second insert with the same ID.
  - So "saved, but the reply was lost" followed by "Try again" still leaves exactly one row.
- **Answers are kept** in the browser tab (sessionStorage) until success:
  - Refresh mid-quest and you're back on the same question.
  - Errors show a friendly retry screen. Offline, server error, too many tries and invalid answers each have their own message.
- **Refreshing after finishing** shows the food card again. It never resubmits.

---

## Test checklist

Status from the build session on 4 Dec 2026.

| Area | Check | Status |
| --- | --- | --- |
| Questions | All 11 screens render and accept answers | ✅ Tested (Playwright, iPhone 13 + Pixel 7) |
| Single choice | Selects, auto-advances the first time only, no auto-advance when revisiting | ✅ Tested |
| Multi choice | Q6 multi-select, "skip meals" pinned last | ✅ Tested |
| Max three | Q9 counter "3 of 3 priorities selected", 4th tap blocked | ✅ Tested (UI + server rejects 4) |
| Other fields | Q5 "Other" text saved; Q10 "Something else" requires text | ✅ Tested |
| Back | Back keeps answers | ✅ Tested |
| Required vs optional | Continue disabled until required parts are done; Q11 optional with one nudge | ✅ Tested |
| Zero purchases | Q8 copy adapts and can be skipped; stored as `recall_skipped = true` | ✅ Tested |
| Refresh | Mid-quest resumes; after finishing shows the card, no resubmit | ✅ Tested |
| Mobile layout | No horizontal scroll at 320, 390, 412 px | ✅ Tested |
| Desktop layout | 1440 px centred column, keyboard flow | ✅ Tested |
| Keyboard | Focus moves to each question; arrows + Space pick; Enter continues | ✅ Tested |
| Reduced motion | Flow works with reduced motion | ✅ Tested |
| Database insert | Real insert, all fields correct | ✅ Tested against **local** PostgreSQL 16 + PostgREST v16.6 (Supabase's API layer) with Supabase's roles. ⚠️ **Not yet tested against a live Supabase project**: no credentials in the build environment. Do step 5 once after setup. |
| Security | Anon key cannot read or insert (HTTP 401) even with Supabase's auto-expose defaults; secret key not in browser bundles | ✅ Tested locally |
| Failure handling | Server error shows retry, nothing stored; offline message | ✅ Tested |
| Retry / duplicates | Lost reply then retry gives exactly 1 row | ✅ Tested |
| Spam | Honeypot not stored; cross-origin rejected; non-JSON and oversized rejected; rate limit after 8 per 10 min | ✅ Tested |
| Not configured | Missing keys give a 503 and the retry screen (never a fake success) | ✅ Tested |
| Unit tests | `npm test` (validation rules) | ✅ 11 passing |

Before going live, do yourself:
- [ ] Run the migration on your Supabase project (step 2).
- [ ] Deploy to Vercel with the two env vars (step 8).
- [ ] Play once on your phone with `?utm_source=test`, confirm the row in Table Editor, then delete it.
- [ ] Share the link with 5 friends first, read their rows, and fix any confusing wording before the big push.

---

## Limits to know

- **Rate limiting is per server instance** (in memory). It slows abuse but isn't a hard wall on Vercel. Duplicate protection doesn't depend on it.
- **Sound** is off by default. The speaker button turns on small synthesised blips.
- **Progress is saved per browser tab.** Closing the tab before finishing loses that attempt. Nothing partial is stored in the database.
