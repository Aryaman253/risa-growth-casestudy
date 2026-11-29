import type {
  CampaignRow,
  CheckinRow,
  DailyRow,
  EventRow,
  InteractionRow,
  PersonRow,
  RawData,
  RegHistoryRow,
  RegistrationRow,
  TargetRow,
  TeamRow,
} from "./types";

type AnyRow = Record<string, unknown>;

/** Accepts Date, ISO string (with offset) or epoch ms. Naive strings are read as IST. */
export function toMs(v: unknown): number | null {
  if (v === null || v === undefined || v === "") return null;
  if (v instanceof Date) return v.getTime();
  if (typeof v === "number") return v;
  if (typeof v === "string") {
    const hasZone = /([zZ]|[+-]\d{2}:?\d{2})$/.test(v);
    const s = hasZone ? v : `${v.length <= 10 ? `${v}T00:00:00` : v}+05:30`;
    const t = Date.parse(s);
    return Number.isNaN(t) ? null : t;
  }
  return null;
}

export function toDateStr(v: unknown): string {
  if (v instanceof Date) return istDate(v.getTime());
  return String(v).slice(0, 10);
}

/** IST calendar date (YYYY-MM-DD) of an epoch-ms instant. */
export function istDate(ms: number): string {
  return new Date(ms + 5.5 * 3600 * 1000).toISOString().slice(0, 10);
}

/** End of the selected IST day, as epoch ms (inclusive cutoff). */
export function endOfIstDay(date: string): number {
  return Date.parse(`${date}T23:59:59.999+05:30`);
}

const num = (v: unknown): number => {
  if (v === null || v === undefined || v === "") return 0;
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};
const numOrNull = (v: unknown): number | null =>
  v === null || v === undefined || v === "" ? null : Number(v);
const str = (v: unknown): string | null =>
  v === null || v === undefined || v === "" ? null : String(v);

/** Keep the first row for each stable ID; count exact import-retry copies removed. */
function dedupe<T>(rows: T[], key: (r: T) => string, label: string, counts: Record<string, number>): T[] {
  const seen = new Set<string>();
  const out: T[] = [];
  let removed = 0;
  for (const r of rows) {
    const k = key(r);
    if (seen.has(k)) {
      removed++;
      continue;
    }
    seen.add(k);
    out.push(r);
  }
  counts[label] = removed;
  return out;
}

export interface RawTables {
  event: AnyRow[];
  targets: AnyRow[];
  team?: AnyRow[];
  campaigns: AnyRow[];
  daily_marketing: AnyRow[];
  people: AnyRow[];
  interactions: AnyRow[];
  registrations: AnyRow[];
  registration_history: AnyRow[];
  checkins: AnyRow[];
}

export const DEFAULT_TEAM: TeamRow[] = [
  { owner_id: "T00", owner_name: "Aryaman Pillai", role: "Growth lead" },
  { owner_id: "T01", owner_name: "Riya Kapoor", role: "Sponsorship" },
  { owner_id: "T02", owner_name: "Kabir Shah", role: "Sponsorship" },
  { owner_id: "T03", owner_name: "Meera Iyer", role: "Ambassadors & college partnerships" },
  { owner_id: "T04", owner_name: "Arjun Verma", role: "Paid social & organic" },
  { owner_id: "T05", owner_name: "Nisha Rao", role: "Creators & community" },
  { owner_id: "T06", owner_name: "Dev Malhotra", role: "Referrals" },
];

export function normalize(t: RawTables): RawData {
  const counts: Record<string, number> = {};
  const e = t.event[0] ?? {};
  const event: EventRow = {
    event_name: String(e.event_name ?? "CampusFest 2025"),
    history_start: toDateStr(e.history_start ?? "2025-01-15"),
    history_end: toDateStr(e.history_end ?? "2025-04-20"),
    event_starts_at: toMs(e.event_starts_at) ?? Date.parse("2025-04-12T10:00:00+05:30"),
    event_ends_at: toMs(e.event_ends_at) ?? Date.parse("2025-04-13T20:00:00+05:30"),
    timezone: String(e.timezone ?? "Asia/Kolkata"),
    currency: String(e.currency ?? "INR"),
  };

  const targets: TargetRow[] = t.targets
    .map((r) => ({
      row_id: numOrNull(r.row_id) ?? undefined,
      effective_at: toMs(r.effective_at) ?? 0,
      identified_external_people_goal: numOrNull(r.identified_external_people_goal),
      registration_goal: numOrNull(r.registration_goal),
      unique_external_visitors_goal: numOrNull(r.unique_external_visitors_goal),
      marketing_budget_inr: numOrNull(r.marketing_budget_inr),
      target_version: str(r.target_version),
    }))
    .sort((a, b) => a.effective_at - b.effective_at);

  const team: TeamRow[] = t.team?.length
    ? t.team.map((r) => ({ owner_id: String(r.owner_id), owner_name: String(r.owner_name), role: str(r.role) }))
    : DEFAULT_TEAM;

  const campaigns: CampaignRow[] = t.campaigns.map((r) => ({
    campaign_id: String(r.campaign_id),
    campaign_name: String(r.campaign_name),
    channel: str(r.channel),
    target_audience: str(r.target_audience),
    objective: str(r.objective),
    owner_name: str(r.owner_name),
    owner_id: str(r.owner_id),
    created_at: toMs(r.created_at),
    planned_start_at: toMs(r.planned_start_at),
    planned_end_at: toMs(r.planned_end_at),
    status: String(r.status ?? "active"),
    budget_inr: numOrNull(r.budget_inr),
    notes: str(r.notes),
    decision: str(r.decision),
  }));

  const daily: DailyRow[] = dedupe(
    t.daily_marketing.map((r) => ({
      row_id: numOrNull(r.row_id) ?? undefined,
      activity_id: String(r.activity_id),
      campaign_id: str(r.campaign_id),
      campaign_name: str(r.campaign_name),
      owner_id: str(r.owner_id),
      activity_date: toDateStr(r.activity_date),
      impressions: num(r.impressions),
      clicks: num(r.clicks),
      reported_reach: num(r.reported_reach),
      landing_page_sessions: num(r.landing_page_sessions),
      registration_starts: num(r.registration_starts),
      marketing_spend_inr: num(r.marketing_spend_inr),
      platform: str(r.platform),
      origin: str(r.origin) ?? "source",
    })),
    (r) => r.activity_id,
    "daily_marketing",
    counts,
  );

  const people: PersonRow[] = dedupe(
    t.people.map((r) => ({
      person_id: String(r.person_id),
      person_name: str(r.person_name),
      person_type: str(r.person_type),
      first_seen_at: toMs(r.first_seen_at),
      first_touch_source: str(r.first_touch_source),
      first_campaign_id: str(r.first_campaign_id),
      first_campaign_name: str(r.first_campaign_name),
      owner_id: str(r.owner_id),
    })),
    (r) => r.person_id,
    "people",
    counts,
  );

  const interactions: InteractionRow[] = dedupe(
    t.interactions.map((r) => ({
      interaction_id: String(r.interaction_id),
      person_id: str(r.person_id),
      campaign_id: str(r.campaign_id),
      occurred_at: toMs(r.occurred_at) ?? 0,
      event_type: String(r.event_type),
    })),
    (r) => r.interaction_id,
    "interactions",
    counts,
  );

  const registrations: RegistrationRow[] = dedupe(
    t.registrations.map((r) => ({
      registration_id: String(r.registration_id),
      person_id: str(r.person_id),
      campaign_id: str(r.campaign_id),
      registered_at: toMs(r.registered_at) ?? 0,
    })),
    (r) => r.registration_id,
    "registrations",
    counts,
  );

  const regHistory: RegHistoryRow[] = dedupe(
    t.registration_history.map((r) => ({
      history_id: String(r.history_id),
      registration_id: String(r.registration_id),
      person_id: str(r.person_id),
      campaign_id: str(r.campaign_id),
      effective_at: toMs(r.effective_at) ?? 0,
      status: String(r.status),
    })),
    (r) => r.history_id,
    "registration_history",
    counts,
  );

  const checkins: CheckinRow[] = dedupe(
    t.checkins.map((r) => ({
      event_id: String(r.event_id),
      person_id: str(r.person_id),
      registration_id: str(r.registration_id),
      campaign_id: str(r.campaign_id),
      occurred_at: toMs(r.occurred_at) ?? 0,
      result: String(r.result),
      verification: String(r.verification),
      source: String(r.source),
    })),
    (r) => r.event_id,
    "checkins",
    counts,
  );

  return {
    event,
    targets,
    team,
    campaigns,
    daily,
    people,
    interactions,
    registrations,
    regHistory,
    checkins,
    duplicatesRemoved: counts,
  };
}
