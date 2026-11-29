import { describe, expect, it } from "vitest";
import { loadSourceRaw } from "../engine/source";
import { buildSnapshot } from "../engine/snapshot";
import { BETS, EARLY_DATE, FINAL_DATE, contributions, evaluateBets } from "../bets";

describe("bets", async () => {
  const raw = await loadSourceRaw();
  const snap = (asOf: string) => buildSnapshot(raw, { asOf });
  const views = evaluateBets(snap("2025-03-25"), snap(EARLY_DATE), snap(FINAL_DATE));

  it("ranks five bets by ICE score", () => {
    expect(views).toHaveLength(5);
    const scores = views.map((v) => v.score);
    expect([...scores].sort((a, b) => b - a)).toEqual(scores);
    expect(BETS.map((b) => b.rank)).toEqual([1, 2, 3, 4, 5]);
  });

  it("contributions come from the plan", () => {
    const c = contributions();
    expect(c["campus-network"].visitors).toBe(Math.round(380000 / 60));
    expect(c.referrals.visitors).toBe(Math.round(150000 / 45));
  });

  it("creators' early signal (1 Mar 2025) predicted the final outcome", () => {
    const cr = views.find((v) => v.key === "creators")!;
    expect(cr.backtest.early.verdict).toBe("stop");
    expect(cr.backtest.final.verdict).toBe("stop");
    expect(cr.backtest.held).toBe(true);
  });

  it("peer channels read as scale", () => {
    expect(views.find((v) => v.key === "campus-network")!.backtest.final.verdict).toBe("scale");
    expect(views.find((v) => v.key === "referrals")!.backtest.final.verdict).toBe("scale");
  });

  it("prints readings", () => {
    for (const v of views) console.log(v.rank, v.key, v.score, v.contribution.visitors, "| now", v.now.display, v.now.verdict, "| early", v.backtest.early.display, v.backtest.early.verdict, "| final", v.backtest.final.display, v.backtest.final.verdict, v.backtest.held);
  });
});
