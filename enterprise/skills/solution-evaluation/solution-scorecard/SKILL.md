---
name: solution-scorecard
description: Use when a solution needs an evidence-backed scorecard for functional correctness, reliability, performance, security, failures, and escalation.
---

# solution-scorecard

## Purpose

Execute evaluation cases and produce measured correctness, latency, throughput, reliability, security, auditability, and escalation results.

## Scope

This Enterprise capability covers evidence-based evaluation only. It does not certify production security, availability, ROI, customer outcomes, or host compatibility.

## Trigger

Use when a solution needs an evidence-backed scorecard for functional correctness, reliability, performance, security, failures, and escalation.

## Inputs

- `evaluation-dataset` (required): Repeatable cases, thresholds, and candidate behavior

## Procedure

1. Execute all evaluation cases and record expected versus actual results
2. Measure correctness, p95 latency, throughput, and failure rate
3. Verify idempotent replay, dead-letter visibility, and human escalation
4. Check authentication, redaction, audit events, and access controls
5. Publish failed thresholds and avoid averaging failures into a pass

## Decision logic

A failed required threshold blocks a passing scorecard. Security checks are not production certification and business outcomes remain unmeasured.

## Outputs

- `solution-scorecard`: Measured results, failures, security/auditability, and escalation evidence

Include measured results, estimated inputs, failures, and unmeasured outcomes separately.

## Dependencies

Use Core testing, review, and evidence capabilities by ID and version range. No external integration is required by this skill alone.

## Error handling

Stop on missing data, invalid thresholds, failed evaluation, unsafe actions, or missing approval. Preserve user work and report actual failures without inventing success.

## Safety

Use synthetic or approved data, protect customer information, and distinguish measured results from estimates and production certification.

## Examples

`examples/workflow.md` contains a synthetic scenario and is not production or customer evidence.

## Validation

Run `tests/scenarios.json` and the workflow acceptance tests. Record actual commands, outputs, and host/provider versions before changing compatibility from Untested.
