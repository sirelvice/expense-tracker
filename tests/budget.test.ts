import { describe, expect, it } from "vitest";

import {
  CATEGORIES,
  DEFAULT_ALLOCATIONS,
  calcCategories,
  calcTotals,
  currentMonth,
  monthLabel,
  nextMonth,
  prevMonth,
} from "../lib/budget";

describe("budget calculations", () => {
  it("contains the expected budget categories", () => {
    expect(CATEGORIES).toHaveLength(7);

    expect(
      CATEGORIES.map((category) => category.key)
    ).toEqual([
      "rent",
      "food",
      "savings",
      "transport",
      "family",
      "health",
      "misc",
    ]);
  });

  it("uses the expected default allocation percentages", () => {
    expect(DEFAULT_ALLOCATIONS).toEqual({
      rent: 30,
      food: 20,
      savings: 15,
      transport: 10,
      family: 10,
      health: 8,
      misc: 7,
    });
  });

  it("calculates category allocations from income", () => {
    const categories = calcCategories(
      100_000,
      DEFAULT_ALLOCATIONS,
      {}
    );

    const rent = categories.find(
      (category) => category.key === "rent"
    );

    const food = categories.find(
      (category) => category.key === "food"
    );

    expect(rent?.allocated).toBe(30_000);
    expect(food?.allocated).toBe(20_000);
  });

  it("calculates spending and remaining balance", () => {
    const categories = calcCategories(
      100_000,
      DEFAULT_ALLOCATIONS,
      {
        rent: 20_000,
        food: 12_000,
      }
    );

    const rent = categories.find(
      (category) => category.key === "rent"
    );

    expect(rent?.spent).toBe(20_000);
    expect(rent?.remaining).toBe(10_000);
    expect(rent?.isOver).toBe(false);
  });

  it("detects overspending", () => {
    const categories = calcCategories(
      100_000,
      DEFAULT_ALLOCATIONS,
      {
        rent: 35_000,
      }
    );

    const rent = categories.find(
      (category) => category.key === "rent"
    );

    expect(rent?.spent).toBe(35_000);
    expect(rent?.remaining).toBe(-5_000);
    expect(rent?.isOver).toBe(true);
  });

  it("calculates percentage used", () => {
    const categories = calcCategories(
      100_000,
      DEFAULT_ALLOCATIONS,
      {
        rent: 15_000,
      }
    );

    const rent = categories.find(
      (category) => category.key === "rent"
    );

    expect(rent?.percentUsed).toBe(50);
  });

  it("handles zero income safely", () => {
    const categories = calcCategories(
      0,
      DEFAULT_ALLOCATIONS,
      {
        rent: 1_000,
      }
    );

    const rent = categories.find(
      (category) => category.key === "rent"
    );

    expect(rent?.allocated).toBe(0);
    expect(rent?.spent).toBe(1_000);
    expect(rent?.remaining).toBe(-1_000);
    expect(rent?.percentUsed).toBe(0);
    expect(rent?.isOver).toBe(true);
  });

  it("sanitizes negative income and spending", () => {
    const categories = calcCategories(
      -50_000,
      DEFAULT_ALLOCATIONS,
      {
        rent: -10_000,
      }
    );

    const rent = categories.find(
      (category) => category.key === "rent"
    );

    expect(rent?.allocated).toBe(0);
    expect(rent?.spent).toBe(0);
    expect(rent?.remaining).toBe(0);
    expect(rent?.isOver).toBe(false);
  });

  it("sanitizes non-finite values", () => {
    const categories = calcCategories(
      Number.NaN,
      DEFAULT_ALLOCATIONS,
      {
        rent: Number.POSITIVE_INFINITY,
      }
    );

    const rent = categories.find(
      (category) => category.key === "rent"
    );

    expect(rent?.allocated).toBe(0);
    expect(rent?.spent).toBe(0);
    expect(rent?.remaining).toBe(0);
  });

  it("calculates totals correctly", () => {
    const categories = calcCategories(
      100_000,
      DEFAULT_ALLOCATIONS,
      {
        rent: 20_000,
        food: 10_000,
        savings: 5_000,
      }
    );

    const totals = calcTotals(categories);

    expect(totals.totalAllocated).toBe(100_000);
    expect(totals.totalSpent).toBe(30_000);
    expect(totals.totalSaved).toBe(5_000);
    expect(totals.totalCommitted).toBe(35_000);
    expect(totals.totalRemaining).toBe(65_000);
  });

  it("treats saving above target as success rather than overspending", () => {
    const categories = calcCategories(100_000, DEFAULT_ALLOCATIONS, { savings: 20_000 });
    const savings = categories.find((category) => category.key === "savings");
    expect(savings?.isOver).toBe(false);
    expect(savings?.isGoalReached).toBe(true);
    expect(savings?.remaining).toBe(-5_000);
    expect(calcTotals(categories)).toMatchObject({ totalSpent: 0, totalSaved: 20_000, totalRemaining: 80_000 });
  });

  it("recognises an exactly met savings target", () => {
    const savings = calcCategories(100_000, DEFAULT_ALLOCATIONS, { savings: 15_000 }).find((category) => category.key === "savings");
    expect(savings?.isGoalReached).toBe(true);
    expect(savings?.isOver).toBe(false);
  });

  it("does not mark an unset savings target as reached", () => {
    const savings = calcCategories(0, DEFAULT_ALLOCATIONS, { savings: 1_000 }).find((category) => category.key === "savings");
    expect(savings?.isGoalReached).toBe(false);
    expect(savings?.isOver).toBe(false);
  });

  it("keeps a shortfall visible when expenses and savings exceed income", () => {
    const categories = calcCategories(10_000, DEFAULT_ALLOCATIONS, { rent: 8_000, savings: 4_000 });
    expect(calcTotals(categories)).toMatchObject({ totalSpent: 8_000, totalSaved: 4_000, totalCommitted: 12_000, totalRemaining: -2_000 });
  });


  it("uses custom amounts while retaining suggestions for other categories", () => {
    const categories = calcCategories(50_000, DEFAULT_ALLOCATIONS, {}, { rent: 12_000, savings: 0 });
    expect(categories.find((category) => category.key === "rent")?.allocated).toBe(12_000);
    expect(categories.find((category) => category.key === "savings")?.allocated).toBe(0);
    expect(categories.find((category) => category.key === "food")?.allocated).toBe(10_000);
  });

  it("ignores invalid custom amounts", () => {
    const categories = calcCategories(50_000, DEFAULT_ALLOCATIONS, {}, { rent: -1, food: Number.NaN, savings: Number.POSITIVE_INFINITY });
    expect(categories.find((category) => category.key === "rent")?.allocated).toBe(15_000);
    expect(categories.find((category) => category.key === "food")?.allocated).toBe(10_000);
    expect(categories.find((category) => category.key === "savings")?.allocated).toBe(7_500);
  });

  it("bases remaining cash on income rather than custom planned totals", () => {
    const plan = Object.fromEntries(CATEGORIES.map((category) => [category.key, 0]));
    const categories = calcCategories(50_000, DEFAULT_ALLOCATIONS, { rent: 8_000, savings: 2_000 }, { ...plan, rent: 10_000 });
    expect(calcTotals(categories, 50_000)).toMatchObject({ totalAllocated: 10_000, totalRemaining: 40_000 });
  });

  it("does not inflate remaining cash when a plan exceeds income", () => {
    const categories = calcCategories(50_000, DEFAULT_ALLOCATIONS, { rent: 8_000 }, { rent: 100_000 });
    expect(calcTotals(categories, 50_000).totalRemaining).toBe(42_000);
  });

});

describe("month utilities", () => {
  it("returns the current month in YYYY-MM format", () => {
    expect(currentMonth()).toMatch(
      /^\d{4}-\d{2}$/
    );
  });

  it("moves to the previous month", () => {
    expect(prevMonth("2026-01")).toBe(
      "2025-12"
    );

    expect(prevMonth("2026-06")).toBe(
      "2026-05"
    );
  });

  it("moves to the next month", () => {
    expect(nextMonth("2026-12")).toBe(
      "2027-01"
    );

    expect(nextMonth("2026-06")).toBe(
      "2026-07"
    );
  });

  it("formats a valid month label", () => {
    expect(
      monthLabel("2026-08")
    ).toBe("August 2026");
  });

  it("rejects invalid month values", () => {
    expect(
      monthLabel("2026-13")
    ).toBe("Invalid month");

    expect(
      monthLabel("invalid")
    ).toBe("Invalid month");
  });
});