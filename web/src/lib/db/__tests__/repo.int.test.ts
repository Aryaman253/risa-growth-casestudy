import { it, expect } from "vitest";
import { seedFromSource, getRaw, addDaily, createTask, listTasks, dbStatus } from "@/lib/db/repo";
import { buildSnapshot } from "@/lib/engine/snapshot";
it.skipIf(!process.env.DATABASE_URL)("seed + read + write (needs DATABASE_URL)", async () => {
  const t0 = Date.now();
  await seedFromSource("test", true);
  console.log("seed ms", Date.now() - t0, await dbStatus());
  const t1 = Date.now();
  const { raw, mode } = await getRaw();
  console.log("load ms", Date.now() - t1, mode, raw.duplicatesRemoved);
  const s = buildSnapshot(raw, { asOf: "2025-04-20" });
  expect(s.totals.verified_visitors).toBe(2050);
  expect(s.totals.spend).toBe(274000);
  await addDaily({ campaign_id: "C02", activity_date: "2025-04-19", marketing_spend_inr: 10000 }, "test");
  const s2 = buildSnapshot((await getRaw()).raw, { asOf: "2025-04-20" });
  expect(s2.totals.spend).toBe(284000);
  await createTask({ title: "x" }, "test");
  console.log((await listTasks()).length);
}, 60000);

it.skipIf(!process.env.DATABASE_URL)("sponsor seed + stage update + payment (needs DATABASE_URL)", async () => {
  const repo = await import("@/lib/db/repo");
  const { buildSponsorSnapshot } = await import("@/lib/sponsor/engine");
  await repo.seedFromSource("test", true);
  let s = buildSponsorSnapshot((await repo.getSponsorRaw()).raw, "2025-04-20");
  expect(s.totals.confirmed).toBe(24);
  const neg = s.opportunities.find((o) => o.stage === "negotiating")!;
  await repo.addOpportunityVersion(neg.opportunity_id, { stage: "partner_confirmed", confirmed_value_inr: 100000, effective_at: "2025-04-05T12:00:00+05:30" }, "test");
  s = buildSponsorSnapshot((await repo.getSponsorRaw()).raw, "2025-04-20");
  expect(s.totals.confirmed).toBe(25);
  expect(buildSponsorSnapshot((await repo.getSponsorRaw()).raw, "2025-04-04").opportunities.find((o) => o.opportunity_id === neg.opportunity_id)?.stage).toBe("negotiating");
  const conf = s.opportunities.find((o) => o.stage === "partner_confirmed" && o.support_type === "cash")!;
  await repo.recordPayment({ opportunity_id: conf.opportunity_id, amount_inr: 50000, received_on: "2025-04-10" }, "test");
  s = buildSponsorSnapshot((await repo.getSponsorRaw()).raw, "2025-04-20");
  expect(s.totals.cash_collected).toBe(50000);
  await repo.seedFromSource("test", true);
}, 60000);
