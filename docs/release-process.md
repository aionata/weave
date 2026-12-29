# Release process

WEAVE releases are reviewed, versioned, and reproducible; CI success alone does not authorize publication.

## Pull requests

The validation workflow installs locked Node dependencies, runs the complete TypeScript/script suite, regenerates registries, checks generated adapters and industry packs, scans for secrets, and reports license-review gates. Generated registry differences fail CI. Structural compatibility claims are rejected by the validator.

## Candidate preparation

1. Review completed scope and explicitly excluded backlog; do not ship proposals as implemented.
2. Run the full local suite and all example commands on a clean checkout.
3. Regenerate `registry.json`, `catalogs/`, and release inputs. Confirm deterministic regeneration.
4. Complete asset-level ownership/license review and publish the appropriate root license/notice files.
5. Establish and test the private security-reporting destination in `SECURITY.md`.
6. Execute representative scenarios in each advertised host and record explicit evidence. Leave unexecuted hosts Untested.
7. Update release notes, compatibility, known limitations, and the maintainer go/no-go assessment.

`python3 scripts/release/check-release.py` verifies candidate hashes and metadata without approving release. `python3 scripts/release/check-licenses.py --release` fails until ownership gates are resolved.

## Internal candidate packaging

Build prerequisites are Node.js 20.19.0 or newer, npm, Python 3, and the declared lockfile dependencies. Start from a clean checkout and run:

```sh
npm --prefix packages/validator ci --ignore-scripts
npm --prefix packages/validator test
python3 scripts/release/package-candidate.py --root /path/to/weave --out /tmp/weave-0.1.1.zip
```

The packager first confirms that the requested package and checksum do not exist, then removes the packaged `dist/packages` and `dist/adapters` runtime trees and runs `npm --prefix packages/validator run build` using the installed lockfile dependencies. Cleaning those generated trees before compilation prevents deleted or renamed TypeScript sources from leaving orphaned JavaScript in the candidate. A failed strict build stops packaging before archive creation. Runtime files are read only after that build, preventing edited TypeScript from being packaged with stale compiled JavaScript; timestamps are not used as a freshness proxy.

The package contains canonical capabilities, integration implementations, required workflow assets, registry/catalog metadata, CLI/runtime sources, freshly compiled runtime files, and consumer dependency declarations. It excludes the repository test suite, `node_modules`, bytecode, build caches, temporary files, and existing release evidence other than the source manifest. Fixed ZIP timestamps and sorted entries make the candidate deterministic on the same toolchain; workflow timestamps and runtime evidence are not claimed to be byte-for-byte deterministic. Existing package/checksum paths are never overwritten.

Verify the package and optionally extract it into an empty consumer directory:

```sh
python3 scripts/release/verify-candidate.py /tmp/weave-0.1.1.zip --extract /tmp/weave-consumer
npm --prefix /tmp/weave-consumer/packages/validator ci --ignore-scripts
node /tmp/weave-consumer/packages/validator/dist/packages/cli/src/cli.js validate
```

Verification performs all preflight checks before creating the extraction destination: archive hash, entry types, duplicates, metadata membership, and every file hash. Raw-path checks reject absolute paths, parent traversal, backslashes, UNC paths, and Windows drive-qualified or drive-relative forms on every host. Collision keys use Unicode NFC followed by case folding and POSIX canonicalization solely for validation; entries are never silently renamed, normalized, or merged. This conservative cross-filesystem policy rejects case-insensitive equivalents even when the current filesystem would accept them. Archive and metadata paths use the same collision keys, and their raw spellings must also agree. Normalization-equivalent names and conflicts where one file must also be a parent directory are rejected in both archive entries and metadata.

Candidate metadata must have the required schema and field types. Verification derives capability and industry-pack counts from `registry.json` and `catalogs/industry-packs.json`, and checks the candidate version against the release manifest, CLI, and validator packages. It also validates the release-manifest hash and nonnegative inventory counts. Any failed preflight check produces no extraction output; destination safety is checked before writing.

The SHA-256 sidecar detects content changes; it is not a signature, proof of origin, or maintainer approval. Internal installation and execution require the documented validation and representative workflow scenarios. Upgrade uses the existing lock/transaction behavior; modified or unowned content is preserved. Recovery restores an interrupted original transaction, but there is no general automatic rollback to an earlier release.

## Gate A preparation

Use the [source-freeze and evidence-binding procedure](../releases/v0.1.0/gate-a/source-freeze.md) as the historical baseline and follow the current [public operations procedure](release/public-operations.md) for v0.1.1. The public repository has a reviewed HEAD and configured remote, but an immutable release identity still requires an explicitly reviewed clean commit, source snapshot, two clean builds, and external evidence binding. Current HEAD alone is not release approval.

The packaged release manifest is static and points to `releases/v<version>/evidence/gate-a-current.json` for its declared version. Actual execution runs, exact Node.js/npm/Python/TypeScript versions, source identity, and candidate SHA-256 are recorded in the external qualification record after execution. Keeping the candidate hash outside the archive avoids self-reference. The release notes consume the current record when available; no test total is inferred when it is absent. Historical evidence remains separate.

These steps create an internally reviewable candidate only. They do not authorize public release, external contributors, publisher accounts, or a marketplace. WEAVE remains centrally governed by Aionata Labs. Linux and Windows remain unqualified, and Claude Code, Codex, and Kimi Code compatibility remains limited to actual recorded evidence rather than packaging output.

## Tag and artifact validation

The manually dispatched release workflow requires a semantic-version input matching `releases/v<version>/manifest.json`. It repeats validation, strict license review, and candidate checks before any artifact step. The current candidate intentionally cannot pass strict publication gates.

A release must use a reviewed Git tag and immutable source revision. Never tag from uncommitted output, edit generated release artifacts directly, or describe synthetic demos as production evidence. Publish only after maintainers change the readiness decision with recorded approvals.
