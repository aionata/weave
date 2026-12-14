# Codex WEAVE qualification report

**Host:** Codex CLI 0.177.3  
**Adapter:** 0.1.1  
**Result:** CURRENT_WEAVE_CORE_SKILL_PASSED_PENDING_INDEPENDENT_REVIEW  
**Canonical compatibility:** Untested overall

The adapter generates `.agents/skills/` and points `.codex-plugin/plugin.json` to that path. Codex's model-visible catalog listed 24 WEAVE skills, including `weave:find-usage`.

`$weave:find-usage` ran in a disposable WEAVE workspace with read-only sandbox, ephemeral session state, and user config/rules disabled. It returned the production definition at `billing.py:1` and invocation at `billing.py:6`, with test code excluded. Duration was 14.231 seconds and exit code was 0.

Evidence: `weave-qualified-results.json`, `logs/weave-discovery-summary.json`, and `logs/weave-find-usage.jsonl`.

Only `weave.design.find-usage` passed. Other Core skills, Forge, Enterprise, agents, hooks, MCP and integrations remain unverified. The frozen WEAVE commit and independent review are still required.

Original AET-era results and raw logs remain preserved in `qualified-results.json` and older log files as historical evidence, not as current package verification.
