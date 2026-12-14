# GitLab integration

## Provider

GitLab is accessed through a declared CLI adapter. No endpoint or credential value is embedded in this integration.

## Required capabilities

`merge-requests.create`, `merge-requests.view`, `merge-requests.comments`, `merge-requests.diff`.

## Authentication

Use the provider CLI's existing authenticated session. Do not print or store tokens in manifests, logs, or generated output.

## Configuration

Use the provider CLI and its configured host. Require an authenticated status check before operations.

## Permissions

Read operations use read-only access. Create, comment, and other external writes require explicit user approval.

## Tool operations

Use the declared CLI adapter. If it is unavailable, report the operation unavailable and use documented manual steps without simulating success.

## Failure modes

Missing authentication, unavailable CLI, provider errors, and ambiguous writes produce explicit failures. Preserve local work and verify actual remote state before reporting success.

## Security considerations

Use minimum required access, redact secrets and customer data from logs, and record only operation, result, and redacted evidence.

## Validation

Use fake-provider scenarios in `tests/scenarios.json`. Fake tests verify adapter behavior, not live provider availability or permissions.
