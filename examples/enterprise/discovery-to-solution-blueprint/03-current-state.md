# Current-state assessment

## Facts supplied

- The order system exposes an existing REST API.
- Drivers update milestones manually in the mobile app.
- Support staff call operations when customers ask for delivery status.
- Throughput, latency, availability, and production capacity have not been measured for this example.

## Constraints

- Integrate through the existing API gateway.
- Use the existing OAuth2 identity provider for service and user access.
- Minimize customer personal data in the read model and logs.
- Use deterministic integration logic; AI is not required for the initial solution.
- Use synthetic order and driver events for design and validation.

## Unknowns

- What transaction volume, peak rate, and data retention are required?
- Which cloud region, availability target, RTO, and RPO apply?
- Is an approved event bus available, or must polling be used initially?
- Which OAuth2 scopes and support roles are required?
- What operational budget and deployment ownership apply?

The assessment distinguishes supplied facts from unverified infrastructure, performance, and operational assumptions.
