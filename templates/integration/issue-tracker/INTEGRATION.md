# Synthetic issue-tracker integration

## Provider

This is a vendor-neutral issue-tracking contract for reading issues and adding approved comments. It uses a synthetic provider and contains no real endpoint or credentials.

## Required capabilities

- `issues.get`: read one issue by ID and return actual provider state.
- `issues.add-comment`: add an approved comment and verify its text through readback.

Adapters map these operations to an actual provider's MCP tools, CLI, or SDK. An unsupported operation is reported as unavailable.

## Authentication

Use a bearer token from `ISSUE_TRACKER_TOKEN` with minimum scopes `issues:read` for reads and `issues:write` for comments. Never place the token in manifests, logs, issue text, or generated output.

## Configuration

- Base URL: read from `ISSUE_TRACKER_BASE_URL` and require TLS.
- Timeout: 30 seconds.
- Retry: at most three attempts with exponential backoff for idempotent reads on 429/5xx.
- Never automatically retry an ambiguous comment write.

## Permissions

Read operations require `issues:read`. Comments require `issues:write` and explicit user approval of the exact text. A missing scope stops the call.

## Tool operations

Prefer a configured MCP adapter. If unavailable, use a declared CLI adapter. If neither supports the operation, report it unavailable or provide text for manual submission marked `not posted`.

Read back every comment before reporting success. Ambiguous create responses require readback before any retry decision.

## Failure modes

- Missing credentials/scopes: stop without calling the provider.
- Not found: report the missing issue without inventing content.
- Timeout/rate limit: retry only idempotent reads within the configured limit.
- Ambiguous write: read back before retrying and never duplicate automatically.
- Readback mismatch: report failure and stop without claiming success.

## Security considerations

Require TLS and minimum scopes. Issue content may be internal. Redact tokens, customer data, and secrets from logs. Audit operation, issue ID, approval, result, and redacted readback evidence only.

## Validation

Use fake-provider scenarios in `tests/scenarios.json` for reads, missing credentials, approval, readback mismatch, and retry behavior. Fake tests verify the contract, not real provider availability or permissions.
