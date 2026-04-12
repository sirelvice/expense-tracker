// Types
export interface Category {
  key: string;
  name: string;
  icon: string;
  color: string;
  defaultPct: number;
}

export interface BudgetState {
  income: number;
  allocations: Record<string, number>;
  spending: Record<string, number>;
}

export interface CategoryResult extends Category {
  percentage: number;
  allocated: number;
  spent: number;
  remaining: number;
  percentUsed: number;
  isOver: boolean;
}

// Categories
export const CATEGORIES: Category[] = [
  { key: "rent",      name: "Rent",      icon: "🏠", color: "#10b981", defaultPct: 30 },
  { key: "food",      name: "Food",      icon: "🍽️", color: "#f59e0b", defaultPct: 20 },
  { key: "savings",   name: "Savings",   icon: "🐷", color: "#06b6d4", defaultPct: 15 },
  { key: "transport", name: "Transport", icon: "🚌", color: "#84cc16", defaultPct: 10 },
  { key: "family",    name: "Family",    icon: "👶", color: "#ec4899", defaultPct: 10 },
  { key: "health",    name: "Health",    icon: "🩺", color: "#ef4444", defaultPct: 8  },
  { key: "misc",      name: "Misc",      icon: "📦", color: "#8b5cf6", defaultPct: 7  },
];

export const DEFAULT_ALLOCATIONS = Object.fromEntries(
  CATEGORIES.map((c) => [c.key, c.defaultPct])
);

// Calculations
export function calcCategories(
  income: number,
  allocations: Record<string, number>,
  spending: Record<string, number>
): CategoryResult[] {
  return CATEGORIES.map((cat) => {
    const percentage = allocations[cat.key] ?? cat.defaultPct;
    const allocated = (income * percentage) / 100;
    const spent = spending[cat.key] ?? 0;
    const remaining = allocated - spent;
    const percentUsed = allocated > 0 ? Math.min((spent / allocated) * 100, 100) : 0;
    return { ...cat, percentage, allocated, spent, remaining, percentUsed, isOver: remaining < 0 };
  });
}

export function calcTotals(categories: CategoryResult[]) {
  const totalAllocated = categories.reduce((s, c) => s + c.allocated, 0);
  const totalSpent     = categories.reduce((s, c) => s + c.spent, 0);
  const totalRemaining = totalAllocated - totalSpent;
  return { totalAllocated, totalSpent, totalRemaining };
}

// Storage keys
const GLOBAL_KEY = "budget_global";   // income + allocations (shared across months)
const monthKey   = (m: string) => `budget_spending_${m}`; // per-month spending

interface GlobalState {
  income: number;
  allocations: Record<string, number>;
  currency: string;
}

export function loadGlobal(): GlobalState {
  if (typeof window === "undefined")
    return { income: 0, allocations: DEFAULT_ALLOCATIONS, currency: "KES" };
  const raw = localStorage.getItem(GLOBAL_KEY);
  return raw
    ? JSON.parse(raw)
    : { income: 0, allocations: DEFAULT_ALLOCATIONS, currency: "KES" };
}

export function saveGlobal(g: GlobalState) {
  localStorage.setItem(GLOBAL_KEY, JSON.stringify(g));
}

export function loadSpending(month: string): Record<string, number> {
  if (typeof window === "undefined") return {};
  const raw = localStorage.getItem(monthKey(month));
  return raw ? JSON.parse(raw) : {};
}

export function saveSpending(month: string, spending: Record<string, number>) {
  localStorage.setItem(monthKey(month), JSON.stringify(spending));
}

export function clearMonth(month: string) {
  localStorage.removeItem(monthKey(month));
}

// Helpers
export function monthLabel(month: string): string {
  const [y, m] = month.split("-").map(Number);
  return new Date(y, m - 1).toLocaleString("default", { month: "long", year: "numeric" });
}

export function currentMonth(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

export function prevMonth(month: string): string {
  const [y, m] = month.split("-").map(Number);
  const d = new Date(y, m - 2);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

export function nextMonth(month: string): string {
  const [y, m] = month.split("-").map(Number);
  const d = new Date(y, m);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}