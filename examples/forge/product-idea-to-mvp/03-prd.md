# Product requirements document

## Goal

Validate whether neighbors can coordinate short skill-sharing sessions without manual scheduling.

## User stories and acceptance criteria

- As a provider, I can publish a skill offer with duration, location preference, and available times.
  - Given valid details, saving shows the offer with its status and reference.
  - Given missing details, saving is rejected with an accessible explanation.
- As a learner, I can request an open session and receive an on-screen booking reference.
  - Given an open session, one request creates one booking reference.
  - Given two requests for the same slot, only one succeeds.
- As either participant, I can cancel and see the updated status.
- As a coordinator, I can see requests and completed sessions for evaluation.

## Non-functional requirements

- Keyboard-accessible, responsive pages with clear empty/error states.
- Atomic request handling to prevent double booking.
- Synthetic profiles and sessions with no real personal data, payments, ratings, or notification delivery.
