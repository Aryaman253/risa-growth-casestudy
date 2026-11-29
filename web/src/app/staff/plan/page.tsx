import { Card, Note, PageHeader } from "@/components/ui";
import { PlanEditor } from "@/components/PlanEditor";
import { getContext } from "@/lib/context";
import { getSavedPlan } from "@/lib/db/repo";
import { BASE, STRETCH } from "@/lib/plan";

export default async function PlanPage() {
  const { snapshot: s, mode } = await getContext("2025-04-20");
  const saved = await getSavedPlan();
  const actual = { visitors: s.totals.verified_visitors, spend: s.totals.spend, cpa: s.totals.spend / Math.max(1, s.totals.verified_visitors) };
  return (
    <div className="space-y-5">
      <PageHeader
        title="CampusFest 2027 · IIT Bombay — how high can we aim?"
        description="Two-day fest, April 2027. Unit: unique verified external visitors (same definition as the 2025 dashboard). Rates are anchored on 2025 measured conversion; audience sizes on sourced figures; everything else is an editable, labelled assumption."
      />
      <Note>
        Evidence anchors from 2025: registered→confirmed 89%, confirmed→attended 77% (referrals/college/community 86–92%, paid social &amp; creators 59–60%), 35% of visitors came both days, walk-ins 6.5%,
        blended ₹{Math.round(actual.cpa)} per visitor. IIT-B context: Mood Indigo reports 1.46–1.63 lakh footfall across its days, so 25k/day is within what the campus already absorbs.
      </Note>
      <PlanEditor initial={saved ?? { base: BASE, stretch: STRETCH }} canSave={mode === "database"} actual2025={actual} />
      <Card title="Why this unit and not 'footfall'">
        <p className="text-sm text-slate-700">
          Fest footfall numbers are usually unaudited entry counts across days. We plan and report unique verified external visitors (admitted + verified, counted once), and translate to per-day visits using the measured
          both-days share — so the slide number, the dashboard and the gate scanners all agree.
        </p>
      </Card>
    </div>
  );
}
