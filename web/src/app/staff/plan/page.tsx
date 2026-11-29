import { Note, PageHeader } from "@/components/ui";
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
        title="CampusFest 2027 · IIT Bombay: how high can we aim?"
        description="10-11 April 2027 · unique verified external visitors"
      />
      <Note>2025 anchors: 89% confirm · 77% show · 35% both days · 6.5% walk-ins · ₹{Math.round(actual.cpa)}/visitor</Note>
      <PlanEditor initial={saved ?? { base: BASE, stretch: STRETCH }} canSave={mode === "database"} actual2025={actual} />
      
    </div>
  );
}
