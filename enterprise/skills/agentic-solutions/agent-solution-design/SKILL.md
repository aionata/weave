---
name: agent-solution-design
description: Use when a justified AI or agent solution needs responsibilities, tool permissions, orchestration, memory, human escalation, guardrails, and recovery.
---

# agent-solution-design

## Purpose

Define agent/tool contracts, orchestration, memory, human-in-the-loop, guardrails, security, and recovery without granting unneeded autonomy.

## Scope

This Enterprise capability evaluates and designs automation only with explicit evidence and human decision boundaries. It does not make agents the default or claim production execution.

## Trigger

Use when a justified AI or agent solution needs responsibilities, tool permissions, orchestration, memory, human escalation, guardrails, and recovery.

## Inputs

- `pattern-decision` (required): Approved automation pattern and task constraints

## Procedure

1. Define each agent's responsibility and non-goals only if the selected pattern requires agents
2. Specify allowed tools, inputs/outputs, permissions, and prohibited actions
3. Design orchestration, state, memory, and idempotent recovery
4. Define human approval, ambiguous-input escalation, and external-write boundaries
5. Document security, audit, failure, and cost requirements

## Decision logic

No agent role is created for deterministic workflows. Agents never receive autonomous approval or unreviewed external writes.

## Outputs

- `agent-solution-design`: Responsibilities, tools, orchestration, memory, guardrails, and recovery contracts

Include actual execution, failures, auditability, and cost evidence.

## Dependencies

Use Core testing, review, and evidence capabilities by ID and version range. Provider/model integrations require declared contracts and availability checks.

## Error handling

Stop on missing evidence, unsafe autonomy, unavailable providers, failed evaluation, or missing approval. Preserve user work and publish failures without inventing completion.

## Safety

Use synthetic or approved enterprise content, protect sensitive data, and require human approval for high-impact outcomes and external writes.

## Examples

`examples/workflow.md` contains a synthetic scenario and is not production evidence.

## Validation

Run `tests/scenarios.json` and the workflow acceptance tests. Record actual commands, outputs, and host/provider versions before changing compatibility from Untested.
