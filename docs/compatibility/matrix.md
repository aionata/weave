# Compatibility matrix

WEAVE is the first product version and has no predecessor-compatibility layer. Canonical capabilities are Verified on Claude Code and Kimi Code on macOS only.

| Host | Adapter | Recorded host version | Execution status | Important limitations |
|---|---|---|---|---|
| Claude Code | 0.1.0 | 2.1.308 | Verified | macOS arm64, synthetic scenarios, fake providers only; one session per scenario |
| Codex | 0.1.1 | 0.177.3 | Untested | No current scoped candidate invocation |
| Kimi Code | 0.1.0 | 2.10.0 | Verified | macOS arm64, synthetic scenarios, fake providers only |

Generation tests prove paths, copied content, dependency resolution, and reports. CLI `--version` proves only that a command responded. Neither is a host execution test.

All 75 canonical capabilities are Verified on Claude Code 2.1.308 and Kimi Code 2.10.0 (adapter 0.1.0) on macOS arm64, against synthetic scenarios and fake providers on the initial v1.0.0 internal candidate. Claude Code: all 120 declared scenarios passed, one session each (three after a rerun that followed two test-check fixes and one clarified field). Kimi Code: two sessions per capability. Records are held in the external qualification package, not in this repository. Codex, Linux, Windows, live providers, and production use remain Untested. Integrations were exercised through dependent workflows with stubbed providers or injected fake transports.

To record evidence, run documented representative scenarios in the actual host and capture host/adapter versions, timestamps, commands, results, and limitations. `Verified` requires successful evidence; `Partial` requires explicit executed coverage and limitations. Do not infer one host's behavior from another.

Kimi path sources: [skills](https://www.kimi.com/code/docs/en/kimi-code-cli/customization/skills.html), [agents](https://www.kimi.com/code/docs/en/kimi-code-cli/customization/agents.html), and [hooks](https://www.kimi.com/code/docs/en/kimi-code-cli/customization/hooks.html). See the [adapter contract](../architecture/adapter-contract.md).
