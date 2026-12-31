# Kimi Code adapter

Generates documented project paths `.kimi-code/skills/` and `.kimi-code/agents/`. Skills use native `/skill:<name>` invocation. Workflows retain sequential fallbacks. Hooks are not installed into projects; official documentation restricts them to user configuration or local plugins.

All 75 canonical capabilities are Verified on Claude Code 2.1.308 and Kimi Code 2.10.0 (adapter 0.1.0) on macOS arm64, against synthetic scenarios and fake providers on the initial v1.0.0 internal candidate. Claude Code: all 120 declared scenarios passed, one session each (three after a rerun that followed two test-check fixes and one clarified field). Kimi Code: two sessions per capability. Records are held in the external qualification package, not in this repository. Codex, Linux, Windows, live providers, and production use remain Untested.

Sources: [skills](https://www.kimi.com/code/docs/en/kimi-code-cli/customization/skills.html), [agents](https://www.kimi.com/code/docs/en/kimi-code-cli/customization/agents.html), [hooks](https://www.kimi.com/code/docs/en/kimi-code-cli/customization/hooks.html).
