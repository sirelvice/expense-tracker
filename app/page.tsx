"use client";

import { useState, useEffect } from "react";
import {
  calculateBudget,
  categories,
  loadState,
  saveIncome,
  saveSpent,
} from "../lib/budget";

export default function Home() {
  const [income, setIncome] = useState("");
  const [budget, setBudget] = useState<Record<string, number>>({});
  const [spent, setSpent] = useState<Record<string, number>>({});

  const handleCalculate = () => {
    const num = Number(income);
    if (!num) return;

    const result = calculateBudget(num);
    setBudget(result);
    saveIncome(income);
  };

  const handleSpentChange = (key: string, value: string) => {
    const updated = {
      ...spent,
      [key]: Number(value),
    };
    setSpent(updated);
    saveSpent(updated);
  };

  useEffect(() => {
    const data = loadState();
    if (!data) return;

    if (data.income) {
      setIncome(data.income);
      setBudget(calculateBudget(Number(data.income)));
    }

    if (data.spent) {
      setSpent(data.spent);
    }
  }, []);

  const totalBudget = Object.values(budget).reduce((a, b) => a + b, 0);
  const totalSpent = Object.values(spent).reduce((a, b) => a + b, 0);
  const totalRemaining = totalBudget - totalSpent;

  return (
    <main className="min-h-screen bg-gray-50 flex flex-col items-center p-6">

      <h1 className="text-3xl font-bold text-emerald-700 mb-4">
        Expense Tracker
      </h1>

      <input
        type="number"
        placeholder="Monthly income"
        value={income}
        onChange={(e) => setIncome(e.target.value)}
        className="border p-2 rounded w-64 mb-2"
      />

      <button
        onClick={handleCalculate}
        className="bg-gradient-to-r from-emerald-700 to-lime-400 text-white px-4 py-2 rounded"
      >
        Calculate
      </button>

      {/* Summary */}
      <div className="mt-4 w-64 bg-white p-3 rounded shadow">
        <div>Total: {totalBudget.toFixed(0)}</div>
        <div>Spent: {totalSpent.toFixed(0)}</div>
        <div className={totalRemaining < 0 ? "text-red-500" : "text-green-600"}>
          Remaining: {totalRemaining.toFixed(0)}
        </div>
      </div>

      {/* Categories */}
      <div className="mt-4 w-64 space-y-3">
        {categories.map((cat) => {
          const value = budget[cat.key] || 0;
          const spentVal = spent[cat.key] || 0;
          const remaining = value - spentVal;
          const percent = Math.min((spentVal / value) * 100, 100);

          return (
            <div key={cat.key} className="bg-white p-3 rounded shadow">
              <div className="flex justify-between font-semibold">
                <span>{cat.label}</span>
                <span>{value.toFixed(0)}</span>
              </div>

              <input
                type="number"
                placeholder="Spent"
                value={spent[cat.key] || ""}
                onChange={(e) =>
                  handleSpentChange(cat.key, e.target.value)
                }
                className="border p-1 rounded w-full mt-1"
              />

              <div className="w-full bg-gray-200 h-2 mt-2 rounded">
                <div
                  className="bg-emerald-500 h-2 rounded"
                  style={{ width: `${percent}%` }}
                />
              </div>

              <div className="text-sm mt-1">
                Remaining:{" "}
                <span className={remaining < 0 ? "text-red-500" : "text-green-600"}>
                  {remaining.toFixed(0)}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </main>
  );
}
