/** Shown instantly when moving between public pages while the next one renders. */
export default function Loading() {
  return (
    <div className="mx-auto max-w-6xl animate-pulse space-y-4 px-4 py-10" aria-busy="true" aria-label="Loading">
      <div className="h-8 w-48 rounded-lg bg-slate-200/80" />
      <div className="h-4 w-72 rounded bg-slate-200/70" />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="h-36 rounded-2xl bg-slate-200/70" />
        ))}
      </div>
      <div className="h-40 rounded-2xl bg-slate-200/60" />
    </div>
  );
}
