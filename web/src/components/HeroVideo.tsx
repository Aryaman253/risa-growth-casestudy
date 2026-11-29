"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";

/**
 * Looping, muted background video. Phones get a vertical crop, larger screens the 16:9 cut.
 * Respects "reduce motion" and data saver by showing the poster only.
 */
export function HeroVideo() {
  const ref = useRef<HTMLVideoElement>(null);
  const [src, setSrc] = useState<{ video: string; poster: string } | null>(null);
  const [still, setStill] = useState(false);

  // Exact visible height (follows the mobile address bar); used by the hero's min-height.
  useEffect(() => {
    const set = () => document.documentElement.style.setProperty("--app-h", `${Math.ceil(window.visualViewport?.height ?? window.innerHeight)}px`);
    set();
    window.addEventListener("resize", set);
    window.visualViewport?.addEventListener("resize", set);
    return () => {
      window.removeEventListener("resize", set);
      window.visualViewport?.removeEventListener("resize", set);
    };
  }, []);

  useEffect(() => {
    const phone = window.matchMedia("(max-width: 767px)").matches;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData === true;
    setStill(reduce || saveData);
    setSrc(phone ? { video: "/video/hero-mobile.mp4", poster: "/img/hero-poster-mobile.jpg" } : { video: "/video/hero-desktop.mp4", poster: "/img/hero-poster.jpg" });
  }, []);

  useEffect(() => {
    const v = ref.current;
    if (!v || !src || still) return;
    v.muted = true;
    v.play().catch(() => {});
  }, [src, still]);

  if (!src) return <div className="absolute inset-0 bg-slate-950" />;
  if (still) return <Image src={src.poster} alt="" fill priority sizes="100vw" className="object-cover" />;
  return (
    <video
      ref={ref}
      key={src.video}
      className="absolute inset-0 h-full w-full object-cover"
      src={src.video}
      poster={src.poster}
      autoPlay
      muted
      loop
      playsInline
      preload="auto"
      aria-hidden
    />
  );
}
