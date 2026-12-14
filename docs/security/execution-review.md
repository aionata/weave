# Execution and permission review

**Review type:** static executable-path review plus disposable proof-of-concept execution.  
**Result:** Original findings remediated and regression-qualified on macOS; other platform behavior remains untested.

## Scope

Reviewed TypeScript CLI/adapter/registry code, Python workflow runners, connector tests, local HTTP examples, child-process calls, filesystem writes/removal, network use, integration declarations, CI workflows, and current agent/hook scope. No production or third-party system was touched.

## Confirmed findings

### SEC-CLI-001 — High: uninstall trusts lockfile traversal paths

A disposable lockfile containing `../outside.txt` passed hash verification and `uninstall --yes` deleted the file outside the target with exit 0. Cause: owned paths from `.weave/lock.json` are joined and removed without rejecting parent traversal or proving containment. Evidence: `execution-proof-results.json`.

Remediation: validate lock schema and every owned path as a normalized relative file path, reject traversal/absolute paths, resolve real parents, and verify containment before hashing, backup, writing, or deletion. Add malicious/corrupt lock regression tests.

### SEC-CLI-002 — High: installation follows parent-directory symlinks

A disposable `.kimi-code` symlink redirected installation into an external directory with exit 0. Existing unowned-file checks do not prevent a nonexistent destination beneath a symlinked parent. Evidence: `execution-proof-results.json`.

Remediation: reject symlinked path components between target and destination, verify real-path containment immediately before every write/backup/remove, and avoid following final-file symlinks. Test install, update, rollback and uninstall.

### SEC-CLI-003 — Medium: changed update selection leaves stale unmanaged skills

After installing `find-usage` and updating to only `design-patterns`, the old skill remained but disappeared from `ownedFiles`. This can leave stale executable instructions that future uninstall no longer manages. Evidence: `execution-proof-results.json`.

Remediation: calculate removed/added/retained sets transactionally, protect modified removed files, preserve shared dependencies still required, and keep ownership records consistent.

## Other observations

- Workflow runners generally validate required input, refuse existing artifacts, and use argument arrays rather than `shell=True`.
- QueueLess binds to loopback; representative network calls target local or `.example.test` endpoints.
- Git/forge operations are instructions requiring user approval; no live forge calls ran.
- No implemented canonical agent or hook package is in the 72-capability release set; templates are not execution evidence.
- Interrupted-update recovery lacks a durable transaction journal and remains unqualified.
- Untrusted repository prompts/scripts remain model/tool inputs; canonical instructions require scope and approval. Representative Codex/Kimi `find-usage` executions passed, but all other host enforcement scenarios remain untested.

High-impact code changes were made only for these release-blocking CLI defects under Task 8.6, with regression evidence and no change to unrelated capabilities. Post-remediation tests reject traversal and symlink escapes, reconcile stale ownership, restore durable journals after real SIGKILL interruption during update and uninstall, and reject unsupported selective uninstall. The complete suite passes 110 tests. Linux and Windows remain untested.
