-- Lunch, honestly: the Bengaluru lunch study.
-- Run once in Supabase → SQL Editor (or `supabase db push`). Safe to re-run.
--
-- Security model:
--   * Row Level Security is ON with NO policies, so the public "anon" and "authenticated" roles can neither
--     read nor write these tables through the Supabase API. Their table and function privileges are revoked too.
--   * Only the website's server (using the service-role / secret key) inserts rows and reads aggregate stats.
--   * You read responses in the Supabase dashboard (Table Editor / SQL Editor), which runs as the owner.
--
-- Ran the earlier "Food Quest" version (survey_responses)? It is no longer used. Once you no longer need it:
--   drop table if exists public.survey_responses;

-- ───────────────────────────── Answers ─────────────────────────────
create table if not exists public.lunch_responses (
  -- Generated in the browser when the survey starts and reused on every retry: retries never create duplicates.
  id                 uuid primary key,
  created_at         timestamptz not null default now(),
  survey_version     text not null,

  -- 1. You
  role               text not null,
  role_group         text generated always as (case when role = 'hybrid' then 'office' else role end) stored,
  age_group          text not null,
  living             text not null,
  -- 2. Where + diet
  area               text not null,
  area_other         text,
  diet               text not null,
  -- 3. Last week, Monday to Friday
  week               text[] not null,
  outside_lunches    smallint not null,
  short_path         boolean not null,
  -- 4–8. Full path only (people who had at least one lunch from outside home)
  last_dish          text,
  last_price         text,
  last_channel       text,
  decide_when        text,
  time_available     text,
  felt               text[] not null default '{}',
  annoyance          text,
  biggest_pain       text,
  -- Short path only
  buy_triggers       text[] not null default '{}',
  -- 9. Preferences
  priorities         text[] not null,
  budget_max         smallint not null,

  -- Quality and attribution. No personal data: no names, phones, emails, IPs or locations.
  completion_seconds integer check (completion_seconds >= 0),
  flagged_fast       boolean not null default false,
  device_type        text,
  source             text,
  utm_medium         text,
  utm_campaign       text,

  constraint lunch_responses_shapes check (
        cardinality(week) = 5
    and outside_lunches between 0 and 5
    and cardinality(felt) <= 2
    and cardinality(buy_triggers) <= 2
    and cardinality(priorities) between 1 and 3
    and budget_max between 60 and 400
  ),
  constraint lunch_responses_text_lengths check (
        coalesce(char_length(area_other), 0) <= 40
    and coalesce(char_length(last_dish), 0) <= 80
    and coalesce(char_length(annoyance), 0) <= 280
    and coalesce(char_length(source), 0) <= 100
    and coalesce(char_length(utm_medium), 0) <= 100
    and coalesce(char_length(utm_campaign), 0) <= 100
  )
);

comment on table public.lunch_responses is 'Lunch study answers, one row per finished survey. Codes are documented in food-quest/README.md.';

create index if not exists lunch_responses_created_at_idx on public.lunch_responses (created_at desc);
create index if not exists lunch_responses_group_area_idx on public.lunch_responses (role_group, area);

alter table public.lunch_responses enable row level security;
revoke all on table public.lunch_responses from anon, authenticated;
grant select, insert on table public.lunch_responses to service_role;

-- ───────────────────── Interview opt-ins (separate) ─────────────────────
-- Deliberately NOT linked to answers: no response id, and only the date (not the time) is kept,
-- so a number can't be matched to a row by timestamp.
create table if not exists public.chat_optins (
  id         uuid primary key default gen_random_uuid(),
  created_on date not null default current_date,
  whatsapp   text not null unique check (whatsapp ~ '^\+91[6-9][0-9]{9}$')
);

comment on table public.chat_optins is 'People who asked to be invited to a 10-minute chat. Not linked to lunch_responses.';

alter table public.chat_optins enable row level security;
revoke all on table public.chat_optins from anon, authenticated;
grant select, insert on table public.chat_optins to service_role;

-- ───────────────────── "You vs Bengaluru" comparison ─────────────────────
-- Aggregates only, and only once a group has at least p_min responses (default 30), so no individual is exposed.
-- Picks the most specific group with enough answers: same role group + area, then role group, then everyone.
create or replace function public.lunch_stats(p_role text, p_area text, p_min integer default 30)
returns jsonb
language plpgsql
stable
security invoker
set search_path = public
as $$
declare
  v_group text := case when p_role = 'hybrid' then 'office' else p_role end;
  v_scope text;
  v_out   jsonb;
begin
  if (select count(*) from lunch_responses where not flagged_fast and role_group = v_group and area = p_area) >= p_min then
    v_scope := 'area_role';
  elsif (select count(*) from lunch_responses where not flagged_fast and role_group = v_group) >= p_min then
    v_scope := 'role';
  elsif (select count(*) from lunch_responses where not flagged_fast) >= p_min then
    v_scope := 'all';
  else
    return jsonb_build_object('scope', 'none', 'n', (select count(*) from lunch_responses));
  end if;

  with s as (
    select * from lunch_responses r
    where not r.flagged_fast
      and (v_scope = 'all' or r.role_group = v_group)
      and (v_scope <> 'area_role' or r.area = p_area)
  ), f as (
    select * from s where not short_path
  )
  select jsonb_build_object(
    'scope',          v_scope,
    'n',              (select count(*) from s),
    'avg_outside',    (select round(avg(outside_lunches)::numeric, 1) from s),
    'top_price',      (select last_price from f where last_price not in ('cant_remember', 'included')
                        group by 1 order by count(*) desc, 1 limit 1),
    'pct_heavy',      (select round(100.0 * count(*) filter (where 'heavy' = any(felt)) / nullif(count(*), 0)) from f),
    'pct_overpaid',   (select round(100.0 * count(*) filter (where 'overpaid' = any(felt)) / nullif(count(*), 0)) from f),
    'top_pain',       (select biggest_pain from f where biggest_pain <> 'nothing'
                        group by 1 order by count(*) desc, 1 limit 1),
    'pct_plan_ahead', (select round(100.0 * count(*) filter (where decide_when in ('night_before', 'morning')) / nullif(count(*), 0)) from f)
  ) into v_out;
  return v_out;
end;
$$;

revoke all on function public.lunch_stats(text, text, integer) from public, anon, authenticated;
grant execute on function public.lunch_stats(text, text, integer) to service_role;
