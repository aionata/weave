---
name: connector-design
description: Use when an enterprise API needs connector discovery, API contracts, authentication scopes, data mappings, and reusable extension points.
---

# connector-design

## Purpose

Design reusable connector contracts with explicit API operations, credentials, data mappings, permissions, and provider boundaries.

## Scope

This Enterprise capability covers reusable connector behavior only. It does not claim live provider availability, permissions, or vendor implementations.

## Trigger

Use when an enterprise API needs connector discovery, API contracts, authentication scopes, data mappings, and reusable extension points.

## Inputs

- `api-spec` (required): Provider operations, base URL, authentication, mappings, and webhook contracts

## Procedure

1. Discover and document API operations and idempotency
2. Define REST/GraphQL contracts, inputs, outputs, and failures
3. Declare OAuth2/service credential names and scopes without values
4. Map provider data to canonical records with validation
5. Define extension points without claiming vendor implementations

## Decision logic

No live provider permission or vendor support is inferred from a contract. External writes require explicit approval and separate verification.

## Outputs

- `connector-design`: API contracts, authentication, mappings, permissions, and extension points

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
