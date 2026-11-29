import { Card, Note, PageHeader } from "@/components/ui";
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
  for (const t of open) byOwner.set(t.owner_id ?? "—", (byOwner.get(t.owner_id ?? "—") ?? 0) + 1);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Tasks & execution"
        description="Owners, deadlines and status for every action. Tasks can come from the decision board, the copilot (after you confirm) or the visitor help bot (escalated questions)."
        right={mode === "database" ? <TaskButton campaigns={campaigns} draft={{}} label="New task" className="rounded-md bg-brand px-3 py-1.5 text-sm font-medium text-white" /> : null}
      />
      {mode !== "database" && <Note tone="warn">Read-only mode: connect the database to manage tasks.</Note>}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
        <Card title="Open tasks">
          <div className="text-2xl font-semibold">{open.length}</div>
        </Card>
        <Card title="Overdue">
          <div className="text-2xl font-semibold text-rose-600">{open.filter((t) => t.due_date && t.due_date < today).length}</div>
        </Card>
        <Card title="High priority open">
          <div className="text-2xl font-semibold">{open.filter((t) => t.priority === "high").length}</div>
        </Card>
        <Card title="From AI / visitors">
          <div className="text-2xl font-semibold">{tasks.filter((t) => t.source === "copilot" || t.source === "visitor_bot").length}</div>
        </Card>
      </div>
      <TaskBoard tasks={tasks} campaigns={campaigns} today={today} />
    </div>
  );
}
