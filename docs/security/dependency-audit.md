# Dependency audit

**Date:** 2026-12-12  
**Runtime:** Node.js 20.19.4, npm 10.8.2  
**Authoritative lockfile:** `packages/validator/package-lock.json`

## Inventory

| Package | Locked version | Role | License evidence inspected |
|---|---:|---|---|
| ajv | 8.20.0 | Direct runtime | MIT LICENSE |
| fast-deep-equal | 3.1.3 | Transitive runtime | MIT LICENSE |
| fast-uri | 3.1.9 | Transitive runtime | BSD-3-Clause LICENSE |
| json-schema-traverse | 1.0.0 | Transitive runtime | MIT LICENSE |
| require-from-string | 2.0.2 | Transitive runtime | MIT in package.json/readme; no standalone LICENSE file |
| yaml | 2.9.1 | Direct runtime | ISC LICENSE |
| @types/node | 20.19.43 | Direct development | MIT LICENSE |
| undici-types | 6.21.0 | Transitive development | MIT LICENSE |
| typescript | 5.9.3 | Direct development | Apache-2.0 LICENSE.txt; package also declares ThirdPartyNoticeText.txt |

Nine total entries: seven production and three development by npm audit metadata. All locked registry artifacts have HTTPS resolution and integrity hashes. Dependencies are not bundled in the candidate tree; any future bundled distribution must retain their license and notice files, including TypeScript's third-party notice.

## Vulnerability and lock checks

- `npm ci --ignore-scripts`: passed, nine packages installed.
- Online `npm audit --json`: **0 known vulnerabilities reported** at 2026-12-12T15:00:47Z; machine summary in `dependency-audit-results.json`.
- Offline audit also reported zero, but the online result supersedes it for this review.
- No dependency abandonment conclusion is made. Package age or metadata alone is insufficient evidence.
- No lockfile `hasInstallScript` entries were found. Installation used `--ignore-scripts` for this audit; CI's normal install behavior still requires review at release freeze.

Zero advisories at one point in time is not a continuing vulnerability guarantee. Re-run at the frozen release commit.
