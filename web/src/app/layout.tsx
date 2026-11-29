import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import { Analytics } from "@vercel/analytics/next";
import { NavProgress } from "@/components/NavProgress";
import "./globals.css";

/** viewport-fit=cover lets the page draw behind the Android gesture bar / iOS home indicator; fixed UI uses env(safe-area-inset-bottom). */
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#ffffff" };

export const metadata: Metadata = {
  title: "CampusFest 2027 · IIT Bombay",
  description: "CampusFest 2027 at IIT Bombay (10-11 April 2027): passes, events and help, plus the staff Growth Center for attendee growth.",
};

export const dynamic = "force-dynamic";

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className="antialiased">
        <Suspense fallback={null}>
          <NavProgress />
        </Suspense>
        {children}
        <Analytics />
      </body>
    </html>
  );
}
