import { notFound } from "next/navigation";
import { BedDouble, CalendarDays, MapPin, ShieldCheck } from "lucide-react";
import { ActionButton, QrImage } from "@/components/attendee";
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
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <div className="overflow-hidden rounded-2xl bg-gradient-to-br from-emerald-500 via-teal-500 to-cyan-600 p-5 text-white shadow-lg">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-sm font-semibold">
                <BedDouble size={16} /> Campus stay
              </div>
              <div className="mt-0.5 text-xs text-white/85">{Number(active.nights)} nights · 10-12 April</div>
              <div className="mt-4 text-lg font-bold">{String(u.name)}</div>
              <div className="text-xs text-white/85">{String(active.allocation)}</div>
              <div className="mt-3 font-mono text-xs tracking-wider text-white/90">{String(active.code)}</div>
            </div>
            <div className="shrink-0 rounded-xl bg-white p-2">
              <QrImage value={String(active.qr)} size={128} />
            </div>
          </div>
          <div className="mt-4 flex items-center gap-1.5 text-[11px] text-white/85">
            <ShieldCheck size={13} /> Show at the SAC check-in desk from 9:00 on 10 April · bring your college ID
          </div>
        </div>
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-5">
          <div className="flex items-center gap-2 font-semibold text-emerald-800">
            <BedDouble size={18} /> Booking confirmed
          </div>
          <dl className="mt-3 grid gap-2 text-sm">
            <div className="flex items-center gap-2">
              <CalendarDays size={15} className="text-slate-500" /> Check in {String(active.check_in)} · {Number(active.nights)} nights · check out 12 April
            </div>
            <div className="flex items-center gap-2">
              <MapPin size={15} className="text-slate-500" /> {String(active.allocation)}
            </div>
            <div>Paid: ₹{Number(active.amount_inr)} (demo, no real charge)</div>
            <div>Bring: college ID, QR pass, toiletries, a light blanket</div>
          </dl>
          <p className="mt-3 text-xs text-slate-600">Check-in desk at the Student Activity Centre (SAC). Enter campus through the IIT Bombay Main Gate.</p>
          <div className="mt-4">
            <ActionButton path="/api/me/accommodation" method="DELETE" label="Cancel booking" confirmText="Cancel your accommodation booking?" className="rounded-full border border-slate-300 bg-white px-4 py-2 text-sm text-slate-700" />
          </div>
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
              <ActionButton path="/api/me/accommodation" label={`Book 2 nights · ₹${PRICES.accommodation_2n} (demo, no charge)`} confirmText="Demo booking: no real payment is taken. Continue?" />
            </div>
          )}
          <p className="mt-4 text-xs text-slate-500">Coming with your college group? Your contingent leader can book for the whole group.</p>
        </div>
      )}
      {past.length > 0 && <div className="text-xs text-slate-500">Previous bookings: {past.map((b) => `${b.status} (${String(b.created_at).slice(0, 10)})`).join(", ")}</div>}
    </div>
  );
}
