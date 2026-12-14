---
name: tdd-failing-test
description: RED phase of the TDD loop — write exactly one failing test for one behavior and prove it fails for the right reason. Takes a behavior described in a sentence, a ticket, or an MR; no ticket is required. Breaks a behavior that is too big for one test into separate red-green cycles first. Use when starting a new behavior, when the user says "write the failing test", "start the next behavior", or invokes /tdd:tdd-failing-test. Pairs with tdd-make-it-pass and tdd-refactor.
---

# tdd-failing-test

## Purpose

Define one behavior, write one test, and prove it fails for the intended reason before implementing production code.

## Scope

This capability owns only that responsibility. It does not duplicate adjacent review, testing, or design workflows and does not claim installed-host execution.

## Trigger

RED phase of the TDD loop — write exactly one failing test for one behavior and prove it fails for the right reason. Takes a behavior described in a sentence, a ticket, or an MR; no ticket is required. Breaks a behavior that is too big for one test into separate red-green cycles first. Use when starting a new behavior, when the user says "write the failing test", "start the next behavior", or invokes /tdd:tdd-failing-test. Pairs with tdd-make-it-pass and tdd-refactor.

## Inputs

- `behavior` (required): One observable behavior to prove
- `test-context` (required): Existing test framework, conventions, and production state

## Procedure

1. Choose one observable behavior and identify existing test conventions
2. Write the smallest test that proves the behavior without requiring additional implementation
3. Run the test and capture the exact failure
4. Confirm the failure is caused by the missing behavior, not unrelated setup or syntax problems
5. Stop without implementing production code until the intended red is established

## Decision logic

A test error is not automatically a valid red. Fix the test context when failure is unrelated to the requested behavior; do not change production code to force a red.

## Outputs

- `failing-test`: One focused test and exact intended-failure evidence

Include actual results, unavailable checks, and unassessed behavior.

## Dependencies

Dependencies and optional integrations are declared in `capability.json`. Use shared capabilities by ID and version range rather than copying their procedures.

## Error handling

Stop on invalid inputs, missing required evidence, unsafe changes, or failed quality gates. Preserve user work and report actual failures and partial results.

## Safety

Use synthetic or authorized project tests and preserve existing tests and production code during the red phase.

## Examples

`examples/workflow.md` contains synthetic representative scenarios and does not claim execution evidence.

## Validation

Run `tests/scenarios.json` and the representative acceptance checks. Record actual commands, outputs, and host versions before changing compatibility from Untested.
