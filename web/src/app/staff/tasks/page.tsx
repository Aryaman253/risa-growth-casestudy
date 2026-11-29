import { Note, PageHeader } from "@/components/ui";
import { TaskButton } from "@/components/forms";
import { TaskBoard, type TaskView } from "@/components/TaskBoard";
import { getContext, parseAsOf } from "@/lib/context";
import { listTasks } from "@/lib/db/repo";

export default async function TasksPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const asOf = parseAsOf((await searchParams).asOf);
  const { raw, mode } = await getContext(asOf);
  const tasks = (await listTasks()) as unknown as TaskView[];
  const campaigns = raw.campaigns.map((c) => ({ id: c.campaign_id, name: c.campaign_name }));
  const open = tasks.filter((t) => t.status !== "done");
  const today = new Date().toISOString().slice(0, 10);
  const byOwner = new Map<string, number>();
  for (const t of open) byOwner.set(t.owner_id ?? "-", (byOwner.get(t.owner_id ?? "-") ?? 0) + 1);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Tasks"
        
        right={mode === "database" ? <TaskButton campaigns={campaigns} draft={{}} label="New task" className="rounded-md bg-brand px-3 py-1.5 text-sm font-medium text-white" /> : null}
      />
      {mode !== "database" && <Note tone="warn">Read-only mode.</Note>}
      <div className="flex flex-wrap gap-2 text-xs">
        {[
          ["Open", open.length, "bg-slate-100 text-slate-700"],
          ["Overdue", open.filter((t) => t.due_date && t.due_date < today).length, "bg-rose-50 text-rose-700"],
          ["High priority", open.filter((t) => t.priority === "high").length, "bg-amber-50 text-amber-800"],
          ["From AI", tasks.filter((t) => t.source === "copilot" || t.source === "visitor_bot").length, "bg-indigo-50 text-indigo-700"],
        ].map(([k, v, c]) => (
          <span key={String(k)} className={`rounded-full px-3 py-1 ${c}`}>
            {k} <b>{String(v)}</b>
          </span>
        ))}
      </div>
      <TaskBoard tasks={tasks} campaigns={campaigns} today={today} />
    </div>
  );
}
