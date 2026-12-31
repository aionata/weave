# Codex adapter

Adapter version **0.1.1** generates `.agents/skills/` and `.codex-plugin/plugin.json` with `skills: "./.agents/skills"`. Codex 0.177.3 exposes these as namespaced project skills such as `weave:find-usage`. Agents and hooks use documented manual/sequential fallbacks; workflows retain durable artifacts and integrations remain credential-free.

Compatibility remains **Untested**: no current-candidate Codex execution has been recorded, and CLI discovery checks are not execution evidence. Any future host qualification is recorded in the external qualification package, not in this tree.
