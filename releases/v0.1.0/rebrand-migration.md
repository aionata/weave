# WEAVE rebrand migration

AET (Agent Engineering Toolkit) is now **WEAVE**, presented as **WEAVE by Aionata Labs**.

## Compatibility decision

This is a clean pre-release rename. AET had no published packages, Git remote, release commit, or known external consumers. No legacy `aet` executable alias or old installation-state shim is retained.

- CLI: `aet` → `weave`
- Packages: `@aet/validator` → `weave-validator`; `@aet/cli` → `weave-cli`
- Capability IDs: `aet.*` → `weave.*`
- Schema versions: `aet.*` → `weave.*`
- Install state: `.aet/` → `.weave/`
- Adapter report: `aet-generation.json` → `weave-generation.json`
- Host skill namespace: `aet:` → `weave:`

Existing disposable test installations are regenerated. Users of any pre-release disposable workspace should remove it and reinstall from canonical WEAVE sources. No migration support is claimed for public installations because none were published.

## Evidence boundary

Codex and Kimi `find-usage` qualification originally ran under the AET identity. Those raw logs remain historical. Equivalent smoke scenarios subsequently passed with current WEAVE packages; see `tests/host-execution/codex/weave-qualified-results.json` and `tests/host-execution/kimi-code/weave-qualified-results.json`. Independent review and a frozen WEAVE commit remain required before upgrading compatibility status.

## Repository operations

The canonical repository name is `weave`. No Git remote is configured, so no GitHub rename has occurred. Maintainers must create/rename the GitHub repository, set its URL and description, enable private vulnerability reporting, and update social-preview and package-registry settings manually.

No logo or social-preview assets exist. The dark-first cyan/violet/teal visual direction is documented in `docs/architecture/product-identity.md`; asset production remains manual follow-up.
