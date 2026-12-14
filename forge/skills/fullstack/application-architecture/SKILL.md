---
name: application-architecture
description: Use when a full-stack feature needs component architecture, API contracts, data models, security boundaries, and deployment tradeoffs.
---

# application-architecture

## Purpose

Produce implementation-oriented full-stack architecture with accessible UI, backend modules, API contracts, database invariants, and justified alternatives.

## Scope

This Forge capability covers implementation-oriented behavior, not generic tutorials or unsupported provider claims. Respect the target project's existing stack and integration contracts.

## Trigger

Use when a full-stack feature needs component architecture, API contracts, data models, security boundaries, and deployment tradeoffs.

## Inputs

- `requirements` (required): User journeys, acceptance criteria, stack, and operational constraints

## Procedure

1. Map user journeys to accessible frontend components and observable states
2. Design backend modules, API contracts, error behavior, and compatibility
3. Model database ownership, keys, relations, invariants, migrations, and concurrency
4. Define authentication, authorization, service permissions, and data boundaries
5. Compare monolith, microservices, client-only, and server-rendered approaches using requirements and team constraints

## Decision logic

Do not select AI, microservices, or a new framework by default. Choose the simplest architecture that satisfies behavior, data integrity, accessibility, and operations.

## Outputs

- `application-architecture`: Components, API and data design, security boundaries, alternatives, and open decisions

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
