"use client";

import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";

export function LogoutButton() {
  const router = useRouter();
  return (
    <button
      onClick={async () => {
        await fetch("/api/auth/logout", { method: "POST" });
        router.push("/");
        router.refresh();
      }}
      className="rounded-full p-2 text-slate-500 hover:bg-slate-100"
      title="Log out"
      aria-label="Log out"
    >
      <LogOut size={16} />
    </button>
  );
}
