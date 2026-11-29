import { z } from "zod";
import { db } from "@/lib/db/client";
import { requireApiRole } from "@/lib/auth";
import { getAttendee } from "@/lib/attendee";
import { handle } from "@/lib/route";

export async function GET() {
  return handle(async () => {
    const s = await requireApiRole("attendee");
    return getAttendee(s.uid);
  });
}

const P = z.object({ name: z.string().min(2).max(80).optional(), college: z.string().max(120).optional(), city: z.string().max(60).optional(), phone: z.string().max(20).optional() });
export async function PATCH(req: Request) {
  return handle(async () => {
    const s = await requireApiRole("attendee");
    const p = P.parse(await req.json());
    if (Object.keys(p).length) await db()`update app_users set ${db()(p as never)} where id = ${s.uid}`;
    return { ok: true };
  });
}
