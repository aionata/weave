---
name: product-requirements
description: Use when a validated problem needs a PRD, user stories, testable acceptance criteria, and a coherent MVP scope.
---

# product-requirements

## Purpose

Produce a PRD with testable stories, acceptance criteria, and a prioritized MVP that preserves the core hypothesis.

## Scope

This Forge capability covers only that responsibility. It does not claim user research, implementation, deployment, market fit, or host compatibility.

## Trigger

Use when a validated problem needs a PRD, user stories, testable acceptance criteria, and a coherent MVP scope.

## Inputs

- `problem-validation` (required): Problem hypotheses, personas, journeys, and validation outcomes

## Procedure

1. Write the product goal and user stories
2. Add observable acceptance criteria for happy paths, edge cases, and failures
3. Define measurable NFRs where evidence supports them
4. Prioritize must/should/could/not-now by hypothesis value, risk, and effort
5. Keep the MVP small enough to test the core assumption

## Decision logic

Do not include features that lack a validated need or acceptance evidence. Payments, AI, microservices, and growth features are excluded by default.

## Outputs

- `product-requirements`: PRD, user stories, acceptance criteria, and MVP priorities

Include assumptions, unknowns, and actual execution evidence.

## Dependencies

Use the existing project stack and Core capabilities by ID and version range. No external integration is required by this skill alone.

## Error handling

Stop on missing evidence, unsafe changes, unavailable integrations, or missing approval. Preserve user work and report open decisions rather than inventing completion.

## Safety

Use hypothetical or approved product content, avoid real user/customer data, and make no unapproved external commitments.

## Examples

`examples/workflow.md` contains a hypothetical acceptance scenario and is not execution evidence.

## Validation

Run `tests/scenarios.json` and the workflow acceptance tests. Record actual commands, outputs, and host versions before changing compatibility from Untested.
