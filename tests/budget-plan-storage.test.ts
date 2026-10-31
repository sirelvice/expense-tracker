import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  loadBudgetPlan,
  saveBudgetPlan,
  saveSpending,
  loadSpending,
  loadMonthCurrency,
  saveMonthCurrency,
} from "../lib/storage";

describe("monthly budget plan storage", () => {
  beforeEach(() => {
    const data = new Map<string, string>();
    vi.stubGlobal("window", {});
    vi.stubGlobal("localStorage", {
      getItem: (key: string) => data.get(key) ?? null,
      setItem: (key: string, value: string) => data.set(key, value),
    });
  });
  afterEach(() => vi.unstubAllGlobals());

  it("keeps plans separate by month without changing spending", () => {
    saveSpending("2026-10", { rent: 8_000 });
    saveBudgetPlan("2026-10", { rent: 12_000, savings: 0 });
    saveBudgetPlan("2026-09", { rent: 10_000 });
    expect(loadBudgetPlan("2026-10")).toEqual({ rent: 12_000, savings: 0 });
    expect(loadBudgetPlan("2026-09")).toEqual({ rent: 10_000 });
    expect(loadSpending("2026-10")).toEqual({ rent: 8_000 });
  });

  it("ignores invalid amounts and unknown categories", () => {
    localStorage.setItem(
      "budget_plan_2026-10",
      JSON.stringify({ rent: -1, food: "100", savings: 0, unknown: 500 }),
    );
    expect(loadBudgetPlan("2026-10")).toEqual({ savings: 0 });
    saveBudgetPlan("2026-10", { rent: Infinity, food: NaN, savings: 100 });
    expect(loadBudgetPlan("2026-10")).toEqual({ savings: 100 });
  });

  it("handles missing or corrupt plans and invalid months", () => {
    expect(loadBudgetPlan("2026-10")).toEqual({});
    localStorage.setItem("budget_plan_2026-10", "not-json");
    expect(loadBudgetPlan("2026-10")).toEqual({});
    saveBudgetPlan("2026-13", { rent: 100 });
    expect(localStorage.getItem("budget_plan_2026-13")).toBeNull();
  });

  it("restores suggestions by removing custom amounts", () => {
    saveBudgetPlan("2026-10", { rent: 12_000 });
    saveBudgetPlan("2026-10", {});
    expect(loadBudgetPlan("2026-10")).toEqual({});
  });

  it("handles blocked browser storage", () => {
    vi.stubGlobal("localStorage", {
      getItem: () => {
        throw new Error("blocked");
      },
      setItem: () => {
        throw new Error("blocked");
      },
    });
    expect(loadBudgetPlan("2026-10")).toEqual({});
    expect(() => saveBudgetPlan("2026-10", { rent: 100 })).not.toThrow();
  });

  it("stores a currency per month without relabelling other months", () => {
    saveMonthCurrency("2026-10", "KES");
    saveMonthCurrency("2026-09", "USD");
    expect(loadMonthCurrency("2026-10")).toBe("KES");
    expect(loadMonthCurrency("2026-09")).toBe("USD");
    expect(loadMonthCurrency("2026-08")).toBeUndefined();
  });

  it("does not guess the currency of legacy records", () => {
    saveSpending("2026-10", { food: 1000 });
    expect(loadMonthCurrency("2026-10")).toBeUndefined();
    localStorage.setItem("budget_currency_2026-10", "invalid");
    expect(loadMonthCurrency("2026-10")).toBeUndefined();
  });
});
