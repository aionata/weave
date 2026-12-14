# WEAVE canonical skill standard

**Version:** `weave.skill/v1`
**Status:** Phase 2 canonical format
**Applies to:** Core, Forge, Enterprise, and community skills

## Goals

An WEAVE skill must be focused, reusable, understandable outside its source repository, explicit about dependencies and safety, portable across supported hosts, and testable through declared acceptance criteria.

The standard separates engineering behavior from host packaging. A skill is not considered portable or verified merely because its Markdown or manifest is valid.

## Required structure

A canonical skill directory contains:

```text
<skill-name>/
├── capability.json       # authoritative machine-readable metadata
├── SKILL.md              # authoritative human/agent procedure
├── references/           # optional detailed standards, schemas, and reference material
├── scripts/              # optional deterministic executable helpers
├── examples/             # optional concrete synthetic inputs and expected outputs
└── tests/
    └── scenarios.json    # optional at Draft; required before Validated
```

`capability.json` and `SKILL.md` are required. Other directories exist only when they contain useful files. Do not create empty directories or placeholder references.

The directory name and frontmatter `name` must match the manifest `name`. Only lowercase letters, digits, and hyphens are allowed, with a maximum of 64 characters.

## Ownership of information

| Location | Owns |
|---|---|
| `capability.json` | Identity, edition, version, maturity, triggers, structured inputs/outputs, dependencies, host requirements, fallbacks, safety, validation, compatibility, provenance, and distribution |
| `SKILL.md` | Purpose, scope, execution procedure, decision logic, error handling, and validation instructions |
| `references/` | Detailed rules, rubrics, schemas, long tables, and supporting knowledge not needed on every invocation |
| `scripts/` | Deterministic behavior that benefits from executable tests and does not require model reasoning |
| `examples/` | Concrete synthetic inputs, expected outputs, and explanation of what the example demonstrates |
| `tests/scenarios.json` | Repeatable acceptance scenarios and expected results |

Do not duplicate reference material across the manifest, skill body, and examples. Link to the authoritative file.

## SKILL.md contract

### Frontmatter

Only these fields are canonical:

```yaml
---
name: <skill-name>
description: <exactly matches capability.json description>
---
```

`name` and `description` are duplicated solely because native skill consumers need them. Validation requires exact agreement with `capability.json`.

Do not put host-specific `allowed-tools`, dynamic shell substitutions, model tiers, permission grants, hook declarations, or MCP namespaces in canonical frontmatter. Adapters generate those surfaces from declared requirements.

The description must say when to use the skill and be at most 1024 characters. It should include meaningful exclusions where confusion is likely.

### Required body sections

Every `SKILL.md` includes these sections in this order:

1. **Purpose** — one capability and its intended outcome.
2. **Scope** — what is included, excluded, and any non-goals.
3. **Trigger** — when to invoke and when not to invoke.
4. **Inputs** — required/optional inputs and validation.
5. **Procedure** — ordered execution steps using capability language.
6. **Decision logic** — branches, fallbacks, approval gates, and stop conditions.
7. **Outputs** — artifacts, evidence, and response format.
8. **Dependencies** — capability, tool, integration, and host requirements.
9. **Error handling** — missing inputs, unavailable tools/integrations, failures, and recovery.
10. **Safety** — write boundaries, credentials, data handling, and external-write approvals.
11. **Examples** — links to concrete synthetic examples.
12. **Validation** — acceptance scenarios and what must actually run for each maturity claim.

Keep the body focused. More than 500 lines is a review warning and usually means content belongs in `references/`.

## Manifest contract

`capability.json` validates against `schemas/skill.schema.json`.

### Identity and lifecycle

- `schemaVersion` is `weave.skill/v1`.
- `id` is stable and uses `weave.<domain>.<name>` for official skills or `<publisher>.<domain>.<name>` for community skills.
- `kind` is `skill`.
- `name`, `version`, `edition`, `summary`, and `description` are required.
- `maturity` is `Draft`, `Reviewed`, `Validated`, or `Verified`.
- `maintainers` identifies responsible people or team roles without inventing ownership.
- Optional deprecation metadata names the replacement and migration notice.

Edition ownership is metadata, not part of the ID. Moving a capability between editions must not silently change its ID.

### Trigger, inputs, and outputs

Triggers name positive invocation conditions and exclusions. Inputs and outputs declare names, types, requirement, and meaning. Optional inputs may define defaults.

Do not infer missing inputs or outputs in generated metadata. A skill with no meaningful structured input can use an empty input array and explain the user/repository context in `SKILL.md`.

### Dependencies

Dependencies distinguish:

- Other capability IDs and semantic-version ranges.
- Local tools and runtime constraints.
- External integrations, operations, and credential names.
- Host features: skills, agents, hooks, MCP, permissions, orchestration, and context.

Required dependencies block installation or execution when unavailable. Optional dependencies require a declared fallback or an explicit unavailable result. No integration may be treated as successful because its package is installed.

### Host requirements and fallbacks

Host features use `required`, `optional`, or `unsupported`. Canonical content requests capabilities, not host-specific tool names.

Fallbacks declare the condition and action. Sequential main-session execution is the default for agent delegation. Unsupported hooks become preflight/manual checks. Unsupported structured questions become ordinary explicit questions. Fallbacks must preserve approval gates and truthful output.

### Safety

Safety metadata declares:

- Allowed write scopes.
- Whether external writes are absent, declared, or approval-required.
- Whether destructive behavior is present.
- Data handling and confidentiality requirements.

Credentials are named in integration declarations but never embedded. Safety instructions must not tell a host to weaken trust, permissions, secret scanning, or read-only guarantees.

### Validation and examples

`validation.criteria` contains observable acceptance requirements. `validation.scenarios` points to scenario files. Scenario files identify the skill and provide independent success, failure, and unavailable-dependency cases whenever those paths exist.

At least one concrete synthetic example is required. Real customer/employer examples require explicit redistribution approval.

### Compatibility

Compatibility is recorded per host with `Verified`, `Partial`, `Unsupported`, or `Untested`.

`Verified` requires:

- Recorded host version and adapter version.
- Execution evidence for declared scenarios.
- Actual results, skipped behavior, and limitations.

New skills begin with `Untested` on Claude Code, Codex, and Kimi Code. Schema validation alone cannot change that state.

### Provenance and distribution

Provenance records original/migrated/third-party/mixed origin, source IDs/paths, redistribution status, and generated-source ownership. Generated files are not authoritative sources.

Distribution records public eligibility, categories, tags, and bundles. `public: true` requires redistribution approval and required notices. The registry consumes this metadata rather than duplicating it.

## File and path rules

- Content paths are relative to the skill directory.
- Absolute paths, home-directory paths, parent traversal, and symlink escapes are invalid.
- Internal symlinks, including `capability.json`, are valid only when their resolved targets remain inside the capability. Parent components are checked, cycles are rejected, and adapters materialize linked content as regular files inside the generated capability.
- Registry discovery and validation establish manifest containment before opening or parsing `capability.json`.
- Every declared reference, script, example, and scenario must exist.
- Host adapters resolve their own installation paths; canonical content does not use `${CLAUDE_PLUGIN_ROOT}` or equivalents.
- Executable helpers require corresponding scenarios and documented runtime dependencies.

## Versioning

Use semantic versioning for the public skill contract:

- **Patch:** wording or implementation fixes that do not change behavior.
- **Minor:** backward-compatible inputs, outputs, triggers, dependencies, or behavior additions.
- **Major:** removed/renamed content, breaking input/output changes, or incompatible safety behavior.

Compatibility evidence does not automatically carry to a new capability, adapter, or host version.

## Validation checklist

A canonical skill is structurally valid when:

- Manifest schema and frontmatter checks pass.
- Name and description match exactly.
- Required body sections and examples exist.
- Declared paths exist and remain inside the skill directory.
- Dependencies, host requirements, fallbacks, and safety behavior are explicit.
- Compatibility claims have appropriate evidence.
- Provenance and public-distribution metadata are complete.
- Generated host artifacts are regenerated rather than manually edited.

`Validated` additionally requires the declared automated checks to pass. `Verified` requires representative execution evidence in the declared environment.

## Template

`templates/skill/command-output-log/` is a complete example with a manifest, procedure, reference, synthetic example, and two acceptance scenarios. It demonstrates safe output capture and truthful exit-status reporting without agents, hooks, MCP, external writes, or third-party content.
