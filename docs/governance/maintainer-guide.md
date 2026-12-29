# Maintainer guide

Maintainers curate capabilities and evidence; community submission never automatically changes maturity or compatibility.

For public release operations, use [the public operations procedure](../release/public-operations.md). The project owner assigned public security and support coordination to the WEAVE maintainer (`NasigariJitesh`); final release approval and distribution remain separate decisions. The [historical Gate A governance model](../../releases/v0.1.0/gate-a/governance.md) applies only to its recorded internal scope. No `CODEOWNERS` file exists, and one must not be populated with inferred owners.

## Triage

Confirm the contribution fits the approved architecture and task backlog. Check for duplicate implementations, missing provenance, confidential examples, excessive dependencies, host-specific canonical content, and unnecessary agents. Request changes before reviewing large generated diffs when their source is missing.

## Review assignment

Assign capability review for behavior, security review for trust boundaries and external writes, IP/confidentiality review for source assets, host review for compatibility, and release review for distribution. One reviewer may hold multiple roles only if project policy permits and records it.

## Evidence decisions

Run or reproduce tests for risky changes. Verify that reported failures and skipped scenarios are visible. Keep community submissions Draft/Untested until evidence justifies another state. Never accept a Verified claim based only on schema validation, generated files, CLI detection, or CI.

## Generated outputs and release

Registry, catalogues, adapter trees, and release manifests must regenerate from authoritative sources. Block unresolved required dependencies, unsafe paths, public excluded content, missing ownership approval, or unsupported claims. Release maintainers record go/no-go decisions and unresolved gates rather than treating green CI as authorization.

Use the [review checklist](review-checklist.md), [review policy](review-policy.md), [IP policy](ip-and-licensing.md), and [release process](../release-process.md). Vulnerability reports follow [SECURITY.md](../../SECURITY.md), not public issues.
