/** Lightweight placeholder shown instantly while a page renders on the server. */
export function PageSkeleton({ cards = 4, dark = false }: { cards?: number; dark?: boolean }) {
  const b = dark ? "bg-white/10" : "bg-slate-200/70";
  return (
    <div className="animate-pulse space-y-4" aria-busy="true" aria-label="Loading">
      <div className={`h-7 w-48 rounded-lg ${b}`} />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {Array.from({ length: cards }).map((_, i) => (
          <div key={i} className={`h-24 rounded-xl ${b}`} />
        ))}
      </div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className={`h-64 rounded-xl lg:col-span-2 ${b}`} />
        <div className={`h-64 rounded-xl ${b}`} />
      </div>
    </div>
  );
}
