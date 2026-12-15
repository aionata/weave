# WEAVE v0.1 compatibility report

Canonical compatibility remains Untested overall. Only Kimi Code 2.10.0 with `weave.design.find-usage` 1.0.0 has frozen-candidate execution evidence, limited to the synthetic macOS billing pilot.

| Host | Adapter | Recorded version | Status | Evidence boundary |
|---|---|---|---|---|
| claude-code | 0.1.0 | 2.1.308 | Untested | Excluded; no current frozen-candidate invocation |
| codex | 0.1.1 | 0.177.3 | Untested | Excluded; no current frozen-candidate invocation |
| kimi-code | 0.1.0 | 2.10.0 | Limited synthetic pilot only | Two actual find-usage invocations passed on macOS; all other scopes unverified |

See `docs/compatibility/matrix.md`. Future host evidence must record scenarios, versions, timestamps, results, and limitations.
