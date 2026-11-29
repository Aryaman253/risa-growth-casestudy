import type { Metadata } from "next";
import { Analytics } from "@vercel/analytics/next";
import "./globals.css";

export const metadata: Metadata = {
  title: "CampusFest 2027 · IIT Bombay",
  description: "CampusFest 2027 at IIT Bombay (10–11 April 2027) — passes, events and help, plus the staff Growth Center for attendee growth.",
};

export const dynamic = "force-dynamic";

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className="antialiased">
        {children}
        <Analytics />
      </body>
    </html>
  );
}
