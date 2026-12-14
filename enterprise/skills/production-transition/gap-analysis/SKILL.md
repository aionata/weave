---
name: gap-analysis
description: Use when analyze POC-to-production gaps across code, integrations, data, security, scalability, and operations.
---

# gap-analysis

## Purpose

Analyze POC-to-production gaps across code, integrations, data, security, scalability, and operations.

## Scope

Evidence-based planning and documentation only. This skill does not execute deployments, certify compliance, or approve production readiness.

## Trigger

Use when analyze POC-to-production gaps across code, integrations, data, security, scalability, and operations.

## Inputs

- `evidence` (required): supplied requirements, system facts, test reports, assumptions, and unknowns.

## Procedure

1. Inventory POC evidence and exclusions
2. Check each production gate against durable evidence
3. Record open gaps, owners, and acceptance criteria
4. Do not infer readiness from a working demo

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
