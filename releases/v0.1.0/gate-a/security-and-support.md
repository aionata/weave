# Internal security, defects, and support

## Operational status

Private internal channels and responsible roles have been established for the limited synthetic pilot. Synthetic issue #1 verified ordinary defect delivery and synthetic security-labelled issue #2 verified security delivery; both were closed. No real vulnerability or recipient notification was involved.

| Capability | Current status |
|---|---|
| Private security intake | Private security-labelled issues in `aionata/weave`; delivery verified |
| Security lead | Current session user — project-owner assigned |
| Ordinary defect and feedback intake | Private repository issues; delivery verified |
| Support and incident coordinator | Current session user — project-owner assigned |
| Delivery and access tests | Synthetic channel and loopback exercises completed; real recipient provisioning not performed |

These channels are limited to the three reconciled collaborators and the synthetic pilot. They are not GitHub private vulnerability reporting. Do not distribute the candidate or send sensitive reports through public or unverified channels.

## Completed channel configuration

1. Ordinary defects use private `aionata/weave` issues; security reports use the same private repository with the `security` label.
2. The project owner assigned security and support responsibilities to the current session user.
3. All three existing collaborators were explicitly approved for the synthetic pilot's issue visibility.
4. Synthetic issues #1 and #2 verified delivery and were closed without real vulnerability content.
5. Anonymous repository access returns HTTP 404.
6. Root `SECURITY.md` and this Gate A package identify the real restricted routes.

Any additional recipient, real project, or broader rollout requires separately authorized access, qualification, and suitability checks. No public reporting route was enabled.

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

Support and incident coordination are assigned to the current session user. The final Gate A decision identifies report routing, escalation, recipient communication, and replacement tracking for the limited synthetic pilot.

No real recipient notification or production incident exercise is claimed from repository or synthetic tests.
