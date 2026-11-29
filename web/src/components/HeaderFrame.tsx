"use client";

import clsx from "clsx";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";

/** On the landing page the header floats transparently over the hero and turns white once you scroll. */
export function HeaderFrame({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const overHero = pathname === "/";
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 24);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  const clear = overHero && !scrolled;
  return (
    <header data-over={clear ? "true" : "false"} className={clsx("sticky top-0 z-30 transition-colors duration-300", clear ? "border-b border-transparent bg-transparent" : "border-b border-slate-200/70 bg-white/90 backdrop-blur")}>
      {children}
    </header>
  );
}
