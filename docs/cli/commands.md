# WEAVE CLI commands

Run from this repository after `npm --prefix packages/validator ci`:

```sh
npm --prefix packages/validator run build
node packages/validator/dist/packages/cli/src/cli.js list --edition CORE
```

- `list [--edition CORE|FORGE|ENTERPRISE] [--tag TAG]`: list registry entries.
- `search QUERY [--tag TAG]`: search IDs, descriptions, and tags.
- `info ID`: show version, dependencies, license review status, and compatibility.
- `install --host HOST --target PROJECT [--id ID ...] [--version X.Y.Z] [--yes]`: dry-run by default; `--yes` writes the displayed files.
- `update --host HOST --target PROJECT [--id ID ...] [--yes]`: update only unchanged WEAVE-owned files. Omitting `--id` preserves the exact installed capability selection; explicit IDs replace that selection with the requested capabilities and their required dependencies.
- `uninstall --host HOST --target PROJECT [--yes]`: remove only unchanged WEAVE-owned files from the whole host installation; individual `--id` removal is explicitly rejected as unsupported.
- `validate`: validate all canonical manifests and dependencies.
- `doctor --host HOST --target PROJECT`: detect local tools, report Untested compatibility, and inspect active and protected transaction state without modifying files. `recoveryStatus` is `none`, `recovery-required`, or `manual-review-required`; `manualReviewRequired` distinguishes unverifiable exact-layout protected artifacts from automatically recoverable transactions, and `recoveryDiagnostic` includes the relevant artifact path and guidance. A validated active journal is associated with its exact protected main record, so its legitimate `applying` status requires recovery rather than manual review; unrelated main-less orphans are still discovered and take precedence. Malformed JSON diagnostics retain parser type/location metadata without echoing untrusted content.
- `recover --host HOST --target PROJECT [--yes]`: validate an interrupted transaction and preview every restore/deletion; only `--yes` performs recovery.
- `compatibility [--host HOST]`: show per-capability compatibility evidence states.

Hosts are `claude-code`, `codex`, and `kimi-code`. Installation defaults to Core skills; repeat `--id` to select workflows or other capabilities. Dependencies are resolved from the registry. No network download, provider call, global settings change, or credential setup is performed.

The CLI refuses unowned collisions, unsafe lock/journal paths, symlinked path components, and user-modified installed files. Updates reconcile the selected capability set and remove only unchanged WEAVE-owned files. Transactions keep recovery data under `.weave/recovery` and an authoritative original transaction record in the current user's state directory outside the project; `WEAVE_STATE_HOME` overrides that root for isolated testing. `doctor` and all dry runs are read-only. An interrupted install, update, or uninstall stops with instructions to run `recover`: first preview the validated restoration/deletion plan, then repeat with `--yes`. The complete journal must match the protected transaction; managed paths, current content, backups, and exact temporary paths must validate before any mutation. Invalid journals remain preserved for manual review. Approved install, update, uninstall, and recovery operations use a per-installation protected-state lock. A competing live process fails the operation; after both concurrent processes exit, run one reviewed recovery retry if an active journal remains. A dead-process lock can be recovered after validation, while unknown, changed, or legacy lexical locks are preserved. Lock identity uses the canonical real path, including canonicalized missing-target parents. See `docs/security/recovery-threat-model.md` for trust boundaries, concurrency, permissions, and limitations.
