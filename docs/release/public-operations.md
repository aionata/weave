# WEAVE public release operations

**Target:** v1.0.0
**Status:** PROCEDURES PREPARED; RELEASE AND DISTRIBUTION NOT APPROVED

## Ownership and channels

- Public security and support coordination: **WEAVE maintainer**, assigned to `NasigariJitesh` by the project owner.
- Confidential vulnerability reports: [GitHub private vulnerability reporting](https://github.com/aionata/weave/security/advisories/new).
- Ordinary defects and support requests: [GitHub Issues](https://github.com/aionata/weave/issues).
- Distribution method prepared by owner decision: **GitHub Releases**, with the candidate archive and SHA-256 sidecar released together after separate authorization.

Do not put sensitive vulnerability details in public issues, pull requests, discussions, or release notes. Repository visibility and enabled reporting do not establish that a real external reporter submission or public incident has occurred.

## Support boundary

All 75 canonical capabilities are Verified on Claude Code 2.1.308 and Kimi Code 2.10.0 (adapter 0.1.0) on macOS arm64, against synthetic scenarios and fake providers on the initial v1.0.0 internal candidate. Claude Code: all 120 declared scenarios passed, one session each (three after a rerun that followed two test-check fixes and one clarified field). Kimi Code: two sessions per capability. Records are held in the external qualification package, not in this repository. Codex, Linux, Windows, live providers, and production use remain Untested. The complete registry may be packaged, but no support or production-readiness claim extends beyond that evidence. Exact supported versions and the final candidate hash must be bound in the external qualification and release decision records.

Ontology output requires human review and is not domain, legal, regulatory, clinical, financial, production, or compliance certification. Browser automation evidence is not production certification. Previously downloaded or installed copies cannot be remotely recalled.

## Publication checklist

1. Confirm the final reviewed source commit, clean tree, green CI, two identical clean builds, candidate verification, security results, consumer results, and scoped actual-host evidence.
2. Complete independent release review and explicit human public-release approval.
3. Obtain separate authorization for tagging, upload, publication, and distribution.
4. Create the reviewed `v1.0.0` tag at the frozen commit.
5. Publish the candidate as `weave-1.0.0.zip` with `weave-1.0.0.zip.sha256` through GitHub Releases.
6. Verify the published bytes and sidecar against the approved local candidate before announcing availability.
7. Record the release URL, source commit, candidate hash, support scope, approver, timestamp, and known limitations.

These are prepared procedures, not evidence that publication has occurred.

## Updates and recipient communication

Communicate updates through a reviewed GitHub Release and the ordinary support channel. Include the source and replacement identities, checksum, installation/update instructions, support boundary, and required user action. Do not infer that a release announcement reaches or updates every downloaded copy.

## Suspend and withdraw

The WEAVE maintainer may suspend distribution for a confirmed or credible security, integrity, ownership, compatibility, or correctness concern.

1. Record the reason, affected source and candidate identities, capabilities, impact, and required user action.
2. Suspend new publication and disable or remove access to affected release assets through the authorized GitHub procedure.
3. Prepare a public notice without exposing sensitive vulnerability details.
4. Identify affected releases and any known recipient or download records; do not assume this enumerates every copy.
5. Notify users through the approved public channel and support route.
6. Preserve restricted evidence for investigation and record the withdrawal decision and actions.
7. Keep the candidate withdrawn until a separately reviewed and approved replacement exists.

Downloaded or installed copies remain under user control and require explicit replacement instructions and recipient action.

## Replacement

1. Correct and review the source under existing governance.
2. Freeze a distinct source commit and build a new deterministic candidate.
3. Repeat required functional, installed-consumer, security, and scoped actual-host checks.
4. Record the replacement relationship and affected hashes.
5. Obtain new release and distribution approvals.
6. Publish the replacement and checksum through GitHub Releases.
7. Provide safe update instructions and track recipient responses where available; do not claim automatic rollback or recall.

## Exercise status

A synthetic non-production withdrawal/replacement exercise must be run with synthetic identifiers and example.test recipients, and recorded in the external qualification package, before v1.0.0 publication. Announcement preparation, synthetic access disablement, recipient identification, notification preparation, replacement checksum verification, and safe replacement instructions must all pass. No v1.0.0 exercise has been recorded yet; no actual candidate has been withdrawn, no real recipient has been notified, and no public incident or independent external reporter submission has been exercised.
