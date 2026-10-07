import {
  DEFAULT_ALLOCATIONS,
  type CategoryKey,
} from "./budget";

export type Currency =
  | "KES"
  | "USD"
  | "EUR"
  | "AUD";

export interface GlobalState {
  income: number;
  allocations: Record<CategoryKey, number>;
  currency: Currency;
}

const GLOBAL_KEY = "budget_global";

const monthKey = (month: string) =>
  `budget_spending_${month}`;

const planKey = (month: string) => `budget_plan_${month}`;
const currencyKey = (month: string) => `budget_currency_${month}`;

const DEFAULT_GLOBAL_STATE: GlobalState = {
  income: 0,
  allocations: DEFAULT_ALLOCATIONS,
  currency: "KES",
};

function isBrowser(): boolean {
  return typeof window !== "undefined";
}

function safeAmount(value: unknown): number {
  if (typeof value !== "number") {
    return 0;
  }

  if (!Number.isFinite(value) || value < 0) {
    return 0;
  }

  return value;
}

function isCurrency(
  value: unknown
): value is Currency {
  return (
    value === "KES" ||
    value === "USD" ||
    value === "EUR" ||
    value === "AUD"
  );
}

function isValidMonth(month: string): boolean {
  if (!/^\d{4}-\d{2}$/.test(month)) {
    return false;
  }

  const [year, monthNumber] =
    month.split("-").map(Number);

  return (
    year >= 2000 &&
    year <= 2100 &&
    monthNumber >= 1 &&
    monthNumber <= 12
  );
}

function createDefaultGlobalState(): GlobalState {
  return {
    income: DEFAULT_GLOBAL_STATE.income,
    allocations: {
      ...DEFAULT_GLOBAL_STATE.allocations,
    },
    currency: DEFAULT_GLOBAL_STATE.currency,
  };
}

function sanitizeAllocations(
  value: unknown
): Record<CategoryKey, number> {
  const result = {
    ...DEFAULT_ALLOCATIONS,
  };

  if (
    typeof value !== "object" ||
    value === null ||
    Array.isArray(value)
  ) {
    return result;
  }

  const source =
    value as Record<string, unknown>;

  for (const category of Object.keys(
    result
  ) as CategoryKey[]) {
    const percentage =
      source[category];

    if (
      typeof percentage === "number" &&
      Number.isFinite(percentage) &&
      percentage >= 0 &&
      percentage <= 100
    ) {
      result[category] = percentage;
    }
  }

  return result;
}

function sanitizeSpending(
  value: unknown
): Record<string, number> {
  if (
    typeof value !== "object" ||
    value === null ||
    Array.isArray(value)
  ) {
    return {};
  }

  const source =
    value as Record<string, unknown>;

  const spending: Record<
    string,
    number
  > = {};

  for (const [key, amount] of Object.entries(
    source
  )) {
    spending[key] = safeAmount(amount);
  }

  return spending;
}

export function loadGlobal(): GlobalState {
  if (!isBrowser()) {
    return createDefaultGlobalState();
  }

  try {
    const raw =
      localStorage.getItem(
        GLOBAL_KEY
      );

    if (!raw) {
      return createDefaultGlobalState();
    }

    const parsed: unknown =
      JSON.parse(raw);

    if (
      typeof parsed !== "object" ||
      parsed === null ||
      Array.isArray(parsed)
    ) {
      return createDefaultGlobalState();
    }

    const data =
      parsed as Record<
        string,
        unknown
      >;

    return {
      income: safeAmount(
        data.income
      ),
      allocations:
        sanitizeAllocations(
          data.allocations
        ),
      currency: isCurrency(
        data.currency
      )
        ? data.currency
        : "KES",
    };
  } catch {
    return createDefaultGlobalState();
  }
}

export function saveGlobal(
  state: GlobalState
): void {
  if (!isBrowser()) {
    return;
  }

  try {
    localStorage.setItem(
      GLOBAL_KEY,
      JSON.stringify({
        income: safeAmount(
          state.income
        ),
        allocations:
          sanitizeAllocations(
            state.allocations
          ),
        currency: isCurrency(
          state.currency
        )
          ? state.currency
          : "KES",
      })
    );
  } catch {
    // Ignore storage failures.
  }
}

export function loadSpending(
  month: string
): Record<string, number> {
  if (
    !isBrowser() ||
    !isValidMonth(month)
  ) {
    return {};
  }

  try {
    const raw =
      localStorage.getItem(
        monthKey(month)
      );

    if (!raw) {
      return {};
    }

    return sanitizeSpending(
      JSON.parse(raw)
    );
  } catch {
    return {};
  }
}

export function saveSpending(
  month: string,
  spending: Record<string, number>
): void {
  if (
    !isBrowser() ||
    !isValidMonth(month)
  ) {
    return;
  }

  try {
    localStorage.setItem(
      monthKey(month),
      JSON.stringify(
        sanitizeSpending(spending)
      )
    );
  } catch {
    // Ignore storage failures.
  }
}

export function clearMonth(
  month: string
): void {
  if (
    !isBrowser() ||
    !isValidMonth(month)
  ) {
    return;
  }

  try {
    localStorage.removeItem(
      monthKey(month)
    );
  } catch {
    // Ignore storage failures.
  }
}

function sanitizePlan(value: unknown): Record<string, number> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return {};
  const source = value as Record<string, unknown>;
  const plan: Record<string, number> = {};
  for (const key of Object.keys(DEFAULT_ALLOCATIONS)) {
    const amount = source[key];
    if (typeof amount === "number" && Number.isFinite(amount) && amount >= 0) {
      plan[key] = amount;
    }
  }
  return plan;
}

export function loadBudgetPlan(month: string): Record<string, number> {
  if (!isBrowser() || !isValidMonth(month)) return {};
  try {
    const raw = localStorage.getItem(planKey(month));
    return raw ? sanitizePlan(JSON.parse(raw)) : {};
  } catch {
    return {};
  }
}

export function saveBudgetPlan(month: string, plan: Record<string, number>): void {
  if (!isBrowser() || !isValidMonth(month)) return;
  try {
    localStorage.setItem(planKey(month), JSON.stringify(sanitizePlan(plan)));
  } catch {
    // Ignore storage failures, consistent with existing spending storage.
  }
}

export function loadMonthCurrency(month: string): Currency | undefined {
  if (!isBrowser() || !isValidMonth(month)) return undefined;
  try {
    const value = localStorage.getItem(currencyKey(month));
    return isCurrency(value) ? value : undefined;
  } catch {
    return undefined;
  }
}

export function saveMonthCurrency(month: string, currency: Currency): void {
  if (!isBrowser() || !isValidMonth(month) || !isCurrency(currency)) return;
  try {
    localStorage.setItem(currencyKey(month), currency);
  } catch {
    // Ignore storage failures.
  }
}
