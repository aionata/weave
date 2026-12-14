---
name: business-value-analysis
description: Use when a solution needs ROI, TCO, savings, build-versus-buy, cost-per-transaction, and business-outcome analysis with explicit assumptions.
---

# business-value-analysis

## Purpose

Calculate business-value scenarios from supplied inputs while distinguishing measured results from estimates and assumptions.

## Scope

This Enterprise capability covers evidence-based evaluation only. It does not certify production security, availability, ROI, customer outcomes, or host compatibility.

## Trigger

Use when a solution needs ROI, TCO, savings, build-versus-buy, cost-per-transaction, and business-outcome analysis with explicit assumptions.

## Inputs

- `business-assumptions` (required): Build, buy, volume, cost, and outcome inputs with evidence labels

## Procedure

1. Record evidence type and source for every business input
2. Calculate multi-year build and buy TCO from supplied costs
3. Calculate estimated savings and build-versus-buy recommendation
4. Keep cost per transaction separate from infrastructure and business outcomes
5. Mark ROI, customer savings, retention, revenue, and volume unmeasured unless evidence exists

## Decision logic

Estimated inputs cannot support a measured ROI claim. Recommendations include assumptions and sensitivity to unknown costs and volume.

## Outputs

- `business-value-analysis`: TCO, estimated savings, build-versus-buy recommendation, and unmeasured outcomes

Include measured results, estimated inputs, failures, and unmeasured outcomes separately.

## Dependencies

Use Core testing, review, and evidence capabilities by ID and version range. No external integration is required by this skill alone.

## Error handling

Stop on missing data, invalid thresholds, failed evaluation, unsafe actions, or missing approval. Preserve user work and report actual failures without inventing success.

## Safety

Use synthetic or approved data, protect customer information, and distinguish measured results from estimates and production certification.

## Examples

`examples/workflow.md` contains a synthetic scenario and is not production or customer evidence.

## Validation

Run `tests/scenarios.json` and the workflow acceptance tests. Record actual commands, outputs, and host/provider versions before changing compatibility from Untested.
