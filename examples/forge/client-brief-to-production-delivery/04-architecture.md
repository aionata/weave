# Architecture decision record

## Decision

Use a small monolith with Node.js and TypeScript and SQLite, as required by the brief.

## Components

- Coordinator web workflow for slots, bookings, and export.
- Client booking and cancellation pages with accessible confirmation states.
- Application service enforcing slot state and booking invariants.
- SQLite persistence with a uniqueness constraint and transaction tests.
- Test fixtures using synthetic appointments.

## Security and data boundaries

No real customer data or notification delivery is used. Coordinator authentication, notification channels, timezone, cancellation policy, hosting, and expected volume remain open decisions.

## Alternatives considered

- Microservices: rejected as unnecessary operational complexity for the current scope.
- AI-assisted booking: rejected because the brief does not require it.
- Client-only state: rejected because concurrent booking requires a shared persistence invariant.
