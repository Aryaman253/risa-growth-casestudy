import { addDaily, listDaily } from "@/lib/db/repo";
import { handle, staffActor } from "@/lib/route";
import { DailySchema } from "@/lib/schemas";


export async function GET(req: Request) {
  return handle(async () => {
    await staffActor();
    return { rows: await listDaily(new URL(req.url).searchParams.get("campaign") ?? undefined) };
  });
}

export async function POST(req: Request) {
  return handle(async () => ({ activity_id: await addDaily(DailySchema.parse(await req.json()), await staffActor()) }));
}
