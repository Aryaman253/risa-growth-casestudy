import { getContext, parseAsOf } from "@/lib/context";
import { handle, staffActor } from "@/lib/route";

export async function GET(req: Request) {
  return handle(async () => {
    await staffActor();
    const asOf = parseAsOf(new URL(req.url).searchParams.get("asOf") ?? undefined);
    const { snapshot, diagnosis, mode } = await getContext(asOf);
    return { mode, snapshot: { ...snapshot, daily: undefined }, diagnosis };
  });
}
