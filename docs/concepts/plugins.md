# Plugins and composition

WEAVE capabilities are the canonical source. A plugin is a generated host-distribution bundle containing selected skills and their required dependencies, not an independent copy of skill content. This avoids maintaining one implementation per coding assistant.

Claude Code generation includes `.claude-plugin/plugin.json` and `skills/`. Codex generation includes `.agents/skills/` and `.codex-plugin/plugin.json` with `skills: "./.agents/skills"`, discovered as namespaced project skills by Codex 0.177.3. Kimi Code generation uses documented project discovery under `.kimi-code/skills/` and `.kimi-code/agents/` rather than inventing a plugin manifest.

Select individual capabilities or edition defaults through the CLI. The generator resolves required capabilities, includes workflow stage dependencies, emits integration contracts without credentials, and reports unsupported features and sequential fallbacks.

A plugin manifest describes distribution metadata; it does not replace each capability manifest or prove host compatibility. Generated plugin files must not be edited manually. Change canonical content or adapter generation and rebuild.

See [plugin development](../plugin-development/README.md), [adapter architecture](../architecture/adapter-contract.md), and [CLI commands](../cli/commands.md).
