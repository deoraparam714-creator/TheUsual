-- The Food Quest: starter analysis queries.
-- Paste any block into Supabase → SQL Editor → Run. These only READ data.
-- Tip: add `and not flagged_fast` to a WHERE clause to drop people who rushed (finished in under 40 seconds).

-- 0. How many responses, how many usable, how long they took
select
  count(*)                                                    as responses,
  count(*) filter (where not flagged_fast)                    as not_rushed,
  count(*) filter (where recent_experience is not null)       as wrote_a_story,
  round(avg(completion_duration_seconds))                     as avg_seconds,
  percentile_cont(0.5) within group (order by completion_duration_seconds) as median_seconds
from survey_responses;

-- 1. Who answered: age × occupation
select age_group, occupation, count(*) as n
from survey_responses
group by 1, 2
order by n desc;

-- 2. Where they spend weekdays (normalised spelling)
select initcap(lower(trim(neighbourhood))) as area, count(*) as n
from survey_responses
group by 1
order by n desc;

-- 3. Where weekday meals come from (multi-select, so shares add to more than 100%)
select source, count(*) as n,
       round(100.0 * count(*) / (select count(*) from survey_responses), 1) as pct_of_respondents
from survey_responses, unnest(meal_sources) as source
group by 1
order by n desc;

-- 4. How often people actually buy ready-made meals, by living situation
select living_situation, purchase_frequency, count(*) as n
from survey_responses
group by 1, 2
order by 1, 2;

-- 5. What people actually paid last time (real behaviour, not "would pay"), by where they bought it
select latest_meal_source, latest_meal_price, count(*) as n
from survey_responses
where not recall_skipped
group by 1, 2
order by 1, 2;

-- 6. What they actually ate last time (top dishes, rough grouping by lowercase text)
select lower(trim(latest_meal_description)) as dish, count(*) as n
from survey_responses
where latest_meal_description is not null
group by 1
order by n desc
limit 50;

-- 7. Top priorities overall (up to 3 each)
select priority, count(*) as n,
       round(100.0 * count(*) / (select count(*) from survey_responses), 1) as pct_of_respondents
from survey_responses, unnest(meal_priorities) as priority
group by 1
order by n desc;

-- 8. Biggest frustration overall
select biggest_frustration, count(*) as n,
       round(100.0 * count(*) / sum(count(*)) over (), 1) as pct
from survey_responses
group by 1
order by n desc;

-- 9. Biggest frustration by segment (occupation × living situation): where is the pain concentrated?
select occupation, living_situation, biggest_frustration, count(*) as n
from survey_responses
group by 1, 2, 3
having count(*) >= 3
order by occupation, living_situation, n desc;

-- 10. Frustration vs. purchase frequency: do frequent buyers complain about different things?
select purchase_frequency, biggest_frustration, count(*) as n
from survey_responses
group by 1, 2
order by 1, n desc;

-- 11. Read the stories for one frustration (change the code), newest first
select created_at, age_group, occupation, living_situation, neighbourhood, purchase_frequency, latest_meal_price, recent_experience
from survey_responses
where biggest_frustration = 'too_expensive'   -- e.g. 'small_portions', 'not_homely', 'hard_protein', 'something_else'
  and recent_experience is not null
order by created_at desc;

-- 12. "Something else" answers, to spot frustrations the list missed
select frustration_other_text, count(*) as n
from survey_responses
where biggest_frustration = 'something_else'
group by 1
order by n desc;

-- 13. Which campaign links bring finishers
select coalesce(source, '(direct)') as source, utm_campaign, device_type, count(*) as n
from survey_responses
group by 1, 2, 3
order by n desc;

-- Deleting your own test rows (run only if you tested on the live database):
-- delete from survey_responses where source in ('test', 'integration-test');
