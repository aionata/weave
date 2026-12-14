# Feasibility and automation pattern selection

## Decision

Use deterministic retrieval-augmented answering with citations, not an agent or live LLM. The task is bounded document lookup, so deterministic software is sufficient and safer.

## Alternatives

- Traditional search alone: insufficient because answers and citations must be evaluated.
- LLM assistance: unnecessary and would add cost and uncertainty.
- Single/multi-agent orchestration: unjustified for this small retrieval task.

No external model or provider integration is assumed.
