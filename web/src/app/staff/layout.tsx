import { Suspense } from "react";
import { Shell } from "@/components/Shell";
import { requirePageRole } from "@/lib/auth";
import { dbStatus } from "@/lib/db/repo";

export const metadata = { title: "Growth Center · CampusFest" };

export default async function StaffLayout({ children }: { children: React.ReactNode }) {
  const s = await requirePageRole("staff", "/staff");
  const st = await dbStatus();
  return (
    <Suspense>
      <Shell mode={st.initialized ? "database" : "source"} user={{ name: s.name, email: s.email }}>
        {children}
      </Shell>
    </Suspense>
  );
}
