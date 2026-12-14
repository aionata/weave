# Microsoft Graph connector

## Provider

Read-only Microsoft Graph v1.0 integration built on the reusable WEAVE REST connector. It supports the current user profile, bounded message pages, and same-origin collection pagination. Microsoft Graph is not configured or called by default.

## Required capabilities

- `graph.users.get`: read `/me` with an explicit `$select` field list.
- `graph.messages.list`: optionally read `/me/messages` with bounded `$top` and minimal metadata fields.
- `graph.pagination.follow`: optionally collect `value` arrays through bounded `@odata.nextLink` pagination.

No create, update, delete, send-mail, or calendar-write operation is implemented.

## Authentication

Inject an OAuth 2.0 access-token provider at runtime. The credential reference is `MICROSOFT_GRAPH_ACCESS_TOKEN`; the implementation never reads, stores, or logs that environment value itself. Use `User.Read` for profile access and `Mail.Read` only when message access is required.

## Configuration

Default base URL: `https://graph.microsoft.com/v1.0`. Configuration references are `MICROSOFT_GRAPH_BASE_URL` and `MICROSOFT_GRAPH_ACCESS_TOKEN`. Transport and token provider are injected explicitly. Defaults allow three read attempts and ten pages. HTTPS is mandatory, and alternate Graph cloud endpoints require explicit review/configuration.

## Permissions

Read operations require only the scopes needed for the selected operation. No write scopes or external-write behavior are declared. Fake transport performs no network requests.

## Tool operations

`connector.py` exposes `get_me`, `list_messages`, and `list_all`. It composes `weave.integration.rest-connector` for bearer injection and bounded idempotent retries. `list_all` accepts only relative initial paths and follows next links only on the configured HTTPS Graph origin and API version.

## Failure modes

- Missing/invalid credentials or provider failure: report unavailable without synthetic production claims.
- HTTP 429 or transient 5xx: retry only GET requests within the configured attempt limit.
- Invalid collection payload: stop rather than treating malformed data as an empty page.
- Cross-origin/version next link, cycle, or excessive pages: stop before another credentialed request.

## Security considerations

Use least-privilege OAuth scopes, TLS, synthetic fixtures, and redacted logs. Do not record bearer tokens, message content, or unnecessary profile fields. Origin/version checks prevent a Graph response from redirecting credentials to an untrusted service. Production availability and tenant permissions remain unverified without separately approved live evidence.

## Validation

Run:

```sh
python3 enterprise/integrations/microsoft-graph-connector/test_connector.py
```

The six unit tests cover profile/message requests, OAuth header injection, pagination, untrusted next links, malformed pages, cycles, input validation, and throttling retries. `tests/scenarios.json` declares the acceptance contracts. Fake-transport success is not live Microsoft Graph verification.
