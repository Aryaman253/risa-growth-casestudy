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
