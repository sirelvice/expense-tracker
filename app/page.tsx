"use client";

import { useEffect, useState, useSyncExternalStore } from "react";

import {
  calcCategories,
  calcTotals,
  monthLabel,
  currentMonth,
  prevMonth,
  nextMonth,
} from "../lib/budget";

import {
  loadGlobal,
  saveGlobal,
  loadSpending,
  saveSpending,
  clearMonth,
  loadBudgetPlan,
  saveBudgetPlan,
  loadMonthCurrency,
  saveMonthCurrency,
  type Currency,
} from "../lib/storage";

import {
  Home as HomeIcon,
  ShoppingCart as ShoppingCartIcon,
  Wallet as WalletIcon,
  Car as CarIcon,
  Users as UsersIcon,
  HeartPulse as HeartPulseIcon,
  Package as PackageIcon,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

import type { LucideIcon } from "lucide-react";

import { PieChart, Pie, Cell } from "recharts";

import ParticlesBg from "../src/components/ParticlesBg";
import BudgetPlanEditor from "../src/components/BudgetPlanEditor";
import MonthlyTrendCard from "../src/components/MonthlyTrendCard";
import BudgetBackupControls from "../src/components/BudgetBackupControls";
import ThemeToggle from "../src/components/ThemeToggle";
import OfflineSupport from "../src/components/OfflineSupport";

const icons: Record<string, LucideIcon> = {
  rent: HomeIcon,
  food: ShoppingCartIcon,
  savings: WalletIcon,
  transport: CarIcon,
  family: UsersIcon,
  health: HeartPulseIcon,
  misc: PackageIcon,
};

const CHART_COLORS = [
  "#10b981",
  "#3b82f6",
  "#f59e0b",
  "#ef4444",
  "#8b5cf6",
  "#14b8a6",
  "#f97316",
];

const currencyOptions: {
  code: Currency;
  label: string;
  example: string;
}[] = [
  {
    code: "KES",
    label: "🇰🇪 KES",
    example: "25,000",
  },
  {
    code: "USD",
    label: "🇺🇸 USD",
    example: "3,000",
  },
  {
    code: "EUR",
    label: "🇪🇺 EUR",
    example: "2,500",
  },
  {
    code: "AUD",
    label: "🇦🇺 AUD",
    example: "4,000",
  },
];

const subscribeToHydration = () => () => {};
const browserSnapshot = () => true;
const serverSnapshot = () => false;

export default function Home() {
  const [restoreVersion, setRestoreVersion] = useState(0);
  const hydrated = useSyncExternalStore(
    subscribeToHydration,
    browserSnapshot,
    serverSnapshot,
  );

  if (!hydrated) {
    return (
      <main className="relative isolate min-h-screen bg-gradient-to-br from-gray-50 dark:from-gray-950 to-gray-200 dark:to-gray-800 flex justify-center items-start px-3 py-6 sm:px-6">
        <div className="w-full max-w-5xl bg-white/70 dark:bg-gray-900/70 p-4 sm:p-5 rounded-2xl shadow-lg text-center">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100 tracking-tight">
            Spendwise
          </h1>
          <p
            role="status"
            className="text-sm text-gray-600 dark:text-gray-300 mt-1"
          >
            Loading your budget...
          </p>
        </div>
      </main>
    );
  }

  return (
    <BudgetDashboard
      key={restoreVersion}
      restored={restoreVersion > 0}
      onRestored={() => setRestoreVersion((value) => value + 1)}
    />
  );
}

function BudgetDashboard({
  restored,
  onRestored,
}: {
  restored: boolean;
  onRestored: () => void;
}) {
  const [month, setMonth] = useState(currentMonth);

  const [income, setIncome] = useState(() => loadGlobal().income);

  const [allocations] = useState(() => loadGlobal().allocations);

  const [currency, setCurrency] = useState<Currency>(
    () => loadMonthCurrency(currentMonth()) ?? loadGlobal().currency,
  );

  const [spending, setSpending] = useState<Record<string, number>>(() =>
    loadSpending(currentMonth()),
  );

  const [entryCategory, setEntryCategory] = useState("food");
  const [currencyConfirmed, setCurrencyConfirmed] = useState(
    () => loadMonthCurrency(currentMonth()) !== undefined,
  );
  const [plannedAmounts, setPlannedAmounts] = useState(() =>
    loadBudgetPlan(currentMonth()),
  );
  const [entryAmount, setEntryAmount] = useState("");
  const [entryMessage, setEntryMessage] = useState("");

  // Save global settings whenever income or currency changes.
  useEffect(() => {
    saveGlobal({
      income,
      allocations,
      currency,
    });
  }, [income, currency, allocations]);

  // Save spending whenever the selected month or spending changes.
  useEffect(() => {
    saveSpending(month, spending);
    if (currencyConfirmed) saveMonthCurrency(month, currency);
  }, [month, spending, currency, currencyConfirmed]);

  useEffect(() => {
    saveBudgetPlan(month, plannedAmounts);
  }, [month, plannedAmounts]);

  const changeMonth = (nextMonthValue: string) => {
    setMonth(nextMonthValue);
    const savedCurrency = loadMonthCurrency(nextMonthValue);
    setCurrency(savedCurrency ?? currency);
    setCurrencyConfirmed(savedCurrency !== undefined);
    setPlannedAmounts(loadBudgetPlan(nextMonthValue));
    setEntryAmount("");
    setEntryMessage("");
    setSpending(loadSpending(nextMonthValue));
  };

  const isCurrentMonth = month === currentMonth();

  const categories = calcCategories(
    income,
    allocations,
    spending,
    plannedAmounts,
  );

  const { totalSpent, totalSaved, totalCommitted, totalRemaining } = calcTotals(
    categories,
    income,
  );

  const percentCommitted = income > 0 ? (totalCommitted / income) * 100 : 0;

  const chartData = categories
    .filter((category) => category.key !== "savings" && category.spent > 0)
    .map((category) => ({
      name: category.name,
      value: category.spent,
    }));

  const formatMoney = (value: number) =>
    value < 0
      ? `-${currency} ${Math.abs(value).toLocaleString()}`
      : `${currency} ${value.toLocaleString()}`;

  const exampleValue =
    currencyOptions.find((option) => option.code === currency)?.example ??
    "25,000";

  const resetMonth = () => {
    clearMonth(month);
    setSpending({});
    setEntryAmount("");
    setEntryMessage("");
  };

  return (
    <main className="relative isolate min-h-screen bg-gradient-to-br from-gray-50 dark:from-gray-950 to-gray-200 dark:to-gray-800 flex justify-center items-start px-3 py-6 sm:px-6">
      <ParticlesBg />

      <div className="w-full max-w-5xl space-y-5 bg-white/70 dark:bg-gray-900/70 backdrop-blur-md p-4 sm:p-5 rounded-2xl shadow-lg">
        {/* HEADER */}
        <div className="relative px-10 text-center">
          <ThemeToggle />
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100 tracking-tight">
            Spendwise
          </h1>

          <p className="text-sm text-gray-600 dark:text-gray-300 mt-1">
            Plan your budget. Track your spending.
          </p>
        </div>

        {restored && (
          <p
            role="status"
            className="text-sm text-emerald-700 dark:text-emerald-400 text-center"
          >
            Backup restored.
          </p>
        )}

        {/* MONTH SWITCHER */}
        <div className="bg-white dark:bg-gray-900 rounded-xl shadow p-3 flex items-center justify-between">
          <button
            onClick={() => changeMonth(prevMonth(month))}
            className="p-3 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition text-gray-500 dark:text-gray-400"
            aria-label="Previous month"
          >
            <ChevronLeft size={18} />
          </button>

          <div className="text-center">
            <p className="text-sm font-semibold text-gray-800 dark:text-gray-100">
              {monthLabel(month)}
            </p>

            {!isCurrentMonth && (
              <p className="text-xs text-gray-400 dark:text-gray-400 mt-0.5">
                past month
              </p>
            )}
          </div>

          <button
            onClick={() => changeMonth(nextMonth(month))}
            disabled={isCurrentMonth}
            className={`p-3 rounded-lg transition ${
              isCurrentMonth
                ? "text-gray-200 cursor-not-allowed"
                : "hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-500 dark:text-gray-400"
            }`}
            aria-label="Next month"
          >
            <ChevronRight size={18} />
          </button>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 sm:items-end">
          {/* CURRENCY */}
          <div className="space-y-2">
            <label
              htmlFor="currency"
              className="text-sm text-gray-600 dark:text-gray-300"
            >
              Currency
            </label>
            <select
              id="currency"
              value={currency}
              onChange={(event) => {
                setCurrency(event.target.value as Currency);
                setEntryAmount("");
                setEntryMessage("");
                setCurrencyConfirmed(true);
              }}
              className="w-full border border-gray-200 dark:border-gray-700 rounded-xl p-3 bg-white dark:bg-gray-900 focus:ring-2 focus:ring-emerald-400 outline-none shadow-sm"
              aria-label="Select currency"
            >
              {currencyOptions.map((option) => (
                <option key={option.code} value={option.code}>
                  {option.label}
                </option>
              ))}
            </select>
            {!currencyConfirmed &&
              Object.values(spending).some((amount) => amount > 0) && (
                <button
                  type="button"
                  onClick={() => setCurrencyConfirmed(true)}
                  className="rounded-lg px-2 py-2 text-xs text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950"
                >
                  Confirm {currency} for this month
                </button>
              )}
          </div>

          {/* INCOME */}
          <div className="space-y-2">
            <label
              htmlFor="monthly-income"
              className="block text-sm text-gray-600 dark:text-gray-300"
            >
              Monthly income
            </label>

            <input
              id="monthly-income"
              type="number"
              min="0"
              value={income === 0 ? "" : income}
              onChange={(event) => {
                const value = Number(event.target.value);

                setIncome(value >= 0 ? value : 0);
              }}
              placeholder={`e.g. ${exampleValue}`}
              className="w-full border border-gray-200 dark:border-gray-700 rounded-xl p-3 bg-white dark:bg-gray-900 focus:ring-2 focus:ring-emerald-400 outline-none shadow-sm"
            />
          </div>
        </div>

        {/* SUMMARY */}
        <BudgetPlanEditor
          key={`${month}-${currency}`}
          categories={categories}
          income={income}
          currency={currency}
          month={monthLabel(month)}
          onSave={setPlannedAmounts}
        />
        <div
          aria-label="Budget summary"
          className="sticky top-2 z-20 grid grid-cols-3 gap-2 rounded-xl bg-gray-100/95 dark:bg-gray-950/95 p-2 shadow-sm backdrop-blur-md"
        >
          <div className="min-w-0 bg-white dark:bg-gray-900 rounded-xl shadow px-1 py-3 sm:p-3 text-center">
            <p className="text-xs text-gray-500 dark:text-gray-400">Spent</p>

            <p className="font-semibold text-xs sm:text-sm break-words tabular-nums">
              {formatMoney(totalSpent)}
            </p>
          </div>

          <div className="min-w-0 bg-white dark:bg-gray-900 rounded-xl shadow px-1 py-3 sm:p-3 text-center">
            <p className="text-xs text-gray-500 dark:text-gray-400">Saved</p>

            <p className="font-semibold text-xs sm:text-sm break-words tabular-nums">
              {formatMoney(totalSaved)}
            </p>
          </div>

          <div className="min-w-0 bg-white dark:bg-gray-900 rounded-xl shadow px-1 py-3 sm:p-3 text-center">
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Remaining
            </p>

            <p
              className={`font-semibold text-xs sm:text-sm break-words tabular-nums ${
                totalRemaining < 0
                  ? "text-red-500 dark:text-red-400"
                  : "text-emerald-600 dark:text-emerald-400"
              }`}
            >
              {formatMoney(totalRemaining)}
            </p>
          </div>
        </div>

        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
          <section
            aria-labelledby="spending-heading"
            className="min-w-0 space-y-3"
          >
            <div>
              <h2
                id="spending-heading"
                className="text-base font-semibold text-gray-800 dark:text-gray-100"
              >
                Spending and savings
              </h2>
              <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                Add an amount, or edit the monthly totals below.
              </p>
            </div>
            <form
              aria-label="Add spending"
              className="rounded-xl bg-white dark:bg-gray-900 p-4 shadow space-y-3"
              onSubmit={(event) => {
                event.preventDefault();
                const amount = Number(entryAmount);
                const total = (spending[entryCategory] ?? 0) + amount;
                if (!Number.isFinite(amount) || amount <= 0) {
                  setEntryMessage("Enter an amount greater than zero.");
                  return;
                }
                if (
                  !Number.isFinite(total) ||
                  total * 100 > Number.MAX_SAFE_INTEGER
                ) {
                  setEntryMessage(
                    "This amount is too large. Enter a smaller amount.",
                  );
                  return;
                }
                setSpending((current) => ({
                  ...current,
                  [entryCategory]: Math.round(total * 100) / 100,
                }));
                setCurrencyConfirmed(true);
                const categoryName = categories.find(
                  (category) => category.key === entryCategory,
                )?.name;
                setEntryMessage(
                  `Added ${formatMoney(amount)} to ${categoryName}.`,
                );
                setEntryAmount("");
              }}
            >
              <h3 className="text-sm font-semibold text-gray-800 dark:text-gray-100">
                {entryCategory === "savings" ? "Add savings" : "Add spending"}
              </h3>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <label
                    htmlFor="entry-category"
                    className="block text-sm text-gray-600 dark:text-gray-300"
                  >
                    Category
                  </label>
                  <select
                    id="entry-category"
                    value={entryCategory}
                    onChange={(event) => {
                      setEntryCategory(event.target.value);
                      setEntryMessage("");
                    }}
                    className="w-full border border-gray-200 dark:border-gray-700 rounded-xl p-3 bg-white dark:bg-gray-900 focus:ring-2 focus:ring-emerald-400 outline-none"
                  >
                    {categories.map((category) => (
                      <option key={category.key} value={category.key}>
                        {category.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label
                    htmlFor="entry-amount"
                    className="block text-sm text-gray-600 dark:text-gray-300"
                  >
                    Amount ({currency})
                  </label>
                  <input
                    id="entry-amount"
                    type="number"
                    inputMode="decimal"
                    min="0.01"
                    step="0.01"
                    required
                    value={entryAmount}
                    onChange={(event) => {
                      setEntryAmount(event.target.value);
                      setEntryMessage("");
                    }}
                    placeholder="0.00"
                    className="w-full border border-gray-200 dark:border-gray-700 rounded-xl p-3 bg-white dark:bg-gray-900 focus:ring-2 focus:ring-emerald-400 outline-none"
                  />
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="submit"
                  disabled={!entryAmount}
                  className="rounded-lg bg-emerald-600 px-4 py-3 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600"
                >
                  Add amount
                </button>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Adds to the category total below.
                </p>
              </div>
              <p
                role="status"
                aria-live="polite"
                className="text-sm text-gray-600 dark:text-gray-300 empty:hidden"
              >
                {entryMessage}
              </p>
            </form>
            {/* CATEGORIES */}
            <div className="grid gap-3 xl:grid-cols-2">
              {categories.map((category) => {
                const Icon = icons[category.key];

                return (
                  <div
                    key={category.key}
                    className={`bg-white dark:bg-gray-900 rounded-xl shadow p-4 space-y-2 transition-all duration-200 ${category.key === "misc" ? "xl:col-span-2" : ""}`}
                    style={
                      category.isOver
                        ? {
                            border: "1px solid #fecaca",
                          }
                        : {}
                    }
                  >
                    <div className="flex flex-wrap justify-between items-center gap-2">
                      <div className="flex items-center gap-2">
                        <Icon
                          size={18}
                          aria-hidden="true"
                          className={
                            category.isOver
                              ? "text-red-400"
                              : "text-emerald-500"
                          }
                        />

                        <span
                          className={`font-medium ${
                            category.isOver
                              ? "text-red-500 dark:text-red-400"
                              : "text-gray-700 dark:text-gray-200"
                          }`}
                        >
                          {category.name}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {category.isOver && (
                          <span className="text-[11px] bg-red-100 dark:bg-red-950 text-red-600 dark:text-red-400 px-2 py-0.5 rounded-full">
                            Above plan
                          </span>
                        )}

                        {category.isGoalReached && (
                          <span className="text-[11px] bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-400 px-2 py-0.5 rounded-full">
                            Target reached
                          </span>
                        )}
                        <span className="text-sm text-gray-500 dark:text-gray-400">
                          {category.key === "savings" ? "Target: " : "Plan: "}
                          {formatMoney(category.allocated)}
                        </span>
                      </div>
                    </div>

                    <label
                      htmlFor={`spending-${category.key}`}
                      className="sr-only"
                    >
                      {category.key === "savings"
                        ? "Amount saved in "
                        : "Amount spent on "}
                      {category.name}
                    </label>

                    <input
                      id={`spending-${category.key}`}
                      type="number"
                      inputMode="decimal"
                      step="0.01"
                      min="0"
                      value={category.spent === 0 ? "" : category.spent}
                      onChange={(event) => {
                        const value = Number(event.target.value);

                        setSpending((current) => ({
                          ...current,
                          [category.key]: value >= 0 ? value : 0,
                        }));
                        setEntryMessage("");
                        setCurrencyConfirmed(true);
                      }}
                      placeholder={
                        category.key === "savings"
                          ? "Enter amount saved"
                          : "Enter amount spent"
                      }
                      className={`w-full border rounded-xl p-3 bg-white dark:bg-gray-900 focus:ring-2 outline-none shadow-sm transition-colors ${
                        category.isOver
                          ? "border-red-200 dark:border-red-800 focus:ring-red-300"
                          : "border-gray-200 dark:border-gray-700 focus:ring-emerald-400"
                      }`}
                    />

                    <div className="w-full bg-gray-200 dark:bg-gray-700 h-2 rounded-full">
                      <div
                        className={`h-2 rounded-full transition-all duration-300 ${
                          category.isOver ? "bg-red-500" : "bg-emerald-500"
                        }`}
                        style={{
                          width: `${Math.min(category.percentUsed, 100)}%`,
                        }}
                      />
                    </div>

                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      {category.key === "savings" &&
                      category.allocated === 0 ? (
                        "Set a savings target in Edit budget."
                      ) : (
                        <>
                          {category.key === "savings"
                            ? category.remaining < 0
                              ? "Above target: "
                              : category.isGoalReached
                                ? "Target reached: "
                                : "To reach target: "
                            : category.isOver
                              ? "Above plan by: "
                              : "Remaining: "}
                          <span
                            className={`font-medium ${category.isOver ? "text-red-500 dark:text-red-400" : "text-emerald-600 dark:text-emerald-400"}`}
                          >
                            {formatMoney(
                              category.isGoalReached && category.remaining === 0
                                ? category.spent
                                : Math.abs(category.remaining),
                            )}
                          </span>
                        </>
                      )}
                    </p>
                  </div>
                );
              })}
            </div>
          </section>
          <aside
            aria-label="Spending overview"
            className="min-w-0 flex flex-col gap-4"
          >
            {/* BUDGET USAGE */}
            <div className="bg-white dark:bg-gray-900 rounded-xl shadow-md p-4 space-y-2">
              <div className="flex justify-between text-sm text-gray-600 dark:text-gray-300">
                <span>Income used</span>

                <span
                  className={
                    totalRemaining < 0
                      ? "text-red-500 dark:text-red-400 font-semibold"
                      : "text-emerald-600 dark:text-emerald-400"
                  }
                >
                  {percentCommitted.toFixed(0)}%
                </span>
              </div>

              <div className="w-full bg-gray-200 dark:bg-gray-700 h-3 rounded-full">
                <div
                  className={`h-3 rounded-full transition-all duration-500 ${
                    totalRemaining < 0 ? "bg-red-500" : "bg-emerald-500"
                  }`}
                  style={{
                    width: `${Math.min(percentCommitted, 100)}%`,
                  }}
                />
              </div>

              <p className="text-xs text-gray-500 dark:text-gray-400 text-center">
                Spending and savings combined
              </p>
              {totalRemaining < 0 && (
                <p className="text-xs text-red-600 dark:text-red-400">
                  Your spending and savings exceed your income by{" "}
                  {formatMoney(Math.abs(totalRemaining))}.
                </p>
              )}
            </div>

            {/* SPENDING CHART */}
            <div
              className="bg-white dark:bg-gray-900 rounded-xl shadow-md p-4 space-y-3"
              data-testid="spending-pie-card"
            >
              <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-200 tracking-wide text-center">
                Spending Breakdown
              </h3>

              {chartData.length === 0 ? (
                <div className="h-40 flex items-center justify-center">
                  <p className="text-sm text-gray-400 dark:text-gray-400">
                    No spending yet. Enter an amount to begin.
                  </p>
                </div>
              ) : (
                <div className="flex flex-col items-center gap-3">
                  <PieChart width={220} height={220}>
                    <Pie
                      data={chartData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      outerRadius={80}
                      stroke="var(--chart-divider)"
                    >
                      {chartData.map((_, index) => (
                        <Cell
                          key={index}
                          fill={CHART_COLORS[index % CHART_COLORS.length]}
                        />
                      ))}
                    </Pie>
                  </PieChart>

                  {/* LEGEND */}
                  <div className="flex flex-wrap justify-center gap-x-4 gap-y-2">
                    {chartData.map((entry, index) => (
                      <div
                        key={entry.name}
                        className="flex items-center gap-1.5"
                      >
                        <div
                          className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                          style={{
                            backgroundColor:
                              CHART_COLORS[index % CHART_COLORS.length],
                          }}
                        />

                        <span className="text-xs text-gray-600 dark:text-gray-300">
                          {entry.name}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <p className="text-xs text-gray-400 dark:text-gray-400 text-center">
                Expenses only. Savings are shown separately.
              </p>
            </div>

            <MonthlyTrendCard
              key={`${month}-${currency}`}
              month={month}
              currency={currency}
              spending={spending}
              confirmed={currencyConfirmed}
            />
          </aside>
        </div>
        <button
          onClick={resetMonth}
          className="text-sm text-gray-500 dark:text-gray-400 hover:text-red-600 dark:hover:text-red-400 rounded-lg px-3 py-2 focus-visible:outline-2 focus-visible:outline-offset-2"
        >
          Reset {monthLabel(month)} totals
        </button>
        <BudgetBackupControls onRestored={onRestored} />
        <OfflineSupport />
      </div>
    </main>
  );
}
