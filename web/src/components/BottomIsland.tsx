"use client";

import clsx from "clsx";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { LucideIcon } from "lucide-react";

export interface IslandItem {
  href: string;
  label: string;
  icon: LucideIcon;
  /** match the path exactly instead of by prefix */
  exact?: boolean;
}

const TONES = {
  indigo: "bg-indigo-500 text-white",
  emerald: "bg-emerald-500 text-white",
  orange: "bg-gradient-to-r from-orange-500 to-pink-500 text-white",
};

/** Floating bottom navigation for phones. The active page expands to show its label. */
export function BottomIsland({ items, tone, suffix = "" }: { items: IslandItem[]; tone: keyof typeof TONES; suffix?: string }) {
  const pathname = usePathname();
  const isActive = (i: IslandItem) => {
    const path = i.href.split("#")[0].split("?")[0];
    return i.exact ? pathname === path : pathname === path || pathname.startsWith(`${path}/`);
  };
  return (
    <nav
      aria-label="Primary"
      className="fixed bottom-3 left-3 z-40 flex items-center gap-1 rounded-full border border-white/10 bg-slate-900/90 p-1.5 shadow-2xl shadow-slate-900/30 backdrop-blur-md md:hidden"
      style={{ paddingBottom: "calc(0.375rem + env(safe-area-inset-bottom) * 0.5)" }}
    >
      {items.map((i) => {
        const active = isActive(i);
        return (
          <Link
            key={i.href + i.label}
            href={i.href.includes("#") ? i.href : `${i.href}${suffix}`}
            aria-label={i.label}
            aria-current={active ? "page" : undefined}
            className={clsx("flex h-11 items-center justify-center gap-1.5 rounded-full transition-all duration-300", active ? `${TONES[tone]} px-3.5` : "w-11 text-slate-300 active:bg-white/10")}
          >
            <i.icon size={19} strokeWidth={active ? 2.4 : 2} />
            {active && <span className="whitespace-nowrap text-xs font-semibold">{i.label}</span>}
          </Link>
        );
      })}
    </nav>
  );
}
