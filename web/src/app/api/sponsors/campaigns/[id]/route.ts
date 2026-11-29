import { z } from "zod";
import { updateSponsorCampaign } from "@/lib/db/repo";
import { handle, staffActor } from "@/lib/route";

const S = z.object({ status: z.enum(["active", "paused", "stopped", "planned"]).optional(), notes: z.string().max(1000).nullish(), owner_id: z.string().max(10).nullish() });

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const actor = await staffActor();
    await updateSponsorCampaign((await params).id, S.parse(await req.json()), actor);
    return { ok: true };
  });
}
