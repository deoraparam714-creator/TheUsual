-- The Food Quest: survey responses.
-- Run once in Supabase → SQL Editor (or `supabase db push`). Safe to re-run.
--
-- Security model:
--   * Row Level Security is ON and there are NO policies, so the public "anon" and "authenticated"
--     roles can neither read nor write this table through the Supabase API.
--   * Table privileges are revoked from those roles as a second lock.
--   * Only the website's server (using the service-role / secret key, which bypasses RLS) inserts rows.
--   * You read responses in the Supabase dashboard (Table Editor / SQL Editor), which runs as the owner.

create table if not exists public.survey_responses (
  -- Generated in the browser when the quest starts and reused on every retry: retries can never create duplicates.
  id                          uuid primary key,
  created_at                  timestamptz not null default now(),
  survey_version              text not null,

  -- Level 1: Your Food DNA
  age_group                   text not null,
  occupation                  text not null,
  occupation_other            text,
  neighbourhood               text not null,
  living_situation            text not null,
  living_situation_other      text,
  dietary_preference          text not null,
  dietary_preference_other    text,

  -- Level 2: The Daily Grind
  meal_sources                text[] not null default '{}',
  purchase_frequency          text not null,
  recall_skipped              boolean not null default false,
  latest_meal_description     text,
  latest_meal_source          text,
  latest_meal_source_other    text,
  latest_meal_price           text,
  meal_priorities             text[] not null default '{}',

  -- Level 3: The Food Boss
  biggest_frustration         text not null,
  frustration_other_text      text,
  recent_experience           text,

  -- Quality and attribution (no personal data: no names, phones, emails, IPs or locations)
  completion_duration_seconds integer check (completion_duration_seconds >= 0),
  flagged_fast                boolean not null default false,
  device_type                 text,
  source                      text,
  utm_medium                  text,
  utm_campaign                text,

  constraint survey_responses_text_lengths check (
        char_length(neighbourhood) between 1 and 60
    and coalesce(char_length(occupation_other), 0) <= 80
    and coalesce(char_length(living_situation_other), 0) <= 80
    and coalesce(char_length(dietary_preference_other), 0) <= 80
    and coalesce(char_length(latest_meal_description), 0) <= 120
    and coalesce(char_length(latest_meal_source_other), 0) <= 80
    and coalesce(char_length(frustration_other_text), 0) <= 200
    and coalesce(char_length(recent_experience), 0) <= 2000
  ),
  constraint survey_responses_priorities_max_three check (cardinality(meal_priorities) between 1 and 3),
  constraint survey_responses_sources_not_empty check (cardinality(meal_sources) >= 1)
);

comment on table public.survey_responses is 'The Food Quest responses. Codes are documented in food-quest/README.md.';

create index if not exists survey_responses_created_at_idx on public.survey_responses (created_at desc);
create index if not exists survey_responses_frustration_idx on public.survey_responses (biggest_frustration);

alter table public.survey_responses enable row level security;

revoke all on table public.survey_responses from anon, authenticated;
grant select, insert on table public.survey_responses to service_role;
