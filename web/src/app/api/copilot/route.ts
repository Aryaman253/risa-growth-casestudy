import { z } from "zod";
import { ensureSponsorData, getRaw, getSavedPlan, getSponsorRaw, listTasks } from "@/lib/db/repo";
import { runCopilot } from "@/lib/copilot/run";
import { handle, staffActor } from "@/lib/route";
import { parseAsOf } from "@/lib/context";

export const maxDuration = 120;

const S = z.object({
  asOf: z.string().optional(),
  messages: z.array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().max(8000) })).min(1).max(40),
  /** Staff testing only: force the backup provider. */
  provider: z.literal("groq").optional(),
});

export async function POST(req: Request) {
  return handle(async () => {
    await staffActor();
    const b = S.parse(await req.json());
    const { raw } = await getRaw();
    await ensureSponsorData().catch(() => {});
    const { raw: sponsor } = await getSponsorRaw();
    const tasks = (await listTasks()).map((t) => ({ ...t, created_at: undefined, updated_at: undefined }));
    const plan = await getSavedPlan();
    const today = new Date(Date.now() + 5.5 * 3600000).toISOString().slice(0, 10);
    return runCopilot(b.messages, { raw, sponsor, defaultAsOf: parseAsOf(b.asOf), tasks, plan, today, proposals: [] }, { provider: b.provider });
  });
}
