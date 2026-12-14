---
name: rfp-compliance
description: Use when extract RFP/RFI requirements and map evidence-backed compliance without unsupported claims.
---

# rfp-compliance

## Purpose

Extract RFP/RFI requirements and map evidence-backed compliance without unsupported claims.

## Scope

Evidence-based planning and documentation only. This skill does not execute deployments, certify compliance, or approve production readiness.

## Trigger

Use when extract RFP/RFI requirements and map evidence-backed compliance without unsupported claims.

## Inputs

- `evidence` (required): supplied requirements, system facts, test reports, assumptions, and unknowns.

## Procedure

1. Extract atomic requirements and source references
2. Map supplied product evidence to every requirement
3. Mark unsupported, partial, unclear, and not-applicable responses
4. Never invent certifications or customer references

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
