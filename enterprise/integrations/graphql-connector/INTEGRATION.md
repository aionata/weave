# GraphQL connector

## Provider

Vendor-neutral GraphQL connector with injectable transport and token provider. No live provider is configured by default.

## Required capabilities

`graphql.query`, `graphql.mutation`, `auth.token`, `contract.test`.

## Authentication

Use OAuth2 bearer tokens from `API_OAUTH_TOKEN` and webhook signing secrets from `WEBHOOK_SIGNING_SECRET`. Values are never stored in manifests or logs.

## Configuration

Configure base URL through `API_BASE_URL`, 30-second timeouts, bounded idempotent retries, and provider-specific extension points. Listed vendors/clouds are extension points, not implemented adapters.

## Permissions

Read requires `api:read`; writes require `api:write` and explicit approval. Fake transport performs no external writes.

## Tool operations

Use the reusable connector adapter with an injected transport. Missing providers use fake transport only for contract tests and remain unverified for production.

## Failure modes

Retry only idempotent reads on 429/transient 5xx. Do not retry ambiguous writes automatically. Missing credentials and failed contract tests block production claims.

## Security considerations

Use TLS, scoped tokens, HMAC webhook verification, synthetic data, and redacted logs. Never store tokens or signing secrets in artifacts.

## Validation

Run `test_connector.py` and `tests/scenarios.json`. Fake tests verify adapter contracts, not live provider availability or permissions.
