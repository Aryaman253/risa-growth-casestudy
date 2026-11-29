import { endOfIstDay, istDate, toMs } from "../engine/normalize";

type Row = Record<string, unknown>;
const s = (v: unknown) => (v === null || v === undefined || v === "" ? null : String(v));
const n = (v: unknown) => (v === null || v === undefined || v === "" ? 0 : Number(v));

// ---------------- types ----------------
export interface SpBrand { brand_id: string; brand_name: string; industry: string | null; owner_id: string | null; owner_name: string | null; created_at: number | null }
export interface SpCampaign { id: string; name: string; channel: string | null; objective: string | null; audience: string | null; owner_id: string | null; owner_name: string | null; status: string }
export interface SpInteraction { interaction_id: string; attempt_id: string | null; origin: string | null; brand_id: string; contact_id: string | null; campaign_id: string | null; event_type: string; outcome: string | null; occurred_at: number }
export interface SpQual { history_id: string; brand_id: string; status: string; reason: string | null; campaign_id: string | null; effective_at: number }
export interface SpOpp { opportunity_id: string; name: string; brand_id: string; brand_name: string; support_type: string; campaign_id: string | null; campaign_name: string | null; created_at: number }
export interface SpOppHist { history_id: string; opportunity_id: string; stage: string; proposed_value: number; confirmed_value: number; owner_id: string | null; owner_name: string | null; effective_at: number }
export interface SpTarget { effective_at: number; qualified_brands_goal: number | null; confirmed_partnerships_goal: number | null; target_version: string | null }
export interface SpActivation { activation_id: string; brand_name: string; opportunity_id: string; attendee_campaign_id: string | null; attendee_campaign_name: string | null; linked_at: number; note: string | null }
export interface SpPayment { id?: number; opportunity_id: string; amount_inr: number; received_on: string; method: string | null; note: string | null }

export interface SponsorRaw {
  event: { starts_at: number; history_start: string; history_end: string };
  targets: SpTarget[];
  brands: SpBrand[];
  contacts: number;
  campaigns: SpCampaign[];
  interactions: SpInteraction[];
  qualification: SpQual[];
  opportunities: SpOpp[];
  oppHistory: SpOppHist[];
  activations: SpActivation[];
  payments: SpPayment[];
  duplicatesRemoved: Record<string, number>;
}

function dedupe<T>(rows: T[], key: (r: T) => string, label: string, out: Record<string, number>) {
  const seen = new Set<string>();
  const res: T[] = [];
  for (const r of rows) {
    const k = key(r);
    if (seen.has(k)) continue;
    seen.add(k);
    res.push(r);
  }
  out[label] = rows.length - res.length;
  return res;
}

export interface SponsorTables {
  event: Row[]; targets: Row[]; brands: Row[]; contacts: Row[]; campaigns: Row[]; interactions: Row[];
  qualification: Row[]; opportunities: Row[]; opportunity_history: Row[]; activations: Row[]; payments?: Row[];
}

export function normalizeSponsor(t: SponsorTables): SponsorRaw {
  const dup: Record<string, number> = {};
  const e = t.event[0] ?? {};
  const campaigns: SpCampaign[] = t.campaigns.map((r) => ({
    id: String(r.sponsor_campaign_id), name: String(r.campaign_name), channel: s(r.channel), objective: s(r.objective), audience: s(r.audience),
    owner_id: s(r.owner_id), owner_name: s(r.owner_name), status: String(r.status ?? "active"),
  }));
  const cname = new Map(campaigns.map((c) => [c.id, c.name]));
  return {
    event: {
      starts_at: toMs(e.event_starts_at) ?? Date.parse("2025-04-12T10:00:00+05:30"),
      history_start: String(e.history_start ?? "2025-01-15").slice(0, 10),
      history_end: String(e.history_end ?? "2025-04-20").slice(0, 10),
    },
    targets: t.targets
      .map((r) => ({ effective_at: toMs(r.effective_at) ?? 0, qualified_brands_goal: r.qualified_brands_goal == null ? null : n(r.qualified_brands_goal), confirmed_partnerships_goal: r.confirmed_partnerships_goal == null ? null : n(r.confirmed_partnerships_goal), target_version: s(r.target_version) }))
      .sort((a, b) => a.effective_at - b.effective_at),
    brands: t.brands.map((r) => ({ brand_id: String(r.brand_id), brand_name: String(r.brand_name), industry: s(r.industry), owner_id: s(r.owner_id), owner_name: s(r.owner_name), created_at: toMs(r.created_at) })),
    contacts: t.contacts.length,
    campaigns,
    interactions: dedupe(
      t.interactions.map((r) => ({
        interaction_id: String(r.interaction_id), attempt_id: s(r.attempt_id), origin: s(r.origin_interaction_id), brand_id: String(r.brand_id), contact_id: s(r.contact_id),
        campaign_id: s(r.sponsor_campaign_id), event_type: String(r.event_type), outcome: s(r.outcome), occurred_at: toMs(r.occurred_at) ?? 0,
      })),
      (r) => r.interaction_id, "interactions", dup,
    ),
    qualification: dedupe(
      t.qualification.map((r) => ({ history_id: String(r.history_id), brand_id: String(r.brand_id), status: String(r.qualification_status), reason: s(r.reason), campaign_id: s(r.sponsor_campaign_id), effective_at: toMs(r.effective_at) ?? 0 })),
      (r) => r.history_id, "qualification", dup,
    ),
    opportunities: t.opportunities.map((r) => ({
      opportunity_id: String(r.opportunity_id), name: String(r.opportunity_name), brand_id: String(r.brand_id), brand_name: String(r.brand_name), support_type: String(r.support_type ?? "cash"),
      campaign_id: s(r.sponsor_campaign_id), campaign_name: s(r.originating_campaign_name) ?? cname.get(String(r.sponsor_campaign_id)) ?? null, created_at: toMs(r.created_at) ?? 0,
    })),
    oppHistory: dedupe(
      t.opportunity_history.map((r) => ({
        history_id: String(r.history_id), opportunity_id: String(r.opportunity_id), stage: String(r.stage), proposed_value: n(r.proposed_value_inr), confirmed_value: n(r.confirmed_value_inr),
        owner_id: s(r.owner_id), owner_name: s(r.owner_name), effective_at: toMs(r.effective_at) ?? 0,
      })),
      (r) => r.history_id, "opportunity_history", dup,
    ),
    activations: t.activations.map((r) => ({ activation_id: String(r.activation_id), brand_name: String(r.brand_name), opportunity_id: String(r.opportunity_id), attendee_campaign_id: s(r.attendee_campaign_id), attendee_campaign_name: s(r.attendee_campaign_name), linked_at: toMs(r.linked_at) ?? 0, note: s(r.activation_note) })),
    payments: (t.payments ?? []).map((r) => ({ id: r.id === undefined ? undefined : Number(r.id), opportunity_id: String(r.opportunity_id), amount_inr: n(r.amount_inr), received_on: String(r.received_on instanceof Date ? r.received_on.toISOString() : r.received_on).slice(0, 10), method: s(r.method), note: s(r.note) })),
    duplicatesRemoved: dup,
  };
}

// ---------------- snapshot ----------------
export const OPEN_STAGES = ["prospecting", "contacted", "proposal_sent", "negotiating"] as const;
export const STAGE_ORDER = ["prospecting", "contacted", "proposal_sent", "negotiating", "partner_confirmed", "lost", "withdrawn"];
/** Assumed probability that an open opportunity at this stage is confirmed (planning assumption, not observed). */
export const STAGE_WIN_PROB: Record<string, number> = { prospecting: 0.1, contacted: 0.2, proposal_sent: 0.4, negotiating: 0.65 };
export const CASH_ASSUMPTION = "Expected cash by the fest: confirmed cash deals pay 50% within 14 days of confirmation and the balance by 7 days before the fest; in-kind value is never cash. The source has no bank/receipt data, so this is a planning assumption until payments are recorded.";

export const SPONSOR_DEFINITIONS: Record<string, string> = {
  brands_targeted: "Brands whose record exists on/before the cutoff.",
  brands_contacted: "Distinct brands with a root touch (outreach_sent, introduction_received or web_inbound) on/before the cutoff. Repeated outreach is not a new brand.",
  brands_responded: "Distinct brands with a 'replied' event or a web_inbound submission.",
  positive_brands: "Distinct brands with a positive reply or an inbound interest submission. A positive reply alone is not qualification.",
  qualified_brands: "Brands whose latest qualification version on/before the cutoff is 'qualified' (full-state history, never summed).",
  opportunity_stage: "Each opportunity's latest opportunity_history version on/before the cutoff.",
  confirmed_partnerships: "Opportunities whose as-of stage is partner_confirmed (a brand can have more than one).",
  confirmed_value: "Sum of confirmed_value_inr on confirmed opportunities — a reported amount, NOT cash received. Split by support_type (cash vs in_kind).",
  open_pipeline: "Proposed value of opportunities in prospecting / contacted / proposal_sent / negotiating.",
  weighted_pipeline: "Open pipeline × assumed stage win probabilities (prospecting 10%, contacted 20%, proposal 40%, negotiating 65%).",
  cash_collected: "Payments recorded in the Growth Center (sp_payments) on/before the cutoff. The source dataset has no receipts.",
  attribution: "Opportunities use originating_campaign (fixed at creation); qualification uses its source campaign. Campaign association is observational.",
};

export interface SpCampaignMetrics {
  id: string; name: string; channel: string | null; owner_name: string | null; status: string;
  attempts: number; brands_touched: number; replies: number; positive: number; meetings_held: number; opt_outs: number;
  qualified: number; opportunities: number; confirmed: number; lost: number; confirmed_value: number; confirmed_cash: number; confirmed_in_kind: number;
  open_pipeline: number; weighted_pipeline: number;
  reply_rate: number | null; meeting_rate: number | null; win_rate: number | null; value_per_attempt: number | null; value_per_brand: number | null;
}

export interface OppView {
  opportunity_id: string; name: string; brand_name: string; support_type: string; campaign: string | null; owner_name: string | null; owner_id: string | null;
  stage: string; proposed_value: number; confirmed_value: number; stage_since: string | null; days_in_stage: number | null; cash_collected: number; activation: string | null;
}

export interface SponsorSnapshot {
  asOf: string;
  phase: "pre-event" | "post-event";
  daysToEvent: number;
  target: SpTarget | null;
  funnel: { stage: string; count: number }[];
  qualification: Record<string, number>;
  stages: Record<string, { count: number; proposed: number; confirmed: number }>;
  totals: {
    brands_targeted: number; brands_contacted: number; brands_responded: number; positive_brands: number; meeting_brands: number; qualified_brands: number;
    attempts: number; replies: number; opt_outs: number; contacts: number;
    opportunities: number; confirmed: number; confirmed_value: number; confirmed_cash: number; confirmed_in_kind: number;
    open_pipeline: number; weighted_pipeline: number; lost: number; withdrawn: number; win_rate: number | null; avg_confirmed_deal: number | null;
    cash_collected: number; cash_outstanding: number; expected_cash_by_event: number; median_days_to_confirm: number | null;
  };
  progress: { qualified_vs_goal: number | null; confirmed_vs_goal: number | null };
  projection: { projected_confirmed: number; projected_value: number; method: string; assumptions: string[] };
  campaigns: SpCampaignMetrics[];
  owners: { owner_id: string; owner_name: string; brands: number; open_opps: number; confirmed: number; confirmed_value: number }[];
  opportunities: OppView[];
  weekly: { week: string; attempts: number; replies: number; meetings: number; confirmed: number; confirmed_value: number }[];
  activations: SpActivation[];
  duplicatesRemoved: Record<string, number>;
}

const DAY = 86400000;
const ratio = (a: number, b: number) => (b > 0 ? a / b : null);
function weekOf(d: string) {
  const t = new Date(`${d}T00:00:00Z`);
  return new Date(t.getTime() - ((t.getUTCDay() + 6) % 7) * DAY).toISOString().slice(0, 10);
}

export function buildSponsorSnapshot(raw: SponsorRaw, asOf: string): SponsorSnapshot {
  const cutoff = endOfIstDay(asOf);
  const ev = raw.event;
  const target = raw.targets.filter((t) => t.effective_at <= cutoff).at(-1) ?? null;

  const cm = new Map<string, SpCampaignMetrics>();
  const getCm = (id: string) => {
    let m = cm.get(id);
    if (!m) {
      const c = raw.campaigns.find((x) => x.id === id);
      m = {
        id, name: c?.name ?? id, channel: c?.channel ?? null, owner_name: c?.owner_name ?? null, status: c?.status ?? "active",
        attempts: 0, brands_touched: 0, replies: 0, positive: 0, meetings_held: 0, opt_outs: 0, qualified: 0, opportunities: 0, confirmed: 0, lost: 0,
        confirmed_value: 0, confirmed_cash: 0, confirmed_in_kind: 0, open_pipeline: 0, weighted_pipeline: 0,
        reply_rate: null, meeting_rate: null, win_rate: null, value_per_attempt: null, value_per_brand: null,
      };
      cm.set(id, m);
    }
    return m;
  };
  for (const c of raw.campaigns) getCm(c.id);

  // --- interactions ---
  const ROOT = new Set(["outreach_sent", "introduction_received", "web_inbound"]);
  const contacted = new Set<string>(), responded = new Set<string>(), positive = new Set<string>(), met = new Set<string>();
  const touchedBy = new Map<string, Set<string>>();
  const positiveBy = new Map<string, Set<string>>();
  const weekly = new Map<string, { week: string; attempts: number; replies: number; meetings: number; confirmed: number; confirmed_value: number }>();
  const wk = (d: string) => {
    const w = weekOf(d);
    if (!weekly.has(w)) weekly.set(w, { week: w, attempts: 0, replies: 0, meetings: 0, confirmed: 0, confirmed_value: 0 });
    return weekly.get(w)!;
  };
  let attempts = 0, replies = 0, optOuts = 0;
  for (const i of raw.interactions) {
    if (i.occurred_at > cutoff) continue;
    const cid = i.campaign_id ?? "unknown";
    const m = getCm(cid);
    const d = istDate(i.occurred_at);
    if (!touchedBy.has(cid)) touchedBy.set(cid, new Set());
    touchedBy.get(cid)!.add(i.brand_id);
    if (ROOT.has(i.event_type)) {
      attempts++;
      m.attempts++;
      contacted.add(i.brand_id);
      wk(d).attempts++;
    }
    const isPositive = (i.event_type === "replied" && i.outcome === "positive") || (i.event_type === "web_inbound" && i.outcome === "interest_submitted");
    if (i.event_type === "replied" || i.event_type === "web_inbound") responded.add(i.brand_id);
    if (i.event_type === "replied") {
      replies++;
      m.replies++;
      wk(d).replies++;
    }
    if (isPositive) {
      positive.add(i.brand_id);
      if (!positiveBy.has(cid)) positiveBy.set(cid, new Set());
      positiveBy.get(cid)!.add(i.brand_id);
    }
    if (i.event_type === "meeting_held") {
      met.add(i.brand_id);
      m.meetings_held++;
      wk(d).meetings++;
    }
    if (i.event_type === "opt_out") {
      optOuts++;
      m.opt_outs++;
    }
  }
  for (const [cid, set] of touchedBy) getCm(cid).brands_touched = set.size;
  for (const [cid, set] of positiveBy) getCm(cid).positive = set.size;

  // --- qualification (latest version per brand) ---
  const qual = new Map<string, SpQual>();
  for (const q of [...raw.qualification].sort((a, b) => a.effective_at - b.effective_at || a.history_id.localeCompare(b.history_id))) if (q.effective_at <= cutoff) qual.set(q.brand_id, q);
  const qualCounts: Record<string, number> = {};
  for (const q of qual.values()) {
    qualCounts[q.status] = (qualCounts[q.status] ?? 0) + 1;
    if (q.status === "qualified" && q.campaign_id) getCm(q.campaign_id).qualified++;
  }
  const brandsTargeted = raw.brands.filter((b) => b.created_at !== null && b.created_at <= cutoff).length;

  // --- opportunities ---
  const hist = [...raw.oppHistory].sort((a, b) => a.effective_at - b.effective_at || a.history_id.localeCompare(b.history_id));
  const cur = new Map<string, SpOppHist>();
  const confirmedAt = new Map<string, number>();
  for (const h of hist) {
    if (h.effective_at > cutoff) break;
    const prev = cur.get(h.opportunity_id);
    cur.set(h.opportunity_id, h);
    if (h.stage === "partner_confirmed" && prev?.stage !== "partner_confirmed") confirmedAt.set(h.opportunity_id, h.effective_at);
  }
  const stageSince = new Map<string, number>();
  for (const h of hist) {
    if (h.effective_at > cutoff) break;
    const c = cur.get(h.opportunity_id);
    if (c && h.stage === c.stage && !stageSince.has(`${h.opportunity_id}:${h.stage}`)) stageSince.set(`${h.opportunity_id}:${h.stage}`, h.effective_at);
  }
  const paid = new Map<string, number>();
  for (const p of raw.payments) if (endOfIstDay(p.received_on) <= cutoff) paid.set(p.opportunity_id, (paid.get(p.opportunity_id) ?? 0) + p.amount_inr);
  const activationByOpp = new Map(raw.activations.filter((a) => a.linked_at <= cutoff).map((a) => [a.opportunity_id, a.attendee_campaign_name ?? a.attendee_campaign_id ?? "attendee campaign"]));

  const stages: SponsorSnapshot["stages"] = Object.fromEntries(STAGE_ORDER.map((st) => [st, { count: 0, proposed: 0, confirmed: 0 }]));
  const opps: OppView[] = [];
  let confirmed = 0, cval = 0, ccash = 0, ckind = 0, open = 0, weighted = 0, lost = 0, withdrawn = 0, expectedCash = 0, collected = 0;
  const daysToConfirm: number[] = [];
  const owners = new Map<string, { owner_id: string; owner_name: string; brands: number; open_opps: number; confirmed: number; confirmed_value: number }>();
  const ow = (id: string | null, name: string | null) => {
    const k = id ?? "—";
    if (!owners.has(k)) owners.set(k, { owner_id: k, owner_name: name ?? k, brands: 0, open_opps: 0, confirmed: 0, confirmed_value: 0 });
    return owners.get(k)!;
  };
  for (const b of raw.brands) if (b.created_at !== null && b.created_at <= cutoff) ow(b.owner_id, b.owner_name).brands++;

  for (const o of raw.opportunities) {
    if (o.created_at > cutoff) continue;
    const h = cur.get(o.opportunity_id);
    const stage = h?.stage ?? "prospecting";
    const m = o.campaign_id ? getCm(o.campaign_id) : null;
    if (m) m.opportunities++;
    const st = stages[stage] ?? (stages[stage] = { count: 0, proposed: 0, confirmed: 0 });
    st.count++;
    st.proposed += h?.proposed_value ?? 0;
    const oo = ow(h?.owner_id ?? null, h?.owner_name ?? null);
    const cash = paid.get(o.opportunity_id) ?? 0;
    collected += cash;
    if (stage === "partner_confirmed") {
      const v = h?.confirmed_value ?? 0;
      confirmed++;
      cval += v;
      st.confirmed += v;
      oo.confirmed++;
      oo.confirmed_value += v;
      if (o.support_type === "in_kind") ckind += v;
      else {
        ccash += v;
        // planning assumption: 50% within 14 days of confirmation, balance by 7 days before the fest
        const ca = confirmedAt.get(o.opportunity_id) ?? cutoff;
        const balanceDue = ev.starts_at - 7 * DAY;
        expectedCash += (ca + 14 * DAY <= ev.starts_at ? 0.5 * v : 0) + (ca <= balanceDue ? 0.5 * v : 0);
      }
      if (m) {
        m.confirmed++;
        m.confirmed_value += v;
        if (o.support_type === "in_kind") m.confirmed_in_kind += v;
        else m.confirmed_cash += v;
      }
      const ca = confirmedAt.get(o.opportunity_id);
      if (ca) daysToConfirm.push((ca - o.created_at) / DAY);
    } else if ((OPEN_STAGES as readonly string[]).includes(stage)) {
      const pv = h?.proposed_value ?? 0;
      open += pv;
      weighted += pv * (STAGE_WIN_PROB[stage] ?? 0);
      oo.open_opps++;
      if (m) {
        m.open_pipeline += pv;
        m.weighted_pipeline += pv * (STAGE_WIN_PROB[stage] ?? 0);
      }
    } else if (stage === "lost") {
      lost++;
      if (m) m.lost++;
    } else if (stage === "withdrawn") withdrawn++;
    const since = stageSince.get(`${o.opportunity_id}:${stage}`) ?? null;
    opps.push({
      opportunity_id: o.opportunity_id, name: o.name, brand_name: o.brand_name, support_type: o.support_type, campaign: o.campaign_name, owner_name: h?.owner_name ?? null, owner_id: h?.owner_id ?? null,
      stage, proposed_value: h?.proposed_value ?? 0, confirmed_value: stage === "partner_confirmed" ? h?.confirmed_value ?? 0 : 0,
      stage_since: since ? istDate(since) : null, days_in_stage: since ? Math.floor((cutoff - since) / DAY) : null, cash_collected: cash, activation: activationByOpp.get(o.opportunity_id) ?? null,
    });
  }
  for (const [oid, at] of confirmedAt) {
    const h = cur.get(oid);
    if (h?.stage === "partner_confirmed") {
      const w = wk(istDate(at));
      w.confirmed++;
      w.confirmed_value += h.confirmed_value;
    }
  }
  for (const m of cm.values()) {
    m.reply_rate = ratio(m.replies, m.attempts);
    m.meeting_rate = ratio(m.meetings_held, m.brands_touched);
    m.win_rate = ratio(m.confirmed, m.confirmed + m.lost);
    m.value_per_attempt = ratio(m.confirmed_value, m.attempts);
    m.value_per_brand = ratio(m.confirmed_value, m.brands_touched);
  }
  const sorted = [...daysToConfirm].sort((a, b) => a - b);
  const median = sorted.length ? sorted[Math.floor(sorted.length / 2)] : null;
  const post = cutoff >= ev.starts_at;

  return {
    asOf,
    phase: post ? "post-event" : "pre-event",
    daysToEvent: Math.ceil((ev.starts_at - cutoff) / DAY),
    target,
    funnel: [
      { stage: "Brands targeted", count: brandsTargeted },
      { stage: "Brands contacted", count: contacted.size },
      { stage: "Brands responded", count: responded.size },
      { stage: "Positive / interested", count: positive.size },
      { stage: "Meeting held", count: met.size },
      { stage: "Qualified (as of date)", count: qualCounts.qualified ?? 0 },
      { stage: "Confirmed partnerships", count: confirmed },
    ],
    qualification: qualCounts,
    stages,
    totals: {
      brands_targeted: brandsTargeted, brands_contacted: contacted.size, brands_responded: responded.size, positive_brands: positive.size, meeting_brands: met.size,
      qualified_brands: qualCounts.qualified ?? 0, attempts, replies, opt_outs: optOuts, contacts: raw.contacts,
      opportunities: opps.length, confirmed, confirmed_value: cval, confirmed_cash: ccash, confirmed_in_kind: ckind, open_pipeline: open, weighted_pipeline: Math.round(weighted),
      lost, withdrawn, win_rate: ratio(confirmed, confirmed + lost + withdrawn), avg_confirmed_deal: ratio(cval, confirmed),
      cash_collected: collected, cash_outstanding: Math.max(0, ccash - collected), expected_cash_by_event: Math.round(expectedCash), median_days_to_confirm: median === null ? null : Math.round(median),
    },
    progress: {
      qualified_vs_goal: target?.qualified_brands_goal ? (qualCounts.qualified ?? 0) / target.qualified_brands_goal : null,
      confirmed_vs_goal: target?.confirmed_partnerships_goal ? confirmed / target.confirmed_partnerships_goal : null,
    },
    projection: {
      projected_confirmed: post ? confirmed : Math.round(confirmed + opps.filter((o) => (OPEN_STAGES as readonly string[]).includes(o.stage)).reduce((a, o) => a + (STAGE_WIN_PROB[o.stage] ?? 0), 0)),
      projected_value: post ? cval : Math.round(cval + weighted),
      method: post ? "Actuals (fest has happened)." : "Confirmed so far + open opportunities × assumed stage win probabilities.",
      assumptions: post ? [] : ["Stage win probabilities are planning assumptions (10/20/40/65%), not measured from later outcomes, to avoid leakage."],
    },
    campaigns: [...cm.values()].filter((c) => c.id !== "unknown").sort((a, b) => a.id.localeCompare(b.id)),
    owners: [...owners.values()].sort((a, b) => b.brands - a.brands),
    opportunities: opps.sort((a, b) => STAGE_ORDER.indexOf(a.stage) - STAGE_ORDER.indexOf(b.stage) || b.proposed_value - a.proposed_value),
    weekly: [...weekly.values()].sort((a, b) => a.week.localeCompare(b.week)),
    activations: raw.activations.filter((a) => a.linked_at <= cutoff),
    duplicatesRemoved: raw.duplicatesRemoved,
  };
}

// ---------------- verdicts ----------------
export type SpVerdict = "scale" | "keep" | "fix" | "stop" | "insufficient-evidence";
export const SP_THRESHOLDS = { minBrands: 8, scaleIndex: 1.25, stopIfZeroConfirmedAfterBrands: 15 };

export function diagnoseSponsor(snap: SponsorSnapshot) {
  const cs = snap.campaigns;
  const totalBrands = cs.reduce((a, c) => a + c.brands_touched, 0);
  const totalValue = cs.reduce((a, c) => a + c.confirmed_value, 0);
  const portfolio = totalBrands ? totalValue / totalBrands : null;
  return cs.map((c) => {
    const idx = c.value_per_brand !== null && portfolio ? c.value_per_brand / portfolio : null;
    let verdict: SpVerdict;
    if (c.brands_touched < SP_THRESHOLDS.minBrands) verdict = "insufficient-evidence";
    else if (c.confirmed === 0 && c.brands_touched >= SP_THRESHOLDS.stopIfZeroConfirmedAfterBrands) verdict = "stop";
    else if (idx !== null && idx >= SP_THRESHOLDS.scaleIndex) verdict = "scale";
    else if (c.positive > 0 && c.confirmed === 0) verdict = "fix";
    else verdict = "keep";
    const evidence = [
      `${c.brands_touched} brands touched via ${c.attempts} root attempts; ${c.replies} replies (${c.reply_rate === null ? "n/a" : Math.round(c.reply_rate * 100) + "%"} of attempts), ${c.positive} positive brands, ${c.meetings_held} meetings held.`,
      `${c.qualified} qualified brands, ${c.opportunities} opportunities, ${c.confirmed} confirmed (₹${Math.round(c.confirmed_value).toLocaleString("en-IN")}; cash ₹${Math.round(c.confirmed_cash).toLocaleString("en-IN")}), ${c.lost} lost.`,
      `Confirmed value per brand touched ₹${Math.round(c.value_per_brand ?? 0).toLocaleString("en-IN")} vs portfolio ₹${Math.round(portfolio ?? 0).toLocaleString("en-IN")} (index ${idx === null ? "n/a" : idx.toFixed(2)}).`,
    ];
    if (c.opt_outs) evidence.push(`${c.opt_outs} opt-outs (do-not-contact).`);
    const action: Record<SpVerdict, string> = {
      scale: `Put more owner time into ${c.name}: it converts brands to confirmed value at ${idx?.toFixed(2)}× the portfolio rate. Ask confirmed partners and creators for more introductions.`,
      keep: `Keep ${c.name} running; push open deals (₹${Math.round(c.open_pipeline).toLocaleString("en-IN")} open) to a decision.`,
      fix: `${c.name} creates interest but no confirmed deals: route positive replies to a warm owner and send a proposal within 48 hours of the meeting.`,
      stop: `Stop or radically cut ${c.name}: ${c.brands_touched} brands touched, ${c.attempts} attempts and no confirmed partnership. Redeploy the time to warm channels.`,
      "insufficient-evidence": `Keep ${c.name} small until it reaches ${SP_THRESHOLDS.minBrands} brands.`,
    };
    return { id: c.id, name: c.name, verdict, index: idx, portfolio_value_per_brand: portfolio, evidence, suggested_action: action[verdict] };
  });
}
