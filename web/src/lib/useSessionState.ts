"use client";

import { useEffect, useRef, useState } from "react";

/**
 * useState that survives reloads and page changes for this browser tab (sessionStorage).
 * Loads after mount (no hydration mismatch); every storage call is guarded (private mode, blocked storage).
 */
export function useSessionState<T>(key: string, initial: T, serialize: (v: T) => T = (v) => v) {
  const [value, setValue] = useState<T>(initial);
  const loaded = useRef(false);
  useEffect(() => {
    try {
      const raw = window.sessionStorage.getItem(key);
      if (raw) setValue(JSON.parse(raw) as T);
    } catch {}
    loaded.current = true;
  }, [key]);
  useEffect(() => {
    if (!loaded.current) return;
    try {
      window.sessionStorage.setItem(key, JSON.stringify(serialize(value)));
    } catch {}
  }, [key, value, serialize]);
  return [value, setValue] as const;
}

export const CHAT_KEYS = { cora: "cf_chat_cora", cupa: "cf_chat_cupa" } as const;
