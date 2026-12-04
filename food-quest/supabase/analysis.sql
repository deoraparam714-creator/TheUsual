-- Lunch, honestly: starter analysis queries.
-- Paste any block into Supabase → SQL Editor → Run. These only READ data.
-- Most queries skip rushed answers (flagged_fast = finished in under 25 s, or 15 s on the short path).

-- 0. Health check: how many, how usable, how long
select
  count(*)                                              as responses,
  count(*) filter (where not flagged_fast)              as usable,
  count(*) filter (where short_path)                    as no_outside_lunch_last_week,
  count(*) filter (where annoyance is not null)         as wrote_an_annoyance,
  percentile_cont(0.5) within group (order by completion_seconds) as median_seconds
from lunch_responses;

-- 1. Who answered: role × age × living
select role_group, age_group, living, count(*) as n
from lunch_responses where not flagged_fast
group by 1, 2, 3 order by n desc;

-- 2. Market size signal: how many weekday lunches come from outside home, by segment
select role_group, living,
       count(*)                                          as people,
       round(avg(outside_lunches), 1)                    as avg_outside_of_5,
       round(100.0 * count(*) filter (where outside_lunches >= 3) / count(*)) as pct_3plus_a_week
from lunch_responses where not flagged_fast
group by 1, 2 having count(*) >= 5 order by avg_outside_of_5 desc;

-- 3. Where lunches actually come from (all 5 days pooled): who you're replacing
select day_source, count(*) as lunches, round(100.0 * count(*) / sum(count(*)) over (), 1) as pct
from lunch_responses, unnest(week) as day_source
where not flagged_fast
group by 1 order by lunches desc;

-- 4. Demand by area (where to launch first)
select area, role_group, count(*) as people, round(avg(outside_lunches), 1) as avg_outside_of_5
from lunch_responses where not flagged_fast
group by 1, 2 order by people desc;

-- 5. Real price paid last time vs. comfortable budget, by segment
select role_group, last_price, count(*) as n
from lunch_responses where not flagged_fast and not short_path
group by 1, 2 order by 1, 2;

select role_group,
       percentile_cont(0.25) within group (order by budget_max) as budget_p25,
       percentile_cont(0.5)  within group (order by budget_max) as budget_median,
       percentile_cont(0.75) within group (order by budget_max) as budget_p75
from lunch_responses where not flagged_fast
group by 1;

-- 6. Channel: how people got their last outside lunch
select role_group, last_channel, count(*) as n
from lunch_responses where not flagged_fast and not short_path
group by 1, 2 order by 1, n desc;

-- 7. Pre-order potential: when people decide, and how long they get
select decide_when, time_available, count(*) as n
from lunch_responses where not flagged_fast and not short_path
group by 1, 2 order by n desc;

-- 8. How lunch left people feeling (pain in their own experience; up to 2 each)
select feeling, count(*) as n,
       round(100.0 * count(*) / (select count(*) from lunch_responses where not flagged_fast and not short_path), 1) as pct_of_people
from lunch_responses, unnest(felt) as feeling
where not flagged_fast and not short_path
group by 1 order by n desc;

-- 9. Biggest annoyance, overall and by segment
select biggest_pain, count(*) as n, round(100.0 * count(*) / sum(count(*)) over (), 1) as pct
from lunch_responses where not flagged_fast and not short_path
group by 1 order by n desc;

select role_group, living, biggest_pain, count(*) as n
from lunch_responses where not flagged_fast and not short_path
group by 1, 2, 3 having count(*) >= 3 order by 1, 2, n desc;

-- 10. The homely-food gap, without ever asking about it:
--     people who felt heavy/sleepy, or whose biggest annoyance is oily food or "nothing feels like a proper meal"
select role_group,
       count(*) as people,
       round(100.0 * count(*) filter (where 'heavy' = any(felt) or biggest_pain in ('oily_heavy', 'not_proper', 'unhealthy')) / count(*)) as pct_homely_gap
from lunch_responses where not flagged_fast and not short_path
group by 1;

-- 11. Read the open answers (unprompted pain), newest first. Filter by segment or pain as needed.
select created_at, role_group, living, area, last_price, biggest_pain, annoyance
from lunch_responses
where annoyance is not null and not flagged_fast
order by created_at desc;

-- 12. Rough keyword count in open answers (did people raise these unprompted?)
select kw, count(*) as mentions
from lunch_responses,
     unnest(array['oily', 'expensive', 'costly', 'home', 'ghar', 'healthy', 'protein', 'late', 'slow', 'same', 'boring', 'cold', 'stale']) as kw
where annoyance ilike '%' || kw || '%'
group by 1 order by mentions desc;

-- 13. What matters most (up to 3 each)
select priority, count(*) as n,
       round(100.0 * count(*) / (select count(*) from lunch_responses where not flagged_fast), 1) as pct_of_people
from lunch_responses, unnest(priorities) as priority
where not flagged_fast
group by 1 order by n desc;

-- 14. Short path: what would make home-food people buy lunch
select trig, count(*) as n
from lunch_responses, unnest(buy_triggers) as trig
where short_path and not flagged_fast
group by 1 order by n desc;

-- 15. Top dishes people actually ate (rough grouping)
select lower(trim(last_dish)) as dish, count(*) as n
from lunch_responses where last_dish is not null
group by 1 order by n desc limit 50;

-- 16. Which links bring people
select coalesce(source, '(direct)') as source, utm_campaign, device_type, count(*) as n
from lunch_responses
group by 1, 2, 3 order by n desc;

-- 17. Interview list (separate table, not linked to answers)
select created_on, whatsapp from chat_optins order by created_on desc;

-- Deleting your own test rows (run only if you tested on the live database):
-- delete from lunch_responses where source in ('test', 'integration-test');
