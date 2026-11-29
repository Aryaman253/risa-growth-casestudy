"use client";

import clsx from "clsx";
import { useEffect, useState, type ReactNode } from "react";
import { X } from "lucide-react";
import { CoraFace, CupaFace } from "./Mascots";

/**
 * Floating mascot button (bottom-right). Clicking it slides a chat panel up over the page -
 * the page stays visible and usable around it.
 */
/** Storage flags for the one-time greeting. Cupa: once per visit (session). Cora: once per login (cleared on logout). */
export const GREET_KEYS = { cupa: "cf_greeted_cupa", cora: "cf_greeted_cora" } as const;

export function ChatDock({ who, title, subtitle, greeting, lowered = false, children }: { who: "cora" | "cupa"; title: string; subtitle: string; greeting?: string; lowered?: boolean; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [seen, setSeen] = useState(false);
  const [greet, setGreet] = useState(false);

  useEffect(() => {
    if (!greeting) return;
    let store: Storage | null = null;
    try {
      store = who === "cupa" ? window.sessionStorage : window.localStorage;
      if (store.getItem(GREET_KEYS[who])) return;
    } catch {
      return;
    }
    const show = window.setTimeout(() => {
      setGreet(true);
      try {
        store?.setItem(GREET_KEYS[who], "1");
      } catch {}
    }, 1200);
    const hide = window.setTimeout(() => setGreet(false), 1200 + 7000);
    return () => {
      window.clearTimeout(show);
      window.clearTimeout(hide);
    };
  }, [greeting, who]);
  const Face = who === "cora" ? CoraFace : CupaFace;
  const ring = who === "cora" ? "bg-violet-400" : "bg-orange-400";
  return (
    <>
      <div
        role="dialog"
        aria-label={title}
        aria-hidden={!open}
        className={clsx(
          // phones: near-full-screen bottom sheet above the island; larger screens: floating panel
          "fixed inset-x-2 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] top-16 z-50 flex flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-2xl transition-all duration-300 ease-out md:inset-x-auto md:bottom-24 md:right-6 md:top-auto md:h-[min(640px,calc(100vh-8rem))] md:w-[430px]",
          open ? "pointer-events-auto translate-y-0 opacity-100" : "pointer-events-none translate-y-8 opacity-0",
        )}
      >
        <header className={clsx("flex items-center gap-3 px-4 py-3 text-white", who === "cora" ? "bg-gradient-to-r from-indigo-500 via-violet-600 to-sky-500" : "bg-gradient-to-r from-amber-400 via-orange-500 to-pink-500")}>
          <Face size={36} />
          <div className="min-w-0 flex-1">
            <div className="text-sm font-semibold">{title}</div>
            <div className="truncate text-xs text-white/85">{subtitle}</div>
          </div>
          <button onClick={() => setOpen(false)} className="rounded-full p-1 hover:bg-white/20" aria-label="Close chat">
            <X size={18} />
          </button>
        </header>
        <div className="flex min-h-0 flex-1 flex-col">{open || seen ? children : null}</div>
      </div>

      {greet && !open && greeting && (
        <div className={clsx("greet-pop fixed right-[4.6rem] z-50 max-w-[min(250px,calc(100vw-6rem))] md:bottom-8 md:right-[6.25rem]", lowered ? "bottom-[calc(1.5rem+env(safe-area-inset-bottom))]" : "bottom-[calc(6.1rem+env(safe-area-inset-bottom))]")}>
          <div className={clsx("relative rounded-2xl rounded-br-md border bg-white py-2 pl-3 pr-7 text-[13px] leading-snug text-ink shadow-xl", who === "cora" ? "border-violet-200" : "border-orange-200")}>
            <button
              className="text-left"
              onClick={() => {
                setGreet(false);
                setOpen(true);
                setSeen(true);
              }}
            >
              {greeting}
            </button>
            <button onClick={() => setGreet(false)} className="absolute right-1.5 top-1.5 rounded-full p-0.5 text-slate-400 hover:bg-slate-100" aria-label="Dismiss">
              <X size={13} />
            </button>
          </div>
        </div>
      )}

      <button
        onClick={() => {
          setOpen(!open);
          setSeen(true);
          setGreet(false);
        }}
        className={clsx("group fixed right-4 z-50 md:bottom-5 md:right-6", lowered ? "bottom-[calc(1rem+env(safe-area-inset-bottom))]" : "bottom-[calc(5.6rem+env(safe-area-inset-bottom))]", open && "max-md:hidden")}
        aria-label={open ? `Close ${title}` : `Open ${title}`}
        title={open ? "Close" : `Chat with ${title}`}
      >
        <span className="relative block">
          {!seen && <span className={clsx("mascot-ping absolute inset-0 rounded-full", ring)} />}
          <span className="mascot-bob relative block rounded-full shadow-lg ring-4 ring-white transition-transform group-hover:scale-110">
            <span className="md:hidden">
              <Face size={50} />
            </span>
            <span className="hidden md:block">
              <Face size={60} />
            </span>
          </span>
          <span className="pointer-events-none absolute -top-8 right-0 hidden whitespace-nowrap md:block rounded-full bg-ink px-2.5 py-1 text-[11px] font-medium text-white opacity-0 shadow transition-opacity group-hover:opacity-100">
            {open ? "Close" : `Ask ${title}`}
          </span>
        </span>
      </button>
    </>
  );
}
