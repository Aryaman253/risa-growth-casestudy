"use client";

import clsx from "clsx";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import QRCode from "qrcode";

export function MeTabs() {
  const p = usePathname();
  const tabs = [
    { href: "/me", t: "My pass" },
    { href: "/me/accommodation", t: "Accommodation" },
    { href: "/me/profile", t: "Profile" },
  ];
  return (
    <div className="flex gap-1 rounded-full bg-slate-100 p-1 text-sm font-medium">
      {tabs.map((x) => (
        <Link key={x.href} href={x.href} className={clsx("rounded-full px-4 py-1.5", p === x.href ? "bg-white text-orange-600 shadow-sm" : "text-slate-500 hover:text-slate-700")}>
          {x.t}
        </Link>
      ))}
    </div>
  );
}

export function QrImage({ value, size = 180 }: { value: string; size?: number }) {
  const [svg, setSvg] = useState<string>("");
  useEffect(() => {
    QRCode.toString(value, { type: "svg", margin: 1, errorCorrectionLevel: "M", color: { dark: "#1f1300", light: "#ffffff" } }).then(setSvg).catch(() => setSvg(""));
  }, [value]);
  return <div style={{ width: size, height: size }} className="rounded-lg bg-white" dangerouslySetInnerHTML={{ __html: svg }} />;
}

async function call(path: string, method: string, body?: unknown) {
  const r = await fetch(path, { method, headers: { "content-type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.error ?? "Something went wrong");
  return d;
}

export function ActionButton({ path, method = "POST", body, label, confirmText, className }: { path: string; method?: string; body?: unknown; label: string; confirmText?: string; className?: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  return (
    <div>
      <button
        disabled={busy}
        onClick={async () => {
          if (confirmText && !confirm(confirmText)) return;
          setBusy(true);
          setErr(null);
          try {
            await call(path, method, body);
            router.refresh();
          } catch (e) {
            setErr((e as Error).message);
          } finally {
            setBusy(false);
          }
        }}
        className={className ?? "rounded-full bg-gradient-to-r from-orange-500 to-pink-500 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"}
      >
        {busy ? "Please wait…" : label}
      </button>
      {err && <div className="mt-1 text-xs text-rose-600">{err}</div>}
    </div>
  );
}

export function ProfileForm({ initial }: { initial: { name: string; college: string | null; city: string | null; phone: string | null } }) {
  const router = useRouter();
  const [f, setF] = useState({ name: initial.name, college: initial.college ?? "", city: initial.city ?? "", phone: initial.phone ?? "" });
  const [msg, setMsg] = useState<string | null>(null);
  const inp = "w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-orange-400";
  return (
    <form
      className="grid gap-3"
      onSubmit={async (e) => {
        e.preventDefault();
        try {
          await call("/api/me", "PATCH", f);
          setMsg("Saved");
          router.refresh();
        } catch (er) {
          setMsg((er as Error).message);
        }
      }}
    >
      {(["name", "college", "city", "phone"] as const).map((k) => (
        <label key={k} className="text-xs font-medium capitalize text-slate-600">
          {k}
          <input className={inp} value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} />
        </label>
      ))}
      <div className="flex items-center gap-3">
        <button className="rounded-full bg-slate-900 px-4 py-2 text-sm font-semibold text-white">Save profile</button>
        {msg && <span className="text-xs text-slate-500">{msg}</span>}
      </div>
    </form>
  );
}
