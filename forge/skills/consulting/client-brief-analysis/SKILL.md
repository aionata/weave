---
name: client-brief-analysis
description: Use when starting a client or consulting engagement and you need a fact-versus-assumption brief review before estimating or designing.
---

# client-brief-analysis

## Purpose

Turn a client brief into verified facts, assumptions, unknowns, and prioritized clarification questions without inventing commitments.

## Scope

This Forge capability covers only that responsibility. It does not promise implementation, deployment, customer outcomes, or host compatibility.

## Trigger

Use when starting a client or consulting engagement and you need a fact-versus-assumption brief review before estimating or designing.

## Inputs

- `brief` (required): Client brief with summary, users, problem, desired outcome, constraints, and unknowns

## Procedure

1. Extract users, problem, desired outcome, and constraints as verified facts
2. Separate assumptions from facts and label them for validation
3. List unknowns and rank clarification questions by delivery impact
4. Defer or record answers rather than inventing requirements

## Decision logic

No requirement, architecture, notification, authentication, or delivery commitment may be inferred from an unknown. Proceed with explicit assumptions only when the user accepts them.

## Outputs

- `discovery`: Facts, assumptions, unknowns, and prioritized clarification questions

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
