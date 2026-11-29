"use client";

import clsx from "clsx";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "@/lib/client-api";
import type { OppView } from "@/lib/sponsor/engine";
import { btnPrimary, Field, inputCls, Modal, TEAM_OPTIONS } from "./forms";

const COLS: { k: string[]; t: string; tone: string }[] = [
  { k: ["prospecting"], t: "Prospecting", tone: "bg-slate-50" },
  { k: ["contacted"], t: "Contacted", tone: "bg-sky-50/60" },
  { k: ["proposal_sent"], t: "Proposal sent", tone: "bg-indigo-50/60" },
  { k: ["negotiating"], t: "Negotiating", tone: "bg-amber-50/60" },
  { k: ["partner_confirmed"], t: "Confirmed", tone: "bg-emerald-50/60" },
  { k: ["lost", "withdrawn"], t: "Lost / withdrawn", tone: "bg-rose-50/50" },
];
const STAGES = ["prospecting", "contacted", "proposal_sent", "negotiating", "partner_confirmed", "lost", "withdrawn"];
const inr = (v: number) => `₹${Math.round(v).toLocaleString("en-IN")}`;

export function OppBoard({ opps, asOf, editable }: { opps: OppView[]; asOf: string; editable: boolean }) {
  const router = useRouter();
  const [move, setMove] = useState<OppView | null>(null);
  const [pay, setPay] = useState<OppView | null>(null);
  const [f, setF] = useState<Record<string, string>>({});
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [q, setQ] = useState("");
  const shown = opps.filter((o) => !q || `${o.brand_name} ${o.campaign} ${o.owner_name}`.toLowerCase().includes(q.toLowerCase()));

  const run = async (fn: () => Promise<unknown>) => {
    setBusy(true);
    setErr(null);
    try {
      await fn();
      setMove(null);
      setPay(null);
      router.refresh();
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-3">
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Filter by brand, campaign or owner…" className="w-full max-w-sm rounded-md border border-line bg-white px-3 py-1.5 text-sm" />
      <div className="scroll-thin grid auto-cols-[minmax(230px,1fr)] grid-flow-col gap-3 overflow-x-auto pb-2">
        {COLS.map((col) => {
          const items = shown.filter((o) => col.k.includes(o.stage));
          const total = items.reduce((a, o) => a + (o.stage === "partner_confirmed" ? o.confirmed_value : o.proposed_value), 0);
          return (
            <div key={col.t} className={clsx("rounded-xl border border-line p-2", col.tone)}>
              <div className="mb-2 flex items-center justify-between px-1 text-xs font-semibold uppercase tracking-wide text-muted">
                {col.t}
                <span>
                  {items.length} · {inr(total)}
                </span>
              </div>
              <div className="space-y-2">
                {items.map((o) => (
                  <div key={o.opportunity_id} className="rounded-lg border border-line bg-white p-2.5 text-xs shadow-sm">
                    <div className="flex items-start justify-between gap-2">
                      <div className="text-sm font-medium leading-snug">{o.brand_name}</div>
                      <span className={clsx("shrink-0 rounded px-1.5 py-0.5 text-[10px] font-semibold", o.support_type === "in_kind" ? "bg-violet-50 text-violet-700" : "bg-emerald-50 text-emerald-700")}>{o.support_type === "in_kind" ? "in-kind" : "cash"}</span>
                    </div>
                    <div className="text-muted">{o.name.replace(`${o.brand_name} `, "")}</div>
                    <div className="mt-1 font-semibold tabular">{o.stage === "partner_confirmed" ? inr(o.confirmed_value) : inr(o.proposed_value)}</div>
                    <div className="mt-1 text-muted">
                      {o.campaign} · {o.owner_name ?? "unassigned"}
                    </div>
                    {o.days_in_stage !== null && <div className={clsx("text-muted", o.days_in_stage > 21 && !["partner_confirmed", "lost", "withdrawn"].includes(o.stage) && "font-semibold text-amber-700")}>{o.days_in_stage} days in stage</div>}
                    {o.stage === "partner_confirmed" && o.support_type !== "in_kind" && (
                      <div className="mt-1">
                        Cash recorded: <b>{inr(o.cash_collected)}</b> / {inr(o.confirmed_value)}
                      </div>
                    )}
                    {o.activation && <div className="mt-1 text-indigo-700">Activation → {o.activation}</div>}
                    {editable && (
                      <div className="mt-2 flex gap-1">
                        <button
                          className="rounded border border-line px-1.5 py-0.5 hover:bg-slate-50"
                          onClick={() => {
                            setF({ stage: o.stage, proposed_value_inr: String(o.proposed_value), confirmed_value_inr: String(o.confirmed_value || o.proposed_value), owner_id: o.owner_id ?? "", effective_at: `${asOf}T18:00` });
                            setErr(null);
                            setMove(o);
                          }}
                        >
                          Update stage
                        </button>
                        {o.stage === "partner_confirmed" && o.support_type !== "in_kind" && (
                          <button
                            className="rounded border border-line px-1.5 py-0.5 hover:bg-slate-50"
                            onClick={() => {
                              setF({ amount_inr: String(Math.max(0, o.confirmed_value - o.cash_collected)), received_on: asOf, method: "bank transfer", note: "" });
                              setErr(null);
                              setPay(o);
                            }}
                          >
                            Record payment
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      <Modal open={!!move} onClose={() => setMove(null)} title={`Update ${move?.brand_name ?? ""}`}>
        {move && (
          <div className="space-y-3">
            <p className="text-xs text-muted">Appends a new full-state version to the opportunity history (nothing is overwritten). Set the effective time inside the selected as-of date to see it immediately.</p>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Stage">
                <select className={inputCls} value={f.stage} onChange={(e) => setF({ ...f, stage: e.target.value })}>
                  {STAGES.map((s) => (
                    <option key={s} value={s}>
                      {s.replace("_", " ")}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Owner">
                <select className={inputCls} value={f.owner_id} onChange={(e) => setF({ ...f, owner_id: e.target.value })}>
                  {TEAM_OPTIONS.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.name}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Proposed value ₹">
                <input type="number" className={inputCls} value={f.proposed_value_inr} onChange={(e) => setF({ ...f, proposed_value_inr: e.target.value })} />
              </Field>
              {f.stage === "partner_confirmed" && (
                <Field label="Confirmed value ₹">
                  <input type="number" className={inputCls} value={f.confirmed_value_inr} onChange={(e) => setF({ ...f, confirmed_value_inr: e.target.value })} />
                </Field>
              )}
              <Field label="Effective at (IST)">
                <input type="datetime-local" className={inputCls} value={f.effective_at} onChange={(e) => setF({ ...f, effective_at: e.target.value })} />
              </Field>
            </div>
            {err && <div className="text-xs text-rose-700">{err}</div>}
            <div className="flex justify-end">
              <button
                className={btnPrimary}
                disabled={busy}
                onClick={() =>
                  run(() =>
                    api(`/api/sponsors/opportunities/${move.opportunity_id}/stage`, "POST", {
                      stage: f.stage,
                      proposed_value_inr: f.proposed_value_inr === "" ? null : Number(f.proposed_value_inr),
                      confirmed_value_inr: f.stage === "partner_confirmed" ? Number(f.confirmed_value_inr || 0) : null,
                      owner_id: f.owner_id || null,
                      effective_at: `${f.effective_at}:00+05:30`,
                    }),
                  )
                }
              >
                {busy ? "Saving…" : "Save version"}
              </button>
            </div>
          </div>
        )}
      </Modal>

      <Modal open={!!pay} onClose={() => setPay(null)} title={`Record payment · ${pay?.brand_name ?? ""}`}>
        {pay && (
          <div className="space-y-3">
            <p className="text-xs text-muted">The source data has no bank receipts. Payments recorded here become the &quot;cash collected&quot; metric.</p>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Amount ₹">
                <input type="number" className={inputCls} value={f.amount_inr} onChange={(e) => setF({ ...f, amount_inr: e.target.value })} />
              </Field>
              <Field label="Received on">
                <input type="date" className={inputCls} value={f.received_on} onChange={(e) => setF({ ...f, received_on: e.target.value })} />
              </Field>
              <Field label="Method">
                <input className={inputCls} value={f.method} onChange={(e) => setF({ ...f, method: e.target.value })} />
              </Field>
              <Field label="Note">
                <input className={inputCls} value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} />
              </Field>
            </div>
            {err && <div className="text-xs text-rose-700">{err}</div>}
            <div className="flex justify-end">
              <button className={btnPrimary} disabled={busy} onClick={() => run(() => api("/api/sponsors/payments", "POST", { opportunity_id: pay.opportunity_id, amount_inr: Number(f.amount_inr), received_on: f.received_on, method: f.method || undefined, note: f.note || undefined }))}>
                {busy ? "Saving…" : "Record payment"}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
