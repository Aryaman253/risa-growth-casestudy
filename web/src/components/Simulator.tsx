"use client";

import { useMemo, useState } from "react";
import type { Snapshot } from "@/lib/engine/snapshot";
import { simulateReallocation } from "@/lib/engine/simulate";
import { inputCls } from "./forms";

export function Simulator({ snapshot, defaultFrom, defaultTo }: { snapshot: Snapshot; defaultFrom?: string; defaultTo?: string }) {
  const cs = snapshot.campaigns.filter((c) => c.spend > 0);
  const [from, setFrom] = useState(defaultFrom ?? cs[0]?.campaign_id);
  const [to, setTo] = useState(defaultTo ?? cs[1]?.campaign_id);
  const [amount, setAmount] = useState(20000);
  const [dim, setDim] = useState(0.5);
  const r = useMemo(() => {
    try {
      return from && to && from !== to ? simulateReallocation(snapshot, from, to, amount, dim) : null;
    } catch {
      return null;
    }
  }, [snapshot, from, to, amount, dim]);
  return (
    <div className="space-y-3 text-sm">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <label className="text-xs text-muted">
          Move budget from
          <select className={inputCls} value={from} onChange={(e) => setFrom(e.target.value)}>
            {cs.map((c) => (
              <option key={c.campaign_id} value={c.campaign_id}>
                {c.campaign_name}
              </option>
            ))}
          </select>
        </label>
        <label className="text-xs text-muted">
          to
          <select className={inputCls} value={to} onChange={(e) => setTo(e.target.value)}>
            {cs.map((c) => (
              <option key={c.campaign_id} value={c.campaign_id}>
                {c.campaign_name}
              </option>
            ))}
          </select>
        </label>
        <label className="text-xs text-muted">
          Amount (₹)
          <input type="number" step={5000} className={inputCls} value={amount} onChange={(e) => setAmount(Number(e.target.value))} />
        </label>
        <label className="text-xs text-muted">
          Diminishing returns ({Math.round(dim * 100)}%/doubling)
          <input type="range" min={0} max={1.5} step={0.1} value={dim} onChange={(e) => setDim(Number(e.target.value))} className="mt-2 w-full" />
        </label>
      </div>
      {r ? (
        <div className="rounded-lg bg-slate-50 p-3">
          <div className="text-base">
            Net change: <b className={r.net_change >= 0 ? "text-emerald-700" : "text-rose-700"}>{r.net_change >= 0 ? "+" : ""}{Math.round(r.net_change)}</b> {r.unit}
          </div>
          <div className="mt-1 text-xs text-slate-600">
            −{Math.round(r.attendees_lost_from)} from {r.from} (₹{Math.round(r.from_cost ?? 0)} each) · +{Math.round(r.attendees_gained_to)} at {r.to} (avg ₹{Math.round(r.to_cost_avg ?? 0)}, marginal ₹{Math.round(r.to_cost_marginal ?? 0)})
          </div>
          <ul className="mt-2 list-disc space-y-0.5 pl-4 text-[11px] text-muted">
            {[...r.warnings, ...r.assumptions].map((a) => (
              <li key={a}>{a}</li>
            ))}
          </ul>
        </div>
      ) : (
        <p className="text-xs text-muted">Pick two different campaigns.</p>
      )}
    </div>
  );
}
