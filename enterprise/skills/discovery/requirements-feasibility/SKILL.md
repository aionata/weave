---
name: requirements-feasibility
description: Use when enterprise discovery needs functional and non-functional requirements, automation assessment, feasibility analysis, and traceable open constraints.
---

# requirements-feasibility

## Purpose

Define requirements with traceability, evaluate automation patterns, and document technical/operational feasibility without unsupported ROI or capacity claims.

## Scope

This Enterprise capability covers only that responsibility. It does not invent customer infrastructure, approval, metrics, implementation, deployment, or host compatibility.

## Trigger

Use when enterprise discovery needs functional and non-functional requirements, automation assessment, feasibility analysis, and traceable open constraints.

## Inputs

- `discovery-analysis` (required): Current-state facts, desired outcomes, constraints, and unknowns

## Procedure

1. Translate desired outcomes into functional requirements and acceptance evidence
2. Define measurable NFRs where supplied and mark missing targets open
3. Evaluate deterministic workflow, rules, traditional software, LLM, and agentic patterns
4. Assess technical, operational, security, data, and organizational feasibility
5. Record unknown volume, availability, retention, budget, and ownership decisions

## Decision logic

Deterministic integration is preferred when rules suffice. No ROI, volume, availability target, or production capacity is assumed without evidence.

## Outputs

- `requirements-feasibility`: Requirements, NFRs, automation choice, feasibility, and open decisions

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
