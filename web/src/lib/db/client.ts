import postgres from "postgres";

declare global {
  var __sql: ReturnType<typeof postgres> | undefined;
}

export function hasDb(): boolean {
  return !!process.env.DATABASE_URL;
}

/**
 * Single pooled connection. On Supabase use the *Transaction pooler* connection string
 * (port 6543); prepared statements are disabled for compatibility with it.
 */
export function db() {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not set");
  if (!global.__sql) {
    global.__sql = postgres(process.env.DATABASE_URL, {
      prepare: false,
      max: 3,
      idle_timeout: 20,
      connect_timeout: 15,
      ssl: /localhost|127\.0\.0\.1/.test(process.env.DATABASE_URL) ? false : "require",
    });
  }
  return global.__sql;
}
