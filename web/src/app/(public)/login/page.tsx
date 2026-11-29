import { LoginForm } from "@/components/AuthForms";
import { redirect } from "next/navigation";
import { ATTENDEE_DEMO, getSession, STAFF_ACCOUNTS, STAFF_DEMO_PASSWORD } from "@/lib/auth";

export const metadata = { title: "Log in · CampusFest 2027" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const role = sp.role === "staff" ? "staff" : "attendee";
  const session = await getSession();
  if (session?.role === role) redirect(role === "staff" ? "/staff" : "/me");
  const demo = role === "staff" ? { email: STAFF_ACCOUNTS[0].email, password: STAFF_DEMO_PASSWORD } : { email: ATTENDEE_DEMO.email, password: ATTENDEE_DEMO.password };
  return <LoginForm key={role} role={role} next={sp.next} demo={demo} />;
}
