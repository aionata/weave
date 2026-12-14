---
name: llm-integration
description: Use when an AI feature needs provider calls, structured answers, tool permissions, validation, retries, and honest unavailable fallbacks.
---

# llm-integration

## Purpose

Implement provider/tool contracts that return structured, grounded outputs with validation, retries, and explicit unavailable behavior.

## Scope

This Forge capability covers implementation-oriented behavior, not generic tutorials or unsupported provider claims. Respect the target project's existing stack and integration contracts.

## Trigger

Use when an AI feature needs provider calls, structured answers, tool permissions, validation, retries, and honest unavailable fallbacks.

## Inputs

- `provider-contract` (required): Provider operations, inputs/outputs, credentials, and tool permissions

## Procedure

1. Declare provider/tool operations, inputs, outputs, permissions, and credentials
2. Validate structured output, citations, and tool results against the contract
3. Retry only idempotent operations with bounded exponential backoff
4. Use deterministic or explicitly unavailable fallback rather than inventing a provider response
5. Record actual provider execution and redacted evidence

## Decision logic

An unsupported operation or provider response is not a success. Fake providers are labelled and cannot prove live integration.

## Outputs

- `provider-results`: Structured answers, citations, validation, retries, and failure evidence

Include actual execution, evaluation, failure, and cost evidence.

## Dependencies

Use the target project's existing stack and Core capabilities by ID and version range. Provider and model integrations require declared contracts and availability checks.

## Error handling

Stop on invalid inputs, missing provider contracts, unsafe behavior, unavailable integrations, or failed evaluations. Preserve user work and report actual failures and partial evidence.

## Safety

Use synthetic or approved content, protect credentials and customer data, and never fabricate provider execution or external writes.

## Examples

`examples/workflow.md` contains a synthetic implementation scenario and is not proof of live provider execution.

## Validation

Run `tests/scenarios.json` and relevant working examples. Record actual commands, outputs, provider behavior, and host versions before changing compatibility from Untested.
