import { CATEGORIES, prevMonth } from "./budget";
import type { Currency } from "./storage";

export interface TrendRecord {
  spending: Record<string, number>;
  currency?: Currency;
}

export interface TrendPoint {
  month: string;
  total: number | null;
  reason?: "missing" | "currency";
  partial: boolean;
}

export function expenseTotal(spending: Record<string, number>): number | null {
  const expenses = CATEGORIES.filter((category) => category.key !== "savings")
    .map((category) => spending[category.key])
    .filter(
      (value) =>
        typeof value === "number" && Number.isFinite(value) && value >= 0,
    );
  if (!expenses.length) return null;
  const total = expenses.reduce((sum, value) => sum + value, 0);
  return Number.isFinite(total) ? total : null;
}

export function buildMonthlyTrend(
  endMonth: string,
  currency: Currency,
  currentMonth: string,
  records: Record<string, TrendRecord>,
): TrendPoint[] {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(endMonth)) return [];
  const months = [endMonth];
  for (let index = 1; index < 6; index++) months.unshift(prevMonth(months[0]));
  return months.map((month) => {
    const record = records[month];
    const total = record ? expenseTotal(record.spending) : null;
    if (total === null)
      return {
        month,
        total: null,
        reason: "missing",
        partial: month === currentMonth,
      };
    if (record.currency !== currency)
      return {
        month,
        total: null,
        reason: "currency",
        partial: month === currentMonth,
      };
    return { month, total, partial: month === currentMonth };
  });
}
