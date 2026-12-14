---
name: discovery-analysis
description: Use when an enterprise engagement needs problem framing, stakeholder analysis, current-state assessment, process mapping, and explicit decision gates.
---

# discovery-analysis

## Purpose

Produce evidence-grounded problem framing, stakeholder responsibilities, current-state facts, current/future process maps, and decision gates.

## Scope

This Enterprise capability covers only that responsibility. It does not invent customer infrastructure, approval, metrics, implementation, deployment, or host compatibility.

## Trigger

Use when an enterprise engagement needs problem framing, stakeholder analysis, current-state assessment, process mapping, and explicit decision gates.

## Inputs

- `enterprise-brief` (required): Summary, stakeholders, current state, problem, desired outcome, constraints, and unknowns

## Procedure

1. Extract problem, outcome, and current-state facts without adding customer details
2. Map stakeholders, authority, responsibilities, and approval gates
3. Map current and proposed processes with controls and failure paths
4. Separate facts, assumptions, unknowns, and recommendations
5. Record success evidence and unresolved decisions

## Decision logic

No customer infrastructure, capability, approval, or business metric is inferred. Unknowns remain decision inputs rather than hidden assumptions.

## Outputs

- `discovery-analysis`: Facts, assumptions, unknowns, stakeholders, processes, and decision gates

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
