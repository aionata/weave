# Solution blueprint

## System context

Order system and driver mobile app remain system owners. A proposed integration service and read model serve support search and operational exception handling. OAuth2 identity and API gateway are trust dependencies from the brief.

## High-level design

- Integration service validates, maps, and records milestones.
- Shared read model stores latest status and exception state.
- Support API/UI searches by order reference.
- Operational view exposes delayed and failed updates.

## Low-level design

- REST/event input adapter with schema validation.
- Idempotent milestone projection keyed by order reference and source event ID.
- Read model with latest-status and exception tables.
- Support query endpoint with role-based access and audit metadata.

## API and event design

- Inputs: order milestone and driver status events with source ID, order reference, timestamp, and payload schema.
- Outputs: support status query and operational exception list.
- Failures: invalid contract, unauthorized access, stale event, duplicate event, and unavailable source.

## Security boundaries

Use OAuth2 service/user scopes, TLS, minimal PII, redacted logs, and explicit support/operations roles. No credential or production scope is embedded.

## Deployment architecture

Deploy one integration service and one read-model store in an approved environment after volume, region, availability, RTO/RPO, and ownership are decided. Event bus versus polling remains open.
