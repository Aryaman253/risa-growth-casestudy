import Link from "next/link";
import { Badge, Card, Kpi, Note, PageHeader } from "@/components/ui";
import { SponsorWeeklyChart } from "@/components/charts";
import { TaskButton } from "@/components/forms";
import { SponsorTargetForm } from "@/components/sponsor-forms";
import { parseAsOf } from "@/lib/context";
import { ensureSponsorData, getSponsorRaw } from "@/lib/db/repo";
import { buildSponsorSnapshot, CASH_ASSUMPTION, diagnoseSponsor, SP_THRESHOLDS, SPONSOR_DEFINITIONS } from "@/lib/sponsor/engine";
import { inr, num, pct } from "@/lib/format";
import { istDate } from "@/lib/engine/normalize";

export default async function SponsorsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const asOf = parseAsOf((await searchParams).asOf);
  await ensureSponsorData().catch(() => {});
  const { raw, mode } = await getSponsorRaw();
  const s = buildSponsorSnapshot(raw, asOf);
  const verdicts = new Map(diagnoseSponsor(s).map((v) => [v.id, v]));
  const T = s.totals;
  const g = s.target;
  const tone = (p: number | null) => (p === null ? "neutral" : p >= 1 ? "good" : p >= 0.85 ? "warn" : "bad");
  const max = s.funnel[0]?.count || 1;
  const warm = s.campaigns.filter((c) => verdicts.get(c.id)?.verdict === "scale").map((c) => c.name);
  const cold = s.campaigns.filter((c) => verdicts.get(c.id)?.verdict === "stop").map((c) => c.name);
  const coldBrands = s.campaigns.filter((c) => verdicts.get(c.id)?.verdict === "stop").reduce((a, c) => a + c.brands_touched, 0);
  const coldAttempts = s.campaigns.filter((c) => verdicts.get(c.id)?.verdict === "stop").reduce((a, c) => a + c.attempts, 0);
  const campaignsForTasks = raw.campaigns.map((c) => ({ id: c.id, name: c.name }));

  return (
    <div className="space-y-5">
      <PageHeader
        title="Sponsorship: CampusFest 2025 pipeline"
        description={<>As of {asOf} · {g?.target_version ?? "no target"}</>}
        right={
          <Link href={`/staff/sponsors/pipeline?asOf=${asOf}`} className="rounded-md bg-brand px-3 py-1.5 text-sm font-medium text-white">
            Open pipeline →
          </Link>
        }
      />
      {mode !== "database" && <Note tone="warn">Read-only mode: showing the original sponsor dataset.</Note>}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi label="Qualified brands" value={num(T.qualified_brands)} sub={g?.qualified_brands_goal ? `goal ${g.qualified_brands_goal} · ${pct(s.progress.qualified_vs_goal)}` : ""} progress={s.progress.qualified_vs_goal} tone={tone(s.progress.qualified_vs_goal)} />
        <Kpi label="Confirmed partnerships" value={num(T.confirmed)} sub={g?.confirmed_partnerships_goal ? `goal ${g.confirmed_partnerships_goal} · ${pct(s.progress.confirmed_vs_goal)}` : ""} progress={s.progress.confirmed_vs_goal} tone={tone(s.progress.confirmed_vs_goal)} />
        <Kpi
          label="Confirmed value"
          value={inr(T.confirmed_value, { compact: true })}
          sub={`${inr(T.confirmed_cash, { compact: true })} cash · ${inr(T.cash_collected, { compact: true })} collected`}
          progress={T.confirmed_cash ? T.cash_collected / T.confirmed_cash : null}
          hint={`Reported partnership value, not cash received. ${CASH_ASSUMPTION}`}
        />
        <Kpi label="Open pipeline" value={inr(T.open_pipeline, { compact: true })} sub={`weighted ${inr(T.weighted_pipeline, { compact: true })} · win rate ${pct(T.win_rate)}`} />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card title="Key insights">
          <ul className="space-y-2 text-sm">
            {g?.confirmed_partnerships_goal && (
              <li>
                • {T.confirmed} of {g.confirmed_partnerships_goal} partnerships confirmed{s.phase === "pre-event" ? `; projection ${s.projection.projected_confirmed} using assumed stage win rates.` : "."}
              </li>
            )}
            {warm.length > 0 && <li>• Warm channels convert: {warm.join(", ")} lead on confirmed value per brand touched.</li>}
            {cold.length > 0 && (
              <li>
                • {cold.join(", ")}: {num(coldBrands)} brands and {num(coldAttempts)} touches with no confirmed partnership.
              </li>
            )}
            <li>
              • Cash recorded {inr(T.cash_collected)} of {inr(T.confirmed_cash)} confirmed cash: outstanding {inr(T.cash_outstanding)}.
            </li>
            {T.median_days_to_confirm !== null && <li>• Median {T.median_days_to_confirm} days from opportunity to confirmation.</li>}
            {s.owners[0] && (
              <li>
                • Owner load: {s.owners[0].owner_name} owns {s.owners[0].brands} of {T.brands_targeted} brands.
              </li>
            )}
          </ul>
        </Card>
        <Card title="Brand funnel" className="lg:col-span-2">
          <div className="space-y-2">
            {s.funnel.map((f, i) => (
              <div key={f.stage} className="grid grid-cols-[104px_1fr_48px] items-center gap-2 sm:grid-cols-[180px_1fr_90px] sm:gap-3 text-sm">
                <div className="text-slate-600">{f.stage}</div>
                <div className="flex h-6 justify-center rounded bg-slate-100">
                  <div className="flex h-6 min-w-[2.25rem] items-center justify-center rounded bg-emerald-500/80 px-2 text-xs font-medium text-white" style={{ width: `${Math.max(4, (f.count / max) * 100)}%` }}>
                    {num(f.count)}
                  </div>
                </div>
                <div className="tabular text-right text-xs text-muted">{i === 0 ? "" : pct(s.funnel[i - 1].count ? f.count / s.funnel[i - 1].count : null)}</div>
              </div>
            ))}
          </div>
          <div className="mt-3 text-xs text-muted">
            Qualification status (latest version): {Object.entries(s.qualification).map(([k, v]) => `${k} ${v}`).join(" · ")} · {num(T.attempts)} root touches · {num(T.replies)} replies · {num(T.opt_outs)} opt-outs
          </div>
        </Card>
      </div>

      <Card title="Acquisition campaigns" subtitle={`Verdict uses confirmed value per brand touched vs portfolio (scale ≥ ${SP_THRESHOLDS.scaleIndex}×; stop = 0 confirmed after ≥ ${SP_THRESHOLDS.stopIfZeroConfirmedAfterBrands} brands)`}>
        <div className="space-y-2 md:hidden">
          {s.campaigns.map((c) => {
            const v = verdicts.get(c.id);
            return (
              <div key={c.id} className="rounded-lg border border-line p-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-medium">{c.name}</div>
                    <div className="text-xs text-muted">
                      {c.channel} · {c.owner_name}
                    </div>
                  </div>
                  {v && <Badge kind={v.verdict}>{v.verdict}</Badge>}
                </div>
                <div className="mt-2 grid grid-cols-4 gap-2 text-xs">
                  {(
                    [
                      ["Brands", String(c.brands_touched)],
                      ["Reply", pct(c.reply_rate)],
                      ["Signed", String(c.confirmed)],
                      ["Value", inr(c.confirmed_value, { compact: true })],
                    ] as [string, string][]
                  ).map(([k, val]) => (
                    <div key={k}>
                      <div className="text-muted">{k}</div>
                      <div className="tabular font-medium">{val}</div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
        <div className="scroll-thin hidden overflow-x-auto md:block">
          <table className="w-full min-w-[860px] text-sm">
            <thead className="text-left text-xs text-muted">
              <tr className="border-b border-line">
                <th className="py-2 pr-3">Campaign</th>
                <th className="pr-3 text-right">Brands</th>
                <th className="pr-3 text-right">Touches</th>
                <th className="pr-3 text-right">Reply rate</th>
                <th className="pr-3 text-right">Qualified</th>
                <th className="pr-3 text-right">Confirmed</th>
                <th className="pr-3 text-right">Value</th>
                <th className="pr-3 text-right">Open</th>
                <th className="pr-3">Verdict</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {s.campaigns.map((c) => {
                const v = verdicts.get(c.id);
                return (
                  <tr key={c.id} className="border-b border-line align-top last:border-0">
                    <td className="py-2 pr-3">
                      <div className="font-medium">{c.name}</div>
                      <div className="text-xs text-muted">
                        {c.channel} · {c.owner_name} {c.status !== "active" && <Badge kind={c.status}>{c.status}</Badge>}
                      </div>
                    </td>
                    <td className="tabular py-2 pr-3 text-right">{c.brands_touched}</td>
                    <td className="tabular py-2 pr-3 text-right">{c.attempts}</td>
                    <td className="tabular py-2 pr-3 text-right">{pct(c.reply_rate)}</td>
                    <td className="tabular py-2 pr-3 text-right">{c.qualified}</td>
                    <td className="tabular py-2 pr-3 text-right font-medium">{c.confirmed}</td>
                    <td className="tabular whitespace-nowrap py-2 pr-3 text-right">
                      {inr(c.confirmed_value, { compact: true })}
                      <div className="text-[10px] text-muted">{inr(c.confirmed_cash, { compact: true })} cash</div>
                    </td>
                    <td className="tabular whitespace-nowrap py-2 pr-3 text-right">{inr(c.open_pipeline, { compact: true })}</td>
                    <td className="py-2 pr-3">{v && <span title={v.suggested_action}><Badge kind={v.verdict}>{v.verdict}</Badge></span>}</td>
                    <td className="py-2">
                      {mode === "database" && v && (
                        <TaskButton
                          label="Task"
                          className="whitespace-nowrap rounded-md border border-line px-2 py-0.5 text-[11px] hover:bg-slate-50"
                          campaigns={campaignsForTasks}
                          draft={{ title: `${v.verdict.toUpperCase()}: ${c.name} (sponsorship)`, description: v.suggested_action, owner_id: raw.campaigns.find((k) => k.id === c.id)?.owner_id, priority: v.verdict === "stop" || v.verdict === "fix" ? "high" : "medium", evidence: v.evidence.join(" "), source: "decision_board" }}
                        />
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card title="Weekly activity" className="lg:col-span-2">
          <SponsorWeeklyChart data={s.weekly} />
        </Card>
        <Card title="Owner workload" subtitle="Bar = brands owned; number = confirmed value">
          <div className="space-y-3">
            {s.owners.map((o) => {
              const maxB = Math.max(1, ...s.owners.map((x) => x.brands));
              return (
                <div key={o.owner_id} className="text-xs">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="font-medium text-ink">{o.owner_name}</span>
                    <span className="tabular font-semibold text-emerald-700">{inr(o.confirmed_value, { compact: true })}</span>
                  </div>
                  <div className="mt-1 flex h-2.5 overflow-hidden rounded-full bg-slate-100">
                    <div className="h-2.5 rounded-full bg-emerald-500/80" style={{ width: `${(o.brands / maxB) * 100}%` }} />
                  </div>
                  <div className="mt-0.5 text-muted">
                    {o.brands} brands · {o.open_opps} open · {o.confirmed} confirmed
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card title="Confirmed value by campaign">
          <div className="space-y-2.5">
            {[...s.campaigns]
              .sort((a, b) => b.confirmed_value - a.confirmed_value)
              .map((c) => {
                const maxV = Math.max(1, ...s.campaigns.map((x) => x.confirmed_value));
                return (
                  <div key={c.id} className="text-xs">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="truncate text-slate-700">{c.name}</span>
                      <span className="tabular shrink-0 font-semibold">{inr(c.confirmed_value, { compact: true })}</span>
                    </div>
                    <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-slate-100">
                      <div className={`h-2.5 rounded-full ${c.confirmed_value ? "bg-emerald-500/80" : ""}`} style={{ width: `${(c.confirmed_value / maxV) * 100}%` }} />
                    </div>
                  </div>
                );
              })}
          </div>
        </Card>
        <Card title="Sponsor ↔ attendee activations" subtitle="Confirmed sponsors funding attendee campaigns (association, not proven uplift)">
          {s.activations.length ? (
            <ul className="space-y-2 text-sm">
              {s.activations.map((a) => (
                <li key={a.activation_id} className="rounded-lg bg-slate-50 px-3 py-2">
                  <b>{a.brand_name}</b> →{" "}
                  {a.attendee_campaign_id ? (
                    <Link className="text-brand hover:underline" href={`/staff/campaigns/${a.attendee_campaign_id}?asOf=${asOf}`}>
                      {a.attendee_campaign_name}
                    </Link>
                  ) : (
                    a.attendee_campaign_name
                  )}
                  <div className="text-xs text-muted">linked {istDate(a.linked_at)}</div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted">No activations linked by this date.</p>
          )}
        </Card>
        <Card title="Targets (versioned)">
          <div className="space-y-2">
            {raw.targets.map((t, i) => (
              <div key={i} className={`rounded-lg px-3 py-2 text-xs ${t === g ? "bg-emerald-50 ring-1 ring-emerald-200" : "bg-slate-50"}`}>
                <div className="flex justify-between gap-2 font-medium">
                  <span>{t.target_version}</span>
                  <span className="text-muted">{istDate(t.effective_at)}</span>
                </div>
                <div className="mt-0.5 text-slate-600">
                  {t.qualified_brands_goal} qualified · {t.confirmed_partnerships_goal} confirmed
                </div>
              </div>
            ))}
          </div>
          {mode === "database" && (
            <details className="mt-3">
              <summary className="cursor-pointer select-none text-xs font-medium text-brand">Add a target version</summary>
              <div className="mt-2">
                <SponsorTargetForm current={{ q: g?.qualified_brands_goal ?? null, c: g?.confirmed_partnerships_goal ?? null }} />
              </div>
            </details>
          )}
        </Card>
      </div>

      <details className="rounded-xl border border-line bg-panel px-4 py-3 text-[11px]">
        <summary className="cursor-pointer select-none text-xs font-medium text-muted">Metric definitions</summary>
        <dl className="mt-2 grid grid-cols-1 gap-x-6 gap-y-1.5 md:grid-cols-2">
          {Object.entries(SPONSOR_DEFINITIONS).map(([k, v]) => (
            <div key={k}>
              <dt className="font-mono text-slate-800">{k}</dt>
              <dd className="text-slate-600">{v}</dd>
            </div>
          ))}
          <div>
            <dt className="font-mono text-slate-800">expected_cash_by_event</dt>
            <dd className="text-slate-600">{CASH_ASSUMPTION}</dd>
          </div>
        </dl>
      </details>
    </div>
  );
}
