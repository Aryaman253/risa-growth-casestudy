import { deletePayment } from "@/lib/db/repo";
import { handle, staffActor } from "@/lib/route";

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const actor = await staffActor();
    await deletePayment(Number((await params).id), actor);
    return { ok: true };
  });
}
