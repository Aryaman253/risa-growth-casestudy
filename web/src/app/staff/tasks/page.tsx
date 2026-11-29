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
  const today = new Date().toISOString().slice(0, 10);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Tasks"
        
        right={mode === "database" ? <TaskButton campaigns={campaigns} draft={{}} label="New task" className="rounded-md bg-brand px-3 py-1.5 text-sm font-medium text-white" /> : null}
      />
      {mode !== "database" && <Note tone="warn">Read-only mode.</Note>}
      <TaskBoard tasks={tasks} campaigns={campaigns} today={today} />
    </div>
  );
}
