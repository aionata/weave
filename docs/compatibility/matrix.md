# Compatibility matrix

WEAVE is the first product version and has no predecessor-compatibility layer. Canonical compatibility remains **Untested** overall.

| Host | Adapter | Recorded host version | Execution status | Important limitations |
|---|---|---|---|---|
| Claude Code | 0.1.0 | 2.1.308 | Untested | Excluded from the current pilot; no frozen-candidate invocation |
| Codex | 0.1.1 | 0.177.3 | Untested | Excluded from the current pilot; no frozen-candidate invocation |
| Kimi Code | 0.1.0 | 2.10.0 | Limited synthetic pilot only | Two frozen-candidate `find-usage` invocations passed on macOS; all other capabilities and scopes unverified |

Generation tests prove paths, copied content, dependency resolution, and reports. CLI `--version` proves only that a command responded. Neither is a host execution test.

The current evidence qualifies only `weave.design.find-usage` 1.0.0 on macOS 26.5.2 arm64 in the synthetic billing pilot. It does not cover other Core capabilities, Forge, Enterprise, agents, hooks, MCP, integrations, or workflows.

To record evidence, run documented representative scenarios in the actual host and capture host/adapter versions, timestamps, commands, results, and limitations. `Verified` requires successful evidence; `Partial` requires explicit executed coverage and limitations. Do not infer one host's behavior from another.

Kimi path sources: [skills](https://www.kimi.com/code/docs/en/kimi-code-cli/customization/skills.html), [agents](https://www.kimi.com/code/docs/en/kimi-code-cli/customization/agents.html), and [hooks](https://www.kimi.com/code/docs/en/kimi-code-cli/customization/hooks.html). See the [adapter contract](../architecture/adapter-contract.md).
