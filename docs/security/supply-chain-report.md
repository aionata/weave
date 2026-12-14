# Supply-chain report

**Result:** reviewed with limitations; repeat at release freeze.

## Evidence

- Dependency source and integrity are pinned in `packages/validator/package-lock.json`.
- Clean dependency installation completed with lifecycle scripts disabled for audit safety.
- Online npm advisory audit returned zero known vulnerabilities for nine packages.
- Actual license files/metadata were inspected for every locked package.
- Two consecutive TypeScript builds produced the same aggregate JavaScript hash: `f14da0659fe83e99e7737c33d628d121c629c21e7dbdcd7506fb0d837c81204d`.
- Registry generation and adapter outputs have separate deterministic generation tests.
- The empty root `package-lock.json` is excluded; it is not an alternate dependency source.

## Limitations and risks

1. No dedicated SBOM, malware, provenance-attestation, or package-signature tool was available (`syft`, `grype`, `trivy`, and `osv-scanner` were unavailable).
2. Registry integrity hashes protect against accidental changes but do not establish publisher identity or package safety.
3. npm audit covers known advisories only and must be refreshed.
4. External CLIs/MCP tools declared by skills are not all locked by WEAVE and were not installed or executed.
5. The WEAVE repository has no commit, signed tag, frozen source archive, or release provenance attestation.
6. The current release manifest hashes 91 metadata/schema inputs, not every executable/source asset; Task 8.8 must bind the complete approved asset set to the frozen commit.

## Release requirements

Regenerate dependencies from the authoritative lockfile, run normal CI installation and audit, preserve required notices in any bundled output, build twice, compare complete artifact hashes, and bind the result to the reviewed release commit. Do not claim supply-chain certification from these checks.
