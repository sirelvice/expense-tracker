import { describe, expect, it } from "vitest";
import { buildMonthlyTrend, expenseTotal } from "../lib/trends";

describe("monthly expense trends", () => {
  it("excludes savings and unknown categories from expense totals", () => {
    expect(
      expenseTotal({ rent: 1000, food: 200, savings: 9000, unknown: 500 }),
    ).toBe(1200);
  });
  it("distinguishes missing expenses from a recorded zero", () => {
    expect(expenseTotal({})).toBeNull();
    expect(expenseTotal({ savings: 100 })).toBeNull();
    expect(expenseTotal({ food: 0 })).toBe(0);
  });
  it("rejects invalid expense values", () => {
    expect(
      expenseTotal({ rent: NaN, food: -1, transport: Infinity }),
    ).toBeNull();
  });
  it("builds six consecutive months across year boundaries", () => {
    expect(
      buildMonthlyTrend("2026-02", "KES", "2026-02", {}).map(
        (point) => point.month,
      ),
    ).toEqual([
      "2025-09",
      "2025-10",
      "2025-11",
      "2025-12",
      "2026-01",
      "2026-02",
    ]);
  });
  it("excludes months in another currency or without a currency label", () => {
    const points = buildMonthlyTrend("2026-10", "KES", "2026-10", {
      "2026-08": { currency: "USD", spending: { food: 20 } },
      "2026-09": { spending: { food: 1000 } },
      "2026-10": { currency: "KES", spending: { food: 2000, savings: 5000 } },
    });
    expect(points.slice(-3)).toEqual([
      { month: "2026-08", total: null, reason: "currency", partial: false },
      { month: "2026-09", total: null, reason: "currency", partial: false },
      { month: "2026-10", total: 2000, partial: true },
    ]);
  });
  it("marks only the actual current month as partial", () => {
    expect(
      buildMonthlyTrend("2026-09", "KES", "2026-10", {}).every(
        (point) => !point.partial,
      ),
    ).toBe(true);
  });
  it("handles an invalid end month safely", () => {
    expect(buildMonthlyTrend("2026-13", "KES", "2026-10", {})).toEqual([]);
  });
});
