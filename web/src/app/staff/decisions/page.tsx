import { Badge, Card, PageHeader } from "@/components/ui";
import { DecisionBoard } from "@/components/DecisionBoard";
import { Simulator } from "@/components/Simulator";
import { getContext, parseAsOf } from "@/lib/context";
import { THRESHOLDS, type Verdict } from "@/lib/engine/diagnose";
import { inr } from "@/lib/format";

const COLUMNS: { v: Verdict; title: string; blurb: string }[] = [
  { v: "scale", title: "Scale", blurb: `Cost ≤ ${THRESHOLDS.scaleIfCostIndexAtMost}× portfolio and no serious bottleneck` },
  { v: "keep", title: "Keep & optimise", blurb: "Around portfolio cost" },
  { v: "fix", title: "Fix before funding", blurb: "A person-level stage loses attendees vs portfolio" },
  { v: "stop", title: "Stop / cap", blurb: `Cost ≥ ${THRESHOLDS.stopIfCostIndexAtLeast}× portfolio` },
  { v: "insufficient-evidence", title: "Not enough evidence", blurb: `< ${THRESHOLDS.minRegistrantsForVerdict} registrants` },
];

export default async function DecisionsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const asOf = parseAsOf((await searchParams).asOf);
  const { snapshot: s, diagnosis: d, raw, mode } = await getContext(asOf);
  const campaigns = raw.campaigns.map((c) => ({ id: c.campaign_id, name: c.campaign_name }));
  const worst = [...d.campaigns].filter((c) => c.cost_index !== null).sort((a, b) => (b.cost_index ?? 0) - (a.cost_index ?? 0))[0];
  const best = [...d.campaigns].filter((c) => c.cost_index !== null && c.verdict === "scale").sort((a, b) => (a.cost_index ?? 9) - (b.cost_index ?? 9))[0];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Decision board"
        description={`As of ${asOf} · ${s.phase === "post-event" ? "₹ per verified attendee" : "₹ per confirmed registrant"} vs portfolio`}
      />
      <DecisionBoard
        asOf={asOf}
        editable={mode === "database"}
        campaigns={campaigns}
        columns={COLUMNS.map((c) => ({ v: c.v, title: c.title, blurb: c.blurb }))}
        cards={d.campaigns.map((c) => {
          const row = raw.campaigns.find((k) => k.campaign_id === c.campaign_id);
          const decision = row?.decision && COLUMNS.some((x) => x.v === row.decision) ? row.decision : null;
          const verdict = decision ?? c.verdict;
          return {
            id: c.campaign_id,
            name: c.campaign_name,
            rule: c.verdict,
            decision,
            costLine: `${inr(c.cost)} vs ${inr(c.portfolio_cost)} · index ${c.cost_index?.toFixed(2) ?? "-"}`,
            weakSpot: c.bottleneck ? c.bottleneck.stage.replace(" (show rate)", "") : null,
            task: {
              title: `${verdict.toUpperCase()}: ${c.campaign_name}`,
              description: c.suggested_action,
              campaign_id: c.campaign_id,
              owner_id: row?.owner_id,
              priority: verdict === "stop" || verdict === "fix" ? "high" : "medium",
              evidence: c.evidence.join(" "),
              source: "decision_board",
            },
          };
        })}
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card title="What if we move budget?" className="lg:col-span-2">
          <Simulator snapshot={s} defaultFrom={worst?.campaign_id} defaultTo={best?.campaign_id} />
        </Card>
        <Card title="Decision rules">
          <ul className="space-y-1 text-xs text-slate-700">
            <li>
              <b>Scale</b> cost ≤ {THRESHOLDS.scaleIfCostIndexAtMost}× avg
            </li>
            <li>
              <b>Stop</b> cost ≥ {THRESHOLDS.stopIfCostIndexAtLeast}× avg
            </li>
            <li>
              <b>Fix</b> a stage loses attendees vs avg
            </li>
            <li>
              <b>Wait</b> under {THRESHOLDS.minRegistrantsForVerdict} registrants
            </li>
          </ul>
          <details className="mt-3 text-xs text-muted">
            <summary className="cursor-pointer select-none font-medium">What the data can&apos;t tell us</summary>
            <ul className="mt-1 list-disc space-y-1 pl-4">
              {d.gaps.map((g) => (
                <li key={g}>{g}</li>
              ))}
            </ul>
          </details>
        </Card>
      </div>
    </div>
  );
}
