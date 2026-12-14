---
name: review-design-doc
description: Walk through a design document's decisions, risks, mitigations, and open questions with the user. Use when the user wants an interactive review of an existing design document.
---

# review-design-doc

## Purpose

Interactively examine design decisions, risks, mitigations, alternatives, and open questions without inventing architecture facts.

## Scope

This capability owns only that responsibility. It does not duplicate adjacent review, testing, or design workflows and does not claim installed-host execution.

## Trigger

Walk through a design document's decisions, risks, mitigations, and open questions with the user. Use when the user wants an interactive review of an existing design document.

## Inputs

- `design-document` (required): Design document and available repository evidence
- `review-focus` (optional): Decisions or risk areas to prioritize

## Procedure

1. Read the document and identify decisions, drivers, alternatives, and claimed constraints
2. Check claims against available repository and operational evidence
3. Examine failure modes, NFRs, security, rollout, and mitigation ownership
4. Ask focused questions for ambiguity and record decisions and open questions
5. Summarize findings with facts, assumptions, unknowns, and recommendations separated

## Decision logic

Do not redesign by preference or invent infrastructure, metrics, certifications, or capabilities. If evidence is missing, mark the decision open rather than filling the gap.

## Outputs

- `design-review`: Decision findings, risks, mitigations, alternatives, and open questions with evidence

Include actual results, unavailable checks, and unassessed behavior.

## Dependencies

Dependencies and optional integrations are declared in `capability.json`. Use shared capabilities by ID and version range rather than copying their procedures.

## Error handling

Stop on invalid inputs, missing required evidence, unsafe changes, or failed quality gates. Preserve user work and report actual failures and partial results.

## Safety

Use only approved design and repository evidence; do not disclose confidential architecture or customer details.

## Examples

`examples/workflow.md` contains synthetic representative scenarios and does not claim execution evidence.

## Validation

Run `tests/scenarios.json` and the representative acceptance checks. Record actual commands, outputs, and host versions before changing compatibility from Untested.
