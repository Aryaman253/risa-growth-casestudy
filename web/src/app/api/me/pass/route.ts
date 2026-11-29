import { z } from "zod";
import { db } from "@/lib/db/client";
import { passCode, requireApiRole } from "@/lib/auth";
import { PRICES } from "@/lib/attendee";
import { handle } from "@/lib/route";

const S = z.object({ kind: z.enum(["night_concert", "vip"]) });

/** Demo purchase: no real payment is taken. Students' night concerts are included, so only adults buy night passes. */
export async function POST(req: Request) {
  return handle(async () => {
    const s = await requireApiRole("attendee");
    const { kind } = S.parse(await req.json());
    const sql = db();
    const u = await sql`select attendee_type from app_users where id = ${s.uid}`;
    if (kind === "night_concert" && u[0]?.attendee_type === "student") throw new Error("Night concerts are included in your verified student pass");
    const has = await sql`select 1 from passes where user_id = ${s.uid} and kind = ${kind} and status = 'active'`;
    if (has.length) throw new Error("You already have this pass");
    await sql`insert into passes (user_id, kind, code, amount_inr) values (${s.uid}, ${kind}, ${passCode()}, ${PRICES[kind]})`;
    return { ok: true };
  });
}
