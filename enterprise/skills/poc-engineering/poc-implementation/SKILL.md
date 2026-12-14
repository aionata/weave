---
name: poc-implementation
description: Use when a POC needs reproducible scaffolding, synthetic data, real or mocked integrations, implementation, and executable tests.
---

# poc-implementation

## Purpose

Implement a reproducible POC with explicit local/mock integration boundaries, synthetic data, deterministic workflows, and actual tests.

## Scope

This Enterprise capability covers only the declared POC responsibility. It does not prove production integration, deployment, customer outcome, or host compatibility.

## Trigger

Use when a POC needs reproducible scaffolding, synthetic data, real or mocked integrations, implementation, and executable tests.

## Inputs

- `poc-scope` (required): Approved POC scope and success criteria

## Procedure

1. Choose a simple architecture matching the POC scope
2. Scaffold a reproducible project with standard project conventions
3. Create clearly labelled synthetic data and expected results
4. Implement real local integrations and mocked external providers with explicit boundaries
5. Write and run unit/integration tests and preserve actual output

## Decision logic

Mocked integrations cannot prove provider availability or production behavior. Test failures remain failures and no deployment is inferred.

## Outputs

- `poc-implementation`: Architecture, scaffold, data, integrations, implementation, and test evidence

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
