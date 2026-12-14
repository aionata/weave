# Claude Code qualification report

**Baseline verified:** Claude Code 2.1.308  
**Overall:** BLOCKED_AUTHENTICATION  
**Compatibility:** Untested

A generated plugin with 27 resolved Core/Forge/Enterprise capabilities was installed through the AET CLI into a disposable directory. The plugin manifest and files exist; no unrelated settings, MCP configuration, or session persistence was enabled.

The actual invocation used `/find-usage` with a controlled repository, `--plugin-dir`, empty setting sources, strict empty MCP configuration, read/search-only tools, `dontAsk`, no session persistence, JSON logs, and a $0.75 budget cap. Claude exited 1 before model/skill execution with `Not logged in · Please run /login`. The log records zero input/output tokens and zero cost.

Therefore:

- Skill discovery is not proven.
- Core, Forge and Enterprise execution did not occur.
- Agents, hooks, integrations, permissions and recovery are unverified.
- No capability is marked Verified or Partial.
- Tasks 8.3.2–8.3.5 remain blocked pending an authorized authenticated disposable environment.

Evidence: `environment.json`, `installation/installation-output.json`, `logs/core-find-usage.json`, and `results.json`. No login was attempted and no credentials were requested or stored.
