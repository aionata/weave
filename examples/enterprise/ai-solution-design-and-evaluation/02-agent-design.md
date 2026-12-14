# Agent responsibilities and tool contracts

**No agent role is created.** Deterministic routing, idempotency, and audit code own the example.

## Future agent contract boundary

If later requirements justify an agent, define responsibility, allowed tools, inputs/outputs, permissions, human escalation, and prohibited actions before implementation. An agent must not approve finance outcomes or call external systems without approval.

Current tools are deterministic validation, routing, idempotency lookup, and audit recording; no external provider tools are present.
