# QueueLess architecture

## Decision

Use a small Python monolith with SQLite and a standard-library HTTP server. It is intentionally small and reproducible without third-party dependencies.

## Components

- HTML landing page and health endpoint.
- Slot API with cache invalidation after writes.
- Booking API with bearer authentication, idempotency keys, and immediate transactions.
- Booking table with a unique reference and transactional conflict checks.
- Confirmation job table with synthetic completion and no external delivery.

## Data model

- `slots`: id, start, duration, active.
- `bookings`: id, slot_id, reference, status.
- `idempotency_keys`: key, booking_id.
- `jobs`: id, booking_id, kind, status.

## Alternatives

- Microservices: unnecessary operational complexity.
- AI matching: not required by the brief.
- External notifications: excluded until separately approved.

Production host, authentication model, timezone, cancellation policy, notifications, and volume remain open decisions.
