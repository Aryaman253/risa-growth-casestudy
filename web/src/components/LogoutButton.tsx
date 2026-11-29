"use client";

import { useState } from "react";
import { LogOut } from "lucide-react";
import { LogoutDialog } from "./LogoutDialog";

export function LogoutButton({ variant = "attendee" }: { variant?: "attendee" | "staff" }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button onClick={() => setOpen(true)} className="hdr-link rounded-full p-2 text-slate-500 hover:bg-slate-100/20" title="Log out" aria-label="Log out">
        <LogOut size={16} />
      </button>
      <LogoutDialog variant={variant} open={open} onClose={() => setOpen(false)} />
    </>
  );
}
