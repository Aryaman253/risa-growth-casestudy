"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { LogOut } from "lucide-react";

/**
 * Confirmation before logging out.
 * Attendees: "No, keep exploring" is the highlighted default. Staff: a plain Yes / No with Yes highlighted.
 */
export function LogoutDialog({ open, onClose, variant = "attendee" }: { open: boolean; onClose: () => void; variant?: "attendee" | "staff" }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const keepRef = useRef<HTMLButtonElement>(null);
  const yesRef = useRef<HTMLButtonElement>(null);
  const staff = variant === "staff";
  useEffect(() => {
    if (!open) return;
    (staff ? yesRef : keepRef).current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose, staff]);
  const logout = async () => {
    setBusy(true);
    await fetch("/api/auth/logout", { method: "POST" });
    try {
      localStorage.removeItem("cf_greeted_cora"); // Cora greets again after the next login
      sessionStorage.removeItem("cf_chat_cora"); // and starts a fresh conversation
    } catch {}
    onClose();
    setBusy(false);
    router.push("/");
    router.refresh();
  };
  if (!open) return null;
  // Rendered at the document root: inside the header, its backdrop blur would trap this "fixed" overlay to the header's box.
  // The page may still scroll underneath, but the overlay stays put and swallows every tap.
  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-center justify-center overscroll-contain bg-slate-900/40 p-4 backdrop-blur-sm" onClick={onClose} role="dialog" aria-modal="true" aria-labelledby="logout-title">
      <div className="w-full max-w-xs rounded-2xl bg-white p-5 text-center shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="mx-auto grid h-11 w-11 place-items-center rounded-full bg-slate-100 text-slate-600">
          <LogOut size={20} />
        </div>
        <h2 id="logout-title" className="mt-3 text-base font-semibold text-slate-900">
          Log out?
        </h2>
        {staff ? (
          <div className="mt-4 grid grid-cols-2 gap-2">
            <button ref={keepRef} onClick={onClose} className="rounded-xl border border-slate-200 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50">
              No
            </button>
            <button ref={yesRef} disabled={busy} onClick={logout} className="rounded-xl bg-slate-900 py-2.5 text-sm font-semibold text-white ring-2 ring-slate-900 ring-offset-2">
              {busy ? "…" : "Yes"}
            </button>
          </div>
        ) : (
          <div className="mt-4 grid gap-2">
            <button ref={keepRef} onClick={onClose} className="rounded-xl bg-slate-900 py-2.5 text-sm font-semibold text-white ring-2 ring-slate-900 ring-offset-2">
              No, keep exploring
            </button>
            <button disabled={busy} onClick={logout} className="rounded-xl py-2.5 text-sm font-medium text-slate-500 hover:bg-slate-50">
              {busy ? "Logging out…" : "Yes, log out"}
            </button>
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}
