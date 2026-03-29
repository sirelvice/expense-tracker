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
  { code: "KES", label: "🇰🇪 KES" },
  { code: "USD", label: "🇺🇸 USD" },
  { code: "EUR", label: "🇪🇺 EUR" },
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

  const formatMoney = (value: number) =>
    `${currency} ${value.toLocaleString()}`;

  return (
    <main className="min-h-screen bg-gray-100 flex justify-center px-3 py-6">
      <div className="w-full max-w-md space-y-5">

        {/* HEADER */}
        <div className="text-center">
          <h1 className="text-xl font-semibold text-gray-800">
            Expense Tracker
          </h1>
          <p className="text-xs text-gray-500">
            Plan → Spend → Stay in control
          </p>
        </div>

        {/* CURRENCY */}
        <select
          value={currency}
          onChange={(e) => setCurrency(e.target.value)}
          className="w-full border rounded-lg p-2 bg-white"
        >
          {currencyOptions.map((c) => (
            <option key={c.code} value={c.code}>
              {c.label}
            </option>
          ))}
        </select>

        {/* INCOME */}
        <div className="bg-white rounded-xl shadow p-4">
          <label className="text-sm text-gray-500">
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
            placeholder="e.g. 25,000"
            className="w-full border rounded-lg p-2 mt-2"
          />
        </div>

        {/* SUMMARY */}
        <div className="grid grid-cols-3 gap-3">
          <div className="bg-white rounded-xl shadow p-3 text-center">
            <p className="text-xs text-gray-500">Planned</p>
            <p className="font-semibold">{formatMoney(totalAllocated)}</p>
          </div>

          <div className="bg-white rounded-xl shadow p-3 text-center">
            <p className="text-xs text-gray-500">Spent</p>
            <p className="font-semibold">{formatMoney(totalSpent)}</p>
          </div>

          <div className="bg-white rounded-xl shadow p-3 text-center">
            <p className="text-xs text-gray-500">Remaining</p>
            <p className={totalRemaining < 0 ? "text-red-500" : "text-emerald-600"}>
              {formatMoney(totalRemaining)}
            </p>
          </div>
        </div>

        {/* HELP TEXT */}
        <div className="text-xs text-gray-500 bg-white p-3 rounded-lg shadow text-center leading-relaxed">
          💡 Enter what you earn → track what you spend → avoid overspending.
        </div>

        {/* CATEGORIES */}
        <div className="space-y-3">
          {categories.map((cat) => {
            const Icon = icons[cat.key];

            return (
              <div key={cat.key} className="bg-white rounded-xl shadow p-4">

                {/* TITLE */}
                <div className="flex justify-between items-center mb-2">
                  <div className="flex items-center gap-2">
                    <Icon size={16} className="text-emerald-500" />
                    <span className="text-gray-700 font-medium">
                      {cat.name === "Misc" ? "Miscellaneous" : cat.name}
                    </span>
                  </div>
                  <span className="text-sm text-gray-500">
                    {formatMoney(cat.allocated)}
                  </span>
                </div>

                {/* INPUT */}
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
                  placeholder="Enter spent"
                  className="w-full border rounded-lg p-2 mb-2"
                />

                {/* PROGRESS */}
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

                {/* REMAINING */}
                <p className="text-xs mt-1 text-gray-600">
                  Remaining:{" "}
                  <span className={cat.isOver ? "text-red-500" : "text-emerald-600"}>
                    {formatMoney(cat.remaining)}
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
