import Link from "next/link";
import { Info } from "lucide-react";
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
  const unitCost = (c: (typeof s.campaigns)[number]) => (post ? c.cost_per_attendee : c.cost_per_confirmed);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Campaigns"
        description={`As of ${asOf} · attribution = recorded source`}
        right={mode === "database" ? <CampaignButton draft={{}} label="New campaign" /> : null}
      />
      {mode !== "database" && <Note tone="warn">Read-only mode: connect the database (Data & Audit → Setup) to create or edit campaigns.</Note>}
      {!post && (
        <div className="flex flex-wrap items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
          <Info size={14} className="shrink-0" />
          <span>Before the fest (12 Apr 2025), so attendance and show rate don&apos;t exist yet. Verdicts use cost per confirmed registrant.</span>
          <Link href="/staff/campaigns?asOf=2025-04-20" className="font-semibold underline">
            See final results
          </Link>
        </div>
      )}

      <Card title="Campaign performance">
        {/* Phones: one card per campaign */}
        <div className="space-y-2 md:hidden">
          {s.campaigns.map((c) => {
            const x = dx.get(c.campaign_id);
            const stats: [string, string][] = [
              ["Spend", inr(c.spend, { compact: true })],
              ["Registrants", num(c.registrants)],
              ["Confirmed", num(c.confirmed)],
              ...(post ? ([["Attended", num(c.attended)], ["Show rate", pct(c.show_rate)]] as [string, string][]) : ([["Confirm rate", pct(c.registrant_to_confirmed)]] as [string, string][])),
              [post ? "₹/attendee" : "₹/confirmed", inr(unitCost(c))],
            ];
            return (
              <Link key={c.campaign_id} href={`/staff/campaigns/${c.campaign_id}?asOf=${asOf}`} className="block rounded-lg border border-line p-3 active:bg-slate-50">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-medium text-ink">{c.campaign_name}</div>
                    <div className="text-xs text-muted">{c.owner_name}</div>
                  </div>
                  {x && <Badge kind={x.verdict}>{x.verdict}</Badge>}
                </div>
                <div className="mt-2 grid grid-cols-3 gap-x-2 gap-y-1.5 text-xs">
                  {stats.map(([k, v]) => (
                    <div key={k}>
                      <div className="text-muted">{k}</div>
                      <div className="tabular font-medium text-ink">{v}</div>
                    </div>
                  ))}
                </div>
                {x?.bottleneck && <div className="mt-2 text-[11px] text-slate-600">Weak spot: {x.bottleneck.stage}</div>}
              </Link>
            );
          })}
          <div className="rounded-lg bg-slate-50 px-3 py-2 text-xs text-muted">
            Unattributed (walk-ins / no campaign): {num(s.unattributed.identified)} identified{post ? ` · ${num(s.unattributed.visitors)} visitors` : ""}
          </div>
        </div>

        {/* Tablets and desktop: full table */}
        <div className="scroll-thin hidden overflow-x-auto md:block">
          <table className={`w-full text-sm ${post ? "min-w-[1000px]" : "min-w-[860px]"}`}>
            <thead className="text-left text-xs text-muted">
              <tr className="border-b border-line">
                <th className="py-2 pr-3">Campaign</th>
                <th className="pr-3">Owner</th>
                <th className="pr-3 text-right">Net spend</th>
                <th className="pr-3 text-right">Identified</th>
                <th className="pr-3 text-right">Registrants</th>
                <th className="pr-3 text-right">Confirmed</th>
                {post && <th className="pr-3 text-right">Attended</th>}
                {post && <th className="pr-3 text-right">Show rate</th>}
                <th className="pr-3 text-right">₹/registrant</th>
                <th className="pr-3 text-right">{post ? "₹/attendee" : "₹/confirmed"}</th>
                <th className="pr-3">Verdict</th>
                <th>Weak spot</th>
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
                    <td className="whitespace-nowrap pr-3 text-xs">{c.owner_name}</td>
                    <td className="tabular pr-3 text-right">{inr(c.spend)}</td>
                    <td className="tabular pr-3 text-right">{num(c.identified)}</td>
                    <td className="tabular pr-3 text-right">{num(c.registrants)}</td>
                    <td className="tabular pr-3 text-right">{num(c.confirmed)}</td>
                    {post && <td className="tabular pr-3 text-right">{num(c.attended)}</td>}
                    {post && <td className="tabular pr-3 text-right">{pct(c.show_rate)}</td>}
                    <td className="tabular pr-3 text-right">{inr(c.cost_per_registrant)}</td>
                    <td className="tabular pr-3 text-right font-medium">{inr(unitCost(c))}</td>
                    <td className="pr-3">{x && <Badge kind={x.verdict}>{x.verdict}</Badge>}</td>
                    <td className="text-xs text-muted">{x?.bottleneck?.stage ?? "-"}</td>
                  </tr>
                );
              })}
              <tr className="bg-slate-50 text-xs text-muted">
                <td className="py-2 pr-3" colSpan={3}>
                  Unattributed (walk-ins / no campaign)
                </td>
                <td className="tabular pr-3 text-right">{num(s.unattributed.identified)}</td>
                <td colSpan={2} />
                {post && <td className="tabular pr-3 text-right">{num(s.unattributed.visitors)}</td>}
                <td colSpan={post ? 5 : 4} />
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
