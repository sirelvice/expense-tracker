import ExcelJS from "exceljs";
import { CATEGORIES } from "./budget";
import { MAX_BACKUP_BYTES, parseBackup, type BudgetBackup } from "./backup";

const GREEN = "FF059669";
const INK = "FF1F2937";
const MUTED = "FF6B7280";
const MONEY = "#,##0.00;[Red](#,##0.00);0.00";
const FORMAT = "spendwise-workbook";
const CATEGORY_HEADERS = CATEGORIES.map((category) => category.name);
const MAX_ROWS = 1300;

function sheet(
  workbook: ExcelJS.Workbook,
  name: string,
  subtitle: string,
  note: string,
  widths: number[],
): ExcelJS.Worksheet {
  const result = workbook.addWorksheet(name, {
    properties: { tabColor: { argb: GREEN } },
    views: [
      {
        state: "frozen",
        ySplit: 5,
        xSplit: name === "Totals" || name === "Plans" ? 2 : 0,
        showGridLines: false,
      },
    ],
    pageSetup: {
      orientation: "landscape",
      paperSize: 9,
      fitToPage: true,
      fitToWidth: 1,
      fitToHeight: 0,
      printTitlesRow: "1:5",
    },
  });
  widths.forEach((width, index) => {
    result.getColumn(index + 1).width = width;
  });
  result.mergeCells(1, 1, 1, widths.length);
  result.getCell("A1").value = "Spendwise";
  result.getCell("A1").font = {
    name: "Calibri",
    size: 24,
    bold: true,
    color: { argb: INK },
  };
  result.getCell("A1").alignment = { vertical: "middle" };
  result.getRow(1).height = 42;
  result.mergeCells(2, 1, 2, widths.length);
  result.getCell("A2").value = subtitle;
  result.getCell("A2").font = {
    name: "Calibri",
    size: 12,
    bold: true,
    color: { argb: GREEN },
  };
  result.getRow(2).height = 24;
  result.mergeCells(3, 1, 3, widths.length);
  result.getCell("A3").value = note;
  result.getCell("A3").font = {
    name: "Calibri",
    size: 10,
    color: { argb: MUTED },
  };
  result.getCell("A3").alignment = { wrapText: true, vertical: "middle" };
  result.getRow(3).height = 36;
  return result;
}

function header(worksheet: ExcelJS.Worksheet, labels: string[]) {
  const row = worksheet.getRow(5);
  row.values = labels;
  row.height = 28;
  row.eachCell((cell) => {
    cell.font = {
      name: "Calibri",
      size: 11,
      bold: true,
      color: { argb: "FFFFFFFF" },
    };
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: INK } };
    cell.alignment = { vertical: "middle", wrapText: true };
  });
}

function body(worksheet: ExcelJS.Worksheet, columns: number) {
  for (let row = 6; row <= worksheet.rowCount; row++) {
    worksheet.getRow(row).height = 26;
    for (let col = 1; col <= columns; col++) {
      const cell = worksheet.getCell(row, col);
      cell.font = { name: "Calibri", size: 11, color: { argb: INK } };
      cell.alignment = { vertical: "middle", indent: 1 };
      cell.fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: row % 2 === 0 ? "FFF3F7F5" : "FFFFFFFF" },
      };
      cell.border = { bottom: { style: "hair", color: { argb: "FFE5E7EB" } } };
      if (typeof cell.value === "number") {
        cell.numFmt = MONEY;
        cell.alignment.horizontal = "right";
      }
    }
  }
  if (worksheet.rowCount >= 6)
    worksheet.autoFilter = {
      from: { row: 5, column: 1 },
      to: { row: worksheet.rowCount, column: columns },
    };
}

// The visible input sheets own the restore data. No hidden JSON snapshot is used.
export function buildBackupWorkbook(backup: BudgetBackup): ExcelJS.Workbook {
  backup = parseBackup(JSON.stringify(backup));
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "Spendwise";
  workbook.title = "Spendwise budget backup";
  workbook.subject = "Monthly spending, savings and plans";
  workbook.created = new Date(backup.exportedAt);
  const totals = sheet(
    workbook,
    "Totals",
    "Monthly spending and savings",
    "Savings are separate from expenses. Blank means no recorded amount; zero means a recorded zero. Currency labels come from the Currencies sheet.",
    [16, 16, ...CATEGORIES.map(() => 18), 20],
  );
  header(totals, ["Month", "Currency", ...CATEGORY_HEADERS, "Expenses"]);
  const plans = sheet(
    workbook,
    "Plans",
    "Monthly budget plans",
    "Blank amounts use Spendwise's suggested allocation. Zero is an explicit zero limit. The savings amount is a target. Currency labels come from Currencies.",
    [16, 16, ...CATEGORIES.map(() => 18)],
  );
  header(plans, ["Month", "Currency", ...CATEGORY_HEADERS]);
  const settings = sheet(
    workbook,
    "Settings",
    "Income and settings",
    "Income is the current app setting, not historical income for each month. Keep the backup format and version unchanged. Restore replaces your browser's budgets.",
    [32, 38, 38],
  );
  header(settings, ["Setting", "Value", "Meaning"]);
  const global = JSON.parse(backup.entries.budget_global);
  [
    ["Backup format", FORMAT, "Spendwise Excel backup"],
    ["Version", 1, "File format version"],
    ["Exported at", backup.exportedAt, "UTC timestamp"],
    ["Income", global.income, "Current monthly income"],
    ["Currency", global.currency, "Current default currency"],
    ...CATEGORIES.map((category) => [
      category.name,
      global.allocations[category.key],
      `${category.name} allocation (%)`,
    ]),
  ].forEach((values) => settings.addRow(values));
  body(settings, 3);
  settings.getCell("B7").numFmt = "0";
  for (let row = 11; row <= 17; row++)
    settings.getCell(row, 2).numFmt = '0.0"%"';
  settings.autoFilter = undefined;
  const currencies = sheet(
    workbook,
    "Currencies",
    "Confirmed monthly currencies",
    "Only confirmed currency labels are listed. Older unlabelled months stay unlabelled. No currency conversion is performed.",
    [22, 26],
  );
  header(currencies, ["Month", "Currency"]);
  const currencyRows = new Map<string, number>();
  const keys = Object.keys(backup.entries).sort();
  for (const key of keys.filter((key) => key.startsWith("budget_currency_"))) {
    const month = key.slice("budget_currency_".length);
    const row = currencies.addRow([month, backup.entries[key]]);
    currencyRows.set(month, row.number);
  }
  body(currencies, 2);
  for (const [worksheet, prefix] of [
    [totals, "budget_spending_"],
    [plans, "budget_plan_"],
  ] as const) {
    for (const key of keys.filter((key) => key.startsWith(prefix))) {
      const month = key.slice(prefix.length);
      const amounts: Record<string, number> = JSON.parse(backup.entries[key]);
      const currencyRow = currencyRows.get(month);
      const currency = currencyRow
        ? {
            formula: `IFERROR(VLOOKUP(A${worksheet.rowCount + 1},'Currencies'!$A$6:$B$${currencies.rowCount},2,FALSE),"Not set")`,
            result: backup.entries[`budget_currency_${month}`],
          }
        : "Not set";
      const row = worksheet.addRow([
        month,
        currency,
        ...CATEGORIES.map((category) => amounts[category.key] ?? null),
      ]);
      if (worksheet === totals) {
        const columns = CATEGORIES.flatMap((category, index) =>
          category.key === "savings"
            ? []
            : [`${String.fromCharCode(67 + index)}${row.number}`],
        );
        const total = CATEGORIES.reduce(
          (sum, category) =>
            sum +
            (category.key === "savings" ? 0 : (amounts[category.key] ?? 0)),
          0,
        );
        row.getCell(10).value = {
          formula: `SUM(${columns.join(",")})`,
          result: total,
        };
        row.getCell(10).numFmt = MONEY;
      }
    }
    body(worksheet, worksheet === totals ? 10 : 9);
    for (let row = 6; row <= worksheet.rowCount; row++) {
      worksheet.getCell(row, 2).font = {
        name: "Calibri",
        size: 11,
        color: { argb: MUTED },
      };
      if (worksheet === totals)
        worksheet.getCell(row, 10).font = {
          name: "Calibri",
          size: 11,
          bold: true,
          color: { argb: GREEN },
        };
    }
  }
  return workbook;
}

export async function exportWorkbook(
  backup: BudgetBackup,
): Promise<Uint8Array<ArrayBuffer>> {
  return new Uint8Array(await buildBackupWorkbook(backup).xlsx.writeBuffer());
}

function plain(
  worksheet: ExcelJS.Worksheet,
  row: number,
  column: number,
): string | number | null {
  const value = worksheet.getCell(row, column).value;
  if (value === null || value === undefined) return null;
  if (typeof value === "string" || typeof value === "number") return value;
  throw new Error(
    "Backup values must be plain text or numbers. Formulas are not supported in editable backup cells.",
  );
}

function requiredSheet(
  workbook: ExcelJS.Workbook,
  name: string,
  labels: string[],
): ExcelJS.Worksheet {
  const worksheet = workbook.getWorksheet(name);
  if (
    !worksheet ||
    worksheet.rowCount > MAX_ROWS ||
    worksheet.columnCount > 12 ||
    labels.some((label, index) => plain(worksheet, 5, index + 1) !== label)
  ) {
    throw new Error(
      "Choose an original Spendwise Excel backup with all four sheets and unchanged column headers.",
    );
  }
  return worksheet;
}

export function backupFromWorkbook(workbook: ExcelJS.Workbook): BudgetBackup {
  const settings = requiredSheet(workbook, "Settings", [
    "Setting",
    "Value",
    "Meaning",
  ]);
  const totals = requiredSheet(workbook, "Totals", [
    "Month",
    "Currency",
    ...CATEGORY_HEADERS,
    "Expenses",
  ]);
  const plans = requiredSheet(workbook, "Plans", [
    "Month",
    "Currency",
    ...CATEGORY_HEADERS,
  ]);
  const currencies = requiredSheet(workbook, "Currencies", [
    "Month",
    "Currency",
  ]);
  if (plain(settings, 6, 2) !== FORMAT || plain(settings, 7, 2) !== 1)
    throw new Error("This is not a supported Spendwise Excel backup.");
  const allocations: Record<string, number | string | null> = {};
  for (let row = 11; row <= 17; row++) {
    const name = plain(settings, row, 1);
    const category = CATEGORIES.find((category) => category.name === name);
    if (!category || Object.hasOwn(allocations, category.key))
      throw new Error("The allocation settings are incomplete or duplicated.");
    allocations[category.key] = plain(settings, row, 2);
  }
  const entries: Record<string, string> = {
    budget_global: JSON.stringify({
      income: plain(settings, 9, 2),
      currency: plain(settings, 10, 2),
      allocations,
    }),
  };
  for (const [worksheet, prefix] of [
    [totals, "budget_spending_"],
    [plans, "budget_plan_"],
  ] as const) {
    for (let row = 6; row <= worksheet.rowCount; row++) {
      const month = plain(worksheet, row, 1);
      const values = CATEGORIES.map((_, index) =>
        plain(worksheet, row, index + 3),
      );
      if (month === null && values.every((value) => value === null)) continue;
      if (
        typeof month !== "string" ||
        Object.hasOwn(entries, `${prefix}${month}`)
      )
        throw new Error(
          "Each month must appear only once per sheet, using YYYY-MM.",
        );
      const amounts = Object.fromEntries(
        CATEGORIES.flatMap((category, index) =>
          values[index] === null ? [] : [[category.key, values[index]]],
        ),
      );
      entries[`${prefix}${month}`] = JSON.stringify(amounts);
    }
  }
  for (let row = 6; row <= currencies.rowCount; row++) {
    const month = plain(currencies, row, 1);
    const currency = plain(currencies, row, 2);
    if (month === null && currency === null) continue;
    if (
      typeof month !== "string" ||
      typeof currency !== "string" ||
      Object.hasOwn(entries, `budget_currency_${month}`)
    )
      throw new Error(
        "Each confirmed currency needs a unique month and a currency code.",
      );
    entries[`budget_currency_${month}`] = currency;
  }
  return parseBackup(
    JSON.stringify({
      format: "spendwise-backup",
      version: 1,
      exportedAt: plain(settings, 8, 2),
      entries,
    }),
  );
}

export async function importWorkbook(data: ArrayBuffer): Promise<BudgetBackup> {
  if (data.byteLength > MAX_BACKUP_BYTES)
    throw new Error("Choose a backup smaller than 2 MB.");
  const workbook = new ExcelJS.Workbook();
  try {
    await workbook.xlsx.load(data);
  } catch {
    throw new Error(
      "Could not read this Excel file. Choose a Spendwise .xlsx backup.",
    );
  }
  return backupFromWorkbook(workbook);
}
