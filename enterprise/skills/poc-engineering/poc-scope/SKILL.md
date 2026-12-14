---
name: poc-scope
description: Use when a proof of concept needs bounded scope, exclusions, measurable success criteria, and explicit production-readiness limits.
---

# poc-scope

## Purpose

Define what a POC will prove, what it will not prove, and the actual evidence required for success.

## Scope

This Enterprise capability covers only the declared POC responsibility. It does not prove production integration, deployment, customer outcome, or host compatibility.

## Trigger

Use when a proof of concept needs bounded scope, exclusions, measurable success criteria, and explicit production-readiness limits.

## Inputs

- `poc-brief` (required): Problem, users, desired outcome, constraints, success criteria, and unknowns

## Procedure

1. Frame the problem and intended users
2. Define desired outcome and bounded POC scope
3. List exclusions, mocked behavior, and production decisions outside the POC
4. Define success criteria and acceptance thresholds requiring actual evidence
5. Record open security, scaling, integration, and operational questions

## Decision logic

A POC is not production readiness. Scope cannot silently expand to include unapproved integrations, customer data, or production deployment.

## Outputs

- `poc-scope`: Scope, exclusions, success criteria, and production boundaries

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
