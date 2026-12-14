# Recovery trust and threat model

## Assets and boundaries

Recovery protects user files, WEAVE-managed host content, installation locks, backups, and transaction evidence. A project checkout, its canonical manifests, `.weave/recovery`, and `.weave/installation.json` are not trust anchors. A path name, hash stored beside a journal, or matching installation ID alone does not prove authorization.

The authoritative transaction record is stored outside the installation target under the current user's state directory:

- macOS: `~/Library/Application Support/WEAVE/transactions/`
- Linux: `${XDG_STATE_HOME:-~/.local/state}/weave/transactions/`
- Windows: `%LOCALAPPDATA%\WEAVE\transactions\`

`WEAVE_STATE_HOME` overrides the root for isolated testing or deliberately isolated installations. The record directory is created with owner-only permissions where the platform supports them. Records are regular files owned by the current user and must not traverse symbolic links.

## Threat cases

| Case | Security behavior |
|---|---|
| Untrusted project checkout | Manifests and project-local state are validated before use. No recovery occurs merely because a journal exists. |
| Corrupted or manually edited recovery journal | The complete journal must match the protected original transaction. Any added, removed, reordered, or changed entry fails closed. |
| Attacker able to modify project-local `.weave` state | The external record is the transaction trust anchor. Project-only changes cannot add operations or replace backups without detection. |
| Fully compromised same-user environment | Outside the claimed security boundary. A same-user attacker who can modify the external state, environment, files, and running process is not cryptographically distinguishable from the user. |

No cryptographic protection is claimed against the last case. The design uses separation of project and user state, not a signing system.

## Transaction authorization

The external record contains the original transaction and installation identities, operation, ordered file plan, before/after hashes, backup hashes, lock identity, and exact temporary paths. The project journal must match it exactly. Install permits only writes, update permits planned writes/removals, and uninstall permits only removals. Existing files must also belong to the original lock.

Recovery first validates every entry and current destination. `recover` without `--yes` only previews the plan. `--yes` is explicit authorization to apply that validated plan. Invalid provenance preserves the journal, backups, and user content for manual review.

An active journal backed by an `applying` protected record executes its validated recovery plan. A `completed` record must have an explicit `applied` or `recovered` outcome and must prove that exact destination, backup, lock, temporary, and installation-identity state before any cleanup; it never authorizes further rollback. Missing, malformed, substituted, or state-inconsistent outcomes fail closed without deleting evidence. The active journal remains an applying plan, so it is compared with the protected plan after removing only the protected finalization outcome; the declared outcome is independently verified against actual filesystem state.

Applied install/update transactions retain their installation identity and clear `activeTransactionId`; applied uninstall transactions remove it. Recovered transactions retain identity only when an installation existed before the transaction. These rules apply with or without a journal, including repeated finalization and interruption after identity cleanup. Missing, applying, malformed, or ambiguous journal-less records fail closed.

Finalization validates all recorded temporaries before identity or journal cleanup. A completed main protected record accepts only a temporary whose serialized content matches that completed record exactly, in both active-journal and journal-less recovery. Conflicting outcomes or plan fields fail before identity, journal, temporary, or main-record changes, preserving every artifact.

The protected-record temporary is validated and removed before the main record, leaving the main record as a cleanup tombstone until no protected temporary remains. A main record with a valid matching temporary can finalize automatically after its declared filesystem state is proven. An exact legacy orphan at `transactions/<installation UUID>/<transaction UUID>.tmp` without its main record has no independently verifiable provenance and always requires manual review, even when its schema and current filesystem hashes are valid. It is never automatically finalized, normalized, rewritten, or deleted. Malformed, wrong-identity, conflicting, or state-inconsistent records also fail closed. No filename-only cleanup or broad temporary-name discovery is used. Records are deleted only after verified completion, so replaying an old journal fails.

For a main-less orphan, preserve the file and its path, inspect the claimed canonical target and transaction identities, and verify actual destinations, installation identity, and locks against trusted project history or backups. Do not authorize recovery from the orphan's contents alone. Only after that independent review should the user remove the exact reviewed artifact; automatic recovery will continue to report the manual-review requirement while it remains.

`doctor` uses the same exact transaction-layout discovery without acquiring the mutation lock or modifying artifacts. Its `recoveryStatus` distinguishes `none`, `recovery-required`, and `manual-review-required`; `manualReviewRequired` remains distinct from ordinary `recoveryRequired`, including when an active journal and a protected orphan coexist. A validated active journal is associated with its exact protected main record, so an associated `applying` record is not subjected to the journal-less applying rejection. Unrelated protected records and main-less temporaries are still inspected, and an unrelated orphan makes the combined state `manual-review-required` while preserving `recoveryRequired:true` for the active transaction.

`recoveryDiagnostic` reports the exact protected path, preserved status, original validation cause where available, and guidance to consult trusted transaction history and actual filesystem state. JSON syntax errors retain parser type and position/line-column metadata when available, but never include raw content or parser snippets. Orphan contents are parsed only to validate and classify the artifact, never treated as authenticated authorization. Detection is limited to the existing `transactions/<installation UUID>/<transaction UUID>.json` and `.tmp` layout; arbitrary filesystem artifacts are not inferred to be WEAVE transactions.

## Temporary files and interruptions

Every transaction-related atomic write receives an exact transaction-recorded temporary path: file copies/restoration, the project journal, installation identity, installation lock, and external protected-record creation/replacement. Cleanup never scans for or deletes files based only on a WEAVE-like filename. A temporary file must be a regular file and contain expected transaction or recovery content. Unknown, modified, external, or symlinked temporary files remain preserved and produce a manual-cleanup error.

Recovery can be retried after interruption. If a partial temporary copy cannot be authenticated, automatic recovery stops rather than deleting it. This may require the user to inspect and remove that exact file before retrying.

## Concurrency and permissions

Approved install, update, uninstall, and recovery operations acquire a per-installation lock under the protected state root. The lock uses exclusive creation and contains a random lock identity, canonical target, process ID, and timestamp. Existing targets use their real path; missing targets canonicalize the nearest existing parent and append missing components. `/tmp` and `/private/tmp` therefore cannot acquire independent locks for one macOS installation. A live owner causes another operation to fail rather than mutate concurrently. Stale takeover renames a validated dead-process lock to an exact quarantine path before exclusive creation, avoiding a remove/recreate race. Unknown or changed locks are preserved. Legacy lexical locks fail closed for manual review. PID reuse can require manual review rather than risking removal of a live lock. Dry runs do not take the lock because they do not mutate the installation.

The protected root, transaction/lock directories, and record files must be owned by the current user and have no group/other permissions on POSIX systems. Existing broad permissions, including `0777` directories and `0644` records, are rejected. Windows ACL/permission behavior requires native verification. Locks and records fail closed if their state root is symlinked or changes between creation and recovery.

## Remaining limitations

- Same-user time-of-check/time-of-use races remain possible between path validation and filesystem mutation. The implementation revalidates immediately before mutation, but Node.js does not provide a complete directory-descriptor-based containment protocol here.
- Lock liveness uses process IDs. PID reuse, cross-process clock behavior, and platform-specific process semantics can require manual cleanup after review.
- Atomic renames do not establish power-loss durability; no `fsync` qualification is claimed.
- An interruption before the protected original record or active journal exists is not automatically recoverable. Any partial artifacts are preserved for manual review rather than treated as authorized transaction content.
- Windows junctions, ownership semantics, drive roots, and UNC paths require native Windows verification. Linux behavior also requires execution evidence.
- macOS permits only the fixed system aliases `/var -> /private/var` and `/tmp -> /private/tmp` during ancestry checks. Other symlinks are rejected. These operating-system-owned aliases are required for standard temporary directories.
- Internal capability content and manifest symlinks are allowed only when their resolved targets remain inside the capability. Registry discovery and validation apply containment before reading; adapters materialize linked content as regular files.
