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
  notes text,
  decision text -- team override of the Decision board verdict (null = follow the rule)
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

-- ---------- Sponsorship (Sponsor Dataset.xlsx, mirrored 1:1; duplicates kept as supplied) ----------
create table if not exists sp_targets (
  row_id bigserial primary key,
  effective_at timestamptz not null,
  qualified_brands_goal integer,
  confirmed_partnerships_goal integer,
  target_version text
);
create table if not exists sp_brands (
  brand_id text primary key, brand_name text, industry text, owner_name text, owner_id text, created_at timestamptz
);
create table if not exists sp_contacts (
  contact_id text primary key, contact_name text, job_title text, brand_name text, brand_id text, created_at timestamptz
);
create table if not exists sp_campaigns (
  sponsor_campaign_id text primary key, campaign_name text, channel text, objective text, audience text,
  owner_name text, owner_id text, planned_start_at timestamptz, planned_end_at timestamptz, created_at timestamptz,
  status text not null default 'active', notes text
);
create table if not exists sp_interactions (
  row_id bigserial primary key, interaction_id text not null, attempt_id text, origin_interaction_id text,
  brand_name text, contact_name text, campaign_name text, channel text, event_type text, outcome text, summary text,
  occurred_at timestamptz, brand_id text, contact_id text, sponsor_campaign_id text, owner_id text
);
create table if not exists sp_qualification (
  row_id bigserial primary key, history_id text not null, brand_name text, qualification_status text, reason text,
  source_campaign_name text, effective_at timestamptz, brand_id text, sponsor_campaign_id text
);
create table if not exists sp_opportunities (
  opportunity_id text primary key, opportunity_name text, brand_name text, primary_contact_name text,
  originating_campaign_name text, support_type text, created_at timestamptz, brand_id text, primary_contact_id text, sponsor_campaign_id text
);
create table if not exists sp_opp_history (
  row_id bigserial primary key, history_id text not null, opportunity_name text, brand_name text, stage text,
  proposed_value_inr integer, confirmed_value_inr integer, owner_name text, effective_at timestamptz,
  opportunity_id text, brand_id text, owner_id text
);
create table if not exists sp_activations (
  activation_id text primary key, brand_name text, opportunity_name text, attendee_campaign_name text, activation_note text,
  linked_at timestamptz, brand_id text, opportunity_id text, attendee_campaign_id text
);
-- Added by the Growth Center (not in the source pack): cash actually received against confirmed deals.
create table if not exists sp_payments (
  id bigserial primary key, opportunity_id text not null, amount_inr integer not null, received_on date not null,
  method text, note text, recorded_by text, created_at timestamptz not null default now()
);

-- Supabase exposes the public schema through its auto-generated REST API. The app connects directly with the
-- database URL (table owner, bypasses RLS), so enabling RLS with no policies blocks that public API entirely.
do $$
declare t text;
begin
  foreach t in array array['app_meta','event','targets','team','campaigns','daily_marketing','people','interactions','registrations','registration_history','checkins','tasks','audit_log','sp_targets','sp_brands','sp_contacts','sp_campaigns','sp_interactions','sp_qualification','sp_opportunities','sp_opp_history','sp_activations','sp_payments']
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
  "sp_targets",
  "sp_brands",
  "sp_contacts",
  "sp_campaigns",
  "sp_interactions",
  "sp_qualification",
  "sp_opportunities",
  "sp_opp_history",
  "sp_activations",
  "sp_payments",
] as const;
