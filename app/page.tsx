"use client";

import { useState, useEffect } from "react";
import {
  calcCategories,
  calcTotals,
  loadState,
  saveState,
  type BudgetState,
} from "../lib/budget";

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
      <div className="w-full max-w-md space-y-4">

        {/* HEADER */}
        <h1 className="text-xl font-semibold text-center text-gray-800">
          Expense Tracker
        </h1>

        {/* CURRENCY SELECTOR */}
        <select
          value={currency}
          onChange={(e) => setCurrency(e.target.value)}
          className="w-full border rounded-lg p-2"
        >
          <option value="KES">Kenyan Shilling (KES)</option>
          <option value="USD">US Dollar (USD)</option>
          <option value="EUR">Euro (EUR)</option>
        </select>

        {/* INCOME CARD */}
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
            className="w-full border rounded-lg p-2 mt-2 focus:ring-2 focus:ring-emerald-400 outline-none"
          />
        </div>

        {/* SUMMARY */}
        <div className="grid grid-cols-3 gap-3">
          <div className="bg-white rounded-xl shadow p-3 text-center">
            <p className="text-xs text-gray-500">Budget</p>
            <p className="font-semibold text-gray-800">
              {formatMoney(totalAllocated)}
            </p>
          </div>

          <div className="bg-white rounded-xl shadow p-3 text-center">
            <p className="text-xs text-gray-500">Spent</p>
            <p className="font-semibold text-gray-800">
              {formatMoney(totalSpent)}
            </p>
          </div>

          <div className="bg-white rounded-xl shadow p-3 text-center">
            <p className="text-xs text-gray-500">Remaining</p>
            <p
              className={
                totalRemaining < 0
                  ? "text-red-500 font-semibold"
                  : "text-emerald-600 font-semibold"
              }
            >
              {formatMoney(totalRemaining)}
            </p>
          </div>
        </div>

        {/* CATEGORY CARDS */}
        <div className="space-y-3">
          {categories.map((cat) => (
            <div key={cat.key} className="bg-white rounded-xl shadow p-4">

              {/* TITLE */}
              <div className="flex justify-between mb-2">
                <span className="font-medium text-gray-700">
                  {cat.name}
                </span>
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
                placeholder="Enter amount spent"
                className="w-full border rounded-lg p-2 mb-2"
              />

              {/* PROGRESS BAR */}
              <div className="w-full bg-gray-200 h-2 rounded">
                <div
                  className={
                    cat.isOver
                      ? "bg-red-500 h-2 rounded"
                      : "bg-emerald-500 h-2 rounded"
                  }
                  style={{
                    width: `${Math.min(cat.percentUsed, 100)}%`,
                  }}
                />
              </div>

              {/* REMAINING */}
              <p className="text-sm mt-1">
                Remaining:{" "}
                <span
                  className={
                    cat.isOver ? "text-red-500" : "text-emerald-600"
                  }
                >
                  {formatMoney(cat.remaining)}
                </span>
              </p>

            </div>
          ))}
        </div>

      </div>
    </main>
  );
}