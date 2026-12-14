# Contribution review

## Purpose and scope

Describe the user problem, capability/plugin/agent/workflow/pack/integration/adapter affected, non-goals, and files changed. Link the approved task or issue.

## Dependencies and examples

List capability versions, tools, integrations, credential names, permissions, external writes, and fallbacks. Include a synthetic example and identify mocked behavior.

## Tests and actual results

List commands run, passing/failing counts, success and failure scenarios, recovery tests, and checks not run. Do not claim unexecuted results.

## Compatibility

State host and adapter versions and link real execution evidence. Otherwise leave compatibility **Untested**. Generation, schema validation, and CI are not host verification.

## Licensing, ownership, and confidentiality

- [ ] I confirm I have the right to submit this change and supplied source/provenance and third-party notices.
- [ ] I confirm no credentials, customer data, confidential implementation details, or unapproved internal examples are included.
- [ ] I understand asset-level ownership and redistribution approval can block public release.

## Safety and review

- [ ] Trust boundaries, approval gates, user-managed files, and overwrite protections are preserved.
- [ ] POC/demo results, estimates, and production readiness remain distinct.
- [ ] I completed `docs/governance/review-checklist.md` and identified required maintainers.
- [ ] Generated registry/catalogue/adapter outputs were regenerated from canonical sources.

List known limitations and decisions requiring maintainer approval. Community submissions remain Draft/Untested until reviewed evidence supports a change.
