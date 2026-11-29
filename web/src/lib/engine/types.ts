// Normalised in-memory representation of the attendee source tables.
// All timestamps are epoch milliseconds (source values carry +05:30); dates are 'YYYY-MM-DD' IST.

export interface EventRow {
  event_name: string;
  history_start: string;
  history_end: string;
  event_starts_at: number;
  event_ends_at: number;
  timezone: string;
  currency: string;
}

export interface TargetRow {
  row_id?: number;
  effective_at: number;
  identified_external_people_goal: number | null;
  registration_goal: number | null;
  unique_external_visitors_goal: number | null;
  marketing_budget_inr: number | null;
  target_version: string | null;
}

export interface TeamRow {
  owner_id: string;
  owner_name: string;
  role: string | null;
}

export interface CampaignRow {
  campaign_id: string;
  campaign_name: string;
  channel: string | null;
  target_audience: string | null;
  objective: string | null;
  owner_name: string | null;
  owner_id: string | null;
  created_at: number | null;
  planned_start_at: number | null;
  planned_end_at: number | null;
  status: string;
  budget_inr: number | null;
  notes: string | null;
  /** Team override of the Decision board verdict; null = follow the rule. */
  decision?: string | null;
}

export interface DailyRow {
  row_id?: number;
  activity_id: string;
  campaign_id: string | null;
  campaign_name: string | null;
  owner_id: string | null;
  activity_date: string;
  impressions: number;
  clicks: number;
  reported_reach: number;
  landing_page_sessions: number;
  registration_starts: number;
  marketing_spend_inr: number;
  platform: string | null;
  origin?: string;
}

export interface PersonRow {
  person_id: string;
  person_name: string | null;
  person_type: string | null;
  first_seen_at: number | null;
  first_touch_source: string | null;
  first_campaign_id: string | null;
  first_campaign_name: string | null;
  owner_id: string | null;
}

export interface InteractionRow {
  interaction_id: string;
  person_id: string | null;
  campaign_id: string | null;
  occurred_at: number;
  event_type: string;
}

export interface RegistrationRow {
  registration_id: string;
  person_id: string | null;
  campaign_id: string | null;
  registered_at: number;
}

export interface RegHistoryRow {
  history_id: string;
  registration_id: string;
  person_id: string | null;
  campaign_id: string | null;
  effective_at: number;
  status: string;
}

export interface CheckinRow {
  event_id: string;
  person_id: string | null;
  registration_id: string | null;
  campaign_id: string | null;
  occurred_at: number;
  result: string;
  verification: string;
  source: string;
}

export interface RawData {
  event: EventRow;
  targets: TargetRow[];
  team: TeamRow[];
  campaigns: CampaignRow[];
  daily: DailyRow[];
  people: PersonRow[];
  interactions: InteractionRow[];
  registrations: RegistrationRow[];
  regHistory: RegHistoryRow[];
  checkins: CheckinRow[];
  /** counts of exact import-retry copies that were removed */
  duplicatesRemoved: Record<string, number>;
}
