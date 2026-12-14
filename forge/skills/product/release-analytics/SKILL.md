---
name: release-analytics
description: Use when an MVP needs release planning, rollback, product analytics, success metrics, and evidence-based learning.
---

# release-analytics

## Purpose

Define release slices, rollback, analytics events, evaluation questions, and metric baselines that must be established from real usage.

## Scope

This Forge capability covers only that responsibility. It does not claim user research, implementation, deployment, market fit, or host compatibility.

## Trigger

Use when an MVP needs release planning, rollback, product analytics, success metrics, and evidence-based learning.

## Inputs

- `delivery-evidence` (required): Actual implementation, test, release, and open-decision evidence

## Procedure

1. Slice releases around independently valuable outcomes
2. Define rollback triggers, data preservation, artifact restoration, and verification
3. Instrument offer, request, booking, cancellation, and completion events
4. Write evaluation questions for funnel drop-off and core behavior
5. Set baselines and targets only after real usage evidence exists

## Decision logic

No baseline conversion, retention, revenue, or acquisition cost is assumed. Production launch and external notifications require separate approval.

## Outputs

- `release-analytics-plan`: Release slices, rollback, analytics events, evaluation questions, and unknown baselines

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
