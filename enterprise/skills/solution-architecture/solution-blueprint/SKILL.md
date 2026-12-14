---
name: solution-blueprint
description: Use when enterprise requirements need a complete solution blueprint with components, integration contracts, data flows, security boundaries, and deployment architecture.
---

# solution-blueprint

## Purpose

Create a solution blueprint covering system context, high/low-level design, API/event contracts, data flows, security boundaries, and deployment decisions.

## Scope

This Enterprise capability covers only that responsibility. It does not invent customer infrastructure, approval, metrics, implementation, deployment, or host compatibility.

## Trigger

Use when enterprise requirements need a complete solution blueprint with components, integration contracts, data flows, security boundaries, and deployment architecture.

## Inputs

- `requirements-feasibility` (required): Requirements, NFRs, constraints, and open technical decisions

## Procedure

1. Define system context, actors, owners, dependencies, and trust boundaries
2. Create high-level component and data-flow views
3. Specify low-level adapters, projections, read models, APIs, and event schemas
4. Define authentication, authorization, TLS, data minimization, logging, and audit boundaries
5. Describe deployment topology and keep region, volume, availability, RTO/RPO, and ownership decisions open

## Decision logic

Do not invent production topology, capacity, identity scopes, or customer infrastructure. The blueprint is a recommendation with explicit unknowns.

## Outputs

- `solution-blueprint`: System context, HLD/LLD, components, APIs/events, security, and deployment architecture

Include facts, assumptions, unknowns, recommendations, and actual evidence separately.

## Dependencies

Use Core repository analysis, design review, testing, and evidence capabilities by ID and version range. No external integration is required by this skill alone.

## Error handling

Stop on missing evidence, unsafe changes, unavailable integrations, or missing approval. Preserve customer content and report open decisions rather than inventing completion.

## Safety

Use synthetic or approved customer content, protect confidential information, and never invent customer infrastructure, capabilities, or metrics.

## Examples

`examples/workflow.md` contains a synthetic acceptance scenario and is not customer or execution evidence.

## Validation

Run `tests/scenarios.json` and the workflow acceptance tests. Record actual commands, outputs, and host versions before changing compatibility from Untested.
