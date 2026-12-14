# Contributing to WEAVE

WEAVE is a curated Aionata Labs engineering toolkit intended for approved internal reuse of original and authorized assets. External contributions and community submissions are currently closed. Internal capability proposals must satisfy the project's correctness, security, confidentiality, ownership, and compatibility requirements and do not receive automatic registry or publishing rights.

Use the [Gate A internal participation and proposal procedure](releases/v0.1.0/gate-a/onboarding.md). The [decision-rights model](releases/v0.1.0/gate-a/governance.md) keeps product governance, capability authorship, and publication separate.

Read these policies before contributing:

- `CODE_OF_CONDUCT.md` for community behavior and reporting.
- `SECURITY.md` for private vulnerability reporting and safe research.
- `docs/architecture/` for canonical ownership and adapter boundaries.
- `docs/governance/ip-and-licensing.md` for redistribution and provenance.
- `docs/governance/review-policy.md` for evidence, review, and pull-request templates.

## Current development phase

WEAVE is in release closure. Work is limited to reviewed release-blocking defects and qualification evidence. Do not add placeholder capabilities, expand the feature set, or introduce organization-specific dependencies.

Canonical Core, Forge, and Enterprise content must follow the architecture and standards in `docs/`. External providers are configured through provider-neutral MCP/plugin contracts. No external source repository is an WEAVE runtime, build, or installation dependency.

WEAVE does not ship the source repository's legacy standalone installers, instruction-link migration, or compatibility paths. Do not add new legacy installation surfaces to WEAVE.

## Contribution process

1. **Select approved work.** Use the current task or approved migration backlog. Discuss new capabilities and architectural changes with maintainers before implementation.
2. **Establish provenance.** Identify original sources, third-party assets, employer/customer material, license notices, and redistribution status before copying anything.
3. **Create an isolated branch.** Keep unrelated source and generated files unchanged. Do not modify existing user installations, host trust, or the source `agents` repository.
4. **Make the canonical change.** Keep one authoritative implementation, declare dependencies, and put host-specific behavior in the appropriate adapter or runtime boundary.
5. **Add evidence.** Add or update tests for changed behavior, representative failures, and safety boundaries. Record skipped scenarios honestly.
6. **Run review checks.** Follow `docs/governance/review-policy.md` and include its pull-request evidence template.
7. **Sign off every commit.** Use Conventional Commits and `git commit --signoff`. The signoff certifies that you have the right to submit the change; it does not prove redistribution permission by itself.
8. **Obtain required approval.** Capability, security, IP/confidentiality, host, and release reviews are required according to the change's risk.

## Non-negotiable boundaries

- One capability has one authoritative source and stable ID.
- Core owns shared implementations; Forge and Enterprise do not duplicate Core or depend on each other.
- Industry packs contain knowledge and evaluation assets, not copied implementation skills.
- Do not edit generated outputs directly. Change the declared source or generator and regenerate.
- Do not create independent per-host copies of canonical skills.
- Declare required and optional dependencies, credentials, runtime tools, host features, and fallbacks.
- Organization-specific packages, plugin IDs, MCP namespaces, endpoints, and credentials must not be canonical dependencies. Use configurable MCP/plugin operation contracts with a no-provider fallback; source-specific names may remain only in excluded historical audit records.
- Never claim a test, scan, integration, deployment, or host verification that did not run.
- Do not mark a capability Verified from schema or manifest validation alone.
- Do not add credentials, customer data, real confidential examples, private endpoints, or unapproved internal identifiers.
- Do not relicense third-party material by copying it into WEAVE. Preserve required notices and provenance.
- Do not weaken permissions, secret scanning, approval gates, read-only guarantees, or sandbox controls to make a contribution pass.
- Do not silently overwrite user-managed configuration or change host trust.

## Evidence required by contribution type

Every change includes purpose, scope, dependencies, provenance, tests, actual results, known limitations, and decisions requiring approval.

Additionally:

- **Skills:** triggers, inputs/outputs, acceptance scenarios, synthetic examples, and unavailable-dependency behavior.
- **Agents:** specialist justification, minimal tools, constraints, escalation, and sequential fallback.
- **Workflows:** ordered stages, gates, outputs, failure handling, and deterministic recovery.
- **Integrations:** operations, authentication, permissions, data sensitivity, and external-write approval.
- **Runtimes:** upstream/source owners, generated outputs, state format, replay/generation, native-platform evidence, and recovery tests.
- **Industry packs:** domain sources, synthetic-data labels, evaluation assets, and jurisdiction-specific review gates.
- **Adapters:** recorded host version, feature detection, generation tests, install/update/remove behavior, and compatibility evidence.

## Contributor ownership and redistribution declaration

Every skill, plugin, agent, workflow, industry pack, integration, adapter, documentation, test, or generated-source contribution must include this declaration in its review evidence:

> I confirm that I have the right to submit this material and authorize its redistribution under WEAVE's approved project terms. I have disclosed copied or adapted sources, substantial AI-assisted derivation, employer/customer or work-for-hire implications, third-party licenses and notices, and any confidentiality constraints. I understand that commit signoff does not cure missing ownership or redistribution permission.

Maintainers record the approved copyright and redistribution basis separately. A contributor declaration is required evidence, not automatic ownership verification or public-release approval.

## Security and conduct reports

Do not report vulnerabilities or conduct concerns through public issues or merge requests. Use the confidential reporting process in `SECURITY.md` and `CODE_OF_CONDUCT.md`.

Security-sensitive changes require security review. Ownership or confidentiality uncertainty requires human IP review and may block public inclusion even when all code tests pass.
