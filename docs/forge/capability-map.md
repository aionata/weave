# Forge capability map

**Machine-readable source:** `forge/catalog.json`

## Status meanings

- **Core reuse:** implemented Core capability available for composition.
- **Proposed new build:** generic identified gap only; not implemented or committed.
- Organization-specific source candidates and operational runtimes are excluded.

## Capability matrix

| Category | Core reuse | Proposed new-build coverage |
|---|---|---|
| Project discovery | `weave.context.context-audit`, `weave.design.find-usage`, `weave.design.review-design-doc` | client-brief-analysis, clarification-questions, scope-estimation, problem-validation |
| Requirements and specifications | `weave.design.review-design-doc`, `weave.design.design-patterns`, `weave.design.find-usage` | prd, personas-journeys, functional-nfr, mvp-prioritization, user-story-acceptance |
| Product engineering | `weave.testing.incremental-development`, `weave.design.design-patterns`, `weave.testing.tdd-failing-test`, `weave.testing.tdd-make-it-pass`, `weave.testing.tdd-refactor` | architecture, mvp-scope, analytics-plan, release-plan |
| Frontend engineering | `weave.design.find-usage`, `weave.testing.generate-tests`, `weave.quality.qa-plan` | architecture, implementation, accessibility, design-system |
| Backend and API engineering | `weave.design.find-usage`, `weave.design.refactor`, `weave.review.review-for-regressions`, `weave.testing.incremental-development` | architecture, api-contracts, authentication-authorization, background-jobs, caching |
| Database engineering | `weave.review.review-for-regressions`, `weave.design.find-usage`, `weave.testing.generate-tests` | schema-design, migrations, query-performance, data-safety |
| AI application engineering | `weave.testing.incremental-development`, `weave.testing.generate-tests`, `weave.design.review-design-doc` | feasibility, llm-integration, rag, tool-calling, evaluation, cost-latency |
| Testing and QA | `weave.testing.clean-changed-files`, `weave.testing.incremental-development`, `weave.testing.test-output-to-logfile`, `weave.testing.fix-test-contexts`, `weave.testing.generate-tests`, `weave.testing.tdd-failing-test`, `weave.testing.tdd-make-it-pass`, `weave.testing.tdd-refactor`, `weave.quality.qa-plan`, `weave.review.review-your-work` | strategy, e2e, coverage-evaluation, regression-gates |
| Security | `weave.review.review-for-regressions`, `weave.quality.snyk-js`, `weave.git.git-commit` | application-review, threat-model, secrets-supply-chain, secure-defaults |
| Platform and DevOps | `weave.platform.dockerfile-guidelines`, `weave.git.create-mr`, `weave.testing.clean-changed-files` | infrastructure-design, ci-pipeline, environment-configuration, observability |
| Deployment and reliability | `weave.testing.clean-changed-files`, `weave.testing.test-output-to-logfile`, `weave.git.create-mr`, `weave.review.review-for-regressions` | planning, rollback-recovery, readiness, runbooks |
| Client delivery and documentation | `weave.design.review-design-doc`, `weave.quality.qa-plan`, `weave.testing.test-output-to-logfile` | estimation-proposal, documentation, demo-package, client-handover |

## Composition boundary

Forge and Enterprise consume Core by stable ID and version range. They do not depend on each other or on external organization-specific implementations. External providers use configurable MCP/plugin contracts with no-provider fallbacks.

The implemented capability and workflow lists in the machine-readable catalogue are authoritative. Proposed capabilities remain visibly unimplemented.
