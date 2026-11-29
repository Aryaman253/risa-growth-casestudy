"use client";

import clsx from "clsx";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { GripVertical, RotateCcw } from "lucide-react";
import { api } from "@/lib/client-api";
import { Badge } from "./ui";
import { TaskButton, type TaskDraft } from "./forms";

export interface DecisionCard {
  id: string;
  name: string;
  rule: string;
  decision: string | null;
  costLine: string;
  weakSpot: string | null;
  task: TaskDraft;
}

export interface DecisionColumn {
  v: string;
  title: string;
  blurb: string;
}

/**
 * Campaigns sit in the column of their verdict. Dragging a card to another column records a team decision
 * (an override of the rule, saved and audited); the card then shows what the rule says.
 */
export function DecisionBoard({ cards, columns, asOf, editable, campaigns }: { cards: DecisionCard[]; columns: DecisionColumn[]; asOf: string; editable: boolean; campaigns: { id: string; name: string }[] }) {
  const router = useRouter();
  const [moved, setMoved] = useState<Record<string, string | null>>({});
  const [drag, setDrag] = useState<{ id: string; name: string; x: number; y: number; over: string | null } | null>(null);
  const dragRef = useRef(drag);
  dragRef.current = drag;
  useEffect(() => setMoved({}), [cards]);

  const placed = cards.map((c) => {
    const decision = c.id in moved ? moved[c.id] : c.decision;
    return { ...c, decision, col: decision ?? c.rule };
  });

  const save = async (c: (typeof placed)[number], to: string) => {
    if (to === c.col) return;
    const decision = to === c.rule ? null : to; // dropping back on the rule's column clears the override
    setMoved((m) => ({ ...m, [c.id]: decision }));
    try {
      await api(`/api/campaigns/${c.id}`, "PATCH", { decision: decision ?? "" });
    } catch {
      setMoved((m) => ({ ...m, [c.id]: c.decision }));
    }
    router.refresh();
  };

  const target = (x: number, y: number) => (document.elementFromPoint(x, y)?.closest("[data-drop]") as HTMLElement | null)?.dataset.drop ?? null;
  const start = (e: React.PointerEvent, c: DecisionCard) => {
    e.preventDefault();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    setDrag({ id: c.id, name: c.name, x: e.clientX, y: e.clientY, over: null });
  };
  const moveDrag = (e: React.PointerEvent) => {
    if (dragRef.current) setDrag({ ...dragRef.current, x: e.clientX, y: e.clientY, over: target(e.clientX, e.clientY) });
  };
  const end = (e: React.PointerEvent) => {
    const d = dragRef.current;
    setDrag(null);
    if (!d) return;
    const to = target(e.clientX, e.clientY);
    const c = placed.find((x) => x.id === d.id);
    if (to && c) save(c, to);
  };

  return (
    <>
      {editable && <p className="text-xs text-muted">Drag a campaign by its handle to record a team decision. Drop it back on the rule&apos;s column to undo.</p>}
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-5">
        {columns.map((col) => {
          const items = placed.filter((c) => c.col === col.v);
          return (
            <div key={col.v} data-drop={col.v} className={clsx("rounded-xl border p-3 transition-colors", drag?.over === col.v ? "border-indigo-300 bg-indigo-50 ring-2 ring-indigo-200" : "border-line bg-panel")}>
              <div className="mb-2 flex items-center justify-between">
                <span title={col.blurb}>
                  <Badge kind={col.v}>{col.title}</Badge>
                </span>
                <span className="text-xs text-muted">{items.length}</span>
              </div>
              <div className="space-y-2">
                {items.map((c) => {
                  const override = c.decision && c.decision !== c.rule;
                  return (
                    <div key={c.id} className={clsx("rounded-lg border bg-white p-2.5 text-xs shadow-sm transition-opacity", override ? "border-indigo-200" : "border-line", drag?.id === c.id && "opacity-40")}>
                      <div className="flex items-start gap-1">
                        {editable && (
                          <button
                            type="button"
                            aria-label={`Drag ${c.name} to another column`}
                            title="Drag to another column"
                            className="-ml-1 mt-0.5 shrink-0 cursor-grab touch-none rounded p-0.5 text-slate-300 hover:bg-slate-100 hover:text-slate-500 active:cursor-grabbing"
                            onPointerDown={(e) => start(e, c)}
                            onPointerMove={moveDrag}
                            onPointerUp={end}
                            onPointerCancel={() => setDrag(null)}
                          >
                            <GripVertical size={14} />
                          </button>
                        )}
                        <Link href={`/staff/campaigns/${c.id}?asOf=${asOf}`} className="min-w-0 text-sm font-medium hover:text-brand">
                          {c.name}
                        </Link>
                      </div>
                      <div className="mt-0.5 text-muted">{c.costLine}</div>
                      {c.weakSpot && <div className="mt-1 text-slate-600">Weak spot: {c.weakSpot}</div>}
                      {override && (
                        <div className="mt-1.5 flex items-center justify-between gap-2 rounded bg-indigo-50 px-2 py-1 text-[11px] text-indigo-800">
                          <span>
                            Team call · rule says <b>{columns.find((x) => x.v === c.rule)?.title ?? c.rule}</b>
                          </span>
                          {editable && (
                            <button onClick={() => save(c, c.rule)} className="flex shrink-0 items-center gap-0.5 font-medium hover:underline" title="Follow the rule again">
                              <RotateCcw size={11} /> Reset
                            </button>
                          )}
                        </div>
                      )}
                      {editable && (
                        <div className="mt-2">
                          <TaskButton label="Task" className="rounded-md border border-line px-2 py-0.5 text-[11px] hover:bg-slate-50" campaigns={campaigns} draft={c.task} />
                        </div>
                      )}
                    </div>
                  );
                })}
                {!items.length && <div className="rounded-lg border border-dashed border-line px-2 py-4 text-center text-[11px] text-slate-400">{editable ? "Drop a campaign here" : "None"}</div>}
              </div>
            </div>
          );
        })}
      </div>
      {drag && (
        <div className="pointer-events-none fixed z-[90] max-w-[220px] -translate-x-1/2 -translate-y-1/2 rounded-lg border border-indigo-200 bg-white px-3 py-2 text-xs font-medium shadow-xl" style={{ left: drag.x, top: drag.y }}>
          {drag.name}
        </div>
      )}
    </>
  );
}
