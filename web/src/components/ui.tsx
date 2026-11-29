import clsx from "clsx";
import { Info } from "lucide-react";
import type { ReactNode } from "react";

export function Card({ title, subtitle, right, children, className }: { title?: ReactNode; subtitle?: ReactNode; right?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={clsx("rounded-xl border border-line bg-panel shadow-sm", className)}>
      {(title || right) && (
        <header className="flex items-start justify-between gap-3 border-b border-line px-4 py-3">
          <div className="flex min-w-0 items-center gap-1.5">
            {title && <h2 className="text-sm font-semibold text-ink">{title}</h2>}
            {subtitle && (
              <span className="shrink-0 cursor-help text-slate-400" title={typeof subtitle === "string" ? subtitle : undefined} aria-label={typeof subtitle === "string" ? subtitle : undefined}>
                <Info size={13} />
              </span>
            )}
          </div>
          {right}
        </header>
      )}
      <div className="p-4">{children}</div>
    </section>
  );
}

export function Kpi({ label, value, sub, progress, tone = "neutral", hint }: { label: string; value: ReactNode; sub?: ReactNode; progress?: number | null; tone?: "good" | "bad" | "warn" | "neutral"; hint?: string }) {
  const bar = progress === null || progress === undefined ? null : Math.max(0, Math.min(1, progress));
  const color = tone === "good" ? "bg-emerald-500" : tone === "bad" ? "bg-rose-500" : tone === "warn" ? "bg-amber-500" : "bg-brand";
  return (
    <div className="rounded-xl border border-line bg-panel p-4 shadow-sm" title={hint}>
      <div className="text-xs font-medium uppercase tracking-wide text-muted">{label}</div>
      <div className="tabular mt-1 text-2xl font-semibold">{value}</div>
      {sub && <div className="mt-0.5 text-xs text-muted">{sub}</div>}
      {bar !== null && (
        <div className="mt-2 h-1.5 w-full rounded-full bg-slate-100">
          <div className={clsx("h-1.5 rounded-full", color)} style={{ width: `${bar * 100}%` }} />
        </div>
      )}
    </div>
  );
}

const VERDICT_STYLES: Record<string, string> = {
  scale: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  keep: "bg-sky-50 text-sky-700 ring-sky-200",
  fix: "bg-amber-50 text-amber-800 ring-amber-200",
  stop: "bg-rose-50 text-rose-700 ring-rose-200",
  "insufficient-evidence": "bg-slate-50 text-slate-600 ring-slate-200",
  todo: "bg-slate-50 text-slate-700 ring-slate-200",
  in_progress: "bg-indigo-50 text-indigo-700 ring-indigo-200",
  blocked: "bg-rose-50 text-rose-700 ring-rose-200",
  done: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  high: "bg-rose-50 text-rose-700 ring-rose-200",
  medium: "bg-amber-50 text-amber-800 ring-amber-200",
  low: "bg-slate-50 text-slate-600 ring-slate-200",
  active: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  paused: "bg-amber-50 text-amber-800 ring-amber-200",
  stopped: "bg-rose-50 text-rose-700 ring-rose-200",
  planned: "bg-sky-50 text-sky-700 ring-sky-200",
};

export function Badge({ children, kind }: { children: ReactNode; kind?: string }) {
  return (
    <span className={clsx("inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset", VERDICT_STYLES[kind ?? ""] ?? "bg-slate-50 text-slate-700 ring-slate-200")}>
      {children}
    </span>
  );
}

export function PageHeader({ title, description, right }: { title: string; description?: ReactNode; right?: ReactNode }) {
  return (
    <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">{title}</h1>
        {description && <div className="mt-1 max-w-3xl text-xs text-muted">{description}</div>}
      </div>
      {right}
    </div>
  );
}

export function Note({ children, tone = "info" }: { children: ReactNode; tone?: "info" | "warn" }) {
  return (
    <div className={clsx("rounded-lg border px-3 py-2 text-xs", tone === "warn" ? "border-amber-200 bg-amber-50 text-amber-900" : "border-indigo-100 bg-indigo-50/60 text-indigo-900")}>
      {children}
    </div>
  );
}
