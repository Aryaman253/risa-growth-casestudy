"use client";

import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { Plus, X } from "lucide-react";
import { api } from "@/lib/client-api";

export const TEAM_OPTIONS = [
  { id: "T00", name: "Aryaman Pillai" },
  { id: "T01", name: "Riya Kapoor" },
  { id: "T02", name: "Kabir Shah" },
  { id: "T03", name: "Meera Iyer" },
  { id: "T04", name: "Arjun Verma" },
  { id: "T05", name: "Nisha Rao" },
  { id: "T06", name: "Dev Malhotra" },
];

export const inputCls = "w-full rounded-md border border-line bg-white px-2.5 py-1.5 text-sm outline-none focus:border-indigo-400";
export const btnPrimary = "rounded-md bg-brand px-3 py-1.5 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50";
export const btnGhost = "rounded-md border border-line bg-white px-3 py-1.5 text-sm text-slate-700 hover:bg-slate-50";

export function Modal({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-slate-900/30 p-4 pt-[10vh]" onClick={onClose}>
      <div className="w-full max-w-lg rounded-xl bg-white shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-line px-4 py-3">
          <h3 className="text-sm font-semibold">{title}</h3>
          <button onClick={onClose} className="rounded p-1 hover:bg-slate-100">
            <X size={16} />
          </button>
        </div>
        <div className="p-4">{children}</div>
      </div>
    </div>
  );
}

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-medium text-slate-600">{label}</span>
      {children}
      {hint && <span className="mt-0.5 block text-[11px] text-muted">{hint}</span>}
    </label>
  );
}

export interface TaskDraft {
  id?: number;
  title?: string;
  description?: string | null;
  campaign_id?: string | null;
  owner_id?: string | null;
  due_date?: string | null;
  status?: string;
  priority?: string;
  evidence?: string | null;
  source?: string;
}

export function TaskForm({ initial, campaigns, onSaved }: { initial: TaskDraft; campaigns: { id: string; name: string }[]; onSaved: () => void }) {
  const [t, setT] = useState<TaskDraft>({ status: "todo", priority: "medium", ...initial });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const router = useRouter();
  const set = (k: keyof TaskDraft) => (e: { target: { value: string } }) => setT({ ...t, [k]: e.target.value });
  const save = async () => {
    setBusy(true);
    setErr(null);
    try {
      const body = { ...t, id: undefined, due_date: t.due_date || null, campaign_id: t.campaign_id || null, owner_id: t.owner_id || null };
      if (t.id) await api(`/api/tasks/${t.id}`, "PATCH", body);
      else await api("/api/tasks", "POST", body);
      onSaved();
      router.refresh();
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="space-y-3">
      <Field label="Title">
        <input className={inputCls} value={t.title ?? ""} onChange={set("title")} />
      </Field>
      <Field label="Description">
        <textarea className={inputCls} rows={3} value={t.description ?? ""} onChange={set("description")} />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Campaign">
          <select className={inputCls} value={t.campaign_id ?? ""} onChange={set("campaign_id")}>
            <option value="">— none —</option>
            {campaigns.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Owner">
          <select className={inputCls} value={t.owner_id ?? ""} onChange={set("owner_id")}>
            <option value="">— unassigned —</option>
            {TEAM_OPTIONS.map((o) => (
              <option key={o.id} value={o.id}>
                {o.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Due date">
          <input type="date" className={inputCls} value={t.due_date ?? ""} onChange={set("due_date")} />
        </Field>
        <Field label="Priority">
          <select className={inputCls} value={t.priority} onChange={set("priority")}>
            <option value="high">high</option>
            <option value="medium">medium</option>
            <option value="low">low</option>
          </select>
        </Field>
        <Field label="Status">
          <select className={inputCls} value={t.status} onChange={set("status")}>
            <option value="todo">todo</option>
            <option value="in_progress">in progress</option>
            <option value="blocked">blocked</option>
            <option value="done">done</option>
          </select>
        </Field>
      </div>
      {t.evidence && <div className="rounded-md bg-slate-50 p-2 text-xs text-slate-600">Evidence: {t.evidence}</div>}
      {err && <div className="text-xs text-rose-700">{err}</div>}
      <div className="flex justify-end">
        <button className={btnPrimary} disabled={busy || !(t.title ?? "").trim()} onClick={save}>
          {busy ? "Saving…" : t.id ? "Save task" : "Create task"}
        </button>
      </div>
    </div>
  );
}

export function TaskButton({ draft, campaigns, label = "Create task", className }: { draft: TaskDraft; campaigns: { id: string; name: string }[]; label?: string; className?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button className={className ?? btnGhost} onClick={() => setOpen(true)}>
        <span className="inline-flex items-center gap-1">
          <Plus size={14} /> {label}
        </span>
      </button>
      <Modal open={open} onClose={() => setOpen(false)} title={draft.id ? "Edit task" : "New task"}>
        <TaskForm initial={draft} campaigns={campaigns} onSaved={() => setOpen(false)} />
      </Modal>
    </>
  );
}
