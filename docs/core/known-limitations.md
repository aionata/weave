# Core known limitations

## Verification and maturity

- Core capabilities are Verified only on Claude Code 2.1.308 and Kimi Code 2.10.0 on macOS arm64 with synthetic scenarios.
- Codex compatibility remains Untested.
- The suite validates manifests, dependencies, registry generation, installation safety, and representative local behavior. It does not by itself prove installed-host discovery or execution.
- Not every declarative scenario has a dedicated executable runner.
- No live MCP, GitHub, GitLab, Snyk, browser, deployment, or external-provider result is claimed.

## Runtime and integration limitations

- `create-mr` and `fix-mr` declare provider operations and fallbacks but have no live create/comment/readback evidence.
- `snyk-js` requires an authenticated Snyk installation; missing CLI/auth means no scan occurred.
- `python-lint-fix` requires Ruff or uv in the target project.
- `qa-plan` is a manual browser plan, not proof that QA steps ran.
- Sequential review does not provide independent subagent context and must disclose that limitation.
- Dockerfile guidance has not built or run a container image.

## Coverage and provider boundaries

- Organization-specific operational workflows, private packages, internal runtimes, and source-linked backlogs are excluded.
- External behavior uses provider-neutral operation contracts and configurable MCP/plugin adapters with a no-provider fallback.
- Forge and Enterprise capabilities are separate implemented editions; they are not implied Core coverage.
- Proposed generic capabilities remain visibly unimplemented.

## Distribution limitations

- Compatibility evidence must be recorded per capability, adapter, host, and host version.
- Ownership and MIT licensing are approved through the recorded maintainer declaration; independent legal review is not claimed.
- WEAVE is self-contained and has no external source-repository dependency.
- Public release remains subject to a frozen commit, evidence review, and maintainer approval.
