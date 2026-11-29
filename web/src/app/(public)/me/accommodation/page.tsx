import { notFound } from "next/navigation";
import { BedDouble, CalendarDays, MapPin } from "lucide-react";
import { ActionButton } from "@/components/attendee";
import { getAttendee, PRICES } from "@/lib/attendee";
import { requirePageRole } from "@/lib/auth";

export default async function Accommodation() {
  const s = await requirePageRole("attendee", "/me/accommodation");
  const a = await getAttendee(s.uid);
  if (!a) notFound();
  const u = a.user;
  const active = a.accommodation.find((b) => b.status === "confirmed");
  const past = a.accommodation.filter((b) => b.status !== "confirmed");
  return (
    <div className="space-y-5">
      {active ? (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-5">
          <div className="flex items-center gap-2 font-semibold text-emerald-800">
            <BedDouble size={18} /> Booking confirmed
          </div>
          <dl className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
            <div className="flex items-center gap-2">
              <CalendarDays size={15} className="text-slate-500" /> Check in {String(active.check_in)} · {Number(active.nights)} nights · check out 12 April
            </div>
            <div className="flex items-center gap-2">
              <MapPin size={15} className="text-slate-500" /> {String(active.allocation)}
            </div>
            <div>Paid: ₹{Number(active.amount_inr)} (demo, no real charge)</div>
            <div>Bring: college ID, QR pass, toiletries, a light blanket</div>
          </dl>
          <p className="mt-3 text-xs text-slate-600">Check-in desk at the Student Activity Centre (SAC) from 9:00 on 10 April. Enter campus through the IIT Bombay Main Gate.</p>
          <div className="mt-4">
            <ActionButton path="/api/me/accommodation" method="DELETE" label="Cancel booking" confirmText="Cancel your accommodation booking?" className="rounded-full border border-slate-300 bg-white px-4 py-2 text-sm text-slate-700" />
          </div>
        </div>
      ) : (
        <div className="rounded-2xl border border-slate-200 p-5">
          <div className="flex items-center gap-2 font-semibold">
            <BedDouble size={18} /> On-campus accommodation
          </div>
          <p className="mt-1 text-sm text-slate-600">Two nights (10 and 11 April 2027) in IIT Bombay hostels for outstation college students. ₹{PRICES.accommodation_2n} total.</p>
          {u.attendee_type !== "student" ? (
            <p className="mt-3 text-sm text-slate-500">Accommodation is available for verified college students only.</p>
          ) : u.verification !== "verified" ? (
            <p className="mt-3 text-sm text-amber-700">Accommodation opens once your student verification is complete.</p>
          ) : (
            <div className="mt-4">
              <ActionButton path="/api/me/accommodation" label={`Book 2 nights · ₹${PRICES.accommodation_2n} (demo, no charge)`} confirmText="Demo booking — no real payment is taken. Continue?" />
            </div>
          )}
          <p className="mt-4 text-xs text-slate-500">Coming with your college group? Your contingent leader can book for the whole group.</p>
        </div>
      )}
      {past.length > 0 && <div className="text-xs text-slate-500">Previous bookings: {past.map((b) => `${b.status} (${String(b.created_at).slice(0, 10)})`).join(", ")}</div>}
    </div>
  );
}
