import { ChevronDown, History } from "lucide-react";
import { Badge, Card, Kpi, PageHeader } from "@/components/ui";
import { TaskButton } from "@/components/forms";
import { getContext, parseAsOf } from "@/lib/context";
import { getSavedPlan } from "@/lib/db/repo";
import { buildSnapshot } from "@/lib/engine/snapshot";
import { AVOID, EARLY_DATE, FINAL_DATE, evaluateBets, type BetReading, type BetVerdict } from "@/lib/bets";
import { BASE, runPlan } from "@/lib/plan";
import { inr, num } from "@/lib/format";

const LABEL: Record<BetVerdict, string> = { scale: "Scale", change: "Change", stop: "Stop", "too-early": "Too early" };
const KIND: Record<BetVerdict, string> = { scale: "scale", change: "fix", stop: "stop", "too-early": "insufficient-evidence" };

function Reading({ r }: { r: BetReading }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <Badge kind={KIND[r.verdict]}>{LABEL[r.verdict]}</Badge>
      <span className="tabular font-medium">{r.display}</span>
    </span>
  );
}

function IceBar({ label, v }: { label: string; v: number }) {
  return (
    <div className="flex items-center gap-1.5">
      <span className="w-3 text-[10px] font-semibold text-muted">{label}</span>
      <div className="h-1.5 w-14 rounded-full bg-slate-100">
        <div className="h-1.5 rounded-full bg-indigo-500" style={{ width: `${v * 10}%` }} />
      </div>
      <span className="tabular w-4 text-[11px] text-slate-600">{v}</span>
    </div>
  );
}

export default async function BetsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const asOf = parseAsOf((await searchParams).asOf);
  const { raw, snapshot, mode } = await getContext(asOf);
  const saved = await getSavedPlan();
  const bets = evaluateBets(snapshot, buildSnapshot(raw, { asOf: EARLY_DATE }), buildSnapshot(raw, { asOf: FINAL_DATE }), saved);
  const baseVisitors = runPlan(saved?.base ?? BASE).uniqueVisitors;
  const campaigns = raw.campaigns.map((c) => ({ id: c.campaign_id, name: c.campaign_name }));
  const count = (v: BetVerdict) => bets.filter((b) => b.now.verdict === v).length;
  const channelBets = bets.filter((b) => b.key !== "headliner");

  return (
    <div className="space-y-5">
      <PageHeader title="Bets" description={`Five ranked ideas · ICE = impact × confidence × ease · live signals as of ${asOf}`} />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi label="Scale" value={String(count("scale"))} tone="good" sub="signal above the bar" />
        <Kpi label="Change" value={String(count("change"))} tone="warn" sub="between thresholds" />
        <Kpi label="Stop" value={String(count("stop"))} tone="bad" sub="signal below the bar" />
        <Kpi label="Base-case contribution" value={`+${num(channelBets.reduce((a, b) => a + b.contribution.visitors, 0))}`} sub={`of ${num(baseVisitors)} visitors · headliner adds up to +${num(bets.find((b) => b.key === "headliner")?.contribution.visitors ?? 0)}`} />
      </div>

      <div className="space-y-3">
        {bets.map((b) => {
          const action = b.now.verdict === "too-early" ? "Wait for more data before deciding." : b.actions[b.now.verdict];
          return (
            <section key={b.key} className="rounded-xl border border-line bg-panel p-4 shadow-sm">
              <div className="flex flex-wrap items-start gap-3">
                <div className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-slate-900 text-sm font-bold text-white">{b.rank}</div>
                <div className="min-w-0 flex-1">
                  <h2 className="font-semibold leading-snug">{b.name}</h2>
                  <div className="mt-0.5 flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-muted">
                    <span>{b.owner}</span>
                    <span>{inr(b.budget, { compact: true })} · {b.budgetNote}</span>
                    <span className="font-medium text-emerald-700">+{num(b.contribution.visitors)} visitors</span>
                  </div>
                </div>
                <div className="flex w-full items-center gap-3 pl-12 sm:w-auto sm:pl-0">
                  <div className="space-y-0.5" title={b.ice.notes}>
                    <IceBar label="I" v={b.ice.impact} />
                    <IceBar label="C" v={b.ice.confidence} />
                    <IceBar label="E" v={b.ice.ease} />
                  </div>
                  <div className="text-center">
                    <div className="tabular text-lg font-semibold leading-none">{b.score}</div>
                    <div className="text-[10px] text-muted">ICE</div>
                  </div>
                </div>
              </div>

              <div className="mt-3 grid grid-cols-1 gap-2 text-xs md:grid-cols-3">
                <div className="rounded-lg bg-slate-50 p-2.5">
                  <div className="text-muted">{b.indicator.name}</div>
                  <div className="mt-1">
                    <Reading r={b.now} />
                  </div>
                  <div className="mt-1 text-[11px] text-muted">
                    {b.now.baseline && <>{b.now.baseline} · </>}scale {b.indicator.scale} · stop {b.indicator.stop}
                  </div>
                </div>
                <div className="rounded-lg bg-slate-50 p-2.5">
                  <div className="flex items-center gap-1 text-muted">
                    <History size={12} /> 2025 back-test
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-1.5">
                    <span className="text-[11px] text-muted">1 Mar</span>
                    <Reading r={b.backtest.early} />
                    <span className="text-muted">→</span>
                    <span className="text-[11px] text-muted">final</span>
                    <Reading r={b.backtest.final} />
                  </div>
                  <div className="mt-1 text-[11px] text-muted">
                    {b.backtest.held === true ? "Early signal matched the outcome" : b.backtest.held === false ? "Moved after the checkpoint" : "No final reading (pre-event gate)"}
                  </div>
                </div>
                <div className="rounded-lg border border-indigo-100 bg-indigo-50/50 p-2.5">
                  <div className="text-indigo-900/70">Next action</div>
                  <div className="mt-1 text-[13px] font-medium text-indigo-950">{action}</div>
                  {mode === "database" && (
                    <TaskButton
                      label="Task"
                      className="mt-2 rounded-md border border-indigo-200 bg-white px-2 py-0.5 text-[11px] text-indigo-700 hover:bg-indigo-50"
                      campaigns={campaigns}
                      draft={{
                        title: `${LABEL[b.now.verdict].toUpperCase()}: ${b.name.split(":")[0]}`,
                        description: action,
                        campaign_id: b.campaignIds[0] ?? null,
                        owner_id: b.ownerId,
                        priority: b.now.verdict === "stop" ? "high" : "medium",
                        evidence: `${b.indicator.name}: ${b.now.display} (${b.now.baseline}) as of ${asOf}. ${b.now.evidence}`,
                        source: "bets",
                      }}
                    />
                  )}
                </div>
              </div>

              <details className="group mt-2 text-xs">
                <summary className="flex cursor-pointer select-none list-none items-center gap-1 font-medium text-slate-600 [&::-webkit-details-marker]:hidden">
                  <ChevronDown size={14} className="transition-transform group-open:rotate-180" /> Plan, test and risks
                </summary>
                <dl className="mt-2 grid grid-cols-1 gap-x-6 gap-y-2 text-slate-700 sm:grid-cols-[110px_1fr]">
                  <dt className="font-medium text-muted">Concept</dt>
                  <dd>{b.concept}</dd>
                  <dt className="font-medium text-muted">Why it works</dt>
                  <dd>{b.why}</dd>
                  <dt className="font-medium text-muted">Contribution</dt>
                  <dd>
                    +{num(b.contribution.visitors)} unique visitors · {b.contribution.basis}
                  </dd>
                  <dt className="font-medium text-muted">Timeline</dt>
                  <dd>{b.timeline}</dd>
                  <dt className="font-medium text-muted">Test</dt>
                  <dd>{b.test}</dd>
                  <dt className="font-medium text-muted">KPIs</dt>
                  <dd>{b.kpis.join(" · ")}</dd>
                  <dt className="font-medium text-muted">Risks</dt>
                  <dd>{b.risks.join(" · ")}</dd>
                  <dt className="font-medium text-muted">Depends on</dt>
                  <dd>{b.dependsOn}</dd>
                  <dt className="font-medium text-muted">Playbook</dt>
                  <dd className="space-y-0.5">
                    {(["scale", "change", "stop"] as const).map((v) => (
                      <div key={v}>
                        <b>{LABEL[v]}:</b> {b.actions[v]}
                      </div>
                    ))}
                  </dd>
                </dl>
              </details>
            </section>
          );
        })}
      </div>

      <Card title="What we won't fund">
        <ul className="grid grid-cols-1 gap-2 text-xs md:grid-cols-3">
          {AVOID.map((a) => (
            <li key={a.name} className="rounded-lg bg-rose-50/60 p-2.5">
              <div className="font-medium text-rose-900">{a.name}</div>
              <div className="mt-0.5 text-rose-900/70">{a.why}</div>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
