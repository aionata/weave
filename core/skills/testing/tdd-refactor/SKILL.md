---
name: tdd-refactor
description: REFACTOR phase of the TDD loop — run a full AI code review on the ticket's diff, fix what matters, then improve the code without changing behavior. Use once at the end of a ticket, when the user says "refactor", "review before I push", or invokes /tdd:tdd-refactor. Pairs with tdd-failing-test and tdd-make-it-pass.
---

# tdd-refactor

## Purpose

Review the green diff, verify findings, run quality checks, and refactor without changing behavior before re-running tests.

## Scope

This capability owns only that responsibility. It does not duplicate adjacent review, testing, or design workflows and does not claim installed-host execution.

## Trigger

REFACTOR phase of the TDD loop — run a full AI code review on the ticket's diff, fix what matters, then improve the code without changing behavior. Use once at the end of a ticket, when the user says "refactor", "review before I push", or invokes /tdd:tdd-refactor. Pairs with tdd-failing-test and tdd-make-it-pass.

## Inputs

- `green-diff` (required): Complete green change and test evidence
- `quality-context` (required): Project quality commands, conventions, and optional review capabilities

## Procedure

1. Compute and review the exact green diff with `weave.git.git-pr-diff`
2. Verify findings using `weave.review.review-for-regressions` and `weave.review.review-your-work` or the built-in sequential review
3. Run changed-file quality checks with `weave.testing.clean-changed-files`
4. Apply only behavior-preserving refactoring supported by evidence
5. Re-run targeted and relevant tests to prove behavior remains green

## Decision logic

Review before refactoring so tests re-validate the final code. Do not add features, hide findings, or change behavior during this phase. External `ai-review-agents` is optional; use the built-in sequential review when unavailable.

## Outputs

- `behavior-preserving-refactor`: Verified findings, refactored code, and repeated green evidence

Include actual results, unavailable checks, and unassessed behavior.

## Dependencies

Dependencies and optional integrations are declared in `capability.json`. Use shared capabilities by ID and version range rather than copying their procedures.

## Error handling

Stop on invalid inputs, missing required evidence, unsafe changes, or failed quality gates. Preserve user work and report actual failures and partial results.

## Safety

Preserve green behavior, findings, and user work. Do not hide failures or broaden the diff.

## Examples

`examples/workflow.md` contains synthetic representative scenarios and does not claim execution evidence.

## Validation

Run `tests/scenarios.json` and the representative acceptance checks. Record actual commands, outputs, and host versions before changing compatibility from Untested.
