---
name: problem-validation
description: Use when evaluating a startup or product idea and you need personas, journeys, validation questions, and evidence instead of assumptions.
---

# problem-validation

## Purpose

Turn a product idea into explicit problem hypotheses, personas, journeys, and a validation plan without inventing users or market evidence.

## Scope

This Forge capability covers only that responsibility. It does not claim user research, implementation, deployment, market fit, or host compatibility.

## Trigger

Use when evaluating a startup or product idea and you need personas, journeys, validation questions, and evidence instead of assumptions.

## Inputs

- `idea` (required): Concept, problem, target users, desired outcome, constraints, and open questions

## Procedure

1. Frame the problem, target users, and desired outcome as hypotheses
2. Define provider and learner journeys with assumptions labelled
3. Separate observed evidence from assumptions and unknowns
4. Plan interviews, prototype tests, and acceptance/rejection evidence
5. Record validation status before scaling

## Decision logic

No demand, retention, pricing, or market-size claim is allowed without evidence. Personas and journeys are hypotheses until researched.

## Outputs

- `problem-validation`: Problem hypotheses, personas, journeys, validation plan, and evidence gaps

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
