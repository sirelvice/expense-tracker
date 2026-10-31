"use client";

import { useState } from "react";
import type { CategoryResult } from "../../lib/budget";
import type { Currency } from "../../lib/storage";

interface Props {
  categories: CategoryResult[];
  income: number;
  currency: Currency;
  month: string;
  onSave: (plan: Record<string, number>) => void;
}

export default function BudgetPlanEditor(props: Props) {
  const [editing, setEditing] = useState(false);
  const planned = props.categories.reduce(
    (sum, category) => sum + category.allocated,
    0,
  );
  const difference = props.income - planned;
  const money = (value: number) =>
    `${props.currency} ${Math.abs(value).toLocaleString(undefined, { maximumFractionDigits: 2 })}`;

  return (
    <div className="rounded-xl bg-white dark:bg-gray-900 p-4 shadow space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-sm font-semibold text-gray-800 dark:text-gray-100">
            Monthly plan
          </p>
          <p
            className={`mt-1 text-xs ${difference < -0.005 ? "text-red-600 dark:text-red-400" : "text-gray-500 dark:text-gray-400"}`}
          >
            Planned {money(planned)}.{" "}
            {difference < -0.005
              ? `${money(difference)} above income.`
              : `${money(difference)} unassigned.`}
          </p>
        </div>
        {!editing && (
          <button
            type="button"
            onClick={() => setEditing(true)}
            className="rounded-lg px-3 py-3 text-sm text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600"
          >
            Edit budget
          </button>
        )}
      </div>
      {editing && (
        <PlanForm
          {...props}
          onCancel={() => setEditing(false)}
          onSave={(plan) => {
            props.onSave(plan);
            setEditing(false);
          }}
        />
      )}
    </div>
  );
}

function PlanForm({
  categories,
  income,
  currency,
  month,
  onSave,
  onCancel,
}: Props & { onCancel: () => void }) {
  const [draft, setDraft] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      categories.map((category) => [
        category.key,
        category.allocated.toFixed(2),
      ]),
    ),
  );
  const [error, setError] = useState("");
  const values = Object.fromEntries(
    Object.entries(draft).map(([key, value]) => [key, Number(value)]),
  );
  const total = Object.values(values).reduce((sum, value) => sum + value, 0);
  const difference = income - total;
  const money = (amount: number) =>
    `${currency} ${Math.abs(amount).toLocaleString(undefined, { maximumFractionDigits: 2 })}`;

  return (
    <form
      aria-label="Edit monthly budget"
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault();
        if (
          Object.values(draft).some((value) => value.trim() === "") ||
          Object.values(values).some(
            (value) => !Number.isFinite(value) || value < 0,
          ) ||
          !Number.isFinite(total) ||
          total * 100 > Number.MAX_SAFE_INTEGER
        ) {
          setError("Enter a valid amount of zero or more for each category.");
          return;
        }
        onSave(values);
      }}
    >
      <p className="text-xs text-gray-500 dark:text-gray-400">
        Set spending limits and a savings target for {month}. Changes apply when
        you save. Custom amounts stay fixed if income changes.
      </p>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {categories.map((category) => (
          <div key={category.key} className="space-y-1">
            <label
              htmlFor={`plan-${category.key}`}
              className="block text-sm text-gray-600 dark:text-gray-300"
            >
              {category.name}
              {category.key === "savings" ? " target" : " limit"} ({currency})
            </label>
            <input
              id={`plan-${category.key}`}
              type="number"
              inputMode="decimal"
              min="0"
              step="0.01"
              required
              value={draft[category.key]}
              onChange={(event) => {
                setDraft((current) => ({
                  ...current,
                  [category.key]: event.target.value,
                }));
                setError("");
              }}
              className="w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 p-3 outline-none focus:ring-2 focus:ring-emerald-400"
            />
          </div>
        ))}
      </div>
      <p
        role="status"
        className={`text-sm ${difference < -0.005 ? "text-red-600 dark:text-red-400" : "text-gray-600 dark:text-gray-300"}`}
      >
        {Number.isFinite(total)
          ? difference < -0.005
            ? `Plan exceeds income by ${money(difference)}.`
            : `${money(difference)} left to assign.`
          : "Enter valid amounts to see the plan total."}
      </p>
      {error && (
        <p role="alert" className="text-sm text-red-600 dark:text-red-400">
          {error}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <button
          type="submit"
          className="rounded-lg bg-emerald-600 px-4 py-3 text-sm font-medium text-white hover:bg-emerald-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600"
        >
          Save plan
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="rounded-lg px-4 py-3 text-sm text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={() => onSave({})}
          className="rounded-lg px-4 py-3 text-sm text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800"
        >
          Restore suggested plan
        </button>
      </div>
      <p className="text-xs text-gray-500 dark:text-gray-400">
        Suggested amounts follow the original category percentages.
      </p>
    </form>
  );
}
