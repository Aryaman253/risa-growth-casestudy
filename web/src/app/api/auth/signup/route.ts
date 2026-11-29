import { z } from "zod";
import { db } from "@/lib/db/client";
import { ensureAuthTables, hashPassword, isAcademicEmail, passCode, setSession } from "@/lib/auth";
import { handle } from "@/lib/route";

const S = z.object({
  name: z.string().min(2).max(80),
  email: z.string().email().max(120),
  password: z.string().min(6).max(100),
  attendee_type: z.enum(["student", "adult"]),
  college: z.string().max(120).optional(),
  college_email: z.string().email().max(120).optional().or(z.literal("")),
  city: z.string().max(60).optional(),
  phone: z.string().max(20).optional(),
  id_card_confirmed: z.boolean().optional(),
});

/** Attendee sign-up. Students are free after college-email + college-ID verification; adults get free day entry. */
export async function POST(req: Request) {
  return handle(async () => {
    const b = S.parse(await req.json());
    await ensureAuthTables();
    const sql = db();
    const exists = await sql`select 1 from app_users where lower(email) = ${b.email.toLowerCase()}`;
    if (exists.length) throw new Error("An account with this email already exists — log in instead");
    let verification = "not_required";
    if (b.attendee_type === "student") {
      if (!b.college || !b.college_email) throw new Error("College name and college email are required for a free student pass");
      if (!b.id_card_confirmed) throw new Error("Please confirm you will upload your college ID card");
      verification = isAcademicEmail(b.college_email) ? "verified" : "pending";
    }
    const r = await sql`insert into app_users (email, password_hash, role, name, attendee_type, college, college_email, city, phone, verification)
      values (${b.email}, ${hashPassword(b.password)}, 'attendee', ${b.name}, ${b.attendee_type}, ${b.college ?? null}, ${b.college_email || null}, ${b.city ?? null}, ${b.phone ?? null}, ${verification}) returning id`;
    const uid = Number(r[0].id);
    await sql`insert into passes (user_id, kind, code, status) values (${uid}, ${b.attendee_type === "student" ? "student_entry" : "day_entry"}, ${passCode()}, ${verification === "pending" ? "pending" : "active"})`;
    await setSession({ uid, role: "attendee", name: b.name, email: b.email, ownerId: null });
    return { ok: true, verification };
  });
}
