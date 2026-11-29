import { clearSession } from "@/lib/auth";
import { handle } from "@/lib/route";

export async function POST() {
  return handle(async () => {
    await clearSession();
    return { ok: true };
  });
}
