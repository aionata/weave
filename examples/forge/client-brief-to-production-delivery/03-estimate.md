# Scope and estimation

## Workstreams and relative complexity

| Workstream | Relative complexity | Evidence and assumptions |
|---|---|---|
| Slot and booking model | Small | Simple relational model and uniqueness constraint |
| Coordinator workflow | Small–medium | CRUD, daily list, and export |
| Client booking/cancellation | Medium | Atomic booking, references, and accessible pages |
| Testing and review | Medium | Concurrency, behavior, accessibility, and regression evidence |
| Deployment and handover | Small | One monolith and documented setup |

## Assumptions and exclusions

- Notification delivery, production authentication, hosting, volume, timezone, and cancellation policy are not estimated until decided.
- No production implementation, deployment, or customer outcome is claimed by this estimate.

**No delivery date or cost commitment is made without team capacity, technical review, and confirmed scope.**
