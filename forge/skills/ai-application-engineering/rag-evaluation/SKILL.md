---
name: rag-evaluation
description: Use when an AI feature needs retrieval, grounding, evaluation datasets, citation checks, cost/latency analysis, and automation pattern selection.
---

# rag-evaluation

## Purpose

Implement retrieval-augmented answers with citations, unknown-question refusal, evaluation failures, and measured cost and latency.

## Scope

This Forge capability covers implementation-oriented behavior, not generic tutorials or unsupported provider claims. Respect the target project's existing stack and integration contracts.

## Trigger

Use when an AI feature needs retrieval, grounding, evaluation datasets, citation checks, cost/latency analysis, and automation pattern selection.

## Inputs

- `knowledge-documents` (required): Approved documents and evaluation cases with expected answers and citations

## Procedure

1. Choose deterministic workflow, rules, traditional software, LLM assistance, or agents based on problem shape
2. Index approved documents and retrieve the highest-supported evidence
3. Return grounded text and citations or `not enough information`
4. Compare expected answers and citations and publish every failure
5. Measure actual runtime, provider cost, and estimated tokens without confusing estimates with provider metering

## Decision logic

Unknown questions must not receive fabricated answers. Evaluation failures remain failures even when other cases pass. Agentic orchestration requires explicit justification.

## Outputs

- `rag-evaluation`: Retrieval results, citation correctness, failures, and measured cost/latency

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
