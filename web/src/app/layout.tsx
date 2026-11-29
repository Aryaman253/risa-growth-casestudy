import type { Metadata } from "next";
import { Suspense } from "react";
import { Analytics } from "@vercel/analytics/next";
import "./globals.css";
import { Shell } from "@/components/Shell";
import { dbStatus } from "@/lib/db/repo";

export const metadata: Metadata = {
  title: "CampusFest Growth Center",
  description: "Attendee growth command center for CampusFest at IIT Bombay — analytics, campaign & task management, and a grounded AI copilot.",
};

export const dynamic = "force-dynamic";

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const st = await dbStatus();
  return (
    <html lang="en">
      <body className="antialiased">
        <Suspense>
          <Shell mode={st.initialized ? "database" : "source"}>{children}</Shell>
        </Suspense>
        <Analytics />
      </body>
    </html>
  );
}
