import { getSavedPlan, savePlan } from "@/lib/db/repo";
import { BASE, STRETCH, type Scenario } from "@/lib/plan";
import { actorOf, handle } from "@/lib/route";

export async function GET() {
  return handle(async () => (await getSavedPlan()) ?? { base: BASE, stretch: STRETCH });
}

export async function PUT(req: Request) {
  return handle(async () => {
    const body = (await req.json()) as { base?: Scenario; stretch?: Scenario; reset?: boolean };
    if (body.reset) {
      await savePlan({ base: BASE, stretch: STRETCH }, actorOf(req));
      return { ok: true };
    }
    if (!body.base?.segments || !body.stretch?.segments) throw new Error("base and stretch scenarios are required");
    await savePlan({ base: body.base, stretch: body.stretch }, actorOf(req));
    return { ok: true };
  });
}
