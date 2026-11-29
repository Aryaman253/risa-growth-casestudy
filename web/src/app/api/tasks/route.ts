import { createTask, listTasks } from "@/lib/db/repo";
import { actorOf, handle } from "@/lib/route";
import { TaskSchema } from "@/lib/schemas";


export async function GET() {
  return handle(async () => ({ tasks: await listTasks() }));
}

export async function POST(req: Request) {
  return handle(async () => {
    const t = TaskSchema.parse(await req.json());
    return { id: await createTask({ ...t, due_date: t.due_date || null }, actorOf(req)) };
  });
}
