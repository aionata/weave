# WEAVE distribution and host-adapter model

**Status:** Approved distribution direction
**Initial hosts:** Claude Code, Codex, and Kimi Code

## Distribution pipeline

```mermaid
flowchart LR
    Manifests["Canonical manifests + content"] --> Validate["Validate + ownership checks"]
    Validate --> Registry["Generate registry + catalogs"]
    Registry --> Select["Select edition/bundle/capabilities + host"]
    Select --> Resolve["Resolve dependencies + exact versions"]
    Resolve --> Preview["Preview files, permissions, fallbacks, conflicts"]
    Preview -->|explicit approval| Generate["Generate into staging"]
    Generate --> Verify["Validate generated artifacts"]
    Verify --> Install["Atomically apply approved changes + lockfile"]
    Install --> Evidence["Record actual host verification separately"]
```

Canonical files are read-only inputs to this pipeline. Generated output is reproducible from the registry, capability sources, and adapter version.

The website consumes registry data; it does not independently infer host support from directory presence.

## Adapter contract

Each adapter implements a common capability-based contract:

1. Inspect and record the host name and exact version.
2. Detect supported features without inferring them from another host.
3. Resolve canonical capabilities into host-native artifacts.
4. Generate into staging without modifying user configuration.
5. Validate generated paths, manifests, references, and permissions.
6. Report unsupported features and selected fallbacks before installation.
7. Apply only approved changes and preserve unrelated user-managed configuration.
8. Support update and removal using the lockfile and owned-file manifest.
9. Emit a compatibility report tied to the capability/adapter/host versions.

An adapter must not silently broaden permissions, change trust, install credentials, or claim a host feature that was only assumed.

## Feature mapping

| Capability surface | Preferred mapping | Required fallback when unsupported |
|---|---|---|
| Skills | Native host skill discovery and invocation | Documented prompt/instruction package if the host supports no native skill surface |
| Agents | Native specialist agents/subagents | Sequential main-session execution with the same evidence and approval gates |
| Hooks | Native lifecycle/tool hooks | Explicit preflight checks or manual instructions; no claim of automatic enforcement |
| MCP integrations | Native declarative MCP configuration | Documented manual configuration or CLI integration; unavailable operations remain explicit |
| Permissions | Narrow native grants requested through the host | User-approved manual action; never auto-edit trust or broaden grants |
| Workflows | Native orchestration where reliable | Sequential deterministic stages with durable artifacts and recovery |
| Questions/approvals | Native structured question tool | Ordinary explicit user question and recorded answer |
| Commands | Native commands or generated aliases | Documented skill/workflow invocation |
| Context injection | Native session/context mechanism | On-demand loading from named references |

A fallback can reduce convenience or parallelism but must not remove safety gates, fabricate execution, or change the user-visible result from unavailable to successful.

## Compatibility states

Compatibility is recorded per capability, adapter, host, and host version:

| State | Meaning |
|---|---|
| **Verified** | Required execution scenarios passed on the recorded host version, including declared fallbacks where relevant |
| **Partial** | Some supported scenarios passed; limitations and unsupported surfaces are explicit |
| **Unsupported** | The host cannot provide the required behavior and no safe fallback exists |
| **Untested** | Generation or structural validation may exist, but execution evidence is absent |

Manifest validity, successful generation, and unit tests alone do not produce `Verified`. Live external integrations may be reported separately from deterministic/local scenarios so lack of credentials does not hide the rest of the result.

The initial support target is three adapters, not universal harness parity. Future hosts use the same contract and receive their own evidence rows without canonical skill rewrites.

## CLI and install ownership

The CLI is a consumer of the validated registry. Its detailed commands are Task 6.5, but architecturally it must support:

- Selection of Core, Forge, Enterprise, bundles, or individual capabilities.
- Host selection and dependency resolution.
- Version pinning and lockfile-based reproducibility.
- Preview of created, modified, and removed files before writes.
- Installation, update, removal, validation, diagnostics, and compatibility reporting.
- Distinction between WEAVE-owned generated files and user-managed configuration.

Installation writes only after explicit approval. Updates preserve unrelated settings and refuse ambiguous ownership. Removal deletes only files recorded as WEAVE-owned and leaves user content intact.

The CLI and native marketplace/package outputs are alternative delivery views over the same registry; neither may contain independent capability metadata.

## Registry and catalogs

The root registry is generated from validated canonical manifests. Edition registries and catalogs are filtered projections, not separately maintained copies.

Registry entries support search, categories, tags, editions, versions, dependencies, maturity, compatibility, provenance, and public-distribution eligibility. The current website becomes a presentation consumer of this registry.

Generated registry and catalog changes are reviewed alongside source changes. CI checks reproducibility by regenerating and comparing outputs.

## Security and configuration boundaries

- Manifests declare credential names and scopes, never secret values.
- Adapters do not edit host trust, authenticate users, or start external writes without approval.
- Generated permissions are minimal and host-specific; canonical content cannot grant itself execution authority.
- Installation refuses symlink/path escapes and ambiguous existing ownership.
- External writes such as ticket creation, publication, deployment, or record updates remain workflow-level approval actions.
- Secret scanning, license review, and provenance checks are release gates, not optional documentation.
- Compatibility and quality reports disclose skipped credentials, integrations, interactive behavior, and platforms.

## Versioning and releases

Capability, bundle, adapter, runtime, registry-schema, and WEAVE release versions evolve independently within their declared contracts. An WEAVE release pins a compatible set through the registry and lockfiles.

A release includes:

- Reproducible registry and catalogs.
- Generated artifacts for supported hosts.
- Test and generation results.
- Compatibility evidence and known limitations.
- Migration notes for changed capability interfaces or runtime state.
- Provenance/license review status.

There is no claim that all capabilities work on all initial hosts. Support is an explicit matrix, not a repository-wide badge.

## Legacy and source-clone policy

WEAVE does not provide the source repository's standalone installers, instruction-link migration, or legacy compatibility paths. Existing users of the original repository are unaffected because WEAVE is a separate clone and distribution.

WEAVE is self-contained and does not distribute or depend on an external organization-specific source tree. Retained generic capabilities use neutral maintainer-owned provenance. No WEAVE adapter preserves legacy invocation or installation behavior unless that behavior is explicitly approved as a current WEAVE contract.

## Extension model

New hosts implement the adapter contract without changing canonical skills. New capabilities and industry packs enter through curated contribution review with ownership, dependencies, examples, tests, and compatibility evidence.

Third-party/community packages use publisher namespaces and independent versions. Maintainers can promote a package only after its provenance, quality, safety, and compatibility requirements are met. Registry inclusion never automatically upgrades a contribution to Verified.
