"use client";

import { useEffect, useState, useSyncExternalStore } from "react";

import {
  calcCategories,
  calcTotals,
  monthLabel,
  currentMonth,
  prevMonth,
  nextMonth,
  DEFAULT_ALLOCATIONS,
} from "../lib/budget";

import {
  loadGlobal,
  saveGlobal,
  loadSpending,
  saveSpending,
  clearMonth,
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
  const hydrated = useSyncExternalStore(
    subscribeToHydration,
    browserSnapshot,
    serverSnapshot
  );

  if (!hydrated) {
    return (
      <main className="relative isolate min-h-screen bg-gradient-to-br from-gray-50 to-gray-200 flex justify-center items-start px-3 py-6 sm:px-6">
        <div className="w-full max-w-5xl bg-white/70 p-4 sm:p-5 rounded-2xl shadow-lg text-center">
          <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Spendwise</h1>
          <p role="status" className="text-sm text-gray-600 mt-1">Loading your budget...</p>
        </div>
      </main>
    );
  }

  return <BudgetDashboard />;
}

function BudgetDashboard() {
  const [month, setMonth] =
    useState(currentMonth);

  const [income, setIncome] =
    useState(() => loadGlobal().income);

  const [currency, setCurrency] =
    useState<Currency>(
      () => loadGlobal().currency
    );

  const [spending, setSpending] =
    useState<Record<string, number>>(
      () => loadSpending(currentMonth())
    );

  // Save global settings whenever income or currency changes.
  useEffect(() => {
    saveGlobal({
      income,
      allocations: DEFAULT_ALLOCATIONS,
      currency,
    });
  }, [income, currency]);

  // Save spending whenever the selected month or spending changes.
  useEffect(() => {
    saveSpending(month, spending);
  }, [month, spending]);

  const changeMonth = (
    nextMonthValue: string
  ) => {
    setMonth(nextMonthValue);
    setSpending(
      loadSpending(nextMonthValue)
    );
  };

  const isCurrentMonth =
    month === currentMonth();

  const categories =
    calcCategories(
      income,
      DEFAULT_ALLOCATIONS,
      spending
    );

  const {
    totalAllocated,
    totalSpent,
    totalRemaining,
  } = calcTotals(categories);

  const percentSpent =
    totalAllocated > 0
      ? Math.min(
          (totalSpent /
            totalAllocated) *
            100,
          100
        )
      : 0;

  const chartData = categories
    .filter(
      (category) =>
        category.spent > 0
    )
    .map((category) => ({
      name: category.name,
      value: category.spent,
    }));

  const formatMoney = (
    value: number
  ) =>
    value < 0
      ? `-${currency} ${Math.abs(
          value
        ).toLocaleString()}`
      : `${currency} ${value.toLocaleString()}`;

  const exampleValue =
    currencyOptions.find(
      (option) =>
        option.code === currency
    )?.example ?? "25,000";

  const resetMonth = () => {
    clearMonth(month);
    setSpending({});
  };

  return (
    <main className="relative isolate min-h-screen bg-gradient-to-br from-gray-50 to-gray-200 flex justify-center items-start px-3 py-6 sm:px-6">
      <ParticlesBg />

      <div className="w-full max-w-5xl space-y-5 bg-white/70 backdrop-blur-md p-4 sm:p-5 rounded-2xl shadow-lg">

        {/* HEADER */}
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 tracking-tight">
            Spendwise
          </h1>

          <p className="text-sm text-gray-600 mt-1">
            Plan your budget. Track your spending.
          </p>
        </div>

        {/* MONTH SWITCHER */}
        <div className="bg-white rounded-xl shadow p-3 flex items-center justify-between">
          <button
            onClick={() =>
              changeMonth(
                prevMonth(month)
              )
            }
            className="p-3 rounded-lg hover:bg-gray-100 transition text-gray-500"
            aria-label="Previous month"
          >
            <ChevronLeft size={18} />
          </button>

          <div className="text-center">
            <p className="text-sm font-semibold text-gray-800">
              {monthLabel(month)}
            </p>

            {!isCurrentMonth && (
              <p className="text-xs text-gray-400 mt-0.5">
                past month
              </p>
            )}
          </div>

          <button
            onClick={() =>
              changeMonth(
                nextMonth(month)
              )
            }
            disabled={isCurrentMonth}
            className={`p-3 rounded-lg transition ${
              isCurrentMonth
                ? "text-gray-200 cursor-not-allowed"
                : "hover:bg-gray-100 text-gray-500"
            }`}
            aria-label="Next month"
          >
            <ChevronRight size={18} />
          </button>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 sm:items-end">
        {/* CURRENCY */}
        <div className="space-y-2">
          <label htmlFor="currency" className="text-sm text-gray-600">Currency</label>
        <select
          id="currency"
          value={currency}
          onChange={(event) =>
            setCurrency(
              event.target
                .value as Currency
            )
          }
          className="w-full border border-gray-200 rounded-xl p-3 bg-white focus:ring-2 focus:ring-emerald-400 outline-none shadow-sm"
          aria-label="Select currency"
        >
          {currencyOptions.map(
            (option) => (
              <option
                key={option.code}
                value={option.code}
              >
                {option.label}
              </option>
            )
          )}
        </select>
        </div>

        {/* INCOME */}
        <div className="space-y-2">
          <label
            htmlFor="monthly-income"
            className="block text-sm text-gray-600"
          >
            Monthly income
          </label>

          <input
            id="monthly-income"
            type="number"
            min="0"
            value={
              income === 0
                ? ""
                : income
            }
            onChange={(event) => {
              const value =
                Number(
                  event.target.value
                );

              setIncome(
                value >= 0
                  ? value
                  : 0
              );
            }}
            placeholder={`e.g. ${exampleValue}`}
            className="w-full border border-gray-200 rounded-xl p-3 bg-white focus:ring-2 focus:ring-emerald-400 outline-none shadow-sm"
          />


        </div>

        </div>

        {/* SUMMARY */}
        <div aria-label="Budget summary" className="sticky top-2 z-20 grid grid-cols-3 gap-2 rounded-xl bg-gray-100/95 p-2 shadow-sm backdrop-blur-md">
          <div className="bg-white rounded-xl shadow p-3 text-center">
            <p className="text-xs text-gray-500">
              Planned
            </p>

            <p className="font-semibold text-sm break-words tabular-nums">
              {formatMoney(
                totalAllocated
              )}
            </p>
          </div>

          <div className="bg-white rounded-xl shadow p-3 text-center">
            <p className="text-xs text-gray-500">
              Spent
            </p>

            <p className="font-semibold text-sm break-words tabular-nums">
              {formatMoney(
                totalSpent
              )}
            </p>
          </div>

          <div className="bg-white rounded-xl shadow p-3 text-center">
            <p className="text-xs text-gray-500">
              Remaining
            </p>

            <p
              className={`font-semibold text-sm break-words tabular-nums ${
                totalRemaining < 0
                  ? "text-red-500"
                  : "text-emerald-600"
              }`}
            >
              {formatMoney(
                totalRemaining
              )}
            </p>
          </div>
        </div>

        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
          <section aria-labelledby="spending-heading" className="min-w-0 space-y-3">
            <div>
              <h2 id="spending-heading" className="text-base font-semibold text-gray-800">Your spending</h2>
              <p className="mt-1 text-sm text-gray-500">Enter the total spent in each category this month.</p>
            </div>
        {/* CATEGORIES */}
        <div className="grid gap-3 xl:grid-cols-2">
          {categories.map(
            (category) => {
              const Icon =
                icons[
                  category.key
                ];

              return (
                <div
                  key={
                    category.key
                  }
                  className="bg-white rounded-xl shadow p-4 space-y-2 transition-all duration-200"
                  style={
                    category.isOver
                      ? {
                          border:
                            "1px solid #fecaca",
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
                            ? "text-red-500"
                            : "text-gray-700"
                        }`}
                      >
                        {
                          category.name
                        }
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {category.isOver && (
                        <span className="text-[11px] bg-red-100 text-red-600 px-2 py-0.5 rounded-full">
                          over budget
                        </span>
                      )}

                      <span className="text-sm text-gray-500">
                        {formatMoney(
                          category.allocated
                        )}
                      </span>
                    </div>
                  </div>

                  <label
                    htmlFor={`spending-${category.key}`}
                    className="sr-only"
                  >
                    Amount spent on{" "}
                    {
                      category.name
                    }
                  </label>

                  <input
                    id={`spending-${category.key}`}
                    type="number"
                    min="0"
                    value={
                      category.spent ===
                      0
                        ? ""
                        : category.spent
                    }
                    onChange={(
                      event
                    ) => {
                      const value =
                        Number(
                          event
                            .target
                            .value
                        );

                      setSpending(
                        (current) => ({
                          ...current,
                          [category.key]:
                            value >= 0
                              ? value
                              : 0,
                        })
                      );
                    }}
                    placeholder="Enter amount spent"
                    className={`w-full border rounded-xl p-3 bg-white focus:ring-2 outline-none shadow-sm transition-colors ${
                      category.isOver
                        ? "border-red-200 focus:ring-red-300"
                        : "border-gray-200 focus:ring-emerald-400"
                    }`}
                  />

                  <div className="w-full bg-gray-200 h-2 rounded-full">
                    <div
                      className={`h-2 rounded-full transition-all duration-300 ${
                        category.isOver
                          ? "bg-red-500"
                          : "bg-emerald-500"
                      }`}
                      style={{
                        width: `${Math.min(
                          category.percentUsed,
                          100
                        )}%`,
                      }}
                    />
                  </div>

                  <p className="text-xs text-gray-500">
                    Balance:{" "}
                    <span
                      className={`font-medium ${
                        category.isOver
                          ? "text-red-500"
                          : "text-emerald-600"
                      }`}
                    >
                      {formatMoney(
                        category.remaining
                      )}
                    </span>
                  </p>
                </div>
              );
            }
          )}
        </div>
          <button
            onClick={resetMonth}
            className="text-sm text-gray-500 hover:text-red-600 rounded-lg px-3 py-2 focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            Reset{" "}
            {monthLabel(month)}{" "}
            spending
          </button>
          </section>
          <aside aria-label="Spending overview" className="min-w-0 space-y-4 lg:sticky lg:top-28">
        {/* BUDGET USAGE */}
        <div className="bg-white rounded-xl shadow-md p-4 space-y-2">
          <div className="flex justify-between text-sm text-gray-600">
            <span>
              Budget Usage
            </span>

            <span
              className={
                percentSpent > 90
                  ? "text-red-500 font-semibold"
                  : percentSpent > 60
                    ? "text-yellow-600 font-semibold"
                    : "text-emerald-600"
              }
            >
              {percentSpent.toFixed(
                0
              )}
              %
            </span>
          </div>

          <div className="w-full bg-gray-200 h-3 rounded-full">
            <div
              className={`h-3 rounded-full transition-all duration-500 ${
                percentSpent > 90
                  ? "bg-red-500"
                  : percentSpent > 60
                    ? "bg-yellow-500"
                    : "bg-emerald-500"
              }`}
              style={{
                width: `${percentSpent}%`,
              }}
            />
          </div>

          <p className="text-xs text-gray-500 text-center">
            You&apos;ve used{" "}
            {percentSpent.toFixed(
              0
            )}
            % of your budget
          </p>
        </div>

        {/* SPENDING CHART */}
        <div className="bg-white rounded-xl shadow-md p-4 space-y-3">
          <h3 className="text-sm font-semibold text-gray-700 tracking-wide text-center">
            Spending Breakdown
          </h3>

          {chartData.length ===
          0 ? (
            <div className="h-40 flex items-center justify-center">
              <p className="text-sm text-gray-400">
                No spending yet. Enter an amount to begin.
              </p>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-3">
              <PieChart
                width={220}
                height={220}
              >
                <Pie
                  data={chartData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  outerRadius={80}
                >
                  {chartData.map(
                    (_, index) => (
                      <Cell
                        key={index}
                        fill={
                          CHART_COLORS[
                            index %
                              CHART_COLORS.length
                          ]
                        }
                      />
                    )
                  )}
                </Pie>
              </PieChart>

              {/* LEGEND */}
              <div className="flex flex-wrap justify-center gap-x-4 gap-y-2">
                {chartData.map(
                  (
                    entry,
                    index
                  ) => (
                    <div
                      key={
                        entry.name
                      }
                      className="flex items-center gap-1.5"
                    >
                      <div
                        className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                        style={{
                          backgroundColor:
                            CHART_COLORS[
                              index %
                                CHART_COLORS.length
                            ],
                        }}
                      />

                      <span className="text-xs text-gray-600">
                        {
                          entry.name
                        }
                      </span>
                    </div>
                  )
                )}
              </div>
            </div>
          )}

          <p className="text-xs text-gray-400 text-center">
            Based on your spending
          </p>
        </div>

          </aside>
        </div>
      </div>
    </main>
  );
}
