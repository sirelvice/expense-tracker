import { describe, expect, it } from "vitest";
import ExcelJS from "exceljs";
import { DEFAULT_ALLOCATIONS } from "../lib/budget";
import { parseBackup } from "../lib/backup";
import {
  backupFromWorkbook,
  buildBackupWorkbook,
  exportWorkbook,
  importWorkbook,
} from "../lib/workbookBackup";

const backup = () =>
  parseBackup(
    JSON.stringify({
      format: "spendwise-backup",
      version: 1,
      exportedAt: "2026-10-08T09:00:00.000Z",
      entries: {
        budget_global: JSON.stringify({
          income: 55800,
          currency: "KES",
          allocations: DEFAULT_ALLOCATIONS,
        }),
        "budget_spending_2026-10": JSON.stringify({
          rent: 12000,
          food: 0,
          savings: 5000,
        }),
        "budget_plan_2026-10": JSON.stringify({ rent: 13000, savings: 0 }),
        "budget_currency_2026-10": "KES",
        "budget_spending_2026-09": JSON.stringify({ food: 99.25 }),
        "budget_spending_2026-08": "{}",
        "budget_plan_2026-08": "{}",
        "budget_currency_2026-07": "USD",
      },
    }),
  );

function expectEqualEntries(
  actual: Record<string, string>,
  expected: Record<string, string>,
) {
  expect(Object.keys(actual).sort()).toEqual(Object.keys(expected).sort());
  for (const key of Object.keys(expected)) {
    if (key.startsWith("budget_currency_"))
      expect(actual[key]).toBe(expected[key]);
    else expect(JSON.parse(actual[key])).toEqual(JSON.parse(expected[key]));
  }
}

describe("Excel budget backups", () => {
  it("round trips a real XLSX file, preserving zero, missing values, empty plans and unlabelled months", async () => {
    const original = backup();
    const bytes = await exportWorkbook(original);
    expect(Array.from(bytes.slice(0, 2))).toEqual([80, 75]);
    const restored = await importWorkbook(bytes.buffer);
    expect(restored.exportedAt).toBe(original.exportedAt);
    expectEqualEntries(restored.entries, original.entries);
  });

  it("reads the visible cells, so valid amount edits can be restored", () => {
    const workbook = buildBackupWorkbook(backup());
    const totals = workbook.getWorksheet("Totals")!;
    // Chronological rows: August, September, October.
    totals.getCell("D8").value = 1500;
    const restored = backupFromWorkbook(workbook);
    expect(JSON.parse(restored.entries["budget_spending_2026-10"]).food).toBe(
      1500,
    );
  });

  it("calculates expenses without savings and does not aggregate mixed currencies", () => {
    const workbook = buildBackupWorkbook(backup());
    expect(workbook.getWorksheet("Totals")!.getCell("J8").value).toEqual({
      formula: "SUM(C8,D8,F8,G8,H8,I8)",
      result: 12000,
    });
    expect(workbook.getWorksheet("Totals")!.getCell("B7").value).toBe(
      "Not set",
    );
    expect(workbook.getWorksheet("Currencies")!.getCell("B6").value).toBe(
      "USD",
    );
  });

  it("exports readable sheets with frozen headers, numeric cells and money formats", () => {
    const workbook = buildBackupWorkbook(backup());
    expect(workbook.worksheets.map((sheet) => sheet.name)).toEqual([
      "Totals",
      "Plans",
      "Settings",
      "Currencies",
    ]);
    expect(workbook.getWorksheet("Totals")!.views[0]).toMatchObject({
      state: "frozen",
      xSplit: 2,
      ySplit: 5,
      showGridLines: false,
    });
    expect(workbook.getWorksheet("Totals")!.getCell("C8").value).toBe(12000);
    expect(workbook.getWorksheet("Totals")!.getCell("C8").numFmt).toContain(
      "#,##0.00",
    );
  });

  it("supports an empty backup without inventing monthly records", async () => {
    const original = backup();
    original.entries = { budget_global: original.entries.budget_global };
    const restored = await importWorkbook(
      (await exportWorkbook(original)).buffer,
    );
    expectEqualEntries(restored.entries, original.entries);
  });

  it("rejects missing sheets, unsupported versions and renamed headers", () => {
    const missing = buildBackupWorkbook(backup());
    missing.removeWorksheet("Plans");
    expect(() => backupFromWorkbook(missing)).toThrow();
    const version = buildBackupWorkbook(backup());
    version.getWorksheet("Settings")!.getCell("B7").value = 2;
    expect(() => backupFromWorkbook(version)).toThrow("not a supported");
    const renamed = buildBackupWorkbook(backup());
    renamed.getWorksheet("Totals")!.getCell("C5").value = "Housing";
    expect(() => backupFromWorkbook(renamed)).toThrow(
      "unchanged column headers",
    );
  });

  it.each([-1, "100", { formula: "100+1", result: 101 }])(
    "rejects invalid or formula amounts instead of guessing: %s",
    (value) => {
      const workbook = buildBackupWorkbook(backup());
      workbook.getWorksheet("Totals")!.getCell("C8").value = value;
      expect(() => backupFromWorkbook(workbook)).toThrow();
    },
  );

  it("rejects duplicate months, invalid month labels and unsupported currencies", () => {
    const duplicate = buildBackupWorkbook(backup());
    duplicate.getWorksheet("Totals")!.getCell("A8").value = "2026-09";
    expect(() => backupFromWorkbook(duplicate)).toThrow("only once");
    const month = buildBackupWorkbook(backup());
    month.getWorksheet("Plans")!.getCell("A6").value = "2026-13";
    expect(() => backupFromWorkbook(month)).toThrow();
    const currency = buildBackupWorkbook(backup());
    currency.getWorksheet("Currencies")!.getCell("B6").value = "GBP";
    expect(() => backupFromWorkbook(currency)).toThrow();
  });

  it("rejects arbitrary workbooks and unreadable files", async () => {
    expect(() => backupFromWorkbook(new ExcelJS.Workbook())).toThrow();
    await expect(
      importWorkbook(new TextEncoder().encode("not excel").buffer),
    ).rejects.toThrow("Could not read");
  });
});
