# Dependency review

Reviewed on 31 October 2026.

## Verified updates

- Next.js and eslint-config-next: 16.4.3
- Vitest: 4.1.12
- Zod: 4.6.7
- ExcelJS: 4.4.0, unchanged

All 82 tests, lint, TypeScript and the production build passed.

## Remaining findings

The full audit reports 24 moderate findings.
The production audit reports 9 moderate findings.
Neither audit reports critical or high findings.

These findings originate from minimatch and UUID, including affected parent packages.

Minimatch advisory:
https://github.com/advisories/GHSA-g3hv-75wg-m249

The issue involves attacker-controlled glob patterns. Spendwise has no direct minimatch or Archiver calls in the source scan. ExcelJS references Archiver in its Node streaming writer. Browser bundle reachability has not been fully established.

UUID advisory:
https://github.com/uuidjs/uuid/security/advisories/GHSA-w5hq-g745-h8pq

ExcelJS source calls v4() without an output buffer. These calls do not match the documented v3/v5/v6 trigger. The dependency remains flagged.

## Decision and follow-up

Retain the tested ExcelJS version while tracking compatible fixes.
No forced downgrades, dependency overrides or audit suppressions were added.
ExcelJS ships a prebuilt browser bundle, so a dependency override alone would not prove its bundled code was patched.

Recheck npm audit and npm audit --omit=dev before releases.
After dependency changes, repeat the automated checks and verify Excel export, restore and offline use.
