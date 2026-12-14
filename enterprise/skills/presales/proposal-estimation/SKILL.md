---
name: proposal-estimation
description: Use when create technical proposals, architecture narratives, estimates, and vendor comparisons with explicit assumptions.
---

# proposal-estimation

## Purpose

Create technical proposals, architecture narratives, estimates, and vendor comparisons with explicit assumptions.

## Scope

Evidence-based planning and documentation only. This skill does not execute deployments, certify compliance, or approve production readiness.

## Trigger

Use when create technical proposals, architecture narratives, estimates, and vendor comparisons with explicit assumptions.

## Inputs

- `evidence` (required): supplied requirements, system facts, test reports, assumptions, and unknowns.

## Procedure

1. Trace requirements to proposed architecture
2. Estimate only from supplied quantities and rates
3. Compare vendors using supplied evidence
4. Keep assumptions, exclusions, and unresolved decisions visible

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
