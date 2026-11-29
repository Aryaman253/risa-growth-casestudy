import Link from "next/link";
import { FAQ } from "@/lib/help-faq";

export const metadata = { title: "Help · CampusFest 2027" };

export default function HelpPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="text-3xl font-bold tracking-tight">Help & FAQ</h1>
      <p className="mt-2 text-slate-600">Can&apos;t find your answer? Tap Cupa in the bottom-right corner — anything Cupa can&apos;t answer goes straight to the fest team.</p>
      <div className="mt-6 divide-y divide-slate-200 rounded-2xl border border-slate-200">
        {FAQ.map((f) => (
          <details key={f.q} className="group p-4">
            <summary className="cursor-pointer list-none font-medium text-slate-800 marker:hidden">
              <span className="mr-2 inline-block text-orange-500 transition-transform group-open:rotate-90">›</span>
              {f.q}
            </summary>
            <p className="mt-2 pl-5 text-sm text-slate-600">{f.a}</p>
          </details>
        ))}
      </div>
      <p className="mt-6 text-sm text-slate-500">
        Ready to go? <Link href="/signup" className="font-medium text-orange-600 hover:underline">Get your pass</Link>
      </p>
    </div>
  );
}
