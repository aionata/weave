# Codex adapter

Adapter version **0.1.1** generates `.agents/skills/` and `.codex-plugin/plugin.json` with `skills: "./.agents/skills"`. Codex 0.177.3 exposes these as namespaced project skills such as `weave:find-usage`. Agents and hooks use documented manual/sequential fallbacks; workflows retain durable artifacts and integrations remain credential-free.

## Qualification evidence

A project-local Codex CLI **0.177.3** was used without changing the global CLI or login. `debug prompt-input` proved discovery of 24 WEAVE skills. `$weave:find-usage` then executed successfully in an ephemeral read-only session with user config/rules disabled, returning the expected production definition and invocation. See `tests/host-execution/codex/weave-qualified-results.json`.

This is representative Core evidence only. Canonical compatibility remains **Untested** pending independent review; Core as a whole, Forge, Enterprise, agents, hooks and integrations are not verified.
