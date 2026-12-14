---
name: create-mr
description: Use when creating a merge request or pull request after branch has been pushed to remote
---

# create-mr

## Purpose

Create a merge request or pull request through the correct provider integration with templates and readback verification.

## Scope

These values come from the **session working directory**. They are correct only if the session works in the same repository as the MR/PR. See "Pick the Repository". This workflow is limited to that responsibility and does not claim live provider or host execution evidence.

## Trigger

Use when creating a merge request or pull request after branch has been pushed to remote

## Inputs

- `source-branch` (required): Branch containing reviewed changes
- `target-branch` (required): Destination branch
- `title` (required): Review title
- `description` (required): Rendered review description
- `draft` (optional): Create as draft when supported

## Procedure

1. Detect or confirm GitHub versus GitLab from the remote and user intent
2. Verify merge-base diff, branch publication, and project review template
3. Obtain approval for the title, body, draft state, and external write
4. Use `pull-requests.create` for GitHub or `merge-requests.create` for GitLab
5. Read back the review and verify URL, IID/number, content, and draft state
6. If a closed unmerged review requires replacement, stop for separate replacement approval

## Decision logic

Provider selection must come from evidence, not preference. An unavailable CLI/API or failed readback means no review was created; never print a guessed URL.

## Outputs

- `review`: Provider, URL, IID/number, draft state, and readback evidence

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
