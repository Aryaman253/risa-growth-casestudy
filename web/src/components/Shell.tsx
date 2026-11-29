"use client";

import clsx from "clsx";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { BarChart3, CalendarDays, ClipboardList, Database, Gauge, Handshake, Home, KanbanSquare, LogOut, Map, Megaphone, Menu, Target, Users, X } from "lucide-react";
import { CoraChat } from "./Copilot";
import { ChatDock } from "./ChatDock";
import { BottomIsland, type IslandItem } from "./BottomIsland";
import { LogoutDialog } from "./LogoutDialog";

const NAV = [
  { href: "/staff", label: "Overview", icon: Gauge, group: "Attendees" },
  { href: "/staff/campaigns", label: "Campaigns", icon: Megaphone, group: "Attendees" },
  { href: "/staff/decisions", label: "Decisions", icon: BarChart3, group: "Attendees" },
  { href: "/staff/bets", label: "Bets", icon: Target, group: "Attendees" },
  { href: "/staff/sponsors", label: "Sponsorship", icon: Handshake, group: "Sponsors" },
  { href: "/staff/sponsors/pipeline", label: "Pipeline", icon: KanbanSquare, group: "Sponsors" },
  { href: "/staff/tasks", label: "Tasks", icon: ClipboardList, group: "Team" },
  { href: "/staff/plan", label: "2027 Plan", icon: Map, group: "Team" },
  { href: "/staff/data", label: "Data & Audit", icon: Database, group: "Team" },
];

type Track = "attendees" | "sponsors";
/** Pages shown in the mobile bottom island for each track. */
const ISLAND: Record<Track, IslandItem[]> = {
  attendees: [
    { href: "/staff", label: "Overview", icon: Gauge, exact: true },
    { href: "/staff/campaigns", label: "Campaigns", icon: Megaphone },
    { href: "/staff/decisions", label: "Decide", icon: BarChart3 },
    { href: "/staff/bets", label: "Bets", icon: Target },
    { href: "/staff/plan", label: "Plan", icon: Map },
    { href: "/staff/tasks", label: "Tasks", icon: ClipboardList },
  ],
  sponsors: [
    { href: "/staff/sponsors", label: "Overview", icon: Handshake, exact: true },
    { href: "/staff/sponsors/pipeline", label: "Pipeline", icon: KanbanSquare },
    { href: "/staff/tasks", label: "Tasks", icon: ClipboardList },
  ],
};
const TRACK_HOME: Record<Track, string> = { attendees: "/staff", sponsors: "/staff/sponsors" };

const PRESETS = [
  { label: "Launch", date: "2025-01-31" },
  { label: "Mid", date: "2025-03-01" },
  { label: "Revised", date: "2025-03-15" },
  { label: "Event eve", date: "2025-04-11" },
  { label: "Final", date: "2025-04-20" },
];

function pageTitle(pathname: string) {
  const exact = NAV.find((n) => n.href === pathname);
  if (exact) return exact.label;
  if (pathname.startsWith("/staff/campaigns/")) return "Campaign";
  return NAV.filter((n) => pathname.startsWith(n.href)).sort((a, b) => b.href.length - a.href.length)[0]?.label ?? "Growth Center";
}

export function Shell({ children, mode, user }: { children: ReactNode; mode: string; user: { name: string; email: string } }) {
  const pathname = usePathname();
  const params = useSearchParams();
  const router = useRouter();
  const asOf = params.get("asOf") ?? "2025-04-20";
  const showAsOf = !pathname.startsWith("/staff/plan");
  // Plan and Data & Audit are reference pages: no bottom island there on phones.
  const noIsland = ["/staff/plan", "/staff/data"].some((p) => pathname.startsWith(p));
  const [drawer, setDrawer] = useState(false);

  // Track: decided by the page; shared pages (tasks, data, plan) keep the last track used.
  const pageTrack: Track | null = pathname.startsWith("/staff/sponsors") ? "sponsors" : ["/staff/tasks", "/staff/data", "/staff/plan"].some((p) => pathname.startsWith(p)) ? null : "attendees";
  const [track, setTrack] = useState<Track>(pageTrack ?? "attendees");
  useEffect(() => {
    if (pageTrack) {
      setTrack(pageTrack);
      try {
        localStorage.setItem("gc_track", pageTrack);
      } catch {}
    } else {
      try {
        const t = localStorage.getItem("gc_track");
        if (t === "attendees" || t === "sponsors") setTrack(t);
      } catch {}
    }
  }, [pageTrack]);
  useEffect(() => setDrawer(false), [pathname]);

  const setAsOf = (d: string) => {
    const p = new URLSearchParams(params.toString());
    p.set("asOf", d);
    router.push(`${pathname}?${p.toString()}`);
  };
  const withAsOf = (href: string) => `${href}?asOf=${asOf}`;
  const [confirmLogout, setConfirmLogout] = useState(false);
  const logout = () => {
    setDrawer(false);
    setConfirmLogout(true);
  };
  const switchTrack = (t: Track) => {
    setTrack(t);
    try {
      localStorage.setItem("gc_track", t);
    } catch {}
    router.push(withAsOf(TRACK_HOME[t]));
  };

  return (
    <div className="flex min-h-screen">
      {/* ---------- Desktop sidebar ---------- */}
      <aside className="sticky top-0 hidden h-screen w-56 shrink-0 flex-col border-r border-line bg-panel md:flex">
        {/* h-14 matches the top bar so both header rows line up */}
        <Link href="/staff" className="flex h-14 shrink-0 flex-col justify-center border-b border-line px-4">
          <div className="text-sm font-bold leading-tight tracking-tight">CampusFest Growth Center</div>
          <div className="text-[11px] leading-tight text-muted">IIT Bombay</div>
        </Link>
        <nav className="flex-1 overflow-y-auto p-2">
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
        {/* ---------- Desktop top bar ---------- */}
        <header className="sticky top-0 z-20 hidden h-14 shrink-0 items-center gap-2 overflow-x-auto border-b border-line bg-panel/95 px-4 backdrop-blur md:flex">
          {/* On the 2027 Plan the date does not apply: keep the controls in place (no layout jump) but disabled. */}
          <div className="flex shrink-0 items-center gap-2" title={showAsOf ? undefined : "The 2027 plan is not tied to the 2025 data date"} aria-disabled={!showAsOf}>
            <div className={clsx("flex shrink-0 items-center gap-2", !showAsOf && "pointer-events-none select-none opacity-40")}>
              <div className="flex shrink-0 items-center gap-2 text-xs">
                <span className="font-medium text-muted">Data as of</span>
                <input type="date" disabled={!showAsOf} value={asOf} min="2025-01-15" max="2025-04-20" onChange={(e) => e.target.value && setAsOf(e.target.value)} className="rounded-md border border-line px-2 py-1 text-xs disabled:bg-slate-50" />
                <span className="hidden text-muted lg:inline">end of day IST</span>
              </div>
              <div className="flex shrink-0 gap-1">
                {PRESETS.map((p) => (
                  <button key={p.date} disabled={!showAsOf} tabIndex={showAsOf ? 0 : -1} onClick={() => setAsOf(p.date)} className={clsx("rounded-full px-2.5 py-1 text-xs", asOf === p.date ? "bg-ink text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200")}>
                    {p.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
          <div className="ml-auto hidden shrink-0 text-xs text-muted lg:block">Ask Cora (bottom-right) about any number on this page</div>
        </header>

        {/* ---------- Mobile top bar ---------- */}
        <header className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b border-line bg-panel/95 px-3 backdrop-blur md:hidden">
          <button onClick={() => setDrawer(true)} className="rounded-lg p-2 text-slate-700 active:bg-slate-100" aria-label="Open menu">
            <Menu size={20} />
          </button>
          <div className="min-w-0 flex-1">
            <div className={clsx("text-[10px] font-semibold uppercase tracking-wider", !pageTrack ? "text-slate-500" : track === "sponsors" ? "text-emerald-600" : "text-indigo-600")}>{!pageTrack ? "Team" : track === "sponsors" ? "Sponsorship" : "Attendees"}</div>
            <div className="truncate text-sm font-semibold leading-tight">{pageTitle(pathname)}</div>
          </div>
          {(
            <button disabled={!showAsOf} aria-disabled={!showAsOf} onClick={() => setDrawer(true)} className={clsx("flex shrink-0 items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-xs text-slate-700", !showAsOf && "pointer-events-none opacity-40")}>
              <CalendarDays size={13} /> {new Date(`${asOf}T00:00:00Z`).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "UTC" })}
            </button>
          )}
        </header>

        <main className={clsx("mx-auto w-full max-w-[1400px] flex-1 p-3 sm:p-4 md:p-6 md:pb-28", noIsland ? "pb-[calc(5.5rem+env(safe-area-inset-bottom))]" : "pb-[calc(8rem+env(safe-area-inset-bottom))]")}>{children}</main>
      </div>

      {/* ---------- Mobile drawer ---------- */}
      <div className={clsx("fixed inset-0 z-[60] md:hidden", drawer ? "pointer-events-auto" : "pointer-events-none")}>
        <div className={clsx("absolute inset-0 bg-slate-900/40 transition-opacity", drawer ? "opacity-100" : "opacity-0")} onClick={() => setDrawer(false)} />
        <aside className={clsx("absolute left-0 top-0 flex h-full w-[92%] max-w-[380px] flex-col bg-white shadow-2xl transition-transform duration-300", drawer ? "translate-x-0" : "-translate-x-full")}>
          <div className="flex h-14 items-center justify-between border-b border-line px-4">
            <div>
              <div className="text-sm font-bold">CampusFest Growth Center</div>
              <div className="text-[11px] text-muted">IIT Bombay</div>
            </div>
            <button onClick={() => setDrawer(false)} className="rounded-lg p-2 active:bg-slate-100" aria-label="Close menu">
              <X size={18} />
            </button>
          </div>
          <div className="flex-1 space-y-5 overflow-y-auto p-4">
            <section>
              <div className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">Track</div>
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    { t: "attendees" as const, label: "Attendees", icon: Users, on: "border-indigo-400 bg-indigo-50 text-indigo-700" },
                    { t: "sponsors" as const, label: "Sponsorship", icon: Handshake, on: "border-emerald-400 bg-emerald-50 text-emerald-700" },
                  ]
                ).map((x) => (
                  <button key={x.t} onClick={() => switchTrack(x.t)} className={clsx("flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-semibold", track === x.t ? x.on : "border-line text-slate-700")}>
                    <x.icon size={17} /> {x.label}
                  </button>
                ))}
              </div>
            </section>
            {(
              <section aria-disabled={!showAsOf} className={clsx(!showAsOf && "pointer-events-none select-none opacity-40")}>
                <div className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">Data as of (end of day IST){!showAsOf && " · not used on the 2027 Plan"}</div>
                <input type="date" disabled={!showAsOf} value={asOf} min="2025-01-15" max="2025-04-20" onChange={(e) => e.target.value && setAsOf(e.target.value)} className="w-full rounded-lg border border-line px-3 py-2 text-sm" />
                <div className="mt-2 flex flex-nowrap justify-between gap-1">
                  {PRESETS.map((p) => (
                    <button key={p.date} disabled={!showAsOf} tabIndex={showAsOf ? 0 : -1} onClick={() => setAsOf(p.date)} className={clsx("whitespace-nowrap rounded-full px-2.5 py-1 text-[11px]", asOf === p.date ? "bg-ink text-white" : "bg-slate-100 text-slate-600")}>
                      {p.label}
                    </button>
                  ))}
                </div>
              </section>
            )}
            <section>
              <div className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">All pages</div>
              <div className="space-y-0.5">
                {NAV.map((n) => {
                  const active = n.href === "/staff" || n.href === "/staff/sponsors" ? pathname === n.href : pathname.startsWith(n.href);
                  return (
                    <Link key={n.href} href={withAsOf(n.href)} className={clsx("flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm", active ? "bg-slate-100 font-medium" : "text-slate-700")}>
                      <n.icon size={17} /> {n.label}
                      <span className="ml-auto text-[10px] uppercase text-slate-400">{n.group}</span>
                    </Link>
                  );
                })}
                <Link href="/" className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-slate-700">
                  <Home size={17} /> Public site
                </Link>
              </div>
            </section>
          </div>
          <div className="border-t border-line p-4 text-xs text-muted">
            <div className="font-medium text-ink">{user.name}</div>
            <div className="truncate">{user.email}</div>
            <div className="mt-1">
              Data: <span className={mode === "database" ? "text-emerald-700" : "text-amber-700"}>{mode === "database" ? "live database" : "read-only source"}</span>
            </div>
            <button onClick={logout} className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-lg border border-line py-2 text-sm text-slate-700">
              <LogOut size={14} /> Log out
            </button>
          </div>
        </aside>
      </div>

      <LogoutDialog variant="staff" open={confirmLogout} onClose={() => setConfirmLogout(false)} />
      {!noIsland && <BottomIsland items={ISLAND[track]} tone={track === "sponsors" ? "emerald" : "indigo"} suffix={`?asOf=${asOf}`} />}
      <ChatDock who="cora" lowered={noIsland} title="Cora" subtitle="Staff growth copilot · grounded in live data" greeting="Hey, I’m Cora, your AI crew-mate. Ask me about any number here.">
        <CoraChat asOf={asOf} />
      </ChatDock>
    </div>
  );
}
