---
name: git-pr-diff
description: Determine PR-style diffs (changes introduced on the current branch vs the merge-base with main/master) and avoid two-dot diffs that include unrelated upstream changes.
---

# git-pr-diff

## Purpose

Calculate the exact branch diff from the merge base so review and test scope excludes unrelated upstream changes.

## Scope

Use this workflow to show only the changes introduced by the current branch, not unrelated changes already on the base branch. This workflow is limited to that responsibility and does not claim live provider or host execution evidence.

## Trigger

Determine PR-style diffs (changes introduced on the current branch vs the merge-base with main/master) and avoid two-dot diffs that include unrelated upstream changes.

## Inputs

- `base-ref` (optional): Upstream branch or ref, defaulting to the repository default
- `head-ref` (optional): Feature branch or commit, defaulting to current HEAD

## Procedure

1. Resolve the base and head refs without moving the working tree
2. Compute the merge base with `git merge-base <base> <head>`
3. Inspect `git diff --name-status <merge-base>..<head>` and the relevant patch
4. Use this exact change set for review, testing, and acceptance scope

## Decision logic

If no merge base exists or refs are ambiguous, stop and request clarification. Never substitute the base branch tip for the merge base.

## Outputs

- `merge-base`: The commit where base and head diverged
- `changed-files`: Files changed only by the feature lineage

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
