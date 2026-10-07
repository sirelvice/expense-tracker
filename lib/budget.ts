export type CategoryKey =
  | "rent"
  | "food"
  | "savings"
  | "transport"
  | "family"
  | "health"
  | "misc";

export interface Category {
  key: CategoryKey;
  name: string;
  color: string;
  defaultPct: number;
}

export interface CategoryResult extends Category {
  percentage: number;
  allocated: number;
  spent: number;
  remaining: number;
  percentUsed: number;
  isOver: boolean;
  isGoalReached: boolean;
}

export const CATEGORIES: Category[] = [
  {
    key: "rent",
    name: "Rent",
    color: "#10b981",
    defaultPct: 30,
  },
  {
    key: "food",
    name: "Food",
    color: "#f59e0b",
    defaultPct: 20,
  },
  {
    key: "savings",
    name: "Savings",
    color: "#06b6d4",
    defaultPct: 15,
  },
  {
    key: "transport",
    name: "Transport",
    color: "#84cc16",
    defaultPct: 10,
  },
  {
    key: "family",
    name: "Family",
    color: "#ec4899",
    defaultPct: 10,
  },
  {
    key: "health",
    name: "Health",
    color: "#ef4444",
    defaultPct: 8,
  },
  {
    key: "misc",
    name: "Miscellaneous",
    color: "#8b5cf6",
    defaultPct: 7,
  },
];

export const DEFAULT_ALLOCATIONS: Record<
  CategoryKey,
  number
> = Object.fromEntries(
  CATEGORIES.map((category) => [
    category.key,
    category.defaultPct,
  ])
) as Record<CategoryKey, number>;

function safeNumber(value: number): number {
  return Number.isFinite(value) && value >= 0
    ? value
    : 0;
}

export function calcCategories(
  income: number,
  allocations: Record<string, number>,
  spending: Record<string, number>,
  plannedAmounts: Record<string, number> = {}
): CategoryResult[] {
  const safeIncome = safeNumber(income);

  return CATEGORIES.map((category) => {
    const allocation =
      allocations[category.key];

    const percentage =
      Number.isFinite(allocation) &&
      allocation >= 0
        ? allocation
        : category.defaultPct;

    const planned = plannedAmounts[category.key];
    const allocated = Number.isFinite(planned) && planned >= 0
      ? planned
      : (safeIncome * percentage) / 100;

    const spent = safeNumber(
      spending[category.key] ?? 0
    );

    const remaining =
      allocated - spent;

    const percentUsed =
      allocated > 0
        ? (spent / allocated) * 100
        : 0;

    return {
      ...category,
      percentage,
      allocated,
      spent,
      remaining,
      percentUsed,
      isOver: category.key !== "savings" && remaining < 0,
      isGoalReached: category.key === "savings" && allocated > 0 && spent >= allocated,
    };
  });
}

export function calcTotals(
  categories: CategoryResult[],
  income?: number
) {
  const totalAllocated =
    categories.reduce(
      (sum, category) =>
        sum + category.allocated,
      0
    );

  const totalSpent =
    categories.reduce(
      (sum, category) =>
        sum + (category.key === "savings" ? 0 : category.spent),
      0
    );

  const totalSaved = categories.reduce(
    (sum, category) => sum + (category.key === "savings" ? category.spent : 0),
    0
  );
  const totalCommitted = totalSpent + totalSaved;

  const totalRemaining =
    (income === undefined ? totalAllocated : safeNumber(income)) - totalCommitted;

  return {
    totalAllocated,
    totalSpent,
    totalSaved,
    totalCommitted,
    totalRemaining,
  };
}

export function monthLabel(
  month: string
): string {
  const [year, monthNumber] =
    month.split("-").map(Number);

  if (
    !Number.isInteger(year) ||
    !Number.isInteger(monthNumber) ||
    monthNumber < 1 ||
    monthNumber > 12
  ) {
    return "Invalid month";
  }

  return new Date(
    year,
    monthNumber - 1
  ).toLocaleString("default", {
    month: "long",
    year: "numeric",
  });
}

export function currentMonth(): string {
  const date = new Date();

  return `${date.getFullYear()}-${String(
    date.getMonth() + 1
  ).padStart(2, "0")}`;
}

export function prevMonth(
  month: string
): string {
  const [year, monthNumber] =
    month.split("-").map(Number);

  const date = new Date(
    year,
    monthNumber - 2
  );

  return `${date.getFullYear()}-${String(
    date.getMonth() + 1
  ).padStart(2, "0")}`;
}

export function nextMonth(
  month: string
): string {
  const [year, monthNumber] =
    month.split("-").map(Number);

  const date = new Date(
    year,
    monthNumber
  );

  return `${date.getFullYear()}-${String(
    date.getMonth() + 1
  ).padStart(2, "0")}`;
}
