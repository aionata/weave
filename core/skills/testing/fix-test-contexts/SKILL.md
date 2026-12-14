---
name: fix-test-contexts
description: Refactor tests to use proper nested context blocks instead of embedding conditions in test names
---

# fix-test-contexts

## Purpose

Clean up nested test context structure without changing the behavior asserted by the tests.

## Scope

Refactor tests to use proper nested context blocks instead of embedding conditions in test names. This improves readability, enables shared setup, and makes counter-context gaps obvious. This workflow is limited to that responsibility and does not claim live provider or host execution evidence.

## Trigger

Refactor tests to use proper nested context blocks instead of embedding conditions in test names

## Inputs

- `test-paths` (required): Test files or nested contexts to simplify

## Procedure

1. Inspect nested contexts and identify shared setup and duplicated grouping
2. Refactor only structure, preserving setup order and assertions
3. Run the affected tests and compare behavior
4. Review the final diff for accidental behavior changes

## Decision logic

If an assertion or setup behavior must change to make tests pass, stop and treat that as separate behavior work, not context cleanup.

## Outputs

- `refactored-tests`: Simplified test structure and unchanged behavioral evidence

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
