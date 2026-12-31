# WEAVE v1.0.0 compatibility report

All 75 canonical capabilities are Verified on Claude Code 2.1.308 and Kimi Code 2.10.0 on macOS (arm64) with synthetic scenarios on the initial internal candidate. Codex, Linux, Windows, live providers, and production use remain Untested.

| Host | Adapter | Recorded version | Status | Evidence boundary |
|---|---|---|---|---|
| claude-code | 0.1.0 | 2.1.308 | Verified | Synthetic scenarios on macOS, one session per scenario |
| codex | 0.1.1 | 0.177.3 | Untested | Excluded; no current frozen-candidate invocation |
| kimi-code | 0.1.0 | 2.10.0 | Verified | Synthetic scenarios on macOS; records held in the external qualification package |

See `docs/compatibility/matrix.md`. Future host evidence must record scenarios, versions, timestamps, results, and limitations.
