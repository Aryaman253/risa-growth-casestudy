import { z } from "zod";
import { addOpportunityVersion } from "@/lib/db/repo";
import { handle, staffActor } from "@/lib/route";

const S = z.object({
  stage: z.enum(["prospecting", "contacted", "proposal_sent", "negotiating", "partner_confirmed", "lost", "withdrawn"]),
  proposed_value_inr: z.coerce.number().int().min(0).nullish(),
  confirmed_value_inr: z.coerce.number().int().min(0).nullish(),
  owner_id: z.string().max(10).nullish(),
  effective_at: z.string().min(10),
});

/** Appends a new full-state opportunity version (history is never overwritten). */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const actor = await staffActor();
    const { id } = await params;
    await addOpportunityVersion(id, S.parse(await req.json()), actor);
    return { ok: true };
  });
}
