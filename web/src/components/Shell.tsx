"use client";

import clsx from "clsx";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { ReactNode } from "react";
import { BarChart3, ClipboardList, Database, Gauge, Handshake, Home, KanbanSquare, LogOut, Map, Megaphone } from "lucide-react";
import { CoraChat } from "./Copilot";
import { ChatDock } from "./ChatDock";

const NAV = [
  { href: "/staff", label: "Overview", icon: Gauge, group: "Attendees" },
  { href: "/staff/campaigns", label: "Campaigns", icon: Megaphone, group: "Attendees" },
  { href: "/staff/decisions", label: "Decisions", icon: BarChart3, group: "Attendees" },
  { href: "/staff/sponsors", label: "Sponsorship", icon: Handshake, group: "Sponsors" },
  { href: "/staff/sponsors/pipeline", label: "Pipeline", icon: KanbanSquare, group: "Sponsors" },
  { href: "/staff/tasks", label: "Tasks", icon: ClipboardList, group: "Team" },
  { href: "/staff/plan", label: "2027 Plan", icon: Map, group: "Team" },
  { href: "/staff/data", label: "Data & Audit", icon: Database, group: "Team" },
];

const PRESETS = [
  { label: "Launch", date: "2025-01-31" },
  { label: "Mid", date: "2025-03-01" },
  { label: "Revised", date: "2025-03-15" },
  { label: "Event eve", date: "2025-04-11" },
  { label: "Final", date: "2025-04-20" },
];

export function Shell({ children, mode, user }: { children: ReactNode; mode: string; user: { name: string; email: string } }) {
  const pathname = usePathname();
  const params = useSearchParams();
  const router = useRouter();
  const asOf = params.get("asOf") ?? "2025-04-20";
  const showAsOf = !pathname.startsWith("/staff/plan");

  const setAsOf = (d: string) => {
    const p = new URLSearchParams(params.toString());
    p.set("asOf", d);
    router.push(`${pathname}?${p.toString()}`);
  };
  const withAsOf = (href: string) => `${href}?asOf=${asOf}`;
  const logout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  };

  return (
    <div className="flex min-h-screen">
      <aside className="sticky top-0 hidden h-screen w-56 shrink-0 flex-col border-r border-line bg-panel md:flex">
        {/* h-14 matches the top bar so both header rows line up */}
        <Link href="/staff" className="flex h-14 shrink-0 flex-col justify-center border-b border-line px-4">
          <div className="text-sm font-bold leading-tight tracking-tight">CampusFest Growth Center</div>
          <div className="text-[11px] leading-tight text-muted">IIT Bombay · Attendees &amp; sponsorship</div>
        </Link>
        <nav className="flex-1 space-y-0.5 p-2">
          {NAV.map((n, i) => {
            const active = n.href === "/staff" || n.href === "/staff/sponsors" ? pathname === n.href : pathname.startsWith(n.href);
            const header = i === 0 || NAV[i - 1].group !== n.group;
            return (
              <div key={n.href}>
              {header && <div className="px-3 pb-1 pt-3 text-[10px] font-semibold uppercase tracking-wider text-slate-400">{n.group}</div>}
              <Link href={withAsOf(n.href)} className={clsx("flex items-center gap-2 rounded-lg px-3 py-2 text-sm", active ? "bg-indigo-50 font-medium text-indigo-700" : "text-slate-600 hover:bg-slate-50")}>
                <n.icon size={16} /> {n.label}
              </Link>
              </div>
            );
          })}
          <div className="px-3 pb-1 pt-3 text-[10px] font-semibold uppercase tracking-wider text-slate-400">Site</div>
          <Link href="/" className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-600 hover:bg-slate-50">
            <Home size={16} /> Public site
          </Link>
        </nav>
        <div className="border-t border-line p-3 text-xs text-muted">
          <div className="font-medium text-ink">{user.name}</div>
          <div className="truncate">{user.email}</div>
          <div className="mt-1">
            Data: <span className={mode === "database" ? "text-emerald-700" : "text-amber-700"}>{mode === "database" ? "live database" : "read-only source"}</span>
          </div>
          <button onClick={logout} className="mt-2 flex items-center gap-1 rounded-md border border-line px-2 py-1 text-xs text-slate-700 hover:bg-slate-50">
            <LogOut size={12} /> Log out
          </button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center gap-2 overflow-x-auto border-b border-line bg-panel/95 px-4 backdrop-blur">
          <div className="flex items-center gap-1 md:hidden">
            {NAV.map((n) => (
              <Link key={n.href} href={withAsOf(n.href)} className="rounded p-1.5 text-slate-600 hover:bg-slate-100" title={n.label}>
                <n.icon size={16} />
              </Link>
            ))}
          </div>
          {showAsOf ? (
            <>
              <div className="flex shrink-0 items-center gap-2 text-xs">
                <span className="font-medium text-muted">Data as of</span>
                <input type="date" value={asOf} min="2025-01-15" max="2025-04-20" onChange={(e) => e.target.value && setAsOf(e.target.value)} className="rounded-md border border-line px-2 py-1 text-xs" />
                <span className="hidden text-muted lg:inline">end of day IST</span>
              </div>
              <div className="flex shrink-0 gap-1">
                {PRESETS.map((p) => (
                  <button key={p.date} onClick={() => setAsOf(p.date)} className={clsx("rounded-full px-2.5 py-1 text-xs", asOf === p.date ? "bg-ink text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200")}>
                    {p.label}
                  </button>
                ))}
              </div>
            </>
          ) : (
            <div className="text-xs text-muted">CampusFest 2027 plan · IIT Bombay · 10–11 April 2027</div>
          )}
          <div className="ml-auto hidden shrink-0 text-xs text-muted sm:block">Ask Cora (bottom-right) about any number on this page</div>
        </header>
        <main className="mx-auto w-full max-w-[1400px] flex-1 p-4 pb-28 md:p-6 md:pb-28">{children}</main>
      </div>
      <ChatDock who="cora" title="Cora" subtitle="Staff growth copilot · grounded in live campaign data">
        <CoraChat asOf={asOf} />
      </ChatDock>
    </div>
  );
}
