# Compatibility report

**Release decision input:** NO-GO  
**Fully verified hosts:** 0  
**Canonical compatibility:** Untested overall pending independent review

| Host | Version and adapter | Discovery evidence | Actual execution result | Current scope |
|---|---|---|---|---|
| Claude Code | 2.1.308, adapter 0.1.0 | Generated plugin installed; discovery unproven | `/find-usage` stopped with Not logged in; zero tokens/cost | Untested |
| Codex | 0.177.3, adapter 0.1.1 | 24 native project skills listed from `.agents/skills` | `$weave:find-usage` returned the expected production definition/invocation with file/line evidence | Representative Core evidence only |
| Kimi Code | 2.10.0, adapter 0.1.0 | Native `/skill:find-usage` accepted with generated skills | Real Grep/Read calls returned the expected production definition/invocation | Representative Core evidence only |

Codex and Kimi therefore have equivalent intended outcomes for the same controlled Core scenario, with different native invocation and tool behavior. This is not complete cross-host acceptance: identical wording is unnecessary, but independent output review and all remaining scenarios are still required.

No other Core capability, Forge, Enterprise, workflow, agent, hook, MCP integration, or permission behavior is verified. Generated file equality alone is not execution evidence. Claude remains authentication-blocked.

The maintainer may approve a limited support statement after independent review, or delay release for broader qualification. No host may be advertised as fully Verified from the current evidence. See `evidence/claude-code/`, `evidence/codex/`, `evidence/kimi-code/`, and `docs/compatibility/matrix.md`.
