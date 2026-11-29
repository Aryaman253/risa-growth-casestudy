"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "@/lib/client-api";
import { btnGhost, btnPrimary, Field, inputCls } from "./forms";

function useRun() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const run = async (fn: () => Promise<unknown>, ok: string) => {
    setBusy(true);
    setMsg(null);
    try {
      await fn();
      setMsg({ ok: true, text: ok });
      router.refresh();
    } catch (e) {
      setMsg({ ok: false, text: (e as Error).message });
    } finally {
      setBusy(false);
    }
  };
  return { busy, msg, run };
}

export function SetupPanel({ configured, initialized }: { configured: boolean; initialized: boolean }) {
  const { busy, msg, run } = useRun();
  const [resetTasks, setResetTasks] = useState(false);
  if (!configured)
    return <p className="text-sm text-muted">No DATABASE_URL configured. The app is running read-only on the bundled source pack. Add a Supabase connection string in Vercel (see README) and redeploy.</p>;
  return (
    <div className="space-y-2 text-sm">
      <p className="text-slate-700">{initialized ? "Database is initialised. Resetting reloads the untouched 2025 source pack (including its import-retry duplicates) and discards edits to campaign data." : "Database connected but empty. Initialise to create tables and load the source dataset."}</p>
      {initialized && (
        <label className="flex items-center gap-2 text-xs text-slate-600">
          <input type="checkbox" checked={resetTasks} onChange={(e) => setResetTasks(e.target.checked)} /> also reset tasks
        </label>
      )}
      <button
        className={initialized ? btnGhost : btnPrimary}
        disabled={busy}
        onClick={() => (initialized ? confirm("Reset all campaign data to the original source? Edits will be lost.") : true) && run(() => api("/api/admin/setup", "POST", { resetTasks }), "Done — data reloaded from source.")}
      >
        {busy ? "Working…" : initialized ? "Reset to original dataset" : "Initialise database"}
      </button>
      {msg && <div className={msg.ok ? "text-xs text-emerald-700" : "text-xs text-rose-700"}>{msg.text}</div>}
    </div>
  );
}

export function TargetForm({ current }: { current: Record<string, number | null> }) {
  const { busy, msg, run } = useRun();
  const [t, setT] = useState<Record<string, string>>({
    effective_at: new Date().toISOString().slice(0, 16),
    identified_external_people_goal: String(current.identified_external_people_goal ?? ""),
    registration_goal: String(current.registration_goal ?? ""),
    unique_external_visitors_goal: String(current.unique_external_visitors_goal ?? ""),
    marketing_budget_inr: String(current.marketing_budget_inr ?? ""),
    target_version: "Growth Center revision",
  });
  const set = (k: string) => (e: { target: { value: string } }) => setT({ ...t, [k]: e.target.value });
  return (
    <div className="space-y-2">
      <div className="grid grid-cols-2 gap-2">
        <Field label="Effective at (IST)">
          <input type="datetime-local" className={inputCls} value={t.effective_at} onChange={set("effective_at")} />
        </Field>
        <Field label="Label">
          <input className={inputCls} value={t.target_version} onChange={set("target_version")} />
        </Field>
        <Field label="Identified external goal">
          <input type="number" className={inputCls} value={t.identified_external_people_goal} onChange={set("identified_external_people_goal")} />
        </Field>
        <Field label="Registration goal">
          <input type="number" className={inputCls} value={t.registration_goal} onChange={set("registration_goal")} />
        </Field>
        <Field label="Unique visitors goal">
          <input type="number" className={inputCls} value={t.unique_external_visitors_goal} onChange={set("unique_external_visitors_goal")} />
        </Field>
        <Field label="Marketing budget ₹">
          <input type="number" className={inputCls} value={t.marketing_budget_inr} onChange={set("marketing_budget_inr")} />
        </Field>
      </div>
      <button
        className={btnPrimary}
        disabled={busy}
        onClick={() =>
          run(
            () =>
              api("/api/targets", "POST", {
                ...Object.fromEntries(Object.entries(t).map(([k, v]) => [k, v === "" ? null : k === "target_version" || k === "effective_at" ? v : Number(v)])),
                effective_at: `${t.effective_at}:00+05:30`,
              }),
            "New target version saved — progress bars use it from its effective time.",
          )
        }
      >
        Add target version
      </button>
      {msg && <div className={msg.ok ? "text-xs text-emerald-700" : "text-xs text-rose-700"}>{msg.text}</div>}
    </div>
  );
}

export function RegStatusForm({ defaultDate }: { defaultDate: string }) {
  const { busy, msg, run } = useRun();
  const [rid, setRid] = useState("");
  const [status, setStatus] = useState("cancelled");
  const [at, setAt] = useState(`${defaultDate}T12:00`);
  return (
    <div className="space-y-2">
      <div className="grid grid-cols-3 gap-2">
        <Field label="Registration ID">
          <input className={inputCls} placeholder="R0001" value={rid} onChange={(e) => setRid(e.target.value.trim())} />
        </Field>
        <Field label="New status">
          <select className={inputCls} value={status} onChange={(e) => setStatus(e.target.value)}>
            {["interested", "confirmed", "cancelled", "waitlisted"].map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </Field>
        <Field label="Effective at (IST)">
          <input type="datetime-local" className={inputCls} value={at} onChange={(e) => setAt(e.target.value)} />
        </Field>
      </div>
      <button className={btnGhost} disabled={busy || !rid} onClick={() => run(() => api(`/api/registrations/${rid}/status`, "POST", { status, effective_at: `${at}:00+05:30` }), "Status version appended (full-state history).")}>
        Append status version
      </button>
      {msg && <div className={msg.ok ? "text-xs text-emerald-700" : "text-xs text-rose-700"}>{msg.text}</div>}
    </div>
  );
}
