import { upsertCampaign } from "@/lib/db/repo";
import { handle, staffActor } from "@/lib/route";
import { CampaignSchema } from "@/lib/schemas";


export async function POST(req: Request) {
  return handle(async () => {
    const c = CampaignSchema.parse(await req.json());
    if (!c.campaign_name) throw new Error("campaign_name is required");
    return { campaign_id: await upsertCampaign(c, await staffActor()) };
  });
}
