---
name: client-handover
description: Use when delivery evidence is ready for client review and you need a reproducible handover package with explicit support boundaries and acceptance.
---

# client-handover

## Purpose

Produce a reproducible handover with setup, architecture, evidence, known limitations, support boundaries, and a place to record human acceptance.

## Scope

This Forge capability covers only that responsibility. It does not promise implementation, deployment, customer outcomes, or host compatibility.

## Trigger

Use when delivery evidence is ready for client review and you need a reproducible handover package with explicit support boundaries and acceptance.

## Inputs

- `delivery-evidence` (required): Actual implementation, test, deployment, and open-decision evidence

## Procedure

1. Include setup, architecture, test commands, demo data, and reproducible evidence
2. Document operational checks, rollback, unresolved decisions, and remaining work
3. State support boundaries and do not promise an SLA or customer outcome
4. Request human acceptance of requirements, evidence, and open decisions

## Decision logic

Silence is not approval. Handover is not accepted until the client confirms acceptance criteria and production decisions.

## Outputs

- `handover-package`: Setup, demo, decisions, limitations, support boundaries, and acceptance status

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
