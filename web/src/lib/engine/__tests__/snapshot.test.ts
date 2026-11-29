import { describe, expect, it } from "vitest";
import { loadSourceRaw } from "../source";
import { buildSnapshot } from "../snapshot";

// Expected values were computed independently with pandas from the original xlsx (see notes/).
describe("attendee snapshot vs independent pandas calculation", async () => {
  const raw = await loadSourceRaw();

  it("removes exact import-retry duplicates", () => {
    expect(raw.duplicatesRemoved).toMatchObject({ daily_marketing: 2, registration_history: 4, checkins: 20 });
  });

  it("final snapshot (2025-04-20) matches", () => {
    const s = buildSnapshot(raw, { asOf: "2025-04-20" });
    expect(s.phase).toBe("post-event");
    expect(s.totals.identified_external).toBe(3625);
    expect(s.totals.registrants_external).toBe(2800);
    expect(s.totals.verified_visitors).toBe(2050);
    expect(s.totals.walk_ins).toBe(125);
    expect(s.totals.spend).toBe(274000);
    expect(s.target?.target_version).toBe("Attendee revised plan");
    expect(s.totals.visitors_by_day).toEqual({ "2025-04-12": 1430, "2025-04-13": 1345 });
    const by = Object.fromEntries(s.campaigns.map((c) => [c.campaign_name, c]));
    expect(by["Paid Social"]).toMatchObject({ registrants: 680, attended: 340, spend: 93000, identified: 960 });
    expect(by["Creator Partners"]).toMatchObject({ registrants: 350, attended: 175, spend: 59000 });
    expect(by["Student Referrals"]).toMatchObject({ registrants: 350, attended: 275, spend: 19000 });
    expect(by["Organic Search"]).toMatchObject({ identified: 290, registrants: 250, attended: 195 });
    expect(s.campaigns.reduce((a, c) => a + c.attended, 0) + s.unattributed.visitors).toBe(2050);
    expect(s.totals.excluded_non_external_admitted).toEqual({ internal: 20, staff: 10, test: 10 });
  });

  it("does not leak later outcomes into an earlier snapshot", () => {
    const s = buildSnapshot(raw, { asOf: "2025-03-01" });
    expect(s.phase).toBe("pre-event");
    expect(s.target?.target_version).toBe("Attendee launch plan");
    expect(s.totals.verified_visitors).toBe(0);
    expect(s.campaigns.every((c) => c.show_rate === null && c.cost_per_attendee === null)).toBe(true);
    expect(s.projection.is_actual).toBe(false);
    const latest = buildSnapshot(raw, { asOf: "2025-04-20" });
    expect(s.totals.registrants_external).toBeLessThan(latest.totals.registrants_external);
  });
});
