import { notFound } from "next/navigation";
import { ProfileForm } from "@/components/attendee";
import { getAttendee } from "@/lib/attendee";
import { requirePageRole } from "@/lib/auth";

export default async function Profile() {
  const s = await requirePageRole("attendee", "/me/profile");
  const a = await getAttendee(s.uid);
  if (!a) notFound();
  const u = a.user;
  const badge = u.verification === "verified" ? "bg-emerald-50 text-emerald-700" : u.verification === "pending" ? "bg-amber-50 text-amber-800" : "bg-slate-100 text-slate-600";
  return (
    <div className="grid grid-cols-1 gap-5 md:grid-cols-[1fr_1.2fr]">
      <div className="rounded-2xl border border-slate-200 p-5 text-sm">
        <div className="text-lg font-semibold">{String(u.name)}</div>
        <div className="text-slate-500">{String(u.email)}</div>
        <dl className="mt-4 space-y-2">
          <div className="flex justify-between gap-3">
            <dt className="text-slate-500">Attendee type</dt>
            <dd>{u.attendee_type === "student" ? "College student" : "Non-student (18+)"}</dd>
          </div>
          {u.attendee_type === "student" && (
            <div className="flex justify-between gap-3">
              <dt className="text-slate-500">College email</dt>
              <dd className="truncate">{String(u.college_email)}</dd>
            </div>
          )}
          <div className="flex justify-between gap-3">
            <dt className="text-slate-500">Verification</dt>
            <dd>
              <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${badge}`}>{String(u.verification).replace("_", " ")}</span>
            </dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-slate-500">Member since</dt>
            <dd>{new Date(String(u.created_at)).toLocaleDateString("en-IN")}</dd>
          </div>
        </dl>
      </div>
      <div className="rounded-2xl border border-slate-200 p-5">
        <h2 className="mb-3 font-semibold">Edit profile</h2>
        <ProfileForm initial={{ name: String(u.name), college: (u.college as string) ?? null, city: (u.city as string) ?? null, phone: (u.phone as string) ?? null }} />
      </div>
    </div>
  );
}
