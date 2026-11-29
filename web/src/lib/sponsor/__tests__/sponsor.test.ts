import { describe, expect, it } from "vitest";
import { loadSponsorSourceRaw } from "../source";
import { buildSponsorSnapshot, diagnoseSponsor } from "../engine";

// Expected values computed independently with pandas from the original xlsx.
describe("sponsor snapshot vs pandas", async () => {
  const raw = await loadSponsorSourceRaw();
  it("dedupes import retries", () => {
    expect(raw.duplicatesRemoved).toEqual({ interactions: 3, qualification: 1, opportunity_history: 2 });
  });
  it("final snapshot matches", () => {
    const s = buildSponsorSnapshot(raw, "2025-04-20");
    expect(s.target?.target_version).toBe("Sponsor revised plan");
    expect(s.totals.qualified_brands).toBe(60);
    expect(s.qualification).toEqual({ dormant: 63, qualified: 60, engaged: 28, unqualified: 21, unreviewed: 8 });
    expect(s.totals.confirmed).toBe(24);
    expect(s.totals.confirmed_value).toBe(2240000);
    expect(s.totals.confirmed_cash).toBe(2000000);
    expect(s.totals.confirmed_in_kind).toBe(240000);
    expect(s.totals.open_pipeline).toBe(1440000);
    expect(s.totals.lost).toBe(7);
    expect(s.totals.withdrawn).toBe(1);
    expect(s.totals.brands_contacted).toBe(180);
    expect(s.totals.attempts).toBe(370);
    const by = Object.fromEntries(s.campaigns.map((c) => [c.name, c]));
    expect(by["Brand Discovery Email"]).toMatchObject({ confirmed: 0, brands_touched: 91, attempts: 224 });
    expect(by["Creator Network Referrals"]).toMatchObject({ confirmed: 9 });
    expect(by["Warm Partner Introductions"]).toMatchObject({ confirmed: 8, lost: 1 });
    expect(by["Partner Interest Form"]).toMatchObject({ confirmed: 7 });
    const v = Object.fromEntries(diagnoseSponsor(s).map((d) => [d.name, d.verdict]));
    expect(v["Brand Discovery Email"]).toBe("stop");
    expect(v["Brand Leader LinkedIn"]).toBe("stop");
    expect(v["Warm Partner Introductions"]).toBe("scale");
  });
  it("no leakage into earlier dates", () => {
    const s = buildSponsorSnapshot(raw, "2025-02-15");
    expect(s.target?.target_version).toBe("Sponsor launch plan");
    expect(s.totals.confirmed).toBeLessThan(24);
    expect(s.opportunities.every((o) => o.stage_since === null || o.stage_since <= "2025-02-15")).toBe(true);
  });
});
