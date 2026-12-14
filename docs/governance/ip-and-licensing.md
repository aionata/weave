# Intellectual property and licensing boundaries

## Policy objective

WEAVE distributes its approved first-party asset set under the MIT License. Ownership is supported by the explicit maintainer declaration in `docs/release/ownership/ownership-declaration.md`; this is direct owner authorization, not independent legal verification.

No capability, example, reference, script, logo, dataset, or generated artifact enters the public WEAVE registry until its provenance, confidentiality, and redistribution status have been reviewed. This document is an engineering governance policy, not a legal opinion. Material uncertainty requires human ownership or legal review.

## Current licensing status

The root `LICENSE` contains the MIT License with the maintainer-approved notice `Copyright (c) 2026 WEAVE maintainer`. The approved public set contains 673 first-party files, and `THIRD_PARTY_NOTICES.md` records non-bundled development dependency obligations. Registry entries expose MIT and generated host packages copy both notices.

Ownership, public asset-set approval, root licensing and attribution are closed. Remaining release blockers are private security reporting, independent technical review, explicit host/platform scope, final frozen-commit scans, and final maintainer approval. Organization-specific implementations and source-repository links are excluded.

Applying MIT to WEAVE does not remove third-party license obligations or grant rights to employer, customer, host-vendor, brand, or upstream assets.

## Asset classes

| Asset class                     | Required treatment                                                                                               |
| ------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| Original WEAVE work               | Confirm authors and employer/work-for-hire rights; license under WEAVE's approved terms                            |
| Existing plugin/skill content   | Trace origin and internal ownership; review confidentiality before migration                                     |
| Employer/customer material      | Require explicit redistribution approval or exclude; never assume public permission                              |
| Third-party source and assets   | Record source, version/pin, license, notices, modifications, and redistribution conditions                       |
| Copied upstream runtime content | Preserve source hashes, pins, patches, notices, and generator provenance                                         |
| Generated artifacts             | Retain source provenance and regenerate; do not assign independent ownership to outputs                          |
| Community contributions         | Require contributor rights confirmation, review, and mandatory signoff                                           |
| Brand assets and trademarks     | Require explicit brand/asset permission; code licensing does not imply brand permission                          |
| Examples and datasets           | Prefer synthetic content; review real documents for customer, employer, and personal data                        |
| AI-assisted output              | Review underlying sources, originality, confidentiality, and third-party terms; do not assume it is rights-clear |

## Redistribution statuses

Task 1.4 assigns one of these statuses to every inventoried asset:

- **Safe to proceed:** documented evidence supports public distribution and required notices are present.
- **Requires rewriting:** the reusable behavior may remain, but protected expression, identifiers, examples, or confidential details must be replaced.
- **Requires ownership verification:** distribution is blocked until an authorized human resolves provenance or permission.
- **Exclude from public distribution:** the asset must not appear in public WEAVE sources, generated output, catalogs, examples, or release archives.

“Safe to proceed” means approved by the WEAVE review process, not merely publicly accessible or technically reusable.

## Required provenance record

Each retained capability or asset records applicable provenance evidence:

- Canonical WEAVE ID and neutral origin classification.
- Original source path/ID when applicable and approved for retention; organization-specific links are otherwise omitted.
- Authors or contributing organization when known and relevant.
- Upstream repository, exact commit/version, and retrieval date when applicable.
- License name and notice locations, or `Unknown` pending review.
- Local modifications, patches, and generated-output relationships.
- Confidentiality and customer/personal-data review result.
- Redistribution status, reviewer, and evidence reference.
- Exclusions and replacement assets when rewritten.

Unknown provenance is not approval. Missing evidence defaults to exclusion from public release until resolved.

## Third-party licenses and notices

Reviewers must read the actual license and repository notices for every third-party asset. License names in package metadata are evidence, not a substitute for reviewing conditions.

Review includes:

- Redistribution and modification rights.
- Copyright, license, attribution, and notice-retention requirements.
- Patent, trademark, and use restrictions where relevant.
- Copyleft or source-disclosure obligations.
- Compatibility with WEAVE's MIT distribution and generated artifacts.
- Dependency and transitive-asset implications.
- Whether copied snippets, templates, images, fonts, or datasets have separate terms.

Permissive licenses are not automatically waived from notice requirements. Copyleft, proprietary, custom, missing, or unclear licenses require maintainer and, where necessary, legal review before inclusion.

Third-party components remain under their own licenses. WEAVE must not relicense them by copying them into an MIT-labelled directory.

## Confidentiality and privacy

Public WEAVE assets must not contain:

- Credentials, tokens, private keys, session data, or secret configuration values.
- Customer data, personal data, nonpublic business metrics, or confidential support material.
- Nonpublic internal repository contents or confidential implementation details.
- Internal hostnames, cluster/project identifiers, record IDs, private endpoints, dashboards, or operational instructions unless explicitly approved.
- Real specifications, incidents, incidents' evidence, or organizational knowledge without redistribution approval.

Secret values are recorded only as location and type during audits, never copied into reports. Redaction must remove meaning-sensitive identifiers, not just obvious tokens.

Synthetic replacements must be clearly labelled and must not reproduce confidential structure or values beyond what is necessary and approved.

## Organization-specific material

Organization-specific implementations, identifiers, private packages, endpoints, operational processes, and brand assets are excluded from canonical WEAVE capabilities and generated distributions. Historical organization-bound audit records are not part of WEAVE. Retained generic capabilities use neutral maintainer-owned provenance and the explicit owner declaration in `docs/release/ownership/`.

External behavior must use configurable MCP/plugin contracts with a no-provider fallback. No organization-specific dependency may be introduced as a default installation step.

## Contributor rights and signoff

Every contribution requires `git commit --signoff`. The signoff certifies that the contributor has the right to submit the change under the project's terms; it does not transfer ownership or cure missing permission.

Contributors must disclose:

- Material copied or adapted from another source.
- Work created within the scope of employment or using employer/customer information.
- Third-party assets and their license/notice requirements.
- AI-assisted generation when it introduces substantial copied or derived material.

Maintainers may request additional evidence or reject a contribution without judging the contributor's legal rights themselves.

## Takedown and correction

A verified or credible ownership, confidentiality, privacy, or security concern triggers:

1. Immediate exclusion of the affected asset from new release artifacts.
2. Maintainer review of source, generated outputs, catalogs, and installed-package implications.
3. Private coordination with the affected party where appropriate.
4. Removal, replacement, notice correction, or permission documentation.
5. Release notes describing user action when distributed artifacts are affected.

History rewriting is not the default response and requires a separate high-impact maintainer decision. Credential owners must rotate exposed credentials; deleting them from the current tree is insufficient.
