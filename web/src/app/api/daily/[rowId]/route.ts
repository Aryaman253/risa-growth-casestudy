import { deleteDaily, updateDaily } from "@/lib/db/repo";
import { handle, staffActor } from "@/lib/route";
import { DailySchema } from "@/lib/schemas";

export async function PATCH(req: Request, { params }: { params: Promise<{ rowId: string }> }) {
  return handle(async () => {
    const { rowId } = await params;
    const patch = DailySchema.partial().omit({ campaign_id: true }).parse(await req.json());
    await updateDaily(Number(rowId), patch, await staffActor());
    return { ok: true };
  });
}

export async function DELETE(req: Request, { params }: { params: Promise<{ rowId: string }> }) {
  return handle(async () => {
    const { rowId } = await params;
    await deleteDaily(Number(rowId), await staffActor());
    return { ok: true };
  });
}
