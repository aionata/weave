# WEAVE integration standard

**Version:** `weave.integration/v1`
**Status:** Phase 2 canonical format

## Purpose

An WEAVE integration describes an external provider's required capabilities without binding canonical skills to a particular MCP namespace or host tool name. Adapters map integration operations to MCP tools, CLIs, SDKs, or manual fallbacks.

## Required structure

```text
<integration-name>/
├── capability.json
├── INTEGRATION.md
├── references/           # optional provider-specific contracts
├── examples/             # optional synthetic requests/responses
└── tests/
    └── scenarios.json    # optional at Draft; required before Validated
```

`capability.json` is authoritative for provider operations, authentication, permissions, configuration, failure modes, and security. `INTEGRATION.md` documents setup and operational behavior.

## Provider contract

Each integration declares:

- Provider name, category, and whether the contract is vendor-neutral.
- Required capabilities and operations.
- Operation inputs, outputs, read-only/write behavior, and approval requirements.
- Authentication type, credential names, and scopes.
- Configuration and runtime requirements.
- Read/write permissions and external-write approval.
- Failure modes and recovery behavior.
- Data classification, TLS, redaction, and audit requirements.

Do not hardcode credentials, customer-specific identifiers, or unapproved private endpoints. Configuration references environment variables or user-managed settings instead.

## Operations

Each operation declares:

- Stable operation ID and description.
- Required or optional status.
- Read-only flag and external-write approval.
- Inputs and outputs.
- Expected failure behavior.

Canonical skills request operation IDs such as `issues.get` or `records.search`. Adapters map those IDs to actual host tools and report when no mapping exists. A missing operation cannot be simulated as a successful call.

## Authentication and configuration

Authentication metadata includes credential names and scopes, never values. Configuration declares base URLs, timeouts, retry behavior, and provider-specific settings through environment names or approved configuration references.

External writes require explicit approval and, where the provider supports it, readback verification. Record actual remote state when create/update behavior is ambiguous.

## Configurable MCP and plugin providers

Canonical capabilities must not require an organization-specific package, plugin ID, MCP server name, namespace, endpoint, or credential. Where external behavior is needed, declare stable provider-neutral operations and let users select the delivery mechanism through reviewed adapter configuration:

- **MCP:** map operation IDs to a user-configured server without assuming a fixed `mcp__*` namespace.
- **Plugin:** map the same operations to a user-selected plugin with explicit version, provenance, and permission review.
- **No-provider:** use local or manual steps and report unavailable operations without simulating success.

Configuration must identify the operation mapping, required scopes, external-write behavior, and fallback. A provider is optional unless the capability explicitly fails closed for a documented safety reason. Installing an MCP server or plugin does not prove operation availability or compatibility.

Organization-specific dependencies may remain in excluded source-audit records as historical evidence, but must not appear in canonical runtime dependencies, generated adapter defaults, installation steps, or future target replacement contracts.

## Failure modes

Declare behavior for:

- Missing credentials or insufficient scopes.
- Unsupported host integration mechanism.
- Not found, validation failure, and permission denial.
- Timeout, rate limiting, transient provider failure, and retries.
- Ambiguous writes, stale snapshots, and readback mismatches.

Retry only idempotent operations by default. Preserve local work after external-write failure and never claim success from an uncertain response.

## INTEGRATION.md sections

1. **Provider** — purpose and integration boundary.
2. **Required capabilities** — operation contracts.
3. **Authentication** — credential names, scopes, and setup.
4. **Configuration** — environment and runtime settings.
5. **Permissions** — read/write and approval requirements.
6. **Tool operations** — adapter mapping and fallback behavior.
7. **Failure modes** — expected failures and recovery.
8. **Security considerations** — data, TLS, redaction, and audit.
9. **Validation** — fake/sandbox scenarios and required live evidence where appropriate.

## Validation

Use fake or sandbox services for deterministic tests. Cover successful reads, missing credentials, unsupported operations, rate limits, external-write approval, and readback mismatch.

Label mocked integrations clearly. A fake service can verify the adapter contract but cannot prove production provider availability, permissions, or data correctness. Live verification records provider, environment, operation, result, and redacted evidence without exposing secrets.

## Template

`templates/integration/issue-tracker/` demonstrates a synthetic issue tracker with read and comment operations, scoped bearer authentication, explicit write approval, retry limits, and no real endpoint or credentials.
