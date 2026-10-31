import { describe, expect, it, vi } from "vitest";
import { DEFAULT_ALLOCATIONS } from "../lib/budget";
import {
  backupMonthCount,
  createBackup,
  MAX_BACKUP_BYTES,
  parseBackup,
  restoreBackup,
} from "../lib/backup";

function memoryStorage(initial: Record<string, string> = {}): Storage {
  const values = new Map(Object.entries(initial));
  return {
    get length() {
      return values.size;
    },
    key: (index) => Array.from(values.keys())[index] ?? null,
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => {
      values.set(key, value);
    },
    removeItem: (key) => {
      values.delete(key);
    },
    clear: () => values.clear(),
  };
}
const global = JSON.stringify({
  income: 55800,
  allocations: DEFAULT_ALLOCATIONS,
  currency: "KES",
});
const entries = {
  budget_global: global,
  "budget_spending_2026-10": JSON.stringify({ food: 1200, savings: 5000 }),
  "budget_plan_2026-10": JSON.stringify({ rent: 9000, savings: 0 }),
  "budget_currency_2026-10": "KES",
  "budget_spending_2026-09": JSON.stringify({ food: 0 }),
};
const file = (extra: Record<string, unknown> = {}) =>
  JSON.stringify({
    format: "spendwise-backup",
    version: 1,
    exportedAt: "2026-10-08T09:00:00.000Z",
    entries: { ...entries, ...extra },
  });

describe("budget backups", () => {
  it("round trips income, plans, savings, zero totals and unlabeled older months", () => {
    const backup = createBackup(memoryStorage(entries));
    const parsed = parseBackup(JSON.stringify(backup));
    expect(parsed.entries).toEqual(entries);
    expect(backupMonthCount(parsed)).toBe(2);
    expect(parsed.entries["budget_currency_2026-09"]).toBeUndefined();
  });

  it("exports only Spendwise data and supports a fresh browser", () => {
    const backup = createBackup(
      memoryStorage({ theme: "dark", secret: "private" }),
    );
    expect(Object.keys(backup.entries)).toEqual(["budget_global"]);
    expect(JSON.parse(backup.entries.budget_global).income).toBe(0);
    expect(backupMonthCount(backup)).toBe(0);
  });

  it("replaces every saved month without touching unrelated browser data", () => {
    const storage = memoryStorage({
      budget_global: global,
      "budget_spending_2026-08": "{}",
      "budget_currency_2026-08": "USD",
      theme: "dark",
    });
    restoreBackup(storage, parseBackup(file()));
    expect(storage.getItem("budget_spending_2026-08")).toBeNull();
    expect(storage.getItem("budget_currency_2026-08")).toBeNull();
    expect(storage.getItem("budget_spending_2026-10")).toBe(
      entries["budget_spending_2026-10"],
    );
    expect(storage.getItem("theme")).toBe("dark");
  });

  it.each([
    "not json",
    "null",
    "[]",
    JSON.stringify({ format: "other", version: 1, entries }),
    file().replace('"version":1', '"version":2'),
    file().replace('"2026-10-08T09:00:00.000Z"', '"invalid"'),
  ])("rejects malformed or unsupported backup: %s", (text) => {
    expect(() => parseBackup(text)).toThrow();
  });

  it.each([
    { "budget_spending_2026-13": "{}" },
    { "budget_spending_1999-12": "{}" },
    { theme: "dark" },
    { "budget_currency_2026-10": "GBP" },
    { "budget_spending_2026-10": '{"food":-1}' },
    { "budget_spending_2026-10": '{"food":"100"}' },
    { "budget_spending_2026-10": '{"food":1e400}' },
    { "budget_plan_2026-10": '{"unknown":20}' },
    { budget_global: '{"income":0,"currency":"KES","allocations":{}}' },
  ])("rejects invalid entries before changing storage: %s", (invalid) => {
    const storage = memoryStorage(entries);
    const set = vi.spyOn(storage, "setItem");
    expect(() => restoreBackup(storage, JSON.parse(file(invalid)))).toThrow();
    expect(set).not.toHaveBeenCalled();
  });

  it("rejects oversized files", () => {
    expect(() => parseBackup(" ".repeat(MAX_BACKUP_BYTES + 1))).toThrow(
      "too large",
    );
  });

  it("does not silently export corrupt data", () => {
    expect(() =>
      createBackup(
        memoryStorage({ ...entries, "budget_spending_2026-09": "broken" }),
      ),
    ).toThrow();
  });

  it("rolls back a partially written restore after a storage failure", () => {
    const before = {
      budget_global: global,
      "budget_spending_2026-08": '{"food":25}',
    };
    const storage = memoryStorage(before);
    const original = storage.setItem;
    let failed = false;
    vi.spyOn(storage, "setItem").mockImplementation((key, value) => {
      if (key === "budget_plan_2026-10" && !failed) {
        failed = true;
        throw new Error("quota");
      }
      original(key, value);
    });
    expect(() => restoreBackup(storage, parseBackup(file()))).toThrow(
      "previous budgets were kept",
    );
    expect(createBackup(storage).entries).toEqual(before);
  });

  it("reports a rollback failure instead of claiming recovery", () => {
    const storage = memoryStorage(entries);
    vi.spyOn(storage, "setItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    expect(() => restoreBackup(storage, parseBackup(file()))).toThrow(
      "could not be fully recovered",
    );
  });
});
