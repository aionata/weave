---
name: qa-plan
description: Generate a manual QA test plan from code changes, written for QA engineers to execute in a browser
---

# qa-plan

## Purpose

Produce a browser-executable manual QA plan from branch changes with preconditions, observable steps, and honest unverified results.

## Scope

This capability owns only that responsibility and does not claim live scans, browser execution, or installed-host compatibility.

## Trigger

Generate a manual QA test plan from code changes, written for QA engineers to execute in a browser

## Inputs

- `change-diff` (required): Exact change diff and affected source context
- `application-url` (optional): Browser-accessible test environment when available
- `output-destination` (optional): Approved location for the QA plan

## Procedure

1. Trace changed code to user-visible behavior and affected routes/components
2. Identify preconditions, test data, roles, feature flags, and environment needs
3. Write numbered browser actions with observable expected results for happy paths, edge cases, and failures
4. Keep instructions browser-only: no terminal commands, curl, or hidden API assertions
5. Record untested status, missing access, and assumptions instead of claiming browser execution

## Decision logic

Every expected result must be visible in the browser or devtools at most. Missing application access or ambiguous behavior produces setup questions and unverified status, not a passed plan.

## Outputs

- `browser-qa-plan`: Browser-only preconditions, actions, expected results, and coverage
- `unverified-assumptions`: Missing access, unexecuted checks, and assumptions requiring QA confirmation

Include actual execution evidence, unavailable steps, and limitations.

## Dependencies

Dependencies and integrations are declared in `capability.json`. Use the target project's existing toolchain and shared capabilities rather than duplicating procedures.

## Error handling

Stop on invalid input, missing required tools or access, unsafe changes, or failed approval checks. Preserve user work and report actual failures without inventing results.

## Safety

Use synthetic or approved test data and do not expose production credentials, customer data, or hidden system details in the plan.

## Examples

`examples/workflow.md` contains synthetic acceptance scenarios and is not evidence of execution.

## Validation

Run `tests/scenarios.json` and the relevant executable checks. Record actual commands, outputs, and host versions before changing compatibility from Untested.
