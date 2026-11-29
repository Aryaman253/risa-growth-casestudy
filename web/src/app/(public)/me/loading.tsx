export default function Loading() {
  return (
    <div className="animate-pulse space-y-4" aria-busy="true" aria-label="Loading">
      <div className="h-44 rounded-2xl bg-slate-200/70 md:w-1/2" />
      <div className="h-32 rounded-2xl bg-slate-200/70" />
    </div>
  );
}
