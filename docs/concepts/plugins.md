# Plugins

A plugin is a generated bundle of the skills you select, plus their dependencies, in the layout your host expects. You maintain one copy of each capability, not one per assistant.

| Host | Generated files |
|---|---|
| Claude Code | `skills/` and `.claude-plugin/plugin.json` |
| Codex | `.agents/skills/` and `.codex-plugin/plugin.json` |
| Kimi Code | `.kimi-code/skills/` and `.kimi-code/agents/` |

Do not edit generated files. Change the capability and generate again.

See [plugin development](../plugin-development/README.md), the [adapter contract](../architecture/adapter-contract.md) and [CLI commands](../cli/commands.md).
