import type { Snapshot } from "./snapshot";

export const SIM_DEFAULTS = {
  /** marginal cost rises by this fraction for every +100% of a campaign's current spend (diminishing returns) */
  diminishingReturns: 0.5,
};

export interface ReallocationResult {
  from: string;
  to: string;
  amount: number;
  unit: "verified attendees" | "projected attendees";
  attendees_lost_from: number;
  attendees_gained_to: number;
  net_change: number;
  from_cost: number | null;
  to_cost_avg: number | null;
  to_cost_marginal: number | null;
  assumptions: string[];
  warnings: string[];
}

/**
 * What-if: move `amount` ₹ from one campaign to another.
 * Post-event uses cost per verified attendee; pre-event uses cost per confirmed registrant ÷ assumed show rate.
 * The source campaign loses at its average cost; the destination gains at a marginal cost that rises with scale.
 */
export function simulateReallocation(s: Snapshot, fromId: string, toId: string, amount: number, diminishing = SIM_DEFAULTS.diminishingReturns): ReallocationResult {
  const post = s.phase === "post-event";
  const show = s.projection.expected_show_rate;
  const f = s.campaigns.find((c) => c.campaign_id === fromId || c.campaign_name.toLowerCase() === fromId.toLowerCase());
  const t = s.campaigns.find((c) => c.campaign_id === toId || c.campaign_name.toLowerCase() === toId.toLowerCase());
  if (!f || !t) throw new Error(`Unknown campaign: ${!f ? fromId : toId}`);
  const costOf = (c: typeof f) => (post ? c.cost_per_attendee : c.cost_per_confirmed !== null ? c.cost_per_confirmed / show : null);
  const fc = costOf(f);
  const tc = costOf(t);
  const warnings: string[] = [];
  const moved = Math.min(amount, Math.max(0, f.spend));
  if (moved < amount) warnings.push(`${f.campaign_name} only has ${Math.round(f.spend)} net spend to date; capped the move at that.`);
  if (f.registrants < 50 || t.registrants < 50) warnings.push("One campaign has fewer than 50 registrants — cost estimates are noisy.");
  const tMarg = tc !== null && t.spend > 0 ? tc * (1 + diminishing * (moved / t.spend) / 2) : null;
  const lost = fc ? moved / fc : 0;
  const gained = tMarg ? moved / tMarg : 0;
  return {
    from: f.campaign_name,
    to: t.campaign_name,
    amount: moved,
    unit: post ? "verified attendees" : "projected attendees",
    attendees_lost_from: lost,
    attendees_gained_to: gained,
    net_change: gained - lost,
    from_cost: fc,
    to_cost_avg: tc,
    to_cost_marginal: tMarg,
    assumptions: [
      `Source campaign loses attendees at its average cost (${post ? "cost per verified attendee" : `cost per confirmed ÷ ${Math.round(show * 100)}% assumed show rate`}).`,
      `Destination gains at a rising marginal cost: +${Math.round(diminishing * 100)}% for every doubling of its spend (diminishing-returns assumption, not observed).`,
      "Attribution is the recorded acquisition source, so this is directional, not a causal estimate.",
    ],
    warnings,
  };
}
