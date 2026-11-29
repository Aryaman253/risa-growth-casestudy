import { normalizeSponsor, type SponsorRaw, type SponsorTables } from "./engine";

export interface SponsorPack {
  source_file: string;
  readme: string[];
  tables: SponsorTables;
}

export async function loadSponsorPack(): Promise<SponsorPack> {
  const mod = await import("../../../data/sponsor_2025.json");
  return (mod.default ?? mod) as unknown as SponsorPack;
}

export async function loadSponsorSourceRaw(): Promise<SponsorRaw> {
  return normalizeSponsor((await loadSponsorPack()).tables);
}
