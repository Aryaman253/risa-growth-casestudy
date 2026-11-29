import { z } from "zod";
import { addSponsorTarget } from "@/lib/db/repo";
import { handle, staffActor } from "@/lib/route";

const S = z.object({ effective_at: z.string(), qualified_brands_goal: z.coerce.number().int().min(0).nullish(), confirmed_partnerships_goal: z.coerce.number().int().min(0).nullish(), target_version: z.string().max(80).optional() });

export async function POST(req: Request) {
  return handle(async () => {
    const actor = await staffActor();
    await addSponsorTarget(S.parse(await req.json()), actor);
    return { ok: true };
  });
}
