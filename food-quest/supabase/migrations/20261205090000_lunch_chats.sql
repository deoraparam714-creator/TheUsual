-- Lunch, honestly. · chat study
-- Run once in Supabase → SQL Editor → New query → paste → Run. Safe to run again.
--
-- If you ran an earlier version of this study, its tables are no longer used. You can remove them with:
--   drop function if exists public.lunch_stats(text, text, integer);
--   drop table if exists public.lunch_responses;
--   drop table if exists public.survey_responses;
-- (chat_optins is kept and reused.)

-- ───────────────────────────── Chats ─────────────────────────────
-- One row per finished chat. The transcript is scrubbed of emails and phone numbers before it is stored.
-- No names, phone numbers, emails, IP addresses or exact locations are collected. Only the date is kept, not the time.
create table if not exists public.lunch_chats (
  id                 uuid primary key,                       -- random id made in the browser; retries reuse it
  created_on         date not null default current_date,
  version            text not null,
  lang               text not null check (lang in ('en', 'hi', 'hinglish')),
  completed          boolean not null,                       -- false when they tapped "I'm done" before the end
  user_turns         smallint not null check (user_turns between 1 and 30),
  duration_seconds   integer check (duration_seconds between 0 and 86400),
  transcript         jsonb not null check (jsonb_typeof(transcript) = 'array' and pg_column_size(transcript) < 120000),

  -- Filled in a few seconds later by the AI summary (null until then, or if it failed).
  insights           jsonb,
  insights_model     text,
  role               text,
  age_group          text,
  area               text check (char_length(area) <= 60),
  diet               text,
  typical_spend_inr  integer,
  budget_max_inr     integer,
  biggest_pain       text,
  pains              text[],
  wants              text[],
  homely_gap         text,
  summary            text,

  utm_source         text check (char_length(utm_source) <= 100),
  utm_medium         text check (char_length(utm_medium) <= 100),
  utm_campaign       text check (char_length(utm_campaign) <= 100),
  device_type        text check (device_type in ('mobile', 'tablet', 'desktop'))
);

comment on table public.lunch_chats is 'Anonymous research chats about weekday lunch in Bengaluru, with an AI-made structured summary.';

create index if not exists lunch_chats_created_on_idx on public.lunch_chats (created_on);
create index if not exists lunch_chats_role_idx on public.lunch_chats (role);

-- ───────────────────── Optional chat invite ─────────────────────
-- Deliberately NOT linked to chats: no chat id, and only the date (not the time) is kept.
create table if not exists public.chat_optins (
  id         uuid primary key default gen_random_uuid(),
  created_on date not null default current_date,
  whatsapp   text not null unique check (whatsapp ~ '^\+91[6-9][0-9]{9}$')
);

comment on table public.chat_optins is 'People who asked to be invited to a 10-minute chat. Not linked to lunch_chats.';

-- ───────────────────────────── Security ─────────────────────────────
-- Row Level Security on, with no policies: the public (anon) and logged-in (authenticated) roles can't read or write anything.
-- Only the server, using the secret service-role key, can insert. You read the data in the Supabase dashboard.
alter table public.lunch_chats enable row level security;
alter table public.chat_optins enable row level security;

revoke all on table public.lunch_chats from anon, authenticated;
revoke all on table public.chat_optins from anon, authenticated;

grant select, insert, update on table public.lunch_chats to service_role;
grant select, insert on table public.chat_optins to service_role;
