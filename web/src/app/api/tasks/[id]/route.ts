import { deleteTask, updateTask } from "@/lib/db/repo";
import { handle, staffActor } from "@/lib/route";
import { TaskSchema } from "@/lib/schemas";

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const { id } = await params;
    const patch = TaskSchema.partial().parse(await req.json());
    await updateTask(Number(id), patch, await staffActor());
    return { ok: true };
  });
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const { id } = await params;
    await deleteTask(Number(id), await staffActor());
    return { ok: true };
  });
}
