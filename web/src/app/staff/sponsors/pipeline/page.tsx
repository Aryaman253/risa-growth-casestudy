import Link from "next/link";
import { Card, Note, PageHeader } from "@/components/ui";
import { OppBoard } from "@/components/OppBoard";
import { parseAsOf } from "@/lib/context";
import { ensureSponsorData, getSponsorRaw } from "@/lib/db/repo";
import { buildSponsorSnapshot, STAGE_WIN_PROB } from "@/lib/sponsor/engine";
import { inr } from "@/lib/format";

export default async function PipelinePage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const asOf = parseAsOf((await searchParams).asOf);
  await ensureSponsorData().catch(() => {});
  const { raw, mode } = await getSponsorRaw();
  const s = buildSponsorSnapshot(raw, asOf);
  const stale = s.opportunities.filter((o) => ["prospecting", "contacted", "proposal_sent", "negotiating"].includes(o.stage) && (o.days_in_stage ?? 0) > 21);
  return (
    <div className="space-y-5">
      <PageHeader
        title="Sponsorship pipeline"
        description={`Every opportunity at its stage as of ${asOf} (latest full-state version). Updating a card appends a version to the history; recording a payment feeds “cash collected”.`}
        right={
          <Link href={`/staff/sponsors?asOf=${asOf}`} className="rounded-md px-3 py-1.5 text-sm text-muted hover:bg-slate-100">
            ← Sponsorship overview
          </Link>
        }
      />
      {mode !== "database" && <Note tone="warn">Read-only mode: connect the database to update opportunities.</Note>}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
        <Card title="Open pipeline">
          <div className="text-2xl font-semibold">{inr(s.totals.open_pipeline, { compact: true })}</div>
          <div className="text-xs text-muted">weighted {inr(s.totals.weighted_pipeline, { compact: true })}</div>
        </Card>
        <Card title="Confirmed">
          <div className="text-2xl font-semibold">{inr(s.totals.confirmed_value, { compact: true })}</div>
          <div className="text-xs text-muted">{s.totals.confirmed} deals</div>
        </Card>
        <Card title="Cash recorded">
          <div className="text-2xl font-semibold">{inr(s.totals.cash_collected, { compact: true })}</div>
          <div className="text-xs text-muted">outstanding {inr(s.totals.cash_outstanding, { compact: true })}</div>
        </Card>
        <Card title="Stalled > 21 days">
          <div className="text-2xl font-semibold text-amber-700">{stale.length}</div>
          <div className="text-xs text-muted">{inr(stale.reduce((a, o) => a + o.proposed_value, 0), { compact: true })} at risk</div>
        </Card>
      </div>
      <OppBoard opps={s.opportunities} asOf={asOf} editable={mode === "database"} />
      <p className="text-[11px] text-muted">
        Weighted pipeline uses assumed win probabilities: {Object.entries(STAGE_WIN_PROB).map(([k, v]) => `${k.replace("_", " ")} ${Math.round(v * 100)}%`).join(", ")}.
      </p>
    </div>
  );
}
