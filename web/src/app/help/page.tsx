import { HelpChat } from "@/components/HelpChat";
import { FAQ } from "@/lib/help-faq";

export const metadata = { title: "Cupa · CampusFest 2027 help" };

export default function HelpPage() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-indigo-50 to-white">
      <div className="mx-auto max-w-2xl px-4 py-10">
        <div className="mb-6 text-center">
          <div className="text-xs font-semibold uppercase tracking-widest text-indigo-600">IIT Bombay · 10–11 April 2027</div>
          <h1 className="mt-1 text-3xl font-bold tracking-tight">Hi, I&apos;m Cupa 👋</h1>
          <p className="mt-2 text-sm text-slate-600">Your CampusFest 2027 help assistant. Ask about passes, verification, entry, events, accommodation and the night concerts. Questions we can&apos;t answer go straight to the fest team.</p>
        </div>
        <HelpChat suggestions={FAQ.slice(0, 5).map((f) => f.q)} />
        <p className="mt-6 text-center text-[11px] text-slate-400">Demo for the RISA Growth APM case study. Policies shown are CampusFest 2027 planning assumptions.</p>
      </div>
    </div>
  );
}
