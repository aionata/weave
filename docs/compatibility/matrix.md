# Compatibility matrix

All canonical capability compatibility states remain **Untested** pending independent review. Representative `weave.design.find-usage` execution has passed on Codex and Kimi, but no canonical capability status has been upgraded and no broader host support is claimed.

| Host | Adapter | Native output | Detected host version | Execution status | Important limitations |
|---|---|---|---|---|---|
| Claude Code | 0.1.0 | `skills/`, `.claude-plugin/plugin.json`, `agents/` when selected | 2.1.308 | Untested | No WEAVE host invocation executed; integrations and permissions need user review |
| Codex | 0.1.1 | `.agents/skills/`, `.codex-plugin/plugin.json` | 0.177.3 | Untested overall | Representative `weave:find-usage` execution passed; independent review and all remaining capability scenarios are pending |
| Kimi Code | 0.1.0 | `.kimi-code/skills/`, `.kimi-code/agents/` | 2.10.0 | Untested overall | Representative `/skill:find-usage` execution passed; independent review and remaining scenarios are pending |

Generation tests prove paths, copied content, dependency resolution, and reports. CLI `--version` proves only that a command responded. Neither is a host execution test.

To record evidence, run documented representative scenarios in the actual host, capture host and adapter versions, timestamp, commands, results, and limitations, then submit them for maintainer review. `Verified` requires successful evidence; `Partial` requires explicit executed coverage and limitations. Do not infer one host's behavior from another.

Kimi path sources: [skills](https://www.kimi.com/code/docs/en/kimi-code-cli/customization/skills.html), [agents](https://www.kimi.com/code/docs/en/kimi-code-cli/customization/agents.html), and [hooks](https://www.kimi.com/code/docs/en/kimi-code-cli/customization/hooks.html). See the [adapter contract](../architecture/adapter-contract.md).
