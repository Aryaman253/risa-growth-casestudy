import { z } from "zod";
import { recordPayment } from "@/lib/db/repo";
import { handle, staffActor } from "@/lib/route";

const S = z.object({ opportunity_id: z.string(), amount_inr: z.coerce.number().int().positive(), received_on: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), method: z.string().max(40).optional(), note: z.string().max(300).optional() });

export async function POST(req: Request) {
  return handle(async () => {
    const actor = await staffActor();
    await recordPayment(S.parse(await req.json()), actor);
    return { ok: true };
  });
}
