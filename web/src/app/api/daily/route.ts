import { addDaily, listDaily } from "@/lib/db/repo";
import { actorOf, handle } from "@/lib/route";
import { DailySchema } from "@/lib/schemas";


export async function GET(req: Request) {
  return handle(async () => ({ rows: await listDaily(new URL(req.url).searchParams.get("campaign") ?? undefined) }));
}

export async function POST(req: Request) {
  return handle(async () => ({ activity_id: await addDaily(DailySchema.parse(await req.json()), actorOf(req)) }));
}
