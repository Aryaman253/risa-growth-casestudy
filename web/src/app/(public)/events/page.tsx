import { PROGRAMME } from "@/lib/plan";

export const metadata = { title: "Events · CampusFest 2027" };

const DAYS = [
  {
    day: "Saturday 10 April",
    slots: [
      ["10:00", "Gates open at the IIT Bombay Main Gate · registration desk at SAC"],
      ["10:30", "Competition prelims: dance, music, drama, quizzing (Convocation Hall, LCH, SAC)"],
      ["11:00", "Workshops & talks begin (lecture halls) · live wall art starts around SAC"],
      ["14:00", "Stand-up & open mic (OAT, capped seating) · informals & gaming on SAC lawns"],
      ["17:30", "Gymkhana entry points open for the night concert"],
      ["19:30", "Night concert · opener, then headliner (Gymkhana grounds)"],
    ],
  },
  {
    day: "Sunday 11 April",
    slots: [
      ["10:00", "Gates open · competition finals and fashion show rehearsals"],
      ["12:00", "Workshops, debate finals, wall-art walk"],
      ["15:00", "Fashion show & prize ceremony (Convocation Hall)"],
      ["17:30", "Gymkhana entry points open"],
      ["19:30", "Closing night concert · headliner (Gymkhana grounds)"],
    ],
  },
];

export default function EventsPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="text-3xl font-bold tracking-tight">Events & schedule</h1>
      <p className="mt-2 text-slate-600">A provisional schedule — final timings appear on your pass page closer to the fest.</p>
      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        {DAYS.map((d) => (
          <div key={d.day} className="rounded-2xl border border-slate-200 p-5">
            <h2 className="font-semibold">{d.day}</h2>
            <ol className="mt-3 space-y-2">
              {d.slots.map(([t, x]) => (
                <li key={t + x} className="grid grid-cols-[56px_1fr] gap-2 text-sm">
                  <span className="font-mono text-orange-600">{t}</span>
                  <span className="text-slate-700">{x}</span>
                </li>
              ))}
            </ol>
          </div>
        ))}
      </div>
      <h2 className="mt-10 text-xl font-bold">What&apos;s on</h2>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        {PROGRAMME.map((p) => (
          <div key={p.name} className="rounded-2xl border border-slate-200 p-5">
            <div className="font-semibold">{p.name}</div>
            <div className="mt-1 text-sm text-slate-500">
              {p.when} · {p.where}
            </div>
            <p className="mt-2 text-sm text-slate-600">{p.blurb}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
