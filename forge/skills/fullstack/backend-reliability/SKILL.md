---
name: backend-reliability
description: Use when backend features need bearer/service authentication, background jobs, cache invalidation, idempotency, retries, and concurrency safety.
---

# backend-reliability

## Purpose

Implement backend reliability through scoped authentication, idempotent writes, background-job tracking, cache invalidation, and explicit failure behavior.

## Scope

This Forge capability covers implementation-oriented behavior, not generic tutorials or unsupported provider claims. Respect the target project's existing stack and integration contracts.

## Trigger

Use when backend features need bearer/service authentication, background jobs, cache invalidation, idempotency, retries, and concurrency safety.

## Inputs

- `application-architecture` (required): API contracts, data model, and operational constraints

## Procedure

1. Require scoped authentication for protected writes and reads
2. Use idempotency keys to return the original result without duplicating writes or jobs
3. Prevent conflicting bookings with an immediate transaction and uniqueness/invariant checks
4. Invalidate affected caches after every write
5. Track background jobs explicitly and label synthetic completion versus external delivery

## Decision logic

An idempotent retry must not create another booking or job. Missing/invalid credentials return 401, conflicts return 409, and unavailable external delivery is not reported as complete.

## Outputs

- `reliability-behavior`: Authentication, idempotency, jobs, cache behavior, concurrency, and failure evidence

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
