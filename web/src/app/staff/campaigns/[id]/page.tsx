import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge, Card, Kpi, Note, PageHeader } from "@/components/ui";
import { CampaignDailyChart } from "@/components/charts";
import { CampaignButton, DailyEditor, type DailyRowView } from "@/components/campaign-forms";
import { TaskButton } from "@/components/forms";
import { getContext, parseAsOf } from "@/lib/context";
import { campaignDaily } from "@/lib/engine/snapshot";
import { listDaily, listTasks } from "@/lib/db/repo";
import { inr, num, pct } from "@/lib/format";

export default async function CampaignDetail({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { id } = await params;
  const asOf = parseAsOf((await searchParams).asOf);
  const { raw, snapshot: s, diagnosis: d, mode } = await getContext(asOf);
  const c = s.campaigns.find((x) => x.campaign_id === id);
  const camp = raw.campaigns.find((x) => x.campaign_id === id);
  if (!c || !camp) notFound();
  const x = d.campaigns.find((y) => y.campaign_id === id);
  const post = s.phase === "post-event";
  const series = campaignDaily(raw, id, asOf);
  const rows = mode === "database" ? ((await listDaily(id)) as unknown as DailyRowView[]) : [];
  const tasks = (await listTasks()).filter((t) => t.campaign_id === id);
  const campaigns = raw.campaigns.map((k) => ({ id: k.campaign_id, name: k.campaign_name }));
  const budgetUse = c.budget_inr ? c.spend / c.budget_inr : null;

  return (
    <div className="space-y-5">
      <PageHeader
        title={c.campaign_name}
        description={
          <>
            {c.campaign_id} · {c.channel} · owner <b>{c.owner_name}</b> · <Badge kind={c.status}>{c.status}</Badge>
            <br />
            <span className="text-xs">
              Audience: {camp.target_audience} · Objective: {camp.objective}
            </span>
          </>
        }
        right={
          <div className="flex gap-2">
            <Link href={`/staff/campaigns?asOf=${asOf}`} className="rounded-md px-3 py-1.5 text-sm text-muted hover:bg-slate-100">
              ← All campaigns
            </Link>
            {mode === "database" && (
              <CampaignButton
                label="Edit"
                draft={{ campaign_id: camp.campaign_id, campaign_name: camp.campaign_name, channel: camp.channel, target_audience: camp.target_audience, objective: camp.objective, owner_id: camp.owner_id, status: camp.status, budget_inr: camp.budget_inr, notes: camp.notes }}
              />
            )}
          </div>
        }
      />
      {camp.notes && <Note>Notes: {camp.notes}</Note>}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-6">
        <Kpi label="Net spend" value={inr(c.spend, { compact: true })} sub={c.budget_inr ? `of ${inr(c.budget_inr, { compact: true })} budget` : `${pct(c.share_of_spend)} of all spend`} progress={budgetUse} />
        <Kpi label="Identified" value={num(c.identified)} sub={`${inr(c.cost_per_identified)} each`} />
        <Kpi label="Registrants" value={num(c.registrants)} sub={`${inr(c.cost_per_registrant)} each`} />
        <Kpi label="Confirmed" value={num(c.confirmed)} sub={`${pct(c.registrant_to_confirmed)} of registrants`} />
        <Kpi label="Verified attendees" value={post ? num(c.attended) : "—"} sub={post ? `show rate ${pct(c.show_rate)}` : "after event"} />
        <Kpi label={post ? "₹ / attendee" : "₹ / confirmed"} value={inr(post ? c.cost_per_attendee : c.cost_per_confirmed)} sub={x ? `${x.cost_index?.toFixed(2)}× portfolio` : ""} tone={x?.verdict === "stop" ? "bad" : x?.verdict === "scale" ? "good" : "neutral"} />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card
          title={
            <span className="flex items-center gap-2">
              Diagnosis {x && <Badge kind={x.verdict}>{x.verdict}</Badge>}
            </span>
          }
          subtitle="Rule-based, thresholds on the Decisions page"
          className="lg:col-span-1"
        >
          {x ? (
            <>
              <ul className="space-y-1.5 text-sm">
                {x.evidence.map((e) => (
                  <li key={e} className="text-slate-700">
                    {e}
                  </li>
                ))}
              </ul>
              <div className="mt-3 rounded-lg bg-slate-50 p-3 text-sm">
                <div className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted">Suggested action</div>
                {x.suggested_action}
              </div>
              {mode === "database" && (
                <div className="mt-3">
                  <TaskButton
                    label="Turn into task"
                    campaigns={campaigns}
                    draft={{
                      title: `${x.verdict.toUpperCase()}: ${c.campaign_name} — ${x.bottleneck?.stage ?? "review performance"}`,
                      description: x.suggested_action,
                      campaign_id: c.campaign_id,
                      owner_id: c.owner_id,
                      priority: x.verdict === "stop" || x.verdict === "fix" ? "high" : "medium",
                      evidence: x.evidence.join(" "),
                      source: "decision_board",
                    }}
                  />
                </div>
              )}
            </>
          ) : (
            <p className="text-sm text-muted">No activity yet.</p>
          )}
        </Card>

        <Card title="Stage conversion vs portfolio" className="lg:col-span-2">
          <table className="w-full text-sm">
            <thead className="text-left text-xs text-muted">
              <tr>
                <th className="py-1.5">Stage</th>
                <th className="text-right">This campaign</th>
                <th className="text-right">Portfolio</th>
                <th className="text-right">Index</th>
                <th className="text-right">≈ attendees lost</th>
              </tr>
            </thead>
            <tbody>
              {x?.stages.map((st) => (
                <tr key={st.stage} className="border-t border-line">
                  <td className="py-1.5">
                    {st.stage} {!st.person_level && <span className="text-[10px] text-muted">(anonymous counts)</span>}
                  </td>
                  <td className="tabular text-right">{pct(st.value, 1)}</td>
                  <td className="tabular text-right text-muted">{pct(st.portfolio, 1)}</td>
                  <td className={`tabular text-right ${st.index !== null && st.index < 0.85 ? "font-semibold text-rose-600" : st.index !== null && st.index > 1.1 ? "text-emerald-700" : ""}`}>{st.index?.toFixed(2) ?? "—"}</td>
                  <td className="tabular text-right">{st.attendees_lost !== undefined && st.attendees_lost !== null ? Math.round(st.attendees_lost) : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="mt-3 grid grid-cols-2 gap-2 text-xs text-muted sm:grid-cols-4">
            <div>Nurture emails sent: <b className="text-ink">{num(c.email_sent)}</b></div>
            <div>Opened: <b className="text-ink">{num(c.email_opened)}</b> ({pct(c.email_sent ? c.email_opened / c.email_sent : null)})</div>
            <div>Clicked: <b className="text-ink">{num(c.email_clicked)}</b></div>
            <div>Opted out: <b className="text-ink">{num(c.opted_out)}</b></div>
            <div>Cancelled: <b className="text-ink">{num(c.cancelled)}</b></div>
            <div>Waitlisted: <b className="text-ink">{num(c.waitlisted)}</b></div>
            <div>Still “interested”: <b className="text-ink">{num(c.interested)}</b></div>
            <div>Regs last 7d vs prior: <b className="text-ink">{c.last7_registrants} / {c.prev7_registrants}</b></div>
          </div>
        </Card>
      </div>

      <Card title="Daily spend & new registrants">
        <CampaignDailyChart data={series} />
      </Card>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card title="Marketing ledger & platform counts" subtitle="Edits here change every metric, chart and copilot answer" className="lg:col-span-2">
          {mode === "database" ? <DailyEditor campaignId={id} rows={rows} defaultDate={asOf} /> : <p className="text-sm text-muted">Connect the database to edit.</p>}
        </Card>
        <Card title="Tasks for this campaign" right={mode === "database" ? <TaskButton campaigns={campaigns} draft={{ campaign_id: id, owner_id: c.owner_id }} label="Add" /> : null}>
          {tasks.length ? (
            <ul className="space-y-2 text-sm">
              {tasks.map((t) => (
                <li key={t.id} className="rounded-lg border border-line p-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium">{t.title}</span>
                    <Badge kind={t.status}>{t.status}</Badge>
                  </div>
                  <div className="text-xs text-muted">
                    due {t.due_date ?? "—"} · {t.priority} · {t.source}
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted">No tasks yet.</p>
          )}
        </Card>
      </div>
    </div>
  );
}
