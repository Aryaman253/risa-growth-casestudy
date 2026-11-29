import { z } from "zod";
import { addTargetVersion } from "@/lib/db/repo";
import { handle, staffActor } from "@/lib/route";

const S = z.object({
  effective_at: z.string(),
  identified_external_people_goal: z.coerce.number().int().min(0).nullish(),
  registration_goal: z.coerce.number().int().min(0).nullish(),
  unique_external_visitors_goal: z.coerce.number().int().min(0).nullish(),
  marketing_budget_inr: z.coerce.number().int().min(0).nullish(),
  target_version: z.string().max(80).optional(),
});

export async function POST(req: Request) {
  return handle(async () => {
    await addTargetVersion(S.parse(await req.json()), await staffActor());
    return { ok: true };
  });
}
