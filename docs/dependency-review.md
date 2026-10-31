# Dependency review

Reviewed on 8 October 2026 against the installed lockfile. This is a snapshot, not a guarantee that future advisories will be unchanged.

## Audit result

| Scope                   | Critical | High | Moderate | Total |
| ----------------------- | -------: | ---: | -------: | ----: |
| All dependencies        |        0 |    5 |        2 |     7 |
| Production dependencies |        0 |    0 |        2 |     2 |

The seven findings come from two advisory roots. npm also reports parent packages that depend on the affected packages, so seven findings do not mean seven independent vulnerabilities.

## Braces through lint tooling

Installed path:

```text
eslint-config-next@16.4.0
  @next/eslint-plugin-next@16.4.0
    fast-glob@3.3.1
      micromatch@4.0.8
        braces@3.0.3
```

[GHSA-vfj7-8cjw-p6xm](https://github.com/advisories/GHSA-vfj7-8cjw-p6xm) describes stack exhaustion from deeply nested brace patterns. The advisory lists no patched release at this review date.

This path belongs to development lint tooling. Spendwise does not pass user budget input to brace-pattern parsing. The five high audit findings are the affected package and its dependency chain. Tooling environments that process untrusted patterns still need to consider the advisory.

## UUID through ExcelJS

Installed path:

```text
exceljs@4.4.0
  uuid@8.3.2
```

[GHSA-w5hq-g745-h8pq](https://github.com/uuidjs/uuid/security/advisories/GHSA-w5hq-g745-h8pq) concerns missing output-buffer bounds checks in UUID's `v3`, `v5` and `v6` functions. The advisory distinguishes these from `v4`, which checks the bounds.

Inspection of installed ExcelJS code found calls to `v4()` for conditional-formatting identifiers, without a caller-supplied output buffer. Spendwise does not directly call UUID. This reduces exposure to the documented issue but does not remove the dependency or its audit finding. npm reports both UUID and its parent ExcelJS, accounting for the two moderate production findings.

ExcelJS ships a prebuilt browser bundle. Overriding the Node UUID dependency alone would not prove that the bundled browser code had been updated. No override was added.

## Decision and follow-up

Keep the tested dependency versions for this change. npm's suggested forced fixes downgrade `eslint-config-next` to 14.2.35 and ExcelJS to 3.4.0, so they were not applied. Deprecated transitive package notices remain; these notices are distinct from vulnerability advisories.

Recheck before release and when upstream packages publish compatible fixes:

```bash
npm audit
npm audit --omit=dev
npm ls braces uuid --all
```

After a compatible update, run the existing checks and manually verify Excel export, restore and offline use in a production build. Do not use `npm audit fix --force` without reviewing its proposed dependency changes.
