import Link from "next/link";
import { BedDouble, Brush, CalendarDays, Crown, GraduationCap, MapPin, Mic2, Moon, Music2, QrCode, ShieldCheck, Ticket, Trophy, UtensilsCrossed, Users } from "lucide-react";
import { PROGRAMME } from "@/lib/plan";
import { PRICES } from "@/lib/attendee";
import { getSession } from "@/lib/auth";

const ICONS = [Music2, Trophy, Mic2, Brush, Users, UtensilsCrossed];

export default async function Landing() {
  const s = await getSession();
  return (
    <>
      <section className="relative overflow-hidden bg-gradient-to-br from-amber-300 via-orange-500 to-fuchsia-700 text-white">
        <div className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-white/10 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-32 left-10 h-80 w-80 rounded-full bg-violet-500/30 blur-3xl" />
        <div className="relative mx-auto grid max-w-6xl gap-10 px-4 py-16 md:grid-cols-[1.3fr_1fr] md:py-24">
          <div>
            <div className="flex flex-wrap gap-2 text-xs font-medium">
              <span className="flex items-center gap-1 rounded-full bg-white/20 px-3 py-1 backdrop-blur">
                <CalendarDays size={13} /> Sat 10 – Sun 11 April 2027
              </span>
              <span className="flex items-center gap-1 rounded-full bg-white/20 px-3 py-1 backdrop-blur">
                <MapPin size={13} /> IIT Bombay, Powai, Mumbai
              </span>
            </div>
            <h1 className="mt-5 text-5xl font-black leading-[1.05] tracking-tight md:text-6xl">
              CampusFest
              <br />
              2027
            </h1>
            <p className="mt-4 max-w-xl text-lg text-white/90">
              Two days of competitions, workshops, live art and comedy — and two nights of concerts at the Gymkhana grounds. Free for college students across India.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link href={s?.role === "attendee" ? "/me" : "/signup"} className="rounded-full bg-white px-5 py-2.5 text-sm font-bold text-orange-600 shadow-lg hover:bg-orange-50">
                {s?.role === "attendee" ? "Show my pass" : "Get your free student pass"}
              </Link>
              <Link href="/events" className="rounded-full border border-white/60 px-5 py-2.5 text-sm font-semibold text-white hover:bg-white/10">
                Explore events
              </Link>
            </div>
          </div>
          <div className="grid gap-3 self-center">
            <div className="rounded-2xl bg-white/15 p-5 backdrop-blur">
              <div className="flex items-center gap-2 text-sm font-semibold">
                <Ticket size={16} /> I&apos;m attending
              </div>
              <p className="mt-1 text-sm text-white/85">Sign up, verify your college email + ID, and get a QR pass. Book accommodation and night-concert passes from your profile.</p>
              <Link href="/login?role=attendee" className="mt-3 inline-block rounded-full bg-white px-4 py-1.5 text-sm font-semibold text-orange-600">
                Attendee login
              </Link>
            </div>
            <div className="rounded-2xl bg-slate-900/40 p-5 backdrop-blur">
              <div className="flex items-center gap-2 text-sm font-semibold">
                <Users size={16} /> I&apos;m on the fest team
              </div>
              <p className="mt-1 text-sm text-white/85">The Growth Center: live attendee funnel, campaign decisions, tasks and Cora, the team&apos;s AI growth copilot.</p>
              <Link href="/login?role=staff" className="mt-3 inline-block rounded-full border border-white/70 px-4 py-1.5 text-sm font-semibold text-white">
                Staff login
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-14">
        <h2 className="text-2xl font-bold tracking-tight">More than a concert</h2>
        <p className="mt-1 text-slate-600">The whole campus becomes the venue. Highlights of the two-day programme:</p>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {PROGRAMME.map((p, i) => {
            const Icon = ICONS[i % ICONS.length];
            return (
              <div key={p.name} className="rounded-2xl border border-slate-200 p-5 transition-shadow hover:shadow-md">
                <div className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-orange-100 to-pink-100 text-orange-600">
                  <Icon size={20} />
                </div>
                <div className="mt-3 font-semibold">{p.name}</div>
                <div className="mt-1 text-sm text-slate-600">{p.blurb}</div>
                <div className="mt-1 text-xs text-slate-400">
                  {p.when} · {p.where}
                </div>
              </div>
            );
          })}
        </div>
        <Link href="/events" className="mt-5 inline-block text-sm font-semibold text-orange-600 hover:underline">
          Full programme →
        </Link>
      </section>

      <section id="entry" className="bg-slate-50 py-14">
        <div className="mx-auto max-w-6xl px-4">
          <h2 className="text-2xl font-bold tracking-tight">Getting in</h2>
          <div className="mt-6 grid gap-4 md:grid-cols-4">
            {[
              { icon: GraduationCap, t: "Sign up & verify", d: "Students verify a college email and their college ID card online. Non-students register with a government ID." },
              { icon: QrCode, t: "Get your QR pass", d: "Your pass appears in your profile. One pass works on both days." },
              { icon: ShieldCheck, t: "IIT Bombay Main Gate", d: "Campus entry is only through the Main Gate. Show your QR pass and ID." },
              { icon: Moon, t: "Night concerts", d: "The Gymkhana grounds have several entry points — use the one on your pass. VIP pass holders have their own lane." },
            ].map((x, i) => (
              <div key={x.t} className="rounded-2xl bg-white p-5 shadow-sm">
                <div className="flex items-center gap-2 text-xs font-bold text-orange-600">STEP {i + 1}</div>
                <x.icon className="mt-2 text-slate-700" size={22} />
                <div className="mt-2 font-semibold">{x.t}</div>
                <p className="mt-1 text-sm text-slate-600">{x.d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="passes" className="mx-auto max-w-6xl px-4 py-14">
        <h2 className="text-2xl font-bold tracking-tight">Passes</h2>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { icon: GraduationCap, t: "Student pass", p: "Free", d: "All events and both night concerts. Needs college email + ID verification.", hl: true },
            { icon: Ticket, t: "Non-student day entry", p: "Free", d: "Daytime events for adults (18+) with a government photo ID." },
            { icon: Moon, t: "Night-concert pass", p: `₹${PRICES.night_concert} / night`, d: "For non-students. Students with a verified pass don't pay." },
            { icon: Crown, t: "VIP pass", p: `₹${PRICES.vip}`, d: "Dedicated VIP entry lane and the front zone at the concerts." },
          ].map((x) => (
            <div key={x.t} className={`rounded-2xl border p-5 ${x.hl ? "border-orange-300 bg-orange-50/60" : "border-slate-200"}`}>
              <x.icon className="text-orange-600" size={22} />
              <div className="mt-2 font-semibold">{x.t}</div>
              <div className="mt-1 text-2xl font-black">{x.p}</div>
              <p className="mt-1 text-sm text-slate-600">{x.d}</p>
            </div>
          ))}
        </div>
        <div className="mt-4 flex items-center gap-3 rounded-2xl border border-slate-200 p-5">
          <BedDouble className="text-orange-600" />
          <div className="text-sm text-slate-700">
            <b>On-campus accommodation</b> for outstation students: ₹{PRICES.accommodation_2n} for two nights (check in 10 April, check out 12 April). Book from your profile after verification; college groups book via their contingent leader.
          </div>
        </div>
      </section>
    </>
  );
}
