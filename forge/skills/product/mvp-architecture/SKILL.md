---
name: mvp-architecture
description: Use when MVP requirements need product architecture, API and database design, AI feasibility, alternatives, and open technical decisions.
---

# mvp-architecture

## Purpose

Choose the simplest product architecture and define API/data invariants, AI feasibility, alternatives, and open decisions.

## Scope

This Forge capability covers only that responsibility. It does not claim user research, implementation, deployment, market fit, or host compatibility.

## Trigger

Use when MVP requirements need product architecture, API and database design, AI feasibility, alternatives, and open technical decisions.

## Inputs

- `product-requirements` (required): PRD, acceptance criteria, and constraints

## Procedure

1. Select the simplest architecture that satisfies requirements and existing stack constraints
2. Define components, API contracts, data ownership, invariants, and security boundaries
3. Evaluate deterministic software, rules, LLM assistance, and agents before choosing AI
4. Compare monolith, microservices, and client-only approaches with tradeoffs
5. Record open hosting, authentication, notification, migration, and scaling decisions

## Decision logic

Do not choose AI or microservices by default. Concurrent booking requires shared persistence invariants; matching that is simple and rule-based does not need AI.

## Outputs

- `mvp-architecture`: Components, API and data design, alternatives, and open technical decisions

Include assumptions, unknowns, and actual execution evidence.

## Dependencies

Use the existing project stack and Core capabilities by ID and version range. No external integration is required by this skill alone.

## Error handling

Stop on missing evidence, unsafe changes, unavailable integrations, or missing approval. Preserve user work and report open decisions rather than inventing completion.

## Safety

Use hypothetical or approved product content, avoid real user/customer data, and make no unapproved external commitments.

## Examples

`examples/workflow.md` contains a hypothetical acceptance scenario and is not execution evidence.

## Validation

Run `tests/scenarios.json` and the workflow acceptance tests. Record actual commands, outputs, and host versions before changing compatibility from Untested.
