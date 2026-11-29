"use client";
export function getActor(): string {
  try {
    return localStorage.getItem("gc_actor") || "Aryaman Pillai";
  } catch {
    return "Aryaman Pillai";
  }
}
export async function api<T = unknown>(path: string, method: string = "GET", body?: unknown): Promise<T> {
  const res = await fetch(path, {
    method,
    headers: { "content-type": "application/json", "x-actor": encodeURIComponent(getActor()) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((data as { error?: string }).error || `Request failed (${res.status})`);
  return data as T;
}
