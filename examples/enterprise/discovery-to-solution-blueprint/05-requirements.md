# Requirements and NFRs

## Functional requirements

- Ingest order and driver milestones through approved API or event contracts.
- Maintain a shared read model with latest milestone and exception state.
- Support search by order reference and last-updated timestamp.
- Expose failed, delayed, and unauthorized updates as operational exceptions.

## Non-functional requirements

- OAuth2 and TLS protect service and user access.
- Customer personal data is minimized in read models and logs.
- API/event contracts are validated and observable.
- Volume, peak rate, retention, availability, RTO, RPO, and capacity targets remain open until supplied.

## Traceability

Every requirement maps to the desired outcome or a named security/operational constraint; no unsupported target is added.
