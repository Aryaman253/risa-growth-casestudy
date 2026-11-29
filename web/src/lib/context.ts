import { getRaw } from "./db/repo";
import { buildSnapshot } from "./engine/snapshot";
import { diagnose } from "./engine/diagnose";

export const DEFAULT_AS_OF = "2025-04-20";
export const AS_OF_PRESETS = [
  { label: "Launch plan", date: "2025-01-31" },
  { label: "Mid-campaign", date: "2025-03-01" },
  { label: "Targets revised", date: "2025-03-15" },
  { label: "Event eve", date: "2025-04-11" },
  { label: "Final", date: "2025-04-20" },
];

export function parseAsOf(v: string | string[] | undefined): string {
  const s = Array.isArray(v) ? v[0] : v;
  return s && /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : DEFAULT_AS_OF;
}

export async function getContext(asOf: string, expectedShowRate?: number) {
  const { raw, mode, error } = await getRaw();
  const snapshot = buildSnapshot(raw, { asOf, expectedShowRate });
  const diagnosis = diagnose(snapshot);
  return { raw, mode, snapshot, diagnosis, dbError: error };
}
