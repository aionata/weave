# QueueLess PRD

## Goal

Help a small service business manage appointment slots and client bookings without spreadsheet coordination or double booking.

## Users

- Coordinator: creates slots and reviews bookings.
- Client: books an open slot with an on-screen reference.

## Acceptance criteria

- Given a valid slot, the coordinator can create it with a unique ID.
- Given an open slot, an authenticated request creates exactly one booking and one confirmation job.
- Repeating the same idempotency key returns the same booking without another job.
- A different request for a booked slot returns a conflict.
- Missing credentials are rejected with HTTP 401.
- The health endpoint and browser landing page are accessible.

## Non-functional requirements

- Keyboard-readable HTML and structured JSON errors.
- SQLite persistence with transactional conflict prevention.
- Synthetic data and no external notification delivery.
- No production host, SLA, or customer outcome is claimed.
