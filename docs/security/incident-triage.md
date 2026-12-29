# Security incident triage

**Reporting destination:** BLOCKED / UNVERIFIED  
**Maintainer access test:** NOT EXECUTED

For public incidents, use the root `SECURITY.md` and [public operations procedure](../release/public-operations.md). GitHub private vulnerability reporting and the WEAVE maintainer coordination role are established; no real public incident has been exercised. The [historical internal Gate A procedure](../../releases/v0.1.0/gate-a/security-and-support.md) remains limited to its recorded internal scope.

## Intake record

Assign a private incident ID and record receipt time, reporter contact, affected WEAVE version/commit, capability, host and version, preconditions, impact, evidence location, and disclosure constraints. Never copy live secret values into tickets, logs, chat, release notes, or public issues.

## Severity

| Severity | Qualification guidance | Examples |
|---|---|---|
| Critical | Practical cross-boundary compromise with broad impact or active exploitation | Remote credential theft or arbitrary code execution beyond approved scope |
| High | Meaningful data loss, permission bypass, or unsafe code/file execution requiring release block | Unowned file overwrite, deletion outside installation root, approval bypass |
| Medium | Limited exploitability/impact or required unusual preconditions | Recoverable stale state, incomplete isolation, sensitive diagnostic exposure |
| Low | Small impact with constrained scope | Hardening gaps with existing compensating controls |
| Informational | No direct vulnerability established | Documentation improvement or defense-in-depth recommendation |

Severity is provisional until maintainers reproduce impact safely. A heuristic scanner match is not a confirmed secret or vulnerability.

## Triage workflow

1. Validate report authenticity and safe reproduction scope.
2. Contain publication or installation risk; block affected release artifacts where necessary.
3. Identify source, generated outputs, release archives, and installed-package reach.
4. Recommend credential rotation through the owner when exposure is plausible.
5. Create a minimal synthetic reproduction and expected safety property.
6. Review the fix for root cause, callers, regression coverage, and host/platform behavior.
7. Verify remediation on the exact candidate and record remaining limitations.
8. Agree coordinated disclosure and notify affected users.

## Approval boundaries

Do not test third-party production systems, access unrelated data, establish persistence, disrupt service, or use real customer credentials. High-impact code changes and history rewriting require explicit maintainer approval. Public release remains blocked while critical/high findings are unresolved.
