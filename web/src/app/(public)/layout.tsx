import { PublicHeader } from "@/components/PublicHeader";
import { ChatDock } from "@/components/ChatDock";
import { HelpChat } from "@/components/HelpChat";
import { FAQ } from "@/lib/help-faq";
import { PublicIsland } from "@/components/PublicIsland";
import { getSession } from "@/lib/auth";

export default async function PublicLayout({ children }: { children: React.ReactNode }) {
  const s = await getSession();
  return (
    <div className="min-h-screen bg-white">
      <PublicHeader />
      <main>{children}</main>
      <footer className="mt-16 border-t border-slate-200 px-4 pb-[calc(7rem+env(safe-area-inset-bottom))] pt-8 text-center text-xs text-slate-400 md:pb-8">
        CampusFest 2027 · IIT Bombay, Powai, Mumbai · Demo built for the RISA Growth APM case study. Policies and prices shown are planning assumptions.
      </footer>
      <PublicIsland role={s?.role ?? null} />
      <ChatDock who="cupa" title="Cupa" subtitle="Your CampusFest help assistant" greeting="Hey, I’m Cupa, your guide for CampusFest! Ask me anything.">
        <HelpChat embedded suggestions={FAQ.slice(0, 4).map((f) => f.q)} />
      </ChatDock>
    </div>
  );
}
