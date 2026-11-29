"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { api } from "@/lib/client-api";
import { btnGhost, btnPrimary, Field, inputCls, Modal, TEAM_OPTIONS } from "./forms";

export interface CampaignDraft {
  campaign_id?: string;
  campaign_name?: string;
  channel?: string | null;
  target_audience?: string | null;
  objective?: string | null;
  owner_id?: string | null;
  status?: string;
  budget_inr?: number | null;
  notes?: string | null;
}

function CampaignForm({ initial, onSaved }: { initial: CampaignDraft; onSaved: () => void }) {
  const [c, setC] = useState<CampaignDraft>({ status: "active", ...initial });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const router = useRouter();
  const set = (k: keyof CampaignDraft) => (e: { target: { value: string } }) => setC({ ...c, [k]: e.target.value });
  const save = async () => {
    setBusy(true);
    setErr(null);
    try {
      const body = { ...c, campaign_id: undefined, budget_inr: c.budget_inr === null || c.budget_inr === undefined || String(c.budget_inr) === "" ? null : Number(c.budget_inr) };
      if (c.campaign_id) await api(`/api/campaigns/${c.campaign_id}`, "PATCH", body);
      else await api("/api/campaigns", "POST", body);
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
      <div className="grid grid-cols-2 gap-3">
        <Field label="Name">
          <input className={inputCls} value={c.campaign_name ?? ""} onChange={set("campaign_name")} />
        </Field>
        <Field label="Channel">
          <input className={inputCls} value={c.channel ?? ""} onChange={set("channel")} placeholder="e.g. referrals" />
        </Field>
        <Field label="Owner">
          <select className={inputCls} value={c.owner_id ?? ""} onChange={set("owner_id")}>
            <option value="">- unassigned -</option>
            {TEAM_OPTIONS.map((o) => (
              <option key={o.id} value={o.id}>
                {o.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Status">
          <select className={inputCls} value={c.status} onChange={set("status")}>
            <option value="active">active</option>
            <option value="paused">paused</option>
            <option value="stopped">stopped</option>
            <option value="planned">planned</option>
          </select>
        </Field>
        <Field label="Campaign budget (₹)" hint="Optional cap used for pacing">
          <input type="number" className={inputCls} value={c.budget_inr ?? ""} onChange={set("budget_inr")} />
        </Field>
      </div>
      <Field label="Target audience">
        <input className={inputCls} value={c.target_audience ?? ""} onChange={set("target_audience")} />
      </Field>
      <Field label="Objective">
        <input className={inputCls} value={c.objective ?? ""} onChange={set("objective")} />
      </Field>
      <Field label="Notes">
        <textarea className={inputCls} rows={2} value={c.notes ?? ""} onChange={set("notes")} />
      </Field>
      {err && <div className="text-xs text-rose-700">{err}</div>}
      <div className="flex justify-end">
        <button className={btnPrimary} disabled={busy || !(c.campaign_name ?? "").trim()} onClick={save}>
          {busy ? "Saving…" : c.campaign_id ? "Save campaign" : "Create campaign"}
        </button>
      </div>
    </div>
  );
}

export function CampaignButton({ draft, label }: { draft: CampaignDraft; label: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button className={draft.campaign_id ? btnGhost : btnPrimary} onClick={() => setOpen(true)}>
        <span className="inline-flex items-center gap-1">
          {draft.campaign_id ? <Pencil size={14} /> : <Plus size={14} />} {label}
        </span>
      </button>
      <Modal open={open} onClose={() => setOpen(false)} title={draft.campaign_id ? `Edit ${draft.campaign_name}` : "New campaign"}>
        <CampaignForm initial={draft} onSaved={() => setOpen(false)} />
      </Modal>
    </>
  );
}

export interface DailyRowView {
  row_id: number;
  activity_id: string;
  activity_date: string;
  impressions: number;
  clicks: number;
  landing_page_sessions: number;
  registration_starts: number;
  marketing_spend_inr: number;
  platform: string | null;
  origin: string;
}

const FIELD_LABEL: Record<string, string> = { impressions: "Impressions", clicks: "Clicks", reported_reach: "Reported reach", landing_page_sessions: "Landing sessions", registration_starts: "Form starts", marketing_spend_inr: "Net spend ₹" };
const NUM_FIELDS = ["impressions", "clicks", "landing_page_sessions", "registration_starts", "marketing_spend_inr"] as const;

export function DailyEditor({ campaignId, rows, defaultDate }: { campaignId: string; rows: DailyRowView[]; defaultDate: string }) {
  const router = useRouter();
  const [edit, setEdit] = useState<Record<number, Partial<DailyRowView>>>({});
  const [add, setAdd] = useState<Record<string, string>>({ activity_date: defaultDate, marketing_spend_inr: "" });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [showAll, setShowAll] = useState(false);
  const sorted = [...rows].sort((a, b) => b.activity_date.localeCompare(a.activity_date));
  const visible = showAll ? sorted : sorted.slice(0, 12);

  const run = async (fn: () => Promise<unknown>) => {
    setBusy(true);
    setErr(null);
    try {
      await fn();
      router.refresh();
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-3">
      <div className="rounded-lg border border-dashed border-line p-3">
        <div className="mb-2 text-xs font-medium text-slate-600">Add a daily entry (spend, platform counts): analytics recompute immediately</div>
        <div className="grid grid-cols-2 items-end gap-2 sm:grid-cols-4">
          <label className="space-y-0.5 text-[11px] text-muted">
            <span>Date</span>
            <input type="date" className={inputCls} value={add.activity_date} onChange={(e) => setAdd({ ...add, activity_date: e.target.value })} />
          </label>
          {NUM_FIELDS.map((f) => (
            <label key={f} className="space-y-0.5 text-[11px] text-muted">
              <span>{FIELD_LABEL[f] ?? f}</span>
              <input type="number" placeholder="0" className={inputCls} value={add[f] ?? ""} onChange={(e) => setAdd({ ...add, [f]: e.target.value })} />
            </label>
          ))}
          <button
            className={btnPrimary}
            disabled={busy || !add.activity_date}
            onClick={() =>
              run(async () => {
                const body: Record<string, unknown> = { campaign_id: campaignId, activity_date: add.activity_date };
                for (const f of NUM_FIELDS) if (add[f] !== undefined && add[f] !== "") body[f] = Number(add[f]);
                await api("/api/daily", "POST", body);
                setAdd({ activity_date: add.activity_date });
              })
            }
          >
            Add
          </button>
        </div>
      </div>
      {err && <div className="text-xs text-rose-700">{err}</div>}
      <div className="scroll-thin overflow-x-auto">
        <table className="w-full text-xs">
          <thead className="text-left text-muted">
            <tr>
              <th className="py-1.5 pr-2">Date</th>
              <th className="pr-2 text-right">Impr.</th>
              <th className="pr-2 text-right">Clicks</th>
              <th className="pr-2 text-right">Sessions</th>
              <th className="pr-2 text-right">Form starts</th>
              <th className="pr-2 text-right">Net spend ₹</th>
              <th className="pr-2">Source</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {visible.map((r) => {
              const e = edit[r.row_id];
              return (
                <tr key={r.row_id} className="border-t border-line">
                  <td className="py-1 pr-2 tabular">{r.activity_date}</td>
                  {NUM_FIELDS.map((f) => (
                    <td key={f} className="pr-2 text-right tabular">
                      {e ? (
                        <input type="number" className="w-20 rounded border border-line px-1 py-0.5 text-right" value={String(e[f] ?? r[f])} onChange={(ev) => setEdit({ ...edit, [r.row_id]: { ...e, [f]: Number(ev.target.value) } })} />
                      ) : (
                        <span className={f === "marketing_spend_inr" && r[f] < 0 ? "text-emerald-700" : ""}>{r[f].toLocaleString("en-IN")}</span>
                      )}
                    </td>
                  ))}
                  <td className="pr-2 text-muted">{r.origin === "source" ? r.platform : "Growth Center entry"}</td>
                  <td className="whitespace-nowrap text-right">
                    {e ? (
                      <>
                        <button className="text-brand hover:underline" disabled={busy} onClick={() => run(async () => { await api(`/api/daily/${r.row_id}`, "PATCH", e); setEdit({ ...edit, [r.row_id]: undefined as never }); })}>
                          save
                        </button>{" "}
                        <button className="text-muted hover:underline" onClick={() => setEdit({ ...edit, [r.row_id]: undefined as never })}>
                          cancel
                        </button>
                      </>
                    ) : (
                      <>
                        <button className="p-1 text-muted hover:text-ink" title="Edit" onClick={() => setEdit({ ...edit, [r.row_id]: {} })}>
                          <Pencil size={12} />
                        </button>
                        <button
                          className="p-1 text-muted hover:text-rose-600"
                          title="Delete"
                          onClick={() => confirm(`Delete ${r.activity_id} (${r.activity_date})?`) && run(() => api(`/api/daily/${r.row_id}`, "DELETE"))}
                        >
                          <Trash2 size={12} />
                        </button>
                      </>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {sorted.length > 12 && (
        <button className="text-xs text-brand hover:underline" onClick={() => setShowAll(!showAll)}>
          {showAll ? "Show recent only" : `Show all ${sorted.length} rows`}
        </button>
      )}
    </div>
  );
}
