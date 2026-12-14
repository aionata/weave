---
name: evaluation-datasets
description: Use when a solution needs repeatable functional, reliability, latency, throughput, security, and failure evaluation datasets with thresholds.
---

# evaluation-datasets

## Purpose

Define repeatable evaluation cases, expected results, thresholds, and evidence requirements without production assumptions.

## Scope

This Enterprise capability covers evidence-based evaluation only. It does not certify production security, availability, ROI, customer outcomes, or host compatibility.

## Trigger

Use when a solution needs repeatable functional, reliability, latency, throughput, security, and failure evaluation datasets with thresholds.

## Inputs

- `candidate` (required): Synthetic or approved candidate behavior and acceptance thresholds

## Procedure

1. Define valid, invalid, ambiguous, failure, and replay cases
2. Record expected results and measurable correctness thresholds
3. Define latency, throughput, failure-rate, security, and escalation thresholds
4. Use synthetic or approved data and make procedures repeatable
5. Record what production evidence remains unmeasured

## Decision logic

A threshold must be measurable and traceable. Synthetic datasets cannot establish production availability, security certification, or business outcomes.

## Outputs

- `evaluation-dataset`: Repeatable cases, expected results, thresholds, and evidence contract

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
