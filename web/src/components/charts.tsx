"use client";

import { Area, Bar, BarChart, CartesianGrid, ComposedChart, Legend, Line, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

const fmtDay = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "UTC" });
const nf = (v: number) => v.toLocaleString("en-IN");

export function CumulativeChart({ data, goal, eventDate }: { data: { date: string; cum_registrants: number; confirmed: number; cum_identified: number }[]; goal?: number | null; eventDate: string }) {
  return (
    <ResponsiveContainer width="100%" height={260}>
      <ComposedChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#eef0f3" />
        <XAxis dataKey="date" tickFormatter={fmtDay} tick={{ fontSize: 11 }} minTickGap={24} />
        <YAxis tick={{ fontSize: 11 }} width={44} />
        <Tooltip labelFormatter={(l) => fmtDay(String(l))} formatter={(v) => nf(Number(v))} />
        <Legend wrapperStyle={{ fontSize: 12 }} />
        <Area type="monotone" dataKey="cum_identified" name="Identified (external)" fill="#e0e7ff" stroke="#a5b4fc" />
        <Line type="monotone" dataKey="cum_registrants" name="Registrants (external)" stroke="#4f46e5" strokeWidth={2} dot={false} />
        <Line type="monotone" dataKey="confirmed" name="Confirmed (as of day)" stroke="#059669" strokeWidth={2} dot={false} />
        {goal ? <ReferenceLine y={goal} stroke="#e11d48" strokeDasharray="4 4" label={{ value: `Registration goal ${nf(goal)}`, fontSize: 11, fill: "#e11d48", position: "insideTopLeft" }} /> : null}
        <ReferenceLine x={eventDate} stroke="#0f172a" strokeDasharray="2 2" label={{ value: "Event", fontSize: 11, position: "top" }} />
      </ComposedChart>
    </ResponsiveContainer>
  );
}

export function DailySpendChart({ data }: { data: { date: string; spend: number; new_registrants: number }[] }) {
  return (
    <ResponsiveContainer width="100%" height={220}>
      <ComposedChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#eef0f3" />
        <XAxis dataKey="date" tickFormatter={fmtDay} tick={{ fontSize: 11 }} minTickGap={24} />
        <YAxis yAxisId="l" tick={{ fontSize: 11 }} width={44} />
        <YAxis yAxisId="r" orientation="right" tick={{ fontSize: 11 }} width={44} />
        <Tooltip labelFormatter={(l) => fmtDay(String(l))} formatter={(v, n) => (String(n).includes("₹") ? `₹${nf(Number(v))}` : nf(Number(v)))} />
        <Legend wrapperStyle={{ fontSize: 12 }} />
        <Bar yAxisId="l" dataKey="spend" name="Net spend (₹)" fill="#c7d2fe" />
        <Line yAxisId="r" type="monotone" dataKey="new_registrants" name="New registrants" stroke="#4f46e5" dot={false} strokeWidth={2} />
      </ComposedChart>
    </ResponsiveContainer>
  );
}

export function CampaignCostChart({ data, metricLabel }: { data: { name: string; cost: number | null; portfolio: number | null }[]; metricLabel: string }) {
  const portfolio = data.find((d) => d.portfolio !== null)?.portfolio ?? null;
  return (
    <ResponsiveContainer width="100%" height={Math.max(180, data.length * 34)}>
      <BarChart data={data} layout="vertical" margin={{ top: 4, right: 24, left: 8, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#eef0f3" />
        <XAxis type="number" tick={{ fontSize: 11 }} tickFormatter={(v) => `₹${v}`} />
        <YAxis type="category" dataKey="name" width={130} tick={{ fontSize: 11 }} />
        <Tooltip formatter={(v) => `₹${Math.round(Number(v)).toLocaleString("en-IN")}`} />
        <Bar dataKey="cost" name={metricLabel} fill="#6366f1" radius={[0, 4, 4, 0]} />
        {portfolio ? <ReferenceLine x={portfolio} stroke="#e11d48" strokeDasharray="4 4" label={{ value: "portfolio", fontSize: 10, fill: "#e11d48", position: "top" }} /> : null}
      </BarChart>
    </ResponsiveContainer>
  );
}

export function CampaignDailyChart({ data }: { data: { date: string; spend: number; registrants: number; clicks: number }[] }) {
  return (
    <ResponsiveContainer width="100%" height={220}>
      <ComposedChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#eef0f3" />
        <XAxis dataKey="date" tickFormatter={fmtDay} tick={{ fontSize: 11 }} minTickGap={24} />
        <YAxis yAxisId="l" tick={{ fontSize: 11 }} width={44} />
        <YAxis yAxisId="r" orientation="right" tick={{ fontSize: 11 }} width={36} />
        <Tooltip labelFormatter={(l) => fmtDay(String(l))} />
        <Legend wrapperStyle={{ fontSize: 12 }} />
        <Bar yAxisId="l" dataKey="spend" name="Net spend (₹)" fill="#c7d2fe" />
        <Line yAxisId="r" type="monotone" dataKey="registrants" name="New registrants" stroke="#4f46e5" dot={false} strokeWidth={2} />
      </ComposedChart>
    </ResponsiveContainer>
  );
}

export function SponsorWeeklyChart({ data }: { data: { week: string; attempts: number; replies: number; meetings: number; confirmed: number; confirmed_value: number }[] }) {
  return (
    <ResponsiveContainer width="100%" height={240}>
      <ComposedChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#eef0f3" />
        <XAxis dataKey="week" tickFormatter={fmtDay} tick={{ fontSize: 11 }} />
        <YAxis yAxisId="l" tick={{ fontSize: 11 }} width={36} />
        <YAxis yAxisId="r" orientation="right" tick={{ fontSize: 11 }} width={56} tickFormatter={(v) => `₹${Math.round(Number(v) / 1000)}k`} />
        <Tooltip labelFormatter={(l) => `Week of ${fmtDay(String(l))}`} formatter={(v, n) => (String(n).includes("₹") ? `₹${nf(Number(v))}` : nf(Number(v)))} />
        <Legend wrapperStyle={{ fontSize: 12 }} />
        <Bar yAxisId="l" dataKey="attempts" name="Outreach / inbound touches" fill="#c7d2fe" />
        <Bar yAxisId="l" dataKey="meetings" name="Meetings held" fill="#a7f3d0" />
        <Line yAxisId="l" type="monotone" dataKey="replies" name="Replies" stroke="#4f46e5" strokeWidth={2} dot={false} />
        <Line yAxisId="r" type="stepAfter" dataKey="confirmed_value" name="Confirmed value (₹)" stroke="#e11d48" strokeWidth={2} dot />
      </ComposedChart>
    </ResponsiveContainer>
  );
}
