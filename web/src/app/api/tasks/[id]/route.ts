import { deleteTask, updateTask } from "@/lib/db/repo";
import { actorOf, handle } from "@/lib/route";
import { TaskSchema } from "@/lib/schemas";

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const { id } = await params;
    const patch = TaskSchema.partial().parse(await req.json());
    await updateTask(Number(id), patch, actorOf(req));
    return { ok: true };
  });
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const { id } = await params;
    await deleteTask(Number(id), actorOf(req));
    return { ok: true };
  });
}
