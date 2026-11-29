import postgres from "postgres";

declare global {
  var __sql: ReturnType<typeof postgres> | undefined;
}

export function hasDb(): boolean {
  return !!process.env.DATABASE_URL;
}

/**
 * One small pool per server instance. On Supabase use the *Transaction pooler* URI (port 6543):
 * prepared statements are disabled for it, and queries are issued one at a time (see repo.getRaw),
 * because pipelining many large queries through the pooler can stall.
 */
export function db() {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not set");
  if (!global.__sql) {
    global.__sql = postgres(process.env.DATABASE_URL, {
      prepare: false,
      max: 2,
      idle_timeout: 20,
      connect_timeout: 15,
      max_lifetime: 60 * 10,
      ssl: /localhost|127\.0\.0\.1/.test(process.env.DATABASE_URL) ? false : "require",
    });
  }
  return global.__sql;
}

/** Drop the pool (e.g. after a stuck query) so the next request starts with fresh connections. */
export async function resetDb() {
  const s = global.__sql;
  global.__sql = undefined;
  if (s) await s.end({ timeout: 0 }).catch(() => {});
}

/** Reject if a query takes longer than `ms`, and reset the pool so nothing stays wedged. */
export async function withTimeout<T>(p: Promise<T>, ms: number, label: string): Promise<T> {
  let t: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, rej) => {
    t = setTimeout(() => {
      void resetDb();
      rej(new Error(`Database query timed out after ${ms / 1000}s (${label})`));
    }, ms);
  });
  try {
    return await Promise.race([p, timeout]);
  } finally {
    if (t) clearTimeout(t);
  }
}
