---
name: git-commit
description: REQUIRED before ANY git commit - creates commit messages with --signoff following Chris Beams' rules and Conventional Commits
---

# git-commit

## Purpose

Create Conventional Commits with the project's required signoff and branch safety checks.

## Scope

These values come from the **session working directory**. They are correct only if the changes to commit are in the same repository. See "Pick the Repository". This workflow is limited to that responsibility and does not claim live provider or host execution evidence.

## Trigger

REQUIRED before ANY git commit - creates commit messages with --signoff following Chris Beams' rules and Conventional Commits

## Inputs

- `message` (required): Conventional Commit message
- `files` (optional): Explicit files to stage
- `signoff` (optional): Whether the project requires DCO signoff

## Procedure

1. Inspect branch, worktree, and staged changes
2. Reject detached HEAD and request approval before committing to the protected default branch
3. Use a Conventional Commit subject and stage only intended files
4. Commit with `--signoff` when required and verify the recorded message

## Decision logic

Never bypass the signoff policy or commit unrelated changes. If the branch is protected or the staged set is ambiguous, stop for an explicit decision.

## Outputs

- `commit`: Created commit ID, message, and signoff evidence

Include actual results, skipped behavior, and unavailable dependencies.

## Dependencies

See `capability.json` for capability, tool, integration, and host requirements. Shared procedures are referenced by capability ID rather than copied.

## Error handling

Stop on invalid inputs, missing required dependencies, unsafe behavior, or failed approval checks. Preserve user work and report actual failures and partial evidence.

## Safety

Use synthetic or user-authorized project content, redact secrets from logs and reports, and preserve existing user work before any write. External writes: declared. Destructive behavior is not part of the default workflow.

## Examples

`examples/workflow.md` contains synthetic success and failure scenarios. These define acceptance inputs and are not evidence of execution.

## Validation

Run `tests/scenarios.json` and relevant real project checks. Record actual commands, outputs, and host versions before changing compatibility from Untested.
