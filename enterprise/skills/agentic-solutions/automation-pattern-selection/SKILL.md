---
name: automation-pattern-selection
description: Use when an automation opportunity requires comparing deterministic workflow, rules, traditional software, LLM assistance, single/multi-agent, and hybrid architectures.
---

# automation-pattern-selection

## Purpose

Select the simplest appropriate automation pattern with explicit justification, human approval, and escalation boundaries.

## Scope

This Enterprise capability evaluates and designs automation only with explicit evidence and human decision boundaries. It does not make agents the default or claim production execution.

## Trigger

Use when an automation opportunity requires comparing deterministic workflow, rules, traditional software, LLM assistance, single/multi-agent, and hybrid architectures.

## Inputs

- `automation-brief` (required): Problem, users, desired outcome, constraints, known rules, and unknowns

## Procedure

1. Assess whether known rules and structured inputs fully define the task
2. Compare deterministic workflow, rules, traditional software, LLM assistance, single-agent, multi-agent, and hybrid approaches
3. Evaluate need for autonomous judgment, unstructured interpretation, and collaboration
4. Require human approval for high-impact or ambiguous outcomes
5. Record decision drivers and unresolved requirements

## Decision logic

Do not select agents when deterministic rules suffice. Agentic architectures require explicit justification and human escalation.

## Outputs

- `pattern-decision`: Selected pattern, alternatives, justification, and human decision boundaries

Include actual execution, failures, auditability, and cost evidence.

## Dependencies

Use Core testing, review, and evidence capabilities by ID and version range. Provider/model integrations require declared contracts and availability checks.

## Error handling

Stop on missing evidence, unsafe autonomy, unavailable providers, failed evaluation, or missing approval. Preserve user work and publish failures without inventing completion.

## Safety

Use synthetic or approved enterprise content, protect sensitive data, and require human approval for high-impact outcomes and external writes.

## Examples

`examples/workflow.md` contains a synthetic scenario and is not production evidence.

## Validation

Run `tests/scenarios.json` and the workflow acceptance tests. Record actual commands, outputs, and host/provider versions before changing compatibility from Untested.
