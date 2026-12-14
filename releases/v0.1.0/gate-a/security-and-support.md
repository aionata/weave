# Internal security, defects, and support

## Operational status

No private channel, named role, access test, or operational exercise is currently established. This document is a procedure, not evidence that the procedure works.

| Capability | Current status |
|---|---|
| Private security intake | Awaiting external configuration |
| Security lead | Awaiting human assignment |
| Ordinary defect and feedback intake | Awaiting external configuration |
| Support and incident coordinator | Awaiting human assignment |
| Delivery and access tests | Not started |

Until these dependencies are resolved, do not distribute the candidate and do not send sensitive reports through public or unverified channels.

## Required external configuration

An authorized organizational administrator must:

1. Designate an exact restricted internal security channel and a separate ordinary defect/feedback route. No URL, email address, or ticketing system is assumed.
2. Assign the security lead and support/incident coordinator roles.
3. Restrict security reports to authorized roles and establish retention/access handling.
4. Submit a harmless security delivery test and an ordinary defect test.
5. Verify that the responsible roles receive, can view, and can respond to both reports.
6. Record non-sensitive verification references and update root `SECURITY.md`, the README, and internal onboarding instructions with the real routes.

Existing GitHub private-advisory language remains a public-release preference, not a claim that a repository or channel exists.

## Security reports

Use the verified private route once configured. Do not open public issues, discussions, catalog entries, or merge requests for suspected vulnerabilities.

Include, when safe:

- Affected WEAVE version, source identity, candidate hash, capability, host, and OS.
- Impact, preconditions, and a minimal synthetic reproduction.
- Sanitized logs and suggested mitigation.
- Whether the issue is known publicly or actively exploited.

Never include live credentials, customer records, production data, or unnecessary exploit material. Report suspected exposed credentials to the credential owner for rotation; deleting a file is insufficient.

Severity and evidence handling follow [incident triage](../../../docs/security/incident-triage.md). The security lead coordinates acknowledgment, triage, containment, remediation assignment, disclosure decisions, and withdrawal recommendations. A separate qualified reviewer verifies high-risk fixes where practical.

After the channel is operational, the existing targets are acknowledgment within three business days and initial severity/scope triage within seven business days. These are response targets, not guaranteed fix deadlines.

## Ordinary defects and feedback

Use the separately configured internal defect route for installation failures, incorrect results, stale documentation, missing capabilities, compatibility problems, reusability proposals, and feature requests. Do not use that route for sensitive vulnerability details.

A useful report contains:

- Report type and concise problem statement.
- WEAVE version, candidate sequence, capability ID/version, host/version, and OS.
- Project context without confidential data.
- Command or procedure, expected outcome, and actual outcome.
- Sanitized logs, reproduction steps, and available workarounds.
- Whether the issue blocks project adoption.

The support coordinator acknowledges, routes, and tracks the item. Capability authors provide analysis and fixes when assigned; maintainers control canonical changes and registry inclusion. Verification occurs on the affected candidate before closure. Feedback does not automatically change the canonical registry.

## Support and escalation

Support and incident coordination remain unassigned. Gate A approval must identify who receives reports, who escalates security or ownership concerns, who communicates with recipients, and who tracks replacement completion.

No operational response, access test, notification, or remediation exercise is claimed from repository tests.
