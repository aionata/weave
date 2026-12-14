---
name: tdd-make-it-pass
description: GREEN phase of the TDD loop — write the minimum production code to pass the one failing test from tdd-failing-test, without editing the test. Use when the user says "make it pass", "make the test green", or invokes /tdd:tdd-make-it-pass. Pairs with tdd-failing-test and tdd-refactor.
---

# tdd-make-it-pass

## Purpose

Implement the minimum production code needed to turn an intended failing test green without changing the test.

## Scope

This capability owns only that responsibility. It does not duplicate adjacent review, testing, or design workflows and does not claim installed-host execution.

## Trigger

GREEN phase of the TDD loop — write the minimum production code to pass the one failing test from tdd-failing-test, without editing the test. Use when the user says "make it pass", "make the test green", or invokes /tdd:tdd-make-it-pass. Pairs with tdd-failing-test and tdd-refactor.

## Inputs

- `failing-test` (required): The intended red test and exact failure evidence
- `production-context` (required): Existing production conventions and constraints

## Procedure

1. Read the failing test and verify its intended failure
2. Implement only the production behavior required by that test
3. Do not edit the failing test or add unrelated features
4. Run the targeted test and confirm it passes
5. Run relevant neighboring checks and report any remaining failures

## Decision logic

If the test must change to pass, stop and re-evaluate the behavior or test contract. Do not broaden implementation to satisfy unrelated assumptions.

## Outputs

- `minimal-implementation`: Minimum production change and actual green evidence

Include actual results, unavailable checks, and unassessed behavior.

## Dependencies

Dependencies and optional integrations are declared in `capability.json`. Use shared capabilities by ID and version range rather than copying their procedures.

## Error handling

Stop on invalid inputs, missing required evidence, unsafe changes, or failed quality gates. Preserve user work and report actual failures and partial results.

## Safety

Preserve the failing test and existing behavior; implement only the approved minimum change.

## Examples

`examples/workflow.md` contains synthetic representative scenarios and does not claim execution evidence.

## Validation

Run `tests/scenarios.json` and the representative acceptance checks. Record actual commands, outputs, and host versions before changing compatibility from Untested.
