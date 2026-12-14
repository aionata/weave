# Internal governance and decision rights

WEAVE product governance is distinct from Aionata Labs ownership and internal capability authorship. A person who proposes or authors a capability does not gain registry or publishing authority.

## Participation levels

1. **Internal users** discover, install, use, and provide feedback on approved capabilities.
2. **Capability proposers** identify reusable project solutions and submit examples, dependencies, provenance, and validation evidence for review.
3. **Maintainers and publishers** review quality, security, licensing, and compatibility; control registry inclusion, canonical content, releases, and distribution.

Only people at Aionata Labs are in the initial audience. External contributors and community submissions are not enabled.

## Decision-rights matrix

The project owner explicitly assigned the Gate A operational roles below to the current session user for the limited synthetic pilot. Phase 3D was read-only verification, not independent human or organizational review. Role assignments do not authorize distribution.

| Role | Responsibility | Current assignment |
|---|---|---|
| Aionata Labs product governance | Approve internal audience, organizational adoption policy, and Gate B/C policy changes | Current session user — project-owner assigned for the synthetic pilot |
| WEAVE release maintainer | Freeze reviewed source, approve scoped releases, and authorize distribution through recorded approval | Current session user — project-owner assigned for the synthetic pilot |
| Capability author | Prepare reusable implementation, evidence, provenance, and review responses | Assigned per internal proposal; no publishing rights |
| Registry curator | Control canonical IDs, registry/catalog inclusion, dependency and version review | Current session user — project-owner assigned for the synthetic pilot |
| Security lead | Operate private intake, triage, escalation, remediation coordination, and withdrawal recommendation | Current session user — project-owner assigned for the synthetic pilot |
| IP/confidentiality reviewer | Review authorship, redistribution rights, notices, confidentiality, and takedowns | Current session user — project-owner assigned; existing owner declaration remains separate |
| Host/platform qualification owner | Maintain the evidence matrix and recommend supported combinations | Current session user — project-owner assigned for the synthetic pilot |
| Internal distribution operator | Provision and revoke artifact access, maintain recipient and distribution records | Current session user — project-owner assigned for the synthetic pilot |
| Support and incident coordinator | Coordinate defect intake, user support, notification, and replacement tracking | Current session user — project-owner assigned for the synthetic pilot |

Roles may be combined for the small rollout only when the approval record identifies the combination. Security-sensitive and release changes retain independent review appropriate to their risk.

## Capability proposal and registry procedure

1. A proposer identifies a reusable problem and intended internal users.
2. The proposer supplies canonical scope, dependencies, host requirements, synthetic examples, provenance, and success/failure evidence using [the onboarding guide](onboarding.md).
3. A capability reviewer checks correctness and reuse. Security, IP, and host reviewers participate when their boundaries are affected.
4. Maintainers request changes, reject duplication, or approve the proposal for canonical preparation.
5. The registry curator assigns or confirms the stable ID, edition, version, dependency constraints, and generated registry changes.
6. Required tests and independent review pass before registry inclusion.
7. The release maintainer separately approves inclusion in a distributed candidate.

A proposal, merged source change, or accepted test does not itself publish a capability.

## Industry packs

Industry packs contain knowledge, synthetic scenarios, and evaluation data rather than copied implementations. The registry curator controls inclusion; domain review checks intended use and uncertainty, IP review checks sources and confidentiality, and security review addresses any executable or external behavior. No synthetic evaluation is legal, regulatory, clinical, or production certification.

## Ownership-file decision

`docs/governance/review-policy.md` previously referenced `CODEOWNERS`, but no such file exists. No `CODEOWNERS` file is created without actual path ownership assignments. The outstanding assignments remain recorded here rather than inferred from session authorship.

## Existing policy

The [maintainer guide](../../../docs/governance/maintainer-guide.md), [review policy](../../../docs/governance/review-policy.md), and [product identity](../../../docs/architecture/product-identity.md) remain authoritative. This document adds the pending internal-rollout assignments without changing product or asset ownership.
