"use client";

import { BedDouble, CalendarDays, HelpCircle, Home, LayoutDashboard, Ticket, UserRound } from "lucide-react";
import { BottomIsland, type IslandItem } from "./BottomIsland";

export function PublicIsland({ role }: { role: "staff" | "attendee" | null }) {
  const items: IslandItem[] =
    role === "attendee"
      ? [
          { href: "/", label: "Home", icon: Home, exact: true },
          { href: "/events", label: "Events", icon: CalendarDays },
          { href: "/me", label: "My pass", icon: Ticket, exact: true },
          { href: "/me/accommodation", label: "Stay", icon: BedDouble },
          { href: "/me/profile", label: "Profile", icon: UserRound },
        ]
      : role === "staff"
        ? [
            { href: "/", label: "Home", icon: Home, exact: true },
            { href: "/events", label: "Events", icon: CalendarDays },
            { href: "/help", label: "Help", icon: HelpCircle },
            { href: "/staff", label: "Growth Center", icon: LayoutDashboard },
          ]
        : [
            { href: "/", label: "Home", icon: Home, exact: true },
            { href: "/events", label: "Events", icon: CalendarDays },
            { href: "/signup", label: "Get pass", icon: Ticket },
            { href: "/help", label: "Help", icon: HelpCircle },
          ];
  return <BottomIsland items={items} tone="orange" />;
}
