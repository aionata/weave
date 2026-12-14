---
name: find-usage
description: Find all production code locations where a class, function, or method is defined and used. Use when the user asks where something is defined, instantiated, invoked, or called in production code.
---

# find-usage

## Purpose

Locate definitions, construction sites, calls, and usage patterns in production code with file and line evidence.

## Scope

This capability owns only that responsibility. It does not duplicate adjacent review, testing, or design workflows and does not claim installed-host execution.

## Trigger

Find all production code locations where a class, function, or method is defined and used. Use when the user asks where something is defined, instantiated, invoked, or called in production code.

## Inputs

- `symbol` (required): Class, function, or method to trace
- `repository-root` (required): Repository or production source root to inspect

## Procedure

1. Locate the symbol definition and containing class/module
2. Find constructor or creation sites for classes
3. Enumerate public methods and search each invocation
4. For functions and methods, search direct call sites
5. Exclude test code and read surrounding context to identify actual usage patterns and unused methods

## Decision logic

Do not infer usage from names alone. Report zero-call methods and unverified ambiguity explicitly instead of inventing coverage.

## Outputs

- `usage-map`: Definition, constructions, invocations, and notable patterns with file/line citations

Include actual results, unavailable checks, and unassessed behavior.

## Dependencies

Dependencies and optional integrations are declared in `capability.json`. Use shared capabilities by ID and version range rather than copying their procedures.

## Error handling

Stop on invalid inputs, missing required evidence, unsafe changes, or failed quality gates. Preserve user work and report actual failures and partial results.

## Safety

Read only the repository content needed for usage analysis and do not expose unrelated confidential code.

## Examples

`examples/workflow.md` contains synthetic representative scenarios and does not claim execution evidence.

## Validation

Run `tests/scenarios.json` and the representative acceptance checks. Record actual commands, outputs, and host versions before changing compatibility from Untested.
