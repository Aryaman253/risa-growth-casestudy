import { z } from "zod";
import { db } from "@/lib/db/client";
import { ensureAuthTables, setSession, verifyPassword } from "@/lib/auth";
import { handle } from "@/lib/route";

const S = z.object({ email: z.string().email(), password: z.string().min(1), role: z.enum(["staff", "attendee"]) });

export async function POST(req: Request) {
  return handle(async () => {
    const b = S.parse(await req.json());
    await ensureAuthTables();
    const r = await db()`select id, email, name, role, owner_id, password_hash from app_users where lower(email) = ${b.email.toLowerCase()}`;
    const u = r[0];
    if (!u || !verifyPassword(b.password, String(u.password_hash))) throw new Error("Invalid email or password");
    if (u.role !== b.role) throw new Error(b.role === "staff" ? "This account is not a staff account — use Attendee login" : "This is a staff account — use Staff login");
    await setSession({ uid: Number(u.id), role: u.role, name: String(u.name), email: String(u.email), ownerId: (u.owner_id as string) ?? null });
    return { ok: true, role: u.role };
  });
}
