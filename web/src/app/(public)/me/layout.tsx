import { MeTabs } from "@/components/attendee";
import { requirePageRole } from "@/lib/auth";

export default async function MeLayout({ children }: { children: React.ReactNode }) {
  const s = await requirePageRole("attendee", "/me");
  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-xs font-semibold uppercase tracking-wide text-orange-600">CampusFest 2027</div>
          <h1 className="text-2xl font-bold tracking-tight">Hi, {s.name.split(" ")[0]}</h1>
        </div>
        <MeTabs />
      </div>
      {children}
    </div>
  );
}
