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
    expect(totals.totalSpent).toBe(35_000);
    expect(totals.totalRemaining).toBe(65_000);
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