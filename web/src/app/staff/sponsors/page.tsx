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
        title="Sponsorship — CampusFest 2025 pipeline"
        description={
          <>
            Snapshot at end of {asOf} IST · {s.daysToEvent > 0 ? `${s.daysToEvent} days to the fest` : "after the fest"} · targets: <b>{g?.target_version ?? "none effective"}</b>. Brands, attempts, qualified brands and partnerships are different populations
            and are never mixed.
          </>
        }
        right={
          <Link href={`/staff/sponsors/pipeline?asOf=${asOf}`} className="rounded-md bg-brand px-3 py-1.5 text-sm font-medium text-white">
            Open pipeline →
          </Link>
        }
      />
      {mode !== "database" && <Note tone="warn">Read-only mode: showing the original sponsor dataset.</Note>}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <Kpi label="Qualified brands" value={num(T.qualified_brands)} sub={g?.qualified_brands_goal ? `goal ${g.qualified_brands_goal} · ${pct(s.progress.qualified_vs_goal)}` : ""} progress={s.progress.qualified_vs_goal} tone={tone(s.progress.qualified_vs_goal)} />
        <Kpi label="Confirmed partnerships" value={num(T.confirmed)} sub={g?.confirmed_partnerships_goal ? `goal ${g.confirmed_partnerships_goal} · ${pct(s.progress.confirmed_vs_goal)}` : ""} progress={s.progress.confirmed_vs_goal} tone={tone(s.progress.confirmed_vs_goal)} />
        <Kpi label="Confirmed value" value={inr(T.confirmed_value, { compact: true })} sub={`cash ${inr(T.confirmed_cash, { compact: true })} · in-kind ${inr(T.confirmed_in_kind, { compact: true })}`} hint="Reported partnership value — not cash received." />
        <Kpi
          label="Cash collected (recorded)"
          value={inr(T.cash_collected, { compact: true })}
          sub={`expected by fest ${inr(T.expected_cash_by_event, { compact: true })} (assumption)`}
          progress={T.confirmed_cash ? T.cash_collected / T.confirmed_cash : null}
          hint={CASH_ASSUMPTION}
        />
        <Kpi label="Open pipeline" value={inr(T.open_pipeline, { compact: true })} sub={`weighted ${inr(T.weighted_pipeline, { compact: true })} · win rate ${pct(T.win_rate)}`} />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card title="What matters right now" subtitle="From the same engine Cora uses">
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
              • Cash recorded {inr(T.cash_collected)} of {inr(T.confirmed_cash)} confirmed cash — outstanding {inr(T.cash_outstanding)}.
            </li>
            {T.median_days_to_confirm !== null && <li>• Median {T.median_days_to_confirm} days from opportunity to confirmation.</li>}
            {s.owners[0] && (
              <li>
                • Owner load: {s.owners[0].owner_name} owns {s.owners[0].brands} of {T.brands_targeted} brands.
              </li>
            )}
          </ul>
        </Card>
        <Card title="Brand funnel" subtitle="Distinct brands at each step (as of date)" className="lg:col-span-2">
          <div className="space-y-2">
            {s.funnel.map((f, i) => (
              <div key={f.stage} className="grid grid-cols-[104px_1fr_48px] items-center gap-2 sm:grid-cols-[180px_1fr_90px] sm:gap-3 text-sm">
                <div className="text-slate-600">{f.stage}</div>
                <div className="h-6 rounded bg-slate-100">
                  <div className="flex h-6 items-center rounded bg-emerald-500/80 px-2 text-xs font-medium text-white" style={{ width: `${Math.max(4, (f.count / max) * 100)}%` }}>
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
        <div className="scroll-thin overflow-x-auto">
          <table className="w-full min-w-[1100px] text-sm">
            <thead className="text-left text-xs text-muted">
              <tr className="border-b border-line">
                <th className="py-2 pr-3">Campaign</th>
                <th className="pr-3 text-right">Brands</th>
                <th className="pr-3 text-right">Touches</th>
                <th className="pr-3 text-right">Reply rate</th>
                <th className="pr-3 text-right">Positive</th>
                <th className="pr-3 text-right">Meetings</th>
                <th className="pr-3 text-right">Qualified</th>
                <th className="pr-3 text-right">Opps</th>
                <th className="pr-3 text-right">Confirmed</th>
                <th className="pr-3 text-right">Value (cash)</th>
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
                        {c.id} · {c.channel} · {c.owner_name} {c.status !== "active" && <Badge kind={c.status}>{c.status}</Badge>}
                      </div>
                    </td>
                    <td className="tabular pr-3 text-right">{c.brands_touched}</td>
                    <td className="tabular pr-3 text-right">{c.attempts}</td>
                    <td className="tabular pr-3 text-right">{pct(c.reply_rate)}</td>
                    <td className="tabular pr-3 text-right">{c.positive}</td>
                    <td className="tabular pr-3 text-right">{c.meetings_held}</td>
                    <td className="tabular pr-3 text-right">{c.qualified}</td>
                    <td className="tabular pr-3 text-right">{c.opportunities}</td>
                    <td className="tabular pr-3 text-right font-medium">{c.confirmed}</td>
                    <td className="tabular pr-3 text-right">
                      {inr(c.confirmed_value, { compact: true })}
                      <div className="text-[10px] text-muted">{inr(c.confirmed_cash, { compact: true })} cash</div>
                    </td>
                    <td className="tabular pr-3 text-right">{inr(c.open_pipeline, { compact: true })}</td>
                    <td className="pr-3">
                      {v && <Badge kind={v.verdict}>{v.verdict}</Badge>}
                      <div className="mt-1 max-w-[220px] text-[11px] text-muted">{v?.suggested_action}</div>
                    </td>
                    <td>
                      {mode === "database" && v && (
                        <TaskButton
                          label="Task"
                          className="rounded-md border border-line px-2 py-0.5 text-[11px] hover:bg-slate-50"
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
        <Card title="Weekly activity & confirmed value" className="lg:col-span-2">
          <SponsorWeeklyChart data={s.weekly} />
        </Card>
        <Card title="Owner workload" subtitle="Brands owned and live deals">
          <table className="w-full text-xs">
            <thead className="text-left text-muted">
              <tr>
                <th className="py-1">Owner</th>
                <th className="text-right">Brands</th>
                <th className="text-right">Open</th>
                <th className="text-right">Confirmed</th>
                <th className="text-right">Value</th>
              </tr>
            </thead>
            <tbody>
              {s.owners.map((o) => (
                <tr key={o.owner_id} className="border-t border-line">
                  <td className="py-1">{o.owner_name}</td>
                  <td className="tabular text-right">{o.brands}</td>
                  <td className="tabular text-right">{o.open_opps}</td>
                  <td className="tabular text-right">{o.confirmed}</td>
                  <td className="tabular text-right">{inr(o.confirmed_value, { compact: true })}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-2 text-[11px] text-muted">Brand ownership comes from the brand record; deal ownership from the latest opportunity version.</p>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card title="Sponsor ↔ attendee activations" subtitle="Confirmed sponsors funding attendee campaigns (association, not proven uplift)">
          {s.activations.length ? (
            <ul className="space-y-2 text-sm">
              {s.activations.map((a) => (
                <li key={a.activation_id}>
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
          <table className="mb-3 w-full text-xs">
            <tbody>
              {raw.targets.map((t, i) => (
                <tr key={i} className={`border-t border-line ${t === g ? "bg-indigo-50/60 font-medium" : ""}`}>
                  <td className="py-1">{t.target_version}</td>
                  <td>{istDate(t.effective_at)}</td>
                  <td className="text-right">{t.qualified_brands_goal} qualified</td>
                  <td className="text-right">{t.confirmed_partnerships_goal} confirmed</td>
                </tr>
              ))}
            </tbody>
          </table>
          {mode === "database" && <SponsorTargetForm current={{ q: g?.qualified_brands_goal ?? null, c: g?.confirmed_partnerships_goal ?? null }} />}
        </Card>
        <Card title="Definitions">
          <dl className="scroll-thin max-h-72 space-y-1.5 overflow-y-auto text-[11px]">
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
        </Card>
      </div>
    </div>
  );
}
