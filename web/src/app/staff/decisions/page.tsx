import Link from "next/link";
import { Badge, Card, PageHeader } from "@/components/ui";
import { TaskButton } from "@/components/forms";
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
        description={`Scale / keep / fix / stop for each campaign as of ${asOf}, using ${s.phase === "post-event" ? "cost per verified attendee" : "cost per confirmed registrant"} vs the portfolio and an impact-weighted bottleneck. Every verdict shows its evidence; thresholds are fixed and listed below.`}
      />
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-5">
        {COLUMNS.map((col) => {
          const items = d.campaigns.filter((c) => c.verdict === col.v);
          return (
            <div key={col.v} className="rounded-xl border border-line bg-panel p-3">
              <div className="mb-2 flex items-center justify-between">
                <Badge kind={col.v}>{col.title}</Badge>
                <span className="text-xs text-muted">{items.length}</span>
              </div>
              <p className="mb-2 text-[11px] text-muted">{col.blurb}</p>
              <div className="space-y-2">
                {items.map((c) => (
                  <div key={c.campaign_id} className="rounded-lg border border-line bg-white p-2.5 text-xs shadow-sm">
                    <Link href={`/staff/campaigns/${c.campaign_id}?asOf=${asOf}`} className="text-sm font-medium hover:text-brand">
                      {c.campaign_name}
                    </Link>
                    <div className="mt-0.5 text-muted">
                      {inr(c.cost)} vs {inr(c.portfolio_cost)} · index {c.cost_index?.toFixed(2) ?? "—"}
                    </div>
                    {c.bottleneck && <div className="mt-1 text-slate-600">Bottleneck: {c.bottleneck.stage}</div>}
                    <div className="mt-1.5 text-slate-700">{c.suggested_action}</div>
                    {mode === "database" && (
                      <div className="mt-2">
                        <TaskButton
                          label="Task"
                          className="rounded-md border border-line px-2 py-0.5 text-[11px] hover:bg-slate-50"
                          campaigns={campaigns}
                          draft={{
                            title: `${c.verdict.toUpperCase()}: ${c.campaign_name}`,
                            description: c.suggested_action,
                            campaign_id: c.campaign_id,
                            owner_id: raw.campaigns.find((k) => k.campaign_id === c.campaign_id)?.owner_id,
                            priority: c.verdict === "stop" || c.verdict === "fix" ? "high" : "medium",
                            evidence: c.evidence.join(" "),
                            source: "decision_board",
                          }}
                        />
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card title="Budget reallocation what-if" subtitle="Directional estimate using the same costs as the board" className="lg:col-span-2">
          <Simulator snapshot={s} defaultFrom={worst?.campaign_id} defaultTo={best?.campaign_id} />
        </Card>
        <Card title="Decision rules">
          <ul className="space-y-1.5 text-xs text-slate-700">
            <li>
              <b>Scale</b>: cost index ≤ {THRESHOLDS.scaleIfCostIndexAtMost} and no person-level stage more than {Math.round(((1 - THRESHOLDS.stageGapFlag) / 2) * 100)}% below portfolio.
            </li>
            <li>
              <b>Stop / cap</b>: cost index ≥ {THRESHOLDS.stopIfCostIndexAtLeast}.
            </li>
            <li>
              <b>Fix</b>: a person-level stage loses attendees vs portfolio rates (identified→registered, registered→confirmed, confirmed→attended).
            </li>
            <li>
              <b>Not enough evidence</b>: fewer than {THRESHOLDS.minRegistrantsForVerdict} registrants.
            </li>
            <li>Bottleneck = stage losing the most attendees vs portfolio rates (impact-weighted). Anonymous stages (CTR, form starts) are only used if no person-level stage is behind.</li>
            <li>Pre-event, show rate is unobservable, so costs use confirmed registrants — no later outcomes are used.</li>
          </ul>
          <div className="mt-3 text-xs font-semibold text-muted">Known gaps the data can&apos;t close</div>
          <ul className="mt-1 list-disc space-y-1 pl-4 text-xs text-muted">
            {d.gaps.map((g) => (
              <li key={g}>{g}</li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  );
}
