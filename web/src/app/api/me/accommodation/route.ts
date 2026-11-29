import { db } from "@/lib/db/client";
import { requireApiRole } from "@/lib/auth";
import { PRICES } from "@/lib/attendee";
import { handle } from "@/lib/route";

const HOSTELS = ["Hostel 12", "Hostel 13", "Hostel 14", "Hostel 16", "Hostel 18"];

export async function POST() {
  return handle(async () => {
    const s = await requireApiRole("attendee");
    const sql = db();
    const u = await sql`select attendee_type, verification from app_users where id = ${s.uid}`;
    if (u[0]?.attendee_type !== "student") throw new Error("On-campus accommodation is for verified college students");
    if (u[0]?.verification !== "verified") throw new Error("Accommodation opens once your student verification is complete");
    const has = await sql`select 1 from accommodation_bookings where user_id = ${s.uid} and status = 'confirmed'`;
    if (has.length) throw new Error("You already have a booking");
    const allocation = `${HOSTELS[s.uid % HOSTELS.length]} · common room bedding · room shown at check-in desk`;
    await sql`insert into accommodation_bookings (user_id, nights, amount_inr, allocation) values (${s.uid}, 2, ${PRICES.accommodation_2n}, ${allocation})`;
    return { ok: true };
  });
}

export async function DELETE() {
  return handle(async () => {
    const s = await requireApiRole("attendee");
    await db()`update accommodation_bookings set status = 'cancelled' where user_id = ${s.uid} and status = 'confirmed'`;
    return { ok: true };
  });
}
