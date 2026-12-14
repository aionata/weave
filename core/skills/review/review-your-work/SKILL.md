---
name: review-your-work
description: Review changed code for reuse, quality, and efficiency, then fix any issues found.
---

# review-your-work

## Purpose

Review and improve changed code with evidence-backed findings and verified fixes.

## Scope

Now that your task is done, review your work. * Have you adhered to good code architecture? * Is your code well-factored? * Are there refactoring patterns you need to employ, such as extract class, extract function, don't repeat yourself? * This workflow is limited to that responsibility and does not claim live provider or host execution evidence.

## Trigger

Review changed code for reuse, quality, and efficiency, then fix any issues found.

## Inputs

- `diff` (required): Current change diff
- `review-goals` (optional): Requested quality or behavior goals

## Procedure

1. Review the current diff against requested behavior and project conventions
2. Verify and prioritize actionable findings
3. Apply only approved, focused improvements
4. Run relevant tests and review the final diff for new regressions

## Decision logic

Do not hide findings or report an improvement complete without validation. Behavior-changing fixes require the same scrutiny as the original change.

## Outputs

- `review-and-fixes`: Findings, applied improvements, and actual validation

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
