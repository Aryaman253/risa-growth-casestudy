"use client";

import clsx from "clsx";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { Bot, Pencil, Trash2 } from "lucide-react";
import { api } from "@/lib/client-api";
import { Modal, TaskForm, TEAM_OPTIONS, type TaskDraft } from "./forms";

export interface TaskView {
  id: number;
  title: string;
  description: string | null;
  campaign_id: string | null;
  owner_id: string | null;
  due_date: string | null;
  status: string;
  priority: string;
  source: string;
  evidence: string | null;
}

const COLS = [
  { k: "todo", t: "To do" },
  { k: "in_progress", t: "In progress" },
  { k: "blocked", t: "Blocked" },
  { k: "done", t: "Done" },
];

export function TaskBoard({ tasks, campaigns, today }: { tasks: TaskView[]; campaigns: { id: string; name: string }[]; today: string }) {
  const router = useRouter();
  const [owner, setOwner] = useState("");
  const [camp, setCamp] = useState("");
  const [editing, setEditing] = useState<TaskDraft | null>(null);
  const cname = new Map(campaigns.map((c) => [c.id, c.name]));
  const oname = new Map(TEAM_OPTIONS.map((o) => [o.id, o.name]));
  const shown = useMemo(() => tasks.filter((t) => (!owner || t.owner_id === owner) && (!camp || t.campaign_id === camp)), [tasks, owner, camp]);

  const move = async (t: TaskView, status: string) => {
    await api(`/api/tasks/${t.id}`, "PATCH", { status });
    router.refresh();
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2 text-sm">
        <select className="rounded-md border border-line bg-white px-2 py-1" value={owner} onChange={(e) => setOwner(e.target.value)}>
          <option value="">All owners</option>
          {TEAM_OPTIONS.map((o) => (
            <option key={o.id} value={o.id}>
              {o.name}
            </option>
          ))}
        </select>
        <select className="rounded-md border border-line bg-white px-2 py-1" value={camp} onChange={(e) => setCamp(e.target.value)}>
          <option value="">All campaigns</option>
          {campaigns.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-4">
        {COLS.map((col) => {
          const items = shown.filter((t) => t.status === col.k);
          return (
            <div key={col.k} className="rounded-xl border border-line bg-slate-50/60 p-2">
              <div className="mb-2 flex items-center justify-between px-1 text-xs font-semibold uppercase tracking-wide text-muted">
                {col.t} <span>{items.length}</span>
              </div>
              <div className="space-y-2">
                {items.map((t) => {
                  const overdue = t.due_date && t.due_date < today && t.status !== "done";
                  return (
                    <div key={t.id} className="rounded-lg border border-line bg-white p-2.5 text-sm shadow-sm">
                      <div className="flex items-start justify-between gap-2">
                        <div className="font-medium leading-snug">{t.title}</div>
                        <div className="flex shrink-0">
                          <button className="p-1 text-muted hover:text-ink" onClick={() => setEditing({ ...t })}>
                            <Pencil size={12} />
                          </button>
                          <button
                            className="p-1 text-muted hover:text-rose-600"
                            onClick={async () => {
                              if (!confirm("Delete task?")) return;
                              await api(`/api/tasks/${t.id}`, "DELETE");
                              router.refresh();
                            }}
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>
                      </div>
                      {t.description && <div className="mt-1 line-clamp-3 text-xs text-slate-600">{t.description}</div>}
                      <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px] text-muted">
                        <span className={clsx("rounded px-1.5 py-0.5", t.priority === "high" ? "bg-rose-50 text-rose-700" : t.priority === "medium" ? "bg-amber-50 text-amber-800" : "bg-slate-100")}>{t.priority}</span>
                        {t.campaign_id && <span className="rounded bg-indigo-50 px-1.5 py-0.5 text-indigo-700">{cname.get(t.campaign_id) ?? t.campaign_id}</span>}
                        <span>{t.owner_id ? oname.get(t.owner_id) ?? t.owner_id : "unassigned"}</span>
                        {t.due_date && <span className={overdue ? "font-semibold text-rose-600" : ""}>due {t.due_date}</span>}
                        {(t.source === "copilot" || t.source === "visitor_bot") && (
                          <span className="inline-flex items-center gap-0.5 text-brand">
                            <Bot size={11} /> {t.source === "copilot" ? "copilot" : "visitor bot"}
                          </span>
                        )}
                      </div>
                      <div className="mt-2 flex flex-wrap gap-1">
                        {COLS.filter((c) => c.k !== t.status).map((c) => (
                          <button key={c.k} onClick={() => move(t, c.k)} className="rounded border border-line px-1.5 py-0.5 text-[11px] text-slate-600 hover:bg-slate-50">
                            → {c.t}
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
      <Modal open={!!editing} onClose={() => setEditing(null)} title="Edit task">
        {editing && <TaskForm initial={editing} campaigns={campaigns} onSaved={() => setEditing(null)} />}
      </Modal>
    </div>
  );
}
