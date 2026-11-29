import Link from "next/link";
import { LayoutDashboard, Ticket, UserRound, Users } from "lucide-react";
import { getSession } from "@/lib/auth";
import { LogoutButton } from "./LogoutButton";
import { HeaderFrame } from "./HeaderFrame";

export async function PublicHeader() {
  const s = await getSession();
  return (
    <HeaderFrame>
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-2 px-3 sm:gap-4 sm:px-4">
        <Link href="/" className="flex items-center gap-2">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-gradient-to-br from-orange-400 via-pink-500 to-violet-600 text-xs font-black text-white">CF</span>
          <span className="leading-tight">
            <span className="hdr-link block whitespace-nowrap text-sm font-bold tracking-tight text-slate-900 max-[389px]:hidden">CampusFest 2027</span>
            <span className="hdr-sub hidden text-[11px] text-slate-500 sm:block">IIT Bombay · 10-11 Apr</span>
          </span>
        </Link>
        <nav className="hidden items-center gap-1 text-sm md:flex">
          <Link href="/events" className="hdr-link rounded-md px-2.5 py-1.5 text-slate-600 hover:bg-slate-100/20">Events</Link>
          <Link href="/#passes" className="hdr-link rounded-md px-2.5 py-1.5 text-slate-600 hover:bg-slate-100/20">Passes</Link>
          <Link href="/#entry" className="hdr-link rounded-md px-2.5 py-1.5 text-slate-600 hover:bg-slate-100/20">Getting in</Link>
          <Link href="/help" className="hdr-link rounded-md px-2.5 py-1.5 text-slate-600 hover:bg-slate-100/20">Help</Link>
        </nav>
        <div className="ml-auto flex shrink-0 items-center gap-1.5 sm:gap-2">
          {!s && (
            <>
              <Link href="/login?role=attendee" aria-label="Attendee login" className="flex items-center gap-1.5 whitespace-nowrap rounded-full bg-gradient-to-r from-orange-500 to-pink-500 px-3 py-1.5 text-xs font-semibold text-white shadow-sm hover:opacity-90 sm:px-3.5 sm:text-sm">
                <Ticket size={15} /> <span className="sm:hidden">Attendee</span>
                <span className="hidden sm:inline">Attendee login</span>
              </Link>
              <Link href="/login?role=staff" aria-label="Staff login" className="hdr-ghost flex items-center gap-1.5 whitespace-nowrap rounded-full border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 sm:px-3.5 sm:text-sm">
                <Users size={15} /> <span className="sm:hidden">Staff</span>
                <span className="hidden sm:inline">Staff login</span>
              </Link>
            </>
          )}
          {s?.role === "attendee" && (
            <>
              <Link href="/me" className="flex items-center gap-1.5 whitespace-nowrap rounded-full bg-gradient-to-r from-orange-500 to-pink-500 px-3 py-1.5 text-xs font-semibold text-white sm:px-3.5 sm:text-sm">
                <Ticket size={15} /> My pass
              </Link>
              <Link href="/me/profile" className="hdr-ghost hidden items-center gap-1 rounded-full border border-slate-300 px-3 py-1.5 text-sm text-slate-700 sm:flex">
                <UserRound size={15} /> {s.name.split(" ")[0]}
              </Link>
              <LogoutButton />
            </>
          )}
          {s?.role === "staff" && (
            <>
              <Link href="/staff" className="flex items-center gap-1.5 whitespace-nowrap rounded-full bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white sm:px-3.5 sm:text-sm">
                <LayoutDashboard size={15} /> Growth Center
              </Link>
              <LogoutButton variant="staff" />
            </>
          )}
        </div>
      </div>
    </HeaderFrame>
  );
}
