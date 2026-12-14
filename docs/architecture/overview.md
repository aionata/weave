# WEAVE architecture overview

**Status:** Approved architecture direction for Task 0.2
**Date:** 2026-12-11
**Scope:** Target design only; no implementation or skill migration is authorized by this document

## Purpose

The WEAVE (WEAVE) is a curated, public ecosystem of reusable engineering capabilities for AI coding assistants. It reorganizes approved source material into three products:

- **WEAVE Core:** shared engineering skills, agents, workflows, integrations, standards, references, and scripts.
- **WEAVE Forge:** product, full-stack, startup, consulting, and software-delivery capabilities.
- **WEAVE Enterprise:** enterprise discovery, solution architecture, agentic solutions, POC engineering, integrations, evaluation, presales, and production transition.

WEAVE uses a **layered canonical monorepo**. One validated registry describes capabilities, editions compose those capabilities without copying them, and host adapters generate native artifacts for Claude Code, Codex, and Kimi Code initially.

## Architectural principles

1. Every capability has one authoritative source and one stable identity.
2. Shared implementations belong to Core, regardless of how many editions consume them.
3. Forge and Enterprise own specialized capabilities, not copies of Core.
4. Workflows compose capability references; they do not embed duplicate skill procedures.
5. Industry packs provide domain knowledge and evaluation assets, not implementation skills.
6. Canonical content is host-neutral wherever the capability permits.
7. Host-specific syntax, lifecycle behavior, and packaging belong to adapters or isolated runtimes.
8. Dependencies, credentials, fallbacks, maturity, provenance, and compatibility are explicit.
9. Verified compatibility requires execution evidence against recorded host versions.
10. Public distribution includes only content approved through confidentiality and ownership review.
11. Generated artifacts are never authoritative sources.
12. WEAVE does not carry legacy standalone installers or migration support from the source clone.

## System context

```mermaid
flowchart LR
    subgraph Source["Authoritative WEAVE sources"]
        Core["WEAVE Core"]
        Forge["WEAVE Forge"]
        Enterprise["WEAVE Enterprise"]
        Packs["Industry packs"]
        Runtimes["Isolated optional runtimes"]
    end

    Source --> Validator["Schemas + validator"]
    Validator --> Registry["Validated canonical registry"]
    Registry --> Resolver["Dependency and edition resolver"]
    Resolver --> Adapters["Host adapters"]
    Adapters --> Claude["Claude Code artifacts"]
    Adapters --> Codex["Codex artifacts"]
    Adapters --> Kimi["Kimi Code artifacts"]
    Registry --> Catalogs["Catalogs + website"]
    Registry --> CLI["WEAVE CLI install plan + lockfile"]
    CLI --> Adapters

    PriorWork["Maintainer-owned prior implementations"] -. neutral provenance .-> Source
```

WEAVE has no runtime, build, or installation dependency on an external source repository. Retained generic capabilities use neutral maintainer-owned provenance; organization-specific implementations and links are outside the release.

## Logical components

| Component | Responsibility | Must not own |
|---|---|---|
| Core | General reusable engineering capabilities and shared standards | Product-specific or customer-specific specializations |
| Forge | Product and software-delivery capabilities | Copies of shared Core procedures |
| Enterprise | Enterprise solution-engineering capabilities | Forge/Core duplicates or assumed customer facts |
| Industry packs | Glossaries, processes, reference architectures, synthetic scenarios, evaluation data | Implementation skills or compliance claims |
| Capability registry | Validated identities, metadata, versions, dependencies, maturity, provenance, compatibility | Hand-maintained copies of manifest data |
| Workflow definitions | Ordered composition, gates, failure handling, recovery, outputs | Hidden implementations of referenced skills |
| Host adapters | Native generation, capability detection, fallbacks, compatibility reporting | Canonical engineering knowledge |
| Optional runtimes | Stateful execution requiring engines, generators, locks, or durable state | Untracked edits to generated host output |
| Validator and CLI | Validation, selection, resolution, preview, install/update/remove, diagnostics | Silent repair or unapproved configuration writes |
| Catalog/website | Searchable view over validated registry data | Independent compatibility or ownership claims |

## Physical repository structure

The target layout is:

```text
core/
├── skills/<domain>/<capability>/
├── agents/
├── workflows/
├── integrations/
├── references/
├── scripts/
├── standards/
└── registry.json                 # generated edition index

forge/
├── skills/
├── agents/
├── workflows/
├── integrations/
└── catalog.json                  # generated

enterprise/
├── skills/
├── agents/
├── workflows/
├── integrations/
└── catalog.json                  # generated

industry-packs/<pack>/
runtimes/<runtime>/               # optional isolated, provider-neutral engines if admitted
adapters/<host>/
packages/
├── validator/
└── cli/
schemas/
templates/
catalogs/
tests/
docs/
registry.json                     # generated root registry
```

Exact per-capability file formats are defined by Tasks 2.1–2.3. The architecture expects colocated machine-readable metadata and content, with scripts, references, examples, and tests kept within the owning capability boundary unless Core deliberately owns a shared asset.

WEAVE is self-contained. Organization-specific source trees, packages, and installation surfaces are not compatibility layers or release packages.

## Ownership and dependency direction

Allowed implementation dependencies flow toward shared ownership:

```mermaid
flowchart BT
    Forge --> Core
    Enterprise --> Core
    Packs -. knowledge and evaluation references .-> Core
    ForgePacks["Forge workflows"] -. may use .-> Packs
    Enterprise -. may use .-> Packs
    Runtimes -. declared composition .-> Core
```

Core must not depend on Forge or Enterprise. Forge and Enterprise must not depend on each other's implementations; a genuinely shared capability is promoted to Core. Industry packs may declare compatible workflows and evaluation targets but must not contain copies of their procedures.

Dependencies are resolved by stable capability ID and semantic-version constraint. Required dependencies stop installation when unresolved. Optional dependencies require a documented fallback or an explicitly unavailable result. Cycles are validation errors.

## Distribution and execution flow

1. Authors edit canonical capabilities, not generated host artifacts.
2. Validation checks structure, references, dependencies, provenance, and unsupported claims.
3. The registry is generated only from validated manifests.
4. A user selects editions or individual capabilities and a target host.
5. The resolver computes a dependency-closed install plan and records exact versions in a lockfile.
6. The CLI previews every proposed file/configuration change; approval precedes writes.
7. The selected adapter generates native artifacts and reports unsupported or partial surfaces.
8. Host evidence updates the compatibility matrix independently of structural validation.
9. Catalogs and the website consume the same validated registry.

No adapter may rewrite a canonical skill to make it fit a host. Unsupported agents become sequential/manual steps where safe; unsupported hooks become explicit preflight or user instructions; unavailable integrations are reported, never simulated.

## Runtime boundary

Stateful platforms cannot be represented faithfully as plain Markdown skills. They remain optional, independently maintainable runtime packages with:

- Explicit source owners and generated-output declarations.
- Reproducible generation/replay and behavioral tests.
- Separate runtime, adapter, and package versions.
- Explicit durable-state, locking, credential, and host-lifecycle requirements.
- Provider-neutral configuration and no organization-specific dependency.

Admission requires independent ownership, security, runtime and redistribution review.

## Extension and contribution model

WEAVE is curated. A contribution must include:

- Stable identity, purpose, scope, and owning edition.
- Dependencies, integrations, credentials, and fallbacks.
- Provenance, licensing, and ownership confirmation.
- Examples, validation criteria, and executable tests for behavior.
- Host support claims and actual evidence, or `Untested` status.
- Maintainer review before registry inclusion.

Community capabilities use publisher namespaces and cannot automatically become official or Verified. Industry packs follow the same review model and must label synthetic content and jurisdiction-specific review needs.

## Alternatives considered

| Approach | Benefit | Cost | Decision |
|---|---|---|---|
| Layered canonical monorepo | One registry, consistent adapters, clear edition ownership, atomic cross-edition changes | Requires deliberate migration and repository boundaries | **Selected** |
| Edition-tagged existing plugins | Least structural movement | Proprietary/public separation remains difficult; Core ownership and runtime boundaries stay ambiguous | Rejected as target architecture |
| Independent edition repositories/packages | Strong release and permission isolation | Registry synchronization, dependency resolution, and adapter releases become substantially harder | Rejected for initial WEAVE |

Detailed decisions and trade-offs are recorded in `decision-log.md`.

## Current implementation and release sequence

1. Maintain governance, security, contribution, confidentiality, and IP rules.
2. Validate canonical schemas, maturity rules, and dependencies.
3. Preserve Core as the shared implementation boundary and generate the registry from validated manifests.
4. Maintain Forge and Enterprise through stable Core interfaces and validated workflows.
5. Generate host adapters and catalogues through the shared adapter contract.
6. Complete release qualification, platform-scope decisions, evidence review, and maintainer approval before publication.

Organization-specific migrations, new capabilities, and unbuilt readiness checks are outside the current release-closure scope.

## Non-goals for this architecture task

- Selecting the final WEAVE marketplace/package name.
- Defining final JSON schemas or CLI commands.
- Classifying all 102 existing skills.
- Implementing adapters, a registry, or a CLI.
- Claiming compatibility with any host version.
- Removing legacy surfaces from the original repository or changing existing installations.
- Adding organization-specific operational runtimes or readiness checks.
