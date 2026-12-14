---
name: operational-readiness
description: Use when plan security, scalability, resilience, deployment, observability, and rollback with evidence-backed gates.
---

# operational-readiness

## Purpose

Plan security, scalability, resilience, deployment, observability, and rollback with evidence-backed gates.

## Scope

Evidence-based planning and documentation only. This skill does not execute deployments, certify compliance, or approve production readiness.

## Trigger

Use when plan security, scalability, resilience, deployment, observability, and rollback with evidence-backed gates.

## Inputs

- `evidence` (required): supplied requirements, system facts, test reports, assumptions, and unknowns.

## Procedure

1. Assess security and scalability evidence
2. Define deployment and resilience controls
3. Define observability, rollback triggers, and recovery
4. Never execute deployment or infrastructure writes in planning workflows

## Decision logic

A claim requires source evidence. Missing or failed evidence remains an open gap. A working POC or plan is never a production approval.

## Outputs

- `reviewed-artifact`: traceable results, gaps, assumptions, recommendations, and pending approval.

## Dependencies

No external provider is required. Compose Core review and testing capabilities by stable ID when needed.

## Error handling

Stop on missing required evidence or unsafe requests. Preserve existing artifacts and report failures rather than inventing support.

## Safety

Use synthetic or approved data. Never invent certifications, capabilities, references, metrics, approvals, or production readiness.

## Examples

`examples/workflow.md` is synthetic and not customer, certification, or production evidence.

## Validation

Use `tests/scenarios.json` and workflow tests. Compatibility remains Untested until host execution is recorded.
