---
name: snyk-js
description: Run snyk test against a Node.js project and remediate vulnerabilities with atomic commits per fix
---

# snyk-js

## Purpose

Scan Node dependencies with Snyk, remediate vulnerabilities safely, test each fix, and create signed atomic commits without risking user work.

## Scope

This capability owns only that responsibility and does not claim live scans, browser execution, or installed-host compatibility.

## Trigger

Run snyk test against a Node.js project and remediate vulnerabilities with atomic commits per fix

## Inputs

- `project-root` (required): Node project with one detected package-manager lockfile
- `config` (optional): Optional internal package scopes and tracker configuration resolved by the host

## Procedure

1. Verify Snyk CLI and authentication, then run `snyk test`; stop before edits if unavailable
2. Select the lockfile's package manager and avoid the protected default branch unless a remediation branch is approved
3. Triage direct critical/high, direct medium/low, transitive, and breaking vulnerabilities in that order
4. For each compatible fix, update manifest and lockfile, run project tests, and create a signed atomic commit only after tests pass
5. Queue major/breaking upgrades for review with API usage and changelog evidence
6. When tests fail, restore only this workflow's owned changes from a recoverable checkpoint and preserve unrelated user changes

## Decision logic

Never auto-commit breaking changes, bypass branch safety, or use destructive reset, clean, or checkout operations for rollback. Missing CLI/auth or scan output means no scan occurred. Internal scopes and tracker files use host-resolved user configuration, not hardcoded home paths.

## Outputs

- `remediation-report`: Fixed, blocked, breaking, and manual-review vulnerabilities with test and commit evidence

Include actual execution evidence, unavailable steps, and limitations.

## Dependencies

Dependencies and integrations are declared in `capability.json`. Use the target project's existing toolchain and shared capabilities rather than duplicating procedures.

## Error handling

Stop on invalid input, missing required tools or access, unsafe changes, or failed approval checks. Preserve user work and report actual failures without inventing results.

## Safety

Protect credentials, internal package scopes, and user changes. Restore only workflow-owned changes from a recoverable checkpoint after failure.

## Examples

`examples/workflow.md` contains synthetic acceptance scenarios and is not evidence of execution.

## Validation

Run `tests/scenarios.json` and the relevant executable checks. Record actual commands, outputs, and host versions before changing compatibility from Untested.
