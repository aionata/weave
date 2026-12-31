# WEAVE Core

Core owns shared engineering capabilities. Forge and Enterprise consume these capabilities by ID and version range rather than copying them.

## Layout

- `skills/<domain>/<name>/`: canonical skills with `capability.json`, `SKILL.md`, references, examples, and scenarios.
- `integrations/`: provider-neutral integration contracts and adapter boundaries.
- `agents/`: shared specialist agents, currently defined only by the template.
- `references/`: shared reference guidance.
- `scripts/build-registry.mjs`: regenerates `registry.json` from canonical manifests.
- `standards/`: links to canonical standards.

## Current first-party scope

The initial 24 Core skills and three integrations are WEAVE-original with owner-cleared provenance. All are Verified on Claude Code and Kimi Code on macOS only; see the [compatibility matrix](../docs/compatibility/matrix.md).

## Validate and regenerate

Run `node core/scripts/build-registry.mjs` after changing manifests. Run the validator tests in `packages/validator/` to check all Core capabilities and dependency resolution.
