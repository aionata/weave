---
name: architecture-decisions
description: Use when solution architecture needs evidence-based ADRs, alternatives, tradeoffs, and unresolved decision ownership.
---

# architecture-decisions

## Purpose

Record architecture decisions and alternatives with evidence, tradeoffs, assumptions, and unresolved ownership without defaulting to agents or microservices.

## Scope

This Enterprise capability covers only that responsibility. It does not invent customer infrastructure, approval, metrics, implementation, deployment, or host compatibility.

## Trigger

Use when solution architecture needs evidence-based ADRs, alternatives, tradeoffs, and unresolved decision ownership.

## Inputs

- `solution-blueprint` (required): Proposed architecture, constraints, and open decisions

## Procedure

1. State the selected decision and drivers
2. Compare feasible alternatives with evidence and tradeoffs
3. Document assumptions, unknowns, and decision owners
4. Avoid agentic or distributed architectures when deterministic/monolithic approaches suffice
5. Require stakeholder approval before treating decisions as final

## Decision logic

An ADR does not create approval. Alternatives and unresolved tradeoffs remain visible until named stakeholders decide.

## Outputs

- `architecture-decisions`: Decision, alternatives, tradeoffs, assumptions, and open ownership

Include facts, assumptions, unknowns, recommendations, and actual evidence separately.

## Dependencies

Use Core repository analysis, design review, testing, and evidence capabilities by ID and version range. No external integration is required by this skill alone.

## Error handling

Stop on missing evidence, unsafe changes, unavailable integrations, or missing approval. Preserve customer content and report open decisions rather than inventing completion.

## Safety

Use synthetic or approved customer content, protect confidential information, and never invent customer infrastructure, capabilities, or metrics.

## Examples

`examples/workflow.md` contains a synthetic acceptance scenario and is not customer or execution evidence.

## Validation

Run `tests/scenarios.json` and the workflow acceptance tests. Record actual commands, outputs, and host versions before changing compatibility from Untested.
