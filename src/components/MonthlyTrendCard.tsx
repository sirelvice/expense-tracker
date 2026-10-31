"use client";

import { useRef, useState } from "react";
import { Info, X } from "lucide-react";
import { currentMonth, monthLabel, prevMonth } from "../../lib/budget";
import {
  loadMonthCurrency,
  loadSpending,
  type Currency,
} from "../../lib/storage";
import { buildMonthlyTrend, type TrendRecord } from "../../lib/trends";

interface Props {
  month: string;
  currency: Currency;
  spending: Record<string, number>;
  confirmed: boolean;
}

export default function MonthlyTrendCard({
  month,
  currency,
  spending,
  confirmed,
}: Props) {
  const [flipped, setFlipped] = useState(false);
  const [activeMonth, setActiveMonth] = useState(month);
  const infoButton = useRef<HTMLButtonElement>(null);
  const backButton = useRef<HTMLButtonElement>(null);
  const records: Record<string, TrendRecord> = {};
  let cursor = month;
  for (let index = 0; index < 6; index++) {
    records[cursor] =
      cursor === month
        ? { spending, currency: confirmed ? currency : undefined }
        : {
            spending: loadSpending(cursor),
            currency: loadMonthCurrency(cursor),
          };
    cursor = prevMonth(cursor);
  }
  const points = buildMonthlyTrend(month, currency, currentMonth(), records);
  const known = points.filter((point) => point.total !== null);
  const maximum = Math.max(1, ...known.map((point) => point.total ?? 0));
  const activePoint = points.find((point) => point.month === activeMonth);
  const money = (value: number) =>
    `${currency} ${value.toLocaleString(undefined, { maximumFractionDigits: 2 })}`;
  const turn = (back: boolean) => {
    setFlipped(back);
    requestAnimationFrame(() =>
      (back ? backButton : infoButton).current?.focus(),
    );
  };

  return (
    <article
      aria-label="Monthly spending trend"
      className="trend-card min-w-0"
      onKeyDown={(event) => {
        if (event.key === "Escape" && flipped) turn(false);
      }}
    >
      <div className={`trend-card-inner ${flipped ? "is-flipped" : ""}`}>
        <div
          className="trend-card-face rounded-xl bg-white dark:bg-gray-900 p-4 shadow space-y-3"
          aria-hidden={flipped}
          inert={flipped}
        >
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-200">
              Monthly spending
            </h3>
            <button
              ref={infoButton}
              type="button"
              onClick={() => turn(true)}
              aria-label="About this chart"
              className="rounded-lg p-2 text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 focus-visible:outline-2 focus-visible:outline-emerald-600"
            >
              <Info size={16} />
            </button>
          </div>
          <p className="text-xs text-gray-500 dark:text-gray-400">
            {currency}, last six months
          </p>
          {!known.length ? (
            <div className="flex min-h-32 items-center justify-center text-center text-sm text-gray-500 dark:text-gray-400">
              {points.some((point) => point.reason === "currency")
                ? "Confirm a matching currency to show recorded expenses."
                : "Record an expense to start your monthly chart."}
            </div>
          ) : (
            <div
              className="grid grid-cols-6 gap-2"
              aria-label="Monthly expense totals"
            >
              {points.map((point) => {
                const label = new Date(
                  `${point.month}-01T12:00:00`,
                ).toLocaleString(undefined, { month: "short" });
                return (
                  <button
                    type="button"
                    key={point.month}
                    className="min-w-0 rounded-sm text-center focus-visible:outline-2 focus-visible:outline-emerald-600"
                    onClick={() => setActiveMonth(point.month)}
                    onFocus={() => setActiveMonth(point.month)}
                    onMouseEnter={() => setActiveMonth(point.month)}
                    aria-label={`${monthLabel(point.month)}: ${point.total === null ? "No comparable record" : money(point.total)}${point.partial ? " so far" : ""}`}
                  >
                    <div className="flex h-24 items-end justify-center border-b border-gray-200 dark:border-gray-700 pb-1">
                      {point.total === null ? (
                        <span className="pb-2 text-[10px] text-gray-400 dark:text-gray-400">
                          N/A
                        </span>
                      ) : (
                        <div
                          className={`w-full max-w-7 rounded-t-sm ${point.partial ? "bg-emerald-300" : "bg-emerald-500"}`}
                          style={{
                            height:
                              point.total === 0
                                ? "1px"
                                : `${Math.max(2, (point.total / maximum) * 100)}%`,
                          }}
                        />
                      )}
                    </div>
                    <p className="mt-2 text-[10px] text-gray-500 dark:text-gray-400">
                      {label}
                    </p>
                    {point.partial && (
                      <p className="text-[9px] text-gray-500 dark:text-gray-400">
                        So far
                      </p>
                    )}
                    <span className="sr-only">
                      {monthLabel(point.month)}:{" "}
                      {point.total === null
                        ? "No comparable record"
                        : money(point.total)}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
          <p className="text-xs text-gray-500 dark:text-gray-400">
            {activePoint?.total !== null && activePoint?.total !== undefined
              ? `${monthLabel(activePoint.month)}: ${money(activePoint.total)}${activePoint.partial ? " so far" : ""}.`
              : known.length < 2
                ? "Add another month to see a trend."
                : "Tap a month to see its total."}
          </p>
        </div>
        <div
          className="trend-card-face trend-card-back rounded-xl bg-white dark:bg-gray-900 p-4 shadow space-y-3"
          aria-hidden={!flipped}
          inert={!flipped}
        >
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-200">
              About this chart
            </h3>
            <button
              ref={backButton}
              type="button"
              onClick={() => turn(false)}
              aria-label="Back to chart"
              className="rounded-lg p-2 text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 focus-visible:outline-2 focus-visible:outline-emerald-600"
            >
              <X size={16} />
            </button>
          </div>
          <div className="space-y-2 text-xs leading-relaxed text-gray-600 dark:text-gray-300">
            <p>
              Bars show recorded expenses for six months ending in{" "}
              {monthLabel(month)}. Savings are excluded.
            </p>
            <p>
              “So far” marks the current month. N/A means no expense record or
              no matching currency label. It does not mean zero spending.
            </p>
            <p>
              Months without a currency label are omitted. Open a month and
              confirm its currency. Currency changes labels, without converting
              amounts.
            </p>
            <p>
              These are recorded totals, not bank balances. Incomplete records
              can make a month look lower.
            </p>
          </div>
        </div>
      </div>
    </article>
  );
}
