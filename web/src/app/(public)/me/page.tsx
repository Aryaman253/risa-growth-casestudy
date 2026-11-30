import Link from "next/link";
import { notFound } from "next/navigation";
import { Crown, GraduationCap, Moon, ShieldCheck, Ticket } from "lucide-react";
import { ActionButton, QrImage } from "@/components/attendee";
import { getAttendee, PRICES } from "@/lib/attendee";
import { requirePageRole } from "@/lib/auth";

const KIND: Record<string, { t: string; d: string; icon: typeof Ticket; grad: string }> = {
  student_entry: { t: "Student pass", d: "All events + both night concerts · 10-11 April", icon: GraduationCap, grad: "from-orange-500 via-pink-500 to-fuchsia-600" },
  day_entry: { t: "Day entry", d: "Daytime events · 10-11 April", icon: Ticket, grad: "from-sky-500 to-indigo-600" },
  night_concert: { t: "Night-concert pass", d: "Both nights · Gymkhana grounds", icon: Moon, grad: "from-indigo-600 to-violet-800" },
  vip: { t: "VIP pass", d: "VIP entry lane + front zone", icon: Crown, grad: "from-amber-400 to-yellow-600" },
};

export default async function MyPass() {
  const s = await requirePageRole("attendee", "/me");
  const a = await getAttendee(s.uid);
  if (!a) notFound();
  const u = a.user;
  const kinds = new Set(a.passes.map((p) => String(p.kind)));
  const pending = u.verification === "pending";
  const hasStay = a.accommodation.some((b) => b.status === "confirmed");
  // Only offer what the attendee doesn't have yet; hide the section when nothing is left to add.
  const offerNight = u.attendee_type === "adult" && !kinds.has("night_concert");
  const offerVip = !kinds.has("vip");
  const offerStay = u.attendee_type === "student" && !hasStay;
  return (
    <div className="space-y-6">
      {pending && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          <b>Verification pending.</b> Your college email ({String(u.college_email)}) isn&apos;t on an academic domain, so the team will review your college ID manually (usually 24-48 hours). Your QR pass appears once verified.
        </div>
      )}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {a.passes.map((p) => {
          const k = KIND[String(p.kind)] ?? KIND.day_entry;
          return (
            <div key={String(p.id)} className={`overflow-hidden rounded-2xl bg-gradient-to-br ${k.grad} p-5 text-white shadow-lg`}>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 text-sm font-semibold">
                    <k.icon size={16} /> {k.t}
                  </div>
                  <div className="mt-0.5 text-xs text-white/85">{k.d}</div>
                  <div className="mt-4 text-lg font-bold">{String(u.name)}</div>
                  <div className="text-xs text-white/85">{u.attendee_type === "student" ? String(u.college ?? "") : "Non-student · carry government ID"}</div>
                  <div className="mt-3 font-mono text-xs tracking-wider text-white/90">{String(p.code)}</div>
                </div>
                <div className="shrink-0 rounded-xl bg-white p-2">
                  <QrImage value={String(p.qr)} size={128} />
                </div>
              </div>
              <div className="mt-4 flex items-center gap-1.5 text-[11px] text-white/85">
                <ShieldCheck size={13} /> Scan at the IIT Bombay Main Gate{String(p.kind) === "vip" ? " · use the VIP lane at the Gymkhana" : ""} · bring your {u.attendee_type === "student" ? "college ID" : "government ID"}
              </div>
            </div>
          );
        })}
        {pending && (
          <div className="grid place-items-center rounded-2xl border-2 border-dashed border-slate-200 p-8 text-center text-sm text-slate-500">QR pass will appear here after verification.</div>
        )}
      </div>

      {(offerNight || offerVip || offerStay) && (
      <div className="rounded-2xl border border-slate-200 p-5">
        <h2 className="font-semibold">Add-ons</h2>
        <div className="mt-3 grid gap-4 sm:grid-cols-2">
          {offerNight && (
            <div className="rounded-xl bg-slate-50 p-4">
              <div className="flex items-center gap-2 text-sm font-semibold">
                <Moon size={15} /> Night-concert pass · ₹{PRICES.night_concert}/night
              </div>
              <p className="mt-1 text-xs text-slate-600">Required for non-students at the Gymkhana concerts.</p>
              <div className="mt-3">
                <ActionButton path="/api/me/pass" body={{ kind: "night_concert" }} label={`Buy · ₹${PRICES.night_concert} (demo, no charge)`} confirmText="Demo purchase: no real payment is taken. Continue?" />
              </div>
            </div>
          )}
          {offerVip && (
            <div className="rounded-xl bg-slate-50 p-4">
              <div className="flex items-center gap-2 text-sm font-semibold">
                <Crown size={15} /> VIP pass · ₹{PRICES.vip}
              </div>
              <p className="mt-1 text-xs text-slate-600">Dedicated VIP entry lane at the Gymkhana and the front zone.</p>
              <div className="mt-3">
                <ActionButton path="/api/me/pass" body={{ kind: "vip" }} label={`Upgrade · ₹${PRICES.vip} (demo, no charge)`} confirmText="Demo purchase: no real payment is taken. Continue?" />
              </div>
            </div>
          )}
          {offerStay && (
            <div className="rounded-xl bg-slate-50 p-4">
              <div className="text-sm font-semibold">Coming from outside Mumbai?</div>
              <p className="mt-1 text-xs text-slate-600">On-campus accommodation for two nights.</p>
              <Link href="/me/accommodation" className="mt-3 inline-block text-sm font-semibold text-orange-600 hover:underline">
                Book accommodation →
              </Link>
            </div>
          )}
        </div>
      </div>
      )}
    </div>
  );
}
