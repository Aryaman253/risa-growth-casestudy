"use client";

import clsx from "clsx";
import Link from "next/link";
import { useState } from "react";
import { Ticket, Users } from "lucide-react";

const inp = "w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-100";

async function post(path: string, body: unknown) {
  const r = await fetch(path, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.error ?? `Request failed (${r.status})`);
  return d;
}

export function LoginForm({ role, next, demo }: { role: "staff" | "attendee"; next?: string; demo: { email: string; password: string } }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [opening, setOpening] = useState(false);
  const staff = role === "staff";
  const submit = async () => {
    setBusy(true);
    setErr(null);
    try {
      await post("/api/auth/login", { email, password, role });
      setOpening(true);
      // Full navigation: shows the browser's progress bar and always lands on a fresh, logged-in page.
      window.location.assign(next && next.startsWith(staff ? "/staff" : "/me") ? next : staff ? "/staff" : "/me");
    } catch (e) {
      setErr((e as Error).message);
      setBusy(false);
    }
  };
  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <div className="mb-5 grid grid-cols-2 rounded-full bg-slate-100 p-1 text-sm font-medium">
        <Link href="/login?role=attendee" className={clsx("flex items-center justify-center gap-1.5 rounded-full py-2", !staff ? "bg-white text-orange-600 shadow-sm" : "text-slate-500")}>
          <Ticket size={15} /> Attendee
        </Link>
        <Link href="/login?role=staff" className={clsx("flex items-center justify-center gap-1.5 rounded-full py-2", staff ? "bg-white text-indigo-600 shadow-sm" : "text-slate-500")}>
          <Users size={15} /> Staff
        </Link>
      </div>
      <h1 className="text-2xl font-bold tracking-tight">{staff ? "Staff login" : "Attendee login"}</h1>
      <p className="mt-1 text-sm text-slate-600">{staff ? "Access the Growth Center: funnel analytics, campaigns, tasks and Cora." : "See your QR pass, profile and accommodation."}</p>
      <form
        className="mt-6 space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <input className={inp} type="email" placeholder="Email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        <input className={inp} type="password" placeholder="Password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
        {err && <div className="text-sm text-rose-600">{err}</div>}
        <button disabled={busy || !email || !password} className={clsx("w-full rounded-lg py-2.5 text-sm font-semibold text-white disabled:opacity-50", staff ? "bg-indigo-600 hover:bg-indigo-700" : "bg-gradient-to-r from-orange-500 to-pink-500")}>
          {opening ? (staff ? "Opening Growth Center…" : "Opening your pass…") : busy ? "Signing in…" : "Log in"}
        </button>
      </form>
      <div className="mt-4 rounded-lg border border-dashed border-slate-300 bg-slate-50 p-3 text-xs text-slate-600">
        <div className="font-semibold text-slate-700">Demo access for reviewers</div>
        <div className="mt-1 font-mono">
          {demo.email} / {demo.password}
        </div>
        <button
          type="button"
          onClick={() => {
            setEmail(demo.email);
            setPassword(demo.password);
          }}
          className="mt-2 rounded border border-slate-300 bg-white px-2 py-1 text-xs hover:bg-slate-100"
        >
          Fill demo credentials
        </button>
        {staff && <div className="mt-1 text-slate-500">Every team member (meera@, arjun@, nisha@, dev@, riya@, kabir@campusfest.team) uses the same demo password.</div>}
      </div>
      {!staff && (
        <p className="mt-4 text-sm text-slate-600">
          New here?{" "}
          <Link href="/signup" className="font-semibold text-orange-600 hover:underline">
            Create your pass
          </Link>
        </p>
      )}
    </div>
  );
}

export function SignupForm() {
  const [f, setF] = useState({ name: "", email: "", password: "", attendee_type: "student", college: "", college_email: "", city: "", phone: "", id_card_confirmed: false });
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });
  const student = f.attendee_type === "student";
  const submit = async () => {
    setBusy(true);
    setErr(null);
    try {
      await post("/api/auth/signup", f);
      window.location.assign("/me");
    } catch (e) {
      setErr((e as Error).message);
      setBusy(false);
    }
  };
  return (
    <div className="mx-auto max-w-lg px-4 py-12">
      <h1 className="text-2xl font-bold tracking-tight">Get your CampusFest 2027 pass</h1>
      <p className="mt-1 text-sm text-slate-600">Free for college students after verification. Non-students get free daytime entry and can buy night-concert passes.</p>
      <div className="mt-5 grid grid-cols-2 gap-2">
        {[
          { k: "student", t: "College student", d: "Free entry + concerts" },
          { k: "adult", t: "Not a student (18+)", d: "Free day entry" },
        ].map((o) => (
          <button key={o.k} type="button" onClick={() => setF({ ...f, attendee_type: o.k })} className={clsx("rounded-xl border p-3 text-left", f.attendee_type === o.k ? "border-orange-400 bg-orange-50" : "border-slate-200")}>
            <div className="text-sm font-semibold">{o.t}</div>
            <div className="text-xs text-slate-500">{o.d}</div>
          </button>
        ))}
      </div>
      <form
        className="mt-5 grid gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <input className={inp} placeholder="Full name (as on your ID)" value={f.name} onChange={set("name")} />
        <input className={inp} type="email" placeholder="Email for your account" value={f.email} onChange={set("email")} />
        <input className={inp} type="password" placeholder="Password (min 6 characters)" value={f.password} onChange={set("password")} />
        {student && (
          <>
            <input className={inp} placeholder="College name" value={f.college} onChange={set("college")} />
            <input className={inp} type="email" placeholder="College email (e.g. name@college.ac.in)" value={f.college_email} onChange={set("college_email")} />
            <label className="flex items-start gap-2 rounded-lg bg-slate-50 p-3 text-xs text-slate-600">
              <input type="checkbox" checked={f.id_card_confirmed} onChange={(e) => setF({ ...f, id_card_confirmed: e.target.checked })} className="mt-0.5" />
              I will upload a photo of my college ID card for verification and carry it on the day. (Demo: college emails ending in .ac.in / .edu are verified instantly; others go to manual review.)
            </label>
          </>
        )}
        <div className="grid grid-cols-2 gap-3">
          <input className={inp} placeholder="City" value={f.city} onChange={set("city")} />
          <input className={inp} placeholder="Phone (optional)" value={f.phone} onChange={set("phone")} />
        </div>
        {err && <div className="text-sm text-rose-600">{err}</div>}
        <button disabled={busy} className="rounded-lg bg-gradient-to-r from-orange-500 to-pink-500 py-2.5 text-sm font-semibold text-white disabled:opacity-50">
          {busy ? "Creating your pass…" : "Create my pass"}
        </button>
      </form>
      <p className="mt-4 text-sm text-slate-600">
        Already registered?{" "}
        <Link href="/login?role=attendee" className="font-semibold text-orange-600 hover:underline">
          Log in
        </Link>
      </p>
    </div>
  );
}
