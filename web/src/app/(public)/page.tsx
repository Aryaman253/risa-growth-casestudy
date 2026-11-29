import Image from "next/image";
import Link from "next/link";
import type { Viewport } from "next";
import { HeroVideo } from "@/components/HeroVideo";
import { BedDouble, CalendarDays, Crown, GraduationCap, MapPin, Moon, QrCode, ShieldCheck, Ticket, Users } from "lucide-react";
import { PRICES } from "@/lib/attendee";
import { getSession } from "@/lib/auth";

export const viewport: Viewport = { themeColor: "#020617" };

const TILES = [
  { img: "/img/home-concerts.jpg", t: "Night concerts", tag: "Two nights at the Gymkhana", span: "md:col-span-2 md:row-span-2" },
  { img: "/img/home-competitions.jpg", t: "Competitions", tag: "Dance, music, drama, quiz", span: "" },
  { img: "/img/home-wallart.jpg", t: "Live wall art", tag: "Watch the campus get painted", span: "" },
  { img: "/img/home-comedy.jpg", t: "Stand-up & open mic", tag: "Afternoons at the OAT", span: "" },
  { img: "/img/home-workshops.jpg", t: "Workshops", tag: "Learn from the makers", span: "" },
  { img: "/img/home-food.jpg", t: "Food & flea market", tag: "Street food till late", span: "md:col-span-2" },
];

export default async function Landing() {
  const s = await getSession();
  return (
    <>
      {/* Full-screen hero; the header floats over it until you scroll */}
      {/* Pulled up by the full header height (56px + 1px border); fills exactly the visible viewport (dvh follows the mobile address bar) */}
      <section className="relative -mt-[57px] flex items-end overflow-hidden bg-slate-950 text-white [min-height:calc(var(--app-h,100dvh)+2px)] md:items-center">
        <HeroVideo />
        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-black/45" />
        <div className="relative mx-auto grid w-full max-w-6xl gap-5 px-4 pt-20 [@media(max-height:700px)]:pt-16 [padding-bottom:calc(11.5rem+env(safe-area-inset-bottom))] [@media(max-height:700px)]:[padding-bottom:calc(9.75rem+env(safe-area-inset-bottom))] md:grid-cols-[1.4fr_1fr] md:gap-8 md:pb-16 md:pt-24">
          <div>
            <div className="flex flex-wrap gap-2 text-xs font-medium">
              <span className="flex items-center gap-1 rounded-full bg-white/15 px-3 py-1 backdrop-blur">
                <CalendarDays size={13} /> 10-11 April 2027
              </span>
              <span className="flex items-center gap-1 rounded-full bg-white/15 px-3 py-1 backdrop-blur">
                <MapPin size={13} /> IIT Bombay, Powai
              </span>
            </div>
            <h1 className="mt-4 text-[3.25rem] font-black [@media(max-height:700px)]:text-[2.6rem] leading-[0.95] tracking-tight sm:text-6xl md:mt-5 md:text-8xl">
              CampusFest
              <br />
              <span className="bg-gradient-to-r from-amber-300 via-orange-400 to-pink-400 bg-clip-text text-transparent">2027</span>
            </h1>
            <p className="mt-3 max-w-md text-base text-white/85 [@media(max-height:600px)]:hidden md:mt-4 md:text-lg">Two days. Two nights of concerts. Free for college students.</p>
            <div className="mt-5 flex flex-wrap gap-3 md:mt-7">
              {s?.role === "staff" ? (
                <Link href="/staff" className="rounded-full bg-white px-5 py-2.5 text-sm font-bold text-indigo-700 shadow-lg">
                  Open Growth Center
                </Link>
              ) : (
                <Link href={s?.role === "attendee" ? "/me" : "/signup"} className="rounded-full bg-white px-5 py-2.5 text-sm font-bold text-orange-600 shadow-lg hover:bg-orange-50">
                  {s?.role === "attendee" ? "Show my pass" : "Get your free pass"}
                </Link>
              )}
              <Link href="/events" className="rounded-full border border-white/60 px-5 py-2.5 text-sm font-semibold text-white backdrop-blur hover:bg-white/10">
                What&apos;s On
              </Link>
            </div>
          </div>
          {!s && (
            <div className="grid gap-2 self-end [@media(max-height:700px)]:grid-cols-2 md:gap-3 md:self-center">
              <Link href="/login?role=attendee" className="group flex items-center gap-3 rounded-2xl bg-white/15 p-3 backdrop-blur transition hover:bg-white/25 md:p-4">
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-white text-orange-600">
                  <Ticket size={20} />
                </span>
                <span>
                  <span className="block font-semibold [@media(max-height:700px)]:text-sm">I&apos;m attending</span>
                  <span className="block text-sm text-white/75 [@media(max-height:700px)]:hidden">Pass, stay and add-ons</span>
                </span>
              </Link>
              <Link href="/login?role=staff" className="group flex items-center gap-3 rounded-2xl bg-black/35 p-3 backdrop-blur transition hover:bg-black/45 md:p-4">
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-indigo-500 text-white">
                  <Users size={20} />
                </span>
                <span>
                  <span className="block font-semibold [@media(max-height:700px)]:text-sm">I&apos;m on the fest team</span>
                  <span className="block text-sm text-white/75 [@media(max-height:700px)]:hidden">Growth Center and Cora</span>
                </span>
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* Photo mosaic */}
      <section className="mx-auto max-w-6xl px-4 py-14">
        <div className="flex items-end justify-between">
          <h2 className="text-3xl font-black tracking-tight">More than a concert</h2>
          <Link href="/events" className="text-sm font-semibold text-orange-600 hover:underline">
            See all
          </Link>
        </div>
        <div className="mt-6 grid auto-rows-[180px] grid-cols-2 gap-3 md:auto-rows-[210px] md:grid-cols-4">
          {TILES.map((t, i) => (
            <Link key={t.t} href="/events" className={`group relative overflow-hidden rounded-2xl ${t.span} ${i === 0 ? "col-span-2 row-span-2" : ""}`}>
              <Image src={t.img} alt={t.t} fill sizes="(min-width: 768px) 50vw, 100vw" className="object-cover transition-transform duration-500 group-hover:scale-105" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent" />
              <div className="absolute bottom-0 p-4 text-white">
                <div className={`font-bold leading-tight ${i === 0 ? "text-2xl md:text-3xl" : "text-base"}`}>{t.t}</div>
                <div className="text-xs text-white/80">{t.tag}</div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Getting in */}
      <section id="entry" className="bg-slate-50 py-14">
        <div className="mx-auto max-w-6xl px-4">
          <h2 className="text-3xl font-black tracking-tight">Getting in</h2>
          <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4">
            {[
              { icon: GraduationCap, t: "Verify", d: "College email + ID" },
              { icon: QrCode, t: "Get your QR", d: "One pass, both days" },
              { icon: ShieldCheck, t: "Main Gate", d: "Only campus entry" },
              { icon: Moon, t: "Gymkhana", d: "Concert entry points" },
            ].map((x, i) => (
              <div key={x.t} className="rounded-2xl bg-white p-4 shadow-sm">
                <div className="flex items-center justify-between">
                  <x.icon className="text-orange-600" size={22} />
                  <span className="text-xs font-bold text-slate-300">0{i + 1}</span>
                </div>
                <div className="mt-3 font-semibold">{x.t}</div>
                <div className="text-sm text-slate-500">{x.d}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Passes */}
      <section id="passes" className="mx-auto max-w-6xl px-4 py-14">
        <h2 className="text-3xl font-black tracking-tight">Passes</h2>
        <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {[
            { icon: GraduationCap, t: "Students", p: "Free", d: "Everything, after verification", hl: true },
            { icon: Ticket, t: "Day entry", p: "Free", d: "Non-students, with govt ID" },
            { icon: Moon, t: "Night concert", p: `₹${PRICES.night_concert}`, d: "Non-students, per night" },
            { icon: Crown, t: "VIP", p: `₹${PRICES.vip}`, d: "Fast lane + front zone" },
          ].map((x) => (
            <div key={x.t} className={`rounded-2xl border p-4 ${x.hl ? "border-orange-300 bg-orange-50/70" : "border-slate-200"}`}>
              <x.icon className="text-orange-600" size={20} />
              <div className="mt-2 text-sm font-semibold text-slate-600">{x.t}</div>
              <div className="text-2xl font-black">{x.p}</div>
              <div className="text-xs text-slate-500">{x.d}</div>
            </div>
          ))}
        </div>
        <div className="mt-3 flex items-center gap-3 rounded-2xl border border-slate-200 p-4 text-sm">
          <BedDouble className="shrink-0 text-orange-600" size={20} />
          <span>
            <b>Campus stay</b> · ₹{PRICES.accommodation_2n} for 2 nights
          </span>
        </div>
      </section>
    </>
  );
}
