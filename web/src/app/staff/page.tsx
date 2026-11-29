import Link from "next/link";
import { Card, Kpi, Note, PageHeader, Badge } from "@/components/ui";
import { CumulativeChart, DailySpendChart } from "@/components/charts";
import { getContext, parseAsOf } from "@/lib/context";
import { inr, num, pct, fmtDate } from "@/lib/format";
import { istDate } from "@/lib/engine/normalize";

export default async function Overview({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const asOf = parseAsOf(sp.asOf);
  const { snapshot: s, diagnosis: d, dbError } = await getContext(asOf);
  const T = s.totals;
  const g = s.target;
  const post = s.phase === "post-event";
  const tone = (p: number | null) => (p === null ? "neutral" : p >= 1 ? "good" : p >= 0.9 ? "warn" : "bad");
  const visitorsShown = post ? T.verified_visitors : s.projection.projected_visitors;
  const visitorsProgress = g?.unique_external_visitors_goal ? visitorsShown / g.unique_external_visitors_goal : null;

  return (
    <div className="space-y-5">
      <PageHeader
        title={`${s.event.event_name} — attendee funnel`}
        description={
          <>
            Snapshot at end of {fmtDate(asOf)} IST · phase <Badge>{s.phase}</Badge> ·{" "}
            {s.daysToEvent > 0 ? `${s.daysToEvent} days to event` : `event held ${fmtDate(istDate(s.event.event_starts_at))}`} · targets:{" "}
            <b>{g?.target_version ?? "none effective"}</b>
          </>
        }
      />

      {dbError && <Note tone="warn">Database unavailable ({dbError}) — showing the read-only original dataset. Edits are disabled until it recovers.</Note>}
      {s.coverage.asOfOutsideCoverage && <Note tone="warn">Selected date is outside the source coverage ({s.coverage.start} → {s.coverage.end}).</Note>}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <Kpi
          label={post ? "Verified unique visitors" : "Projected visitors"}
          value={num(visitorsShown)}
          sub={g?.unique_external_visitors_goal ? `goal ${num(g.unique_external_visitors_goal)} · ${pct(visitorsProgress)}${post ? "" : " (projection)"}` : "no goal"}
          progress={visitorsProgress}
          tone={tone(visitorsProgress)}
          hint="Distinct external people admitted + verified (scanner or manual), counted once across both days."
        />
        <Kpi label="External registrants" value={num(T.registrants_external)} sub={g?.registration_goal ? `goal ${num(g.registration_goal)} · ${pct(s.progress.registrants_vs_goal)}` : ""} progress={s.progress.registrants_vs_goal} tone={tone(s.progress.registrants_vs_goal)} />
        <Kpi label="Identified external people" value={num(T.identified_external)} sub={g?.identified_external_people_goal ? `goal ${num(g.identified_external_people_goal)} · ${pct(s.progress.identified_vs_goal)}` : ""} progress={s.progress.identified_vs_goal} tone={tone(s.progress.identified_vs_goal)} />
        <Kpi label="Confirmed registrants" value={num(T.confirmed_external)} sub={`${pct(T.registrants_external ? T.confirmed_external / T.registrants_external : null)} of registrants`} />
        <Kpi
          label="Net marketing spend"
          value={inr(T.spend, { compact: true })}
          sub={g?.marketing_budget_inr ? `of ${inr(g.marketing_budget_inr, { compact: true })} · window ${pct(s.progress.campaign_window_elapsed)} elapsed` : ""}
          progress={s.progress.spend_vs_budget}
          tone={s.progress.spend_vs_budget !== null && s.progress.spend_vs_budget > s.progress.campaign_window_elapsed + 0.1 ? "warn" : "neutral"}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card title="What matters right now" subtitle="Generated from the same engine the copilot uses" className="lg:col-span-1">
          <ul className="space-y-2 text-sm">
            {d.headline.map((h) => (
              <li key={h} className="flex gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand" />
                {h}
              </li>
            ))}
          </ul>
          <div className="mt-4 text-xs text-muted">
            <Link className="text-brand hover:underline" href={`/staff/decisions?asOf=${asOf}`}>
              Open decision board →
            </Link>
          </div>
        </Card>

        <Card title="Funnel (person-level, external only)" subtitle="Anonymous reach/clicks shown separately — they are not people" className="lg:col-span-2">
          <div className="space-y-2">
            {d.funnel.map((f, i) => {
              const max = d.funnel[0].count || 1;
              return (
                <div key={f.stage} className="grid grid-cols-[104px_1fr_64px] items-center gap-2 sm:grid-cols-[180px_1fr_110px] sm:gap-3 text-sm">
                  <div className="text-slate-600">{f.stage}</div>
                  <div className="h-6 rounded bg-slate-100">
                    <div className="flex h-6 items-center rounded bg-indigo-500/80 px-2 text-xs font-medium text-white" style={{ width: `${Math.max(4, (f.count / max) * 100)}%` }}>
                      {num(f.count)}
                    </div>
                  </div>
                  <div className="tabular text-right text-xs text-muted">{i === 0 ? "" : `${pct(f.conversion_from_prev, 1)} of prev.`}</div>
                </div>
              );
            })}
          </div>
          <div className="mt-4 grid grid-cols-2 gap-2 text-xs text-muted sm:grid-cols-4">
            <div>Impressions <b className="text-ink">{num(T.impressions)}</b></div>
            <div>Clicks <b className="text-ink">{num(T.clicks)}</b></div>
            <div>Landing sessions <b className="text-ink">{num(T.landing_page_sessions)}</b></div>
            <div>Form starts <b className="text-ink">{num(T.registration_starts)}</b></div>
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card title="Cumulative funnel vs registration goal" className="lg:col-span-2">
          <CumulativeChart data={s.daily} goal={g?.registration_goal} eventDate={istDate(s.event.event_starts_at)} />
        </Card>
        <Card title={post ? "Outcome" : "Projection to event day"} subtitle={s.projection.method}>
          <dl className="grid grid-cols-2 gap-y-2 text-sm">
            <dt className="text-muted">Registrant pace</dt>
            <dd className="tabular text-right">{num(s.projection.pace_registrants_per_day, 1)}/day</dd>
            <dt className="text-muted">Registrants at event</dt>
            <dd className="tabular text-right">{num(s.projection.projected_registrants)}</dd>
            <dt className="text-muted">Confirmed at event</dt>
            <dd className="tabular text-right">{num(s.projection.projected_confirmed)}</dd>
            <dt className="text-muted">Visitors</dt>
            <dd className="tabular text-right font-semibold">{num(s.projection.projected_visitors)}</dd>
            <dt className="text-muted">Spend</dt>
            <dd className="tabular text-right">{inr(s.projection.projected_spend)}</dd>
          </dl>
          {s.projection.assumptions.length > 0 && (
            <div className="mt-3 space-y-1">
              {s.projection.assumptions.map((a) => (
                <Note key={a}>Assumption: {a}</Note>
              ))}
            </div>
          )}
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card title="Daily spend & new registrants" className="lg:col-span-2">
          <DailySpendChart data={s.daily} />
        </Card>
        <Card title="Data quality & definitions" subtitle="How the traps in the source are handled">
          <ul className="space-y-1.5 text-xs text-slate-700">
            <li>Import-retry duplicates removed: {Object.entries(s.duplicatesRemoved).filter(([, v]) => v > 0).map(([k, v]) => `${k} ${v}`).join(", ") || "none"}.</li>
            <li>Admitted non-external people excluded: {Object.entries(T.excluded_non_external_admitted).map(([k, v]) => `${k} ${v}`).join(", ") || "none"}.</li>
            <li>Check-in records: {num(T.checkin_records.admitted_verified)} admitted+verified, {num(T.checkin_records.denied)} denied, {num(T.checkin_records.pending_or_unverified)} pending/unverified (never counted).</li>
            <li>Walk-ins (verified, no registration): {num(T.walk_ins)}. Manual-only visitors: {num(T.manual_only_visitors)}; manual + scanner overlap (counted once): {num(T.manual_and_scanner_visitors)}.</li>
            <li>Visitors by day: {Object.entries(T.visitors_by_day).map(([k, v]) => `${fmtDate(k)} ${num(v)}`).join(" · ") || "—"}; both days: {num(T.both_days_visitors)}.</li>
            <li>Vendor credits netted off spend: {inr(T.spend_credits)}.</li>
          </ul>
          <Link href={`/staff/data?asOf=${asOf}`} className="mt-3 inline-block text-xs text-brand hover:underline">
            All metric definitions →
          </Link>
        </Card>
      </div>
    </div>
  );
}
