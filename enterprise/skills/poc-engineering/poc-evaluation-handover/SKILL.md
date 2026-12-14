---
name: poc-evaluation-handover
description: Use when a POC needs evaluation against expected results, demo packaging, known limitations, and human handover decisions.
---

# poc-evaluation-handover

## Purpose

Compare actual results to expected criteria and package a reproducible demo and handover without claiming production readiness.

## Scope

This Enterprise capability covers only the declared POC responsibility. It does not prove production integration, deployment, customer outcome, or host compatibility.

## Trigger

Use when a POC needs evaluation against expected results, demo packaging, known limitations, and human handover decisions.

## Inputs

- `poc-implementation` (required): Actual implementation, test, integration, and output evidence

## Procedure

1. Compare actual summary and test output with expected results
2. Report failed cases and unverified behavior explicitly
3. Package setup, demo data, commands, and expected results
4. Document real versus mocked integrations and known production gaps
5. Request human acceptance of POC scope and next decisions

## Decision logic

A successful demonstration proves only the declared POC criteria. Production transition requires separate security, scaling, resilience, deployment, and operational review.

## Outputs

- `poc-evaluation-handover`: Evaluation, demo instructions, limitations, and pending approval decision

Include actual execution, failures, mocked integrations, and production limitations.

## Dependencies

Use Core TDD, testing, review, and evidence capabilities by ID and version range. External provider integrations require separate declared contracts and approval.

## Error handling

Stop on missing scope, unsafe data, failed tests, unavailable required integrations, or missing approval. Preserve user work and report actual failures without inventing completion.

## Safety

Use synthetic or approved data, label mocked integrations, protect customer information, and never infer production readiness from POC success.

## Examples

`examples/workflow.md` contains a synthetic scenario and is not production evidence.

## Validation

Run `tests/scenarios.json`, the POC template tests, and workflow acceptance tests. Record actual commands, outputs, and host/provider versions before changing compatibility from Untested.
