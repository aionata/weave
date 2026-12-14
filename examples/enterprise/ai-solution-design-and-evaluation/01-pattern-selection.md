# Automation pattern selection

## Decision

**Deterministic workflow is selected** because the supplied routing rules are complete, bounded, and explainable.

## Alternatives evaluated

- Rules-based automation: suitable for supplier and amount predicates, wrapped by the deterministic workflow.
- Traditional software: sufficient for state, idempotency, and audit storage.
- LLM-assisted processing: not justified because no unstructured interpretation is required.
- **Single-agent and multi-agent architectures are not selected**: autonomous judgment and collaboration are not needed.
- Hybrid architecture: unnecessary until new requirements justify model-assisted interpretation.
- Human approval and escalation remain mandatory for finance-review and ambiguous outcomes.

No agentic architecture is justified by the current evidence.
