# QueueLess deployment plan

- Build one pinned Python image with a non-root runtime user.
- Keep the SQLite database on an explicitly provisioned volume in any real deployment.
- Verify health, booking creation, idempotency, conflicts, and rollback before promotion.
- Roll back by restoring the previous image and preserving the database volume.
- Do not deploy from this demo: production host, authentication, timezone, notifications, data migration, and volume are unresolved.

No Docker build or deployment is executed in the demonstration.
