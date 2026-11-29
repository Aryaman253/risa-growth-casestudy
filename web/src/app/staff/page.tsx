import Link from "next/link";
import { Info } from "lucide-react";
import { Card, Kpi, Note, Badge } from "@/components/ui";
import { CumulativeChart, DailySpendChart } from "@/components/charts";
import { getContext, parseAsOf } from "@/lib/context";
import { inr, num, pct } from "@/lib/format";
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
  const dupes = Object.values(s.duplicatesRemoved).reduce((a, v) => a + v, 0);
  const excluded = Object.values(T.excluded_non_external_admitted).reduce((a, v) => a + v, 0);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <h1 className="mr-1 text-xl font-semibold tracking-tight">Attendee funnel</h1>
        <Badge kind={post ? "done" : "in_progress"}>{s.phase}</Badge>
        <Badge>{s.daysToEvent > 0 ? `${s.daysToEvent} days to event` : `event ${istDate(s.event.event_starts_at)}`}</Badge>
        <Badge>{g?.target_version ?? "no target"}</Badge>
      </div>

      {dbError && <Note tone="warn">Database unavailable, showing the original dataset read-only.</Note>}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <Kpi label={post ? "Verified visitors" : "Projected visitors"} value={num(visitorsShown)} sub={g?.unique_external_visitors_goal ? `goal ${num(g.unique_external_visitors_goal)} · ${pct(visitorsProgress)}` : ""} progress={visitorsProgress} tone={tone(visitorsProgress)} />
        <Kpi label="Registrants" value={num(T.registrants_external)} sub={g?.registration_goal ? `goal ${num(g.registration_goal)} · ${pct(s.progress.registrants_vs_goal)}` : ""} progress={s.progress.registrants_vs_goal} tone={tone(s.progress.registrants_vs_goal)} />
        <Kpi label="Identified" value={num(T.identified_external)} sub={g?.identified_external_people_goal ? `goal ${num(g.identified_external_people_goal)} · ${pct(s.progress.identified_vs_goal)}` : ""} progress={s.progress.identified_vs_goal} tone={tone(s.progress.identified_vs_goal)} />
        <Kpi label="Confirmed" value={num(T.confirmed_external)} sub={`${pct(T.registrants_external ? T.confirmed_external / T.registrants_external : null)} of registrants`} />
        <Kpi label="Spend" value={inr(T.spend, { compact: true })} sub={g?.marketing_budget_inr ? `of ${inr(g.marketing_budget_inr, { compact: true })}` : ""} progress={s.progress.spend_vs_budget} />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card title="Key insights">
          <ul className="space-y-2 text-sm">
            {d.headline.map((h) => (
              <li key={h} className="flex gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand" />
                {h}
              </li>
            ))}
          </ul>
          <Link className="mt-3 inline-block text-xs font-medium text-brand hover:underline" href={`/staff/decisions?asOf=${asOf}`}>
            Decision board →
          </Link>
        </Card>

        <Card title="Funnel" className="lg:col-span-2">
          <div className="space-y-2">
            {d.funnel.map((f, i) => {
              const max = d.funnel[0].count || 1;
              return (
                <div key={f.stage} className="grid grid-cols-[96px_1fr_44px] items-center gap-2 text-sm sm:grid-cols-[170px_1fr_60px] sm:gap-3">
                  <div className="truncate text-slate-600">{f.stage.replace(" (as of date)", "").replace("Identified external people", "Identified").replace("External registrants", "Registrants").replace("Verified unique visitors", "Visitors")}</div>
                  <div className="h-6 rounded bg-slate-100">
                    <div className="flex h-6 items-center rounded bg-indigo-500/80 px-2 text-xs font-medium text-white" style={{ width: `${Math.max(6, (f.count / max) * 100)}%` }}>
                      {num(f.count)}
                    </div>
                  </div>
                  <div className="tabular text-right text-xs text-muted">{i === 0 ? "" : pct(f.conversion_from_prev)}</div>
                </div>
              );
            })}
          </div>
          <div className="mt-3 flex flex-wrap gap-1.5 text-[11px]">
            {[
              ["Impressions", T.impressions],
              ["Clicks", T.clicks],
              ["Sessions", T.landing_page_sessions],
              ["Form starts", T.registration_starts],
            ].map(([k, v]) => (
              <span key={String(k)} className="rounded-full bg-slate-100 px-2.5 py-1 text-slate-600">
                {k} <b className="text-ink">{num(Number(v))}</b>
              </span>
            ))}
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card title="Cumulative vs goal" className="lg:col-span-2">
          <CumulativeChart data={s.daily} goal={g?.registration_goal} eventDate={istDate(s.event.event_starts_at)} />
        </Card>
        <Card title={post ? "Outcome" : "Projection"}>
          <dl className="grid grid-cols-2 gap-y-2 text-sm">
            <dt className="text-muted">Pace</dt>
            <dd className="tabular text-right">{num(s.projection.pace_registrants_per_day, 1)}/day</dd>
            <dt className="text-muted">Registrants</dt>
            <dd className="tabular text-right">{num(s.projection.projected_registrants)}</dd>
            <dt className="text-muted">Confirmed</dt>
            <dd className="tabular text-right">{num(s.projection.projected_confirmed)}</dd>
            <dt className="text-muted">Visitors</dt>
            <dd className="tabular text-right text-lg font-semibold">{num(s.projection.projected_visitors)}</dd>
            <dt className="text-muted">Spend</dt>
            <dd className="tabular text-right">{inr(s.projection.projected_spend, { compact: true })}</dd>
          </dl>
          {!post && (
            <p className="mt-3 flex items-start gap-1.5 text-[11px] text-muted" title={s.projection.assumptions.join(" ")}>
              <Info size={13} className="mt-0.5 shrink-0" /> Assumes {Math.round(s.projection.expected_show_rate * 100)}% show rate and the last 14 days&apos; pace.
            </p>
          )}
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card title="Daily spend & registrants" className="lg:col-span-2">
          <DailySpendChart data={s.daily} />
        </Card>
        <Card title="Data checks" right={<Link href={`/staff/data?asOf=${asOf}`} className="text-xs text-brand hover:underline">Definitions</Link>}>
          <div className="grid grid-cols-2 gap-2 text-xs">
            {[
              ["Duplicates removed", dupes],
              ["Staff/test excluded", excluded],
              ["Walk-ins", T.walk_ins],
              ["Both days", T.both_days_visitors],
              ["Manual only", T.manual_only_visitors],
              ["Denied / pending", T.checkin_records.denied + T.checkin_records.pending_or_unverified],
            ].map(([k, v]) => (
              <div key={String(k)} className="rounded-lg bg-slate-50 px-2.5 py-2">
                <div className="text-muted">{k}</div>
                <div className="tabular text-base font-semibold">{num(Number(v))}</div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
