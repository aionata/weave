# WEAVE

*by Aionata Labs*

**Build once. Weave together. Reuse everywhere.**

WEAVE is an open engineering ecosystem and Engineering Capability Platform for creating, preserving, transforming, validating, and reusing skills, agents, workflows, integrations, standards, industry packs, CLI tooling, and registry metadata across AI coding assistants.

**Create. Preserve. Transform.**

## Editions

- **WEAVE Core:** reusable engineering skills, standards, shared implementation capabilities, and provider-neutral integration contracts.
- **WEAVE Forge:** product and consulting engineering, capability authoring, validation, packaging, and delivery workflows.
- **WEAVE Enterprise:** enterprise discovery, governance, industry packs, evaluation, integrations, and production-transition planning.
- **Industry packs:** domain context and synthetic evaluation data, not duplicated implementation skills or compliance certifications.

The generated registry contains 75 canonical capabilities and six industry packs. All are Draft. Canonical compatibility remains Untested overall. The v0.1.1 qualification scope is limited to `weave.industry.ontology-generator`, `weave.quality.automation-test`, and `weave.design.find-usage` on Kimi Code/macOS using synthetic scenarios; exact candidate evidence and all broader host scopes remain separate.

Initial host targets are Claude Code, Codex, and Kimi Code. Targeting or generating a host package does not imply compatibility or support beyond recorded execution evidence.

## Setup and installation

### 1. Prerequisites

- Node.js 20.19 or newer and npm.
- Python 3 for workflow runners.
- Individual capabilities may declare additional host, CLI, or integration requirements.

Use the public source checkout or a separately authorized candidate. The v0.1.1 support target is limited to the three declared capabilities on Kimi Code/macOS; do not infer support for other capabilities, hosts, or operating systems.

### 2. Install dependencies and validate source

From the WEAVE source root:

```sh
npm --prefix packages/validator ci --ignore-scripts
npm --prefix packages/validator test
npm --prefix packages/validator run build
```

The strict build writes generated files under `packages/validator/dist/`. Installation and recovery operations default to a dry run until `--yes` is explicitly supplied.

### 3. Build and verify a local candidate

```sh
python3 scripts/release/package-candidate.py --root "$PWD" --out /tmp/weave-0.1.1.zip
python3 scripts/release/verify-candidate.py /tmp/weave-0.1.1.zip --extract /tmp/weave-consumer
npm --prefix /tmp/weave-consumer/packages/validator ci --ignore-scripts
node /tmp/weave-consumer/packages/validator/dist/packages/cli/src/cli.js validate
```

The packager performs a fresh strict build before packaging. The verifier checks the archive checksum, paths, collisions, membership, file hashes, and candidate metadata before extraction. SHA-256 is integrity evidence, not a signature or proof of origin.

### 4. Discover and install capabilities

Set the consumer CLI path for the remaining example commands:

```sh
CLI=/tmp/weave-consumer/packages/validator/dist/packages/cli/src/cli.js

node "$CLI" list
node "$CLI" search <query>
node "$CLI" info weave.design.find-usage
node "$CLI" install --host kimi-code --target /path/to/project --id weave.design.find-usage
```

Review the installation preview and dependency closure, then repeat the same command with `--yes`:

```sh
node "$CLI" install --host kimi-code --target /path/to/project --id weave.design.find-usage --yes
```

Repeat `--id` to select multiple capabilities. Do not install unrelated defaults merely to obtain one workflow; dependencies are resolved from the registry.

### 5. Validate, update, and troubleshoot

```sh
node "$CLI" doctor --host kimi-code --target /path/to/project
node "$CLI" update --host kimi-code --target /path/to/project
```

Update without `--id` preserves the current selection. Explicit update IDs replace the selection. Review the plan before confirming. Modified managed files and unowned content are preserved rather than silently overwritten.

For an interrupted transaction, inspect `doctor`, preview `recover`, and add `--yes` only after reviewing the exact restoration plan. Transaction recovery is not general rollback to an earlier release.

See [installation](docs/getting-started/installation.md), the [quickstart](docs/getting-started/quickstart.md), and [CLI commands](docs/cli/commands.md). Candidate distribution requires separate authorization; this setup flow permits local validation only.

## Examples and safety

Synthetic examples include QueueLess, a startup MVP, a RAG evaluator, REST/GraphQL connectors, Microsoft Graph read-only integration, RFP proposal generation, and POC transition assessment. They use local fixtures and mocked providers unless explicitly stated. Passing a demo or POC is not production readiness, measured customer ROI, security certification, or legal compliance.

## Internal adoption

The [Gate A preparation package](releases/v0.1.0/gate-a/README.md) contains cross-project onboarding, capability proposal, support-scope, security, distribution, withdrawal, and approval procedures for Aionata Labs contributors. It does not authorize candidate distribution or external contributions.

## Contribute and release

Read [CONTRIBUTING.md](CONTRIBUTING.md), [SECURITY.md](SECURITY.md), the [contribution review checklist](docs/governance/review-checklist.md), and the [release process](docs/release-process.md). Ownership and MIT licensing are approved. [GitHub private vulnerability reporting](https://github.com/aionata/weave/security/advisories/new) is configured for confidential reports. Independent release review, final source/candidate binding, operational signoff, explicit human release approval, and separate distribution authorization remain public-release gates. The [v0.1.1 readiness assessment](releases/v0.1.1/readiness.md) remains **NO-GO**, and the [public operations procedure](docs/release/public-operations.md) does not authorize publication or distribution.

See [product identity](docs/architecture/product-identity.md) for the WEAVE first-version naming convention, ownership boundaries, compatibility policy, and visual direction.
