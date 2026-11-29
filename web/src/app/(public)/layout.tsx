import { PublicHeader } from "@/components/PublicHeader";
import { ChatDock } from "@/components/ChatDock";
import { HelpChat } from "@/components/HelpChat";
import { FAQ } from "@/lib/help-faq";

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-white">
      <PublicHeader />
      <main>{children}</main>
      <footer className="mt-16 border-t border-slate-200 py-8 text-center text-xs text-slate-400">
        CampusFest 2027 · IIT Bombay, Powai, Mumbai · Demo built for the RISA Growth APM case study. Policies and prices shown are planning assumptions.
      </footer>
      <ChatDock who="cupa" title="Cupa" subtitle="Your CampusFest help assistant">
        <HelpChat embedded suggestions={FAQ.slice(0, 4).map((f) => f.q)} />
      </ChatDock>
    </div>
  );
}
