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
      
      {/* HEADER */}
      <div className="flex flex-col items-center mb-6">
        <img src="/logo.png" alt="logo" className="w-16 h-16 mb-2" />
        <h1 className="text-3xl font-bold text-emerald-700">
          Expense Tracker
        </h1>
        <p className="text-sm text-gray-500">
          Control your money, don’t let it control you
        </p>
      </div>

      {/* INCOME CARD */}
      <div className="bg-white shadow-md rounded-xl p-4 w-full max-w-md space-y-3 border-l-4 border-emerald-500">
        <input
          type="number"
          placeholder="Enter monthly income"
          value={income}
          onChange={(e) => setIncome(e.target.value)}
          className="border p-2 rounded w-full focus:outline-none focus:ring-2 focus:ring-emerald-400"
        />

        <button
          onClick={handleCalculate}
          className="bg-gradient-to-r from-emerald-700 to-lime-400 text-white px-4 py-2 rounded w-full font-semibold"
        >
          Calculate Budget
        </button>
      </div>

      {/* SUMMARY */}
      {budget && (
        <div className="bg-white shadow-md rounded-xl p-4 w-full max-w-md mt-4">
          <h2 className="font-semibold mb-2 text-emerald-700">Summary</h2>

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
            <span className={totalRemaining < 0 ? "text-red-500" : "text-emerald-600"}>
              {totalRemaining.toFixed(2)}
            </span>
          </div>
        </div>
      )}

      {/* CATEGORIES */}
      {budget && (
        <div className="w-full max-w-md space-y-3 mt-4">
          {Object.entries(budget).map(([key, value]) => {
            const spentValue = spent[key] || 0;
            const remaining = value - spentValue;
            const isOver = remaining < 0;
            const percent = Math.min((spentValue / value) * 100, 100);

            return (
              <div key={key} className="bg-white shadow-md rounded-xl p-3 space-y-2">
                
                {/* TITLE */}
                <div className="flex justify-between font-semibold">
                  <span className="capitalize">{key}</span>
                  <span>{value.toFixed(2)}</span>
                </div>

                {/* INPUT */}
                <input
                  type="number"
                  placeholder="Amount spent"
                  value={spent[key] || ""}
                  onChange={(e) => handleSpentChange(key, e.target.value)}
                  className="border p-1 rounded w-full focus:outline-none focus:ring-2 focus:ring-emerald-400"
                />

                {/* PROGRESS BAR */}
                <div className="w-full bg-gray-200 rounded h-2">
                  <div
                    className={isOver ? "bg-red-500 h-2 rounded" : "bg-emerald-500 h-2 rounded"}
                    style={{ width: `${percent}%` }}
                  />
                </div>

                {/* REMAINING */}
                <div className="flex justify-between text-sm">
                  <span>Remaining:</span>
                  <span className={isOver ? "text-red-500" : "text-emerald-600"}>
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
