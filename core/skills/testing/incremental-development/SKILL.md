---
name: incremental-development
description: Work incrementally when creating repeated files, tests, classes, or configurations. Use to avoid duplicating the same mistake across a batch of similar changes.
---

# incremental-development

## Purpose

Validate one representative change before repeating a pattern across related files or components.

## Scope

When creating multiple similar files or implementing multiple similar features, keep each unit small enough to verify before copying the pattern elsewhere. This workflow is limited to that responsibility and does not claim live provider or host execution evidence.

## Trigger

Work incrementally when creating repeated files, tests, classes, or configurations. Use to avoid duplicating the same mistake across a batch of similar changes.

## Inputs

- `pattern` (required): The repeated change pattern
- `representative-change` (required): One bounded instance used to validate the pattern

## Procedure

1. Choose one representative instance with the same constraints as later instances
2. Implement the smallest complete version of the pattern
3. Run focused and relevant regression checks
4. Review the evidence before repeating the pattern
5. Apply the validated pattern incrementally with checks after each group

## Decision logic

If the representative change fails or reveals a different constraint, stop repetition and revise the pattern instead of multiplying the failure.

## Outputs

- `validation-evidence`: Representative test result and decision about repeating the pattern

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
