"use client";

import clsx from "clsx";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { api } from "@/lib/client-api";
import { ENTRY_POINTS, PROGRAMME, WHY_MUMBAI, runPlan, sensitivity, type Scenario } from "@/lib/plan";
import { inr, num, pct } from "@/lib/format";
import { btnGhost, btnPrimary } from "./forms";

type Pair = { base: Scenario; stretch: Scenario };
const RATE_FIELDS: { k: "reach" | "register" | "confirm" | "show"; label: string }[] = [
  { k: "reach", label: "Reach" },
  { k: "register", label: "Register" },
  { k: "confirm", label: "Confirm" },
  { k: "show", label: "Show" },
];

function NumIn({ v, onChange, pctMode, disabled }: { v: number; onChange: (n: number) => void; pctMode?: boolean; disabled?: boolean }) {
  return (
    <input
      type="number"
      disabled={disabled}
      step={pctMode ? 1 : "any"}
      className="w-20 rounded border border-line px-1.5 py-0.5 text-right text-xs tabular disabled:bg-slate-50"
      value={pctMode ? Math.round(v * 1000) / 10 : v}
      onChange={(e) => onChange(pctMode ? Number(e.target.value) / 100 : Number(e.target.value))}
    />
  );
}

export function PlanEditor({ initial, canSave, actual2025 }: { initial: Pair; canSave: boolean; actual2025: { visitors: number; spend: number; cpa: number } }) {
  const [plan, setPlan] = useState<Pair>(initial);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const router = useRouter();
  const res = useMemo(() => ({ base: runPlan(plan.base), stretch: runPlan(plan.stretch) }), [plan]);
  const sens = useMemo(() => sensitivity(plan.base), [plan.base]);
  const sensMax = Math.max(1, ...sens.map((x) => Math.abs(x.delta)));

  const setSeg = (sc: keyof Pair, i: number, k: string, v: number) => {
    const s = structuredClone(plan[sc]);
    (s.segments[i] as unknown as Record<string, number>)[k] = v;
    setPlan({ ...plan, [sc]: s });
  };
  const setTop = (sc: keyof Pair, k: keyof Scenario, v: number) => setPlan({ ...plan, [sc]: { ...plan[sc], [k]: v } });
  const save = async (reset = false) => {
    setBusy(true);
    setMsg(null);
    try {
      await api("/api/plan", "PUT", reset ? { reset: true } : plan);
      setMsg(reset ? "Reset to defaults." : "Plan saved: the copilot now uses these assumptions.");
      router.refresh();
    } catch (e) {
      setMsg((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {(["base", "stretch"] as const).map((sc) => {
          const r = res[sc];
          return (
            <div key={sc} className={clsx("rounded-xl border p-4", sc === "base" ? "border-indigo-200 bg-indigo-50/40" : "border-emerald-200 bg-emerald-50/40")}>
              <div className="text-xs font-semibold uppercase tracking-wide text-muted">{plan[sc].name}</div>
              <div className="mt-1 text-3xl font-semibold tabular">{num(r.uniqueVisitors)}</div>
              <div className="text-sm text-slate-600">unique verified external visitors · ≈{num(r.visitsPerDay)} per day · {(r.uniqueVisitors / actual2025.visitors).toFixed(1)}× 2025</div>
              <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                {(
                  [
                    ["Night crowd", num(r.nightCrowd), `${pct(r.nightUtilisation)} of ${num(plan[sc].gymkhanaSafeCapacity)} safe`, r.nightUtilisation > 0.9],
                    ["Gymkhana entry", `${r.gymkhanaLanesPlanned + 2} points`, `${r.gymkhanaLanesNeeded} general needed`, r.gymkhanaLanesPlanned < r.gymkhanaLanesNeeded],
                    ["Marketing ₹/visitor", inr(r.marketing.blendedCostPerAttendee), `2025: ${inr(actual2025.cpa)}`, false],
                    ["Profit", inr(r.profit, { compact: true }), `on ${inr(r.revenue, { compact: true })} revenue`, r.profit < 0],
                  ] as [string, string, string, boolean][]
                ).map(([k, v, sub, bad]) => (
                  <div key={k} className="rounded-lg bg-white/70 px-2.5 py-2">
                    <div className="text-[11px] text-muted">{k}</div>
                    <div className={clsx("tabular text-sm font-semibold", bad ? "text-rose-600" : k === "Profit" ? "text-emerald-700" : "text-ink")}>{v}</div>
                    <div className="text-[10px] leading-tight text-muted">{sub}</div>
                  </div>
                ))}
              </div>
              <div className="mt-2 text-[11px] text-muted">
                Campus entry: the Main Gate only, {r.lanesNeeded} scan lanes at the day peak ({num(r.peakArrivalsPerMin)}/min)
              </div>
              {r.warnings.map((w) => (
                <div key={w} className="mt-2 rounded bg-rose-50 px-2 py-1 text-xs text-rose-800">
                  {w}
                </div>
              ))}
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">
        <div className="rounded-xl border border-line bg-panel p-4 shadow-sm lg:col-span-3">
          <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
            <h3 className="text-sm font-semibold">What the base case hinges on</h3>
            <span className="text-[11px] text-muted">each input 10% worse → visitors lost</span>
          </div>
          <div className="space-y-2.5">
            {sens.map((x) => (
              <div key={x.input} className="text-xs">
                <div className="flex items-baseline justify-between gap-2">
                  <span>
                    {x.input} <span className={clsx("ml-1 whitespace-nowrap rounded px-1 text-[10px]", x.basis === "assumption" ? "bg-amber-50 text-amber-800" : "bg-emerald-50 text-emerald-700")}>{x.basis}</span>
                  </span>
                  <span className="tabular shrink-0 font-medium text-rose-700">
                    {num(x.delta)} <span className="font-normal text-muted">({pct(Math.abs(x.delta) / res.base.uniqueVisitors)})</span>
                  </span>
                </div>
                <div className="mt-1 h-2 rounded-full bg-slate-100">
                  <div className="h-2 rounded-full bg-rose-400" style={{ width: `${(Math.abs(x.delta) / sensMax) * 100}%` }} />
                </div>
              </div>
            ))}
          </div>
          <p className="mt-2 text-[11px] text-muted">Most of the risk sits in the Mumbai student funnel: that is what bets 1 and 2 protect.</p>
        </div>
        <div className="rounded-xl border border-line bg-panel p-4 shadow-sm lg:col-span-2">
          <h3 className="mb-2 text-sm font-semibold">Why Mumbai</h3>
          <dl className="space-y-1.5 text-xs">
            {WHY_MUMBAI.map((w) => (
              <div key={w.k}>
                <dt className="font-medium">{w.k}</dt>
                <dd className="text-slate-600">{w.v}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>

      {(["base", "stretch"] as const).map((sc) => (
        <div key={sc} className="rounded-xl border border-line bg-panel p-4 shadow-sm">
          <h3 className="mb-2 text-sm font-semibold">{plan[sc].name}: audience funnel</h3>
          <div className="space-y-2 md:hidden">
            {plan[sc].segments.map((g, i) => {
              const r = res[sc].segments[i];
              return (
                <div key={g.key} className="rounded-lg border border-line p-3">
                  <div className="text-sm font-medium">{g.name}</div>
                  <div className="mt-2 grid grid-cols-3 gap-2 text-[11px] text-muted">
                    <label className="space-y-0.5">
                      <span>{g.key === "outstation" ? "Colleges" : g.key === "adults" ? "Passes" : "Students"}</span>
                      <NumIn v={g.addressable} onChange={(n) => setSeg(sc, i, "addressable", n)} />
                    </label>
                    {RATE_FIELDS.map((f) => (
                      <label key={f.k} className="space-y-0.5">
                        <span>{g.key === "outstation" && f.k === "register" ? "Per college" : `${f.label} %`}</span>
                        {g.key === "outstation" && f.k === "register" ? <NumIn v={g.register} onChange={(n) => setSeg(sc, i, "register", n)} /> : <NumIn pctMode v={g[f.k]} onChange={(n) => setSeg(sc, i, f.k, n)} />}
                      </label>
                    ))}
                  </div>
                  <div className="mt-2 flex flex-wrap gap-x-3 text-xs text-slate-600">
                    <span>Registered <b className="tabular text-ink">{num(r.registered)}</b></span>
                    <span>Confirmed <b className="tabular text-ink">{num(r.confirmed)}</b></span>
                    <span>Visitors <b className="tabular text-ink">{num(r.attendees)}</b></span>
                  </div>
                </div>
              );
            })}
            <div className="flex flex-wrap items-center gap-2 rounded-lg bg-slate-50 p-3 text-xs">
              <span>Walk-ins %</span>
              <NumIn pctMode v={plan[sc].walkInShare} onChange={(n) => setTop(sc, "walkInShare", n)} />
              <span className="ml-auto">
                + <b className="tabular">{num(res[sc].walkIns)}</b> visitors
              </span>
            </div>
          </div>
          <div className="scroll-thin hidden overflow-x-auto md:block">
            <table className="w-full min-w-[900px] text-xs">
              <thead className="text-left text-muted">
                <tr>
                  <th className="py-1.5 pr-2">Segment</th>
                  <th className="pr-2 text-right">Addressable</th>
                  {RATE_FIELDS.map((f) => (
                    <th key={f.k} className="pr-2 text-right">
                      {f.label}
                    </th>
                  ))}
                  <th className="pr-2 text-right">Registered</th>
                  <th className="pr-2 text-right">Confirmed</th>
                  <th className="text-right">Visitors</th>
                </tr>
              </thead>
              <tbody>
                {plan[sc].segments.map((g, i) => {
                  const r = res[sc].segments[i];
                  return (
                    <tr key={g.key} className="border-t border-line align-top">
                      <td className="py-1.5 pr-2" title={`${g.why}\n\nSource: ${g.addressableBasis}\n\n${g.basis}`}>
                        <div className="font-medium text-ink">{g.name}</div>
                        <div className="text-[10px] text-slate-400">hover for sources</div>
                      </td>
                      <td className="pr-2 text-right">
                        <NumIn v={g.addressable} onChange={(n) => setSeg(sc, i, "addressable", n)} />
                        <div className="text-[10px] text-muted">{g.key === "outstation" ? "colleges" : g.key === "adults" ? "passes" : "students"}</div>
                      </td>
                      {RATE_FIELDS.map((f) => (
                        <td key={f.k} className="pr-2 text-right">
                          {g.key === "outstation" && f.k === "register" ? (
                            <>
                              <NumIn v={g.register} onChange={(n) => setSeg(sc, i, "register", n)} />
                              <div className="text-[10px] text-muted">per college</div>
                            </>
                          ) : (
                            <NumIn pctMode v={g[f.k]} onChange={(n) => setSeg(sc, i, f.k, n)} />
                          )}
                        </td>
                      ))}
                      <td className="tabular pr-2 text-right">{num(r.registered)}</td>
                      <td className="tabular pr-2 text-right">{num(r.confirmed)}</td>
                      <td className="tabular text-right font-semibold">{num(r.attendees)}</td>
                    </tr>
                  );
                })}
                <tr className="border-t border-line">
                  <td className="py-1.5 pr-2" colSpan={7}>
                    Walk-ins verified at the gate (share of pre-registered) <NumIn pctMode v={plan[sc].walkInShare} onChange={(n) => setTop(sc, "walkInShare", n)} />
                    <span className="ml-2 text-[11px] text-muted">2025: 6.5%</span>
                  </td>
                  <td />
                  <td />
                  <td className="tabular text-right font-semibold">{num(res[sc].walkIns)}</td>
                </tr>
                <tr className="border-t border-line text-[11px] text-muted">
                  <td colSpan={10} className="py-1.5">
                    Both-days share <NumIn pctMode v={plan[sc].repeatShare} onChange={(n) => setTop(sc, "repeatShare", n)} /> (2025: 35%) · Night-concert share{" "}
                    <NumIn pctMode v={plan[sc].nightShare} onChange={(n) => setTop(sc, "nightShare", n)} /> (IIT-B insight: ~10k of ~25k) · Gymkhana safe capacity{" "}
                    <NumIn v={plan[sc].gymkhanaSafeCapacity} onChange={(n) => setTop(sc, "gymkhanaSafeCapacity", n)} /> · Lane throughput/min{" "}
                    <NumIn v={plan[sc].laneThroughputPerMin} onChange={(n) => setTop(sc, "laneThroughputPerMin", n)} />
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      ))}

      <div className="rounded-xl border border-line bg-panel p-4 shadow-sm">
        <h3 className="mb-3 text-sm font-semibold">Programme</h3>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {(plan.base.programme ?? PROGRAMME).map((p) => (
            <div key={p.name} className="rounded-lg bg-slate-50 p-3 text-xs">
              <div className="text-sm font-medium text-ink">{p.name}</div>
              <div className="mt-1 text-slate-600">
                {p.when} · {p.where}
              </div>
              <div className="mt-1.5 text-slate-600">
                <span className="font-medium text-ink">Cost:</span> {p.artistFee}
              </div>
              <div className="mt-0.5 text-slate-600">
                <span className="font-medium text-ink">Growth role:</span> {p.why}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2">
        <div className="h-full rounded-xl border border-line bg-panel p-4 shadow-sm">
          <h3 className="mb-2 text-sm font-semibold">₹10L marketing allocation (base)</h3>
          <table className="w-full text-xs">
            <thead className="text-left text-muted">
              <tr>
                <th className="py-1">Channel</th>
                <th className="whitespace-nowrap pl-2 text-right">Budget</th>
                <th className="whitespace-nowrap pl-2 text-right">₹/visitor</th>
                <th className="whitespace-nowrap pl-2 text-right">Visitors</th>
              </tr>
            </thead>
            <tbody>
              {plan.base.channels.map((c) => (
                <tr key={c.name} className="border-t border-line align-top">
                  <td className="py-1 pr-2" title={c.basis}>
                    {c.name}
                  </td>
                  <td className="tabular whitespace-nowrap pl-2 text-right">{inr(c.budget, { compact: true })}</td>
                  <td className="tabular whitespace-nowrap pl-2 text-right">{c.costPerAttendee ? inr(c.costPerAttendee) : "-"}</td>
                  <td className="tabular whitespace-nowrap pl-2 text-right">{c.costPerAttendee ? num(c.budget / c.costPerAttendee) : "-"}</td>
                </tr>
              ))}
              <tr className="border-t border-line font-medium">
                <td className="py-1">Directly bought / incentivised</td>
                <td className="tabular whitespace-nowrap pl-2 text-right">{inr(plan.base.channels.reduce((a, c) => a + c.budget, 0), { compact: true })}</td>
                <td />
                <td className="tabular whitespace-nowrap pl-2 text-right">{num(res.base.marketing.attributableAttendees)}</td>
              </tr>
            </tbody>
          </table>
          <p className="mt-2 text-[11px] text-muted">{pct(res.base.marketing.organicShare)} of base visitors must come from headliners and brand pull. Riskiest assumption.</p>
        </div>
        </div>
        <div className="rounded-xl border border-line bg-panel p-4 shadow-sm">
          <h3 className="mb-1 text-sm font-semibold">Entry layout</h3>
          <p className="mb-2 text-[11px] text-muted">Main Gate is the only campus entry. Gymkhana: 10 points, up to 14.</p>
          <table className="w-full text-xs">
            <tbody>
              {(plan.base.gymkhanaEntryPoints ?? ENTRY_POINTS).map((e, i) => (
                <tr key={e.name} className="border-t border-line align-top">
                  <td className="py-1 pr-2">
                    {e.name}
                    {!e.public && <span className="ml-1 rounded bg-rose-50 px-1 text-[10px] font-semibold text-rose-700">internal only</span>}
                    <div className="text-[10px] text-muted">{e.note}</div>
                  </td>
                  <td className="tabular text-right">
                    {e.lanes} / {(plan.stretch.gymkhanaEntryPoints ?? ENTRY_POINTS)[i]?.lanes ?? e.lanes}
                    <div className="text-[10px] text-muted">points base / stretch</div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="rounded-xl border border-line bg-panel p-4 shadow-sm">
        <h3 className="mb-2 text-sm font-semibold">P&amp;L: must be profitable</h3>
        <div className="scroll-thin overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="text-left text-muted">
              <tr className="border-b border-line">
                <th className="py-1.5 pr-3">Line</th>
                <th className="whitespace-nowrap pr-3 text-right">{plan.base.name}</th>
                <th className="whitespace-nowrap text-right">{plan.stretch.name}</th>
              </tr>
            </thead>
            <tbody>
              {plan.base.revenue.map((r, i) => {
                const st = plan.stretch.revenue[i];
                return (
                  <tr key={r.name} className="border-b border-line/60" title={r.basis}>
                    <td className="py-1 pr-3">
                      {r.name.split(" (")[0]}
                      <span className="ml-1 hidden text-muted sm:inline">{r.name.includes(" (") ? `(${r.name.split(" (").slice(1).join(" (")}` : ""}</span>
                    </td>
                    <td className="tabular whitespace-nowrap pr-3 text-right">{inr(r.units * r.price, { compact: true })}</td>
                    <td className="tabular whitespace-nowrap text-right">{st ? inr(st.units * st.price, { compact: true }) : "-"}</td>
                  </tr>
                );
              })}
              <tr className="border-b border-line bg-slate-50 font-semibold">
                <td className="py-1.5 pr-3">Revenue</td>
                <td className="tabular whitespace-nowrap pr-3 text-right">{inr(res.base.revenue, { compact: true })}</td>
                <td className="tabular whitespace-nowrap text-right">{inr(res.stretch.revenue, { compact: true })}</td>
              </tr>
              {plan.base.costs.map((c, i) => {
                const st = plan.stretch.costs[i];
                return (
                  <tr key={c.name} className="border-b border-line/60 text-slate-600" title={c.basis}>
                    <td className="py-1 pr-3">{c.name.split(" (")[0]}</td>
                    <td className="tabular whitespace-nowrap pr-3 text-right">−{inr(c.amount, { compact: true })}</td>
                    <td className="tabular whitespace-nowrap text-right">{st ? `−${inr(st.amount, { compact: true })}` : "-"}</td>
                  </tr>
                );
              })}
              <tr className="border-b border-line bg-slate-50 font-semibold">
                <td className="py-1.5 pr-3">Costs</td>
                <td className="tabular whitespace-nowrap pr-3 text-right">−{inr(res.base.cost, { compact: true })}</td>
                <td className="tabular whitespace-nowrap text-right">−{inr(res.stretch.cost, { compact: true })}</td>
              </tr>
              <tr className="font-semibold">
                <td className="py-1.5 pr-3">Profit</td>
                <td className={clsx("tabular whitespace-nowrap pr-3 text-right", res.base.profit >= 0 ? "text-emerald-700" : "text-rose-700")}>{inr(res.base.profit, { compact: true })}</td>
                <td className={clsx("tabular whitespace-nowrap text-right", res.stretch.profit >= 0 ? "text-emerald-700" : "text-rose-700")}>{inr(res.stretch.profit, { compact: true })}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-[11px] text-muted">Bottom-up: every line is units × price. Benchmarks: IIT (ISM) Srijan rate card, the 2025 dataset&apos;s ₹93k average deal, Mood Indigo accommodation pricing. Hover a line for its basis.</p>
      </div>

      <div className="flex items-center gap-2">
        {canSave && (
          <>
            <button className={btnPrimary} disabled={busy} onClick={() => save(false)}>
              Save plan
            </button>
            <button className={btnGhost} disabled={busy} onClick={() => save(true)}>
              Reset to defaults
            </button>
          </>
        )}
        {msg && <span className="text-xs text-muted">{msg}</span>}
      </div>
    </div>
  );
}
