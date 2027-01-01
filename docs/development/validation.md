# Validation

`packages/validator/` checks skills, agents, workflows and integrations against the schemas. It reports problems with file paths and never repairs or rewrites anything.

## Commands

From `packages/validator/`:

```bash
npm ci
npm test          # build and run tests
npm run build     # build only
npm run validate -- /absolute/path/to/WEAVE   # validate the four template examples
```

Validate specific directories. Paths are relative to the WEAVE root unless absolute. With none, the four templates are used.

```bash
node dist/packages/validator/src/cli.js \
  /absolute/path/to/WEAVE \
  templates/skill/command-output-log \
  templates/workflow/change-review
```

Include every required dependency in the same run. `weave validate` checks all capabilities at once.

## Rules

| Rule | Checks |
|---|---|
| `manifest-json` | Manifest is a valid JSON object |
| `schema-missing`, `schema-invalid`, `schema-kind`, `schema` | Manifest matches the schema for its kind |
| `required-file` | `capability.json` and `SKILL.md`, `AGENT.md`, `WORKFLOW.md` or `INTEGRATION.md` exist |
| `required-sections` | Body sections are present in the declared order |
| `frontmatter`, `frontmatter-name`, `frontmatter-description` | Skill frontmatter matches the manifest |
| `missing-reference` | Declared references, examples, scripts and scenarios exist |
| `unsafe-path`, `symlink-escape`, `symlink-error` | No absolute or traversal paths, escaping links or broken links |
| `duplicate-id` | IDs are unique |
| `missing-dependency` | Required capabilities and workflow stages are present |
| `optional-dependency-missing` | A missing optional capability has a fallback |
| `invalid-version-range`, `dependency-version` | Ranges are valid and satisfied |
| `dependency-cycle` | No cycles |
| `maturity-verified` | `Verified` maturity has at least one Verified host |
| `compatibility-evidence` | Evidence passed and matches host and adapter versions |
| `public-distribution` | Public capabilities have redistribution status `Safe to proceed` |
| `undeclared-script` | Every file under `scripts/` is declared |
| `undeclared-tool` | Script interpreters are declared as tool dependencies |

Version ranges use [node-semver](https://github.com/npm/node-semver#ranges) syntax, for example `1.2.3`, `^1.2.3`, `~1.2.3` or `>=1.0.0 <2.0.0`.

## Output

One JSON object per line:

```json
{"kind":"PASS","path":"/absolute/capability/path"}
{"kind":"FAIL","path":"/absolute/capability/path/capability.json","rule":"missing-reference","message":"...","action":"..."}
{"kind":"SUMMARY","capabilities":4,"failures":0}
```

The exit code is `0` when everything passes and `1` on any failure.

## API

```ts
import { validateCapabilities } from "./packages/validator/src/validate.js";

const failures = validateCapabilities({
  root: "/absolute/path/to/WEAVE",
  capabilityPaths: ["templates/skill/command-output-log"],
});
```

It returns `ValidationFailure[]`. An empty array means all checks passed.

## What it does not check

Validation is static. It does not run capabilities, prove host compatibility, call providers, verify credentials, scan for secrets or make licensing decisions.
