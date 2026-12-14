# WEAVE architecture decision log

**Date:** 2026-12-11
**Status:** Architecture direction approved by the maintainer through the Task 0.2 decision gates

## Decision summary

| ID | Decision | Status |
|---|---|---|
| WEAVE-001 | Use a layered canonical monorepo | Approved |
| WEAVE-002 | Plan a new WEAVE identity while preserving current distribution during transition | Approved direction; exact name deferred |
| WEAVE-003 | Migrate only a curated public, redistribution-approved subset | Approved |
| WEAVE-004 | Preserve the source plugin tree as external migration input, not target architecture | Approved |
| WEAVE-005 | Core owns every shared implementation | Approved |
| WEAVE-006 | Use declarative capability manifests and stable IDs | Approved |
| WEAVE-007 | Generate distribution from one validated canonical registry | Approved |
| WEAVE-008 | Generate host artifacts through adapters; do not maintain per-host canonical copies | Approved |
| WEAVE-009 | Use tiered execution evidence for compatibility | Approved |
| WEAVE-010 | Include production readiness only as visibly partial | Approved |
| WEAVE-011 | Establish a pinned CI runtime and host-version matrix | Approved |
| WEAVE-012 | Isolate stateful runtimes behind explicit runtime/generator boundaries | Approved |
| WEAVE-013 | Do not carry legacy installers or migration support into the WEAVE clone | Approved; revises the earlier transition-support decision |
| WEAVE-014 | Initial host targets are Claude Code, Codex, and Kimi Code | Approved from project context |

## WEAVE-001 — Layered canonical monorepo

**Decision:** Use `core/`, `forge/`, `enterprise/`, `industry-packs/`, `adapters/`, `packages/`, and isolated `runtimes/` with one registry and shared schemas.

**Alternatives:**

- **Edition-tagged existing plugins:** smaller migration, but leaves public/private ownership and shared-capability boundaries ambiguous.
- **Independent edition repositories/packages:** stronger release isolation, but multiplies registry, dependency, adapter, and compatibility synchronization.

**Rationale:** A monorepo provides atomic cross-edition changes and one adapter/registry contract while retaining clear edition ownership.

**Trade-off:** Migration requires new boundaries and validation rather than simply relabeling current plugins.

## WEAVE-002 — New WEAVE identity

**Decision:** Plan a new WEAVE identity. Preserve the existing marketplace and user installations during source migration.

**Rationale:** WEAVE is a new curated product, not merely a rename of the current dual marketplace.

**Trade-off:** Marketplace naming, ownership, package coordinates, and migration documentation remain to be designed. The exact name is not selected in Task 0.2.

## WEAVE-003 — Curated public subset

**Decision:** Migrate only assets approved for public redistribution. Internal/confidential material is excluded or rewritten through the approved audit process.

**Rationale:** Technical reusability does not establish ownership or public safety.

**Consequence:** WEAVE will not contain all 102 existing skills by default. Skill count is not a release-quality target.

## WEAVE-004 — Self-contained canonical repository

**Decision:** WEAVE has no runtime, build, or installation dependency on an external source repository. Retained generic capabilities use neutral maintainer-owned provenance without organization-specific paths or identifiers.

**Rationale:** Self-contained ownership and provider-neutral configuration prevent accidental coupling to external organizations or installations.

**Consequence:** Generated packages and release evidence must be rebuilt from canonical WEAVE sources alone.

## WEAVE-005 — Core owns shared implementations

**Decision:** Core is the single source for shared capabilities. Forge and Enterprise depend on Core but not on each other. Industry packs contain knowledge only.

**Alternatives:** Duplicate shared skills per edition or add a fourth physical Shared tree.

**Rationale:** Direct Core ownership makes dependency direction and maintainability unambiguous; “shared” is a consumption relationship rather than another edition.

**Trade-off:** Some capabilities need splitting into shared Core behavior and edition-specific extensions.

## WEAVE-006 — Declarative capability manifests and stable IDs

**Decision:** Every skill, agent, workflow, integration, runtime, industry pack, and bundle has validated machine-readable metadata and a stable ID.

**Rationale:** Prose-only dependencies cannot support reliable resolution, compatibility reporting, or registry generation.

**Identity rule:** Official IDs use `weave.<domain>.<name>`; community IDs use `<publisher>.<domain>.<name>`. Edition ownership is metadata, not part of the ID.

**Trade-off:** Phase 2 must define schemas without inventing complexity unsupported by actual hosts.

## WEAVE-007 — One validated canonical registry

**Decision:** Generate root/edition registries and catalogs from validated manifests. The website becomes a consumer.

**Alternative:** Continue direct website scanning of plugin directories and host manifests.

**Rationale:** Direct scanning cannot accurately represent dependencies, provenance, runtime-generated agents, public eligibility, or execution evidence.

**Trade-off:** Registry generation and consistency tests become required infrastructure.

## WEAVE-008 — Host adapters, not host copies

**Decision:** Adapters generate native artifacts and fallbacks from canonical definitions. They own host-specific tool names, lifecycle events, permissions, and configuration.

**Rationale:** Independent per-host Markdown copies drift and make discovery look like behavioral parity.

**Consequence:** Unsupported agents/hooks/MCP features require explicit sequential/manual fallbacks or an Unsupported state. Canonical content cannot grant itself host permissions.

## WEAVE-009 — Tiered execution evidence

**Decision:** Compatibility states are Verified, Partial, Unsupported, and Untested, recorded per capability/adapter/host/host-version.

**Rationale:** Structural validation does not prove installed-host behavior.

**Consequence:** WEAVE must record executed scenarios, versions, limitations, and skipped integrations. CI passing alone is insufficient for Verified.

## WEAVE-010 — Organization-specific operational suites are excluded

**Decision:** Do not include organization-bound production readiness, deployment, or incident-response implementations in canonical WEAVE.

**Rationale:** Provider-neutral evaluation and POC-transition capabilities can remain generic without preserving internal operational standards or dependencies.

**Consequence:** WEAVE never claims production assurance from synthetic evaluation or demonstration success.

## WEAVE-011 — Pinned CI matrix

**Decision:** Use explicit Node, Python, OS, adapter, and host versions in CI and compatibility records. Record additional runtime requirements only for admitted optional packages.

**Rationale:** The Task 0.1 full suite could not run under the local Node 20/Bats-missing environment, demonstrating the need for reproducible prerequisites.

**Trade-off:** CI setup is more involved, and upgrades require deliberate compatibility review.

## WEAVE-012 — Isolated stateful runtimes

**Decision:** Optional stateful platforms remain isolated runtime packages with explicit source owners, generated outputs, state formats, native dependencies, and reproducible generation/replay.

**Alternatives:** Flatten runtime skills into Core or treat generated host outputs as canonical sources.

**Rationale:** Stateful correctness depends on hooks, locks, transactions, provenance, and generator behavior that a Markdown-only model cannot represent.

**Consequence:** Runtime admission and migration require separate approval and cannot ride on ordinary skill validation.

## WEAVE-013 — No legacy support in the WEAVE clone

**Decision:** Do not ship standalone legacy installers, instruction-link migration, or compatibility paths in WEAVE. No adapter must preserve them.

**Rationale:** WEAVE is a clone/new distribution. Existing users remain on the original repository and installations, which are unaffected by WEAVE's target layout.

**Consequence:** The source tree is retained only for migration provenance. No legacy behavior is deleted from the original repository and no existing installation is changed.

**Revision:** This supersedes the earlier decision to support legacy paths through the transition.

## WEAVE-014 — Three initial hosts

**Decision:** Design initially for Claude Code, Codex, and Kimi Code. Future hosts use the same adapter contract.

**Rationale:** This matches the project scope and avoids claiming universal harness support without evidence.

**Consequence:** Each host requires its own capability inspection, generated-output tests, and recorded-version execution evidence. Kimi support must not be inferred from Claude or Codex behavior.

## Deferred decisions

The following are intentionally not decided in Task 0.2:

- Exact WEAVE marketplace/package names and ownership metadata.
- Asset-by-asset redistribution and confidentiality classifications.
- Final manifest fields, JSON schemas, and directory-level metadata serialization.
- Exact P0/P1/P2 skill migration backlog.
- Exact host, Node, Python, Bats, and OS versions in the CI matrix.
- Final CLI command behavior and lockfile location.
- Whether each existing runtime is admitted into public WEAVE.
- Any future optional runtime beyond the current provider-neutral release scope.

## Implementation gates

1. Complete Task 0.3 governance before treating any asset as publicly approved.
2. Complete Phase 1 and approve the migration backlog before moving skills.
3. Complete Phase 2 standards/validator before generating a production registry.
4. Migrate approved P0 Core capabilities before building broad edition catalogs.
5. Build Forge and Enterprise incrementally against stable Core interfaces.
6. Implement initial adapters and verify each host independently.
7. Release only with reproducible artifacts, explicit limitations, and evidence-backed compatibility.
