# Core, Forge, and Enterprise

**Status:** Approved capability ownership model
**Scope:** Edition responsibilities and reuse rules; individual skill classification occurs in Task 1.2

## Ownership rule

A capability's edition is determined by its intended user and primary responsibility, not by where its source currently lives or how many editions might use it.

There is one physical implementation of every capability. “Shared” describes consumption, not a fourth source tree. If Forge and Enterprise need the same implementation, Core owns it.

## Edition boundaries

| Edition | Primary users | Owns | Does not own |
|---|---|---|---|
| **Core** | All engineering users | Git/review/testing workflows, software design, repository understanding, reusable quality practices, shared agents/integrations, common standards | Product discovery deliverables, consulting handover, presales, customer-specific solution patterns |
| **Forge** | Product engineers, full-stack developers, founders, consultants | Product discovery, requirements, MVP delivery, full-stack/AI application engineering, client delivery, deployment preparation | Generic Git/TDD/review implementations, enterprise presales and production-transition frameworks |
| **Enterprise** | Solutions engineers/architects, AI automation architects, enterprise consultants | Enterprise discovery, solution architecture, agentic-solution evaluation, POC engineering, enterprise connectors, business value, presales, production transition | Generic implementation skills, startup/client workflows, unsupported customer claims |
| **Industry packs** | Domain solution teams | Terminology, process knowledge, typical systems, integration patterns, reference architectures, KPIs, discovery questions, synthetic scenarios, evaluation datasets | Executable implementations, certifications, jurisdiction-neutral legal/compliance claims |
| **Optional runtimes** | Users of a specific execution platform | Engines, durable state, locking, lifecycle orchestration, generators, runtime-specific skills | Arbitrary duplication of Core skills or direct edits to generated output |

## Reuse patterns

### Direct reuse

An edition workflow references a Core capability ID and a compatible version range. The Core implementation remains in Core and appears in the resolved install plan.

Example: a Forge client-delivery workflow references Core TDD, diff analysis, review, and changed-file validation capabilities.

### Specialized extension

An edition capability adds domain inputs, decision rules, outputs, or gates around a shared implementation. It declares its Core dependencies rather than copying their procedures.

Example: an Enterprise production-transition workflow can reuse Core repository review and test capabilities while owning POC-gap analysis, operational handover, and production approval gates.

### Composition

A workflow combines skills, agents, integrations, and other workflows through ordered stages. Composition metadata defines preconditions, evidence, approval gates, failure handling, recovery, and outputs.

### Promotion

A capability moves to Core when both conditions hold:

1. Multiple editions need the same implementation, not merely similar prose.
2. Its inputs, outputs, and safety behavior can be expressed without edition-specific assumptions.

Promotion preserves the stable capability ID where possible and records the old source in provenance. Edition-specific residue remains as a specialization.

### Separation

A broad capability is split only when its parts have independent triggers, inputs, outputs, or safety behavior. Similar text alone is not a reason to merge; different workflows may legitimately share references while remaining separate capabilities.

## Edition ownership examples

These examples illustrate boundaries, not Task 1.2 classifications:

| Existing capability family | Likely ownership pattern | Required review |
|---|---|---|
| Git, TDD, software design | Core direct reuse | Portability, behavior tests, provider integration boundaries |
| Context audit and repository documentation | Core shared analysis; complex orchestration isolated | Agent fallbacks, host paths, cost and safety behavior |
| Spec review | Core or Forge depending approved intended user | Redistribution of the real example and internal standard |
| Product idea-to-MVP and client delivery | Forge workflows composing Core | New capability acceptance and reproducible examples |
| Enterprise discovery, POC, solution evaluation | Enterprise workflows composing Core | Fact/assumption separation and evaluation evidence |
| Organization-specific operational content | Exclude from canonical WEAVE and generated distributions | Confidentiality, internal identifiers, credentials, ownership |
| Optional stateful runtimes | Isolated provider-neutral packages, not ordinary Core skills | Ownership, generation, state and native-host behavior |
| Production readiness | Visibly partial specialized package if admitted | Eight missing checks remain explicit; no full-readiness claim |

## Industry-pack contract

Industry packs provide context to discovery, architecture, evaluation, and demonstration workflows. A pack may contain:

- Glossary and common business processes.
- Typical systems and integration patterns.
- Reference architectures and relevant KPIs.
- Discovery questions and synthetic demo scenarios.
- Evaluation datasets and expected analysis dimensions.
- Regulatory considerations and mandatory human-review points.

A pack must not contain a copied implementation skill. Instead, it declares compatible capability IDs and supplies domain inputs to them.

Telecom and Enterprise IT are the initial packs. Financial Services and Healthcare require jurisdiction-specific review labels and human decision gates. No pack is a certification or legal-advice product.

## Workflow ownership

A workflow belongs to the edition that owns its primary user outcome. Its stages may reference capabilities from Core and approved packs but may not reach into the other edition's implementation tree.

Every workflow declares:

- Trigger, inputs, and preconditions.
- Ordered stages and capability/version references.
- Required agents, integrations, credentials, and host features.
- Approval gates and human decision points.
- Failure, fallback, and recovery behavior.
- Outputs, acceptance criteria, and evidence requirements.

Sequential execution is the portable baseline. Parallel agents, hooks, or native orchestration may optimize a workflow but must not silently change its approval or safety semantics.

## Capability ownership invariants

Validation must reject:

- Duplicate stable IDs or duplicate authoritative implementations.
- Core dependencies on Forge or Enterprise.
- Forge/Enterprise implementation dependencies on each other.
- Industry-pack implementation skills.
- Host-specific paths in a capability classified as host-neutral.
- Undeclared required integrations, scripts, credentials, or runtime tools.
- Compatibility claims unsupported by recorded evidence.
- Generated files presented as authored owners.
- Public entries lacking provenance or redistribution approval.

## Independence and change control

Each edition has its own catalog, maintainers, and release notes, but all share the same schemas and registry generator. A change to Core requires consumer compatibility checks for Forge and Enterprise. A change confined to Forge or Enterprise must not require edits to Core.

Cross-edition changes are atomic in the monorepo: capability version, dependent constraints, registry output, tests, and compatibility evidence are reviewed together. This is the main operational advantage over separate edition repositories.
