# Kimi Code adapter

Generates documented project paths `.kimi-code/skills/` and `.kimi-code/agents/`. Skills use native `/skill:<name>` invocation. Workflows retain sequential fallbacks. Hooks are not installed into projects; official documentation restricts them to user configuration or local plugins.

## Qualification evidence

Kimi Code **2.10.0** used the existing managed OAuth model `kimi-code/k3.1-pro` without login or credential changes. Native `/skill:find-usage` completed successfully with a read-only agent, producing real Grep/Read calls and the expected production definition/invocation. See `tests/host-execution/kimi-code/weave-qualified-results.json`.

This is representative Core evidence only. Canonical compatibility remains **Untested** pending independent review; other skills, Forge, Enterprise, agents, hooks, MCP and integrations are not verified.

Sources: [skills](https://www.kimi.com/code/docs/en/kimi-code-cli/customization/skills.html), [agents](https://www.kimi.com/code/docs/en/kimi-code-cli/customization/agents.html), [hooks](https://www.kimi.com/code/docs/en/kimi-code-cli/customization/hooks.html).
