# QueueLess security review

## Verified by the demo runner

- Protected writes and booking reads require a bearer token.
- Invalid/missing credentials return HTTP 401.
- Booking writes use immediate transactions and idempotency keys.
- The Dockerfile uses a pinned Python minor image and a non-root `app` user.
- Data and notifications are synthetic; no external write occurs.

## Not performed

- No live vulnerability scan, container build, penetration test, or production credential review.
- No production TLS, database encryption, authentication provider, or secret-manager integration.
- No customer data or confidential production configuration is present.

These checks are demonstration evidence, not a production security approval.
