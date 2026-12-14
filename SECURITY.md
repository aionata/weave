# Security policy

## Scope

This policy applies to WEAVE-owned skills, agents, workflows, scripts, runtimes, generators, adapters, CLI tooling, registry/catalog generation, tests, and distributed configuration.

Security issues include, for example:

- Credential or secret exposure.
- Path traversal, unsafe symbolic-link handling, or writes outside approved boundaries.
- Command injection or unsafe handling of repository, MCP, hook, or user input.
- Permission or trust escalation.
- Bypass of approval gates, read-only guarantees, sandbox boundaries, or workflow safety checks.
- Malicious or compromised dependencies and generated artifacts.
- Data exfiltration through logs, prompts, MCP calls, publication, or telemetry.
- Incorrect compatibility or execution claims that conceal a safety-relevant failure.

Vulnerabilities in coding hosts, MCP servers, external services, or third-party dependencies should also be reported to their respective owners. WEAVE maintainers will coordinate when an WEAVE adapter or configuration increases exposure.

## Report privately

Do not open a public issue, merge request, discussion, or catalog entry for a suspected vulnerability.

No verified private vulnerability-reporting destination is currently available. WEAVE does not yet have a public repository with private security advisories enabled.

For the approved limited synthetic pilot, security reports use private security-labelled issues in `aionata/weave`; synthetic issue #2 verified delivery and was closed. The current session user is the assigned security lead. This restricted internal issue route is not GitHub private vulnerability reporting and is unavailable to external reporters. See the [Gate A security and support procedure](releases/v0.1.0/gate-a/security-and-support.md). Additional recipients and any broader rollout require separate access and suitability decisions.

Do not report suspected vulnerabilities through public issues, merge requests, discussions, catalog entries, or unverified contact channels. Sensitive details should remain private until maintainers establish an authorized destination.

Public release is blocked until maintainers create and verify the destination, confirm maintainer access with a harmless delivery test, and publish the exact reporting URL and instructions here and in the repository README.

Include, where possible:

- Affected capability, path, version, host, and host version.
- Impact and the conditions required to trigger it.
- Minimal reproduction steps or proof of concept.
- Relevant logs with credentials, customer data, personal data, and secret values removed.
- Suggested mitigation, if known.
- Whether the issue is already being exploited or publicly known.

Do not include live tokens, customer records, production data, or proprietary exploit payloads beyond what maintainers need to reproduce the issue safely.

## Response process

Maintainers aim to:

1. Acknowledge receipt within **3 business days**.
2. Complete initial severity and scope triage within **7 business days**.
3. Agree on a remediation and disclosure plan with the reporter.
4. Provide progress updates until the issue is resolved or accepted with documented limitations.

These are response targets, not guaranteed fix deadlines. Severity, exploitability, affected installations, availability of mitigations, and required upstream coordination determine remediation timing.

Fixes are developed privately when public work would increase risk. Release notes disclose enough information for users to understand and mitigate the issue without publishing unnecessary exploitation detail.

## Coordinated disclosure

Reporters and maintainers should agree on a disclosure date after a fix or practical mitigation is available. Earlier disclosure may be appropriate when exploitation is active, users cannot protect themselves without information, or the issue is already public. Maintainers may request additional time for complex upstream or native-host fixes and will explain why.

Credit is optional and is given only with the reporter's consent.

## Safe research boundaries

Good-faith research must:

- Use only systems and data the researcher owns or has explicit permission to test.
- Stop at the minimum access needed to demonstrate impact.
- Avoid service disruption, persistence, privilege abuse, or destructive operations.
- Avoid accessing, copying, modifying, or disclosing another party's data.
- Use synthetic credentials and data wherever possible.
- Preserve any evidence needed for remediation without redistributing it.

This policy does not authorize testing against organization-owned, customer, host-vendor, or other third-party production systems.

## User security responsibilities

WEAVE capabilities execute through coding assistants and external tools with the user's permissions. Users must:

- Review install previews, generated permissions, hooks, MCP configuration, and external-write steps.
- Keep hosts, adapters, runtimes, CLIs, and dependencies on supported versions.
- Protect credentials and restrict them to required scopes.
- Use synthetic data for evaluation and demonstrations.
- Treat a working proof of concept and production readiness as different states.
- Report suspected leaked credentials to the credential owner and rotate them through the appropriate service.

WEAVE documentation must not tell users to disable trust controls, bypass secret scanning, broaden permissions without review, or paste secrets into chat, issues, manifests, or generated files.

## Security-sensitive changes

Changes to hooks, permissions, sandbox behavior, native locking, publication, credential handling, MCP configuration, installation ownership, or generated configuration require the security review defined in `docs/governance/review-policy.md`. Structural validation alone is insufficient for those changes.
