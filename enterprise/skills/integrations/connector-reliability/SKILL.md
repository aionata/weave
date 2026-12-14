---
name: connector-reliability
description: Use when a connector needs retries, rate limits, webhook verification, error handling, and executable contract/integration tests.
---

# connector-reliability

## Purpose

Implement reliable connector behavior with bounded idempotent retries, safe write behavior, webhook verification, and fake-provider contract tests.

## Scope

This Enterprise capability covers reusable connector behavior only. It does not claim live provider availability, permissions, or vendor implementations.

## Trigger

Use when a connector needs retries, rate limits, webhook verification, error handling, and executable contract/integration tests.

## Inputs

- `connector-design` (required): API contracts, operations, and authentication boundaries

## Procedure

1. Retry only idempotent reads on 429 and transient 5xx responses with bounded exponential backoff
2. Do not retry ambiguous writes automatically
3. Enforce configured request intervals and timeouts
4. Verify HMAC webhook signatures with constant-time comparison
5. Execute fake-provider contract tests and report live-provider behavior as unverified

## Decision logic

Fake tests verify adapter behavior only. A failed contract test or missing credential blocks production claims; no external write is simulated as successful.

## Outputs

- `connector-reliability`: Retry, rate-limit, webhook, failure, and test evidence

Include actual fake-provider evidence, failures, and unverified live behavior.

## Dependencies

Use Core review and test-evidence capabilities by ID and version range. Provider integrations require separate declared contracts and approval.

## Error handling

Stop on missing contracts, unsafe credentials, failed tests, unavailable providers, or unapproved external writes. Preserve user work and report actual failures without inventing provider success.

## Safety

Use synthetic provider data, declare credential names without values, protect customer information, and never infer production integration success from fake tests.

## Examples

`examples/workflow.md` contains a synthetic scenario and is not production evidence.

## Validation

Run `tests/scenarios.json`, REST/GraphQL unit tests, and workflow acceptance tests. Record actual provider and host versions before changing compatibility from Untested.
