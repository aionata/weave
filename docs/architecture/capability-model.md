# WEAVE capability model

**Status:** Approved logical model
**Scope:** Concepts and invariants; concrete schemas are Tasks 2.1–2.3

## Capability definition

A capability is a versioned, independently identifiable unit that provides an engineering behavior, composition, integration, runtime, or knowledge pack. Every capability has one authoritative manifest and one owning edition.

The canonical model covers these kinds:

| Kind | Purpose |
|---|---|
| `skill` | Focused procedure with inputs, decision logic, outputs, safety behavior, and validation criteria |
| `agent` | Specialist role with expertise, allowed tools, expected outputs, constraints, and escalation |
| `workflow` | Ordered composition of capabilities with gates, failure handling, recovery, and outputs |
| `integration` | External provider capability, operations, authentication, permissions, and failure modes |
| `runtime` | Stateful engine or generator with durable state, native dependencies, and lifecycle behavior |
| `industry-pack` | Domain knowledge, synthetic scenarios, and evaluation assets without implementation duplication |
| `bundle` | Installable collection of capabilities for an edition, plugin, or curated profile |

A bundle composes capabilities; it does not create another copy of them.

## Identity and ownership

Official capability IDs use:

```text
weave.<domain>.<name>
```

Community capabilities use:

```text
<publisher>.<domain>.<name>
```

IDs do not encode Core, Forge, or Enterprise. Ownership can therefore change without forcing every dependent workflow to adopt a new identity. The manifest records `kind`, `owner`, `version`, and `status` separately.

Host invocation names are generated aliases, not canonical IDs. Existing plugin/skill IDs are preserved in migration provenance.

Each capability has exactly one authoritative source location. Generated host views carry the source ID and generator version but are not new capabilities.

## Conceptual manifest

The final field names and serialization belong to the Phase 2 schemas. Logically, every manifest contains:

| Group | Required information |
|---|---|
| Identity | Stable ID, kind, name, summary, owning edition, maintainers |
| Lifecycle | Semantic version, maturity, deprecation/replacement status |
| Content | Entrypoints, references, scripts, examples, schemas, tests |
| Dependencies | Required and optional capability constraints, conflicts |
| Execution | Tools, runtime versions, host features, permissions, sequential fallback |
| Integrations | Provider operations, authentication, credential names, scopes, failure behavior |
| Compatibility | Per-host/adapter/version states and execution evidence references |
| Safety | Write boundaries, approval gates, destructive behavior, data handling |
| Provenance | Original source path/ID, upstream pin, ownership/license review, generated-owner status |
| Distribution | Categories, tags, public eligibility, bundle membership |

A capability that cannot declare its required behavior remains `Draft` or `Untested`; validation must not invent safe defaults.

## Dependency model

### Dependency classes

- **Required capabilities:** installation or execution cannot proceed without them.
- **Optional capabilities:** absence invokes a declared fallback or produces an explicitly unavailable result.
- **Integrations:** external operations and permissions needed by a capability.
- **Runtime prerequisites:** Node, Python, Git, CLIs, browsers, native modules, or target-project tools.
- **Host features:** skills, agents, hooks, MCP, permissions, workflow orchestration, and context mechanisms.
- **Knowledge dependencies:** industry-pack or reference inputs that do not execute implementation logic.

### Resolution

The resolver:

1. Starts from selected capability IDs and constraints.
2. Adds required dependencies transitively.
3. Selects optional dependencies only when requested or when a declared host fallback is acceptable.
4. Rejects cycles, conflicts, missing requirements, and incompatible runtime constraints.
5. Checks host features and integration availability without assuming credentials.
6. Produces a dependency-closed plan with exact versions and fallback notes.
7. Records the plan in a lockfile for reproducible update and removal.

An optional integration is not silently treated as successful. A scan, test, API call, or deployment that could not run must be reported as unavailable.

### Dependency direction

- Core may depend only on Core-owned capabilities and declared external prerequisites.
- Forge and Enterprise may depend on Core.
- Forge and Enterprise may not depend on each other's implementations.
- Industry packs contain knowledge references and evaluation links, not implementation copies.
- Runtime packages declare their composed Core capabilities and remain optional.
- Cycles across any capability kinds are invalid; shared lower-level ownership must be introduced instead.

## Workflow composition

```mermaid
flowchart LR
    Input["Trigger + inputs"] --> Pre["Validate preconditions + access"]
    Pre --> S1["Stage: capability ID + version range"]
    S1 --> Gate{"Evidence + approval gate"}
    Gate -->|approved| S2["Next stage"]
    Gate -->|changes| Recover["Revise or recover at named stage"]
    Gate -->|unavailable| Fallback["Sequential/manual fallback or explicit stop"]
    S2 --> Output["Outputs + execution evidence + limitations"]
```

A workflow stage references a capability; it does not paste that capability's implementation into the workflow. Stage state includes inputs, outputs, evidence, and approval receipts needed for deterministic recovery.

Workflows must define behavior for missing agents, hooks, MCP servers, credentials, and host-specific question tools. Sequential main-session execution is the baseline fallback wherever the safety semantics can be preserved.

## Agents and integrations

Agents are not a universal requirement. A skill that can run in the main session should do so; an agent is justified by isolated context, specialist tool permissions, parallel work, or independent review.

Integrations describe capabilities rather than hardcoded host tool names. Canonical instructions request operations such as `issues.search` or `records.read`; adapters map those operations to actual MCP tools or CLI fallbacks. Credential values never appear in manifests or generated catalogs.

Required integration metadata includes provider, operations, authentication, permissions/scopes, configuration, rate/failure behavior, and data-sensitivity considerations.

## Versioning strategy

Version boundaries are independent and explicit:

| Artifact | Version meaning |
|---|---|
| Capability | Behavior, inputs/outputs, safety contract, and dependencies of that capability |
| Bundle/plugin | Curated collection and its dependency constraints |
| Adapter | Host mapping, generated output, and fallback behavior |
| Runtime | Engine/state format and execution behavior; state-format migrations are separately versioned |
| Registry schema | Machine-readable contract used by generators and consumers |
| WEAVE release | Tested, curated set of exact capability/adapter/runtime versions |

Semantic versioning applies to public behavior. WEAVE releases resolve to exact versions through lockfiles; broad edition selection uses approved constraints. Compatibility evidence is tied to capability, adapter, host, and host-version identifiers so it cannot be inherited blindly by a new release.

## Maturity and compatibility

Maturity and host compatibility are separate dimensions.

- **Maturity:** Draft, Reviewed, Validated, or Verified according to the Task 2.2 quality framework.
- **Host state:** Verified, Partial, Unsupported, or Untested for a specific host and host version.

Schema validity can support `Validated`; it cannot by itself establish `Verified`. Execution evidence identifies what ran, where, when, with which versions, and any skipped integration or interactive behavior.

Production-readiness illustrates the distinction: its shipped checks can be validated while the overall package remains functionally partial because eight checks are unimplemented. Initial WEAVE includes it only with visible `INCOMPLETE` behavior and documentation.

## Provenance and generated content

Every migrated capability records its original plugin/skill/agent identity and review disposition. Runtime/source replay systems additionally record upstream pins, local owners, patch reasons, and generated outputs.

Validation treats generated files as derived artifacts. A change to generated output without a corresponding source/generator change is invalid. Duplicate generated text is not classified as duplicate capability ownership.

## Validation invariants

A registry candidate is valid only when:

- IDs, owners, entrypoints, and versions are unique and well formed.
- Every required reference and dependency resolves.
- Dependency direction and cycle rules hold.
- Scripts, tools, integrations, credentials, and host features are declared.
- Fallbacks preserve approval and safety behavior.
- Provenance and public-distribution approval are present.
- Compatibility statements have appropriate evidence.
- Generated artifacts match their declared sources when generation is run.
- No placeholder capability is presented as implemented.
