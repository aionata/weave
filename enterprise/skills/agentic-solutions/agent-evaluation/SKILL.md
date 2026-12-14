---
name: agent-evaluation
description: Use when an AI or agent solution needs evaluation datasets, failure analysis, auditability, observability, recovery evidence, and operational-cost analysis.
---

# agent-evaluation

## Purpose

Evaluate automation behavior with success, failure, ambiguity, auditability, observability, and measured cost evidence.

## Scope

This Enterprise capability evaluates and designs automation only with explicit evidence and human decision boundaries. It does not make agents the default or claim production execution.

## Trigger

Use when an AI or agent solution needs evaluation datasets, failure analysis, auditability, observability, recovery evidence, and operational-cost analysis.

## Inputs

- `agent-solution-design` (required): Solution contracts, test cases, and operational constraints

## Procedure

1. Create evaluation cases for valid, invalid, ambiguous, and replay behavior
2. Compare expected and actual routes/decisions and publish failures
3. Verify human escalation, audit events, and recovery behavior
4. Measure local runtime and record provider cost separately
5. Define route counts, manual-triage rate, failure rate, replay count, and operational cost metrics

## Decision logic

A failed case is never averaged into a success claim. No provider cost, production volume, or business outcome is invented.

## Outputs

- `agent-evaluation`: Case results, failures, audit events, observability metrics, and measured cost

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
