import { NextResponse } from "next/server";
import { DbNotConfigured } from "./db/repo";
import { AuthError, requireApiRole } from "./auth";

export function actorOf(req: Request): string {
  const a = req.headers.get("x-actor");
  return a ? decodeURIComponent(a).slice(0, 80) : "anonymous";
}

export async function handle(fn: () => Promise<unknown>) {
  try {
    const out = await fn();
    return NextResponse.json(out ?? { ok: true });
  } catch (e) {
    const err = e as Error;
    const status = e instanceof AuthError ? 401 : e instanceof DbNotConfigured || /needs an API key|quota is exhausted/i.test(err.message) ? 503 : /unknown|not found|invalid|required/i.test(err.message) ? 400 : 500;
    console.error(err);
    return NextResponse.json({ error: err.message }, { status });
  }
}

/** Requires a staff session; returns the staff member's name for the audit log. */
export async function staffActor(): Promise<string> {
  return (await requireApiRole("staff")).name;
}
