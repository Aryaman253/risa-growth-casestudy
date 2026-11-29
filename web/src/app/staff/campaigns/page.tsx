import Link from "next/link";
import { Badge, Card, Note, PageHeader } from "@/components/ui";
import { CampaignCostChart } from "@/components/charts";
import { CampaignButton } from "@/components/campaign-forms";
import { getContext, parseAsOf } from "@/lib/context";
import { inr, num, pct } from "@/lib/format";

export default async function CampaignsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const asOf = parseAsOf((await searchParams).asOf);
  const { snapshot: s, diagnosis: d, mode } = await getContext(asOf);
  const post = s.phase === "post-event";
  const dx = new Map(d.campaigns.map((c) => [c.campaign_id, c]));
  const costLabel = post ? "Cost per verified attendee" : "Cost per confirmed registrant";

  return (
    <div className="space-y-5">
      <PageHeader
        title="Campaigns"
        description={`Per-campaign funnel from anonymous activity to verified attendance, as of ${asOf}. Attribution = recorded acquisition source on the registration (not causal impact).`}
        right={mode === "database" ? <CampaignButton draft={{}} label="New campaign" /> : null}
      />
      {mode !== "database" && <Note tone="warn">Read-only mode: connect the database (Data & Audit → Setup) to create or edit campaigns.</Note>}
      <Card title="Campaign performance" subtitle={post ? "Post-event: verdicts use cost per verified attendee" : "Pre-event: verdicts use cost per confirmed registrant (show rate not yet observable)"}>
        <div className="scroll-thin overflow-x-auto">
          <table className="w-full min-w-[1100px] text-sm">
            <thead className="text-left text-xs text-muted">
              <tr className="border-b border-line">
                <th className="py-2 pr-3">Campaign</th>
                <th className="pr-3">Owner</th>
                <th className="pr-3 text-right">Net spend</th>
                <th className="pr-3 text-right">Clicks</th>
                <th className="pr-3 text-right">Identified</th>
                <th className="pr-3 text-right">Registrants</th>
                <th className="pr-3 text-right">Confirmed</th>
                <th className="pr-3 text-right">Attended</th>
                <th className="pr-3 text-right">Show rate</th>
                <th className="pr-3 text-right">₹/registrant</th>
                <th className="pr-3 text-right">{post ? "₹/attendee" : "₹/confirmed"}</th>
                <th className="pr-3">Verdict</th>
                <th>Bottleneck</th>
              </tr>
            </thead>
            <tbody>
              {s.campaigns.map((c) => {
                const x = dx.get(c.campaign_id);
                return (
                  <tr key={c.campaign_id} className="border-b border-line last:border-0 hover:bg-slate-50">
                    <td className="py-2 pr-3">
                      <Link href={`/staff/campaigns/${c.campaign_id}?asOf=${asOf}`} className="font-medium text-ink hover:text-brand">
                        {c.campaign_name}
                      </Link>
                      <div className="text-xs text-muted">
                        {c.campaign_id} · {c.channel} {c.status !== "active" && <Badge kind={c.status}>{c.status}</Badge>}
                      </div>
                    </td>
                    <td className="pr-3 text-xs">{c.owner_name}</td>
                    <td className="tabular pr-3 text-right">{inr(c.spend)}</td>
                    <td className="tabular pr-3 text-right">{num(c.clicks)}</td>
                    <td className="tabular pr-3 text-right">{num(c.identified)}</td>
                    <td className="tabular pr-3 text-right">{num(c.registrants)}</td>
                    <td className="tabular pr-3 text-right">{num(c.confirmed)}</td>
                    <td className="tabular pr-3 text-right">{post ? num(c.attended) : "—"}</td>
                    <td className="tabular pr-3 text-right">{pct(c.show_rate)}</td>
                    <td className="tabular pr-3 text-right">{inr(c.cost_per_registrant)}</td>
                    <td className="tabular pr-3 text-right font-medium">{inr(post ? c.cost_per_attendee : c.cost_per_confirmed)}</td>
                    <td className="pr-3">{x && <Badge kind={x.verdict}>{x.verdict}</Badge>}</td>
                    <td className="text-xs text-muted">{x?.bottleneck?.stage ?? "—"}</td>
                  </tr>
                );
              })}
              <tr className="bg-slate-50 text-xs text-muted">
                <td className="py-2 pr-3">Unattributed (walk-ins / no campaign)</td>
                <td />
                <td />
                <td />
                <td className="tabular pr-3 text-right">{num(s.unattributed.identified)}</td>
                <td />
                <td />
                <td className="tabular pr-3 text-right">{post ? num(s.unattributed.visitors) : "—"}</td>
                <td colSpan={5} />
              </tr>
            </tbody>
          </table>
        </div>
      </Card>
      <Card title={costLabel} subtitle="Red line = portfolio average. Lower is better.">
        <CampaignCostChart metricLabel={costLabel} data={d.campaigns.map((c) => ({ name: c.campaign_name, cost: c.cost, portfolio: c.portfolio_cost }))} />
      </Card>
    </div>
  );
}
