---
name: scope-estimation
description: Use when a client brief is clear enough to define functional and non-functional scope, relative complexity, exclusions, and estimation assumptions.
---

# scope-estimation

## Purpose

Produce functional scope, measurable NFRs where known, relative complexity, exclusions, and honest estimation assumptions.

## Scope

This Forge capability covers only that responsibility. It does not promise implementation, deployment, customer outcomes, or host compatibility.

## Trigger

Use when a client brief is clear enough to define functional and non-functional scope, relative complexity, exclusions, and estimation assumptions.

## Inputs

- `discovery` (required): Verified facts, assumptions, and clarification outcomes from the brief

## Procedure

1. Translate desired outcomes into functional requirements with observable acceptance
2. Define measurable NFRs only where evidence supports them; mark other targets open
3. Break work into small workstreams with relative complexity and assumptions
4. List exclusions, unknowns, and estimation blockers
5. Avoid delivery date or cost commitments without team capacity and confirmed scope

## Decision logic

Unknown performance, compliance, notification, authentication, hosting, and volume requirements remain open. Estimates are ranges and assumptions, not promises.

## Outputs

- `scope-estimate`: Requirements, relative complexity, exclusions, assumptions, and missing estimates

Include assumptions, unknowns, and actual execution evidence.

## Dependencies

Use the target project's existing stack and Core capabilities by ID and version range. No external integration is required by this skill alone.

## Error handling

Stop on missing facts, unsafe changes, unavailable evidence, or missing approval. Preserve client work and report open decisions rather than inventing completion.

## Safety

Use synthetic or approved client content, protect confidential information, and make no unapproved external commitments.

## Examples

`examples/workflow.md` contains a synthetic acceptance scenario and is not execution evidence.

## Validation

Run `tests/scenarios.json` and the workflow acceptance tests. Record actual commands, outputs, and host versions before changing compatibility from Untested.
