import { getSponsorRaw, ensureSponsorData } from "@/lib/db/repo";
import { buildSponsorSnapshot, diagnoseSponsor } from "@/lib/sponsor/engine";
import { parseAsOf } from "@/lib/context";
import { handle, staffActor } from "@/lib/route";

export async function GET(req: Request) {
  return handle(async () => {
    await staffActor();
    await ensureSponsorData();
    const asOf = parseAsOf(new URL(req.url).searchParams.get("asOf") ?? undefined);
    const { raw, mode } = await getSponsorRaw();
    const snapshot = buildSponsorSnapshot(raw, asOf);
    return { mode, snapshot, verdicts: diagnoseSponsor(snapshot) };
  });
}
