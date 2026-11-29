import Image from "next/image";
import { Clock, MapPin } from "lucide-react";

export const metadata = { title: "What's On · CampusFest 2027" };

const EVENTS = [
  { img: "/img/on-concerts.jpg", t: "Night concerts", when: "Both nights · 19:30", where: "Gymkhana grounds", blurb: "An opener, then the headliner. Entry points open at 17:30." },
  { img: "/img/on-competitions.jpg", t: "Competitions", when: "Both days", where: "Convocation Hall, LCH, SAC", blurb: "Dance, music, drama, fashion, quiz and debate. Prizes in every category." },
  { img: "/img/on-workshops.jpg", t: "Workshops & talks", when: "Both days", where: "Lecture halls", blurb: "Hands-on sessions with artists, creators and builders." },
  { img: "/img/on-wallart.jpg", t: "Wall art", when: "Both days", where: "SAC and main walkways", blurb: "Murals painted live across campus. Find the best photo spots." },
  { img: "/img/on-comedy.jpg", t: "Stand-up & open mic", when: "Afternoons", where: "OAT (limited seats)", blurb: "Comedy sets and an open mic. Arrive early, seats are capped." },
  { img: "/img/on-food.jpg", t: "Food & flea market", when: "All day", where: "Near the Gymkhana", blurb: "Street food, indie stalls and brand pop-ups." },
];

const DAYS = [
  { day: "Sat 10 April", slots: [["10:00", "Gates open"], ["10:30", "Competition prelims"], ["11:00", "Workshops, wall art"], ["14:00", "Stand-up, open mic"], ["19:30", "Night concert"]] },
  { day: "Sun 11 April", slots: [["10:00", "Gates open"], ["11:00", "Finals, workshops"], ["15:00", "Fashion show, prizes"], ["19:30", "Closing concert"]] },
];

export default function EventsPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="text-4xl font-black tracking-tight">What&apos;s On</h1>
      <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {EVENTS.map((e) => (
          <article key={e.t} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-shadow hover:shadow-md">
            <div className="relative aspect-[16/10] overflow-hidden">
              <Image src={e.img} alt={e.t} fill sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw" className="object-cover" />
              <span className="absolute left-3 top-3 rounded-full bg-black/55 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur">{e.when}</span>
            </div>
            <div className="p-4">
              <h2 className="text-lg font-bold">{e.t}</h2>
              <p className="mt-1 text-sm text-slate-600">{e.blurb}</p>
              <div className="mt-3 flex items-center gap-1.5 text-xs text-slate-500">
                <MapPin size={13} /> {e.where}
              </div>
            </div>
          </article>
        ))}
      </div>

      <h2 className="mt-12 text-2xl font-black tracking-tight">Schedule</h2>
      <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
        {DAYS.map((d) => (
          <div key={d.day} className="rounded-2xl border border-slate-200 p-5">
            <div className="font-bold">{d.day}</div>
            <ol className="mt-3 space-y-2.5 border-l-2 border-orange-200 pl-4">
              {d.slots.map(([t, x]) => (
                <li key={t + x} className="relative text-sm">
                  <span className="absolute -left-[22px] top-1 h-2.5 w-2.5 rounded-full bg-orange-500" />
                  <span className="mr-2 inline-flex items-center gap-1 font-mono text-orange-600">
                    <Clock size={12} /> {t}
                  </span>
                  <span className="text-slate-700">{x}</span>
                </li>
              ))}
            </ol>
          </div>
        ))}
      </div>
      <p className="mt-3 text-xs text-slate-400">Provisional. Final timings appear on your pass.</p>
    </div>
  );
}
