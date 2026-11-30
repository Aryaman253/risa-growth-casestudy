import { db } from "./db/client";
import { ensureAuthTables, passQrPayload } from "./auth";

export const PRICES = { night_concert: 599, vip: 999, accommodation_2n: 900 };

export async function getAttendee(uid: number) {
  await ensureAuthTables();
  const sql = db();
  const u = await sql`select id, email, name, attendee_type, college, college_email, city, phone, verification, created_at from app_users where id = ${uid} and role = 'attendee'`;
  if (!u.length) return null;
  const passes = await sql`select id, kind, code, status, amount_inr, created_at from passes where user_id = ${uid} and status = 'active' order by id`;
  const stays = await sql`select id, nights, to_char(check_in,'YYYY-MM-DD') as check_in, amount_inr, status, allocation, created_at from accommodation_bookings where user_id = ${uid} order by id desc`;
  return {
    user: u[0],
    passes: passes.map((p) => ({ id: Number(p.id), kind: String(p.kind), code: String(p.code), status: String(p.status), amount_inr: Number(p.amount_inr), qr: passQrPayload(String(p.code), uid) })),
    accommodation: stays.map((b) => {
      const code = `CF27-STAY-${String(b.id).padStart(5, "0")}`;
      return { id: Number(b.id), nights: Number(b.nights), check_in: String(b.check_in), amount_inr: Number(b.amount_inr), status: String(b.status), allocation: b.allocation == null ? null : String(b.allocation), created_at: b.created_at as Date, code, qr: passQrPayload(code, uid) };
    }),
  };
}
