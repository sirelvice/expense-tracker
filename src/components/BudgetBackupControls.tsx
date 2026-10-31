"use client";

import { useRef, useState } from "react";
import { Download, Upload, X } from "lucide-react";
import {
  backupMonthCount,
  createBackup,
  MAX_BACKUP_BYTES,
  parseBackup,
  restoreBackup,
  type BudgetBackup,
} from "../../lib/backup";

export default function BudgetBackupControls({
  onRestored,
}: {
  onRestored: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState<BudgetBackup | null>(null);
  const [message, setMessage] = useState("");
  const [reading, setReading] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [filename, setFilename] = useState("");
  const [hasError, setHasError] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const toggleButton = useRef<HTMLButtonElement>(null);
  const selection = useRef(0);
  const buttonClass =
    "rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 px-4 py-3 text-sm text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600";

  async function download() {
    setExporting(true);
    setMessage("");
    setHasError(false);
    try {
      const backup = createBackup(localStorage);
      const { exportWorkbook } = await import("../../lib/workbookBackup");
      const bytes = await exportWorkbook(backup);
      const url = URL.createObjectURL(
        new Blob([bytes], {
          type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        }),
      );
      const link = document.createElement("a");
      link.href = url;
      link.download = `spendwise-backup-${backup.exportedAt.slice(0, 10)}.xlsx`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setMessage("Backup download started. Keep the file somewhere private.");
    } catch {
      setHasError(true);
      setMessage(
        "Could not export your budgets. Check that browser storage is available and your saved data is valid.",
      );
    } finally {
      setExporting(false);
    }
  }

  function toggle() {
    setOpen(!open);
    setPending(null);
    setFilename("");
    setMessage("");
    setHasError(false);
    setReading(false);
    selection.current++;
    if (open) toggleButton.current?.focus();
  }

  return (
    <div className="space-y-3">
      <button
        ref={toggleButton}
        type="button"
        aria-expanded={open}
        aria-controls="budget-backup-panel"
        className={buttonClass}
        onClick={toggle}
      >
        Backup
      </button>
      {open && (
        <section
          id="budget-backup-panel"
          aria-labelledby="backup-heading"
          className="rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 p-4 sm:p-5 space-y-4"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1">
              <h2
                id="backup-heading"
                className="text-sm font-semibold text-gray-800 dark:text-gray-100"
              >
                Backup and restore
              </h2>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                Keep a copy of your budgets on your device.
              </p>
            </div>
            <button
              type="button"
              aria-label="Close backup panel"
              onClick={toggle}
              className="shrink-0 rounded-lg p-2 text-gray-400 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800 hover:text-gray-600 dark:hover:text-gray-300 focus-visible:outline-2 focus-visible:outline-emerald-600"
            >
              <X size={16} aria-hidden="true" />
            </button>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <button
              type="button"
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 py-3 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600"
              disabled={exporting}
              onClick={download}
            >
              <Download size={16} aria-hidden="true" />
              {exporting ? "Preparing Excel..." : "Export Excel backup"}
            </button>
            <button
              type="button"
              className={`${buttonClass} inline-flex items-center justify-center gap-2 disabled:opacity-50`}
              disabled={reading}
              onClick={() => fileInput.current?.click()}
            >
              <Upload size={16} aria-hidden="true" />
              {reading ? "Checking backup..." : "Restore backup"}
            </button>
            <input
              ref={fileInput}
              id="restore-backup"
              type="file"
              hidden
              aria-label="Choose a backup to restore"
              accept=".xlsx,.json,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/json"
              onChange={async (event) => {
                const file = event.target.files?.[0];
                event.target.value = "";
                if (!file) return;
                const token = ++selection.current;
                setPending(null);
                setFilename("");
                setMessage("");
                setHasError(false);
                setReading(true);
                try {
                  if (file.size > MAX_BACKUP_BYTES)
                    throw new Error("Choose a backup smaller than 2 MB.");
                  let backup: BudgetBackup;
                  if (file.name.toLowerCase().endsWith(".xlsx")) {
                    const { importWorkbook } =
                      await import("../../lib/workbookBackup");
                    backup = await importWorkbook(await file.arrayBuffer());
                  } else if (file.name.toLowerCase().endsWith(".json")) {
                    backup = parseBackup(await file.text());
                  } else {
                    throw new Error("Choose a Spendwise backup file.");
                  }
                  if (token === selection.current) {
                    setPending(backup);
                    setFilename(file.name);
                  }
                } catch (error) {
                  if (token === selection.current) {
                    setHasError(true);
                    setMessage(
                      error instanceof Error
                        ? error.message
                        : "Could not read this backup.",
                    );
                  }
                } finally {
                  if (token === selection.current) setReading(false);
                }
              }}
            />
          </div>
          {reading && (
            <p
              role="status"
              className="text-sm text-gray-500 dark:text-gray-400"
            >
              Checking your file...
            </p>
          )}
          {pending && (
            <div className="rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 p-4 space-y-3">
              <div className="space-y-1">
                <p className="break-all text-sm font-medium text-gray-800 dark:text-gray-100">
                  {filename}
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  {new Date(pending.exportedAt).toLocaleDateString()} ·{" "}
                  {backupMonthCount(pending)}{" "}
                  {backupMonthCount(pending) === 1 ? "month" : "months"}
                </p>
              </div>
              <p className="text-sm text-gray-600 dark:text-gray-300">
                Restoring replaces all budgets in this browser, including months
                missing from this file. Export your current budgets first to
                keep a copy.
              </p>
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <button
                  type="button"
                  className="rounded-lg bg-emerald-600 px-4 py-3 text-sm font-medium text-white hover:bg-emerald-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600"
                  onClick={() => {
                    try {
                      restoreBackup(localStorage, pending);
                      onRestored();
                    } catch (error) {
                      setHasError(true);
                      setMessage(
                        error instanceof Error
                          ? error.message
                          : "Could not restore this backup.",
                      );
                      setPending(null);
                    }
                  }}
                >
                  Replace budgets and restore
                </button>
                <button
                  type="button"
                  className={buttonClass}
                  onClick={() => {
                    setPending(null);
                    setFilename("");
                  }}
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
          {message && (
            <p
              role={hasError ? "alert" : "status"}
              className={`text-sm ${hasError ? "text-red-600 dark:text-red-400" : "text-gray-600 dark:text-gray-300"}`}
            >
              {message}
            </p>
          )}
        </section>
      )}
    </div>
  );
}
