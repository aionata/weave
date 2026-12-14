---
name: refactor
description: Apply Martin Fowler's refactoring techniques. Use when refactoring code, identifying code smells, or improving code structure.
---

# refactor

## Purpose

Apply justified Martin Fowler refactoring techniques to code smells while preserving observable behavior.

## Scope

This capability owns only that responsibility. It does not duplicate adjacent review, testing, or design workflows and does not claim installed-host execution.

## Trigger

Apply Martin Fowler's refactoring techniques. Use when refactoring code, identifying code smells, or improving code structure.

## Inputs

- `code-smell` (required): Concrete smell and surrounding implementation
- `behavior-tests` (required): Existing tests or characterization evidence

## Procedure

1. Identify the concrete smell and select a technique that addresses it without adding ceremony
2. Capture existing behavior with tests or characterization checks
3. Apply the smallest behavior-preserving refactoring
4. Run the same tests and compare public behavior
5. Review the final diff for accidental feature work or new complexity

## Decision logic

A new feature or behavior change is not refactoring. If tests cannot establish current behavior, add characterization evidence before changing structure.

## Outputs

- `refactored-code`: Selected technique, simplified code, and behavior-preserving test evidence

Include actual results, unavailable checks, and unassessed behavior.

## Dependencies

Dependencies and optional integrations are declared in `capability.json`. Use shared capabilities by ID and version range rather than copying their procedures.

## Error handling

Stop on invalid inputs, missing required evidence, unsafe changes, or failed quality gates. Preserve user work and report actual failures and partial results.

## Safety

Preserve existing behavior and user work. Do not hide unrelated feature changes inside refactoring.

## Examples

`examples/workflow.md` contains synthetic representative scenarios and does not claim execution evidence.

## Validation

Run `tests/scenarios.json` and the representative acceptance checks. Record actual commands, outputs, and host versions before changing compatibility from Untested.
