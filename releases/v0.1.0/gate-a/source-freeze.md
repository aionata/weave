# Source freeze and evidence binding

## Current state

The approved candidate source was frozen at reviewed, signed-off commit `8aa990712597443303a3d0a830fd9c138cf03925` in the private `aionata/weave` repository. The source snapshot and its SHA-256 are retained in the qualification package. Remote `main` was verified at that commit during qualification.

The earlier no-HEAD/no-remote state has been resolved through explicitly authorized operations. Later documentation commits have distinct source identities and do not rebind the existing candidate.

## Authorization record

Aionata Labs product governance approved the private source location and the authorized owner performed the initial source-freeze operations. Any subsequent content change requires a new reviewed commit, candidate build, and evidence binding before distribution. No tag, public release, or recipient distribution is implied.

## Source-freeze procedure

1. Confirm the release scope, ownership declaration, required technical reviews, and pending documentation changes.
2. An authorized owner establishes the reviewed commit in the approved private repository.
3. Record the exact commit from `git rev-parse HEAD` and require a clean `git status --porcelain` result.
4. Create a clean checkout of that commit. Do not package the developer's existing working tree.
5. Install from `packages/validator/package-lock.json`, run validation, and build two independent candidates.
6. Require byte-identical candidates within the recorded toolchain and verify the selected candidate with `scripts/release/verify-candidate.py`.
7. Run secret and dependency checks against the exact source and complete candidate. Retain sanitized results.
8. Rebind the ownership declaration and asset inventory to the reviewed source.
9. Record source identity, candidate SHA-256, toolchain, and execution evidence in `../evidence/gate-a-current.json` and the Gate A approval record.
10. Preserve the source snapshot and candidate under the same controlled organizational governance.

Any later source change requires a new reviewed identity, candidate, and binding.

## Source inventory and exclusions

Authoritative build inputs include `core/`, `forge/`, `enterprise/`, `adapters/`, `industry-packs/`, `examples/`, `schemas/`, `packages/`, canonical registry/catalogs, scripts, required root notices, and release metadata.

Generated dependencies and output such as `.git/`, `node_modules/`, `dist/`, `__pycache__/`, and Python bytecode are not source inputs. Generated host-installation workspaces and logs under `tests/host-execution/` are excluded from source control and remain outside the candidate; their nested `.git/` directories must never become submodules. Existing release evidence and this Gate A package are qualification material, not installed capabilities. The candidate packager includes only `releases/v0.1.0/manifest.json` from release metadata.

Keep these current candidate measurements distinct:

- 92 hashed source inputs in the release manifest.
- 638 files in the accepted packaged candidate before Gate A preparation changes.
- 73 canonical capabilities.
- Six industry packs.

Measure and record the actual counts of any newly built candidate rather than assuming these values.

## Evidence-binding rule

The candidate hash belongs in the external execution and distribution records, not inside the archive's own manifest. This avoids a self-referential hash. The manifest contains a stable reference to the current evidence record; execution results, exact toolchain versions, source identity, and candidate hash are bound there after execution.

A SHA-256 sidecar establishes expected content for comparison. It does not authenticate the publisher, prove source origin, or approve distribution.
