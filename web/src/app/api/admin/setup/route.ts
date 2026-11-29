import { dbStatus, seedFromSource } from "@/lib/db/repo";
import { handle, staffActor } from "@/lib/route";

export const maxDuration = 60;

export async function GET() {
  return handle(() => dbStatus());
}

/** Create tables (idempotent) and (re)load the untouched source dataset. */
export async function POST(req: Request) {
  return handle(async () => {
    const body = await req.json().catch(() => ({}));
    await seedFromSource(await staffActor(), !!body.resetTasks);
    return { ok: true, status: await dbStatus() };
  });
}
