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

  const formatKES = (value: number) =>
    `KES ${value.toLocaleString()}`;

  return (
    <main className="min-h-screen bg-gray-100 flex justify-center px-3 py-6">
      <div className="w-full max-w-md space-y-4">

        {/* HEADER */}
        <h1 className="text-xl font-semibold text-center text-gray-800">
          Expense Tracker
        </h1>

        {/* INCOME CARD */}
        <div className="bg-white rounded-xl shadow p-4">
          <label className="text-sm text-gray-500">
            Monthly Income
          </label>

          <input
            type="number"
            value={state.income ?? ""}
            onChange={(e) => {
              const value = Math.max(0, Number(e.target.value));
              setState((s) => ({
                ...s,
                income: value,
              }));
            }}
            placeholder="e.g. 25,000 KES"
            className="w-full border rounded-lg p-2 mt-2 focus:ring-2 focus:ring-emerald-400 outline-none"
          />
        </div>

        {/* SUMMARY */}
        <div className="grid grid-cols-3 gap-3">
          <div className="bg-white rounded-xl shadow p-3 text-center">
            <p className="text-xs text-gray-500">Budget</p>
            <p className="font-semibold text-gray-800">
              {formatKES(totalAllocated)}
            </p>
          </div>

          <div className="bg-white rounded-xl shadow p-3 text-center">
            <p className="text-xs text-gray-500">Spent</p>
            <p className="font-semibold text-gray-800">
              {formatKES(totalSpent)}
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
              {formatKES(totalRemaining)}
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
                  {formatKES(cat.allocated)}
                </span>
              </div>

              {/* INPUT */}
              <input
                type="number"
                value={cat.spent ?? ""}
                onChange={(e) =>
                  setState((s) => ({
                    ...s,
                    spending: {
                      ...s.spending,
                      [cat.key]: Number(e.target.value),
                    },
                  }))
                }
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
                  {formatKES(cat.remaining)}
                </span>
              </p>

            </div>
          ))}
        </div>

      </div>
    </main>
  );
}
