# Spendwise

A simple monthly budget planner for spending and savings. No account required.

[Open Spendwise](https://expense-tracker-tan-omega.vercel.app/)

## Features

- Quick entry that adds an amount to a category, or direct editing of monthly totals
- Suggested budgets with editable category limits and a savings target for each month
- Separate spending, savings and remaining income totals
- Spending breakdown and a six-month expense chart with a flippable explanation
- Monthly currency labels for KES, USD, EUR and AUD
- Responsive mobile and desktop layouts with the original particles background
- Excel backup export and restore, with support for earlier JSON backups
- Offline use after the production app has finished caching

## Using the app

1. Choose your currency and enter your monthly income.
2. Use **Edit budget** to adjust that month's limits and savings target.
3. Add an amount through quick entry, or edit the category totals directly.
4. Switch months to review previous records. Open the chart's info button for details.
5. Open **Backup** to export an Excel file or preview a backup before restoring it.

Expense categories show **Above plan** when they exceed their limits. Savings at or above the target show **Target reached**. Remaining income subtracts both spending and savings, so a shortfall stays visible even when a savings target has been met.

## Data and currencies

Budgets are stored in this browser on this device. There is no bank connection, cloud sync or account. Clearing site data removes the saved budgets. Export a backup before clearing browser data or moving to another device.

Monthly income is a shared setting across months. Custom monthly plans retain their amounts when income changes. **Restore suggested plan** returns a month to the original percentage allocations.

Currencies label amounts; they do not convert them or change the suggested allocations for a country's cost of living. Each recorded month has its own currency label. Older records may need confirmation before appearing in the trend chart. The chart excludes savings and months without a matching currency; a missing record is not treated as zero spending.

## Excel backups

Exports contain four visible sheets: **Totals**, **Plans**, **Settings** and **Currencies**. Amounts are numeric and rows are organised by month. The workbook can be opened in Excel or LibreOffice.

Restore accepts Spendwise `.xlsx` exports or legacy Spendwise `.json` backups, not arbitrary spreadsheets or CSV files. Keep the sheet names, headers and required settings intact if editing an export. Enter plain numbers in editable amount cells; formulas are not accepted there. Blank plan cells use suggested amounts, while zero sets an explicit zero limit or target.

Restore validates the file and shows a preview before you confirm. It replaces all Spendwise budgets in this browser, including months missing from the backup. Unrelated browser data is left alone. Export current budgets first if you want to keep them. Backup files contain financial data and should be kept private.

## Offline use

Open the production app while connected and wait for **Available offline**. You can then reopen it, edit budgets and export or restore backups without a connection. This requires HTTPS or localhost and a browser that supports service workers.

Offline support is disabled in development. To test it locally:

```bash
npm run build
npm run start
```

Visit `http://localhost:3000`, wait for the readiness label, then enable **Offline** in browser DevTools and reload. Return DevTools to **Online** after testing. Cached app files can be evicted by the browser; reconnect to prepare them again. Offline availability does not replace a backup of your budgets.

An app update waits until existing Spendwise tabs close. Reopen the app while connected to receive updates.

## Development

Use Node.js 22, as specified in `.nvmrc`.

```bash
npm ci
npm run dev
```

## Checks

```bash
npm test
npm run lint
npx tsc --noEmit
npm run build
```

Vitest covers budgeting, monthly plans, currency records, trends, backup validation and restore, Excel round trips, and offline cache behaviour.

## Deployment

Hosted on Vercel. Use `npm run build` as the build command so the offline preparation script runs after Next.js. It generates `public/spendwise-sw.js` and `public/spendwise-offline.html`; these files are excluded from Git.

## Stack

Next.js, React, TypeScript, Tailwind CSS, Recharts, Lucide React, tsParticles, ExcelJS and Vitest.

## Dependency review

See [docs/dependency-review.md](docs/dependency-review.md) for the remaining audit findings, affected paths and follow-up commands.

### Appearance

Spendwise follows your device’s light or dark theme initially. Use the sun or moon button beside the heading to switch. Your choice is saved in this browser, including for offline use. Theme preferences stay on this device and are not part of budget backups.
