# Lunch, honestly.

A mobile-first **research chat**. People talk with **Tara**, a friendly AI interviewer (run through OpenRouter, which can use models from Google, Anthropic and others; or directly on Claude), for about 3 minutes about how they really do weekday lunch in Bengaluru. They can write in **English, Hindi (Devanagari) or Hinglish**, and type or speak. Tara asks about six things, one question at a time, reacting to what they say the way a kind friend would. When the chat ends, the transcript goes to a private Supabase (PostgreSQL) database, and an AI summary turns it into tidy columns you can count: role, area, spend, budget, pain points, wants and quotes.

It replaces the earlier form and story-game versions (both are in git history). Nobody has to fill anything in: it's a conversation.

It is a **separate app** from the main website on purpose:
- Respondents never see the brand's name, menu or idea, so answers aren't biased.
- It deploys on its own to Vercel, from this `food-quest/` folder.

---

## How the chat works

1. **Pick a language** on the first screen: English, हिंदी or Hinglish. The intro says plainly that Tara is an AI and that the chat is anonymous.
2. **Tara opens** with three fixed messages (instant, no AI call): who she is, "no right or wrong answers", and the first question (student, office or work-from-home?). Tap-to-send quick replies are offered for that first question only.
3. **The conversation.** Each reply streams back word by word, after a short typing indicator. Tara covers six topics, in roughly this order:
   1. Who they are and which area they're in at lunchtime (living situation if it comes up).
   2. The story of their last weekday lunch: what, where from, cost, how they felt after.
   3. Their usual pattern: home food vs other days, spend, when they decide, how much time.
   4. What bothers them most, with one real example.
   5. Their ideal weekday lunch and the most they'd happily pay.
   6. Wrap-up: veg/egg/non-veg, age group, anything else.
4. **The ending.** Tara sends a warm closing message that mentions something specific they said, and a **Finish and save my chat** button appears. After 3 replies, people can also tap **I'm done, save my chat** at any time.
5. **Saved.** Confetti, a thank-you, a share button, and the optional WhatsApp invite to a 10-minute call with a real person.

**Voice typing:** a mic button appears where the browser supports it (Chrome on Android, Safari on iPhone, Chrome/Edge on computers). It fills the text box; people can fix it before sending.

**How Tara is told to talk** (`systemPrompt()` in `lib/server/interview.ts`):
- one question per message, under 45 words, no lists or markdown;
- react briefly and specifically before each question; no empty praise;
- mirror the person's language and script, and switch if they switch; "aap" in Hindi/Hinglish;
- at most one follow-up per topic; skip topics they've already answered;
- **stay neutral:** never suggest answers, never mention a brand, product, menu or solution, and never bring up "homely", "home-style", "protein" or "healthy" unless they do first;
- **privacy and care:** never ask for name, phone, email, exact address, company or college; be kind and don't probe on money trouble, stress or health; steer off-topic requests back to lunch.

**Safety rails in code:**
- After 10 replies the server tells Tara to wrap up; after 18 the chat is closed.
- Messages are capped at 600 characters; the whole request at 96 KB.
- The closing message ends with a hidden marker (`[[END]]`) that the server strips and turns into the Finish button.

---

## What's inside

| Part | Where |
| --- | --- |
| Languages, opening messages, quick replies, limits, request shapes, privacy scrubber | `lib/chat.ts` |
| Tara's instructions, the streaming wrapper, summary instructions (shared by both AIs) | `lib/server/interview.ts` |
| Which AI runs the chat (OpenRouter if configured, else Claude) | `lib/server/ai.ts` |
| OpenRouter / Claude versions of the reply and the summary | `lib/server/openrouter.ts` / `lib/server/claude.ts` |
| The summary's fields (Zod schema) | `lib/insights.ts` |
| Chat API (streams Tara's reply) | `app/api/chat/route.ts` |
| Finish API (scrubs, stores once, then adds the summary) | `app/api/finish/route.ts` |
| Opt-in API | `app/api/optin/route.ts`, `lib/optin.ts` |
| Request checks, rate limit, Supabase client (server-only) | `lib/server/` |
| The UI | `components/Chat.tsx` (the chat), `Screens.tsx` (intro, done, opt-in), `Chrome.tsx`, `ui.tsx` |
| Illustrations / sound and haptics | `components/art.tsx` / `lib/client/sound.ts` |
| Tables and security | `supabase/migrations/20261205090000_lunch_chats.sql` |
| Ready-made analysis queries | `supabase/analysis.sql` |
| Unit tests / API + database test | `tests/chat.test.ts` / `scripts/integration-test.mts` |

---

## Setup, step by step

### 1. Create a Supabase project
1. Go to [supabase.com](https://supabase.com) and click **New project**.
2. Name it (e.g. `lunch-study`), set a strong database password (save it in a password manager), and choose the **Mumbai (ap-south-1)** region.
3. Wait about 2 minutes for it to finish.

### 2. Create the tables (run the migration)
1. Open **SQL Editor**, then **New query**.
2. Copy everything from `supabase/migrations/20261205090000_lunch_chats.sql`, paste it, and click **Run**.
3. "Success. No rows returned" means it worked. It's safe to run again.

Prefer the command line? From `food-quest/`: `npx supabase login`, then `npx supabase link --project-ref <your-ref>`, then `npx supabase db push`.

What it creates:
- **`lunch_chats`:** one row per finished chat.
- **`chat_optins`:** WhatsApp numbers, kept separate (reused if you ran an earlier version).

Security:
- **Row Level Security** is on with **no public policies**, and public privileges are revoked.
- The public "anon" key can't read or write anything. Only the website's server, using the secret key, can.

> Ran an earlier version? Its `lunch_responses` / `survey_responses` tables and `lunch_stats()` function aren't used any more. The top of the migration file has the lines to remove them when you're ready.

### 3. Get your keys
**Supabase**, in **Project Settings**:
- **Project URL:** under *Data API* (or *API*), e.g. `https://abcd1234.supabase.co`. This is `SUPABASE_URL`.
- **Secret key:** under *API Keys*, the **`service_role`** key (Legacy tab) or a **secret key** (`sb_secret_…`). This is `SUPABASE_SERVICE_ROLE_KEY`.

**The AI that runs Tara.** Set up **one** of these. If both are set, OpenRouter is used.

*Option A: OpenRouter (one key, many models)*
- **API key:** an OpenRouter key (it starts with `sk-or-v1`). This is `OPENROUTER_API_KEY`. Credit on the key pays for the chats.
- **Model:** pick a model on [openrouter.ai/models](https://openrouter.ai/models) and copy its ID exactly, in the form `company/model`. This is `OPENROUTER_MODEL`. A top Gemini or Claude model gives the most natural Hindi and the best follow-ups; a "Flash"-type model replies faster and costs much less. Try two with a few test chats, including one in Hindi.
- **Privacy:** every request tells OpenRouter to use only AI providers that don't store or train on the messages (`data_collection: deny`). If a model has no such provider, the chat shows "can't reply" and the server log says so: pick another model. If the key belongs to someone else's OpenRouter account, ask them to keep that account's prompt logging off.

*Option B: Claude*
- **API key:** in the [Claude Console](https://platform.claude.com), *API keys* → *Create key*. This is `ANTHROPIC_API_KEY`. Add credit under *Billing* and set a monthly spend limit.
- **Model:** copy a model ID from Anthropic's *Models overview* page. This is `CHAT_MODEL`.

The chat stays switched off (people see "The chat isn’t switched on yet") until one key-and-model pair is set. The privacy page names the company whose AI is in use, so **redeploy after changing which AI you use**.

> The Supabase secret key and the AI key can both cost you money or data if leaked. Never put them in front-end code, a `NEXT_PUBLIC_` variable, a screenshot or a chat.

### 4. Run it on your computer (optional)
```bash
cd food-quest
npm install
cp .env.example .env.local      # paste your Supabase values and one AI key + model
npm run dev                     # open http://localhost:3000
```

### 5. Test a chat
1. Open the site with a test tag: `…/?utm_source=test`
2. Have a short chat (try Hindi too), then tap **Finish and save my chat**. You should see "Thank you! Your chat is saved."
3. In Supabase, open **Table Editor**, then `lunch_chats`. Your row is there with `utm_source = test`. Within about 30 seconds, `summary`, `role`, `pains` and the other summary columns fill in.
4. Delete test rows later: `delete from lunch_chats where utm_source = 'test';`

Automated check (makes 3 small AI calls, inserts clearly-marked rows, verifies them, deletes them):
```bash
BASE_URL=http://localhost:3000 SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... npm run test:integration
```

### 6. Read the chats and export CSV
- **Skim:** query 11 in `supabase/analysis.sql` gives one line per chat (summary, ideal lunch).
- **Read one chat:** the commented query under 11 lists a transcript line by line.
- **Count:** queries 0–10 cover who chatted, areas, sources, pains, wants, spend vs budget, the home-food gap and quotes.
- **CSV:** run any query and click **Export**, or Table Editor → `lunch_chats` → **Export as CSV**.

### 7. Deploy to Vercel
1. On [vercel.com](https://vercel.com), click **Add New**, then **Project**, and import this GitHub repository.
2. **Important:** set **Root Directory** to `food-quest`. Framework is Next.js (auto-detected).
3. Under **Environment Variables**, add `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `OPENROUTER_API_KEY` and `OPENROUTER_MODEL` (or the Claude pair).
4. Click **Deploy**. Open the URL, chat once with `?utm_source=test`, and check the row (and its summary) appears in Supabase.
5. Optional: add a neutral custom domain (one that doesn't reveal the brand), and set `NEXT_PUBLIC_SITE_URL` to it so link previews use it.

### 8. Share it
Tag every link so you can see which channel works:
- `…/?utm_source=whatsapp&utm_campaign=college_groups`
- `…/?utm_source=instagram&utm_campaign=story_dec`
- `…/?utm_source=offline&utm_campaign=mesa_desk`: for handing a phone to people in person. After each person, tap "Someone else want to chat on this phone?".

Aim for roughly half students and half office-goers. With chats, 40–80 good conversations already show clear patterns; 150+ lets you compare segments.

---

## What it costs to run

Each chat makes about 8–11 short AI calls (one per reply) plus one summary call: roughly 25,000 tokens in and 5,000 out per chat. Rough cost per finished chat, depending on the model you pick (check the provider's pricing page for current rates):
- a fast, low-cost model (e.g. a Gemini "Flash" model): **about ₹1–3**;
- a top-tier model (a Gemini "Pro", Claude Sonnet/Opus or similar): **about ₹5–20**.

OpenRouter shows each model's price per million tokens on its page, and your usage under *Activity*.

So $1,000 of credit covers thousands of chats either way. Supabase and Vercel stay on their free plans at this size. Set a budget alert or spend limit with your AI provider so a spike can't surprise you.

---

## Data dictionary

`lunch_chats`: one row per finished chat.

| Column | What it is |
| --- | --- |
| `id` | Random ID made in the browser; retries reuse it, so a chat is stored once |
| `created_on` | Date only, never the time |
| `version` | `2026-12-chat-v1`. Bump `CHAT_VERSION` in `lib/chat.ts` when the interview changes |
| `lang` | `en`, `hi`, `hinglish`: the language they picked (they may switch mid-chat) |
| `completed` | `true` if Tara closed the chat; `false` if they tapped "I'm done" early |
| `user_turns`, `duration_seconds` | How many replies they sent; how long the chat took |
| `transcript` | The whole chat as `[{role, content}]`, with emails and 10+ digit numbers replaced by `[email removed]` / `[number removed]` |
| `insights` | The full AI summary (JSON, fields below) |
| `insights_model` | Which AI wrote the summary, e.g. `openrouter:<model id>` |
| `role` | `student`, `office`, `hybrid`, `wfh`, `other`, `unknown` |
| `age_group` | `under_18`, `18_24`, `25_34`, `35_plus`, `unknown` |
| `area` | Area as they said it, e.g. "Koramangala" (max 60 characters) |
| `diet` | `veg`, `egg`, `non_veg`, `vegan`, `jain`, `unknown` |
| `typical_spend_inr`, `budget_max_inr` | Whole rupees, or empty if they didn't say |
| `biggest_pain` | `price`, `oily_heavy`, `unhealthy`, `small_portion`, `slow`, `repetitive`, `not_a_proper_meal`, `hygiene`, `inconsistent`, `no_good_options_nearby`, `no_time`, `other`, `none` |
| `pains` | Every pain theme mentioned (same codes), biggest first |
| `wants` | `price`, `taste`, `filling`, `speed`, `light`, `healthy`, `protein`, `home_style`, `variety`, `hygiene`, `consistency`, `convenience`, `other`, in their order |
| `homely_gap` | `yes`, `no`, `unclear`: do they say they miss simple home-style food, or that outside food feels heavy or not a proper meal? |
| `summary` | Two plain English sentences about the person |
| `utm_source`, `utm_medium`, `utm_campaign`, `device_type` | From the link and the device |

Extra fields inside `insights` only: `living`, `usual_sources`, `home_food_days_per_week`, `last_lunch_what`, `last_lunch_source`, `last_lunch_price_inr`, `last_lunch_feeling`, `decides_when`, `lunch_break_minutes`, `pains[].detail` (English paraphrase), `ideal_lunch`, `homely_gap_evidence`, `quotes` (up to 3, word for word, in their language), `language`, `topics_covered` (0–6), `engagement`.

**Every summary field allows "unknown" or empty:** the summary is told to use only what the person actually said and never guess. It is still an AI's reading, so spot-check it against transcripts (query 11), especially before quoting numbers.

`chat_optins`: `whatsapp` (`+91XXXXXXXXXX`), `created_on` (date only). Not linked to chats.

---

## Privacy

- **No names, phone numbers, emails, exact addresses or IP addresses are collected.** Tara never asks for them. If someone types an email or phone number anyway, it's removed before the transcript is stored.
- **Only the date** is stored, not the time.
- **Nothing is stored until they finish.** An unfinished chat lives only in that browser tab.
- **Messages go to the AI provider** to generate Tara's replies and the summary: through OpenRouter (only to providers that don't store or train on them), or directly to Anthropic, whose commercial API doesn't train on this data. The privacy page describes whichever is in use.
- **Voice typing** is done by the browser (e.g. Google in Chrome), not by this app. The privacy page says this too.
- **The WhatsApp invite** is optional, 18+ only, and stored in a separate table with no link to any chat.

---

## How it handles failures

- **Tara can't reply** (network, AI error, too many requests): the person's message stays, a friendly note appears, and **Try again** asks again. Nothing is lost.
- **The chat isn't configured** (missing key or model): a clear "not available right now" message, no retry loop.
- **Saving fails:** "Couldn't save just now. Your chat is still here." and **Try again**. Retries reuse the same ID, so a lost reply followed by a retry still leaves exactly one row.
- **The summary fails:** the chat is still saved; `insights` stays empty and query 12 lists those rows.
- **Refresh mid-chat** resumes the same chat in that tab. **Refresh after finishing** shows the thank-you, never resubmits.

---

## Test checklist

Status from the build session on 4 Dec 2026. **The AI parts were tested against stand-in servers that mimic the OpenRouter and Claude APIs, not the real models**: there was no API key in the build environment.

| Area | Check | Status |
| --- | --- | --- |
| Chat flow | Language pick, openers, quick replies, streamed replies, early finish after 3 replies, closing message → Finish → saved | ✅ Playwright (iPhone 13, Pixel 7, 320 px, desktop), against the OpenRouter stand-in |
| Languages | Hindi screens, Devanagari openers and replies, Hinglish | ✅ Layout. ⚠️ Real Hindi quality not yet seen |
| Failures | AI error shows Try again and recovers; save failure keeps the chat and retries; refresh resumes | ✅ |
| Keyboard | Enter sends on computers, Shift+Enter new line; phones send with the button | ✅ |
| Database | Stored once on retry, emails and phone numbers removed, date only, summary columns filled | ✅ Local PostgreSQL 16 + PostgREST with Supabase's roles. ⚠️ **Not yet run against your live Supabase project** |
| Summary | Request is well formed (26-field JSON schema), checked again on the server, and stored. If a model can't follow the schema, it asks for the same JSON in plain instructions instead | ✅ Against the stand-ins. ⚠️ Real model output not yet seen |
| Providers | OpenRouter used when configured, Claude otherwise, off when neither; blocked replies, errors mid-reply and API errors show the friendly retry | ✅ |
| Tara's tone | Warm, short, one question at a time, neutral, ends correctly | ⚠️ **Not yet tested with a real model.** Do step 5 and read a few chats |
| Security | Anon key can't read or write; secret keys not in browser bundles; honeypot, cross-origin, non-JSON and oversized requests rejected; rate limits | ✅ Tested locally |
| Unit tests | `npm test` | ✅ 18 passing |
| Integration test | `npm run test:integration` | ✅ 29 passing on both OpenRouter and Claude (local DB + stand-ins) |

Before going live:
- [ ] Run the migration on your Supabase project (step 2).
- [ ] Deploy to Vercel with the Supabase and OpenRouter env vars (step 7).
- [ ] Have 2–3 test chats yourself (one in Hindi), read the transcripts and summaries, then delete them.
- [ ] Send it to 5 friends first, read their chats, and tweak Tara's instructions in `lib/server/interview.ts` if anything feels off.

---

## Limits to know

- **Rate limiting is per server instance** (in memory): 60 chat replies and 8 saves per 10 minutes per IP. It slows abuse but isn't a hard wall on Vercel. A budget alert or spend limit with your AI provider is the real backstop.
- **The browser sends the conversation each turn,** so a determined person could edit what "Tara said" before saving. That only affects their own row; skim odd-looking transcripts.
- **Progress is saved per browser tab.** Closing the tab before finishing loses that chat. Nothing partial is stored.
- **The summary is an AI's reading.** Treat counts as directional, and quote people from the transcript itself.
