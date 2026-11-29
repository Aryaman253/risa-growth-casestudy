import { upsertCampaign } from "@/lib/db/repo";
import { handle, staffActor } from "@/lib/route";
import { CampaignSchema } from "@/lib/schemas";

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const { id } = await params;
    const patch = CampaignSchema.parse(await req.json());
    await upsertCampaign({ ...patch, campaign_id: id }, await staffActor());
    return { ok: true };
  });
}
