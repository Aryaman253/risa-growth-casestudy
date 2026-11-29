import { normalize, type RawTables } from "./normalize";
import type { RawData } from "./types";

export interface SourcePack {
  source_file: string;
  readme: string[];
  tables: RawTables;
  field_guide: { source_table: string; field: string; data_type: string; meaning: string }[];
}

/** Load the untouched source pack (server only). */
export async function loadSourcePack(): Promise<SourcePack> {
  const mod = await import("../../../data/attendee_2025.json");
  return (mod.default ?? mod) as unknown as SourcePack;
}

export async function loadSourceRaw(): Promise<RawData> {
  return normalize((await loadSourcePack()).tables);
}
