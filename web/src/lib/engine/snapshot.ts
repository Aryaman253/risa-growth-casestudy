import { endOfIstDay, istDate } from "./normalize";
import type { CampaignRow, RawData, TargetRow } from "./types";

/**
 * Metric definitions (shown in the UI and given to the copilot verbatim).
 * Every number is computed from deduplicated source rows at the end of the selected IST day.
 */
export const METRIC_DEFINITIONS: Record<string, string> = {
  identified_external:
    "Distinct person_id with person_type='external' whose first_seen_at is on/before the cutoff (includes walk-ins once they appear).",
  registrants_external:
    "Distinct external person_id with a registration whose registered_at is on/before the cutoff. A status change is not a new registrant.",
  status_as_of:
    "For each registration, the latest registration_history version with effective_at on/before the cutoff (full-state history; never summed).",
  confirmed_external: "External registrants whose as-of status is 'confirmed'.",
  verified_visitors:
    "Distinct external person_id with at least one check-in where result='admitted' AND verification='verified', on/before the cutoff. Manual and scanner records for the same person count once; denied/pending/unverified never count.",
  walk_ins: "Verified external visitors with no registration on/before the cutoff.",
  show_rate: "Verified visitors attributed to a campaign ÷ that campaign's confirmed registrants (only meaningful after the event).",
  spend: "Net posted marketing ledger (debits − credits) with activity_date on/before the cutoff; vendor credits are negative.",
  cost_per_registrant: "Net spend ÷ external registrants (same campaign, same cutoff).",
  cost_per_attendee: "Net spend ÷ verified external visitors attributed to the campaign.",
  attribution:
    "A registrant/visitor is attributed to the campaign_id recorded on their registration (recorded acquisition source). Identified people use first_campaign_id. Walk-ins are unattributed. This is a recorded relationship, not proof of causal impact.",
  reach_caveat:
    "Impressions, clicks, reach, sessions and registration_starts are anonymous event counts — not unique people. Summed reach is not unique reach.",
};

export interface CampaignMetrics {
  campaign_id: string;
  campaign_name: string;
  channel: string | null;
  owner_id: string | null;
  owner_name: string | null;
  status: string;
  budget_inr: number | null;
  impressions: number;
  clicks: number;
  reported_reach_sum: number;
  landing_page_sessions: number;
  registration_starts: number;
  spend: number;
  ctr: number | null;
  session_to_start: number | null;
  identified: number;
  registrants: number;
  confirmed: number;
  cancelled: number;
  waitlisted: number;
  interested: number;
  attended: number;
  identified_to_registrant: number | null;
  registrant_to_confirmed: number | null;
  show_rate: number | null;
  cost_per_identified: number | null;
  cost_per_registrant: number | null;
  cost_per_confirmed: number | null;
  cost_per_attendee: number | null;
  share_of_spend: number | null;
  share_of_attendees: number | null;
  last7_registrants: number;
  prev7_registrants: number;
  last7_spend: number;
  prev7_spend: number;
  email_sent: number;
  email_opened: number;
  email_clicked: number;
  opted_out: number;
}

export interface DayPoint {
  date: string;
  spend: number;
  impressions: number;
  clicks: number;
  landing_page_sessions: number;
  registration_starts: number;
  new_identified: number;
  new_registrants: number;
  cum_identified: number;
  cum_registrants: number;
  cum_spend: number;
  confirmed: number;
  verified_visitors_day: number;
}

export interface Snapshot {
  asOf: string;
  cutoffMs: number;
  event: RawData["event"];
  phase: "pre-campaign" | "pre-event" | "event" | "post-event";
  daysToEvent: number;
  coverage: { start: string; end: string; asOfOutsideCoverage: boolean };
  target: TargetRow | null;
  targetHistory: TargetRow[];
  totals: {
    identified_external: number;
    identified_by_type: Record<string, number>;
    registrants_external: number;
    registrations_all_types: number;
    status_external: Record<string, number>;
    confirmed_external: number;
    verified_visitors: number;
    walk_ins: number;
    visitors_by_day: Record<string, number>;
    both_days_visitors: number;
    excluded_non_external_admitted: Record<string, number>;
    checkin_records: { admitted_verified: number; denied: number; pending_or_unverified: number; manual: number; scanner: number };
    manual_only_visitors: number;
    manual_and_scanner_visitors: number;
    spend: number;
    spend_debits: number;
    spend_credits: number;
    impressions: number;
    clicks: number;
    landing_page_sessions: number;
    registration_starts: number;
    interactions_by_type: Record<string, number>;
    email: { sent: number; opened: number; clicked: number; opted_out: number };
  };
  progress: {
    identified_vs_goal: number | null;
    registrants_vs_goal: number | null;
    visitors_vs_goal: number | null;
    spend_vs_budget: number | null;
    campaign_window_elapsed: number;
  };
  projection: {
    method: string;
    assumptions: string[];
    expected_show_rate: number;
    pace_registrants_per_day: number;
    projected_registrants: number;
    projected_confirmed: number;
    projected_visitors: number;
    projected_spend: number;
    is_actual: boolean;
  };
  campaigns: CampaignMetrics[];
  unattributed: { identified: number; visitors: number };
  daily: DayPoint[];
  duplicatesRemoved: Record<string, number>;
}

export interface SnapshotOptions {
  asOf: string;
  /** Assumed share of confirmed registrants who will attend (pre-event projections only). */
  expectedShowRate?: number;
}

const DAY = 86400000;
const ratio = (a: number, b: number): number | null => (b > 0 ? a / b : null);

export function activeTarget(targets: TargetRow[], cutoffMs: number): TargetRow | null {
  let t: TargetRow | null = null;
  for (const r of targets) if (r.effective_at <= cutoffMs) t = r;
  return t;
}

function addDays(date: string, n: number): string {
  return new Date(Date.parse(`${date}T00:00:00Z`) + n * DAY).toISOString().slice(0, 10);
}

export function buildSnapshot(raw: RawData, opts: SnapshotOptions): Snapshot {
  const asOf = opts.asOf;
  const cutoff = endOfIstDay(asOf);
  const expectedShowRate = opts.expectedShowRate ?? 0.72;
  const ev = raw.event;

  const typeOf = new Map<string, string>();
  for (const p of raw.people) typeOf.set(p.person_id, p.person_type ?? "unknown");
  const isExternal = (pid: string | null) => !!pid && typeOf.get(pid) === "external";

  const campaignById = new Map<string, CampaignRow>(raw.campaigns.map((c) => [c.campaign_id, c]));
  const cm = new Map<string, CampaignMetrics>();
  const getCm = (id: string): CampaignMetrics => {
    let m = cm.get(id);
    if (!m) {
      const c = campaignById.get(id);
      m = {
        campaign_id: id,
        campaign_name: c?.campaign_name ?? id,
        channel: c?.channel ?? null,
        owner_id: c?.owner_id ?? null,
        owner_name: c?.owner_name ?? null,
        status: c?.status ?? "unknown",
        budget_inr: c?.budget_inr ?? null,
        impressions: 0, clicks: 0, reported_reach_sum: 0, landing_page_sessions: 0, registration_starts: 0, spend: 0,
        ctr: null, session_to_start: null,
        identified: 0, registrants: 0, confirmed: 0, cancelled: 0, waitlisted: 0, interested: 0, attended: 0,
        identified_to_registrant: null, registrant_to_confirmed: null, show_rate: null,
        cost_per_identified: null, cost_per_registrant: null, cost_per_confirmed: null, cost_per_attendee: null,
        share_of_spend: null, share_of_attendees: null,
        last7_registrants: 0, prev7_registrants: 0, last7_spend: 0, prev7_spend: 0,
        email_sent: 0, email_opened: 0, email_clicked: 0, opted_out: 0,
      };
      cm.set(id, m);
    }
    return m;
  };
  for (const c of raw.campaigns) getCm(c.campaign_id);

  const last7Start = addDays(asOf, -6);
  const prev7Start = addDays(asOf, -13);

  // --- Daily marketing (anonymous counts + spend) ---
  let spend = 0, debits = 0, credits = 0, impressions = 0, clicks = 0, lps = 0, starts = 0;
  const dayAgg = new Map<string, DayPoint>();
  const dp = (d: string): DayPoint => {
    let x = dayAgg.get(d);
    if (!x) {
      x = { date: d, spend: 0, impressions: 0, clicks: 0, landing_page_sessions: 0, registration_starts: 0, new_identified: 0, new_registrants: 0, cum_identified: 0, cum_registrants: 0, cum_spend: 0, confirmed: 0, verified_visitors_day: 0 };
      dayAgg.set(d, x);
    }
    return x;
  };
  for (const r of raw.daily) {
    if (r.activity_date > asOf) continue;
    spend += r.marketing_spend_inr;
    if (r.marketing_spend_inr >= 0) debits += r.marketing_spend_inr;
    else credits += -r.marketing_spend_inr;
    impressions += r.impressions; clicks += r.clicks; lps += r.landing_page_sessions; starts += r.registration_starts;
    const d = dp(r.activity_date);
    d.spend += r.marketing_spend_inr; d.impressions += r.impressions; d.clicks += r.clicks;
    d.landing_page_sessions += r.landing_page_sessions; d.registration_starts += r.registration_starts;
    if (r.campaign_id) {
      const m = getCm(r.campaign_id);
      m.impressions += r.impressions; m.clicks += r.clicks; m.reported_reach_sum += r.reported_reach;
      m.landing_page_sessions += r.landing_page_sessions; m.registration_starts += r.registration_starts;
      m.spend += r.marketing_spend_inr;
      if (r.activity_date >= last7Start) m.last7_spend += r.marketing_spend_inr;
      else if (r.activity_date >= prev7Start) m.prev7_spend += r.marketing_spend_inr;
    }
  }

  // --- Identified people ---
  const identifiedByType: Record<string, number> = {};
  let identifiedExternal = 0;
  let unattributedIdentified = 0;
  for (const p of raw.people) {
    if (p.first_seen_at === null || p.first_seen_at > cutoff) continue;
    const t = p.person_type ?? "unknown";
    identifiedByType[t] = (identifiedByType[t] ?? 0) + 1;
    if (t !== "external") continue;
    identifiedExternal++;
    dp(istDate(p.first_seen_at)).new_identified++;
    if (p.first_campaign_id) getCm(p.first_campaign_id).identified++;
    else unattributedIdentified++;
  }

  // --- Registrations (as of cutoff) ---
  const regById = new Map<string, { person_id: string | null; campaign_id: string | null; registered_at: number }>();
  const registrantPersons = new Set<string>();
  const registrantPersonsByCampaign = new Map<string, Set<string>>();
  let registrationsAll = 0;
  for (const r of raw.registrations) {
    if (r.registered_at > cutoff) continue;
    registrationsAll++;
    regById.set(r.registration_id, r);
    if (!isExternal(r.person_id)) continue;
    const pid = r.person_id!;
    if (!registrantPersons.has(pid)) {
      registrantPersons.add(pid);
      dp(istDate(r.registered_at)).new_registrants++;
    }
    const cid = r.campaign_id ?? "UNATTRIBUTED";
    if (!registrantPersonsByCampaign.has(cid)) registrantPersonsByCampaign.set(cid, new Set());
    registrantPersonsByCampaign.get(cid)!.add(pid);
    if (r.campaign_id) {
      if (istDate(r.registered_at) >= last7Start) getCm(r.campaign_id).last7_registrants++;
      else if (istDate(r.registered_at) >= prev7Start) getCm(r.campaign_id).prev7_registrants++;
    }
  }
  for (const [cid, set] of registrantPersonsByCampaign) if (cid !== "UNATTRIBUTED") getCm(cid).registrants = set.size;

  // --- Registration status as of cutoff (latest full-state version) ---
  const histSorted = raw.regHistory.slice().sort((a, b) => a.effective_at - b.effective_at || a.history_id.localeCompare(b.history_id));
  const statusOf = new Map<string, string>();
  for (const h of histSorted) {
    if (h.effective_at > cutoff) break;
    if (!regById.has(h.registration_id)) continue;
    statusOf.set(h.registration_id, h.status);
  }
  const statusExternal: Record<string, number> = {};
  const confirmedPersons = new Set<string>();
  for (const [rid, reg] of regById) {
    if (!isExternal(reg.person_id)) continue;
    const s = statusOf.get(rid) ?? "no_status_yet";
    statusExternal[s] = (statusExternal[s] ?? 0) + 1;
    if (reg.campaign_id) {
      const m = getCm(reg.campaign_id);
      if (s === "confirmed") m.confirmed++;
      else if (s === "cancelled") m.cancelled++;
      else if (s === "waitlisted") m.waitlisted++;
      else if (s === "interested") m.interested++;
    }
    if (s === "confirmed") confirmedPersons.add(reg.person_id!);
  }

  // --- Check-ins ---
  const visitorDays = new Map<string, Set<string>>();
  const visitorSources = new Map<string, Set<string>>();
  const excluded: Record<string, number> = {};
  const excludedSeen = new Set<string>();
  const rec = { admitted_verified: 0, denied: 0, pending_or_unverified: 0, manual: 0, scanner: 0 };
  const visitorCheckinReg = new Map<string, string | null>();
  const visitorCheckinCampaign = new Map<string, string | null>();
  for (const c of raw.checkins) {
    if (c.occurred_at > cutoff) continue;
    if (c.source === "manual") rec.manual++; else rec.scanner++;
    const ok = c.result === "admitted" && c.verification === "verified";
    if (ok) rec.admitted_verified++;
    else if (c.result === "denied") rec.denied++;
    else rec.pending_or_unverified++;
    if (!ok || !c.person_id) continue;
    if (!isExternal(c.person_id)) {
      if (!excludedSeen.has(c.person_id)) {
        excludedSeen.add(c.person_id);
        const t = typeOf.get(c.person_id) ?? "unknown";
        excluded[t] = (excluded[t] ?? 0) + 1;
      }
      continue;
    }
    const day = istDate(c.occurred_at);
    if (!visitorDays.has(c.person_id)) visitorDays.set(c.person_id, new Set());
    visitorDays.get(c.person_id)!.add(day);
    if (!visitorSources.has(c.person_id)) visitorSources.set(c.person_id, new Set());
    visitorSources.get(c.person_id)!.add(c.source);
    if (!visitorCheckinReg.has(c.person_id) || (c.registration_id && !visitorCheckinReg.get(c.person_id))) {
      visitorCheckinReg.set(c.person_id, c.registration_id);
      visitorCheckinCampaign.set(c.person_id, c.campaign_id);
    }
  }
  // person -> registration (as of cutoff)
  const regOfPerson = new Map<string, { campaign_id: string | null }>();
  for (const [, r] of regById) if (r.person_id) regOfPerson.set(r.person_id, r);

  const visitorsByDay: Record<string, number> = {};
  let walkIns = 0, bothDays = 0, manualOnly = 0, bothSources = 0, unattributedVisitors = 0;
  for (const [pid, days] of visitorDays) {
    for (const d of days) {
      visitorsByDay[d] = (visitorsByDay[d] ?? 0) + 1;
      dp(d).verified_visitors_day++;
    }
    if (days.size > 1) bothDays++;
    const srcs = visitorSources.get(pid)!;
    if (srcs.size === 1 && srcs.has("manual")) manualOnly++;
    if (srcs.has("manual") && srcs.has("scanner")) bothSources++;
    const reg = regOfPerson.get(pid);
    if (!reg) {
      walkIns++;
      unattributedVisitors++;
      continue;
    }
    const cid = reg.campaign_id ?? visitorCheckinCampaign.get(pid) ?? null;
    if (cid) getCm(cid).attended++;
    else unattributedVisitors++;
  }
  const verifiedVisitors = visitorDays.size;

  // --- Interactions (identified engagement) ---
  const interactionsByType: Record<string, number> = {};
  const emailSets = { sent: new Set<string>(), opened: new Set<string>(), clicked: new Set<string>(), opted_out: new Set<string>() };
  const campEmail = new Map<string, { sent: Set<string>; opened: Set<string>; clicked: Set<string>; opted_out: Set<string> }>();
  for (const i of raw.interactions) {
    if (i.occurred_at > cutoff) continue;
    interactionsByType[i.event_type] = (interactionsByType[i.event_type] ?? 0) + 1;
    if (!i.person_id) continue;
    const key = i.event_type === "nurture_email_sent" ? "sent" : i.event_type === "nurture_email_opened" ? "opened" : i.event_type === "nurture_email_clicked" ? "clicked" : i.event_type === "opted_out" ? "opted_out" : null;
    if (!key) continue;
    emailSets[key].add(i.person_id);
    if (i.campaign_id) {
      if (!campEmail.has(i.campaign_id)) campEmail.set(i.campaign_id, { sent: new Set(), opened: new Set(), clicked: new Set(), opted_out: new Set() });
      campEmail.get(i.campaign_id)![key].add(i.person_id);
    }
  }
  for (const [cid, s] of campEmail) {
    const m = getCm(cid);
    m.email_sent = s.sent.size; m.email_opened = s.opened.size; m.email_clicked = s.clicked.size; m.opted_out = s.opted_out.size;
  }

  // --- Derived campaign ratios ---
  const totalAttributedAttendees = [...cm.values()].reduce((a, m) => a + m.attended, 0);
  for (const m of cm.values()) {
    m.ctr = ratio(m.clicks, m.impressions);
    m.session_to_start = ratio(m.registration_starts, m.landing_page_sessions);
    m.identified_to_registrant = ratio(m.registrants, m.identified);
    m.registrant_to_confirmed = ratio(m.confirmed, m.registrants);
    m.show_rate = cutoff >= ev.event_starts_at ? ratio(m.attended, m.confirmed) : null;
    m.cost_per_identified = ratio(m.spend, m.identified);
    m.cost_per_registrant = ratio(m.spend, m.registrants);
    m.cost_per_confirmed = ratio(m.spend, m.confirmed);
    m.cost_per_attendee = cutoff >= ev.event_starts_at ? ratio(m.spend, m.attended) : null;
    m.share_of_spend = ratio(m.spend, spend);
    m.share_of_attendees = ratio(m.attended, totalAttributedAttendees);
  }

  // --- Daily series (cumulative + confirmed as of each day) ---
  const daily: DayPoint[] = [];
  const endDay = asOf < ev.history_end ? asOf : ev.history_end;
  const regForDay = raw.registrations.filter((r) => isExternal(r.person_id));
  const extRegIds = new Set(regForDay.map((r) => r.registration_id));
  const regTime = new Map(regForDay.map((r) => [r.registration_id, r.registered_at]));
  const curStatus = new Map<string, string>();
  let hi = 0;
  let cumI = 0, cumR = 0, cumS = 0;
  for (let d = ev.history_start; d <= endDay; d = addDays(d, 1)) {
    const point = dayAgg.get(d) ?? dp(d);
    const eod = endOfIstDay(d);
    while (hi < histSorted.length && histSorted[hi].effective_at <= eod) {
      const h = histSorted[hi++];
      if (extRegIds.has(h.registration_id) && (regTime.get(h.registration_id) ?? Infinity) <= cutoff) curStatus.set(h.registration_id, h.status);
    }
    let conf = 0;
    for (const s of curStatus.values()) if (s === "confirmed") conf++;
    cumI += point.new_identified; cumR += point.new_registrants; cumS += point.spend;
    daily.push({ ...point, cum_identified: cumI, cum_registrants: cumR, cum_spend: cumS, confirmed: conf });
  }

  // --- Targets, progress, projection ---
  const target = activeTarget(raw.targets, cutoff);
  const startMs = Date.parse(`${ev.history_start}T00:00:00+05:30`);
  const windowElapsed = Math.max(0, Math.min(1, (cutoff - startMs) / (ev.event_starts_at - startMs)));
  const phase: Snapshot["phase"] =
    cutoff < startMs ? "pre-campaign" : cutoff < ev.event_starts_at ? "pre-event" : cutoff <= endOfIstDay(istDate(ev.event_ends_at)) ? "event" : "post-event";
  const daysToEvent = Math.ceil((ev.event_starts_at - cutoff) / DAY);

  const last14 = daily.slice(-14);
  const pace = last14.length ? last14.reduce((a, p) => a + p.new_registrants, 0) / last14.length : 0;
  const spendPace = last14.length ? last14.reduce((a, p) => a + p.spend, 0) / last14.length : 0;
  const isActual = phase === "post-event";
  const remainingDays = Math.max(0, daysToEvent - 1);
  const confirmedShare = registrantPersons.size ? confirmedPersons.size / registrantPersons.size : 0;
  const projRegs = isActual ? registrantPersons.size : Math.round(registrantPersons.size + pace * remainingDays);
  const projConfirmed = isActual ? confirmedPersons.size : Math.round(projRegs * confirmedShare);
  const projVisitors = isActual ? verifiedVisitors : Math.round(projConfirmed * expectedShowRate);
  const projSpend = isActual ? spend : Math.round(spend + spendPace * remainingDays);

  return {
    asOf,
    cutoffMs: cutoff,
    event: ev,
    phase,
    daysToEvent,
    coverage: { start: ev.history_start, end: ev.history_end, asOfOutsideCoverage: asOf < ev.history_start || asOf > ev.history_end },
    target,
    targetHistory: raw.targets,
    totals: {
      identified_external: identifiedExternal,
      identified_by_type: identifiedByType,
      registrants_external: registrantPersons.size,
      registrations_all_types: registrationsAll,
      status_external: statusExternal,
      confirmed_external: confirmedPersons.size,
      verified_visitors: verifiedVisitors,
      walk_ins: walkIns,
      visitors_by_day: visitorsByDay,
      both_days_visitors: bothDays,
      excluded_non_external_admitted: excluded,
      checkin_records: rec,
      manual_only_visitors: manualOnly,
      manual_and_scanner_visitors: bothSources,
      spend,
      spend_debits: debits,
      spend_credits: credits,
      impressions,
      clicks,
      landing_page_sessions: lps,
      registration_starts: starts,
      interactions_by_type: interactionsByType,
      email: { sent: emailSets.sent.size, opened: emailSets.opened.size, clicked: emailSets.clicked.size, opted_out: emailSets.opted_out.size },
    },
    progress: {
      identified_vs_goal: target?.identified_external_people_goal ? identifiedExternal / target.identified_external_people_goal : null,
      registrants_vs_goal: target?.registration_goal ? registrantPersons.size / target.registration_goal : null,
      visitors_vs_goal: target?.unique_external_visitors_goal ? verifiedVisitors / target.unique_external_visitors_goal : null,
      spend_vs_budget: target?.marketing_budget_inr ? spend / target.marketing_budget_inr : null,
      campaign_window_elapsed: windowElapsed,
    },
    projection: {
      method: isActual
        ? "Actuals (event has finished)."
        : "Registrant pace = average new external registrants/day over the last 14 days, extended to the day before the event. Projected confirmed = projected registrants × current confirmed share. Projected visitors = projected confirmed × assumed show rate.",
      assumptions: isActual
        ? []
        : [
            `Assumed show rate ${(expectedShowRate * 100).toFixed(0)}% of confirmed registrants (benchmark: free events median ~28% no-show, Pheedloop 2024). Later 2025 outcomes are NOT used, to avoid leakage.`,
            "Walk-ins are not projected (unknown until the event).",
            "Spend continues at the last-14-day average.",
          ],
      expected_show_rate: expectedShowRate,
      pace_registrants_per_day: pace,
      projected_registrants: projRegs,
      projected_confirmed: projConfirmed,
      projected_visitors: projVisitors,
      projected_spend: projSpend,
      is_actual: isActual,
    },
    campaigns: [...cm.values()].sort((a, b) => a.campaign_id.localeCompare(b.campaign_id)),
    unattributed: { identified: unattributedIdentified, visitors: unattributedVisitors },
    daily,
    duplicatesRemoved: raw.duplicatesRemoved,
  };
}

/** Per-day series for one campaign (spend/clicks from daily marketing, new external registrants by registration date). */
export function campaignDaily(raw: RawData, campaignId: string, asOf: string) {
  const cutoff = endOfIstDay(asOf);
  const ext = new Set(raw.people.filter((p) => p.person_type === "external").map((p) => p.person_id));
  const m = new Map<string, { date: string; spend: number; registrants: number; clicks: number }>();
  const g = (d: string) => {
    if (!m.has(d)) m.set(d, { date: d, spend: 0, registrants: 0, clicks: 0 });
    return m.get(d)!;
  };
  for (let d = raw.event.history_start; d <= (asOf < raw.event.history_end ? asOf : raw.event.history_end); d = addDays(d, 1)) g(d);
  for (const r of raw.daily) if (r.campaign_id === campaignId && r.activity_date <= asOf) {
    const x = g(r.activity_date);
    x.spend += r.marketing_spend_inr;
    x.clicks += r.clicks;
  }
  for (const r of raw.registrations) if (r.campaign_id === campaignId && r.registered_at <= cutoff && r.person_id && ext.has(r.person_id)) g(istDate(r.registered_at)).registrants++;
  return [...m.values()].sort((a, b) => a.date.localeCompare(b.date));
}
