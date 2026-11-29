import type { CampaignMetrics, Snapshot } from "./snapshot";

/** Decision thresholds. Shown in the UI and given to the copilot so every verdict is explainable. */
export const THRESHOLDS = {
  minRegistrantsForVerdict: 50,
  scaleIfCostIndexAtMost: 0.8, // campaign cost ÷ portfolio cost
  stopIfCostIndexAtLeast: 1.5,
  showRateGapPp: 0.08, // show-rate gap vs portfolio that flags a quality problem
  stageGapFlag: 0.75, // stage conversion below 75% of portfolio flags a bottleneck
  wowDropFlag: -0.3, // registrations last 7d vs prior 7d
};

export type Verdict = "scale" | "keep" | "fix" | "stop" | "insufficient-evidence";

export interface StageDiag {
  stage: string;
  value: number | null;
  portfolio: number | null;
  index: number | null;
  /** person-level stages only: entrants into the stage */
  entrants?: number;
  /** estimated attendees lost vs. portfolio conversion at this stage (positive = worse than portfolio) */
  attendees_lost?: number | null;
  person_level: boolean;
}

export interface CampaignDiagnosis {
  campaign_id: string;
  campaign_name: string;
  owner_name: string | null;
  verdict: Verdict;
  cost_metric: "cost_per_attendee" | "cost_per_confirmed";
  cost: number | null;
  portfolio_cost: number | null;
  cost_index: number | null;
  bottleneck: StageDiag | null;
  stages: StageDiag[];
  momentum: number | null;
  evidence: string[];
  suggested_action: string;
}

export interface PortfolioDiagnosis {
  phase: Snapshot["phase"];
  headline: string[];
  funnel: { stage: string; count: number; conversion_from_prev: number | null }[];
  campaigns: CampaignDiagnosis[];
  thresholds: typeof THRESHOLDS;
  gaps: string[];
}

const pct = (v: number | null | undefined, d = 0) => (v === null || v === undefined ? "n/a" : `${(v * 100).toFixed(d)}%`);
const inr = (v: number | null | undefined) => (v === null || v === undefined ? "n/a" : `₹${Math.round(v).toLocaleString("en-IN")}`);
const sum = (xs: CampaignMetrics[], k: keyof CampaignMetrics) => xs.reduce((a, c) => a + (Number(c[k]) || 0), 0);
const r = (a: number, b: number) => (b > 0 ? a / b : null);

export function diagnose(s: Snapshot): PortfolioDiagnosis {
  const post = s.phase === "post-event";
  const expectedShow = s.projection.expected_show_rate;
  const cs = s.campaigns.filter((c) => c.registrants > 0 || c.spend !== 0 || c.identified > 0);
  const P = {
    ctr: r(sum(cs, "clicks"), sum(cs, "impressions")),
    session_to_start: r(sum(cs, "registration_starts"), sum(cs, "landing_page_sessions")),
    identified_to_registrant: r(sum(cs, "registrants"), sum(cs, "identified")),
    registrant_to_confirmed: r(sum(cs, "confirmed"), sum(cs, "registrants")),
    show_rate: post ? r(sum(cs, "attended"), sum(cs, "confirmed")) : null,
    cost_per_attendee: post ? r(sum(cs, "spend"), sum(cs, "attended")) : null,
    cost_per_confirmed: r(sum(cs, "spend"), sum(cs, "confirmed")),
  };

  const campaigns: CampaignDiagnosis[] = cs.map((c) => {
    const showForward = post ? P.show_rate : expectedShow;
    const personStages: StageDiag[] = [
      { stage: "Identified → registered", value: c.identified_to_registrant, portfolio: P.identified_to_registrant, index: null, entrants: c.identified, person_level: true, down: (P.registrant_to_confirmed ?? 0) * (showForward ?? 0) },
      { stage: "Registered → confirmed", value: c.registrant_to_confirmed, portfolio: P.registrant_to_confirmed, index: null, entrants: c.registrants, person_level: true, down: showForward ?? 0 },
      ...(post ? [{ stage: "Confirmed → attended (show rate)", value: c.show_rate, portfolio: P.show_rate, index: null, entrants: c.confirmed, person_level: true, down: 1 }] : []),
    ].map(({ down, ...x }) => ({
      ...x,
      index: x.value !== null && x.portfolio ? x.value / x.portfolio : null,
      attendees_lost: x.value !== null && x.portfolio !== null ? (x.portfolio - x.value) * (x.entrants ?? 0) * down : null,
    }));
    const anonStages: StageDiag[] = [
      { stage: "Click-through (clicks ÷ impressions)", value: c.ctr, portfolio: P.ctr, index: null, person_level: false },
      { stage: "Landing session → form start", value: c.session_to_start, portfolio: P.session_to_start, index: null, person_level: false },
    ].map((x) => ({ ...x, index: x.value !== null && x.portfolio ? x.value / x.portfolio : null }));
    const stages = [...anonStages, ...personStages];

    // Bottleneck = person-level stage losing the most attendees vs portfolio rates (impact-weighted),
    // falling back to the weakest anonymous stage only if every person-level stage is at/above portfolio.
    const worstPerson = personStages
      .filter((x) => (x.attendees_lost ?? 0) > 0 && x.index !== null && x.index < 0.97)
      .sort((a, b) => (b.attendees_lost ?? 0) - (a.attendees_lost ?? 0))[0];
    const worstAnon = anonStages.filter((x) => x.index !== null && x.index < THRESHOLDS.stageGapFlag).sort((a, b) => (a.index ?? 9) - (b.index ?? 9))[0];
    const bottleneck = worstPerson ?? worstAnon ?? null;
    const seriousBottleneck = !!worstPerson && (worstPerson.index ?? 1) < 1 - (1 - THRESHOLDS.stageGapFlag) / 2;

    const cost_metric = post ? "cost_per_attendee" : "cost_per_confirmed";
    const cost = post ? c.cost_per_attendee : c.cost_per_confirmed;
    const portfolio_cost = post ? P.cost_per_attendee : P.cost_per_confirmed;
    const cost_index = cost !== null && portfolio_cost ? cost / portfolio_cost : null;
    const momentum = c.prev7_registrants > 0 ? c.last7_registrants / c.prev7_registrants - 1 : null;

    let verdict: Verdict;
    if (c.registrants < THRESHOLDS.minRegistrantsForVerdict || cost_index === null) verdict = "insufficient-evidence";
    else if (cost_index >= THRESHOLDS.stopIfCostIndexAtLeast) verdict = "stop";
    else if (cost_index <= THRESHOLDS.scaleIfCostIndexAtMost && !seriousBottleneck) verdict = "scale";
    else if (seriousBottleneck || (worstAnon && !worstPerson)) verdict = "fix";
    else verdict = "keep";

    const evidence = [
      `${c.registrants} external registrants, ${c.confirmed} confirmed${post ? `, ${c.attended} verified visitors` : ""}; net spend ${inr(c.spend)}.`,
      `${cost_metric === "cost_per_attendee" ? "Cost per verified attendee" : "Cost per confirmed registrant"} ${inr(cost)} vs portfolio ${inr(portfolio_cost)} (index ${cost_index === null ? "n/a" : cost_index.toFixed(2)}).`,
    ];
    if (bottleneck)
      evidence.push(
        `Bottleneck: ${bottleneck.stage} at ${pct(bottleneck.value, 1)} vs portfolio ${pct(bottleneck.portfolio, 1)}${bottleneck.attendees_lost ? ` (≈${Math.round(bottleneck.attendees_lost)} ${post ? "" : "projected "}attendees lost vs portfolio rate)` : ""}.`,
      );
    else evidence.push("No stage is materially below the portfolio rate.");
    if (momentum !== null) evidence.push(`Registrations last 7 days ${c.last7_registrants} vs prior 7 days ${c.prev7_registrants} (${momentum >= 0 ? "+" : ""}${(momentum * 100).toFixed(0)}%).`);
    if (c.registrants < THRESHOLDS.minRegistrantsForVerdict) evidence.push(`Fewer than ${THRESHOLDS.minRegistrantsForVerdict} registrants — not enough evidence for a verdict.`);

    const action: Record<Verdict, string> = {
      scale: `Shift budget toward ${c.campaign_name}: it delivers at ${cost_index?.toFixed(2)}× portfolio cost. Increase in steps and re-check the cost index weekly (stop scaling if it rises above 1.0).`,
      keep: `Hold ${c.campaign_name} at current spend${bottleneck ? `; optimise ${bottleneck.stage}` : ""}.`,
      fix: `Fix ${bottleneck?.stage ?? "the weakest stage"} for ${c.campaign_name} before adding budget (e.g. reminder/commitment nudges if show rate, form simplification if form starts).`,
      stop: `Pause or cap ${c.campaign_name}: it costs ${cost_index?.toFixed(2)}× the portfolio per ${post ? "attendee" : "confirmed registrant"}. Reallocate to campaigns rated 'scale' unless it serves a strategic audience.`,
      "insufficient-evidence": `Keep ${c.campaign_name} as a small test until it reaches ${THRESHOLDS.minRegistrantsForVerdict} registrants.`,
    };
    return {
      campaign_id: c.campaign_id,
      campaign_name: c.campaign_name,
      owner_name: c.owner_name,
      verdict,
      cost_metric,
      cost,
      portfolio_cost,
      cost_index,
      bottleneck,
      stages,
      momentum,
      evidence,
      suggested_action: action[verdict],
    };
  });

  const T = s.totals;
  const funnel = [
    { stage: "Identified external people", count: T.identified_external },
    { stage: "External registrants", count: T.registrants_external },
    { stage: "Confirmed (as of date)", count: T.confirmed_external },
    { stage: "Verified unique visitors", count: T.verified_visitors },
  ].map((x, i, arr) => ({ ...x, conversion_from_prev: i === 0 ? null : r(x.count, arr[i - 1].count) }));

  const headline: string[] = [];
  const g = s.target;
  if (g) {
    if (g.unique_external_visitors_goal)
      headline.push(
        post
          ? `Verified visitors ${T.verified_visitors.toLocaleString("en-IN")} vs goal ${g.unique_external_visitors_goal.toLocaleString("en-IN")} (${pct(s.progress.visitors_vs_goal)}).`
          : `Projected visitors ${s.projection.projected_visitors.toLocaleString("en-IN")} vs goal ${g.unique_external_visitors_goal.toLocaleString("en-IN")} (assumption-based projection).`,
      );
    if (g.registration_goal)
      headline.push(`Registrants ${T.registrants_external.toLocaleString("en-IN")} vs goal ${g.registration_goal.toLocaleString("en-IN")} (${pct(s.progress.registrants_vs_goal)}).`);
    if (g.marketing_budget_inr)
      headline.push(`Net spend ${inr(T.spend)} of ${inr(g.marketing_budget_inr)} budget (${pct(s.progress.spend_vs_budget)}), ${pct(s.progress.campaign_window_elapsed)} of the campaign window elapsed.`);
  } else headline.push("No target version is effective on this date.");
  const stops = campaigns.filter((c) => c.verdict === "stop").map((c) => c.campaign_name);
  const scales = campaigns.filter((c) => c.verdict === "scale").map((c) => c.campaign_name);
  if (scales.length) headline.push(`Most efficient: ${scales.join(", ")}.`);
  if (stops.length) headline.push(`Least efficient: ${stops.join(", ")}.`);

  const gaps = [
    "No data on attendees' college, city or age — audience-segment questions cannot be answered from this dataset.",
    "Reach and impressions are anonymous platform counts; unique reach across days/campaigns is unknown.",
    "No ticket revenue, pass type or accommodation data in the 2025 source.",
    "Attribution is the recorded acquisition source, not causal/incremental impact.",
  ];

  return { phase: s.phase, headline, funnel, campaigns, thresholds: THRESHOLDS, gaps };
}
