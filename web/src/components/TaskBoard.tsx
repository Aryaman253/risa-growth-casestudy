"use client";

import clsx from "clsx";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { Bot, CalendarDays, Pencil, Trash2 } from "lucide-react";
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
  { k: "in_progress", t: "Doing" },
  { k: "blocked", t: "Blocked" },
  { k: "done", t: "Done" },
];
const PRIORITY_DOT: Record<string, string> = { high: "bg-rose-500", medium: "bg-amber-400", low: "bg-slate-300" };
const initials = (n: string) =>
  n
    .split(" ")
    .map((x) => x[0])
    .join("")
    .slice(0, 2);
const shortDate = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "UTC" });

export function TaskBoard({ tasks, campaigns, today }: { tasks: TaskView[]; campaigns: { id: string; name: string }[]; today: string }) {
  const router = useRouter();
  const [owner, setOwner] = useState("");
  const [tab, setTab] = useState("todo");
  const [open, setOpen] = useState<number | null>(null);
  const [editing, setEditing] = useState<TaskDraft | null>(null);
  const cname = new Map(campaigns.map((c) => [c.id, c.name]));
  const oname = new Map(TEAM_OPTIONS.map((o) => [o.id, o.name]));
  const shown = useMemo(() => tasks.filter((t) => !owner || t.owner_id === owner), [tasks, owner]);

  const move = async (t: TaskView, status: string) => {
    await api(`/api/tasks/${t.id}`, "PATCH", { status });
    router.refresh();
  };

  const card = (t: TaskView) => {
    const overdue = t.due_date && t.due_date < today && t.status !== "done";
    const expanded = open === t.id;
    const name = t.owner_id ? oname.get(t.owner_id) ?? t.owner_id : null;
    return (
      <div key={t.id} className={clsx("rounded-xl border bg-white p-3 text-sm shadow-sm", overdue ? "border-rose-200" : "border-line")}>
        <button className="flex w-full items-start gap-2 text-left" onClick={() => setOpen(expanded ? null : t.id)}>
          <span className={clsx("mt-1.5 h-2 w-2 shrink-0 rounded-full", PRIORITY_DOT[t.priority] ?? "bg-slate-300")} title={`${t.priority} priority`} />
          <span className={clsx("flex-1 font-medium leading-snug", t.status === "done" && "text-muted line-through")}>{t.title}</span>
          {(t.source === "copilot" || t.source === "visitor_bot") && <Bot size={14} className="mt-0.5 shrink-0 text-brand" aria-label="Created by AI" />}
        </button>
        <div className="mt-2 flex items-center gap-2 pl-4 text-[11px] text-muted">
          {name ? (
            <span className="grid h-5 w-5 place-items-center rounded-full bg-indigo-100 text-[9px] font-bold text-indigo-700" title={name}>
              {initials(name)}
            </span>
          ) : (
            <span className="text-slate-400">unassigned</span>
          )}
          {t.due_date && (
            <span className={clsx("flex items-center gap-1", overdue && "font-semibold text-rose-600")}>
              <CalendarDays size={11} /> {shortDate(t.due_date)}
            </span>
          )}
          {t.campaign_id && <span className="truncate rounded bg-slate-100 px-1.5 py-0.5">{cname.get(t.campaign_id) ?? t.campaign_id}</span>}
          <select value={t.status} onChange={(e) => move(t, e.target.value)} className="ml-auto rounded border border-line bg-white px-1 py-0.5 text-[11px]" aria-label="Status">
            {COLS.map((c) => (
              <option key={c.k} value={c.k}>
                {c.t}
              </option>
            ))}
          </select>
        </div>
        {expanded && (
          <div className="mt-2 space-y-2 border-t border-line pt-2 pl-4 text-xs text-slate-600">
            {t.description && <p>{t.description}</p>}
            {t.evidence && <p className="text-muted">Evidence: {t.evidence}</p>}
            <div className="flex gap-2">
              <button className="flex items-center gap-1 rounded border border-line px-2 py-0.5 hover:bg-slate-50" onClick={() => setEditing({ ...t })}>
                <Pencil size={11} /> Edit
              </button>
              <button
                className="flex items-center gap-1 rounded border border-line px-2 py-0.5 text-rose-600 hover:bg-rose-50"
                onClick={async () => {
                  if (!confirm("Delete this task?")) return;
                  await api(`/api/tasks/${t.id}`, "DELETE");
                  router.refresh();
                }}
              >
                <Trash2 size={11} /> Delete
              </button>
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-3">
      <div className="scroll-thin flex gap-1.5 overflow-x-auto pb-1 text-xs">
        <button onClick={() => setOwner("")} className={clsx("shrink-0 rounded-full px-3 py-1", !owner ? "bg-ink text-white" : "bg-slate-100 text-slate-600")}>
          Everyone
        </button>
        {TEAM_OPTIONS.map((o) => (
          <button key={o.id} onClick={() => setOwner(o.id)} className={clsx("shrink-0 rounded-full px-3 py-1", owner === o.id ? "bg-ink text-white" : "bg-slate-100 text-slate-600")}>
            {o.name.split(" ")[0]}
          </button>
        ))}
      </div>

      {/* Phones: status tabs */}
      <div className="md:hidden">
        <div className="mb-2 grid grid-cols-4 rounded-full bg-slate-100 p-1 text-xs font-medium">
          {COLS.map((c) => (
            <button key={c.k} onClick={() => setTab(c.k)} className={clsx("rounded-full py-1.5", tab === c.k ? "bg-white shadow-sm" : "text-slate-500")}>
              {c.t} <span className="text-muted">{shown.filter((t) => t.status === c.k).length}</span>
            </button>
          ))}
        </div>
        <div className="space-y-2">{shown.filter((t) => t.status === tab).map(card)}</div>
      </div>

      {/* Desktop: columns */}
      <div className="hidden gap-3 md:grid md:grid-cols-4">
        {COLS.map((col) => {
          const items = shown.filter((t) => t.status === col.k);
          return (
            <div key={col.k} className="rounded-xl bg-slate-50/70 p-2">
              <div className="mb-2 flex items-center justify-between px-1 text-xs font-semibold uppercase tracking-wide text-muted">
                {col.t} <span>{items.length}</span>
              </div>
              <div className="space-y-2">{items.map(card)}</div>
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
