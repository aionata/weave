---
name: delivery-planning
description: Use when approved requirements need an architecture decision, implementation plan, deployment plan, and evidence boundaries.
---

# delivery-planning

## Purpose

Create an implementation-oriented architecture, scaffold plan, TDD sequence, deployment plan, and rollback guidance with explicit open decisions.

## Scope

This Forge capability covers only that responsibility. It does not promise implementation, deployment, customer outcomes, or host compatibility.

## Trigger

Use when approved requirements need an architecture decision, implementation plan, deployment plan, and evidence boundaries.

## Inputs

- `requirements` (required): Approved requirements, constraints, and open architecture decisions

## Procedure

1. Choose the simplest architecture that satisfies requirements and existing stack constraints
2. Record component boundaries, data ownership, security, alternatives, and open decisions
3. Plan scaffold and red-green-refactor stages with actual test commands
4. Plan deployment artifact, approvals, rollback, and verification
5. Label planning versus executed implementation and deployment

## Decision logic

Do not choose AI or microservices by default and do not present a plan as a working production system. Open decisions remain explicit blockers or accepted assumptions.

## Outputs

- `delivery-plan`: Architecture decision, scaffold and TDD stages, deployment plan, rollback, and evidence requirements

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
