# Enterprise capability map

**Machine-readable source:** `enterprise/catalog.json`

## Status meanings

- **Core reuse:** implemented Core capability available for composition.
- **Proposed new build:** generic identified gap only; not implemented or committed.
- Organization-specific source candidates and operational runtimes are excluded.

## Capability matrix

| Category | Core reuse | Proposed new-build coverage |
|---|---|---|
| Enterprise discovery | `weave.context.context-audit`, `weave.design.find-usage`, `weave.design.review-design-doc` | problem-framing, stakeholder-analysis, current-state-assessment, process-mapping, automation-opportunity |
| Requirements and process analysis | `weave.design.review-design-doc`, `weave.design.find-usage`, `weave.testing.generate-tests` | requirements-engineering, process-analysis, constraint-analysis, feasibility-analysis |
| Solution architecture | `weave.design.review-design-doc`, `weave.design.design-patterns`, `weave.design.find-usage`, `weave.testing.test-output-to-logfile` | system-context, hld-lld, integration-design, security-boundaries, adr-tradeoffs |
| Agentic and AI solutions | `weave.testing.generate-tests`, `weave.testing.incremental-development`, `weave.review.review-for-regressions` | automation-pattern-selection, agent-responsibilities, orchestration-memory, human-guardrails, evaluation-observability |
| POC engineering | `weave.testing.incremental-development`, `weave.testing.tdd-failing-test`, `weave.testing.tdd-make-it-pass`, `weave.testing.tdd-refactor`, `weave.testing.test-output-to-logfile` | scope-success-criteria, scaffolding, integrations, testing-evaluation, demo-handover |
| Enterprise integrations | `weave.forge.github`, `weave.forge.gitlab`, `weave.testing.test-output-to-logfile`, `weave.review.review-for-regressions` | rest-graphql, oauth-service-auth, webhooks-events, data-mapping, retry-rate-limit, contract-testing |
| Solution evaluation | `weave.testing.generate-tests`, `weave.testing.test-output-to-logfile`, `weave.review.review-for-regressions`, `weave.design.review-design-doc` | functional-reliability, security-auditability, cost-outcomes, roi-tco, datasets-thresholds |
| Presales and proposals | `weave.design.review-design-doc`, `weave.quality.qa-plan`, `weave.testing.test-output-to-logfile` | rfp-extraction, compliance-matrix, technical-proposal, estimation-vendor, demo-objections |
| Production transition | `weave.testing.clean-changed-files`, `weave.review.review-for-regressions`, `weave.platform.dockerfile-guidelines`, `weave.testing.test-output-to-logfile` | poc-production-gap, security-scalability, deployment-observability, runbooks-handover |
| Solution accelerators | `weave.design.design-patterns`, `weave.testing.generate-tests`, `weave.platform.dockerfile-guidelines` | reference-architecture, poc-template, evaluation-harness, connector-framework, demo-pack |

## Composition boundary

Forge and Enterprise consume Core by stable ID and version range. They do not depend on each other or on external organization-specific implementations. External providers use configurable MCP/plugin contracts with no-provider fallbacks.

The implemented capability and workflow lists in the machine-readable catalogue are authoritative. Proposed capabilities remain visibly unimplemented.

## Implemented connectors

- `weave.integration.rest-connector`: reusable vendor-neutral REST transport, authentication, retry and mapping contracts.
- `weave.integration.graphql-connector`: reusable GraphQL operations and contract tests.
- `weave.integration.microsoft-graph-connector`: read-only Microsoft Graph profile/message access with OAuth injection and origin-restricted pagination.
