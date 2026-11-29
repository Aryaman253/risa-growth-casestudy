"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { LogOut } from "lucide-react";

/** Confirmation before logging out. "No, keep exploring" is the highlighted, focused choice. */
export function LogoutDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const keepRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    keepRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-sm" onClick={onClose} role="dialog" aria-modal="true" aria-labelledby="logout-title">
      <div className="w-full max-w-xs rounded-2xl bg-white p-5 text-center shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="mx-auto grid h-11 w-11 place-items-center rounded-full bg-slate-100 text-slate-600">
          <LogOut size={20} />
        </div>
        <h2 id="logout-title" className="mt-3 text-base font-semibold text-slate-900">
          Log out?
        </h2>
        <div className="mt-4 grid gap-2">
          <button ref={keepRef} onClick={onClose} className="rounded-xl bg-slate-900 py-2.5 text-sm font-semibold text-white ring-2 ring-slate-900 ring-offset-2">
            No, keep exploring
          </button>
          <button
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              await fetch("/api/auth/logout", { method: "POST" });
              onClose();
              router.push("/");
              router.refresh();
            }}
            className="rounded-xl py-2.5 text-sm font-medium text-slate-500 hover:bg-slate-50"
          >
            {busy ? "Logging out…" : "Yes, log out"}
          </button>
        </div>
      </div>
    </div>
  );
}
