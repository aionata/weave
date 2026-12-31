# QueueLess Forge demonstration

A small booking product implemented with Python standard-library HTTP, SQLite, bearer authentication, idempotency, transactions, cache invalidation, and synthetic background jobs.

## Run the API

```bash
python3 tests/fixtures/queueless/app.py
```

The server prints a local port as JSON. Use the `test-token` bearer token for protected operations.

## Run the reproducible demo

```bash
python3 tests/fixtures/queueless/scripts/run-demo.py --out /tmp/queueless-demo
```

The runner starts the API on an ephemeral port, performs real HTTP calls, checks the Dockerfile/security boundaries, and writes `execution.json`. It refuses to overwrite an existing execution report.

## Limits

No production deployment, external notification, live vulnerability scan, customer outcome, or host compatibility claim is made. Human approval remains pending.
