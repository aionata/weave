# Architecture overview

WEAVE is a set of reusable engineering capabilities for AI coding assistants. Each capability has one source and one stable ID. Host adapters turn it into native files for Claude Code, Codex and Kimi Code.

## Editions

- **Core:** shared engineering skills, integrations and standards.
- **Forge:** product, full-stack, consulting and delivery skills and workflows.
- **Enterprise:** discovery, solution architecture, agentic solutions, POC, evaluation, integrations and production transition.

See [editions](core-forge-enterprise.md) and the [capability model](capability-model.md).

## Flow

```mermaid
flowchart LR
    Source["Core, Forge, Enterprise"] --> Validator["Schemas + validator"]
    Validator --> Registry["registry.json + catalogs"]
    Registry --> CLI["weave CLI"]
    CLI --> Adapters["Host adapters"]
    Adapters --> Hosts["Claude Code, Codex, Kimi Code"]
```

1. Authors edit canonical capabilities, not generated files.
2. The validator checks structure, references and dependencies.
3. The registry is generated from validated manifests.
4. You pick capabilities and a host. Required dependencies are added.
5. The CLI shows a dry run. `--yes` writes the files and a lockfile.

## Repository layout

```text
core/          skills/, integrations/, standards and references
forge/         skills/, workflows/, catalog.json
enterprise/    skills/, workflows/, integrations/, catalog.json
adapters/      host adapters
packages/      validator, registry generator, CLI
schemas/       JSON Schemas
templates/     starting points for new capabilities
catalogs/      generated catalogs
tests/
docs/
registry.json  generated registry
```

Scripts, references, examples and tests stay inside the capability that owns them.

## Rules

- Forge and Enterprise may depend on Core. Core depends on neither. Forge and Enterprise do not depend on each other.
- Generated files are never the source of truth.
- Canonical content is host-neutral where possible. Host syntax belongs in adapters.
- Dependencies, credentials, fallbacks and compatibility are declared in the manifest.
- An adapter never rewrites a skill. Unsupported features become an explicit manual or sequential step, or are reported as unavailable.

See [distribution](distribution-model.md) and the [adapter contract](adapter-contract.md).
