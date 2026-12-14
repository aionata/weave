# Kimi Code WEAVE qualification report

**Host:** Kimi Code 2.10.0  
**Adapter:** 0.1.0  
**Model:** `kimi-code/k3.1-pro` through existing managed OAuth  
**Result:** CURRENT_WEAVE_CORE_SKILL_PASSED_PENDING_INDEPENDENT_REVIEW  
**Canonical compatibility:** Untested overall

The generated WEAVE workspace used `.kimi-code/skills` and native `/skill:find-usage`. The invocation used a read-only agent limited to Read/Grep/Glob and completed with exit 0 in 12.594 seconds.

The event stream records real Grep and Read calls. The result identifies the production definition at `billing.py:1-2` and invocation at `billing.py:6`, with no other repository references.

Evidence: `weave-qualified-results.json` and `logs/weave-find-usage.jsonl`.

Only `weave.design.find-usage` passed. Other Core skills, Forge, Enterprise, agents, hooks, MCP and integrations remain unverified. The frozen WEAVE commit and independent review are still required.

Original AET-era results and raw logs remain preserved in `qualified-results.json` and older log files as historical evidence, not as current package verification.
