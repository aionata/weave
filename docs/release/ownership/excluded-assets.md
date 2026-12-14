# Excluded assets

Organization-specific and non-release material is excluded from canonical WEAVE and generated packages. Historical organization-bound audit records have been removed rather than retained as release exclusions.

| Asset or group | Disposition | Reason |
|---|---|---|
| External source repositories | NOT_AN_WEAVE_DEPENDENCY | WEAVE is self-contained and uses neutral provenance |
| Organization-specific operational workflows and private packages | EXCLUDE_FROM_RELEASE | Not portable or provider-neutral |
| Private endpoints, credentials, internal brand assets and organizational process | EXCLUDE_FROM_RELEASE | Confidentiality and provider-neutrality boundary |
| `**/*.pyc`, `__pycache__/` | EXCLUDE_FROM_RELEASE | Reproducible bytecode cache |
| `node_modules/`, `dist/`, `.git/` | EXCLUDE_FROM_RELEASE | Generated dependencies/build output and VCS metadata |
| Empty root `package-lock.json` | EXCLUDE_FROM_RELEASE | No root package; authoritative lock is under `packages/validator/` |
| `releases/` and `docs/release/ownership/` | QUALIFICATION_ONLY | Evidence and audit outputs, not installed runtime capabilities |
| Unbuilt proposals and future migrations | NOT_PRESENT_NOT_RELEASED | Not implemented v0.1.0 functionality |

All canonical runtime dependencies are provider-neutral. External behavior uses configurable MCP/plugin contracts with a no-provider fallback.
