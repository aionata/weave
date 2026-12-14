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

The generated registry contains 73 canonical capabilities and six industry packs. All are Draft. Canonical compatibility remains Untested overall pending independent review. Representative WEAVE `find-usage` execution has now passed on Codex and Kimi; all broader host scopes remain unverified.

Initial host targets are Claude Code, Codex, and Kimi Code. Targeting or generating a host package does not imply compatibility or support beyond recorded execution evidence.

## Start locally

Requires Node.js 20.19+; individual examples declare additional tools such as Python 3.

```sh
npm --prefix packages/validator ci
npm --prefix packages/validator test
npm --prefix packages/validator run build
node packages/validator/dist/packages/cli/src/cli.js list --edition CORE
node packages/validator/dist/packages/cli/src/cli.js install --host kimi-code --target /path/to/project --id weave.design.find-usage
```

Installation is a dry run until `--yes` is supplied. The CLI executable exposed by `weave-cli` is `weave`. See [installation](docs/getting-started/installation.md), the [quickstart](docs/getting-started/quickstart.md), and [CLI commands](docs/cli/commands.md).

## Examples and safety

Synthetic examples include QueueLess, a startup MVP, a RAG evaluator, REST/GraphQL connectors, Microsoft Graph read-only integration, RFP proposal generation, and POC transition assessment. They use local fixtures and mocked providers unless explicitly stated. Passing a demo or POC is not production readiness, measured customer ROI, security certification, or legal compliance.

## Internal adoption

The [Gate A preparation package](releases/v0.1.0/gate-a/README.md) contains cross-project onboarding, capability proposal, support-scope, security, distribution, withdrawal, and approval procedures for Aionata Labs contributors. It does not authorize candidate distribution or external contributions.

## Contribute and release

Read [CONTRIBUTING.md](CONTRIBUTING.md), [SECURITY.md](SECURITY.md), the [contribution review checklist](docs/governance/review-checklist.md), and the [release process](docs/release-process.md). Ownership and MIT licensing are approved. Independent reviews, complete support-scope decisions, a private security-reporting destination, and a frozen commit remain public-release gates. The [v0.1 readiness assessment](releases/v0.1.0/readiness.md) currently recommends **NO-GO for public release**, while allowing maintainer-controlled local evaluation.

See [product identity and naming map](docs/architecture/product-identity.md) for the WEAVE naming convention, compatibility policy, visual direction, and repository-rename requirements.
