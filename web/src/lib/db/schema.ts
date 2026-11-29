// Postgres schema for the Growth Center. Works on Supabase (free tier) and local Postgres.
// Source tables mirror the provided dataset 1:1 (same field names). Import-retry duplicates are
// kept in storage exactly as supplied; the metrics engine deduplicates by stable ID.
export const SCHEMA_SQL = `
create table if not exists app_meta (
  key text primary key,
  value jsonb not null
);

create table if not exists event (
  event_name text primary key,
  history_start date, history_end date,
  event_starts_at timestamptz, event_ends_at timestamptz,
  timezone text, currency text, fictional boolean
);

create table if not exists targets (
  row_id bigserial primary key,
  effective_at timestamptz not null,
  identified_external_people_goal integer,
  registration_goal integer,
  unique_external_visitors_goal integer,
  marketing_budget_inr integer,
  target_version text
);

create table if not exists team (
  owner_id text primary key,
  owner_name text not null,
  role text
);

create table if not exists campaigns (
  campaign_id text primary key,
  campaign_name text not null,
  channel text, target_audience text, objective text,
  owner_name text, owner_id text,
  created_at timestamptz, planned_start_at timestamptz, planned_end_at timestamptz,
  -- management fields added by the Growth Center (not in the source pack)
  status text not null default 'active',
  budget_inr integer,
  notes text
);

create table if not exists daily_marketing (
  row_id bigserial primary key,
  activity_id text not null,
  campaign_id text, campaign_name text, owner_name text, owner_id text,
  activity_date date not null,
  impressions integer, clicks integer, reported_reach integer,
  landing_page_sessions integer, registration_starts integer,
  marketing_spend_inr integer, platform text,
  origin text not null default 'source'
);
create index if not exists daily_marketing_campaign on daily_marketing(campaign_id);

create table if not exists people (
  row_id bigserial primary key,
  person_id text not null,
  person_name text, person_type text,
  first_seen_at timestamptz, first_touch_source text,
  first_campaign_name text, first_campaign_id text,
  owner_name text, owner_id text
);
create index if not exists people_person on people(person_id);

create table if not exists interactions (
  row_id bigserial primary key,
  interaction_id text not null,
  person_id text, person_name text,
  campaign_id text, campaign_name text, owner_name text, owner_id text,
  occurred_at timestamptz, event_type text, detail text
);

create table if not exists registrations (
  row_id bigserial primary key,
  registration_id text not null,
  person_id text, person_name text,
  campaign_id text, campaign_name text, owner_name text, owner_id text,
  registered_at timestamptz
);

create table if not exists registration_history (
  row_id bigserial primary key,
  history_id text not null,
  registration_id text, person_id text, person_name text,
  campaign_id text, campaign_name text, owner_name text, owner_id text,
  effective_at timestamptz, status text
);

create table if not exists checkins (
  row_id bigserial primary key,
  event_id text not null,
  person_id text, person_name text, registration_id text,
  campaign_id text, campaign_name text, owner_name text, owner_id text,
  occurred_at timestamptz, result text, verification text, source text
);

create table if not exists tasks (
  id bigserial primary key,
  title text not null,
  description text,
  campaign_id text,
  owner_id text,
  due_date date,
  status text not null default 'todo',
  priority text not null default 'medium',
  source text not null default 'manual',
  evidence text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists audit_log (
  id bigserial primary key,
  at timestamptz not null default now(),
  actor text,
  action text not null,
  entity text,
  entity_id text,
  detail jsonb
);

-- Supabase exposes the public schema through its auto-generated REST API. The app connects directly with the
-- database URL (table owner, bypasses RLS), so enabling RLS with no policies blocks that public API entirely.
do $$
declare t text;
begin
  foreach t in array array['app_meta','event','targets','team','campaigns','daily_marketing','people','interactions','registrations','registration_history','checkins','tasks','audit_log']
  loop
    execute format('alter table %I enable row level security', t);
  end loop;
end $$;
`;

export const DATA_TABLES = [
  "event",
  "targets",
  "team",
  "campaigns",
  "daily_marketing",
  "people",
  "interactions",
  "registrations",
  "registration_history",
  "checkins",
] as const;
