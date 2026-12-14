# Architecture decision record

## Decision

Use a **Deterministic integration workflow** with API/event adapters and a shared read model.

## Alternatives

- Replace order/mobile systems: rejected because the brief requires retaining them.
- **Agentic orchestration is not selected**: the supplied facts do not require autonomous judgment.
- Direct support queries to both source systems: rejected because delayed updates and exception visibility need a shared projection.

## Tradeoffs

- Deterministic workflow is simpler and auditable but requires explicit mapping and exception rules.
- Shared read model improves support visibility but introduces synchronization and retention decisions.
- Event bus can reduce latency if approved; polling is a simpler initial fallback with different staleness behavior.

## Open decisions

Transaction volume, cloud region, availability, RTO/RPO, event bus availability, OAuth scopes, retention, budget, and deployment ownership remain unresolved.
