"use client";

import { useEffect, useState } from "react";
import { Area, Bar, BarChart, CartesianGrid, ComposedChart, Legend, Line, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

const fmtDay = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "UTC" });
const nf = (v: number) => Math.round(v).toLocaleString("en-IN");

type Series = { key: string; name: string; color: string; money?: boolean };

/** Invisible tooltip that reports the hovered/tapped index to its chart (works for mouse and touch). */
function Bridge({ active, label, onChange }: { active?: boolean; label?: unknown; onChange: (l: string | null) => void }) {
  useEffect(() => {
    onChange(active && label !== undefined ? String(label) : null);
  }, [active, label, onChange]);
  return null;
}

/** Compact values row shown under a chart instead of a floating tooltip box. */
function Readout<T extends Record<string, unknown>>({ data, xKey, hover, series, fmtX }: { data: T[]; xKey: keyof T; hover: string | null; series: Series[]; fmtX: (x: string) => string }) {
  const row = (hover !== null ? data.find((d) => String(d[xKey]) === hover) : null) ?? data[data.length - 1];
  if (!row) return null;
  return (
    <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-line pt-2 text-xs">
      <span className="font-semibold text-ink">{hover !== null ? fmtX(String(row[xKey])) : `Latest · ${fmtX(String(row[xKey]))}`}</span>
      {series.map((s) => (
        <span key={s.key} className="flex items-center gap-1.5 text-slate-600">
          <span className="h-2 w-2 rounded-full" style={{ background: s.color }} />
          {s.name} <b className="tabular text-ink">{s.money ? `₹${nf(Number(row[s.key] ?? 0))}` : nf(Number(row[s.key] ?? 0))}</b>
        </span>
      ))}
    </div>
  );
}

function useHover() {
  const [hover, setHover] = useState<string | null>(null);
  return { hover, setHover };
}

const legendStyle = { fontSize: 12 };

export function CumulativeChart({ data, goal, eventDate }: { data: { date: string; cum_registrants: number; confirmed: number; cum_identified: number }[]; goal?: number | null; eventDate: string }) {
  const { hover, setHover } = useHover();
  const series: Series[] = [
    { key: "cum_identified", name: "Identified", color: "#a5b4fc" },
    { key: "cum_registrants", name: "Registrants", color: "#4f46e5" },
    { key: "confirmed", name: "Confirmed", color: "#059669" },
  ];
  return (
    <div>
      <ResponsiveContainer width="100%" height={250}>
        <ComposedChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#eef0f3" />
          <XAxis dataKey="date" tickFormatter={fmtDay} tick={{ fontSize: 11 }} minTickGap={24} />
          <YAxis tick={{ fontSize: 11 }} width={44} />
          <Tooltip content={<Bridge onChange={setHover} />} cursor={{ stroke: "#94a3b8", strokeDasharray: "3 3" }} />
          <Legend wrapperStyle={legendStyle} />
          <Area isAnimationActive={false} type="monotone" dataKey="cum_identified" name="Identified" fill="#e0e7ff" stroke="#a5b4fc" />
          <Line isAnimationActive={false} type="monotone" dataKey="cum_registrants" name="Registrants" stroke="#4f46e5" strokeWidth={2} dot={false} />
          <Line isAnimationActive={false} type="monotone" dataKey="confirmed" name="Confirmed" stroke="#059669" strokeWidth={2} dot={false} />
          {goal ? <ReferenceLine y={goal} stroke="#e11d48" strokeDasharray="4 4" label={{ value: `Goal ${nf(goal)}`, fontSize: 11, fill: "#e11d48", position: "insideTopLeft" }} /> : null}
          <ReferenceLine x={eventDate} stroke="#0f172a" strokeDasharray="2 2" label={{ value: "Event", fontSize: 11, position: "insideTopRight" }} />
        </ComposedChart>
      </ResponsiveContainer>
      <Readout data={data} xKey="date" hover={hover} series={series} fmtX={fmtDay} />
    </div>
  );
}

export function DailySpendChart({ data }: { data: { date: string; spend: number; new_registrants: number }[] }) {
  const { hover, setHover } = useHover();
  const series: Series[] = [
    { key: "spend", name: "Spend", color: "#a5b4fc", money: true },
    { key: "new_registrants", name: "New registrants", color: "#4f46e5" },
  ];
  return (
    <div>
      <ResponsiveContainer width="100%" height={210}>
        <ComposedChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#eef0f3" />
          <XAxis dataKey="date" tickFormatter={fmtDay} tick={{ fontSize: 11 }} minTickGap={24} />
          <YAxis yAxisId="l" tick={{ fontSize: 11 }} width={44} domain={[0, "auto"]} allowDataOverflow tickFormatter={(v) => `₹${Math.round(Number(v) / 1000)}k`} />
          <YAxis yAxisId="r" orientation="right" tick={{ fontSize: 11 }} width={32} />
          <Tooltip content={<Bridge onChange={setHover} />} cursor={{ fill: "#f1f5f9" }} />
          <Legend wrapperStyle={legendStyle} />
          <Bar isAnimationActive={false} yAxisId="l" dataKey="spend" name="Spend" fill="#c7d2fe" />
          <Line isAnimationActive={false} yAxisId="r" type="monotone" dataKey="new_registrants" name="New registrants" stroke="#4f46e5" dot={false} strokeWidth={2} />
        </ComposedChart>
      </ResponsiveContainer>
      <Readout data={data} xKey="date" hover={hover} series={series} fmtX={fmtDay} />
    </div>
  );
}

export function CampaignCostChart({ data, metricLabel }: { data: { name: string; cost: number | null; portfolio: number | null }[]; metricLabel: string }) {
  const portfolio = data.find((d) => d.portfolio !== null)?.portfolio ?? null;
  const { hover, setHover } = useHover();
  const sorted = [...data].sort((a, b) => (a.cost ?? 0) - (b.cost ?? 0));
  return (
    <div>
      <ResponsiveContainer width="100%" height={Math.max(180, data.length * 32)}>
        <BarChart data={sorted} layout="vertical" margin={{ top: 4, right: 24, left: 4, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#eef0f3" />
          <XAxis type="number" tick={{ fontSize: 11 }} tickFormatter={(v) => `₹${v}`} />
          <YAxis type="category" dataKey="name" width={118} tick={{ fontSize: 11 }} />
          <Tooltip content={<Bridge onChange={setHover} />} cursor={{ fill: "#f1f5f9" }} />
          <Bar isAnimationActive={false} dataKey="cost" name={metricLabel} fill="#6366f1" radius={[0, 4, 4, 0]} />
          {portfolio ? <ReferenceLine x={portfolio} stroke="#e11d48" strokeDasharray="4 4" label={{ value: "avg", fontSize: 10, fill: "#e11d48", position: "top" }} /> : null}
        </BarChart>
      </ResponsiveContainer>
      <div className="mt-1 flex flex-wrap gap-x-4 border-t border-line pt-2 text-xs text-slate-600">
        {hover ? (
          <span>
            <b className="text-ink">{hover}</b> ₹{nf(sorted.find((d) => d.name === hover)?.cost ?? 0)} per {metricLabel.toLowerCase().includes("attendee") ? "attendee" : "confirmed"}
          </span>
        ) : (
          <span>Portfolio average ₹{nf(portfolio ?? 0)} (red line). Lower is better.</span>
        )}
      </div>
    </div>
  );
}

export function CampaignDailyChart({ data }: { data: { date: string; spend: number; registrants: number; clicks: number }[] }) {
  const { hover, setHover } = useHover();
  const series: Series[] = [
    { key: "spend", name: "Spend", color: "#a5b4fc", money: true },
    { key: "registrants", name: "New registrants", color: "#4f46e5" },
    { key: "clicks", name: "Clicks", color: "#94a3b8" },
  ];
  return (
    <div>
      <ResponsiveContainer width="100%" height={210}>
        <ComposedChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#eef0f3" />
          <XAxis dataKey="date" tickFormatter={fmtDay} tick={{ fontSize: 11 }} minTickGap={24} />
          <YAxis yAxisId="l" tick={{ fontSize: 11 }} width={44} domain={[0, "auto"]} allowDataOverflow tickFormatter={(v) => `₹${Math.round(Number(v) / 1000)}k`} />
          <YAxis yAxisId="r" orientation="right" tick={{ fontSize: 11 }} width={28} />
          <Tooltip content={<Bridge onChange={setHover} />} cursor={{ fill: "#f1f5f9" }} />
          <Legend wrapperStyle={legendStyle} />
          <Bar isAnimationActive={false} yAxisId="l" dataKey="spend" name="Spend" fill="#c7d2fe" />
          <Line isAnimationActive={false} yAxisId="r" type="monotone" dataKey="registrants" name="New registrants" stroke="#4f46e5" dot={false} strokeWidth={2} />
        </ComposedChart>
      </ResponsiveContainer>
      <Readout data={data} xKey="date" hover={hover} series={series} fmtX={fmtDay} />
    </div>
  );
}

export function SponsorWeeklyChart({ data }: { data: { week: string; attempts: number; replies: number; meetings: number; confirmed: number; confirmed_value: number }[] }) {
  const { hover, setHover } = useHover();
  const series: Series[] = [
    { key: "attempts", name: "Touches", color: "#a5b4fc" },
    { key: "replies", name: "Replies", color: "#4f46e5" },
    { key: "meetings", name: "Meetings", color: "#34d399" },
    { key: "confirmed_value", name: "Confirmed", color: "#e11d48", money: true },
  ];
  return (
    <div>
      <ResponsiveContainer width="100%" height={230}>
        <ComposedChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#eef0f3" />
          <XAxis dataKey="week" tickFormatter={fmtDay} tick={{ fontSize: 11 }} />
          <YAxis yAxisId="l" tick={{ fontSize: 11 }} width={32} />
          <YAxis yAxisId="r" orientation="right" tick={{ fontSize: 11 }} width={48} tickFormatter={(v) => `₹${Math.round(Number(v) / 1000)}k`} />
          <Tooltip content={<Bridge onChange={setHover} />} cursor={{ fill: "#f1f5f9" }} />
          <Legend wrapperStyle={legendStyle} />
          <Bar isAnimationActive={false} yAxisId="l" dataKey="attempts" name="Touches" fill="#c7d2fe" />
          <Bar isAnimationActive={false} yAxisId="l" dataKey="meetings" name="Meetings" fill="#a7f3d0" />
          <Line isAnimationActive={false} yAxisId="l" type="monotone" dataKey="replies" name="Replies" stroke="#4f46e5" strokeWidth={2} dot={false} />
          <Line isAnimationActive={false} yAxisId="r" type="stepAfter" dataKey="confirmed_value" name="Confirmed ₹" stroke="#e11d48" strokeWidth={2} dot />
        </ComposedChart>
      </ResponsiveContainer>
      <Readout data={data} xKey="week" hover={hover} series={series} fmtX={(w) => `Week of ${fmtDay(w)}`} />
    </div>
  );
}
