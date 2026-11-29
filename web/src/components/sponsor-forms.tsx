"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "@/lib/client-api";
import { btnPrimary, Field, inputCls } from "./forms";

export function SponsorTargetForm({ current }: { current: { q: number | null; c: number | null } }) {
  const router = useRouter();
  const [f, setF] = useState({ effective_at: "2025-03-20T09:00", q: String(current.q ?? ""), c: String(current.c ?? ""), label: "Growth Center revision" });
  const [msg, setMsg] = useState<string | null>(null);
  return (
    <div className="space-y-2">
      <div className="grid grid-cols-2 gap-2">
        <Field label="Effective at (IST)">
          <input type="datetime-local" className={inputCls} value={f.effective_at} onChange={(e) => setF({ ...f, effective_at: e.target.value })} />
        </Field>
        <Field label="Label">
          <input className={inputCls} value={f.label} onChange={(e) => setF({ ...f, label: e.target.value })} />
        </Field>
        <Field label="Qualified brands goal">
          <input type="number" className={inputCls} value={f.q} onChange={(e) => setF({ ...f, q: e.target.value })} />
        </Field>
        <Field label="Confirmed partnerships goal">
          <input type="number" className={inputCls} value={f.c} onChange={(e) => setF({ ...f, c: e.target.value })} />
        </Field>
      </div>
      <button
        className={btnPrimary}
        onClick={async () => {
          try {
            await api("/api/sponsors/targets", "POST", { effective_at: `${f.effective_at}:00+05:30`, qualified_brands_goal: f.q === "" ? null : Number(f.q), confirmed_partnerships_goal: f.c === "" ? null : Number(f.c), target_version: f.label });
            setMsg("Saved.");
            router.refresh();
          } catch (e) {
            setMsg((e as Error).message);
          }
        }}
      >
        Add target version
      </button>
      {msg && <div className="text-xs text-muted">{msg}</div>}
    </div>
  );
}
