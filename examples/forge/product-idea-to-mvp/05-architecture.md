# Product architecture

## Decision

Use a small Node.js and TypeScript monolith with SQLite, matching the constraints.

## API and data design

- Offers: id, skill, description, duration, location preference, times, status.
- Bookings: id, offer_id, participant references, status, booking reference, created/cancelled timestamps.
- Requests: atomic create with a uniqueness constraint for active booking per offer.

## Constraints and alternatives

- AI features are not included because matching is rule-based and does not require them.
- Microservices are not selected because the small transactional scope benefits from one deployable unit.
- Payments, ratings, and notification delivery are outside the MVP boundary.

## Open technical decisions

- Is there enough local demand to justify an MVP?
- What trust and safety information is required before strangers meet?
- Which location, cancellation, and notification policies are required?
- What hosting, pricing, retention, and acquisition assumptions are valid?
