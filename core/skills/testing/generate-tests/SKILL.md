---
name: generate-tests
description: Generate unit and integration tests covering all behavioral changes on the current branch
---

# generate-tests

## Purpose

Add behavioral unit or integration coverage for branch changes using the target project's existing test conventions.

## Scope

Write valuable, meaningful unit and integration specs that cover all behavioral changes on the current branch compared to the base branch. Focus on externally observable behavior, guard against regressions, and avoid tests that do not incre This workflow is limited to that responsibility and does not claim live provider or host execution evidence.

## Trigger

Generate unit and integration tests covering all behavioral changes on the current branch

## Inputs

- `change-diff` (required): Complete change diff and context
- `test-command` (optional): Project-preferred behavioral test command

## Procedure

1. Map changed behavior to observable acceptance scenarios
2. Inspect existing test structure and APIs before writing tests
3. Cover success, edge, and relevant failure behavior with focused tests
4. Run the actual tests and record failures or unassessed behavior
5. Review that assertions prove behavior rather than mocks of implementation details

## Decision logic

Do not invent an API or claim a test passed without execution. If behavior or framework is unclear, request the missing context.

## Outputs

- `behavioral-tests`: Added scenarios, actual execution results, and uncovered behavior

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
