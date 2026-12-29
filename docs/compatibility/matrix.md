# Compatibility matrix

WEAVE is the first product version and has no predecessor-compatibility layer. Canonical compatibility remains **Untested** overall.

| Host | Adapter | Recorded host version | Execution status | Important limitations |
|---|---|---|---|---|
| Claude Code | 0.1.0 | 2.1.308 | Untested | No current scoped candidate invocation |
| Codex | 0.1.1 | 0.177.3 | Untested | No current scoped candidate invocation |
| Kimi Code | 0.1.0 | 2.10.0 | Scoped synthetic qualification only | `ontology-generator`, `automation-test`, and `find-usage` on macOS; exact candidate binding is recorded externally |

Generation tests prove paths, copied content, dependency resolution, and reports. CLI `--version` proves only that a command responded. Neither is a host execution test.

The v0.1.1 support scope is limited to `weave.industry.ontology-generator`, `weave.quality.automation-test`, and `weave.design.find-usage` 1.0.0 on Kimi Code 2.10.0/macOS using synthetic scenarios. Exact source and candidate identities, two runs per capability, and limitations belong to the external qualification record. This scope does not cover other Core capabilities, Forge, Enterprise, agents, hooks, MCP, integrations, workflows, production providers, or other platforms.

To record evidence, run documented representative scenarios in the actual host and capture host/adapter versions, timestamps, commands, results, and limitations. `Verified` requires successful evidence; `Partial` requires explicit executed coverage and limitations. Do not infer one host's behavior from another.

Kimi path sources: [skills](https://www.kimi.com/code/docs/en/kimi-code-cli/customization/skills.html), [agents](https://www.kimi.com/code/docs/en/kimi-code-cli/customization/agents.html), and [hooks](https://www.kimi.com/code/docs/en/kimi-code-cli/customization/hooks.html). See the [adapter contract](../architecture/adapter-contract.md).
