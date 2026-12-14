---
name: fix-mr
description: Fetch MR/PR review comments, triage them, and fix actionable findings. Supports read-only collection for review orchestration.
---

# fix-mr

## Purpose

Retrieve review comments, triage findings, apply verified fixes, and inspect actual merge readiness.

## Scope

Use the required `review-url` input as the MR/PR URL. This workflow is limited to that responsibility and does not claim live provider or host execution evidence.

## Trigger

Fetch MR/PR review comments, triage them, and fix actionable findings. Supports read-only collection for review orchestration.

## Inputs

- `review-url` (required): GitHub PR or GitLab MR URL
- `collect-only` (optional): Collect and triage without writes

## Procedure

1. Use provider view/comments/diff operations to collect the complete review
2. Triage human, bot, resolved, outdated, and unresolved threads
3. Verify every actionable finding before changing code
4. Implement focused fixes and run changed-region validation
5. Inspect conflicts, pipeline, approvals, and unresolved threads
6. Publish only approved fixes and read back comments/status

## Decision logic

`collect-only` forbids all writes. Do not resolve a thread, mark ready, or merge while a finding, failing check, or unresolved approval remains.

## Outputs

- `triage-and-readiness`: Comments, verified fixes, validation, remaining blockers, and readback

Include actual results, skipped behavior, and unavailable dependencies.

## Dependencies

See `capability.json` for capability, tool, integration, and host requirements. Shared procedures are referenced by capability ID rather than copied.

## Error handling

Stop on invalid inputs, missing required dependencies, unsafe behavior, or failed approval checks. Preserve user work and report actual failures and partial evidence.

## Safety

Use synthetic or user-authorized project content, redact secrets from logs and reports, and preserve existing user work before any write. External writes: approval-required. Destructive behavior is not part of the default workflow.

## Examples

`examples/workflow.md` contains synthetic success and failure scenarios. These define acceptance inputs and are not evidence of execution.

## Validation

Run `tests/scenarios.json` and relevant real project checks. Record actual commands, outputs, and host versions before changing compatibility from Untested.
