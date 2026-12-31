# Contribution review checklist

## Scope and architecture

- Purpose, intended user, non-goals, and changed files are clear.
- One canonical implementation has a stable ID and appropriate edition.
- Core is reused by ID/version; shared implementation copies are not introduced.
- Host-specific behavior is confined to adapters and sequential fallbacks exist.

## Dependencies and evidence

- Tools, integrations, credential names, operations, and optional fallbacks are declared.
- Representative success, failure, unsafe-input, and unavailable-dependency scenarios ran.
- Tests cover installation/update/removal and recovery for distribution changes.
- Actual commands, results, skipped checks, and known limitations are reported.

## Safety, security, and ownership

- Trust-boundary validation, approval gates, read-only behavior, and overwrite protection remain intact.
- No credentials, customer data, private endpoints, or unapproved internal examples are present.
- Sources, third-party notices, ownership, licensing, and redistribution disposition are recorded.
- Synthetic data, mocks, estimates, and POC results are labeled without production or ROI claims.

## Compatibility and release

- Compatibility is Untested unless real host execution evidence identifies versions and scenarios.
- Generated registry/catalogue/adapter output is reproducible from canonical sources.
- Documentation links and instructions match implemented behavior.
- Required capability, security, IP, host, and release maintainers approved the change.

A green build does not waive any unchecked item. Record explicit reviewer decisions for exceptions and keep unresolved release blockers visible.
