"use client";

import clsx from "clsx";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { Bot, CalendarDays, GripVertical, Pencil, Trash2 } from "lucide-react";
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

type Filter = "" | "open" | "overdue" | "high" | "ai";
const isAI = (t: TaskView) => t.source === "copilot" || t.source === "visitor_bot";

export function TaskBoard({ tasks, campaigns, today }: { tasks: TaskView[]; campaigns: { id: string; name: string }[]; today: string }) {
  const router = useRouter();
  const [owner, setOwner] = useState("");
  const [filter, setFilter] = useState<Filter>("");
  // Optimistic status changes (drag or dropdown) until the server refresh lands.
  const [moved, setMoved] = useState<Record<number, string>>({});
  const [drag, setDrag] = useState<{ id: number; title: string; x: number; y: number; over: string | null } | null>(null);
  const dragRef = useRef(drag);
  dragRef.current = drag;
  useEffect(() => setMoved({}), [tasks]);
  const [tab, setTab] = useState("todo");
  const [open, setOpen] = useState<number | null>(null);
  const [editing, setEditing] = useState<TaskDraft | null>(null);
  const cname = new Map(campaigns.map((c) => [c.id, c.name]));
  const oname = new Map(TEAM_OPTIONS.map((o) => [o.id, o.name]));
  const all = useMemo(() => tasks.map((t) => (moved[t.id] ? { ...t, status: moved[t.id] } : t)), [tasks, moved]);
  const isOverdue = (t: TaskView) => !!t.due_date && t.due_date < today && t.status !== "done";
  const FILTERS: { k: Filter; label: string; test: (t: TaskView) => boolean; on: string; off: string }[] = [
    { k: "open", label: "Open", test: (t) => t.status !== "done", on: "bg-slate-700 text-white", off: "bg-slate-100 text-slate-700" },
    { k: "overdue", label: "Overdue", test: isOverdue, on: "bg-rose-600 text-white", off: "bg-rose-50 text-rose-700" },
    { k: "high", label: "High priority", test: (t) => t.priority === "high" && t.status !== "done", on: "bg-amber-500 text-white", off: "bg-amber-50 text-amber-800" },
    { k: "ai", label: "From AI", test: isAI, on: "bg-indigo-600 text-white", off: "bg-indigo-50 text-indigo-700" },
  ];
  const byOwner = useMemo(() => all.filter((t) => !owner || t.owner_id === owner), [all, owner]);
  const active = FILTERS.find((f) => f.k === filter);
  const shown = active ? byOwner.filter(active.test) : byOwner;

  const move = async (t: TaskView, status: string) => {
    if (t.status === status) return;
    setMoved((m) => ({ ...m, [t.id]: status }));
    try {
      await api(`/api/tasks/${t.id}`, "PATCH", { status });
    } catch {
      setMoved((m) => ({ ...m, [t.id]: t.status }));
    }
    router.refresh();
  };

  // Pointer-based drag: works with mouse and touch. Drop targets carry data-drop="<status>".
  const target = (x: number, y: number) => (document.elementFromPoint(x, y)?.closest("[data-drop]") as HTMLElement | null)?.dataset.drop ?? null;
  const startDrag = (e: React.PointerEvent, t: TaskView) => {
    e.preventDefault();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    setDrag({ id: t.id, title: t.title, x: e.clientX, y: e.clientY, over: null });
  };
  const onDragMove = (e: React.PointerEvent) => {
    if (!dragRef.current) return;
    setDrag({ ...dragRef.current, x: e.clientX, y: e.clientY, over: target(e.clientX, e.clientY) });
  };
  const endDrag = (e: React.PointerEvent) => {
    const d = dragRef.current;
    setDrag(null);
    if (!d) return;
    const to = target(e.clientX, e.clientY);
    const t = all.find((x) => x.id === d.id);
    if (to && t) {
      move(t, to);
      setTab(to);
    }
  };

  const card = (t: TaskView) => {
    const overdue = t.due_date && t.due_date < today && t.status !== "done";
    const expanded = open === t.id;
    const name = t.owner_id ? oname.get(t.owner_id) ?? t.owner_id : null;
    return (
      <div key={t.id} className={clsx("rounded-xl border bg-white p-3 text-sm shadow-sm transition-opacity", overdue ? "border-rose-200" : "border-line", drag?.id === t.id && "opacity-40")}>
        <div className="flex items-start gap-1">
        <button
          type="button"
          aria-label="Drag to another column"
          title="Drag to another column"
          className="-ml-1 mt-0.5 shrink-0 cursor-grab touch-none rounded p-0.5 text-slate-300 hover:bg-slate-100 hover:text-slate-500 active:cursor-grabbing"
          onPointerDown={(e) => startDrag(e, t)}
          onPointerMove={onDragMove}
          onPointerUp={endDrag}
          onPointerCancel={() => setDrag(null)}
        >
          <GripVertical size={14} />
        </button>
        <button className="flex w-full min-w-0 items-start gap-2 text-left" onClick={() => setOpen(expanded ? null : t.id)}>
          <span className={clsx("mt-1.5 h-2 w-2 shrink-0 rounded-full", PRIORITY_DOT[t.priority] ?? "bg-slate-300")} title={`${t.priority} priority`} />
          <span className={clsx("flex-1 font-medium leading-snug", t.status === "done" && "text-muted line-through")}>{t.title}</span>
          {isAI(t) && <Bot size={14} className="mt-0.5 shrink-0 text-brand" aria-label="Created by AI" />}
        </button>
        </div>
        <div className="mt-2 flex min-w-0 items-center gap-2 pl-8 text-[11px] text-muted">
          {name ? (
            <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-indigo-100 text-[9px] font-bold text-indigo-700" title={name}>
              {initials(name)}
            </span>
          ) : (
            <span className="shrink-0 text-slate-400">unassigned</span>
          )}
          {t.due_date && (
            <span className={clsx("flex shrink-0 items-center gap-1 whitespace-nowrap", overdue && "font-semibold text-rose-600")}>
              <CalendarDays size={11} /> {shortDate(t.due_date)}
            </span>
          )}
          <select value={t.status} onChange={(e) => move(t, e.target.value)} className="ml-auto shrink-0 rounded border border-line bg-white px-1 py-0.5 text-[11px]" aria-label="Status">
            {COLS.map((c) => (
              <option key={c.k} value={c.k}>
                {c.t}
              </option>
            ))}
          </select>
        </div>
        {t.campaign_id && (
          <div className="mt-1.5 pl-8">
            <span className="inline-block max-w-full truncate rounded bg-slate-100 px-1.5 py-0.5 text-[11px] text-slate-600">{cname.get(t.campaign_id) ?? t.campaign_id}</span>
          </div>
        )}
        {expanded && (
          <div className="mt-2 space-y-2 border-t border-line pt-2 pl-8 text-xs text-slate-600">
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
      <div className="flex flex-wrap gap-2 text-xs">
        {FILTERS.map((f) => {
          const n = byOwner.filter(f.test).length;
          const on = filter === f.k;
          return (
            <button key={f.k} onClick={() => setFilter(on ? "" : f.k)} aria-pressed={on} className={clsx("rounded-full px-3 py-1 transition-colors", on ? f.on : f.off)}>
              {f.label} <b>{n}</b>
            </button>
          );
        })}
        {filter && (
          <button onClick={() => setFilter("")} className="rounded-full px-2 py-1 text-muted underline">
            Clear
          </button>
        )}
      </div>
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
            <button key={c.k} data-drop={c.k} onClick={() => setTab(c.k)} className={clsx("rounded-full py-1.5 transition-colors", tab === c.k ? "bg-white shadow-sm" : "text-slate-500", drag?.over === c.k && "bg-indigo-100 text-indigo-700 ring-2 ring-indigo-400")}>
              {c.t} <span className="text-muted">{shown.filter((t) => t.status === c.k).length}</span>
            </button>
          ))}
        </div>
        <div className="space-y-2">{shown.filter((t) => t.status === tab).map(card)}</div>
        {!shown.filter((t) => t.status === tab).length && <div className="rounded-lg border border-dashed border-line px-2 py-6 text-center text-xs text-slate-400">Nothing here</div>}
        <p className="mt-2 text-center text-[11px] text-slate-400">Drag a card by its handle onto a tab to change its status</p>
      </div>

      {/* Desktop: columns */}
      <div className="hidden gap-3 md:grid md:grid-cols-4">
        {COLS.map((col) => {
          const items = shown.filter((t) => t.status === col.k);
          return (
            <div key={col.k} data-drop={col.k} className={clsx("min-h-[160px] rounded-xl p-2 transition-colors", drag?.over === col.k ? "bg-indigo-50 ring-2 ring-indigo-300" : "bg-slate-50/70")}>
              <div className="mb-2 flex items-center justify-between px-1 text-xs font-semibold uppercase tracking-wide text-muted">
                {col.t} <span>{items.length}</span>
              </div>
              <div className="space-y-2">{items.map(card)}</div>
              {!items.length && <div className="rounded-lg border border-dashed border-line px-2 py-6 text-center text-[11px] text-slate-400">Drop a task here</div>}
            </div>
          );
        })}
      </div>
      {drag && (
        <div className="pointer-events-none fixed z-[90] max-w-[240px] -translate-x-1/2 -translate-y-1/2 rounded-lg border border-indigo-200 bg-white px-3 py-2 text-xs font-medium shadow-xl" style={{ left: drag.x, top: drag.y }}>
          {drag.title}
        </div>
      )}
      <Modal open={!!editing} onClose={() => setEditing(null)} title="Edit task">
        {editing && <TaskForm initial={editing} campaigns={campaigns} onSaved={() => setEditing(null)} />}
      </Modal>
    </div>
  );
}
