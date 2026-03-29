"use client";

import { useState, useEffect } from "react";
import { calculateBudget } from "../utils/calculate";

export default function Home() {
  const [income, setIncome] = useState("");
  const [budget, setBudget] = useState<Record<string, number> | null>(null);
  const [spent, setSpent] = useState<Record<string, number>>({});

  const handleCalculate = () => {
    const incomeNumber = Number(income);
    if (!incomeNumber) return;

    const result = calculateBudget(incomeNumber);
    setBudget(result);

    localStorage.setItem("income", income);
  };

  const handleSpentChange = (key: string, value: string) => {
    const updated = {
      ...spent,
      [key]: Number(value),
    };
    setSpent(updated);
    localStorage.setItem("spent", JSON.stringify(updated));
  };

  useEffect(() => {
    const savedIncome = localStorage.getItem("income");
    const savedSpent = localStorage.getItem("spent");

    if (savedIncome) {
      setIncome(savedIncome);
      setBudget(calculateBudget(Number(savedIncome)));
    }

    if (savedSpent) {
      setSpent(JSON.parse(savedSpent));
    }
  }, []);

  const totalBudget = budget
    ? Object.values(budget).reduce((a, b) => a + b, 0)
    : 0;

  const totalSpent = Object.values(spent).reduce((a, b) => a + b, 0);

  const totalRemaining = totalBudget - totalSpent;

  return (
    <main className="min-h-screen bg-gray-50 flex flex-col items-center p-6">
      <h1 className="text-3xl font-bold mb-4">Expense Tracker</h1>

      {/* Income Card */}
      <div className="bg-white shadow rounded p-4 w-full max-w-md space-y-3">
        <input
          type="number"
          placeholder="Enter monthly income"
          value={income}
          onChange={(e) => setIncome(e.target.value)}
          className="border p-2 rounded w-full"
        />

        <button
          onClick={handleCalculate}
          className="bg-black text-white px-4 py-2 rounded w-full"
        >
          Calculate Budget
        </button>
      </div>

      {/* Summary */}
      {budget && (
        <div className="bg-white shadow rounded p-4 w-full max-w-md mt-4">
          <h2 className="font-semibold mb-2">Summary</h2>
          <div className="flex justify-between text-sm">
            <span>Total Budget:</span>
            <span>{totalBudget.toFixed(2)}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span>Total Spent:</span>
            <span>{totalSpent.toFixed(2)}</span>
          </div>
          <div className="flex justify-between text-sm font-semibold">
            <span>Remaining:</span>
            <span
              className={
                totalRemaining < 0 ? "text-red-500" : "text-green-600"
              }
            >
              {totalRemaining.toFixed(2)}
            </span>
          </div>
        </div>
      )}

      {/* Categories */}
      {budget && (
        <div className="w-full max-w-md space-y-3 mt-4">
          {Object.entries(budget).map(([key, value]) => {
            const spentValue = spent[key] || 0;
            const remaining = value - spentValue;
            const isOver = remaining < 0;

            return (
              <div key={key} className="bg-white shadow rounded p-3 space-y-2">
                <div className="flex justify-between font-semibold">
                  <span className="capitalize">{key}</span>
                  <span>{value.toFixed(2)}</span>
                </div>

                <input
                  type="number"
                  placeholder="Amount spent"
                  value={spent[key] || ""}
                  onChange={(e) =>
                    handleSpentChange(key, e.target.value)
                  }
                  className="border p-1 rounded w-full"
                />

                <div className="flex justify-between text-sm">
                  <span>Remaining:</span>
                  <span className={isOver ? "text-red-500" : "text-green-600"}>
                    {remaining.toFixed(2)}
                  </span>
                </div>

                {isOver && (
                  <div className="text-red-500 text-sm">
                    ⚠️ Over budget
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </main>
  );
}
