# WEAVE Core

Core owns shared engineering capabilities. Forge and Enterprise consume these capabilities by ID and version range rather than copying them.

## Layout

- `skills/<domain>/<name>/`: canonical skills with `capability.json`, `SKILL.md`, references, examples, and scenarios.
- `integrations/`: provider-neutral integration contracts and adapter boundaries.
- `agents/`: shared specialist agents, currently none migrated beyond the template.
- `references/`: shared reference guidance.
- `scripts/build-registry.mjs`: regenerates `registry.json` from canonical manifests.
- `standards/`: links to canonical standards.

## Current migration

The initial 24 P0 skills and three integrations are migrated from the external `agents` repository with source provenance. All are Draft and Untested. No host compatibility is claimed.

## Validate and regenerate

Run `node core/scripts/build-registry.mjs` after changing manifests. Run the validator tests in `packages/validator/` to check all Core capabilities and dependency resolution.
