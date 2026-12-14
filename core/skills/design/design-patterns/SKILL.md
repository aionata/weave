---
name: design-patterns
description: Consult or update the software design pattern catalog. Use when implementing or refactoring code may benefit from a known design pattern, when documenting a reusable pattern, or when the user asks about design patterns.
---

# design-patterns

## Purpose

Consult or extend the design-pattern catalog only when a pattern removes real complexity or matches established project conventions.

## Scope

This capability owns only that responsibility. It does not duplicate adjacent review, testing, or design workflows and does not claim installed-host execution.

## Trigger

Consult or update the software design pattern catalog. Use when implementing or refactoring code may benefit from a known design pattern, when documenting a reusable pattern, or when the user asks about design patterns.

## Inputs

- `design-problem` (required): Problem forces, constraints, and existing design conventions
- `pattern-entry` (optional): Reusable pattern knowledge to document when requested

## Procedure

1. Read `references/design-pattern-catalog.md` for candidates
2. Read only relevant entries and compare them with the problem forces and project conventions
3. Evaluate the simplest design before applying a pattern
4. Document any selected pattern with tradeoffs and acceptance evidence
5. When asked to extend the catalog, follow `references/templates/pattern-entry-template.md` and prefer living project references

## Decision logic

Do not force object-oriented patterns, microservices, or catalog policy onto straightforward code. If no pattern fits, use the simplest justified design.

## Outputs

- `pattern-decision`: Justified pattern choice or simplest-design recommendation with tradeoffs

Include actual results, unavailable checks, and unassessed behavior.

## Dependencies

Dependencies and optional integrations are declared in `capability.json`. Use shared capabilities by ID and version range rather than copying their procedures.

## Error handling

Stop on invalid inputs, missing required evidence, unsafe changes, or failed quality gates. Preserve user work and report actual failures and partial results.

## Safety

Use synthetic or approved project examples and avoid presenting catalog guidance as architecture policy.

## Examples

`examples/workflow.md` contains synthetic representative scenarios and does not claim execution evidence.

## Validation

Run `tests/scenarios.json` and the representative acceptance checks. Record actual commands, outputs, and host versions before changing compatibility from Untested.
