import { createTask, listTasks } from "@/lib/db/repo";
import { handle, staffActor } from "@/lib/route";
import { TaskSchema } from "@/lib/schemas";


export async function GET() {
  return handle(async () => {
    await staffActor();
    return { tasks: await listTasks() };
  });
}

export async function POST(req: Request) {
  return handle(async () => {
    const t = TaskSchema.parse(await req.json());
    return { id: await createTask({ ...t, due_date: t.due_date || null }, await staffActor()) };
  });
}
