# WEAVE v1.0.0 readiness assessment

## Decision: NO-GO for public release

Gate A preparation is not distribution approval. A maintainer-controlled local preview remains reasonable under the existing restrictions.

## Evidence available

The registry contains 75 capabilities. Synthetic workflows demonstrate success and failure gates without live provider writes. Adapter output and CLI ownership protections are tested. No external deployment or production customer outcome occurred.

All 75 canonical capabilities are Verified on Claude Code 2.1.308 and Kimi Code 2.10.0 on macOS (arm64) with synthetic scenarios on the initial internal candidate. Codex, Linux, Windows, live providers, and production use remain Untested. Exact-final-candidate results are held in the external qualification package; no Kimi Code run on a final candidate has completed.

No current Gate A execution record is available. Historical evidence remains separate and no current test count is inferred.

## Blocking gates

1. **Source and approval:** freeze the reviewed source, bind the exact candidate, and obtain scoped human approval.
2. **Security reporting:** establish and verify a public-appropriate private vulnerability-reporting destination and maintainer access.
3. **Distribution and support:** assign public-release support roles and exercise publication, withdrawal, replacement, and recipient-notification procedures.
4. **Compatibility:** complete a Kimi Code run on the final candidate; keep Codex, Linux, and Windows excluded.

## Nonblocking but explicit backlog

Unbuilt generic proposals, additional host targets, and organization-specific operational suites are not implemented features of this candidate. They remain absent from release claims.

## Risk statement

Manifest validation and successful POCs do not prove host behavior, security, legal compliance, customer ROI, or production readiness. Do not remove these limitations without new evidence.
