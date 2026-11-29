import Link from "next/link";
import { LayoutDashboard, Ticket, UserRound, Users } from "lucide-react";
import { getSession } from "@/lib/auth";
import { LogoutButton } from "./LogoutButton";

export async function PublicHeader() {
  const s = await getSession();
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/70 bg-white/85 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-4 px-4">
        <Link href="/" className="flex items-center gap-2">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-gradient-to-br from-orange-400 via-pink-500 to-violet-600 text-xs font-black text-white">CF</span>
          <span className="leading-tight">
            <span className="block text-sm font-bold tracking-tight">CampusFest 2027</span>
            <span className="block text-[11px] text-slate-500">IIT Bombay · 10–11 Apr</span>
          </span>
        </Link>
        <nav className="hidden items-center gap-1 text-sm text-slate-600 md:flex">
          <Link href="/events" className="rounded-md px-2.5 py-1.5 hover:bg-slate-100">Events</Link>
          <Link href="/#passes" className="rounded-md px-2.5 py-1.5 hover:bg-slate-100">Passes</Link>
          <Link href="/#entry" className="rounded-md px-2.5 py-1.5 hover:bg-slate-100">Getting in</Link>
          <Link href="/help" className="rounded-md px-2.5 py-1.5 hover:bg-slate-100">Help</Link>
        </nav>
        <div className="ml-auto flex items-center gap-2">
          {!s && (
            <>
              <Link href="/login?role=attendee" className="flex items-center gap-1.5 rounded-full bg-gradient-to-r from-orange-500 to-pink-500 px-3.5 py-1.5 text-sm font-semibold text-white shadow-sm hover:opacity-90">
                <Ticket size={15} /> Attendee login
              </Link>
              <Link href="/login?role=staff" className="flex items-center gap-1.5 rounded-full border border-slate-300 bg-white px-3.5 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50">
                <Users size={15} /> Staff login
              </Link>
            </>
          )}
          {s?.role === "attendee" && (
            <>
              <Link href="/me" className="flex items-center gap-1.5 rounded-full bg-gradient-to-r from-orange-500 to-pink-500 px-3.5 py-1.5 text-sm font-semibold text-white">
                <Ticket size={15} /> My pass
              </Link>
              <Link href="/me/profile" className="hidden items-center gap-1 rounded-full border border-slate-300 px-3 py-1.5 text-sm text-slate-700 hover:bg-slate-50 sm:flex">
                <UserRound size={15} /> {s.name.split(" ")[0]}
              </Link>
              <LogoutButton />
            </>
          )}
          {s?.role === "staff" && (
            <>
              <Link href="/staff" className="flex items-center gap-1.5 rounded-full bg-indigo-600 px-3.5 py-1.5 text-sm font-semibold text-white">
                <LayoutDashboard size={15} /> Growth Center
              </Link>
              <LogoutButton />
            </>
          )}
        </div>
      </div>
    </header>
  );
}
