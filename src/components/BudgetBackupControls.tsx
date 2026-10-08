"use client";

import { useRef, useState } from "react";
import { backupMonthCount, createBackup, MAX_BACKUP_BYTES, parseBackup, restoreBackup, type BudgetBackup } from "../../lib/backup";

export default function BudgetBackupControls({ onRestored }: { onRestored: () => void }) {
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState<BudgetBackup | null>(null);
  const [message, setMessage] = useState("");
  const [reading, setReading] = useState(false);
  const [exporting, setExporting] = useState(false);
  const selection = useRef(0);
  const buttonClass = "rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-600 hover:bg-gray-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600";

  async function download() {
    setExporting(true);
    setMessage("");
    try {
      const backup = createBackup(localStorage);
      const { exportWorkbook } = await import("../../lib/workbookBackup");
      const bytes = await exportWorkbook(backup);
      const url = URL.createObjectURL(new Blob([bytes], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }));
      const link = document.createElement("a");
      link.href = url;
      link.download = `spendwise-backup-${backup.exportedAt.slice(0, 10)}.xlsx`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setMessage("Backup download started. Keep the file somewhere private.");
    } catch {
      setMessage("Could not export your budgets. Check that browser storage is available and your saved data is valid.");
    } finally {
      setExporting(false);
    }
  }

  return (
    <div className="space-y-3">
      <button type="button" aria-expanded={open} aria-controls="budget-backup-panel" className={buttonClass} onClick={() => {
        setOpen(!open);
        setPending(null);
        setMessage("");
        setReading(false);
        selection.current++;
      }}>Backup</button>
      {open && (
        <section id="budget-backup-panel" aria-labelledby="backup-heading" className="rounded-xl bg-white p-4 shadow space-y-3">
          <h2 id="backup-heading" className="text-sm font-semibold text-gray-800">Backup and restore</h2>
          <p className="text-sm text-gray-500">Download a formatted Excel backup of your income, monthly totals and plans. Earlier JSON backups can still be restored. Your file stays on your device.</p>
          <div className="flex flex-wrap items-center gap-3">
            <button type="button" className={`${buttonClass} disabled:opacity-50`} disabled={exporting} onClick={download}>{exporting ? "Preparing Excel..." : "Export Excel backup"}</button>
            <label className="text-sm text-gray-600" htmlFor="restore-backup">Choose a backup to restore</label>
            <input id="restore-backup" type="file" accept=".xlsx,.json,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/json" className="w-full min-w-0 text-sm text-gray-600 file:mr-3 file:rounded-lg file:border file:border-gray-200 file:bg-white file:px-3 file:py-2 file:text-sm file:text-gray-600" onChange={async (event) => {
              const file = event.target.files?.[0];
              event.target.value = "";
              const token = ++selection.current;
              setPending(null);
              setMessage("");
              if (!file) return;
              setReading(true);
              try {
                if (file.size > MAX_BACKUP_BYTES) throw new Error("Choose a backup smaller than 2 MB.");
                let backup: BudgetBackup;
                if (file.name.toLowerCase().endsWith(".xlsx")) {
                  const { importWorkbook } = await import("../../lib/workbookBackup");
                  backup = await importWorkbook(await file.arrayBuffer());
                } else if (file.name.toLowerCase().endsWith(".json")) {
                  backup = parseBackup(await file.text());
                } else {
                  throw new Error("Choose a Spendwise .xlsx or .json backup.");
                }
                if (token === selection.current) setPending(backup);
              } catch (error) {
                if (token === selection.current) setMessage(error instanceof Error ? error.message : "Could not read this backup.");
              } finally {
                if (token === selection.current) setReading(false);
              }
            }} />
          </div>
          {reading && <p role="status" className="text-sm text-gray-500">Checking backup...</p>}
          {pending && (
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 space-y-3">
              <p className="text-sm text-gray-700">Backup from {new Date(pending.exportedAt).toLocaleDateString()}, with {backupMonthCount(pending)} months. Restoring replaces all Spendwise budgets on this browser, including months missing from this file. Export your current budgets first if you want to keep them.</p>
              <div className="flex flex-wrap gap-3">
                <button type="button" className="rounded-lg bg-emerald-600 px-3 py-2 text-sm font-medium text-white hover:bg-emerald-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600" onClick={() => {
                  try {
                    restoreBackup(localStorage, pending);
                    onRestored();
                  } catch (error) {
                    setMessage(error instanceof Error ? error.message : "Could not restore this backup.");
                    setPending(null);
                  }
                }}>Replace budgets and restore</button>
                <button type="button" className={buttonClass} onClick={() => setPending(null)}>Cancel</button>
              </div>
            </div>
          )}
          <p role="status" aria-live="polite" className="text-sm text-gray-600 empty:hidden">{message}</p>
        </section>
      )}
    </div>
  );
}
