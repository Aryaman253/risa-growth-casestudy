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
  indigo: "bg-indigo-500",
  emerald: "bg-emerald-500",
  orange: "bg-gradient-to-r from-orange-500 to-pink-500",
};

/**
 * Full-width floating navigation for phones. Every slot has a fixed width, so the island never resizes;
 * a single highlight pill slides to the active slot.
 */
export function BottomIsland({ items, tone, suffix = "" }: { items: IslandItem[]; tone: keyof typeof TONES; suffix?: string }) {
  const pathname = usePathname();
  const isActive = (i: IslandItem) => {
    const path = i.href.split("#")[0].split("?")[0];
    return i.exact ? pathname === path : pathname === path || pathname.startsWith(`${path}/`);
  };
  // most specific match wins (e.g. /me/profile over /me)
  const activeIdx = items.reduce((best, it, idx) => (isActive(it) && (best < 0 || it.href.length > items[best].href.length) ? idx : best), -1);
  const n = items.length;

  return (
    <nav
      aria-label="Primary"
      className="fixed inset-x-3 z-40 rounded-[22px] border border-white/[0.08] bg-[#121212]/95 p-1.5 shadow-2xl shadow-black/40 backdrop-blur-md md:hidden"
      style={{ bottom: "calc(0.75rem + env(safe-area-inset-bottom))" }}
    >
      <div className="relative grid" style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }}>
        {activeIdx >= 0 && (
          <span
            aria-hidden
            className={clsx("absolute inset-y-0 left-0 rounded-[16px] shadow-lg transition-transform duration-300 ease-out", TONES[tone])}
            style={{ width: `${100 / n}%`, transform: `translateX(${activeIdx * 100}%)` }}
          />
        )}
        {items.map((i, idx) => {
          const active = idx === activeIdx;
          return (
            <Link
              key={i.href + i.label}
              href={i.href.includes("#") || i.href.includes("?") ? i.href : `${i.href}${suffix}`}
              aria-label={i.label}
              aria-current={active ? "page" : undefined}
              className={clsx("relative z-10 flex h-[52px] flex-col items-center justify-center gap-0.5 rounded-[16px] transition-colors duration-200", active ? "text-white" : "text-neutral-400 active:text-white")}
            >
              <i.icon size={19} strokeWidth={active ? 2.4 : 2} />
              <span className="max-w-full truncate px-1 text-[10px] font-medium leading-none">{i.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
