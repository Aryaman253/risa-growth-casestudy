"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

/**
 * Arriving on the home page from another page with a #section link (e.g. /#passes) should land on that section.
 * The page renders after the navigation, so wait for the element, then scroll; correct once more after layout settles.
 */
export function HashScroll() {
  const pathname = usePathname();
  useEffect(() => {
    const go = () => {
      const id = decodeURIComponent(window.location.hash.slice(1));
      if (!id) return;
      let tries = 0;
      const find = () => {
        const el = document.getElementById(id);
        if (el) {
          el.scrollIntoView({ block: "start" });
          window.setTimeout(() => {
            if (Math.abs(el.getBoundingClientRect().top) > 80) el.scrollIntoView({ block: "start" });
          }, 450);
        } else if (tries++ < 40) window.setTimeout(find, 50);
      };
      window.requestAnimationFrame(() => window.setTimeout(find, 60));
    };
    go();
    window.addEventListener("hashchange", go);
    return () => window.removeEventListener("hashchange", go);
  }, [pathname]);
  return null;
}
