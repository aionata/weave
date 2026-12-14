# Cross-project internal onboarding

WEAVE by Aionata Labs helps contributors create, preserve, transform, and reuse reviewed engineering capabilities across projects. **Build once. Weave together. Reuse everywhere.**

WEAVE supplements existing project toolchains, code review, security controls, architecture decisions, deployment processes, and production validation. It does not replace them. A successful demonstration or synthetic evaluation is not production approval.

## Participation

- Internal users discover and install approved capabilities and report outcomes.
- Capability proposers submit reusable patterns and evidence without receiving publishing rights.
- Maintainers and publishers control canonical content, registry inclusion, and distribution.

Only internal Aionata Labs use is in scope. Do not forward the candidate or use it as a public package.

## Before installation

Distribution has not yet been authorized. When it is authorized, obtain the candidate and instructions only through the recorded internal channel in [distribution](distribution.md).

Prerequisites are Node.js 20.19 or newer and the candidate's locked dependencies. Python 3 is required for applicable workflow runners. Individual capabilities can declare additional tools. Project languages, frameworks, hosts, and operating systems vary; do not assume another project's setup is supported.

Check the [host/OS scope](support-scope.md) and capability metadata before installation. Adapter generation, host detection, and host execution are different evidence levels. Unsupported combinations require evaluation rather than permission changes or trust-control bypasses.

## Discover and evaluate capabilities

From the verified consumer root:

```sh
npm --prefix packages/validator ci --ignore-scripts
node packages/validator/dist/packages/cli/src/cli.js validate
node packages/validator/dist/packages/cli/src/cli.js list
node packages/validator/dist/packages/cli/src/cli.js search <query>
node packages/validator/dist/packages/cli/src/cli.js info <capability-id>
```

Use `info` to inspect the version, dependencies, and compatibility state. Select capabilities that solve a current project problem; do not install the complete registry merely because it exists.

Review required dependencies, host requirements, external tools, credentials, and workflow approval gates. Use synthetic data for initial evaluation.

## Install and validate safely

The supported installation command is:

```sh
node packages/validator/dist/packages/cli/src/cli.js install \
  --host <approved-host> \
  --target <project-directory> \
  --id <capability-id>
```

The command is a dry run until `--yes` is supplied. Review the planned files and dependency closure, then repeat with `--yes` when appropriate. Repeat `--id` for multiple selections.

Useful checks:

```sh
node packages/validator/dist/packages/cli/src/cli.js doctor --host <approved-host> --target <project-directory>
node packages/validator/dist/packages/cli/src/cli.js update --host <approved-host> --target <project-directory>
```

Update without `--id` preserves the existing selection. Explicit update IDs replace that selection. Review every update preview. Modified managed files and unowned content must not be silently discarded.

If an interrupted transaction is reported, use `doctor` and review the `recover` plan before supplying `--yes`. Transaction recovery restores an interrupted operation; it is not general rollback to an earlier release.

## Troubleshooting

- **Unknown host or unsupported behavior:** stop and check the support matrix; do not infer support from generated files.
- **Missing dependency or asset:** record the capability ID, dependency, diagnostic, and installation lock state. Do not copy files from a source checkout into the installation as an undocumented fix.
- **Modified-file refusal:** review local changes and preserve them; do not delete them merely to force an update.
- **Recovery or manual-review state:** retain the transaction evidence and contact the internal support channel.
- **Stale instructions or unexpected output:** report the exact capability version, host, OS, command, and sanitized result.

Operational contact routes are pending; see [security and support](security-and-support.md). Do not use an unverified channel for sensitive information.

## Identify and propose reusable project work

1. Identify a solution that solves a recurring problem across projects rather than copying project-specific configuration.
2. Describe the intended users, problem, expected outcome, scope, and non-goals.
3. Remove project secrets, private endpoints, customer data, and organization-bound identifiers. Use synthetic examples.
4. Identify canonical dependencies, external tools, host assumptions, permissions, and failure behavior.
5. Prepare observable success and failure scenarios, expected outputs, and actual validation evidence.
6. Record provenance, ownership, licensing, AI-assisted derivation, and any employer/customer constraints.
7. Submit the proposal through the internal maintainer-review route when configured.
8. Respond to review feedback and obtain registry approval before treating it as canonical.

Feedback and proposals do not automatically change the registry. Capability authorship does not confer publication authority.

## Feedback categories

Internal users can provide:

- Installation or recovery problems.
- Capability defects or unexpected results.
- Incorrect or outdated documentation.
- Missing capabilities and reusability opportunities.
- Host/OS compatibility results.
- Feature requests and usability feedback.

Include the project context at a non-confidential level, WEAVE and capability versions, host/OS, exact command, sanitized diagnostics, expected behavior, and actual behavior. Use the security process instead when a report concerns credentials, unsafe writes, permission bypasses, data exposure, or another vulnerability.
