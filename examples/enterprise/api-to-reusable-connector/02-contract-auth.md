# API contract and authentication

- Authentication: `oauth2-bearer`.
- Token source: `API_OAUTH_TOKEN` (name only; no value is stored).
- Scopes: customers:read, customers:write.
- Webhook signature: `hmac-sha256` with secret from `WEBHOOK_SIGNING_SECRET`.

Write operations require explicit approval. Fake transport verifies adapter behavior, not live provider permissions or availability.
