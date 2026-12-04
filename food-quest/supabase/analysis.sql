-- Lunch, honestly: starter analysis queries for the chat study.
-- Paste any block into Supabase → SQL Editor → Run. These only READ data.
-- "Usable" chats below = at least 4 replies from the participant and an AI summary.
-- Remember the summary columns are the AI's reading of each chat: spot-check them against transcripts (query 11).

-- 0. Health check: how many chats, how complete, how long
select
  count(*)                                                     as chats,
  count(*) filter (where completed)                            as reached_the_end,
  count(*) filter (where user_turns >= 4 and insights is not null) as usable,
  count(*) filter (where insights is null)                     as missing_summary,
  round(avg(user_turns), 1)                                    as avg_replies,
  percentile_cont(0.5) within group (order by duration_seconds) as median_seconds
from lunch_chats;

-- 1. Language and device split
select lang, device_type, count(*) as chats
from lunch_chats group by 1, 2 order by chats desc;

-- 2. Who chatted: role × age group
select role, age_group, count(*) as n
from lunch_chats where user_turns >= 4 and insights is not null
group by 1, 2 order by n desc;

-- 3. Where they are at lunchtime (as people said it; tidy up spellings in a sheet if needed)
select lower(trim(area)) as area, count(*) as n
from lunch_chats where area is not null
group by 1 order by n desc;

-- 4. Where weekday lunches usually come from
select src as usual_source, count(*) as people
from lunch_chats, jsonb_array_elements_text(insights -> 'usual_sources') as src
where user_turns >= 4
group by 1 order by people desc;

-- 5. Pain points: every pain mentioned, and the single biggest one
select theme, count(*) as mentions
from lunch_chats, unnest(pains) as theme
where user_turns >= 4
group by 1 order by mentions desc;

select biggest_pain, count(*) as people, round(100.0 * count(*) / sum(count(*)) over (), 1) as pct
from lunch_chats where user_turns >= 4 and biggest_pain is not null
group by 1 order by people desc;

-- 6. Pain by segment (only segments with 5+ people)
select role, biggest_pain, count(*) as n
from lunch_chats where user_turns >= 4 and biggest_pain is not null
group by 1, 2 having count(*) >= 5 order by role, n desc;

-- 7. What they want from a weekday lunch (all mentions, and their number one)
select want, count(*) as mentions
from lunch_chats, unnest(wants) as want
where user_turns >= 4
group by 1 order by mentions desc;

select wants[1] as top_want, count(*) as people
from lunch_chats where user_turns >= 4 and cardinality(wants) > 0
group by 1 order by people desc;

-- 8. Money: what they spend now vs the most they'd happily pay
select role,
       count(*) filter (where typical_spend_inr is not null)                         as said_spend,
       percentile_cont(0.5) within group (order by typical_spend_inr)                as median_spend,
       count(*) filter (where budget_max_inr is not null)                            as said_budget,
       percentile_cont(0.5) within group (order by budget_max_inr)                   as median_budget,
       percentile_cont(0.25) within group (order by budget_max_inr)                  as budget_p25,
       percentile_cont(0.75) within group (order by budget_max_inr)                  as budget_p75
from lunch_chats where user_turns >= 4
group by 1 order by 1;

-- Budget buckets
select case
         when budget_max_inr < 100 then 'under ₹100'
         when budget_max_inr < 150 then '₹100–149'
         when budget_max_inr < 200 then '₹150–199'
         when budget_max_inr < 250 then '₹200–249'
         when budget_max_inr < 300 then '₹250–299'
         else '₹300+'
       end as budget, count(*) as people
from lunch_chats where budget_max_inr is not null
group by 1 order by min(budget_max_inr);

-- 9. The home-food gap: do people say they miss simple home-style food, or that outside food feels heavy?
select role, homely_gap, count(*) as n,
       round(100.0 * count(*) / sum(count(*)) over (partition by role), 1) as pct_of_role
from lunch_chats where user_turns >= 4 and homely_gap is not null
group by 1, 2 order by 1, n desc;

-- ... with the evidence, so you can judge it yourself
select role, area, insights ->> 'homely_gap_evidence' as evidence
from lunch_chats where homely_gap = 'yes'
order by created_on desc limit 50;

-- 10. Quotes: the participants' own words (good for a deck)
select role, lang, biggest_pain, q as quote
from lunch_chats, jsonb_array_elements_text(insights -> 'quotes') as q
where user_turns >= 4
order by created_on desc limit 100;

-- 11. One line per chat, to skim (and to spot-check the AI summary against the transcript)
select created_on, lang, role, area, user_turns, summary, insights ->> 'ideal_lunch' as ideal_lunch
from lunch_chats order by created_on desc limit 100;

-- Read one full chat: replace the id
-- select m ->> 'role' as who, m ->> 'content' as said
-- from lunch_chats, jsonb_array_elements(transcript) as m
-- where id = '00000000-0000-0000-0000-000000000000';

-- 12. Chats whose summary didn't arrive (re-run them later, or read them by hand)
select id, created_on, lang, user_turns from lunch_chats
where insights is null order by created_on desc;

-- 13. Which links brought people in
select coalesce(utm_source, '(none)') as source, utm_campaign, count(*) as chats,
       round(avg(user_turns), 1) as avg_replies
from lunch_chats group by 1, 2 order by chats desc;

-- 14. Call invites (kept separate from chats on purpose)
select created_on, count(*) as signups from chat_optins group by 1 order by 1 desc;
