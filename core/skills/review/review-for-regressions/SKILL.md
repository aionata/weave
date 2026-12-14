---
name: review-for-regressions
description: Review code changes for bugs, regressions, security issues, and hallucinated APIs
---

# review-for-regressions

## Purpose

Review changes independently for bugs, regressions, security problems, and nonexistent APIs using verifiable evidence.

## Scope

**Role:** Senior Principal Software Engineer specialized in code quality, reliability, and security. This workflow is limited to that responsibility and does not claim live provider or host execution evidence.

## Trigger

Review code changes for bugs, regressions, security issues, and hallucinated APIs

## Inputs

- `diff` (required): Complete change diff and repository context
- `review-scope` (optional): Specific behavior or files to prioritize

## Procedure

1. Inspect the exact diff and surrounding implementation
2. Trace changed APIs, callers, failure paths, and security boundaries
3. Verify each candidate finding with file/line and behavior evidence
4. Report actionable findings and explicitly unassessed behavior

## Decision logic

Omit unverified or speculative findings. Never invent APIs, execution results, or coverage.

## Outputs

- `verified-findings`: Evidence-backed findings and unassessed behavior

Include actual results, skipped behavior, and unavailable dependencies.

## Dependencies

See `capability.json` for capability, tool, integration, and host requirements. Shared procedures are referenced by capability ID rather than copied.

## Error handling

Stop on invalid inputs, missing required dependencies, unsafe behavior, or failed approval checks. Preserve user work and report actual failures and partial evidence.

## Safety

Use synthetic or user-authorized project content, redact secrets from logs and reports, and preserve existing user work before any write. External writes: none. Destructive behavior is not part of the default workflow.

## Examples

`examples/workflow.md` contains synthetic success and failure scenarios. These define acceptance inputs and are not evidence of execution.

## Validation

Run `tests/scenarios.json` and relevant real project checks. Record actual commands, outputs, and host versions before changing compatibility from Untested.
