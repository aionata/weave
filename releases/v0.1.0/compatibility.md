# WEAVE v0.1 compatibility report

No host is fully Verified. Codex and Kimi have representative find-usage evidence pending independent review; Claude execution remains blocked.

| Host | Adapter | Detected version | Status | Evidence boundary |
|---|---|---|---|---|
| claude-code | 0.1.0 | 2.1.308 | Untested | CLI detected; generated plugin tested; no WEAVE host invocation |
| codex | 0.1.1 | 0.177.3 | Untested overall | 24 skills discovered; find-usage execution passed; other scopes and independent review pending |
| kimi-code | 0.1.0 | 2.10.0 | Untested overall | Native find-usage invocation passed with Grep/Read; other scopes and independent review pending |

See `docs/compatibility/matrix.md`. Future host evidence must record scenarios, versions, timestamps, results, and limitations.
