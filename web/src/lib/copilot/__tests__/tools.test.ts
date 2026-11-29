import { describe, expect, it } from "vitest";
import { calculate } from "../calc";
import { runTool, type ToolContext } from "../tools";
import { loadSourceRaw } from "../../engine/source";

describe("calculator", () => {
  it("evaluates safely", () => {
    expect(calculate("(93000 - 19000) / 340")).toBeCloseTo(217.647, 2);
    expect(calculate("2,050 / 2,200")).toBeCloseTo(0.9318, 3);
    expect(calculate("-3 + 2^3 * 2")).toBe(13);
    expect(calculate("50%")).toBe(0.5);
    expect(() => calculate("process.exit()")).toThrow();
    expect(() => calculate("1/0")).toThrow();
  });
});

describe("copilot tools are grounded in the engine", async () => {
  const raw = await loadSourceRaw();
  const ctx = (): ToolContext => ({ raw, defaultAsOf: "2025-04-20", tasks: [], plan: null, today: "2026-11-29", proposals: [] });

  it("overview matches dashboard numbers", async () => {
    const r = (await runTool("get_overview", {}, ctx())).result as { actuals: { verified_unique_visitors: number; walk_ins: number } };
    expect(r.actuals.verified_unique_visitors).toBe(2050);
    expect(r.actuals.walk_ins).toBe(125);
  });

  it("query_records: cancelled registrations by campaign, as of a date", async () => {
    const r = (await runTool("query_records", { table: "registrations", status: "cancelled", group_by: "campaign" }, ctx())).result as { total: number };
    expect(r.total).toBeGreaterThan(0);
    const manual = (await runTool("query_records", { table: "checkins", result: "admitted", verification: "verified", source: "manual", measure: "distinct_people" }, ctx())).result as { total: number };
    expect(manual.total).toBeGreaterThan(0);
  });

  it("query_records: verified visitors by day equals engine", async () => {
    const r = (await runTool("query_records", { table: "checkins", result: "admitted", verification: "verified", group_by: "day", measure: "distinct_people" }, ctx())).result as { groups: { key: string; value: number }[]; total: number };
    expect(r.groups).toEqual([{ key: "2025-04-12", value: 1430 }, { key: "2025-04-13", value: 1345 }]);
    expect(r.total).toBe(2050);
  });

  it("campaign lookup by name and proposals are drafts only", async () => {
    const c = ctx();
    const m = (await runTool("get_campaign_metrics", { campaign: "paid social" }, c)).result as { campaigns: { verdict: string; verified_attendees: number }[] };
    expect(m.campaigns[0].verified_attendees).toBe(340);
    expect(m.campaigns[0].verdict).toBe("stop");
    await runTool("propose_task", { title: "Cap Paid Social", evidence: "₹303/attendee", campaign_id: "Paid Social" }, c);
    expect(c.proposals).toHaveLength(1);
    expect(c.proposals[0].payload.campaign_id).toBe("C02");
  });

  it("rejects impossible requests clearly", async () => {
    await expect(runTool("query_records", { table: "daily_marketing", measure: "distinct_people" }, ctx())).rejects.toThrow(/anonymous/);
    await expect(runTool("get_campaign_metrics", { campaign: "TikTok" }, ctx())).rejects.toThrow(/No campaign matches/);
  });

  it("pre-event snapshot never exposes attendance", async () => {
    const r = (await runTool("get_campaign_metrics", { as_of: "2025-03-01" }, ctx())).result as { campaigns: { verified_attendees: unknown }[] };
    expect(r.campaigns.every((c) => c.verified_attendees === "not observable before the event")).toBe(true);
  });
});

describe("Cora knows Cupa; Cupa guardrail", async () => {
  const raw = await loadSourceRaw();
  it("get_cupa_info filters the FAQ and lists escalations", async () => {
    const ctx: ToolContext = { raw, defaultAsOf: "2025-04-20", tasks: [{ id: 9, title: "Visitor question: parking?", source: "visitor_bot", status: "todo" }], plan: null, today: "2026-11-29", proposals: [] };
    const r = (await runTool("get_cupa_info", { search: "accommodation" }, ctx)).result as { faq: { q: string }[]; escalated_visitor_questions: unknown[] };
    expect(r.faq.some((f) => /accommodation/i.test(f.q))).toBe(true);
    expect(r.escalated_visitor_questions).toHaveLength(1);
  });
  it("internal entry topics are caught deterministically", async () => {
    const { INTERNAL_TOPICS, FAQ } = await import("../../help-faq");
    for (const q of ["Is there a VVIP gate?", "where is the staff entry", "can my family use the director's lane", "backstage entry?"]) expect(INTERNAL_TOPICS.test(q)).toBe(true);
    for (const q of ["Where is the VIP lane?", "which gate for campus", "how do I enter the concert"]) expect(INTERNAL_TOPICS.test(q)).toBe(false);
    expect(FAQ.some((f) => /vvip/i.test(f.a + f.q))).toBe(false);
  });
});

describe("Cora sponsor tools", async () => {
  const raw = await loadSourceRaw();
  const { loadSponsorSourceRaw } = await import("../../sponsor/source");
  const sponsor = await loadSponsorSourceRaw();
  const ctx = (): ToolContext => ({ raw, sponsor, defaultAsOf: "2025-04-20", tasks: [], plan: null, today: "2026-11-29", proposals: [] });
  it("overview and campaigns are grounded", async () => {
    const o = (await runTool("get_sponsor_overview", {}, ctx())).result as { totals: { confirmed: number; confirmed_cash: number } };
    expect(o.totals).toMatchObject({ confirmed: 24, confirmed_cash: 2000000 });
    const c = (await runTool("get_sponsor_campaigns", { campaign: "linkedin" }, ctx())).result as { campaigns: { verdict: string; confirmed: number }[] };
    expect(c.campaigns[0]).toMatchObject({ verdict: "stop", confirmed: 0 });
    const open = (await runTool("list_opportunities", { stage: "open" }, ctx())).result as { total_value_inr: number };
    expect(open.total_value_inr).toBe(1440000);
  });
  it("opportunity updates are drafts", async () => {
    const c = ctx();
    await runTool("propose_opportunity_update", { opportunity_id: "O054", stage: "partner_confirmed", confirmed_value_inr: 135000, reason: "signed" }, c);
    expect(c.proposals[0]).toMatchObject({ kind: "update_opportunity", payload: { opportunity_id: "O054", stage: "partner_confirmed" } });
  });
});

describe("query_sponsor_records is grounded in the sponsor dataset", async () => {
  const { loadSponsorSourceRaw } = await import("../../sponsor/source");
  const raw = await loadSourceRaw();
  const sponsor = await loadSponsorSourceRaw();
  const ctx = (): ToolContext => ({ raw, sponsor, defaultAsOf: "2025-04-20", tasks: [], plan: null, today: "2026-11-29", proposals: [] });

  it("confirmed opportunities and value match the sponsor engine", async () => {
    const n = (await runTool("query_sponsor_records", { table: "opportunities", stage: "confirmed" }, ctx())).result as { total: number };
    const v = (await runTool("query_sponsor_records", { table: "opportunities", stage: "confirmed", measure: "confirmed_value" }, ctx())).result as { total: number };
    expect(n.total).toBe(24);
    expect(v.total).toBe(2240000);
  });

  it("groups brands by industry and respects the as-of date", async () => {
    const all = (await runTool("query_sponsor_records", { table: "brands", group_by: "industry" }, ctx())).result as { total: number; groups: { group: string; value: number }[] };
    expect(all.total).toBe(180);
    expect(all.groups.length).toBeGreaterThan(1);
    const early = (await runTool("query_sponsor_records", { table: "opportunities", stage: "confirmed", as_of: "2025-02-01" }, ctx())).result as { total: number };
    expect(early.total).toBeLessThan(24);
  });
});
