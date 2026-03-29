"use client";

import { useState, useEffect } from "react";
import { calculateBudget } from "../utils/calculate";

export default function Home() {
  const [income, setIncome] = useState("");
  const [budget, setBudget] = useState<Record<string, number> | null>(null);

  const handleCalculate = () => {
    const incomeNumber = Number(income);
    if (!incomeNumber) return;

    const result = calculateBudget(incomeNumber);
    setBudget(result);

    localStorage.setItem("income", income);
  };

  useEffect(() => {
    const savedIncome = localStorage.getItem("income");
    if (savedIncome) {
      setIncome(savedIncome);
      setBudget(calculateBudget(Number(savedIncome)));
    }
  }, []);

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 p-4">
      <h1 className="text-3xl font-bold">Expense Tracker</h1>

      <input
        type="number"
        placeholder="Enter monthly income"
        value={income}
        onChange={(e) => setIncome(e.target.value)}
        className="border p-2 rounded w-64"
      />

      <button
        onClick={handleCalculate}
        className="bg-black text-white px-4 py-2 rounded"
      >
        Calculate
      </button>

      {budget && (
        <div className="mt-4 w-64 space-y-2">
          {Object.entries(budget).map(([key, value]) => (
            <div key={key} className="flex justify-between border-b pb-1">
              <span className="capitalize">{key}</span>
              <span>{value.toFixed(2)}</span>
            </div>
          ))}
        </div>
      )}
    </main>
  );
}
