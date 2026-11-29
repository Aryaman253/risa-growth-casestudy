"use client";

import clsx from "clsx";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { BarChart3, Bot, ClipboardList, Database, Gauge, LifeBuoy, Map, Megaphone } from "lucide-react";
import { Copilot } from "./Copilot";

const NAV = [
  { href: "/", label: "Overview", icon: Gauge },
  { href: "/campaigns", label: "Campaigns", icon: Megaphone },
  { href: "/decisions", label: "Decisions", icon: BarChart3 },
  { href: "/tasks", label: "Tasks", icon: ClipboardList },
  { href: "/plan", label: "2027 Plan", icon: Map },
  { href: "/data", label: "Data & Audit", icon: Database },
];

const PRESETS = [
  { label: "Launch", date: "2025-01-31" },
  { label: "Mid", date: "2025-03-01" },
  { label: "Revised", date: "2025-03-15" },
  { label: "Event eve", date: "2025-04-11" },
  { label: "Final", date: "2025-04-20" },
];

const TEAM = ["Aryaman Pillai", "Meera Iyer", "Arjun Verma", "Nisha Rao", "Dev Malhotra", "Riya Kapoor", "Kabir Shah"];

export function Shell({ children, mode }: { children: ReactNode; mode: string }) {
  const pathname = usePathname();
  const params = useSearchParams();
  const router = useRouter();
  const asOf = params.get("asOf") ?? "2025-04-20";
  const [actor, setActor] = useState("Aryaman Pillai");
  const [chatOpen, setChatOpen] = useState(false);

  useEffect(() => {
    try {
      setActor(localStorage.getItem("gc_actor") || "Aryaman Pillai");
    } catch {}
  }, []);

  const setAsOf = (d: string) => {
    const p = new URLSearchParams(params.toString());
    p.set("asOf", d);
    router.push(`${pathname}?${p.toString()}`);
  };
  const withAsOf = (href: string) => `${href}?asOf=${asOf}`;

  if (pathname.startsWith("/help")) return <>{children}</>;

  return (
    <div className="flex min-h-screen">
      <aside className="sticky top-0 hidden h-screen w-56 shrink-0 flex-col border-r border-line bg-panel md:flex">
        <div className="border-b border-line px-4 py-4">
          <div className="text-sm font-bold tracking-tight">CampusFest Growth Center</div>
          <div className="text-xs text-muted">IIT Bombay · Attendee growth</div>
        </div>
        <nav className="flex-1 space-y-0.5 p-2">
          {NAV.map((n) => {
            const active = n.href === "/" ? pathname === "/" : pathname.startsWith(n.href);
            return (
              <Link key={n.href} href={withAsOf(n.href)} className={clsx("flex items-center gap-2 rounded-lg px-3 py-2 text-sm", active ? "bg-indigo-50 font-medium text-indigo-700" : "text-slate-600 hover:bg-slate-50")}>
                <n.icon size={16} /> {n.label}
              </Link>
            );
          })}
          <a href="/help" target="_blank" className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-600 hover:bg-slate-50">
            <LifeBuoy size={16} /> Visitor help bot ↗
          </a>
        </nav>
        <div className="border-t border-line p-3 text-xs text-muted">
          <div className="mb-1">Acting as</div>
          <select
            value={actor}
            onChange={(e) => {
              setActor(e.target.value);
              try {
                localStorage.setItem("gc_actor", e.target.value);
              } catch {}
            }}
            className="w-full rounded-md border border-line bg-white px-2 py-1 text-xs text-ink"
          >
            {TEAM.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
          <div className="mt-2">
            Data: <span className={mode === "database" ? "text-emerald-700" : "text-amber-700"}>{mode === "database" ? "live database" : "read-only source"}</span>
          </div>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex flex-wrap items-center gap-2 border-b border-line bg-panel/95 px-4 py-2 backdrop-blur">
          <div className="flex items-center gap-2 md:hidden">
            {NAV.map((n) => (
              <Link key={n.href} href={withAsOf(n.href)} className="rounded p-1.5 text-slate-600 hover:bg-slate-100" title={n.label}>
                <n.icon size={16} />
              </Link>
            ))}
          </div>
          <div className="flex items-center gap-2 text-xs">
            <span className="font-medium text-muted">Data as of</span>
            <input type="date" value={asOf} min="2025-01-15" max="2025-04-20" onChange={(e) => e.target.value && setAsOf(e.target.value)} className="rounded-md border border-line px-2 py-1 text-xs" />
            <span className="text-muted">end of day IST</span>
          </div>
          <div className="flex flex-wrap gap-1">
            {PRESETS.map((p) => (
              <button key={p.date} onClick={() => setAsOf(p.date)} className={clsx("rounded-full px-2.5 py-1 text-xs", asOf === p.date ? "bg-ink text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200")}>
                {p.label}
              </button>
            ))}
          </div>
          <button onClick={() => setChatOpen(true)} className="ml-auto flex items-center gap-1.5 rounded-lg bg-brand px-3 py-1.5 text-sm font-medium text-white shadow-sm hover:bg-indigo-700">
            <Bot size={16} /> Growth Copilot
          </button>
        </header>
        <main className="mx-auto w-full max-w-[1400px] flex-1 p-4 md:p-6">{children}</main>
      </div>
      <Copilot open={chatOpen} onClose={() => setChatOpen(false)} asOf={asOf} />
    </div>
  );
}
