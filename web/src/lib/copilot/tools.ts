import { buildSnapshot, METRIC_DEFINITIONS, type Snapshot } from "../engine/snapshot";
import { diagnose, THRESHOLDS } from "../engine/diagnose";
import { simulateReallocation } from "../engine/simulate";
import { endOfIstDay, istDate } from "../engine/normalize";
import type { RawData } from "../engine/types";
import { BASE, STRETCH, WHY_MUMBAI, runPlan, sensitivity, type Scenario } from "../plan";
import { calculate } from "./calc";
import { AVOID, EARLY_DATE, FINAL_DATE, evaluateBets } from "../bets";
import { fuzzyPick } from "../fuzzy";
import { CUPA_PROFILE, FAQ } from "../help-faq";
import { buildSponsorSnapshot, CASH_ASSUMPTION, diagnoseSponsor, SPONSOR_DEFINITIONS, STAGE_WIN_PROB, type SponsorRaw } from "../sponsor/engine";

export interface Proposal {
  id: string;
  kind: "create_task" | "update_campaign" | "update_opportunity";
  summary: string;
  payload: Record<string, unknown>;
}

export interface ToolContext {
  raw: RawData;
  sponsor?: SponsorRaw;
  defaultAsOf: string;
  tasks: Record<string, unknown>[];
  plan: { base: Scenario; stretch: Scenario } | null;
  today: string;
  proposals: Proposal[];
}

type Args = Record<string, unknown>;
const r0 = (v: number | null | undefined) => (v === null || v === undefined ? null : Math.round(v));
const r2 = (v: number | null | undefined) => (v === null || v === undefined ? null : Math.round(v * 100) / 100);
const r3 = (v: number | null | undefined) => (v === null || v === undefined ? null : Math.round(v * 1000) / 1000);

export const TOOL_DECLARATIONS = [
  {
    name: "get_overview",
    description:
      "Headline status of the attendee campaign at the end of a given IST day: active target version, actual funnel (identified → registrants → confirmed → verified visitors), progress vs goals, spend vs budget, projection to event day with its assumptions, and data-quality notes. Call this first for 'are we on track' questions.",
    parametersJsonSchema: {
      type: "object",
      properties: { as_of: { type: "string", description: "YYYY-MM-DD (end of day IST). Defaults to the date selected in the dashboard." } },
    },
  },
  {
    name: "get_campaign_metrics",
    description:
      "Per-campaign funnel and efficiency metrics with the rule-based verdict (scale/keep/fix/stop/insufficient-evidence), the impact-weighted bottleneck stage, stage conversion vs portfolio and the evidence behind each verdict. Omit campaign to get all campaigns.",
    parametersJsonSchema: {
      type: "object",
      properties: {
        as_of: { type: "string", description: "YYYY-MM-DD" },
        campaign: { type: "string", description: "Campaign id (e.g. C02) or name (e.g. 'Paid Social'). Optional." },
      },
    },
  },
  {
    name: "query_sponsor_records",
    description:
      "Flexible, exact counting over the deduplicated SPONSOR dataset (2025) for questions the other sponsor tools don't cover: brands by industry or owner, outreach interactions by week, outcome or campaign, qualification statuses, opportunities by stage, support type or owner with proposed/confirmed value. As-of safe: later records are excluded and statuses/stages are the latest version on/before the date.",
    parametersJsonSchema: {
      type: "object",
      properties: {
        table: { type: "string", enum: ["brands", "interactions", "qualification", "opportunities"] },
        as_of: { type: "string", description: "YYYY-MM-DD cutoff (end of day IST)." },
        date_from: { type: "string", description: "YYYY-MM-DD inclusive (interactions: occurred_at; opportunities: created_at; brands: created_at)." },
        date_to: { type: "string", description: "YYYY-MM-DD inclusive." },
        campaign: { type: "string", description: "Sponsor campaign id or name (brands: touched by that campaign)." },
        industry: { type: "string", description: "Brand industry filter (approximate match)." },
        event_type: { type: "string", description: "interactions only, e.g. email_sent, reply, meeting_held." },
        outcome: { type: "string", description: "interactions only." },
        stage: { type: "string", description: "opportunities only: as-of stage, e.g. proposal, negotiating, confirmed, lost." },
        status: { type: "string", description: "qualification only: as-of status, e.g. qualified, engaged, unqualified, dormant." },
        group_by: { type: "string", enum: ["none", "campaign", "industry", "owner", "week", "month", "event_type", "outcome", "stage", "status", "support_type"] },
        measure: { type: "string", enum: ["rows", "distinct_brands", "proposed_value", "confirmed_value"], description: "Values only for opportunities." },
      },
      required: ["table"],
    },
  },
  {
    name: "query_records",
    description:
      "Flexible, exact counting over the deduplicated source records for questions the other tools don't cover (e.g. cancellations by campaign in a date range, manual vs scanner check-ins, email opens by week, spend by day). Returns grouped values. Uses only fields that exist in the data.",
    parametersJsonSchema: {
      type: "object",
      properties: {
        table: { type: "string", enum: ["registrations", "checkins", "interactions", "people", "daily_marketing"] },
        as_of: { type: "string", description: "YYYY-MM-DD cutoff (end of day IST); records after it are excluded and registration status is the as-of status." },
        date_from: { type: "string", description: "YYYY-MM-DD inclusive, on the record's own date (registered_at / occurred_at / first_seen_at / activity_date)." },
        date_to: { type: "string", description: "YYYY-MM-DD inclusive." },
        campaign: { type: "string", description: "Campaign id or name filter." },
        status: { type: "string", enum: ["interested", "confirmed", "cancelled", "waitlisted"], description: "registrations only: as-of status" },
        event_type: {
          type: "string",
          description: "interactions only: page_visit, brochure_download, registration_start, event_question_submitted, nurture_email_sent, nurture_email_opened, nurture_email_clicked, opted_out",
        },
        result: { type: "string", enum: ["admitted", "denied", "pending"], description: "checkins only" },
        verification: { type: "string", enum: ["verified", "unverified"], description: "checkins only" },
        source: { type: "string", enum: ["scanner", "manual"], description: "checkins only" },
        person_type: { type: "string", enum: ["external", "internal", "staff", "test", "any"], description: "Default external." },
        first_touch_source: { type: "string", enum: ["campaign", "walk_in", "internal_registration", "event_access"], description: "people only" },
        group_by: { type: "string", enum: ["none", "campaign", "day", "week", "hour", "status", "event_type", "source", "result", "person_type", "first_touch_source", "platform"] },
        measure: {
          type: "string",
          enum: ["rows", "distinct_people", "spend", "impressions", "clicks", "landing_page_sessions", "registration_starts", "reported_reach"],
          description: "rows = record count; distinct_people = unique person_id; others only for daily_marketing.",
        },
      },
      required: ["table"],
    },
  },
  {
    name: "compare_periods",
    description: "Compare two date windows (per campaign and total): net spend, clicks, new identified people, new external registrants, cost per registrant. Use to explain trends or what changed.",
    parametersJsonSchema: {
      type: "object",
      properties: {
        a_from: { type: "string" },
        a_to: { type: "string" },
        b_from: { type: "string" },
        b_to: { type: "string" },
      },
      required: ["a_from", "a_to", "b_from", "b_to"],
    },
  },
  {
    name: "simulate_budget_shift",
    description: "What-if: move ₹amount from one campaign to another and estimate net change in attendees using the dashboard's costs with a diminishing-returns assumption. Directional, not causal.",
    parametersJsonSchema: {
      type: "object",
      properties: {
        from_campaign: { type: "string" },
        to_campaign: { type: "string" },
        amount_inr: { type: "number" },
        as_of: { type: "string" },
        diminishing_returns: { type: "number", description: "Marginal cost increase per doubling of spend, default 0.5" },
      },
      required: ["from_campaign", "to_campaign", "amount_inr"],
    },
  },
  {
    name: "get_targets",
    description: "All target versions (effective timestamps, goals, approved marketing budget). Targets change over time; the active one is the latest effective on/before the as-of date.",
    parametersJsonSchema: { type: "object", properties: {} },
  },
  {
    name: "list_tasks",
    description: "Tasks in the management tool (title, owner, campaign, due date, status, priority, source). Filter optionally.",
    parametersJsonSchema: {
      type: "object",
      properties: { status: { type: "string", enum: ["todo", "in_progress", "blocked", "done", "open"] }, owner_id: { type: "string" }, campaign_id: { type: "string" } },
    },
  },
  {
    name: "get_plan_2027",
    description: "The CampusFest 2027 (IIT Bombay) plan: base and stretch scenarios with audience segments, funnel rates, unique visitors, per-day visits, night-concert crowd vs capacity, gate lanes, ₹10L marketing allocation and P&L. Every input carries its basis (sourced / 2025 data / assumption).",
    parametersJsonSchema: { type: "object", properties: { scenario: { type: "string", enum: ["base", "stretch", "both"] } } },
  },
  {
    name: "get_bets",
    description:
      "The five ranked 2027 bets (ICE = impact × confidence × ease): concept, owner, budget, expected contribution in unique visitors (from the plan model), timeline, test, KPIs, risks, dependencies, scale/change/stop thresholds and playbook, plus each bet's LIVE leading-indicator reading and verdict as of a date, and a 2025 back-test (reading on 1 Mar 2025 vs final outcome). Also the ideas we chose NOT to fund and why. Use for questions about strategy, priorities, which idea is working or failing, early signals and what to do next.",
    parametersJsonSchema: { type: "object", properties: { as_of: { type: "string", description: "YYYY-MM-DD; defaults to the dashboard date" } } },
  },
  {
    name: "get_cupa_info",
    description:
      "Everything about Cupa, the public visitor help bot: its purpose and limits, the full public FAQ it answers from (passes, verification, entry, events, accommodation, pricing), and the visitor questions it could NOT answer that were escalated to the team as tasks. Use for any question a visitor might ask Cupa, or about visitor concerns.",
    parametersJsonSchema: { type: "object", properties: { search: { type: "string", description: "Optional keyword to filter the FAQ" } } },
  },
  {
    name: "get_sponsor_overview",
    description:
      "Sponsorship status at the end of an IST day: brand funnel (targeted → contacted → responded → positive → meeting → qualified → confirmed), qualification statuses, opportunity stages with values, confirmed value split cash vs in-kind, open and weighted pipeline, win rate, cash recorded vs expected (assumption), targets and progress, owner workload, activations.",
    parametersJsonSchema: { type: "object", properties: { as_of: { type: "string", description: "YYYY-MM-DD" } } },
  },
  {
    name: "get_sponsor_campaigns",
    description: "Per sponsor-acquisition campaign (email, LinkedIn, warm intros, inbound form, creator referrals, revival): brands touched, root touches, reply rate, positive brands, meetings, qualified brands, opportunities, confirmed deals and value (cash/in-kind), open pipeline, win rate, verdict with evidence and suggested action.",
    parametersJsonSchema: { type: "object", properties: { as_of: { type: "string" }, campaign: { type: "string", description: "Sponsor campaign id (SC01…) or name; optional" } } },
  },
  {
    name: "list_opportunities",
    description: "Sponsorship opportunities with as-of stage, proposed/confirmed value, support type, originating campaign, owner, days in stage, cash recorded and activation. Filter by stage, campaign, owner_id or brand.",
    parametersJsonSchema: {
      type: "object",
      properties: {
        as_of: { type: "string" },
        stage: { type: "string", enum: ["prospecting", "contacted", "proposal_sent", "negotiating", "partner_confirmed", "lost", "withdrawn", "open"] },
        campaign: { type: "string" },
        owner_id: { type: "string" },
        brand: { type: "string" },
      },
    },
  },
  {
    name: "propose_opportunity_update",
    description: "Draft a new stage/value/owner version for a sponsorship opportunity. NOT applied until the user confirms in the UI.",
    parametersJsonSchema: {
      type: "object",
      properties: {
        opportunity_id: { type: "string" },
        stage: { type: "string", enum: ["prospecting", "contacted", "proposal_sent", "negotiating", "partner_confirmed", "lost", "withdrawn"] },
        proposed_value_inr: { type: "number" },
        confirmed_value_inr: { type: "number" },
        owner_id: { type: "string" },
        effective_at: { type: "string", description: "ISO datetime with +05:30; defaults to 18:00 IST on the as-of date" },
        reason: { type: "string" },
      },
      required: ["opportunity_id", "stage", "reason"],
    },
  },
  {
    name: "get_definitions",
    description: "Metric definitions, decision thresholds, team/owner ids, campaign ids, and the list of questions the data CANNOT answer. Call when unsure whether data exists.",
    parametersJsonSchema: { type: "object", properties: {} },
  },
  {
    name: "calculate",
    description: "Evaluate an arithmetic expression exactly (+ - * / ^ %, parentheses). Use for every calculation not already returned by a tool.",
    parametersJsonSchema: { type: "object", properties: { expression: { type: "string" } }, required: ["expression"] },
  },
  {
    name: "propose_task",
    description: "Draft a task for the management tool. It is NOT created until the user clicks Confirm in the UI. Include the evidence (numbers) that motivates it.",
    parametersJsonSchema: {
      type: "object",
      properties: {
        title: { type: "string" },
        description: { type: "string" },
        campaign_id: { type: "string" },
        owner_id: { type: "string", description: "T00-T06" },
        due_date: { type: "string", description: "YYYY-MM-DD" },
        priority: { type: "string", enum: ["low", "medium", "high"] },
        evidence: { type: "string" },
      },
      required: ["title", "evidence"],
    },
  },
  {
    name: "propose_campaign_change",
    description: "Draft a change to a campaign (status, budget cap, owner, notes). NOT applied until the user confirms in the UI.",
    parametersJsonSchema: {
      type: "object",
      properties: {
        campaign_id: { type: "string" },
        status: { type: "string", enum: ["active", "paused", "stopped", "planned"] },
        budget_inr: { type: "number" },
        owner_id: { type: "string" },
        notes: { type: "string" },
        reason: { type: "string" },
      },
      required: ["campaign_id", "reason"],
    },
  },
];

function resolveCampaign(raw: RawData, q: unknown): string | null {
  if (!q) return null;
  const s = String(q).trim();
  const exact = raw.campaigns.find((x) => x.campaign_id.toLowerCase() === s.toLowerCase());
  if (exact) return exact.campaign_id;
  // typo-tolerant: "paid socail", "refferals", "colege partnerships", channel names
  const c = fuzzyPick(s, raw.campaigns, (x) => [x.campaign_name, x.channel ?? "", x.campaign_name.split(" ").slice(-1)[0]]);
  if (!c) throw new Error(`No campaign matches "${q}". Known: ${raw.campaigns.map((x) => `${x.campaign_id} ${x.campaign_name}`).join(", ")}`);
  return c.campaign_id;
}

function validDate(v: unknown, fallback: string): string {
  if (v === undefined || v === null || v === "") return fallback;
  const s = String(v);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) throw new Error(`Invalid date "${s}" (use YYYY-MM-DD)`);
  return s;
}

function weekOf(d: string) {
  const t = new Date(`${d}T00:00:00Z`);
  const day = (t.getUTCDay() + 6) % 7;
  return new Date(t.getTime() - day * 86400000).toISOString().slice(0, 10);
}

function campaignRow(s: Snapshot, d: ReturnType<typeof diagnose>, id: string) {
  const c = s.campaigns.find((x) => x.campaign_id === id)!;
  const x = d.campaigns.find((y) => y.campaign_id === id);
  return {
    campaign_id: c.campaign_id,
    name: c.campaign_name,
    channel: c.channel,
    owner: `${c.owner_name} (${c.owner_id})`,
    status: c.status,
    budget_cap_inr: c.budget_inr,
    net_spend_inr: r0(c.spend),
    impressions: c.impressions,
    clicks: c.clicks,
    ctr: r3(c.ctr),
    identified_external: c.identified,
    registrants_external: c.registrants,
    confirmed: c.confirmed,
    cancelled: c.cancelled,
    waitlisted: c.waitlisted,
    verified_attendees: s.phase === "post-event" ? c.attended : "not observable before the event",
    identified_to_registrant: r3(c.identified_to_registrant),
    registrant_to_confirmed: r3(c.registrant_to_confirmed),
    show_rate: r3(c.show_rate),
    cost_per_registrant: r0(c.cost_per_registrant),
    cost_per_confirmed: r0(c.cost_per_confirmed),
    cost_per_attendee: r0(c.cost_per_attendee),
    share_of_spend: r3(c.share_of_spend),
    share_of_attributed_attendees: r3(c.share_of_attendees),
    registrants_last7_vs_prev7: [c.last7_registrants, c.prev7_registrants],
    email: { sent: c.email_sent, opened: c.email_opened, clicked: c.email_clicked, opted_out: c.opted_out },
    verdict: x?.verdict,
    cost_index_vs_portfolio: r2(x?.cost_index),
    bottleneck: x?.bottleneck ? { stage: x.bottleneck.stage, value: r3(x.bottleneck.value), portfolio: r3(x.bottleneck.portfolio), attendees_lost_vs_portfolio: r0(x.bottleneck.attendees_lost) } : null,
    evidence: x?.evidence,
    suggested_action: x?.suggested_action,
  };
}

export async function runTool(name: string, args: Args, ctx: ToolContext): Promise<{ result: unknown; summary: string }> {
  const { raw } = ctx;
  switch (name) {
    case "get_overview": {
      const asOf = validDate(args.as_of, ctx.defaultAsOf);
      const s = buildSnapshot(raw, { asOf });
      const d = diagnose(s);
      const T = s.totals;
      return {
        summary: `as of ${asOf}: ${T.registrants_external} registrants, ${T.verified_visitors} verified visitors, spend ₹${T.spend}`,
        result: {
          as_of: `${asOf} end of day IST`,
          event: { name: s.event.event_name, starts: istDate(s.event.event_starts_at), ends: istDate(s.event.event_ends_at), phase: s.phase, days_to_event: s.daysToEvent },
          active_target: s.target ? { ...s.target, effective_at: istDate(s.target.effective_at) } : null,
          actuals: {
            identified_external: T.identified_external,
            registrants_external: T.registrants_external,
            registration_status_external: T.status_external,
            confirmed_external: T.confirmed_external,
            verified_unique_visitors: T.verified_visitors,
            visitors_by_day: T.visitors_by_day,
            visitors_both_days: T.both_days_visitors,
            walk_ins: T.walk_ins,
            net_spend_inr: T.spend,
            vendor_credits_inr: T.spend_credits,
            anonymous_activity: { impressions: T.impressions, clicks: T.clicks, landing_page_sessions: T.landing_page_sessions, registration_starts: T.registration_starts },
            nurture_email_people: T.email,
          },
          progress_vs_goal: Object.fromEntries(Object.entries(s.progress).map(([k, v]) => [k, r3(v)])),
          projection: { ...s.projection, pace_registrants_per_day: r2(s.projection.pace_registrants_per_day) },
          funnel: d.funnel.map((f) => ({ ...f, conversion_from_prev: r3(f.conversion_from_prev) })),
          headline: d.headline,
          data_quality: { duplicates_removed: s.duplicatesRemoved, excluded_non_external_admitted: T.excluded_non_external_admitted, checkin_records: T.checkin_records, manual_only_visitors: T.manual_only_visitors, visitors_with_both_manual_and_scanner_admissions: T.manual_and_scanner_visitors },
          unattributed: s.unattributed,
        },
      };
    }
    case "get_campaign_metrics": {
      const asOf = validDate(args.as_of, ctx.defaultAsOf);
      const s = buildSnapshot(raw, { asOf });
      const d = diagnose(s);
      const id = resolveCampaign(raw, args.campaign);
      const rows = id ? [campaignRow(s, d, id)] : s.campaigns.map((c) => campaignRow(s, d, c.campaign_id));
      const P = d.campaigns[0];
      return {
        summary: `${rows.length} campaign(s) as of ${asOf}`,
        result: {
          as_of: asOf,
          phase: s.phase,
          cost_metric_for_verdicts: P?.cost_metric,
          portfolio_cost: r0(P?.portfolio_cost),
          thresholds: THRESHOLDS,
          campaigns: rows,
          unattributed: s.unattributed,
        },
      };
    }
    case "query_sponsor_records": {
      const sp = ctx.sponsor;
      if (!sp) throw new Error("Sponsor dataset is not loaded.");
      const asOf = (args.as_of as string) ?? ctx.defaultAsOf;
      const cut = endOfIstDay(asOf);
      const from = args.date_from ? endOfIstDay(String(args.date_from)) - 86400000 : -Infinity;
      const to = args.date_to ? endOfIstDay(String(args.date_to)) : Infinity;
      const inRange = (t: number | null) => t !== null && t <= cut && t > from && t <= to;
      const brand = new Map(sp.brands.map((b) => [b.brand_id, b]));
      const camp = args.campaign ? fuzzyPick(String(args.campaign), sp.campaigns, (c) => [c.id, c.name, c.channel ?? ""]) : null;
      if (args.campaign && !camp) throw new Error(`No sponsor campaign matches "${args.campaign}". Campaigns: ${sp.campaigns.map((c) => c.name).join(", ")}`);
      const cname = new Map(sp.campaigns.map((c) => [c.id, c.name]));
      const like = (v: string | null | undefined, q: unknown) => !q || (v ?? "").toLowerCase().includes(String(q).toLowerCase());
      const week = (t: number) => {
        const d = new Date(t + 5.5 * 3600000);
        const day = (d.getUTCDay() + 6) % 7;
        return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - day)).toISOString().slice(0, 10);
      };
      type Row = { brand_id: string; campaign: string | null; industry: string | null; owner: string | null; t: number | null; event_type?: string; outcome?: string | null; stage?: string; status?: string; support_type?: string; proposed?: number; confirmed?: number };
      let rows: Row[] = [];
      const table = String(args.table);
      if (table === "brands") {
        const touched = camp ? new Set(sp.interactions.filter((i) => i.campaign_id === camp.id && i.occurred_at <= cut).map((i) => i.brand_id)) : null;
        rows = sp.brands.filter((b) => (b.created_at === null || b.created_at <= cut) && (!touched || touched.has(b.brand_id))).map((b) => ({ brand_id: b.brand_id, campaign: camp?.name ?? null, industry: b.industry, owner: b.owner_name, t: b.created_at }));
        if (args.date_from || args.date_to) rows = rows.filter((r) => inRange(r.t));
      } else if (table === "interactions") {
        rows = sp.interactions
          .filter((i) => inRange(i.occurred_at) && (!camp || i.campaign_id === camp.id) && like(i.event_type, args.event_type) && like(i.outcome, args.outcome))
          .map((i) => ({ brand_id: i.brand_id, campaign: i.campaign_id ? cname.get(i.campaign_id) ?? i.campaign_id : null, industry: brand.get(i.brand_id)?.industry ?? null, owner: brand.get(i.brand_id)?.owner_name ?? null, t: i.occurred_at, event_type: i.event_type, outcome: i.outcome }));
      } else if (table === "qualification") {
        const latest = new Map<string, (typeof sp.qualification)[number]>();
        for (const q of sp.qualification) if (q.effective_at <= cut && (!latest.get(q.brand_id) || latest.get(q.brand_id)!.effective_at <= q.effective_at)) latest.set(q.brand_id, q);
        rows = [...latest.values()]
          .filter((q) => (!camp || q.campaign_id === camp.id) && like(q.status, args.status))
          .map((q) => ({ brand_id: q.brand_id, campaign: q.campaign_id ? cname.get(q.campaign_id) ?? q.campaign_id : null, industry: brand.get(q.brand_id)?.industry ?? null, owner: brand.get(q.brand_id)?.owner_name ?? null, t: q.effective_at, status: q.status }));
      } else if (table === "opportunities") {
        const hist = new Map<string, (typeof sp.oppHistory)[number]>();
        for (const h of sp.oppHistory) if (h.effective_at <= cut && (!hist.get(h.opportunity_id) || hist.get(h.opportunity_id)!.effective_at <= h.effective_at)) hist.set(h.opportunity_id, h);
        rows = sp.opportunities
          .filter((o) => o.created_at <= cut && hist.has(o.opportunity_id) && (!camp || o.campaign_id === camp.id))
          .map((o) => {
            const h = hist.get(o.opportunity_id)!;
            return { brand_id: o.brand_id, campaign: o.campaign_name, industry: brand.get(o.brand_id)?.industry ?? null, owner: h.owner_name, t: o.created_at, stage: h.stage, support_type: o.support_type, proposed: h.proposed_value, confirmed: h.confirmed_value };
          })
          .filter((r) => like(r.stage, args.stage));
        if (args.date_from || args.date_to) rows = rows.filter((r) => inRange(r.t));
      } else throw new Error("table must be brands, interactions, qualification or opportunities");
      if (args.industry) rows = rows.filter((r) => like(r.industry, args.industry));
      const by = String(args.group_by ?? "none");
      const measure = String(args.measure ?? "rows");
      if ((measure === "proposed_value" || measure === "confirmed_value") && table !== "opportunities") throw new Error("Values exist only for opportunities.");
      const key = (r: Row): string => {
        switch (by) {
          case "campaign": return r.campaign ?? "(none)";
          case "industry": return r.industry ?? "(unknown)";
          case "owner": return r.owner ?? "(unassigned)";
          case "week": return r.t === null ? "(no date)" : week(r.t);
          case "month": return r.t === null ? "(no date)" : istDate(r.t).slice(0, 7);
          case "event_type": return r.event_type ?? "-";
          case "outcome": return r.outcome ?? "(none)";
          case "stage": return r.stage ?? "-";
          case "status": return r.status ?? "-";
          case "support_type": return r.support_type ?? "-";
          default: return "all";
        }
      };
      const groups = new Map<string, Row[]>();
      for (const r of rows) groups.set(key(r), [...(groups.get(key(r)) ?? []), r]);
      const val = (g: Row[]) => (measure === "distinct_brands" ? new Set(g.map((r) => r.brand_id)).size : measure === "proposed_value" ? g.reduce((a, r) => a + (r.proposed ?? 0), 0) : measure === "confirmed_value" ? g.reduce((a, r) => a + (r.confirmed ?? 0), 0) : g.length);
      const out = [...groups.entries()].map(([k, g]) => ({ group: k, value: val(g) })).sort((a, b) => (by === "week" || by === "month" ? a.group.localeCompare(b.group) : b.value - a.value));
      return { summary: `${table}: ${rows.length} rows${camp ? ` · ${camp.name}` : ""}`, result: { table, as_of: asOf, campaign: camp?.name ?? null, measure, group_by: by, total: val(rows), groups: out.slice(0, 60) } };
    }
    case "query_records": {
      const asOf = validDate(args.as_of, ctx.defaultAsOf);
      const cutoff = endOfIstDay(asOf);
      const from = args.date_from ? validDate(args.date_from, "") : null;
      const to = args.date_to ? validDate(args.date_to, "") : null;
      const camp = resolveCampaign(raw, args.campaign);
      const ptype = (args.person_type as string) ?? "external";
      const typeOf = new Map(raw.people.map((p) => [p.person_id, p.person_type ?? "unknown"]));
      const groupBy = (args.group_by as string) ?? "none";
      const measure = (args.measure as string) ?? "rows";
      const groups = new Map<string, { rows: number; people: Set<string>; sum: number }>();
      const notes: string[] = [];
      const cname = new Map(raw.campaigns.map((c) => [c.campaign_id, c.campaign_name]));
      const add = (rec: { date: string; ms?: number; person: string | null; campaign: string | null; attrs: Record<string, string | null>; value?: number }) => {
        if (from && rec.date < from) return;
        if (to && rec.date > to) return;
        if (camp && rec.campaign !== camp) return;
        let key = "all";
        if (groupBy === "campaign") key = rec.campaign ? `${rec.campaign} ${cname.get(rec.campaign) ?? ""}`.trim() : "unattributed";
        else if (groupBy === "day") key = rec.date;
        else if (groupBy === "week") key = `week of ${weekOf(rec.date)}`;
        else if (groupBy === "hour") key = rec.ms !== undefined ? `${new Date(rec.ms + 5.5 * 3600000).getUTCHours().toString().padStart(2, "0")}:00 IST` : "n/a";
        else if (groupBy !== "none") key = rec.attrs[groupBy] ?? "n/a";
        if (!groups.has(key)) groups.set(key, { rows: 0, people: new Set(), sum: 0 });
        const g = groups.get(key)!;
        g.rows++;
        if (rec.person) g.people.add(rec.person);
        g.sum += rec.value ?? 0;
      };
      const typeOk = (pid: string | null) => ptype === "any" || (!!pid && typeOf.get(pid) === ptype);
      const table = String(args.table);
      if (["spend", "impressions", "clicks", "landing_page_sessions", "registration_starts", "reported_reach"].includes(measure) && table !== "daily_marketing")
        throw new Error(`measure ${measure} only applies to daily_marketing`);
      if (table === "registrations") {
        const status = new Map<string, string>();
        for (const h of [...raw.regHistory].sort((a, b) => a.effective_at - b.effective_at)) if (h.effective_at <= cutoff) status.set(h.registration_id, h.status);
        for (const r of raw.registrations) {
          if (r.registered_at > cutoff || !typeOk(r.person_id)) continue;
          const st = status.get(r.registration_id) ?? "no_status_yet";
          if (args.status && st !== args.status) continue;
          add({ date: istDate(r.registered_at), ms: r.registered_at, person: r.person_id, campaign: r.campaign_id, attrs: { status: st, person_type: typeOf.get(r.person_id ?? "") ?? null } });
        }
        notes.push("Date filters apply to registered_at; status is the latest version on/before as_of.");
      } else if (table === "checkins") {
        const regCamp = new Map(raw.registrations.map((r) => [r.registration_id, r.campaign_id]));
        for (const c of raw.checkins) {
          if (c.occurred_at > cutoff || !typeOk(c.person_id)) continue;
          if (args.result && c.result !== args.result) continue;
          if (args.verification && c.verification !== args.verification) continue;
          if (args.source && c.source !== args.source) continue;
          add({ date: istDate(c.occurred_at), ms: c.occurred_at, person: c.person_id, campaign: (c.registration_id && regCamp.get(c.registration_id)) || c.campaign_id, attrs: { result: c.result, source: c.source, person_type: typeOf.get(c.person_id ?? "") ?? null } });
        }
        if (!args.result || !args.verification) notes.push("Unfiltered check-ins include denied/pending/unverified records; only admitted+verified establish attendance.");
      } else if (table === "interactions") {
        for (const i of raw.interactions) {
          if (i.occurred_at > cutoff || !typeOk(i.person_id)) continue;
          if (args.event_type && i.event_type !== args.event_type) continue;
          add({ date: istDate(i.occurred_at), ms: i.occurred_at, person: i.person_id, campaign: i.campaign_id, attrs: { event_type: i.event_type, person_type: typeOf.get(i.person_id ?? "") ?? null } });
        }
      } else if (table === "people") {
        for (const p of raw.people) {
          if (p.first_seen_at === null || p.first_seen_at > cutoff) continue;
          if (ptype !== "any" && p.person_type !== ptype) continue;
          if (args.first_touch_source && p.first_touch_source !== args.first_touch_source) continue;
          add({ date: istDate(p.first_seen_at), ms: p.first_seen_at, person: p.person_id, campaign: p.first_campaign_id, attrs: { person_type: p.person_type, first_touch_source: p.first_touch_source } });
        }
        notes.push("People are grouped by first_campaign_id (fixed first source) and dated by first_seen_at.");
      } else if (table === "daily_marketing") {
        for (const d of raw.daily) {
          if (d.activity_date > asOf) continue;
          const v = measure === "spend" ? d.marketing_spend_inr : measure === "rows" || measure === "distinct_people" ? 0 : Number((d as unknown as Record<string, number>)[measure] ?? 0);
          add({ date: d.activity_date, person: null, campaign: d.campaign_id, attrs: { platform: d.platform }, value: v });
        }
        if (measure === "distinct_people") throw new Error("daily_marketing has anonymous counts only: there are no people in it.");
        notes.push("Daily marketing values are anonymous event counts, not people; spend is net of vendor credits.");
      } else throw new Error(`Unknown table ${table}`);
      const out = [...groups.entries()]
        .map(([k, g]) => ({ key: k, value: measure === "distinct_people" ? g.people.size : measure === "rows" ? g.rows : Math.round(g.sum) }))
        .sort((a, b) => a.key.localeCompare(b.key));
      const total =
        measure === "distinct_people" ? new Set([...groups.values()].flatMap((g) => [...g.people])).size : out.reduce((a, x) => a + x.value, 0);
      return {
        summary: `${table} ${measure}${groupBy !== "none" ? ` by ${groupBy}` : ""}: total ${total}`,
        result: { as_of: asOf, table, filters: { ...args, person_type: ptype }, measure, group_by: groupBy, groups: out.slice(0, 120), total, truncated: out.length > 120, notes },
      };
    }
    case "compare_periods": {
      const [af, at, bf, bt] = ["a_from", "a_to", "b_from", "b_to"].map((k) => validDate(args[k], ""));
      const ext = new Set(raw.people.filter((p) => p.person_type === "external").map((p) => p.person_id));
      const win = (f: string, t: string) => {
        const m = new Map<string, { spend: number; clicks: number; identified: number; registrants: number }>();
        const g = (id: string) => {
          if (!m.has(id)) m.set(id, { spend: 0, clicks: 0, identified: 0, registrants: 0 });
          return m.get(id)!;
        };
        for (const d of raw.daily) if (d.campaign_id && d.activity_date >= f && d.activity_date <= t) {
          g(d.campaign_id).spend += d.marketing_spend_inr;
          g(d.campaign_id).clicks += d.clicks;
        }
        for (const p of raw.people) if (p.person_type === "external" && p.first_campaign_id && p.first_seen_at !== null) {
          const dd = istDate(p.first_seen_at);
          if (dd >= f && dd <= t) g(p.first_campaign_id).identified++;
        }
        for (const r of raw.registrations) if (r.campaign_id && r.person_id && ext.has(r.person_id)) {
          const dd = istDate(r.registered_at);
          if (dd >= f && dd <= t) g(r.campaign_id).registrants++;
        }
        return m;
      };
      const A = win(af, at);
      const B = win(bf, bt);
      const rows = raw.campaigns.map((c) => {
        const a = A.get(c.campaign_id) ?? { spend: 0, clicks: 0, identified: 0, registrants: 0 };
        const b = B.get(c.campaign_id) ?? { spend: 0, clicks: 0, identified: 0, registrants: 0 };
        return {
          campaign: `${c.campaign_id} ${c.campaign_name}`,
          a,
          b,
          change_registrants: b.registrants - a.registrants,
          cost_per_registrant_a: a.registrants ? Math.round(a.spend / a.registrants) : null,
          cost_per_registrant_b: b.registrants ? Math.round(b.spend / b.registrants) : null,
        };
      });
      const sum = (M: typeof A) => [...M.values()].reduce((x, v) => ({ spend: x.spend + v.spend, clicks: x.clicks + v.clicks, identified: x.identified + v.identified, registrants: x.registrants + v.registrants }), { spend: 0, clicks: 0, identified: 0, registrants: 0 });
      return { summary: `compared ${af}..${at} vs ${bf}..${bt}`, result: { window_a: [af, at], window_b: [bf, bt], totals: { a: sum(A), b: sum(B) }, by_campaign: rows, note: "Windows are inclusive IST dates. Registrants are external only." } };
    }
    case "simulate_budget_shift": {
      const asOf = validDate(args.as_of, ctx.defaultAsOf);
      const s = buildSnapshot(raw, { asOf });
      const from = resolveCampaign(raw, args.from_campaign)!;
      const to = resolveCampaign(raw, args.to_campaign)!;
      const res = simulateReallocation(s, from, to, Number(args.amount_inr), args.diminishing_returns === undefined ? undefined : Number(args.diminishing_returns));
      return {
        summary: `move ₹${res.amount} ${res.from}→${res.to}: net ${Math.round(res.net_change)} ${res.unit}`,
        result: { as_of: asOf, ...res, attendees_lost_from: r0(res.attendees_lost_from), attendees_gained_to: r0(res.attendees_gained_to), net_change: r0(res.net_change), from_cost: r0(res.from_cost), to_cost_avg: r0(res.to_cost_avg), to_cost_marginal: r0(res.to_cost_marginal) },
      };
    }
    case "get_targets":
      return {
        summary: `${raw.targets.length} target versions`,
        result: { targets: raw.targets.map((t) => ({ ...t, effective_at: new Date(t.effective_at + 5.5 * 3600000).toISOString().replace("Z", "+05:30").slice(0, 16) + " IST" })) },
      };
    case "list_tasks": {
      let t = ctx.tasks;
      if (args.status === "open") t = t.filter((x) => x.status !== "done");
      else if (args.status) t = t.filter((x) => x.status === args.status);
      if (args.owner_id) t = t.filter((x) => x.owner_id === args.owner_id);
      if (args.campaign_id) t = t.filter((x) => x.campaign_id === args.campaign_id);
      const overdue = t.filter((x) => x.status !== "done" && x.due_date && String(x.due_date) < ctx.today).length;
      return { summary: `${t.length} tasks`, result: { today: ctx.today, count: t.length, overdue, tasks: t.slice(0, 60) } };
    }
    case "get_bets": {
      const asOf = (args.as_of as string) ?? ctx.defaultAsOf;
      const views = evaluateBets(buildSnapshot(ctx.raw, { asOf }), buildSnapshot(ctx.raw, { asOf: EARLY_DATE }), buildSnapshot(ctx.raw, { asOf: FINAL_DATE }), ctx.plan);
      return {
        summary: `5 bets as of ${asOf}`,
        result: {
          as_of: asOf,
          framework: "ICE: impact × confidence × ease, each scored 1-10. Contribution = expected incremental unique verified visitors in the base case.",
          bets: views.map((b) => ({
            rank: b.rank, name: b.name, owner: b.owner, owner_id: b.ownerId, ice: { ...b.ice, score: b.score }, budget_inr: b.budget, budget_note: b.budgetNote,
            contribution_visitors: b.contribution.visitors, contribution_basis: b.contribution.basis, concept: b.concept, why: b.why, timeline: b.timeline, test: b.test, kpis: b.kpis, risks: b.risks, depends_on: b.dependsOn,
            linked_campaign_ids: b.campaignIds, leading_indicator: b.indicator, playbook: b.actions,
            live: { verdict: b.now.verdict, reading: b.now.display, baseline: b.now.baseline, evidence: b.now.evidence, next_action: b.now.verdict === "too-early" ? "Wait for more data" : b.actions[b.now.verdict] },
            backtest_2025: { early_date: EARLY_DATE, early: `${b.backtest.early.verdict} ${b.backtest.early.display}`, final: `${b.backtest.final.verdict} ${b.backtest.final.display}`, signal_held: b.backtest.held },
          })),
          not_funded: AVOID,
          caveat: "Linked campaigns are 2025 proxies for the 2027 bets. The headliner bet has no 2025 equivalent: its reading is the portfolio's weekly registration momentum.",
        },
      };
    }
    case "get_plan_2027": {
      const plan = ctx.plan ?? { base: BASE, stretch: STRETCH };
      const which = (args.scenario as string) ?? "both";
      const pick = which === "both" ? ["base", "stretch"] : [which];
      const out = Object.fromEntries(
        pick.map((k) => {
          const sc = plan[k as "base" | "stretch"];
          const r = runPlan(sc);
          return [
            k,
            {
              unique_verified_external_visitors: r0(r.uniqueVisitors),
              visits_per_day: r0(r.visitsPerDay),
              segments: sc.segments.map((g, i) => ({ name: g.name, addressable: g.addressable, reach: g.reach, register: g.register, confirm: g.confirm, show: g.show, registered: r0(r.segments[i].registered), visitors: r0(r.segments[i].attendees), basis: g.basis, addressable_basis: g.addressableBasis })),
              walk_ins_included_in_total: r0(r.walkIns),
              night_concert_crowd: r0(r.nightCrowd),
              gymkhana_safe_capacity: sc.gymkhanaSafeCapacity,
              main_gate_lanes_needed_day_peak: r.lanesNeeded,
              gymkhana_general_entry_points_needed: r.gymkhanaLanesNeeded,
              gymkhana_general_entry_points_open: r.gymkhanaLanesPlanned,
              gymkhana_entry_note: "10 entry points normally (8 general + VIP + VVIP), extendable to 14 (12 general + VIP + VVIP); ~12 entries/min per point; gates open 2h before the show",
              entry_points: sc.gymkhanaEntryPoints,
              programme: sc.programme,
              costs: sc.costs,
              revenue_lines: sc.revenue,
              marketing: { budget: sc.marketingBudget, channels: sc.channels, attributable_attendees: r0(r.marketing.attributableAttendees), organic_share_required: r3(r.marketing.organicShare) },
              revenue_inr: r.revenue,
              cost_inr: r.cost,
              profit_inr: r.profit,
              warnings: r.warnings,
            },
          ];
        }),
      );
      return { summary: `2027 plan (${which})`, result: { fest: "CampusFest 2027, IIT Bombay, 2 days, April 2027", unit: "unique verified external visitors", saved_by_team: !!ctx.plan, ...out, why_mumbai: WHY_MUMBAI, base_sensitivity_each_input_10pct_worse: sensitivity(plan.base) } };
    }
    case "get_cupa_info": {
      const q = String(args.search ?? "").toLowerCase().trim();
      const words = q.split(/\s+/).filter((w) => w.length > 2);
      const faq = words.length ? FAQ.filter((f) => words.some((w) => `${f.q} ${f.a}`.toLowerCase().includes(w))) : FAQ;
      const escalations = ctx.tasks.filter((t) => t.source === "visitor_bot").map((t) => ({ id: t.id, question: t.title, status: t.status, due_date: t.due_date }));
      return {
        summary: `Cupa profile, ${faq.length} FAQ entries, ${escalations.length} escalated visitor questions`,
        result: { cupa: CUPA_PROFILE, faq: faq.length ? faq : FAQ, faq_filtered_by: q || null, escalated_visitor_questions: escalations, note: "FAQ policies are CampusFest 2027 planning assumptions. Internal entry arrangements (VVIP) are staff-only and must never be shared with visitors." },
      };
    }
    case "get_sponsor_overview": {
      if (!ctx.sponsor) throw new Error("Sponsor data not loaded");
      const asOf = validDate(args.as_of, ctx.defaultAsOf);
      const sp = buildSponsorSnapshot(ctx.sponsor, asOf);
      return {
        summary: `sponsors as of ${asOf}: ${sp.totals.confirmed} confirmed, ₹${sp.totals.confirmed_value} value`,
        result: {
          as_of: asOf, phase: sp.phase, days_to_event: sp.daysToEvent,
          active_target: sp.target ? { ...sp.target, effective_at: istDate(sp.target.effective_at) } : null,
          progress: { qualified_vs_goal: r3(sp.progress.qualified_vs_goal), confirmed_vs_goal: r3(sp.progress.confirmed_vs_goal) },
          brand_funnel: sp.funnel, qualification_status: sp.qualification, opportunity_stages: sp.stages, totals: sp.totals,
          projection: sp.projection, stage_win_probabilities_assumed: STAGE_WIN_PROB, cash_assumption: CASH_ASSUMPTION,
          owners: sp.owners, activations: sp.activations.map((a) => ({ brand: a.brand_name, attendee_campaign: a.attendee_campaign_name, linked: istDate(a.linked_at), note: a.note })),
          duplicates_removed: sp.duplicatesRemoved,
        },
      };
    }
    case "get_sponsor_campaigns": {
      if (!ctx.sponsor) throw new Error("Sponsor data not loaded");
      const asOf = validDate(args.as_of, ctx.defaultAsOf);
      const sp = buildSponsorSnapshot(ctx.sponsor, asOf);
      const v = new Map(diagnoseSponsor(sp).map((d) => [d.id, d]));
      const q = args.campaign ? String(args.campaign) : null;
      const pick = q ? fuzzyPick(q, sp.campaigns, (c) => [c.id, c.name, c.channel ?? ""]) : null;
      const rows = sp.campaigns
        .filter((c) => !q || c.id === pick?.id)
        .map((c) => ({ ...c, reply_rate: r3(c.reply_rate), meeting_rate: r3(c.meeting_rate), win_rate: r3(c.win_rate), value_per_attempt: r0(c.value_per_attempt), value_per_brand: r0(c.value_per_brand), verdict: v.get(c.id)?.verdict, index_vs_portfolio: r2(v.get(c.id)?.index), evidence: v.get(c.id)?.evidence, suggested_action: v.get(c.id)?.suggested_action }));
      if (q && !rows.length) throw new Error(`No sponsor campaign matches "${args.campaign}". Known: ${sp.campaigns.map((c) => `${c.id} ${c.name}`).join(", ")}`);
      return { summary: `${rows.length} sponsor campaign(s) as of ${asOf}`, result: { as_of: asOf, campaigns: rows, note: "Brands touched, attempts, qualified brands and partnerships are different populations." } };
    }
    case "list_opportunities": {
      if (!ctx.sponsor) throw new Error("Sponsor data not loaded");
      const asOf = validDate(args.as_of, ctx.defaultAsOf);
      const sp = buildSponsorSnapshot(ctx.sponsor, asOf);
      let o = sp.opportunities;
      const OPEN = ["prospecting", "contacted", "proposal_sent", "negotiating"];
      if (args.stage === "open") o = o.filter((x) => OPEN.includes(x.stage));
      else if (args.stage) o = o.filter((x) => x.stage === args.stage);
      if (args.campaign) {
        const pick = fuzzyPick(String(args.campaign), [...new Set(o.map((x) => x.campaign ?? ""))], (c) => [c]);
        o = o.filter((x) => x.campaign === pick);
      }
      if (args.owner_id) o = o.filter((x) => x.owner_id === args.owner_id);
      if (args.brand) {
        const pick = fuzzyPick(String(args.brand), [...new Set(o.map((x) => x.brand_name))], (b) => [b]);
        o = o.filter((x) => x.brand_name === pick);
      }
      const total = o.reduce((a, x) => a + (x.stage === "partner_confirmed" ? x.confirmed_value : x.proposed_value), 0);
      return { summary: `${o.length} opportunities, ₹${total}`, result: { as_of: asOf, count: o.length, total_value_inr: total, opportunities: o.slice(0, 60) } };
    }
    case "propose_opportunity_update": {
      if (!ctx.sponsor) throw new Error("Sponsor data not loaded");
      const opp = ctx.sponsor.opportunities.find((x) => x.opportunity_id === String(args.opportunity_id)) ?? fuzzyPick(String(args.opportunity_id), ctx.sponsor.opportunities, (x) => [x.brand_name, x.name]);
      if (!opp) throw new Error(`Unknown opportunity ${args.opportunity_id}`);
      const eff = args.effective_at && String(args.effective_at).length >= 16 ? String(args.effective_at) : `${ctx.defaultAsOf}T18:00:00+05:30`;
      const payload: Record<string, unknown> = { opportunity_id: opp.opportunity_id, stage: args.stage, effective_at: eff };
      for (const k of ["proposed_value_inr", "confirmed_value_inr", "owner_id"]) if (args[k] !== undefined) payload[k] = args[k];
      const p: Proposal = { id: `p${ctx.proposals.length + 1}-${Date.now().toString(36)}`, kind: "update_opportunity", summary: `${opp.brand_name} (${opp.opportunity_id}) → ${args.stage}${args.confirmed_value_inr ? ` at ₹${args.confirmed_value_inr}` : ""}, effective ${eff.slice(0, 16)}: ${args.reason}`, payload };
      ctx.proposals.push(p);
      return { summary: `drafted opportunity update for ${opp.brand_name} (awaiting confirmation)`, result: { status: "draft_shown_to_user_for_confirmation", proposal_id: p.id } };
    }
    case "get_definitions":
      return {
        summary: "definitions & data limits",
        result: {
          metric_definitions: METRIC_DEFINITIONS,
          sponsor_definitions: SPONSOR_DEFINITIONS,
          thresholds: THRESHOLDS,
          campaigns: raw.campaigns.map((c) => ({ id: c.campaign_id, name: c.campaign_name, channel: c.channel, owner: c.owner_name, owner_id: c.owner_id, status: c.status })),
          team: raw.team,
          fields_available: {
            people: ["person_type", "first_seen_at", "first_touch_source", "first_campaign"],
            registrations: ["registered_at", "campaign", "status history (interested/confirmed/cancelled/waitlisted)"],
            checkins: ["occurred_at", "result", "verification", "source (scanner/manual)"],
            interactions: ["event_type", "occurred_at", "campaign"],
            daily_marketing: ["impressions", "clicks", "reported_reach", "landing_page_sessions", "registration_starts", "net spend", "platform"],
          },
          cannot_answer: [
            "Attendee college, city, age, gender, course or year: not in the data.",
            "Ticket/pass revenue, pass types and accommodation in 2025: not in the data (2027 plan values are assumptions).",
            "Sponsorship cash actually received: the sponsor source has no bank data; only payments recorded in the Growth Center count as cash collected.",
            "Why a brand declined or went dormant beyond the recorded reason text.",
            "Causal/incremental impact of a campaign: attribution is a recorded source only.",
            "Unique reach across days/campaigns: platform reach is daily and anonymous.",
            "Why someone did not attend: no survey/reason field.",
            "Anything about events/fests other than this dataset and the saved 2027 plan.",
          ],
        },
      };
    case "calculate": {
      const v = calculate(String(args.expression ?? ""));
      return { summary: `${args.expression} = ${v}`, result: { expression: args.expression, value: v } };
    }
    case "propose_task": {
      const camp = args.campaign_id ? resolveCampaign(raw, args.campaign_id) : null;
      const p: Proposal = {
        id: `p${ctx.proposals.length + 1}-${Date.now().toString(36)}`,
        kind: "create_task",
        summary: `${args.title}${camp ? ` · ${camp}` : ""}${args.owner_id ? ` · owner ${args.owner_id}` : ""}${args.due_date ? ` · due ${args.due_date}` : ""}`,
        payload: {
          title: String(args.title).slice(0, 200),
          description: args.description ? String(args.description) : null,
          campaign_id: camp,
          owner_id: args.owner_id ?? null,
          due_date: args.due_date && /^\d{4}-\d{2}-\d{2}$/.test(String(args.due_date)) ? args.due_date : null,
          priority: ["low", "medium", "high"].includes(String(args.priority)) ? args.priority : "medium",
          evidence: String(args.evidence ?? ""),
          status: "todo",
        },
      };
      ctx.proposals.push(p);
      return { summary: `drafted task "${args.title}" (awaiting user confirmation)`, result: { status: "draft_shown_to_user_for_confirmation", proposal_id: p.id } };
    }
    case "propose_campaign_change": {
      const id = resolveCampaign(raw, args.campaign_id)!;
      const patch: Record<string, unknown> = { campaign_id: id };
      for (const k of ["status", "budget_inr", "owner_id", "notes"]) if (args[k] !== undefined) patch[k] = args[k];
      const p: Proposal = {
        id: `p${ctx.proposals.length + 1}-${Date.now().toString(36)}`,
        kind: "update_campaign",
        summary: `${id}: ${Object.entries(patch).filter(([k]) => k !== "campaign_id").map(([k, v]) => `${k} → ${v}`).join(", ")}: ${args.reason}`,
        payload: patch,
      };
      ctx.proposals.push(p);
      return { summary: `drafted change to ${id} (awaiting user confirmation)`, result: { status: "draft_shown_to_user_for_confirmation", proposal_id: p.id } };
    }
    default:
      throw new Error(`Unknown tool ${name}`);
  }
}
