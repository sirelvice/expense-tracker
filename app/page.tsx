"use client";

import { useState, useEffect } from "react";
import {
  calcCategories,
  calcTotals,
  loadState,
  saveState,
  type BudgetState,
} from "../lib/budget";

import {
  Home as HomeIcon,
  ShoppingCart as ShoppingCartIcon,
  Wallet as WalletIcon,
  Car as CarIcon,
  Users as UsersIcon,
  HeartPulse as HeartPulseIcon,
  Package as PackageIcon
} from "lucide-react";

import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
} from "recharts";

import ParticlesBg from "../src/components/ParticlesBg";

const icons: Record<string, any> = {
  rent: HomeIcon,
  food: ShoppingCartIcon,
  savings: WalletIcon,
  transport: CarIcon,
  family: UsersIcon,
  health: HeartPulseIcon,
  misc: PackageIcon,
};

const currencyOptions = [
  { code: "KES", label: "🇰🇪 KES", example: "25,000" },
  { code: "USD", label: "🇺🇸 USD", example: "3,000" },
  { code: "EUR", label: "🇪🇺 EUR", example: "2,500" },
  { code: "AUD", label: "🇦🇺 AUD", example: "4,000" },
  // { code: "GBP", label: "🇬🇧 GBP", example: "2,000" },
  // { code: "JPY", label: "🇯🇵 JPY", example: "300,000" },
];

export default function Home() {
  const [state, setState] = useState<BudgetState>({
    income: 0,
    allocations: {},
    spending: {},
  });

  const [currency, setCurrency] = useState("KES");

  useEffect(() => {
    setState(loadState());
  }, []);

  useEffect(() => {
    saveState(state);
  }, [state]);

  const categories = calcCategories(
    state.income,
    state.allocations,
    state.spending
  );

  const { totalAllocated, totalSpent, totalRemaining } =
    calcTotals(categories);

  const percentSpent =
  totalAllocated > 0
    ? Math.min((totalSpent / totalAllocated) * 100, 100)
    : 0;

  const chartData = categories
    .filter((c) => c.spent > 0)
    .map((c) => ({
      name: c.name,
      value: c.spent,
    }));

  const formatMoney = (value: number) =>
    `${currency} ${value.toLocaleString()}`;

  const exampleValue =
    currencyOptions.find((c) => c.code === currency)?.example || "25,000";

  const resetAll = () => {
    setState({
      income: 0,
      allocations: {},
      spending: {},
    });
    localStorage.clear();
  };

  return (
    <main className="relative min-h-screen bg-gradient-to-br from-gray-50 to-gray-200 flex justify-center px-3 py-6">
      <ParticlesBg />
      <div className="w-full max-w-md space-y-6 bg-white/70 backdrop-blur-md p-5 rounded-2xl shadow-lg">
        {/* HEADER */}
        <div className="text-center">
          <h1 className="text-2xl font-bold text-center text-gray-900 tracking-tight">
            Spendwise
          </h1>
          <p className="text-sm text-gray-600 text-sm mt-1">
            Plan → Spend → Stay in control
          </p>
        </div>

        {/* CURRENCY */}
        <select
          value={currency}
          onChange={(e) => setCurrency(e.target.value)}
          className="w-full border border-gray-200 rounded-xl p-3 bg-white focus:ring-2 focus:ring-emerald-400 outline-none shadow-sm"
        >
          {currencyOptions.map((c) => (
            <option key={c.code} value={c.code}>
              {c.label}
            </option>
          ))}
        </select>

        {/* INCOME */}
        <div className="bg-white rounded-xl shadow p-4 space-y-3">
          <label className="text-sm text-gray-600 text-sm">
            Monthly Income
          </label>

          <input
            type="number"
            value={state.income === 0 ? "" : state.income}
            onChange={(e) => {
              const val = Number(e.target.value);
              setState((s) => ({
                ...s,
                income: val >= 0 ? val : 0,
              }));
            }}
            placeholder={`e.g. ${exampleValue}`}
            className="w-full border border-gray-200 rounded-xl p-3 bg-white focus:ring-2 focus:ring-emerald-400 outline-none shadow-sm"
          />

          {/* RESET BUTTON */}
          <button
            onClick={resetAll}
            className="w-full text-sm bg-gray-200 hover:bg-gray-300 transition rounded-lg p-2"
          >
            Reset all values
          </button>
        </div>

        {/* SUMMARY */}
        <div className="grid grid-cols-3 gap-3">
          <div className="bg-white rounded-xl shadow p-3 text-center">
            <p className="text-xs text-gray-600 text-sm">Planned</p>
            <p className="font-semibold">{formatMoney(totalAllocated)}</p>
          </div>

          <div className="bg-white rounded-xl shadow p-3 text-center">
            <p className="text-xs text-gray-600 text-sm">Spent</p>
            <p className="font-semibold">{formatMoney(totalSpent)}</p>
          </div>

          <div className="bg-white rounded-xl shadow p-3 text-center">
            <p className="text-xs text-gray-600 text-sm">Overall Balance</p>
            <p
              className={
                totalRemaining < 0 ? "text-red-500" : "text-emerald-600"
              }
            >
              {formatMoney(totalRemaining)}
            </p>
          </div>
        </div>

        {/* BUDGET USAGE */}
        <div className="bg-white rounded-xl shadow-md hover:shadow-lg transition duration-200 p-4 space-y-2">
          <div className="flex justify-between text-sm text-gray-600">
            <span>Budget Usage</span>
            <span>{percentSpent.toFixed(0)}%</span>
          </div>

          {/* Progress bar */}
          <div className="w-full bg-gray-200 h-3 rounded-full">
            <div
              className={
                percentSpent > 90
                  ? "bg-red-500 h-3 rounded-full transition-all duration-500"
                  : percentSpent > 60
                    ? "bg-yellow-500 h-3 rounded-full transition-all duration-500"
                    : "bg-emerald-500 h-3 rounded-full transition-all duration-500"
              }
              style={{ width: `${percentSpent}%` }}
            />
          </div>

          <p className="text-xs text-gray-600 text-sm text-center">
            You’ve used {percentSpent.toFixed(0)}% of your budget
          </p>
        </div>

        {/* SPENDING CHART */}
        <div className="bg-white rounded-xl shadow-md hover:shadow-lg transition duration-200 p-4 space-y-3">
          <h3 className="text-sm font-semibold text-gray-700 tracking-wide text-center">
            Spending Breakdown
          </h3>

          {chartData.length === 0 ? (
            <div className="h-40 flex items-center justify-center">
              <p className="text-sm text-gray-400">
                No spending yet — start entering amounts
              </p>
            </div>
          ) : (
            <div className="w-full flex justify-center">
              <PieChart width={220} height={220}>
                <Pie
                  data={chartData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  outerRadius={80}
                >
                  {chartData.map((_, index) => (
                    <Cell
                      key={index}
                      fill={
                        [
                          "#10b981",
                          "#3b82f6",
                          "#f59e0b",
                          "#ef4444",
                          "#8b5cf6",
                          "#14b8a6",
                          "#f97316",
                        ][index % 7]
                      }
                    />
                  ))}
                </Pie>
              </PieChart>
              <div className="flex flex-wrap justify-center gap-2 mt-2">
                {chartData.map((entry, index) => (
                  <div key={entry.name} className="flex items-center gap-1">
                    <div
                      className="w-3 h-3 rounded-full"
                      style={{
                        backgroundColor: [
                          "#10b981",
                          "#3b82f6",
                          "#f59e0b",
                          "#ef4444",
                          "#8b5cf6",
                          "#14b8a6",
                          "#f97316",
                        ][index % 7],
                      }}
                    />
                    <span className="text-xs text-gray-600">{entry.name}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <p className="text-xs text-gray-400 text-center">
            Based on your spending
          </p>
        </div>

        {/* HELP */}
        <div className="text-xs text-gray-600 text-sm bg-white p-3 rounded-lg shadow text-center leading-relaxed mt-4">
          💡 Enter what you earn → track what you spend → avoid overspending
        </div>

        {/* CATEGORIES */}
        <div className="space-y-3">
          {categories.map((cat) => {
            const Icon = icons[cat.key];

            return (
              <div
                key={cat.key}
                className="bg-white rounded-xl shadow p-4 space-y-2"
              >
                <div className="flex justify-between items-center">
                  <div className="flex items-center gap-3">
                    <Icon size={18} className="text-emerald-500" />
                    <span className="text-gray-700 font-medium">
                      {cat.name === "Misc" ? "Miscellaneous" : cat.name}
                    </span>
                  </div>

                  <span className="text-sm text-gray-600">
                    {formatMoney(cat.allocated)}
                  </span>
                </div>

                <input
                  type="number"
                  value={cat.spent === 0 ? "" : cat.spent}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    setState((s) => ({
                      ...s,
                      spending: {
                        ...s.spending,
                        [cat.key]: val >= 0 ? val : 0,
                      },
                    }));
                  }}
                  placeholder="Enter amount spent"
                  className="w-full border border-gray-200 rounded-xl p-3 bg-white focus:ring-2 focus:ring-emerald-400 outline-none shadow-sm"
                />

                <div className="w-full bg-gray-200 h-2 rounded">
                  <div
                    className={
                      cat.isOver
                        ? "bg-red-500 h-2 rounded"
                        : "bg-emerald-500 h-2 rounded"
                    }
                    style={{ width: `${Math.min(cat.percentUsed, 100)}%` }}
                  />
                </div>

                <p className="text-xs text-gray-600">
                  Category Balance:{" "}
                  <span
                    className={cat.isOver ? "text-red-500" : "text-emerald-600"}
                  >
                    {cat.remaining < 0
                      ? `-${formatMoney(Math.abs(cat.remaining))}`
                      : formatMoney(cat.remaining)}
                  </span>
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </main>
  );
}
