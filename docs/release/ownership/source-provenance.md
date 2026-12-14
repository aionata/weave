# Source provenance

WEAVE uses self-contained, maintainer-owned provenance. No external source repository, organization-specific package, or private installation is required to build, install, or distribute WEAVE.

## Retained generic capabilities

Twenty-seven generic capabilities have `provenance.origin: migration` with empty `sourceIds` and `sourcePaths`. They are retained because the maintainer explicitly declared ownership of the complete candidate set and authorized MIT distribution. Their provenance is intentionally neutral: organization-specific paths, commit identities, author metadata, internal package names, and dependency bindings have been removed.

The canonical content remains subject to schema validation, synthetic behavior tests, host-neutral instruction checks, and the owner declaration in `ownership-declaration.md`.

## WEAVE-original material

Forty-six capabilities and all six industry packs are WEAVE-original under the same owner declaration. AI-assisted output is covered by the declaration and is not represented as independent legal verification.

## Generated material

Registries, catalogues, adapter outputs, examples, and release evidence are generated only from canonical WEAVE inputs. They inherit MIT licensing and must carry the root license and third-party notices.

## Third-party material

Nine npm development dependency entries are identified in the lockfile; none is bundled. Actual license metadata and notice files were inspected, with obligations recorded in `THIRD_PARTY_NOTICES.md` and the dependency audit. External hosts and integrations are separate user-configured dependencies.

## Confidentiality boundary

Organization-specific operational workflows, private packages, internal endpoints, brand assets, audit records, and source-repository links are excluded from canonical WEAVE and generated distributions. Generic vendor names in provider-neutral examples do not imply organizational affiliation.
