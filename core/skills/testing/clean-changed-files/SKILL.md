---
name: clean-changed-files
description: Enforce strict code quality standards on all new or modified code within the current branch compared to the base branch
---

# clean-changed-files

## Purpose

Run the target project's quality checks against changed regions and report their actual scope and results.

## Scope

Your objective is to enforce strict code quality standards on **all new or modified code** within the current branch compared to the base branch (typically `main` or `master`). You must ensure that changes are clean, idiomatic, and covered  This workflow is limited to that responsibility and does not claim live provider or host execution evidence.

## Trigger

Enforce strict code quality standards on all new or modified code within the current branch compared to the base branch

## Inputs

- `changed-paths` (optional): Paths selected from the exact merge-base diff
- `quality-commands` (optional): Project-preferred lint, typecheck, and test commands

## Procedure

1. Compute the exact changed paths and map them to project quality commands
2. Use the project's existing invocation and configuration
3. Run each applicable command and capture output without losing exit status
4. Report whether checks covered changed regions only or the full project

## Decision logic

A changed-region pass is not a full-project pass. Missing commands or unassessed files are reported as unavailable, never as successful checks.

## Outputs

- `quality-results`: Commands, actual statuses, scope, and failures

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
