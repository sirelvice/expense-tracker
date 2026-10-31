import { DEFAULT_ALLOCATIONS } from "./budget";

export const MAX_BACKUP_BYTES = 2 * 1024 * 1024;
export interface BudgetBackup {
  format: "spendwise-backup";
  version: 1;
  exportedAt: string;
  entries: Record<string, string>;
}

const categoryKeys = Object.keys(DEFAULT_ALLOCATIONS);
const currencies = ["KES", "USD", "EUR", "AUD"];
const monthlyKey =
  /^budget_(spending|plan|currency)_((?:20\d{2}|2100)-(?:0[1-9]|1[0-2]))$/;
const ownedKey = (key: string) =>
  key === "budget_global" || monthlyKey.test(key);
const object = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);
const amount = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value) && value >= 0;

function validateAmounts(value: unknown, percentages = false): boolean {
  return (
    object(value) &&
    Object.entries(value).every(
      ([key, value]) =>
        categoryKeys.includes(key) &&
        amount(value) &&
        (!percentages || value <= 100),
    )
  );
}

function validEntry(key: string, raw: unknown): raw is string {
  if (!ownedKey(key) || typeof raw !== "string") return false;
  if (key.startsWith("budget_currency_")) return currencies.includes(raw);
  try {
    const value: unknown = JSON.parse(raw);
    if (key === "budget_global") {
      return (
        object(value) &&
        amount(value.income) &&
        typeof value.currency === "string" &&
        currencies.includes(value.currency) &&
        validateAmounts(value.allocations, true) &&
        categoryKeys.every((key) =>
          Object.hasOwn(value.allocations as object, key),
        )
      );
    }
    return validateAmounts(value);
  } catch {
    return false;
  }
}

export function parseBackup(text: string): BudgetBackup {
  if (new Blob([text]).size > MAX_BACKUP_BYTES)
    throw new Error("This backup is too large.");
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    throw new Error("Choose a valid Spendwise backup file.");
  }
  if (
    !object(value) ||
    value.format !== "spendwise-backup" ||
    value.version !== 1 ||
    typeof value.exportedAt !== "string" ||
    !Number.isFinite(Date.parse(value.exportedAt)) ||
    !object(value.entries) ||
    !Object.hasOwn(value.entries, "budget_global") ||
    !Object.entries(value.entries).every(([key, raw]) => validEntry(key, raw))
  ) {
    throw new Error(
      "This file is not a supported Spendwise backup. Your budgets have not changed.",
    );
  }
  return {
    format: "spendwise-backup",
    version: 1,
    exportedAt: value.exportedAt,
    entries: { ...value.entries } as Record<string, string>,
  };
}

function snapshot(storage: Storage): Record<string, string> {
  const entries: Record<string, string> = {};
  for (let index = 0; index < storage.length; index++) {
    const key = storage.key(index);
    if (key && ownedKey(key)) {
      const value = storage.getItem(key);
      if (value !== null) entries[key] = value;
    }
  }
  return entries;
}

export function createBackup(storage: Storage): BudgetBackup {
  const entries = snapshot(storage);
  entries.budget_global ??= JSON.stringify({
    income: 0,
    currency: "KES",
    allocations: DEFAULT_ALLOCATIONS,
  });
  // Validate rather than silently discard an unreadable saved month.
  return parseBackup(
    JSON.stringify({
      format: "spendwise-backup",
      version: 1,
      exportedAt: new Date().toISOString(),
      entries,
    }),
  );
}

export function backupMonthCount(backup: BudgetBackup): number {
  return new Set(
    Object.keys(backup.entries).flatMap((key) => {
      const match = monthlyKey.exec(key);
      return match ? [match[2]] : [];
    }),
  ).size;
}

export function restoreBackup(storage: Storage, backup: BudgetBackup): void {
  const validated = parseBackup(JSON.stringify(backup));
  const previous = snapshot(storage);
  try {
    for (const [key, value] of Object.entries(validated.entries))
      storage.setItem(key, value);
    for (const key of Object.keys(previous)) {
      if (!Object.hasOwn(validated.entries, key)) storage.removeItem(key);
    }
  } catch {
    try {
      for (const [key, value] of Object.entries(previous))
        storage.setItem(key, value);
      for (const key of Object.keys(validated.entries)) {
        if (!Object.hasOwn(previous, key)) storage.removeItem(key);
      }
    } catch {
      throw new Error(
        "Restore failed and your previous budgets could not be fully recovered. Keep both backup files and free up browser storage before trying again.",
      );
    }
    throw new Error(
      "Restore failed. Your previous budgets were kept. Check that browser storage is available.",
    );
  }
}
