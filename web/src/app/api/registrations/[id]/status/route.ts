import { z } from "zod";
import { setRegistrationStatus } from "@/lib/db/repo";
import { actorOf, handle } from "@/lib/route";

const S = z.object({ status: z.enum(["interested", "confirmed", "cancelled", "waitlisted"]), effective_at: z.string() });

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const { id } = await params;
    const b = S.parse(await req.json());
    await setRegistrationStatus(id, b.status, b.effective_at, actorOf(req));
    return { ok: true };
  });
}
