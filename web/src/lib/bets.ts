/**
 * The five ranked bets for CampusFest 2027 (Slides 2 and 3, live).
 * Ranking: ICE (Impact × Confidence × Ease, each 1-10). Contribution comes from the 2027 plan model.
 * Each bet has a leading indicator computed from the current data (as of any date), scale / change / stop
 * thresholds, and a back-test: what the indicator said six weeks out in 2025 vs how it actually ended.
 */
import type { CampaignMetrics, Snapshot } from "./engine/snapshot";
import { BASE, runPlan, type Scenario } from "./plan";

export type BetVerdict = "scale" | "change" | "stop" | "too-early";

export interface BetDef {
  rank: number;
  key: string;
  name: string;
  concept: string;
  why: string;
  ice: { impact: number; confidence: number; ease: number; notes: string };
  budget: number;
  budgetNote: string;
  owner: string;
  ownerId: string;
  timeline: string;
  test: string;
  kpis: string[];
  risks: string[];
  dependsOn: string;
  campaignIds: string[];
  indicator: { name: string; scale: string; stop: string };
  actions: Record<"scale" | "change" | "stop", string>;
}

export interface BetReading {
  value: number | null;
  display: string;
  baseline: string;
  verdict: BetVerdict;
  evidence: string;
}

export const EARLY_DATE = "2025-03-01"; // six weeks before the 2025 fest: the "adapt before it's too late" checkpoint
export const FINAL_DATE = "2025-04-20";
export const MIN_REGISTRANTS = 50;

export const BETS: BetDef[] = [
  {
    rank: 1,
    key: "campus-network",
    name: "Campus network: ambassadors + contingent leaders",
    concept: "Ambassadors in ~200 Mumbai colleges and contingent leaders in ~250 outstation colleges, rewarded only for verified arrivals.",
    why: "Peer channels were the cheapest and most reliable in 2025: ₹81-108 per attendee and 81-92% of confirmed showed up.",
    ice: { impact: 9, confidence: 9, ease: 6, notes: "Biggest attendee pool; strongest 2025 evidence; needs recruiting and training." },
    budget: 380000,
    budgetNote: "Perks paid per verified arrival",
    owner: "Meera Iyer",
    ownerId: "T03",
    timeline: "Recruit Dec-Jan · contingents signed by 15 Feb · runs to the fest",
    test: "Pilot 30 colleges for 3 weeks before rolling out to 200",
    kpis: ["₹ per confirmed registrant vs portfolio", "Confirm rate", "Colleges with an active leader"],
    risks: ["Fake or duplicate sign-ups (mitigated by ID verification)", "Ambassador fatigue mid-campaign"],
    dependsOn: "College-ID verification and gate QR",
    campaignIds: ["C01", "C04"],
    indicator: { name: "Cost index (network ₹ per confirmed ÷ portfolio)", scale: "≤ 0.8×", stop: "≥ 1.5×" },
    actions: {
      scale: "Add colleges and raise perk tiers for 30+ and 100+ contingents.",
      change: "Re-train weak ambassadors; drop colleges with no sign-ups in 2 weeks.",
      stop: "Freeze new colleges; keep only leaders with verified groups.",
    },
  },
  {
    rank: 2,
    key: "referrals",
    name: "Verified-arrival referral rewards",
    concept: "Every confirmed student gets a link; rewards (merch, VIP upgrade) unlock only when friends are verified at the gate.",
    why: "Cheapest channel in 2025 at ₹69 per attendee with 86% show. Pays only for real arrivals.",
    ice: { impact: 6, confidence: 8, ease: 9, notes: "Small budget, proven, self-scaling; capped by the base of confirmed students." },
    budget: 150000,
    budgetNote: "Rewards on verified arrival",
    owner: "Dev Malhotra",
    ownerId: "T06",
    timeline: "Live with registrations (mid-Jan) · rewards issued after the fest",
    test: "Two reward tiers on alternate weeks; keep the cheaper one per confirm",
    kpis: ["₹ per confirmed registrant vs portfolio", "Weekly referred registrants"],
    risks: ["Reward abuse (self-referrals)", "Saturates once friend groups are covered"],
    dependsOn: "Confirmed-student base from bets 1 and 3",
    campaignIds: ["C05"],
    indicator: { name: "Cost index (referrals ₹ per confirmed ÷ portfolio)", scale: "≤ 0.8×", stop: "≥ 1.5×" },
    actions: {
      scale: "Add a group reward (5 friends verified = VIP upgrade).",
      change: "Simplify the share flow; test a bigger reward tier.",
      stop: "Pause rewards; keep the link as organic sharing.",
    },
  },
  {
    rank: 3,
    key: "show-rate-ops",
    name: "Show-rate protection: reminders, WhatsApp, QR gate pass",
    concept: "Every registrant gets a QR pass plus D-7, D-1 and day-of nudges; unconfirmed registrants get a confirm prompt.",
    why: "Every channel's attendees pass through confirmation and show-up. A few points here lift the whole funnel at almost no cost.",
    ice: { impact: 5, confidence: 7, ease: 9, notes: "Direct gain is modest (+2.2k), but it is cheap, has no dependencies and protects every other bet." },
    budget: 100000,
    budgetNote: "Messaging + QR ops",
    owner: "Arjun Verma",
    ownerId: "T04",
    timeline: "From registration launch · reminder cadence from 20 Mar",
    test: "A/B the reminder cadence on half of new registrants for 2 weeks",
    kpis: ["Registrant → confirmed rate (leading)", "Cancellations", "Show rate (final)"],
    risks: ["Message fatigue / opt-outs", "WhatsApp template approval delays"],
    dependsOn: "Clean phone numbers at registration",
    campaignIds: [],
    indicator: { name: "Portfolio confirm rate (registrant → confirmed)", scale: "≥ 88%", stop: "< 80%" },
    actions: {
      scale: "Keep cadence; extend day-of nudges to accommodation guests.",
      change: "Add a WhatsApp confirm button and a D-3 nudge for unconfirmed registrants.",
      stop: "Switch to a refundable ₹49 deposit or pass-required entry for low-confirm sources.",
    },
  },
  {
    rank: 4,
    key: "headliner",
    name: "Headliner line-up reveal (gated stretch bet)",
    concept: "Book a bigger Day-2 headliner (top of the ₹2-5L band) and reveal the line-up ~6 weeks out to spike registrations.",
    why: "The single biggest lever between base and stretch. Costs ~₹4L more (from sponsorship and ticket revenue, not marketing).",
    ice: { impact: 10, confidence: 4, ease: 5, notes: "Huge upside but no 2025 evidence; depends on booking and sponsor cash." },
    budget: 400000,
    budgetNote: "Extra artist fee, outside the ₹10L marketing budget",
    owner: "Aryaman Pillai",
    ownerId: "T00",
    timeline: "Book by Jan · reveal late Feb · gate decision 7 days after reveal",
    test: "Gate: unlock stretch spend (extra entry points, beds) only if the 7-day spike clears the bar",
    kpis: ["Registrations last 7 days vs prior 7 (leading)", "Adult pass sales", "Night-crowd forecast vs safe capacity"],
    risks: ["Artist cancellation", "Over-capacity at the Gymkhana (extended 14 entry points planned)"],
    dependsOn: "Sponsorship cash collected by Feb",
    campaignIds: [],
    indicator: { name: "Portfolio registrations, last 7 days vs prior 7", scale: "≥ +30%", stop: "< 0%" },
    actions: {
      scale: "Unlock stretch: open 14 entry points, add accommodation, push adult passes.",
      change: "Second reveal (opener + surprise act) with creator content.",
      stop: "Plan for the base case; hold stretch spend.",
    },
  },
  {
    rank: 5,
    key: "creators",
    name: "Creators, reworked with commitment nudges (capped test)",
    concept: "A ₹50k pilot with 5 creators whose links require college-ID verification; the rest is released only if the signal passes.",
    why: "Creators reach well but in 2025 only 60% of their confirmed showed up, at ₹337 per attendee. Worth a small, gated retry.",
    ice: { impact: 4, confidence: 4, ease: 7, notes: "Weakest 2025 performer; the fix (commitment nudges) is untested." },
    budget: 170000,
    budgetNote: "₹50k pilot, rest gated",
    owner: "Nisha Rao",
    ownerId: "T05",
    timeline: "Pilot Feb · go / no-go by 1 Mar",
    test: "Pilot cohort vs 2025 creator baseline on confirm rate and cost per confirmed",
    kpis: ["Confirm rate vs portfolio (leading for show rate)", "₹ per confirmed vs portfolio"],
    risks: ["Reach without commitment (2025 pattern)", "Creator fees front-loaded"],
    dependsOn: "Verification step inside creator links",
    campaignIds: ["C03"],
    indicator: { name: "Confirm rate and cost index", scale: "≥ 88% and ≤ 1.0×", stop: "< 80% or ≥ 1.5×" },
    actions: {
      scale: "Release the remaining ₹1.2L to the best two creators.",
      change: "Keep only verified-link creators; cut the rest.",
      stop: "Stop creator spend; move the budget to referrals.",
    },
  },
];

export const AVOID = [
  { name: "Broad paid-social prospecting", why: "2025: ₹274 per attendee and 59% show. Kept only for retargeting and paid adult passes (₹1.5L)." },
  { name: "Reach-led email blasts", why: "Opens and reach don't prove attendance (dataset note); no verified-arrival link." },
  { name: "More daytime events at the OAT", why: "Hard capacity cap; adds cost without adding unique visitors." },
];

export const iceScore = (b: BetDef) => b.ice.impact * b.ice.confidence * b.ice.ease;

/** Expected incremental unique visitors (base case), derived from the plan model so slides, page and copilot agree. */
export function contributions(plan: { base: Scenario } | null = null): Record<string, { visitors: number; basis: string }> {
  const base = plan?.base ?? BASE;
  const ch = (prefix: string) => base.channels.find((c) => c.name.startsWith(prefix));
  const perChannel = (prefix: string) => {
    const c = ch(prefix);
    return c && c.costPerAttendee > 0 ? Math.round(c.budget / c.costPerAttendee) : 0;
  };
  const r = runPlan(base);
  const confirmed = r.segments.reduce((a, s) => a + s.confirmed, 0);
  const mmr = base.segments.find((s) => s.key === "mmr");
  const headlinerLift = mmr ? Math.round(mmr.addressable * mmr.reach * (0.2 - mmr.register) * mmr.confirm * mmr.show) : 0;
  return {
    "campus-network": { visitors: perChannel("Campus ambassadors"), basis: "Channel budget ÷ ₹ per attendee in the plan" },
    "show-rate-ops": { visitors: Math.round(confirmed * 0.05), basis: "+5 points show rate on base-case confirmed registrants" },
    referrals: { visitors: perChannel("Student referrals"), basis: "Channel budget ÷ ₹ per attendee in the plan" },
    headliner: { visitors: Math.max(0, headlinerLift), basis: "Mumbai registration rate lifted to 20% (stretch) with reach held" },
    creators: { visitors: perChannel("Creators"), basis: "Channel budget ÷ ₹ per attendee in the plan (if the fix works)" },
  };
}

const pct = (v: number | null) => (v === null ? "n/a" : `${Math.round(v * 100)}%`);
const sumBy = (xs: CampaignMetrics[], k: keyof CampaignMetrics) => xs.reduce((a, c) => a + (Number(c[k]) || 0), 0);

/** Reads one bet's leading indicator from a snapshot. Pre-event uses leading measures; post-event shows the outcome. */
export function readBet(b: BetDef, s: Snapshot): BetReading {
  const post = s.phase === "post-event";
  const T = s.totals;
  const portfolioCost = post ? T.spend / Math.max(1, T.verified_visitors) : T.spend / Math.max(1, T.confirmed_external);
  const unit = post ? "attendee" : "confirmed";
  const cs = s.campaigns.filter((c) => b.campaignIds.includes(c.campaign_id));

  const costIndex = () => {
    const spend = sumBy(cs, "spend");
    const denom = post ? sumBy(cs, "attended") : sumBy(cs, "confirmed");
    return denom > 0 && portfolioCost > 0 ? { idx: spend / denom / portfolioCost, cost: spend / denom } : null;
  };
  const tooEarly = (why: string): BetReading => ({ value: null, display: "n/a", baseline: "", verdict: "too-early", evidence: why });

  if (b.key === "campus-network" || b.key === "referrals") {
    const regs = sumBy(cs, "registrants");
    if (regs < MIN_REGISTRANTS) return tooEarly(`Only ${regs} registrants so far (need ${MIN_REGISTRANTS}).`);
    const c = costIndex();
    if (!c) return tooEarly("No confirmed registrants yet.");
    const verdict: BetVerdict = c.idx <= 0.8 ? "scale" : c.idx >= 1.5 ? "stop" : "change";
    return { value: c.idx, display: `${c.idx.toFixed(2)}×`, baseline: `₹${Math.round(c.cost)} vs ₹${Math.round(portfolioCost)} per ${unit}`, verdict, evidence: `${regs} registrants from ${cs.map((x) => x.campaign_name).join(" + ")}.` };
  }

  if (b.key === "show-rate-ops") {
    if (post) {
      const v = T.confirmed_external ? sumBy(s.campaigns, "attended") / T.confirmed_external : null;
      if (v === null) return tooEarly("No confirmed registrants.");
      return { value: v, display: pct(v), baseline: "show rate of confirmed (final)", verdict: v >= 0.8 ? "scale" : v < 0.7 ? "stop" : "change", evidence: `Outcome check: confirmed → attended. Thresholds after the fest: ≥ 80% scale, < 70% stop.` };
    }
    if (T.registrants_external < MIN_REGISTRANTS) return tooEarly("Too few registrants yet.");
    const v = T.confirmed_external / T.registrants_external;
    return { value: v, display: pct(v), baseline: `${T.confirmed_external.toLocaleString("en-IN")} of ${T.registrants_external.toLocaleString("en-IN")} registrants`, verdict: v >= 0.88 ? "scale" : v < 0.8 ? "stop" : "change", evidence: "Confirm rate predicted show rate in 2025: campaigns under ~85% confirmed ended near 60% show." };
  }

  if (b.key === "headliner") {
    if (post) return tooEarly("Gate decision is pre-event only.");
    const l7 = sumBy(s.campaigns, "last7_registrants");
    const p7 = sumBy(s.campaigns, "prev7_registrants");
    if (p7 < 20) return tooEarly("Not enough registrations in the prior week to compare.");
    const v = l7 / p7 - 1;
    return { value: v, display: `${v >= 0 ? "+" : ""}${Math.round(v * 100)}%`, baseline: `${l7} vs ${p7} registrations`, verdict: v >= 0.3 ? "scale" : v < 0 ? "stop" : "change", evidence: "2025 had no line-up reveal: this reads the portfolio's weekly momentum, the same signal the reveal gate will use." };
  }

  // creators
  const regs = sumBy(cs, "registrants");
  if (regs < MIN_REGISTRANTS) return tooEarly(`Only ${regs} registrants so far (need ${MIN_REGISTRANTS}).`);
  const c = costIndex();
  if (post) {
    const show = sumBy(cs, "confirmed") ? sumBy(cs, "attended") / sumBy(cs, "confirmed") : null;
    const idx = c?.idx ?? null;
    const verdict: BetVerdict = show !== null && idx !== null && show >= 0.75 && idx <= 1 ? "scale" : (show !== null && show < 0.65) || (idx !== null && idx >= 1.5) ? "stop" : "change";
    return { value: show, display: `${pct(show)} show · ${idx?.toFixed(2) ?? "n/a"}×`, baseline: `₹${Math.round(c?.cost ?? 0)} vs ₹${Math.round(portfolioCost)} per attendee`, verdict, evidence: "Outcome check: show rate and cost per attendee vs portfolio." };
  }
  const conf = sumBy(cs, "confirmed") / regs;
  const idx = c?.idx ?? null;
  const verdict: BetVerdict = conf >= 0.88 && idx !== null && idx <= 1 ? "scale" : conf < 0.8 || (idx !== null && idx >= 1.5) ? "stop" : "change";
  return { value: conf, display: `${pct(conf)} · ${idx?.toFixed(2) ?? "n/a"}×`, baseline: `confirm rate · ₹${Math.round(c?.cost ?? 0)} vs ₹${Math.round(portfolioCost)} per confirmed`, verdict, evidence: `${regs} creator registrants.` };
}

export interface BetView extends BetDef {
  score: number;
  contribution: { visitors: number; basis: string };
  now: BetReading;
  backtest: { early: BetReading; final: BetReading; held: boolean | null };
}

/** All bets with live readings. `early`/`final` are snapshots at EARLY_DATE and FINAL_DATE for the back-test. */
export function evaluateBets(now: Snapshot, early: Snapshot, final: Snapshot, plan: { base: Scenario } | null = null): BetView[] {
  const contrib = contributions(plan);
  return BETS.map((b) => {
    const e = readBet(b, early);
    const f = readBet(b, final);
    const held = e.verdict === "too-early" || f.verdict === "too-early" ? null : e.verdict === f.verdict;
    return { ...b, score: iceScore(b), contribution: contrib[b.key], now: readBet(b, now), backtest: { early: e, final: f, held } };
  });
}
