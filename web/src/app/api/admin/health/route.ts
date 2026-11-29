import { db, hasDb, withTimeout } from "@/lib/db/client";
import { handle } from "@/lib/route";

export const maxDuration = 60;

/** Times a cheap count on every table — for diagnosing slow or stuck database connections. */
export async function GET() {
  return handle(async () => {
    if (!hasDb()) return { configured: false };
    const sql = db();
    const out: Record<string, { rows?: number; ms: number; error?: string }> = {};
    for (const t of ["event", "targets", "campaigns", "daily_marketing", "people", "interactions", "registrations", "registration_history", "checkins", "tasks"]) {
      const t0 = Date.now();
      try {
        const r = await withTimeout(sql`select count(*)::int as n from ${sql(t)}`, 15000, t);
        out[t] = { rows: r[0].n, ms: Date.now() - t0 };
      } catch (e) {
        out[t] = { ms: Date.now() - t0, error: (e as Error).message };
      }
    }
    const t0 = Date.now();
    let bulk: { rows?: number; ms: number; error?: string };
    try {
      const r = await withTimeout(sql`select interaction_id, person_id, campaign_id, occurred_at, event_type from interactions`, 25000, "bulk interactions");
      bulk = { rows: r.length, ms: Date.now() - t0 };
    } catch (e) {
      bulk = { ms: Date.now() - t0, error: (e as Error).message };
    }
    return { region: process.env.VERCEL_REGION ?? "local", counts: out, bulk_interactions_fetch: bulk };
  });
}
