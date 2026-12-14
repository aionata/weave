# WEAVE validation package

## Purpose

`packages/validator/` validates canonical WEAVE capabilities without repairing them. It reports actionable failures with file paths and exits nonzero when any check fails.

The package supports skills, agents, workflows, and integrations defined by the Phase 2 schemas. It uses TypeScript, Ajv for JSON Schema, and YAML for skill frontmatter.

## Setup and commands

Run from `packages/validator/`:

```bash
npm ci
npm test
```

Build without running tests:

```bash
npm run build
```

Validate the four canonical examples:

```bash
npm run validate -- /absolute/path/to/WEAVE
```

Validate selected capability directories:

```bash
node dist/packages/validator/src/cli.js \
  /absolute/path/to/WEAVE \
  templates/skill/command-output-log \
  templates/agent/repository-reviewer \
  templates/workflow/change-review \
  templates/integration/issue-tracker
```

With no capability arguments, the CLI uses the four canonical examples. Arguments are relative to the WEAVE root unless absolute paths are supplied.

## Validation coverage

| Rule | Behavior |
|---|---|
| `manifest-json` | Reports malformed JSON and non-object manifests after manifest containment has passed |
| `schema-missing`, `schema-invalid`, `schema-kind`, `schema` | Loads the correct schema and reports schema/manifest violations |
| `required-file` | Requires `capability.json` and the appropriate `SKILL.md`, `AGENT.md`, `WORKFLOW.md`, or `INTEGRATION.md` |
| `required-sections` | Checks required body sections in the declared order |
| `frontmatter`, `frontmatter-name`, `frontmatter-description` | Requires skill frontmatter and exact agreement with the manifest |
| `missing-reference` | Reports declared references, examples, scripts, and scenarios that do not exist |
| `unsafe-path`, `symlink-escape`, `symlink-error` | Rejects absolute/traversal paths, escaping symbolic links (including parent components), and broken/cyclic links |
| `duplicate-id` | Rejects repeated capability IDs in the validation set |
| `missing-dependency` | Requires required capability dependencies and workflow stage references to be present |
| `optional-dependency-missing` | Requires optional missing dependencies to declare a fallback |
| `invalid-version-range` | Rejects malformed or unsupported dependency ranges |
| `dependency-version` | Checks the installed capability version against its dependency constraint |
| `dependency-cycle` | Detects cycles in capability and required workflow-stage dependencies |
| `maturity-verified` | Requires at least one Verified host before Verified maturity |
| `compatibility-evidence` | Requires passed evidence whose host and adapter versions match the declaration |
| `public-distribution` | Requires `Safe to proceed` redistribution status before public distribution |
| `undeclared-script` | Reports files under `scripts/` omitted from the manifest |
| `undeclared-tool` | Checks script shebang interpreters against declared tool dependencies |

The validator does not silently rewrite manifests, add dependencies, create missing files, or lower a compatibility claim.

## Supported dependency ranges

The current resolver supports:

- `*`
- Exact versions such as `1.2.3`
- Caret ranges such as `^1.2.3`
- Tilde ranges such as `~1.2.3`
- Comparator sets such as `>=1.0.0 <2.0.0`

Invalid ranges fail explicitly. Other range syntaxes—OR expressions, wildcards inside partial versions, and npm tags/channels—are not currently accepted and must not be used.

## Output and exit status

Each result is one JSON object per line:

```json
{"kind":"PASS","path":"/absolute/capability/path"}
{"kind":"FAIL","path":"/absolute/capability/path/capability.json","rule":"missing-reference","message":"...","action":"..."}
{"kind":"SUMMARY","capabilities":4,"failures":0}
```

Every failure includes `path`, `rule`, `message`, and `action`. Schema-level failures outside a capability directory are printed too, not hidden in the summary.

- `0`: all capabilities passed.
- `1`: at least one validation failure occurred.

## API

```ts
import { validateCapabilities } from "./packages/validator/src/validate.js";

const failures = validateCapabilities({
  root: "/absolute/path/to/WEAVE",
  capabilityPaths: ["templates/skill/command-output-log"],
});
```

The API returns `ValidationFailure[]`; it does not mutate the capability. An empty array means all checks passed.

## Tests and fixtures

`tests/schemas/` contains API and CLI tests plus `fixtures/invalid-json/capability.json`. Valid fixtures are the four canonical templates under `templates/`.

Tests cover:

- Valid schema/manifest and dependency resolution.
- Malformed metadata and missing entrypoints/references.
- Parent traversal and symbolic-link escapes.
- Frontmatter and required-section mismatches.
- Unsupported maturity and compatibility claims.
- Duplicate IDs and public-distribution conflicts.
- Missing required/optional dependencies and invalid ranges.
- Version mismatches and dependency cycles.
- Undeclared scripts and shebang interpreters.
- Core registry generation, provenance, and dependency/fallback preservation.
- Merge-base diff excluding unrelated upstream changes.
- Actual commit signoff and exact log/exit-status capture.
- Concrete Git and engineering workflow scenarios and provider integration contracts.
- CLI JSON output, global errors, and exit codes.

Run `npm test` after every validator or schema change. Tests compile into `dist/`, which is generated and gitignored.

## Verification boundaries

This package performs static and dependency validation. It does not:

- Execute skills, agents, workflows, or external integrations.
- Prove host discovery, host lifecycle behavior, or compatibility.
- Verify credentials or call live MCP services.
- Scan files for secrets or make licensing decisions.
- Generate host-specific configuration.

Those checks belong to acceptance tests, security/ownership review, and host-version execution evidence. A passing validator run is not a `Verified` compatibility claim.
