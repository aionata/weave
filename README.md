# WEAVE

*by Aionata Labs*

**Build once. Weave together. Reuse everywhere.**

WEAVE is an open engineering ecosystem and Engineering Capability Platform for creating, preserving, transforming, validating, and reusing skills, agents, workflows, integrations, standards, CLI tooling, and registry metadata across AI coding assistants.

**Create. Preserve. Transform.**

## Editions

- **WEAVE Core:** reusable engineering skills, standards, shared implementation capabilities, and provider-neutral integration contracts.
- **WEAVE Forge:** product and consulting engineering, capability authoring, validation, packaging, and delivery workflows.
- **WEAVE Enterprise:** enterprise discovery, governance, evaluation, integrations, and production-transition planning.

## Capabilities and maturity

The generated registry contains 75 canonical capabilities. All 75 canonical capabilities are Verified on Claude Code 2.1.308 and Kimi Code 2.10.0 (adapter 0.1.0) on macOS arm64, against synthetic scenarios and fake providers on the initial v1.0.0 internal candidate. Claude Code: all 120 declared scenarios passed, one session each (three after a rerun that followed two test-check fixes and one clarified field). Kimi Code: two sessions per capability. Records are held in the external qualification package, not in this repository. Codex, Linux, Windows, live providers, and production use remain Untested.

WEAVE has no static industry packs. Industry context is dynamic: `weave.industry.ontology-generator` turns approved natural-language, document, conversational, or existing-ontology inputs into a reviewed canonical ontology and reusable industry context. Ontology output always requires human review before accepted use or publication.

Initial host targets are Claude Code, Codex, and Kimi Code. Targeting or generating a host package does not imply compatibility or support beyond recorded execution evidence.

## Setup and installation

### 1. Prerequisites

- Node.js 20.19 or newer and npm.
- Python 3 for workflow runners.
- Individual capabilities may declare additional host, CLI, or integration requirements.

Use the public source checkout or a separately authorized candidate. Do not infer support for any capability, host, or operating system beyond recorded execution evidence.

### 2. Install dependencies and validate source

From the WEAVE source root:

```sh
npm --prefix packages/validator ci --ignore-scripts
npm --prefix packages/validator test
npm --prefix packages/validator run build
node packages/validator/dist/packages/cli/src/cli.js validate
```

The strict build writes generated files under `packages/validator/dist/`. Structural validation must report 75 capabilities with zero failures. Installation and recovery operations default to a dry run until `--yes` is explicitly supplied.

### 3. Build and verify a local candidate

```sh
python3 scripts/release/package-candidate.py --root "$PWD" --out /tmp/weave-1.0.0.zip
python3 scripts/release/verify-candidate.py /tmp/weave-1.0.0.zip --extract /tmp/weave-consumer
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

## Scoped compatibility

All 75 canonical capabilities are Verified on Claude Code 2.1.308 and Kimi Code 2.10.0 (adapter 0.1.0) on macOS arm64, against synthetic scenarios and fake providers on the initial v1.0.0 internal candidate. Claude Code: all 120 declared scenarios passed, one session each (three after a rerun that followed two test-check fixes and one clarified field). Kimi Code: two sessions per capability. Records are held in the external qualification package, not in this repository. Codex, Linux, Windows, live providers, and production use remain Untested. See the [compatibility matrix](docs/compatibility/matrix.md).

## Examples and safety

Canonical per-capability examples and retained behavioral fixtures under `tests/fixtures/` include QueueLess, a startup MVP, a RAG evaluator, REST/GraphQL connectors, Microsoft Graph read-only integration, RFP proposal generation, and POC transition assessment. They use local fixtures and mocked providers unless explicitly stated. Passing a synthetic scenario or POC fixture is not production readiness, measured customer ROI, security certification, or legal compliance.

## Security and support

Read [SECURITY.md](SECURITY.md). [GitHub private vulnerability reporting](https://github.com/aionata/weave/security/advisories/new) is configured for confidential reports; do not put sensitive vulnerability details in public issues or pull requests. Ordinary defects and support requests go through [GitHub Issues](https://github.com/aionata/weave/issues). Support is limited to recorded execution evidence; no capability, host, or platform is supported beyond it.

## Release status

v1.0.0 is a maintainer-review candidate. Release and distribution remain unapproved; the [public operations procedure](docs/release/public-operations.md) does not authorize publication or distribution. Independent release review, final source/candidate binding, final-candidate qualification, operational signoff, explicit human release approval, and separate distribution authorization remain public-release gates.

## Contribute and roadmap

Read [CONTRIBUTING.md](CONTRIBUTING.md), the [contribution review checklist](docs/governance/review-checklist.md), and the [release process](docs/release-process.md). Ownership and MIT licensing are approved; external contributions remain closed unless separately authorized.

Proposed future agents and their human-approval boundaries are described in the [roadmap](docs/roadmap.md). They are proposals only: not implemented, not part of the 75 canonical capabilities, and subject to separate design, tests, security review, and actual-host qualification.

See [product identity](docs/architecture/product-identity.md) for the WEAVE first-version naming convention, ownership boundaries, compatibility policy, and visual direction.
