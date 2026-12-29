# WEAVE review policy

## Review objectives

WEAVE review protects correctness, reusable design, user safety, confidentiality, ownership, and truthful compatibility claims. A valid manifest or a passing structural check is only one part of review.

A contribution cannot become an official registry entry or Verified capability without the evidence and approvals required by this policy.

No `CODEOWNERS` file currently exists. Public security and support coordination is assigned to the WEAVE maintainer (`NasigariJitesh`) in the v0.1.1 public operations procedure; this assignment does not grant release approval by itself. Historical internal Gate A roles remain in [the governance model](../../releases/v0.1.0/gate-a/governance.md). External contributions remain closed unless separately authorized.

## Required contribution evidence

Every contribution provides:

- Purpose, intended user, scope, and non-goals.
- Stable ID and owning edition, or a request for maintainer assignment.
- Files and generated outputs changed.
- Dependencies, tools, integrations, credentials, and fallbacks.
- Safety, privacy, and external-write behavior.
- Provenance and ownership declaration.
- Tests executed, actual results, and skipped scenarios.
- Compatibility claims and evidence by host/version.
- Known limitations and decisions requiring approval.

No capability is described as complete when required stages, integrations, checks, or evidence are missing.

## General review checklist

Reviewers confirm:

- The change has one clear purpose and does not silently expand scope.
- The capability has one authoritative source and correct edition ownership.
- Core does not depend on Forge/Enterprise; Forge and Enterprise do not depend on each other.
- Dependencies are declared and resolve without cycles.
- Scripts, references, examples, and relative paths exist.
- Error handling and unavailable-capability behavior are explicit.
- Existing safeguards and validation are preserved.
- Generated files come from approved generators rather than manual edits.
- Tests cover changed executable behavior and representative edge cases.
- Documentation matches actual behavior and does not invent features or results.
- Secrets, customer data, confidential identifiers, and unapproved third-party content are absent.

## Capability-specific checklist

### Skills

- Trigger, inputs, outputs, scope, and non-goals are clear.
- Procedures are implementation-oriented and testable.
- Host-specific tool assumptions have capability declarations and safe fallbacks.
- Examples are synthetic or approved for distribution.
- Acceptance scenarios exercise success, failure, and unavailable dependencies.

### Agents

- The agent has a justified isolated/specialist role.
- Allowed tools are minimal and constraints/escalation are explicit.
- Sequential fallback preserves evidence and approval behavior.
- Model-tier assumptions are not treated as portable requirements without review.

### Workflows

- Stages reference capability IDs and compatible versions.
- Preconditions, gates, outputs, failure handling, and recovery are defined.
- Parallel execution is optional unless genuinely required.
- Durable state is sufficient for deterministic recovery.
- A workflow cannot skip approval because a hook or agent is unavailable.

### Integrations

- Required operations, authentication, permissions, and data sensitivity are documented.
- Tool names are mapped by adapters rather than hardcoded into canonical procedures.
- Missing credentials and service failures produce explicit unavailable results.
- External writes require approval and readback/verification where appropriate.

### Runtimes and generators

- Source owners, upstream pins, patches, generated outputs, and state formats are declared.
- Replay/generation is reproducible and generated diffs are reviewed.
- Native locking, installation, interactive host behavior, and upgrades have platform evidence.
- Generated outputs are never edited directly.
- State migration and recovery are tested independently of structural generation.

### Industry packs

- Content is domain knowledge, synthetic scenarios, and evaluation data only.
- No implementation skill is duplicated.
- Regulatory content identifies jurisdiction and human-review requirements.
- Synthetic data and simulated outcomes are labelled.
- No certification, legal advice, customer claim, or performance claim is invented.

### Host adapters

- Host capabilities are inspected and exact versions recorded.
- Generated output, fallback behavior, permissions, and unsupported surfaces are tested.
- User-managed configuration and trust are preserved.
- Installation previews and ownership boundaries are verified.
- Compatibility is not inferred from another host.

## Evidence and maturity gates

| Claim                       | Minimum evidence                                                                        |
| --------------------------- | --------------------------------------------------------------------------------------- |
| Draft                       | Purpose, scope, source, and known gaps are documented                                   |
| Reviewed                    | Domain and ownership review completed; acceptance criteria exist                        |
| Validated                   | Schemas, references, dependencies, and relevant automated tests pass                    |
| Verified capability         | Representative execution scenarios pass in the declared environment with actual results |
| Verified host compatibility | Required scenarios pass on the recorded host and adapter versions                       |
| Partial compatibility       | Passed and failed/unsupported surfaces are listed separately                            |
| Public registry inclusion   | Redistribution approval, provenance, notices, validation, and maintainer approval       |

Structural validation cannot establish Verified. An unavailable scan, MCP call, test, or deployment must be reported as unavailable rather than inferred successful.

A successful POC or demonstration is never evidence of production readiness. Organization-specific operational readiness suites are excluded from WEAVE.

## Security and IP review gates

Security review is mandatory for:

- Hooks, permissions, sandbox/trust settings, and command execution.
- Credential handling, MCP configuration, external writes, and publication.
- Native modules, locking, file ownership, symlink handling, and installation.
- Telemetry, logging, prompt/context handling, and potential data exfiltration.

IP/confidentiality review is mandatory for:

- Existing-source migration and third-party copies.
- Real specifications, operational examples, customer/employer details, and brand assets.
- New external dependencies, datasets, templates, fonts, images, and upstream runtime updates.

Reviewers document concerns and escalate uncertainty; they do not make unsupported legal conclusions.

## Pull request template

Use this structure until the community templates in Task 7.3 are implemented:

```text
Summary:
- Purpose and user-visible behavior:

Scope and ownership:
- Capability ID / edition:
- Dependencies and generated outputs:
- Provenance and redistribution status:

Safety and compatibility:
- External writes, credentials, permissions:
- Host/version evidence:
- Unsupported or unavailable behavior:

Verification:
- Commands run:
- Actual results:
- Skipped scenarios and why:

Decisions requiring maintainer approval:
```

A red or unrun required check blocks merge. Environmental failure is reported as such and is not relabelled as a product pass or failure without evidence.

## Reviewer response template

```text
Verdict: approve / request changes / block pending evidence

Correctness and scope:
Safety and failure behavior:
Dependencies and ownership:
Tests and compatibility evidence:
IP/confidentiality review:
Required actions before merge:
Known limitations accepted:
```

Findings identify the file/behavior, impact, evidence, and required correction. Reviewers verify suggestions before requesting changes and avoid unrelated refactoring.

## Deprecation and removal

WEAVE deprecation applies to current WEAVE capabilities; it does not recreate the source repository's legacy installers or migration support.

Before deprecating or removing a capability:

- Record reason, replacement, affected dependents, and user impact.
- Preserve provenance and required notices.
- Use the appropriate semantic-version boundary.
- Update registry, catalogs, dependency constraints, documentation, and compatibility records.
- Provide migration guidance for supported WEAVE versions.
- Remove generated artifacts through the generator and verify no dependents remain.

Security, confidentiality, or takedown removal may be immediate and does not require a normal deprecation window.

## Maintainer approval is required for

- Public redistribution of migrated or third-party assets.
- Verified compatibility and official registry status.
- Changes to canonical architecture, ownership, safety, or permission models.
- New runtimes, native platform claims, or state-format migrations.
- Security exceptions, disclosure timing, and emergency removals.
- Deprecation or removal affecting existing WEAVE users.
- Acceptance of visibly incomplete capabilities into a release.
